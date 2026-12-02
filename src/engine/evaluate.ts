import { Rational, exactRoot } from './rational'
import type { Node } from './parser'
import {
  exactAcos,
  exactAsin,
  exactAtan,
  exactCos,
  exactLog,
  exactPow,
  exactSin,
  exactTan,
  factorialBig,
  gamma,
} from './special'
import { CalcError, float, int, isZero, num, piTimes, rat, type Value } from './value'

export type AngleUnit = 'deg' | 'rad' | 'grad'

export interface EvalOptions {
  angle: AngleUnit
  random?: () => number
}

const HUNDRED = Rational.of(100n)
const PHI = (1 + Math.sqrt(5)) / 2
const MAX_EXACT_FACTORIAL = 1000n

// ---------- arithmetic that keeps exactness when it can ----------

function neg(a: Value): Value {
  return a.t === 'x' ? float(-a.x) : a.t === 'q' ? rat(a.q.neg()) : piTimes(a.q.neg())
}

function add(a: Value, b: Value): Value {
  if (a.t === 'q' && b.t === 'q') return rat(a.q.add(b.q))
  if (a.t === 'pi' && b.t === 'pi') return piTimes(a.q.add(b.q))
  // 0 + kπ stays exact
  if (a.t === 'pi' && b.t === 'q' && b.q.isZero()) return a
  if (b.t === 'pi' && a.t === 'q' && a.q.isZero()) return b
  return float(num(a) + num(b))
}

function mul(a: Value, b: Value): Value {
  if (a.t === 'q' && b.t === 'q') return rat(a.q.mul(b.q))
  if (a.t === 'pi' && b.t === 'q') return piTimes(a.q.mul(b.q))
  if (a.t === 'q' && b.t === 'pi') return piTimes(a.q.mul(b.q))
  return float(num(a) * num(b))
}

function div(a: Value, b: Value): Value {
  if (isZero(b)) throw new CalcError("Can't divide by 0")
  if (a.t === 'q' && b.t === 'q') return rat(a.q.div(b.q))
  if (a.t === 'pi' && b.t === 'q') return piTimes(a.q.div(b.q))
  if (a.t === 'pi' && b.t === 'pi') return rat(a.q.div(b.q))
  return float(num(a) / num(b))
}

function pow(a: Value, b: Value): Value {
  if (isZero(a) && isZero(b)) return int(1)
  if (isZero(a) && num(b) < 0) throw new CalcError("Can't divide by 0")
  if (a.t === 'q' && b.t === 'q') {
    const r = exactPow(a.q, b.q)
    if (r) return rat(r)
    // negative base with a rational exponent: real only when the denominator is odd
    if (a.q.sign() < 0 && !b.q.isInteger()) {
      if (b.q.d % 2n === 0n) throw new CalcError('Non-real result')
      const mag = Math.pow(-a.q.toNumber(), b.q.toNumber())
      return float(b.q.n % 2n === 0n ? mag : -mag)
    }
  }
  const x = num(a)
  const y = num(b)
  if (x < 0 && !Number.isInteger(y)) throw new CalcError('Non-real result')
  return float(Math.pow(x, y))
}

function factorial(a: Value): Value {
  if (a.t === 'q' && a.q.isInteger()) {
    if (a.q.sign() < 0) throw new CalcError('Domain error')
    if (a.q.n > MAX_EXACT_FACTORIAL) throw new CalcError('Value too large')
    return rat(Rational.of(factorialBig(a.q.n)))
  }
  const x = num(a)
  if (x < 0 && Number.isInteger(x)) throw new CalcError('Domain error')
  return float(gamma(x + 1))
}

function requireNonNegInt(v: Value, what: string): bigint {
  if (v.t !== 'q' || !v.q.isInteger() || v.q.sign() < 0) throw new CalcError(`${what} must be a whole number ≥ 0`)
  return v.q.n
}

function permutations(nv: Value, rv: Value, choose: boolean): Value {
  const n = requireNonNegInt(nv, 'n')
  const r = requireNonNegInt(rv, 'r')
  if (r > n) throw new CalcError('r can’t be larger than n')
  if (n > 100_000n) throw new CalcError('Value too large')
  const k = choose && r > n - r ? n - r : r
  let top = 1n
  let bottom = 1n
  for (let i = 0n; i < k; i++) {
    top *= n - i
    if (choose) bottom *= i + 1n
  }
  return rat(Rational.of(top / bottom))
}

// ---------- angles ----------

/** For exact trig: the angle as (rational, units per full turn), if it has an exact form. */
function exactAngle(v: Value, unit: AngleUnit): [Rational, bigint] | null {
  if (v.t === 'q' && v.q.isZero()) return [v.q, 1n]
  if (unit === 'deg' && v.t === 'q') return [v.q, 360n]
  if (unit === 'grad' && v.t === 'q') return [v.q, 400n]
  if (unit === 'rad' && v.t === 'pi') return [v.q, 2n] // q·π rad, full turn is 2π
  return null
}

function toRadians(v: Value, unit: AngleUnit): number {
  const x = num(v)
  return unit === 'rad' ? x : unit === 'deg' ? (x * Math.PI) / 180 : (x * Math.PI) / 200
}

/** Wraps an exact inverse-trig answer (in units of a turn) into the right kind of value. */
function angleResult(r: Rational, unit: AngleUnit): Value {
  return unit === 'rad' ? piTimes(r) : rat(r)
}

function fromRadians(x: number, unit: AngleUnit): Value {
  return float(unit === 'rad' ? x : unit === 'deg' ? (x * 180) / Math.PI : (x * 200) / Math.PI)
}

