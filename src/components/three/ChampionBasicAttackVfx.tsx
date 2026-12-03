import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ChampionId } from '../../data/champions';
import type { PlayerPose } from './FabScene';

import { ParticleMonsterTier } from '../../data/gameSystems';

export interface BasicAttackHitMonsterSnap {
  id: string;
  x: number;
  z: number;
  killed: boolean;
  tier?: ParticleMonsterTier;
  fromRuleBreak?: boolean;
  knockDirX: number;
  knockDirZ: number;
  knockDistance: number;
  spinSeconds: number;
}

export interface BasicAttackEvent {
  seq: number;
  championId: ChampionId;
  comboStep: number;
  originX: number;
  originY: number;
  originZ: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  range: number;
  hits: BasicAttackHitMonsterSnap[];
  createdAt: number;
  durationMs: number;
}

interface ChampionBasicAttackVfxProps {
  attacks: BasicAttackEvent[];
  playerPoseRef: React.MutableRefObject<PlayerPose>;
}

// Pre-allocated vectors/quaternions for zero-GC per-frame animation
const _up = new THREE.Vector3(0, 1, 0);
const _fwd = new THREE.Vector3(0, 0, 1);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

const ZIGZAG_STEPS = 7;

function orientMeshBetween(
  mesh: THREE.Object3D | null,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  thickness = 1
) {
  if (!mesh) return;
  _vA.set(ax, ay, az);
  _vB.set(bx, by, bz);
  _vDir.subVectors(_vB, _vA);
  const len = _vDir.length();
  if (len < 0.001) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  _vDir.divideScalar(len);
  mesh.quaternion.setFromUnitVectors(_up, _vDir);
  mesh.scale.set(thickness, len, thickness);
}

/**
 * Renders knocked-back / spinning defeated monsters flying away (Ground shield bash & HEPA wind gust).
 */
