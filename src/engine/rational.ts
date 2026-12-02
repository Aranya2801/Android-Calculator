// Exact rational numbers on top of BigInt.
//
// Every value is kept as n/d with d > 0 and gcd(n, d) = 1. Calculator input
// is always a finite decimal, so it can be represented exactly here; that is
// the whole reason this file exists (0.1 + 0.2 really is 3/10).

export class Rational {
  readonly n: bigint
  readonly d: bigint

  private constructor(n: bigint, d: bigint) {
    this.n = n
    this.d = d
  }

  static of(n: bigint, d: bigint = 1n): Rational {
    if (d === 0n) throw new RangeError('zero denominator')
    if (d < 0n) {
      n = -n
      d = -d
    }
    const g = gcd(n < 0n ? -n : n, d)
    return g === 1n ? new Rational(n, d) : new Rational(n / g, d / g)
  }

  static readonly ZERO = new Rational(0n, 1n)
  static readonly ONE = new Rational(1n, 1n)

  static fromInt(x: number | bigint): Rational {
    return new Rational(BigInt(x), 1n)
  }

  /** Parses "12", "0.125", "1.5E-3", ".5". Returns null on garbage. */
  static parse(src: string): Rational | null {
    const m = /^(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(src)
    if (!m || (m[1] === '' && (m[2] ?? '') === '')) return null
    const intPart = m[1] || '0'
    const frac = m[2] ?? ''
    const exp = m[3] ? parseInt(m[3], 10) - frac.length : -frac.length
    if (Math.abs(exp) > 5000) return null
    const digits = BigInt(intPart + frac)
    return exp >= 0 ? Rational.of(digits * 10n ** BigInt(exp)) : Rational.of(digits, 10n ** BigInt(-exp))
  }

  /** Exact conversion of a double. Only used when an approximate value has to re-enter exact math. */
  static fromNumber(x: number): Rational {
    if (!Number.isFinite(x)) throw new RangeError('not finite')
    if (Number.isInteger(x)) return Rational.of(BigInt(x))
    const [mant, exp] = x.toExponential(16).split('e')
    return Rational.parse(mant.replace('-', '') + 'e' + exp)!.mulSign(x < 0 ? -1 : 1)
  }

  private mulSign(s: number): Rational {
    return s < 0 ? this.neg() : this
  }

  isZero(): boolean {
    return this.n === 0n
  }
  isInteger(): boolean {
    return this.d === 1n
  }
  sign(): number {
    return this.n === 0n ? 0 : this.n < 0n ? -1 : 1
  }

  neg(): Rational {
    return new Rational(-this.n, this.d)
  }
  abs(): Rational {
    return this.n < 0n ? this.neg() : this
  }
  add(o: Rational): Rational {
    if (this.d === o.d) return Rational.of(this.n + o.n, this.d)
    return Rational.of(this.n * o.d + o.n * this.d, this.d * o.d)
  }
  sub(o: Rational): Rational {
    return this.add(o.neg())
  }
  mul(o: Rational): Rational {
    return Rational.of(this.n * o.n, this.d * o.d)
  }
  div(o: Rational): Rational {
    if (o.n === 0n) throw new RangeError('division by zero')
    return Rational.of(this.n * o.d, this.d * o.n)
  }
  inv(): Rational {
    return Rational.ONE.div(this)
  }

  /** Integer power. Caller is responsible for keeping the exponent sane. */
  powInt(e: bigint): Rational {
    if (e === 0n) return Rational.ONE
    if (e < 0n) return this.inv().powInt(-e)
    return Rational.of(this.n ** e, this.d ** e)
  }

  cmp(o: Rational): number {
    const l = this.n * o.d
    const r = o.n * this.d
    return l < r ? -1 : l > r ? 1 : 0
  }
  eq(o: Rational): boolean {
    return this.n === o.n && this.d === o.d
  }

  floor(): bigint {
    const q = this.n / this.d
    return this.n < 0n && q * this.d !== this.n ? q - 1n : q
  }

  /** Remainder modulo m, always in [0, m). */
  mod(m: Rational): Rational {
    const q = this.div(m).floor()
    return this.sub(m.mul(Rational.of(q)))
  }

  /** Rough size in bits, used to decide when exact math is getting too expensive. */
  bitSize(): number {
    return bitLength(this.n) + bitLength(this.d)
  }

  /** True when the decimal expansion terminates (denominator is 2^a * 5^b). */
  isTerminating(): boolean {
    let d = this.d
    while (d % 2n === 0n) d /= 2n
    while (d % 5n === 0n) d /= 5n
    return d === 1n
  }

  toNumber(): number {
    const { n, d } = this
    const safe = BigInt(Number.MAX_SAFE_INTEGER)
    if (n <= safe && n >= -safe && d <= safe) return Number(n) / Number(d)
    // Big operands: scale so the quotient keeps ~20 significant digits, then let parseFloat round.
    const shift = bitLength(d) - bitLength(n < 0n ? -n : n) + 70
    const q = shift >= 0 ? (n << BigInt(shift)) / d : n / (d << BigInt(-shift))
    return Number(q) * Math.pow(2, -shift)
  }

  toString(): string {
    return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`
  }
}

export function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b]
  return a
}

export function bitLength(x: bigint): number {
  if (x < 0n) x = -x
  return x === 0n ? 0 : x.toString(2).length
}

/** floor(x^(1/k)) for x >= 0, by Newton iteration on BigInt. */
export function iroot(x: bigint, k: number): bigint {
  if (x < 0n) throw new RangeError('negative radicand')
  if (x < 2n) return x
  const K = BigInt(k)
  // initial guess from the bit length, always >= the true root
  let r = 1n << BigInt(Math.ceil(bitLength(x) / k))
  for (;;) {
    const next = ((K - 1n) * r + x / r ** (K - 1n)) / K
    if (next >= r) return r
    r = next
  }
}

/** Exact k-th root of a rational, or null when the root is irrational. */
export function exactRoot(q: Rational, k: number): Rational | null {
  const neg = q.n < 0n
  if (neg && k % 2 === 0) return null
  const n = neg ? -q.n : q.n
  const rn = iroot(n, k)
  if (rn ** BigInt(k) !== n) return null
  const rd = iroot(q.d, k)
  if (rd ** BigInt(k) !== q.d) return null
  return Rational.of(neg ? -rn : rn, rd)
}
