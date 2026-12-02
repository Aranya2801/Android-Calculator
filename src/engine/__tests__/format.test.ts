import { describe, expect, it } from 'vitest'
import { Rational, formatValue, fractionText, toSource, calculate } from '..'
import type { Grouping, Value } from '..'

const q = (n: bigint, d = 1n): Value => ({ t: 'q', q: Rational.of(n, d) })
const f = (v: Value, precision = 12, grouping: Grouping = 'en') => formatValue(v, { precision, grouping })

describe('formatValue', () => {
  it('rounds to significant digits and drops trailing zeros', () => {
    expect(f(q(1n, 3n)).text).toBe('0.333333333333')
    expect(f(q(2n, 3n)).text).toBe('0.666666666667')
    expect(f(q(1n, 8n)).text).toBe('0.125')
    expect(f(q(1n, 3n)).complete).toBe(false)
    expect(f(q(1n, 8n)).complete).toBe(true)
  })

  it('switches to E notation when digits run out', () => {
    expect(f(q(10n ** 12n)).text).toBe('1E12')
    expect(f(q(123456789012345n)).text).toBe('1.23456789012E14')
    expect(f(q(1n, 10n ** 12n)).text).toBe('1E-12')
  })

  it('handles rounding that carries into a new digit', () => {
    expect(f(q(9999999999999n, 10n ** 13n), 4).text).toBe('1')
    expect(f(q(99995n, 10n), 4).text).toBe('1E4')
  })

  it('groups digits in several styles', () => {
    const v = q(123456789n, 100n)
    expect(f(v, 12, 'en').text).toBe('1,234,567.89')
    expect(f(v, 12, 'in').text).toBe('12,34,567.89')
    expect(f(v, 12, 'eu').text).toBe('1.234.567,89')
    expect(f(v, 12, 'none').text).toBe('1234567.89')
  })

  it('uses a real minus sign', () => {
    expect(f(q(-5n, 2n)).text).toBe('−2.5')
  })

  it('formats floats the same way', () => {
    expect(f({ t: 'x', x: Math.SQRT2 }).text).toBe('1.41421356237')
    expect(f({ t: 'x', x: 6.02214076e23 }).text).toBe('6.02214076E23')
  })
})

describe('fractionText', () => {
  it('shows small fractions and π multiples', () => {
    expect(fractionText(q(1n, 3n))).toBe('1/3')
    expect(fractionText(q(-7n, 4n))).toBe('−7/4')
    expect(fractionText(q(5n))).toBeNull()
    expect(fractionText({ t: 'pi', q: Rational.of(2n, 3n) })).toBe('2π/3')
    expect(fractionText({ t: 'x', x: 0.5 })).toBeNull()
  })
})

describe('toSource round trip', () => {
  it.each(['1÷3', '−7÷4', '2π÷3', '√2', '10^20+1', '−1.5E-7'])('%s survives source → parse', (src) => {
    const a = calculate(src, { angle: 'rad' })
    if (!a.ok) throw new Error(a.error)
    const b = calculate(toSource(a.value), { angle: 'rad' })
    if (!b.ok) throw new Error(b.error)
    expect(b.value).toEqual(a.value)
  })

  it('keeps exactness through Ans: (1÷3) × 3 = 1', () => {
    const third = calculate('1÷3', { angle: 'deg' })
    if (!third.ok) throw new Error()
    const r = calculate(`${toSource(third.value)}×3`, { angle: 'deg' })
    expect(r.ok && f(r.value).text).toBe('1')
  })
})
