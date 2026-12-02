import type { Value } from './value'

export type Grouping = 'en' | 'eu' | 'space' | 'in' | 'none'

export interface FormatOptions {
  precision: number // significant digits shown
  grouping: Grouping
}

export interface Formatted {
  text: string
  /** true when the digits on screen are the complete value, nothing rounded away */
  complete: boolean
}

const SEPARATORS: Record<Grouping, [string, string]> = {
  en: [',', '.'],
  eu: ['.', ','],
  space: [' ', '.'],
  in: [',', '.'],
  none: ['', '.'],
}

/** Number of decimal digits in a positive bigint. */
const digitCount = (x: bigint): number => x.toString().length

/**
 * Splits a value into sign, significant digits and decimal exponent,
 * rounded to `p` digits. value = d1.d2d3... × 10^exp
 */
function decompose(v: Value, p: number): { neg: boolean; digits: string; exp: number; complete: boolean } {
  if (v.t === 'x' || v.t === 'pi') {
    const x = v.t === 'x' ? v.x : v.q.toNumber() * Math.PI
    if (x === 0) return { neg: false, digits: '0', exp: 0, complete: true }
    const [m, e] = Math.abs(x)
      .toExponential(p - 1)
      .split('e')
    return { neg: x < 0, digits: m.replace('.', ''), exp: parseInt(e, 10), complete: false }
  }

  const { n, d } = v.q
  if (n === 0n) return { neg: false, digits: '0', exp: 0, complete: true }
  const a = n < 0n ? -n : n

  // exponent of the leading digit: 10^e <= a/d < 10^(e+1)
  let e = digitCount(a) - digitCount(d)
  const below = e >= 0 ? a < d * 10n ** BigInt(e) : a * 10n ** BigInt(-e) < d
  if (below) e--

  const shift = p - 1 - e
  const top = shift >= 0 ? a * 10n ** BigInt(shift) : a
  const bottom = shift >= 0 ? d : d * 10n ** BigInt(-shift)
  let q = top / bottom
  const rem = top % bottom
  if (rem * 2n >= bottom) q += 1n // round half up
  if (digitCount(q) > p) {
    q /= 10n
    e++
  }
  return { neg: n < 0n, digits: q.toString(), exp: e, complete: rem === 0n }
}

function groupInt(int: string, style: Grouping): string {
  const sep = SEPARATORS[style][0]
  if (!sep || int.length <= 3) return int
  if (style === 'in') {
    // 12,34,56,789 - last group of three, then pairs
    const last = int.slice(-3)
    const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, sep)
    return `${rest}${sep}${last}`
  }
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, sep)
}

export function formatValue(v: Value, opts: FormatOptions): Formatted {
  const p = Math.max(1, Math.min(opts.precision, 17))
  const { neg, digits: raw, exp, complete } = decompose(v, p)
  const digits = raw.replace(/0+$/, '') || '0'
  const [, dot] = SEPARATORS[opts.grouping]
  const sign = neg ? '−' : ''

  // scientific notation once the number doesn't fit in p digits, or is tiny
  if (exp >= p || exp < -9) {
    const mant = digits.length > 1 ? `${digits[0]}${dot}${digits.slice(1)}` : digits
    return { text: `${sign}${mant}E${exp}`, complete }
  }

  let int: string
  let frac: string
  if (exp >= 0) {
    int = digits.slice(0, exp + 1).padEnd(exp + 1, '0')
    frac = digits.slice(exp + 1)
  } else {
    int = '0'
    frac = '0'.repeat(-exp - 1) + digits
  }
  const text = sign + groupInt(int, opts.grouping) + (frac ? dot + frac : '')
  return { text, complete }
}

/** Plain machine-friendly text (no grouping, ASCII minus) for the clipboard. */
export function formatPlain(v: Value, precision = 15): string {
  return formatValue(v, { precision, grouping: 'none' }).text.replace('−', '-')
}

/**
 * Fraction form for exact non-integer results, e.g. "1/3" or "2π/3".
 * Returns null when there is nothing interesting to show.
 */
export function fractionText(v: Value): string | null {
  if (v.t === 'x') return null
  const { n, d } = v.q
  if (v.t === 'q' && d === 1n) return null
  if (d > 1_000_000n || (n < 0n ? -n : n) > 1_000_000_000n) return null
  const sign = n < 0n ? '−' : ''
  const a = n < 0n ? -n : n
  if (v.t === 'pi') {
    const top = a === 1n ? 'π' : `${a}π`
    return d === 1n ? `${sign}${top}` : `${sign}${top}/${d}`
  }
  return `${sign}${a}/${d}`
}
