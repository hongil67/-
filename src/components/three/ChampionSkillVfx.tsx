import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ChampionId } from '../../data/champions';

export interface SkillKilledMonsterSnap {
  id: string;
  x: number;
  z: number;
  fromRuleBreak?: boolean;
}

export interface ChampionSkillCastEvent {
  seq: number;
  championId: ChampionId;
  originX: number;
  originZ: number;
  dirX: number;
  dirZ: number;
  centerPos?: { x: number; z: number };
  killedMonsters: SkillKilledMonsterSnap[];
  createdAt: number;
  durationMs: number;
}

interface ChampionSkillVfxProps {
  skillCasts: ChampionSkillCastEvent[];
  waferShieldActive: boolean;
  waferTargetRef: React.MutableRefObject<{ x: number; z: number }>;
}

const SHARD_DIRS: [number, number, number][] = [
  [1, 0.7, 0.3],
  [-1, 0.6, 0.4],
  [0.3, 0.9, -1],
  [-0.4, 0.8, -0.9],
  [0.8, 0.5, -0.5],
  [-0.7, 0.5, 0.8],
];

const SPUTTY_DROP_OFFSETS: { angle: number; radiusFrac: number; delay: number; speed: number }[] =
  Array.from({ length: 24 }, (_, i) => ({
    angle: (i / 24) * Math.PI * 2 + (i % 3) * 0.45,
    radiusFrac: 0.22 + ((i * 37) % 78) / 100,
    delay: ((i * 19) % 45) / 100,
    speed: 1.15 + ((i * 13) % 40) / 100,
  }));

