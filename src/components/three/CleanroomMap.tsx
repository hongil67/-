import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CharacterProfile,
  FabBayId,
  GowningItemId,
  MAP_BOUNDS,
} from '../../data/processSteps';
import {
  createBrushedSteelRoughnessTexture,
  createCeilingFfuGridTexture,
  createCleanroomFloorTexture,
  createEpoxyRoughnessTexture,
  createSignageTexture,
} from '../../three/proceduralTextures';
import { CuteCharacter } from './CuteCharacter';
import { AirShowerWindParticles } from './AirShowerWindParticles';
import { CleanroomFabInterior, MonsterHitVisualState, MonsterImpulse } from './CleanroomFabInterior';
import { ParticleMonster } from '../../data/gameSystems';

interface CleanroomMapProps {
  profile: CharacterProfile;
  wornItems: GowningItemId[];
  quizPassed: boolean;
  frontDoorOpen: boolean;
  rearDoorOpen: boolean;
  airShowerRunning: boolean;
  airShowerCompleted: boolean;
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
  playerPoseRef?: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  isModalOpen: boolean;
  activePromptId: string | null;
  onInteractById: (targetId: string) => void;
  onMonsterTouchWafer: (monsterId: string) => void;
}

export const CleanroomMap: React.FC<CleanroomMapProps> = ({
  profile,
  wornItems,
  quizPassed,
  frontDoorOpen,
  rearDoorOpen,
  airShowerRunning,
  airShowerCompleted,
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
  playerPoseRef,
  isModalOpen,
  activePromptId,
  onInteractById,
  onMonsterTouchWafer,
}) => {
  const frontDoorRef = useRef<THREE.Group>(null);
  const rearDoorRef = useRef<THREE.Group>(null);
  const mirrorCharRef = useRef<THREE.Group>(null);

  const gowningFloorTex = useMemo(() => {
    const tex = createCleanroomFloorTexture('gowning');
    tex.repeat.set(4, 3);
    return tex;
  }, []);

  const airShowerFloorTex = useMemo(() => {
    const tex = createCleanroomFloorTexture('airshower');
    tex.repeat.set(2, 2);
    return tex;
  }, []);

  const epoxyRoughnessTex = useMemo(() => {
    const tex = createEpoxyRoughnessTexture();
    tex.repeat.set(4, 3);
    return tex;
  }, []);

  const brushedSteelRoughnessTex = useMemo(() => {
    const tex = createBrushedSteelRoughnessTexture();
    tex.repeat.set(2, 2);
    return tex;
  }, []);

  const ceilingFfuTex = useMemo(() => createCeilingFfuGridTexture(), []);

  const signageTextures = useMemo(
    () => ({
      gowningWall: createSignageTexture('탈의실 · 방진복 착용 구역', 'Gowning Room · Step 1', {
        bgColor: '#F8FAFC',
        borderColor: '#38BDF8',
        titleColor: '#0F172A',
        subtitleColor: '#0284C7',
        badgeText: 'ZONE 01',
        badgeBg: '#0284C7',
      }),
      airShowerHeader: createSignageTexture('에어샤워 · 인터락 출입문', 'Air Shower · Interlock Chamber', {
        bgColor: '#F0F9FF',
        borderColor: '#0EA5E9',
        titleColor: '#0F172A',
        subtitleColor: '#0369A1',
        badgeText: 'INTERLOCK',
        badgeBg: '#0EA5E9',
      }),
      shelfSign: createSignageTexture('방진복 착용 선반', 'Gowning Rack (7 Steps)', {
        bgColor: '#F8FAFC',
        borderColor: '#10B981',
        titleColor: '#065F46',
        subtitleColor: '#059669',
      }),
      kioskSign: createSignageTexture('반입 금지 물품 점검대', 'Prohibited Items OX Check', {
        bgColor: '#F8FAFC',
        borderColor: '#6366F1',
        titleColor: '#312E81',
        subtitleColor: '#4F46E5',
      }),
      mirrorSign: createSignageTexture('전신 거울 · 착용 확인', 'Full-Length Mirror Check', {
        bgColor: '#F0F9FF',
        borderColor: '#0284C7',
        titleColor: '#0F172A',
        subtitleColor: '#0284C7',
      }),
    }),
    []
  );

  // Smooth sliding animations for Interlock Doors + gentle horizontal mirror tracking
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (frontDoorRef.current) {
      const targetX = frontDoorOpen ? -1.45 : 0;
      frontDoorRef.current.position.x = THREE.MathUtils.damp(
        frontDoorRef.current.position.x,
        targetX,
        8,
        dt
      );
    }
    if (rearDoorRef.current) {
      const targetX = rearDoorOpen ? -1.45 : 0;
      rearDoorRef.current.position.x = THREE.MathUtils.damp(
        rearDoorRef.current.position.x,
        targetX,
        8,
        dt
      );
    }
    if (mirrorCharRef.current && playerPoseRef) {
      const p = playerPoseRef.current;
      const distToMirror = Math.hypot(p.x - -3.35, p.z - 2.65);
      const targetMirrorX =
        distToMirror < 4.5
          ? THREE.MathUtils.clamp((p.x - -3.35) * 0.28, -0.26, 0.26)
          : 0;
      mirrorCharRef.current.position.x = THREE.MathUtils.damp(
        mirrorCharRef.current.position.x,
        targetMirrorX,
        6,
        dt
      );
    }
  });

  const gowningAllDone = wornItems.length === 7;
  const frontBtnColor = frontDoorOpen ? '#10B981' : quizPassed ? '#38BDF8' : '#64748B';
  const rearBtnColor = rearDoorOpen
    ? '#10B981'
    : !frontDoorOpen && airShowerCompleted
      ? '#38BDF8'
      : '#EF4444';

  return (
    <group>
      {/* ==================== ZONE 1: GOWNING ROOM (탈의실) ==================== */}
      <group>
        {/* Light Gray Subtle-Reflective Epoxy Floor */}
        <mesh position={[0, 0, 5.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[11.6, 8.2]} />
          <meshPhysicalMaterial
            map={gowningFloorTex}
            roughness={0.22}
            roughnessMap={epoxyRoughnessTex}
            metalness={0.05}
            clearcoat={0.55}
            clearcoatRoughness={0.18}
            envMapIntensity={1.15}
          />
        </mesh>

        {/* Cleanroom Wall Sandwich Panels */}
        <mesh position={[-5.8, 1.8, 5.7]} receiveShadow>
          <boxGeometry args={[0.25, 3.6, 8.2]} />
          <meshStandardMaterial color="#EEF2F6" roughness={0.55} metalness={0.12} />
        </mesh>
        <mesh position={[5.8, 1.8, 5.7]} receiveShadow>
          <boxGeometry args={[0.25, 3.6, 8.2]} />
          <meshStandardMaterial color="#EEF2F6" roughness={0.55} metalness={0.12} />
        </mesh>
        {/* Back Entrance Wall (Z = 9.7) */}
        <mesh position={[0, 1.8, 9.7]} receiveShadow>
          <boxGeometry args={[11.8, 3.6, 0.25]} />
          <meshStandardMaterial color="#E5EBF2" roughness={0.55} metalness={0.12} />
        </mesh>

        {/* Brushed Stainless Steel Baseboard Trim Strips */}
        <mesh position={[-5.65, 0.14, 5.7]}>
          <boxGeometry args={[0.06, 0.28, 8.1]} />
          <meshPhysicalMaterial
            color="#CBD5E1"
            metalness={0.88}
            roughness={0.24}
            roughnessMap={brushedSteelRoughnessTex}
            anisotropy={0.6}
            envMapIntensity={1.25}
          />
        </mesh>
        <mesh position={[5.65, 0.14, 5.7]}>
          <boxGeometry args={[0.06, 0.28, 8.1]} />
          <meshPhysicalMaterial
            color="#CBD5E1"
            metalness={0.88}
            roughness={0.24}
            roughnessMap={brushedSteelRoughnessTex}
            anisotropy={0.6}
            envMapIntensity={1.25}
          />
        </mesh>

        {/* Gowning Room Ceiling FFU Grid & White LED Panels (no castShadow!) */}
        <group position={[0, 3.58, 5.7]} userData={{ noRaycast: true }}>
          {[-3.4, 0, 3.4].map((gx) =>
            [-2.2, 1.6].map((gz) => (
              <mesh key={`gffu_${gx}_${gz}`} position={[gx, 0, gz]}>
                <boxGeometry args={[2.5, 0.06, 2.5]} />
                <meshStandardMaterial
                  map={ceilingFfuTex}
                  color="#E2E8F0"
                  metalness={0.32}
                  roughness={0.38}
                />
              </mesh>
            ))
          )}
          {/* Bright White Cleanroom LED Panels between FFUs */}
          {[-1.7, 1.7].map((lx) =>
            [-2.2, 1.6].map((lz) => (
              <mesh key={`gled_${lx}_${lz}`} position={[lx, -0.02, lz]}>
                <boxGeometry args={[0.52, 0.03, 2.4]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  emissive="#F4FAFF"
                  emissiveIntensity={1.38}
                  roughness={0.18}
                  toneMapped={false}
                />
              </mesh>
            ))
          )}
          {/* Ceiling T-Grid Frame */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[11.6, 0.04, 8.2]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.6} roughness={0.32} />
          </mesh>
        </group>

        {/* Gowning Room Wall Signage */}
        <mesh position={[-5.65, 2.3, 5.6]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.6, 0.95]} />
          <meshStandardMaterial
            map={signageTextures.gowningWall}
            emissiveMap={signageTextures.gowningWall}
            emissive="#FFFFFF"
            emissiveIntensity={0.2}
            roughness={0.32}
          />
        </mesh>

        {/* Step-Over Bench (신발 교체 벤치 — Stainless Frame + Coated Top) */}
        <group position={[1.4, 0, 7.6]}>
          {/* Cleanroom Polymer / Painted Top */}
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 0.1, 0.65]} />
            <meshPhysicalMaterial
              color="#E2E8F0"
              roughness={0.28}
              metalness={0.18}
              clearcoat={0.35}
            />
          </mesh>
          {/* Brushed Stainless Legs */}
          <mesh position={[-0.9, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.4, 14]} />
            <meshPhysicalMaterial
              color="#CBD5E1"
              metalness={0.92}
              roughness={0.22}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
          <mesh position={[0.9, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.4, 14]} />
            <meshPhysicalMaterial
              color="#CBD5E1"
              metalness={0.92}
              roughness={0.22}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
          {/* Decorative tidy cleanroom slipper pair */}
          <mesh position={[-0.4, 0.05, 0.45]} scale={[1, 0.6, 1.4]} castShadow>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#A7F3D0" roughness={0.48} />
          </mesh>
          <mesh position={[-0.18, 0.05, 0.45]} scale={[1, 0.6, 1.4]} castShadow>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#A7F3D0" roughness={0.48} />
          </mesh>
        </group>

        {/* Gowning Shelf / Locker Rack (방진복 착용 선반) */}
        <group
          position={MAP_BOUNDS.locations.gowningShelf}
          rotation={[0, -Math.PI / 2, 0]}
          userData={{ interactId: 'gowning_shelf' }}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('gowning_shelf');
          }}
        >
          {/* Main Powder-Coated White Metal Frame */}
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.9, 2.3, 0.72]} />
            <meshPhysicalMaterial
              color="#F4F7FA"
              roughness={0.24}
              metalness={0.26}
              clearcoat={0.4}
              clearcoatRoughness={0.2}
            />
          </mesh>
          {activePromptId === 'gowning_shelf' && (
            <mesh position={[0, 1.15, 0]} userData={{ noRaycast: true }}>
              <boxGeometry args={[3.02, 2.42, 0.84]} />
              <meshStandardMaterial
                color="#0284C7"
                emissive="#38BDF8"
                emissiveIntensity={1.2}
                side={THREE.BackSide}
                toneMapped={false}
              />
            </mesh>
          )}
          {/* Brushed Stainless / Anodized Top Cap */}
          <mesh position={[0, 2.34, 0]} castShadow>
            <boxGeometry args={[2.96, 0.12, 0.78]} />
            <meshPhysicalMaterial
              color="#CBD5E1"
              metalness={0.85}
              roughness={0.24}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
          {/* Stainless Shelf Divider Boards */}
          <mesh position={[0, 0.75, 0.04]} castShadow>
            <boxGeometry args={[2.7, 0.06, 0.68]} />
            <meshStandardMaterial color="#D5DDE7" roughness={0.28} metalness={0.38} />
          </mesh>
          <mesh position={[0, 1.45, 0.04]} castShadow>
            <boxGeometry args={[2.7, 0.06, 0.68]} />
            <meshStandardMaterial color="#D5DDE7" roughness={0.28} metalness={0.38} />
          </mesh>
          {/* Sign above shelf */}
          <mesh position={[0, 2.72, 0.1]}>
            <planeGeometry args={[2.2, 0.72]} />
            <meshStandardMaterial
              map={signageTextures.shelfSign}
              emissiveMap={signageTextures.shelfSign}
              emissive="#FFFFFF"
              emissiveIntensity={0.2}
              roughness={0.32}
            />
          </mesh>

          {/* 3D Miniature Props on Shelves */}
          {!wornItems.includes('slippers') && (
            <mesh position={[-0.9, 0.25, 0.22]} scale={[1, 0.6, 1.3]} castShadow>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshStandardMaterial color="#A7F3D0" roughness={0.48} />
            </mesh>
          )}
          {!wornItems.includes('boots') && (
            <mesh position={[0.85, 0.3, 0.22]} castShadow>
              <cylinderGeometry args={[0.11, 0.1, 0.3, 12]} />
              <meshStandardMaterial color="#E0F2FE" roughness={0.42} />
            </mesh>
          )}
          {!wornItems.includes('hairnet') && (
            <mesh position={[-0.9, 0.96, 0.22]} castShadow>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#BAE6FD" roughness={0.62} />
            </mesh>
          )}
          {!wornItems.includes('mask') && (
            <mesh position={[-0.3, 0.94, 0.22]} castShadow>
              <boxGeometry args={[0.24, 0.14, 0.12]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
            </mesh>
          )}
          {!wornItems.includes('hood') && (
            <mesh position={[0.35, 0.98, 0.22]} castShadow>
              <capsuleGeometry args={[0.12, 0.14, 6, 10]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.45} />
            </mesh>
          )}
          {!wornItems.includes('smock') && (
            <mesh position={[-0.45, 1.72, 0.22]} castShadow>
              <boxGeometry args={[0.52, 0.34, 0.24]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
            </mesh>
          )}
          {!wornItems.includes('gloves') && (
            <mesh position={[0.55, 1.68, 0.22]} castShadow>
              <capsuleGeometry args={[0.09, 0.16, 6, 10]} />
              <meshStandardMaterial color="#C7D2FE" roughness={0.38} />
            </mesh>
          )}

          {/* Floor Interaction Ring */}
          <mesh position={[0, 0.02, 1.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.58, 0.72, 28]} />
            <meshStandardMaterial
              color={gowningAllDone ? '#10B981' : activePromptId === 'gowning_shelf' ? '#0284C7' : '#38BDF8'}
              emissive={gowningAllDone ? '#10B981' : activePromptId === 'gowning_shelf' ? '#38BDF8' : '#0EA5E9'}
              emissiveIntensity={1.15}
              roughness={0.25}
              polygonOffset
              polygonOffsetFactor={-1}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Prohibited Items Inspection Kiosk (반입 물품 점검대) */}
        <group
          position={MAP_BOUNDS.locations.inspectionKiosk}
          userData={{ interactId: 'inspection_kiosk' }}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('inspection_kiosk');
          }}
        >
          {/* Painted Gray-White Pedestal */}
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.34, 1.1, 20]} />
            <meshPhysicalMaterial
              color="#E5EBF2"
              roughness={0.25}
              metalness={0.35}
              clearcoat={0.4}
            />
          </mesh>
          {/* Anodized Aluminum Bezel */}
          <mesh position={[0, 1.18, 0.04]} rotation={[-0.42, 0, 0]} castShadow>
            <boxGeometry args={[0.72, 0.48, 0.08]} />
            <meshPhysicalMaterial color="#1E293B" roughness={0.26} metalness={0.62} />
          </mesh>
          {activePromptId === 'inspection_kiosk' && (
            <mesh position={[0, 1.18, 0.04]} rotation={[-0.42, 0, 0]} userData={{ noRaycast: true }}>
              <boxGeometry args={[0.8, 0.56, 0.14]} />
              <meshStandardMaterial
                color="#6366F1"
                emissive="#818CF8"
                emissiveIntensity={1.2}
                side={THREE.BackSide}
                toneMapped={false}
              />
            </mesh>
          )}
          {/* Glossy Emissive Display Screen */}
          <mesh position={[0, 1.19, 0.085]} rotation={[-0.42, 0, 0]}>
            <planeGeometry args={[0.62, 0.38]} />
            <meshPhysicalMaterial
              color={quizPassed ? '#34D399' : gowningAllDone ? '#818CF8' : '#64748B'}
              emissive={quizPassed ? '#10B981' : gowningAllDone ? '#6366F1' : '#38BDF8'}
              emissiveIntensity={quizPassed || gowningAllDone ? 1.35 : 0.75}
              roughness={0.1}
              clearcoat={0.95}
              clearcoatRoughness={0.08}
              toneMapped={false}
            />
          </mesh>
          {/* Sign above Kiosk */}
          <mesh position={[0, 1.78, 0]}>
            <planeGeometry args={[1.4, 0.52]} />
            <meshStandardMaterial
              map={signageTextures.kioskSign}
              emissiveMap={signageTextures.kioskSign}
              emissive="#FFFFFF"
              emissiveIntensity={0.2}
              roughness={0.32}
            />
          </mesh>
          {/* Floor Ring */}
          <mesh position={[0, 0.02, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.45, 0.57, 24]} />
            <meshStandardMaterial
              color={quizPassed ? '#10B981' : gowningAllDone ? '#6366F1' : '#94A3B8'}
              emissive={quizPassed ? '#10B981' : gowningAllDone ? '#818CF8' : '#475569'}
              emissiveIntensity={quizPassed || gowningAllDone ? 1.15 : 0.35}
              roughness={0.25}
              polygonOffset
              polygonOffsetFactor={-1}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Full-Length Cleanroom Mirror */}
        <group
          position={[-3.35, 0, 2.24]}
          userData={{ interactId: 'gowning_mirror' }}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('gowning_mirror');
          }}
        >
          <mesh position={[0, 1.2, -0.36]}>
            <boxGeometry args={[1.66, 2.38, 0.06]} />
            <meshPhysicalMaterial
              color="#DBEAFE"
              emissive="#BAE6FD"
              emissiveIntensity={0.22}
              roughness={0.18}
              metalness={0.45}
            />
          </mesh>

          {/* Brushed Stainless Mirror Frame */}
          <mesh position={[-0.84, 1.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 2.42, 0.78]} />
            <meshPhysicalMaterial
              color="#CBD5E1"
              metalness={0.92}
              roughness={0.22}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
          <mesh position={[0.84, 1.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 2.42, 0.78]} />
            <meshPhysicalMaterial
              color="#CBD5E1"
              metalness={0.92}
              roughness={0.22}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
          <mesh position={[0, 2.42, 0]} castShadow>
            <boxGeometry args={[1.76, 0.1, 0.82]} />
            <meshPhysicalMaterial
              color="#94A3B8"
              metalness={0.9}
              roughness={0.24}
              roughnessMap={brushedSteelRoughnessTex}
            />
          </mesh>
          <mesh position={[0, 0.04, 0.02]} receiveShadow>
            <boxGeometry args={[1.72, 0.08, 0.8]} />
            <meshPhysicalMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} />
          </mesh>

          {/* Top Mirror Signage */}
          <mesh position={[0, 2.75, 0.25]}>
            <planeGeometry args={[1.65, 0.54]} />
            <meshStandardMaterial
              map={signageTextures.mirrorSign}
              emissiveMap={signageTextures.mirrorSign}
              emissive="#FFFFFF"
              emissiveIntensity={0.2}
              roughness={0.32}
            />
          </mesh>

          {activePromptId === 'gowning_mirror' && (
            <mesh position={[0, 1.22, 0]} userData={{ noRaycast: true }}>
              <boxGeometry args={[1.82, 2.5, 0.86]} />
              <meshStandardMaterial
                color="#0284C7"
                emissive="#38BDF8"
                emissiveIntensity={1.2}
                side={THREE.BackSide}
                toneMapped={false}
              />
            </mesh>
          )}

          <pointLight position={[0, 2.1, 0.18]} intensity={0.95} color="#F0F9FF" distance={3.4} />

          <group ref={mirrorCharRef} position={[0, 0.08, -0.02]} userData={{ noRaycast: true }}>
            <CuteCharacter
              profile={profile}
              wornItems={wornItems}
              isMoving={false}
              isIdleBob={true}
              holdingFoup={hasFoup && mountedBayId === null}
            />
          </group>

          {/* Clear Tempered Mirror Glass Pane */}
          <mesh position={[0, 1.22, 0.36]} userData={{ noRaycast: true }}>
            <planeGeometry args={[1.56, 2.24]} />
            <meshPhysicalMaterial
              color="#E0F2FE"
              transparent
              opacity={0.14}
              roughness={0.05}
              metalness={0.1}
              ior={1.52}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              envMapIntensity={1.6}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-0.36, 1.48, 0.365]} rotation={[0, 0, -0.42]} userData={{ noRaycast: true }}>
            <planeGeometry args={[0.14, 1.75]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive="#FFFFFF"
              emissiveIntensity={0.25}
              transparent
              opacity={0.16}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-0.18, 1.42, 0.365]} rotation={[0, 0, -0.42]} userData={{ noRaycast: true }}>
            <planeGeometry args={[0.05, 1.65]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive="#FFFFFF"
              emissiveIntensity={0.25}
              transparent
              opacity={0.1}
              depthWrite={false}
            />
          </mesh>

          <mesh position={[0, 0.02, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.54, 24]} />
            <meshStandardMaterial
              color={gowningAllDone ? '#10B981' : activePromptId === 'gowning_mirror' ? '#0284C7' : '#38BDF8'}
              emissive={gowningAllDone ? '#10B981' : activePromptId === 'gowning_mirror' ? '#38BDF8' : '#0EA5E9'}
              emissiveIntensity={1.15}
              roughness={0.25}
              polygonOffset
              polygonOffsetFactor={-1}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* ==================== PARTITION WALL: GOWNING <-> AIR SHOWER ==================== */}
      <group position={[0, 0, 1.7]}>
        <mesh position={[-3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E5EBF2" roughness={0.52} metalness={0.15} />
        </mesh>
        <mesh position={[3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E5EBF2" roughness={0.52} metalness={0.15} />
        </mesh>
        <mesh position={[0, 3.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 1.1, 0.28]} />
          <meshStandardMaterial color="#DCE6F2" roughness={0.45} metalness={0.22} />
        </mesh>
        <mesh position={[0, 2.95, 0.16]}>
          <planeGeometry args={[2.4, 0.85]} />
          <meshStandardMaterial
            map={signageTextures.airShowerHeader}
            emissiveMap={signageTextures.airShowerHeader}
            emissive="#FFFFFF"
            emissiveIntensity={0.2}
            roughness={0.3}
          />
        </mesh>

        {/* Sliding Front Interlock Door (앞문) */}
        <group ref={frontDoorRef} position={[0, 0, 0]}>
          <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 2.5, 0.12]} />
            <meshPhysicalMaterial
              color="#F4F7FA"
              roughness={0.24}
              metalness={0.32}
              clearcoat={0.45}
            />
          </mesh>
          {/* Clear Tempered Glass Observation Window */}
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[1.3, 1.1, 0.14]} />
            <meshPhysicalMaterial
              color="#E0F2FE"
              transparent
              opacity={0.26}
              roughness={0.05}
              ior={1.52}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              envMapIntensity={1.55}
              depthWrite={false}
            />
          </mesh>
          {/* Glowing Interlock Status Bar */}
          <mesh position={[0, 2.32, 0.08]}>
            <boxGeometry args={[1.5, 0.09, 0.04]} />
            <meshStandardMaterial
              color={frontDoorOpen ? '#10B981' : airShowerRunning ? '#06B6D4' : '#F59E0B'}
              emissive={frontDoorOpen ? '#10B981' : airShowerRunning ? '#22D3EE' : '#F59E0B'}
              emissiveIntensity={1.4}
              roughness={0.18}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Front Door Interlock Control Button Panel */}
        <group
          position={[1.65, 1.12, 0.22]}
          userData={{ interactId: 'front_door' }}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('front_door');
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.48, 0.12]} />
            <meshPhysicalMaterial color="#1E293B" roughness={0.28} metalness={0.65} />
          </mesh>
          {activePromptId === 'front_door' && (
            <mesh userData={{ noRaycast: true }}>
              <boxGeometry args={[0.4, 0.56, 0.18]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.25}
                side={THREE.BackSide}
                toneMapped={false}
              />
            </mesh>
          )}
          <mesh position={[0, 0.05, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 18]} />
            <meshPhysicalMaterial
              color={frontBtnColor}
              emissive={frontBtnColor}
              emissiveIntensity={quizPassed || frontDoorOpen ? 1.35 : 0.3}
              roughness={0.12}
              clearcoat={1.0}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* ==================== ZONE 2: AIR SHOWER CHAMBER (에어샤워실) ==================== */}
      <group>
        {/* Brushed Stainless Perforated Metal Floor */}
        <mesh position={[0, 0.01, -0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3.4, 4.0]} />
          <meshPhysicalMaterial
            map={airShowerFloorTex}
            roughness={0.28}
            roughnessMap={brushedSteelRoughnessTex}
            metalness={0.86}
            anisotropy={0.5}
            envMapIntensity={1.25}
          />
        </mesh>

        {/* Air Shower Chamber Side Frames + Glass Walls + Stainless Nozzles */}
        {[-1.7, 1.7].map((xPos, idx) => (
          <group key={idx} position={[xPos, 0, -0.3]}>
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.18, 0.9, 3.8]} />
              <meshPhysicalMaterial
                color="#DCE4EE"
                roughness={0.26}
                metalness={0.38}
                clearcoat={0.35}
              />
            </mesh>
            <mesh position={[0, 2.55, 0]} castShadow>
              <boxGeometry args={[0.18, 0.3, 3.8]} />
              <meshPhysicalMaterial
                color="#CBD5E1"
                roughness={0.22}
                metalness={0.9}
                roughnessMap={brushedSteelRoughnessTex}
              />
            </mesh>
            {/* Clear Tempered Glass Wall */}
            <mesh position={[0, 1.65, 0]}>
              <boxGeometry args={[0.06, 1.5, 3.4]} />
              <meshPhysicalMaterial
                color="#E0F2FE"
                transparent
                opacity={0.2}
                roughness={0.05}
                ior={1.52}
                clearcoat={1.0}
                clearcoatRoughness={0.04}
                envMapIntensity={1.55}
                depthWrite={false}
              />
            </mesh>
            {/* 4 Brushed Stainless Air Nozzles per side wall */}
            {[-1.0, -0.35, 0.35, 1.0].map((nz, nIdx) => (
              <mesh
                key={nIdx}
                position={[xPos < 0 ? 0.12 : -0.12, 1.2 + (nIdx % 2) * 0.5, nz]}
                rotation={[0, 0, Math.PI / 2]}
              >
                <cylinderGeometry args={[0.06, 0.08, 0.08, 16]} />
                <meshPhysicalMaterial
                  color="#E2E8F0"
                  metalness={0.94}
                  roughness={0.18}
                  roughnessMap={brushedSteelRoughnessTex}
                  anisotropy={0.7}
                  envMapIntensity={1.4}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* Ceiling HEPA Panel inside Air Shower (castShadow disabled) */}
        <mesh position={[0, 2.75, -0.3]}>
          <boxGeometry args={[3.5, 0.2, 4.0]} />
          <meshStandardMaterial color="#EEF2F6" roughness={0.35} metalness={0.25} />
        </mesh>
        <mesh position={[0, 2.63, -0.3]}>
          <boxGeometry args={[2.4, 0.04, 2.8]} />
          <meshStandardMaterial
            color={airShowerRunning ? '#38BDF8' : airShowerCompleted ? '#34D399' : '#E0F2FE'}
            emissive={airShowerRunning ? '#38BDF8' : airShowerCompleted ? '#10B981' : '#BAE6FD'}
            emissiveIntensity={airShowerRunning ? 1.45 : 1.15}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>

        {/* Inside Air Shower Start Button */}
        <group
          position={[-1.52, 1.12, -0.3]}
          userData={{ interactId: 'air_shower_start' }}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('air_shower_start');
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.1, 0.44, 0.3]} />
            <meshPhysicalMaterial color="#1E293B" roughness={0.28} metalness={0.65} />
          </mesh>
          {activePromptId === 'air_shower_start' && (
            <mesh userData={{ noRaycast: true }}>
              <boxGeometry args={[0.18, 0.52, 0.38]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.25}
                side={THREE.BackSide}
                toneMapped={false}
              />
            </mesh>
          )}
          <mesh position={[0.06, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 18]} />
            <meshPhysicalMaterial
              color={airShowerRunning ? '#06B6D4' : airShowerCompleted ? '#10B981' : '#F59E0B'}
              emissive={airShowerRunning ? '#22D3EE' : airShowerCompleted ? '#10B981' : '#F59E0B'}
              emissiveIntensity={1.35}
              roughness={0.12}
              clearcoat={1.0}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Dynamic Wind Particles inside Air Shower */}
        <group userData={{ noRaycast: true }}>
          <AirShowerWindParticles
            active={airShowerRunning}
            center={MAP_BOUNDS.locations.airShowerCenter}
          />
        </group>
      </group>

      {/* ==================== PARTITION WALL: AIR SHOWER <-> CORRIDOR ==================== */}
      <group position={[0, 0, -2.3]}>
        <mesh position={[-3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E5EBF2" roughness={0.52} metalness={0.15} />
        </mesh>
        <mesh position={[3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E5EBF2" roughness={0.52} metalness={0.15} />
        </mesh>
        <mesh position={[0, 3.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 1.1, 0.28]} />
          <meshStandardMaterial color="#DCE6F2" roughness={0.45} metalness={0.22} />
        </mesh>

        {/* Sliding Rear Interlock Door (뒷문) */}
        <group ref={rearDoorRef} position={[0, 0, 0]}>
          <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 2.5, 0.12]} />
            <meshPhysicalMaterial
              color="#F4F7FA"
              roughness={0.24}
              metalness={0.32}
              clearcoat={0.45}
            />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[1.3, 1.1, 0.14]} />
            <meshPhysicalMaterial
              color="#E0F2FE"
              transparent
              opacity={0.26}
              roughness={0.05}
              ior={1.52}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              envMapIntensity={1.55}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 2.32, 0.08]}>
            <boxGeometry args={[1.5, 0.09, 0.04]} />
            <meshStandardMaterial
              color={rearBtnColor}
              emissive={rearBtnColor}
              emissiveIntensity={1.38}
              roughness={0.18}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Rear Door Interlock Control Panel */}
        <group
          position={[1.52, 1.12, 0.22]}
          userData={{ interactId: 'rear_door' }}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('rear_door');
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.46, 0.12]} />
            <meshPhysicalMaterial color="#1E293B" roughness={0.28} metalness={0.65} />
          </mesh>
          {activePromptId === 'rear_door' && (
            <mesh userData={{ noRaycast: true }}>
              <boxGeometry args={[0.38, 0.54, 0.18]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.25}
                side={THREE.BackSide}
                toneMapped={false}
              />
            </mesh>
          )}
          <mesh position={[0, 0.05, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 18]} />
            <meshPhysicalMaterial
              color={rearBtnColor}
              emissive={rearBtnColor}
              emissiveIntensity={1.35}
              roughness={0.12}
              clearcoat={1.0}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* ==================== ZONE 3: CLEANROOM INTERIOR & 9 PROCESS BAYS ==================== */}
      <CleanroomFabInterior
        hasFoup={hasFoup}
        mountedBayId={mountedBayId}
        completedBays={completedBays}
        quickUnlockedStations={quickUnlockedStations}
        packagingCompleted={packagingCompleted}
        activeBayOrder={activeBayOrder}
        chemicalQuizDone={chemicalQuizDone}
        particleMonsters={particleMonsters}
        monsterPositionsRef={monsterPositionsRef}
        monsterImpulsesRef={monsterImpulsesRef}
        monsterHitStatesRef={monsterHitStatesRef}
        hitStopUntilRef={hitStopUntilRef}
        waferTargetRef={waferTargetRef}
        isModalOpen={isModalOpen}
        activePromptId={activePromptId}
        onInteractById={onInteractById}
        onMonsterTouchWafer={onMonsterTouchWafer}
      />
    </group>
  );
};
