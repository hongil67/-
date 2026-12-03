import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface AirShowerWindParticlesProps {
  active: boolean;
  center?: [number, number, number];
}

const PARTICLE_COUNT = 54;
const _dummy = new THREE.Object3D();

interface ParticleSeed {
  side: number; // 0: left, 1: right, 2: front, 3: back, 4: top
  offsetA: number;
  offsetB: number;
  speed: number;
  phase: number;
}

export const AirShowerWindParticles: React.FC<AirShowerWindParticlesProps> = ({
  active,
  center = [0, 0, -0.4],
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo<ParticleSeed[]>(() => {
    const arr: ParticleSeed[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr.push({
        side: i % 5,
        offsetA: ((i * 37) % 100) / 100 - 0.5,
        offsetB: ((i * 73) % 100) / 100,
        speed: 1.6 + ((i * 19) % 10) * 0.14,
        phase: (i / PARTICLE_COUNT) * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    if (!active) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    const t = state.clock.elapsedTime;
    const [cx, cy, cz] = center;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const s = seeds[i];
      const progress = ((t * s.speed + s.phase) % 1 + 1) % 1; // 0 -> 1 inward blast
      const radius = 1.35 * (1 - progress) + 0.18;
      const swirlAngle = progress * 2.1 + s.phase;

      let px = cx;
      let py = cy + 0.35 + s.offsetB * 1.65;
      let pz = cz;
      let rotY = 0;
      let rotZ = 0;

      if (s.side === 0) {
        // Blast from Left Wall (+X direction)
        px = cx - radius;
        pz = cz + s.offsetA * 2.2 + Math.sin(swirlAngle) * 0.18;
        rotZ = Math.PI / 2;
      } else if (s.side === 1) {
        // Blast from Right Wall (-X direction)
        px = cx + radius;
        pz = cz + s.offsetA * 2.2 + Math.cos(swirlAngle) * 0.18;
        rotZ = Math.PI / 2;
      } else if (s.side === 2) {
        // Blast from Front Wall (-Z direction)
        pz = cz + radius;
        px = cx + s.offsetA * 2.0 + Math.sin(swirlAngle) * 0.18;
        rotY = Math.PI / 2;
        rotZ = Math.PI / 2;
      } else if (s.side === 3) {
        // Blast from Rear Wall (+Z direction)
        pz = cz - radius;
        px = cx + s.offsetA * 2.0 + Math.cos(swirlAngle) * 0.18;
        rotY = Math.PI / 2;
        rotZ = Math.PI / 2;
      } else {
        // Downward HEPA ceiling laminar flow
        py = cy + 2.45 - progress * 2.15;
        px = cx + Math.cos(swirlAngle) * (0.35 + s.offsetA * 0.7);
        pz = cz + Math.sin(swirlAngle) * (0.35 + s.offsetA * 0.7);
      }

      const scaleFade = Math.sin(progress * Math.PI);
      _dummy.position.set(px, py, pz);
      _dummy.rotation.set(0, rotY, rotZ);
      _dummy.scale.set(0.045, 0.28 * scaleFade + 0.05, 0.045);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, PARTICLE_COUNT]}
      frustumCulled={false}
    >
      <capsuleGeometry args={[0.35, 1.2, 4, 6]} />
      <meshStandardMaterial
        color="#7DD3FC"
        emissive="#38BDF8"
        emissiveIntensity={0.65}
        roughness={0.25}
        transparent
        opacity={0.78}
        depthWrite={false}
      />
    </instancedMesh>
  );
};
