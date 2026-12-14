import { useMemo, useState } from 'react';
import Section from '../components/Section.jsx';
import BitHeatmap from '../components/BitHeatmap.jsx';
import PairHeatmap from '../components/PairHeatmap.jsx';
import Histogram from '../components/Histogram.jsx';
import { PRESETS, getPreset, findCycle } from '../lib/lcg.js';
import { quantumBits, thetaFromReflectivity } from '../lib/quantum.js';
import { monobit, runsTest, chiSquareBytes, shannonEntropy, bitsToBytes, prngBits, topBitIndex } from '../lib/stats.js';
import { fmt, fmtP } from '../components/format.js';
import { COLORS } from '../theme.js';

const N_BITS = 1 << 17; // 131,072 bits = 16,384 bytes
const ALPHA = 0.01;
const ENTROPY_PASS = 7.95;

function analyze(bits) {
  const bytes = bitsToBytes(bits);
  let ones = 0;
  for (let i = 0; i < bits.length; i++) ones += bits[i];
  return { bits, bytes, ones, mono: monobit(bits), runs: runsTest(bits), chi: chiSquareBytes(bytes), entropy: shannonEntropy(bytes) };
}

const Verdict = ({ pass }) => <span className={`badge ${pass ? 'pass' : 'fail'}`}>{pass ? 'pass' : 'fail'}</span>;

function Visuals({ result, color }) {
  return (
    <div className="viz-grid">
      <div className="viz">
        <span className="cap">First 16,384 bits (1 = lit)</span>
        <BitHeatmap bits={result.bits} color={color} />
      </div>
      <div className="viz">
        <span className="cap">Byte pairs (bᵢ, bᵢ₊₁), density</span>
        <PairHeatmap bytes={result.bytes} color={color} />
      </div>
      <div className="viz full">
        <span className="cap">Byte histogram (0 → 255), dashed = perfectly even</span>
        <Histogram bytes={result.bytes} color={color} />
      </div>
    </div>
  );
}