const perTurn = (unit: AngleUnit): bigint => (unit === 'deg' ? 360n : unit === 'grad' ? 400n : 2n)

function inverseTrig(name: 'asin' | 'acos' | 'atan', v: Value, unit: AngleUnit): Value {
  const x = num(v)
  if (name !== 'atan' && (x < -1 || x > 1)) throw new CalcError('Domain error')
  if (v.t === 'q') {
    const fn = name === 'asin' ? exactAsin : name === 'acos' ? exactAcos : exactAtan
    const r = fn(v.q, perTurn(unit))
    if (r) return angleResult(r, unit)
  }
  return fromRadians(Math[name](x), unit)
}

// ---------- functions ----------

function call(name: string, args: Value[], opts: EvalOptions): Value {
  const [a, b] = args
  switch (name) {
    case 'sin':
    case 'cos': {
      const ang = exactAngle(a, opts.angle)
      if (ang) {
        const r = (name === 'sin' ? exactSin : exactCos)(ang[0], ang[1])
        if (r) return rat(r)
      }
      return float(Math[name](toRadians(a, opts.angle)))
    }
    case 'tan': {
      const ang = exactAngle(a, opts.angle)
      if (ang) {
        const r = exactTan(ang[0], ang[1])
        if (r === 'pole') throw new CalcError('tan is undefined here')
        if (r) return rat(r)
      }
      return float(Math.tan(toRadians(a, opts.angle)))
    }
    case 'asin':
    case 'acos':
    case 'atan':
      return inverseTrig(name, a, opts.angle)
    case 'sinh':
    case 'tanh':
    case 'asinh':
    case 'atanh':
      if (isZero(a)) return int(0)
      if (name === 'atanh' && Math.abs(num(a)) >= 1) throw new CalcError('Domain error')
      return float(Math[name](num(a)))
    case 'cosh':
      return isZero(a) ? int(1) : float(Math.cosh(num(a)))
    case 'acosh':
      if (num(a) < 1) throw new CalcError('Domain error')
      return float(Math.acosh(num(a)))
    case 'ln':
    case 'log':
    case 'log2': {
      if (num(a) <= 0 || (a.t !== 'x' && a.q.sign() <= 0)) throw new CalcError('Domain error')
      if (a.t === 'q') {
        const base = name === 'log' ? 10n : name === 'log2' ? 2n : null
        if (base) {
          const r = exactLog(a.q, base)
          if (r) return rat(r)
        } else if (a.q.eq(Rational.ONE)) return int(0)
      }
      return float(name === 'ln' ? Math.log(num(a)) : name === 'log' ? Math.log10(num(a)) : Math.log2(num(a)))
    }
    case 'exp':
      return isZero(a) ? int(1) : float(Math.exp(num(a)))
    case 'sqrt':
      return root(a, 2)
    case 'cbrt':
      return root(a, 3)
    case 'root': {
      // root(x, n) = n-th root of x
      if (b.t === 'q' && b.q.isInteger() && b.q.sign() > 0 && b.q.n <= 64n) return root(a, Number(b.q.n))
      if (isZero(b)) throw new CalcError('Domain error')
      return pow(a, div(int(1), b))
    }
    case 'abs':
      return num(a) < 0 ? neg(a) : a
    case 'fact':
      return factorial(a)
    case 'npr':
      return permutations(a, b, false)
    case 'ncr':
      return permutations(a, b, true)
    case 'approx':
      return float(num(a))
    case 'rand':
      return float((opts.random ?? Math.random)())
  }
  throw new CalcError(`Unknown function ${name}`)
}

function root(a: Value, k: number): Value {
  if (a.t === 'q') {
    const r = exactRoot(a.q, k)
    if (r) return rat(r)
  }
  const x = num(a)
  if (x < 0) {
    if (k % 2 === 0) throw new CalcError('Non-real result')
    return float(-Math.pow(-x, 1 / k))
  }
  return float(k === 2 ? Math.sqrt(x) : k === 3 ? Math.cbrt(x) : Math.pow(x, 1 / k))
}

// ---------- tree walk ----------

export function evaluate(node: Node, opts: EvalOptions): Value {
  const ev = (n: Node): Value => evaluate(n, opts)
  switch (node.k) {
    case 'num':
      return rat(node.q)
    case 'const':
      if (node.name === 'pi') return piTimes(Rational.ONE)
      if (node.name === 'e') return float(Math.E)
      return float(PHI)
    case 'neg':
      return neg(ev(node.a))
    case 'pct':
      // a bare percentage is just /100
      return div(ev(node.a), rat(HUNDRED))
    case 'post': {
      const a = ev(node.a)
      if (node.op === '!') return factorial(a)
      return pow(a, int(node.op === '²' ? 2 : 3))
    }
    case 'call':
      return call(node.name, node.args.map(ev), opts)
    case 'bin': {
      const a = ev(node.a)
      // "200 + 15%" means 200 + 15% of 200, the way every pocket calculator does it
      if ((node.op === '+' || node.op === '-') && node.b.k === 'pct') {
        const share = mul(a, div(ev(node.b.a), rat(HUNDRED)))
        return node.op === '+' ? add(a, share) : add(a, neg(share))
      }
      const b = ev(node.b)
      switch (node.op) {
        case '+':
          return add(a, b)
        case '-':
          return add(a, neg(b))
        case '*':
          return mul(a, b)
        case '/':
          return div(a, b)
        case '^':
          return pow(a, b)
      }
    }
  }
}
