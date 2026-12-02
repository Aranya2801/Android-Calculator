import { ArrowLeftRight, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { CURRENCIES, FALLBACK_RATES, convertCurrency, loadRates, type RateTable } from '../data/currencies'
import { calculate, num } from '../engine'
import { useLocalStorage } from '../hooks/useLocalStorage'

const QUICK = ['INR', 'EUR', 'GBP', 'JPY', 'AED', 'SGD']

function money(x: number, code: string): string {
  if (!Number.isFinite(x)) return '—'
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: x !== 0 && Math.abs(x) < 1 ? 4 : 2,
    }).format(x)
  } catch {
    return `${x.toFixed(2)} ${code}`
  }
}

export function CurrencyConverter() {
  const [from, setFrom] = useLocalStorage('calc.cur.from', 'USD')
  const [to, setTo] = useLocalStorage('calc.cur.to', 'INR')
  const [input, setInput] = useState('100')
  const [table, setTable] = useState<RateTable>({ rates: FALLBACK_RATES, updated: 'loading…', live: false })
  const [loading, setLoading] = useState(true)

  const [reload, setReload] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    loadRates(ctrl.signal).then((t) => {
      if (ctrl.signal.aborted) return
      setTable(t)
      setLoading(false)
    })
    return () => ctrl.abort()
  }, [reload])

  function refresh() {
    try {
      localStorage.removeItem('calc.rates.v1')
    } catch {
      /* ignore */
    }
    setReload((k) => k + 1)
  }

  const amount = useMemo(() => {
    const r = calculate(input || '0', { angle: 'rad' })
    return r.ok ? num(r.value) : NaN
  }, [input])

  const result = convertCurrency(amount, from, to, table.rates)
  const options = CURRENCIES.filter((c) => c.code in table.rates)

  const select = (value: string, onChange: (v: string) => void, label: string) => (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map((c) => (
        <option key={c.code} value={c.code}>
          {c.flag} {c.code} · {c.name}
        </option>
      ))}
    </select>
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="panel space-y-3 p-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">From</label>
            {select(from, setFrom, 'From currency')}
          </div>
          <button
            className="mb-1 rounded-full bg-surface-2 p-2 text-accent"
            onClick={() => (setFrom(to), setTo(from))}
            aria-label="Swap currencies"
          >
            <ArrowLeftRight size={18} />
          </button>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">To</label>
            {select(to, setTo, 'To currency')}
          </div>
        </div>
        <input
          className="field num text-2xl"
          inputMode="decimal"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Amount"
        />
        <div className="num rounded-xl bg-surface-2 px-3 py-2 text-3xl text-accent">{money(result, to)}</div>
        <p className="text-sm text-muted">
          1 {from} = {money(convertCurrency(1, from, to, table.rates), to)}
        </p>
      </div>

      <div className="panel p-4">
        <h3 className="mb-2 text-sm font-semibold text-muted">Quick reference for 1 {from}</h3>
        <ul className="divide-y divide-[var(--border)] text-sm">
          {QUICK.filter((c) => c !== from).map((code) => (
            <li key={code} className="flex justify-between py-1.5">
              <span>
                {CURRENCIES.find((c) => c.code === code)?.flag} {code}
              </span>
              <span className="num">{money(convertCurrency(1, from, code, table.rates), code)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span>
            {table.live ? 'Live rates' : 'Offline rates'}, updated {table.updated}
          </span>
          <button onClick={refresh} className="flex items-center gap-1 hover:text-ink" disabled={loading}>
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        {!table.live && !loading && (
          <p className="mt-2 text-xs text-muted">
            Couldn't reach the rates API, so these are rough fixed numbers. Don't use them for real money.
          </p>
        )}
      </div>
    </div>
  )
}
