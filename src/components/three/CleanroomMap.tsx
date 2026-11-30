import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  CharacterProfile,
  FabBayId,
  GowningItemId,
  MAP_BOUNDS,
  SENIOR_ENGINEER,
} from '../../data/processSteps';
import {
  createCleanroomFloorTexture,
  createSignageTexture,
} from '../../three/proceduralTextures';
import { CuteCharacter } from './CuteCharacter';
import { AirShowerWindParticles } from './AirShowerWindParticles';
import { CleanroomFabInterior } from './CleanroomFabInterior';

interface CleanroomMapProps {
  wornItems: GowningItemId[];
  quizPassed: boolean;
  frontDoorOpen: boolean;
  rearDoorOpen: boolean;
  airShowerRunning: boolean;
  airShowerCompleted: boolean;
  hasFoup: boolean;
  mountedBayId: FabBayId | null;
  completedBays: FabBayId[];
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  activePromptId: string | null;
  onInteractById: (targetId: string) => void;
}

const SENIOR_PROFILE: CharacterProfile = {
  name: SENIOR_ENGINEER.nameKo,
  skinToneId: 'warm_peach',
  hairStyle: 'short',
  hairColorId: 'espresso',
};

const FULL_CLEANROOM_GEAR: GowningItemId[] = [
  'slippers',
  'hairnet',
  'mask',
  'hood',
  'smock',
  'boots',
  'gloves',
];

