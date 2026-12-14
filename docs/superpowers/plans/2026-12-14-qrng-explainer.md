# QRNG Explainer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single-page React app that contrasts a deterministic PRNG with a simulated quantum RNG, with live randomness tests and a "Crack it" attack.

**Architecture:** Pure maths lives in `src/lib/` (unit-tested with Vitest, BigInt where exactness matters). Each page section is one component in `src/sections/`; shared canvas/3D widgets live in `src/components/`. No backend; `vite build` output deploys to Vercel as a static site.

**Tech Stack:** React 19, Vite, three + @react-three/fiber + @react-three/drei, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-14-qrng-explainer-design.md`

## Global Constraints

- The quantum stream is always labelled "simulated" and the page states it uses `crypto.getRandomValues`.
- Nothing is pushed or deployed by the builder.
- Runs entirely client-side.

## Review Focus

- Crack it on a composite modulus: inverse of t_i may not exist → scan for an invertible difference; if none, report failure instead of a wrong answer.
- gcd returns a multiple of m with too few outputs → verify recovered (m,a,c) reproduces every observed output; otherwise observe more.
- Crack it on the quantum stream must fail gracefully (no thrown errors, accuracy ≈ 50% at bit level).
- Cycle detection on large m must stop at a cap (no frozen tab).
- Stats on an all-zero / all-one stream (e.g. RANDU lowest bit) must not divide by zero / NaN.

---

### Task 1: Scaffold + LCG library

**Files:** `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/styles.css`, `src/lib/lcg.js`, `src/lib/lcg.test.js`

**Produces:**
- `PRESETS: {id, name, a, c, m, seed, blurb}[]` — toy (13,7,64), weak (9,1,2^24), randu (65539,0,2^31), minstd (16807,0,2^31-1)
- `lcgSequence({a,c,m,seed}, n): number[]` (BigInt internally, returns Numbers)
- `findCycle({a,c,m,seed}, cap=200000): {mu, lambda} | null`

- [ ] Tests: toy preset `lcgSequence` first values `[s, (13s+7)%64, …]`; toy `findCycle` → lambda 64; randu outputs satisfy x2 = (6x1 − 9x0) mod 2^31; minstd findCycle(cap=1000) → null.
- [ ] Implement, run `npx vitest run`, PASS.

### Task 2: Quantum simulation library

**Files:** `src/lib/quantum.js`, `src/lib/quantum.test.js`

**Produces:**
- `uniform01(): number` (crypto.getRandomValues)
- `measure(theta = Math.PI/2): 0|1` — Ry(θ)|0⟩, P(1)=sin²(θ/2)
- `quantumBits(n, theta?): Uint8Array`, `bitsToInts(bits, width): number[]`
- `amplitudes(theta): {a0, a1, p0, p1}`

- [ ] Tests: amplitudes(π/2) → a0≈a1≈0.7071; quantumBits(20000) mean ∈ (0.47, 0.53); theta=0 → all zeros.

### Task 3: Statistics library

**Files:** `src/lib/stats.js`, `src/lib/stats.test.js`

**Produces:** `erfc(x)`, `monobit(bits) → {ones, p}`, `runsTest(bits) → {runs, p}`, `chiSquareBytes(bytes) → {chi2, p}` (Wilson–Hilferty), `shannonEntropy(bytes) → bits/byte`, `bitsToBytes(bits)`, `prngBits(params, n, bitIndex)`.

- [ ] Tests: all-zero bits → monobit p≈0, runs p=0, no NaN; alternating 0101 → runs p≈0; quantum 65536 bits → monobit p>0.001; entropy of all-zero = 0, of 0..255 each once = 8.

### Task 4: Crack-it library

**Files:** `src/lib/crack.js`, `src/lib/crack.test.js`

**Produces:** `crackLcg(xs: number[]) → {ok, m, a, c, steps:{t, u, g}, reason?}`, `predictNext({a,c,m}, last, n): number[]`

Algorithm: t_i = x_{i+1}−x_i; u_i = t_{i+2}t_i − t_{i+1}²; m = gcd(|u_i|); require m > max(x); find i with gcd(t_i, m)=1; a = t_{i+1}·t_i⁻¹ mod m; c = x_1 − a·x_0 mod m; verify all xs.

- [ ] Tests: hidden prime-modulus LCG, 10 outputs → exact (m,a,c) and next 10 match; RANDU (power-of-two m, c=0) 12 outputs → predictions match; random quantum ints → ok:false, no throw.

### Task 5: UI sections

**Files:** `src/sections/{Hero,PrngLab,QuantumLab,TestsArena,CrackIt,WhyItMatters}.jsx`, `src/components/{ScatterCanvas,BitHeatmap,PairHeatmap,Histogram,Randu3D,OpticalBench3D,Circuit}.jsx`

- [ ] PRNG lab: preset/seed/a/c/m inputs, sequence chips with cycle highlight, same-seed rerun, Randu3D with "snap to plane view" (camera ⟂ normal (9,−6,1)).
- [ ] Quantum lab: OpticalBench3D photons → D0/D1, H/Ry circuit with amplitude + probability bars and matrix working, bias slider.
- [ ] Tests arena: PRNG source + bit index vs quantum, BitHeatmap 128×128, PairHeatmap 256×256, Histogram, stats table with pass/fail.
- [ ] Crack it: observe → crack (show t, u, gcd) → predict 10 with ✓/✗ and bit accuracy, for PRNG and quantum.
- [ ] Verify in browser at desktop and mobile widths; `npm run build` succeeds.
