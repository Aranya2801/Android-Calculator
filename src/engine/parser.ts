import { Rational } from './rational'
import { tokenize, type Token } from './lexer'
import { CalcError } from './value'

export type Node =
  | { k: 'num'; q: Rational }
  | { k: 'const'; name: string }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { k: 'post'; op: '!' | '²' | '³'; a: Node }
  | { k: 'pct'; a: Node }
  | { k: 'call'; name: string; args: Node[] }

// prettier-ignore
export const FUNCTIONS: Record<string, number> = {
  sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1,
  sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1,
  ln: 1, log: 1, log2: 1, exp: 1, sqrt: 1, cbrt: 1, abs: 1, fact: 1,
  root: 2, npr: 2, ncr: 2, rand: 0,
  // internal: marks a recalled value as floating point so it doesn't turn exact on re-entry
  approx: 1,
}

export const CONSTANTS = new Set(['pi', 'e', 'phi'])

// Binding powers. Loop condition is "lbp > minBp", so a right-associative
// operator parses its right side with lbp - 1.
const BINARY: Record<string, number> = { '+': 10, '-': 10, '*': 20, '/': 20, '^': 40 }
const IMPLICIT_MUL = 20
const PREFIX_NEG = 30
const PREFIX_ROOT = 50
const POSTFIX = 60

/**
 * Pratt parser for calculator input.
 *
 * Calculator syntax is looser than a programming language: "2π", "3(4+1)",
 * "sin(30)cos(60)" all mean multiplication, and missing ")" at the end are
 * closed for you, the same way the stock Android calculator does it.
 */
export function parse(src: string): Node {
  const toks = tokenize(src)
  let i = 0
  const peek = (): Token => toks[i]
  const next = (): Token => toks[i++]

  const startsOperand = (t: Token): boolean =>
    t.type === 'num' ||
    t.type === 'ident' ||
    t.type === 'lparen' ||
    (t.type === 'op' && (t.text === '√' || t.text === '∛'))

  function expr(minBp: number): Node {
    let left = prefix()
    for (;;) {
      const t = peek()
      if (t.type === 'op' && (t.text === '!' || t.text === '%' || t.text === '²' || t.text === '³')) {
        if (POSTFIX <= minBp) break
        next()
        left = t.text === '%' ? { k: 'pct', a: left } : { k: 'post', op: t.text as '!' | '²' | '³', a: left }
        continue
      }
      if (t.type === 'op' && t.text in BINARY) {
        const lbp = BINARY[t.text]
        if (lbp <= minBp) break
        next()
        const rbp = t.text === '^' ? lbp - 1 : lbp
        left = { k: 'bin', op: t.text as '+' | '-' | '*' | '/' | '^', a: left, b: expr(rbp) }
        continue
      }
      if (startsOperand(t)) {
        if (IMPLICIT_MUL <= minBp) break
        left = { k: 'bin', op: '*', a: left, b: expr(IMPLICIT_MUL) }
        continue
      }
      break
    }
    return left
  }

  function prefix(): Node {
    const t = next()
    switch (t.type) {
      case 'num': {
        const q = Rational.parse(t.text)
        if (!q) throw new CalcError('Bad number')
        return { k: 'num', q }
      }
      case 'lparen': {
        const inner = expr(0)
        const close = peek()
        if (close.type === 'rparen') next()
        else if (close.type !== 'eof') throw new CalcError('Missing )')
        return inner
      }
      case 'ident':
        return identifier(t)
      case 'op':
        if (t.text === '-') return { k: 'neg', a: expr(PREFIX_NEG) }
        if (t.text === '+') return expr(PREFIX_NEG)
        if (t.text === '√') return { k: 'call', name: 'sqrt', args: [expr(PREFIX_ROOT)] }
        if (t.text === '∛') return { k: 'call', name: 'cbrt', args: [expr(PREFIX_ROOT)] }
        break
      case 'eof':
        throw new CalcError('Incomplete expression')
    }
    throw new CalcError(`Unexpected "${t.text}"`)
  }

  function identifier(t: Token): Node {
    const name = t.text
    if (CONSTANTS.has(name)) return { k: 'const', name }
    if (!(name in FUNCTIONS)) throw new CalcError(`Unknown name "${name}"`)
    const arity = FUNCTIONS[name]
    if (peek().type !== 'lparen') {
      if (arity === 0) return { k: 'call', name, args: [] }
      throw new CalcError(`${name} needs (`)
    }
    next()
    if (peek().type === 'eof' && arity > 0) throw new CalcError('Incomplete expression')
    const args: Node[] = []
    if (peek().type !== 'rparen' && peek().type !== 'eof') {
      args.push(expr(0))
      while (peek().type === 'comma') {
        next()
        args.push(expr(0))
      }
    }
    const close = peek()
    if (close.type === 'rparen') next()
    else if (close.type !== 'eof') throw new CalcError('Missing )')
    if (args.length !== arity) throw new CalcError(`${name} takes ${arity} argument${arity === 1 ? '' : 's'}`)
    return { k: 'call', name, args }
  }

  const tree = expr(0)
  const rest = peek()
  if (rest.type !== 'eof') throw new CalcError(`Unexpected "${rest.text}"`)
  return tree
}