export const CleanroomMap: React.FC<CleanroomMapProps> = ({
  wornItems,
  quizPassed,
  frontDoorOpen,
  rearDoorOpen,
  airShowerRunning,
  airShowerCompleted,
  hasFoup,
  mountedBayId,
  completedBays,
  activeBayOrder,
  chemicalQuizDone,
  activePromptId,
  onInteractById,
}) => {
  const frontDoorRef = useRef<THREE.Group>(null);
  const rearDoorRef = useRef<THREE.Group>(null);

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

  const signageTextures = useMemo(
    () => ({
      gowningWall: createSignageTexture('탈의실 · 방진복 착용 구역', 'Gowning Room · Step 1', {
        bgColor: '#FFFFFF',
        borderColor: '#7DD3FC',
        titleColor: '#0F172A',
        subtitleColor: '#0284C7',
        badgeText: 'ZONE 01',
        badgeBg: '#0284C7',
      }),
      airShowerHeader: createSignageTexture('에어샤워 · 인터락 출입문', 'Air Shower · Interlock Chamber', {
        bgColor: '#F0F9FF',
        borderColor: '#38BDF8',
        titleColor: '#0F172A',
        subtitleColor: '#0369A1',
        badgeText: 'INTERLOCK',
        badgeBg: '#0EA5E9',
      }),
      shelfSign: createSignageTexture('방진복 착용 선반', 'Gowning Rack (7 Steps)', {
        bgColor: '#FFFFFF',
        borderColor: '#34D399',
        titleColor: '#065F46',
        subtitleColor: '#059669',
      }),
      kioskSign: createSignageTexture('반입 금지 물품 점검대', 'Prohibited Items OX Check', {
        bgColor: '#FFFFFF',
        borderColor: '#818CF8',
        titleColor: '#312E81',
        subtitleColor: '#4F46E5',
      }),
    }),
    []
  );

  // Smooth sliding animations for Interlock Doors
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
  });

  const gowningAllDone = wornItems.length === 7;

  return (
    <group>
      {/* ==================== ZONE 1: GOWNING ROOM (탈의실) ==================== */}
      <group>
        {/* Floor */}
        <mesh position={[0, 0, 5.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[11.6, 8.2]} />
          <meshStandardMaterial map={gowningFloorTex} roughness={0.65} metalness={0.05} />
        </mesh>

        {/* Left & Right Walls */}
        <mesh position={[-5.8, 1.8, 5.7]} receiveShadow>
          <boxGeometry args={[0.25, 3.6, 8.2]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.75} />
        </mesh>
        <mesh position={[5.8, 1.8, 5.7]} receiveShadow>
          <boxGeometry args={[0.25, 3.6, 8.2]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.75} />
        </mesh>
        {/* Back Entrance Wall (Z = 9.7) */}
        <mesh position={[0, 1.8, 9.7]} receiveShadow>
          <boxGeometry args={[11.8, 3.6, 0.25]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.75} />
        </mesh>

        {/* Pastel Wall Trim Strip */}
        <mesh position={[-5.65, 0.14, 5.7]}>
          <boxGeometry args={[0.06, 0.28, 8.1]} />
          <meshStandardMaterial color="#BAE6FD" roughness={0.5} />
        </mesh>
        <mesh position={[5.65, 0.14, 5.7]}>
          <boxGeometry args={[0.06, 0.28, 8.1]} />
          <meshStandardMaterial color="#BAE6FD" roughness={0.5} />
        </mesh>

        {/* Gowning Room Wall Signage */}
        <mesh position={[-5.65, 2.3, 5.6]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.6, 0.95]} />
          <meshBasicMaterial map={signageTextures.gowningWall} />
        </mesh>

        {/* Step-Over Bench (신발 교체 벤치) */}
        <group position={[1.4, 0, 7.6]}>
          {/* Wooden Bench Top */}
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 0.1, 0.65]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.6} />
          </mesh>
          {/* Legs */}
          <mesh position={[-0.9, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.4, 10]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0.9, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.4, 10]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.4} metalness={0.3} />
          </mesh>
          {/* Decorative tidy slipper pair on bench floor */}
          <mesh position={[-0.4, 0.05, 0.45]} scale={[1, 0.6, 1.4]} castShadow>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#A7F3D0" roughness={0.55} />
          </mesh>
          <mesh position={[-0.18, 0.05, 0.45]} scale={[1, 0.6, 1.4]} castShadow>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#A7F3D0" roughness={0.55} />
          </mesh>
        </group>

        {/* Gowning Shelf / Locker Rack (방진복 착용 선반) */}
        <group
          position={MAP_BOUNDS.locations.gowningShelf}
          rotation={[0, -Math.PI / 2, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('gowning_shelf');
          }}
        >
          {/* Main Cabinet Frame */}
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.9, 2.3, 0.72]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
          </mesh>
          {/* Pastel Sky Top Accent */}
          <mesh position={[0, 2.34, 0]} castShadow>
            <boxGeometry args={[2.96, 0.12, 0.78]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.4} />
          </mesh>
          {/* Shelf Divider Boards */}
          <mesh position={[0, 0.75, 0.04]} castShadow>
            <boxGeometry args={[2.7, 0.06, 0.68]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.45, 0.04]} castShadow>
            <boxGeometry args={[2.7, 0.06, 0.68]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
          </mesh>
          {/* Sign above shelf */}
          <mesh position={[0, 2.72, 0.1]}>
            <planeGeometry args={[2.2, 0.72]} />
            <meshBasicMaterial map={signageTextures.shelfSign} />
          </mesh>

          {/* 3D Miniature Props on Shelves (visual feedback as items get worn) */}
          {/* Slippers */}
          {!wornItems.includes('slippers') && (
            <mesh position={[-0.9, 0.25, 0.22]} scale={[1, 0.6, 1.3]} castShadow>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshStandardMaterial color="#A7F3D0" roughness={0.5} />
            </mesh>
          )}
          {/* Boots */}
          {!wornItems.includes('boots') && (
            <mesh position={[0.85, 0.3, 0.22]} castShadow>
              <cylinderGeometry args={[0.11, 0.1, 0.3, 12]} />
              <meshStandardMaterial color="#E0F2FE" roughness={0.45} />
            </mesh>
          )}
          {/* Hairnet */}
          {!wornItems.includes('hairnet') && (
            <mesh position={[-0.9, 0.96, 0.22]} castShadow>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#BAE6FD" roughness={0.7} />
            </mesh>
          )}
          {/* Mask */}
          {!wornItems.includes('mask') && (
            <mesh position={[-0.3, 0.94, 0.22]} castShadow>
              <boxGeometry args={[0.24, 0.14, 0.12]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
            </mesh>
          )}
          {/* Hood */}
          {!wornItems.includes('hood') && (
            <mesh position={[0.35, 0.98, 0.22]} castShadow>
              <capsuleGeometry args={[0.12, 0.14, 6, 10]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.5} />
            </mesh>
          )}
          {/* Folded Smock */}
          {!wornItems.includes('smock') && (
            <mesh position={[-0.45, 1.72, 0.22]} castShadow>
              <boxGeometry args={[0.52, 0.34, 0.24]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
            </mesh>
          )}
          {/* Nitrile Gloves */}
          {!wornItems.includes('gloves') && (
            <mesh position={[0.55, 1.68, 0.22]} castShadow>
              <capsuleGeometry args={[0.09, 0.16, 6, 10]} />
              <meshStandardMaterial color="#C7D2FE" roughness={0.4} />
            </mesh>
          )}

          {/* Floor Interaction Ring */}
          <mesh
            position={[0, 0.02, 1.05]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.58, 0.72, 28]} />
            <meshBasicMaterial
              color={gowningAllDone ? '#10B981' : activePromptId === 'gowning_shelf' ? '#0284C7' : '#38BDF8'}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          </mesh>
        </group>

        {/* Prohibited Items Inspection Kiosk (반입 물품 점검대) */}
        <group
          position={MAP_BOUNDS.locations.inspectionKiosk}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('inspection_kiosk');
          }}
        >
          {/* Pedestal */}
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.34, 1.1, 16]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
          </mesh>
          {/* Angled Display Screen */}
          <mesh position={[0, 1.18, 0.04]} rotation={[-0.42, 0, 0]} castShadow>
            <boxGeometry args={[0.72, 0.48, 0.08]} />
            <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.2} />
          </mesh>
          {/* Screen Glow */}
          <mesh position={[0, 1.19, 0.085]} rotation={[-0.42, 0, 0]}>
            <planeGeometry args={[0.62, 0.38]} />
            <meshBasicMaterial
              color={quizPassed ? '#34D399' : gowningAllDone ? '#818CF8' : '#94A3B8'}
            />
          </mesh>
          {/* Sign above Kiosk */}
          <mesh position={[0, 1.78, 0]}>
            <planeGeometry args={[1.4, 0.52]} />
            <meshBasicMaterial map={signageTextures.kioskSign} />
          </mesh>
          {/* Floor Ring */}
          <mesh position={[0, 0.02, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.45, 0.57, 24]} />
            <meshBasicMaterial
              color={quizPassed ? '#10B981' : gowningAllDone ? '#6366F1' : '#CBD5E1'}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          </mesh>
        </group>

        {/* Senior Engineer NPC (민준 선배) */}
        <group
          position={MAP_BOUNDS.locations.seniorNpc}
          rotation={[0, 0.45, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('senior_npc');
          }}
        >
          <CuteCharacter
            profile={SENIOR_PROFILE}
            wornItems={FULL_CLEANROOM_GEAR}
            isMoving={false}
            isIdleBob={true}
          />
          <Html
            position={[0, 2.02, 0]}
            center
            distanceFactor={8}
            style={{ pointerEvents: 'none' }}
          >
            <div className="px-2.5 py-1 rounded-lg bg-white/95 border border-sky-200 shadow-sm text-center whitespace-nowrap">
              <div className="text-[11px] font-bold text-slate-900">
                {SENIOR_ENGINEER.nameKo}
              </div>
              <div className="text-[9px] font-medium text-sky-700">
                선임 엔지니어
              </div>
            </div>
          </Html>
        </group>
      </group>

      {/* ==================== PARTITION WALL: GOWNING <-> AIR SHOWER ==================== */}
      <group position={[0, 0, 1.7]}>
        {/* Left & Right Partition Walls leaving 2.8m center doorway */}
        <mesh position={[-3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.65} />
        </mesh>
        <mesh position={[3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.65} />
        </mesh>
        {/* Top Lintel over Front Door */}
        <mesh position={[0, 3.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 1.1, 0.28]} />
          <meshStandardMaterial color="#E0F2FE" roughness={0.5} />
        </mesh>
        {/* Air Shower Header Sign */}
        <mesh position={[0, 2.95, 0.16]}>
          <planeGeometry args={[2.4, 0.85]} />
          <meshBasicMaterial map={signageTextures.airShowerHeader} />
        </mesh>

        {/* Sliding Front Interlock Door (앞문) */}
        <group ref={frontDoorRef} position={[0, 0, 0]}>
          <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 2.5, 0.12]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} metalness={0.2} />
          </mesh>
          {/* Observation Glass Window inside Door */}
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[1.3, 1.1, 0.14]} />
            <meshStandardMaterial
              color="#BAE6FD"
              transparent
              opacity={0.42}
              roughness={0.15}
              depthWrite={false}
            />
          </mesh>
          {/* Interlock Status Light Bar on Door */}
          <mesh position={[0, 2.32, 0.08]}>
            <boxGeometry args={[1.5, 0.09, 0.04]} />
            <meshBasicMaterial
              color={frontDoorOpen ? '#10B981' : airShowerRunning ? '#06B6D4' : '#F59E0B'}
            />
          </mesh>
        </group>

        {/* Front Door Interlock Control Button Panel */}
        <group
          position={[1.65, 1.12, 0.22]}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('front_door');
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.48, 0.12]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.05, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 16]} />
            <meshBasicMaterial color={frontDoorOpen ? '#10B981' : quizPassed ? '#38BDF8' : '#94A3B8'} />
          </mesh>
        </group>
      </group>

      {/* ==================== ZONE 2: AIR SHOWER CHAMBER (에어샤워실) ==================== */}
      <group>
        {/* Perforated Metal Floor */}
        <mesh position={[0, 0.01, -0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3.4, 4.0]} />
          <meshStandardMaterial map={airShowerFloorTex} roughness={0.4} metalness={0.35} />
        </mesh>

        {/* Air Shower Chamber Side Frames + Glass Walls */}
        {[-1.7, 1.7].map((xPos, idx) => (
          <group key={idx} position={[xPos, 0, -0.3]}>
            {/* Solid lower panel */}
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.18, 0.9, 3.8]} />
              <meshStandardMaterial color="#E0F2FE" roughness={0.45} metalness={0.15} />
            </mesh>
            {/* Upper frame */}
            <mesh position={[0, 2.55, 0]} castShadow>
              <boxGeometry args={[0.18, 0.3, 3.8]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.4} metalness={0.3} />
            </mesh>
            {/* Clear Glass Window */}
            <mesh position={[0, 1.65, 0]}>
              <boxGeometry args={[0.06, 1.5, 3.4]} />
              <meshStandardMaterial
                color="#E0F2FE"
                transparent
                opacity={0.22}
                roughness={0.1}
                depthWrite={false}
              />
            </mesh>
            {/* 4 Air Nozzles per side wall */}
            {[-1.0, -0.35, 0.35, 1.0].map((nz, nIdx) => (
              <mesh
                key={nIdx}
                position={[xPos < 0 ? 0.12 : -0.12, 1.2 + (nIdx % 2) * 0.5, nz]}
                rotation={[0, 0, Math.PI / 2]}
              >
                <cylinderGeometry args={[0.06, 0.08, 0.08, 12]} />
                <meshStandardMaterial color="#64748B" roughness={0.3} metalness={0.6} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Ceiling HEPA Panel inside Air Shower */}
        <mesh position={[0, 2.75, -0.3]} castShadow>
          <boxGeometry args={[3.5, 0.2, 4.0]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.63, -0.3]}>
          <boxGeometry args={[2.4, 0.04, 2.8]} />
          <meshBasicMaterial
            color={airShowerRunning ? '#38BDF8' : airShowerCompleted ? '#34D399' : '#BAE6FD'}
          />
        </mesh>

        {/* Inside Air Shower Start Button */}
        <group
          position={[-1.52, 1.12, -0.3]}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('air_shower_start');
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.1, 0.44, 0.3]} />
            <meshStandardMaterial color="#334155" roughness={0.4} />
          </mesh>
          <mesh position={[0.06, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 16]} />
            <meshBasicMaterial
              color={airShowerRunning ? '#06B6D4' : airShowerCompleted ? '#10B981' : '#F59E0B'}
            />
          </mesh>
        </group>

        {/* Dynamic Wind Particles inside Air Shower */}
        <AirShowerWindParticles
          active={airShowerRunning}
          center={MAP_BOUNDS.locations.airShowerCenter}
        />
      </group>

      {/* ==================== PARTITION WALL: AIR SHOWER <-> CORRIDOR ==================== */}
      <group position={[0, 0, -2.3]}>
        <mesh position={[-3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.65} />
        </mesh>
        <mesh position={[3.65, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 3.6, 0.28]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.65} />
        </mesh>
        <mesh position={[0, 3.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 1.1, 0.28]} />
          <meshStandardMaterial color="#DBEAFE" roughness={0.5} />
        </mesh>

        {/* Sliding Rear Interlock Door (뒷문) */}
        <group ref={rearDoorRef} position={[0, 0, 0]}>
          <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 2.5, 0.12]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[1.3, 1.1, 0.14]} />
            <meshStandardMaterial
              color="#BAE6FD"
              transparent
              opacity={0.42}
              roughness={0.15}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 2.32, 0.08]}>
            <boxGeometry args={[1.5, 0.09, 0.04]} />
            <meshBasicMaterial
              color={
                rearDoorOpen
                  ? '#10B981'
                  : !frontDoorOpen && airShowerCompleted
                    ? '#38BDF8'
                    : '#EF4444'
              }
            />
          </mesh>
        </group>

        {/* Rear Door Interlock Control Panel (Accessible inside Air Shower) */}
        <group
          position={[1.52, 1.12, 0.22]}
          onClick={(e) => {
            e.stopPropagation();
            onInteractById('rear_door');
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.46, 0.12]} />
            <meshStandardMaterial color="#334155" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.05, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 16]} />
            <meshBasicMaterial
              color={
                rearDoorOpen
                  ? '#10B981'
                  : !frontDoorOpen && airShowerCompleted
                    ? '#38BDF8'
                    : '#EF4444'
              }
            />
          </mesh>
        </group>
      </group>

      {/* ==================== ZONE 3: CLEANROOM INTERIOR & 9 PROCESS BAYS ==================== */}
      <CleanroomFabInterior
        hasFoup={hasFoup}
        mountedBayId={mountedBayId}
        completedBays={completedBays}
        activeBayOrder={activeBayOrder}
        chemicalQuizDone={chemicalQuizDone}
        activePromptId={activePromptId}
        onInteractById={onInteractById}
      />
    </group>
  );
};
