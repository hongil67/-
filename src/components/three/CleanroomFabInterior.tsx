import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  CLEANROOM_ALL_STATIONS,
  FabBayId,
  MAP_BOUNDS,
} from '../../data/processSteps';
import {
  createBrushedSteelRoughnessTexture,
  createCeilingFfuGridTexture,
  createCleanroomFloorTexture,
  createEpoxyRoughnessTexture,
  createEsdGroundMarkTexture,
  createSafetyStripeTexture,
  createSignageTexture,
  createWallEnvPanelTexture,
} from '../../three/proceduralTextures';
import { getRoundedBoxGeo } from '../../three/proceduralModels';
import {
  ChemicalCabinetStation,
  RoundedFoupPod,
  SquareLabStation,
} from './SemiconductorStations';
import {
  HotplateBench,
  MaskAlignerStation,
  SpinCoaterFumeHood,
} from './DetailedFabEquipment';
import { FluffyMonsterModel } from './FluffyMonsterModel';
import { ParticleMonster } from '../../data/gameSystems';

export interface MonsterImpulse {
  vx: number;
  vz: number;
  timeLeft: number;
  spinTimeLeft: number;
}

export interface MonsterHitVisualState {
  flashUntil: number;
  squashStart: number;
  squashDur: number;
}

interface CleanroomFabInteriorProps {
  hasFoup: boolean;
  mountedBayId: FabBayId | 'packaging' | null;
  completedBays: FabBayId[];
  quickUnlockedStations?: (FabBayId | 'packaging')[];
  packagingCompleted: boolean;
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  particleMonsters: ParticleMonster[];
  monsterPositionsRef: React.MutableRefObject<Record<string, { x: number; z: number }>>;
  monsterImpulsesRef?: React.MutableRefObject<Record<string, MonsterImpulse>>;
  monsterHitStatesRef?: React.MutableRefObject<Record<string, MonsterHitVisualState>>;
  hitStopUntilRef?: React.MutableRefObject<number>;
  waferTargetRef: React.MutableRefObject<{ x: number; z: number }>;
  isModalOpen: boolean;
  activePromptId: string | null;
  onInteractById: (targetId: string) => void;
  onMonsterTouchWafer: (monsterId: string) => void;
}

const DOWNFLOW_COUNT = 72;
const _downDummy = new THREE.Object3D();

/**
 * Translucent HEPA/ULPA Downflow Air Particles scaled to the 20m × 20m Square Lab.
 */
