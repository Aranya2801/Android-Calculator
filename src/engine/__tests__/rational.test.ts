import { describe, expect, it } from 'vitest'
import { Rational, exactRoot, iroot } from '../rational'

const R = (s: string) => Rational.parse(s)!

describe('Rational', () => {
  it('parses decimals exactly', () => {
    expect(R('0.1').toString()).toBe('1/10')
    expect(R('2.50').toString()).toBe('5/2')
    expect(R('.5').toString()).toBe('1/2')
    expect(R('1.5E-3').toString()).toBe('3/2000')
    expect(R('12E3').toString()).toBe('12000')
    expect(Rational.parse('.')).toBeNull()
    expect(Rational.parse('1.2.3')).toBeNull()
  })

  it('normalises sign and gcd', () => {
    const q = Rational.of(6n, -4n)
    expect(q.n).toBe(-3n)
    expect(q.d).toBe(2n)
  })

  it('floors and mods toward negative infinity', () => {
    expect(Rational.of(-7n, 2n).floor()).toBe(-4n)
    expect(Rational.of(-30n).mod(Rational.of(360n)).toString()).toBe('330')
  })

  it('converts very large values to doubles without overflow tricks', () => {
    const big = Rational.of(10n ** 300n * 3n, 7n)
    expect(big.toNumber() / 1e300).toBeCloseTo(3 / 7, 12)
  })

  it('knows when a decimal expansion terminates', () => {
    expect(R('0.125').isTerminating()).toBe(true)
    expect(Rational.of(1n, 3n).isTerminating()).toBe(false)
    expect(Rational.of(7n, 40n).isTerminating()).toBe(true)
  })

  // A small randomised check: the field laws should hold exactly, which is
  // precisely what fails with doubles.
  it('satisfies (a + b) − b = a and (a × b) ÷ b = a for random decimals', () => {
    let seed = 12345
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31
    const dec = () => (rnd() * 2000 - 1000).toFixed(Math.floor(rnd() * 6))
    for (let i = 0; i < 2000; i++) {
      const a = R(dec().replace('-', '')).mul(rnd() < 0.5 ? Rational.ONE : Rational.ONE.neg())
      const b = R(dec().replace('-', ''))
      expect(a.add(b).sub(b).eq(a)).toBe(true)
      if (!b.isZero()) expect(a.mul(b).div(b).eq(a)).toBe(true)
    }
  })
})

describe('integer roots', () => {
  it('computes floor roots', () => {
    expect(iroot(99n, 2)).toBe(9n)
    expect(iroot(100n, 2)).toBe(10n)
    expect(iroot(10n ** 40n, 4)).toBe(10n ** 10n)
    expect(iroot(26n, 3)).toBe(2n)
  })

  it('finds exact rational roots or returns null', () => {
    expect(exactRoot(Rational.of(9n, 4n), 2)?.toString()).toBe('3/2')
    expect(exactRoot(Rational.of(-27n), 3)?.toString()).toBe('-3')
    expect(exactRoot(Rational.of(2n), 2)).toBeNull()
    expect(exactRoot(Rational.of(-4n), 2)).toBeNull()
  })
})
