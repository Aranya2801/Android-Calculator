import { Delete } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CalcError } from '../engine'
import {
  BASE_DIGITS,
  evaluateInt,
  groupDigits,
  toBase,
  toUnsigned,
  wrap,
  type Base,
  type WordSize,
} from '../engine/programmer'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { Display } from './Display'
import { Keypad, type KeyDef } from './Keypad'

const BASES: { base: Base; name: string }[] = [
  { base: 16, name: 'HEX' },
  { base: 10, name: 'DEC' },
  { base: 8, name: 'OCT' },
  { base: 2, name: 'BIN' },
]
const WORDS: { bits: WordSize; name: string }[] = [
  { bits: 64, name: 'QWORD' },
  { bits: 32, name: 'DWORD' },
  { bits: 16, name: 'WORD' },
  { bits: 8, name: 'BYTE' },
]

function tryEval(expr: string, base: Base, bits: WordSize): { value: bigint | null; error: string | null } {
  if (!expr.trim()) return { value: 0n, error: null }
  try {
    return { value: evaluateInt(expr, base, bits), error: null }
  } catch (e) {
    return { value: null, error: e instanceof CalcError ? e.message : 'Error' }
  }
}

export function ProgrammerMode({ vibrate }: { vibrate: boolean }) {
  const [base, setBase] = useLocalStorage<Base>('calc.prog.base', 10)
  const [bits, setBits] = useLocalStorage<WordSize>('calc.prog.bits', 64)
  const [expr, setExpr] = useState('')
  const [shownExpr, setShownExpr] = useState('') // expression line after "="
  const [error, setError] = useState<string | null>(null)

  const live = useMemo(() => tryEval(expr, base, bits), [expr, base, bits])
  const value = live.value ?? 0n

  const add = (s: string) => {
    setError(null)
    setShownExpr('')
    // a lone 0 gets replaced by the first digit instead of turning into "0FF"
    setExpr((e) => (e === '0' && /^[0-9A-F]$/.test(s) ? s : e + s))
  }

  function setValue(v: bigint, b = base, w = bits) {
    setExpr(toBase(wrap(v, w), b, w))
    setError(null)
  }

  function changeBase(b: Base) {
    if (live.value !== null && expr.trim()) setExpr(toBase(live.value, b, bits))
    else setExpr('')
    setBase(b)
  }

  function changeBits(w: WordSize) {
    setBits(w)
    if (live.value !== null) setValue(live.value, base, w)
  }

  function equals() {
    const r = tryEval(expr, base, bits)
    if (r.error) return setError(r.error)
    setShownExpr(expr + ' =')
    setValue(r.value!)
  }

  const digits = BASE_DIGITS[base]
  const d = (c: string): KeyDef => ({ id: c, label: c, onPress: () => add(c), disabled: !digits.includes(c) })
  const w = (name: string, title?: string): KeyDef => ({
    id: name,
    label: name,
    tone: 'func',
    title,
    onPress: () => add(name === 'NOT' ? 'NOT ' : ` ${name} `),
  })
  const o = (label: string, src = label): KeyDef => ({ id: label, label, tone: 'op', onPress: () => add(src) })

  const keys: KeyDef[] = [
    w('AND'),
    w('OR'),
    w('XOR'),
    w('NOT', 'Bitwise NOT'),
    w('NAND'),
    w('NOR'),
    w('LSH', 'Shift left'),
    w('RSH', 'Arithmetic shift right'),
    w('MOD', 'Remainder'),
    { id: 'ac', label: 'AC', tone: 'danger', onPress: () => (setExpr(''), setShownExpr(''), setError(null)) },
    d('A'),
    d('B'),
    { id: '(', label: '(', onPress: () => add('(') },
    { id: ')', label: ')', onPress: () => add(')') },
    {
      id: 'del',
      label: <Delete size={18} />,
      tone: 'func',
      onPress: () =>
        setExpr((e) =>
          e
            .trimEnd()
            .replace(/(AND|NAND|NOR|XOR|OR|NOT|LSH|RSH|MOD)$|.$/, '')
            .trimEnd(),
        ),
    },
    d('C'),
    d('7'),
    d('8'),
    d('9'),
    o('÷'),
    d('D'),
    d('4'),
    d('5'),
    d('6'),
    o('×'),
    d('E'),
    d('1'),
    d('2'),
    d('3'),
    o('−'),
    d('F'),
    { id: 'neg', label: '+/−', onPress: () => live.value !== null && setValue(-live.value) },
    d('0'),
    o('+'),
    { id: 'eq', label: '=', tone: 'accent', onPress: equals },
  ]

  const unsigned = toUnsigned(value, bits)

  return (
    <div className="flex flex-col gap-3">
      <Display
        expression={shownExpr}
        main={/^-?[0-9A-F]+$/.test(expr) ? groupDigits(expr, base) : expr.replace(/\s+/g, ' ').trim() || '0'}
        sub={live.value !== null && expr && !shownExpr ? groupDigits(toBase(value, base, bits), base) : null}
        error={error}
        badges={[BASES.find((b) => b.base === base)!.name, WORDS.find((x) => x.bits === bits)!.name]}
        copyText={toBase(value, base, bits)}
      />

      <div className="panel divide-y divide-[var(--border)] text-sm">
        {BASES.map((b) => (
          <button
            key={b.base}
            onClick={() => changeBase(b.base)}
            className={`flex w-full items-center gap-3 px-4 py-2 text-left ${b.base === base ? 'text-accent' : ''}`}
          >
            <span className="w-10 font-semibold">{b.name}</span>
            <span className="num flex-1 truncate text-right">{groupDigits(toBase(value, b.base, bits), b.base)}</span>
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        {WORDS.map((x) => (
          <button
            key={x.bits}
            onClick={() => changeBits(x.bits)}
            className={`key key-sm flex-1 text-sm ${x.bits === bits ? '' : 'opacity-60'}`}
            style={x.bits === bits ? { background: 'var(--accent)', color: 'var(--accent-text)' } : undefined}
          >
            {x.name}
          </button>
        ))}
      </div>

      <BitGrid bits={bits} value={unsigned} onToggle={(i) => setValue(wrap(unsigned ^ (1n << BigInt(i)), bits))} />

      <Keypad keys={keys} columns={5} small vibrate={vibrate} />
    </div>
  )
}

/** Clickable bit view, most significant bit first, nibbles grouped. */
function BitGrid({ bits, value, onToggle }: { bits: WordSize; value: bigint; onToggle: (i: number) => void }) {
  const rows: number[][] = []
  for (let hi = bits - 1; hi >= 0; hi -= 32) {
    const row: number[] = []
    for (let i = hi; i > hi - 32 && i >= 0; i--) row.push(i)
    rows.push(row)
  }
  return (
    <div className="panel num space-y-1 px-3 py-2 text-xs">
      {rows.map((row) => (
        <div key={row[0]} className="flex flex-wrap justify-between gap-y-1">
          {chunk(row, 4).map((nib) => (
            <div key={nib[0]} className="flex flex-col items-center">
              <div className="flex">
                {nib.map((i) => (
                  <button
                    key={i}
                    onClick={() => onToggle(i)}
                    className={`w-3.5 text-center ${(value >> BigInt(i)) & 1n ? 'text-accent' : 'text-muted'}`}
                    title={`bit ${i}`}
                  >
                    {String((value >> BigInt(i)) & 1n)}
                  </button>
                ))}
              </div>
              <span className="text-[9px] text-muted">{nib[nib.length - 1]}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function chunk<T>(xs: T[], n: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n))
  return out
}
