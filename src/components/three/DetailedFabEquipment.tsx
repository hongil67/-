import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CleanroomStationSummary } from '../../data/processSteps';
import {
  createEquipmentScreenTexture,
  createHotplateDisplayTexture,
  createMaskAlignerScreenTexture,
  createMicroscopeScreenTexture,
  createSpinCoaterPanelTexture,
  createSputterRackTexture,
} from '../../three/proceduralTextures';
import { getPipeGeo, getRoundedBoxGeo } from '../../three/proceduralModels';

/**
 * Shared sculpted 25-wafer FOUP Pod with rounded polycarbonate shell & visible silicon wafer stack.
 */
export const RoundedFoupPod: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const shellGeo = useMemo(() => getRoundedBoxGeo(0.38, 0.36, 0.34, 3, 0.055), []);
  const topFlangeGeo = useMemo(() => getRoundedBoxGeo(0.22, 0.04, 0.22, 2, 0.015), []);
  const doorGeo = useMemo(() => getRoundedBoxGeo(0.26, 0.25, 0.03, 2, 0.015), []);

  return (
    <group scale={scale}>
      <mesh geometry={shellGeo} castShadow>
        <meshPhysicalMaterial color="#F8FAFC" roughness={0.2} metalness={0.14} clearcoat={0.55} />
      </mesh>
      <mesh geometry={topFlangeGeo} position={[0, 0.2, 0]} castShadow>
        <meshPhysicalMaterial color="#CBD5E1" roughness={0.28} metalness={0.75} />
      </mesh>
      {[-0.2, 0.2].map((hx, idx) => (
        <mesh key={idx} position={[hx, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.018, 0.14, 4, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.3} />
        </mesh>
      ))}
      <mesh geometry={doorGeo} position={[0, 0, 0.165]}>
        <meshPhysicalMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={0.42}
          transparent
          opacity={0.55}
          roughness={0.08}
          clearcoat={1.0}
          depthWrite={false}
        />
      </mesh>
      {[-0.075, -0.025, 0.025, 0.075].map((wy, idx) => (
        <mesh key={idx} position={[0, wy, 0.12]}>
          <cylinderGeometry args={[0.105, 0.105, 0.012, 18]} />
          <meshPhysicalMaterial color="#64748B" metalness={0.92} roughness={0.14} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Common 3-tier industrial Signal Tower (Red / Yellow / Green):
 * Green illuminates when running; Yellow illuminates when on standby.
 */
export const SignalTower: React.FC<{
  position: [number, number, number];
  isRunning: boolean;
  isAlarm?: boolean;
  poleHeight?: number;
}> = ({ position, isRunning, isAlarm = false, poleHeight = 0.26 }) => {
  const greenRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const yellowRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useFrame(({ clock }) => {
    const pulse = 1.48 + Math.sin(clock.getElapsedTime() * 4.2) * 0.22;
    if (greenRef.current) {
      greenRef.current.emissiveIntensity = isRunning && !isAlarm ? pulse : 0.08;
    }
    if (yellowRef.current) {
      yellowRef.current.emissiveIntensity = !isRunning && !isAlarm ? 1.45 : 0.08;
    }
  });

  const tierBaseY = poleHeight + 0.05;

  return (
    <group position={position}>
      {/* Mounting Flange + Chrome Stem */}
      <mesh position={[0, 0.015, 0]}>
        <cylinderGeometry args={[0.048, 0.055, 0.03, 14]} />
        <meshPhysicalMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, poleHeight * 0.5, 0]}>
        <cylinderGeometry args={[0.016, 0.016, poleHeight, 12]} />
        <meshPhysicalMaterial color="#E2E8F0" metalness={0.94} roughness={0.18} />
      </mesh>
      {/* Black Base Collar */}
      <mesh position={[0, poleHeight + 0.015, 0]}>
        <cylinderGeometry args={[0.046, 0.042, 0.03, 16]} />
        <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.5} />
      </mesh>

      {/* Bottom Tier: GREEN (Running) */}
      <mesh position={[0, tierBaseY + 0.035, 0]}>
        <cylinderGeometry args={[0.044, 0.044, 0.072, 16]} />
        <meshStandardMaterial
          ref={greenRef}
          color={isRunning && !isAlarm ? '#22C55E' : '#14532D'}
          emissive={isRunning && !isAlarm ? '#22C55E' : '#052E16'}
          emissiveIntensity={isRunning && !isAlarm ? 1.6 : 0.08}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>
      {/* Separator Ring */}
      <mesh position={[0, tierBaseY + 0.074, 0]}>
        <cylinderGeometry args={[0.046, 0.046, 0.008, 16]} />
        <meshStandardMaterial color="#0F172A" roughness={0.4} />
      </mesh>

      {/* Middle Tier: YELLOW (Standby) */}
      <mesh position={[0, tierBaseY + 0.114, 0]}>
        <cylinderGeometry args={[0.044, 0.044, 0.072, 16]} />
        <meshStandardMaterial
          ref={yellowRef}
          color={!isRunning && !isAlarm ? '#FACC15' : '#713F12'}
          emissive={!isRunning && !isAlarm ? '#FACC15' : '#422006'}
          emissiveIntensity={!isRunning && !isAlarm ? 1.45 : 0.08}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>
      {/* Separator Ring */}
      <mesh position={[0, tierBaseY + 0.153, 0]}>
        <cylinderGeometry args={[0.046, 0.046, 0.008, 16]} />
        <meshStandardMaterial color="#0F172A" roughness={0.4} />
      </mesh>

      {/* Top Tier: RED (Alarm/Fault - dim standby) */}
      <mesh position={[0, tierBaseY + 0.193, 0]}>
        <cylinderGeometry args={[0.044, 0.044, 0.072, 16]} />
        <meshStandardMaterial
          color={isAlarm ? '#EF4444' : '#7F1D1D'}
          emissive={isAlarm ? '#EF4444' : '#450A0A'}
          emissiveIntensity={isAlarm ? 1.7 : 0.08}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>

      {/* Top Chrome Cap */}
      <mesh position={[0, tierBaseY + 0.236, 0]}>
        <cylinderGeometry args={[0.036, 0.046, 0.018, 16]} />
        <meshPhysicalMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
};

interface LoadPortDockProps {
  position: [number, number, number];
  rotationY?: number;
  interactId: string;
  isHighlighted: boolean;
  isCompleted: boolean;
  isNextUp: boolean;
  isYellowZone?: boolean;
  isFoupMounted: boolean;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteractById: (id: string) => void;
  showFloorRing?: boolean;
}

const SingleLoadPortDock: React.FC<LoadPortDockProps> = ({
  position,
  rotationY = 0,
  interactId,
  isHighlighted,
  isCompleted,
  isNextUp,
  isYellowZone = false,
  isFoupMounted,
  brushedSteelRoughnessTex,
  onInteractById,
  showFloorRing = true,
}) => {
  const bodyGeo = useMemo(() => getRoundedBoxGeo(0.76, 0.82, 0.66, 3, 0.055), []);
  const highlightGeo = useMemo(() => getRoundedBoxGeo(0.84, 0.9, 0.74, 2, 0.065), []);
  const deckGeo = useMemo(() => getRoundedBoxGeo(0.66, 0.05, 0.54, 2, 0.018), []);

  const ledColor = isCompleted ? '#10B981' : isNextUp ? '#0EA5E9' : '#64748B';
  const ringColor = isCompleted
    ? '#10B981'
    : isHighlighted
      ? '#0284C7'
      : isNextUp
        ? '#38BDF8'
        : '#94A3B8';

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ interactId }}
      onClick={(e) => {
        e.stopPropagation();
        onInteractById(interactId);
      }}
    >
      <mesh geometry={bodyGeo} position={[0, 0.41, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#DCE4EE"
          roughness={0.24}
          metalness={0.34}
          clearcoat={0.42}
        />
      </mesh>
      {isHighlighted && (
        <mesh geometry={highlightGeo} position={[0, 0.41, 0]} userData={{ noRaycast: true }}>
          <meshStandardMaterial
            color={isYellowZone ? '#FACC15' : '#38BDF8'}
            emissive={isYellowZone ? '#FACC15' : '#38BDF8'}
            emissiveIntensity={1.25}
            side={THREE.BackSide}
            toneMapped={false}
          />
        </mesh>
      )}
      <mesh geometry={deckGeo} position={[0, 0.85, 0]}>
        <meshPhysicalMaterial
          color="#CBD5E1"
          roughness={0.2}
          roughnessMap={brushedSteelRoughnessTex}
          metalness={0.92}
          anisotropy={0.65}
        />
      </mesh>
      {[
        [-0.14, 0.89, 0.12],
        [0.14, 0.89, 0.12],
        [0, 0.89, -0.14],
      ].map(([px, py, pz], idx) => (
        <mesh key={idx} position={[px, py, pz]}>
          <cylinderGeometry args={[0.014, 0.018, 0.04, 10]} />
          <meshPhysicalMaterial color="#CBD5E1" metalness={0.92} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, 0.74, 0.335]}>
        <boxGeometry args={[0.5, 0.06, 0.025]} />
        <meshStandardMaterial
          color={ledColor}
          emissive={ledColor}
          emissiveIntensity={isCompleted || isNextUp ? 1.35 : 0.35}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>
      {isFoupMounted && (
        <group position={[0, 1.06, 0]}>
          <RoundedFoupPod scale={0.94} />
        </group>
      )}
      {showFloorRing && (
        <mesh position={[0, 0.016, 0.56]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.36, 0.47, 24]} />
          <meshStandardMaterial
            color={ringColor}
            emissive={ringColor}
            emissiveIntensity={isCompleted || isNextUp || isHighlighted ? 1.15 : 0.25}
            roughness={0.25}
            polygonOffset
            polygonOffsetFactor={-1}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
};

/* ============================================================================
 * 1. SPIN COATER IN WAIST-HIGH FUME HOOD (스핀 코터)
 * ============================================================================ */
export const SpinCoaterFumeHood: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  isRunning: boolean;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteract: () => void;
}> = ({ position, rotationY = 0, isRunning, brushedSteelRoughnessTex, onInteract }) => {
  const chuckRef = useRef<THREE.Group>(null);
  const panelTex = useMemo(() => createSpinCoaterPanelTexture(), []);

  useFrame((_, delta) => {
    if (chuckRef.current) {
      chuckRef.current.rotation.y += delta * (isRunning ? 16 : 1.2);
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ interactId: 'bay_photo' }}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      {/* Waist-High Lower Storage Cabinet (y: 0..0.86) */}
      <mesh
        geometry={getRoundedBoxGeo(1.24, 0.84, 0.82, 2, 0.03)}
        position={[0, 0.42, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial color="#F1F5F9" roughness={0.28} metalness={0.2} clearcoat={0.35} />
      </mesh>
      {/* Cabinet Double Doors & Handles */}
      {[-0.3, 0.3].map((dx, i) => (
        <group key={i} position={[dx, 0.42, 0.415]}>
          <mesh>
            <boxGeometry args={[0.56, 0.72, 0.02]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.22} />
          </mesh>
          <mesh position={[i === 0 ? 0.2 : -0.2, 0.14, 0.02]}>
            <boxGeometry args={[0.025, 0.16, 0.025]} />
            <meshPhysicalMaterial color="#94A3B8" metalness={0.9} roughness={0.22} />
          </mesh>
        </group>
      ))}
      {/* Chemical-Resistant Dark Epoxy Workdeck (Waist height y = 0.86) */}
      <mesh
        geometry={getRoundedBoxGeo(1.28, 0.05, 0.88, 2, 0.015)}
        position={[0, 0.865, 0.02]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#1E293B" roughness={0.38} metalness={0.18} />
      </mesh>

      {/* Open-Front Fume Hood Upper Enclosure (y: 0.89..1.92) */}
      {/* Left & Right Side Walls */}
      {[-0.6, 0.6].map((sx, i) => (
        <mesh key={i} position={[sx, 1.4, 0]} castShadow>
          <boxGeometry args={[0.05, 1.02, 0.82]} />
          <meshPhysicalMaterial color="#F8FAFC" roughness={0.25} metalness={0.22} />
        </mesh>
      ))}
      {/* Back Exhaust Baffle Wall */}
      <mesh position={[0, 1.4, -0.38]} castShadow>
        <boxGeometry args={[1.2, 1.02, 0.06]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.38} metalness={0.25} />
      </mesh>
      {/* Top Hood Canopy */}
      <mesh
        geometry={getRoundedBoxGeo(1.28, 0.18, 0.86, 2, 0.025)}
        position={[0, 1.94, 0]}
        castShadow
      >
        <meshPhysicalMaterial color="#F1F5F9" roughness={0.25} metalness={0.26} />
      </mesh>
      {/* Overhead Stainless Exhaust Duct */}
      <mesh position={[0, 2.28, -0.14]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.56, 18]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          metalness={0.92}
          roughness={0.2}
          roughnessMap={brushedSteelRoughnessTex}
        />
      </mesh>
      {/* Hood Interior Work Light Strip */}
      <mesh position={[0, 1.84, 0.08]}>
        <boxGeometry args={[0.92, 0.025, 0.1]} />
        <meshStandardMaterial
          color="#FEF9C3"
          emissive="#FDE047"
          emissiveIntensity={1.25}
          toneMapped={false}
        />
      </mesh>
      {/* Raised Upper Glass Sash Window (open bottom 0.89..1.34 so Spin Coater is clearly visible!) */}
      <mesh position={[0, 1.58, 0.4]}>
        <boxGeometry args={[1.14, 0.48, 0.02]} />
        <meshPhysicalMaterial
          color="#FEF9C3"
          transparent
          opacity={0.32}
          roughness={0.05}
          ior={1.52}
          clearcoat={1.0}
          depthWrite={false}
        />
      </mesh>
      {/* Aluminum Sash Handle Bar */}
      <mesh position={[0, 1.34, 0.41]}>
        <boxGeometry args={[1.16, 0.035, 0.035]} />
        <meshPhysicalMaterial color="#94A3B8" metalness={0.85} roughness={0.24} />
      </mesh>

      {/* Tabletop Spin Coater Unit sitting inside the Fume Hood on Workdeck (y = 0.89) */}
      <group position={[0, 0.89, 0.04]}>
        {/* Main Spin Coater Housing */}
        <mesh
          geometry={getRoundedBoxGeo(0.5, 0.17, 0.5, 2, 0.028)}
          position={[0, 0.085, 0]}
          castShadow
        >
          <meshPhysicalMaterial color="#E2E8F0" roughness={0.26} metalness={0.32} clearcoat={0.4} />
        </mesh>

        {/* Center Round Catch Cup / Bowl */}
        <mesh position={[0, 0.19, -0.02]} castShadow>
          <cylinderGeometry args={[0.155, 0.145, 0.08, 24]} />
          <meshPhysicalMaterial color="#F8FAFC" roughness={0.2} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.232, -0.02]}>
          <cylinderGeometry args={[0.135, 0.135, 0.012, 24]} />
          <meshStandardMaterial color="#0F172A" roughness={0.5} metalness={0.4} />
        </mesh>

        {/* Vacuum Chuck & Spinning Silicon Wafer Inside Bowl */}
        <group ref={chuckRef} position={[0, 0.24, -0.02]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.042, 0.048, 0.03, 18]} />
            <meshPhysicalMaterial color="#CBD5E1" metalness={0.94} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.034, 0]}>
            <cylinderGeometry args={[0.098, 0.098, 0.008, 24]} />
            <meshPhysicalMaterial
              color="#60A5FA"
              metalness={0.85}
              roughness={0.12}
              iridescence={0.6}
            />
          </mesh>
        </group>

        {/* Hinged Transparent Circular Lid */}
        <group position={[0, 0.245, -0.17]} rotation={[isRunning ? 0.02 : -0.36, 0, 0]}>
          <mesh position={[0, 0.045, 0.15]}>
            <cylinderGeometry args={[0.145, 0.148, 0.014, 24]} />
            <meshPhysicalMaterial
              color="#E0F2FE"
              transparent
              opacity={0.45}
              roughness={0.05}
              ior={1.5}
              clearcoat={1.0}
              depthWrite={false}
            />
          </mesh>
          {/* Lid Handle Knob & Dispense Port */}
          <mesh position={[0, 0.062, 0.15]}>
            <cylinderGeometry args={[0.022, 0.026, 0.025, 14]} />
            <meshPhysicalMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Front Digital Panel (RPM & Time) */}
        <group position={[0, 0.095, 0.252]} rotation={[-0.22, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.32, 0.12, 0.02]} />
            <meshStandardMaterial color="#1E293B" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[0.29, 0.105]} />
            <meshStandardMaterial
              map={panelTex}
              emissiveMap={panelTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.15}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* Common 3-Tier Signal Tower */}
      <SignalTower position={[0.52, 2.02, 0.24]} isRunning={isRunning} poleHeight={0.18} />
    </group>
  );
};

