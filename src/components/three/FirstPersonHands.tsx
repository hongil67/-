import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { ChampionId, getChampionById } from '../../data/champions';
import { getSuitColorPreset } from '../../data/gameSystems';
import { createEsdSuitTexture } from '../../three/proceduralTextures';
import {
  getBeveledBladeGeo,
  getBowLimbGeo,
  getContouredLimbGeo,
  getHexShieldGeo,
  getRoundedBoxGeo,
  getWindRibbonGeo,
} from '../../three/proceduralModels';

export interface BasicAttackAnimEvent {
  seq: number;
  comboStep: number;
  durationSec: number;
}

interface FirstPersonHandsProps {
  visible: boolean;
  isMoving: boolean;
  isRunning: boolean;
  hasGlovesWorn: boolean;
  hasSmockWorn: boolean;
  holdingFoup: boolean;
  skinColor: string;
  championId?: ChampionId;
  customSuitColorId?: string;
  skillCastSeq?: number;
  basicAttackEvent?: BasicAttackAnimEvent | null;
  hitStopUntilRef?: React.MutableRefObject<number>;
}

const SKILL_ANIM_DURATION = 0.68;

export const FirstPersonHands: React.FC<FirstPersonHandsProps> = ({
  visible,
  isMoving,
  isRunning,
  hasGlovesWorn,
  hasSmockWorn,
  holdingFoup,
  skinColor,
  championId,
  customSuitColorId,
  skillCastSeq = 0,
  basicAttackEvent = null,
  hitStopUntilRef,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftHandRef = useRef<THREE.Group>(null);
  const rightHandRef = useRef<THREE.Group>(null);

  // Champion prop animation refs
  const lumenArrowRef = useRef<THREE.Group>(null);
  const sputtyOrbitRef = useRef<THREE.Group>(null);
  const sputtyOrb0Ref = useRef<THREE.Mesh>(null);
  const dopanOrbRef = useRef<THREE.Group>(null);
  const hepaLeftWindRef = useRef<THREE.Group>(null);
  const hepaRightWindRef = useRef<THREE.Group>(null);

  const bobBlendRef = useRef(0);
  const skillTimeLeftRef = useRef(0);
  const lastSkillSeqRef = useRef(skillCastSeq);
  const basicTimeLeftRef = useRef(0);
  const basicDurationRef = useRef(0.4);
  const basicComboStepRef = useRef(0);
  const lastBasicSeqRef = useRef(0);

  const { camera } = useThree();

  useEffect(() => {
    if (skillCastSeq > 0 && skillCastSeq !== lastSkillSeqRef.current) {
      lastSkillSeqRef.current = skillCastSeq;
      skillTimeLeftRef.current = SKILL_ANIM_DURATION;
    }
  }, [skillCastSeq]);

  useEffect(() => {
    if (basicAttackEvent && basicAttackEvent.seq > 0 && basicAttackEvent.seq !== lastBasicSeqRef.current) {
      lastBasicSeqRef.current = basicAttackEvent.seq;
      const clampedDur = THREE.MathUtils.clamp(basicAttackEvent.durationSec || 0.4, 0.3, 0.5);
      basicDurationRef.current = clampedDur;
      basicTimeLeftRef.current = clampedDur;
      basicComboStepRef.current = basicAttackEvent.comboStep;
    }
  }, [basicAttackEvent]);

  const activeChampionId: ChampionId = championId ?? 'lumen';
  const champ = getChampionById(activeChampionId);
  const customSuit = getSuitColorPreset(customSuitColorId);

  const isHepa = activeChampionId === 'hepa';
  const isArgon = activeChampionId === 'argon';

  const sleeveColor = customSuit
    ? customSuit.baseColor
    : hasSmockWorn
      ? champ.colors.suitBase
      : champ.colors.primary;
  const stripeColor = customSuit ? customSuit.stripeColor : champ.colors.stripe;
  const cuffColor = hasGlovesWorn
    ? customSuit
      ? customSuit.stripeColor
      : champ.colors.stripe
    : '#CBD5E1';
  const handColor = hasGlovesWorn
    ? customSuit
      ? customSuit.accentColor
      : champ.colors.accent
    : isHepa
      ? '#CFFAFE'
      : skinColor;

  const esdSuitTex = useMemo(() => createEsdSuitTexture(), []);
  const forearmGeo = useMemo(() => getContouredLimbGeo(0.044, 0.048, 0.039, 0.19), []);
  const palmGeo = useMemo(() => getRoundedBoxGeo(0.078, 0.046, 0.078, 3, 0.02), []);
  const bowTopGeo = useMemo(() => getBowLimbGeo(1, 0.44, 0.015), []);
  const bowBotGeo = useMemo(() => getBowLimbGeo(-1, 0.44, 0.015), []);
  const bladeGeo = useMemo(() => getBeveledBladeGeo(0.28, 0.046, 0.01), []);
  const shieldGeo = useMemo(() => getHexShieldGeo(0.24, 0.31, 0.028), []);
  const windGeo0 = useMemo(() => getWindRibbonGeo(0, 0.58), []);
  const windGeo1 = useMemo(() => getWindRibbonGeo(1, 0.58), []);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;

    root.visible = visible;
    if (!visible) return;

    // Lock viewmodel cleanly to active 1st-person camera
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);

    const isHitStopped = Boolean(hitStopUntilRef && performance.now() < hitStopUntilRef.current);
    const dt = isHitStopped ? 0 : Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const targetBlend = isMoving ? 1 : 0;
    bobBlendRef.current = THREE.MathUtils.damp(bobBlendRef.current, targetBlend, 10, dt);
    const moveBlend = bobBlendRef.current;

    if (skillTimeLeftRef.current > 0) {
      skillTimeLeftRef.current = Math.max(0, skillTimeLeftRef.current - dt);
    }
    const skillProgress =
      skillTimeLeftRef.current > 0
        ? 1 - skillTimeLeftRef.current / SKILL_ANIM_DURATION
        : 0;
    const skillPulse = skillTimeLeftRef.current > 0 ? Math.sin(skillProgress * Math.PI) : 0;

    if (basicTimeLeftRef.current > 0) {
      basicTimeLeftRef.current = Math.max(0, basicTimeLeftRef.current - dt);
    }
    const basicActive = basicTimeLeftRef.current > 0 && skillTimeLeftRef.current <= 0;
    const basicProgress = basicActive
      ? 1 - basicTimeLeftRef.current / Math.max(0.1, basicDurationRef.current)
      : 0;
    const basicPulse = basicActive ? Math.sin(basicProgress * Math.PI) : 0;

    const freq = isRunning ? 12.5 : 8.2;
    const walkSin = Math.sin(t * freq);
    const walkCos = Math.cos(t * freq * 0.5);
    const idleSin = Math.sin(t * 2.1);

    const baseZ = holdingFoup ? -0.44 : -0.4;
    const baseY = holdingFoup ? -0.21 : -0.24;

    // Base walk/idle hand coordinates
    let lx = -0.25 + walkCos * 0.012 * moveBlend;
    let ly =
      baseY +
      Math.abs(walkSin) * 0.018 * moveBlend +
      idleSin * 0.004 * (1 - moveBlend);
    let lz = baseZ + walkSin * 0.016 * moveBlend;
    let lrx = 0.36 + walkSin * 0.06 * moveBlend;
    let lry = -0.22 + (holdingFoup ? 0.14 : 0);
    let lrz = -0.16 + walkCos * 0.04 * moveBlend;

    let rx = 0.25 + walkCos * 0.012 * moveBlend;
    let ry =
      baseY +
      Math.abs(Math.cos(t * freq * 0.5)) * 0.018 * moveBlend -
      idleSin * 0.004 * (1 - moveBlend);
    let rz = baseZ - walkSin * 0.016 * moveBlend;
    let rrx = 0.36 - walkSin * 0.06 * moveBlend;
    let rry = 0.22 - (holdingFoup ? 0.14 : 0);
    let rrz = 0.16 + walkCos * 0.04 * moveBlend;

    // Champion-specific resting hand framing + E-Skill + Basic Attack animations (0.3-0.5s)
    if (!holdingFoup) {
      if (activeChampionId === 'lumen') {
        lx += 0.03;
        ly += 0.02;
        lrz += 0.14;
        // E Skill: Draw bowstring & snap forward shot
        if (skillTimeLeftRef.current > 0) {
          const drawPhase =
            skillProgress < 0.4
              ? skillProgress / 0.4
              : Math.max(0, 1 - (skillProgress - 0.4) / 0.25);
          const recoil =
            skillProgress >= 0.4
              ? Math.sin(Math.min(1, (skillProgress - 0.4) / 0.6) * Math.PI)
              : 0;
          lz -= drawPhase * 0.045 - recoil * 0.035;
          lx += skillPulse * 0.06;
          rx -= drawPhase * 0.08;
          rz += drawPhase * 0.11 - recoil * 0.06;
          ry += drawPhase * 0.05;
          if (lumenArrowRef.current) {
            lumenArrowRef.current.position.z =
              drawPhase * 0.1 - (skillProgress >= 0.45 ? recoil * 0.24 : 0);
            lumenArrowRef.current.visible = skillProgress < 0.52 || skillProgress > 0.85;
          }
        } else if (basicActive) {
          // Basic Attack: Snappy bow lift -> draw string -> release light arrow
          const lift = Math.sin(basicProgress * Math.PI);
          const draw =
            basicProgress < 0.35
              ? basicProgress / 0.35
              : Math.max(0, 1 - (basicProgress - 0.35) / 0.18);
          const release =
            basicProgress >= 0.35
              ? Math.sin(Math.min(1, (basicProgress - 0.35) / 0.55) * Math.PI)
              : 0;
          lx += lift * 0.075;
          ly += lift * 0.055;
          lz += release * 0.035 - draw * 0.025;
          lrz -= lift * 0.12;
          rx -= draw * 0.09;
          ry += lift * 0.05;
          rz += draw * 0.12 - release * 0.05;
          if (lumenArrowRef.current) {
            lumenArrowRef.current.position.z = draw * 0.11;
            lumenArrowRef.current.visible = basicProgress < 0.38 || basicProgress > 0.82;
          }
        } else if (lumenArrowRef.current) {
          lumenArrowRef.current.position.z = 0;
          lumenArrowRef.current.visible = true;
        }
      } else if (activeChampionId === 'argon') {
        lrx += 0.1;
        rrx += 0.1;
        // E Skill: Crisp dual anisotropic vertical slash
        if (skillTimeLeftRef.current > 0) {
          const windUp = skillProgress < 0.28 ? skillProgress / 0.28 : 1;
          const slash =
            skillProgress >= 0.28
              ? Math.min(1, (skillProgress - 0.28) / 0.35)
              : 0;
          const recover =
            skillProgress > 0.63 ? (skillProgress - 0.63) / 0.37 : 0;
          const lift = windUp * 0.13 * (1 - slash);
          const chop = Math.sin(slash * Math.PI) * (1 - recover * 0.5);
          ly += lift - chop * 0.09;
          ry += lift - chop * 0.09;
          lz -= chop * 0.14;
          rz -= chop * 0.14;
          lx += chop * 0.07;
          rx -= chop * 0.07;
          lrx += windUp * 0.45 - chop * 1.35;
          rrx += windUp * 0.45 - chop * 1.35;
          lrz -= chop * 0.38;
          rrz += chop * 0.38;
        } else if (basicActive) {
          const step = basicComboStepRef.current % 3;
          const windUp = basicProgress < 0.24 ? basicProgress / 0.24 : 1;
          const slash =
            basicProgress >= 0.22
              ? Math.sin(Math.min(1, (basicProgress - 0.22) / 0.55) * Math.PI)
              : 0;
          const prep = windUp * (1 - slash);
          if (step === 0) {
            // 1st Hit: Right hand diagonal slash (top-right -> bottom-left)
            rx += prep * 0.06 - slash * 0.24;
            ry += prep * 0.11 - slash * 0.12;
            rz -= slash * 0.16;
            rrx += prep * 0.35 - slash * 1.28;
            rry += slash * 0.55;
            rrz += slash * 0.85;
          } else if (step === 1) {
            // 2nd Hit: Left hand diagonal slash (top-left -> bottom-right)
            lx -= prep * 0.06 - slash * 0.24;
            ly += prep * 0.11 - slash * 0.12;
            lz -= slash * 0.16;
            lrx += prep * 0.35 - slash * 1.28;
            lry -= slash * 0.55;
            lrz -= slash * 0.85;
          } else {
            // 3rd Hit: Stronger Dual X-Slash
            lx -= prep * 0.07 - slash * 0.2;
            rx += prep * 0.07 - slash * 0.2;
            ly += prep * 0.12 - slash * 0.13;
            ry += prep * 0.12 - slash * 0.13;
            lz -= slash * 0.18;
            rz -= slash * 0.18;
            lrx += prep * 0.42 - slash * 1.35;
            rrx += prep * 0.42 - slash * 1.35;
            lry -= slash * 0.45;
            rry += slash * 0.45;
            lrz -= slash * 0.88;
            rrz += slash * 0.88;
          }
        }
      } else if (activeChampionId === 'sputty') {
        // E Skill: Lift hands outward and rain atoms + shield
        if (skillTimeLeftRef.current > 0) {
          ly += skillPulse * 0.095;
          ry += skillPulse * 0.095;
          lx -= skillPulse * 0.065;
          rx += skillPulse * 0.065;
          lrx -= skillPulse * 0.35;
          rrx -= skillPulse * 0.35;
        } else if (basicActive) {
          // Basic Attack: Reach hand forward to launch orbiting atom orb and catch it back
          const reach =
            basicProgress < 0.42
              ? Math.sin((basicProgress / 0.42) * (Math.PI / 2))
              : Math.max(0, 1 - (basicProgress - 0.42) / 0.58);
          rz -= reach * 0.14;
          rx -= reach * 0.06;
          ry += reach * 0.05;
          rrx -= reach * 0.44;
          lz -= reach * 0.06;
          lrx -= reach * 0.22;
        }
      } else if (activeChampionId === 'ground') {
        lx -= 0.02;
        ly += 0.025;
        lry += 0.32;
        // E Skill: Shield & fist slam down to discharge lightning
        if (skillTimeLeftRef.current > 0) {
          const windUp = skillProgress < 0.3 ? skillProgress / 0.3 : 1;
          const slam =
            skillProgress >= 0.3
              ? Math.sin(Math.min(1, (skillProgress - 0.3) / 0.45) * Math.PI)
              : 0;
          const rise = windUp * 0.11 * (1 - slam);
          ly += rise - slam * 0.12;
          ry += rise - slam * 0.12;
          lz -= slam * 0.1;
          rz -= slam * 0.1;
          lrx += rise * 2.2 - slam * 0.85;
          rrx += rise * 2.2 - slam * 0.95;
        } else if (basicActive) {
          // Basic Attack: Forceful forward copper shield bash
          const cockBack = basicProgress < 0.2 ? Math.sin((basicProgress / 0.2) * Math.PI) : 0;
          const bash =
            basicProgress >= 0.16
              ? Math.sin(Math.min(1, (basicProgress - 0.16) / 0.62) * Math.PI)
              : 0;
          lx += bash * 0.15 - cockBack * 0.03;
          ly += bash * 0.04;
          lz += cockBack * 0.05 - bash * 0.21;
          lry -= bash * 0.48;
          lrx -= bash * 0.15;
          rz -= bash * 0.11;
          rrx -= bash * 0.34;
        }
      } else if (activeChampionId === 'dopan') {
        ry += 0.015;
        // E Skill: Thrust ion staff forward toward crosshair
        if (skillTimeLeftRef.current > 0) {
          const thrust = Math.sin(skillProgress * Math.PI);
          rz -= thrust * 0.15;
          rx -= thrust * 0.05;
          ry += thrust * 0.065;
          rrx -= thrust * 0.52;
        } else if (basicActive) {
          // Basic Attack: Crisp diagonal staff swing firing zigzag ion orb
          const prep = basicProgress < 0.22 ? basicProgress / 0.22 : 1;
          const swing =
            basicProgress >= 0.2
              ? Math.sin(Math.min(1, (basicProgress - 0.2) / 0.6) * Math.PI)
              : 0;
          const back = prep * (1 - swing);
          rx += back * 0.06 - swing * 0.14;
          ry += back * 0.07 + swing * 0.04;
          rz -= swing * 0.16;
          rrx += back * 0.28 - swing * 0.82;
          rrz += swing * 0.44;
        }
      } else if (activeChampionId === 'hepa') {
        // E Skill: Circular vortex pulling hands inward
        if (skillTimeLeftRef.current > 0) {
          const swirl = skillProgress * Math.PI * 2;
          lx += Math.sin(swirl) * 0.06 + skillPulse * 0.06;
          rx -= Math.sin(swirl) * 0.06 + skillPulse * 0.06;
          ly += Math.cos(swirl) * 0.045 + skillPulse * 0.04;
          ry -= Math.cos(swirl) * 0.045 - skillPulse * 0.04;
          lz -= skillPulse * 0.09;
          rz -= skillPulse * 0.09;
        } else if (basicActive) {
          // Basic Attack: Open-palm double push forward releasing wind cone
          const draw = basicProgress < 0.22 ? Math.sin((basicProgress / 0.22) * Math.PI) : 0;
          const push =
            basicProgress >= 0.18
              ? Math.sin(Math.min(1, (basicProgress - 0.18) / 0.62) * Math.PI)
              : 0;
          lz += draw * 0.05 - push * 0.17;
          rz += draw * 0.05 - push * 0.17;
          lx += push * 0.055;
          rx -= push * 0.055;
          ly += push * 0.03;
          ry += push * 0.03;
          lrx -= push * 0.58;
          rrx -= push * 0.58;
        }
      }
    } else if (basicActive) {
      // Subtle forward jab even when holding FOUP so click attack still animates crisply
      lz -= basicPulse * 0.07;
      rz -= basicPulse * 0.07;
    }

    if (leftHandRef.current) {
      leftHandRef.current.position.set(lx, ly, lz);
      leftHandRef.current.rotation.set(lrx, lry, lrz);
    }

    if (rightHandRef.current) {
      rightHandRef.current.position.set(rx, ry, rz);
      rightHandRef.current.rotation.set(rrx, rry, rrz);
    }

    // Continuous + skill/basic-boosted prop animations
    if (sputtyOrbitRef.current) {
      const spinBoost = 1 + skillPulse * 4.5 + basicPulse * 2.2;
      sputtyOrbitRef.current.rotation.y += dt * 1.9 * spinBoost;
      sputtyOrbitRef.current.rotation.z = Math.sin(t * 1.5) * 0.18;
      const spread = 1 + skillPulse * 0.55;
      sputtyOrbitRef.current.scale.setScalar(spread);
    }
    if (sputtyOrb0Ref.current) {
      sputtyOrb0Ref.current.visible = !(
        activeChampionId === 'sputty' &&
        basicActive &&
        basicProgress > 0.08 &&
        basicProgress < 0.9
      );
    }

    if (dopanOrbRef.current) {
      const orbSpin = 2.6 + skillPulse * 9.0 + basicPulse * 7.5;
      dopanOrbRef.current.rotation.y += dt * orbSpin;
      dopanOrbRef.current.rotation.x = Math.sin(t * 2.2) * 0.35;
      dopanOrbRef.current.scale.setScalar(1 + skillPulse * 0.42 + basicPulse * 0.38);
    }

    if (hepaLeftWindRef.current) {
      const windSpin = 3.2 + skillPulse * 8.5 + basicPulse * 7.0;
      hepaLeftWindRef.current.rotation.z += dt * windSpin;
      hepaLeftWindRef.current.scale.setScalar(1 + skillPulse * 0.35 + basicPulse * 0.28);
    }
    if (hepaRightWindRef.current) {
      const windSpin = 3.2 + skillPulse * 8.5 + basicPulse * 7.0;
      hepaRightWindRef.current.rotation.z -= dt * windSpin;
      hepaRightWindRef.current.scale.setScalar(1 + skillPulse * 0.35 + basicPulse * 0.28);
    }
  });

  const renderHand = (side: 'left' | 'right') => {
    const mirror = side === 'left' ? 1 : -1;
    const fingerOffsets = [-0.024, -0.008, 0.009, 0.025];
    const fingerLengths = [0.036, 0.042, 0.038, 0.03];

    return (
      <>
        {/* Sculpted Contoured Bunny-Suit Forearm Sleeve */}
        <mesh
          geometry={forearmGeo}
          position={[0, -0.02, 0.15]}
          rotation={[Math.PI / 2, 0, 0]}
          userData={{ noRaycast: true }}
        >
          <meshStandardMaterial
            color={sleeveColor}
            map={hasSmockWorn ? esdSuitTex : null}
            roughness={isHepa ? 0.25 : 0.48}
            transparent={isHepa}
            opacity={isHepa ? 0.78 : 1}
          />
        </mesh>

        {/* Sleeve Cuff Fabric Fold & Conductive ESD Stripe Band */}
        <mesh position={[0, -0.018, 0.098]} userData={{ noRaycast: true }}>
          <torusGeometry args={[0.045, 0.007, 6, 16]} />
          <meshStandardMaterial color={stripeColor} roughness={0.38} />
        </mesh>
        <mesh position={[0, -0.017, 0.072]} userData={{ noRaycast: true }}>
          <torusGeometry args={[0.043, 0.006, 6, 16]} />
          <meshStandardMaterial color={sleeveColor} roughness={0.55} />
        </mesh>

        {/* Nitrile Glove Wrist Cuff */}
        <mesh
          position={[0, -0.015, 0.05]}
          rotation={[Math.PI / 2, 0, 0]}
          userData={{ noRaycast: true }}
        >
          <cylinderGeometry args={[0.041, 0.045, 0.042, 14]} />
          <meshStandardMaterial color={cuffColor} roughness={0.36} />
        </mesh>

        {/* Contoured Rounded Palm */}
        <mesh
          geometry={palmGeo}
          position={[0, -0.012, -0.016]}
          userData={{ noRaycast: true }}
        >
          <meshStandardMaterial
            color={handColor}
            roughness={0.34}
            transparent={isHepa}
            opacity={isHepa ? 0.85 : 1}
          />
        </mesh>

        {/* Articulated Finger Segments with Natural Curl */}
        {fingerOffsets.map((fx, idx) => (
          <group
            key={idx}
            position={[fx * mirror, -0.012, -0.052]}
            rotation={[0.24 + idx * 0.04, 0, 0]}
            userData={{ noRaycast: true }}
          >
            <mesh
              position={[0, 0, -fingerLengths[idx] * 0.45]}
              rotation={[Math.PI / 2, 0, 0]}
              userData={{ noRaycast: true }}
            >
              <capsuleGeometry args={[0.0082, fingerLengths[idx], 4, 8]} />
              <meshStandardMaterial
                color={handColor}
                roughness={0.34}
                transparent={isHepa}
                opacity={isHepa ? 0.85 : 1}
              />
            </mesh>
          </group>
        ))}

        {/* Articulated Thumb */}
        <mesh
          position={[0.038 * mirror, 0.004, -0.025]}
          rotation={[0.28, -0.42 * mirror, -0.35 * mirror]}
          userData={{ noRaycast: true }}
        >
          <capsuleGeometry args={[0.012, 0.032, 4, 8]} />
          <meshStandardMaterial
            color={handColor}
            roughness={0.34}
            transparent={isHepa}
            opacity={isHepa ? 0.85 : 1}
          />
        </mesh>
      </>
    );
  };

  return (
    <group ref={rootRef} visible={false} userData={{ noRaycast: true }}>
      {/* ==================== LEFT HAND + CHAMPION LEFT PROPS ==================== */}
      <group
        ref={leftHandRef}
        position={[-0.25, -0.24, -0.4]}
        userData={{ noRaycast: true }}
      >
        {renderHand('left')}

        {/* LUMEN Left Hand: Sculpted Recurve Bow of Light + Feathered Energy Arrow */}
        {activeChampionId === 'lumen' && !holdingFoup && (
          <group
            position={[0.03, 0.02, -0.05]}
            rotation={[-0.25, 0.15, -0.24]}
            userData={{ noRaycast: true }}
          >
            <mesh geometry={bowTopGeo} position={[0, 0, -0.17]} userData={{ noRaycast: true }}>
              <meshPhysicalMaterial
                color="#A855F7"
                emissive="#C084FC"
                emissiveIntensity={0.95}
                roughness={0.18}
                metalness={0.45}
                clearcoat={0.7}
              />
            </mesh>
            <mesh geometry={bowBotGeo} position={[0, 0, -0.17]} userData={{ noRaycast: true }}>
              <meshPhysicalMaterial
                color="#A855F7"
                emissive="#C084FC"
                emissiveIntensity={0.95}
                roughness={0.18}
                metalness={0.45}
                clearcoat={0.7}
              />
            </mesh>
            {/* Chamfered Gold/Indigo Riser Grip */}
            <mesh position={[0, 0, -0.165]} userData={{ noRaycast: true }}>
              <cylinderGeometry args={[0.016, 0.016, 0.072, 12]} />
              <meshPhysicalMaterial color="#F59E0B" metalness={0.75} roughness={0.22} />
            </mesh>
            {/* Cyan Energy Bowstring */}
            <mesh position={[0, 0, -0.195]} userData={{ noRaycast: true }}>
              <cylinderGeometry args={[0.0038, 0.0038, 0.39, 8]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.35}
                toneMapped={false}
                roughness={0.2}
              />
            </mesh>
            {/* Nocked Light Arrow with Fletching Fins */}
            <group ref={lumenArrowRef} position={[0, 0, 0]} userData={{ noRaycast: true }}>
              <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]} userData={{ noRaycast: true }}>
                <cylinderGeometry args={[0.0055, 0.0055, 0.32, 8]} />
                <meshStandardMaterial
                  color="#FDE047"
                  emissive="#FDE047"
                  emissiveIntensity={1.35}
                  toneMapped={false}
                  roughness={0.2}
                />
              </mesh>
              <mesh position={[0, 0, -0.31]} rotation={[-Math.PI / 2, 0, 0]} userData={{ noRaycast: true }}>
                <coneGeometry args={[0.016, 0.048, 4]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={1.4}
                  toneMapped={false}
                  roughness={0.18}
                />
              </mesh>
              {[0, Math.PI / 2].map((r, fIdx) => (
                <mesh key={fIdx} position={[0, 0, -0.01]} rotation={[0, 0, r]} userData={{ noRaycast: true }}>
                  <boxGeometry args={[0.028, 0.003, 0.042]} />
                  <meshStandardMaterial
                    color="#E879F9"
                    emissive="#C084FC"
                    emissiveIntensity={1.2}
                    toneMapped={false}
                  />
                </mesh>
              ))}
            </group>
          </group>
        )}

        {/* ARGON Left Hand: Beveled Violet Plasma Dagger */}
        {isArgon && !holdingFoup && (
          <group
            position={[0.015, -0.01, -0.065]}
            rotation={[-1.08, 0.16, 0.15]}
            userData={{ noRaycast: true }}
          >
            <mesh position={[0, -0.045, 0]} userData={{ noRaycast: true }}>
              <cylinderGeometry args={[0.014, 0.016, 0.095, 12]} />
              <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.24} />
            </mesh>
            <mesh position={[0, 0.01, 0]} userData={{ noRaycast: true }}>
              <boxGeometry args={[0.056, 0.014, 0.024]} />
              <meshStandardMaterial color="#9333EA" metalness={0.7} roughness={0.22} />
            </mesh>
            <mesh geometry={bladeGeo} position={[0, 0.016, 0]} userData={{ noRaycast: true }}>
              <meshPhysicalMaterial
                color="#E879F9"
                emissive="#A855F7"
                emissiveIntensity={1.3}
                roughness={0.14}
                clearcoat={0.85}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}

        {/* GROUND Left Hand: Chamfered Hexagonal-Kite Copper Grounding Shield */}
        {activeChampionId === 'ground' && !holdingFoup && (
          <group
            position={[-0.035, 0.02, -0.075]}
            rotation={[-0.22, 0.55, 0.08]}
            userData={{ noRaycast: true }}
          >
            <mesh geometry={shieldGeo} userData={{ noRaycast: true }}>
              <meshPhysicalMaterial
                color="#D97706"
                metalness={0.78}
                roughness={0.24}
                clearcoat={0.45}
              />
            </mesh>
            <mesh position={[0, 0.025, 0.024]} userData={{ noRaycast: true }}>
              <boxGeometry args={[0.016, 0.09, 0.008]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.35}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, -0.025, 0.024]} userData={{ noRaycast: true }}>
              <boxGeometry args={[0.105, 0.016, 0.008]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.35}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, -0.055, 0.024]} userData={{ noRaycast: true }}>
              <boxGeometry args={[0.068, 0.014, 0.008]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.35}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}

        {/* HEPA Left Hand: Sculpted Aerodynamic Wind Vortex */}
        {isHepa && (
          <group
            ref={hepaLeftWindRef}
            position={[0, -0.01, -0.04]}
            rotation={[Math.PI / 2.2, 0.2, 0]}
            userData={{ noRaycast: true }}
          >
            <mesh geometry={windGeo0} rotation={[Math.PI / 2, 0, 0]} userData={{ noRaycast: true }}>
              <meshStandardMaterial
                color="#67E8F9"
                emissive="#38BDF8"
                emissiveIntensity={0.85}
                roughness={0.22}
                transparent
                opacity={0.78}
                depthWrite={false}
              />
            </mesh>
            <mesh geometry={windGeo1} rotation={[Math.PI / 2, 2.0, 0]} userData={{ noRaycast: true }}>
              <meshStandardMaterial
                color="#34D399"
                emissive="#10B981"
                emissiveIntensity={0.85}
                roughness={0.22}
                transparent
                opacity={0.72}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* ==================== RIGHT HAND + CHAMPION RIGHT PROPS ==================== */}
      <group
        ref={rightHandRef}
        position={[0.25, -0.24, -0.4]}
        userData={{ noRaycast: true }}
      >
        {renderHand('right')}

        {/* ARGON Right Hand: Beveled Violet Plasma Dagger */}
        {isArgon && !holdingFoup && (
          <group
            position={[-0.015, -0.01, -0.065]}
            rotation={[-1.08, -0.16, -0.15]}
            userData={{ noRaycast: true }}
          >
            <mesh position={[0, -0.045, 0]} userData={{ noRaycast: true }}>
              <cylinderGeometry args={[0.014, 0.016, 0.095, 12]} />
              <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.24} />
            </mesh>
            <mesh position={[0, 0.01, 0]} userData={{ noRaycast: true }}>
              <boxGeometry args={[0.056, 0.014, 0.024]} />
              <meshStandardMaterial color="#9333EA" metalness={0.7} roughness={0.22} />
            </mesh>
            <mesh geometry={bladeGeo} position={[0, 0.016, 0]} userData={{ noRaycast: true }}>
              <meshPhysicalMaterial
                color="#E879F9"
                emissive="#A855F7"
                emissiveIntensity={1.3}
                roughness={0.14}
                clearcoat={0.85}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}

        {/* DOPAN Right Hand: Fluted Ion Accelerator Staff with Cooling Fins */}
        {activeChampionId === 'dopan' && !holdingFoup && (
          <group
            position={[-0.02, -0.01, -0.07]}
            rotation={[-0.95, -0.12, 0.1]}
            userData={{ noRaycast: true }}
          >
            <mesh position={[0, 0.08, 0]} userData={{ noRaycast: true }}>
              <cylinderGeometry args={[0.013, 0.011, 0.48, 12]} />
              <meshStandardMaterial color="#7C2D12" metalness={0.62} roughness={0.3} />
            </mesh>
            {[0.24, 0.275, 0.31].map((fy, i) => (
              <mesh key={i} position={[0, fy, 0]} userData={{ noRaycast: true }}>
                <cylinderGeometry args={[0.028, 0.028, 0.012, 12]} />
                <meshStandardMaterial color="#F59E0B" metalness={0.78} roughness={0.22} />
              </mesh>
            ))}
            <group ref={dopanOrbRef} position={[0, 0.375, 0]} userData={{ noRaycast: true }}>
              <mesh userData={{ noRaycast: true }}>
                <sphereGeometry args={[0.048, 16, 16]} />
                <meshStandardMaterial
                  color="#FB923C"
                  emissive="#F97316"
                  emissiveIntensity={1.25}
                  roughness={0.14}
                />
              </mesh>
              <mesh rotation={[Math.PI / 3, 0.4, 0]} userData={{ noRaycast: true }}>
                <torusGeometry args={[0.078, 0.008, 8, 22]} />
                <meshStandardMaterial
                  color="#C084FC"
                  emissive="#A855F7"
                  emissiveIntensity={1.25}
                  toneMapped={false}
                  roughness={0.2}
                />
              </mesh>
            </group>
          </group>
        )}

        {/* GROUND Right Hand: Cyan ESD Spark Coil Ring */}
        {activeChampionId === 'ground' && !holdingFoup && (
          <mesh
            position={[0, -0.01, -0.06]}
            rotation={[Math.PI / 2, 0, 0]}
            userData={{ noRaycast: true }}
          >
            <torusGeometry args={[0.062, 0.006, 6, 16]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.25}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.75}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* HEPA Right Hand: Sculpted Aerodynamic Wind Vortex */}
        {isHepa && (
          <group
            ref={hepaRightWindRef}
            position={[0, -0.01, -0.04]}
            rotation={[Math.PI / 2.2, -0.2, 0]}
            userData={{ noRaycast: true }}
          >
            <mesh geometry={windGeo0} rotation={[Math.PI / 2, 0, 0]} userData={{ noRaycast: true }}>
              <meshStandardMaterial
                color="#67E8F9"
                emissive="#38BDF8"
                emissiveIntensity={0.85}
                roughness={0.22}
                transparent
                opacity={0.78}
                depthWrite={false}
              />
            </mesh>
            <mesh geometry={windGeo1} rotation={[Math.PI / 2, 2.0, 0]} userData={{ noRaycast: true }}>
              <meshStandardMaterial
                color="#34D399"
                emissive="#10B981"
                emissiveIntensity={0.85}
                roughness={0.22}
                transparent
                opacity={0.72}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* ==================== SPUTTY: GYROSCOPIC ORBITING ATOM SPHERES ==================== */}
      {activeChampionId === 'sputty' && (
        <group
          ref={sputtyOrbitRef}
          position={[0, -0.19, -0.43]}
          userData={{ noRaycast: true }}
        >
          <mesh rotation={[Math.PI / 2.2, 0, 0]} userData={{ noRaycast: true }}>
            <torusGeometry args={[0.25, 0.004, 6, 28]} />
            <meshStandardMaterial
              color="#7DD3FC"
              emissive="#38BDF8"
              emissiveIntensity={0.85}
              roughness={0.22}
              transparent
              opacity={0.48}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2.8, 0.35, 0.4]} userData={{ noRaycast: true }}>
            <torusGeometry args={[0.23, 0.003, 6, 24]} />
            <meshStandardMaterial
              color="#FBBF24"
              emissive="#F59E0B"
              emissiveIntensity={0.65}
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
          {[0, 1, 2, 3, 4].map((idx) => {
            const angle = (idx / 5) * Math.PI * 2;
            const rad = 0.25;
            const colors = ['#E2E8F0', '#FBBF24', '#38BDF8', '#CBD5E1', '#F59E0B'];
            return (
              <mesh
                key={idx}
                ref={idx === 0 ? sputtyOrb0Ref : undefined}
                position={[
                  Math.cos(angle) * rad,
                  Math.sin(angle * 2) * 0.035,
                  Math.sin(angle) * rad * 0.55,
                ]}
                userData={{ noRaycast: true }}
              >
                <sphereGeometry args={[0.026, 12, 12]} />
                <meshPhysicalMaterial
                  color={colors[idx]}
                  metalness={0.88}
                  roughness={0.14}
                  clearcoat={0.65}
                  emissive={idx % 2 === 1 ? '#F59E0B' : '#38BDF8'}
                  emissiveIntensity={0.38}
                />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};
