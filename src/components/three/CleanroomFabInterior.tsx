import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  CharacterProfile,
  FAB_BAYS,
  FabBayDefinition,
  FabBayId,
  GowningItemId,
  MAP_BOUNDS,
  SENIOR_ENGINEER,
} from '../../data/processSteps';
import {
  createCleanroomFloorTexture,
  createEsdGroundMarkTexture,
  createSafetyStripeTexture,
  createSignageTexture,
  createWallEnvPanelTexture,
} from '../../three/proceduralTextures';
import { CuteCharacter } from './CuteCharacter';

interface CleanroomFabInteriorProps {
  hasFoup: boolean;
  mountedBayId: FabBayId | null;
  completedBays: FabBayId[];
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  activePromptId: string | null;
  onInteractById: (targetId: string) => void;
}

const FAB_NPC_PROFILE: CharacterProfile = {
  name: SENIOR_ENGINEER.fabNpcNameKo,
  skinToneId: 'porcelain',
  hairStyle: 'tied',
  hairColorId: 'charcoal',
};

const FULL_GEAR: GowningItemId[] = [
  'slippers',
  'hairnet',
  'mask',
  'hood',
  'smock',
  'boots',
  'gloves',
];

const DOWNFLOW_COUNT = 84;
const _downDummy = new THREE.Object3D();

/**
 * Translucent HEPA/ULPA Downflow Air Particles drifting from Ceiling FFUs to Conductive Floor.
 */
const DownflowAirParticles: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo(() => {
    const arr: { x: number; z: number; phase: number; speed: number }[] = [];
    for (let i = 0; i < DOWNFLOW_COUNT; i++) {
      const z = -3.2 - ((i * 39) % 330) / 10;
      const lane = i % 3;
      const x =
        lane === 0
          ? -1.6 + ((i * 17) % 32) / 10
          : lane === 1
            ? -6.6 + ((i * 23) % 40) / 10
            : 3.4 + ((i * 29) % 40) / 10;
      arr.push({
        x,
        z,
        phase: (i / DOWNFLOW_COUNT) * 3.2,
        speed: 0.9 + ((i * 13) % 7) * 0.12,
      });
    }
    return arr;
  }, []);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < DOWNFLOW_COUNT; i++) {
      const s = seeds[i];
      const progress = ((t * s.speed + s.phase) % 3.2) / 3.2;
      const y = 3.45 - progress * 3.25;
      const fade = Math.sin(progress * Math.PI);
      _downDummy.position.set(s.x, y, s.z);
      _downDummy.scale.set(0.025, 0.22 * fade + 0.04, 0.025);
      _downDummy.updateMatrix();
      mesh.setMatrixAt(i, _downDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, DOWNFLOW_COUNT]}
      frustumCulled={false}
    >
      <capsuleGeometry args={[0.35, 1.0, 4, 6]} />
      <meshBasicMaterial color="#BAE6FD" transparent opacity={0.34} depthWrite={false} />
    </instancedMesh>
  );
};

/**
 * Animated Ceiling OHT (Overhead Hoist Transport) Vehicles gliding along the spine rail carrying FOUPs.
 */
