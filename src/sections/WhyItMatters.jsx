import Section from '../components/Section.jsx';

const INCIDENTS = [
  {
    year: '1995 · Netscape',
    title: 'Browser encryption keys from the clock',
    text: 'Early Netscape SSL seeded its generator from the time of day and process IDs. Two researchers showed the session keys could be recovered in minutes, or less.',
  },
  {
    year: '2008 · Debian OpenSSL',
    title: '32,768 possible keys',
    text: 'A code clean-up removed almost all entropy, leaving the process ID as the seed. Every SSH and SSL key made on affected systems came from a tiny, guessable set.',
  },
  {
    year: '2013 · Android Bitcoin wallets',
    title: 'Repeated randomness, stolen coins',
    text: 'A flaw in Android\'s SecureRandom let signatures reuse "random" values. Attackers used that to compute private keys and drain wallets.',
  },
  {
    year: '2005–2011 · US lotteries',
    title: 'A rigged random number generator',
    text: 'An insider at a lottery association installed code that made the draw predictable on certain dates, and used it to claim jackpots.',
  },
];

const USES = [
  { title: 'Cryptographic keys', text: 'Every TLS session, SSH key and wallet starts with unpredictable bits. Predictable seeds mean predictable keys.' },
  { title: 'Quantum key distribution', text: 'Protocols such as BB84 need truly random basis choices. A predictable choice breaks the security proof.' },
  { title: 'Fair draws and simulations', text: 'Lotteries, online games and Monte Carlo science all depend on nobody being able to steer or replay the numbers.' },
];

export default function WhyItMatters() {
  return (
    <Section
      id="why"
      num="05"
      kicker="Why it matters"
      title="Predictable randomness has caused real breaches"
      lede={<>Every incident below has the same root cause you just exploited: <strong>a generator whose next output could be
      worked out</strong>. Security doesn't depend on numbers looking random. It depends on nobody being able to predict them.</>}
    >
      <div className="grid-2">
        {INCIDENTS.map((x) => (
          <div className="card incident" key={x.year}>
            <span className="year">{x.year}</span>
            <h3>{x.title}</h3>
            <p>{x.text}</p>
          </div>
        ))}
      </div>

      <h3 className="subhead">Where quantum randomness comes in</h3>
      <div className="grid-3">
        {USES.map((x) => (
          <div className="card incident q" key={x.title}>
            <h3>{x.title}</h3>
            <p>{x.text}</p>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginTop: 20 }}>
        <div className="card quantum">
          <h3>Real QRNGs today</h3>
          <p className="hint" style={{ marginTop: 8 }}>
            QRNG chips already ship commercially. ID Quantique's tiny QRNG chip went into Samsung's Galaxy Quantum phones from 2020, and
            research groups such as ANU's run public quantum random number services. A real device swaps the one simulated line on this
            page for a photon detector, then runs health tests and an extractor (exactly like the test arena) before releasing bits.
          </p>
        </div>
        <div className="card">
          <h3>How this page works</h3>
          <div className="math" style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>
            <div><span className="hl-c">PRNGs</span>   exact LCG arithmetic (BigInt where 2⁵³ overflows)</div>
            <div><span className="hl-q">Quantum</span> Born rule, P(1) = sin²(θ/2); collapse sampled with crypto.getRandomValues <span className="k">(simulated)</span></div>
            <div><span className="hl-v">Tests</span>   monobit, runs and chi-square (NIST SP 800-22 style), Shannon entropy</div>
            <div><span className="hl-c">Attack</span>  m = gcd(tₙ₊₂tₙ − tₙ₊₁²), then a and c by modular inverse</div>
            <div><span className="k">Stack</span>   React, Three.js (react-three-fiber), Vite; fully client-side</div>
          </div>
        </div>
      </div>
    </Section>
  );
}
