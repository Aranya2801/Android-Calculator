import { CalcError } from './value'

export type Token =
  | { type: 'num'; text: string; pos: number }
  | { type: 'ident'; text: string; pos: number }
  | { type: 'op'; text: string; pos: number }
  | { type: 'lparen' | 'rparen' | 'comma' | 'eof'; text: string; pos: number }

// Everything the keypad (or a keyboard) can produce gets mapped to one spelling here,
// so the parser only has to know about + - * / ^ % ! √.
const OP_ALIASES: Record<string, string> = {
  '+': '+',
  '-': '-',
  '−': '-',
  '–': '-',
  '*': '*',
  '×': '*',
  '·': '*',
  '/': '/',
  '÷': '/',
  '^': '^',
  '%': '%',
  '!': '!',
  '√': '√',
  '∛': '∛',
  '²': '²',
  '³': '³',
}

const SYMBOL_IDENTS: Record<string, string> = { π: 'pi', φ: 'phi', ℯ: 'e' }

export function tokenize(src: string): Token[] {
  const out: Token[] = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (c === ' ' || c === '\t' || c === ' ') {
      i++
      continue
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d*\.?\d*)(E[+\-−]?\d+)?/.exec(src.slice(i))!
      let text = m[0]
      if (text === '.') throw new CalcError('Bad number')
      if (src[i + m[0].length] === '.') throw new CalcError('Bad number')
      text = text.replace('−', '-')
      out.push({ type: 'num', text, pos: i })
      i += m[0].length
      continue
    }
    if (/[a-zA-Z]/.test(c)) {
      const m = /^[a-zA-Z][a-zA-Z0-9]*/.exec(src.slice(i))!
      out.push({ type: 'ident', text: m[0].toLowerCase(), pos: i })
      i += m[0].length
      continue
    }
    if (c in SYMBOL_IDENTS) {
      out.push({ type: 'ident', text: SYMBOL_IDENTS[c], pos: i })
      i++
      continue
    }
    if (c in OP_ALIASES) {
      out.push({ type: 'op', text: OP_ALIASES[c], pos: i })
      i++
      continue
    }
    if (c === '(') out.push({ type: 'lparen', text: c, pos: i })
    else if (c === ')') out.push({ type: 'rparen', text: c, pos: i })
    else if (c === ',' || c === ';') out.push({ type: 'comma', text: ',', pos: i })
    else throw new CalcError(`Unexpected "${c}"`)
    i++
  }
  out.push({ type: 'eof', text: '', pos: src.length })
  return out
}
