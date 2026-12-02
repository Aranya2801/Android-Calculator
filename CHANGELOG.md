# Changelog

Format loosely follows [Keep a Changelog](https://keepachangelog.com/), versions follow [Semantic Versioning](https://semver.org/).

## [3.0.0] - 2026-12-02

The repo had the config files and README but no `src/` folder, so `npm run dev` and `npm run build` both failed straight away. This release puts the whole app back and replaces the math engine.

### Added
- Exact arithmetic engine in `src/engine/`: BigInt rationals, exact multiples of π, double fallback for irrational results
- Exact results for sin/cos/tan at multiples of 30° and 45°, inverse trig at 0, ±½, ±1, logs of powers of 10 and 2, rational roots and powers
- tan at 90° + k·180° now reports an error instead of a huge number
- Hand-written Pratt parser with implicit multiplication and auto-closing brackets
- Fraction line under exact results and a `≈` marker when floating point was used
- Programmer mode with 8/16/32/64-bit words, two's complement wrap, C precedence and a clickable bit grid
- Unit conversions run through the exact engine; added tola, bigha, UK gallon, metric horsepower, carat
- Live currency rates (open.er-api.com) with a 6 hour cache and a labelled offline fallback
- Indian digit grouping (12,34,567.89) and a few other formats
- History CSV export
- Accuracy benchmark (`npm run bench`) and write-up in `docs/REPORT.md`
- 122 unit tests, ESLint config, Prettier config, GitHub Actions for CI and Pages deploy
- Real screenshots of the app

### Changed
- Removed `mathjs`, `framer-motion` and `react-spring`; the bundle is about 69 kB gzipped
- BMI no longer asks for age and gender, since adult BMI doesn't use them
- Dropped BTC/ETH from the currency list; fixed offline crypto prices were misleading

### Fixed
- Missing `src/` directory
- Favicon path (it was at the repo root, outside `public/`)
- Author name in `index.html`, `LICENSE` and the README

## [2.0.0] - 2024-07-01

Rewrite in React 18 + TypeScript + Vite with scientific, programmer, unit, currency and BMI modes, four themes and history.

## [1.0.0] - 2024-01-01

First version: a standard calculator with the four basic operations, percent and sign toggle.
