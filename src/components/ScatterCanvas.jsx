import { useEffect, useRef } from 'react';
import { setupCanvas } from './canvasUtil.js';
import { COLORS } from '../theme.js';

/** Plots points (xs[i], ys[i]) in the unit square. */
export default function ScatterCanvas({ xs, ys, color = COLORS.classical, size = 2, alpha = 0.8 }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const w = canvas.clientWidth || 360;
    const ctx = setupCanvas(canvas, w, w);
    ctx.clearRect(0, 0, w, w);
    ctx.strokeStyle = COLORS.rule;
    ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) {
      const g = Math.round((k * w) / 4) + 0.5;
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, w); ctx.moveTo(0, g); ctx.lineTo(w, g); ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const pad = 6;
    const span = w - 2 * pad;
    for (let i = 0; i < xs.length; i++) {
      ctx.fillRect(pad + xs[i] * span - size / 2, pad + (1 - ys[i]) * span - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }, [xs, ys, color, size, alpha]);
  return <canvas ref={ref} />;
}
