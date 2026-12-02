// Accuracy study: how often does each arithmetic strategy show the wrong digits?
//
//   npm run bench
//
// Three evaluators read the same parse tree, so the only difference is the arithmetic:
//
//   double-raw   IEEE doubles printed with String(x), what a naive JS calculator shows
//   double-12    IEEE doubles rounded to 12 significant digits, the usual fix
//   exact        this project's engine (rationals, π multiples, double fallback)
//
// The reference is decimal.js at 60 significant digits, an independent library,
// so the engine is never graded against itself. A displayed result counts as
// correct only if it matches the reference rounded the same way. Expressions
// with no defined value (tan 90°) are correct only if the evaluator reports an error.
//
// Corpora are generated from a fixed seed, so every run gives the same numbers.

import Decimal from 'decimal.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import { calculate, formatValue, Rational } from '../src/engine'
import { parse, type Node } from '../src/engine/parser'

Decimal.set({ precision: 60, rounding: Decimal.ROUND_HALF_UP })

const PRECISION = 12
const SEED = 20260101

// ---------- seeded generator ----------

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(SEED)
const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1))
const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)]
const decimal = (maxInt: number, maxPlaces: number) => {
  const places = int(1, maxPlaces)
  return (rand() * maxInt).toFixed(places).replace(/0+$/, '').replace(/\.$/, '.5')
}

// ---------- corpora ----------

interface Case {
  category: string
  src: string
}

function corpus(): Case[] {
  const out: Case[] = []

  for (let i = 0; i < 20000; i++) {
    const n = int(2, 4)
    let src = decimal(1000, 3)
    for (let k = 1; k < n; k++) src += pick(['+', '−', '×', '÷']) + decimal(1000, 3)
    out.push({ category: 'Decimal arithmetic', src })
  }

  for (let i = 0; i < 5000; i++) {
    const price = (int(1, 99999) / 100).toFixed(2)
    const pct = pick(['5', '7.5', '12', '18', '28', '2.5', '15', '33'])
    const qty = String(int(2, 12))
    const tpl = pick([
      `${price}+${pct}%`,
      `${price}−${pct}%`,
      `${price}×${qty}`,
      `${price}×${qty}+${pct}%`,
      `${price}×${pct}%`,
    ])
    out.push({ category: 'Money and percent', src: tpl })
  }

  for (let i = 0; i < 5000; i++) {
    const a = decimal(1000, 3)
    const b = decimal(100, 2)
    out.push({
      category: 'Round trips',
      src: pick([`${a}÷${b}×${b}`, `${a}+${b}−${b}`, `(${a}÷${b})×(${b}÷${a})`, `${a}×${b}÷${a}`]),
    })
  }

  for (let deg = -720; deg <= 720; deg += 15) {
    for (const f of ['sin', 'cos', 'tan']) out.push({ category: 'Trig at special angles (deg)', src: `${f}(${deg})` })
  }

  for (let i = 0; i < 2000; i++) {
    const kind = int(0, 2)
    if (kind === 0) out.push({ category: 'Powers and roots', src: `${int(2, 99)}^${int(9, 16)}` })
    else if (kind === 1) {
      const r = BigInt(int(1000, 999999)) * BigInt(int(1000, 9999))
      out.push({ category: 'Powers and roots', src: `√${r * r}` })
    } else {
      const r = int(2, 2000000)
      out.push({ category: 'Powers and roots', src: `∛${BigInt(r) ** 3n}` })
    }
  }
  return out
}

// ---------- evaluators over the shared tree ----------

const toRad = (deg: number) => (deg * Math.PI) / 180

