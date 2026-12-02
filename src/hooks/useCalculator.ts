import { useCallback, useMemo, useState } from 'react'
import { calculate, formatValue, fractionText, num, toSource, type AngleUnit, type Value } from '../engine'
import type { HistoryEntry, Mode, Piece, Settings } from '../types'
import { append, backspace, groupExpression, piece, toLabel, toSource as piecesSource, toggleSign } from './expression'

export type MemoryOp = 'MC' | 'MR' | 'MS' | 'M+' | 'M-'

interface Options {
  settings: Settings
  mode: Mode
  angle: AngleUnit
  onResult: (entry: Omit<HistoryEntry, 'id' | 'at'>) => void
}

const SEPARATOR: Record<Settings['grouping'], string> = { en: ',', eu: '.', space: ' ', in: ',', none: '' }

/**
 * All of the standard/scientific calculator state.
 *
 * The expression is a list of pieces instead of a string so that backspace
 * removes "sin(" in one go, and so recalled values can carry their exact
 * source (e.g. "(1÷3)") while the screen shows 0.333333333333.
 */
export function useCalculator({ settings, mode, angle, onResult }: Options) {
  const [pieces, setPieces] = useState<Piece[]>([])
  const [answer, setAnswer] = useState<Value | null>(null)
  const [justEvaluated, setJustEvaluated] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [memory, setMemory] = useState<Value | null>(null)

  const fmt = useCallback(
    (v: Value) => formatValue(v, { precision: settings.precision, grouping: settings.grouping }),
    [settings.precision, settings.grouping],
  )

  const answerPiece = useCallback((v: Value): Piece => ({ src: toSource(v), label: fmt(v).text }), [fmt])

  const source = piecesSource(pieces)

  // live preview while typing, like the Android calculator's grey second line
  const preview = useMemo(() => {
    if (justEvaluated || pieces.length < 2) return null
    const r = calculate(source, { angle })
    if (!r.ok) return null
    const text = fmt(r.value).text
    return text === toLabel(pieces) ? null : text
  }, [source, pieces, angle, fmt, justEvaluated])

  const press = useCallback(
    (p: Piece) => {
      setError(null)
      setPieces((prev) => {
        const startFresh = justEvaluated && !['+', '−', '×', '÷', '^', '²', '³', '!', '%'].includes(p.src)
        if (startFresh) return append([], p)
        if (justEvaluated && answer) return append([answerPiece(answer)], p)
        return append(prev, p, answer ? answerPiece(answer) : undefined)
      })
      setJustEvaluated(false)
    },
    [justEvaluated, answer, answerPiece],
  )

  const clear = useCallback(() => {
    setPieces([])
    setError(null)
    setJustEvaluated(false)
  }, [])

  const del = useCallback(() => {
    setError(null)
    setJustEvaluated(false)
    setPieces((prev) => backspace(prev))
  }, [])

  const negate = useCallback(() => {
    setError(null)
    if (justEvaluated && answer) {
      const r = calculate(`−${toSource(answer)}`, { angle })
      if (r.ok) {
        setAnswer(r.value)
        setPieces([answerPiece(r.value)])
      }
      setJustEvaluated(false)
      return
    }
    setPieces((prev) => toggleSign(prev))
  }, [justEvaluated, answer, angle, answerPiece])

  const evaluate = useCallback(() => {
    if (pieces.length === 0 || justEvaluated) return
    const r = calculate(source, { angle })
    if (!r.ok) {
      setError(r.error)
      return
    }
    setAnswer(r.value)
    setJustEvaluated(true)
    onResult({
      expression: toLabel(pieces),
      result: fmt(r.value).text,
      source: toSource(r.value),
      mode,
    })
  }, [pieces, justEvaluated, source, angle, fmt, onResult, mode])

  /** Puts a value from history (or anywhere) into the expression. */
  const insertValue = useCallback(
    (src: string, label: string) => {
      const p = piece(src, label)
      if (justEvaluated || pieces.length === 0) {
        setPieces([p])
        setJustEvaluated(false)
      } else {
        setPieces((prev) => [...prev, p])
      }
      setError(null)
    },
    [justEvaluated, pieces.length],
  )

  /** Current value for memory ops: the answer if just evaluated, else the line itself. */
  const currentValue = useCallback((): Value | null => {
    if (justEvaluated && answer) return answer
    if (pieces.length === 0) return null
    const r = calculate(source, { angle })
    return r.ok ? r.value : null
  }, [justEvaluated, answer, pieces.length, source, angle])

  const memoryOp = useCallback(
    (op: MemoryOp) => {
      if (op === 'MC') return setMemory(null)
      if (op === 'MR') {
        if (memory) insertValue(toSource(memory), fmt(memory).text)
        return
      }
      const v = currentValue()
      if (!v) return
      if (op === 'MS' || !memory) {
        setMemory(op === 'M-' ? calcOrNull(`−${toSource(v)}`, angle) : v)
        return
      }
      const sign = op === 'M+' ? '+' : '−'
      setMemory(calcOrNull(`${toSource(memory)}${sign}${toSource(v)}`, angle) ?? memory)
    },
    [memory, currentValue, insertValue, fmt, angle],
  )

  const sep = SEPARATOR[settings.grouping]
  const expressionText = groupExpression(toLabel(pieces), sep)
  const result = justEvaluated && answer ? fmt(answer) : null
  const fraction = justEvaluated && answer && settings.showFraction ? fractionText(answer) : null

  return {
    pieces,
    expressionText,
    preview,
    result,
    fraction,
    error,
    answer,
    justEvaluated,
    memory,
    memoryNumber: memory ? num(memory) : null,
    press,
    clear,
    del,
    negate,
    evaluate,
    insertValue,
    memoryOp,
  }
}

function calcOrNull(src: string, angle: AngleUnit): Value | null {
  const r = calculate(src, { angle })
  return r.ok ? r.value : null
}

export type Calculator = ReturnType<typeof useCalculator>
