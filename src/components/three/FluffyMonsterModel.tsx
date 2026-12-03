import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createFluffyFurRoughnessTexture } from '../../three/proceduralTextures';

export type MonsterExpression = 'normal' | 'hit' | 'killed';

interface FluffyMonsterModelProps {
  mainColorHex: string;
  accentColorHex: string;
  isGiant?: boolean;
  isNormalTier?: boolean;
  isRuleBreak?: boolean;
  expression?: MonsterExpression;
  isFlashing?: boolean;
  bodyMatRef?: React.MutableRefObject<THREE.MeshStandardMaterial | null>;
  puffMatRefs?: React.MutableRefObject<(THREE.MeshStandardMaterial | null)[]>;
  normalFaceRef?: React.RefObject<THREE.Group | null>;
  hitFaceRef?: React.RefObject<THREE.Group | null>;
  killedFaceRef?: React.RefObject<THREE.Group | null>;
  blinkEyeGroupRef?: React.RefObject<THREE.Group | null>;
}

let sharedFurRoughnessTex: THREE.CanvasTexture | null = null;
function getFurRoughnessTex(): THREE.CanvasTexture {
  if (!sharedFurRoughnessTex) {
    sharedFurRoughnessTex = createFluffyFurRoughnessTexture();
  }
  return sharedFurRoughnessTex;
}

// Pre-computed organic cotton-puff cluster offsets around the core
const PUFF_LOBES: Array<{ pos: [number, number, number]; r: number }> = [
  { pos: [0, 0.28, -0.02], r: 0.24 },
  { pos: [-0.25, 0.16, 0.04], r: 0.22 },
  { pos: [0.25, 0.16, 0.04], r: 0.22 },
  { pos: [-0.28, -0.07, 0.06], r: 0.21 },
  { pos: [0.28, -0.07, 0.06], r: 0.21 },
  { pos: [-0.16, -0.24, 0.05], r: 0.2 },
  { pos: [0.16, -0.24, 0.05], r: 0.2 },
  { pos: [0, -0.26, -0.05], r: 0.22 },
  { pos: [-0.18, 0.14, -0.22], r: 0.21 },
  { pos: [0.18, 0.14, -0.22], r: 0.21 },
  { pos: [0, -0.03, -0.27], r: 0.23 },
  { pos: [0, 0.24, 0.16], r: 0.19 },
];

