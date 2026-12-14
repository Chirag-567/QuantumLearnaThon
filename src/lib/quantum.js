// Simulated single-qubit QRNG. A photon meets a beam splitter, which acts on
// |0> like Ry(theta); theta = pi/2 is the Hadamard-like 50:50 splitter.
// The "collapse" is sampled with crypto.getRandomValues (simulation).

const CHUNK = 16384; // getRandomValues allows at most 65536 bytes per call

export function uniform01() {
  const u = new Uint32Array(2);
  crypto.getRandomValues(u);
  return (u[0] * 2 ** 21 + (u[1] >>> 11)) / 2 ** 53;
}

export function amplitudes(theta = Math.PI / 2) {
  const a0 = Math.cos(theta / 2);
  const a1 = Math.sin(theta / 2);
  return { a0, a1, p0: a0 * a0, p1: a1 * a1 };
}

/** One measurement in the computational basis: 0 = detector D0, 1 = detector D1. */
export function measure(theta = Math.PI / 2) {
  return uniform01() < amplitudes(theta).p1 ? 1 : 0;
}

export function quantumBits(n, theta = Math.PI / 2) {
  const p1 = amplitudes(theta).p1;
  const threshold = p1 * 2 ** 32;
  const out = new Uint8Array(n);
  const buf = new Uint32Array(CHUNK);
  for (let i = 0; i < n; i += CHUNK) {
    crypto.getRandomValues(buf);
    const len = Math.min(CHUNK, n - i);
    for (let j = 0; j < len; j++) out[i + j] = buf[j] < threshold ? 1 : 0;
  }
  return out;
}

/** Packs bits (MSB first) into unsigned integers of `width` bits. */
export function bitsToInts(bits, width) {
  const out = [];
  for (let i = 0; i + width <= bits.length; i += width) {
    let v = 0;
    for (let j = 0; j < width; j++) v = v * 2 + bits[i + j];
    out.push(v);
  }
  return out;
}

/** n uniforms in [0, 1), each read off 32 simulated qubit measurements. */
export function quantumUniforms(n) {
  const out = new Float64Array(n);
  const buf = new Uint32Array(CHUNK);
  for (let i = 0; i < n; i += CHUNK) {
    crypto.getRandomValues(buf);
    const len = Math.min(CHUNK, n - i);
    for (let j = 0; j < len; j++) out[i + j] = buf[j] / 2 ** 32;
  }
  return out;
}

/** Splitter reflectivity R = P(bit 1) maps to the rotation angle theta. */
export const thetaFromReflectivity = (r) => 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, r))));
