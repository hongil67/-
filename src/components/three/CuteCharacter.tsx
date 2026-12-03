import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CHARACTER_OPTIONS,
  CharacterProfile,
  GowningItemId,
} from '../../data/processSteps';
import { CHAMPIONS, ChampionId } from '../../data/champions';
import { getSuitColorPreset } from '../../data/gameSystems';
import { createEsdSuitTexture } from '../../three/proceduralTextures';
import {
  getBeveledBladeGeo,
  getBowLimbGeo,
  getContouredLimbGeo,
  getContouredTorsoGeo,
  getCurvedMaskGeo,
  getHexShieldGeo,
  getRoundedBoxGeo,
  getSculptedCollarGeo,
} from '../../three/proceduralModels';
import { RoundedFoupPod } from './SemiconductorStations';

interface CuteCharacterProps {
  profile: CharacterProfile;
  wornItems: GowningItemId[];
  isMoving?: boolean;
  isRunning?: boolean;
  isAirShowering?: boolean;
  isIdleBob?: boolean;
  holdingFoup?: boolean;
  esdDischargeActive?: boolean;
  rotationY?: number;
  previewSpin?: boolean;
}

export const CuteCharacter: React.FC<CuteCharacterProps> = ({
  profile,
  wornItems,
  isMoving = false,
  isRunning = false,
  isAirShowering = false,
  isIdleBob = true,
  holdingFoup = false,
  esdDischargeActive = false,
  previewSpin = false,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const esdRingRef = useRef<THREE.Mesh>(null);
  const esdRing2Ref = useRef<THREE.Mesh>(null);

  // Champion-specific VFX refs
  const sputtyAtomsRef = useRef<THREE.Group>(null);
  const hepaWindRef = useRef<THREE.Group>(null);
  const groundBoltsRef = useRef<THREE.Group>(null);
  const dopanOrbRef = useRef<THREE.Group>(null);

  const animTimeRef = useRef(0);

  const champion = useMemo(() => {
    if (!profile.championId) return null;
    return CHAMPIONS.find((c) => c.id === profile.championId) ?? null;
  }, [profile.championId]);

  const championId: ChampionId | null = champion?.id ?? null;

  const skinOption = useMemo(
    () =>
      CHARACTER_OPTIONS.skinTones.find((s) => s.id === profile.skinToneId) ??
      CHARACTER_OPTIONS.skinTones[0],
    [profile.skinToneId]
  );

  const hairColor = useMemo(
    () =>
      CHARACTER_OPTIONS.hairColors.find((h) => h.id === profile.hairColorId)?.color ??
      CHARACTER_OPTIONS.hairColors[0].color,
    [profile.hairColorId]
  );

  const esdTexture = useMemo(() => createEsdSuitTexture(), []);
  const torsoGeo = useMemo(() => getContouredTorsoGeo(), []);
  const armSleeveGeo = useMemo(() => getContouredLimbGeo(0.072, 0.078, 0.064, 0.28), []);
  const legPantGeo = useMemo(() => getContouredLimbGeo(0.088, 0.082, 0.072, 0.31), []);
  const collarGeo = useMemo(() => getSculptedCollarGeo(), []);
  const curvedMaskGeo = useMemo(() => getCurvedMaskGeo(), []);
  const lumenBowTopGeo = useMemo(() => getBowLimbGeo(1, 1.0, 0.02), []);
  const lumenBowBotGeo = useMemo(() => getBowLimbGeo(-1, 1.0, 0.02), []);
  const argonBladeGeo = useMemo(() => getBeveledBladeGeo(0.38, 0.068, 0.012), []);
  const groundShieldGeo = useMemo(() => getHexShieldGeo(0.36, 0.46, 0.042), []);
  const badgeGeo = useMemo(() => getRoundedBoxGeo(0.075, 0.052, 0.014, 2, 0.006), []);

  const hasSlippers = wornItems.includes('slippers');
  const hasHairnet = wornItems.includes('hairnet');
  const hasMask = wornItems.includes('mask');
  const hasHood = wornItems.includes('hood');
  const hasSmock = wornItems.includes('smock');
  const hasBoots = wornItems.includes('boots');
  const hasGloves = wornItems.includes('gloves');

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    animTimeRef.current += dt;
    const t = animTimeRef.current;

    if (previewSpin && rootRef.current) {
      rootRef.current.rotation.y += dt * 0.68;
    }

    // Orbiting metallic atom spheres for Sputty
    if (sputtyAtomsRef.current) {
      sputtyAtomsRef.current.rotation.y = t * 1.45;
      sputtyAtomsRef.current.children.forEach((child, idx) => {
        child.position.y = 0.78 + Math.sin(t * 2.6 + idx * 1.4) * 0.22;
      });
    }

    // Swirling wind vortex bands for HEPA
    if (hepaWindRef.current) {
      hepaWindRef.current.rotation.y = t * 2.5;
      hepaWindRef.current.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(t * 2.2 + idx) * 0.22;
        child.position.y = 0.45 + idx * 0.36 + Math.sin(t * 3 + idx) * 0.05;
      });
    }

    // Ground lightning bolts shooting into conductive floor while moving (or preview)
    if (groundBoltsRef.current) {
      const boltsVisible = isMoving || previewSpin || esdDischargeActive;
      groundBoltsRef.current.visible = boltsVisible;
      if (boltsVisible) {
        const flicker = Math.floor(t * 14);
        groundBoltsRef.current.rotation.y = (flicker * 1.15) % (Math.PI * 2);
        groundBoltsRef.current.children.forEach((bolt, idx) => {
          const pulse = ((t * 4.5 + idx * 0.33) % 1);
          bolt.visible = pulse < 0.72 || previewSpin;
          bolt.scale.y = 0.75 + Math.sin(t * 22 + idx) * 0.25;
        });
      }
    }

    // Dopan ion staff tip spin
    if (dopanOrbRef.current) {
      dopanOrbRef.current.rotation.y = t * 2.8;
      dopanOrbRef.current.rotation.x = Math.sin(t * 1.9) * 0.35;
    }

    if (isAirShowering) {
      if (rootRef.current) {
        rootRef.current.rotation.y += dt * 1.45;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.z = THREE.MathUtils.damp(
          leftArmRef.current.rotation.z,
          2.1,
          8,
          dt
        );
        rightArmRef.current.rotation.z = THREE.MathUtils.damp(
          rightArmRef.current.rotation.z,
          -2.1,
          8,
          dt
        );
        leftArmRef.current.rotation.x = THREE.MathUtils.damp(
          leftArmRef.current.rotation.x,
          0,
          8,
          dt
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.damp(
          rightArmRef.current.rotation.x,
          0,
          8,
          dt
        );
      }
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = THREE.MathUtils.damp(
          leftLegRef.current.rotation.x,
          0,
          10,
          dt
        );
        rightLegRef.current.rotation.x = THREE.MathUtils.damp(
          rightLegRef.current.rotation.x,
          0,
          10,
          dt
        );
      }
      if (bodyGroupRef.current) {
        bodyGroupRef.current.position.y = Math.sin(t * 14) * 0.012;
      }
      return;
    } else if (rootRef.current && !previewSpin) {
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        0,
        10,
        dt
      );
    }

    // Subtle ESD grounding pulse when walking on conductive cleanroom floor
    if (esdRingRef.current && esdRing2Ref.current) {
      if (esdDischargeActive && isMoving) {
        const p1 = (t * 2.2) % 1;
        const p2 = (t * 2.2 + 0.5) % 1;
        esdRingRef.current.visible = true;
        esdRing2Ref.current.visible = true;
        esdRingRef.current.scale.setScalar(0.4 + p1 * 1.15);
        (esdRingRef.current.material as THREE.MeshStandardMaterial).opacity = (1 - p1) * 0.65;
        esdRing2Ref.current.scale.setScalar(0.4 + p2 * 1.15);
        (esdRing2Ref.current.material as THREE.MeshStandardMaterial).opacity = (1 - p2) * 0.65;
      } else {
        esdRingRef.current.visible = false;
        esdRing2Ref.current.visible = false;
      }
    }

    if (isMoving) {
      const walkSpeed = isRunning ? 17.5 : 10.5;
      const swing = Math.sin(t * walkSpeed) * (isRunning ? 0.88 : 0.65);
      const bounce = Math.abs(Math.sin(t * walkSpeed)) * (isRunning ? 0.065 : 0.045);

      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = -swing;
      }
      if (leftArmRef.current && rightArmRef.current) {
        if (holdingFoup) {
          leftArmRef.current.rotation.x = THREE.MathUtils.damp(
            leftArmRef.current.rotation.x,
            -0.85,
            10,
            dt
          );
          rightArmRef.current.rotation.x = THREE.MathUtils.damp(
            rightArmRef.current.rotation.x,
            -0.85,
            10,
            dt
          );
          leftArmRef.current.rotation.z = THREE.MathUtils.damp(
            leftArmRef.current.rotation.z,
            -0.15,
            10,
            dt
          );
          rightArmRef.current.rotation.z = THREE.MathUtils.damp(
            rightArmRef.current.rotation.z,
            0.15,
            10,
            dt
          );
        } else {
          leftArmRef.current.rotation.x = -swing * 0.85;
          rightArmRef.current.rotation.x = swing * 0.85;
          leftArmRef.current.rotation.z = THREE.MathUtils.damp(
            leftArmRef.current.rotation.z,
            0.14,
            10,
            dt
          );
          rightArmRef.current.rotation.z = THREE.MathUtils.damp(
            rightArmRef.current.rotation.z,
            -0.14,
            10,
            dt
          );
        }
      }
      if (bodyGroupRef.current) {
        bodyGroupRef.current.position.y = bounce;
      }
      if (headGroupRef.current) {
        headGroupRef.current.rotation.z = Math.sin(t * walkSpeed) * 0.035;
      }
    } else {
      const idleBreath = isIdleBob ? Math.sin(t * 2.4) * 0.014 : 0;
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = THREE.MathUtils.damp(
          leftLegRef.current.rotation.x,
          0,
          10,
          dt
        );
        rightLegRef.current.rotation.x = THREE.MathUtils.damp(
          rightLegRef.current.rotation.x,
          0,
          10,
          dt
        );
      }
      if (leftArmRef.current && rightArmRef.current) {
        if (holdingFoup) {
          leftArmRef.current.rotation.x = THREE.MathUtils.damp(
            leftArmRef.current.rotation.x,
            -0.85,
            10,
            dt
          );
          rightArmRef.current.rotation.x = THREE.MathUtils.damp(
            rightArmRef.current.rotation.x,
            -0.85,
            10,
            dt
          );
          leftArmRef.current.rotation.z = THREE.MathUtils.damp(
            leftArmRef.current.rotation.z,
            -0.15,
            10,
            dt
          );
          rightArmRef.current.rotation.z = THREE.MathUtils.damp(
            rightArmRef.current.rotation.z,
            0.15,
            10,
            dt
          );
        } else {
          leftArmRef.current.rotation.x = THREE.MathUtils.damp(
            leftArmRef.current.rotation.x,
            0,
            10,
            dt
          );
          rightArmRef.current.rotation.x = THREE.MathUtils.damp(
            rightArmRef.current.rotation.x,
            0,
            10,
            dt
          );
          leftArmRef.current.rotation.z = THREE.MathUtils.damp(
            leftArmRef.current.rotation.z,
            0.12 + Math.sin(t * 2.4) * 0.03,
            10,
            dt
          );
          rightArmRef.current.rotation.z = THREE.MathUtils.damp(
            rightArmRef.current.rotation.z,
            -0.12 - Math.sin(t * 2.4) * 0.03,
            10,
            dt
          );
        }
      }
      if (bodyGroupRef.current) {
        bodyGroupRef.current.position.y = idleBreath;
      }
      if (headGroupRef.current) {
        headGroupRef.current.rotation.z = THREE.MathUtils.damp(
          headGroupRef.current.rotation.z,
          0,
          10,
          dt
        );
      }
    }
  });

  // Champion-styled Cleanroom Suit Colors (NPCs fall back cleanly to classic white/blue)
  const isHepaSpirit = championId === 'hepa';
  const isGroundTank = championId === 'ground';
  const bodyScale: [number, number, number] = isGroundTank ? [1.24, 1.07, 1.22] : [1, 1, 1];

  const customSuit = getSuitColorPreset(profile.customSuitColorId);

  const suitAccent = customSuit
    ? customSuit.stripeColor
    : champion
      ? champion.colors.stripe
      : '#60A5FA';
  const suitBaseColor = customSuit
    ? customSuit.baseColor
    : champion
      ? championId === 'argon'
        ? '#334155'
        : championId === 'sputty'
          ? '#BAE6FD'
          : championId === 'dopan'
            ? '#FDBA74'
            : championId === 'hepa'
              ? '#ECFEFF'
              : championId === 'ground'
                ? '#FEF3C7'
                : '#F5F3FF'
      : '#FFFFFF';

  const torsoColor = hasSmock
    ? suitBaseColor
    : customSuit
      ? customSuit.baseColor
      : champion
        ? champion.colors.primary
        : '#93C5FD';
  const pantsColor = hasSmock ? suitBaseColor : '#475569';
  const sleeveColor = hasSmock
    ? suitBaseColor
    : customSuit
      ? customSuit.baseColor
      : champion
        ? champion.colors.primary
        : '#93C5FD';
  const hoodColor = customSuit
    ? customSuit.baseColor
    : championId === 'argon'
      ? '#1E293B'
      : championId === 'hepa'
        ? '#ECFEFF'
        : suitBaseColor;
  const gloveColor = customSuit
    ? customSuit.accentColor
    : champion
      ? champion.colors.accent
      : '#C7D2FE';
  const gloveCuffColor = customSuit
    ? customSuit.stripeColor
    : champion
      ? champion.colors.stripe
      : '#A5B4FC';

  const suitOpacity = isHepaSpirit ? 0.72 : 1;

  return (
    <group ref={rootRef}>
      <group ref={bodyGroupRef} scale={bodyScale}>
        {/* Sculpted Contoured Torso (Smooth Curved Bunny-Suit Silhouette) */}
        <mesh geometry={torsoGeo} position={[0, 0.72, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color={torsoColor}
            map={hasSmock ? esdTexture : null}
            roughness={isHepaSpirit ? 0.25 : hasSmock ? 0.46 : 0.7}
            metalness={0.05}
            transparent={isHepaSpirit}
            opacity={suitOpacity}
            emissive={isHepaSpirit ? '#67E8F9' : '#000000'}
            emissiveIntensity={isHepaSpirit ? 0.28 : 0}
          />
        </mesh>

        {/* Soft Sculpted Suit Fabric Folds at Chest & Waist */}
        {hasSmock && (
          <group>
            <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.188, 0.016, 8, 22]} />
              <meshStandardMaterial
                color={suitBaseColor}
                roughness={0.55}
                transparent={isHepaSpirit}
                opacity={suitOpacity}
              />
            </mesh>
            <mesh position={[0, 0.63, 0.01]} rotation={[Math.PI / 2 + 0.08, 0, 0]}>
              <torusGeometry args={[0.175, 0.011, 6, 20]} />
              <meshStandardMaterial
                color={suitBaseColor}
                roughness={0.55}
                transparent={isHepaSpirit}
                opacity={suitOpacity}
              />
            </mesh>
          </group>
        )}

        {/* HEPA Inner Glowing Spirit Core */}
        {isHepaSpirit && (
          <mesh position={[0, 0.74, 0]}>
            <sphereGeometry args={[0.13, 14, 14]} />
            <meshStandardMaterial
              color="#67E8F9"
              emissive="#38BDF8"
              emissiveIntensity={1.2}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.55}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Champion Conductive Cleanroom Stripes & Waist Belt */}
        <group>
          {/* Left & Right Curved Conductive Shoulder-to-Hip Stripes */}
          <mesh position={[-0.135, 0.73, 0.125]} rotation={[0.06, -0.42, 0.06]}>
            <capsuleGeometry args={[0.016, 0.38, 4, 8]} />
            <meshStandardMaterial
              color={suitAccent}
              emissive={championId === 'lumen' ? '#9333EA' : '#000000'}
              emissiveIntensity={championId === 'lumen' ? 0.45 : 0}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[0.135, 0.73, 0.125]} rotation={[0.06, 0.42, -0.06]}>
            <capsuleGeometry args={[0.016, 0.38, 4, 8]} />
            <meshStandardMaterial
              color={suitAccent}
              emissive={championId === 'lumen' ? '#9333EA' : '#000000'}
              emissiveIntensity={championId === 'lumen' ? 0.45 : 0}
              roughness={0.32}
            />
          </mesh>
          {championId && (
            <mesh position={[0, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.194, 0.02, 8, 22]} />
              <meshStandardMaterial color={suitAccent} roughness={0.32} metalness={0.3} />
            </mesh>
          )}
        </group>

        {/* Cleanroom High-Neck Collar, Vertical Front Zipper Line + Zipper Pull + ID Badge */}
        {hasSmock ? (
          <group>
            <mesh geometry={collarGeo} position={[0, 1.0, 0]} castShadow>
              <meshStandardMaterial
                color={suitBaseColor}
                map={esdTexture}
                roughness={0.45}
                transparent={isHepaSpirit}
                opacity={suitOpacity}
              />
            </mesh>
            {/* Front Zipper Seam Track */}
            <mesh position={[0, 0.73, 0.172]} rotation={[0.04, 0, 0]} castShadow>
              <capsuleGeometry args={[0.011, 0.44, 4, 8]} />
              <meshStandardMaterial color={suitAccent} roughness={0.35} metalness={0.25} />
            </mesh>
            {/* Metallic Zipper Slider & Pull Tab */}
            <mesh position={[0, 0.94, 0.175]} castShadow>
              <boxGeometry args={[0.022, 0.032, 0.018]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.915, 0.184]} rotation={[0.18, 0, 0]}>
              <boxGeometry args={[0.012, 0.028, 0.008]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
            </mesh>
            {/* Cleanroom Chest ID Badge */}
            <mesh geometry={badgeGeo} position={[0.105, 0.82, 0.168]} rotation={[0, 0.35, 0]} castShadow>
              <meshStandardMaterial
                color={champion ? champion.colors.accent : '#38BDF8'}
                roughness={0.28}
                metalness={0.2}
              />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 0.94, 0.04]} rotation={[0.25, 0, 0]} castShadow>
            <torusGeometry args={[0.13, 0.032, 8, 18]} />
            <meshStandardMaterial color="#EFF6FF" roughness={0.75} />
          </mesh>
        )}

        {/* LUMEN Back Prop: Sculpted Recurve Bow of Light */}
        {championId === 'lumen' && (
          <group position={[0, 0.78, -0.22]} rotation={[0, 0, 0.38]}>
            <mesh geometry={lumenBowTopGeo}>
              <meshPhysicalMaterial
                color="#A855F7"
                emissive="#C084FC"
                emissiveIntensity={0.85}
                roughness={0.18}
                metalness={0.45}
                clearcoat={0.7}
              />
            </mesh>
            <mesh geometry={lumenBowBotGeo}>
              <meshPhysicalMaterial
                color="#A855F7"
                emissive="#C084FC"
                emissiveIntensity={0.85}
                roughness={0.18}
                metalness={0.45}
                clearcoat={0.7}
              />
            </mesh>
            {/* Center Chamfered Riser */}
            <mesh position={[0, 0, 0.01]}>
              <cylinderGeometry args={[0.022, 0.022, 0.14, 12]} />
              <meshStandardMaterial color="#1E1B4B" metalness={0.75} roughness={0.25} />
            </mesh>
            {/* Glowing Bowstring */}
            <mesh position={[0, 0, -0.05]}>
              <cylinderGeometry args={[0.006, 0.006, 0.88, 8]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.35}
                toneMapped={false}
                roughness={0.2}
              />
            </mesh>
          </group>
        )}

        {/* Head Group (2.5-head Chibi proportion) */}
        <group ref={headGroupRef} position={[0, 1.33, 0]}>
          {/* Head Sphere */}
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.33, 24, 24]} />
            <meshStandardMaterial
              color={isHepaSpirit ? '#E0F2FE' : skinOption.color}
              roughness={0.68}
              transparent={isHepaSpirit}
              opacity={isHepaSpirit ? 0.85 : 1}
            />
          </mesh>

          {/* Cute Ears */}
          {!hasHood && (
            <>
              <mesh position={[-0.31, -0.02, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <meshStandardMaterial color={skinOption.color} roughness={0.68} />
              </mesh>
              <mesh position={[0.31, -0.02, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <meshStandardMaterial color={skinOption.color} roughness={0.68} />
              </mesh>
            </>
          )}

          {/* Expressive Glossy Eyes (+Z is front of character) clearly visible through goggles & above mask */}
          <group position={[0, 0.04, 0.295]}>
            {[-0.105, 0.105].map((ex, eIdx) => (
              <group key={eIdx} position={[ex, 0, 0]}>
                {/* Subtle Eye Sclera */}
                <mesh scale={[1.05, 1.15, 0.6]}>
                  <sphereGeometry args={[0.048, 12, 12]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
                </mesh>
                {/* Colored Iris */}
                <mesh position={[0, 0, 0.018]} scale={[1, 1.1, 0.55]}>
                  <sphereGeometry args={[0.036, 12, 12]} />
                  <meshStandardMaterial
                    color={
                      isHepaSpirit
                        ? '#06B6D4'
                        : championId === 'lumen'
                          ? '#9333EA'
                          : championId === 'argon'
                            ? '#7C3AED'
                            : championId === 'dopan'
                              ? '#EA580C'
                              : '#1E293B'
                    }
                    emissive={isHepaSpirit ? '#67E8F9' : championId === 'lumen' ? '#A855F7' : '#000000'}
                    emissiveIntensity={isHepaSpirit ? 0.55 : championId === 'lumen' ? 0.35 : 0}
                    roughness={0.18}
                  />
                </mesh>
                {/* Pupil */}
                <mesh position={[0, 0, 0.028]} scale={[1, 1.05, 0.45]}>
                  <sphereGeometry args={[0.022, 10, 10]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.12} />
                </mesh>
                {/* Dual Catchlight Specular Dots */}
                <mesh position={[-0.01, 0.014, 0.038]}>
                  <sphereGeometry args={[0.01, 8, 8]} />
                  <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.5} />
                </mesh>
                <mesh position={[0.01, -0.01, 0.038]}>
                  <sphereGeometry args={[0.005, 6, 6]} />
                  <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.4} />
                </mesh>
              </group>
            ))}

            {/* Pastel Cheek Blush */}
            <mesh position={[-0.17, -0.055, -0.02]} scale={[1.2, 0.75, 0.5]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshStandardMaterial color={skinOption.blushColor} roughness={0.85} />
            </mesh>
            <mesh position={[0.17, -0.055, -0.02]} scale={[1.2, 0.75, 0.5]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshStandardMaterial color={skinOption.blushColor} roughness={0.85} />
            </mesh>
          </group>

          {/* LUMEN Translucent Tinted Goggles (고글 너머로 눈이 선명하게 보임) */}
          {championId === 'lumen' && (
            <group position={[0, 0.045, 0.32]}>
              <mesh position={[-0.105, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.072, 0.072, 0.018, 18]} />
                <meshPhysicalMaterial
                  color="#C4B5FD"
                  emissive="#A855F7"
                  emissiveIntensity={0.32}
                  transparent
                  opacity={0.38}
                  roughness={0.04}
                  ior={1.52}
                  clearcoat={1.0}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0.105, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.072, 0.072, 0.018, 18]} />
                <meshPhysicalMaterial
                  color="#C4B5FD"
                  emissive="#A855F7"
                  emissiveIntensity={0.32}
                  transparent
                  opacity={0.38}
                  roughness={0.04}
                  ior={1.52}
                  clearcoat={1.0}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[-0.105, 0, 0.022]}>
                <torusGeometry args={[0.074, 0.013, 8, 20]} />
                <meshStandardMaterial color="#1E1B4B" roughness={0.25} metalness={0.75} />
              </mesh>
              <mesh position={[0.105, 0, 0.022]}>
                <torusGeometry args={[0.074, 0.013, 8, 20]} />
                <meshStandardMaterial color="#1E1B4B" roughness={0.25} metalness={0.75} />
              </mesh>
              <mesh position={[0, 0.005, 0.022]}>
                <boxGeometry args={[0.085, 0.02, 0.02]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.28} metalness={0.7} />
              </mesh>
              <mesh position={[0, 0, -0.31]}>
                <torusGeometry args={[0.35, 0.015, 6, 24]} />
                <meshStandardMaterial color="#4C1D95" roughness={0.5} />
              </mesh>
            </group>
          )}

          {/* Cleanroom Safety Goggles / Visor when Hood is worn (non-Lumen) — Eyes clearly visible behind glass */}
          {hasHood && championId !== 'lumen' && (
            <group position={[0, 0.045, 0.33]}>
              <mesh rotation={[0, 0, Math.PI / 2]} scale={[0.42, 1, 0.32]}>
                <cylinderGeometry args={[0.19, 0.19, 0.32, 18, 1, true, -Math.PI * 0.35, Math.PI * 0.7]} />
                <meshPhysicalMaterial
                  color="#E0F2FE"
                  transparent
                  opacity={0.24}
                  roughness={0.05}
                  ior={1.5}
                  clearcoat={1.0}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 0.068, 0.005]}>
                <boxGeometry args={[0.29, 0.012, 0.018]} />
                <meshStandardMaterial color={suitAccent} roughness={0.35} metalness={0.4} />
              </mesh>
            </group>
          )}

          {/* Smile (Hidden when wearing mask) */}
          {!hasMask && (
            <mesh position={[0, -0.075, 0.312]} rotation={[0.1, 0, Math.PI]}>
              <torusGeometry args={[0.042, 0.01, 8, 14, Math.PI]} />
              <meshStandardMaterial color="#9F4A4A" roughness={0.5} />
            </mesh>
          )}

          {/* Hair (Hidden cleanly inside Hairnet or Hood) */}
          {!hasHairnet && !hasHood && (
            <group>
              <mesh position={[0, 0.07, -0.03]} castShadow>
                <sphereGeometry args={[0.345, 22, 22, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                <meshStandardMaterial color={hairColor} roughness={0.8} />
              </mesh>
              <mesh position={[-0.12, 0.21, 0.24]} rotation={[0.25, 0, 0.15]} castShadow>
                <sphereGeometry args={[0.11, 12, 12]} />
                <meshStandardMaterial color={hairColor} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.23, 0.25]} rotation={[0.2, 0, 0]} castShadow>
                <sphereGeometry args={[0.115, 12, 12]} />
                <meshStandardMaterial color={hairColor} roughness={0.8} />
              </mesh>
              <mesh position={[0.12, 0.21, 0.24]} rotation={[0.25, 0, -0.15]} castShadow>
                <sphereGeometry args={[0.11, 12, 12]} />
                <meshStandardMaterial color={hairColor} roughness={0.8} />
              </mesh>

              {profile.hairStyle === 'short' && (
                <mesh position={[0, 0.04, -0.18]} castShadow>
                  <sphereGeometry args={[0.25, 16, 16]} />
                  <meshStandardMaterial color={hairColor} roughness={0.8} />
                </mesh>
              )}

              {profile.hairStyle === 'long' && (
                <group>
                  <mesh position={[0, -0.12, -0.18]} castShadow>
                    <capsuleGeometry args={[0.24, 0.34, 8, 16]} />
                    <meshStandardMaterial color={hairColor} roughness={0.8} />
                  </mesh>
                  <mesh position={[-0.25, -0.09, -0.04]} castShadow>
                    <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
                    <meshStandardMaterial color={hairColor} roughness={0.8} />
                  </mesh>
                  <mesh position={[0.25, -0.09, -0.04]} castShadow>
                    <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
                    <meshStandardMaterial color={hairColor} roughness={0.8} />
                  </mesh>
                </group>
              )}

              {profile.hairStyle === 'tied' && (
                <group>
                  <mesh position={[0, 0.02, -0.18]} castShadow>
                    <sphereGeometry args={[0.24, 14, 14]} />
                    <meshStandardMaterial color={hairColor} roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.14, -0.37]} castShadow>
                    <sphereGeometry args={[0.13, 14, 14]} />
                    <meshStandardMaterial color={hairColor} roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.12, -0.3]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.075, 0.022, 8, 16]} />
                    <meshStandardMaterial color="#F472B6" roughness={0.45} />
                  </mesh>
                </group>
              )}
            </group>
          )}

          {/* Step 2: Hairnet */}
          {hasHairnet && !hasHood && (
            <group>
              <mesh position={[0, 0.06, -0.02]} castShadow>
                <sphereGeometry args={[0.365, 22, 22]} />
                <meshStandardMaterial color="#BAE6FD" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.16, 0.03]} rotation={[1.25, 0, 0]}>
                <torusGeometry args={[0.31, 0.032, 8, 22]} />
                <meshStandardMaterial color="#7DD3FC" roughness={0.65} />
              </mesh>
            </group>
          )}

          {/* Step 3: Sculpted Curved Cleanroom Mask */}
          {hasMask && (
            <group position={[0, -0.095, 0.285]}>
              <mesh geometry={curvedMaskGeo} castShadow>
                <meshStandardMaterial
                  color={championId === 'argon' ? '#1E293B' : '#F8FAFC'}
                  roughness={0.62}
                  transparent={isHepaSpirit}
                  opacity={suitOpacity}
                />
              </mesh>
              {/* Pleated Mask Crease Rib & Nose Clip */}
              <mesh position={[0, 0.056, 0.062]}>
                <capsuleGeometry args={[0.009, 0.12, 4, 8]} />
                <meshStandardMaterial color={suitAccent} roughness={0.35} />
              </mesh>
              <mesh position={[-0.14, 0.02, -0.1]} rotation={[0, 0.3, 0]}>
                <capsuleGeometry args={[0.008, 0.18, 4, 6]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.7} />
              </mesh>
              <mesh position={[0.14, 0.02, -0.1]} rotation={[0, -0.3, 0]}>
                <capsuleGeometry args={[0.008, 0.18, 4, 6]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.7} />
              </mesh>
            </group>
          )}

          {/* Step 4: Cleanroom Hood (Argon gets iconic dark assassin hood; others champion-tinted hood) */}
          {(hasHood || championId === 'argon') && (
            <group>
              <mesh position={[0, 0.02, -0.03]} castShadow>
                <sphereGeometry args={[0.382, 24, 24]} />
                <meshStandardMaterial
                  color={hoodColor}
                  map={championId === 'argon' ? null : esdTexture}
                  roughness={championId === 'argon' ? 0.55 : 0.45}
                  transparent={isHepaSpirit}
                  opacity={suitOpacity}
                />
              </mesh>
              <mesh position={[0, 0.0, 0.24]}>
                <torusGeometry args={[0.225, 0.042, 10, 22]} />
                <meshStandardMaterial
                  color={championId === 'argon' ? '#9333EA' : suitAccent}
                  roughness={0.45}
                  transparent={isHepaSpirit}
                  opacity={suitOpacity}
                />
              </mesh>
              <mesh position={[0, -0.26, -0.02]} castShadow>
                <cylinderGeometry args={[0.22, 0.25, 0.22, 20]} />
                <meshStandardMaterial
                  color={hoodColor}
                  map={championId === 'argon' ? null : esdTexture}
                  roughness={0.45}
                  transparent={isHepaSpirit}
                  opacity={suitOpacity}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.26, 0.88, 0]}>
          <mesh geometry={armSleeveGeo} position={[0, -0.14, 0]} castShadow>
            <meshStandardMaterial
              color={sleeveColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.72}
              transparent={isHepaSpirit}
              opacity={suitOpacity}
            />
          </mesh>
          {/* Sleeve Wrist Fold */}
          {hasSmock && (
            <mesh position={[0, -0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.068, 0.011, 6, 14]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.55} />
            </mesh>
          )}
          {hasGloves ? (
            <group position={[0, -0.27, 0]}>
              <mesh position={[0, 0.06, 0]} castShadow>
                <cylinderGeometry args={[0.078, 0.072, 0.1, 14]} />
                <meshStandardMaterial color={gloveCuffColor} roughness={0.38} />
              </mesh>
              <mesh position={[0, -0.02, 0]} castShadow>
                <sphereGeometry args={[0.065, 12, 12]} />
                <meshStandardMaterial color={gloveColor} roughness={0.38} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, -0.29, 0]} castShadow>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color={skinOption.color} roughness={0.68} />
            </mesh>
          )}

          {/* ARGON Left Hand Prop: Beveled Violet Plasma Dagger */}
          {championId === 'argon' && !holdingFoup && (
            <group position={[0, -0.32, 0.12]} rotation={[Math.PI / 2.2, 0, 0]}>
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[0.022, 0.022, 0.11, 10]} />
                <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.25} />
              </mesh>
              <mesh geometry={argonBladeGeo} position={[0, 0.01, 0]}>
                <meshPhysicalMaterial
                  color="#E879F9"
                  emissive="#A855F7"
                  emissiveIntensity={1.25}
                  roughness={0.14}
                  clearcoat={0.8}
                  toneMapped={false}
                />
              </mesh>
            </group>
          )}

          {/* GROUND Left Arm Prop: Beveled Hexagonal-Kite Copper Grounding Shield */}
          {championId === 'ground' && (
            <group position={[-0.12, -0.2, 0.12]} rotation={[0, -Math.PI / 2 - 0.45, 0]}>
              <mesh geometry={groundShieldGeo} castShadow>
                <meshPhysicalMaterial
                  color="#D97706"
                  metalness={0.78}
                  roughness={0.24}
                  clearcoat={0.4}
                />
              </mesh>
              <mesh position={[0, 0.03, 0.03]}>
                <boxGeometry args={[0.024, 0.14, 0.014]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={1.35}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[0, -0.04, 0.03]}>
                <boxGeometry args={[0.15, 0.024, 0.014]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={1.35}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[0, -0.08, 0.03]}>
                <boxGeometry args={[0.095, 0.02, 0.014]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={1.35}
                  toneMapped={false}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.26, 0.88, 0]}>
          <mesh geometry={armSleeveGeo} position={[0, -0.14, 0]} castShadow>
            <meshStandardMaterial
              color={sleeveColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.72}
              transparent={isHepaSpirit}
              opacity={suitOpacity}
            />
          </mesh>
          {hasSmock && (
            <mesh position={[0, -0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.068, 0.011, 6, 14]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.55} />
            </mesh>
          )}
          {hasGloves ? (
            <group position={[0, -0.27, 0]}>
              <mesh position={[0, 0.06, 0]} castShadow>
                <cylinderGeometry args={[0.078, 0.072, 0.1, 14]} />
                <meshStandardMaterial color={gloveCuffColor} roughness={0.38} />
              </mesh>
              <mesh position={[0, -0.02, 0]} castShadow>
                <sphereGeometry args={[0.065, 12, 12]} />
                <meshStandardMaterial color={gloveColor} roughness={0.38} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, -0.29, 0]} castShadow>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshStandardMaterial color={skinOption.color} roughness={0.68} />
            </mesh>
          )}

          {/* ARGON Right Hand Prop: Beveled Violet Plasma Dagger */}
          {championId === 'argon' && !holdingFoup && (
            <group position={[0, -0.32, 0.12]} rotation={[Math.PI / 2.2, 0, 0]}>
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[0.022, 0.022, 0.11, 10]} />
                <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.25} />
              </mesh>
              <mesh geometry={argonBladeGeo} position={[0, 0.01, 0]}>
                <meshPhysicalMaterial
                  color="#E879F9"
                  emissive="#A855F7"
                  emissiveIntensity={1.25}
                  roughness={0.14}
                  clearcoat={0.8}
                  toneMapped={false}
                />
              </mesh>
            </group>
          )}

          {/* DOPAN Right Hand Prop: Sculpted Ion Accelerator Staff */}
          {championId === 'dopan' && !holdingFoup && (
            <group position={[0.04, -0.18, 0.18]} rotation={[0.35, 0, -0.08]}>
              <mesh position={[0, 0.15, 0]} castShadow>
                <cylinderGeometry args={[0.022, 0.018, 1.08, 12]} />
                <meshStandardMaterial color="#7C2D12" metalness={0.62} roughness={0.3} />
              </mesh>
              {[0.52, 0.59, 0.66].map((fy, i) => (
                <mesh key={i} position={[0, fy, 0]}>
                  <cylinderGeometry args={[0.048, 0.048, 0.018, 12]} />
                  <meshStandardMaterial color="#F59E0B" metalness={0.75} roughness={0.22} />
                </mesh>
              ))}
              <group ref={dopanOrbRef} position={[0, 0.8, 0]}>
                <mesh>
                  <sphereGeometry args={[0.092, 16, 16]} />
                  <meshStandardMaterial
                    color="#FB923C"
                    emissive="#F97316"
                    emissiveIntensity={1.2}
                    roughness={0.15}
                  />
                </mesh>
                <mesh rotation={[Math.PI / 3, 0.4, 0]}>
                  <torusGeometry args={[0.14, 0.014, 8, 22]} />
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
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.105, 0.44, 0]}>
          <mesh geometry={legPantGeo} position={[0, -0.16, 0]} castShadow>
            <meshStandardMaterial
              color={pantsColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.75}
              transparent={isHepaSpirit}
              opacity={suitOpacity}
            />
          </mesh>
          {hasSmock && (
            <mesh position={[0, -0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.082, 0.01, 6, 14]} />
              <meshStandardMaterial color={pantsColor} roughness={0.55} />
            </mesh>
          )}
          {hasBoots ? (
            <group position={[0, -0.35, 0.02]}>
              <mesh position={[0, 0.12, -0.02]} castShadow>
                <cylinderGeometry args={[0.095, 0.088, 0.21, 14]} />
                <meshStandardMaterial
                  color={suitBaseColor}
                  roughness={0.42}
                  transparent={isHepaSpirit}
                  opacity={suitOpacity}
                />
              </mesh>
              <mesh position={[0, 0.2, -0.02]}>
                <cylinderGeometry args={[0.098, 0.098, 0.035, 14]} />
                <meshStandardMaterial color={suitAccent} roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.02, 0.03]} scale={[1, 0.75, 1.35]} castShadow>
                <sphereGeometry args={[0.092, 12, 12]} />
                <meshStandardMaterial
                  color={champion ? champion.colors.secondary : '#E0F2FE'}
                  roughness={0.45}
                />
              </mesh>
            </group>
          ) : hasSlippers ? (
            <group position={[0, -0.37, 0.03]}>
              <mesh scale={[1, 0.65, 1.38]} castShadow>
                <sphereGeometry args={[0.084, 12, 12]} />
                <meshStandardMaterial color="#A7F3D0" roughness={0.55} />
              </mesh>
            </group>
          ) : (
            <group position={[0, -0.37, 0.03]}>
              <mesh scale={[1, 0.72, 1.42]} castShadow>
                <sphereGeometry args={[0.086, 12, 12]} />
                <meshStandardMaterial color="#FB923C" roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.035, 0]} scale={[1.05, 0.3, 1.45]}>
                <sphereGeometry args={[0.086, 12, 12]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
              </mesh>
            </group>
          )}
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.105, 0.44, 0]}>
          <mesh geometry={legPantGeo} position={[0, -0.16, 0]} castShadow>
            <meshStandardMaterial
              color={pantsColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.75}
              transparent={isHepaSpirit}
              opacity={suitOpacity}
            />
          </mesh>
          {hasSmock && (
            <mesh position={[0, -0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.082, 0.01, 6, 14]} />
              <meshStandardMaterial color={pantsColor} roughness={0.55} />
            </mesh>
          )}
          {hasBoots ? (
            <group position={[0, -0.35, 0.02]}>
              <mesh position={[0, 0.12, -0.02]} castShadow>
                <cylinderGeometry args={[0.095, 0.088, 0.21, 14]} />
                <meshStandardMaterial
                  color={suitBaseColor}
                  roughness={0.42}
                  transparent={isHepaSpirit}
                  opacity={suitOpacity}
                />
              </mesh>
              <mesh position={[0, 0.2, -0.02]}>
                <cylinderGeometry args={[0.098, 0.098, 0.035, 14]} />
                <meshStandardMaterial color={suitAccent} roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.02, 0.03]} scale={[1, 0.75, 1.35]} castShadow>
                <sphereGeometry args={[0.092, 12, 12]} />
                <meshStandardMaterial
                  color={champion ? champion.colors.secondary : '#E0F2FE'}
                  roughness={0.45}
                />
              </mesh>
            </group>
          ) : hasSlippers ? (
            <group position={[0, -0.37, 0.03]}>
              <mesh scale={[1, 0.65, 1.38]} castShadow>
                <sphereGeometry args={[0.084, 12, 12]} />
                <meshStandardMaterial color="#A7F3D0" roughness={0.55} />
              </mesh>
            </group>
          ) : (
            <group position={[0, -0.37, 0.03]}>
              <mesh scale={[1, 0.72, 1.42]} castShadow>
                <sphereGeometry args={[0.086, 12, 12]} />
                <meshStandardMaterial color="#FB923C" roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.035, 0]} scale={[1.05, 0.3, 1.45]}>
                <sphereGeometry args={[0.086, 12, 12]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
              </mesh>
            </group>
          )}
        </group>

        {/* Held Rounded 25-Wafer FOUP Carrier */}
        {holdingFoup && (
          <group position={[0, 0.72, 0.38]}>
            <RoundedFoupPod scale={0.94} />
          </group>
        )}
      </group>

      {/* SPUTTY VFX: Orbiting Metallic Atom Spheres (주위를 맴도는 작은 금속 원자 구슬들) */}
      {championId === 'sputty' && (
        <group ref={sputtyAtomsRef}>
          {[0, 1, 2, 3, 4].map((idx) => {
            const angle = (idx / 5) * Math.PI * 2;
            const rad = 0.62;
            const atomColors = ['#E2E8F0', '#FBBF24', '#38BDF8', '#CBD5E1', '#F59E0B'];
            return (
              <mesh
                key={idx}
                position={[Math.cos(angle) * rad, 0.85, Math.sin(angle) * rad]}
                castShadow
              >
                <sphereGeometry args={[0.068, 12, 12]} />
                <meshStandardMaterial
                  color={atomColors[idx]}
                  metalness={0.85}
                  roughness={0.18}
                  emissive={idx % 2 === 1 ? '#F59E0B' : '#38BDF8'}
                  emissiveIntensity={0.28}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* HEPA VFX: Swirling Wind Ribbons around Body (몸 주변에 바람이 돈다) */}
      {championId === 'hepa' && (
        <group ref={hepaWindRef}>
          {[0.45, 0.85, 1.25].map((yPos, idx) => (
            <group key={idx} position={[0, yPos, 0]} rotation={[0.28, idx * 1.1, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.52 + idx * 0.04, 0.016, 6, 28, Math.PI * 1.45]} />
                <meshStandardMaterial
                  color="#67E8F9"
                  emissive="#38BDF8"
                  emissiveIntensity={0.9}
                  roughness={0.25}
                  transparent
                  opacity={0.62}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* GROUND VFX: Lightning Bolts Discharging into Floor (걸을 때마다 바닥으로 번개 방전) */}
      {championId === 'ground' && (
        <group ref={groundBoltsRef} visible={false}>
          {[0, 1, 2].map((idx) => {
            const angle = (idx / 3) * Math.PI * 2;
            const r = 0.42;
            const bx = Math.cos(angle) * r;
            const bz = Math.sin(angle) * r;
            return (
              <group key={idx} position={[bx, 0.02, bz]}>
                <mesh position={[0, 0.24, 0]} rotation={[0.18, angle, 0.24]}>
                  <boxGeometry args={[0.024, 0.28, 0.024]} />
                  <meshStandardMaterial
                    color="#FDE047"
                    emissive="#FDE047"
                    emissiveIntensity={1.45}
                    toneMapped={false}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0.04, 0.09, 0]} rotation={[-0.22, angle, -0.3]}>
                  <boxGeometry args={[0.022, 0.22, 0.022]} />
                  <meshStandardMaterial
                    color="#38BDF8"
                    emissive="#38BDF8"
                    emissiveIntensity={1.45}
                    toneMapped={false}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0.05, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.04, 0.09, 12]} />
                  <meshStandardMaterial
                    color="#FDE047"
                    emissive="#FACC15"
                    emissiveIntensity={1.3}
                    toneMapped={false}
                    roughness={0.2}
                    transparent
                    opacity={0.85}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* ESD Static Grounding Discharge Rings at Feet (정전기 바닥 방전 효과) */}
      <mesh
        ref={esdRingRef}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.22, 0.3, 24]} />
        <meshStandardMaterial
          color={champion ? champion.colors.accent : '#38BDF8'}
          emissive={champion ? champion.colors.accent : '#38BDF8'}
          emissiveIntensity={0.95}
          roughness={0.25}
          transparent
          opacity={0.5}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      <mesh
        ref={esdRing2Ref}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.15, 0.21, 24]} />
        <meshStandardMaterial
          color={champion ? champion.colors.primary : '#A5B4FC'}
          emissive={champion ? champion.colors.primary : '#A5B4FC'}
          emissiveIntensity={0.95}
          roughness={0.25}
          transparent
          opacity={0.5}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
};