export const FluffyMonsterModel: React.FC<FluffyMonsterModelProps> = ({
  mainColorHex,
  accentColorHex,
  isGiant = false,
  isNormalTier = false,
  isRuleBreak = false,
  expression = 'normal',
  isFlashing = false,
  bodyMatRef,
  puffMatRefs,
  normalFaceRef,
  hitFaceRef,
  killedFaceRef,
  blinkEyeGroupRef,
}) => {
  const furRoughnessMap = useMemo(() => getFurRoughnessTex(), []);
  const irisColor = isGiant ? '#F59E0B' : isRuleBreak ? '#EC4899' : isNormalTier ? '#60A5FA' : '#A855F7';
  const cheekColor = isGiant ? '#FB923C' : '#F472B6';

  return (
    <group>
      {/* Core cotton-ball body with fuzzy matte wool roughness */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[0.31, 20, 18]} />
        <meshStandardMaterial
          ref={(el) => {
            if (bodyMatRef) bodyMatRef.current = el;
          }}
          color={isFlashing ? '#FFFFFF' : mainColorHex}
          emissive={isFlashing ? '#FFFFFF' : mainColorHex}
          emissiveIntensity={isFlashing ? 1.4 : isGiant ? 0.26 : 0.14}
          roughness={0.92}
          roughnessMap={furRoughnessMap}
          metalness={0.02}
        />
      </mesh>

      {/* Soft layered wool/fluff puffs creating a cloud-like dust-bunny silhouette */}
      {PUFF_LOBES.map((lobe, idx) => (
        <mesh key={idx} position={lobe.pos} castShadow>
          <sphereGeometry args={[lobe.r, 14, 12]} />
          <meshStandardMaterial
            ref={(el) => {
              if (puffMatRefs) puffMatRefs.current[idx] = el;
            }}
            color={isFlashing ? '#FFFFFF' : idx % 3 === 0 ? accentColorHex : mainColorHex}
            emissive={isFlashing ? '#FFFFFF' : mainColorHex}
            emissiveIntensity={isFlashing ? 1.35 : isGiant ? 0.2 : 0.1}
            roughness={0.95}
            roughnessMap={furRoughnessMap}
            metalness={0.0}
          />
        </mesh>
      ))}

      {/* Fluffy tufted ear-puffs */}
      <group position={[-0.27, 0.34, 0.02]} rotation={[0, 0, 0.42]}>
        <mesh castShadow>
          <sphereGeometry args={[0.115, 12, 10]} />
          <meshStandardMaterial
            color={isFlashing ? '#FFFFFF' : accentColorHex}
            emissive={isFlashing ? '#FFFFFF' : mainColorHex}
            emissiveIntensity={isFlashing ? 1.25 : 0.12}
            roughness={0.95}
            roughnessMap={furRoughnessMap}
          />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color={accentColorHex} roughness={0.96} />
        </mesh>
      </group>
      <group position={[0.27, 0.34, 0.02]} rotation={[0, 0, -0.42]}>
        <mesh castShadow>
          <sphereGeometry args={[0.115, 12, 10]} />
          <meshStandardMaterial
            color={isFlashing ? '#FFFFFF' : accentColorHex}
            emissive={isFlashing ? '#FFFFFF' : mainColorHex}
            emissiveIntensity={isFlashing ? 1.25 : 0.12}
            roughness={0.95}
            roughnessMap={furRoughnessMap}
          />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color={accentColorHex} roughness={0.96} />
        </mesh>
      </group>

      {/* Cute stubby fuzzy feet */}
      <mesh position={[-0.14, -0.34, 0.08]} scale={[1.1, 0.72, 1.35]} castShadow>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial color={accentColorHex} roughness={0.9} />
      </mesh>
      <mesh position={[0.14, -0.34, 0.08]} scale={[1.1, 0.72, 1.35]} castShadow>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial color={accentColorHex} roughness={0.9} />
      </mesh>

      {/* Static charge fuzzy antennae curls (or Boss Golden Crown for Giant Monster) */}
      {isGiant ? (
        <group position={[0, 0.51, 0.02]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.13, 0.11, 14]} />
            <meshStandardMaterial
              color="#FBBF24"
              emissive="#F59E0B"
              emissiveIntensity={0.45}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
          {[0, 1, 2, 3, 4].map((p) => {
            const ang = (p / 5) * Math.PI * 2;
            return (
              <mesh
                key={p}
                position={[Math.cos(ang) * 0.13, 0.095, Math.sin(ang) * 0.13]}
              >
                <coneGeometry args={[0.04, 0.1, 8]} />
                <meshStandardMaterial
                  color="#FDE047"
                  emissive="#FACC15"
                  emissiveIntensity={0.75}
                  metalness={0.78}
                  roughness={0.22}
                />
              </mesh>
            );
          })}
        </group>
      ) : (
        <>
          <mesh position={[-0.08, 0.48, 0]} rotation={[0, 0, 0.25]}>
            <capsuleGeometry args={[0.014, 0.1, 4, 8]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.85} />
          </mesh>
          <mesh position={[-0.11, 0.57, 0]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial
              color={isNormalTier ? '#60A5FA' : '#F472B6'}
              emissive={isNormalTier ? '#3B82F6' : '#EC4899'}
              emissiveIntensity={0.85}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0.08, 0.47, 0.02]} rotation={[0, 0, -0.28]}>
            <capsuleGeometry args={[0.014, 0.09, 4, 8]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.85} />
          </mesh>
          <mesh position={[0.11, 0.55, 0.02]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial
              color={isNormalTier ? '#60A5FA' : '#C084FC'}
              emissive={isNormalTier ? '#3B82F6' : '#A855F7'}
              emissiveIntensity={0.85}
              roughness={0.3}
            />
          </mesh>
        </>
      )}

      {/* Rosy fluffy cheeks (always visible) */}
      <mesh position={[-0.19, -0.02, 0.29]} scale={[1.25, 0.78, 0.45]}>
        <sphereGeometry args={[0.044, 10, 10]} />
        <meshStandardMaterial color={cheekColor} roughness={0.88} />
      </mesh>
      <mesh position={[0.19, -0.02, 0.29]} scale={[1.25, 0.78, 0.45]}>
        <sphereGeometry args={[0.044, 10, 10]} />
        <meshStandardMaterial color={cheekColor} roughness={0.88} />
      </mesh>

      {/* === EXPRESSION 1: NORMAL (Large glossy blinking eyes + mischievous smile) === */}
      <group ref={normalFaceRef} visible={expression === 'normal'}>
        <group ref={blinkEyeGroupRef}>
          {[-0.115, 0.115].map((ex, idx) => (
            <group key={idx} position={[ex, 0.07, 0.285]}>
              {/* Large bright sclera */}
              <mesh scale={[1, 1.12, 0.78]}>
                <sphereGeometry args={[0.082, 14, 14]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.18} />
              </mesh>
              {/* Colored iris ring */}
              <mesh position={[0, 0, 0.044]} scale={[1, 1.08, 0.52]}>
                <sphereGeometry args={[0.056, 12, 12]} />
                <meshStandardMaterial color={irisColor} roughness={0.2} />
              </mesh>
              {/* Deep glossy pupil */}
              <mesh position={[0, 0, 0.058]} scale={[1, 1.06, 0.42]}>
                <sphereGeometry args={[0.038, 12, 12]} />
                <meshStandardMaterial color="#0F172A" roughness={0.12} />
              </mesh>
              {/* Dual specular anime catchlights */}
              <mesh position={[-0.018, 0.022, 0.072]}>
                <sphereGeometry args={[0.015, 8, 8]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  emissive="#FFFFFF"
                  emissiveIntensity={0.65}
                  roughness={0.1}
                />
              </mesh>
              <mesh position={[0.015, -0.016, 0.072]}>
                <sphereGeometry args={[0.008, 8, 8]} />
                <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.5} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Cute curved cat-like / cheeky mouth */}
        <mesh position={[-0.022, -0.065, 0.315]} rotation={[0, 0, 0.35]}>
          <capsuleGeometry args={[0.01, 0.032, 4, 8]} />
          <meshStandardMaterial color="#0F172A" roughness={0.5} />
        </mesh>
        <mesh position={[0.022, -0.065, 0.315]} rotation={[0, 0, -0.35]}>
          <capsuleGeometry args={[0.01, 0.032, 4, 8]} />
          <meshStandardMaterial color="#0F172A" roughness={0.5} />
        </mesh>
      </group>

      {/* === EXPRESSION 2: HIT (Squeezed > < eyes + furrowed brows + O squeak mouth) === */}
      <group ref={hitFaceRef} visible={expression === 'hit'}>
        {/* Left > eye */}
        <group position={[-0.12, 0.07, 0.325]}>
          <mesh position={[0, 0.024, 0]} rotation={[0, 0, 1.15]}>
            <capsuleGeometry args={[0.014, 0.065, 4, 8]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.024, 0]} rotation={[0, 0, -1.15]}>
            <capsuleGeometry args={[0.014, 0.065, 4, 8]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
        </group>
        {/* Right < eye */}
        <group position={[0.12, 0.07, 0.325]}>
          <mesh position={[0, 0.024, 0]} rotation={[0, 0, -1.15]}>
            <capsuleGeometry args={[0.014, 0.065, 4, 8]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.024, 0]} rotation={[0, 0, 1.15]}>
            <capsuleGeometry args={[0.014, 0.065, 4, 8]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
        </group>
        {/* Surprised "O" squeak mouth */}
        <mesh position={[0, -0.065, 0.32]} scale={[0.9, 1.25, 0.65]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshStandardMaterial color="#0F172A" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.08, 0.34]} scale={[0.6, 0.55, 0.4]}>
          <sphereGeometry args={[0.032, 10, 8]} />
          <meshStandardMaterial color="#FB7185" roughness={0.6} />
        </mesh>
      </group>

      {/* === EXPRESSION 3: KILLED (Dizzy X X eyes + stunned mouth + little tongue) === */}
      <group ref={killedFaceRef} visible={expression === 'killed'}>
        {[-0.12, 0.12].map((ex, idx) => (
          <group key={idx} position={[ex, 0.075, 0.325]}>
            {/* White puff eye base */}
            <mesh scale={[1, 1, 0.4]}>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
            </mesh>
            {/* Crossed X strokes */}
            <mesh position={[0, 0, 0.022]} rotation={[0, 0, Math.PI / 4]}>
              <capsuleGeometry args={[0.013, 0.085, 4, 8]} />
              <meshStandardMaterial color="#0F172A" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.022]} rotation={[0, 0, -Math.PI / 4]}>
              <capsuleGeometry args={[0.013, 0.085, 4, 8]} />
              <meshStandardMaterial color="#0F172A" roughness={0.3} />
            </mesh>
          </group>
        ))}

        {/* Stunned wavy mouth + popped-out pink tongue */}
        <mesh position={[0, -0.06, 0.322]} scale={[1.3, 0.72, 0.6]}>
          <sphereGeometry args={[0.044, 12, 10]} />
          <meshStandardMaterial color="#0F172A" roughness={0.45} />
        </mesh>
        <mesh position={[0.018, -0.095, 0.338]} rotation={[0.35, 0, -0.18]} scale={[0.8, 1.15, 0.5]}>
          <sphereGeometry args={[0.028, 10, 8]} />
          <meshStandardMaterial color="#F472B6" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};
