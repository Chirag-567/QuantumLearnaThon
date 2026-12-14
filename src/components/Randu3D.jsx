import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { lcgSequence } from '../lib/lcg.js';
import { quantumUniforms } from '../lib/quantum.js';
import { useInView } from '../hooks/useInView.js';
import { COLORS } from '../theme.js';

const N_POINTS = 24000;

// RANDU triples satisfy 9u - 6v + w ∈ Z, so they sit on planes with normal (9, -6, 1).
// Looking along any direction inside those planes, e.g. (2, 3, 0), shows them edge-on.
const NORMAL = new THREE.Vector3(9, -6, 1).normalize();
const VIEW = new THREE.Vector3(2, 3, 0).normalize();
const SIDE = new THREE.Vector3().crossVectors(NORMAL, VIEW).normalize();
const EDGE_ON = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(SIDE, NORMAL, VIEW).transpose());
const IDENTITY = new THREE.Quaternion();
const HOME = new THREE.Vector3(3.2, 2.2, 4);
const FRONT = new THREE.Vector3(0, 0, 5);

export function randuTriples(n = N_POINTS) {
  const xs = lcgSequence({ a: 65539, c: 0, m: 2 ** 31, seed: 1 }, n + 2);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[3 * i] = xs[i] / 2 ** 31 - 0.5;
    out[3 * i + 1] = xs[i + 1] / 2 ** 31 - 0.5;
    out[3 * i + 2] = xs[i + 2] / 2 ** 31 - 0.5;
  }
  return out;
}

export function quantumTriples(n = N_POINTS) {
  const u = quantumUniforms(n * 3);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) out[i] = u[i] - 0.5;
  return out;
}

const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));

function Cloud({ positions, color, mode, animKey, controls }) {
  const group = useRef();
  const anim = useRef(false);
  const { camera, size } = useThree();

  useEffect(() => {
    camera.zoom = Math.min(size.width, size.height) / 2.1;
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => { anim.current = true; }, [animKey]);

  useFrame((_, dt) => {
    if (!anim.current || !group.current) return;
    const k = 1 - Math.exp(-dt * 3.2);
    const targetQ = mode === 'edge' ? EDGE_ON : IDENTITY;
    group.current.quaternion.slerp(targetQ, k);
    let settled = group.current.quaternion.angleTo(targetQ) < 0.0005;
    if (mode === 'edge') {
      // Bring the camera square-on so the planes line up as horizontal stripes.
      camera.position.lerp(FRONT, k);
      camera.lookAt(0, 0, 0);
      if (controls.current) { controls.current.target.set(0, 0, 0); controls.current.update(); }
      settled = settled && camera.position.distanceTo(FRONT) < 0.002;
    }
    if (settled) anim.current = false;
  });

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group ref={group}>
      <points geometry={geometry}>
        <pointsMaterial color={color} size={2} sizeAttenuation={false} transparent opacity={0.8} />
      </points>
      <lineSegments geometry={boxEdges}>
        <lineBasicMaterial color={COLORS.ruleStrong} />
      </lineSegments>
    </group>
  );
}

/**
 * source: 'randu' | 'quantum'; mode: 'spin' | 'edge'; animKey changes trigger the camera move.
 */
export default function Randu3D({ source, mode, animKey }) {
  const [wrapRef, inView] = useInView();
  const controls = useRef(null);
  const positions = useMemo(() => (source === 'randu' ? randuTriples() : quantumTriples()), [source]);
  const color = source === 'randu' ? COLORS.classical : COLORS.quantum;

  return (
    <div className="canvas3d" ref={wrapRef}>
      <Canvas orthographic camera={{ position: HOME.toArray(), zoom: 180, near: -50, far: 50 }} dpr={[1, 2]} frameloop={inView ? 'always' : 'never'}>
        <Cloud positions={positions} color={color} mode={mode} animKey={animKey} controls={controls} />
        <OrbitControls ref={controls} enableZoom={false} enablePan={false} autoRotate={mode === 'spin'} autoRotateSpeed={1.2} />
      </Canvas>
      <div className="overlay">
        {source === 'randu' ? 'RANDU triples (xₙ, xₙ₊₁, xₙ₊₂)' : 'Quantum triples (simulated)'} · {N_POINTS.toLocaleString()} points
      </div>
      <div className="drag-hint">drag to rotate</div>
    </div>
  );
}
