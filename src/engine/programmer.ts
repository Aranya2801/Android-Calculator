// Integer-only evaluator for programmer mode.
//
// Values live in a fixed word (8/16/32/64 bits) and wrap like they would in C,
// so 0x7F + 1 in BYTE mode is -128 and NOT 0 in QWORD mode is -1.
// Precedence follows C: unary > * / % > + - > << >> > AND > XOR > OR.

import { CalcError } from './value'

export type Base = 2 | 8 | 10 | 16
export type WordSize = 8 | 16 | 32 | 64

export const BASE_DIGITS: Record<Base, string> = {
  2: '01',
  8: '01234567',
  10: '0123456789',
  16: '0123456789ABCDEF',
}

/** Wraps an arbitrary integer into a signed word of the given size. */
export function wrap(x: bigint, bits: WordSize): bigint {
  return BigInt.asIntN(bits, x)
}

/** Unsigned bit pattern of a signed word value. */
export function toUnsigned(x: bigint, bits: WordSize): bigint {
  return BigInt.asUintN(bits, x)
}

/** How the value is shown in a given base. Non-decimal bases show the raw bit pattern. */
export function toBase(x: bigint, base: Base, bits: WordSize): string {
  if (base === 10) return x.toString()
  return toUnsigned(x, bits).toString(base).toUpperCase()
}

/** Splits a digit string into readable groups: 4 for binary/hex, 3 otherwise. */
export function groupDigits(s: string, base: Base): string {
  const size = base === 2 || base === 16 ? 4 : 3
  const neg = s.startsWith('-')
  const body = neg ? s.slice(1) : s
  const out: string[] = []
  for (let i = body.length; i > 0; i -= size) out.unshift(body.slice(Math.max(0, i - size), i))
  return (neg ? '-' : '') + out.join(' ')
}

type Tok = { kind: 'num'; v: bigint } | { kind: 'op'; v: string } | { kind: '(' | ')' }

const WORD_OPS = ['NAND', 'NOR', 'XOR', 'AND', 'NOT', 'MOD', 'LSH', 'RSH', 'OR']
const SYMBOL_OPS: Record<string, string> = {
  '+': '+',
  '-': '-',
  '−': '-',
  '×': '*',
  '*': '*',
  '÷': '/',
  '/': '/',
  '%': 'MOD',
  '&': 'AND',
  '|': 'OR',
  '~': 'NOT',
}

function lex(src: string, base: Base): Tok[] {
  const digits = BASE_DIGITS[base]
  const out: Tok[] = []
  let i = 0
  const s = src.toUpperCase()
  while (i < s.length) {
    const c = s[i]
    if (c === ' ') {
      i++
      continue
    }
    const word = WORD_OPS.find((w) => s.startsWith(w, i))
    if (word) {
      out.push({ kind: 'op', v: word })
      i += word.length
      continue
    }
    if (s.startsWith('<<', i) || s.startsWith('>>', i)) {
      out.push({ kind: 'op', v: s[i] === '<' ? 'LSH' : 'RSH' })
      i += 2
      continue
    }
    if (c === '^') {
      out.push({ kind: 'op', v: 'XOR' })
      i++
      continue
    }
    if (digits.includes(c) || /[0-9A-F]/.test(c)) {
      let j = i
      // stop before "AND" etc. so "FFAND1" still reads as FF AND 1
      while (j < s.length && /[0-9A-F]/.test(s[j]) && !WORD_OPS.some((op) => s.startsWith(op, j))) j++
      const text = s.slice(i, j)
      for (const ch of text) if (!digits.includes(ch)) throw new CalcError(`"${ch}" isn't a base-${base} digit`)
      const prefix = base === 16 ? '0x' : base === 8 ? '0o' : base === 2 ? '0b' : ''
      out.push({ kind: 'num', v: BigInt(prefix + text) })
      i = j
      continue
    }
    if (c in SYMBOL_OPS) {
      out.push({ kind: 'op', v: SYMBOL_OPS[c] })
      i++
      continue
    }
    if (c === '(' || c === ')') {
      out.push({ kind: c })
      i++
      continue
    }
    throw new CalcError(`Unexpected "${c}"`)
  }
  return out
}

const BINARY_BP: Record<string, number> = {
  OR: 1,
  NOR: 1,
  XOR: 2,
  AND: 3,
  NAND: 3,
  LSH: 4,
  RSH: 4,
  '+': 5,
  '-': 5,
  '*': 6,
  '/': 6,
  MOD: 6,
}

export function evaluateInt(src: string, base: Base, bits: WordSize): bigint {
  const toks = lex(src, base)
  if (toks.length === 0) return 0n
  let i = 0
  const w = (x: bigint): bigint => wrap(x, bits)

  function apply(op: string, a: bigint, b: bigint): bigint {
    switch (op) {
      case '+':
        return w(a + b)
      case '-':
        return w(a - b)
      case '*':
        return w(a * b)
      case '/':
        if (b === 0n) throw new CalcError("Can't divide by 0")
        return w(a / b) // BigInt division truncates toward zero, same as C
      case 'MOD':
        if (b === 0n) throw new CalcError("Can't divide by 0")
        return w(a % b)
      case 'AND':
        return w(a & b)
      case 'OR':
        return w(a | b)
      case 'XOR':
        return w(a ^ b)
      case 'NAND':
        return w(~(a & b))
      case 'NOR':
        return w(~(a | b))
      case 'LSH':
      case 'RSH': {
        if (b < 0n) throw new CalcError('Negative shift')
        const n = b >= BigInt(bits) ? BigInt(bits) : b
        // RSH is arithmetic (sign-extending), like >> on a signed int
        return op === 'LSH' ? w(a << n) : w(a >> n)
      }
    }
    throw new CalcError(`Unknown operator ${op}`)
  }

  function unary(): bigint {
    const t = toks[i++]
    if (!t) throw new CalcError('Incomplete expression')
    if (t.kind === 'num') return w(t.v)
    if (t.kind === '(') {
      const v = expr(0)
      if (toks[i]?.kind === ')') i++
      return v
    }
    if (t.kind === 'op' && t.v === 'NOT') return w(~unary())
    if (t.kind === 'op' && t.v === '-') return w(-unary())
    throw new CalcError('Unexpected operator')
  }

  function expr(minBp: number): bigint {
    let left = unary()
    for (;;) {
      const t = toks[i]
      if (!t || t.kind !== 'op' || !(t.v in BINARY_BP)) break
      const bp = BINARY_BP[t.v]
      if (bp <= minBp) break
      i++
      left = apply(t.v, left, expr(bp))
    }
    return left
  }

  const result = expr(0)
  if (i < toks.length) throw new CalcError('Unexpected input')
  return result
}
