import { Delete } from 'lucide-react'
import { useState } from 'react'
import { toSource, type AngleUnit } from '../engine'
import { piece } from '../hooks/expression'
import type { Calculator } from '../hooks/useCalculator'
import type { Settings } from '../types'
import { Display } from './Display'
import { Keypad, type KeyDef } from './Keypad'

interface Props {
  calc: Calculator
  scientific: boolean
  angle: AngleUnit
  onAngle: (a: AngleUnit) => void
  settings: Settings
}

const NEXT_ANGLE: Record<AngleUnit, AngleUnit> = { deg: 'rad', rad: 'grad', grad: 'deg' }

// [src, display label]
type Ins = [string, string]

export function CalculatorMode({ calc, scientific, angle, onAngle, settings }: Props) {
  const [second, setSecond] = useState(false)
  const [hyp, setHyp] = useState(false)

  const ins = ([src, label]: Ins, key = label): KeyDef => ({
    id: key,
    label: key,
    onPress: () => calc.press(piece(src, label)),
  })

  const digit = (d: string): KeyDef => ({ ...ins([d, d]), id: `d${d}` })
  const op = (src: string, label = src, title?: string): KeyDef => ({ ...ins([src, label], label), tone: 'op', title })

  const mainKeys: KeyDef[] = [
    { id: 'ac', label: 'AC', tone: 'danger', onPress: calc.clear, title: 'Clear all' },
    { id: 'del', label: <Delete size={20} />, tone: 'func', onPress: calc.del, title: 'Backspace' },
    op('%', '%', 'Percent'),
    op('÷', '÷', 'Divide'),
    digit('7'),
    digit('8'),
    digit('9'),
    op('×', '×', 'Multiply'),
    digit('4'),
    digit('5'),
    digit('6'),
    op('−', '−', 'Subtract'),
    digit('1'),
    digit('2'),
    digit('3'),
    op('+', '+', 'Add'),
    { id: 'neg', label: '+/−', onPress: calc.negate, title: 'Change sign' },
    digit('0'),
    { ...ins(['.', '.']), id: 'dot' },
    { id: 'eq', label: '=', tone: 'accent', onPress: calc.evaluate, title: 'Equals' },
  ]

  const trig = (name: 'sin' | 'cos' | 'tan'): KeyDef => {
    const fn = (second ? 'a' : '') + name + (hyp ? 'h' : '')
    const label = name + (hyp ? 'h' : '') + (second ? '⁻¹' : '')
    return { ...ins([`${fn}(`, `${label}(`], label), tone: 'func', id: name }
  }

  const alt = (on: boolean, a: Ins, b: Ins, keyA: string, keyB: string): KeyDef =>
    on ? { ...ins(b, keyB), tone: 'func', id: keyA } : { ...ins(a, keyA), tone: 'func', id: keyA }

  const sciKeys: KeyDef[] = [
    { id: '2nd', label: '2nd', tone: second ? 'active' : 'func', onPress: () => setSecond((s) => !s) },
    { id: 'hyp', label: 'hyp', tone: hyp ? 'active' : 'func', onPress: () => setHyp((h) => !h) },
    {
      id: 'angle',
      label: angle.toUpperCase(),
      tone: 'func',
      onPress: () => onAngle(NEXT_ANGLE[angle]),
      title: 'Angle unit',
    },
    { ...ins(['(', '(']), id: 'lp' },
    { ...ins([')', ')']), id: 'rp' },
    trig('sin'),
    trig('cos'),
    trig('tan'),
    alt(second, ['ln(', 'ln('], ['exp(', 'e^('], 'ln', 'eˣ'),
    alt(second, ['log(', 'log('], ['10^(', '10^('], 'log', '10ˣ'),
    alt(second, ['²', '²'], ['abs(', 'abs('], 'x²', '|x|'),
    alt(second, ['³', '³'], ['^(1÷', '^(1/'], 'x³', 'ʸ√x'),
    alt(second, ['^', '^'], ['E', 'E'], 'xʸ', 'EE'),
    alt(second, ['√', '√'], ['log2(', 'log₂('], '√', 'log₂'),
    alt(second, ['∛', '∛'], ['^(−1)', '⁻¹'], '∛', '1/x'),
    { ...ins(['!', '!'], 'n!'), tone: 'func' },
    { ...ins(['nPr(', 'nPr('], 'nPr'), tone: 'func' },
    { ...ins(['nCr(', 'nCr('], 'nCr'), tone: 'func' },
    { ...ins([',', ', '], ','), id: 'comma', title: 'Argument separator' },
    {
      id: 'ans',
      label: 'Ans',
      tone: 'func',
      disabled: !calc.answer,
      onPress: () => calc.answer && calc.insertValue(`(${toSource(calc.answer)})`, 'Ans'),
    },
    { ...ins(['π', 'π']), tone: 'func' },
    { ...ins(['e', 'e']), tone: 'func', id: 'e-const' },
    { ...ins(['φ', 'φ']), tone: 'func' },
    { ...ins(['rand', 'rand'], 'Rand'), tone: 'func' },
    { ...ins(['×10^(', '×10^('], '×10ˣ'), tone: 'func' },
  ]

  const memKeys: KeyDef[] = (['MC', 'MR', 'MS', 'M+', 'M-'] as const).map((m) => ({
    id: m,
    label: m === 'M-' ? 'M−' : m,
    tone: 'func',
    disabled: (m === 'MC' || m === 'MR') && !calc.memory,
    onPress: () => calc.memoryOp(m),
  }))

  const badges = [
    ...(scientific ? [angle] : []),
    ...(second ? ['2nd'] : []),
    ...(hyp ? ['hyp'] : []),
    ...(calc.memory ? ['M'] : []),
  ]

  const showingResult = !!calc.result
  const main = showingResult ? calc.result!.text : calc.expressionText
  const exprLine = showingResult ? `${calc.expressionText} =` : ''
  const sub = showingResult ? calc.fraction : calc.preview
  // ≈ only when floating point was actually involved; 1/3 is exact, just shown rounded
  const approximate = showingResult && calc.answer?.t === 'x'

  return (
    <div className="flex flex-col gap-3">
      <Display
        expression={exprLine}
        main={main}
        sub={sub}
        error={calc.error}
        approximate={approximate}
        badges={badges}
        copyText={showingResult ? calc.result!.text : undefined}
      />
      {scientific && (
        <>
          <Keypad keys={memKeys} columns={5} small vibrate={settings.vibrate} />
          <Keypad keys={sciKeys} columns={5} small vibrate={settings.vibrate} />
        </>
      )}
      <Keypad keys={mainKeys} columns={4} vibrate={settings.vibrate} />
    </div>
  )
}
