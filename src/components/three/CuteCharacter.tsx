import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CHARACTER_OPTIONS,
  CharacterProfile,
  GowningItemId,
} from '../../data/processSteps';
import { createEsdSuitTexture } from '../../three/proceduralTextures';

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

  const animTimeRef = useRef(0);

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
      rootRef.current.rotation.y = Math.sin(t * 0.7) * 0.45;
    }

    if (isAirShowering) {
      // Raise both arms and rotate slowly inside the air shower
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
      // Smoothly reset local spin when leaving air shower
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
        (esdRingRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - p1) * 0.65;
        esdRing2Ref.current.scale.setScalar(0.4 + p2 * 1.15);
        (esdRing2Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - p2) * 0.65;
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

  // Colors for casual clothes vs cleanroom gear
  const torsoColor = hasSmock ? '#FFFFFF' : '#93C5FD';
  const pantsColor = hasSmock ? '#FFFFFF' : '#475569';
  const sleeveColor = hasSmock ? '#FFFFFF' : '#93C5FD';

  return (
    <group ref={rootRef}>
      <group ref={bodyGroupRef}>
        {/* Torso (Primary Silhouette) */}
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.22, 0.3, 10, 18]} />
          <meshStandardMaterial
            color={torsoColor}
            map={hasSmock ? esdTexture : null}
            roughness={hasSmock ? 0.45 : 0.72}
            metalness={0.04}
          />
        </mesh>

        {/* Casual Shirt Collar or Cleanroom High-Neck Collar Seal */}
        {hasSmock ? (
          <group>
            {/* High neck collar (목 여밈) */}
            <mesh position={[0, 0.99, 0]} castShadow>
              <cylinderGeometry args={[0.145, 0.165, 0.13, 18]} />
              <meshStandardMaterial
                color="#FFFFFF"
                map={esdTexture}
                roughness={0.45}
              />
            </mesh>
            {/* Front zipper & snap placket */}
            <mesh position={[0, 0.74, 0.215]} castShadow>
              <boxGeometry args={[0.045, 0.46, 0.02]} />
              <meshStandardMaterial color="#60A5FA" roughness={0.35} />
            </mesh>
            {/* Cleanroom Chest ID Badge */}
            <mesh position={[0.1, 0.82, 0.21]} castShadow>
              <boxGeometry args={[0.09, 0.06, 0.018]} />
              <meshStandardMaterial color="#38BDF8" roughness={0.3} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 0.94, 0.04]} rotation={[0.25, 0, 0]} castShadow>
            <torusGeometry args={[0.13, 0.032, 8, 18]} />
            <meshStandardMaterial color="#EFF6FF" roughness={0.75} />
          </mesh>
        )}

        {/* Head Group (2.5-head Chibi proportion) */}
        <group ref={headGroupRef} position={[0, 1.33, 0]}>
          {/* Head Sphere */}
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.33, 24, 24]} />
            <meshStandardMaterial color={skinOption.color} roughness={0.68} />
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

          {/* Expressive Eyes (+Z is front of character) */}
          <group position={[0, 0.03, 0.3]}>
            {/* Left Eye */}
            <mesh position={[-0.105, 0, 0]}>
              <sphereGeometry args={[0.038, 12, 12]} />
              <meshStandardMaterial color="#1E293B" roughness={0.2} />
            </mesh>
            <mesh position={[-0.095, 0.014, 0.032]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>

            {/* Right Eye */}
            <mesh position={[0.105, 0, 0]}>
              <sphereGeometry args={[0.038, 12, 12]} />
              <meshStandardMaterial color="#1E293B" roughness={0.2} />
            </mesh>
            <mesh position={[0.115, 0.014, 0.032]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>

            {/* Pastel Cheek Blush */}
            <mesh position={[-0.17, -0.055, -0.025]} scale={[1.2, 0.75, 0.5]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshStandardMaterial color={skinOption.blushColor} roughness={0.85} />
            </mesh>
            <mesh position={[0.17, -0.055, -0.025]} scale={[1.2, 0.75, 0.5]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshStandardMaterial color={skinOption.blushColor} roughness={0.85} />
            </mesh>
          </group>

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
              {/* Top & Back Crown */}
              <mesh position={[0, 0.07, -0.03]} castShadow>
                <sphereGeometry args={[0.345, 22, 22, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                <meshStandardMaterial color={hairColor} roughness={0.8} />
              </mesh>
              {/* Cute Bangs */}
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

              {/* Hair Style Variants */}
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
                  {/* Cute ponytail / bun */}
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

          {/* Step 2: Hairnet (헤어캡 - 머리카락이 안 나오게) */}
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

          {/* Step 3: Cleanroom Mask (방진 마스크) */}
          {hasMask && (
            <group position={[0, -0.09, 0.27]}>
              <mesh castShadow>
                <boxGeometry args={[0.25, 0.17, 0.12]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.65} />
              </mesh>
              {/* Nose bridge strip */}
              <mesh position={[0, 0.072, 0.055]}>
                <boxGeometry args={[0.16, 0.022, 0.025]} />
                <meshStandardMaterial color="#93C5FD" roughness={0.4} />
              </mesh>
              {/* Mask side straps */}
              <mesh position={[-0.14, 0.02, -0.1]} rotation={[0, 0.3, 0]}>
                <boxGeometry args={[0.02, 0.02, 0.22]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.7} />
              </mesh>
              <mesh position={[0.14, 0.02, -0.1]} rotation={[0, -0.3, 0]}>
                <boxGeometry args={[0.02, 0.02, 0.22]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.7} />
              </mesh>
            </group>
          )}

          {/* Step 4: Cleanroom Hood (방진 후드 - 머리·목 감싸기) */}
          {hasHood && (
            <group>
              {/* Hood dome wrapping head */}
              <mesh position={[0, 0.02, -0.03]} castShadow>
                <sphereGeometry args={[0.382, 24, 24]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  map={esdTexture}
                  roughness={0.45}
                />
              </mesh>
              {/* Hood face frame ring */}
              <mesh position={[0, 0.0, 0.24]}>
                <torusGeometry args={[0.225, 0.042, 10, 22]} />
                <meshStandardMaterial color="#E0F2FE" roughness={0.5} />
              </mesh>
              {/* Hood drape down to neck/collar */}
              <mesh position={[0, -0.26, -0.02]} castShadow>
                <cylinderGeometry args={[0.22, 0.25, 0.22, 20]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  map={esdTexture}
                  roughness={0.45}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.27, 0.88, 0]}>
          {/* Sleeve / Upper Arm */}
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.18, 8, 12]} />
            <meshStandardMaterial
              color={sleeveColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.72}
            />
          </mesh>
          {/* Hand or Cleanroom Glove (Step 7: 장갑 끝이 소매 위를 덮게!) */}
          {hasGloves ? (
            <group position={[0, -0.27, 0]}>
              {/* Overlapping Glove Cuff covering sleeve end */}
              <mesh position={[0, 0.07, 0]} castShadow>
                <cylinderGeometry args={[0.086, 0.082, 0.11, 14]} />
                <meshStandardMaterial color="#A5B4FC" roughness={0.38} />
              </mesh>
              <mesh position={[0, -0.02, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <meshStandardMaterial color="#C7D2FE" roughness={0.38} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, -0.29, 0]} castShadow>
              <sphereGeometry args={[0.062, 12, 12]} />
              <meshStandardMaterial color={skinOption.color} roughness={0.68} />
            </mesh>
          )}
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.27, 0.88, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.18, 8, 12]} />
            <meshStandardMaterial
              color={sleeveColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.72}
            />
          </mesh>
          {hasGloves ? (
            <group position={[0, -0.27, 0]}>
              <mesh position={[0, 0.07, 0]} castShadow>
                <cylinderGeometry args={[0.086, 0.082, 0.11, 14]} />
                <meshStandardMaterial color="#A5B4FC" roughness={0.38} />
              </mesh>
              <mesh position={[0, -0.02, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <meshStandardMaterial color="#C7D2FE" roughness={0.38} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, -0.29, 0]} castShadow>
              <sphereGeometry args={[0.062, 12, 12]} />
              <meshStandardMaterial color={skinOption.color} roughness={0.68} />
            </mesh>
          )}
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.105, 0.44, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.18, 8, 12]} />
            <meshStandardMaterial
              color={pantsColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.75}
            />
          </mesh>
          {/* Footwear Progression: Outdoor Sneakers -> Slippers -> Cleanroom Boots */}
          {hasBoots ? (
            <group position={[0, -0.35, 0.02]}>
              {/* Tall boot shaft wrapping pant cuff inside */}
              <mesh position={[0, 0.12, -0.02]} castShadow>
                <cylinderGeometry args={[0.095, 0.088, 0.21, 14]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.42} />
              </mesh>
              {/* Boot cuff blue ESD strap */}
              <mesh position={[0, 0.2, -0.02]}>
                <cylinderGeometry args={[0.098, 0.098, 0.035, 14]} />
                <meshStandardMaterial color="#38BDF8" roughness={0.4} />
              </mesh>
              {/* Rounded boot toe + ESD sole */}
              <mesh position={[0, -0.02, 0.03]} scale={[1, 0.75, 1.35]} castShadow>
                <sphereGeometry args={[0.092, 12, 12]} />
                <meshStandardMaterial color="#E0F2FE" roughness={0.45} />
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
              {/* Outdoor sneaker */}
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
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.18, 8, 12]} />
            <meshStandardMaterial
              color={pantsColor}
              map={hasSmock ? esdTexture : null}
              roughness={hasSmock ? 0.45 : 0.75}
            />
          </mesh>
          {hasBoots ? (
            <group position={[0, -0.35, 0.02]}>
              <mesh position={[0, 0.12, -0.02]} castShadow>
                <cylinderGeometry args={[0.095, 0.088, 0.21, 14]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.42} />
              </mesh>
              <mesh position={[0, 0.2, -0.02]}>
                <cylinderGeometry args={[0.098, 0.098, 0.035, 14]} />
                <meshStandardMaterial color="#38BDF8" roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.02, 0.03]} scale={[1, 0.75, 1.35]} castShadow>
                <sphereGeometry args={[0.092, 12, 12]} />
                <meshStandardMaterial color="#E0F2FE" roughness={0.45} />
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

        {/* Held 25-Wafer FOUP Carrier */}
        {holdingFoup && (
          <group position={[0, 0.72, 0.38]}>
            <mesh castShadow>
              <boxGeometry args={[0.36, 0.34, 0.32]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
            </mesh>
            {/* Top Robotic Flange (OHT Gripper) */}
            <mesh position={[0, 0.19, 0]}>
              <boxGeometry args={[0.16, 0.04, 0.16]} />
              <meshStandardMaterial color="#64748B" roughness={0.4} metalness={0.3} />
            </mesh>
            {/* Front Inspection Window showing stacked wafers */}
            <mesh position={[0, 0, 0.165]}>
              <boxGeometry args={[0.26, 0.24, 0.02]} />
              <meshStandardMaterial color="#38BDF8" transparent opacity={0.48} />
            </mesh>
            {/* Wafer stack hint inside */}
            {[-0.07, -0.02, 0.03, 0.08].map((wy, idx) => (
              <mesh key={idx} position={[0, wy, 0.145]}>
                <boxGeometry args={[0.22, 0.015, 0.02]} />
                <meshBasicMaterial color="#E0F2FE" />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* ESD Static Grounding Discharge Rings at Feet (정전기 바닥 방전 효과) */}
      <mesh
        ref={esdRingRef}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.22, 0.3, 24]} />
        <meshBasicMaterial
          color="#38BDF8"
          transparent
          opacity={0.5}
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
        <meshBasicMaterial
          color="#A5B4FC"
          transparent
          opacity={0.5}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
    </group>
  );
};
