// Recovers an LCG x_{n+1} = (a x_n + c) mod m from its raw outputs alone.
//
//   t_i = x_{i+1} - x_i              then  t_{i+1} = a * t_i            (mod m)
//   u_i = t_{i+2} t_i - t_{i+1}^2    then  u_i = 0                      (mod m)
//   so m divides gcd(u_0, u_1, ...). A few outputs pin m down exactly.

const abs = (x) => (x < 0n ? -x : x);
const mod = (x, m) => ((x % m) + m) % m;
export function gcd(a, b) {
  a = abs(a); b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Extended Euclid. Returns the inverse of a mod m, or null when gcd(a, m) != 1. */
export function modInverse(a, m) {
  let [r0, r1] = [mod(a, m), m];
  let [s0, s1] = [1n, 0n];
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return r0 === 1n ? mod(s0, m) : null;
}

const consistent = (xs, m, a, c) => xs.every((x, i) => i === 0 || x === mod(a * xs[i - 1] + c, m));

/** All a with a * t = t2 (mod m); there are d = gcd(t, m) of them, or none. */
function solveMultiplier(t, t2, m, maxCandidates) {
  const d = gcd(t, m);
  if (d === 0n || mod(t2, d) !== 0n || d > BigInt(maxCandidates)) return [];
  const md = m / d;
  const inv = modInverse(t / d, md);
  if (inv === null) return [];
  const a0 = mod((t2 / d) * inv, md);
  return Array.from({ length: Number(d) }, (_, k) => a0 + BigInt(k) * md);
}

function solveForModulus(xs, t, m) {
  for (let i = 0; i + 1 < t.length; i++) {
    for (const a of solveMultiplier(t[i], t[i + 1], m, 4096)) {
      const c = mod(xs[1] - a * xs[0], m);
      if (consistent(xs, m, a, c)) return { a, c };
    }
  }
  return null;
}

export function crackLcg(nums) {
  if (nums.length < 6) return { ok: false, reason: 'Need at least 6 outputs.', steps: null };
  const xs = nums.map((x) => BigInt(x));
  const t = xs.slice(1).map((x, i) => x - xs[i]);
  const u = [];
  for (let i = 0; i + 2 < t.length; i++) u.push(t[i + 2] * t[i] - t[i + 1] * t[i + 1]);
  const g = u.reduce((acc, v) => gcd(acc, v), 0n);
  const maxX = xs.reduce((a, b) => (b > a ? b : a), 0n);
  const steps = { t: t.map(String), u: u.map(String), g: String(g), tried: [] };

  if (g === 0n) return { ok: false, reason: 'Every u_i is 0: the outputs are too regular to pin down a modulus.', steps };
  if (g <= maxX) {
    return { ok: false, reason: `gcd(u) = ${g}, which is not bigger than the largest output, so no modulus explains these numbers.`, steps };
  }

  // gcd(u) is m times a small factor. Try g, g/2, g/3, ... (largest modulus first).
  for (let k = 1n; k <= 4096n; k++) {
    if (g % k !== 0n) continue;
    const m = g / k;
    if (m <= maxX) break;
    steps.tried.push(String(m));
    const sol = solveForModulus(xs, t, m);
    if (sol) {
      return { ok: true, m: Number(m), a: Number(sol.a), c: Number(sol.c), big: { m, a: sol.a, c: sol.c }, steps };
    }
  }
  return { ok: false, reason: 'No (m, a, c) reproduces every observed output.', steps };
}

/** Next n outputs after `last`, using a cracked or known generator. */
export function predictNext({ a, c, m }, last, n) {
  const A = BigInt(a), C = BigInt(c), M = BigInt(m);
  let x = BigInt(last);
  const out = [];
  for (let i = 0; i < n; i++) {
    x = (A * x + C) % M;
    out.push(Number(x));
  }
  return out;
}
