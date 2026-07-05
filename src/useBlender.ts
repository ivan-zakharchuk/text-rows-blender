import { useEffect, useMemo, useRef, useState } from 'react'
import type { Column, OutputFormat, Parsed } from './types'
import {
  cellKey,
  getByPath,
  newColumn,
  parseColumn,
  parseSig,
  toDisplay,
} from './parse'
import { loadSnapshot, saveSnapshot } from './persist'

export type BlenderApi = ReturnType<typeof useBlender>

export function useBlender() {
  const initial = useMemo(() => loadSnapshot(), [])

  const [columns, setColumns] = useState<Column[]>(
    () => initial?.columns ?? [newColumn(0), newColumn(1)],
  )
  const [picks, setPicks] = useState<Record<string, string>>(
    () => initial?.picks ?? {},
  )
  const [overrides, setOverrides] = useState<Record<string, string>>(
    () => initial?.overrides ?? {},
  )
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(
    () => initial?.outputFormat ?? 'json',
  )
  const [editingKey, setEditingKey] = useState<string | null>(null)

  // Per-column parse memoization: only re-parse columns whose
  // (format, path, raw) signature changed.
  const parseCache = useRef(new Map<string, { sig: string; parsed: Parsed }>())
  const parsed = useMemo(() => {
    const cache = parseCache.current
    const alive = new Set<string>()
    const arr = columns.map((c) => {
      alive.add(c.id)
      const sig = parseSig(c)
      const hit = cache.get(c.id)
      if (hit && hit.sig === sig) return hit.parsed
      const p = parseColumn(c)
      cache.set(c.id, { sig, parsed: p })
      return p
    })
    for (const k of [...cache.keys()]) if (!alive.has(k)) cache.delete(k)
    return arr
  }, [columns])

  const columnIndex = useMemo(() => {
    const m = new Map<string, number>()
    columns.forEach((c, i) => m.set(c.id, i))
    return m
  }, [columns])

  const rowCount = useMemo(
    () => parsed.reduce((m, p) => Math.max(m, p.items.length), 0),
    [parsed],
  )

  const rowValues = useMemo(() => {
    const rows: string[][] = new Array(rowCount)
    for (let i = 0; i < rowCount; i++) {
      const row = new Array<string>(columns.length)
      for (let ci = 0; ci < columns.length; ci++) {
        const c = columns[ci]
        const ov = overrides[cellKey(i, c.id)]
        if (ov !== undefined) {
          row[ci] = ov
          continue
        }
        const item = parsed[ci].items[i]
        row[ci] = item === undefined ? '' : toDisplay(getByPath(item, c.path))
      }
      rows[i] = row
    }
    return rows
  }, [rowCount, columns, parsed, overrides])

  // Per-column count of items that resolve to a non-empty display value.
  // Used to warn when a path yields nothing.
  const pathMatches = useMemo(() => {
    return columns.map((c, ci) => {
      const items = parsed[ci].items
      let n = 0
      for (const it of items) {
        const v = toDisplay(getByPath(it, c.path))
        if (v !== '') n++
      }
      return n
    })
  }, [columns, parsed])

  const effectivePicks = useMemo(() => {
    const out: string[] = new Array(rowCount)
    for (let i = 0; i < rowCount; i++) {
      const explicit = picks[String(i)]
      const explicitIdx = explicit != null ? columnIndex.get(explicit) : undefined
      if (explicitIdx !== undefined && rowValues[i][explicitIdx] !== '') {
        out[i] = explicit
        continue
      }
      const firstIdx = rowValues[i].findIndex((v) => v !== '')
      out[i] = firstIdx >= 0 ? columns[firstIdx].id : ''
    }
    return out
  }, [picks, columns, columnIndex, rowCount, rowValues])

  const result = useMemo(() => {
    const out = new Array<string>(rowCount)
    for (let i = 0; i < rowCount; i++) {
      const cid = effectivePicks[i]
      const ci = cid ? columnIndex.get(cid) : undefined
      out[i] = ci !== undefined ? rowValues[i][ci] : ''
    }
    return out
  }, [rowCount, effectivePicks, columnIndex, rowValues])

  // Persist snapshot on any change.
  useEffect(() => {
    saveSnapshot({ columns, picks, overrides, outputFormat })
  }, [columns, picks, overrides, outputFormat])

  // ── Actions ───────────────────────────────────────────────────────────

  const updateColumn = (id: string, patch: Partial<Column>) =>
    setColumns((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const addColumn = () =>
    setColumns((cs) => [...cs, newColumn(cs.length)])

  const removeColumn = (id: string) => {
    setColumns((cs) => (cs.length > 1 ? cs.filter((c) => c.id !== id) : cs))
    const suffix = `:${id}`
    setOverrides((o) => {
      const rest: Record<string, string> = {}
      for (const k in o) if (!k.endsWith(suffix)) rest[k] = o[k]
      return rest
    })
    setPicks((p) => {
      const rest: Record<string, string> = {}
      for (const k in p) if (p[k] !== id) rest[k] = p[k]
      return rest
    })
    if (editingKey && editingKey.endsWith(suffix)) setEditingKey(null)
  }

  const pickCell = (row: number, cid: string) => {
    setPicks((p) => ({ ...p, [String(row)]: cid }))
    if (editingKey) setEditingKey(null)
  }

  const startEdit = (row: number, cid: string) => {
    setPicks((p) => ({ ...p, [String(row)]: cid }))
    setEditingKey(cellKey(row, cid))
  }

  const commitEdit = (row: number, cid: string, next: string) => {
    setOverrides((o) => ({ ...o, [cellKey(row, cid)]: next }))
    setEditingKey(null)
  }

  const cancelEdit = () => setEditingKey(null)

  const clearOverride = (row: number, cid: string) => {
    setOverrides((o) => {
      if (!(cellKey(row, cid) in o)) return o
      const { [cellKey(row, cid)]: _drop, ...rest } = o
      return rest
    })
  }

  const serialize = () =>
    outputFormat === 'json'
      ? JSON.stringify(result, null, 2)
      : result.join('\n')

  return {
    columns,
    parsed,
    rowCount,
    rowValues,
    overrides,
    effectivePicks,
    result,
    editingKey,
    outputFormat,
    pathMatches,
    setOutputFormat,
    updateColumn,
    addColumn,
    removeColumn,
    pickCell,
    startEdit,
    commitEdit,
    cancelEdit,
    clearOverride,
    serialize,
  }
}
