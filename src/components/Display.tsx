import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface Props {
  expression: string
  main: string // big line: the result, or the expression while typing
  sub?: string | null // small grey line under it (preview or fraction)
  error?: string | null
  approximate?: boolean
  badges?: string[]
  copyText?: string
}

/** Shrinks the font as the text gets longer so long results still fit on one line. */
function sizeFor(len: number): string {
  if (len <= 9) return 'text-6xl'
  if (len <= 12) return 'text-5xl'
  if (len <= 16) return 'text-4xl'
  if (len <= 22) return 'text-3xl'
  return 'text-2xl'
}

export function Display({ expression, main, sub, error, approximate, badges = [], copyText }: Props) {
  const [copied, setCopied] = useState(false)
  const lineRef = useRef<HTMLDivElement>(null)

  // keep the end of a long expression in view while typing
  useEffect(() => {
    const el = lineRef.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [main, expression])

  async function copy() {
    if (!copyText) return
    try {
      await navigator.clipboard.writeText(copyText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      // clipboard blocked (http, iframe); nothing useful to do
    }
  }

  return (
    <div className="panel relative flex min-h-[11rem] flex-col justify-end gap-1 p-5">
      {copyText && (
        <button
          onClick={copy}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-muted hover:text-ink"
          aria-label="Copy result"
          title="Copy result"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      )}
      <div className="num min-h-[1.75rem] truncate text-right text-lg text-muted" aria-label="Expression">
        {expression}
      </div>
      <div
        ref={lineRef}
        className={`num scrollbar-thin overflow-x-auto whitespace-nowrap text-right font-light ${sizeFor(main.length)}`}
        aria-live="polite"
      >
        {approximate && <span className="mr-1 text-3xl text-muted">≈</span>}
        {main || '0'}
      </div>
      <div className="flex min-h-[1.5rem] items-center justify-between gap-2">
        <div className="flex gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
          {badges.map((b) => (
            <span key={b} className="rounded bg-surface-2 px-1.5 py-0.5">
              {b}
            </span>
          ))}
        </div>
        <div className={`num truncate text-right text-lg ${error ? 'text-danger' : 'text-muted'}`}>{error ?? sub}</div>
      </div>
    </div>
  )
}
