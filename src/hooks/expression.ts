// Editing rules for the expression line. Kept free of React so it can be unit tested.

import type { Piece } from '../types'

export const BINARY_OPS = ['+', '−', '×', '÷', '^']

const isBinary = (p?: Piece): boolean => !!p && BINARY_OPS.includes(p.src)
const isNumberPiece = (p?: Piece): boolean => !!p && /^[0-9.]$|^E$/.test(p.src)

export function piece(src: string, label = src): Piece {
  return { src, label }
}

export const toSource = (pieces: Piece[]): string => pieces.map((p) => p.src).join('')
export const toLabel = (pieces: Piece[]): string => pieces.map((p) => p.label).join('')

/**
 * Appends a key press. Handles the small things people expect:
 * pressing × then + swaps the operator, "." twice in one number is ignored,
 * and an operator on an empty line continues from `seed` (the last answer).
 */
export function append(pieces: Piece[], next: Piece, seed?: Piece): Piece[] {
  const last = pieces[pieces.length - 1]

  if (BINARY_OPS.includes(next.src)) {
    if (pieces.length === 0) {
      if (next.src === '−') return [next]
      return seed ? [seed, next] : [piece('0'), next]
    }
    if (isBinary(last)) {
      // allow a minus right after × ÷ ^ for negative numbers: 5 × −3
      if (next.src === '−' && last.src !== '+' && last.src !== '−') return [...pieces, next]
      // otherwise the newer operator wins; also drop a dangling unary minus
      const trimmed = pieces.slice(0, -1)
      if (isBinary(trimmed[trimmed.length - 1])) trimmed.pop()
      if (trimmed.length === 0) return next.src === '−' ? [next] : pieces
      return [...trimmed, next]
    }
    if (last.src === '(') return next.src === '−' ? [...pieces, next] : pieces
  }

  if (next.src === '.') {
    // find the number being typed and refuse a second decimal point
    for (let i = pieces.length - 1; i >= 0 && isNumberPiece(pieces[i]); i--) {
      if (pieces[i].src === '.') return pieces
    }
    if (!isNumberPiece(last)) return [...pieces, piece('0'), next]
  }

  if (next.src === '0' && last?.src === '0') {
    // no "007": a leading zero stays single
    const before = pieces[pieces.length - 2]
    if (!isNumberPiece(before)) return pieces
  }

  return [...pieces, next]
}

export function backspace(pieces: Piece[]): Piece[] {
  return pieces.slice(0, -1)
}

/** Flips the sign of the number at the end of the line, Android style. */
export function toggleSign(pieces: Piece[]): Piece[] {
  let start = pieces.length
  while (start > 0 && (isNumberPiece(pieces[start - 1]) || pieces[start - 1].src === 'E')) start--
  if (start === pieces.length) {
    // no number at the end, so this is "start a negative number"
    const last = pieces[pieces.length - 1]
    if (last?.src === '−') return pieces.slice(0, -1)
    return [...pieces, piece('−')]
  }
  const before = pieces[start - 1]
  const beforeThat = pieces[start - 2]
  const unaryMinus = before?.src === '−' && (start - 1 === 0 || isBinary(beforeThat) || beforeThat?.src === '(')
  if (unaryMinus) return [...pieces.slice(0, start - 1), ...pieces.slice(start)]
  return [...pieces.slice(0, start), piece('−'), ...pieces.slice(start)]
}

/** Adds digit grouping to the integer part of each number in a display string. */
export function groupExpression(text: string, sep: string): string {
  if (!sep) return text
  return text.replace(/(^|[^\d.E])(\d{4,})/g, (_, pre: string, digits: string) => {
    return pre + digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep)
  })
}
