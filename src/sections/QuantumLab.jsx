import { useCallback, useRef, useState } from 'react';
import Section from '../components/Section.jsx';
import OpticalBench3D from '../components/OpticalBench3D.jsx';
import Circuit from '../components/Circuit.jsx';
import { amplitudes, quantumBits, thetaFromReflectivity } from '../lib/quantum.js';
import { fmt } from '../components/format.js';

const KEEP_BITS = 96;
const f3 = (x) => x.toFixed(3);

function Bar({ label, value, max = 1, color, text }) {
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} /></div>
      <span className="v">{text}</span>
    </div>
  );
}

export default function QuantumLab({ reflectivity, setReflectivity }) {
  const theta = thetaFromReflectivity(reflectivity);
  const { a0, a1, p0, p1 } = amplitudes(theta);
  const balanced = Math.abs(reflectivity - 0.5) < 1e-9;

  const queueRef = useRef([]);
  const [rate, setRate] = useState(0);
  const [counts, setCounts] = useState([0, 0]);
  const [bits, setBits] = useState([]);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [last, setLast] = useState(null);

  const onDetect = useCallback((bit, guess) => {
    setCounts((c) => (bit ? [c[0], c[1] + 1] : [c[0] + 1, c[1]]));
    setBits((b) => [...b, bit].slice(-KEEP_BITS));
    if (guess === 0 || guess === 1) {
      setScore((s) => ({ right: s.right + (guess === bit ? 1 : 0), total: s.total + 1 }));
      setLast({ guess, bit });
    }
  }, []);

  const fire = (guess = null) => queueRef.current.push({ guess });
  const burst = () => {
    const b = quantumBits(10000, theta);
    let ones = 0;
    for (const x of b) ones += x;
    setCounts((c) => [c[0] + b.length - ones, c[1] + ones]);
    setBits((prev) => [...prev, ...b.slice(-KEEP_BITS)].slice(-KEEP_BITS));
  };
  const reset = () => { setCounts([0, 0]); setBits([]); setScore({ right: 0, total: 0 }); setLast(null); };

  const total = counts[0] + counts[1];
  const obs0 = total ? counts[0] / total : 0;
  const obs1 = total ? counts[1] / total : 0;
  const gate = balanced ? 'H' : 'Ry(θ)';

  return (
    <Section
      id="quantum"
      num="02"
      accent="quantum"
      kicker="The quantum coin"
      title="A photon at a beam splitter: randomness with no seed"
      lede={<>A single photon hits a 50:50 beam splitter. Quantum mechanics puts it in a <strong>superposition of both paths</strong> at
      once. Only when a detector clicks does it become one or the other, and <strong>nothing decides which ahead of time</strong>:
      there's no seed and no hidden state to copy. On a chip this is a qubit through a Hadamard gate, then measured.</>}
    >
      <div className="grid-lab">
        <div className="stack">
          <OpticalBench3D theta={theta} queueRef={queueRef} rate={rate} onDetect={onDetect} />
          <div className="row">
            <button className="btn quantum" onClick={() => fire()}>Fire one photon</button>
            <button className={`btn ${rate ? 'active' : ''}`} onClick={() => setRate((r) => (r ? 0 : 6))}>{rate ? 'Stop stream' : 'Stream photons'}</button>
            <button className="btn" onClick={burst}>Measure 10,000 at once</button>
            <span className="spacer" />
            <button className="btn ghost small" onClick={reset}>Reset</button>
          </div>
          <div className="counters">
            <div className="counter">
              <div className="small">D0 clicks → bit 0</div>
              <div className="big c-quantum">{fmt(counts[0])}</div>
              <div className="small">{total ? `${(obs0 * 100).toFixed(2)}%` : '—'}</div>
            </div>
            <div className="counter">
              <div className="small">D1 clicks → bit 1</div>
              <div className="big c-violet">{fmt(counts[1])}</div>
              <div className="small">{total ? `${(obs1 * 100).toFixed(2)}%` : '—'}</div>
            </div>
          </div>
          <div className="card quantum">
            <div className="card-title">
              <h3>Your random bits</h3>
              <span className="badge sim">simulated measurement</span>
            </div>
            <div className="bitstream">
              {bits.length ? bits.map((b, i) => <span key={i} className={b ? '' : 'z'}>{b}</span>) : <span className="c-muted" style={{ letterSpacing: 0 }}>Fire some photons. Each click is one bit.</span>}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card quantum">
            <div className="card-title"><h3>The same thing as a circuit</h3><span className="badge info">1 qubit</span></div>
            <Circuit gate={gate} />
            <div className="math" style={{ marginTop: 12 }}>
              {balanced ? (
                <>
                  <div><span className="k">H = 1/√2 · [ 1   1 ]</span></div>
                  <div><span className="k">           [ 1  −1 ]</span></div>
                  <div>|ψ⟩ = H|0⟩ = 1/√2 · [1, 1]ᵀ = <span className="hl-q">[{f3(a0)}, {f3(a1)}]ᵀ</span></div>
                </>
              ) : (
                <>
                  <div><span className="k">Ry(θ) = [ cos θ/2  −sin θ/2 ]   θ = {f3(theta)} rad</span></div>
                  <div><span className="k">        [ sin θ/2   cos θ/2 ]</span></div>
                  <div>|ψ⟩ = Ry(θ)|0⟩ = <span className="hl-q">[{f3(a0)}, {f3(a1)}]ᵀ</span></div>
                </>
              )}
              <div>P(D0) = |α₀|² = <span className="hl-q">{f3(p0)}</span>    P(D1) = |α₁|² = <span className="hl-v">{f3(p1)}</span></div>
              <div><span className="k">Born rule: the detector click is a sample from |α|²</span></div>
            </div>
          </div>

          <div className="card quantum">
            <div className="card-title"><h3>Amplitudes → probabilities → reality</h3></div>
            <div className="bars">
              <Bar label="|α₀| amplitude" value={a0} color="var(--quantum)" text={f3(a0)} />
              <Bar label="|α₁| amplitude" value={a1} color="var(--violet)" text={f3(a1)} />
              <Bar label="P(0) predicted" value={p0} color="var(--quantum)" text={f3(p0)} />
              <Bar label="P(1) predicted" value={p1} color="var(--violet)" text={f3(p1)} />
              <Bar label="0s observed" value={obs0} color="var(--quantum)" text={total ? f3(obs0) : '—'} />
              <Bar label="1s observed" value={obs1} color="var(--violet)" text={total ? f3(obs1) : '—'} />
            </div>
            <div className="slider" style={{ marginTop: 16 }}>
              <span>Mirror reflectivity</span>
              <input type="range" min="0" max="1" step="0.01" value={reflectivity} onChange={(e) => setReflectivity(Number(e.target.value))} />
              <span className="val">{balanced ? '50:50' : `${Math.round((1 - reflectivity) * 100)}:${Math.round(reflectivity * 100)}`}</span>
            </div>
            <p className="hint" style={{ marginTop: 8 }}>
              Real splitters are never perfect. Skew the mirror and the bits become <strong>biased</strong> (still unpredictable one by one, but
              lower in entropy). The test arena below will catch it. Real QRNGs fix this with a post-processing step called randomness extraction.
            </p>
            {!balanced && <button className="btn small" style={{ marginTop: 10 }} onClick={() => setReflectivity(0.5)}>Back to 50:50</button>}
          </div>

          <div className="card quantum">
            <div className="card-title">
              <h3>Guess the next detector</h3>
              <span className="badge info">{score.total ? `you: ${score.right}/${score.total} · ${Math.round((100 * score.right) / score.total)}%` : 'call it before it lands'}</span>
            </div>
            <p className="hint">Guess which detector will click, then fire. However clever your strategy, you will hover around {Math.round(Math.max(p0, p1) * 100)}%.</p>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" onClick={() => fire(0)}>I say D0</button>
              <button className="btn" onClick={() => fire(1)}>I say D1</button>
            </div>
            <p className="guess-result" style={{ marginTop: 10 }}>
              {last && (last.guess === last.bit
                ? <span className="c-good">You said D{last.guess}. It hit D{last.bit}. Correct.</span>
                : <span className="c-bad">You said D{last.guess}. It hit D{last.bit}.</span>)}
            </p>
          </div>
        </div>
      </div>

      <div className="callout quantum" style={{ marginTop: 24 }}>
        <strong>About this simulation:</strong> your browser can't host a photon, so the moment of collapse is sampled with{' '}
        <code>crypto.getRandomValues</code>, weighted by the Born-rule probabilities shown above. Everything else on this page (the state,
        the amplitudes, the tests, the attack) is exactly what you would run against a real QRNG device.
      </div>
    </Section>
  );
}
