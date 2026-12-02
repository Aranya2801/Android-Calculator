import { evaluate, type AngleUnit, type EvalOptions } from './evaluate'
import { parse } from './parser'
import { CalcError, type Value } from './value'

export { CalcError, isExact, num, toSource, type Value } from './value'
export { formatValue, formatPlain, fractionText, type Grouping, type FormatOptions } from './format'
export { Rational } from './rational'
export type { AngleUnit, EvalOptions }

export type CalcResult = { ok: true; value: Value } | { ok: false; error: string }

/** Parse + evaluate. Never throws; errors come back as a message for the display. */
export function calculate(src: string, opts: EvalOptions): CalcResult {
  try {
    return { ok: true, value: evaluate(parse(src), opts) }
  } catch (err) {
    if (err instanceof CalcError) return { ok: false, error: err.message }
    if (err instanceof RangeError) return { ok: false, error: 'Value too large' }
    throw err
  }
}
