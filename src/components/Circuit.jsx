import { COLORS } from '../theme.js';

const MONO = 'IBM Plex Mono, monospace';
const SANS = 'IBM Plex Sans, sans-serif';

/** |0> -- gate -- measure == bit, drawn in plain textbook style. */
export default function Circuit({ gate = 'H' }) {
  const ink = COLORS.ink;
  return (
    <div className="circuit">
      <svg viewBox="0 0 360 92" role="img" aria-label={`Circuit: qubit in state zero, ${gate} gate, measurement, classical bit`}>
        <text x="8" y="51" fill={ink} fontFamily={MONO} fontSize="16">|0⟩</text>
        <line x1="44" y1="45" x2="178" y2="45" stroke={ink} strokeWidth="1.5" />
        <rect x="90" y="23" width="58" height="44" rx="2" fill="#fff" stroke={ink} strokeWidth="1.5" />
        <text x="119" y="51" textAnchor="middle" fill={ink} fontFamily={SANS} fontWeight="600" fontSize={gate.length > 2 ? 14 : 20}>{gate}</text>
        <rect x="178" y="23" width="52" height="44" rx="2" fill="#fff" stroke={ink} strokeWidth="1.5" />
        <path d="M188 57 A 16 16 0 0 1 220 57" fill="none" stroke={ink} strokeWidth="1.5" />
        <line x1="204" y1="57" x2="215" y2="33" stroke={ink} strokeWidth="1.5" />
        <line x1="230" y1="42" x2="298" y2="42" stroke={ink} strokeWidth="1.2" />
        <line x1="230" y1="48" x2="298" y2="48" stroke={ink} strokeWidth="1.2" />
        <text x="306" y="50" fill={ink} fontFamily={SANS} fontSize="14">bit</text>
        <text x="119" y="86" textAnchor="middle" fill={COLORS.muted} fontFamily={SANS} fontSize="11.5">beam splitter</text>
        <text x="204" y="86" textAnchor="middle" fill={COLORS.muted} fontFamily={SANS} fontSize="11.5">detectors</text>
      </svg>
    </div>
  );
}