// ==================== KILLED MONSTER DEATH ANIMATION ====================
const DyingMonsterEffect: React.FC<{
  snap: SkillKilledMonsterSnap;
  championId: ChampionId;
  originX: number;
  originZ: number;
  createdAt: number;
  durationMs: number;
  index: number;
}> = ({ snap, championId, originX, originZ, createdAt, durationMs, index }) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftHalfRef = useRef<THREE.Mesh>(null);
  const rightHalfRef = useRef<THREE.Mesh>(null);
  const shellRef = useRef<THREE.Mesh>(null);
  const shardsRef = useRef<(THREE.Mesh | null)[]>([]);
  const boltRef = useRef<THREE.Group>(null);

  const mainColor = snap.fromRuleBreak ? '#DC2626' : '#9333EA';

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - createdAt) / durationMs));
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return;

    if (championId === 'lumen') {
      // Freeze + sparkle (0..0.38), then shatter into 6 shards (0.38..1.0)
      if (p < 0.38) {
        const freezeT = p / 0.38;
        const jitter = Math.sin(freezeT * 36) * 0.04;
        body.visible = true;
        body.position.set(jitter, 0.72, 0);
        body.scale.setScalar(1 + freezeT * 0.16);
        shardsRef.current.forEach((m) => {
          if (m) m.visible = false;
        });
      } else {
        const shatterT = (p - 0.38) / 0.62;
        body.visible = false;
        shardsRef.current.forEach((m, i) => {
          if (!m) return;
          m.visible = shatterT < 0.96;
          const [dx, dy, dz] = SHARD_DIRS[i % SHARD_DIRS.length];
          m.position.set(
            dx * shatterT * 1.45,
            0.72 + dy * shatterT * 1.3 - shatterT * shatterT * 0.6,
            dz * shatterT * 1.45
          );
          m.rotation.set(shatterT * 8, shatterT * 6, shatterT * 4);
          m.scale.setScalar(Math.max(0.01, 1 - shatterT));
        });
      }
    } else if (championId === 'argon') {
      // Vertical split left & right
      body.visible = false;
      const splitT = Math.min(1, p * 1.35);
      if (leftHalfRef.current && rightHalfRef.current) {
        leftHalfRef.current.position.set(-splitT * 0.45, 0.72 * (1 - splitT * 0.55), 0);
        leftHalfRef.current.rotation.z = splitT * 0.6;
        leftHalfRef.current.scale.setScalar(Math.max(0.01, 1 - splitT));

        rightHalfRef.current.position.set(splitT * 0.45, 0.72 * (1 - splitT * 0.55), 0);
        rightHalfRef.current.rotation.z = -splitT * 0.6;
        rightHalfRef.current.scale.setScalar(Math.max(0.01, 1 - splitT));
      }
    } else if (championId === 'sputty') {
      // Encased in silver metallic shell -> freezes -> shrinks away
      const shellT = Math.min(1, p * 1.2);
      if (shellRef.current) {
        shellRef.current.scale.setScalar(p < 0.55 ? 0.6 + p * 0.9 : Math.max(0.01, 1.1 * (1 - (p - 0.55) / 0.45)));
      }
      body.scale.setScalar(Math.max(0.01, 1 - shellT * 0.92));
      body.rotation.y = p * 4;
    } else if (championId === 'ground') {
      // Lightning hits from above -> flattens into floor
      const flatT = Math.min(1, p * 1.45);
      body.position.set(0, THREE.MathUtils.lerp(0.72, 0.12, flatT), 0);
      body.scale.set(
        THREE.MathUtils.lerp(1, 1.65, flatT),
        THREE.MathUtils.lerp(1, 0.08, flatT),
        THREE.MathUtils.lerp(1, 1.65, flatT)
      );
      if (p > 0.75) {
        body.scale.multiplyScalar(Math.max(0.01, 1 - (p - 0.75) / 0.25));
      }
      if (boltRef.current) {
        boltRef.current.visible = p < 0.58;
        boltRef.current.rotation.y = p * 12;
      }
    } else if (championId === 'dopan') {
      // Wait for bounce arrival, then pop with orange burst
      const hitDelay = Math.min(0.45, index * 0.16);
      if (p < hitDelay) {
        body.scale.setScalar(1);
      } else {
        const localT = Math.min(1, (p - hitDelay) / Math.max(0.25, 1 - hitDelay));
        body.position.y = 0.72 + localT * 0.65;
        body.scale.setScalar(localT < 0.25 ? 1 + localT * 1.6 : Math.max(0.01, 1.4 * (1 - localT)));
        shardsRef.current.forEach((m, i) => {
          if (!m) return;
          m.visible = localT < 0.9;
          const [dx, dy, dz] = SHARD_DIRS[i % SHARD_DIRS.length];
          m.position.set(dx * localT * 1.15, 0.72 + dy * localT * 1.15, dz * localT * 1.15);
          m.scale.setScalar(Math.max(0.01, 1 - localT));
        });
      }
    } else if (championId === 'hepa') {
      // Spiral inward toward vortex center & launch up to ceiling FFU (y=3.45)
      const dx0 = snap.x - originX;
      const dz0 = snap.z - originZ;
      const startAngle = Math.atan2(dz0, dx0);
      const startDist = Math.hypot(dx0, dz0);
      const spiralAngle = startAngle + p * 8.5;
      const curDist = startDist * Math.pow(1 - p, 1.35);
      const targetWorldX = originX + Math.cos(spiralAngle) * curDist;
      const targetWorldZ = originZ + Math.sin(spiralAngle) * curDist;
      root.position.set(targetWorldX, 0, targetWorldZ);
      body.position.y = 0.72 + Math.pow(p, 1.45) * 2.85;
      body.rotation.y = p * 18;
      body.scale.setScalar(Math.max(0.01, 1 - Math.pow(p, 2.2)));
    }
  });

  return (
    <group ref={rootRef} position={[snap.x, 0, snap.z]} userData={{ noRaycast: true }}>
      <group ref={bodyRef} position={[0, 0.72, 0]}>
        <mesh>
          <sphereGeometry args={[0.26, 12, 12]} />
          <meshStandardMaterial
            color={
              championId === 'lumen'
                ? '#E879F9'
                : championId === 'sputty'
                  ? '#94A3B8'
                  : championId === 'ground'
                    ? '#F59E0B'
                    : mainColor
            }
            emissive={
              championId === 'lumen'
                ? '#D946EF'
                : championId === 'sputty'
                  ? '#64748B'
                  : championId === 'ground'
                    ? '#F59E0B'
                    : mainColor
            }
            emissiveIntensity={0.85}
            roughness={0.3}
          />
        </mesh>
      </group>

      {championId === 'argon' && (
        <>
          <mesh ref={leftHalfRef} position={[-0.08, 0.72, 0]}>
            <boxGeometry args={[0.2, 0.42, 0.34]} />
            <meshStandardMaterial
              color="#D946EF"
              emissive="#D946EF"
              emissiveIntensity={1.15}
              roughness={0.25}
            />
          </mesh>
          <mesh ref={rightHalfRef} position={[0.08, 0.72, 0]}>
            <boxGeometry args={[0.2, 0.42, 0.34]} />
            <meshStandardMaterial
              color="#7C3AED"
              emissive="#7C3AED"
              emissiveIntensity={1.15}
              roughness={0.25}
            />
          </mesh>
        </>
      )}

      {championId === 'sputty' && (
        <mesh ref={shellRef} position={[0, 0.72, 0]}>
          <sphereGeometry args={[0.35, 14, 14]} />
          <meshStandardMaterial
            color="#BAE6FD"
            metalness={0.85}
            roughness={0.18}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>
      )}

      {championId === 'ground' && (
        <group ref={boltRef}>
          <mesh position={[0.06, 1.45, 0]} rotation={[0, 0, 0.25]}>
            <cylinderGeometry args={[0.035, 0.05, 1.1, 6]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.5}
              toneMapped={false}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[-0.08, 0.62, 0.04]} rotation={[0, 0, -0.28]}>
            <cylinderGeometry args={[0.05, 0.03, 1.15, 6]} />
            <meshStandardMaterial
              color="#FBBF24"
              emissive="#FBBF24"
              emissiveIntensity={1.5}
              toneMapped={false}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.25, 0.55, 18]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#F59E0B"
              emissiveIntensity={1.35}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.85}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {(championId === 'lumen' || championId === 'dopan') &&
        SHARD_DIRS.map((_, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              shardsRef.current[idx] = el;
            }}
            position={[0, 0.72, 0]}
            visible={false}
          >
            <octahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial
              color={
                championId === 'lumen'
                  ? idx % 2 === 0
                    ? '#C084FC'
                    : '#38BDF8'
                  : idx % 2 === 0
                    ? '#F97316'
                    : '#C084FC'
              }
              emissive={
                championId === 'lumen'
                  ? idx % 2 === 0
                    ? '#A855F7'
                    : '#38BDF8'
                  : idx % 2 === 0
                    ? '#F97316'
                    : '#A855F7'
              }
              emissiveIntensity={1.35}
              toneMapped={false}
              roughness={0.2}
            />
          </mesh>
        ))}
    </group>
  );
};

