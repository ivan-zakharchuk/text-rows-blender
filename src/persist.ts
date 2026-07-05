import type { Column, OutputFormat } from './types'

const KEY = 'text-rows-blender:v1'

export type Snapshot = {
  columns: Column[]
  picks: Record<string, string>
  overrides: Record<string, string>
  outputFormat: OutputFormat
}

const isColumn = (v: unknown): v is Column => {
  if (typeof v !== 'object' || v === null) return false
  const c = v as Record<string, unknown>
  return (
    typeof c.id === 'string' &&
    typeof c.name === 'string' &&
    typeof c.raw === 'string' &&
    (c.format === 'auto' || c.format === 'lines' || c.format === 'json') &&
    typeof c.path === 'string'
  )
}

export function loadSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const j = JSON.parse(raw) as Partial<Snapshot>
    if (!j || !Array.isArray(j.columns) || j.columns.length === 0) return null
    if (!j.columns.every(isColumn)) return null
    return {
      columns: j.columns,
      picks: (j.picks && typeof j.picks === 'object' ? j.picks : {}) as Record<string, string>,
      overrides:
        j.overrides && typeof j.overrides === 'object'
          ? (j.overrides as Record<string, string>)
          : {},
      outputFormat: j.outputFormat === 'lines' ? 'lines' : 'json',
    }
  } catch {
    return null
  }
}

export function saveSnapshot(s: Snapshot): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // quota / disabled — no-op
  }
}
