import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CHARACTER_OPTIONS,
  CharacterProfile,
  CLEANROOM_ALL_STATIONS,
  FabBayId,
  GowningItemId,
  MAP_BOUNDS,
} from '../../data/processSteps';
import { CuteCharacter } from './CuteCharacter';
import { CleanroomMap } from './CleanroomMap';
import { MonsterHitVisualState, MonsterImpulse } from './CleanroomFabInterior';
import { BasicAttackAnimEvent, FirstPersonHands } from './FirstPersonHands';
import { ParticleMonster } from '../../data/gameSystems';
import { ChampionSkillCastEvent, ChampionSkillVfx } from './ChampionSkillVfx';
import { BasicAttackEvent, ChampionBasicAttackVfx } from './ChampionBasicAttackVfx';
import {
  CombatImpactVfx,
  DamageNumberEvent,
  KillImpactEvent,
} from './CombatImpactVfx';
import { getChampionById } from '../../data/champions';
import {
  CameraAimPose,
  CrosshairAimState,
  evaluateCrosshairAimState,
} from '../../utils/basicAttackTargeting';
import { CleanroomPostProcessing } from './CleanroomPostProcessing';
import {
  getGraphicsQualityConfig,
  GraphicsQuality,
} from '../../utils/graphicsSettings';

export interface NearbyTarget {
  id: string;
  label: string;
}

export interface JoystickVector {
  x: number;
  y: number;
}

export interface PlayerPose {
  x: number;
  z: number;
  yaw: number;
}

export interface TeleportRequest {
  x: number;
  z: number;
  camYaw: number;
  facingYaw: number;
  seq: number;
}

export interface ScreenShakeRequest {
  seq: number;
  intensity: number;
  durationSec?: number;
}

interface FabSceneProps {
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
  damageNumbers?: DamageNumberEvent[];
  killImpacts?: KillImpactEvent[];
  onCoinArrived?: (isBig: boolean) => void;
  skillCasts: ChampionSkillCastEvent[];
  basicAttackEvents?: BasicAttackEvent[];
  waferShieldActive: boolean;
  shakeSeq: number;
  shakeRequest?: ScreenShakeRequest | null;
  isRunningToggle: boolean;
  isModalOpen: boolean;
  isSoftwareGl: boolean;
  graphicsQuality?: GraphicsQuality;
  inspectTargetId: string | null;
  diveZoomTargetId?: string | null;
  joystickRef: React.MutableRefObject<JoystickVector>;
  playerPoseRef?: React.MutableRefObject<PlayerPose>;
  aimPoseRef?: React.MutableRefObject<CameraAimPose>;
  teleportRequest?: TeleportRequest | null;
  activePrompt: NearbyTarget | null;
  onNearbyTargetChange: (target: NearbyTarget | null) => void;
  onInteractById: (targetId: string) => void;
  onTriggerBasicAttack?: () => void;
  onCrosshairStateChange?: (state: CrosshairAimState) => void;
  onMonsterTouchWafer: (monsterId: string) => void;
  onEnteredAirShower: () => void;
  onEnteredCorridor: () => void;
  onYellowRoomChange: (inYellow: boolean) => void;
  onRunningInCleanroom: () => void;
  onCurrentZoneChange: (zoneId: string) => void;
  onPointerLockChange?: (locked: boolean) => void;
}

// Pre-allocated vectors & raycaster for zero-GC per-frame updates
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.54, 2.6);
const _raycaster = new THREE.Raycaster();
const _centerNdc = new THREE.Vector2(0, 0);
const _aimDirVec = new THREE.Vector3();
const _aimPoseScratch: CameraAimPose = {
  originX: 0,
  originY: 1.58,
  originZ: 7.6,
  dirX: 0,
  dirY: 0,
  dirZ: -1,
};

const EYE_HEIGHT = 1.58;

/**
 * Computes smooth close-up camera & lookAt coordinates facing an equipment's front control panel.
 */
function getInspectCameraPose(
  targetId: string,
  camOut: THREE.Vector3,
  lookOut: THREE.Vector3
): boolean {
  if (targetId.startsWith('bay_')) {
    const id = targetId.replace('bay_', '');
    const st = CLEANROOM_ALL_STATIONS.find((s) => s.id === id);
    if (!st) return false;
    const rotY =
      st.side === 'west'
        ? Math.PI / 2
        : st.side === 'east'
          ? -Math.PI / 2
          : st.side === 'north'
            ? 0
            : Math.PI;
    const nx = Math.sin(rotY);
    const nz = Math.cos(rotY);
    const rx = Math.cos(rotY);
    const rz = -Math.sin(rotY);

    const [ex, , ez] = st.equipmentPos;
    if (id === 'photo') {
      lookOut.set(ex + nx * 0.48 + rx * 0.15, 1.48, ez + nz * 0.48 + rz * 0.15);
      camOut.set(ex + nx * 2.55 + rx * 0.35, 1.62, ez + nz * 2.55 + rz * 0.35);
      return true;
    }
    lookOut.set(ex + nx * 0.48 + rx * 0.4, 1.14, ez + nz * 0.48 + rz * 0.4);
    camOut.set(ex + nx * 1.82 + rx * 0.48, 1.32, ez + nz * 1.82 + rz * 0.48);
    return true;
  }

  if (targetId === 'chemical_cabinet') {
    const [cx, , cz] = MAP_BOUNDS.locations.chemicalCabinet;
    lookOut.set(cx, 1.18, cz - 0.2);
    camOut.set(cx, 1.36, cz - 1.55);
    return true;
  }

  if (targetId === 'gowning_shelf') {
    const [sx, , sz] = MAP_BOUNDS.locations.gowningShelf;
    lookOut.set(sx - 0.25, 1.2, sz);
    camOut.set(sx - 1.75, 1.38, sz);
    return true;
  }

  if (targetId === 'inspection_kiosk') {
    const [kx, , kz] = MAP_BOUNDS.locations.inspectionKiosk;
    lookOut.set(kx, 1.18, kz);
    camOut.set(kx, 1.5, kz + 1.28);
    return true;
  }

  if (targetId === 'env_panel') {
    const [px, py, pz] = MAP_BOUNDS.locations.envPanelWall;
    lookOut.set(px, py, pz - 0.05);
    camOut.set(px, py, pz - 1.55);
    return true;
  }

  return false;
}

/**
 * Computes close dive-in camera & lookAt coordinates straight into the equipment's wafer chamber.
 */
