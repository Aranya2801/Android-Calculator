import { describe, expect, it } from 'vitest'
import { append, groupExpression, piece, toLabel, toggleSign } from '../expression'
import type { Piece } from '../../types'

const type = (keys: string[], seed?: Piece): Piece[] =>
  keys.reduce<Piece[]>((acc, k) => append(acc, piece(k), seed), [])
const text = (keys: string[], seed?: Piece) => toLabel(type(keys, seed))

describe('expression editing', () => {
  it('replaces an operator with the next one', () => {
    expect(text(['5', '×', '+', '3'])).toBe('5+3')
  })

  it('allows a minus after × for negative numbers', () => {
    expect(text(['5', '×', '−', '3'])).toBe('5×−3')
    // but a third operator replaces both
    expect(text(['5', '×', '−', '+'])).toBe('5+')
  })

  it('ignores a second decimal point in one number', () => {
    expect(text(['1', '.', '5', '.', '2'])).toBe('1.52')
    expect(text(['1', '.', '5', '+', '.', '2'])).toBe('1.5+0.2')
  })

  it('adds a leading zero for a bare decimal point', () => {
    expect(text(['.', '5'])).toBe('0.5')
  })

  it('does not stack leading zeros', () => {
    expect(text(['0', '0', '7'])).toBe('07')
    expect(text(['1', '0', '0'])).toBe('100')
  })

  it('continues from the previous answer when starting with an operator', () => {
    expect(text(['+', '2'], piece('(1÷3)', '0.333'))).toBe('0.333+2')
  })

  it('toggles the sign of the last number', () => {
    expect(toLabel(toggleSign(type(['1', '2'])))).toBe('−12')
    expect(toLabel(toggleSign(toggleSign(type(['1', '2']))))).toBe('12')
    expect(toLabel(toggleSign(type(['3', '−', '5'])))).toBe('3−−5')
    expect(toLabel(toggleSign(type(['4', '×'])))).toBe('4×−')
  })

  it('groups long integers but leaves decimals and exponents alone', () => {
    expect(groupExpression('1234567+0.12345', ',')).toBe('1,234,567+0.12345')
    expect(groupExpression('1E1000', ',')).toBe('1E1000')
  })
})