export default function TestsArena({ reflectivity, setReflectivity }) {
  const [srcId, setSrcId] = useState('minstd');
  const preset = getPreset(srcId);
  const top = topBitIndex(preset.m);
  const [bitIndex, setBitIndex] = useState(top);
  const [nonce, setNonce] = useState(0);
  const bit = Math.min(bitIndex, top);
  const theta = thetaFromReflectivity(reflectivity);

  const classical = useMemo(
    () => analyze(prngBits({ ...preset, seed: preset.seed + nonce * 7920 }, N_BITS, bit)),
    [preset, nonce, bit]
  );
  const quantum = useMemo(() => analyze(quantumBits(N_BITS, theta)), [theta, nonce]);
  const period = useMemo(() => findCycle({ ...preset, seed: preset.seed + nonce * 7920 }, 200000), [preset, nonce]);

  const chooseSource = (id) => { setSrcId(id); setBitIndex(topBitIndex(getPreset(id).m)); };

  const rows = [
    {
      name: 'Share of 1s',
      what: 'A fair coin lands near 50%.',
      c: `${((100 * classical.ones) / N_BITS).toFixed(2)}%`,
      q: `${((100 * quantum.ones) / N_BITS).toFixed(2)}%`,
    },
    {
      name: 'Frequency (monobit) test',
      what: 'p-value: could a fair coin give this many 1s? Below 0.01 = suspicious.',
      c: fmtP(classical.mono.p), cp: classical.mono.p >= ALPHA,
      q: fmtP(quantum.mono.p), qp: quantum.mono.p >= ALPHA,
    },
    {
      name: 'Runs test',
      what: 'p-value: does it switch 0↔1 as often as a fair coin, not too often or too rarely?',
      c: fmtP(classical.runs.p), cp: classical.runs.p >= ALPHA,
      q: fmtP(quantum.runs.p), qp: quantum.runs.p >= ALPHA,
    },
    {
      name: 'Chi-square on bytes',
      what: 'p-value: are all 256 byte values equally common?',
      c: fmtP(classical.chi.p), cp: classical.chi.p >= ALPHA,
      q: fmtP(quantum.chi.p), qp: quantum.chi.p >= ALPHA,
    },
    {
      name: 'Shannon entropy',
      what: `Bits of surprise per byte. 8 is the maximum; ≥ ${ENTROPY_PASS} passes here.`,
      c: `${classical.entropy.toFixed(3)} / 8`, cp: classical.entropy >= ENTROPY_PASS,
      q: `${quantum.entropy.toFixed(3)} / 8`, qp: quantum.entropy >= ENTROPY_PASS,
    },
    {
      name: 'Internal state repeats after',
      what: 'A PRNG is a finite machine, so it must loop. A measurement has no state to loop.',
      c: period ? `${fmt(period.lambda)} outputs` : `> 200,000 (≤ ${fmt(preset.m)})`, cp: period ? period.lambda > N_BITS : true,
      q: 'never: no state', qp: true,
    },
  ];
  const cFails = rows.filter((r) => r.cp === false).length;
  const qFails = rows.filter((r) => r.qp === false).length;

  return (
    <Section
      id="tests"
      num="03"
      accent="violet"
      kicker="Test arena"
      title="Put both streams through randomness tests"
      lede={<>Each side generates <strong>{fmt(N_BITS)} bits</strong>, which then go through simplified versions of standard statistical
      tests (in the style of NIST SP 800-22). Bad generators get caught quickly. The surprise is what happens with a good one.</>}
    >
      <div className="arena-controls">
        <div className="card classical">
          <div className="card-title"><h3 className="c-classical">Classical source</h3><span className={`badge ${cFails ? 'fail' : 'pass'}`}>{cFails ? `${cFails} test${cFails > 1 ? 's' : ''} failed` : 'all tests pass'}</span></div>
          <div className="pills">
            {PRESETS.map((p) => (
              <button key={p.id} className={`pill ${srcId === p.id ? 'on' : ''}`} onClick={() => chooseSource(p.id)}>{p.name}</button>
            ))}
          </div>
          <div className="slider classical" style={{ marginTop: 14 }}>
            <span>Bit taken from each output</span>
            <input type="range" min="0" max={top} step="1" value={bit} onChange={(e) => setBitIndex(Number(e.target.value))} />
            <span className="val">bit {bit}{bit === top ? ' (top)' : bit === 0 ? ' (lowest)' : ''}</span>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>The low bits of a power-of-two LCG are notoriously weak. RANDU's lowest bit is <em>always</em> 1. Slide down and watch.</p>
        </div>
        <div className="card quantum">
          <div className="card-title"><h3 className="c-quantum">Quantum source <span className="badge sim" style={{ marginLeft: 6 }}>simulated</span></h3><span className={`badge ${qFails ? 'fail' : 'pass'}`}>{qFails ? `${qFails} test${qFails > 1 ? 's' : ''} failed` : 'all tests pass'}</span></div>
          <div className="slider" style={{ marginTop: 4 }}>
            <span>Mirror reflectivity</span>
            <input type="range" min="0" max="1" step="0.01" value={reflectivity} onChange={(e) => setReflectivity(Number(e.target.value))} />
            <span className="val">{Math.abs(reflectivity - 0.5) < 1e-9 ? '50:50' : `${Math.round((1 - reflectivity) * 100)}:${Math.round(reflectivity * 100)}`}</span>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>Shared with the lab above. Skew it to see the tests catch a biased device.</p>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn small" onClick={() => setNonce((n) => n + 1)}>Draw fresh samples</button>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card classical"><Visuals result={classical} color={COLORS.classical} /></div>
        <div className="card quantum"><Visuals result={quantum} color={COLORS.quantum} /></div>
      </div>

      <div className="card" style={{ marginTop: 20, overflowX: 'auto' }}>
        <table className="stats">
          <thead>
            <tr>
              <th>Test</th>
              <th className="c">{preset.name} · bit {bit}</th>
              <th className="q">Quantum (simulated)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <td><div>{r.name}</div><div className="what">{r.what}</div></td>
                <td className="val">{r.c}{r.cp !== undefined && <Verdict pass={r.cp} />}</td>
                <td className="val">{r.q}{r.qp !== undefined && <Verdict pass={r.qp} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="callout" style={{ marginTop: 20 }}>
        <strong>The twist:</strong> pick <em>MINSTD</em> at the top bit and it passes everything, just like the quantum stream. Statistical tests
        can only spot <em>bad</em> generators. They can't tell a good formula from true randomness. What gives a PRNG away is that it's{' '}
        <strong>predictable</strong>, and section 04 shows how fast that can be exploited.
      </div>
    </Section>
  );
}
