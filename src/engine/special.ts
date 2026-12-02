import { Rational, exactRoot } from './rational'

// Exact results for the handful of trig/log inputs whose answer is rational.
// Without these, sin(180°) comes out as 1.2246e-16 and tan(45°) as 0.9999999999999999,
// which is exactly the kind of thing people screenshot and laugh at.

const HALF = Rational.of(1n, 2n)
const ONE = Rational.ONE
const ZERO = Rational.ZERO

// sin(k * 30°) for k = 0..11. The null slots (60°, 120°, ...) are ±√3/2,
// which is irrational, so those fall through to Math.sin.
// prettier-ignore
const SIN_TWELFTHS: (Rational | null)[] = [
  ZERO, HALF, null, ONE, null, HALF, ZERO, HALF.neg(), null, ONE.neg(), null, HALF.neg(),
]

/** Angle as a fraction of a full turn, reduced to [0, 1). */
function turns(q: Rational, perTurn: bigint): Rational {
  return q.div(Rational.of(perTurn)).mod(ONE)
}

function asTwelfth(t: Rational): number | null {
  const k = t.mul(Rational.of(12n))
  return k.isInteger() ? Number(k.n) : null
}

export function exactSin(q: Rational, perTurn: bigint): Rational | null {
  const k = asTwelfth(turns(q, perTurn))
  return k === null ? null : SIN_TWELFTHS[k]
}

export function exactCos(q: Rational, perTurn: bigint): Rational | null {
  // cos(x) = sin(x + quarter turn)
  return exactSin(q.add(Rational.of(perTurn, 4n)), perTurn)
}

/** tan is rational at multiples of 45°. Returns 'pole' at 90° + k·180°. */
export function exactTan(q: Rational, perTurn: bigint): Rational | 'pole' | null {
  const t = turns(q, perTurn).mul(Rational.of(8n))
  if (!t.isInteger()) return null
  const k = Number(t.n) % 4 // tan has period of half a turn = 4 eighths
  return [ZERO, ONE, 'pole' as const, ONE.neg()][k]
}

/** Inverse trig with a rational answer in degrees-like units (perTurn = 360 or 400). */
export function exactAsin(v: Rational, perTurn: bigint): Rational | null {
  const quarter = Rational.of(perTurn, 4n)
  const twelfth = Rational.of(perTurn, 12n)
  if (v.isZero()) return ZERO
  if (v.eq(ONE)) return quarter
  if (v.eq(ONE.neg())) return quarter.neg()
  if (v.eq(HALF)) return twelfth
  if (v.eq(HALF.neg())) return twelfth.neg()
  return null
}

export function exactAcos(v: Rational, perTurn: bigint): Rational | null {
  const s = exactAsin(v, perTurn)
  return s === null ? null : Rational.of(perTurn, 4n).sub(s)
}

export function exactAtan(v: Rational, perTurn: bigint): Rational | null {
  const eighth = Rational.of(perTurn, 8n)
  if (v.isZero()) return ZERO
  if (v.eq(ONE)) return eighth
  if (v.eq(ONE.neg())) return eighth.neg()
  return null
}

/** log_b(q) when q is an exact integer power of b (including negative powers). */
export function exactLog(q: Rational, base: bigint): Rational | null {
  if (q.sign() <= 0) return null
  if (q.n !== 1n && q.d !== 1n) return null
  // 1/1000 is 10^-3, so work on whichever side isn't 1
  const flip = q.n === 1n
  let x = flip ? q.d : q.n
  let k = 0n
  while (x > 1n && x % base === 0n) {
    x /= base
    k++
  }
  if (x !== 1n) return null
  return Rational.of(flip ? -k : k)
}

/** x^(p/q) with exact result when the root comes out rational, otherwise null. */
export function exactPow(base: Rational, e: Rational): Rational | null {
  if (e.isInteger()) {
    const k = e.n < 0n ? -e.n : e.n
    // rough output size check, so 9^9^9 doesn't freeze the tab
    const bits = (base.bitSize() + 1) * Number(k)
    if (k > 100_000n || bits > 64_000) return null
    if (base.isZero() && e.n < 0n) return null
    return base.powInt(e.n)
  }
  if (e.d > 64n) return null
  const r = exactRoot(base, Number(e.d))
  return r === null ? null : exactPow(r, Rational.of(e.n))
}

// Gamma for x! with non-integer x. Stirling's series for ln Γ is very accurate once x is
// large, so shift x up past 15 with the recurrence Γ(x) = Γ(x + 1) / x and come back down.
const STIRLING = [1 / 12, -1 / 360, 1 / 1260, -1 / 1680, 1 / 1188, -691 / 360360, 1 / 156]

function lnGammaLarge(x: number): number {
  let sum = 0
  let pow = x
  const x2 = x * x
  for (const c of STIRLING) {
    sum += c / pow
    pow *= x2
  }
  return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + sum
}

export function gamma(x: number): number {
  // reflection formula for the left half
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x))
  let shift = 1
  while (x < 15) {
    shift *= x
    x += 1
  }
  return Math.exp(lnGammaLarge(x)) / shift
}

export function factorialBig(n: bigint): bigint {
  let r = 1n
  for (let i = 2n; i <= n; i++) r *= i
  return r
}
