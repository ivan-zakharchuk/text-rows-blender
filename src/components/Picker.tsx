import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { Column } from '../types'
import { cellKey } from '../parse'

type PickerProps = {
  columns: Column[]
  rowCount: number
  rowValues: string[][]
  overrides: Record<string, string>
  effectivePicks: string[]
  editingKey: string | null
  onPick: (row: number, cid: string) => void
  onStartEdit: (row: number, cid: string) => void
  onCommitEdit: (row: number, cid: string, next: string) => void
  onCancelEdit: () => void
  onClearOverride: (row: number, cid: string) => void
}

export function Picker(props: PickerProps) {
  const { rowCount } = props
  return (
    <div className="flex-1 min-h-0 overflow-auto">
      {rowCount === 0 ? (
        <div className="p-4 text-xs text-neutral-600">
          Add content to any column to start picking.
        </div>
      ) : (
        Array.from({ length: rowCount }).map((_, i) => (
          <PickerRow key={i} index={i} {...props} />
        ))
      )}
    </div>
  )
}

function PickerRow({
  index,
  columns,
  rowValues,
  overrides,
  effectivePicks,
  editingKey,
  onPick,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onClearOverride,
}: PickerProps & { index: number }) {
  const pickedId = effectivePicks[index]
  const values = rowValues[index]
  return (
    <div
      className="flex items-stretch border-b border-neutral-900 hover:bg-neutral-950/50"
      role="row"
      aria-rowindex={index + 1}
    >
      <div className="w-8 shrink-0 px-1 py-1 text-[10px] text-neutral-600 text-right tabular-nums leading-relaxed select-none">
        {index + 1}
      </div>
      <div
        className="flex-1 grid"
        style={{
          gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
        }}
      >
        {columns.map((c, ci) => {
          const v = values[ci]
          const key = cellKey(index, c.id)
          return (
            <PickerCell
              key={c.id}
              row={index}
              colName={c.name}
              value={v}
              empty={v === ''}
              picked={c.id === pickedId}
              editing={editingKey === key}
              overridden={overrides[key] !== undefined}
              onPick={() => onPick(index, c.id)}
              onStartEdit={() => onStartEdit(index, c.id)}
              onCommit={(next) => onCommitEdit(index, c.id, next)}
              onCancel={onCancelEdit}
              onClearOverride={() => onClearOverride(index, c.id)}
            />
          )
        })}
      </div>
    </div>
  )
}

type CellProps = {
  row: number
  colName: string
  value: string
  empty: boolean
  picked: boolean
  editing: boolean
  overridden: boolean
  onPick: () => void
  onStartEdit: () => void
  onCommit: (next: string) => void
  onCancel: () => void
  onClearOverride: () => void
}

function PickerCell({
  row,
  colName,
  value,
  empty,
  picked,
  editing,
  overridden,
  onPick,
  onStartEdit,
  onCommit,
  onCancel,
  onClearOverride,
}: CellProps) {
  const editRef = useRef<HTMLDivElement>(null)
  // Seed the editable div only when transitioning into edit mode.
  // Using `editing` as the sole dependency avoids clobbering in-progress edits
  // when `value` changes upstream (e.g. from other columns re-parsing).
  useEffect(() => {
    if (!editing) return
    const el = editRef.current
    if (!el) return
    el.textContent = value
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  const commit = () => onCommit(editRef.current?.textContent ?? '')

  const onEditKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      commit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
  }

  const base =
    'group relative text-left px-1.5 py-1 text-xs font-mono break-words border-l border-neutral-900 first:border-l-0 transition-colors'

  const tone = picked
    ? 'bg-emerald-500/10 text-emerald-100 ring-1 ring-inset ring-emerald-500/40'
    : empty
      ? 'text-neutral-700'
      : 'text-neutral-300 hover:bg-neutral-900 cursor-pointer'

  const label = (
    <span
      className={
        'text-[9px] mr-1 tabular-nums select-none ' +
        (picked ? 'text-emerald-400' : 'text-neutral-600')
      }
    >
      {colName}
      {overridden && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onClearOverride()
          }}
          className="ml-0.5 text-amber-400 hover:text-amber-200 cursor-pointer"
          title="Edited — click to reset"
          aria-label="Reset edit"
        >
          ●
        </button>
      )}
    </span>
  )

  const cellLabel = `Row ${row + 1}, option ${colName}${
    overridden ? ' (edited)' : ''
  }${empty ? ', empty' : ''}`

  if (editing) {
    return (
      <div
        className={
          base + ' bg-emerald-500/15 ring-1 ring-inset ring-emerald-400/70'
        }
      >
        {label}
        <div
          ref={editRef}
          contentEditable
          suppressContentEditableWarning
          spellCheck={false}
          onBlur={commit}
          onKeyDown={onEditKey}
          className="inline outline-none whitespace-pre-wrap break-words text-emerald-50 caret-emerald-300"
          aria-label={cellLabel + ', editing'}
        />
      </div>
    )
  }

  return (
    <div
      role="button"
      tabIndex={empty ? -1 : 0}
      aria-disabled={empty}
      aria-pressed={picked}
      aria-label={cellLabel}
      onClick={() => !empty && onPick()}
      onDoubleClick={() => !empty && onStartEdit()}
      onKeyDown={(e) => {
        if (empty) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onPick()
        } else if (e.key === 'F2') {
          e.preventDefault()
          onStartEdit()
        }
      }}
      className={base + ' ' + tone + ' select-none'}
      title={
        picked
          ? `${colName} — double-click to edit`
          : empty
            ? `${colName} — no value`
            : colName
      }
    >
      {label}
      <span className="whitespace-pre-wrap break-words">
        {empty ? '—' : value}
      </span>
    </div>
  )
}