/* ============================================================================
 * 2. PRECISION HOTPLATE (핫플레이트)
 * ============================================================================ */
export const HotplateBench: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  isRunning: boolean;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteract: () => void;
}> = ({ position, rotationY = 0, isRunning, brushedSteelRoughnessTex, onInteract }) => {
  const displayTex = useMemo(() => createHotplateDisplayTexture(), []);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ interactId: 'bay_photo' }}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      {/* Cleanroom Support Table (y: 0..0.86) */}
      {[
        [-0.36, 0.42, -0.3],
        [0.36, 0.42, -0.3],
        [-0.36, 0.42, 0.3],
        [0.36, 0.42, 0.3],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.84, 12]} />
          <meshPhysicalMaterial color="#CBD5E1" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}
      <mesh
        geometry={getRoundedBoxGeo(0.84, 0.045, 0.72, 2, 0.014)}
        position={[0, 0.86, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#E2E8F0" roughness={0.28} metalness={0.24} />
      </mesh>
      <mesh position={[0, 0.24, 0]} receiveShadow>
        <boxGeometry args={[0.74, 0.025, 0.62]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.3} />
      </mesh>

      {/* Hotplate Unit on Table (y = 0.885) */}
      <group position={[0, 0.885, 0.02]}>
        {/* Lower Control Box */}
        <mesh
          geometry={getRoundedBoxGeo(0.46, 0.16, 0.46, 2, 0.02)}
          position={[0, 0.08, 0]}
          castShadow
        >
          <meshPhysicalMaterial color="#334155" roughness={0.36} metalness={0.45} />
        </mesh>

        {/* Square Brushed Silver Aluminum Top Heating Plate */}
        <mesh
          geometry={getRoundedBoxGeo(0.42, 0.032, 0.42, 2, 0.01)}
          position={[0, 0.178, -0.01]}
          castShadow
        >
          <meshPhysicalMaterial
            color="#E2E8F0"
            metalness={0.94}
            roughness={0.18}
            roughnessMap={brushedSteelRoughnessTex}
            anisotropy={0.75}
          />
        </mesh>

        {/* Silicon Wafer Being Soft-Baked on Aluminum Plate */}
        <mesh position={[0, 0.198, -0.01]}>
          <cylinderGeometry args={[0.105, 0.105, 0.006, 24]} />
          <meshPhysicalMaterial
            color="#475569"
            metalness={0.9}
            roughness={0.14}
            emissive={isRunning ? '#EA580C' : '#000000'}
            emissiveIntensity={isRunning ? 0.25 : 0}
          />
        </mesh>

        {/* Slanted Front Control Box with Red LED Temp Display + Rotary Dial */}
        <group position={[0, 0.078, 0.232]}>
          <mesh position={[-0.07, 0, 0.006]}>
            <planeGeometry args={[0.22, 0.11]} />
            <meshStandardMaterial
              map={displayTex}
              emissiveMap={displayTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.25}
              toneMapped={false}
            />
          </mesh>
          {/* Rotary Temperature Dial Knob */}
          <mesh position={[0.125, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.036, 0.04, 0.038, 18]} />
            <meshPhysicalMaterial color="#94A3B8" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0.125, 0.02, 0.044]}>
            <boxGeometry args={[0.008, 0.018, 0.008]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.0} />
          </mesh>
        </group>
      </group>

      {/* Common 3-Tier Signal Tower */}
      <SignalTower position={[0.34, 0.88, -0.26]} isRunning={isRunning} poleHeight={0.48} />
    </group>
  );
};

