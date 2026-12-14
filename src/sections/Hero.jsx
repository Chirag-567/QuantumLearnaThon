import { useEffect, useMemo, useState } from 'react';
import { getPreset, makeStepper } from '../lib/lcg.js';
import { uniform01 } from '../lib/quantum.js';

const LEN = 12;
const pad = (n) => String(n).padStart(3, '0');

export default function Hero() {
  // Which stream is which is decided at random, so the visitor really has to guess.
  const quantumFirst = useMemo(() => uniform01() < 0.5, []);
  const [classical, setClassical] = useState([]);
  const [quantum, setQuantum] = useState([]);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const p = getPreset('minstd');
    const step = makeStepper(p);
    let x = p.seed;
    let k = 0;
    const id = setInterval(() => {
      x = step(x);
      k += 1;
      setClassical((s) => [{ k, v: pad(x % 1000) }, ...s].slice(0, LEN));
      setQuantum((s) => [{ k, v: pad(Math.floor(uniform01() * 1000)) }, ...s].slice(0, LEN));
    }, 420);
    return () => clearInterval(id);
  }, []);

  const streams = quantumFirst
    ? [{ kind: 'q', nums: quantum }, { kind: 'c', nums: classical }]
    : [{ kind: 'c', nums: classical }, { kind: 'q', nums: quantum }];

  return (
    <section className="hero" id="top">
      <div>
        <div className="kicker"><span className="num">QRNG</span>Track 06 · Quantum random number generation</div>
        <h1>Can you predict <em>the next number?</em></h1>
        <p className="lede">
          Your computer's "random" numbers come from a <strong>clockwork formula</strong>: know its seed and you know every number it
          will ever produce. A quantum measurement has <strong>no seed to steal</strong>. This page lets you see that difference,
          test it, and then break a classical generator live.
        </p>
        <div className="row">
          <a className="btn primary" href="#clockwork">Start with the PRNG</a>
          <a className="btn" href="#crack">Jump to the attack</a>
        </div>
      </div>
      <div className="streams">
        {streams.map((s, i) => (
          <div key={s.kind} className={`stream ${revealed ? s.kind : ''}`}>
            <div className="stream-head">
              <span>Stream {i === 0 ? 'A' : 'B'}</span>
              <span>{revealed ? (s.kind === 'c' ? <span className="c-classical">PRNG · MINSTD, seed 42</span> : <span className="c-quantum">Quantum · beam splitter (simulated)</span>) : '???'}</span>
            </div>
            <div className="stream-nums">
              {s.nums.map((n) => <span key={n.k}>{n.v}</span>)}
            </div>
          </div>
        ))}
        <p className="hero-question">
          {revealed ? 'Both look random. Only one of them is predictable. Scroll down to see why.' : 'One stream is a formula, one is quantum. Can you tell which?'}
        </p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 0 }}>
          <button className="btn small" onClick={() => setRevealed((r) => !r)}>{revealed ? 'Hide labels' : 'Reveal which is which'}</button>
        </div>
      </div>
    </section>
  );
}
