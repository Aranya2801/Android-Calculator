import { describe, expect, it } from 'vitest'
import { calculate, formatValue, toSource } from '../../engine'
import { UNIT_CATEGORIES, conversionExpression } from '../units'

function convert(category: string, from: string, to: string, x: string): string {
  const cat = UNIT_CATEGORIES.find((c) => c.id === category)!
  const a = cat.units.find((u) => u.id === from)!
  const b = cat.units.find((u) => u.id === to)!
  const r = calculate(conversionExpression(x, a, b), { angle: 'rad' })
  if (!r.ok) throw new Error(r.error)
  return formatValue(r.value, { precision: 12, grouping: 'none' }).text
}

describe('unit conversion', () => {
  it('uses exact definitions', () => {
    expect(convert('length', 'mi', 'km', '1')).toBe('1.609344')
    expect(convert('length', 'in', 'cm', '1')).toBe('2.54')
    expect(convert('mass', 'lb', 'kg', '1')).toBe('0.45359237')
    expect(convert('mass', 'kg', 'oz', '1')).toBe('35.2739619496')
    expect(convert('data', 'GiB', 'MB', '1')).toBe('1073.741824')
  })

  it('handles temperature offsets', () => {
    expect(convert('temperature', 'c', 'f', '100')).toBe('212')
    expect(convert('temperature', 'f', 'c', '−40')).toBe('−40')
    expect(convert('temperature', 'c', 'k', '0')).toBe('273.15')
    expect(convert('temperature', 'f', 'c', '98.6')).toBe('37')
  })

  it('keeps π exact for angles', () => {
    expect(convert('angle', 'rad', 'deg', 'π')).toBe('180')
    expect(convert('angle', 'deg', 'rad', '180')).toBe('3.14159265359')
  })

  it('round trips every unit back to itself', () => {
    for (const cat of UNIT_CATEGORIES) {
      const base = cat.units[0]
      for (const u of cat.units) {
        const there = calculate(conversionExpression('7.25', base, u), { angle: 'rad' })
        if (!there.ok) throw new Error(`${cat.id}/${u.id}: ${there.error}`)
        const back = calculate(conversionExpression(toSource(there.value), u, base), { angle: 'rad' })
        expect(back.ok && formatValue(back.value, { precision: 10, grouping: 'none' }).text).toBe('7.25')
      }
    }
  })

  it('has unique unit ids inside each category', () => {
    for (const cat of UNIT_CATEGORIES) {
      const ids = cat.units.map((u) => u.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })
})