function getDiveZoomCameraPose(
  targetId: string,
  camOut: THREE.Vector3,
  lookOut: THREE.Vector3
): boolean {
  if (!targetId.startsWith('bay_')) return false;
  const rawId = targetId.replace('bay_', '');
  const id =
    rawId === 'transistor_ending'
      ? 'packaging'
      : rawId === 'oxidation'
        ? 'cleaning'
        : rawId;
  const st = CLEANROOM_ALL_STATIONS.find((s) => s.id === id);
  if (!st) return false;
  const rotY =
    st.side === 'west'
      ? Math.PI / 2
      : st.side === 'east'
        ? -Math.PI / 2
        : st.side === 'north'
          ? 0
          : Math.PI;
  const nx = Math.sin(rotY);
  const nz = Math.cos(rotY);
  const [ex, , ez] = st.equipmentPos;
  lookOut.set(ex + nx * 0.05, 1.12, ez + nz * 0.05);
  camOut.set(ex + nx * 0.45, 1.18, ez + nz * 0.45);
  return true;
}

function findInteractId(obj: THREE.Object3D | null): string | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.noRaycast) return '__SKIP__';
    if (typeof cur.userData?.interactId === 'string') {
      return cur.userData.interactId;
    }
    cur = cur.parent;
  }
  return null;
}

/**
 * Populates scene.environment with Three.js procedural RoomEnvironment (zero external HDR files).
 */
const ProceduralEnvironment: React.FC<{ envMapIntensity: number }> = ({
  envMapIntensity,
}) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    scene.environmentIntensity = envMapIntensity;
  }, [scene, envMapIntensity]);

  return null;
};

interface PlayerRigProps {
  profile: CharacterProfile;
  wornItems: GowningItemId[];
  frontDoorOpen: boolean;
  rearDoorOpen: boolean;
  airShowerRunning: boolean;
  airShowerCompleted: boolean;
  hasFoup: boolean;
  mountedBayId: FabBayId | 'packaging' | null;
  completedBays: FabBayId[];
  packagingCompleted: boolean;
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  particleMonsters: ParticleMonster[];
  monsterPositionsRef: React.MutableRefObject<Record<string, { x: number; z: number }>>;
  waferTargetRef: React.MutableRefObject<{ x: number; z: number }>;
  shakeSeq: number;
  shakeRequest?: ScreenShakeRequest | null;
  hitStopUntilRef?: React.MutableRefObject<number>;
  skillCastSeq: number;
  basicAttackAnim: BasicAttackAnimEvent | null;
  isRunningToggle: boolean;
  isModalOpen: boolean;
  inspectTargetId: string | null;
  diveZoomTargetId?: string | null;
  joystickRef: React.MutableRefObject<JoystickVector>;
  playerPoseRef?: React.MutableRefObject<PlayerPose>;
  aimPoseRef?: React.MutableRefObject<CameraAimPose>;
  centerRayTargetRef: React.MutableRefObject<NearbyTarget | null>;
  teleportRequest?: TeleportRequest | null;
  cameraYawRef: React.MutableRefObject<number>;
  fpPitchRef: React.MutableRefObject<number>;
  onNearbyTargetChange: (target: NearbyTarget | null) => void;
  onCrosshairStateChange?: (state: CrosshairAimState) => void;
  onEnteredAirShower: () => void;
  onEnteredCorridor: () => void;
  onYellowRoomChange: (inYellow: boolean) => void;
  onRunningInCleanroom: () => void;
  onCurrentZoneChange: (zoneId: string) => void;
}

const DynamicSceneLighting: React.FC<{
  castShadows: boolean;
  shadowMapSize: number;
}> = ({ castShadows, shadowMapSize }) => {
  return (
    <>
      <hemisphereLight args={['#F0F9FF', '#CBD5E1', 0.65]} />
      <directionalLight
        position={[8, 15, 6]}
        intensity={1.08}
        color="#FFFFFF"
        castShadow={castShadows}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-radius={3.5}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-26}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight
        position={[-8, 9, -24]}
        intensity={0.45}
        color="#E0F2FE"
      />
    </>
  );
};

