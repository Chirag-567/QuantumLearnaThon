import { useEffect, useRef } from 'react';
import { COLORS, hexToRgb } from '../theme.js';

const RES = 32; // top 5 bits of each byte -> 32 x 32 cells
const BASE = hexToRgb(COLORS.surface);

/** Density of consecutive byte pairs (b_i, b_i+1). An even mid-tone wash = good. */
export default function PairHeatmap({ bytes, color = COLORS.quantum }) {
  const ref = useRef(null);
  useEffect(() => {
    const counts = new Uint32Array(RES * RES);
    for (let i = 0; i + 1 < bytes.length; i++) counts[(bytes[i] >> 3) * RES + (bytes[i + 1] >> 3)]++;
    const expected = Math.max(1, (bytes.length - 1) / (RES * RES));
    const rgb = hexToRgb(color);
    const canvas = ref.current;
    canvas.width = RES;
    canvas.height = RES;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(RES, RES);
    for (let x = 0; x < RES; x++) {
      for (let y = 0; y < RES; y++) {
        const v = Math.min(1, counts[x * RES + y] / (2 * expected));
        const p = 4 * ((RES - 1 - y) * RES + x);
        for (let k = 0; k < 3; k++) img.data[p + k] = BASE[k] + v * (rgb[k] - BASE[k]);
        img.data[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [bytes, color]);
  return <canvas ref={ref} style={{ aspectRatio: '1' }} />;
}
