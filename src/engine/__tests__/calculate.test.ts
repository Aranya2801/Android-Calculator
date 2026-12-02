import { describe, expect, it } from 'vitest'
import { calculate, formatValue, fractionText, type AngleUnit } from '..'

function show(src: string, angle: AngleUnit = 'deg', precision = 12): string {
  const r = calculate(src, { angle })
  if (!r.ok) return `error: ${r.error}`
  return formatValue(r.value, { precision, grouping: 'none' }).text
}

function kind(src: string, angle: AngleUnit = 'deg') {
  const r = calculate(src, { angle })
  if (!r.ok) throw new Error(r.error)
  return r.value.t
}

describe('decimal arithmetic is exact', () => {
  it.each([
    ['0.1+0.2', '0.3'],
    ['0.1×3', '0.3'],
    ['1.1×1.1', '1.21'],
    ['1−0.9', '0.1'],
    ['0.3÷0.1', '3'],
    ['1÷3×3', '1'],
    ['2÷3+1÷3', '1'],
    ['4.35×100', '435'],
    ['1.15×100', '115'],
  ])('%s = %s', (src, expected) => {
    expect(show(src)).toBe(expected)
    expect(kind(src)).toBe('q')
  })

  it('keeps big integers exact', () => {
    expect(show('123456789×987654321', 'deg', 17)).toBe('1.2193263111263527E17')
    const r = calculate('2^64', { angle: 'deg' })
    expect(r.ok && r.value.t === 'q' && r.value.q.n).toBe(18446744073709551616n)
  })
})

describe('precedence and calculator syntax', () => {
  it.each([
    ['2+3×4', '14'],
    ['(2+3)×4', '20'],
    ['2^3^2', '512'], // right associative
    ['−2^2', '-4'],
    ['(−2)^2', '4'],
    ['2^−1', '0.5'],
    ['2(3+4)', '14'],
    ['(1+1)(2+2)', '8'],
    ['2π÷π', '2'],
    ['3!', '6'],
    ['3!²', '36'],
    ['√16+2', '6'],
    ['2√9', '6'],
    ['((2+3', '5'], // unclosed brackets get closed
    ['10−2−3', '5'],
    ['100÷10÷2', '5'],
  ])('%s = %s', (src, expected) => {
    expect(show(src).replace('−', '-')).toBe(expected)
  })
})

describe('percent', () => {
  it('is /100 on its own', () => expect(show('50%')).toBe('0.5'))
  it('adds a share of the left side', () => expect(show('200+15%')).toBe('230'))
  it('subtracts a share of the left side', () => expect(show('80−25%')).toBe('60'))
  it('is a plain /100 next to × and ÷', () => expect(show('200×15%')).toBe('30'))
})

describe('trig gives exact values where they exist', () => {
  it.each([
    ['sin(0)', '0'],
    ['sin(30)', '0.5'],
    ['sin(90)', '1'],
    ['sin(180)', '0'],
    ['sin(−30)', '−0.5'],
    ['sin(750)', '0.5'],
    ['cos(60)', '0.5'],
    ['cos(90)', '0'],
    ['cos(180)', '−1'],
    ['tan(45)', '1'],
    ['tan(135)', '−1'],
    ['tan(180)', '0'],
    ['asin(0.5)', '30'],
    ['acos(0)', '90'],
    ['atan(1)', '45'],
  ])('%s = %s (deg)', (src, expected) => {
    expect(show(src, 'deg')).toBe(expected)
    expect(kind(src, 'deg')).toBe('q')
  })

  it('handles radians through exact multiples of π', () => {
    expect(show('sin(π)', 'rad')).toBe('0')
    expect(show('cos(2π)', 'rad')).toBe('1')
    expect(show('cos(2π÷3)', 'rad')).toBe('−0.5')
    expect(show('tan(π÷4)', 'rad')).toBe('1')
    expect(kind('sin(π)', 'rad')).toBe('q')
  })

  it('returns multiples of π from inverse trig in radians', () => {
    const r = calculate('acos(−1)', { angle: 'rad' })
    expect(r.ok && fractionText(r.value)).toBe('π')
    const h = calculate('asin(0.5)', { angle: 'rad' })
    expect(h.ok && fractionText(h.value)).toBe('π/6')
  })

  it('supports gradians', () => {
    expect(show('sin(100)', 'grad')).toBe('1')
    expect(show('cos(200)', 'grad')).toBe('−1')
  })

  it('falls back to floating point for irrational results', () => {
    expect(show('sin(60)')).toBe('0.866025403784')
    expect(kind('sin(60)')).toBe('x')
    expect(show('sin(1)', 'rad')).toBe('0.841470984808')
  })

  it('reports tan poles instead of printing 1.6E16', () => {
    expect(show('tan(90)')).toMatch(/error/)
    expect(show('tan(π÷2)', 'rad')).toMatch(/error/)
  })
})

describe('roots, powers, logs', () => {
  it.each([
    ['√144', '12'],
    ['√0.25', '0.5'],
    ['∛27', '3'],
    ['∛(−8)', '−2'],
    ['8^(1÷3)', '2'],
    ['(−8)^(1÷3)', '−2'],
    ['16^0.75', '8'],
    ['root(32, 5)', '2'],
    ['log(1000)', '3'],
    ['log(0.01)', '−2'],
    ['log2(1024)', '10'],
    ['ln(1)', '0'],
  ])('%s = %s exactly', (src, expected) => {
    expect(show(src)).toBe(expected)
    expect(kind(src)).toBe('q')
  })

  it('approximates irrational roots', () => {
    expect(show('√2')).toBe('1.41421356237')
    expect(kind('√2')).toBe('x')
  })

  it('treats 0^0 as 1', () => expect(show('0^0')).toBe('1'))
})

describe('factorial and combinatorics', () => {
  it('is exact for integers', () => {
    const r = calculate('25!', { angle: 'deg' })
    expect(r.ok && r.value.t === 'q' && r.value.q.n).toBe(15511210043330985984000000n)
  })
  it('goes past 170! without overflowing', () => {
    expect(show('200!')).toBe('7.88657867365E374')
  })
  it('uses the gamma function for non-integers', () => {
    expect(show('0.5!')).toBe('0.886226925453') // √π / 2
  })
  it('computes nPr and nCr', () => {
    expect(show('nPr(10, 3)')).toBe('720')
    expect(show('nCr(52, 5)')).toBe('2598960')
    expect(show('nCr(5, 0)')).toBe('1')
  })
})

describe('errors', () => {
  it.each([
    ['1÷0', "Can't divide by 0"],
    ['√(−4)', 'Non-real result'],
    ['ln(0)', 'Domain error'],
    ['asin(2)', 'Domain error'],
    ['(−3)!', 'Domain error'],
    ['nCr(3, 5)', 'r can’t be larger than n'],
    ['2+', 'Incomplete expression'],
    ['sin(', 'Incomplete expression'],
    ['foo(2)', 'Unknown name "foo"'],
    ['1..2', 'Bad number'],
    ['10^400.5', 'Value too large'],
  ])('%s -> %s', (src, msg) => {
    const r = calculate(src, { angle: 'deg' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toBe(msg)
  })
})
