# QRNG Explainer — Design (short)

## Intent
Hackathon entry for Track 06 (Quantum Random Number Generation). An interactive
web app, deployed to Vercel, that makes "pseudo-random vs. truly random" visible
and hands-on. Screen recordings of it become the demo video and Kaggle writeup.
Judges want to "see your work", so the math behind every claim is shown.

## Goals
- Contrast a deterministic PRNG (seed, repeating cycle, lattice structure) with a
  simulated quantum source (|0> -> H -> measure / 50:50 beam splitter).
- Live randomness tests on both streams side by side.
- "Crack it": recover an LCG's modulus, multiplier and increment from a handful
  of outputs and predict the future perfectly; the same attack on the quantum
  stream scores ~50%.
- Runs fully in-browser; static build deployable to Vercel.

## Non-goals
- Real quantum hardware or a real QRNG API (simulation is accepted by organisers).
- A general quantum circuit simulator.
- Accounts, backend, persistence.

## Anti-goals
- Claiming the browser stream is truly quantum. It is labelled "simulated" and
  the page says what it uses (crypto.getRandomValues) and why.

## Approaches considered
1. **React + Vite + Three.js (chosen)** — rich 3D (RANDU planes, optical bench),
   static deploy on Vercel, matches the listed submission formats.
2. Streamlit/Gradio — fast for Python, weak for custom 3D and animation.
3. Jupyter + ipywidgets — fine for maths, poor click-through experience for judges.

## Decided
- Stack: React + Vite, Three.js via @react-three/fiber + drei, hand-drawn canvas
  charts. No backend.
- One scrolling page, five sections: PRNG lab, Quantum lab, Randomness tests,
  Crack it, Why it matters.
- Nothing is pushed or deployed by Claude; the user deploys.

## Left to the builder (calls made)
- LCG presets: tiny (m=64) to show short cycles; RANDU (a=65539, m=2^31) for the
  15 planes; "MINSTD-like" with hidden parameters for Crack it.
- Crack it uses the classic gcd trick on t_n = x_{n+1}-x_n:
  m | (t_{n+2} t_n - t_{n+1}^2); then a = (x2-x1)(x1-x0)^{-1} mod m, c = x1 - a x0.
  BigInt throughout.
- Tests: monobit frequency, chi-square on byte buckets, runs test, Shannon entropy,
  64x64 bit heatmap, 2D pair scatter.
