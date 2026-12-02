import { Rational } from './rational'

/**
 * What a calculator value can be:
 *
 *   q  - an exact rational
 *   pi - an exact rational multiple of π (so sin(π) can be 0, not 1.2e-16)
 *   x  - a plain double, once something irrational got involved
 *
 * Once a value drops to `x` it never goes back to exact.
 */
export type Value = { t: 'q'; q: Rational } | { t: 'pi'; q: Rational } | { t: 'x'; x: number }

export class CalcError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CalcError'
  }
}

// Past this size exact arithmetic gets slow and nobody reads that many digits anyway.
const MAX_EXACT_BITS = 16_000

export function rat(q: Rational): Value {
  return q.bitSize() > MAX_EXACT_BITS ? float(q.toNumber()) : { t: 'q', q }
}

export function piTimes(q: Rational): Value {
  if (q.isZero()) return { t: 'q', q }
  return q.bitSize() > MAX_EXACT_BITS ? float(q.toNumber() * Math.PI) : { t: 'pi', q }
}

export function float(x: number): Value {
  if (Number.isNaN(x)) throw new CalcError('Domain error')
  if (!Number.isFinite(x)) throw new CalcError('Value too large')
  // -0 shows up from things like -1 * 0.0; nobody wants to see it
  return { t: 'x', x: x === 0 ? 0 : x }
}

export const int = (k: number | bigint): Value => rat(Rational.fromInt(k))

export const isExact = (v: Value): boolean => v.t !== 'x'

export function num(v: Value): number {
  if (v.t === 'x') return v.x
  return v.t === 'q' ? v.q.toNumber() : v.q.toNumber() * Math.PI
}

export function isZero(v: Value): boolean {
  return v.t === 'x' ? v.x === 0 : v.q.isZero()
}

/** Source text the parser reads back to the same value. Used for Ans and memory recall. */
export function toSource(v: Value): string {
  if (v.t === 'x') {
    return `approx(${v.x.toPrecision(17).replace(/e\+?/, 'E')})`
  }
  const { n, d } = v.q
  let body = d === 1n ? `${n}` : `${n}÷${d}`
  if (v.t === 'pi') body = d === 1n && n === 1n ? 'π' : `${body}×π`
  return n < 0n || d !== 1n || v.t === 'pi' ? `(${body})` : body
}
