import { useEffect, useRef } from 'react';
import { setupCanvas } from './canvasUtil.js';
import { byteCounts } from '../lib/stats.js';
import { COLORS } from '../theme.js';

/** Bar chart of how often each byte value 0..255 appears, with the uniform expectation as a line. */
export default function Histogram({ bytes, color = COLORS.quantum }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const w = canvas.clientWidth || 480;
    const h = 120;
    const ctx = setupCanvas(canvas, w, h);
    const counts = byteCounts(bytes);
    const expected = bytes.length / 256;
    const top = Math.max(expected * 2, 1);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    const bw = w / 256;
    for (let i = 0; i < 256; i++) {
      const bh = Math.min(1, counts[i] / top) * (h - 6);
      ctx.fillRect(i * bw, h - bh, Math.max(1, bw - 0.4), bh);
    }
    const ey = Math.round(h - (expected / top) * (h - 6)) + 0.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(0, ey); ctx.lineTo(w, ey); ctx.stroke();
    ctx.setLineDash([]);
  }, [bytes, color]);
  return <canvas ref={ref} style={{ height: 120, imageRendering: 'auto' }} />;
}
