import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ParticleMonsterTier } from '../../data/gameSystems';
import type { PlayerPose } from './FabScene';
import { FluffyMonsterModel } from './FluffyMonsterModel';

export interface DamageNumberEvent {
  id: number;
  x: number;
  y: number;
  z: number;
  amount: number;
  isHeavy?: boolean;
  isKill?: boolean;
  createdAt: number;
}

export interface KillImpactEvent {
  id: number;
  x: number;
  z: number;
  tier: ParticleMonsterTier;
  fromRuleBreak?: boolean;
  coinCount: number;
  delayMs?: number;
  createdAt: number;
}

interface CombatImpactVfxProps {
  damageNumbers?: DamageNumberEvent[];
  killImpacts: KillImpactEvent[];
  playerPoseRef: React.MutableRefObject<PlayerPose>;
  hitStopUntilRef?: React.MutableRefObject<number>;
  onCoinArrived?: (isBig: boolean) => void;
}

const KillDustAndCoins: React.FC<{
  impact: KillImpactEvent;
  playerPoseRef: React.MutableRefObject<PlayerPose>;
  hitStopUntilRef?: React.MutableRefObject<number>;
  onCoinArrived?: (isBig: boolean) => void;
}> = ({ impact, playerPoseRef, hitStopUntilRef, onCoinArrived }) => {
  const dustRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRef = useRef<THREE.Mesh>(null);
  const coinRefs = useRef<(THREE.Mesh | null)[]>([]);
  const defeatedFluffRef = useRef<THREE.Group>(null);
  const coinSoundPlayedRef = useRef(false);

  const isGiant = impact.tier === 'giant';
  const isNormal = impact.tier === 'normal';
  const baseScale = isGiant ? 1.65 : isNormal ? 1.02 : 0.72;
  const baseHeight = isGiant ? 0.94 : isNormal ? 0.72 : 0.58;
  const mainColorHex = impact.fromRuleBreak
    ? '#DC2626'
    : isGiant
      ? '#BE185D'
      : isNormal
        ? '#7C3AED'
        : '#A855F7';
  const accentColorHex = impact.fromRuleBreak
    ? '#FCA5A5'
    : isGiant
      ? '#F472B6'
      : '#D8B4FE';

  const dustCount = isGiant ? 16 : 10;
  const delayMs = impact.delayMs ?? 0;

  const dustSeeds = useMemo(
    () =>
      Array.from({ length: dustCount }, (_, i) => {
        const angle = (i / dustCount) * Math.PI * 2 + (i % 3) * 0.25;
        const speed = (isGiant ? 1.85 : 1.15) + ((i * 17) % 10) * 0.08;
        const vy = 0.55 + ((i * 13) % 7) * 0.14;
        const radius = (isGiant ? 0.34 : 0.22) + ((i * 7) % 4) * 0.04;
        return { angle, speed, vy, radius };
      }),
    [dustCount, isGiant]
  );

  const coinSeeds = useMemo(
    () =>
      Array.from({ length: impact.coinCount }, (_, i) => {
        const angle = (i / Math.max(1, impact.coinCount)) * Math.PI * 2 + (impact.id % 7) * 0.4;
        const spread = (isGiant ? 1.45 : 0.85) + ((i * 19) % 7) * 0.12;
        const arcHeight = 0.85 + ((i * 11) % 6) * 0.14;
        const spinPhase = i * 0.9;
        return { angle, spread, arcHeight, spinPhase };
      }),
    [impact.coinCount, impact.id, isGiant]
  );

  useFrame(() => {
    if (hitStopUntilRef && performance.now() < hitStopUntilRef.current) {
      return;
    }

    const elapsedMs = Date.now() - impact.createdAt - delayMs;
    if (elapsedMs < 0) {
      dustRefs.current.forEach((m) => {
        if (m) m.visible = false;
      });
      coinRefs.current.forEach((m) => {
        if (m) m.visible = false;
      });
      if (ringRef.current) ringRef.current.visible = false;
      if (defeatedFluffRef.current) defeatedFluffRef.current.visible = false;
      return;
    }

    // Brief comedic defeated expression (X X dizzy eyes + tongue) pop before bursting (0..260ms)
    if (defeatedFluffRef.current) {
      if (elapsedMs < 260) {
        const kp = elapsedMs / 260;
        defeatedFluffRef.current.visible = true;
        const popScale =
          kp < 0.38
            ? 1 + (kp / 0.38) * 0.32
            : Math.max(0.06, 1.32 * (1 - (kp - 0.38) / 0.62));
        defeatedFluffRef.current.scale.set(
          baseScale * popScale,
          baseScale * (kp < 0.38 ? popScale * 0.88 : popScale),
          baseScale * popScale
        );
        const faceYaw = Math.atan2(
          playerPoseRef.current.x - impact.x,
          playerPoseRef.current.z - impact.z
        );
        defeatedFluffRef.current.position.set(
          impact.x,
          baseHeight + Math.sin(kp * Math.PI) * 0.24,
          impact.z
        );
        defeatedFluffRef.current.rotation.set(-0.22 * kp, faceYaw + kp * 0.45, kp * 0.25);
      } else {
        defeatedFluffRef.current.visible = false;
      }
    }

    const burstElapsed = Math.max(0, elapsedMs - 110);
    const dustP = Math.min(1, burstElapsed / (isGiant ? 700 : 540));

    if (ringRef.current) {
      ringRef.current.visible = dustP < 0.96;
      const rScale = (isGiant ? 0.65 : 0.35) + dustP * (isGiant ? 2.6 : 1.45);
      ringRef.current.scale.setScalar(rScale);
      (ringRef.current.material as THREE.MeshStandardMaterial).opacity = Math.max(
        0,
        0.75 * (1 - dustP)
      );
    }

    for (let i = 0; i < dustCount; i++) {
      const mesh = dustRefs.current[i];
      if (!mesh) continue;
      if (dustP >= 0.98) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const s = dustSeeds[i];
      const ease = 1 - Math.pow(1 - dustP, 2);
      const px = impact.x + Math.cos(s.angle) * s.speed * ease;
      const py = 0.72 + s.vy * ease + dustP * 0.25;
      const pz = impact.z + Math.sin(s.angle) * s.speed * ease;
      mesh.position.set(px, py, pz);

      const scaleEnv =
        dustP < 0.22
          ? 0.4 + (dustP / 0.22) * 0.85
          : Math.max(0.01, 1.25 * (1 - (dustP - 0.22) / 0.78));
      mesh.scale.setScalar(scaleEnv);
      (mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.72 * (1 - dustP));
    }

    // Gold coins: Phase 1 pop outward (0..0.34s), Phase 2 magnetize into player (0.34..0.76s)
    const coinTotalMs = isGiant ? 880 : 740;
    const coinP = Math.min(1, elapsedMs / coinTotalMs);
    const playerX = playerPoseRef.current.x;
    const playerZ = playerPoseRef.current.z;
    const playerY = 1.12;

    if (coinP >= 0.92 && !coinSoundPlayedRef.current) {
      coinSoundPlayedRef.current = true;
      onCoinArrived?.(isGiant);
    }

    for (let i = 0; i < impact.coinCount; i++) {
      const coin = coinRefs.current[i];
      if (!coin) continue;
      if (coinP >= 0.98) {
        coin.visible = false;
        continue;
      }
      coin.visible = true;
      const s = coinSeeds[i];
      const burstX = impact.x + Math.cos(s.angle) * s.spread;
      const burstZ = impact.z + Math.sin(s.angle) * s.spread;

      if (coinP < 0.42) {
        const bp = coinP / 0.42;
        const ease = 1 - Math.pow(1 - bp, 2);
        const arc = Math.sin(bp * Math.PI) * s.arcHeight;
        coin.position.set(
          THREE.MathUtils.lerp(impact.x, burstX, ease),
          0.62 + arc - bp * 0.22,
          THREE.MathUtils.lerp(impact.z, burstZ, ease)
        );
        coin.scale.setScalar(0.55 + ease * 0.55);
      } else {
        const hp = (coinP - 0.42) / 0.58;
        const accel = hp * hp * (1.2 - 0.2 * hp);
        const midLift = Math.sin(hp * Math.PI) * 0.35;
        coin.position.set(
          THREE.MathUtils.lerp(burstX, playerX, accel),
          THREE.MathUtils.lerp(0.45, playerY, accel) + midLift,
          THREE.MathUtils.lerp(burstZ, playerZ, accel)
        );
        const shrink = hp > 0.72 ? Math.max(0.08, 1.1 * (1 - (hp - 0.72) / 0.28)) : 1.1;
        coin.scale.setScalar(shrink);
      }
      coin.rotation.y = coinP * Math.PI * 10 + s.spinPhase;
    }
  });

  return (
    <group userData={{ noRaycast: true }}>
      <group
        ref={defeatedFluffRef}
        position={[impact.x, baseHeight, impact.z]}
        scale={baseScale}
        visible={false}
      >
        <FluffyMonsterModel
          mainColorHex={mainColorHex}
          accentColorHex={accentColorHex}
          isGiant={isGiant}
          isNormalTier={isNormal}
          isRuleBreak={impact.fromRuleBreak}
          expression="killed"
        />
      </group>
      <mesh
        ref={ringRef}
        position={[impact.x, 0.08, impact.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.35, 0.55, 22]} />
        <meshStandardMaterial
          color={isGiant ? '#FBBF24' : '#E9D5FF'}
          emissive={isGiant ? '#F59E0B' : '#C084FC'}
          emissiveIntensity={1.35}
          toneMapped={false}
          roughness={0.2}
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {dustSeeds.map((s, idx) => (
        <mesh
          key={`d_${idx}`}
          ref={(el) => {
            dustRefs.current[idx] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[s.radius, 9, 9]} />
          <meshStandardMaterial
            color={
              isGiant
                ? idx % 3 === 0
                  ? '#FDE047'
                  : idx % 2 === 0
                    ? '#F0ABFC'
                    : '#E2E8F0'
                : idx % 2 === 0
                  ? '#E9D5FF'
                  : '#F1F5F9'
            }
            emissive={
              isGiant
                ? idx % 3 === 0
                  ? '#FACC15'
                  : idx % 2 === 0
                    ? '#E879F9'
                    : '#94A3B8'
                : idx % 2 === 0
                  ? '#C084FC'
                  : '#94A3B8'
            }
            emissiveIntensity={0.45}
            roughness={0.55}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      ))}

      {coinSeeds.map((_, idx) => (
        <mesh
          key={`c_${idx}`}
          ref={(el) => {
            coinRefs.current[idx] = el;
          }}
          rotation={[Math.PI / 2, 0, 0]}
          visible={false}
        >
          <cylinderGeometry args={[0.11, 0.11, 0.032, 12]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#F59E0B"
            emissiveIntensity={0.65}
            metalness={0.82}
            roughness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
};

export const CombatImpactVfx: React.FC<CombatImpactVfxProps> = ({
  killImpacts,
  playerPoseRef,
  hitStopUntilRef,
  onCoinArrived,
}) => {
  return (
    <group userData={{ noRaycast: true }}>
      {killImpacts.map((imp) => (
        <KillDustAndCoins
          key={imp.id}
          impact={imp}
          playerPoseRef={playerPoseRef}
          hitStopUntilRef={hitStopUntilRef}
          onCoinArrived={onCoinArrived}
        />
      ))}
    </group>
  );
};
