import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { amplitudes, measure } from '../lib/quantum.js';
import { useInView } from '../hooks/useInView.js';
import { COLORS } from '../theme.js';

const Y = 0.4;
const SRC = new THREE.Vector3(-3.4, Y, 0);
const BS = new THREE.Vector3(0, Y, 0);
const D0 = new THREE.Vector3(3.4, Y, 0); // transmitted -> bit 0
const D1 = new THREE.Vector3(0, Y, -3.4); // reflected  -> bit 1
const POOL = 24;
const SPEED = 5.2;
const ARM = BS.distanceTo(D0);

// Plain DOM labels pinned to 3D points (projected every frame).
const LABELS = [
  { text: 'Single-photon source', cls: '', at: new THREE.Vector3(SRC.x - 0.35, Y + 0.75, 0) },
  { text: 'Beam splitter = H gate', cls: 'q', at: new THREE.Vector3(0.25, Y + 0.95, 0.55) },
  { text: 'D0 → bit 0', cls: 'q', at: new THREE.Vector3(D0.x + 0.25, Y + 0.9, 0) },
  { text: 'D1 → bit 1', cls: 'v', at: new THREE.Vector3(0, Y + 0.9, D1.z - 0.25) },
];

const CAM_BASE = new THREE.Vector3(0.6, 6.2, 6.6);
const CAM_TARGET = new THREE.Vector3(0, 0, -1.3);

/** Pulls the camera back on narrow (portrait) canvases so the whole bench stays in frame. */
function FitCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const scale = Math.max(1, 1.4 / (size.width / size.height));
    camera.position.copy(CAM_BASE).sub(CAM_TARGET).multiplyScalar(scale).add(CAM_TARGET);
    camera.lookAt(CAM_TARGET);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function LabelTracker({ labelRefs }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    LABELS.forEach((l, i) => {
      const el = labelRefs.current[i];
      if (!el) return;
      v.copy(l.at).project(camera);
      const half = el.offsetWidth / 2 + 6; // keep the whole label inside the canvas
      const x = Math.min(Math.max(((v.x + 1) / 2) * size.width, half), size.width - half);
      const y = ((1 - v.y) / 2) * size.height;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      el.style.opacity = v.z < 1 ? '1' : '0';
    });
  });
  return null;
}

