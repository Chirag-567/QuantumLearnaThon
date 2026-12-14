import { useMemo, useState } from 'react';
import Section from '../components/Section.jsx';
import ScatterCanvas from '../components/ScatterCanvas.jsx';
import Randu3D from '../components/Randu3D.jsx';
import { PRESETS, getPreset, lcgSequence, findCycle, normalizeSeed } from '../lib/lcg.js';
import { fmt, sub } from '../components/format.js';
import { COLORS } from '../theme.js';

const SHOW = 96;
const CYCLE_CAP = 200000;
const PAIRS = 6000;

const pick = ({ a, c, m, seed }) => ({ a, c, m, seed });
const isValid = ({ a, c, m, seed }) =>
  [a, c, m, seed].every(Number.isSafeInteger) && m >= 2 && m <= 2 ** 32 && a >= 0 && c >= 0;

function Field({ label, value, onChange, invalid }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        className={invalid ? 'invalid' : ''}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
      />
    </div>
  );
}

export default function PrngLab() {
  const [presetId, setPresetId] = useState('toy');
  const [form, setForm] = useState(() => {
    const p = pick(getPreset('toy'));
    return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)]));
  });
  const [rerun, setRerun] = useState(0);
  const [view3d, setView3d] = useState({ source: 'randu', mode: 'spin', key: 0 });

  const params = useMemo(() => Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? NaN : Number(v)])), [form]);
  const valid = isValid(params);

  const seq = useMemo(() => (valid ? lcgSequence(params, SHOW) : []), [params, valid]);
  const cycle = useMemo(() => (valid ? findCycle(params, CYCLE_CAP) : null), [params, valid]);
  const pairs = useMemo(() => {
    if (!valid) return { xs: [], ys: [] };
    const s = lcgSequence(params, PAIRS + 1);
    return { xs: s.slice(0, -1).map((x) => x / params.m), ys: s.slice(1).map((x) => x / params.m) };
  }, [params, valid]);

  const choosePreset = (id) => {
    setPresetId(id);
    const p = pick(getPreset(id));
    setForm(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])));
    setRerun(0);
  };
  const edit = (key) => (v) => { setPresetId('custom'); setForm((f) => ({ ...f, [key]: v })); setRerun(0); };

  const preset = getPreset(presetId);
  const walk = useMemo(() => {
    if (!valid) return [];
    const { a, c, m } = params;
    const x = lcgSequence(params, 5);
    return x.slice(0, 4).map((xi, i) => {
      const raw = BigInt(a) * BigInt(xi) + BigInt(c);
      return { i, xi, raw: raw.toString(), next: x[i + 1], a, c, m };
    });
  }, [params, valid]);

  const chipClass = (i) => {
    if (!cycle) return 'chip';
    const { mu, lambda } = cycle;
    if (i < mu) return 'chip tail';
    if (i >= mu + lambda) return `chip rep${i === mu + lambda ? ' start' : ''}`;
    return 'chip cyc';
  };

  const seed0 = valid ? normalizeSeed(params.seed, params.m) : 0;

  return (
    <Section
      id="clockwork"
      num="01"
      accent="classical"
      kicker="The clockwork"
      title="A pseudo-random generator is a formula on a loop"
      lede={<>Most software randomness comes from a <strong>linear congruential generator</strong> (LCG) or one of its descendants. It takes the
      last number, multiplies, adds, and wraps around. Nothing about it is random. Pick a seed and play with the dials.</>}
    >
      <div className="grid-lab">
        <div className="stack">
          <div className="card classical">
            <div className="card-title">
              <h3>x<sub>n+1</sub> = (a · x<sub>n</sub> + c) mod m</h3>
              <span className="badge info">deterministic</span>
            </div>
            <div className="pills">
              {PRESETS.map((p) => (
                <button key={p.id} className={`pill ${presetId === p.id ? 'on' : ''}`} onClick={() => choosePreset(p.id)}>{p.name}</button>
              ))}
              {presetId === 'custom' && <button className="pill on">Custom</button>}
            </div>
            <p className="hint" style={{ marginTop: 10 }}>{preset ? preset.blurb : 'Your own generator. Small m makes the loop easy to see.'}</p>
            <div className="fields">
              <Field label="multiplier a" value={form.a} onChange={edit('a')} invalid={!Number.isSafeInteger(params.a)} />
              <Field label="increment c" value={form.c} onChange={edit('c')} invalid={!Number.isSafeInteger(params.c)} />
              <Field label="modulus m" value={form.m} onChange={edit('m')} invalid={!(params.m >= 2 && params.m <= 2 ** 32)} />
              <Field label="seed x₀" value={form.seed} onChange={edit('seed')} invalid={!Number.isSafeInteger(params.seed)} />
            </div>
            {!valid && <p className="c-bad" style={{ marginTop: 10, fontSize: 14 }}>Use whole numbers, with 2 ≤ m ≤ 2³².</p>}
            {valid && (
              <div className="math walk">
                {walk.map((w) => (
                  <div key={w.i}>
                    <span className="k">x{sub(w.i + 1)} = ({fmt(w.a)} × {fmt(w.xi)} + {fmt(w.c)}) mod {fmt(w.m)} = </span>
                    <span className="k">{fmt(w.raw)} mod {fmt(w.m)} = </span>
                    <span className="hl-c">{fmt(w.next)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card classical">
            <div className="card-title">
              <h3>The first {SHOW} outputs</h3>
              {cycle ? (
                <span className="badge fail">repeats every {fmt(cycle.lambda)}</span>
              ) : (
                <span className="badge info">no repeat in {fmt(CYCLE_CAP)} steps</span>
              )}
            </div>
            <div className="chips">
              {seq.map((x, i) => <span key={i} className={chipClass(i)}>{x}</span>)}
            </div>
            <div className="legend">
              {cycle ? (
                <>
                  <span><i style={{ background: 'var(--classical)' }} />first time round the loop</span>
                  <span><i style={{ background: 'var(--bad)' }} />exact repeat, forever</span>
                  {cycle.mu > 0 && <span><i style={{ background: 'var(--dim)' }} />lead-in before the loop</span>}
                </>
              ) : (
                <span>It can only ever hold m = {valid ? fmt(params.m) : '?'} different states, so it <strong>must</strong> repeat eventually. Shrink m to watch it happen.</span>
              )}
            </div>
          </div>

          <div className="card classical">
            <div className="card-title">
              <h3>Same seed in, same numbers out</h3>
              <button className="btn small classical" onClick={() => setRerun((r) => r + 1)}>Run it again with seed {valid ? fmt(seed0) : '?'}</button>
            </div>
            <div className="rerun-row">
              <span className="lab">run 1</span>
              <div className="obs">{seq.slice(0, 12).map((x, i) => <span className="chip" key={i}>{x}</span>)}</div>
            </div>
            {Array.from({ length: Math.min(rerun, 3) }, (_, r) => (
              <div className="rerun-row" key={`${rerun}-${r}`}>
                <span className="lab">run {r + 2}</span>
                <div className="obs">{(valid ? lcgSequence(params, 12) : []).map((x, i) => <span className="chip flash-in" key={i}>{x}</span>)}</div>
              </div>
            ))}
            <p className="hint" style={{ marginTop: 12 }}>
              {rerun > 0
                ? <>Identical, every time. <strong className="c-classical">Anyone who learns the seed can replay your "random" numbers</strong>: your lottery draw, your game's loot, or the key your app just generated.</>
                : 'Press the button to restart the generator from the same seed.'}
            </p>
          </div>
        </div>

        <div className="stack">
          <div className="card classical">
            <div className="card-title">
              <h3>Consecutive pairs (x<sub>n</sub>, x<sub>n+1</sub>)</h3>
              <span className="badge info">{fmt(Math.min(PAIRS, cycle ? cycle.lambda : PAIRS))} distinct pairs</span>
            </div>
            <div className="scatter-wrap">
              <ScatterCanvas xs={pairs.xs} ys={pairs.ys} color={COLORS.classical} size={valid && params.m <= 256 ? 7 : 2} />
            </div>
            <p className="axis-note">horizontal: xₙ / m · vertical: xₙ₊₁ / m</p>
            <p className="hint" style={{ marginTop: 10 }}>
              True randomness would fill this square with even noise. Because x<sub>n+1</sub> is a fixed function of x<sub>n</sub>,
              every LCG puts its pairs on a <strong>handful of straight lines</strong>. Try the <em>Weak multiplier</em> preset (9 lines)
              or the Toy LCG (one dot per state).
            </p>
          </div>
        </div>
      </div>

      <h3 className="subhead">Going 3D: the hidden planes of RANDU</h3>
      <p className="subtext">
        IBM's RANDU was the default generator on many 1960s and 70s mainframes, and results computed with it ended up in published
        research. Plot every three consecutive outputs as a point in a cube. It looks like a fair cloud until you turn it the right way.
      </p>
      <div className="grid-lab">
        <div>
          <Randu3D source={view3d.source} mode={view3d.mode} animKey={view3d.key} />
          <div className="row" style={{ marginTop: 12 }}>
            <div className="pills">
              <button className={`pill ${view3d.source === 'randu' ? 'on' : ''}`} onClick={() => setView3d((v) => ({ ...v, source: 'randu' }))}>RANDU</button>
              <button className={`pill q ${view3d.source === 'quantum' ? 'on' : ''}`} onClick={() => setView3d((v) => ({ ...v, source: 'quantum' }))}>Quantum (simulated)</button>
            </div>
            <span className="spacer" />
            <button className="btn small classical" onClick={() => setView3d((v) => ({ ...v, mode: 'edge', key: v.key + 1 }))}>Turn to the hidden angle</button>
            <button className="btn small ghost" onClick={() => setView3d((v) => ({ ...v, mode: 'spin', key: v.key + 1 }))}>Spin</button>
          </div>
        </div>
        <div className="card classical">
          <h3>Why exactly 15 planes?</h3>
          <div className="math" style={{ marginTop: 12 }}>
            <div><span className="k">RANDU:</span> x<sub>n+1</sub> = 65539 · x<sub>n</sub> mod 2³¹</div>
            <div><span className="k">a = 65539 = 2¹⁶ + 3</span></div>
            <div><span className="k">a² = 2³² + 6·2¹⁶ + 9 ≡ </span><span className="hl-c">6a − 9</span><span className="k"> (mod 2³¹)</span></div>
            <div><span className="k">⇒ </span>x<sub>n+2</sub> = 6·x<sub>n+1</sub> − 9·x<sub>n</sub><span className="k"> (mod 2³¹)</span></div>
            <div><span className="k">⇒ </span><span className="hl-c">9u − 6v + w = whole number</span></div>
            <div><span className="k">   with u, v, w ∈ [0, 1) ⇒ value ∈ {'{'}−5 … 9{'}'}</span></div>
            <div><span className="k">⇒ </span><span className="hl-c">only 15 planes</span><span className="k"> hold every point</span></div>
          </div>
          <p className="hint" style={{ marginTop: 12 }}>
            Press <strong>Turn to the hidden angle</strong>: the cube rotates so you look straight along the planes. Switch to the
            quantum source and do the same. There is no angle that hides structure, because there is none to hide.
          </p>
        </div>
      </div>
    </Section>
  );
}
