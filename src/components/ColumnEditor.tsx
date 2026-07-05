import { useMemo, useState } from 'react'
import type { DragEvent } from 'react'
import type { Column, ColumnFormat, Parsed } from '../types'
import { isPlainObject } from '../parse'

type Props = {
  col: Column
  parsed: Parsed
  matches: number
  canRemove: boolean
  onChange: (patch: Partial<Column>) => void
  onRemove: () => void
}

export function ColumnEditor({
  col,
  parsed,
  matches,
  canRemove,
  onChange,
  onRemove,
}: Props) {
  const [isDrag, setIsDrag] = useState(false)

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDrag(false)
    const file = e.dataTransfer.files[0]
    if (!file) return
    const text = await file.text()
    onChange({ raw: text })
  }

  const hasObjects = parsed.items.some(isPlainObject)
  const pathKeys = useMemo(() => {
    if (!hasObjects) return [] as string[]
    const seen = new Set<string>()
    for (const it of parsed.items) {
      if (isPlainObject(it)) for (const k of Object.keys(it)) seen.add(k)
    }
    return [...seen]
  }, [parsed.items, hasObjects])

  const pathBroken = col.path.trim().length > 0 && matches === 0

  return (
    <div className="flex-1 min-w-[220px] flex flex-col">
      <div className="flex items-center gap-1 px-1.5 h-8 border-b border-neutral-900 shrink-0">
        <input
          value={col.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="w-14 bg-transparent border border-neutral-800 rounded px-1 py-0.5 text-xs outline-none focus:border-neutral-600"
          spellCheck={false}
          aria-label="Column name"
        />
        <select
          value={col.format}
          onChange={(e) =>
            onChange({ format: e.target.value as ColumnFormat })
          }
          className="bg-neutral-950 border border-neutral-800 rounded px-1 py-0.5 text-[11px] outline-none focus:border-neutral-600"
          title="Format"
          aria-label="Column format"
        >
          <option value="auto">auto</option>
          <option value="lines">lines</option>
          <option value="json">json</option>
        </select>
        <span
          className="text-[10px] text-neutral-500 tabular-nums"
          title={`${parsed.items.length} item${parsed.items.length === 1 ? '' : 's'}`}
        >
          {parsed.items.length}
        </span>
        {parsed.wrappedObject && (
          <span
            className="text-[10px] text-amber-400/80 tabular-nums"
            title="Top-level JSON was a single object; wrapped as 1 item. Add a path pointing at an array field if you meant something else."
          >
            obj
          </span>
        )}
        {canRemove && (
          <button
            onClick={onRemove}
            className="ml-auto text-neutral-500 hover:text-red-400 px-1 leading-none"
            title="Remove column"
            aria-label="Remove column"
          >
            ×
          </button>
        )}
      </div>
      {hasObjects && (
        <div className="px-1.5 py-1 border-b border-neutral-900 flex items-center gap-1 shrink-0">
          <input
            value={col.path}
            onChange={(e) => onChange({ path: e.target.value })}
            placeholder="path e.g. user.name"
            list={`paths-${col.id}`}
            className={
              'flex-1 min-w-0 bg-neutral-950 border rounded px-1.5 py-0.5 text-[11px] font-mono outline-none focus:border-neutral-600 ' +
              (pathBroken
                ? 'border-red-900 text-red-300'
                : 'border-neutral-800')
            }
            spellCheck={false}
            aria-label="JSON path"
            aria-invalid={pathBroken}
          />
          <datalist id={`paths-${col.id}`}>
            {pathKeys.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          {col.path && (
            <span
              className={
                'text-[10px] tabular-nums ' +
                (pathBroken ? 'text-red-400' : 'text-neutral-500')
              }
              title={
                pathBroken
                  ? 'Path did not match any item'
                  : `Path matched ${matches} item${matches === 1 ? '' : 's'}`
              }
            >
              {matches}/{parsed.items.length}
            </span>
          )}
        </div>
      )}
      <div
        className={
          'relative flex-1 min-h-0 ' +
          (isDrag ? 'ring-1 ring-inset ring-neutral-500 bg-neutral-900/40' : '')
        }
        onDragOver={(e) => {
          e.preventDefault()
          setIsDrag(true)
        }}
        onDragLeave={() => setIsDrag(false)}
        onDrop={onDrop}
      >
        <textarea
          value={col.raw}
          onChange={(e) => onChange({ raw: e.target.value })}
          placeholder="paste text, JSON, or drop a file"
          className="w-full h-full bg-transparent p-2 text-xs font-mono resize-none outline-none placeholder:text-neutral-700"
          spellCheck={false}
          aria-label="Column source"
        />
        {parsed.error && (
          <div className="absolute bottom-1 left-1 right-1 text-[10px] text-red-400 bg-neutral-950/85 border border-red-900/40 rounded px-1 py-0.5 truncate pointer-events-none">
            {parsed.error}
          </div>
        )}
      </div>
    </div>
  )
}
