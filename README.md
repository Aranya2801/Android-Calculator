<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="" />

# Android Calculator

A calculator for the browser that gets `0.1 + 0.2`, `1 ÷ 3 × 3` and `sin(180°)` right.

[![CI](https://github.com/Aranya2801/Android-Calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/Aranya2801/Android-Calculator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)

[Live demo](https://aranya2801.github.io/Android-Calculator/) · [Research write-up](docs/REPORT.md) · [Report a bug](https://github.com/Aranya2801/Android-Calculator/issues)

</div>

<p align="center">
  <img src="docs/screenshots/standard-dark.png" width="760" alt="Standard mode, dark theme, with history and settings panels" />
</p>

## What it is

An Android-style calculator built with React, TypeScript and Vite. It has standard, scientific and programmer modes, a unit converter, a currency converter and a BMI calculator, with four themes and persistent history.

The part I spent most of my time on is the math engine. Most JavaScript calculators evaluate everything with floating-point doubles and then round the output. This one keeps numbers as exact fractions (BigInt numerator over BigInt denominator) for as long as it can, and only falls back to doubles when something irrational like `√2` or `ln 3` turns up. It also keeps exact multiples of π, so `sin(π)` in radians is `0` and `acos(−1)` shows as `π`.

| Input | Typical JS calculator | This one |
|---|---|---|
| `0.1 + 0.2` | `0.30000000000000004` | `0.3` |
| `1 ÷ 3 × 3` | `1` (by luck) | `1` (exactly) |
| `sin(180°)` | `1.2246467991473532e-16` | `0` |
| `tan(90°)` | `16331239353195370` | `tan is undefined here` |
| `cos(2π ÷ 3)` in rad | `-0.4999999999999998` | `−0.5` |
| `249.5 × 583.5 × 358.443` (12 digits) | `52183296.8797` | `52183296.8798` |
| `25!` | `1.5511210043330986e+25` | `15511210043330985984000000` |
| `nCr(52, 5)` | `2598960` | `2598960` |

### How much does it matter?

I generated 32,291 calculator-style expressions from a fixed seed and checked three evaluators against decimal.js running at 60 digits:

| | Wrong results |
|---|---:|
| Doubles, printed as-is | 33.05% |
| Doubles, rounded to 12 digits | 0.15% (11% of special-angle trig) |
| This engine | 0 |

Method, numbers per category and limitations are in [docs/REPORT.md](docs/REPORT.md). Run it yourself with `npm run bench`.

## Features

Standard and scientific
- Exact arithmetic for anything you can type, with a live preview line while typing
- `sin cos tan` and inverses, hyperbolic versions, DEG / RAD / GRAD
- `ln log log₂ eˣ 10ˣ`, powers, `√ ∛ ʸ√x`, `x! nPr nCr`, `|x|`, constants `π e φ`, `Rand`
- Memory (`MC MR MS M+ M−`) and `Ans`, both keep full precision
- Fraction line under exact results (`1/7`, `2π/3`), and `≈` when floating point was involved
- Implicit multiplication (`2π`, `3(4+1)`), auto-closing brackets, pocket-calculator percent (`200 + 15%` is 230)

Programmer
- HEX / DEC / OCT / BIN with all four shown at once
- 8, 16, 32 and 64-bit words with two's complement wrap-around
- `AND OR XOR NOT NAND NOR`, shifts, `MOD`, with C operator precedence
- Clickable bit grid for flipping single bits

Converters
- 12 unit categories, about 100 units. Conversions go through the same exact engine, so 1 mile is exactly 1.609344 km and π rad is exactly 180°. Includes tola and the West Bengal bigha.
- Currency: 45+ currencies with live rates from [open.er-api.com](https://www.exchangerate-api.com/docs/free), cached for 6 hours, with an offline fallback table that the UI labels as approximate
- BMI in metric or imperial, with the WHO categories and the healthy weight range for your height

Everything else
- Dark, AMOLED, Light and Material themes
- Digit grouping in `1,234,567.89`, Indian `12,34,567.89`, European `1.234.567,89`, thin-space or none
- History of the last 100 results with CSV export; tap one to reuse the exact value
- Keyboard input, and the layout works on phones

## Screenshots

| Scientific (AMOLED) | Programmer (Light) |
|---|---|
| ![Scientific mode](docs/screenshots/scientific-amoled.png) | ![Programmer mode](docs/screenshots/programmer-light.png) |

| Scientific on a phone | Units (Material) | BMI | Currency |
|---|---|---|---|
| ![Scientific on mobile](docs/screenshots/scientific-mobile.png) | ![Unit converter](docs/screenshots/units-material-mobile.png) | ![BMI](docs/screenshots/bmi-mobile.png) | ![Currency](docs/screenshots/currency-mobile.png) |

## Getting started

Needs Node 18 or newer.

```bash
git clone https://github.com/Aranya2801/Android-Calculator.git
cd Android-Calculator
npm install
npm run dev
```

Then open http://localhost:5173/Android-Calculator/.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Unit tests (Vitest) |
| `npm run bench` | Accuracy study, writes `docs/accuracy-results.json` |
| `npm run lint` | ESLint, zero warnings allowed |

Every push runs lint, tests, the benchmark and the build (`.github/workflows/ci.yml`). Pushes to `main` also deploy to GitHub Pages (`.github/workflows/deploy.yml`), which needs Settings → Pages → Source set to "GitHub Actions".

## Keyboard

| Key | Action |
|---|---|
| `0`–`9` `.` `(` `)` | Input |
| `+` `-` `*` `/` `^` `%` `!` | Operators |
| `Enter` or `=` | Evaluate |
| `Backspace` | Delete last |
| `Esc` | Clear |
| `s` `c` `t` | sin, cos, tan |
| `l` `r` `p` | ln, √, π |

## Project layout

```
src/
  engine/            the math, no React in here
    rational.ts      BigInt fractions, integer roots
    value.ts         exact / π-multiple / double values
    lexer.ts         tokens, maps × ÷ − √ π etc. to one spelling
    parser.ts        Pratt parser with calculator syntax
    evaluate.ts      tree walk, keeps results exact when it can
    special.ts       exact trig/log/pow tables, gamma function
    format.ts        significant-digit rounding, grouping, fractions
    programmer.ts    fixed-width integer evaluator
  data/              unit definitions, currency list and rate loader
  hooks/             calculator state, expression editing rules
  components/        UI for each mode
bench/accuracy.ts    the accuracy study
docs/REPORT.md       write-up of the engine and the results
```

## How the engine works, briefly

1. The lexer normalises keypad symbols (`×`, `÷`, `−`, `√`, `π`) and the parser builds a tree. Missing `)` at the end are filled in.
2. Every number literal becomes an exact fraction. `0.1` is `1/10`.
3. `+ − × ÷` and integer powers on fractions stay fractions. Roots and logs stay exact when the answer is rational (`√2.25 = 1.5`, `log(0.001) = −3`, `8^(1/3) = 2`).
4. Trig reduces the angle to a fraction of a full turn and looks up the handful of rational answers (0, ±½, ±1). Everything else goes to `Math.sin` and friends and the value is marked approximate from then on.
5. The formatter rounds to the chosen number of significant digits using integer math, so there is no second rounding step through a double.

There's more detail, including where it still falls back to doubles, in [docs/REPORT.md](docs/REPORT.md).

## Roadmap

- [ ] Constructive reals for the irrational cases, so `sin(1)` is provably correct to every shown digit
- [ ] Graphing mode
- [ ] Linear and quadratic equation solver
- [ ] Editing a past expression from history instead of only reusing its result

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT, see [LICENSE](LICENSE).

Made by [Aranya Ghosh](https://aranyaghosh.org) · [GitHub](https://github.com/Aranya2801)
