import type { AngleUnit, Grouping } from './engine'

export type Theme = 'dark' | 'amoled' | 'light' | 'material'

export type Mode = 'standard' | 'scientific' | 'programmer' | 'unit' | 'currency' | 'bmi' | 'history' | 'settings'

export interface Settings {
  theme: Theme
  precision: number
  grouping: Grouping
  angle: AngleUnit
  vibrate: boolean
  showFraction: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  precision: 12,
  grouping: 'en',
  angle: 'deg',
  vibrate: true,
  showFraction: true,
}

export interface HistoryEntry {
  id: string
  expression: string // what the user saw
  result: string // formatted result at the time
  source: string // exact source of the result, for recall
  mode: Mode
  at: number
}

/** One piece of the expression: what the parser reads and what the display shows. */
export interface Piece {
  src: string
  label: string
}
