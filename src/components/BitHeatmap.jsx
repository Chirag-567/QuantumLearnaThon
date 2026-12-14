import { useEffect, useRef } from 'react';
import { COLORS, hexToRgb } from '../theme.js';

const OFF = hexToRgb(COLORS.sunken);

/** Draws the first side*side bits as pixels: 1 = colour, 0 = paper. */
export default function BitHeatmap({ bits, side = 128, color = COLORS.quantum }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(side, side);
    const on = hexToRgb(color);
    for (let i = 0; i < side * side; i++) {
      const c = bits[i] === 1 ? on : OFF;
      img.data[4 * i] = c[0];
      img.data[4 * i + 1] = c[1];
      img.data[4 * i + 2] = c[2];
      img.data[4 * i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [bits, side, color]);
  return <canvas ref={ref} style={{ aspectRatio: '1' }} />;
}