const PlayerRigAndCamera: React.FC<PlayerRigProps> = ({
  profile,
  wornItems,
  frontDoorOpen,
  rearDoorOpen,
  airShowerRunning,
  airShowerCompleted,
  hasFoup,
  mountedBayId,
  completedBays,
  packagingCompleted,
  activeBayOrder,
  chemicalQuizDone,
  particleMonsters,
  monsterPositionsRef,
  waferTargetRef,
  shakeSeq,
  shakeRequest = null,
  hitStopUntilRef,
  skillCastSeq,
  basicAttackAnim,
  isRunningToggle,
  isModalOpen,
  inspectTargetId,
  diveZoomTargetId = null,
  joystickRef,
  playerPoseRef,
  aimPoseRef,
  centerRayTargetRef,
  teleportRequest,
  cameraYawRef,
  fpPitchRef,
  onNearbyTargetChange,
  onCrosshairStateChange,
  onEnteredAirShower,
  onEnteredCorridor,
  onYellowRoomChange,
  onRunningInCleanroom,
  onCurrentZoneChange,
}) => {
  const playerGroupRef = useRef<THREE.Group>(null);
  const playerPosRef = useRef(
    new THREE.Vector3(
      MAP_BOUNDS.locations.playerSpawn[0],
      0,
      MAP_BOUNDS.locations.playerSpawn[2]
    )
  );
  const playerFacingRef = useRef(Math.PI); // Facing -Z (into the room)
  const isMovingRef = useRef(false);
  const isRunningRef = useRef(false);
  const [isMovingState, setIsMovingState] = useState(false);
  const [isRunningState, setIsRunningState] = useState(false);
  const [inCleanroomState, setInCleanroomState] = useState(false);

  const keysRef = useRef<Record<string, boolean>>({});
  const lastPromptIdRef = useRef<string | null>(null);
  const lastPromptLabelRef = useRef<string>('');
  const lastCrosshairStateRef = useRef<CrosshairAimState>('default');
  const lastZoneIdRef = useRef<string>('gowning');
  const wasInAirShowerRef = useRef(false);
  const wasInCorridorRef = useRef(false);
  const wasInYellowRoomRef = useRef(false);

  // Camera transition & 1st-person raycast throttling
  const camTransitionRef = useRef(0);
  const prevInspectIdRef = useRef<string | null>(inspectTargetId);
  const prevDiveZoomIdRef = useRef<string | null>(diveZoomTargetId);
  const prevAirShowerRef = useRef<boolean>(airShowerRunning);
  const raycastAccumRef = useRef(0);
  const raycastTargetRef = useRef<NearbyTarget | null>(null);

  const { camera, scene } = useThree();

  const activeChampion = useMemo(
    () => getChampionById(profile.championId),
    [profile.championId]
  );

  const skinColor = useMemo(
    () =>
      CHARACTER_OPTIONS.skinTones.find((s) => s.id === profile.skinToneId)?.color ??
      '#FDE2D0',
    [profile.skinToneId]
  );

  const lastTeleportSeqRef = useRef(0);
  const shakeTimeRef = useRef(0);
  const shakeDurationRef = useRef(0.45);
  const shakeIntensityRef = useRef(0.16);
  const lastShakeSeqRef = useRef(0);
  const lastShakeReqSeqRef = useRef(0);

  useEffect(() => {
    if (shakeSeq > 0 && shakeSeq !== lastShakeSeqRef.current) {
      lastShakeSeqRef.current = shakeSeq;
      shakeDurationRef.current = 0.45;
      shakeIntensityRef.current = 0.16;
      shakeTimeRef.current = 0.45;
    }
  }, [shakeSeq]);

  useEffect(() => {
    if (shakeRequest && shakeRequest.seq !== lastShakeReqSeqRef.current) {
      lastShakeReqSeqRef.current = shakeRequest.seq;
      const dur = shakeRequest.durationSec ?? 0.22;
      if (shakeTimeRef.current <= 0 || shakeRequest.intensity >= shakeIntensityRef.current * 0.75) {
        shakeDurationRef.current = dur;
        shakeIntensityRef.current = shakeRequest.intensity;
        shakeTimeRef.current = dur;
      }
    }
  }, [shakeRequest]);

  // Instant teleport handler for '공정 바로가기' & retry stage jumps
  useEffect(() => {
    if (!teleportRequest || teleportRequest.seq === lastTeleportSeqRef.current) return;
    lastTeleportSeqRef.current = teleportRequest.seq;

    playerPosRef.current.set(teleportRequest.x, 0, teleportRequest.z);
    playerFacingRef.current = teleportRequest.facingYaw;
    cameraYawRef.current = teleportRequest.camYaw;
    fpPitchRef.current = -0.05;
    camTransitionRef.current = 1.0;

    if (playerPoseRef) {
      playerPoseRef.current.x = teleportRequest.x;
      playerPoseRef.current.z = teleportRequest.z;
      playerPoseRef.current.yaw = teleportRequest.facingYaw;
    }
  }, [teleportRequest, cameraYawRef, fpPitchRef, playerPoseRef]);

  // Trigger smooth camera glide whenever inspectTargetId, diveZoomTargetId, or airShowerRunning transitions
  useEffect(() => {
    if (
      prevInspectIdRef.current !== inspectTargetId ||
      prevDiveZoomIdRef.current !== diveZoomTargetId ||
      prevAirShowerRef.current !== airShowerRunning
    ) {
      camTransitionRef.current = 1.0;
      prevInspectIdRef.current = inspectTargetId;
      prevDiveZoomIdRef.current = diveZoomTargetId;
      prevAirShowerRef.current = airShowerRunning;
    }
  }, [inspectTargetId, diveZoomTargetId, airShowerRunning]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const buildInteractLabel = (id: string): string => {
    if (id === 'gowning_shelf') return '방진복 선반 열기';
    if (id === 'gowning_mirror') return '전신 거울 (착용 모습 확인)';
    if (id === 'inspection_kiosk') return '반입 물품 OX 점검';
    if (id === 'front_door') {
      return frontDoorOpen ? '에어샤워 앞문 닫기' : '에어샤워 앞문 열기';
    }
    if (id === 'rear_door') {
      return rearDoorOpen ? '에어샤워 뒷문 닫기' : '에어샤워 뒷문 열기';
    }
    if (id === 'air_shower_start') {
      return frontDoorOpen
        ? '앞문 닫고 에어샤워 시작 (15초)'
        : '에어샤워 가동 (15초)';
    }
    if (id === 'fab_npc') {
      return !hasFoup && completedBays.length === 0
        ? '거치대에서 25장 FOUP 받기'
        : '';
    }
    if (id === 'env_panel') return '실시간 환경 패널 · 정보 카드 보기';
    if (id === 'chemical_cabinet') {
      return chemicalQuizDone
        ? '시약장 점검 완료 (MSDS · GHS 다시 보기)'
        : '시약장 점검 · MSDS & GHS 경고 그림 퀴즈';
    }
    if (id.startsWith('particle_')) {
      return `${activeChampion.basicAttack.nameKo} · Q: ${activeChampion.skill.nameKo}`;
    }
    if (id.startsWith('bay_')) {
      const bayId = id.replace('bay_', '');
      const st = CLEANROOM_ALL_STATIONS.find((s) => s.id === bayId);
      if (st) {
        const isDone =
          st.id === 'packaging'
            ? packagingCompleted
            : completedBays.includes(st.id);
        const isNext = st.order === activeBayOrder;
        return isDone
          ? `${st.order}. ${st.nameKo} 완료 확인 (재체험)`
          : isNext
            ? `${st.order}. ${st.nameKo} 장비 조작하기`
            : `${st.order}. ${st.nameKo} 구역 확인`;
      }
    }
    return '상호작용';
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const pos = playerPosRef.current;

    if (airShowerRunning) {
      // Center player smoothly inside Air Shower while spinning & raising arms
      pos.x = THREE.MathUtils.damp(pos.x, 0, 7, dt);
      pos.z = THREE.MathUtils.damp(pos.z, -0.4, 7, dt);
      if (isMovingRef.current) {
        isMovingRef.current = false;
        setIsMovingState(false);
      }
    } else if (!isModalOpen && !inspectTargetId) {
      const keys = keysRef.current;
      let inputX = joystickRef.current.x;
      let inputY = joystickRef.current.y;

      if (keys['KeyW'] || keys['ArrowUp']) inputY += 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputY -= 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;

      const mag = Math.hypot(inputX, inputY);
      if (mag > 0.08) {
        const clampedMag = Math.min(1, mag);
        const nx = inputX / mag;
        const ny = inputY / mag;

        // Camera-relative movement on XZ plane
        const yaw = cameraYawRef.current;
        const forwardX = -Math.sin(yaw);
        const forwardZ = -Math.cos(yaw);
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);

        const moveX = (rightX * nx + forwardX * ny) * clampedMag;
        const moveZ = (rightZ * nx + forwardZ * ny) * clampedMag;

        const sprinting = Boolean(
          keys['ShiftLeft'] || keys['ShiftRight'] || isRunningToggle
        );
        if (sprinting !== isRunningRef.current) {
          isRunningRef.current = sprinting;
          setIsRunningState(sprinting);
        }

        const speed = sprinting ? 6.2 : 3.6;
        let nextX = pos.x + moveX * speed * dt;
        let nextZ = pos.z + moveZ * speed * dt;

        // Warn when running inside the Air Shower or Cleanroom Lab
        if (sprinting && pos.z < 1.55) {
          onRunningInCleanroom();
        }

        // --- Collision Resolution ---
        nextZ = THREE.MathUtils.clamp(nextZ, -21.7, 9.2);

        const crossingFrontWall =
          (pos.z >= 1.7 && nextZ < 2.0) || (pos.z < 1.7 && nextZ > 1.45);
        if (crossingFrontWall) {
          const inDoorGap = Math.abs(nextX) < 0.95;
          if (!frontDoorOpen || !inDoorGap) {
            if (pos.z >= 1.7) nextZ = Math.max(nextZ, 2.0);
            else nextZ = Math.min(nextZ, 1.45);
          }
        }

        if (nextZ < 1.68 && nextZ > -2.28) {
          nextX = THREE.MathUtils.clamp(nextX, -1.32, 1.32);
        }

        const crossingRearWall =
          (pos.z >= -2.3 && nextZ < -2.0) || (pos.z < -2.3 && nextZ > -2.55);
        if (crossingRearWall) {
          const inDoorGap = Math.abs(nextX) < 0.95;
          if (!rearDoorOpen || !inDoorGap) {
            if (pos.z >= -2.3) nextZ = Math.max(nextZ, -2.0);
            else nextZ = Math.min(nextZ, -2.55);
          }
        }

        if (nextZ >= 1.7) {
          nextX = THREE.MathUtils.clamp(nextX, -5.25, 5.25);

          if (nextX > 0.1 && nextX < 2.7 && nextZ > 7.05 && nextZ < 8.15) {
            if (pos.z <= 7.05) nextZ = 7.05;
            else if (pos.z >= 8.15) nextZ = 8.15;
            else if (pos.x <= 0.1) nextX = 0.1;
            else nextX = 2.7;
          }
          if (nextX > 3.15 && nextZ > 3.9 && nextZ < 7.3) {
            nextX = 3.15;
          }
          const dxK = nextX - 2.2;
          const dzK = nextZ - 2.6;
          const distK = Math.hypot(dxK, dzK);
          if (distK < 0.62 && distK > 0.001) {
            nextX = 2.2 + (dxK / distK) * 0.62;
            nextZ = 2.6 + (dzK / distK) * 0.62;
          }
          // Full-length Gowning Room Mirror booth guard
          if (nextX > -4.45 && nextX < -2.25 && nextZ < 2.85) {
            if (pos.z >= 2.85) nextZ = 2.85;
            else if (pos.x <= -4.45) nextX = -4.45;
            else if (pos.x >= -2.25) nextX = -2.25;
            else nextZ = 2.85;
          }
        }

        if (nextZ <= -2.3) {
          nextX = THREE.MathUtils.clamp(nextX, -9.45, 9.45);
          if (nextZ < -2.3 && pos.z <= -2.55) {
            nextZ = THREE.MathUtils.clamp(nextZ, -21.7, -2.6);
          }

          const inSouthPhotoDoor = nextX > -8.0 && nextX < -5.6;
          if (nextX < -4.25 && !inSouthPhotoDoor) {
            if (pos.z >= -13.6 && nextZ < -13.15) nextZ = -13.15;
            else if (pos.z < -13.6 && nextZ > -14.05) nextZ = -14.05;
          }

          const inEastPhotoDoor = nextZ > -19.2 && nextZ < -16.8;
          if (nextZ < -13.45 && !inEastPhotoDoor) {
            if (pos.x >= -4.4 && nextX < -3.95) nextX = -3.95;
            else if (pos.x < -4.4 && nextX > -4.85) nextX = -4.85;
          }

          const dxFC = nextX - 0.9;
          const dzFC = nextZ - -11.8;
          const distFC = Math.hypot(dxFC, dzFC);
          if (distFC < 0.78 && distFC > 0.001) {
            nextX = 0.9 + (dxFC / distFC) * 0.78;
            nextZ = -11.8 + (dzFC / distFC) * 0.78;
          }

          if (nextX > -7.3 && nextX < -5.5 && nextZ > -3.65) {
            nextZ = -3.65;
          }

          // Yellow Room North Photolithography Bench (Spin Coater, Hotplate, Mask Aligner)
          if (nextX < -4.75 && nextZ < -20.55) {
            if (pos.z >= -20.55) nextZ = -20.55;
            else if (pos.x >= -4.75) nextX = -4.75;
            else nextZ = -20.55;
          }

          for (const st of CLEANROOM_ALL_STATIONS) {
            if (st.id === 'photo') {
              // Giant Scanner Body (-9.85..-7.85 x -19.85..-16.15)
              if (nextX > -9.85 && nextX < -7.82 && nextZ > -19.85 && nextZ < -16.15) {
                if (pos.x >= -7.82) nextX = -7.82;
                else if (pos.z <= -19.85) nextZ = -19.85;
                else if (pos.z >= -16.15) nextZ = -16.15;
                else nextX = -7.82;
              }
              // Twin Side-by-Side Load Ports (-7.75..-6.72 x -19.0..-17.0)
              if (nextX > -7.75 && nextX < -6.72 && nextZ > -19.0 && nextZ < -17.0) {
                if (pos.x >= -6.72) nextX = -6.72;
                else if (pos.z <= -19.0) nextZ = -19.0;
                else if (pos.z >= -17.0) nextZ = -17.0;
                else nextX = -6.72;
              }
              continue;
            }
            if (st.id === 'deposition') {
              // Co-Sputtering Chamber + Black 19-inch Rack Cabinet (1.42..4.18 x -22.2..-20.12)
              if (nextX > 1.42 && nextX < 4.18 && nextZ < -20.12) {
                if (pos.z >= -20.12) nextZ = -20.12;
                else if (pos.x <= 1.42) nextX = 1.42;
                else if (pos.x >= 4.18) nextX = 4.18;
                else nextZ = -20.12;
              }
              const dxLp = nextX - st.loadPortPos[0];
              const dzLp = nextZ - st.loadPortPos[2];
              const distLp = Math.hypot(dxLp, dzLp);
              if (distLp < 0.62 && distLp > 0.001) {
                nextX = st.loadPortPos[0] + (dxLp / distLp) * 0.62;
                nextZ = st.loadPortPos[2] + (dzLp / distLp) * 0.62;
              }
              continue;
            }
            const dxEq = nextX - st.equipmentPos[0];
            const dzEq = nextZ - st.equipmentPos[2];
            const distEq = Math.hypot(dxEq, dzEq);
            if (distEq < 1.15 && distEq > 0.001) {
              nextX = st.equipmentPos[0] + (dxEq / distEq) * 1.15;
              nextZ = st.equipmentPos[2] + (dzEq / distEq) * 1.15;
            }
            const dxLp = nextX - st.loadPortPos[0];
            const dzLp = nextZ - st.loadPortPos[2];
            const distLp = Math.hypot(dxLp, dzLp);
            if (distLp < 0.6 && distLp > 0.001) {
              nextX = st.loadPortPos[0] + (dxLp / distLp) * 0.6;
              nextZ = st.loadPortPos[2] + (dzLp / distLp) * 0.6;
            }
          }
        }

        pos.x = nextX;
        pos.z = nextZ;

        // Smooth character facing
        const targetAngle = Math.atan2(moveX, moveZ);
        let diff = targetAngle - playerFacingRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerFacingRef.current += diff * Math.min(1, dt * 12);

        if (!isMovingRef.current) {
          isMovingRef.current = true;
          setIsMovingState(true);
        }
      } else {
        if (isMovingRef.current) {
          isMovingRef.current = false;
          setIsMovingState(false);
        }
        if (isRunningRef.current) {
          isRunningRef.current = false;
          setIsRunningState(false);
        }
      }
    } else {
      if (isMovingRef.current) {
        isMovingRef.current = false;
        setIsMovingState(false);
      }
      if (isRunningRef.current) {
        isRunningRef.current = false;
        setIsRunningState(false);
      }
    }

    // Keep character facing synced with 1st-person look direction for minimap cone & air shower transition
    if (!airShowerRunning && !inspectTargetId) {
      playerFacingRef.current = Math.atan2(
        -Math.sin(cameraYawRef.current),
        -Math.cos(cameraYawRef.current)
      );
    }

    // Apply transform to player group
    if (playerGroupRef.current) {
      playerGroupRef.current.position.copy(pos);
      playerGroupRef.current.rotation.y = playerFacingRef.current;
    }

    // Sync live pose ref for Minimap (zero React re-renders)
    if (playerPoseRef) {
      playerPoseRef.current.x = pos.x;
      playerPoseRef.current.z = pos.z;
      playerPoseRef.current.yaw = playerFacingRef.current;
    }

    // Keep wafer target synced so roaming Particle Monsters pursue the wafer
    if (hasFoup && mountedBayId === null) {
      waferTargetRef.current.x = pos.x;
      waferTargetRef.current.z = pos.z;
    } else {
      waferTargetRef.current.x = MAP_BOUNDS.locations.foupStand[0];
      waferTargetRef.current.z = MAP_BOUNDS.locations.foupStand[2];
    }

    // Zone arrival detection
    const inAirShower = pos.z < 1.55 && pos.z > -2.15 && Math.abs(pos.x) < 1.5;
    if (inAirShower && !wasInAirShowerRef.current) {
      wasInAirShowerRef.current = true;
      onEnteredAirShower();
    } else if (!inAirShower && wasInAirShowerRef.current) {
      wasInAirShowerRef.current = false;
    }

    const inCleanroomLab = pos.z < -2.65;
    if (inCleanroomLab !== inCleanroomState) {
      setInCleanroomState(inCleanroomLab);
    }
    if (inCleanroomLab && !wasInCorridorRef.current) {
      wasInCorridorRef.current = true;
      onEnteredCorridor();
    }

    const inYellowRoom = pos.x < -4.4 && pos.z < -13.6 && pos.z > -22.3;
    if (inYellowRoom !== wasInYellowRoomRef.current) {
      wasInYellowRoomRef.current = inYellowRoom;
      onYellowRoomChange(inYellowRoom);
    }

    // Live Zone ID detection for AI Senior NPC context
    let detectedZoneId = 'gowning';
    if (inAirShower) {
      detectedZoneId = 'air_shower';
    } else if (inCleanroomLab) {
      detectedZoneId = 'corridor';
      const distChemZone = Math.hypot(pos.x - -6.4, pos.z - -3.5);
      if (distChemZone < 2.2) {
        detectedZoneId = 'chemical_cabinet';
      } else if (inYellowRoom) {
        detectedZoneId = 'photo';
      } else {
        let closestDist = 2.8;
        for (const st of CLEANROOM_ALL_STATIONS) {
          const d = Math.hypot(pos.x - st.loadPortPos[0], pos.z - st.loadPortPos[2]);
          if (d < closestDist) {
            closestDist = d;
            detectedZoneId = st.id;
          }
        }
      }
    }
    if (detectedZoneId !== lastZoneIdRef.current) {
      lastZoneIdRef.current = detectedZoneId;
      onCurrentZoneChange(detectedZoneId);
    }

    // --- Camera Update (Dive-In Zoom vs Equipment Focus vs Air Shower vs 1st-Person) ---
    const perspCam = camera as THREE.PerspectiveCamera;
    let targetFov = 62;

    if (diveZoomTargetId && getDiveZoomCameraPose(diveZoomTargetId, _camGoal, _lookGoal)) {
      targetFov = 20;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 2.8, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 2.8, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 2.8, dt);

      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _lookGoal.x, 5.2, dt);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _lookGoal.y, 5.2, dt);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _lookGoal.z, 5.2, dt);
      camera.lookAt(_currentLook);
    } else if (inspectTargetId && getInspectCameraPose(inspectTargetId, _camGoal, _lookGoal)) {
      targetFov = 50;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 6.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 6.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 6.5, dt);

      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _lookGoal.x, 7.5, dt);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _lookGoal.y, 7.5, dt);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _lookGoal.z, 7.5, dt);
      camera.lookAt(_currentLook);
    } else if (airShowerRunning) {
      targetFov = 48;
      _camGoal.set(3.4, 2.35, 1.55);
      _lookGoal.set(0, 1.05, -0.4);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 7.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 7.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 7.5, dt);

      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _lookGoal.x, 9, dt);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _lookGoal.y, 9, dt);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _lookGoal.z, 9, dt);
      camera.lookAt(_currentLook);
    } else {
      const yaw = cameraYawRef.current;
      const pitch = fpPitchRef.current;
      const cosP = Math.cos(pitch);
      const dirX = -Math.sin(yaw) * cosP;
      const dirY = Math.sin(pitch);
      const dirZ = -Math.cos(yaw) * cosP;

      // Subtle eye bob in 1st person only while moving
      const walkBob = isMovingRef.current
        ? Math.sin(performance.now() * (isRunningRef.current ? 0.013 : 0.009)) * 0.022
        : 0;

      _camGoal.set(pos.x, pos.y + EYE_HEIGHT + walkBob, pos.z);
      _lookGoal.set(_camGoal.x + dirX * 5, _camGoal.y + dirY * 5, _camGoal.z + dirZ * 5);

      // Smooth glide when returning from equipment inspection or air shower
      camTransitionRef.current = THREE.MathUtils.damp(camTransitionRef.current, 0, 5.5, dt);
      if (camTransitionRef.current > 0.03) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 8.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 8.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 8.5, dt);

        _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _lookGoal.x, 11, dt);
        _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _lookGoal.y, 11, dt);
        _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _lookGoal.z, 11, dt);
        camera.lookAt(_currentLook);
      } else {
        camera.position.copy(_camGoal);
        _currentLook.copy(_lookGoal);
        camera.lookAt(_currentLook);
      }
    }

    if (perspCam.isPerspectiveCamera && Math.abs(perspCam.fov - targetFov) > 0.08) {
      perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFov, 7, dt);
      perspCam.updateProjectionMatrix();
    }

    // Damped Ground Shock & Attack Impact camera/screen shake (runs even during hit-stop for snappy feel)
    if (shakeTimeRef.current > 0) {
      shakeTimeRef.current = Math.max(0, shakeTimeRef.current - dt);
      const dur = Math.max(0.08, shakeDurationRef.current);
      const amp = (shakeTimeRef.current / dur) * shakeIntensityRef.current;
      const tShake = performance.now() * 0.085;
      camera.position.x += Math.sin(tShake * 1.3) * amp;
      camera.position.y += Math.cos(tShake * 1.9) * amp * 0.85;
      camera.position.z += Math.sin(tShake * 1.1 + 1.2) * amp * 0.65;
    }

    // Sync live 1st-person center crosshair aim pose
    camera.getWorldDirection(_aimDirVec);
    _aimPoseScratch.originX = camera.position.x;
    _aimPoseScratch.originY = camera.position.y;
    _aimPoseScratch.originZ = camera.position.z;
    _aimPoseScratch.dirX = _aimDirVec.x;
    _aimPoseScratch.dirY = _aimDirVec.y;
    _aimPoseScratch.dirZ = _aimDirVec.z;
    if (aimPoseRef) {
      aimPoseRef.current.originX = _aimPoseScratch.originX;
      aimPoseRef.current.originY = _aimPoseScratch.originY;
      aimPoseRef.current.originZ = _aimPoseScratch.originZ;
      aimPoseRef.current.dirX = _aimPoseScratch.dirX;
      aimPoseRef.current.dirY = _aimPoseScratch.dirY;
      aimPoseRef.current.dirZ = _aimPoseScratch.dirZ;
    }

    // --- 1st-Person Center Crosshair Raycast & Aim Evaluation (throttled ~18Hz) ---
    if (!airShowerRunning && !inspectTargetId && !isModalOpen) {
      raycastAccumRef.current += dt;
      if (raycastAccumRef.current >= 0.055) {
        raycastAccumRef.current = 0;
        _raycaster.setFromCamera(_centerNdc, camera);
        _raycaster.far = 5.0;
        const hits = _raycaster.intersectObjects(scene.children, true);
        let aimed: NearbyTarget | null = null;

        for (let i = 0; i < hits.length; i++) {
          const hit = hits[i];
          const foundId = findInteractId(hit.object);
          if (foundId === '__SKIP__') continue;
          if (foundId) {
            const maxReach =
              foundId === 'front_door' ||
              foundId === 'rear_door' ||
              foundId === 'air_shower_start'
                ? 3.1
                : 4.8;
            if (hit.distance <= maxReach) {
              const label = buildInteractLabel(foundId);
              if (label) {
                aimed = { id: foundId, label };
              }
            }
            break;
          }
          // Hit an opaque wall/door/floor/non-interactable object -> blocks line of sight
          break;
        }
        raycastTargetRef.current = aimed;
        centerRayTargetRef.current = aimed;

        const nextCrosshairState = evaluateCrosshairAimState(
          activeChampion,
          _aimPoseScratch,
          particleMonsters,
          monsterPositionsRef.current,
          rearDoorOpen
        );
        if (nextCrosshairState !== lastCrosshairStateRef.current) {
          lastCrosshairStateRef.current = nextCrosshairState;
          onCrosshairStateChange?.(nextCrosshairState);
        }
      }
    } else {
      raycastTargetRef.current = null;
      centerRayTargetRef.current = null;
      if (lastCrosshairStateRef.current !== 'default') {
        lastCrosshairStateRef.current = 'default';
        onCrosshairStateChange?.('default');
      }
    }

    // --- Proximity & Aimed Interactive Target Evaluation ---
    let foundTarget: NearbyTarget | null = null;
    if (!airShowerRunning) {
      if (raycastTargetRef.current) {
        foundTarget = raycastTargetRef.current;
      } else if (inAirShower) {
        if (pos.z < -0.95) {
          foundTarget = {
            id: 'rear_door',
            label: rearDoorOpen ? '뒷문 닫기' : '뒷문 열기 (인터락)',
          };
        } else if (pos.z > 0.75 && frontDoorOpen) {
          foundTarget = {
            id: 'front_door',
            label: '앞문 닫기',
          };
        } else if (!airShowerCompleted) {
          foundTarget = {
            id: 'air_shower_start',
            label: frontDoorOpen
              ? '앞문 닫고 에어샤워 시작 (15초)'
              : '에어샤워 가동 (15초)',
          };
        } else if (frontDoorOpen) {
          foundTarget = {
            id: 'front_door',
            label: '앞문 닫기 (뒷문 해제용)',
          };
        } else {
          foundTarget = {
            id: 'rear_door',
            label: rearDoorOpen ? '뒷문 닫기' : '뒷문 열기 (클린룸 입장)',
          };
        }
      } else {
        const candidates: { id: string; label: string; dist: number }[] = [];

        const distShelf = Math.hypot(pos.x - 3.35, pos.z - 5.6);
        if (distShelf < 2.2) {
          candidates.push({
            id: 'gowning_shelf',
            label: '방진복 선반 열기',
            dist: distShelf,
          });
        }

        const distKiosk = Math.hypot(pos.x - 2.2, pos.z - 2.6);
        if (distKiosk < 1.9) {
          candidates.push({
            id: 'inspection_kiosk',
            label: '반입 물품 OX 점검',
            dist: distKiosk,
          });
        }

        const distMirror = Math.hypot(pos.x - -3.35, pos.z - 2.96);
        if (pos.z >= 1.7 && distMirror < 1.7) {
          candidates.push({
            id: 'gowning_mirror',
            label: '전신 거울 (착용 모습 확인)',
            dist: distMirror,
          });
        }

        const distFrontDoor = Math.hypot(pos.x - 0.6, pos.z - 2.05);
        if (pos.z >= 1.7 && distFrontDoor < 2.1) {
          candidates.push({
            id: 'front_door',
            label: frontDoorOpen ? '에어샤워 앞문 닫기' : '에어샤워 앞문 열기',
            dist: distFrontDoor,
          });
        }

        const distRearDoorCorridor = Math.hypot(pos.x - 0.4, pos.z - -2.55);
        if (pos.z <= -2.3 && distRearDoorCorridor < 1.7) {
          candidates.push({
            id: 'rear_door',
            label: rearDoorOpen ? '에어샤워 뒷문 닫기' : '에어샤워 뒷문 열기',
            dist: distRearDoorCorridor,
          });
        }

        if (!hasFoup && completedBays.length === 0) {
          const distFoupStand = Math.hypot(pos.x - 0.9, pos.z - -11.8);
          if (pos.z <= -2.3 && distFoupStand < 2.25) {
            candidates.push({
              id: 'fab_npc',
              label: '거치대에서 25장 FOUP 받기',
              dist: distFoupStand,
            });
          }
        }

        const distEnvPanel = Math.hypot(pos.x - -3.2, pos.z - -2.8);
        if (pos.z <= -2.3 && distEnvPanel < 1.95) {
          candidates.push({
            id: 'env_panel',
            label: '실시간 환경 패널 · 정보 카드 보기',
            dist: distEnvPanel,
          });
        }

        const distChemCabinet = Math.hypot(pos.x - -6.4, pos.z - -3.6);
        if (pos.z <= -2.3 && distChemCabinet < 2.0) {
          candidates.push({
            id: 'chemical_cabinet',
            label: chemicalQuizDone
              ? '시약장 점검 완료 (MSDS · GHS 다시 보기)'
              : '시약장 점검 · MSDS & GHS 경고 그림 퀴즈',
            dist: distChemCabinet,
          });
        }

        if (pos.z <= -2.6) {
          for (const pm of particleMonsters) {
            if (pm.hp <= 0) continue;
            const livePos = monsterPositionsRef.current[pm.id] ?? { x: pm.x, z: pm.z };
            const distPm = Math.hypot(pos.x - livePos.x, pos.z - livePos.z);
            if (distPm < 2.15) {
              candidates.push({
                id: `particle_${pm.id}`,
                label: buildInteractLabel(`particle_${pm.id}`),
                dist: distPm,
              });
            }
          }

          for (const st of CLEANROOM_ALL_STATIONS) {
            const distLoadPort = Math.hypot(
              pos.x - st.loadPortPos[0],
              pos.z - st.loadPortPos[2]
            );
            const distFloorNum = Math.hypot(
              pos.x - st.floorNumPos[0],
              pos.z - st.floorNumPos[2]
            );
            const distStation = Math.min(distLoadPort, distFloorNum);

            if (distStation < 1.45) {
              candidates.push({
                id: `bay_${st.id}`,
                label: buildInteractLabel(`bay_${st.id}`),
                dist: distStation,
              });
            }
          }
        }

        if (candidates.length > 0) {
          candidates.sort((a, b) => a.dist - b.dist);
          foundTarget = { id: candidates[0].id, label: candidates[0].label };
        }
      }
    }

    const newId = foundTarget?.id ?? null;
    const newLabel = foundTarget?.label ?? '';
    if (newId !== lastPromptIdRef.current || newLabel !== lastPromptLabelRef.current) {
      lastPromptIdRef.current = newId;
      lastPromptLabelRef.current = newLabel;
      onNearbyTargetChange(foundTarget);
    }
  });

  const showAirShowerBody = airShowerRunning;
  const showFirstPersonHands = !airShowerRunning && !inspectTargetId && !diveZoomTargetId;

  return (
    <>
      <group
        ref={playerGroupRef}
        position={MAP_BOUNDS.locations.playerSpawn}
        visible={showAirShowerBody}
        userData={{ noRaycast: true }}
      >
        <CuteCharacter
          profile={profile}
          wornItems={wornItems}
          isMoving={isMovingState}
          isRunning={isRunningState}
          isAirShowering={airShowerRunning}
          isIdleBob={!isMovingState && !airShowerRunning}
          holdingFoup={hasFoup && mountedBayId === null}
          esdDischargeActive={inCleanroomState}
        />
      </group>

      <FirstPersonHands
        visible={showFirstPersonHands}
        isMoving={isMovingState}
        isRunning={isRunningState}
        hasGlovesWorn={wornItems.includes('gloves')}
        hasSmockWorn={wornItems.includes('smock')}
        holdingFoup={hasFoup && mountedBayId === null}
        skinColor={skinColor}
        championId={profile.championId}
        customSuitColorId={profile.customSuitColorId}
        skillCastSeq={skillCastSeq}
        basicAttackEvent={basicAttackAnim}
        hitStopUntilRef={hitStopUntilRef}
      />
    </>
  );
};