const FlyingKilledMonster: React.FC<{
  hit: BasicAttackHitMonsterSnap;
  championId: ChampionId;
  createdAt: number;
  durationMs: number;
}> = ({ hit, championId, createdAt, durationMs }) => {
  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const flyDuration = Math.max(durationMs, hit.spinSeconds * 1000, 460);
  const color = hit.fromRuleBreak ? '#DC2626' : '#9333EA';
  const tierScale = hit.tier === 'giant' ? 1.68 : hit.tier === 'small' ? 0.72 : 1.04;

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - createdAt) / flyDuration));
    const easeOut = 1 - Math.pow(1 - p, 2);
    const root = rootRef.current;
    const spin = spinRef.current;
    if (!root || !spin) return;

    const travel = hit.knockDistance * easeOut;
    const arcY = Math.sin(p * Math.PI) * (championId === 'hepa' ? 0.95 : 0.68);
    root.position.set(
      hit.x + hit.knockDirX * travel,
      0.72 + arcY,
      hit.z + hit.knockDirZ * travel
    );

    if (championId === 'hepa') {
      spin.rotation.y = p * Math.PI * 8;
      spin.rotation.z = p * Math.PI * 2.5;
    } else {
      spin.rotation.x = p * Math.PI * 2.2;
    }

    const fadeScale = p < 0.72 ? 1 : Math.max(0.01, 1 - (p - 0.72) / 0.28);
    spin.scale.setScalar(fadeScale * tierScale);
  });

  return (
    <group ref={rootRef} position={[hit.x, 0.72, hit.z]} userData={{ noRaycast: true }}>
      <group ref={spinRef}>
        <mesh>
          <sphereGeometry args={[0.25, 10, 10]} />
          <meshStandardMaterial
            color={championId === 'ground' ? '#FBBF24' : color}
            emissive={championId === 'hepa' ? '#67E8F9' : '#F59E0B'}
            emissiveIntensity={0.6}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[-0.16, 0.1, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#C084FC" roughness={0.5} />
        </mesh>
        <mesh position={[0.16, 0.1, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#C084FC" roughness={0.5} />
        </mesh>
        {championId === 'hepa' && (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.02, 6, 18]} />
            <meshStandardMaterial
              color="#67E8F9"
              emissive="#38BDF8"
              emissiveIntensity={1.15}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
};

// 1. LUMEN: Purple Light Arrow + Ribbon Tail + Small Light Burst on Hit
const LumenBasicVfx: React.FC<{ attack: BasicAttackEvent }> = ({ attack }) => {
  const arrowRef = useRef<THREE.Group>(null);
  const trailRefs = useRef<(THREE.Mesh | null)[]>([]);
  const burstRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const hasHit = attack.hits.length > 0;
  const startPos = useMemo(() => {
    const yaw = Math.atan2(attack.dirX, attack.dirZ);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    return {
      x: attack.originX - rightX * 0.12 + attack.dirX * 0.42,
      y: Math.max(0.85, attack.originY - 0.14),
      z: attack.originZ - rightZ * 0.12 + attack.dirZ * 0.42,
    };
  }, [attack]);

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - attack.createdAt) / attack.durationMs));
    // Release starts at p=0.14 after quick bow draw, hits around p=0.62
    const flyP = Math.min(1, Math.max(0, (p - 0.12) / 0.5));

    if (arrowRef.current) {
      const visible = p >= 0.12 && flyP < 0.99;
      arrowRef.current.visible = visible;
      if (visible) {
        const ax = THREE.MathUtils.lerp(startPos.x, attack.targetX, flyP);
        const ay = THREE.MathUtils.lerp(startPos.y, attack.targetY, flyP);
        const az = THREE.MathUtils.lerp(startPos.z, attack.targetZ, flyP);
        arrowRef.current.position.set(ax, ay, az);
        _vDir
          .set(
            attack.targetX - startPos.x,
            attack.targetY - startPos.y,
            attack.targetZ - startPos.z
          )
          .normalize();
        _quat.setFromUnitVectors(_fwd, _vDir);
        arrowRef.current.quaternion.copy(_quat);
      }
    }

    // 4 trailing purple tail segments
    trailRefs.current.forEach((seg, idx) => {
      if (!seg) return;
      const tailEnd = flyP;
      const tailStart = Math.max(0, flyP - (idx + 1) * 0.14);
      if (p < 0.12 || p > 0.85 || tailEnd - tailStart < 0.01) {
        seg.visible = false;
        return;
      }
      const ax = THREE.MathUtils.lerp(startPos.x, attack.targetX, tailStart);
      const ay = THREE.MathUtils.lerp(startPos.y, attack.targetY, tailStart);
      const az = THREE.MathUtils.lerp(startPos.z, attack.targetZ, tailStart);
      const bx = THREE.MathUtils.lerp(startPos.x, attack.targetX, tailEnd);
      const by = THREE.MathUtils.lerp(startPos.y, attack.targetY, tailEnd);
      const bz = THREE.MathUtils.lerp(startPos.z, attack.targetZ, tailEnd);
      const fade = (1 - idx * 0.2) * (1 - Math.max(0, (p - 0.6) / 0.25));
      orientMeshBetween(seg, ax, ay, az, bx, by, bz, Math.max(0.25, fade));
    });

    if (burstRef.current && ringRef.current) {
      if (hasHit && p >= 0.56) {
        const bp = Math.min(1, (p - 0.56) / 0.44);
        burstRef.current.visible = bp < 0.98;
        burstRef.current.scale.setScalar(0.35 + bp * 1.15);
        ringRef.current.scale.setScalar(0.3 + bp * 1.5);
        (ringRef.current.material as THREE.MeshStandardMaterial).opacity = Math.max(
          0,
          0.9 * (1 - bp)
        );
      } else {
        burstRef.current.visible = false;
      }
    }
  });

  return (
    <group userData={{ noRaycast: true }}>
      <group ref={arrowRef} visible={false}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.016, 0.58, 8]} />
          <meshStandardMaterial
            color="#E879F9"
            emissive="#D946EF"
            emissiveIntensity={1.4}
            toneMapped={false}
            roughness={0.18}
          />
        </mesh>
        <mesh position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.055, 0.16, 8]} />
          <meshStandardMaterial
            color="#F5D0FE"
            emissive="#F0ABFC"
            emissiveIntensity={1.5}
            toneMapped={false}
            roughness={0.15}
          />
        </mesh>
      </group>

      {[0, 1, 2, 3].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            trailRefs.current[idx] = el;
          }}
          visible={false}
        >
          <cylinderGeometry args={[0.028, 0.012, 1, 6]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#A855F7' : '#38BDF8'}
            emissive={idx % 2 === 0 ? '#A855F7' : '#38BDF8'}
            emissiveIntensity={1.25}
            toneMapped={false}
            roughness={0.2}
            transparent
            opacity={0.78 - idx * 0.16}
            depthWrite={false}
          />
        </mesh>
      ))}

      <group
        ref={burstRef}
        position={[attack.targetX, attack.targetY, attack.targetZ]}
        visible={false}
      >
        <mesh>
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshStandardMaterial
            color="#F5D0FE"
            emissive="#E879F9"
            emissiveIntensity={1.4}
            toneMapped={false}
            roughness={0.2}
            transparent
            opacity={0.82}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.22, 0.34, 20]} />
          <meshStandardMaterial
            color="#A855F7"
            emissive="#A855F7"
            emissiveIntensity={1.3}
            toneMapped={false}
            roughness={0.2}
            side={THREE.DoubleSide}
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
};