function Photons({ thetaRef, queueRef, rateRef, onDetectRef, flash }) {
  const state = useRef(Array.from({ length: POOL }, () => ({ active: false, phase: 0, t: 0, guess: null })));
  const mains = useRef([]);
  const ghosts0 = useRef([]);
  const ghosts1 = useRef([]);
  const acc = useRef(0);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const rate = rateRef.current;
    if (rate > 0) {
      acc.current += dt;
      while (acc.current > 1 / rate) { acc.current -= 1 / rate; queueRef.current.push({ guess: null }); }
    } else acc.current = 0;

    for (const p of state.current) {
      if (!queueRef.current.length) break;
      if (!p.active) Object.assign(p, { active: true, phase: 0, t: 0, guess: queueRef.current.shift().guess });
    }
    if (queueRef.current.length > 50) queueRef.current.length = 50;

    const { p0, p1 } = amplitudes(thetaRef.current);
    state.current.forEach((p, i) => {
      const m = mains.current[i], g0 = ghosts0.current[i], g1 = ghosts1.current[i];
      if (!m || !g0 || !g1) return;
      if (!p.active) { m.visible = g0.visible = g1.visible = false; return; }
      p.t += dt * SPEED;
      if (p.phase === 0) {
        const f = Math.min(p.t / SRC.distanceTo(BS), 1);
        m.position.lerpVectors(SRC, BS, f);
        m.visible = true; g0.visible = g1.visible = false;
        if (f >= 1) { p.phase = 1; p.t = 0; }
      } else {
        // After the splitter the photon is in superposition: it travels both arms at once,
        // each drawn as brightly as its probability.
        const f = Math.min(p.t / ARM, 1);
        m.visible = false;
        g0.visible = p0 > 0.001; g1.visible = p1 > 0.001;
        g0.position.lerpVectors(BS, D0, f);
        g1.position.lerpVectors(BS, D1, f);
        g0.material.opacity = 0.12 + 0.8 * p0;
        g1.material.opacity = 0.12 + 0.8 * p1;
        if (f >= 1) {
          const bit = measure(thetaRef.current); // collapse: exactly one detector clicks
          flash.current[bit] = 1;
          p.active = false;
          g0.visible = g1.visible = false;
          onDetectRef.current(bit, p.guess);
        }
      }
    });
  });

  return (
    <>
      {Array.from({ length: POOL }, (_, i) => (
        <group key={i}>
          <mesh ref={(el) => (mains.current[i] = el)} visible={false}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshBasicMaterial color={COLORS.photon} toneMapped={false} />
          </mesh>
          <mesh ref={(el) => (ghosts0.current[i] = el)} visible={false}>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshBasicMaterial color={COLORS.quantum} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh ref={(el) => (ghosts1.current[i] = el)} visible={false}>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshBasicMaterial color={COLORS.violet} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Detector({ position, rotationY, color, flash, idx }) {
  const mat = useRef();
  const body = useRef();
  useFrame((_, dt) => {
    flash.current[idx] = Math.max(0, flash.current[idx] - dt * 2.8);
    const f = flash.current[idx];
    if (mat.current) mat.current.emissiveIntensity = 0.18 + 1.1 * f;
    if (body.current) body.current.scale.setScalar(1 + 0.12 * f);
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh ref={body}>
        <boxGeometry args={[0.45, 0.8, 0.8]} />
        <meshStandardMaterial ref={mat} color="#e6e2da" emissive={color} emissiveIntensity={0.18} metalness={0.1} roughness={0.6} />
      </mesh>
    </group>
  );
}

function Scene({ thetaRef, queueRef, rateRef, onDetectRef, labelRefs }) {
  const flash = useRef([0, 0]);
  const splitterMat = useRef();
  return (
    <>
      <hemisphereLight args={['#ffffff', '#d9d4c9', 1.1]} />
      <directionalLight position={[4, 8, 5]} intensity={1.4} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#f1eee8" roughness={1} />
      </mesh>
      <gridHelper args={[14, 28, '#d3cdc1', '#e2ded5']} position={[0, 0.001, 0]} />

      {/* photon source */}
      <group position={[SRC.x - 0.35, Y, 0]}>
        <mesh>
          <boxGeometry args={[0.9, 0.5, 0.55]} />
          <meshStandardMaterial color="#7d838c" metalness={0.3} roughness={0.5} />
        </mesh>
        <mesh position={[0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.2, 20]} />
          <meshStandardMaterial color={COLORS.beam} emissive={COLORS.beam} emissiveIntensity={0.5} />
        </mesh>
      </group>

      {/* 50:50 beam splitter, a half-silvered mirror at 45 degrees */}
      <group position={BS.toArray()} rotation={[0, Math.PI / 4, 0]}>
        <mesh>
          <boxGeometry args={[1.1, 0.95, 0.05]} />
          <meshPhysicalMaterial ref={splitterMat} color="#8fb4dc" transparent opacity={0.55} roughness={0.1} metalness={0.1} />
        </mesh>
      </group>

      <Line points={[SRC.toArray(), BS.toArray()]} color={COLORS.beam} lineWidth={1.5} transparent opacity={0.45} />
      <Line points={[BS.toArray(), D0.toArray()]} color={COLORS.quantum} lineWidth={1.2} dashed dashSize={0.15} gapSize={0.12} transparent opacity={0.55} />
      <Line points={[BS.toArray(), D1.toArray()]} color={COLORS.violet} lineWidth={1.2} dashed dashSize={0.15} gapSize={0.12} transparent opacity={0.55} />

      <Detector position={[D0.x + 0.25, Y, 0]} rotationY={0} color={COLORS.quantum} flash={flash} idx={0} />
      <Detector position={[0, Y, D1.z - 0.25]} rotationY={Math.PI / 2} color={COLORS.violet} flash={flash} idx={1} />

      <Photons thetaRef={thetaRef} queueRef={queueRef} rateRef={rateRef} onDetectRef={onDetectRef} flash={flash} />
      <LabelTracker labelRefs={labelRefs} />
      <FitCamera />
    </>
  );
}

/**
 * queueRef: array the parent pushes {guess} jobs into, one per photon to fire.
 * rate: photons per second in auto mode (0 = off). onDetect(bit, guess) fires on every click.
 */
export default function OpticalBench3D({ theta, queueRef, rate, onDetect }) {
  const [wrapRef, inView] = useInView();
  const thetaRef = useRef(theta);
  const rateRef = useRef(rate);
  const onDetectRef = useRef(onDetect);
  const labelRefs = useRef([]);
  useEffect(() => { thetaRef.current = theta; rateRef.current = rate; onDetectRef.current = onDetect; });
  const camera = useMemo(() => ({ position: CAM_BASE.toArray(), fov: 50 }), []);

  return (
    <div className="canvas3d bench" ref={wrapRef}>
      <Canvas camera={camera} dpr={[1, 2]} frameloop={inView ? 'always' : 'never'}>
        <Scene thetaRef={thetaRef} queueRef={queueRef} rateRef={rateRef} onDetectRef={onDetectRef} labelRefs={labelRefs} />
        <OrbitControls enableZoom={false} enablePan={false} target={CAM_TARGET.toArray()} maxPolarAngle={Math.PI / 2.15} />
      </Canvas>
      {LABELS.map((l, i) => (
        <div key={l.text} className={`label3d anchor ${l.cls}`} ref={(el) => (labelRefs.current[i] = el)}>{l.text}</div>
      ))}
      <div className="overlay">optical bench · 1 photon = 1 measured qubit</div>
      <div className="drag-hint">drag to rotate</div>
    </div>
  );
}
