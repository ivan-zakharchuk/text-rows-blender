import type { Column, Parsed } from './types'

export const cellKey = (row: number, colId: string) => `${row}:${colId}`

export const uid = () => Math.random().toString(36).slice(2, 9)

export const letter = (i: number): string => {
  let s = ''
  let n = i
  do {
    s = String.fromCharCode(65 + (n % 26)) + s
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return s
}

export const newColumn = (index: number): Column => ({
  id: uid(),
  name: letter(index),
  raw: '',
  format: 'auto',
  path: '',
})

export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function getByPath(obj: unknown, path: string): unknown {
  if (!path) return obj
  const parts = path
    .split('.')
    .map((s) => s.trim())
    .filter(Boolean)
  let cur: unknown = obj
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[p]
  }
  return cur
}

export function toDisplay(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}

const resolveFormat = (col: Column): 'json' | 'lines' => {
  if (col.format !== 'auto') return col.format
  const t = col.raw.trimStart()
  return t.startsWith('[') || t.startsWith('{') ? 'json' : 'lines'
}

export function parseColumn(col: Column): Parsed {
  if (!col.raw.trim()) return { items: [], detected: 'empty' }
  const fmt = resolveFormat(col)
  if (fmt === 'json') {
    try {
      const parsed = JSON.parse(col.raw)
      if (Array.isArray(parsed)) return { items: parsed, detected: 'json' }
      return { items: [parsed], detected: 'json', wrappedObject: true }
    } catch (e) {
      return {
        items: [],
        detected: 'json',
        error: e instanceof Error ? e.message : 'Invalid JSON',
      }
    }
  }
  return {
    items: col.raw.split(/\r?\n/).filter((s) => s.length > 0),
    detected: 'lines',
  }
}

// Signature used to memoize per-column parse work. Non-printable delimiters
// prevent (format, path, raw) collisions.
const SEP = ''
export const parseSig = (col: Column): string =>
  `${col.format}${SEP}${col.path}${SEP}${col.raw}`
