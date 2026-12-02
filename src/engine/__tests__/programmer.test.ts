import { describe, expect, it } from 'vitest'
import { evaluateInt, groupDigits, toBase } from '../programmer'

describe('programmer mode', () => {
  it('parses numbers in each base', () => {
    expect(evaluateInt('FF', 16, 64)).toBe(255n)
    expect(evaluateInt('777', 8, 64)).toBe(511n)
    expect(evaluateInt('1010', 2, 64)).toBe(10n)
  })

  it('rejects digits that do not belong to the base', () => {
    expect(() => evaluateInt('19', 8, 64)).toThrow(/base-8/)
    expect(() => evaluateInt('102', 2, 64)).toThrow()
  })

  it('follows C precedence', () => {
    expect(evaluateInt('1 + 2 × 3', 10, 32)).toBe(7n)
    expect(evaluateInt('1 OR 2 AND 3', 10, 32)).toBe(3n) // AND before OR
    expect(evaluateInt('1 LSH 2 + 1', 10, 32)).toBe(8n) // + before shift
    expect(evaluateInt('6 XOR 3 AND 1', 10, 32)).toBe(7n)
  })

  it('wraps on overflow like a fixed-width int', () => {
    expect(evaluateInt('7F + 1', 16, 8)).toBe(-128n)
    expect(evaluateInt('FFFFFFFF', 16, 32)).toBe(-1n)
    expect(evaluateInt('NOT 0', 10, 64)).toBe(-1n)
    expect(evaluateInt('1 LSH 63', 10, 64)).toBe(-(2n ** 63n))
  })

  it('does bitwise ops', () => {
    expect(evaluateInt('12 AND 10', 10, 32)).toBe(8n)
    expect(evaluateInt('12 NAND 10', 10, 8)).toBe(-9n)
    expect(evaluateInt('12 NOR 10', 10, 8)).toBe(-15n)
    expect(evaluateInt('-16 RSH 2', 10, 32)).toBe(-4n) // arithmetic shift
  })

  it('splits hex digits from word operators', () => {
    expect(evaluateInt('FFAND0F', 16, 32)).toBe(15n)
  })

  it('truncates division toward zero', () => {
    expect(evaluateInt('-7 ÷ 2', 10, 32)).toBe(-3n)
    expect(evaluateInt('-7 MOD 2', 10, 32)).toBe(-1n)
    expect(() => evaluateInt('1 ÷ 0', 10, 32)).toThrow(/divide/)
  })

  it('shows negative numbers as two’s complement outside decimal', () => {
    expect(toBase(-1n, 16, 16)).toBe('FFFF')
    expect(toBase(-1n, 2, 8)).toBe('11111111')
    expect(toBase(-1n, 10, 8)).toBe('-1')
    expect(groupDigits('11111111', 2)).toBe('1111 1111')
    expect(groupDigits('1234567', 10)).toBe('1 234 567')
  })
})
