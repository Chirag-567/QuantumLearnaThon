import { useState } from 'react';
import Hero from './sections/Hero.jsx';
import PrngLab from './sections/PrngLab.jsx';
import QuantumLab from './sections/QuantumLab.jsx';
import TestsArena from './sections/TestsArena.jsx';
import CrackIt from './sections/CrackIt.jsx';
import WhyItMatters from './sections/WhyItMatters.jsx';

const NAV = [
  ['clockwork', '01 Clockwork'],
  ['quantum', '02 Quantum coin'],
  ['tests', '03 Test arena'],
  ['crack', '04 Crack it'],
  ['why', '05 Why it matters'],
];

export default function App() {
  // Beam-splitter reflectivity, shared by the quantum lab and the test arena.
  const [reflectivity, setReflectivity] = useState(0.5);

  return (
    <>
      <nav className="topnav">
        <a href="#top" className="brand">
          Clockwork <em>vs.</em> Quantum
        </a>
        <div className="navlinks">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`}>{label}</a>
          ))}
        </div>
        <span className="sim-badge" title="Quantum measurements are simulated in your browser">Simulated QRNG</span>
      </nav>
      <main>
        <Hero />
        <PrngLab />
        <QuantumLab reflectivity={reflectivity} setReflectivity={setReflectivity} />
        <TestsArena reflectivity={reflectivity} setReflectivity={setReflectivity} />
        <CrackIt />
        <WhyItMatters />
      </main>
      <footer className="footer">
        <p>
          Built for the Quantum Learnathon · Track 06 · Quantum Random Number Generation.
          Quantum measurements are simulated in-browser with <code>crypto.getRandomValues</code>; all maths runs live on this page.
        </p>
      </footer>
    </>
  );
}