const OhtRailSystem: React.FC = () => {
  const oht1Ref = useRef<THREE.Group>(null);
  const oht2Ref = useRef<THREE.Group>(null);
  const oht3Ref = useRef<THREE.Group>(null);

  const updateOhtOnLoop = (group: THREE.Group | null, t: number, offset: number) => {
    if (!group) return;
    // Track loop along X = ±0.95, Z from -4.5 to -31.5
    const u = ((t * 0.11 + offset) % 1 + 1) % 1;
    let x = 0;
    let z = -4.5;
    let yaw = 0;

    if (u < 0.42) {
      // Going down (-Z) on left rail X = -0.95
      const p = u / 0.42;
      x = -0.95;
      z = -4.5 - p * 27.0;
      yaw = Math.PI;
    } else if (u < 0.5) {
      // Turning U-bend at far end
      const p = (u - 0.42) / 0.08;
      const ang = Math.PI + p * Math.PI;
      x = Math.cos(ang) * 0.95;
      z = -31.5 + Math.sin(ang) * 0.95;
      yaw = Math.PI + p * Math.PI;
    } else if (u < 0.92) {
      // Returning (+Z) on right rail X = +0.95
      const p = (u - 0.5) / 0.42;
      x = 0.95;
      z = -31.5 + p * 27.0;
      yaw = 0;
    } else {
      // Turning U-bend near Air Shower exit
      const p = (u - 0.92) / 0.08;
      const ang = p * Math.PI;
      x = Math.cos(ang) * 0.95;
      z = -4.5 + Math.sin(ang) * 0.95;
      yaw = p * Math.PI;
    }

    group.position.set(x, 3.05, z);
    group.rotation.y = yaw;
  };

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    updateOhtOnLoop(oht1Ref.current, t, 0);
    updateOhtOnLoop(oht2Ref.current, t, 0.33);
    updateOhtOnLoop(oht3Ref.current, t, 0.66);
  });

  const renderOhtCarriage = (ref: React.RefObject<THREE.Group | null>, color: string) => (
    <group ref={ref}>
      {/* Upper Rail Carriage */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[0.38, 0.14, 0.58]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.4} />
      </mesh>
      {/* Status Light */}
      <mesh position={[0, 0.14, 0.3]}>
        <boxGeometry args={[0.18, 0.05, 0.03]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {/* Hoist Gripper Arms */}
      <mesh position={[-0.18, -0.05, 0]}>
        <boxGeometry args={[0.04, 0.28, 0.12]} />
        <meshStandardMaterial color="#64748B" roughness={0.4} />
      </mesh>
      <mesh position={[0.18, -0.05, 0]}>
        <boxGeometry args={[0.04, 0.28, 0.12]} />
        <meshStandardMaterial color="#64748B" roughness={0.4} />
      </mesh>
      {/* Carried FOUP Pod */}
      <mesh position={[0, -0.18, 0]} castShadow>
        <boxGeometry args={[0.32, 0.28, 0.3]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.18, 0.155]}>
        <boxGeometry args={[0.22, 0.18, 0.02]} />
        <meshBasicMaterial color="#38BDF8" />
      </mesh>
    </group>
  );

  return (
    <group>
      {/* Left & Right Overhead Monorail Beams */}
      <mesh position={[-0.95, 3.24, -18.0]}>
        <boxGeometry args={[0.1, 0.08, 27.4]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.3} metalness={0.55} />
      </mesh>
      <mesh position={[0.95, 3.24, -18.0]}>
        <boxGeometry args={[0.1, 0.08, 27.4]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.3} metalness={0.55} />
      </mesh>
      {/* End Loop Connectors */}
      <mesh position={[0, 3.24, -4.5]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.95, 0.05, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.3} metalness={0.55} />
      </mesh>
      <mesh position={[0, 3.24, -31.5]} rotation={[Math.PI / 2, 0, Math.PI]}>
        <torusGeometry args={[0.95, 0.05, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.3} metalness={0.55} />
      </mesh>

      {renderOhtCarriage(oht1Ref, '#38BDF8')}
      {renderOhtCarriage(oht2Ref, '#34D399')}
      {renderOhtCarriage(oht3Ref, '#FBBF24')}
    </group>
  );
};

interface BayStationProps {
  bay: FabBayDefinition;
  isCompleted: boolean;
  isNextUp: boolean;
  isFoupMounted: boolean;
  isHighlighted: boolean;
  signTexture: THREE.CanvasTexture;
  photoFloorTex: THREE.CanvasTexture;
  groundMarkTex: THREE.CanvasTexture;
  onInteractById: (targetId: string) => void;
}

