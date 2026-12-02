# Exact-first arithmetic for a web calculator

Aranya Ghosh · December 2026

## Abstract

Most web calculators evaluate input with IEEE 754 doubles. That gives the familiar `0.1 + 0.2 = 0.30000000000000004`, and it also gives `sin(180°) = 1.22e-16` and `tan(90°) = 1.63e16`, which plain rounding of the output does not hide. This project replaces the double-based evaluator with an "exact first" engine. A value is kept as an exact rational (BigInt numerator and denominator) or as an exact rational multiple of π for as long as possible, and it only falls back to a double once an irrational value appears. On a fixed, seeded corpus of 32,291 calculator expressions, checked against an independent 60-digit decimal reference, the exact engine displayed the wrong 12-digit result 0 times. Doubles printed raw were wrong 33.05% of the time, and doubles rounded to 12 digits were wrong 0.15% of the time (11% on trig at special angles). The price is speed: about 3.4 µs per expression instead of 0.5 µs, which nobody notices at keypress rates.

## 1. Why bother

A pocket calculator is the one program where users check the answer against something they already know. If `1 ÷ 3 × 3` gives `0.9999999999999999`, or `sin(180)` gives a tiny non-zero number, the user stops trusting every other result. The usual fix is to round the output to 10–12 significant digits. That works most of the time, but it fails in two predictable places:

1. Values that should be exactly zero. `sin(180°)` comes out of the double pipeline as `1.2246e-16`. Rounding that to 12 significant digits still shows `1.22464679915E-16`, because rounding is relative to the magnitude of the number, and a tiny number keeps its digits.
2. Exact ties. When the true result ends in a 5 right at the rounding position, the double that represents it can sit slightly below the tie, so the display rounds the wrong way. `249.5 × 583.5 × 358.443` is exactly `52183296.87975`. The double result rounds to `52183296.8797`, not `…8798`.

Google's own Android calculator ran into the same problem and moved to exact and constructive real arithmetic (Boehm 2017, 2020). This project tries a much smaller version of that idea in TypeScript for the browser, and measures how much it actually matters.

## 2. Design

The engine is in `src/engine/` and has no runtime dependencies.

### 2.1 Value kinds

```ts
type Value =
  | { t: 'q';  q: Rational }   // exact rational
  | { t: 'pi'; q: Rational }   // exact rational multiple of π
  | { t: 'x';  x: number }     // IEEE double, used once something irrational shows up
```

`Rational` stores a normalised BigInt pair (`gcd = 1`, positive denominator). Every number a user can type is a finite decimal, so input is always exact: `0.1` is `1/10`.

The `pi` kind exists for one reason: in radian mode `sin(π)` should be `0`. Adding, subtracting and scaling by rationals keeps a value in the `pi` kind, and `kπ / mπ` drops back to a plain rational. Anything else turns into a double.

Once a value becomes a double it stays a double. The engine never "snaps" a double back to a nearby nice number, since that would hide real errors and invent exactness that isn't there.

### 2.2 Exact special cases

Most of the visible wins come from a short list of cases where a transcendental function has a rational answer:

| Function | Exact when |
|---|---|
| sin, cos | angle is a multiple of 30° (as a fraction of a full turn: k/12) and the result is 0, ±½ or ±1 |
| tan | angle is a multiple of 45°; at 90° + k·180° it reports an error instead of 1.6E16 |
| asin, acos, atan | argument is 0, ±½, ±1 (atan: 0, ±1). In radians the answer is a `pi` value |
| √, ∛, x^(p/q) | numerator and denominator are perfect powers (checked with an integer Newton root) |
| log₁₀, log₂ | argument is an integer power of the base, including negative powers |
| x! | non-negative integer up to 1000, computed with BigInt. Non-integers use Γ(x+1) |

Angles are reduced to a fraction of a full turn using exact modular arithmetic on the rational, so `sin(750°)` lands in the same table slot as `sin(30°)`. Degrees, gradians and radians-as-π-multiples all go through the same code with a different "units per turn" value (360, 400, 2).

### 2.3 Parsing

The parser is a hand-written Pratt parser (`src/engine/parser.ts`). It accepts the loose syntax people use on calculators: implicit multiplication (`2π`, `3(4+1)`, `sin(30)cos(60)`), unary minus that binds looser than `^` (so `−2^2 = −4`), postfix `!`, `²`, `³`, `%`, and unclosed brackets at the end of the line, which get closed automatically the way the Android calculator does it.

Percent follows the pocket-calculator convention. `200 + 15%` means 200 plus 15% of 200 (= 230), while `200 × 15%` is a plain `/100` (= 30). The parser keeps `%` as its own node so the evaluator can tell the two cases apart.

### 2.4 Keeping results exact across steps

Pressing `=` and then continuing (`Ans`), memory recall, and tapping a history entry all have to carry the value forward without rounding it to what the screen showed. Each value can be written back as source text that parses to the same value: `1/3` becomes `(1÷3)`, `2π/3` becomes `(2÷3×π)`, and a double becomes `approx(1.4142135623730951)`. The `approx` marker is there so a double read back in stays a double; without it `√2` recalled from history would quietly turn into the rational `14142135623730951/10^16`, which an early version of the code did. There is a test for this round trip.

### 2.5 Display

Formatting (`src/engine/format.ts`) rounds a rational to *p* significant digits with integer arithmetic only, half-up, and reports whether anything was rounded away. The UI uses that flag plus the value kind for two small things: a `≈` sign when floating point was involved, and a fraction line (`1/7`, `2π/3`) under exact non-integer results. Digit grouping supports `1,234,567.89`, the Indian `12,34,567.89`, European `1.234.567,89`, thin-space and none.