/* ============================================================================
 * 3. MASK ALIGNER (마스크 얼라이너)
 * ============================================================================ */
export const MaskAlignerStation: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  isRunning: boolean;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteract: () => void;
}> = ({ position, rotationY = 0, isRunning, brushedSteelRoughnessTex, onInteract }) => {
  const alignScreenTex = useMemo(() => createMaskAlignerScreenTexture(), []);
  const uvGlowRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useFrame(({ clock }) => {
    if (uvGlowRef.current) {
      uvGlowRef.current.emissiveIntensity = isRunning
        ? 1.5 + Math.sin(clock.getElapsedTime() * 5) * 0.35
        : 0.12;
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ interactId: 'bay_photo' }}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      {/* Desk-Sized Main Chassis (left/right pedestals + front vibration deck, y: 0..0.86) */}
      {[-0.46, 0.46].map((px, i) => (
        <mesh
          key={i}
          geometry={getRoundedBoxGeo(0.36, 0.82, 0.88, 2, 0.03)}
          position={[px, 0.41, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial color="#EDF2F7" roughness={0.26} metalness={0.24} />
        </mesh>
      ))}
      <mesh
        geometry={getRoundedBoxGeo(1.36, 0.1, 0.94, 2, 0.025)}
        position={[0, 0.86, 0.02]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial color="#DCE4EE" roughness={0.24} metalness={0.34} />
      </mesh>

      {/* Front Workdeck: Wafer Chuck + Mask Frame + X/Y/Theta Micrometer Knobs */}
      <group position={[-0.08, 0.91, 0.14]}>
        {/* Precision Granite/Anodized Stage Base */}
        <mesh geometry={getRoundedBoxGeo(0.56, 0.05, 0.5, 2, 0.015)} castShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.32} metalness={0.62} />
        </mesh>
        {/* Wafer Chuck & Silicon Wafer */}
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.14, 0.15, 0.035, 24]} />
          <meshPhysicalMaterial
            color="#CBD5E1"
            metalness={0.92}
            roughness={0.18}
            roughnessMap={brushedSteelRoughnessTex}
          />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.105, 0.105, 0.008, 24]} />
          <meshPhysicalMaterial color="#38BDF8" metalness={0.82} roughness={0.14} />
        </mesh>
        {/* Photomask Holder Frame */}
        <mesh position={[0, 0.085, 0]}>
          <boxGeometry args={[0.28, 0.014, 0.28]} />
          <meshPhysicalMaterial
            color="#FDE047"
            transparent
            opacity={0.45}
            roughness={0.08}
            clearcoat={0.9}
            depthWrite={false}
          />
        </mesh>

        {/* X, Y, Theta Fine-Adjustment Micrometer Knobs on Front Edge */}
        {[
          { pos: [-0.22, 0.025, 0.29] as [number, number, number], rot: [Math.PI / 2, 0, 0] as [number, number, number], labelCol: '#38BDF8' }, // X
          { pos: [0.0, 0.025, 0.29] as [number, number, number], rot: [Math.PI / 2, 0, 0] as [number, number, number], labelCol: '#34D399' }, // Y
          { pos: [0.22, 0.025, 0.29] as [number, number, number], rot: [Math.PI / 2, 0, 0] as [number, number, number], labelCol: '#FBBF24' }, // Theta
        ].map((k, idx) => (
          <group key={idx} position={k.pos} rotation={k.rot}>
            <mesh>
              <cylinderGeometry args={[0.026, 0.026, 0.1, 14]} />
              <meshPhysicalMaterial color="#CBD5E1" metalness={0.92} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.055, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.028, 14]} />
              <meshStandardMaterial color={k.labelCol} roughness={0.3} metalness={0.3} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Twin Parallel Binocular Microscope Tubes above Wafer Stage */}
      <group position={[-0.08, 1.18, 0.12]}>
        {/* Microscope Cross Bridge */}
        <mesh position={[0, 0.08, -0.04]} castShadow>
          <boxGeometry args={[0.42, 0.07, 0.12]} />
          <meshStandardMaterial color="#334155" roughness={0.32} metalness={0.65} />
        </mesh>
        {/* Two Side-by-Side Optical Tubes + Angled Eyepieces */}
        {[-0.1, 0.1].map((mx, idx) => (
          <group key={idx} position={[mx, 0.06, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.034, 0.038, 0.26, 16]} />
              <meshPhysicalMaterial color="#E2E8F0" metalness={0.78} roughness={0.24} />
            </mesh>
            {/* Objective Tip */}
            <mesh position={[0, -0.15, 0]}>
              <cylinderGeometry args={[0.022, 0.014, 0.06, 14]} />
              <meshPhysicalMaterial color="#94A3B8" metalness={0.92} roughness={0.2} />
            </mesh>
            {/* Angled Eyepiece Pointing Forward */}
            <mesh position={[0, 0.14, 0.09]} rotation={[0.72, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.028, 0.16, 14]} />
              <meshStandardMaterial color="#0F172A" roughness={0.4} metalness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Rear-Top Cantilevered UV Lamphouse Box (protruding forward!) */}
      <group position={[-0.08, 1.38, -0.22]}>
        {/* Rear Vertical Support Column */}
        <mesh position={[0, -0.16, -0.14]} castShadow>
          <boxGeometry args={[0.44, 0.66, 0.24]} />
          <meshPhysicalMaterial color="#E2E8F0" roughness={0.28} metalness={0.32} />
        </mesh>
        {/* Large Forward-Protruding Vented UV Lamphouse Box */}
        <mesh
          geometry={getRoundedBoxGeo(0.54, 0.42, 0.72, 2, 0.035)}
          position={[0, 0.24, 0.16]}
          castShadow
        >
          <meshPhysicalMaterial color="#F1F5F9" roughness={0.24} metalness={0.28} />
        </mesh>
        {/* Cooling Louvers on Side of Lamphouse */}
        {[-0.275, 0.275].map((lx, i) => (
          <mesh key={i} position={[lx, 0.24, 0.16]}>
            <boxGeometry args={[0.012, 0.24, 0.44]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.5} />
          </mesh>
        ))}
        {/* UV Exposure Aperture Glow Under Protruding Lamphouse */}
        <mesh position={[0, 0.02, 0.32]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.12, 20]} />
          <meshStandardMaterial
            ref={uvGlowRef}
            color="#A855F7"
            emissive="#A855F7"
            emissiveIntensity={isRunning ? 1.6 : 0.12}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Alignment Screen Monitor on the Side */}
      <group position={[0.5, 1.24, 0.04]} rotation={[0, -0.28, 0]}>
        <mesh position={[0, -0.22, -0.05]}>
          <cylinderGeometry args={[0.028, 0.034, 0.32, 12]} />
          <meshPhysicalMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh geometry={getRoundedBoxGeo(0.46, 0.32, 0.045, 2, 0.02)} castShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[0.42, 0.26]} />
          <meshStandardMaterial
            map={alignScreenTex}
            emissiveMap={alignScreenTex}
            emissive="#FFFFFF"
            emissiveIntensity={1.25}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Side Tactile Button Panel */}
      <group position={[0.48, 0.96, 0.34]} rotation={[-0.35, 0, 0]}>
        <mesh geometry={getRoundedBoxGeo(0.32, 0.12, 0.05, 2, 0.015)} castShadow>
          <meshStandardMaterial color="#0F172A" roughness={0.32} metalness={0.55} />
        </mesh>
        {[
          { x: -0.1, c: '#38BDF8' },
          { x: -0.03, c: '#FACC15' },
          { x: 0.04, c: '#10B981' },
          { x: 0.11, c: '#EF4444' },
        ].map((btn, idx) => (
          <mesh key={idx} position={[btn.x, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.02, 12]} />
            <meshStandardMaterial
              color={btn.c}
              emissive={btn.c}
              emissiveIntensity={1.1}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* Common 3-Tier Signal Tower */}
      <SignalTower position={[-0.5, 1.82, -0.28]} isRunning={isRunning} poleHeight={0.18} />
    </group>
  );
};

