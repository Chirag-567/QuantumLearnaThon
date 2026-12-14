import { describe, it, expect } from 'vitest';
import { crackLcg, predictNext } from './crack.js';
import { lcgSequence } from './lcg.js';
import { quantumBits, bitsToInts } from './quantum.js';

describe('crack', () => {
  it('recovers a hidden prime-modulus LCG from 10 outputs', () => {
    const hidden = { a: 48271, c: 12345, m: 2147483647, seed: 987654321 };
    const xs = lcgSequence(hidden, 20);
    const r = crackLcg(xs.slice(0, 10));
    expect(r.ok).toBe(true);
    expect([r.m, r.a, r.c]).toEqual([hidden.m, hidden.a, hidden.c]);
    expect(predictNext(r, xs[9], 10)).toEqual(xs.slice(10, 20));
  });

  it('cracks RANDU (power-of-two modulus, c = 0)', () => {
    const xs = lcgSequence({ a: 65539, c: 0, m: 2 ** 31, seed: 12345 }, 24);
    const r = crackLcg(xs.slice(0, 14));
    expect(r.ok).toBe(true);
    expect(predictNext(r, xs[13], 10)).toEqual(xs.slice(14, 24));
  });

  it('fails gracefully on quantum numbers', () => {
    const xs = bitsToInts(quantumBits(31 * 10), 31);
    const r = crackLcg(xs);
    expect(r.ok).toBe(false);
    expect(typeof r.reason).toBe('string');
  });

  it('refuses with too few outputs', () => {
    expect(crackLcg([1, 2, 3]).ok).toBe(false);
  });
});
