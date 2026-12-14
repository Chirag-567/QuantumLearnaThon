import { describe, it, expect } from 'vitest';
import { amplitudes, quantumBits, bitsToInts, measure } from './quantum.js';

describe('quantum sim', () => {
  it('H|0> gives equal amplitudes', () => {
    const s = amplitudes(Math.PI / 2);
    expect(s.a0).toBeCloseTo(Math.SQRT1_2, 6);
    expect(s.a1).toBeCloseTo(Math.SQRT1_2, 6);
    expect(s.p0 + s.p1).toBeCloseTo(1, 10);
  });

  it('balanced splitter gives ~50% ones', () => {
    const bits = quantumBits(20000);
    const mean = bits.reduce((s, b) => s + b, 0) / bits.length;
    expect(mean).toBeGreaterThan(0.47);
    expect(mean).toBeLessThan(0.53);
  });

  it('theta = 0 never flips', () => {
    expect(quantumBits(1000, 0).every((b) => b === 0)).toBe(true);
    expect(measure(0)).toBe(0);
  });

  it('packs bits into ints MSB first', () => {
    expect(bitsToInts([1, 0, 1, 1, 0, 0, 0, 1], 4)).toEqual([11, 1]);
  });
});

import { quantumUniforms, thetaFromReflectivity } from './quantum.js';

describe('quantum helpers', () => {
  it('uniforms stay in [0, 1)', () => {
    const u = quantumUniforms(40000);
    expect(Math.min(...u)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...u)).toBeLessThan(1);
  });
  it('R = 0.5 is the 50:50 splitter (theta = pi/2)', () => {
    expect(thetaFromReflectivity(0.5)).toBeCloseTo(Math.PI / 2, 10);
    expect(amplitudes(thetaFromReflectivity(0.2)).p1).toBeCloseTo(0.2, 10);
  });
});
