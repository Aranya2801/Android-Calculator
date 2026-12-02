import { useLocalStorage } from '../hooks/useLocalStorage'

// WHO adult categories. The bar on screen spans BMI 15 to 40.
const CATEGORIES = [
  { name: 'Underweight', max: 18.5, color: '#60a5fa' },
  { name: 'Normal', max: 25, color: '#22c55e' },
  { name: 'Overweight', max: 30, color: '#eab308' },
  { name: 'Obese I', max: 35, color: '#f97316' },
  { name: 'Obese II', max: 40, color: '#ef4444' },
  { name: 'Obese III', max: Infinity, color: '#b91c1c' },
]
const BAR_MIN = 15
const BAR_MAX = 40

export function bmiCategory(bmi: number) {
  return CATEGORIES.find((c) => bmi < c.max) ?? CATEGORIES[CATEGORIES.length - 1]
}

interface State {
  unit: 'metric' | 'imperial'
  cm: string
  kg: string
  ft: string
  inch: string
  lb: string
}

const INITIAL: State = { unit: 'metric', cm: '175', kg: '68', ft: '5', inch: '9', lb: '150' }

export function BMICalculator() {
  const [s, setS] = useLocalStorage<State>('calc.bmi', INITIAL)
  const set = (patch: Partial<State>) => setS((prev) => ({ ...prev, ...patch }))

  const heightM =
    s.unit === 'metric' ? parseFloat(s.cm) / 100 : ((parseFloat(s.ft) || 0) * 12 + (parseFloat(s.inch) || 0)) * 0.0254
  const weightKg = s.unit === 'metric' ? parseFloat(s.kg) : parseFloat(s.lb) * 0.45359237
  const valid = heightM > 0.5 && heightM < 2.8 && weightKg > 2 && weightKg < 650
  const bmi = valid ? weightKg / (heightM * heightM) : NaN
  const cat = valid ? bmiCategory(bmi) : null

  // healthy range is BMI 18.5 to 24.9 at this height
  const lo = 18.5 * heightM * heightM
  const hi = 24.9 * heightM * heightM
  const showWeight = (kg: number) =>
    s.unit === 'metric' ? `${kg.toFixed(1)} kg` : `${(kg / 0.45359237).toFixed(1)} lb`

  const pos = valid ? Math.min(100, Math.max(0, ((bmi - BAR_MIN) / (BAR_MAX - BAR_MIN)) * 100)) : 0

  const field = (label: string, key: keyof State, unit: string) => (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
        {label} ({unit})
      </span>
      <input
        className="field num"
        inputMode="decimal"
        value={s[key]}
        onChange={(e) => set({ [key]: e.target.value } as Partial<State>)}
      />
    </label>
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="panel space-y-4 p-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1 text-sm">
          {(['metric', 'imperial'] as const).map((u) => (
            <button
              key={u}
              onClick={() => set({ unit: u })}
              className={`rounded-lg py-1.5 capitalize ${s.unit === u ? 'bg-surface font-semibold text-accent' : 'text-muted'}`}
            >
              {u}
            </button>
          ))}
        </div>
        {s.unit === 'metric' ? (
          <div className="grid grid-cols-2 gap-3">
            {field('Height', 'cm', 'cm')}
            {field('Weight', 'kg', 'kg')}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {field('Height', 'ft', 'ft')}
            {field('Inches', 'inch', 'in')}
            {field('Weight', 'lb', 'lb')}
          </div>
        )}
      </div>

      <div className="panel p-5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-muted">BMI</span>
          <span className="text-sm font-semibold" style={{ color: cat?.color }}>
            {cat?.name ?? 'Enter height and weight'}
          </span>
        </div>
        <div className="num my-2 text-6xl font-light">{valid ? bmi.toFixed(1) : '—'}</div>

        <div className="relative mt-4 h-3 overflow-hidden rounded-full" aria-hidden>
          <div className="flex h-full">
            {CATEGORIES.map((c, i) => {
              const start = i === 0 ? BAR_MIN : CATEGORIES[i - 1].max
              const end = Math.min(c.max, BAR_MAX)
              if (start >= BAR_MAX) return null
              return <div key={c.name} style={{ flex: end - start, background: c.color }} />
            })}
          </div>
        </div>
        {valid && (
          <div className="relative h-3">
            <div
              className="absolute -top-1 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[8px] border-x-transparent border-b-[var(--text)] transition-[left] duration-300"
              style={{ left: `${pos}%` }}
            />
          </div>
        )}
        <div className="num flex justify-between text-[10px] text-muted">
          {[15, 18.5, 25, 30, 35, 40].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        {valid && (
          <p className="mt-4 rounded-xl bg-surface-2 px-3 py-2 text-sm">
            Healthy weight for your height: <b className="num">{showWeight(lo)}</b> to{' '}
            <b className="num">{showWeight(hi)}</b>
          </p>
        )}
        <p className="mt-3 text-xs text-muted">
          BMI uses only height and weight, so it is a rough screen for adults. It doesn't account for muscle mass, age
          or ethnicity, and the cut-offs differ for children.
        </p>
      </div>
    </div>
  )
}
