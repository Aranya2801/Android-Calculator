# Contributing

Thanks for taking a look. Bug reports with a concrete input are the most useful thing you can send: "`sin(210)` shows X, should be −0.5" is much easier to act on than "trig is wrong".

## Setup

```bash
npm install
npm run dev     # http://localhost:5173/Android-Calculator/
```

## Before opening a PR

```bash
npm run lint
npm test
npm run bench   # must still report 0 wrong for the exact engine
npm run build
```

CI runs the same four steps.

## Where things live

- Math goes in `src/engine/` and must not import React. If you add a function, add it to `FUNCTIONS` in `parser.ts`, handle it in `evaluate.ts`, and add tests in `src/engine/__tests__/`.
- If a new function has inputs with rational answers (like `sin(30°)`), add those to `special.ts` so they stay exact.
- New units go in `src/data/units.ts`. Write the factor in calculator syntax and use the exact definition when one exists (`0.45359237` for a pound, not `0.4536`).
- Themes are CSS variables in `src/styles/globals.css`.

## Style

- TypeScript strict, no `any`
- Prettier handles formatting (`npm run format`)
- Commit messages in the [Conventional Commits](https://www.conventionalcommits.org/) style, e.g. `fix(engine): exact cos at 270 grad`