// ==================== SINGLE CAST SKILL EFFECT ====================
const SkillCastInstance: React.FC<{ cast: ChampionSkillCastEvent }> = ({ cast }) => {
  const { championId, originX, originZ, dirX, dirZ, centerPos, killedMonsters, createdAt, durationMs } =
    cast;

  const yawAngle = useMemo(() => Math.atan2(dirX, dirZ), [dirX, dirZ]);

  // Lumen refs
  const lumenGroupRef = useRef<THREE.Group>(null);
  const lumenCoreRef = useRef<THREE.Mesh>(null);
  const lumenOuterRef = useRef<THREE.Mesh>(null);

  // Argon refs
  const argonSlashGroupRef = useRef<THREE.Group>(null);
  const argonBladeRef = useRef<THREE.Mesh>(null);
  const argonTrailRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Sputty refs
  const sputtyAuraRef = useRef<THREE.Mesh>(null);
  const sputtyDropsRef = useRef<(THREE.Mesh | null)[]>([]);

  // Ground refs
  const groundWaveRef = useRef<THREE.Mesh>(null);
  const groundInnerRef = useRef<THREE.Mesh>(null);

  // Dopan refs
  const dopanOrbRef = useRef<THREE.Group>(null);
  const dopanLineRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Hepa refs
  const hepaRingsRef = useRef<(THREE.Mesh | null)[]>([]);

  const targetCenter = centerPos ?? (killedMonsters[0]
    ? { x: killedMonsters[0].x, z: killedMonsters[0].z }
    : { x: originX + dirX * 3.5, z: originZ + dirZ * 3.5 });

  // Dopan bounce waypoints
  const dopanWaypoints = useMemo(() => {
    const pts: { x: number; y: number; z: number }[] = [
      { x: originX + dirX * 0.45, y: 1.15, z: originZ + dirZ * 0.45 },
    ];
    if (killedMonsters.length > 0) {
      killedMonsters.slice(0, 3).forEach((m) => {
        pts.push({ x: m.x, y: 0.78, z: m.z });
      });
    } else {
      pts.push({ x: originX + dirX * 8.5, y: 1.0, z: originZ + dirZ * 8.5 });
    }
    return pts;
  }, [dirX, dirZ, killedMonsters, originX, originZ]);

  useFrame(() => {
    const p = Math.min(1, Math.max(0, (Date.now() - createdAt) / durationMs));

    if (championId === 'lumen') {
      const fade = p < 0.2 ? p / 0.2 : Math.max(0.01, 1 - (p - 0.2) / 0.8);
      if (lumenCoreRef.current) {
        lumenCoreRef.current.scale.set(fade * 1.15, 1, fade * 1.15);
      }
      if (lumenOuterRef.current) {
        lumenOuterRef.current.scale.set(fade * (1.2 + Math.sin(p * 30) * 0.2), 1, fade * 1.2);
      }
    } else if (championId === 'argon') {
      const slashT = Math.min(1, p * 2.1);
      if (argonBladeRef.current) {
        // Sweep vertical blade from top (y=2.8) down to floor (y=0.15)
        argonBladeRef.current.position.y = THREE.MathUtils.lerp(2.75, 0.2, slashT);
        argonBladeRef.current.scale.set(
          1,
          slashT < 0.9 ? 1 : Math.max(0.01, 1 - (p - 0.45) / 0.55),
          1
        );
      }
      argonTrailRefs.current.forEach((m, idx) => {
        if (!m) return;
        const frac = (idx + 1) / 4;
        m.position.set(
          THREE.MathUtils.lerp(originX, targetCenter.x, frac),
          0.9,
          THREE.MathUtils.lerp(originZ, targetCenter.z, frac)
        );
        const fade = Math.max(0.01, 1 - p * 1.35);
        m.scale.setScalar(fade);
      });
    } else if (championId === 'sputty') {
      if (sputtyAuraRef.current) {
        const ringScale = Math.min(1, p * 2.6);
        sputtyAuraRef.current.scale.setScalar(ringScale);
      }
      sputtyDropsRef.current.forEach((m, idx) => {
        if (!m) return;
        const cfg = SPUTTY_DROP_OFFSETS[idx];
        const localP = Math.max(0, Math.min(1, (p - cfg.delay * 0.5) * cfg.speed));
        const r = 5.0 * cfg.radiusFrac;
        m.position.set(
          originX + Math.cos(cfg.angle) * r,
          THREE.MathUtils.lerp(3.3, 0.12, localP),
          originZ + Math.sin(cfg.angle) * r
        );
        m.visible = localP > 0 && localP < 0.96;
      });
    } else if (championId === 'ground') {
      const expand = Math.min(1, p * 1.55);
      if (groundWaveRef.current) {
        groundWaveRef.current.scale.setScalar(0.15 + expand * 5.1);
      }
      if (groundInnerRef.current) {
        groundInnerRef.current.scale.setScalar(0.1 + expand * 3.8);
      }
    } else if (championId === 'dopan') {
      const segCount = dopanWaypoints.length - 1;
      if (dopanOrbRef.current && segCount >= 1) {
        const travelP = Math.min(1, p * 1.45);
        const scaled = travelP * segCount;
        const segIdx = Math.min(segCount - 1, Math.floor(scaled));
        const localT = scaled - segIdx;
        const a = dopanWaypoints[segIdx];
        const b = dopanWaypoints[segIdx + 1];
        dopanOrbRef.current.position.set(
          THREE.MathUtils.lerp(a.x, b.x, localT),
          THREE.MathUtils.lerp(a.y, b.y, localT) + Math.sin(localT * Math.PI) * 0.35,
          THREE.MathUtils.lerp(a.z, b.z, localT)
        );
        dopanOrbRef.current.rotation.y = p * 16;
        dopanOrbRef.current.rotation.x = p * 10;
        const orbScale = p > 0.78 ? Math.max(0.01, (1 - p) / 0.22) : 1;
        dopanOrbRef.current.scale.setScalar(orbScale);
      }
      dopanLineRefs.current.forEach((m, idx) => {
        if (!m) return;
        const fade = p > 0.7 ? Math.max(0.01, (1 - p) / 0.3) : 1;
        m.scale.set(fade, 1, fade);
        m.visible = p * 1.45 >= idx * 0.45;
      });
    } else if (championId === 'hepa') {
      hepaRingsRef.current.forEach((m, idx) => {
        if (!m) return;
        const heightFrac = idx / 5;
        m.rotation.z = p * (10 + idx * 2.5) * (idx % 2 === 0 ? 1 : -1);
        const shrink = p > 0.7 ? Math.max(0.01, (1 - p) / 0.3) : 1;
        const radiusScale = (0.45 + heightFrac * 0.75) * shrink;
        m.scale.setScalar(radiusScale);
      });
    }
  });

  return (
    <group userData={{ noRaycast: true }}>
      {/* Killed Monster Specific VFX */}
      {killedMonsters.map((snap, idx) => (
        <DyingMonsterEffect
          key={snap.id}
          snap={snap}
          championId={championId}
          originX={originX}
          originZ={originZ}
          createdAt={createdAt}
          durationMs={durationMs}
          index={idx}
        />
      ))}

      {/* 1. LUMEN: Straight Purple UV Exposure Beam */}
      {championId === 'lumen' && (
        <group
          ref={lumenGroupRef}
          position={[originX, 1.0, originZ]}
          rotation={[0, yawAngle, 0]}
        >
          <mesh ref={lumenCoreRef} position={[0, 0, 5.75]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 11.5, 14]} />
            <meshStandardMaterial
              color="#F5D0FE"
              emissive="#E879F9"
              emissiveIntensity={1.55}
              toneMapped={false}
              roughness={0.15}
            />
          </mesh>
          <mesh ref={lumenOuterRef} position={[0, 0, 5.75]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 11.5, 16]} />
            <meshStandardMaterial
              color="#A855F7"
              emissive="#9333EA"
              emissiveIntensity={1.1}
              roughness={0.2}
              transparent
              opacity={0.45}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.35]}>
            <ringGeometry args={[0.28, 0.55, 24]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.4}
              toneMapped={false}
              roughness={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* 2. ARGON: Blink Afterimages + Vertical Top-to-Bottom Plasma Slash */}
      {championId === 'argon' && (
        <group>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              ref={(el) => {
                argonTrailRefs.current[i] = el;
              }}
              position={[originX, 0.9, originZ]}
            >
              <cylinderGeometry args={[0.24, 0.28, 1.5, 10]} />
              <meshStandardMaterial
                color="#9333EA"
                emissive="#9333EA"
                emissiveIntensity={0.95}
                roughness={0.25}
                transparent
                opacity={0.42}
                depthWrite={false}
              />
            </mesh>
          ))}
          <group
            ref={argonSlashGroupRef}
            position={[targetCenter.x, 0, targetCenter.z]}
            rotation={[0, yawAngle, 0]}
          >
            {/* Vertical Plasma Curtain */}
            <mesh position={[0, 1.4, 0]}>
              <boxGeometry args={[0.12, 2.7, 1.45]} />
              <meshStandardMaterial
                color="#D946EF"
                emissive="#D946EF"
                emissiveIntensity={1.1}
                roughness={0.2}
                transparent
                opacity={0.48}
                depthWrite={false}
              />
            </mesh>
            {/* Sweeping Top-to-Bottom Slash Blade */}
            <mesh ref={argonBladeRef} position={[0, 2.5, 0]}>
              <boxGeometry args={[0.18, 0.35, 1.85]} />
              <meshStandardMaterial
                color="#F5D0FE"
                emissive="#E879F9"
                emissiveIntensity={1.55}
                toneMapped={false}
                roughness={0.15}
              />
            </mesh>
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.5, 0.95, 24]} />
              <meshStandardMaterial
                color="#E879F9"
                emissive="#D946EF"
                emissiveIntensity={1.35}
                toneMapped={false}
                roughness={0.2}
                transparent
                opacity={0.85}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* 3. SPUTTY: Circular Metal Atom Rain */}
      {championId === 'sputty' && (
        <group>
          <mesh
            ref={sputtyAuraRef}
            position={[originX, 0.04, originZ]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[4.6, 5.0, 42]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.25}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.72}
              depthWrite={false}
            />
          </mesh>
          {SPUTTY_DROP_OFFSETS.map((_, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                sputtyDropsRef.current[idx] = el;
              }}
            >
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial
                color={idx % 3 === 0 ? '#FBBF24' : '#7DD3FC'}
                emissive={idx % 3 === 0 ? '#F59E0B' : '#38BDF8'}
                emissiveIntensity={0.75}
                metalness={0.8}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 4. GROUND: Copper Ground Slam Shockwave */}
      {championId === 'ground' && (
        <group position={[originX, 0.06, originZ]}>
          <mesh ref={groundWaveRef} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1, 0.045, 8, 36]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#F59E0B"
              emissiveIntensity={1.45}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.85}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={groundInnerRef} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1, 0.03, 8, 32]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.45}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* 5. DOPAN: Bouncing Orange Ion Accelerator Orb */}
      {championId === 'dopan' && (
        <group>
          <group ref={dopanOrbRef} position={[originX, 1.15, originZ]}>
            <mesh>
              <sphereGeometry args={[0.24, 14, 14]} />
              <meshStandardMaterial
                color="#F97316"
                emissive="#F97316"
                emissiveIntensity={1.5}
                toneMapped={false}
                roughness={0.18}
              />
            </mesh>
            <mesh rotation={[Math.PI / 3, 0.4, 0]}>
              <torusGeometry args={[0.36, 0.035, 8, 22]} />
              <meshStandardMaterial
                color="#C084FC"
                emissive="#A855F7"
                emissiveIntensity={1.35}
                toneMapped={false}
                roughness={0.2}
              />
            </mesh>
          </group>
          {dopanWaypoints.slice(0, -1).map((pt, idx) => {
            const next = dopanWaypoints[idx + 1];
            const mx = (pt.x + next.x) / 2;
            const my = (pt.y + next.y) / 2;
            const mz = (pt.z + next.z) / 2;
            const len = Math.hypot(next.x - pt.x, next.y - pt.y, next.z - pt.z);
            const horiz = Math.hypot(next.x - pt.x, next.z - pt.z);
            const ry = Math.atan2(next.x - pt.x, next.z - pt.z);
            const rx = Math.atan2(next.y - pt.y, horiz);
            return (
              <mesh
                key={idx}
                ref={(el) => {
                  dopanLineRefs.current[idx] = el;
                }}
                position={[mx, my, mz]}
                rotation={[Math.PI / 2 - rx, ry, 0]}
              >
                <cylinderGeometry args={[0.04, 0.04, Math.max(0.1, len), 8]} />
                <meshStandardMaterial
                  color="#FB923C"
                  emissive="#F97316"
                  emissiveIntensity={1.25}
                  toneMapped={false}
                  roughness={0.2}
                  transparent
                  opacity={0.65}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* 6. HEPA: ULPA Ceiling-Suction Vortex Funnel */}
      {championId === 'hepa' && (
        <group position={[originX, 0, originZ]}>
          {[0.4, 1.0, 1.65, 2.35, 3.05].map((heightY, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                hepaRingsRef.current[idx] = el;
              }}
              position={[0, heightY, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[3.2, 0.055, 8, 32]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#06B6D4' : '#34D399'}
                emissive={idx % 2 === 0 ? '#06B6D4' : '#10B981'}
                emissiveIntensity={1.1}
                roughness={0.22}
                transparent
                opacity={0.72}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

// ==================== SPUTTY 3-SECOND WAFER SHIELD DOME ====================
const WaferShieldDome: React.FC<{
  waferTargetRef: React.MutableRefObject<{ x: number; z: number }>;
}> = ({ waferTargetRef }) => {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.set(
        waferTargetRef.current.x,
        1.05,
        waferTargetRef.current.z
      );
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.y = t * 2.5;
      ring1Ref.current.rotation.x = Math.sin(t * 2) * 0.25;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 2.1;
      ring2Ref.current.rotation.z = Math.cos(t * 2) * 0.25;
    }
  });

  return (
    <group ref={groupRef} userData={{ noRaycast: true }}>
      <mesh>
        <sphereGeometry args={[1.05, 22, 16]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={0.65}
          roughness={0.18}
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ring1Ref} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.08, 0.032, 8, 32]} />
        <meshStandardMaterial
          color="#7DD3FC"
          emissive="#38BDF8"
          emissiveIntensity={1.25}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 3, 0.4, 0]}>
        <torusGeometry args={[1.04, 0.025, 8, 32]} />
        <meshStandardMaterial
          color="#FBBF24"
          emissive="#F59E0B"
          emissiveIntensity={1.25}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
};

export const ChampionSkillVfx: React.FC<ChampionSkillVfxProps> = ({
  skillCasts,
  waferShieldActive,
  waferTargetRef,
}) => {
  return (
    <group userData={{ noRaycast: true }}>
      {skillCasts.map((cast) => (
        <SkillCastInstance key={cast.seq} cast={cast} />
      ))}
      {waferShieldActive && <WaferShieldDome waferTargetRef={waferTargetRef} />}
    </group>
  );
};
