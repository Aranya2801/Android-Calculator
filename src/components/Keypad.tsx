import type { ReactNode } from 'react'

export type Tone = 'plain' | 'op' | 'func' | 'danger' | 'accent' | 'active'

export interface KeyDef {
  id: string
  label: ReactNode
  onPress: () => void
  tone?: Tone
  span?: number
  disabled?: boolean
  title?: string
}

const TONE: Record<Tone, React.CSSProperties> = {
  plain: {},
  op: { color: 'var(--op)' },
  func: { color: 'var(--func)' },
  danger: { color: 'var(--danger)' },
  accent: { background: 'var(--accent)', color: 'var(--accent-text)' },
  active: { background: 'var(--accent)', color: 'var(--accent-text)', opacity: 0.85 },
}

interface Props {
  keys: KeyDef[]
  columns: number
  small?: boolean
  vibrate?: boolean
}

export function Keypad({ keys, columns, small, vibrate }: Props) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {keys.map((k) => (
        <button
          key={k.id}
          className={`key ${small ? 'key-sm' : ''}`}
          style={{ ...TONE[k.tone ?? 'plain'], gridColumn: k.span ? `span ${k.span}` : undefined }}
          disabled={k.disabled}
          title={k.title}
          aria-label={k.title ?? (typeof k.label === 'string' ? k.label : k.id)}
          onClick={() => {
            if (vibrate && 'vibrate' in navigator) navigator.vibrate(8)
            k.onPress()
          }}
        >
          {k.label}
        </button>
      ))}
    </div>
  )
}