const DownflowAirParticles: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo(() => {
    const arr: { x: number; z: number; phase: number; speed: number }[] = [];
    for (let i = 0; i < DOWNFLOW_COUNT; i++) {
      const col = i % 9;
      const row = Math.floor(i / 9);
      const x = -8.0 + col * 2.0 + ((i * 7) % 5) * 0.14;
      const z = -4.2 - row * 2.1 - ((i * 11) % 5) * 0.14;
      arr.push({
        x,
        z,
        phase: (i / DOWNFLOW_COUNT) * 3.0,
        speed: 0.85 + ((i * 13) % 6) * 0.11,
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
      const progress = ((t * s.speed + s.phase) % 3.0) / 3.0;
      const y = 3.4 - progress * 3.15;
      const fade = Math.sin(progress * Math.PI);
      _downDummy.position.set(s.x, y, s.z);
      _downDummy.scale.set(0.022, 0.2 * fade + 0.04, 0.022);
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
      userData={{ noRaycast: true }}
    >
      <capsuleGeometry args={[0.35, 1.0, 4, 6]} />
      <meshStandardMaterial
        color="#BAE6FD"
        emissive="#7DD3FC"
        emissiveIntensity={0.45}
        roughness={0.3}
        transparent
        opacity={0.32}
        depthWrite={false}
      />
    </instancedMesh>
  );
};

/**
 * Compact Square Ceiling OHT (Overhead Hoist Transport) Rail Loop scaled to the Square Lab.
 * Circles clockwise over X ∈ [-5.2, 5.2], Z ∈ [-17.5, -7.1].
 */
const OhtRailSystem: React.FC<{
  brushedSteelRoughnessTex: THREE.CanvasTexture;
}> = ({ brushedSteelRoughnessTex }) => {
  const oht1Ref = useRef<THREE.Group>(null);
  const oht2Ref = useRef<THREE.Group>(null);
  const oht3Ref = useRef<THREE.Group>(null);

  const updateOhtSquareLoop = (
    group: THREE.Group | null,
    t: number,
    offset: number
  ) => {
    if (!group) return;
    const u = ((t * 0.08 + offset) % 1 + 1) % 1;
    const minX = -5.2;
    const maxX = 5.2;
    const maxZ = -7.1;
    const minZ = -17.5;

    let x = minX;
    let z = maxZ;
    let yaw = 0;

    if (u < 0.25) {
      const p = u / 0.25;
      x = minX;
      z = THREE.MathUtils.lerp(maxZ, minZ, p);
      yaw = Math.PI;
    } else if (u < 0.5) {
      const p = (u - 0.25) / 0.25;
      x = THREE.MathUtils.lerp(minX, maxX, p);
      z = minZ;
      yaw = -Math.PI / 2;
    } else if (u < 0.75) {
      const p = (u - 0.5) / 0.25;
      x = maxX;
      z = THREE.MathUtils.lerp(minZ, maxZ, p);
      yaw = 0;
    } else {
      const p = (u - 0.75) / 0.25;
      x = THREE.MathUtils.lerp(maxX, minX, p);
      z = maxZ;
      yaw = Math.PI / 2;
    }

    group.position.set(x, 2.98, z);
    group.rotation.y = yaw;
  };

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    updateOhtSquareLoop(oht1Ref.current, t, 0);
    updateOhtSquareLoop(oht2Ref.current, t, 0.33);
    updateOhtSquareLoop(oht3Ref.current, t, 0.66);
  });

  const renderOhtCarriage = (
    ref: React.RefObject<THREE.Group | null>,
    color: string
  ) => (
    <group ref={ref} scale={0.86}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[0.36, 0.13, 0.52]} />
        <meshPhysicalMaterial
          color="#DCE4EE"
          roughness={0.25}
          metalness={0.42}
          clearcoat={0.4}
        />
      </mesh>
      <mesh position={[0, 0.14, 0.27]}>
        <boxGeometry args={[0.16, 0.05, 0.03]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.4}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[-0.16, -0.05, 0]}>
        <boxGeometry args={[0.04, 0.26, 0.1]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          metalness={0.9}
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
        />
      </mesh>
      <mesh position={[0.16, -0.05, 0]}>
        <boxGeometry args={[0.04, 0.26, 0.1]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          metalness={0.9}
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
        />
      </mesh>
      <mesh position={[0, -0.17, 0]} castShadow>
        <boxGeometry args={[0.3, 0.26, 0.28]} />
        <meshPhysicalMaterial
          color="#F4F7FA"
          roughness={0.24}
          metalness={0.25}
          clearcoat={0.45}
        />
      </mesh>
      <mesh position={[0, -0.17, 0.145]}>
        <boxGeometry args={[0.2, 0.16, 0.02]} />
        <meshPhysicalMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={1.25}
          roughness={0.1}
          clearcoat={0.95}
          toneMapped={false}
        />
      </mesh>
    </group>
  );

  return (
    <group>
      {/* Brushed Stainless OHT Overhead Rails */}
      <mesh position={[-5.2, 3.16, -12.3]}>
        <boxGeometry args={[0.09, 0.07, 10.5]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
          metalness={0.92}
          anisotropy={0.65}
        />
      </mesh>
      <mesh position={[5.2, 3.16, -12.3]}>
        <boxGeometry args={[0.09, 0.07, 10.5]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
          metalness={0.92}
          anisotropy={0.65}
        />
      </mesh>
      <mesh position={[0, 3.16, -17.5]}>
        <boxGeometry args={[10.5, 0.07, 0.09]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
          metalness={0.92}
          anisotropy={0.65}
        />
      </mesh>
      <mesh position={[0, 3.16, -7.1]}>
        <boxGeometry args={[10.5, 0.07, 0.09]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
          metalness={0.92}
          anisotropy={0.65}
        />
      </mesh>

      {renderOhtCarriage(oht1Ref, '#38BDF8')}
      {renderOhtCarriage(oht2Ref, '#34D399')}
      {renderOhtCarriage(oht3Ref, '#FBBF24')}
    </group>
  );
};

/**
 * Animated Glowing Floor Chevron Arrows guiding the player to the next station or Center FOUP Stand.
 */
const FloorGuidanceArrows: React.FC<{
  hasFoup: boolean;
  completedBays: FabBayId[];
  packagingCompleted: boolean;
  activeBayOrder: number;
}> = ({ hasFoup, completedBays, packagingCompleted, activeBayOrder }) => {
  const arrowRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const waypoints = useMemo<[number, number][]>(() => {
    // Before picking up FOUP: Air Shower exit -> Center NPC & FOUP Stand
    if (!hasFoup && completedBays.length === 0) {
      return [
        [0, -3.6],
        [0, -9.8],
      ];
    }

    if (packagingCompleted || activeBayOrder > 10) return [];

    const nextStation = CLEANROOM_ALL_STATIONS.find(
      (s) => s.order === activeBayOrder
    );
    if (!nextStation) return [];

    const prevStation =
      activeBayOrder > 1
        ? CLEANROOM_ALL_STATIONS.find((s) => s.order === activeBayOrder - 1)
        : null;

    const start: [number, number] = prevStation
      ? [prevStation.floorNumPos[0], prevStation.floorNumPos[2]]
      : [0.9, -10.8];
    const end: [number, number] = [
      nextStation.floorNumPos[0],
      nextStation.floorNumPos[2],
    ];

    // Route smoothly through the Photo Glass Room doorways!
    if (nextStation.id === 'photo') {
      return [start, [-6.8, -13.6], end];
    }
    if (prevStation?.id === 'photo') {
      return [start, [-4.4, -18.0], end];
    }

    return [start, end];
  }, [activeBayOrder, completedBays.length, hasFoup, packagingCompleted]);

  const chevrons = useMemo(() => {
    const list: { x: number; z: number; angle: number }[] = [];
    for (let s = 0; s < waypoints.length - 1; s++) {
      const [x1, z1] = waypoints[s];
      const [x2, z2] = waypoints[s + 1];
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const count = Math.max(2, Math.floor(dist / 1.15));
      const angle = Math.atan2(x2 - x1, z2 - z1);
      for (let i = 1; i < count; i++) {
        const t = i / count;
        list.push({
          x: THREE.MathUtils.lerp(x1, x2, t),
          z: THREE.MathUtils.lerp(z1, z2, t),
          angle,
        });
      }
    }
    return list;
  }, [waypoints]);

  const arrowColor =
    activeBayOrder === 2 ? '#F59E0B' : activeBayOrder === 10 ? '#6366F1' : '#0EA5E9';

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    chevrons.forEach((_, idx) => {
      const mat = arrowRefs.current[idx];
      if (!mat) return;
      const wave = 0.5 + 0.5 * Math.sin(t * 5.0 - idx * 0.75);
      mat.opacity = 0.25 + wave * 0.72;
    });
  });

  if (chevrons.length === 0) return null;

  return (
    <group userData={{ noRaycast: true }}>
      {chevrons.map((c, idx) => (
        <group
          key={idx}
          position={[c.x, 0.022, c.z]}
          rotation={[0, c.angle, 0]}
          userData={{ noRaycast: true }}
        >
          {/* Glowing Chevron Bar Pair forming forward arrow pointing +localZ */}
          <mesh position={[-0.14, 0, -0.06]} rotation={[-Math.PI / 2, 0, -0.65]} userData={{ noRaycast: true }}>
            <planeGeometry args={[0.14, 0.42]} />
            <meshStandardMaterial
              ref={(el) => {
                arrowRefs.current[idx] = el;
              }}
              color={arrowColor}
              emissive={arrowColor}
              emissiveIntensity={1.2}
              roughness={0.25}
              transparent
              opacity={0.85}
              polygonOffset
              polygonOffsetFactor={-2}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0.14, 0, -0.06]} rotation={[-Math.PI / 2, 0, 0.65]} userData={{ noRaycast: true }}>
            <planeGeometry args={[0.14, 0.42]} />
            <meshStandardMaterial
              color={arrowColor}
              emissive={arrowColor}
              emissiveIntensity={1.2}
              roughness={0.25}
              transparent
              opacity={0.85}
              polygonOffset
              polygonOffsetFactor={-2}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};



export const CleanroomFabInterior: React.FC<CleanroomFabInteriorProps> = ({
  hasFoup,
  mountedBayId,
  completedBays,
  quickUnlockedStations = [],
  packagingCompleted,
  activeBayOrder,
  chemicalQuizDone,
  particleMonsters,
  monsterPositionsRef,
  monsterImpulsesRef,
  monsterHitStatesRef,
  hitStopUntilRef,
  waferTargetRef,
  isModalOpen,
  activePromptId,
  onInteractById,
  onMonsterTouchWafer,
}) => {
  const labFloorTex = useMemo(() => {
    const tex = createCleanroomFloorTexture('corridor');
    tex.repeat.set(8, 8);
    return tex;
  }, []);

  const photoFloorTex = useMemo(() => {
    const tex = createCleanroomFloorTexture('photo');
    tex.repeat.set(2.5, 3.5);
    return tex;
  }, []);

  const epoxyRoughnessTex = useMemo(() => {
    const tex = createEpoxyRoughnessTexture();
    tex.repeat.set(8, 8);
    return tex;
  }, []);

  const photoRoughnessTex = useMemo(() => {
    const tex = createEpoxyRoughnessTexture();
    tex.repeat.set(2.5, 3.5);
    return tex;
  }, []);

  const brushedSteelRoughnessTex = useMemo(() => {
    const tex = createBrushedSteelRoughnessTexture();
    tex.repeat.set(2, 2);
    return tex;
  }, []);

  const ceilingFfuTex = useMemo(() => createCeilingFfuGridTexture(), []);

  const groundMarkTex = useMemo(() => createEsdGroundMarkTexture(), []);
  const envPanelTex = useMemo(() => createWallEnvPanelTexture(), []);
  const safetyTapeTex = useMemo(() => {
    const tex = createSafetyStripeTexture('#94A3B8', '#334155');
    tex.repeat.set(10, 1);
    return tex;
  }, []);

  const stationSigns = useMemo(() => {
    const map: Record<string, THREE.CanvasTexture> = {};
    CLEANROOM_ALL_STATIONS.forEach((st) => {
      map[st.id] = createSignageTexture(
        `${st.order}. ${st.nameKo}`,
        st.nameEn,
        {
          bgColor: st.isYellowLight ? '#FEF9C3' : '#F8FAFC',
          borderColor: st.themeColor,
          titleColor: st.isYellowLight ? '#92400E' : '#0F172A',
          subtitleColor: st.isYellowLight ? '#B45309' : '#475569',
          badgeText: st.isYellowLight ? 'YELLOW LIGHT' : `STEP ${String(st.order).padStart(2, '0')}`,
          badgeBg: st.themeColor,
        }
      );
    });
    return map;
  }, []);

  const foupWithNpc =
    !hasFoup && completedBays.length === 0 && mountedBayId === null;

  const photoRunning =
    mountedBayId === 'photo' ||
    (!completedBays.includes('photo') &&
      (((hasFoup || completedBays.length > 0) && activeBayOrder === 2) ||
        quickUnlockedStations.includes('photo')));

  return (
    <group>
      {/* ==================== SQUARE CLEANROOM FLOOR (20m × 20m Light Gray Reflective Epoxy) ==================== */}
      <mesh position={[0, 0, -12.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20.2, 20.2]} />
        <meshPhysicalMaterial
          map={labFloorTex}
          roughness={0.2}
          roughnessMap={epoxyRoughnessTex}
          metalness={0.06}
          clearcoat={0.58}
          clearcoatRoughness={0.16}
          envMapIntensity={1.25}
        />
      </mesh>

      {/* Center Clear Work Zone Ring (around NPC & FOUP Stand) */}
      <mesh position={[0, 0.014, -11.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.55, 2.75, 48]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0EA5E9"
          emissiveIntensity={0.65}
          roughness={0.25}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Subtle Perimeter Walkway Safety Border */}
      <mesh position={[-5.1, 0.013, -12.3]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[10.4, 0.14]} />
        <meshStandardMaterial
          map={safetyTapeTex}
          roughness={0.26}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
      <mesh position={[5.1, 0.013, -12.3]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[10.4, 0.14]} />
        <meshStandardMaterial
          map={safetyTapeTex}
          roughness={0.26}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* ==================== OUTER SQUARE ROOM WALLS & STAINLESS BASEBOARDS ==================== */}
      <mesh position={[-10.0, 1.85, -12.3]} receiveShadow>
        <boxGeometry args={[0.25, 3.7, 20.2]} />
        <meshStandardMaterial color="#EDF2F7" roughness={0.5} metalness={0.14} />
      </mesh>
      <mesh position={[10.0, 1.85, -12.3]} receiveShadow>
        <boxGeometry args={[0.25, 3.7, 20.2]} />
        <meshStandardMaterial color="#EDF2F7" roughness={0.5} metalness={0.14} />
      </mesh>
      <mesh position={[0, 1.85, -22.3]} receiveShadow>
        <boxGeometry args={[20.2, 3.7, 0.25]} />
        <meshStandardMaterial color="#E5EBF2" roughness={0.5} metalness={0.14} />
      </mesh>
      <mesh position={[-7.95, 1.85, -2.3]} receiveShadow>
        <boxGeometry args={[4.2, 3.7, 0.28]} />
        <meshStandardMaterial color="#E5EBF2" roughness={0.52} metalness={0.14} />
      </mesh>
      <mesh position={[7.95, 1.85, -2.3]} receiveShadow>
        <boxGeometry args={[4.2, 3.7, 0.28]} />
        <meshStandardMaterial color="#E5EBF2" roughness={0.52} metalness={0.14} />
      </mesh>
      {/* Brushed Stainless Perimeter Baseboard Trims */}
      <mesh position={[-9.85, 0.14, -12.3]}>
        <boxGeometry args={[0.04, 0.28, 20.0]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          metalness={0.9}
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
        />
      </mesh>
      <mesh position={[9.85, 0.14, -12.3]}>
        <boxGeometry args={[0.04, 0.28, 20.0]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          metalness={0.9}
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
        />
      </mesh>
      <mesh position={[0, 0.14, -22.15]}>
        <boxGeometry args={[20.0, 0.28, 0.04]} />
        <meshPhysicalMaterial
          color="#CBD5E1"
          metalness={0.9}
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
        />
      </mesh>

      {/* ==================== NW CORNER PHOTO ZONE (YELLOW TEMPERED GLASS + YELLOW LIGHTING ONLY INSIDE) ==================== */}
      <group>
        {/* Yellow Safe-Light Epoxy Floor (X: -10.0..-4.4, Z: -22.3..-13.6) */}
        <mesh position={[-7.2, 0.012, -17.95]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[5.55, 8.65]} />
          <meshPhysicalMaterial
            map={photoFloorTex}
            roughness={0.22}
            roughnessMap={photoRoughnessTex}
            metalness={0.05}
            clearcoat={0.52}
            clearcoatRoughness={0.18}
          />
        </mesh>

        {/* Localized Yellow Safe-Light PointLights illuminating ONLY inside NW Photo Zone */}
        <pointLight
          position={[-7.2, 2.85, -18.0]}
          color="#FDE047"
          intensity={8.5}
          distance={9.5}
          decay={1.4}
        />
        <pointLight
          position={[-7.2, 2.85, -20.5]}
          color="#FACC15"
          intensity={4.5}
          distance={7.0}
          decay={1.5}
        />

        {/* Yellow Wall Light Accent Strips on NW Inner Walls */}
        <mesh position={[-9.84, 2.45, -18.0]}>
          <boxGeometry args={[0.06, 0.22, 6.4]} />
          <meshStandardMaterial
            color="#FDE047"
            emissive="#FACC15"
            emissiveIntensity={1.25}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[-7.2, 2.45, -22.14]}>
          <boxGeometry args={[4.6, 0.22, 0.06]} />
          <meshStandardMaterial
            color="#FDE047"
            emissive="#FACC15"
            emissiveIntensity={1.25}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>

        {/* Yellow-Tinted Transparent Glass Partition — South Side (Z = -13.6) */}
        <mesh position={[-9.1, 1.8, -13.6]}>
          <boxGeometry args={[1.8, 3.6, 0.06]} />
          <meshPhysicalMaterial
            color="#FDE047"
            transparent
            opacity={0.26}
            roughness={0.05}
            metalness={0.02}
            ior={1.52}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
            envMapIntensity={1.55}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-4.9, 1.8, -13.6]}>
          <boxGeometry args={[1.0, 3.6, 0.06]} />
          <meshPhysicalMaterial
            color="#FDE047"
            transparent
            opacity={0.26}
            roughness={0.05}
            metalness={0.02}
            ior={1.52}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
            envMapIntensity={1.55}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-6.8, 3.05, -13.6]}>
          <boxGeometry args={[2.8, 1.1, 0.06]} />
          <meshPhysicalMaterial
            color="#FDE047"
            transparent
            opacity={0.32}
            roughness={0.05}
            metalness={0.02}
            ior={1.52}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
            envMapIntensity={1.55}
            depthWrite={false}
          />
        </mesh>

        {/* Yellow-Tinted Transparent Glass Partition — East Side (X = -4.4) */}
        <mesh position={[-4.4, 1.8, -15.1]}>
          <boxGeometry args={[0.06, 3.6, 3.0]} />
          <meshPhysicalMaterial
            color="#FDE047"
            transparent
            opacity={0.26}
            roughness={0.05}
            metalness={0.02}
            ior={1.52}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
            envMapIntensity={1.55}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-4.4, 1.8, -20.85]}>
          <boxGeometry args={[0.06, 3.6, 2.9]} />
          <meshPhysicalMaterial
            color="#FDE047"
            transparent
            opacity={0.26}
            roughness={0.05}
            metalness={0.02}
            ior={1.52}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
            envMapIntensity={1.55}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-4.4, 3.05, -18.0]}>
          <boxGeometry args={[0.06, 1.1, 2.8]} />
          <meshPhysicalMaterial
            color="#FDE047"
            transparent
            opacity={0.32}
            roughness={0.05}
            metalness={0.02}
            ior={1.52}
            clearcoat={1.0}
            clearcoatRoughness={0.04}
            envMapIntensity={1.55}
            depthWrite={false}
          />
        </mesh>

        {/* Anodized Bronze-Aluminum Glass Mullion Posts */}
        {[
          [-8.2, 1.8, -13.6],
          [-5.4, 1.8, -13.6],
          [-4.4, 1.8, -13.6],
          [-4.4, 1.8, -16.6],
          [-4.4, 1.8, -19.4],
        ].map(([px, py, pz], idx) => (
          <mesh key={idx} position={[px, py, pz]} castShadow>
            <boxGeometry args={[0.11, 3.6, 0.11]} />
            <meshPhysicalMaterial
              color="#D97706"
              roughness={0.24}
              metalness={0.82}
              envMapIntensity={1.3}
            />
          </mesh>
        ))}
        <mesh position={[-7.2, 3.56, -13.6]}>
          <boxGeometry args={[5.6, 0.08, 0.11]} />
          <meshPhysicalMaterial color="#D97706" roughness={0.24} metalness={0.82} />
        </mesh>
        <mesh position={[-4.4, 3.56, -17.95]}>
          <boxGeometry args={[0.11, 0.08, 8.7]} />
          <meshPhysicalMaterial color="#D97706" roughness={0.24} metalness={0.82} />
        </mesh>

        {/* Yellow Room North Photolithography Bench: Spin Coater + Hotplate + Mask Aligner */}
        <SpinCoaterFumeHood
          position={[-8.75, 0, -21.45]}
          isRunning={photoRunning}
          brushedSteelRoughnessTex={brushedSteelRoughnessTex}
          onInteract={() => onInteractById('bay_photo')}
        />
        <HotplateBench
          position={[-7.42, 0, -21.45]}
          isRunning={photoRunning}
          brushedSteelRoughnessTex={brushedSteelRoughnessTex}
          onInteract={() => onInteractById('bay_photo')}
        />
        <MaskAlignerStation
          position={[-5.92, 0, -21.4]}
          isRunning={photoRunning}
          brushedSteelRoughnessTex={brushedSteelRoughnessTex}
          onInteract={() => onInteractById('bay_photo')}
        />
      </group>

      {/* ==================== CLEANROOM CEILING FFU GRID & BRIGHT WHITE/YELLOW LED PANELS (No castShadow) ==================== */}
      <group userData={{ noRaycast: true }}>
        {/* Main Ceiling Plenum Backing */}
        <mesh position={[0, 3.62, -12.3]}>
          <boxGeometry args={[20.2, 0.08, 20.2]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.45} roughness={0.35} />
        </mesh>

        {/* 4x4 Perforated FFU Filter Grilles */}
        {[-6.5, -2.2, 2.2, 6.5].map((fx, xi) =>
          [-18.8, -14.5, -10.1, -5.8].map((fz, zi) => {
            const isPhotoCeiling = fx < -4.4 && fz < -13.6;
            return (
              <group key={`${xi}_${zi}`} position={[fx, 3.54, fz]}>
                {/* Brushed Aluminum Bezel */}
                <mesh>
                  <boxGeometry args={[2.75, 0.08, 2.75]} />
                  <meshStandardMaterial
                    color={isPhotoCeiling ? '#EAB308' : '#94A3B8'}
                    metalness={0.72}
                    roughness={0.28}
                  />
                </mesh>
                {/* Micro-Perforated ULPA Grille */}
                <mesh position={[0, -0.045, 0]}>
                  <boxGeometry args={[2.45, 0.02, 2.45]} />
                  <meshStandardMaterial
                    map={ceilingFfuTex}
                    color={isPhotoCeiling ? '#FEF08A' : '#E2E8F0'}
                    metalness={0.32}
                    roughness={0.36}
                  />
                </mesh>
              </group>
            );
          })
        )}

        {/* Bright White Cleanroom LED Light Panels between the FFU Grilles (Yellow inside NW Photo Zone!) */}
        {[-4.35, 0, 4.35].map((lx, xi) =>
          [-18.8, -14.5, -10.1, -5.8].map((lz, zi) => {
            const isPhotoLight = lx < -4.0 && lz < -13.6;
            return (
              <mesh key={`led_x_${xi}_${zi}`} position={[lx, 3.53, lz]}>
                <boxGeometry args={[0.52, 0.03, 2.6]} />
                <meshStandardMaterial
                  color={isPhotoLight ? '#FEF08A' : '#FFFFFF'}
                  emissive={isPhotoLight ? '#FDE047' : '#F4FAFF'}
                  emissiveIntensity={isPhotoLight ? 1.35 : 1.42}
                  roughness={0.18}
                  toneMapped={false}
                />
              </mesh>
            );
          })
        )}
        {[-6.5, -2.2, 2.2, 6.5].map((lx, xi) =>
          [-16.65, -12.3, -7.95].map((lz, zi) => {
            const isPhotoLight = lx < -4.4 && lz < -13.6;
            return (
              <mesh key={`led_z_${xi}_${zi}`} position={[lx, 3.53, lz]}>
                <boxGeometry args={[2.6, 0.03, 0.48]} />
                <meshStandardMaterial
                  color={isPhotoLight ? '#FEF08A' : '#FFFFFF'}
                  emissive={isPhotoLight ? '#FDE047' : '#F4FAFF'}
                  emissiveIntensity={isPhotoLight ? 1.35 : 1.42}
                  roughness={0.18}
                  toneMapped={false}
                />
              </mesh>
            );
          })
        )}
      </group>

      {/* Soft Cleanroom White Ceiling Fill Lights (Main Lab Corridor & Equipment Bays) */}
      <pointLight position={[0, 3.25, -7.5]} color="#F8FAFC" intensity={3.2} distance={15} decay={1.5} />
      <pointLight position={[3.2, 3.25, -14.5]} color="#F0F9FF" intensity={3.0} distance={15} decay={1.5} />

      {/* Compact HEPA Downflow Particles */}
      <DownflowAirParticles />

      {/* Compact Square Ceiling OHT Monorail Loop */}
      <OhtRailSystem brushedSteelRoughnessTex={brushedSteelRoughnessTex} />

      {/* ==================== WALL REAL-TIME ENVIRONMENTAL PANEL ==================== */}
      <group
        position={MAP_BOUNDS.locations.envPanelWall}
        rotation={[0, Math.PI, 0]}
        userData={{ interactId: 'env_panel' }}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById('env_panel');
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[1.75, 1.15, 0.1]} />
          <meshPhysicalMaterial color="#1E293B" roughness={0.26} metalness={0.65} />
        </mesh>
        {activePromptId === 'env_panel' && (
          <mesh userData={{ noRaycast: true }}>
            <boxGeometry args={[1.85, 1.25, 0.14]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.25}
              side={THREE.BackSide}
              toneMapped={false}
            />
          </mesh>
        )}
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[1.62, 1.04]} />
          <meshPhysicalMaterial
            map={envPanelTex}
            emissiveMap={envPanelTex}
            emissive="#FFFFFF"
            emissiveIntensity={1.35}
            roughness={0.1}
            clearcoat={0.95}
            clearcoatRoughness={0.08}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* ==================== CHEMICAL CABINET (시약장 · MSDS & GHS) ==================== */}
      <ChemicalCabinetStation
        chemicalQuizDone={chemicalQuizDone}
        isHighlighted={activePromptId === 'chemical_cabinet'}
        brushedSteelRoughnessTex={brushedSteelRoughnessTex}
        onInteract={() => onInteractById('chemical_cabinet')}
      />

      {/* ==================== CENTER OPEN FLOOR: FOUP 거치대 ==================== */}
      <group>
        {/* Stainless FOUP Rack / Stand (FOUP 거치대) in Room Center */}
        <group
          position={MAP_BOUNDS.locations.foupStand}
          userData={foupWithNpc ? { interactId: 'fab_npc' } : undefined}
          onClick={(e) => {
            if (!foupWithNpc) return;
            e.stopPropagation();
            onInteractById('fab_npc');
          }}
        >
          {/* Brushed Stainless Base Plate */}
          <mesh
            geometry={getRoundedBoxGeo(0.96, 0.08, 0.86, 2, 0.025)}
            position={[0, 0.04, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#CBD5E1"
              roughness={0.22}
              roughnessMap={brushedSteelRoughnessTex}
              metalness={0.92}
              anisotropy={0.6}
            />
          </mesh>
          {/* Four Brushed Stainless Corner Pillars */}
          {[
            [-0.4, 0.45, -0.35],
            [0.4, 0.45, -0.35],
            [-0.4, 0.45, 0.35],
            [0.4, 0.45, 0.35],
          ].map(([px, py, pz], idx) => (
            <mesh key={idx} position={[px, py, pz]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 0.84, 14]} />
              <meshPhysicalMaterial
                color="#CBD5E1"
                roughness={0.2}
                roughnessMap={brushedSteelRoughnessTex}
                metalness={0.94}
                anisotropy={0.65}
              />
            </mesh>
          ))}
          {/* Top Stainless Docking Shelf */}
          <mesh
            geometry={getRoundedBoxGeo(0.92, 0.08, 0.82, 2, 0.025)}
            position={[0, 0.86, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#DCE4EE"
              roughness={0.22}
              roughnessMap={brushedSteelRoughnessTex}
              metalness={0.9}
            />
          </mesh>
          {activePromptId === 'fab_npc' && (
            <mesh
              geometry={getRoundedBoxGeo(1.02, 0.96, 0.92, 2, 0.04)}
              position={[0, 0.48, 0]}
              userData={{ noRaycast: true }}
            >
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.25}
                side={THREE.BackSide}
                toneMapped={false}
              />
            </mesh>
          )}
          {/* Illuminated Status Strip */}
          <mesh position={[0, 0.86, 0.42]}>
            <boxGeometry args={[0.64, 0.05, 0.02]} />
            <meshStandardMaterial
              color={foupWithNpc ? '#0EA5E9' : '#10B981'}
              emissive={foupWithNpc ? '#38BDF8' : '#10B981'}
              emissiveIntensity={1.35}
              roughness={0.18}
              toneMapped={false}
            />
          </mesh>
          {/* Resting 25-Wafer Rounded FOUP Pod */}
          {foupWithNpc && (
            <group position={[0, 1.09, 0]}>
              <RoundedFoupPod scale={1.1} />
            </group>
          )}
          <Html
            position={[0, 1.65, 0]}
            center
            distanceFactor={8}
            style={{ pointerEvents: 'none' }}
          >
            <div className="px-2 py-0.5 rounded-md bg-white/95 border border-slate-200 shadow-xs text-[10px] font-bold text-slate-700 whitespace-nowrap">
              FOUP 거치대 {foupWithNpc ? '(25장 대기)' : '(수령 완료)'}
            </div>
          </Html>
        </group>

        {/* Highlight Ring around Center FOUP Pickup */}
        {foupWithNpc && (
          <mesh position={[0, 0.02, -11.8]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.45, 1.65, 36]} />
            <meshStandardMaterial
              color={activePromptId === 'fab_npc' ? '#0284C7' : '#38BDF8'}
              emissive={activePromptId === 'fab_npc' ? '#38BDF8' : '#0EA5E9'}
              emissiveIntensity={1.15}
              roughness={0.25}
              polygonOffset
              polygonOffsetFactor={-1}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>

      {/* ==================== GLOWING FLOOR GUIDANCE ARROWS ==================== */}
      <FloorGuidanceArrows
        hasFoup={hasFoup}
        completedBays={completedBays}
        packagingCompleted={packagingCompleted}
        activeBayOrder={activeBayOrder}
      />

      {/* ==================== 10 CLOCKWISE CLEANROOM STATIONS (1~10) ==================== */}
      {CLEANROOM_ALL_STATIONS.map((station) => {
        const isDone =
          station.id === 'packaging'
            ? packagingCompleted
            : completedBays.includes(station.id);
        const isNext =
          hasFoup || completedBays.length > 0
            ? station.order === activeBayOrder
            : false;

        return (
          <SquareLabStation
            key={station.id}
            station={station}
            isCompleted={isDone}
            isNextUp={isNext}
            isQuickUnlocked={quickUnlockedStations.includes(station.id)}
            isFoupMounted={mountedBayId === station.id}
            isHighlighted={activePromptId === `bay_${station.id}`}
            signTexture={stationSigns[station.id]}
            groundMarkTex={groundMarkTex}
            brushedSteelRoughnessTex={brushedSteelRoughnessTex}
            onInteractById={onInteractById}
          />
        );
      })}

      {/* ==================== ROAMING CLEANROOM PARTICLE MONSTERS ==================== */}
      {particleMonsters.map((pm) => (
        <ParticleMonsterEntity
          key={pm.id}
          monster={pm}
          monsterPositionsRef={monsterPositionsRef}
          monsterImpulsesRef={monsterImpulsesRef}
          monsterHitStatesRef={monsterHitStatesRef}
          hitStopUntilRef={hitStopUntilRef}
          waferTargetRef={waferTargetRef}
          isModalOpen={isModalOpen}
          isHighlighted={activePromptId === `particle_${pm.id}`}
          onInteract={() => onInteractById(`particle_${pm.id}`)}
          onTouchWafer={() => onMonsterTouchWafer(pm.id)}
        />
      ))}
    </group>
  );
};

interface ParticleMonsterEntityProps {
  monster: ParticleMonster;
  monsterPositionsRef: React.MutableRefObject<Record<string, { x: number; z: number }>>;
  monsterImpulsesRef?: React.MutableRefObject<Record<string, MonsterImpulse>>;
  monsterHitStatesRef?: React.MutableRefObject<Record<string, MonsterHitVisualState>>;
  hitStopUntilRef?: React.MutableRefObject<number>;
  waferTargetRef: React.MutableRefObject<{ x: number; z: number }>;
  isModalOpen: boolean;
  isHighlighted: boolean;
  onInteract: () => void;
  onTouchWafer: () => void;
}

const _flashWhite = new THREE.Color('#FFFFFF');
const _blackColor = new THREE.Color('#000000');

const ParticleMonsterEntity: React.FC<ParticleMonsterEntityProps> = ({
  monster,
  monsterPositionsRef,
  monsterImpulsesRef,
  monsterHitStatesRef,
  hitStopUntilRef,
  waferTargetRef,
  isModalOpen,
  isHighlighted,
  onInteract,
  onTouchWafer,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const bodyMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const puffMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const normalFaceRef = useRef<THREE.Group>(null);
  const hitFaceRef = useRef<THREE.Group>(null);
  const blinkEyeGroupRef = useRef<THREE.Group>(null);
  const touchedRef = useRef(false);
  const posInitializedRef = useRef(false);
  const simTimeRef = useRef(monster.phase);

  const tier = monster.tier ?? (monster.maxHp >= 8 ? 'giant' : monster.maxHp > 1 ? 'normal' : 'small');
  const isGiant = tier === 'giant';
  const isNormal = tier === 'normal';

  const baseScale = isGiant ? 1.65 : isNormal ? 1.02 : 0.72;
  const mainColorHex = monster.fromRuleBreak
    ? '#DC2626'
    : isGiant
      ? '#BE185D'
      : isNormal
        ? '#7C3AED'
        : '#A855F7';
  const puffColorHex = monster.fromRuleBreak
    ? '#FCA5A5'
    : isGiant
      ? '#F472B6'
      : '#D8B4FE';

  const colorCache = useMemo(
    () => ({
      main: new THREE.Color(mainColorHex),
      puff: new THREE.Color(puffColorHex),
    }),
    [mainColorHex, puffColorHex]
  );

  useFrame((_, delta) => {
    const perfNow = performance.now();
    const isHitStopped = Boolean(hitStopUntilRef && perfNow < hitStopUntilRef.current);
    const dt = isHitStopped ? 0 : Math.min(delta, 0.05);
    simTimeRef.current += dt;
    const t = simTimeRef.current;

    const impulse = monsterImpulsesRef?.current[monster.id];
    const hitState = monsterHitStatesRef?.current[monster.id];
    let bounceOffset = 0;

    if (rootRef.current) {
      if (!posInitializedRef.current) {
        rootRef.current.position.set(monster.x, 0, monster.z);
        posInitializedRef.current = true;
      }

      if (!isModalOpen && !touchedRef.current && !isHitStopped) {
        if (impulse && impulse.timeLeft > 0) {
          rootRef.current.position.x = THREE.MathUtils.clamp(
            rootRef.current.position.x + impulse.vx * dt,
            -9.2,
            9.2
          );
          rootRef.current.position.z = THREE.MathUtils.clamp(
            rootRef.current.position.z + impulse.vz * dt,
            -21.5,
            -2.9
          );
          impulse.vx = THREE.MathUtils.damp(impulse.vx, 0, 5.2, dt);
          impulse.vz = THREE.MathUtils.damp(impulse.vz, 0, 5.2, dt);
          impulse.timeLeft = Math.max(0, impulse.timeLeft - dt);
          bounceOffset = Math.sin(Math.min(1, impulse.timeLeft / 0.42) * Math.PI) * 0.34;
        } else {
          const target = waferTargetRef.current;
          const dx = target.x - rootRef.current.position.x;
          const dz = target.z - rootRef.current.position.z;
          const dist = Math.hypot(dx, dz);

          if (dist < (isGiant ? 0.96 : 0.78)) {
            touchedRef.current = true;
            onTouchWafer();
            return;
          }

          if (dist > 0.001) {
            const step = Math.min(dist, monster.speed * dt);
            rootRef.current.position.x += (dx / dist) * step;
            rootRef.current.position.z += (dz / dist) * step;
            rootRef.current.rotation.y = Math.atan2(dx, dz);
          }
        }
      }

      monsterPositionsRef.current[monster.id] = {
        x: rootRef.current.position.x,
        z: rootRef.current.position.z,
      };
    }

    // White impact flash + Hit facial expression window (~420ms)
    const isFlashing = Boolean(hitState && perfNow < hitState.flashUntil);
    const isHitExpression = Boolean(hitState && perfNow < hitState.flashUntil + 280);

    if (normalFaceRef.current && hitFaceRef.current) {
      normalFaceRef.current.visible = !isHitExpression;
      hitFaceRef.current.visible = isHitExpression;
    }

    // Cute periodic blink on normal face
    if (blinkEyeGroupRef.current && !isHitExpression) {
      const blinkCycle = (t * 0.75 + monster.phase) % 3.6;
      const blinkScaleY = blinkCycle > 3.45 ? 0.14 : 1;
      blinkEyeGroupRef.current.scale.y = blinkScaleY;
    }

    const applyFlash = (mat: THREE.MeshStandardMaterial | null, baseCol: THREE.Color) => {
      if (!mat) return;
      if (isFlashing) {
        mat.color.copy(_flashWhite);
        mat.emissive.copy(_flashWhite);
        mat.emissiveIntensity = 1.65;
      } else {
        mat.color.copy(baseCol);
        mat.emissive.copy(_blackColor);
        mat.emissiveIntensity = 0.12;
      }
    };
    applyFlash(bodyMatRef.current, colorCache.main);
    for (let i = 0; i < puffMatRefs.current.length; i++) {
      applyFlash(puffMatRefs.current[i], i % 3 === 0 ? colorCache.puff : colorCache.main);
    }

    // Elastic Squash & Stretch rebound on hit
    let squashY = 1;
    let squashXZ = 1;
    if (hitState && perfNow >= hitState.squashStart) {
      const elapsed = perfNow - hitState.squashStart;
      if (elapsed < hitState.squashDur) {
        const p = elapsed / hitState.squashDur;
        if (p < 0.2) {
          const sp = p / 0.2;
          squashY = THREE.MathUtils.lerp(1, 0.52, sp);
          squashXZ = THREE.MathUtils.lerp(1, 1.38, sp);
        } else {
          const rp = (p - 0.2) / 0.8;
          const spring =
            1 -
            Math.exp(-rp * 6.5) * Math.cos(rp * Math.PI * 2.6) * 0.48;
          squashY = THREE.MathUtils.clamp(spring, 0.52, 1.28);
          squashXZ = 1 / Math.sqrt(Math.max(0.45, squashY));
        }
      }
    }

    if (bodyRef.current) {
      const baseHeight = isGiant ? 0.94 : isNormal ? 0.72 : 0.58;
      bodyRef.current.position.y =
        baseHeight + bounceOffset + Math.abs(Math.sin(t * 4.2)) * 0.14;
      bodyRef.current.rotation.z = Math.sin(t * 4.2) * 0.08;
      bodyRef.current.scale.set(
        baseScale * squashXZ,
        baseScale * squashY,
        baseScale * squashXZ
      );
      if (impulse && impulse.spinTimeLeft > 0) {
        impulse.spinTimeLeft = Math.max(0, impulse.spinTimeLeft - dt);
        bodyRef.current.rotation.y += dt * 22;
      } else if (!isHitStopped) {
        bodyRef.current.rotation.y = THREE.MathUtils.damp(
          bodyRef.current.rotation.y,
          0,
          10,
          dt
        );
      }
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = -t * (isGiant ? 3.2 : 2.2);
    }
  });

  const hpRatio = Math.max(0, Math.min(1, monster.hp / Math.max(1, monster.maxHp)));
  const labelHeight = isGiant ? 2.15 : isNormal ? 1.52 : 1.22;

  return (
    <group
      ref={rootRef}
      position={[monster.x, 0, monster.z]}
      userData={{ interactId: `particle_${monster.id}` }}
      onClick={(e) => {
        e.stopPropagation();
        if (document.pointerLockElement) return;
        onInteract();
      }}
    >
      <group ref={bodyRef} position={[0, isGiant ? 0.94 : isNormal ? 0.72 : 0.58, 0]} scale={baseScale}>
        <FluffyMonsterModel
          mainColorHex={mainColorHex}
          accentColorHex={puffColorHex}
          isGiant={isGiant}
          isNormalTier={isNormal}
          isRuleBreak={monster.fromRuleBreak}
          expression="normal"
          bodyMatRef={bodyMatRef}
          puffMatRefs={puffMatRefs}
          normalFaceRef={normalFaceRef}
          hitFaceRef={hitFaceRef}
          blinkEyeGroupRef={blinkEyeGroupRef}
        />

        {/* Swirling Dust Ring */}
        <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.3, 0]}>
          <torusGeometry args={[isGiant ? 0.48 : 0.41, isGiant ? 0.024 : 0.018, 6, 20]} />
          <meshStandardMaterial
            color={isHighlighted ? '#38BDF8' : isGiant ? '#FACC15' : '#E879F9'}
            emissive={isHighlighted ? '#38BDF8' : isGiant ? '#F59E0B' : '#C084FC'}
            emissiveIntensity={0.85}
            roughness={0.25}
          />
        </mesh>

        {isHighlighted && (
          <mesh userData={{ noRaycast: true }}>
            <sphereGeometry args={[0.45, 14, 14]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={1.2}
              side={THREE.BackSide}
              transparent
              opacity={0.75}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>

      {/* Floor Target Ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[isGiant ? 0.48 : 0.26, isGiant ? 0.62 : 0.34, 24]} />
        <meshStandardMaterial
          color={isHighlighted ? '#0EA5E9' : mainColorHex}
          emissive={isHighlighted ? '#38BDF8' : mainColorHex}
          emissiveIntensity={0.75}
          roughness={0.3}
          transparent
          opacity={0.72}
        />
      </mesh>

      <Html
        position={[0, labelHeight, 0]}
        center
        distanceFactor={8}
        style={{ pointerEvents: 'none' }}
      >
        <div className="flex flex-col items-center gap-0.5 select-none">
          <div
            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold whitespace-nowrap ${
              isGiant
                ? 'bg-amber-950/95 border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.55)]'
                : monster.fromRuleBreak
                  ? 'bg-rose-950/90 border-rose-400 text-rose-100'
                  : isNormal
                    ? 'bg-slate-900/92 border-purple-400 text-purple-100'
                    : 'bg-slate-900/85 border-purple-400/70 text-amber-200'
            }`}
          >
            {isGiant
              ? `거대 먼지 · ${monster.hp}/${monster.maxHp}`
              : monster.fromRuleBreak
                ? `위반 파티클 · ${monster.hp}/${monster.maxHp}`
                : isNormal
                  ? `보통 먼지 · ${monster.hp}/${monster.maxHp}`
                  : '작은 먼지'}
          </div>

          {/* Overhead HP Bar for Normal (3 hits) and Giant (10 hits) monsters */}
          {(isNormal || isGiant) && (
            <div
              className={`rounded-full overflow-hidden border bg-slate-950/90 p-[1px] ${
                isGiant
                  ? 'w-24 h-2.5 border-amber-400 shadow-sm'
                  : 'w-14 h-2 border-slate-500'
              }`}
            >
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  isGiant
                    ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                    : hpRatio > 0.5
                      ? 'bg-emerald-400'
                      : hpRatio > 0.25
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                }`}
                style={{ width: `${Math.round(hpRatio * 100)}%` }}
              />
            </div>
          )}
        </div>
      </Html>
    </group>
  );
};


