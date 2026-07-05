import { useState } from 'react'
import { useBlender } from './useBlender'
import { ColumnEditor } from './components/ColumnEditor'
import { Picker } from './components/Picker'
import type { OutputFormat } from './types'

export default function App() {
  const b = useBlender()
  const [copied, setCopied] = useState(false)

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(b.serialize())
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      /* clipboard denied — ignore */
    }
  }

  const onDownload = () => {
    const text = b.serialize()
    const ext = b.outputFormat === 'json' ? 'json' : 'txt'
    const mime = b.outputFormat === 'json' ? 'application/json' : 'text/plain'
    const blob = new Blob([text], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `blended.${ext}`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="h-full flex flex-col">
      <header className="flex items-center gap-2 px-3 h-9 border-b border-neutral-800 text-sm shrink-0">
        <div className="font-medium tracking-tight">text-rows-blender</div>
        <div
          className="text-neutral-500 text-xs"
          title="Picks and edits are pinned to row position. Assumes source columns stay aligned."
        >
          {b.rowCount} row{b.rowCount === 1 ? '' : 's'}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <select
            value={b.outputFormat}
            onChange={(e) => b.setOutputFormat(e.target.value as OutputFormat)}
            className="bg-neutral-950 border border-neutral-800 rounded px-1.5 py-0.5 text-xs outline-none focus:border-neutral-600"
            aria-label="Output format"
          >
            <option value="json">JSON</option>
            <option value="lines">Lines</option>
          </select>
          <button
            onClick={onCopy}
            disabled={!b.rowCount}
            className="px-2 py-0.5 text-xs rounded border border-neutral-800 hover:bg-neutral-900 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={onDownload}
            disabled={!b.rowCount}
            className="px-2 py-0.5 text-xs rounded border border-neutral-800 hover:bg-neutral-900 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Download
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-rows-2 lg:grid-rows-1 lg:grid-cols-2">
        <section className="border-b lg:border-b-0 lg:border-r border-neutral-800 min-h-0 flex flex-col">
          <div className="flex items-center gap-2 px-2 h-7 border-b border-neutral-900 text-[11px] uppercase tracking-wider text-neutral-500 shrink-0">
            <span>Inputs</span>
            <button
              onClick={b.addColumn}
              className="ml-auto px-1.5 py-0.5 rounded border border-neutral-800 hover:bg-neutral-900 normal-case tracking-normal"
            >
              + column
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-auto">
            <div className="flex divide-x divide-neutral-900 min-h-full">
              {b.columns.map((col, i) => (
                <ColumnEditor
                  key={col.id}
                  col={col}
                  parsed={b.parsed[i]}
                  matches={b.pathMatches[i]}
                  canRemove={b.columns.length > 1}
                  onChange={(patch) => b.updateColumn(col.id, patch)}
                  onRemove={() => b.removeColumn(col.id)}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="min-h-0 flex flex-col">
          <div className="flex items-center gap-2 px-2 h-7 border-b border-neutral-900 text-[11px] uppercase tracking-wider text-neutral-500 shrink-0">
            <span>Picker</span>
            <span className="normal-case tracking-normal text-neutral-600">
              click to choose · double-click to edit · <span className="text-amber-400">●</span> to reset
            </span>
          </div>
          <Picker
            columns={b.columns}
            rowCount={b.rowCount}
            rowValues={b.rowValues}
            overrides={b.overrides}
            effectivePicks={b.effectivePicks}
            editingKey={b.editingKey}
            onPick={b.pickCell}
            onStartEdit={b.startEdit}
            onCommitEdit={b.commitEdit}
            onCancelEdit={b.cancelEdit}
            onClearOverride={b.clearOverride}
          />
        </section>
      </div>
    </div>
  )
}