export const FabScene: React.FC<FabSceneProps> = ({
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
  damageNumbers = [],
  killImpacts = [],
  onCoinArrived,
  skillCasts,
  basicAttackEvents = [],
  waferShieldActive,
  shakeSeq,
  shakeRequest = null,
  isRunningToggle,
  isModalOpen,
  isSoftwareGl,
  graphicsQuality = 'high',
  inspectTargetId,
  diveZoomTargetId = null,
  joystickRef,
  playerPoseRef,
  aimPoseRef,
  teleportRequest,
  activePrompt,
  onNearbyTargetChange,
  onInteractById,
  onTriggerBasicAttack,
  onCrosshairStateChange,
  onMonsterTouchWafer,
  onEnteredAirShower,
  onEnteredCorridor,
  onYellowRoomChange,
  onRunningInCleanroom,
  onCurrentZoneChange,
  onPointerLockChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cameraYawRef = useRef(0);
  const fpPitchRef = useRef(-0.04);
  const fallbackPlayerPoseRef = useRef<PlayerPose>({ x: 0, z: 7.6, yaw: Math.PI });
  const effectivePlayerPoseRef = playerPoseRef ?? fallbackPlayerPoseRef;
  const centerRayTargetRef = useRef<NearbyTarget | null>(null);
  const waferTargetRef = useRef<{ x: number; z: number }>({
    x: MAP_BOUNDS.locations.foupStand[0],
    z: MAP_BOUNDS.locations.foupStand[2],
  });
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number | null;
    lastX: number;
    lastY: number;
  }>({ pointerId: null, lastX: 0, lastY: 0 });

  // Pointer Lock lifecycle + mousemove for 1st-person PC look
  useEffect(() => {
    const onLockChange = () => {
      const locked =
        document.pointerLockElement !== null &&
        document.pointerLockElement === containerRef.current;
      setIsPointerLocked(locked);
      onPointerLockChange?.(locked);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (
        document.pointerLockElement !== containerRef.current ||
        isModalOpen ||
        airShowerRunning
      ) {
        return;
      }
      cameraYawRef.current -= e.movementX * 0.0024;
      fpPitchRef.current = THREE.MathUtils.clamp(
        fpPitchRef.current - e.movementY * 0.0022,
        -1.15,
        1.15
      );
    };

    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [airShowerRunning, isModalOpen, onPointerLockChange]);

  // Automatically release pointer lock when opening modal or entering air shower
  useEffect(() => {
    if (
      (isModalOpen || airShowerRunning) &&
      document.pointerLockElement === containerRef.current
    ) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore browser exit errors
      }
    }
  }, [airShowerRunning, isModalOpen]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isModalOpen || airShowerRunning) return;

    // 1st-person PC: click locks pointer; if already locked, non-monster aimed prompt interacts, otherwise fire Basic Attack
    if (e.pointerType !== 'touch') {
      if (document.pointerLockElement === containerRef.current) {
        if (e.button === 0) {
          const aimed = centerRayTargetRef.current;
          if (aimed && !aimed.id.startsWith('particle_')) {
            onInteractById(aimed.id);
          } else {
            onTriggerBasicAttack?.();
          }
        }
        return;
      }
      if (e.button === 0) {
        try {
          const maybePromise = containerRef.current?.requestPointerLock?.() as
            | Promise<void>
            | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Fallback to drag-to-look if pointer lock is blocked
        }
      }
    }

    // 1st-person Mobile touch: only right half of screen rotates look (left half is VirtualJoystick)
    if (
      e.pointerType === 'touch' &&
      e.clientX < window.innerWidth * 0.45
    ) {
      return;
    }

    if (dragStateRef.current.pointerId !== null) return;
    dragStateRef.current.pointerId = e.pointerId;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (document.pointerLockElement === containerRef.current) return;
    if (dragStateRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;

    cameraYawRef.current -= dx * 0.0055;
    fpPitchRef.current = THREE.MathUtils.clamp(
      fpPitchRef.current - dy * 0.0045,
      -1.15,
      1.15
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.pointerId === e.pointerId) {
      dragStateRef.current.pointerId = null;
    }
  };

  const qualityConfig = useMemo(
    () => getGraphicsQualityConfig(graphicsQuality, isSoftwareGl),
    [graphicsQuality, isSoftwareGl]
  );

  const latestSkillCastSeq =
    skillCasts.length > 0 ? skillCasts[skillCasts.length - 1].seq : 0;

  const latestBasicAttackAnim: BasicAttackAnimEvent | null =
    basicAttackEvents.length > 0
      ? {
          seq: basicAttackEvents[basicAttackEvents.length - 1].seq,
          comboStep: basicAttackEvents[basicAttackEvents.length - 1].comboStep,
          durationSec: basicAttackEvents[basicAttackEvents.length - 1].durationMs / 1000,
        }
      : null;

  return (
    <div
      ref={containerRef}
      className={`w-full h-full ${
        isPointerLocked ? 'cursor-none' : 'cursor-crosshair'
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <Canvas
        shadows={qualityConfig.shadows ? 'soft' : false}
        dpr={qualityConfig.dpr}
        camera={{ position: [0, EYE_HEIGHT, 7.6], fov: 62, near: 0.08, far: 80 }}
        gl={{
          antialias: isSoftwareGl ? false : !qualityConfig.enablePostProcessing,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <color attach="background" args={['#EBF4FA']} />
        <fog attach="fog" args={['#EBF4FA', 28, 66]} />

        <ProceduralEnvironment envMapIntensity={qualityConfig.envMapIntensity} />

        <DynamicSceneLighting
          castShadows={qualityConfig.shadows}
          shadowMapSize={qualityConfig.shadowMapSize}
        />

        {qualityConfig.enablePostProcessing && (
          <CleanroomPostProcessing config={qualityConfig} />
        )}

        <CleanroomMap
          profile={profile}
          wornItems={wornItems}
          quizPassed={quizPassed}
          frontDoorOpen={frontDoorOpen}
          rearDoorOpen={rearDoorOpen}
          airShowerRunning={airShowerRunning}
          airShowerCompleted={airShowerCompleted}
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
          playerPoseRef={effectivePlayerPoseRef}
          isModalOpen={isModalOpen}
          activePromptId={activePrompt?.id ?? null}
          onInteractById={onInteractById}
          onMonsterTouchWafer={onMonsterTouchWafer}
        />

        <ChampionSkillVfx
          skillCasts={skillCasts}
          waferShieldActive={waferShieldActive}
          waferTargetRef={waferTargetRef}
        />

        <ChampionBasicAttackVfx
          attacks={basicAttackEvents}
          playerPoseRef={effectivePlayerPoseRef}
        />

        <CombatImpactVfx
          damageNumbers={damageNumbers}
          killImpacts={killImpacts}
          playerPoseRef={effectivePlayerPoseRef}
          hitStopUntilRef={hitStopUntilRef}
          onCoinArrived={onCoinArrived}
        />

        <PlayerRigAndCamera
          profile={profile}
          wornItems={wornItems}
          frontDoorOpen={frontDoorOpen}
          rearDoorOpen={rearDoorOpen}
          airShowerRunning={airShowerRunning}
          airShowerCompleted={airShowerCompleted}
          hasFoup={hasFoup}
          mountedBayId={mountedBayId}
          completedBays={completedBays}
          packagingCompleted={packagingCompleted}
          activeBayOrder={activeBayOrder}
          chemicalQuizDone={chemicalQuizDone}
          particleMonsters={particleMonsters}
          monsterPositionsRef={monsterPositionsRef}
          waferTargetRef={waferTargetRef}
          shakeSeq={shakeSeq}
          shakeRequest={shakeRequest}
          hitStopUntilRef={hitStopUntilRef}
          skillCastSeq={latestSkillCastSeq}
          basicAttackAnim={latestBasicAttackAnim}
          isRunningToggle={isRunningToggle}
          isModalOpen={isModalOpen}
          inspectTargetId={inspectTargetId}
          diveZoomTargetId={diveZoomTargetId}
          joystickRef={joystickRef}
          playerPoseRef={effectivePlayerPoseRef}
          aimPoseRef={aimPoseRef}
          centerRayTargetRef={centerRayTargetRef}
          teleportRequest={teleportRequest}
          cameraYawRef={cameraYawRef}
          fpPitchRef={fpPitchRef}
          onNearbyTargetChange={onNearbyTargetChange}
          onCrosshairStateChange={onCrosshairStateChange}
          onEnteredAirShower={onEnteredAirShower}
          onEnteredCorridor={onEnteredCorridor}
          onYellowRoomChange={onYellowRoomChange}
          onRunningInCleanroom={onRunningInCleanroom}
          onCurrentZoneChange={onCurrentZoneChange}
        />
      </Canvas>
    </div>
  );
};