/* ============================================================================
 * 4. FAB LITHOGRAPHY SCANNER (노광 장비 - 팹용 스캐너)
 * Very large clean white enclosure (~2x human height) with multiple tall panel doors
 * and 2 Load Ports at the lower front. Zero company logos.
 * ============================================================================ */
export const FabScannerStation: React.FC<{
  station: CleanroomStationSummary;
  rotY: number;
  isCompleted: boolean;
  isNextUp: boolean;
  isRunning: boolean;
  isFoupMounted: boolean;
  isHighlighted: boolean;
  signTexture: THREE.CanvasTexture;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteractById: (id: string) => void;
}> = ({
  station,
  rotY,
  isCompleted,
  isNextUp,
  isRunning,
  isFoupMounted,
  isHighlighted,
  signTexture,
  brushedSteelRoughnessTex,
  onInteractById,
}) => {
  const screenTex = useMemo(
    () => createEquipmentScreenTexture(station.id, station.nameKo, station.themeColor),
    [station.id, station.nameKo, station.themeColor]
  );

  // Dimensions: ~3.2m wide along wall, ~3.12m tall (2x person height), ~1.45m deep
  const w = 3.22;
  const h = 3.12;
  const d = 1.45;
  const bodyGeo = useMemo(() => getRoundedBoxGeo(w, h, d, 3, 0.06), []);
  const highlightGeo = useMemo(() => getRoundedBoxGeo(w + 0.12, h + 0.1, d + 0.12, 2, 0.07), []);

  const panelDoorCenters = [-1.2, -0.6, 0, 0.6, 1.2];

  return (
    <group>
      {/* Main Huge White Enclosure */}
      <group
        position={station.equipmentPos}
        rotation={[0, rotY, 0]}
        userData={{ interactId: `bay_${station.id}` }}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${station.id}`);
        }}
      >
        {/* Overhead Sign mounted visibly on upper front */}
        <mesh position={[0, h + 0.36, 0.45]}>
          <planeGeometry args={[2.15, 0.72]} />
          <meshStandardMaterial
            map={signTexture}
            emissiveMap={signTexture}
            emissive="#FFFFFF"
            emissiveIntensity={0.22}
            roughness={0.3}
          />
        </mesh>

        {/* Clean White Rectangular Scanner Cabinet (NO company logos) */}
        <mesh geometry={bodyGeo} position={[0, h * 0.5, -0.15]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#F8FAFC"
            roughness={0.22}
            metalness={0.18}
            clearcoat={0.48}
            clearcoatRoughness={0.14}
          />
        </mesh>

        {/* Lower Recessed Stainless Kickplate */}
        <mesh position={[0, 0.1, -0.14]}>
          <boxGeometry args={[w + 0.02, 0.2, d + 0.02]} />
          <meshPhysicalMaterial
            color="#CBD5E1"
            metalness={0.85}
            roughness={0.26}
            roughnessMap={brushedSteelRoughnessTex}
          />
        </mesh>

        {isHighlighted && (
          <mesh geometry={highlightGeo} position={[0, h * 0.5, -0.15]} userData={{ noRaycast: true }}>
            <meshStandardMaterial
              color="#FACC15"
              emissive="#FACC15"
              emissiveIntensity={1.1}
              side={THREE.BackSide}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Multiple Tall Panel Doors on Front Face (5 distinct vertical doors with seams & handles) */}
        {panelDoorCenters.map((dx, idx) => (
          <group key={idx} position={[dx, h * 0.5 + 0.06, -0.15 + d * 0.5 + 0.008]}>
            {/* Door Leaf */}
            <mesh>
              <boxGeometry args={[0.56, h - 0.38, 0.02]} />
              <meshPhysicalMaterial color="#FFFFFF" roughness={0.24} metalness={0.16} clearcoat={0.4} />
            </mesh>
            {/* Dark Recessed Seam Outline */}
            <mesh position={[0.29, 0, -0.004]}>
              <boxGeometry args={[0.018, h - 0.34, 0.018]} />
              <meshStandardMaterial color="#64748B" roughness={0.5} />
            </mesh>
            {/* Brushed Stainless Flush Latch Handle */}
            <mesh position={[0.21, -0.12, 0.018]}>
              <boxGeometry args={[0.028, 0.14, 0.018]} />
              <meshPhysicalMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        ))}

        {/* Small Upper Scanner Status Slit & Side HMI Monitor */}
        <mesh position={[-0.6, 2.35, -0.15 + d * 0.5 + 0.022]}>
          <boxGeometry args={[0.85, 0.09, 0.02]} />
          <meshStandardMaterial
            color={isRunning ? '#A855F7' : '#334155'}
            emissive={isRunning ? '#C084FC' : '#000000'}
            emissiveIntensity={isRunning ? 1.5 : 0}
            toneMapped={false}
          />
        </mesh>

        {/* Side Operator HMI Touchscreen */}
        <group position={[1.22, 1.32, -0.15 + d * 0.5 + 0.08]} rotation={[-0.18, -0.12, 0]}>
          <mesh geometry={getRoundedBoxGeo(0.44, 0.34, 0.04, 2, 0.018)} castShadow>
            <meshStandardMaterial color="#1E293B" roughness={0.32} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[0.39, 0.28]} />
            <meshStandardMaterial
              map={screenTex}
              emissiveMap={screenTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.2}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Common 3-Tier Signal Tower at Top */}
        <SignalTower
          position={[1.32, h, -0.15 + d * 0.36]}
          isRunning={isRunning}
          poleHeight={0.2}
        />
      </group>

      {/* 2 Side-by-Side Load Ports at Front Lower Face of the Scanner */}
      {[-0.56, 0.56].map((offsetAlongWall, idx) => {
        const rx = Math.cos(rotY);
        const rz = -Math.sin(rotY);
        const lpPos: [number, number, number] = [
          station.loadPortPos[0] + rx * offsetAlongWall,
          station.loadPortPos[1],
          station.loadPortPos[2] + rz * offsetAlongWall,
        ];
        return (
          <SingleLoadPortDock
            key={idx}
            position={lpPos}
            rotationY={rotY}
            interactId={`bay_${station.id}`}
            isHighlighted={isHighlighted}
            isCompleted={isCompleted}
            isNextUp={isNextUp}
            isYellowZone={true}
            isFoupMounted={isFoupMounted}
            brushedSteelRoughnessTex={brushedSteelRoughnessTex}
            onInteractById={onInteractById}
            showFloorRing={idx === 0}
          />
        );
      })}
    </group>
  );
};

/* ============================================================================
 * 5. CO-SPUTTERING SYSTEM (4번 증착 - Co-Sputtering 장비)
 * Center stainless cylindrical vacuum chamber, 3 angled sputter guns on top,
 * round glass viewport glowing purple plasma when running, small side load-lock,
 * bottom cylindrical TMP, human-height black 19-inch rack control cabinet,
 * silver wall gas pipes.
 * ============================================================================ */
export const CoSputteringStation: React.FC<{
  station: CleanroomStationSummary;
  rotY: number;
  isCompleted: boolean;
  isNextUp: boolean;
  isRunning: boolean;
  isFoupMounted: boolean;
  isHighlighted: boolean;
  signTexture: THREE.CanvasTexture;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteractById: (id: string) => void;
}> = ({
  station,
  rotY,
  isCompleted,
  isNextUp,
  isRunning,
  isFoupMounted,
  isHighlighted,
  signTexture,
  brushedSteelRoughnessTex,
  onInteractById,
}) => {
  const rackTex = useMemo(() => createSputterRackTexture(), []);
  const plasmaMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const forelinePipeGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [-0.35, 0.54, -0.15],
          [-0.35, 0.25, -0.35],
          [-0.78, 0.22, -0.45],
        ],
        0.048,
        16
      ),
    []
  );

  const gasManifoldGeos = useMemo(
    () =>
      [-0.56, -0.48, -0.4].map((gz, i) =>
        getPipeGeo(
          [
            [-1.15 + i * 0.14, 2.35, gz],
            [-1.15 + i * 0.14, 1.55, gz],
            [-0.45, 1.55, -0.18],
          ],
          0.018,
          14
        )
      ),
    []
  );

  useFrame(({ clock }) => {
    if (plasmaMatRef.current) {
      plasmaMatRef.current.emissiveIntensity = isRunning
        ? 2.1 + Math.sin(clock.getElapsedTime() * 8) * 0.35
        : 0.14;
    }
  });

  const steelMat = (
    <meshPhysicalMaterial
      color="#CBD5E1"
      roughness={0.2}
      roughnessMap={brushedSteelRoughnessTex}
      metalness={0.94}
      anisotropy={0.7}
    />
  );

  return (
    <group>
      <group
        position={station.equipmentPos}
        rotation={[0, rotY, 0]}
        userData={{ interactId: `bay_${station.id}` }}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${station.id}`);
        }}
      >
        <mesh position={[0, 2.85, 0.2]}>
          <planeGeometry args={[2.15, 0.72]} />
          <meshStandardMaterial
            map={signTexture}
            emissiveMap={signTexture}
            emissive="#FFFFFF"
            emissiveIntensity={0.22}
            roughness={0.3}
          />
        </mesh>

        {isHighlighted && (
          <mesh
            geometry={getRoundedBoxGeo(2.55, 2.25, 1.45, 2, 0.08)}
            position={[0.02, 1.12, -0.18]}
            userData={{ noRaycast: true }}
          >
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.15}
              side={THREE.BackSide}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Open Steel Frame Table Supporting the Vacuum Chamber */}
        <group position={[-0.36, 0, -0.15]}>
          {[
            [-0.48, 0.5, -0.42],
            [0.48, 0.5, -0.42],
            [-0.48, 0.5, 0.42],
            [0.48, 0.5, 0.42],
          ].map(([lx, ly, lz], i) => (
            <mesh key={i} position={[lx, ly, lz]} castShadow>
              <boxGeometry args={[0.065, 1.0, 0.065]} />
              {steelMat}
            </mesh>
          ))}
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <boxGeometry args={[1.08, 0.08, 0.96]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.08, 0.06, 0.96]} />
            {steelMat}
          </mesh>

          {/* Center Stainless Cylindrical Vacuum Chamber */}
          <mesh position={[0, 1.35, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.64, 28]} />
            {steelMat}
          </mesh>
          {/* Upper & Lower ConFlat Bolted Flanges */}
          {[1.05, 1.66].map((fy, idx) => (
            <mesh key={idx} position={[0, fy, 0]} castShadow>
              <cylinderGeometry args={[0.47, 0.47, 0.05, 28]} />
              {steelMat}
            </mesh>
          ))}

          {/* 3 Angled Magnetron Sputter Guns on Chamber Lid */}
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
            <group
              key={idx}
              position={[Math.cos(ang) * 0.24, 1.69, Math.sin(ang) * 0.24]}
              rotation={[Math.sin(ang) * 0.45, 0, -Math.cos(ang) * 0.45]}
            >
              <mesh position={[0, 0.14, 0]} castShadow>
                <cylinderGeometry args={[0.068, 0.082, 0.28, 16]} />
                {steelMat}
              </mesh>
              <mesh position={[0, 0.3, 0]}>
                <cylinderGeometry args={[0.052, 0.068, 0.07, 16]} />
                <meshStandardMaterial color="#B45309" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.36, 0]}>
                <cylinderGeometry args={[0.036, 0.036, 0.06, 12]} />
                <meshStandardMaterial color="#1E293B" roughness={0.45} />
              </mesh>
            </group>
          ))}

          {/* Round Glass Viewport Window Showing Purple Plasma When Running */}
          <group position={[0.16, 1.36, 0.41]} rotation={[Math.PI / 2, 0, -0.35]}>
            {/* Stainless Viewport Flange Ring */}
            <mesh>
              <cylinderGeometry args={[0.155, 0.165, 0.06, 22]} />
              {steelMat}
            </mesh>
            {/* Glowing Purple Plasma Core Visible Behind Glass */}
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.02, 20]} />
              <meshStandardMaterial
                ref={plasmaMatRef}
                color={isRunning ? '#C084FC' : '#2E1065'}
                emissive={isRunning ? '#A855F7' : '#3B0764'}
                emissiveIntensity={isRunning ? 2.1 : 0.14}
                toneMapped={false}
              />
            </mesh>
            {/* Outer Glass Lens */}
            <mesh position={[0, 0.032, 0]}>
              <cylinderGeometry args={[0.125, 0.125, 0.012, 20]} />
              <meshPhysicalMaterial
                color="#E9D5FF"
                transparent
                opacity={0.38}
                roughness={0.04}
                ior={1.52}
                clearcoat={1.0}
                depthWrite={false}
              />
            </mesh>
          </group>
          {isRunning && (
            <pointLight position={[0.16, 1.36, 0.62]} color="#C084FC" intensity={2.4} distance={2.5} />
          )}

          {/* Cylindrical Turbomolecular Pump (TMP) Beneath Main Chamber */}
          <group position={[0, 0.64, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.2, 0.18, 0.52, 20]} />
              {steelMat}
            </mesh>
            {[0.12, 0, -0.12].map((fy, i) => (
              <mesh key={i} position={[0, fy, 0]}>
                <cylinderGeometry args={[0.23, 0.23, 0.032, 20]} />
                <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.28} />
              </mesh>
            ))}
          </group>

          {/* Small Load-Lock Chamber Attached on Left Side */}
          <group position={[-0.68, 1.24, 0.04]}>
            {/* Gate Valve Connecting Tunnel */}
            <mesh position={[0.24, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 0.18, 14]} />
              {steelMat}
            </mesh>
            {/* Load-Lock Box */}
            <mesh geometry={getRoundedBoxGeo(0.36, 0.24, 0.4, 2, 0.025)} castShadow>
              {steelMat}
            </mesh>
            {/* Small Top Viewport */}
            <mesh position={[0, 0.125, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.012, 16]} />
              <meshPhysicalMaterial
                color="#BAE6FD"
                transparent
                opacity={0.45}
                roughness={0.06}
                depthWrite={false}
              />
            </mesh>
            {/* Transfer Rod */}
            <mesh position={[-0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.016, 0.016, 0.24, 10]} />
              {steelMat}
            </mesh>
          </group>
        </group>

        {/* Roughing Foreline Pipe */}
        <mesh geometry={forelinePipeGeo} castShadow>
          {steelMat}
        </mesh>

        {/* Silver Gas Piping Along Back Wall */}
        {gasManifoldGeos.map((geo, i) => (
          <mesh key={i} geometry={geo} castShadow>
            {steelMat}
          </mesh>
        ))}

        {/* Human-Height Black 19-inch Rack Control Cabinet Beside Chamber */}
        <group position={[0.88, 0.9, -0.14]}>
          <mesh geometry={getRoundedBoxGeo(0.7, 1.8, 0.72, 2, 0.03)} castShadow receiveShadow>
            <meshPhysicalMaterial color="#111827" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Glowing Front 19-Inch Instrument Modules (RF, DC, Pressure, Rotation, Throttle) */}
          <mesh position={[0, 0.02, 0.364]}>
            <planeGeometry args={[0.62, 1.66]} />
            <meshStandardMaterial
              map={rackTex}
              emissiveMap={rackTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.08}
              roughness={0.28}
              toneMapped={false}
            />
          </mesh>
          {/* Protruding Rack Handles on Left & Right */}
          {[0.68, 0.36, 0.06, -0.24, -0.54].map((ry, idx) => (
            <group key={idx} position={[0, ry, 0.38]}>
              {[-0.25, 0.25].map((hx, hi) => (
                <mesh key={hi} position={[hx, 0, 0]}>
                  <boxGeometry args={[0.018, 0.09, 0.03]} />
                  <meshPhysicalMaterial color="#CBD5E1" metalness={0.9} roughness={0.22} />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* Common 3-Tier Signal Tower on 19-inch Rack Top */}
        <SignalTower position={[0.88, 1.8, -0.02]} isRunning={isRunning} poleHeight={0.2} />
      </group>

      <SingleLoadPortDock
        position={station.loadPortPos}
        rotationY={rotY}
        interactId={`bay_${station.id}`}
        isHighlighted={isHighlighted}
        isCompleted={isCompleted}
        isNextUp={isNextUp}
        isFoupMounted={isFoupMounted}
        brushedSteelRoughnessTex={brushedSteelRoughnessTex}
        onInteractById={onInteractById}
      />
    </group>
  );
};

/* ============================================================================
 * 6. PLASMA ASHER (3번 식각 - 플라즈마 장비 애셔)
 * Enlarged microwave-style box on stand, front hinged door with small window
 * glowing purple/pink plasma inside when running, top RF matcher box, side touchscreen.
 * ============================================================================ */
export const PlasmaAsherStation: React.FC<{
  station: CleanroomStationSummary;
  rotY: number;
  isCompleted: boolean;
  isNextUp: boolean;
  isRunning: boolean;
  isFoupMounted: boolean;
  isHighlighted: boolean;
  signTexture: THREE.CanvasTexture;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteractById: (id: string) => void;
}> = ({
  station,
  rotY,
  isCompleted,
  isNextUp,
  isRunning,
  isFoupMounted,
  isHighlighted,
  signTexture,
  brushedSteelRoughnessTex,
  onInteractById,
}) => {
  const screenTex = useMemo(
    () => createEquipmentScreenTexture(station.id, station.nameKo, station.themeColor),
    [station.id, station.nameKo, station.themeColor]
  );
  const plasmaGlowRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const coaxGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [-0.18, 1.98, -0.34],
          [-0.18, 2.08, -0.52],
          [-0.18, 1.48, -0.56],
        ],
        0.024,
        14
      ),
    []
  );

  useFrame(({ clock }) => {
    if (plasmaGlowRef.current) {
      plasmaGlowRef.current.emissiveIntensity = isRunning
        ? 2.25 + Math.sin(clock.getElapsedTime() * 9.5) * 0.4
        : 0.16;
    }
  });

  return (
    <group>
      <group
        position={station.equipmentPos}
        rotation={[0, rotY, 0]}
        userData={{ interactId: `bay_${station.id}` }}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${station.id}`);
        }}
      >
        <mesh position={[0, 2.78, 0.15]}>
          <planeGeometry args={[2.15, 0.72]} />
          <meshStandardMaterial
            map={signTexture}
            emissiveMap={signTexture}
            emissive="#FFFFFF"
            emissiveIntensity={0.22}
            roughness={0.3}
          />
        </mesh>

        {isHighlighted && (
          <mesh
            geometry={getRoundedBoxGeo(1.76, 2.18, 1.18, 2, 0.08)}
            position={[0, 1.09, -0.15]}
            userData={{ noRaycast: true }}
          >
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.15}
              side={THREE.BackSide}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Lower Equipment Stand / Pump Cabinet (y: 0..0.84) */}
        <mesh
          geometry={getRoundedBoxGeo(1.58, 0.84, 1.02, 2, 0.04)}
          position={[0, 0.42, -0.15]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial color="#E2E8F0" roughness={0.28} metalness={0.3} />
        </mesh>

        {/* Enlarged Microwave-Style Box Asher Body (y: 0.84..1.66) */}
        <group position={[-0.14, 1.25, -0.14]}>
          <mesh geometry={getRoundedBoxGeo(1.18, 0.82, 0.92, 3, 0.045)} castShadow>
            <meshPhysicalMaterial
              color="#F8FAFC"
              roughness={0.22}
              metalness={0.22}
              clearcoat={0.45}
            />
          </mesh>

          {/* Front Hinged Chamber Door */}
          <mesh
            geometry={getRoundedBoxGeo(0.96, 0.68, 0.05, 2, 0.02)}
            position={[-0.04, 0, 0.47]}
            castShadow
          >
            <meshPhysicalMaterial color="#F1F5F9" roughness={0.24} metalness={0.28} />
          </mesh>
          {/* Heavy Vertical Stainless Door Handle */}
          <mesh position={[0.37, 0, 0.515]}>
            <boxGeometry args={[0.036, 0.42, 0.04]} />
            <meshPhysicalMaterial color="#CBD5E1" metalness={0.92} roughness={0.18} />
          </mesh>
          {/* Door Hinges */}
          {[-0.2, 0.2].map((hy, i) => (
            <mesh key={i} position={[-0.51, hy, 0.48]}>
              <cylinderGeometry args={[0.022, 0.022, 0.08, 10]} />
              <meshPhysicalMaterial color="#94A3B8" metalness={0.88} roughness={0.25} />
            </mesh>
          ))}

          {/* Small Rectangular Observation Window Glowing Purple/Pink Plasma Inside */}
          <mesh position={[-0.08, 0.02, 0.494]}>
            <boxGeometry args={[0.56, 0.34, 0.02]} />
            <meshStandardMaterial color="#1E293B" roughness={0.35} />
          </mesh>
          <mesh position={[-0.08, 0.02, 0.5]}>
            <planeGeometry args={[0.48, 0.27]} />
            <meshStandardMaterial
              ref={plasmaGlowRef}
              color={isRunning ? '#F472B6' : '#3B0764'}
              emissive={isRunning ? '#EC4899' : '#4C1D95'}
              emissiveIntensity={isRunning ? 2.25 : 0.16}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[-0.08, 0.02, 0.508]}>
            <boxGeometry args={[0.5, 0.29, 0.01]} />
            <meshPhysicalMaterial
              color="#FBCFE8"
              transparent
              opacity={0.32}
              roughness={0.05}
              clearcoat={1.0}
              depthWrite={false}
            />
          </mesh>
          {isRunning && (
            <pointLight position={[-0.08, 0.02, 0.72]} color="#EC4899" intensity={2.4} distance={2.5} />
          )}
        </group>

        {/* Top RF Matcher Box (RF 매처 상자) */}
        <group position={[-0.14, 1.84, -0.18]}>
          <mesh geometry={getRoundedBoxGeo(0.58, 0.34, 0.48, 2, 0.025)} castShadow>
            <meshPhysicalMaterial
              color="#CBD5E1"
              metalness={0.85}
              roughness={0.24}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
          <mesh position={[0, 0, 0.242]}>
            <boxGeometry args={[0.38, 0.05, 0.015]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh position={[-0.12, 0, 0.252]}>
            <sphereGeometry args={[0.015, 10, 10]} />
            <meshStandardMaterial
              color={isRunning ? '#22C55E' : '#FACC15'}
              emissive={isRunning ? '#22C55E' : '#FACC15'}
              emissiveIntensity={1.4}
              toneMapped={false}
            />
          </mesh>
        </group>
        {/* RF Coax Cable into Back */}
        <mesh geometry={coaxGeo} castShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.6} />
        </mesh>

        {/* Side Touchscreen Console */}
        <group position={[0.62, 1.24, 0.24]} rotation={[-0.22, -0.16, 0]}>
          <mesh position={[0, -0.24, -0.08]}>
            <cylinderGeometry args={[0.032, 0.038, 0.34, 12]} />
            <meshPhysicalMaterial color="#94A3B8" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh geometry={getRoundedBoxGeo(0.42, 0.32, 0.045, 2, 0.018)} castShadow>
            <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[0.37, 0.26]} />
            <meshStandardMaterial
              map={screenTex}
              emissiveMap={screenTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.2}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Common 3-Tier Signal Tower */}
        <SignalTower position={[0.62, 1.66, -0.22]} isRunning={isRunning} poleHeight={0.24} />
      </group>

      <SingleLoadPortDock
        position={station.loadPortPos}
        rotationY={rotY}
        interactId={`bay_${station.id}`}
        isHighlighted={isHighlighted}
        isCompleted={isCompleted}
        isNextUp={isNextUp}
        isFoupMounted={isFoupMounted}
        brushedSteelRoughnessTex={brushedSteelRoughnessTex}
        onInteractById={onInteractById}
      />
    </group>
  );
};

/* ============================================================================
 * 7. OPTICAL INSPECTION MICROSCOPE (8번 검사 - 광학 현미경)
 * Heavy base stand, wide X-Y stage with wafer, revolving objective nosepiece
 * (revolver) with multiple color-coded lenses, top reflected illumination,
 * and a large widescreen monitor beside it.
 * ============================================================================ */
export const OpticalMicroscopeStation: React.FC<{
  station: CleanroomStationSummary;
  rotY: number;
  isCompleted: boolean;
  isNextUp: boolean;
  isRunning: boolean;
  isFoupMounted: boolean;
  isHighlighted: boolean;
  signTexture: THREE.CanvasTexture;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteractById: (id: string) => void;
}> = ({
  station,
  rotY,
  isCompleted,
  isNextUp,
  isRunning,
  isFoupMounted,
  isHighlighted,
  signTexture,
  brushedSteelRoughnessTex,
  onInteractById,
}) => {
  const monitorTex = useMemo(() => createMicroscopeScreenTexture(), []);
  const revolverRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (revolverRef.current && isRunning) {
      revolverRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.6) * 0.15;
    }
  });

  const objectives = [
    { ang: 0, ring: '#EF4444', h: 0.095 }, // 5x Red
    { ang: (Math.PI * 2) / 5, ring: '#EAB308', h: 0.105 }, // 10x Yellow
    { ang: (Math.PI * 4) / 5, ring: '#22C55E', h: 0.115 }, // 20x Green
    { ang: (Math.PI * 6) / 5, ring: '#38BDF8', h: 0.125 }, // 50x Blue
    { ang: (Math.PI * 8) / 5, ring: '#F8FAFC', h: 0.13 }, // 100x White
  ];

  return (
    <group>
      <group
        position={station.equipmentPos}
        rotation={[0, rotY, 0]}
        userData={{ interactId: `bay_${station.id}` }}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${station.id}`);
        }}
      >
        <mesh position={[0, 2.65, 0.15]}>
          <planeGeometry args={[2.15, 0.72]} />
          <meshStandardMaterial
            map={signTexture}
            emissiveMap={signTexture}
            emissive="#FFFFFF"
            emissiveIntensity={0.22}
            roughness={0.3}
          />
        </mesh>

        {isHighlighted && (
          <mesh
            geometry={getRoundedBoxGeo(1.88, 1.98, 1.24, 2, 0.08)}
            position={[0, 0.99, -0.14]}
            userData={{ noRaycast: true }}
          >
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.15}
              side={THREE.BackSide}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Heavy Vibration-Isolated Inspection Bench (y: 0..0.86) */}
        {[
          [-0.72, 0.41, -0.45],
          [0.72, 0.41, -0.45],
          [-0.72, 0.41, 0.25],
          [0.72, 0.41, 0.25],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.048, 0.055, 0.82, 14]} />
            <meshPhysicalMaterial
              color="#CBD5E1"
              metalness={0.9}
              roughness={0.22}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
        ))}
        <mesh
          geometry={getRoundedBoxGeo(1.74, 0.08, 1.02, 2, 0.02)}
          position={[0, 0.84, -0.1]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial color="#E2E8F0" roughness={0.24} metalness={0.28} clearcoat={0.4} />
        </mesh>

        {/* Optical Microscope Assembly on Left/Center of Bench (x = -0.34, y = 0.88) */}
        <group position={[-0.34, 0.88, -0.06]}>
          {/* Heavy Die-Cast Base Stand (무거운 받침대) */}
          <mesh
            geometry={getRoundedBoxGeo(0.46, 0.12, 0.56, 2, 0.02)}
            position={[0, 0.06, 0]}
            castShadow
          >
            <meshPhysicalMaterial color="#1E293B" roughness={0.34} metalness={0.62} />
          </mesh>
          {/* Rear Curved C-Arm Microscope Column */}
          <mesh
            geometry={getRoundedBoxGeo(0.24, 0.72, 0.22, 2, 0.025)}
            position={[0, 0.46, -0.18]}
            castShadow
          >
            <meshPhysicalMaterial color="#F1F5F9" roughness={0.26} metalness={0.32} />
          </mesh>
          <mesh
            geometry={getRoundedBoxGeo(0.22, 0.16, 0.36, 2, 0.02)}
            position={[0, 0.74, -0.04]}
            castShadow
          >
            <meshPhysicalMaterial color="#F1F5F9" roughness={0.26} metalness={0.32} />
          </mesh>

          {/* Wide Motorized X-Y Wafer Stage (넓은 스테이지) */}
          <group position={[0, 0.25, 0.06]}>
            <mesh geometry={getRoundedBoxGeo(0.58, 0.036, 0.52, 2, 0.012)} castShadow>
              <meshStandardMaterial color="#0F172A" roughness={0.36} metalness={0.65} />
            </mesh>
            {/* Coaxial X/Y Stage Adjustment Rod */}
            <mesh position={[0.31, -0.03, 0.18]} rotation={[0.3, 0, -0.25]}>
              <cylinderGeometry args={[0.014, 0.016, 0.2, 12]} />
              <meshPhysicalMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Silicon Wafer on Wide Stage */}
            <mesh position={[0, 0.022, 0]}>
              <cylinderGeometry args={[0.135, 0.135, 0.008, 26]} />
              <meshPhysicalMaterial
                color="#60A5FA"
                metalness={0.86}
                roughness={0.12}
                iridescence={0.65}
              />
            </mesh>
          </group>

          {/* Revolving Nosepiece Turret (리볼버) with 5 Objective Lenses */}
          <group position={[0, 0.54, 0.06]}>
            <group ref={revolverRef}>
              <mesh rotation={[0.18, 0, 0]} castShadow>
                <cylinderGeometry args={[0.095, 0.11, 0.045, 22]} />
                <meshPhysicalMaterial color="#334155" metalness={0.75} roughness={0.28} />
              </mesh>
              {objectives.map((obj, idx) => (
                <group
                  key={idx}
                  position={[Math.sin(obj.ang) * 0.068, -0.04, Math.cos(obj.ang) * 0.068]}
                  rotation={[Math.cos(obj.ang) * 0.22, 0, -Math.sin(obj.ang) * 0.22]}
                >
                  <mesh position={[0, -obj.h * 0.5, 0]}>
                    <cylinderGeometry args={[0.018, 0.014, obj.h, 14]} />
                    <meshPhysicalMaterial color="#CBD5E1" metalness={0.94} roughness={0.18} />
                  </mesh>
                  <mesh position={[0, -obj.h * 0.35, 0]}>
                    <cylinderGeometry args={[0.0195, 0.0195, 0.016, 14]} />
                    <meshStandardMaterial color={obj.ring} roughness={0.25} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Binocular Observation Eyepieces Tilted Forward */}
            <group position={[0, 0.22, 0.06]}>
              {[-0.042, 0.042].map((ex, i) => (
                <mesh key={i} position={[ex, 0.04, 0.09]} rotation={[0.78, 0, 0]}>
                  <cylinderGeometry args={[0.022, 0.024, 0.15, 14]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.4} metalness={0.35} />
                </mesh>
              ))}
            </group>
          </group>

          {/* Top Reflected Epi-Illumination Arm & Lamp Housing (반사형 조명) */}
          <group position={[0, 0.65, -0.18]}>
            <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.048, 0.048, 0.3, 16]} />
              <meshPhysicalMaterial color="#E2E8F0" metalness={0.78} roughness={0.24} />
            </mesh>
            <mesh position={[0, 0, -0.3]} castShadow>
              <boxGeometry args={[0.14, 0.15, 0.14]} />
              <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.6} />
            </mesh>
          </group>
          {/* Bright Epi-Illumination Light Beam Shining Down onto the Wafer */}
          <mesh position={[0, 0.34, 0.06]}>
            <coneGeometry args={[0.065, 0.14, 18, 1, true]} />
            <meshBasicMaterial
              color="#FEF9C3"
              transparent
              opacity={isRunning ? 0.42 : 0.2}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {isRunning && (
            <pointLight position={[0, 0.4, 0.08]} color="#FEF08A" intensity={1.6} distance={1.6} />
          )}
        </group>

        {/* Large Widescreen Inspection Monitor Beside Microscope */}
        <group position={[0.46, 1.24, -0.06]} rotation={[0, -0.18, 0]}>
          <mesh position={[0, -0.26, -0.04]}>
            <cylinderGeometry args={[0.032, 0.045, 0.24, 14]} />
            <meshPhysicalMaterial color="#334155" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.355, 0]}>
            <boxGeometry args={[0.3, 0.025, 0.22]} />
            <meshStandardMaterial color="#1E293B" roughness={0.35} />
          </mesh>
          <mesh geometry={getRoundedBoxGeo(0.76, 0.48, 0.045, 2, 0.02)} castShadow>
            <meshStandardMaterial color="#0F172A" roughness={0.32} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[0.7, 0.42]} />
            <meshPhysicalMaterial
              map={monitorTex}
              emissiveMap={monitorTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.25}
              roughness={0.12}
              clearcoat={0.85}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Common 3-Tier Signal Tower */}
        <SignalTower position={[0.72, 0.88, -0.42]} isRunning={isRunning} poleHeight={0.65} />
      </group>

      <SingleLoadPortDock
        position={station.loadPortPos}
        rotationY={rotY}
        interactId={`bay_${station.id}`}
        isHighlighted={isHighlighted}
        isCompleted={isCompleted}
        isNextUp={isNextUp}
        isFoupMounted={isFoupMounted}
        brushedSteelRoughnessTex={brushedSteelRoughnessTex}
        onInteractById={onInteractById}
      />
    </group>
  );
};
