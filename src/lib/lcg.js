// Linear congruential generators: x_{n+1} = (a * x_n + c) mod m

export const PRESETS = [
  {
    id: 'toy',
    name: 'Toy LCG',
    a: 13, c: 7, m: 64, seed: 1,
    blurb: 'Only 64 possible states, so it must repeat within 64 steps. Every LCG is this, just bigger.',
  },
  {
    id: 'weak',
    name: 'Weak multiplier',
    a: 9, c: 1, m: 2 ** 24, seed: 1,
    blurb: 'Full period of 16.7M, yet consecutive pairs fall on just 9 lines.',
  },
  {
    id: 'randu',
    name: 'RANDU (IBM, 1960s)',
    a: 65539, c: 0, m: 2 ** 31, seed: 1,
    blurb: 'Shipped on mainframes for years. Every triple lands on one of 15 planes.',
  },
  {
    id: 'minstd',
    name: 'MINSTD (Park–Miller)',
    a: 16807, c: 0, m: 2 ** 31 - 1, seed: 42,
    blurb: 'A respectable "minimal standard" generator. Passes basic tests, still fully predictable.',
  },
];

export const getPreset = (id) => PRESETS.find((p) => p.id === id);

/** Returns a function x -> next x, exact even when a*x overflows 2^53. */
export function makeStepper({ a, c, m }) {
  if (a * m + c < Number.MAX_SAFE_INTEGER) return (x) => (a * x + c) % m;
  const A = BigInt(a), C = BigInt(c), M = BigInt(m);
  return (x) => Number((A * BigInt(x) + C) % M);
}

export const normalizeSeed = (seed, m) => ((Math.floor(seed) % m) + m) % m;

/** First n outputs, starting with the seed itself. */
export function lcgSequence(params, n) {
  const step = makeStepper(params);
  const out = new Array(n);
  let x = normalizeSeed(params.seed, params.m);
  for (let i = 0; i < n; i++) {
    out[i] = x;
    x = step(x);
  }
  return out;
}

/**
 * Finds the tail length mu and cycle length lambda of the orbit from the seed.
 * Returns null when no repeat shows up within `cap` steps.
 */
export function findCycle(params, cap = 200000) {
  const step = makeStepper(params);
  const seen = new Map();
  let x = normalizeSeed(params.seed, params.m);
  for (let i = 0; i <= cap; i++) {
    const prev = seen.get(x);
    if (prev !== undefined) return { mu: prev, lambda: i - prev };
    seen.set(x, i);
    x = step(x);
  }
  return null;
}

const randInt = (lo, hi) => {
  const u = new Uint32Array(2);
  crypto.getRandomValues(u);
  return lo + Math.floor(((u[0] * 2 ** 21 + (u[1] >>> 11)) / 2 ** 53) * (hi - lo + 1));
};

export function isPrime(n) {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
}

/** A fresh secret LCG with a random prime modulus, for the Crack It game. */
export function randomMysteryLcg() {
  let m;
  do m = randInt(2 ** 28, 2 ** 31 - 1); while (!isPrime(m));
  return { m, a: randInt(2, m - 1), c: randInt(1, m - 1), seed: randInt(0, m - 1) };
}
