/** Thousands separators; exact for BigInts and integer strings of any size. */
export const fmt = (n) =>
  typeof n === 'bigint' || (typeof n === 'string' && /^-?\d+$/.test(n))
    ? BigInt(n).toLocaleString('en-US')
    : Number(n).toLocaleString('en-US');

export function fmtP(p) {
  if (!Number.isFinite(p)) return '—';
  if (p < 0.0001) return '< 0.0001';
  return p.toFixed(4);
}

/** Shortens huge integers for display: 123456…789012 */
export function shortNum(s, max = 18) {
  const str = String(s);
  if (str.length <= max) return str;
  const neg = str.startsWith('-');
  const body = neg ? str.slice(1) : str;
  const keep = Math.floor((max - 1) / 2);
  return `${neg ? '−' : ''}${body.slice(0, keep)}…${body.slice(-keep)} (${body.length} digits)`;
}

export const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
export const sub = (n) => String(n).split('').map((d) => SUB[+d]).join('');