### 2.6 Guard rails

BigInt arithmetic can explode, for example on `9^9^9`. The engine checks the expected bit size before an exact power and drops to doubles once a value passes 16,000 bits. Results that overflow a double become a "Value too large" error, not `Infinity`.

## 3. Evaluation

### 3.1 Method

`bench/accuracy.ts` generates a corpus from a fixed seed (20260101) in five groups:

- Decimal arithmetic: 20,000 expressions of 2–4 operands, each a decimal below 1000 with 1–3 places, joined by random `+ − × ÷`.
- Money and percent: 5,000 price calculations (`827.10×4+33%`, `214.84×28%`, …).
- Round trips: 5,000 expressions that should give back an input exactly (`a÷b×b`, `a+b−b`, `(a÷b)×(b÷a)`).
- Trig at special angles: sin, cos and tan of every multiple of 15° from −720° to 720° (291 cases).
- Powers and roots: 2,000 cases of `n^k` past 2⁵³, square roots of perfect squares up to about 10²⁰, and cube roots of perfect cubes.

All three evaluators walk the same parse tree, so parsing is identical and only the arithmetic differs:

- double-raw: IEEE doubles printed with `String(x)`.
- double-12: IEEE doubles rounded to 12 significant digits with the app's own formatter.
- exact: this engine, 12 significant digits, same formatter.

The reference is [decimal.js](https://github.com/MikeMcl/decimal.js) at 60 significant digits, a separate library, so the engine is never graded against itself. For trig, reference values below 1e-40 are treated as zero (the residue of a 60-digit π), and tan at an odd multiple of 90° counts as undefined. A result is correct if it matches the reference after the same rounding. For double-raw, "the same rounding" means the shortest printout of the double nearest to the true value, so `0.3` is right and `0.30000000000000004` is wrong. When the reference is undefined, only an error message counts as correct.

### 3.2 Results

Output of `npm run bench` (Node 22, x86-64 Linux):

| Category | Cases | double-raw wrong | double-12 wrong | exact wrong |
|---|---:|---:|---:|---:|
| Decimal arithmetic | 20000 | 40.52% | 0.09% | 0.00% |
| Money and percent | 5000 | 30.06% | 0.00% | 0.00% |
| Round trips | 5000 | 15.94% | 0.00% | 0.00% |
| Trig at special angles (deg) | 291 | 80.41% | 11.00% | 0.00% |
| Powers and roots | 2000 | 1.80% | 0.00% | 0.00% |
| All | 32291 | 33.05% | 0.15% | 0.00% |

Time per expression on the decimal arithmetic corpus: 0.54 µs for doubles (tree walk only) against 3.36 µs for the exact engine (parse plus evaluate). Timings change from machine to machine; the error rates don't, because the corpus is seeded.

Some failures, taken from the run:

- double-raw: `82.96+842.9+799.8` gives `1725.6599999999999`.
- double-raw: `(400.8÷46.94)×(46.94÷400.8)` gives `0.9999999999999999`.
- double-12: `249.5×583.5×358.443` gives `52183296.8797`; the true value is exactly `52183296.87975`, which rounds half-up to `…8798`.
- double-12: `cos(−630)` gives `−4.28626379702E-16`; the true value is 0.
- double-12: `tan(90)` gives `1.63312393532E16`; the true value is undefined.

### 3.3 Reading the numbers

Rounding to 12 digits removes almost all of the visible noise from doubles, which is why it is the standard trick. What is left over is not random. It sits in exactly the places users test: zeros from trig and exact halfway cases. Eleven percent of special-angle trig results are wrong even after rounding, and every one of those wrong answers is a number that should be 0 or should be an error.

The exact engine fixes these by construction rather than by tuning a threshold. It is about six times slower than raw doubles, but 3–4 µs per evaluation is far below anything a person can notice, even with the live preview re-evaluating on every key press.

## 4. Limitations

- Anything outside the special-case tables is still a double: `sin(1)`, `√2`, `ln 3`, `e`, `φ`, hyperbolic functions, non-integer factorials. Those results are correct to roughly 15 digits, which is fine for 12 digits on screen, but they are not provably correct the way Boehm's constructive reals are. Turning the `x` kind into a lazily refined real would close that gap.
- `π` is exact only through rational scaling. `π²` or `π + 1` become doubles.
- The corpus is synthetic. It is built around the kinds of expressions people type into a phone calculator, not drawn from real usage logs.
- The double-raw baseline is a straw man on purpose. It shows what a naive JavaScript calculator prints, not what a careful one does. double-12 is the fair comparison.
- Currency rates come from a free public API with a fixed offline fallback table, so currency results are only as current as that source.

## 5. Related work

- H.-J. Boehm, "Small-data computing: correct calculator arithmetic", Communications of the ACM 60(8), 2017, pp. 44–49. Describes the Android 6.0 calculator moving to constructive real arithmetic.
- H.-J. Boehm, "Towards an API for the real numbers", PLDI 2020. Combines rationals with recursive real arithmetic so that most results are exact and the rest are correct to any requested precision. This project borrows the "rational first" part only.
- D. Goldberg, "What every computer scientist should know about floating-point arithmetic", ACM Computing Surveys 23(1), 1991, pp. 5–48.

## 6. Reproducing

```bash
npm ci
npm test        # 120+ unit tests, includes a randomised field-law check on Rational
npm run bench   # prints the table above and writes docs/accuracy-results.json
```

CI runs the benchmark on every push and fails the build if the exact engine gets a single case wrong.