const BayStation: React.FC<BayStationProps> = ({
  bay,
  isCompleted,
  isNextUp,
  isFoupMounted,
  isHighlighted,
  signTexture,
  photoFloorTex,
  groundMarkTex,
  onInteractById,
}) => {
  // Determine Load Port rotation facing corridor
  const rotY =
    bay.side === 'left' ? Math.PI / 2 : bay.side === 'right' ? -Math.PI / 2 : 0;

  const signPos: [number, number, number] =
    bay.side === 'left'
      ? [-2.85, 2.7, bay.bayCenter[2]]
      : bay.side === 'right'
        ? [2.85, 2.7, bay.bayCenter[2]]
        : [0, 2.7, -30.9];

  const signRotY =
    bay.side === 'left' ? Math.PI / 2 : bay.side === 'right' ? -Math.PI / 2 : 0;

  return (
    <group>
      {/* Bay Floor Zone (Yellow Safe-Light Floor for Photo Bay) */}
      {bay.isYellowLight && (
        <group>
          <mesh
            position={[bay.bayCenter[0], 0.012, bay.bayCenter[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[5.6, 5.8]} />
            <meshStandardMaterial map={photoFloorTex} roughness={0.45} />
          </mesh>
          {/* Yellow Safe-Light Glow */}
          <pointLight
            position={[bay.bayCenter[0], 2.7, bay.bayCenter[2]]}
            color="#FDE047"
            intensity={4.2}
            distance={10}
          />
          {/* Yellow Ceiling Safe-Light FFU Panel */}
          <mesh position={[bay.bayCenter[0], 3.5, bay.bayCenter[2]]}>
            <boxGeometry args={[3.4, 0.08, 3.6]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          {/* Yellow Wall Light Strip */}
          <mesh position={[-8.44, 2.35, bay.bayCenter[2]]}>
            <boxGeometry args={[0.06, 0.25, 4.4]} />
            <meshBasicMaterial color="#FACC15" />
          </mesh>
          {/* Amber Glass Curtain separating Photo Bay from White Light Corridor */}
          <mesh position={[-2.82, 2.2, bay.bayCenter[2]]}>
            <boxGeometry args={[0.06, 1.0, 5.4]} />
            <meshStandardMaterial
              color="#FBBF24"
              transparent
              opacity={0.5}
              roughness={0.15}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* ESD Grounding Decal at Bay Entrance */}
      <mesh
        position={[
          bay.side === 'left' ? -2.35 : bay.side === 'right' ? 2.35 : 0,
          0.015,
          bay.side === 'end' ? -30.5 : bay.bayCenter[2],
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[0.75, 0.75]} />
        <meshBasicMaterial map={groundMarkTex} polygonOffset polygonOffsetFactor={-1} />
      </mesh>

      {/* Bay Entrance Overhead Korean + English Sign */}
      <mesh position={signPos} rotation={[0, signRotY, 0]}>
        <planeGeometry args={[2.6, 0.92]} />
        <meshBasicMaterial map={signTexture} />
      </mesh>

      {/* Bay Equipment Silhouette (3-6 Part Composite Low-Poly Fab Tool) */}
      <group
        position={bay.equipmentPos}
        rotation={[0, rotY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${bay.id}`);
        }}
      >
        {/* Main Equipment Body */}
        <mesh position={[0, 1.15, -0.45]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 2.3, 1.75]} />
          <meshStandardMaterial
            color={bay.isYellowLight ? '#FEF3C7' : '#F8FAFC'}
            roughness={0.38}
            metalness={0.1}
          />
        </mesh>
        {/* Colored Process Accent Band */}
        <mesh position={[0, 2.12, 0.43]}>
          <boxGeometry args={[2.52, 0.22, 0.04]} />
          <meshBasicMaterial color={bay.themeColor} />
        </mesh>
        {/* Top Process Chamber / Dome / Tower Detail */}
        {bay.id === 'deposition' || bay.id === 'etching' || bay.id === 'ion_implant' ? (
          <mesh position={[0, 2.55, -0.45]} castShadow>
            <cylinderGeometry args={[0.62, 0.72, 0.55, 18]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.3} metalness={0.45} />
          </mesh>
        ) : bay.id === 'cmp' ? (
          <group position={[0, 2.38, -0.4]}>
            <mesh position={[-0.45, 0, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.18, 20]} />
              <meshStandardMaterial color="#5EEAD4" roughness={0.35} />
            </mesh>
            <mesh position={[0.45, 0, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.18, 20]} />
              <meshStandardMaterial color="#99F6E4" roughness={0.35} />
            </mesh>
          </group>
        ) : bay.id === 'photo' ? (
          <mesh position={[0, 2.65, -0.45]} castShadow>
            <boxGeometry args={[1.4, 0.7, 1.1]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.35} />
          </mesh>
        ) : (
          <mesh position={[0, 2.52, -0.45]} castShadow>
            <boxGeometry args={[1.6, 0.45, 1.1]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.2} />
          </mesh>
        )}

        {/* Front Observation Window */}
        <mesh position={[-0.22, 1.38, 0.44]}>
          <boxGeometry args={[1.25, 0.78, 0.04]} />
          <meshStandardMaterial
            color={bay.isYellowLight ? '#FDE047' : '#BAE6FD'}
            transparent
            opacity={0.48}
            roughness={0.12}
          />
        </mesh>

        {/* Equipment Front Control Panel: Green MAIN ON + Red OFF + Yellow-Covered Red E-Stop (EMO) */}
        <group position={[0.88, 1.18, 0.45]}>
          {/* Control Panel Housing */}
          <mesh castShadow>
            <boxGeometry args={[0.48, 0.34, 0.06]} />
            <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.35} />
          </mesh>
          {/* Green MAIN ON Button */}
          <mesh position={[-0.14, 0.06, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 0.03, 14]} />
            <meshBasicMaterial color="#10B981" />
          </mesh>
          {/* Red OFF Button */}
          <mesh position={[-0.14, -0.06, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 0.03, 14]} />
            <meshBasicMaterial color="#EF4444" />
          </mesh>
          {/* Yellow Safety Shroud / Cover */}
          <mesh position={[0.1, 0, 0.045]}>
            <boxGeometry args={[0.18, 0.22, 0.05]} />
            <meshStandardMaterial
              color="#FACC15"
              transparent
              opacity={0.78}
              roughness={0.25}
            />
          </mesh>
          {/* Red Mushroom Emergency Stop (EMO) inside Yellow Cover */}
          <mesh position={[0.1, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.052, 0.042, 0.045, 16]} />
            <meshBasicMaterial color="#DC2626" />
          </mesh>
        </group>
      </group>

      {/* Interactive Load Port Dock (로드포트) */}
      <group
        position={bay.loadPortPos}
        rotation={[0, rotY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${bay.id}`);
        }}
      >
        {/* Load Port Pedestal */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.82, 0.9, 0.72]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.25} />
        </mesh>
        {/* Top FOUP Docking Plate */}
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[0.68, 0.05, 0.58]} />
          <meshStandardMaterial color="#64748B" roughness={0.35} metalness={0.5} />
        </mesh>
        {/* Status LED Strip */}
        <mesh position={[0, 0.82, 0.37]}>
          <boxGeometry args={[0.56, 0.08, 0.03]} />
          <meshBasicMaterial
            color={isCompleted ? '#10B981' : isNextUp ? '#0EA5E9' : '#94A3B8'}
          />
        </mesh>

        {/* Mounted 3D FOUP Pod while running or resting on Load Port */}
        {isFoupMounted && (
          <group position={[0, 1.14, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.38, 0.36, 0.34]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.175]}>
              <boxGeometry args={[0.26, 0.24, 0.02]} />
              <meshBasicMaterial color="#38BDF8" />
            </mesh>
          </group>
        )}

        {/* Floor Interaction Ring */}
        <mesh position={[0, 0.02, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.54, 24]} />
          <meshBasicMaterial
            color={
              isCompleted
                ? '#10B981'
                : isHighlighted
                  ? '#0284C7'
                  : isNextUp
                    ? '#38BDF8'
                    : '#CBD5E1'
            }
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      </group>
    </group>
  );
};

const ChemicalCabinetStation: React.FC<{
  chemicalQuizDone: boolean;
  isHighlighted: boolean;
  onInteract: () => void;
}> = ({ chemicalQuizDone, isHighlighted, onInteract }) => {
  const fanRef = useRef<THREE.Group>(null);
  const cabinetSignTex = useMemo(
    () =>
      createSignageTexture('시약장 · MSDS & GHS', 'Chemical Cabinet · Exhaust', {
        bgColor: '#FFFBEB',
        borderColor: '#F59E0B',
        titleColor: '#78350F',
        subtitleColor: '#B45309',
        badgeText: 'SAFETY',
        badgeBg: '#D97706',
      }),
    []
  );

  useFrame((_, delta) => {
    if (fanRef.current) {
      fanRef.current.rotation.y += delta * 6.5;
    }
  });

  return (
    <group
      position={MAP_BOUNDS.locations.chemicalCabinet}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      {/* Main Metal Cabinet Body */}
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.25, 2.1, 0.6]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.4} metalness={0.15} />
      </mesh>
      {/* Yellow Hazard Top Header */}
      <mesh position={[0, 2.16, 0]} castShadow>
        <boxGeometry args={[1.3, 0.14, 0.64]} />
        <meshStandardMaterial color="#FBBF24" roughness={0.4} />
      </mesh>
      {/* Translucent Glass Window Front */}
      <mesh position={[0, 1.25, 0.305]}>
        <boxGeometry args={[0.96, 1.15, 0.03]} />
        <meshStandardMaterial
          color="#E0F2FE"
          transparent
          opacity={0.42}
          roughness={0.15}
        />
      </mesh>
      {/* Reagent Bottles visible inside */}
      <mesh position={[-0.28, 0.92, 0.12]}>
        <cylinderGeometry args={[0.07, 0.07, 0.24, 12]} />
        <meshStandardMaterial color="#B45309" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.92, 0.12]}>
        <cylinderGeometry args={[0.07, 0.07, 0.26, 12]} />
        <meshStandardMaterial color="#0284C7" roughness={0.35} />
      </mesh>
      <mesh position={[0.28, 0.92, 0.12]}>
        <cylinderGeometry args={[0.07, 0.07, 0.22, 12]} />
        <meshStandardMaterial color="#7C3AED" roughness={0.35} />
      </mesh>
      {/* GHS Red Diamond Plaque on lower door */}
      <mesh position={[0, 0.45, 0.315]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.24, 0.24, 0.02]} />
        <meshBasicMaterial color="#DC2626" />
      </mesh>
      <mesh position={[0, 0.45, 0.326]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.17, 0.17, 0.01]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      {/* Top Exhaust Fan Housing & Duct */}
      <mesh position={[0, 2.42, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.24, 0.38, 16]} />
        <meshStandardMaterial color="#64748B" roughness={0.35} metalness={0.45} />
      </mesh>
      {/* Spinning Exhaust Fan Blades */}
      <group ref={fanRef} position={[0, 2.63, 0]}>
        <mesh>
          <boxGeometry args={[0.34, 0.03, 0.07]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.3} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.34, 0.03, 0.07]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.3} />
        </mesh>
      </group>
      {/* Overhead Signage */}
      <mesh position={[0, 2.95, 0.12]}>
        <planeGeometry args={[1.5, 0.55]} />
        <meshBasicMaterial map={cabinetSignTex} />
      </mesh>
      {/* Floor Interaction Ring */}
      <mesh position={[0, 0.02, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.54, 24]} />
        <meshBasicMaterial
          color={
            chemicalQuizDone
              ? '#10B981'
              : isHighlighted
                ? '#D97706'
                : '#F59E0B'
          }
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
    </group>
  );
};

