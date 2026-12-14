// Randomness tests (simplified NIST SP 800-22 style) and helpers.
import { makeStepper, normalizeSeed } from './lcg.js';

/** Complementary error function, fractional error < 1.2e-7 (Numerical Recipes erfcc). */
export function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(
    -z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
    t * (-0.82215223 + t * 0.17087277))))))))
  );
  return x >= 0 ? r : 2 - r;
}

const countOnes = (bits) => {
  let s = 0;
  for (let i = 0; i < bits.length; i++) s += bits[i];
  return s;
};

/** Frequency (monobit) test: are 0s and 1s equally common? */
export function monobit(bits) {
  const n = bits.length;
  if (n === 0) return { ones: 0, p: 0 };
  const ones = countOnes(bits);
  const s = Math.abs(2 * ones - n) / Math.sqrt(n);
  return { ones, p: erfc(s / Math.SQRT2) };
}

/** Runs test: does the stream switch between 0 and 1 as often as a fair coin? */
export function runsTest(bits) {
  const n = bits.length;
  if (n < 2) return { runs: n, p: 0, prereqFailed: true };
  const pi = countOnes(bits) / n;
  let runs = 1;
  for (let i = 1; i < n; i++) if (bits[i] !== bits[i - 1]) runs++;
  if (Math.abs(pi - 0.5) >= 2 / Math.sqrt(n)) return { runs, p: 0, prereqFailed: true };
  const expected = 2 * n * pi * (1 - pi);
  const p = erfc(Math.abs(runs - expected) / (2 * Math.sqrt(2 * n) * pi * (1 - pi)));
  return { runs, expected, p, prereqFailed: false };
}

export function byteCounts(bytes) {
  const counts = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) counts[bytes[i]]++;
  return counts;
}

/** Chi-square goodness of fit over the 256 byte values (Wilson–Hilferty p-value). */
export function chiSquareBytes(bytes) {
  const n = bytes.length;
  if (n === 0) return { chi2: 0, p: 0 };
  const counts = byteCounts(bytes);
  const e = n / 256;
  let chi2 = 0;
  for (let i = 0; i < 256; i++) chi2 += (counts[i] - e) ** 2 / e;
  const k = 255;
  const z = (Math.cbrt(chi2 / k) - (1 - 2 / (9 * k))) / Math.sqrt(2 / (9 * k));
  return { chi2, p: 0.5 * erfc(z / Math.SQRT2) };
}

/** Shannon entropy in bits per byte (8 = perfectly uniform). */
export function shannonEntropy(bytes) {
  const n = bytes.length;
  if (n === 0) return 0;
  const counts = byteCounts(bytes);
  let h = 0;
  for (let i = 0; i < 256; i++) {
    if (counts[i]) {
      const p = counts[i] / n;
      h -= p * Math.log2(p);
    }
  }
  return h <= 0 ? 0 : h;
}

export function bitsToBytes(bits) {
  const out = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < out.length; i++) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i * 8 + j];
    out[i] = v;
  }
  return out;
}

/** One bit per LCG output, taken from position `bitIndex` (0 = lowest). */
export function prngBits(params, n, bitIndex) {
  const step = makeStepper(params);
  const div = 2 ** bitIndex;
  const out = new Uint8Array(n);
  let x = normalizeSeed(params.seed, params.m);
  for (let i = 0; i < n; i++) {
    x = step(x);
    out[i] = Math.floor(x / div) % 2;
  }
  return out;
}

export const topBitIndex = (m) => Math.max(0, Math.ceil(Math.log2(m)) - 1);