function evalDouble(n: Node): number {
  switch (n.k) {
    case 'num':
      return n.q.toNumber()
    case 'const':
      return n.name === 'pi' ? Math.PI : n.name === 'e' ? Math.E : (1 + Math.sqrt(5)) / 2
    case 'neg':
      return -evalDouble(n.a)
    case 'pct':
      return evalDouble(n.a) / 100
    case 'post':
      return Math.pow(evalDouble(n.a), n.op === '²' ? 2 : 3)
    case 'call': {
      const x = evalDouble(n.args[0])
      if (n.name === 'sqrt') return Math.sqrt(x)
      if (n.name === 'cbrt') return Math.cbrt(x)
      if (n.name === 'sin' || n.name === 'cos' || n.name === 'tan') return Math[n.name](toRad(x))
      throw new Error(`no double impl for ${n.name}`)
    }
    case 'bin': {
      const a = evalDouble(n.a)
      if ((n.op === '+' || n.op === '-') && n.b.k === 'pct') {
        const share = (a * evalDouble(n.b.a)) / 100
        return n.op === '+' ? a + share : a - share
      }
      const b = evalDouble(n.b)
      return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : Math.pow(a, b)
    }
  }
}

const D_PI = Decimal.acos(-1)

/** decimal.js reference. Returns null when the expression has no value. */
function evalRef(n: Node): Decimal | null {
  const rec = (m: Node): Decimal => {
    const v = evalRef(m)
    if (v === null) throw new Error('undefined')
    return v
  }
  switch (n.k) {
    case 'num':
      return new Decimal(n.q.n.toString()).div(n.q.d.toString())
    case 'neg':
      return rec(n.a).neg()
    case 'pct':
      return rec(n.a).div(100)
    case 'post':
      return rec(n.a).pow(n.op === '²' ? 2 : 3)
    case 'call': {
      const x = rec(n.args[0])
      if (n.name === 'sqrt') return x.sqrt()
      if (n.name === 'cbrt') return x.cbrt()
      const r = x.mul(D_PI).div(180)
      // the 60-digit π leaves residue around 1e-59; anything that small is a true zero here
      const snap = (d: Decimal) => (d.abs().lt('1e-40') ? new Decimal(0) : d)
      if (n.name === 'sin') return snap(Decimal.sin(r))
      if (n.name === 'cos') return snap(Decimal.cos(r))
      if (n.name === 'tan') return snap(Decimal.cos(r)).isZero() ? null : snap(Decimal.tan(r))
      throw new Error(`no reference impl for ${n.name}`)
    }
    case 'bin': {
      const a = rec(n.a)
      if ((n.op === '+' || n.op === '-') && n.b.k === 'pct') {
        const share = a.mul(rec(n.b.a)).div(100)
        return n.op === '+' ? a.add(share) : a.sub(share)
      }
      const b = rec(n.b)
      if (n.op === '/' && b.isZero()) return null
      return n.op === '+'
        ? a.add(b)
        : n.op === '-'
          ? a.sub(b)
          : n.op === '*'
            ? a.mul(b)
            : n.op === '/'
              ? a.div(b)
              : a.pow(b)
    }
    default:
      throw new Error(`no reference impl for ${n.k}`)
  }
}

// ---------- grading ----------

const show = (v: Parameters<typeof formatValue>[0]) => formatValue(v, { precision: PRECISION, grouping: 'none' }).text

/** Reference rounded to 12 digits, through the same formatter the app uses. */
function refShown(d: Decimal): string {
  const q = Rational.parse(d.abs().toSignificantDigits(40).toFixed())!
  return show({ t: 'q', q: d.isNeg() ? q.neg() : q })
}

interface Tally {
  total: number
  wrong: Record<string, number>
  examples: Record<string, { src: string; got: string; want: string }[]>
}

const EVALUATORS = ['double-raw', 'double-12', 'exact'] as const

