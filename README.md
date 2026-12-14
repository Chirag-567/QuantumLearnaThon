# Clockwork vs. Quantum — can you predict the next number?

Quantum Learnathon · **Track 06 · Quantum Random Number Generation (QRNG)**

**Live demo:** https://clockwork-vs-quantum.vercel.app · **Notebook:** [`notebook/clockwork_vs_quantum_qrng.ipynb`](notebook/clockwork_vs_quantum_qrng.ipynb)

An interactive explainer that contrasts classical pseudo-random number generators (PRNGs) with quantum randomness. It's a single page with five sections:

1. **Clockwork (PRNG lab).** A linear congruential generator `x_{n+1} = (a·x_n + c) mod m` with live dials, worked arithmetic, cycle detection and a same-seed replay. Consecutive pairs land on straight lines, and a 3D view of IBM's RANDU rotates to reveal that every triple sits on one of **15 planes**.
2. **Quantum coin (QRNG lab).** A 3D optical bench: single photons hit a 50:50 beam splitter, travel both arms in superposition, and collapse at detector D0 or D1. Next to it is the same thing as a circuit (`|0⟩ → H → measure`), with the matrix maths, amplitude and probability bars, and observed frequencies. A reflectivity slider turns the splitter into `Ry(θ)` to model an imperfect device.
3. **Test arena.** Both sources generate 131,072 bits and run monobit, runs and chi-square tests (simplified NIST SP 800-22 style) plus Shannon entropy, a bit heatmap, a byte-pair density map and a histogram. Weak generators and low bits fail. **A good PRNG passes everything**, which shows that statistics alone can't separate a good formula from true randomness.
4. **Crack it.** A secret LCG (random prime modulus, multiplier, increment and seed) is recovered from **12 intercepted outputs** using `m = gcd(t_{n+2}·t_n − t_{n+1}²)` and modular inverses. The page then predicts the next 10 outputs exactly. The same attack on the quantum stream finds no generator and scores about 50% at the bit level, the same as a coin flip.
5. **Why it matters.** Real incidents (Netscape 1995, Debian OpenSSL 2008, Android Bitcoin wallets 2013, US lottery fraud) and where QRNGs are used today.

> **About the simulation:** a browser can't host a photon, so the moment of measurement is sampled with `crypto.getRandomValues`, weighted by the Born-rule probabilities. The state, amplitudes, tests and attack are the same ones you would run against a real QRNG device.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 23 unit tests for the maths in src/lib
npm run build    # static site in dist/
```

## Companion notebook (Qiskit)

[`notebook/clockwork_vs_quantum_qrng.ipynb`](notebook/clockwork_vs_quantum_qrng.ipynb) runs the same four experiments in Python with **Qiskit**: the QRNG is a real `QuantumCircuit` (`H` or `Ry(θ)` plus measurement) executed on `AerSimulator`, shown with a circuit diagram, statevector, **Bloch sphere** and measurement histogram. **ipywidgets** sliders let you explore your own LCG and an imperfect beam splitter. It also shows that the simulator's sampler is itself seedable, which is why real QRNG hardware matters.

The notebook is saved with all outputs, so it can be read without running it. To run it:

```bash
pip install -r notebook/requirements.txt
jupyter notebook notebook/clockwork_vs_quantum_qrng.ipynb
```

On Kaggle or Colab, upload the notebook and choose **Run all**; the first cell installs anything missing.

## Deploy to Vercel

The build is fully static, so Vercel detects Vite automatically: import the repo, or run `npx vercel` from this folder and accept the defaults (build `npm run build`, output `dist`).

## Project layout

```
src/lib/        pure maths, unit-tested with Vitest
  lcg.js        LCG presets, exact stepping (BigInt past 2^53), cycle detection
  quantum.js    simulated Ry(θ)/H measurement, bit streams
  stats.js      monobit, runs, chi-square, entropy, erfc
  crack.js      LCG parameter recovery from raw outputs
src/sections/   one component per page section
src/components/ canvas charts, 3D scenes (react-three-fiber), circuit diagram
notebook/       Qiskit + ipywidgets companion notebook
```

Stack: React 19, Vite, Three.js via @react-three/fiber and drei, Vitest.
