import { ArrowUpDown } from 'lucide-react'
import { useMemo } from 'react'
import { calculate, formatValue, toSource, type Value } from '../engine'
import { UNIT_CATEGORIES, conversionExpression, type Unit } from '../data/units'
import { useLocalStorage } from '../hooks/useLocalStorage'
import type { Settings } from '../types'

interface State {
  category: string
  from: Record<string, string>
  to: Record<string, string>
  input: string
}

const INITIAL: State = { category: 'length', from: { length: 'km' }, to: { length: 'mi' }, input: '1' }

export function UnitConverter({ settings }: { settings: Settings }) {
  const [state, setState] = useLocalStorage<State>('calc.units', INITIAL)
  const category = UNIT_CATEGORIES.find((c) => c.id === state.category) ?? UNIT_CATEGORIES[0]
  const from = category.units.find((u) => u.id === state.from[category.id]) ?? category.units[0]
  const to = category.units.find((u) => u.id === state.to[category.id]) ?? category.units[1]

  const fmt = (v: Value) => formatValue(v, { precision: settings.precision, grouping: settings.grouping }).text

  // the box accepts expressions too, e.g. 5+7÷12 for 5 ft 7 in
  const input = useMemo(() => calculate(state.input || '0', { angle: 'rad' }), [state.input])

  const convert = (u: Unit): string => {
    if (!input.ok) return '—'
    const r = calculate(conversionExpression(toSource(input.value), from, u), { angle: 'rad' })
    return r.ok ? fmt(r.value) : r.error
  }

  const set = (patch: Partial<State>) => setState((s) => ({ ...s, ...patch }))
  const pick = (which: 'from' | 'to', id: string) =>
    setState((s) => ({ ...s, [which]: { ...s[which], [category.id]: id } }))

  const swap = () =>
    setState((s) => ({ ...s, from: { ...s.from, [category.id]: to.id }, to: { ...s.to, [category.id]: from.id } }))

  return (
    <div className="flex min-w-0 flex-col gap-3 md:flex-row">
      <nav className="panel scrollbar-thin flex gap-1 overflow-x-auto p-2 md:w-44 md:flex-col md:overflow-visible">
        {UNIT_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => set({ category: c.id })}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-left text-sm ${
              c.id === category.id ? 'bg-surface-2 font-semibold text-accent' : 'text-muted hover:text-ink'
            }`}
          >
            {c.name}
          </button>
        ))}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="panel space-y-3 p-4">
          <label className="block text-xs font-semibold uppercase tracking-wide text-muted">From</label>
          <UnitSelect units={category.units} value={from.id} onChange={(id) => pick('from', id)} />
          <input
            className="field num text-2xl"
            inputMode="decimal"
            value={state.input}
            onChange={(e) => set({ input: e.target.value })}
            aria-label="Value to convert"
          />
          {!input.ok && state.input && <p className="text-sm text-danger">{input.error}</p>}

          <div className="flex justify-center">
            <button onClick={swap} className="rounded-full bg-surface-2 p-2 text-accent" aria-label="Swap units">
              <ArrowUpDown size={18} />
            </button>
          </div>

          <label className="block text-xs font-semibold uppercase tracking-wide text-muted">To</label>
          <UnitSelect units={category.units} value={to.id} onChange={(id) => pick('to', id)} />
          <div className="num break-all rounded-xl bg-surface-2 px-3 py-2 text-3xl text-accent">
            {convert(to)} <span className="text-lg text-muted">{to.symbol}</span>
          </div>
        </div>

        <div className="panel p-4">
          <h3 className="mb-2 text-sm font-semibold text-muted">
            {state.input || '0'} {from.symbol} in every {category.name.toLowerCase()} unit
          </h3>
          <ul className="divide-y divide-[var(--border)] text-sm">
            {category.units.map((u) => (
              <li key={u.id} className="flex justify-between gap-4 py-1.5">
                <span className="text-muted">{u.name}</span>
                <span className="num text-right">
                  {convert(u)} {u.symbol}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function UnitSelect({ units, value, onChange }: { units: Unit[]; value: string; onChange: (id: string) => void }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
      {units.map((u) => (
        <option key={u.id} value={u.id}>
          {u.name} ({u.symbol})
        </option>
      ))}
    </select>
  )
}