export const CleanroomFabInterior: React.FC<CleanroomFabInteriorProps> = ({
  hasFoup,
  mountedBayId,
  completedBays,
  activeBayOrder,
  chemicalQuizDone,
  activePromptId,
  onInteractById,
}) => {
  const corridorFloorTex = useMemo(() => {
    const tex = createCleanroomFloorTexture('corridor');
    tex.repeat.set(3, 12);
    return tex;
  }, []);

  const bayFloorTex = useMemo(() => {
    const tex = createCleanroomFloorTexture('corridor');
    tex.repeat.set(2, 2);
    return tex;
  }, []);

  const photoFloorTex = useMemo(() => {
    const tex = createCleanroomFloorTexture('photo');
    tex.repeat.set(2, 2);
    return tex;
  }, []);

  const groundMarkTex = useMemo(() => createEsdGroundMarkTexture(), []);
  const envPanelTex = useMemo(() => createWallEnvPanelTexture(), []);
  const safetyTapeTex = useMemo(() => {
    const tex = createSafetyStripeTexture('#BAE6FD', '#334155');
    tex.repeat.set(16, 1);
    return tex;
  }, []);

  const baySignTextures = useMemo(() => {
    const map: Record<string, THREE.CanvasTexture> = {};
    FAB_BAYS.forEach((bay) => {
      map[bay.id] = createSignageTexture(
        `${String(bay.order).padStart(2, '0')}. ${bay.nameKo}`,
        bay.nameEn,
        {
          bgColor: bay.isYellowLight ? '#FEF9C3' : '#FFFFFF',
          borderColor: bay.themeColor,
          titleColor: bay.isYellowLight ? '#92400E' : '#0F172A',
          subtitleColor: bay.isYellowLight ? '#B45309' : '#475569',
          badgeText: bay.isYellowLight ? 'YELLOW LIGHT' : `PROCESS 0${bay.order}`,
          badgeBg: bay.themeColor,
        }
      );
    });
    return map;
  }, []);

  const foupWithNpc = !hasFoup && completedBays.length === 0 && mountedBayId === null;

  return (
    <group>
      {/* ==================== CENTRAL LONG CORRIDOR (SPINE BAY) ==================== */}
      {/* Corridor Conductive ESD Floor (Z: -2.3 to -37.2, X: -2.8 to 2.8) */}
      <mesh position={[0, 0, -19.75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.8, 35.0]} />
        <meshStandardMaterial map={corridorFloorTex} roughness={0.42} metalness={0.12} />
      </mesh>

      {/* Left & Right Bay Wing Floors */}
      {[-7.0, -14.0, -21.0, -28.0].map((zPos, i) => (
        <group key={i}>
          <mesh position={[-5.7, 0, zPos]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[5.8, 6.0]} />
            <meshStandardMaterial map={bayFloorTex} roughness={0.45} metalness={0.1} />
          </mesh>
          <mesh position={[5.7, 0, zPos]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[5.8, 6.0]} />
            <meshStandardMaterial map={bayFloorTex} roughness={0.45} metalness={0.1} />
          </mesh>
        </group>
      ))}
      {/* End EDS Test Bay Floor */}
      <mesh position={[0, 0, -34.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7.4, 6.2]} />
        <meshStandardMaterial map={bayFloorTex} roughness={0.45} metalness={0.1} />
      </mesh>

      {/* Corridor Safety / Walkway Border Stripes */}
      <mesh position={[-2.25, 0.014, -17.5]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[28.5, 0.16]} />
        <meshBasicMaterial map={safetyTapeTex} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh position={[2.25, 0.014, -17.5]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[28.5, 0.16]} />
        <meshBasicMaterial map={safetyTapeTex} polygonOffset polygonOffsetFactor={-1} />
      </mesh>

      {/* Outer Cleanroom Walls */}
      {/* Left Bay Outer Wall (X = -8.6) */}
      <mesh position={[-8.6, 1.85, -18.0]} receiveShadow>
        <boxGeometry args={[0.25, 3.7, 32.0]} />
        <meshStandardMaterial color="#EFF6FF" roughness={0.65} />
      </mesh>
      {/* Right Bay Outer Wall (X = 8.6) */}
      <mesh position={[8.6, 1.85, -18.0]} receiveShadow>
        <boxGeometry args={[0.25, 3.7, 32.0]} />
        <meshStandardMaterial color="#EFF6FF" roughness={0.65} />
      </mesh>
      {/* Far End Wall (Z = -37.2) */}
      <mesh position={[0, 1.85, -37.2]} receiveShadow>
        <boxGeometry args={[17.5, 3.7, 0.25]} />
        <meshStandardMaterial color="#DBEAFE" roughness={0.6} />
      </mesh>

      {/* Partition Pillars between Bays along Left/Right Corridor Edges */}
      {[-3.6, -10.5, -17.5, -24.5, -31.2].map((zPos, i) => (
        <group key={i}>
          <mesh position={[-2.85, 1.85, zPos]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 3.7, 1.0]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.55} />
          </mesh>
          <mesh position={[2.85, 1.85, zPos]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 3.7, 1.0]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.55} />
          </mesh>
        </group>
      ))}
      {/* Divider walls between adjacent bays on same side */}
      {[-10.5, -17.5, -24.5, -31.2].map((zPos, i) => (
        <group key={i}>
          <mesh position={[-5.7, 1.85, zPos]} receiveShadow>
            <boxGeometry args={[5.7, 3.7, 0.2]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.65} />
          </mesh>
          <mesh position={[5.7, 1.85, zPos]} receiveShadow>
            <boxGeometry args={[5.7, 3.7, 0.2]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* ==================== CEILING FFU (HEPA/ULPA FILTER GRID) ==================== */}
      {[-5.0, -9.0, -13.0, -17.0, -21.0, -25.0, -29.0, -33.0].map((zPos, i) => (
        <group key={i} position={[0, 3.55, zPos]}>
          {/* Central Corridor FFU Module */}
          <mesh>
            <boxGeometry args={[4.2, 0.1, 2.4]} />
            <meshBasicMaterial color="#F0F9FF" />
          </mesh>
          <mesh position={[0, -0.055, 0]}>
            <boxGeometry args={[3.8, 0.02, 2.0]} />
            <meshBasicMaterial color="#E0F2FE" />
          </mesh>
        </group>
      ))}
      {/* Translucent Downflow Clean Air Particles */}
      <DownflowAirParticles />

      {/* Ceiling OHT (Overhead Hoist Transport) Monorail & FOUP Carriers */}
      <OhtRailSystem />

      {/* ==================== WALL REAL-TIME ENVIRONMENTAL PANEL ==================== */}
      <group
        position={[2.55, 1.65, -3.6]}
        rotation={[0, -Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById('env_panel');
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[2.1, 1.4, 0.1]} />
          <meshStandardMaterial color="#1E293B" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[1.95, 1.28]} />
          <meshBasicMaterial map={envPanelTex} />
        </mesh>
      </group>

      {/* ==================== PROCESS ENGINEER NPC (수진 선배) & FOUP CART ==================== */}
      <group
        position={MAP_BOUNDS.locations.fabNpc}
        rotation={[0, 0.55, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById('fab_npc');
        }}
      >
        <CuteCharacter
          profile={FAB_NPC_PROFILE}
          wornItems={FULL_GEAR}
          isMoving={false}
          isIdleBob={true}
        />
        <Html position={[0, 2.02, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="px-2.5 py-1 rounded-lg bg-white/95 border border-sky-200 shadow-sm text-center whitespace-nowrap">
            <div className="text-[11px] font-bold text-slate-900">
              {SENIOR_ENGINEER.fabNpcNameKo}
            </div>
            <div className="text-[9px] font-medium text-sky-700">공정 엔지니어</div>
          </div>
        </Html>

        {/* Stainless FOUP Transfer Cart beside NPC */}
        <group position={[0.78, 0, 0.25]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.1, 0.62]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.42, 10]} />
            <meshStandardMaterial color="#64748B" roughness={0.4} />
          </mesh>
          {foupWithNpc && (
            <group position={[0, 0.68, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.38, 0.36, 0.34]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
              </mesh>
              <mesh position={[0, 0, 0.175]}>
                <boxGeometry args={[0.26, 0.24, 0.02]} />
                <meshBasicMaterial color="#38BDF8" />
              </mesh>
            </group>
          )}
        </group>

        {/* Floor Highlight Ring */}
        {foupWithNpc && (
          <mesh position={[0.35, 0.02, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.58, 0.72, 24]} />
            <meshBasicMaterial
              color={activePromptId === 'fab_npc' ? '#0284C7' : '#38BDF8'}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          </mesh>
        )}
      </group>

      {/* ==================== CHEMICAL CABINET (시약장 · MSDS & GHS) ==================== */}
      <ChemicalCabinetStation
        chemicalQuizDone={chemicalQuizDone}
        isHighlighted={activePromptId === 'chemical_cabinet'}
        onInteract={() => onInteractById('chemical_cabinet')}
      />

      {/* ==================== 9 FAB PROCESS BAYS ==================== */}
      {FAB_BAYS.map((bay) => (
        <BayStation
          key={bay.id}
          bay={bay}
          isCompleted={completedBays.includes(bay.id)}
          isNextUp={hasFoup && bay.order === activeBayOrder}
          isFoupMounted={mountedBayId === bay.id}
          isHighlighted={activePromptId === `bay_${bay.id}`}
          signTexture={baySignTextures[bay.id]}
          photoFloorTex={photoFloorTex}
          groundMarkTex={groundMarkTex}
          onInteractById={onInteractById}
        />
      ))}
    </group>
  );
};