// 2. ARGON: Alternating Diagonal Plasma Slashes + Purple Afterimages + 3rd Hit X-Slash
const ArgonBasicVfx: React.FC<{ attack: BasicAttackEvent }> = ({ attack }) => {
  const slashGroupRef = useRef<THREE.Group>(null);
  const slash1Ref = useRef<THREE.Mesh>(null);
  const after1aRef = useRef<THREE.Mesh>(null);
  const after1bRef = useRef<THREE.Mesh>(null);
  const slash2Ref = useRef<THREE.Mesh>(null);
  const after2Ref = useRef<THREE.Mesh>(null);
  const hitBurstRefs = useRef<(THREE.Mesh | null)[]>([]);

  const isXSlash = attack.comboStep % 3 === 2;
  const isLeftSlash = attack.comboStep % 3 === 1;
  const baseYaw = useMemo(
    () => Math.atan2(attack.dirX, attack.dirZ),
    [attack.dirX, attack.dirZ]
  );

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - attack.createdAt) / attack.durationMs));
    const slashG = slashGroupRef.current;
    if (!slashG) return;

    const fwd = 0.95 + Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.38;
    slashG.position.set(
      attack.originX + attack.dirX * fwd,
      Math.max(0.82, attack.originY - 0.24 + attack.dirY * 0.35),
      attack.originZ + attack.dirZ * fwd
    );
    slashG.rotation.set(0, baseYaw, 0);

    const sweep = Math.min(1, Math.max(0, (p - 0.06) / 0.5));
    const fade = p < 0.45 ? 1 : Math.max(0, 1 - (p - 0.45) / 0.55);

    if (slash1Ref.current) {
      slash1Ref.current.visible = p >= 0.05 && p < 0.92;
      const tilt = isLeftSlash ? 0.68 : -0.68;
      slash1Ref.current.rotation.set(0.32, 0, tilt);
      slash1Ref.current.scale.setScalar((isXSlash ? 1.28 : 1.05) * (0.75 + sweep * 0.38));
      (slash1Ref.current.material as THREE.MeshStandardMaterial).opacity = fade * 0.95;
    }

    if (after1aRef.current) {
      after1aRef.current.visible = p >= 0.14 && p < 0.98;
      const tilt = isLeftSlash ? 0.78 : -0.78;
      after1aRef.current.rotation.set(0.35, 0, tilt);
      after1aRef.current.scale.setScalar((isXSlash ? 1.32 : 1.08) * (0.8 + sweep * 0.42));
      (after1aRef.current.material as THREE.MeshStandardMaterial).opacity = fade * 0.52;
    }

    if (after1bRef.current) {
      after1bRef.current.visible = p >= 0.22;
      const tilt = isLeftSlash ? 0.88 : -0.88;
      after1bRef.current.rotation.set(0.38, 0, tilt);
      after1bRef.current.scale.setScalar((isXSlash ? 1.36 : 1.12) * (0.85 + sweep * 0.45));
      (after1bRef.current.material as THREE.MeshStandardMaterial).opacity = fade * 0.3;
    }

    if (slash2Ref.current && after2Ref.current) {
      slash2Ref.current.visible = isXSlash && p >= 0.08 && p < 0.94;
      after2Ref.current.visible = isXSlash && p >= 0.18;
      if (isXSlash) {
        slash2Ref.current.rotation.set(0.32, 0, 0.68);
        slash2Ref.current.scale.setScalar(1.28 * (0.75 + sweep * 0.38));
        (slash2Ref.current.material as THREE.MeshStandardMaterial).opacity = fade * 0.95;

        after2Ref.current.rotation.set(0.36, 0, 0.8);
        after2Ref.current.scale.setScalar(1.34 * (0.82 + sweep * 0.42));
        (after2Ref.current.material as THREE.MeshStandardMaterial).opacity = fade * 0.42;
      }
    }

    hitBurstRefs.current.forEach((m) => {
      if (!m) return;
      m.visible = p >= 0.18 && p < 0.92;
      const bp = Math.min(1, Math.max(0, (p - 0.18) / 0.72));
      m.scale.setScalar(0.3 + bp * (isXSlash ? 1.45 : 1.0));
      (m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.85 * (1 - bp));
    });
  });

  return (
    <group userData={{ noRaycast: true }}>
      <group ref={slashGroupRef}>
        <mesh ref={slash1Ref}>
          <torusGeometry args={[0.72, 0.042, 6, 20, Math.PI * 0.88]} />
          <meshStandardMaterial
            color={isXSlash ? '#F0ABFC' : '#E879F9'}
            emissive={isXSlash ? '#E879F9' : '#D946EF'}
            emissiveIntensity={1.4}
            toneMapped={false}
            roughness={0.18}
            transparent
            opacity={0.95}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={after1aRef}>
          <torusGeometry args={[0.78, 0.032, 6, 18, Math.PI * 0.9]} />
          <meshStandardMaterial
            color="#A855F7"
            emissive="#9333EA"
            emissiveIntensity={1.1}
            roughness={0.22}
            transparent
            opacity={0.5}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={after1bRef}>
          <torusGeometry args={[0.84, 0.022, 6, 18, Math.PI * 0.92]} />
          <meshStandardMaterial
            color="#7C3AED"
            emissive="#7C3AED"
            emissiveIntensity={0.85}
            roughness={0.25}
            transparent
            opacity={0.3}
            depthWrite={false}
          />
        </mesh>

        <mesh ref={slash2Ref} visible={false}>
          <torusGeometry args={[0.72, 0.042, 6, 20, Math.PI * 0.88]} />
          <meshStandardMaterial
            color="#F0ABFC"
            emissive="#E879F9"
            emissiveIntensity={1.4}
            toneMapped={false}
            roughness={0.18}
            transparent
            opacity={0.95}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={after2Ref} visible={false}>
          <torusGeometry args={[0.8, 0.028, 6, 18, Math.PI * 0.9]} />
          <meshStandardMaterial
            color="#9333EA"
            emissive="#9333EA"
            emissiveIntensity={1.0}
            roughness={0.22}
            transparent
            opacity={0.42}
            depthWrite={false}
          />
        </mesh>
      </group>

      {attack.hits.map((h, i) => (
        <mesh
          key={h.id}
          ref={(el) => {
            hitBurstRefs.current[i] = el;
          }}
          position={[h.x, 0.78, h.z]}
        >
          <sphereGeometry args={[0.26, 10, 10]} />
          <meshStandardMaterial
            color={isXSlash ? '#F5D0FE' : '#C084FC'}
            emissive={isXSlash ? '#E879F9' : '#A855F7'}
            emissiveIntensity={1.35}
            toneMapped={false}
            roughness={0.2}
            transparent
            opacity={0.8}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

// 3. SPUTTY: Atom Orb flies from hand to target and boomerangs back to Sputty's hand!
const SputtyBasicVfx: React.FC<{
  attack: BasicAttackEvent;
  playerPoseRef: React.MutableRefObject<PlayerPose>;
}> = ({ attack, playerPoseRef }) => {
  const orbRef = useRef<THREE.Group>(null);
  const hitFlashRef = useRef<THREE.Mesh>(null);

  const hasHit = attack.hits.length > 0;
  const perp = useMemo(() => {
    const len = Math.hypot(attack.dirX, attack.dirZ) || 1;
    return { x: -attack.dirZ / len, z: attack.dirX / len };
  }, [attack.dirX, attack.dirZ]);

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - attack.createdAt) / attack.durationMs));
    const startX = attack.originX + attack.dirX * 0.42;
    const startY = Math.max(0.85, attack.originY - 0.16);
    const startZ = attack.originZ + attack.dirZ * 0.42;

    const liveX = playerPoseRef.current.x + attack.dirX * 0.38;
    const liveY = startY;
    const liveZ = playerPoseRef.current.z + attack.dirZ * 0.38;

    if (orbRef.current) {
      let ox: number;
      let oy: number;
      let oz: number;
      if (p < 0.5) {
        const outT = p / 0.5;
        const curve = Math.sin(outT * Math.PI) * 0.26;
        ox = THREE.MathUtils.lerp(startX, attack.targetX, outT) + perp.x * curve;
        oy = THREE.MathUtils.lerp(startY, attack.targetY, outT);
        oz = THREE.MathUtils.lerp(startZ, attack.targetZ, outT) + perp.z * curve;
      } else {
        const backT = (p - 0.5) / 0.5;
        const curve = -Math.sin(backT * Math.PI) * 0.28;
        ox = THREE.MathUtils.lerp(attack.targetX, liveX, backT) + perp.x * curve;
        oy = THREE.MathUtils.lerp(attack.targetY, liveY, backT);
        oz = THREE.MathUtils.lerp(attack.targetZ, liveZ, backT) + perp.z * curve;
      }
      orbRef.current.position.set(ox, oy, oz);
      orbRef.current.rotation.y = p * Math.PI * 10;
      orbRef.current.rotation.x = p * Math.PI * 6;
    }

    if (hitFlashRef.current) {
      if (hasHit && p >= 0.44 && p < 0.88) {
        const fp = (p - 0.44) / 0.44;
        hitFlashRef.current.visible = true;
        hitFlashRef.current.scale.setScalar(0.35 + fp * 1.15);
        (hitFlashRef.current.material as THREE.MeshStandardMaterial).opacity = Math.max(
          0,
          0.85 * (1 - fp)
        );
      } else {
        hitFlashRef.current.visible = false;
      }
    }
  });

  return (
    <group userData={{ noRaycast: true }}>
      <group ref={orbRef}>
        <mesh>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshStandardMaterial
            color="#E0F2FE"
            emissive="#38BDF8"
            emissiveIntensity={1.25}
            toneMapped={false}
            metalness={0.8}
            roughness={0.18}
          />
        </mesh>
        <mesh rotation={[Math.PI / 3, 0.3, 0]}>
          <torusGeometry args={[0.2, 0.016, 6, 18]} />
          <meshStandardMaterial
            color="#FBBF24"
            emissive="#F59E0B"
            emissiveIntensity={1.25}
            toneMapped={false}
            roughness={0.2}
          />
        </mesh>
      </group>

      <mesh
        ref={hitFlashRef}
        position={[attack.targetX, attack.targetY, attack.targetZ]}
        visible={false}
      >
        <ringGeometry args={[0.2, 0.34, 18]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={1.3}
          toneMapped={false}
          roughness={0.2}
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

// 4. GROUND: Copper Shield Front Cone Bash + Lightning Sparks + Knocked-back Monsters
const GroundBasicVfx: React.FC<{ attack: BasicAttackEvent }> = ({ attack }) => {
  const coneRef = useRef<THREE.Mesh>(null);
  const boltRefs = useRef<(THREE.Mesh | null)[]>([]);

  const yaw = useMemo(
    () => Math.atan2(attack.dirX, attack.dirZ),
    [attack.dirX, attack.dirZ]
  );

  const shieldOrigin = useMemo(
    () => ({
      x: attack.originX + attack.dirX * 0.55,
      y: 1.08,
      z: attack.originZ + attack.dirZ * 0.55,
    }),
    [attack]
  );

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - attack.createdAt) / attack.durationMs));
    if (coneRef.current) {
      const expand = 0.25 + Math.min(1, p * 1.4) * 0.95;
      coneRef.current.scale.setScalar(expand);
      (coneRef.current.material as THREE.MeshStandardMaterial).opacity = Math.max(
        0,
        0.58 * (1 - p)
      );
    }

    attack.hits.forEach((h, idx) => {
      const boltA = boltRefs.current[idx * 2];
      const boltB = boltRefs.current[idx * 2 + 1];
      if (!boltA || !boltB) return;
      if (p > 0.85) {
        boltA.visible = false;
        boltB.visible = false;
        return;
      }
      const easeOut = 1 - Math.pow(1 - p, 2);
      const tx = h.x + h.knockDirX * (h.knockDistance * 0.55 * easeOut);
      const tz = h.z + h.knockDirZ * (h.knockDistance * 0.55 * easeOut);
      const midX = (shieldOrigin.x + tx) * 0.5 + Math.sin(p * 42 + idx) * 0.25;
      const midY = 1.05 + Math.cos(p * 36 + idx) * 0.18;
      const midZ = (shieldOrigin.z + tz) * 0.5 + Math.cos(p * 42 + idx) * 0.25;
      orientMeshBetween(boltA, shieldOrigin.x, shieldOrigin.y, shieldOrigin.z, midX, midY, midZ, 1);
      orientMeshBetween(boltB, midX, midY, midZ, tx, 0.78, tz, 1);
    });
  });

  const coneRad = THREE.MathUtils.degToRad(105);

  return (
    <group userData={{ noRaycast: true }}>
      {/* Front Fan Shockwave centered on player */}
      <group
        position={[attack.originX, 0.78, attack.originZ]}
        rotation={[0, yaw, 0]}
      >
        <mesh
          ref={coneRef}
          rotation={[-Math.PI / 2, 0, Math.PI / 2 - coneRad / 2]}
        >
          <ringGeometry args={[0.35, attack.range, 20, 1, 0, coneRad]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#F59E0B"
            emissiveIntensity={1.15}
            roughness={0.22}
            side={THREE.DoubleSide}
            transparent
            opacity={0.58}
            depthWrite={false}
          />
        </mesh>
      </group>

      {attack.hits.map((h, idx) => (
        <React.Fragment key={h.id}>
          <mesh
            ref={(el) => {
              boltRefs.current[idx * 2] = el;
            }}
          >
            <cylinderGeometry args={[0.032, 0.032, 1, 6]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.5}
              toneMapped={false}
              roughness={0.2}
            />
          </mesh>
          <mesh
            ref={(el) => {
              boltRefs.current[idx * 2 + 1] = el;
            }}
          >
            <cylinderGeometry args={[0.026, 0.026, 1, 6]} />
            <meshStandardMaterial
              color="#FDE047"
              emissive="#FDE047"
              emissiveIntensity={1.5}
              toneMapped={false}
              roughness={0.2}
            />
          </mesh>
          {h.killed && (
            <FlyingKilledMonster
              hit={h}
              championId="ground"
              createdAt={attack.createdAt}
              durationMs={attack.durationMs}
            />
          )}
        </React.Fragment>
      ))}
    </group>
  );
};

