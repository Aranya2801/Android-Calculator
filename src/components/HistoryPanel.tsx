import { Copy, Download, Trash2 } from 'lucide-react'
import type { HistoryEntry } from '../types'

interface Props {
  history: HistoryEntry[]
  onRecall: (entry: HistoryEntry) => void
  onClear: () => void
  compact?: boolean
}

function exportCsv(history: HistoryEntry[]) {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  const rows = [
    ['time', 'mode', 'expression', 'result'],
    ...history.map((h) => [new Date(h.at).toISOString(), h.mode, h.expression, h.result]),
  ]
  const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'calculator-history.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

export function HistoryPanel({ history, onRecall, onClear, compact }: Props) {
  const shown = compact ? history.slice(0, 6) : history

  return (
    <section className="panel flex min-h-0 flex-col p-4">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">History</h2>
        <div className="flex gap-3 text-sm">
          {!compact && history.length > 0 && (
            <button onClick={() => exportCsv(history)} className="flex items-center gap-1 text-muted hover:text-ink">
              <Download size={14} /> CSV
            </button>
          )}
          {history.length > 0 && (
            <button onClick={onClear} className="flex items-center gap-1 text-danger">
              <Trash2 size={14} /> Clear
            </button>
          )}
        </div>
      </header>

      {history.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Nothing yet. Results show up here after you press =.</p>
      ) : (
        <ul className="scrollbar-thin -mx-1 flex-1 divide-y divide-[var(--border)] overflow-y-auto">
          {shown.map((h) => (
            <li key={h.id} className="group flex items-start gap-2 px-1 py-2">
              <button className="flex-1 text-left" onClick={() => onRecall(h)} title="Use this result">
                <div className="num truncate text-sm text-muted">{h.expression}</div>
                <div className="num truncate text-right text-lg">= {h.result}</div>
              </button>
              <button
                className="mt-1 text-muted opacity-60 hover:text-ink group-hover:opacity-100"
                onClick={() => navigator.clipboard?.writeText(h.result).catch(() => {})}
                aria-label="Copy result"
              >
                <Copy size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {compact && history.length > shown.length && (
        <p className="mt-2 text-center text-xs text-muted">+{history.length - shown.length} more in the History tab</p>
      )}
    </section>
  )
}
