import { describe, it, expect } from 'vitest';
import { monobit, runsTest, chiSquareBytes, shannonEntropy, bitsToBytes, prngBits, erfc } from './stats.js';
import { quantumBits } from './quantum.js';

describe('stats', () => {
  it('erfc matches known values', () => {
    expect(erfc(0)).toBeCloseTo(1, 6);
    expect(erfc(1)).toBeCloseTo(0.157299, 5);
  });

  it('all-zero stream fails cleanly without NaN', () => {
    const bits = new Array(4096).fill(0);
    const mb = monobit(bits);
    const rt = runsTest(bits);
    expect(mb.p).toBeLessThan(1e-6);
    expect(rt.p).toBe(0);
    expect(Number.isNaN(mb.p) || Number.isNaN(rt.p)).toBe(false);
    expect(shannonEntropy(bitsToBytes(bits))).toBe(0);
  });

  it('alternating 0101 has too many runs', () => {
    const bits = Array.from({ length: 4096 }, (_, i) => i % 2);
    expect(monobit(bits).p).toBeGreaterThan(0.9);
    expect(runsTest(bits).p).toBeLessThan(1e-6);
  });

  it('quantum stream passes', () => {
    const bits = quantumBits(65536);
    expect(monobit(bits).p).toBeGreaterThan(0.0001);
    expect(runsTest(bits).p).toBeGreaterThan(0.0001);
    expect(chiSquareBytes(bitsToBytes(bits)).p).toBeGreaterThan(0.0001);
  });

  it('entropy of every byte value once is 8 bits', () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(shannonEntropy(bytes)).toBeCloseTo(8, 10);
  });

  it('RANDU lowest bit is always 1', () => {
    const bits = prngBits({ a: 65539, c: 0, m: 2 ** 31, seed: 1 }, 512, 0);
    expect(bits.every((b) => b === 1)).toBe(true);
  });
});
