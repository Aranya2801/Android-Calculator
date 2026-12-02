import {
  Binary,
  Calculator as CalcIcon,
  Coins,
  FlaskConical,
  Github,
  HeartPulse,
  History,
  Moon,
  Ruler,
  Settings as SettingsIcon,
  Sun,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { BMICalculator } from './components/BMICalculator'
import { CalculatorMode } from './components/CalculatorMode'
import { CurrencyConverter } from './components/CurrencyConverter'
import { HistoryPanel } from './components/HistoryPanel'
import { ProgrammerMode } from './components/ProgrammerMode'
import { SettingsPanel } from './components/SettingsPanel'
import { UnitConverter } from './components/UnitConverter'
import type { AngleUnit } from './engine'
import { piece } from './hooks/expression'
import { useCalculator } from './hooks/useCalculator'
import { useLocalStorage } from './hooks/useLocalStorage'
import { DEFAULT_SETTINGS, type HistoryEntry, type Mode, type Settings } from './types'

const TABS: { id: Mode; name: string; icon: typeof CalcIcon; wideHidden?: boolean }[] = [
  { id: 'standard', name: 'Standard', icon: CalcIcon },
  { id: 'scientific', name: 'Scientific', icon: FlaskConical },
  { id: 'programmer', name: 'Programmer', icon: Binary },
  { id: 'unit', name: 'Unit', icon: Ruler },
  { id: 'currency', name: 'Currency', icon: Coins },
  { id: 'bmi', name: 'BMI', icon: HeartPulse },
  // on wide screens history and settings live in the right column instead
  { id: 'history', name: 'History', icon: History, wideHidden: true },
  { id: 'settings', name: 'Settings', icon: SettingsIcon, wideHidden: true },
]

const MAX_HISTORY = 100

// keyboard -> [src, label]
const KEYMAP: Record<string, [string, string]> = {
  '+': ['+', '+'],
  '-': ['−', '−'],
  '*': ['×', '×'],
  x: ['×', '×'],
  '/': ['÷', '÷'],
  '^': ['^', '^'],
  '%': ['%', '%'],
  '!': ['!', '!'],
  '(': ['(', '('],
  ')': [')', ')'],
  '.': ['.', '.'],
  ',': ['.', '.'],
  p: ['π', 'π'],
  s: ['sin(', 'sin('],
  c: ['cos(', 'cos('],
  t: ['tan(', 'tan('],
  l: ['ln(', 'ln('],
  r: ['√', '√'],
}

export default function App() {
  const [settings, setSettings] = useLocalStorage<Settings>('calc.settings', DEFAULT_SETTINGS)
  const [mode, setMode] = useLocalStorage<Mode>('calc.mode', 'standard')
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>('calc.history', [])
  const [lastCalcMode, setLastCalcMode] = useState<Mode>(mode === 'scientific' ? 'scientific' : 'standard')

  const updateSettings = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }))
  const angle = settings.angle

  const onResult = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'at'>) => {
      const full: HistoryEntry = { ...entry, id: crypto.randomUUID?.() ?? String(Math.random()), at: Date.now() }
      setHistory((h) => [full, ...h].slice(0, MAX_HISTORY))
    },
    [setHistory],
  )

  const calc = useCalculator({ settings, mode, angle, onResult })

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
  }, [settings.theme])

  useEffect(() => {
    if (mode === 'standard' || mode === 'scientific') setLastCalcMode(mode)
  }, [mode])

  // physical keyboard, only while a calculator keypad is on screen
  useEffect(() => {
    if (mode !== 'standard' && mode !== 'scientific') return
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA') return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key
      if (/^[0-9]$/.test(k)) calc.press(piece(k))
      else if (k === 'Enter' || k === '=') calc.evaluate()
      else if (k === 'Backspace') calc.del()
      else if (k === 'Escape' || k === 'Delete') calc.clear()
      else if (k in KEYMAP) calc.press(piece(...KEYMAP[k]))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, calc])

  function recall(entry: HistoryEntry) {
    calc.insertValue(entry.source, entry.result)
    if (mode !== 'standard' && mode !== 'scientific') setMode(lastCalcMode)
  }

  const setAngle = (a: AngleUnit) => updateSettings({ angle: a })
  const dark = settings.theme === 'dark' || settings.theme === 'amoled'

  let content: React.ReactNode
  switch (mode) {
    case 'standard':
    case 'scientific':
      content = (
        <CalculatorMode
          calc={calc}
          scientific={mode === 'scientific'}
          angle={angle}
          onAngle={setAngle}
          settings={settings}
        />
      )
      break
    case 'programmer':
      content = <ProgrammerMode vibrate={settings.vibrate} />
      break
    case 'unit':
      content = <UnitConverter settings={settings} />
      break
    case 'currency':
      content = <CurrencyConverter />
      break
    case 'bmi':
      content = <BMICalculator />
      break
    case 'history':
      content = <HistoryPanel history={history} onRecall={recall} onClear={() => setHistory([])} />
      break
    case 'settings':
      content = <SettingsPanel settings={settings} onChange={updateSettings} />
      break
  }

  return (
    <div className="mx-auto flex min-h-full max-w-7xl flex-col px-3 pb-6 sm:px-5">
      <header className="flex items-center justify-between py-3">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-7 w-7" />
          <h1 className="font-display text-lg font-semibold">Android Calculator</h1>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="https://github.com/Aranya2801/Android-Calculator"
            className="rounded-lg p-2 text-muted hover:text-ink"
            aria-label="Source on GitHub"
          >
            <Github size={18} />
          </a>
          <button
            className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-sm"
            onClick={() => updateSettings({ theme: dark ? 'light' : 'dark' })}
            aria-label="Toggle light and dark theme"
          >
            {dark ? <Moon size={14} /> : <Sun size={14} />}
            {dark ? 'Dark' : 'Light'}
          </button>
        </div>
      </header>

      <nav className="scrollbar-thin mb-3 flex gap-1 overflow-x-auto border-b border-[var(--border)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setMode(t.id)}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm ${
              t.wideHidden ? 'xl:hidden' : ''
            } ${mode === t.id ? 'border-accent font-semibold text-accent' : 'border-transparent text-muted hover:text-ink'}`}
          >
            <t.icon size={15} />
            {t.name}
          </button>
        ))}
      </nav>

      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[13rem_minmax(0,1fr)_20rem]">
        <aside className="hidden flex-col gap-3 xl:flex">
          <Sidebar memory={calc.memory ? calc.memoryNumber : null} />
        </aside>
        <main className="mx-auto w-full max-w-xl xl:max-w-none">{content}</main>
        <aside className="hidden flex-col gap-4 xl:flex">
          <HistoryPanel history={history} onRecall={recall} onClear={() => setHistory([])} compact />
          <SettingsPanel settings={settings} onChange={updateSettings} />
        </aside>
      </div>
    </div>
  )
}

function Sidebar({ memory }: { memory: number | null }) {
  const shortcuts: [string, string][] = [
    ['0–9 . ( )', 'Input'],
    ['+ − * / ^', 'Operators'],
    ['Enter', 'Equals'],
    ['Backspace', 'Delete'],
    ['Esc', 'Clear'],
    ['s c t', 'sin cos tan'],
    ['l r p', 'ln √ π'],
  ]
  return (
    <>
      <section className="panel p-4 text-sm">
        <h2 className="mb-1 font-semibold">Memory</h2>
        <p className="num text-muted">{memory === null ? 'empty' : memory.toPrecision(10).replace(/\.?0+$/, '')}</p>
      </section>
      <section className="panel p-4 text-sm">
        <h2 className="mb-2 font-semibold">Keyboard</h2>
        <dl className="space-y-1.5">
          {shortcuts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2">
              <dt className="num rounded bg-surface-2 px-1.5 text-xs leading-5">{k}</dt>
              <dd className="text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
