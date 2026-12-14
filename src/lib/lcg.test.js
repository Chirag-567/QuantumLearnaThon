import { describe, it, expect } from 'vitest';
import { PRESETS, lcgSequence, findCycle, getPreset } from './lcg.js';

describe('lcg', () => {
  it('toy preset follows x -> (13x + 7) mod 64', () => {
    const p = getPreset('toy');
    const xs = lcgSequence(p, 5);
    expect(xs[0]).toBe(p.seed);
    for (let i = 1; i < xs.length; i++) expect(xs[i]).toBe((13 * xs[i - 1] + 7) % 64);
  });

  it('toy preset has full period 64', () => {
    const cyc = findCycle(getPreset('toy'));
    expect(cyc.lambda).toBe(64);
    expect(cyc.mu).toBe(0);
  });

  it('detects a short cycle with a tail', () => {
    // x -> 2x mod 12 starting at 1: 1,2,4,8,4,8,... mu=2, lambda=2
    expect(findCycle({ a: 2, c: 0, m: 12, seed: 1 })).toEqual({ mu: 2, lambda: 2 });
  });

  it('RANDU outputs satisfy x2 = 6x1 - 9x0 (mod 2^31)', () => {
    const xs = lcgSequence(getPreset('randu'), 50).map(BigInt);
    const M = 2n ** 31n;
    for (let i = 0; i + 2 < xs.length; i++) {
      const rhs = (((6n * xs[i + 1] - 9n * xs[i]) % M) + M) % M;
      expect(xs[i + 2]).toBe(rhs);
    }
  });

  it('gives up on long periods at the cap', () => {
    expect(findCycle(getPreset('minstd'), 1000)).toBeNull();
  });

  it('every preset has the documented fields', () => {
    for (const p of PRESETS) {
      expect(typeof p.id).toBe('string');
      expect(p.m).toBeGreaterThan(1);
    }
  });
});

import { randomMysteryLcg, isPrime } from './lcg.js';
import { crackLcg, predictNext } from './crack.js';

describe('mystery generator', () => {
  it('has a prime modulus and is crackable', () => {
    const g = randomMysteryLcg();
    expect(isPrime(g.m)).toBe(true);
    expect(g.m).toBeGreaterThanOrEqual(2 ** 28);
    const xs = lcgSequence(g, 22);
    const r = crackLcg(xs.slice(0, 12));
    expect(r.ok).toBe(true);
    expect(predictNext(r, xs[11], 10)).toEqual(xs.slice(12));
  });
});