function grade(cases: Case[]) {
  const byCat = new Map<string, Tally>()
  for (const c of cases) {
    const tree = parse(c.src)
    let ref: Decimal | null
    try {
      ref = evalRef(tree)
    } catch {
      ref = null
    }
    const want12 = ref === null ? 'undefined' : refShown(ref)
    const wantRaw = ref === null ? 'undefined' : String(ref.toNumber())

    const d = evalDouble(tree)
    const dOk = Number.isFinite(d)
    const got: Record<(typeof EVALUATORS)[number], [string, string]> = {
      'double-raw': [dOk ? String(d) : 'undefined', wantRaw],
      'double-12': [dOk ? show({ t: 'x', x: d }) : 'undefined', want12],
      exact: (() => {
        const r = calculate(c.src, { angle: 'deg' })
        return [r.ok ? show(r.value) : 'undefined', want12]
      })(),
    }

    const t = byCat.get(c.category) ?? { total: 0, wrong: {}, examples: {} }
    t.total++
    for (const e of EVALUATORS) {
      const [g, w] = got[e]
      if (g !== w) {
        t.wrong[e] = (t.wrong[e] ?? 0) + 1
        const ex = (t.examples[e] ??= [])
        if (ex.length < 3) ex.push({ src: c.src, got: g, want: w })
      }
    }
    byCat.set(c.category, t)
  }
  return byCat
}

function timing(cases: Case[]) {
  const srcs = cases.filter((c) => c.category === 'Decimal arithmetic').map((c) => c.src)
  const trees = srcs.map((s) => parse(s))
  const t0 = performance.now()
  for (const tr of trees) evalDouble(tr)
  const t1 = performance.now()
  for (const s of srcs) calculate(s, { angle: 'deg' })
  const t2 = performance.now()
  return {
    expressions: srcs.length,
    doubleMicros: ((t1 - t0) * 1000) / srcs.length,
    exactMicros: ((t2 - t1) * 1000) / srcs.length,
  }
}

// ---------- run ----------

const cases = corpus()
const results = grade(cases)
const perf = timing(cases)

const pct = (w: number | undefined, n: number) => `${(((w ?? 0) / n) * 100).toFixed(2)}%`
const lines: string[] = []
lines.push(`Seed ${SEED}, ${cases.length} expressions, ${PRECISION} significant digits.\n`)
lines.push('| Category | Cases | double-raw wrong | double-12 wrong | exact wrong |')
lines.push('|---|---:|---:|---:|---:|')
let total = 0
const sums: Record<string, number> = {}
for (const [cat, t] of results) {
  total += t.total
  for (const e of EVALUATORS) sums[e] = (sums[e] ?? 0) + (t.wrong[e] ?? 0)
  lines.push(`| ${cat} | ${t.total} | ${EVALUATORS.map((e) => pct(t.wrong[e], t.total)).join(' | ')} |`)
}
lines.push(`| All | ${total} | ${EVALUATORS.map((e) => pct(sums[e], total)).join(' | ')} |`)
lines.push('')
lines.push(
  `Time per expression (decimal arithmetic corpus, ${perf.expressions} expressions, this machine): ` +
    `doubles ${perf.doubleMicros.toFixed(2)} µs, exact engine ${perf.exactMicros.toFixed(2)} µs (includes parsing).`,
)
lines.push('')
lines.push('Sample failures:')
for (const [cat, t] of results) {
  for (const e of EVALUATORS) {
    for (const ex of t.examples[e] ?? [])
      lines.push(`- [${e}] ${cat}: \`${ex.src}\` showed \`${ex.got}\`, expected \`${ex.want}\``)
  }
}

console.log(lines.join('\n'))
mkdirSync('docs', { recursive: true })
writeFileSync(
  'docs/accuracy-results.json',
  JSON.stringify(
    {
      seed: SEED,
      precision: PRECISION,
      categories: Object.fromEntries([...results].map(([k, v]) => [k, { total: v.total, wrong: v.wrong }])),
      timing: perf,
    },
    null,
    2,
  ) + '\n',
)

// CI guard: the exact engine must never be wrong on this corpus
if ((sums.exact ?? 0) > 0) {
  console.error(`\nexact engine got ${sums.exact} cases wrong`)
  process.exit(1)
}
