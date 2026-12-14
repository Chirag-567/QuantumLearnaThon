import { useEffect, useState } from 'react';
import Section from '../components/Section.jsx';
import { lcgSequence, randomMysteryLcg } from '../lib/lcg.js';
import { quantumBits, bitsToInts } from '../lib/quantum.js';
import { crackLcg, predictNext } from '../lib/crack.js';
import { fmt, shortNum, sub } from '../components/format.js';

const OBSERVE = 12;
const PREDICT = 10;
const WIDTH = 31; // quantum numbers are 31 measured qubits, the same range as the PRNG

const bitAgreement = (a, b) => {
  let same = 0;
  for (let k = 0; k < WIDTH; k++) if (Math.floor(a / 2 ** k) % 2 === Math.floor(b / 2 ** k) % 2) same++;
  return same / WIDTH;
};
// With no model to go on, the attacker's best move is a blind guess.
const blindGuess = () => Math.floor(Math.random() * 2 ** WIDTH);

export default function CrackIt() {
  const [target, setTarget] = useState('prng');
  const [secret, setSecret] = useState(randomMysteryLcg);
  const [stream, setStream] = useState(null);
  const [result, setResult] = useState(null);
  const [preds, setPreds] = useState([]);
  const [shown, setShown] = useState(0);
  const [pos, setPos] = useState(0); // how far the secret generator has already run

  const clear = () => { setStream(null); setResult(null); setPreds([]); setShown(0); };
  const switchTarget = (t) => { setTarget(t); clear(); };
  const newSecret = () => { setSecret(randomMysteryLcg()); setPos(0); clear(); };

  const intercept = () => {
    const n = OBSERVE + PREDICT;
    let xs;
    if (target === 'prng') {
      // Each batch continues where the generator left off, like a live system.
      const start = lcgSequence(secret, pos + 2)[pos + 1];
      xs = lcgSequence({ ...secret, seed: start }, n);
      setPos((p) => p + n);
    } else {
      xs = bitsToInts(quantumBits(WIDTH * n), WIDTH);
    }
    setStream({ observed: xs.slice(0, OBSERVE), future: xs.slice(OBSERVE) });
    setResult(null); setPreds([]); setShown(0);
  };

  const crack = () => setResult(crackLcg(stream.observed));

  const predict = () => {
    const seen = [...stream.observed];
    let model = result.ok ? result : null;
    const out = stream.future.map((actual) => {
      const guess = model ? predictNext(model, seen[seen.length - 1], 1)[0] : blindGuess();
      const row = { guess, actual, hit: guess === actual, bits: bitAgreement(guess, actual), recracked: false };
      seen.push(actual);
      if (model && !row.hit) {
        // A wrong call means the model was a near miss: refit on everything seen so far.
        const r = crackLcg(seen);
        model = r.ok ? r : null;
        row.recracked = true;
      }
      return row;
    });
    setPreds(out);
    setShown(0);
  };

  useEffect(() => {
    if (!preds.length || shown >= preds.length) return undefined;
    const id = setTimeout(() => setShown((s) => s + 1), 260);
    return () => clearTimeout(id);
  }, [preds, shown]);

  const done = preds.slice(0, shown);
  const exact = done.filter((p) => p.hit).length;
  const bitAcc = done.length ? done.reduce((s, p) => s + p.bits, 0) / done.length : 0;
  const isQ = target === 'quantum';
  const accent = isQ ? 'quantum' : 'classical';

  return (
    <Section
      id="crack"
      num="04"
      accent={isQ ? 'quantum' : 'classical'}
      kicker="Crack it"
      title="Twelve outputs are enough to break an LCG"
      lede={<>You're the attacker. A system is using a <strong>secret</strong> LCG (random prime modulus, random multiplier, increment and seed)
      and you can see some of its output. You don't know a single parameter. Watch the maths recover all of them, then predict the
      future. Then try the same attack on the quantum stream.</>}
    >
      <div className="row" style={{ marginBottom: 20 }}>
        <div className="pills">
          <button className={`pill ${!isQ ? 'on' : ''}`} onClick={() => switchTarget('prng')}>Target: secret PRNG</button>
          <button className={`pill q ${isQ ? 'on' : ''}`} onClick={() => switchTarget('quantum')}>Target: quantum stream (simulated)</button>
        </div>
        <span className="spacer" />
        {!isQ && <button className="btn small ghost" onClick={newSecret}>New secret generator</button>}
      </div>

      <div className="grid-lab">
        <div className={`card ${accent}`}>
          <div className="steps">
            <div className={`step ${stream ? 'done' : ''}`}>
              <span className="n">1</span>
              <div>
                <h3>Intercept {OBSERVE} outputs</h3>
                <p className="hint">{isQ ? `Each number is ${WIDTH} measured photons packed into an integer.` : 'Consecutive raw outputs, e.g. leaked session IDs or game rolls.'}</p>
                <div className="row" style={{ marginTop: 10 }}>
                  <button className={`btn ${accent}`} onClick={intercept}>{stream ? 'Intercept a fresh batch' : 'Intercept'}</button>
                </div>
                {stream && (
                  <div className="obs" style={{ marginTop: 12 }}>
                    {stream.observed.map((x, i) => <span key={i} className="chip">{fmt(x)}</span>)}
                  </div>
                )}
              </div>
            </div>

            <div className={`step ${result ? 'done' : ''}`}>
              <span className="n">2</span>
              <div>
                <h3>Recover the secret</h3>
                <p className="hint">If x<sub>n+1</sub> = a·x<sub>n</sub> + c (mod m), the differences obey t<sub>n+1</sub> ≡ a·t<sub>n</sub>, so
                  u<sub>n</sub> = t<sub>n+2</sub>t<sub>n</sub> − t<sub>n+1</sub>² is always a multiple of m. The gcd of a few u's reveals m.</p>
                <div className="row" style={{ marginTop: 10 }}>
                  <button className={`btn ${accent}`} disabled={!stream} onClick={crack}>Run the attack</button>
                </div>
              </div>
            </div>

            <div className={`step ${preds.length ? 'done' : ''}`}>
              <span className="n">3</span>
              <div>
                <h3>Predict the next {PREDICT}</h3>
                <p className="hint">Calls are made <em>before</em> each number is revealed.</p>
                <div className="row" style={{ marginTop: 10 }}>
                  <button className={`btn ${accent}`} disabled={!result} onClick={predict}>Predict the future</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className={`card ${accent}`}>
            <div className="card-title">
              <h3>The working</h3>
              {result && <span className={`badge ${result.ok ? (isQ ? 'fail' : 'pass') : (isQ ? 'pass' : 'fail')}`}>{result.ok ? 'generator recovered' : 'no generator fits'}</span>}
            </div>
            {!result ? (
              <p className="hint">Intercept some numbers and run the attack to see every step here.</p>
            ) : (
              <div className="math">
                {result.steps && (
                  <>
                    <div className="k">differences  tᵢ = xᵢ₊₁ − xᵢ</div>
                    {result.steps.t.slice(0, 3).map((t, i) => <div key={`t${i}`}>  t{sub(i)} = {shortNum(t, 26)}</div>)}
                    <div className="k">  …</div>
                    <div className="k">products  uᵢ = tᵢ₊₂·tᵢ − tᵢ₊₁²</div>
                    {result.steps.u.slice(0, 3).map((u, i) => <div key={`u${i}`}>  u{sub(i)} = {shortNum(u, 26)}</div>)}
                    <div className="k">  …</div>
                    <div>m = gcd(u₀, u₁, …) = <span className={result.ok ? 'hl-c' : 'err'}>{fmt(result.steps.g)}</span></div>
                  </>
                )}
                {result.ok ? (
                  <>
                    {result.steps.tried.length > 1 && <div className="k">  (removed a small extra factor: m = {fmt(result.big.m)})</div>}
                    <div>a = t₁ · t₀⁻¹ mod m = <span className="hl-c">{fmt(result.big.a)}</span></div>
                    <div>c = x₁ − a·x₀ mod m = <span className="hl-c">{fmt(result.big.c)}</span></div>
                    <div className="ok">✓ reproduces all {OBSERVE} intercepted numbers</div>
                  </>
                ) : (
                  <div className="err">✗ {result.reason}</div>
                )}
              </div>
            )}
            {result && !isQ && result.ok && (
              <div className="math" style={{ marginTop: 12 }}>
                <div className="k">the system's actual secret settings:</div>
                <div>m = {fmt(secret.m)} {secret.m === result.m ? <span className="ok">✓</span> : <span className="err">✗</span>}</div>
                <div>a = {fmt(secret.a)} {secret.a === result.a ? <span className="ok">✓</span> : <span className="err">✗</span>}</div>
                <div>c = {fmt(secret.c)} {secret.c === result.c ? <span className="ok">✓</span> : <span className="err">✗</span>}</div>
              </div>
            )}
            {result && isQ && !result.ok && (
              <p className="hint" style={{ marginTop: 12 }}>
                There is no formula to find. Each number came from fresh measurements that didn't depend on anything before them, so the
                attacker is left guessing blind.
              </p>
            )}
          </div>

          {preds.length > 0 && (
            <div className={`card ${accent}`}>
              <table className="pred-table">
                <thead><tr><th>#</th><th>predicted</th><th>actual</th><th>exact?</th><th>bits right</th></tr></thead>
                <tbody>
                  {preds.map((p, i) => (
                    <tr key={i}>
                      <td>x{sub(OBSERVE + i)}</td>
                      <td>{fmt(p.guess)}</td>
                      <td>{i < shown ? fmt(p.actual) : <span className="c-muted">•••</span>}</td>
                      <td className={p.hit ? 'hit' : 'miss'}>{i < shown ? `${p.hit ? '✓' : '✗'}${p.recracked ? ' ↻' : ''}` : ''}</td>
                      <td>{i < shown ? `${Math.round(p.bits * WIDTH)}/${WIDTH}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="scoreboard">
                <div className="score">
                  <div className="small">numbers predicted exactly</div>
                  <div className={`big ${exact === done.length && done.length ? 'c-good' : 'c-bad'}`}>{exact}/{done.length}</div>
                </div>
                <div className="score">
                  <div className="small">bit accuracy (coin flip = 50%)</div>
                  <div className={`big ${bitAcc > 0.9 ? 'c-good' : 'c-muted'}`}>{done.length ? `${(bitAcc * 100).toFixed(1)}%` : '—'}</div>
                </div>
              </div>
              {preds.some((p) => p.recracked) && !isQ && (
                <p className="hint" style={{ marginTop: 10 }}>↻ one call missed, so the attacker refitted with the extra number and carried on.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={`callout ${accent}`} style={{ marginTop: 24 }}>
        {isQ
          ? <><strong>Same attack, nothing to grab.</strong> The gcd step finds no modulus, and blind guesses match about half the bits, which is
            exactly a coin flip. That isn't because the formula is too hard to find. There is no formula.</>
          : <><strong>Every LCG falls to this, whatever its modulus.</strong> Modern non-cryptographic PRNGs (like the xorshift family behind
            many <code>Math.random()</code> implementations) take more outputs and a solver, but fall the same way. Only cryptographic
            generators seeded from real entropy resist it, and physical sources like quantum measurement are where that entropy comes from.</>}
      </div>
    </Section>
  );
}
