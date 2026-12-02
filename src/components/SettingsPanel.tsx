import type { Grouping } from '../engine'
import type { Settings, Theme } from '../types'

const THEMES: { id: Theme; name: string; swatch: string }[] = [
  { id: 'dark', name: 'Dark', swatch: '#171a21' },
  { id: 'amoled', name: 'AMOLED', swatch: '#000000' },
  { id: 'light', name: 'Light', swatch: '#ffffff' },
  { id: 'material', name: 'Material', swatch: '#386a20' },
]

const GROUPINGS: { id: Grouping; example: string }[] = [
  { id: 'en', example: '1,234,567.89' },
  { id: 'in', example: '12,34,567.89' },
  { id: 'eu', example: '1.234.567,89' },
  { id: 'space', example: '1 234 567.89' },
  { id: 'none', example: '1234567.89' },
]

interface Props {
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
}

export function SettingsPanel({ settings, onChange }: Props) {
  return (
    <section className="panel space-y-4 p-4 text-sm">
      <h2 className="font-semibold">Settings</h2>

      <Row label="Theme">
        <div className="flex gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => onChange({ theme: t.id })}
              title={t.name}
              aria-label={`${t.name} theme`}
              className="h-7 w-7 rounded-full border-2"
              style={{
                background: t.swatch,
                borderColor: settings.theme === t.id ? 'var(--accent)' : 'var(--border)',
                outline: settings.theme === t.id ? '2px solid var(--accent)' : undefined,
                outlineOffset: 2,
              }}
            />
          ))}
        </div>
      </Row>

      <Row label="Number format">
        <select
          className="field w-40"
          value={settings.grouping}
          onChange={(e) => onChange({ grouping: e.target.value as Grouping })}
        >
          {GROUPINGS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.example}
            </option>
          ))}
        </select>
      </Row>

      <Row label="Precision">
        <select
          className="field w-40"
          value={settings.precision}
          onChange={(e) => onChange({ precision: Number(e.target.value) })}
        >
          {[8, 10, 12, 14, 16].map((p) => (
            <option key={p} value={p}>
              {p} digits
            </option>
          ))}
        </select>
      </Row>

      <Row label="Show fractions">
        <Toggle on={settings.showFraction} onChange={(v) => onChange({ showFraction: v })} />
      </Row>

      <Row label="Vibrate on tap">
        <Toggle on={settings.vibrate} onChange={(v) => onChange({ vibrate: v })} />
      </Row>

      <p className="border-t border-[var(--border)] pt-3 text-xs text-muted">
        Android Calculator v3.0 ·{' '}
        <a className="underline" href="https://github.com/Aranya2801/Android-Calculator">
          source
        </a>
      </p>
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted">{label}</span>
      {children}
    </div>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="relative h-6 w-11 rounded-full transition-colors"
      style={{ background: on ? 'var(--accent)' : 'var(--border)' }}
    >
      <span
        className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left]"
        style={{ left: on ? '1.375rem' : '0.125rem' }}
      />
    </button>
  )
}