// 5. DOPAN: Zigzag Electric Orange Ion Orb + Electric Explosion
const DopanBasicVfx: React.FC<{ attack: BasicAttackEvent }> = ({ attack }) => {
  const orbRef = useRef<THREE.Mesh>(null);
  const segRefs = useRef<(THREE.Mesh | null)[]>([]);
  const burstRef = useRef<THREE.Group>(null);
  const hasHit = attack.hits.length > 0;

  const waypoints = useMemo(() => {
    const yaw = Math.atan2(attack.dirX, attack.dirZ);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const sx = attack.originX + rightX * 0.22 + attack.dirX * 0.45;
    const sy = Math.max(0.85, attack.originY - 0.14);
    const sz = attack.originZ + rightZ * 0.22 + attack.dirZ * 0.45;

    const pts: [number, number, number][] = [];
    for (let i = 0; i <= ZIGZAG_STEPS; i++) {
      const t = i / ZIGZAG_STEPS;
      const env = Math.sin(t * Math.PI);
      const zigSign = i % 2 === 0 ? 1 : -1;
      const lat = i === 0 || i === ZIGZAG_STEPS ? 0 : zigSign * 0.34 * env;
      const vert = i === 0 || i === ZIGZAG_STEPS ? 0 : (i % 3 === 0 ? 0.12 : -0.09) * env;
      pts.push([
        THREE.MathUtils.lerp(sx, attack.targetX, t) + rightX * lat,
        THREE.MathUtils.lerp(sy, attack.targetY, t) + vert,
        THREE.MathUtils.lerp(sz, attack.targetZ, t) + rightZ * lat,
      ]);
    }
    return pts;
  }, [attack]);

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - attack.createdAt) / attack.durationMs));
    const flyP = Math.min(1, p / 0.62);
    const curSegFloat = flyP * ZIGZAG_STEPS;
    const segIdx = Math.min(ZIGZAG_STEPS - 1, Math.floor(curSegFloat));
    const segFrac = curSegFloat - segIdx;

    if (orbRef.current) {
      orbRef.current.visible = p < 0.65;
      const [ax, ay, az] = waypoints[segIdx];
      const [bx, by, bz] = waypoints[segIdx + 1];
      orbRef.current.position.set(
        THREE.MathUtils.lerp(ax, bx, segFrac),
        THREE.MathUtils.lerp(ay, by, segFrac),
        THREE.MathUtils.lerp(az, bz, segFrac)
      );
      orbRef.current.scale.setScalar(1 + Math.sin(p * 30) * 0.18);
    }

    const trailFade = p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.45);
    for (let i = 0; i < ZIGZAG_STEPS; i++) {
      const seg = segRefs.current[i];
      if (!seg) continue;
      if (i > curSegFloat || trailFade <= 0.02) {
        seg.visible = false;
        continue;
      }
      const [ax, ay, az] = waypoints[i];
      const [bx, by, bz] = waypoints[i + 1];
      const frac = i === segIdx ? segFrac : 1;
      orientMeshBetween(
        seg,
        ax,
        ay,
        az,
        THREE.MathUtils.lerp(ax, bx, frac),
        THREE.MathUtils.lerp(ay, by, frac),
        THREE.MathUtils.lerp(az, bz, frac),
        Math.max(0.25, trailFade)
      );
    }

    if (burstRef.current) {
      if (hasHit && p >= 0.58) {
        const bp = Math.min(1, (p - 0.58) / 0.42);
        burstRef.current.visible = bp < 0.98;
        burstRef.current.scale.setScalar(0.35 + bp * 1.25);
        burstRef.current.rotation.y = bp * 5;
      } else {
        burstRef.current.visible = false;
      }
    }
  });

  return (
    <group userData={{ noRaycast: true }}>
      <mesh ref={orbRef}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial
          color="#FB923C"
          emissive="#F97316"
          emissiveIntensity={1.45}
          toneMapped={false}
          roughness={0.18}
        />
      </mesh>

      {Array.from({ length: ZIGZAG_STEPS }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            segRefs.current[i] = el;
          }}
          visible={false}
        >
          <cylinderGeometry args={[0.026, 0.026, 1, 6]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#F97316' : '#C084FC'}
            emissive={i % 2 === 0 ? '#F97316' : '#A855F7'}
            emissiveIntensity={1.35}
            toneMapped={false}
            roughness={0.2}
          />
        </mesh>
      ))}

      <group
        ref={burstRef}
        position={[attack.targetX, attack.targetY, attack.targetZ]}
        visible={false}
      >
        <mesh>
          <sphereGeometry args={[0.25, 10, 10]} />
          <meshStandardMaterial
            color="#FDBA74"
            emissive="#F97316"
            emissiveIntensity={1.4}
            toneMapped={false}
            roughness={0.2}
            transparent
            opacity={0.82}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation={[0.6, 0.4, 0.5]}>
          <torusGeometry args={[0.32, 0.025, 6, 14]} />
          <meshStandardMaterial
            color="#A855F7"
            emissive="#A855F7"
            emissiveIntensity={1.35}
            toneMapped={false}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
};

// 6. HEPA: Conical Mid-Range Wind Gust + Spinning Knocked-Back Monsters
const HepaBasicVfx: React.FC<{ attack: BasicAttackEvent }> = ({ attack }) => {
  const coneGroupRef = useRef<THREE.Group>(null);
  const coneShellRef = useRef<THREE.Mesh>(null);
  const ringsRef = useRef<(THREE.Mesh | null)[]>([]);

  const aimQuat = useMemo(() => {
    const q = new THREE.Quaternion();
    const dir = new THREE.Vector3(attack.dirX, attack.dirY * 0.45, attack.dirZ).normalize();
    q.setFromUnitVectors(_fwd, dir);
    return q;
  }, [attack.dirX, attack.dirY, attack.dirZ]);

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - attack.createdAt) / attack.durationMs));
    if (coneShellRef.current) {
      const grow = Math.min(1, p * 1.45);
      coneShellRef.current.scale.set(0.35 + grow * 0.85, 0.35 + grow * 0.85, 0.2 + grow * 0.8);
      (coneShellRef.current.material as THREE.MeshStandardMaterial).opacity = Math.max(
        0,
        0.34 * (1 - p)
      );
    }

    ringsRef.current.forEach((ring, i) => {
      if (!ring) return;
      const rp = Math.min(1, Math.max(0, p * 1.25 - i * 0.14));
      ring.visible = rp > 0.01 && rp < 0.98;
      const dist = 0.6 + rp * (attack.range - 0.8);
      const radiusScale = 0.35 + rp * 1.35;
      ring.position.set(0, 0, dist);
      ring.rotation.z = p * (9 + i * 3);
      ring.scale.setScalar(radiusScale);
      (ring.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.72 * (1 - rp));
    });
  });

  return (
    <group userData={{ noRaycast: true }}>
      <group
        ref={coneGroupRef}
        position={[
          attack.originX + attack.dirX * 0.45,
          Math.max(0.95, attack.originY - 0.16),
          attack.originZ + attack.dirZ * 0.45,
        ]}
        quaternion={aimQuat}
      >
        {/* Translucent Wind Cone */}
        <mesh
          ref={coneShellRef}
          position={[0, 0, attack.range * 0.48]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <coneGeometry args={[2.15, attack.range * 0.92, 18, 1, true]} />
          <meshStandardMaterial
            color="#67E8F9"
            emissive="#38BDF8"
            emissiveIntensity={0.65}
            roughness={0.25}
            side={THREE.DoubleSide}
            transparent
            opacity={0.34}
            depthWrite={false}
          />
        </mesh>

        {/* Swirling Wind Gust Rings */}
        {[0, 1, 2].map((idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              ringsRef.current[idx] = el;
            }}
          >
            <torusGeometry args={[1.0, 0.04, 6, 20, Math.PI * 1.45]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#67E8F9' : '#34D399'}
              emissive={idx % 2 === 0 ? '#38BDF8' : '#10B981'}
              emissiveIntensity={0.95}
              roughness={0.25}
              transparent
              opacity={0.72}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {attack.hits.map(
        (h) =>
          h.killed && (
            <FlyingKilledMonster
              key={h.id}
              hit={h}
              championId="hepa"
              createdAt={attack.createdAt}
              durationMs={attack.durationMs}
            />
          )
      )}
    </group>
  );
};

export const ChampionBasicAttackVfx: React.FC<ChampionBasicAttackVfxProps> = ({
  attacks,
  playerPoseRef,
}) => {
  return (
    <group userData={{ noRaycast: true }}>
      {attacks.map((attack) => {
        switch (attack.championId) {
          case 'lumen':
            return <LumenBasicVfx key={attack.seq} attack={attack} />;
          case 'argon':
            return <ArgonBasicVfx key={attack.seq} attack={attack} />;
          case 'sputty':
            return (
              <SputtyBasicVfx
                key={attack.seq}
                attack={attack}
                playerPoseRef={playerPoseRef}
              />
            );
          case 'ground':
            return <GroundBasicVfx key={attack.seq} attack={attack} />;
          case 'dopan':
            return <DopanBasicVfx key={attack.seq} attack={attack} />;
          case 'hepa':
            return <HepaBasicVfx key={attack.seq} attack={attack} />;
        }
      })}
    </group>
  );
};
