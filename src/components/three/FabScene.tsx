import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterProfile,
  FAB_BAYS,
  FabBayId,
  GowningItemId,
  MAP_BOUNDS,
} from '../../data/processSteps';
import { CuteCharacter } from './CuteCharacter';
import { CleanroomMap } from './CleanroomMap';

export interface NearbyTarget {
  id: string;
  label: string;
}

export interface JoystickVector {
  x: number;
  y: number;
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
  mountedBayId: FabBayId | null;
  completedBays: FabBayId[];
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  isRunningToggle: boolean;
  isModalOpen: boolean;
  isSoftwareGl: boolean;
  inYellowRoom: boolean;
  joystickRef: React.MutableRefObject<JoystickVector>;
  activePrompt: NearbyTarget | null;
  onNearbyTargetChange: (target: NearbyTarget | null) => void;
  onInteractById: (targetId: string) => void;
  onEnteredAirShower: () => void;
  onEnteredCorridor: () => void;
  onYellowRoomChange: (inYellow: boolean) => void;
  onRunningInCleanroom: () => void;
  onCurrentZoneChange: (zoneId: string) => void;
}

// Pre-allocated vectors for zero-GC per-frame updates
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.1, 7.6);

/**
 * Populates scene.environment with Three.js procedural RoomEnvironment (zero external HDR files).
 */
const ProceduralEnvironment: React.FC = () => {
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
  mountedBayId: FabBayId | null;
  completedBays: FabBayId[];
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  isRunningToggle: boolean;
  isModalOpen: boolean;
  joystickRef: React.MutableRefObject<JoystickVector>;
  cameraYawRef: React.MutableRefObject<number>;
  cameraPitchRef: React.MutableRefObject<number>;
  cameraDistanceRef: React.MutableRefObject<number>;
  onNearbyTargetChange: (target: NearbyTarget | null) => void;
  onEnteredAirShower: () => void;
  onEnteredCorridor: () => void;
  onYellowRoomChange: (inYellow: boolean) => void;
  onRunningInCleanroom: () => void;
  onCurrentZoneChange: (zoneId: string) => void;
}

// Pre-allocated colors for smooth Yellow Room lighting transitions
const _bgNormal = new THREE.Color('#EBF4FA');
const _bgYellow = new THREE.Color('#FEF08A');
const _fogNormal = new THREE.Color('#EBF4FA');
const _fogYellow = new THREE.Color('#FDE68A');
const _hemiSkyNormal = new THREE.Color('#E0F2FE');
const _hemiSkyYellow = new THREE.Color('#FDE047');
const _hemiGndNormal = new THREE.Color('#CBD5E1');
const _hemiGndYellow = new THREE.Color('#D97706');
const _keyNormal = new THREE.Color('#FFF7ED');
const _keyYellow = new THREE.Color('#FACC15');
const _rimNormal = new THREE.Color('#BAE6FD');
const _rimYellow = new THREE.Color('#FDE047');

const DynamicSceneLighting: React.FC<{
  inYellowRoom: boolean;
  isSoftwareGl: boolean;
}> = ({ inYellowRoom, isSoftwareGl }) => {
  const { scene } = useThree();
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);

  useFrame((_, delta) => {
    const t = Math.min(1, delta * 5.5);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(inYellowRoom ? _bgYellow : _bgNormal, t);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(inYellowRoom ? _fogYellow : _fogNormal, t);
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerp(inYellowRoom ? _hemiSkyYellow : _hemiSkyNormal, t);
      hemiRef.current.groundColor.lerp(inYellowRoom ? _hemiGndYellow : _hemiGndNormal, t);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        inYellowRoom ? 1.05 : 0.8,
        t
      );
    }
    if (keyRef.current) {
      keyRef.current.color.lerp(inYellowRoom ? _keyYellow : _keyNormal, t);
      keyRef.current.intensity = THREE.MathUtils.lerp(
        keyRef.current.intensity,
        inYellowRoom ? 1.5 : 1.3,
        t
      );
    }
    if (rimRef.current) {
      rimRef.current.color.lerp(inYellowRoom ? _rimYellow : _rimNormal, t);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} args={['#E0F2FE', '#CBD5E1', 0.8]} />
      <directionalLight
        ref={keyRef}
        position={[7, 14, 8]}
        intensity={1.3}
        color="#FFF7ED"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight
        ref={rimRef}
        position={[-6, 8, -24]}
        intensity={0.55}
        color="#BAE6FD"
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
  activeBayOrder,
  chemicalQuizDone,
  isRunningToggle,
  isModalOpen,
  joystickRef,
  cameraYawRef,
  cameraPitchRef,
  cameraDistanceRef,
  onNearbyTargetChange,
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
  const [isMovingState, setIsMovingState] = React.useState(false);
  const [isRunningState, setIsRunningState] = React.useState(false);
  const [inCleanroomState, setInCleanroomState] = React.useState(false);

  const keysRef = useRef<Record<string, boolean>>({});
  const lastPromptIdRef = useRef<string | null>(null);
  const lastPromptLabelRef = useRef<string>('');
  const lastZoneIdRef = useRef<string>('gowning');
  const wasInAirShowerRef = useRef(false);
  const wasInCorridorRef = useRef(false);
  const wasInYellowRoomRef = useRef(false);

  const { camera } = useThree();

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
    } else if (!isModalOpen) {
      const keys = keysRef.current;
      let inputX = joystickRef.current.x;
      let inputY = joystickRef.current.y; // +y = forward (-Z in world when yaw=0)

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

        // Warn when running inside the Air Shower or Cleanroom Corridor/Bays
        if (sprinting && pos.z < 1.55) {
          onRunningInCleanroom();
        }

        // --- Collision Resolution ---
        // 1. Global outer Z bounds
        nextZ = THREE.MathUtils.clamp(nextZ, -31.5, 9.2);

        // 2. Partition Wall 1 (Z = 1.7, thickness ~0.35 -> [1.45, 2.0])
        const crossingFrontWall =
          (pos.z >= 1.7 && nextZ < 2.0) || (pos.z < 1.7 && nextZ > 1.45);
        if (crossingFrontWall) {
          const inDoorGap = Math.abs(nextX) < 0.95;
          if (!frontDoorOpen || !inDoorGap) {
            if (pos.z >= 1.7) nextZ = Math.max(nextZ, 2.0);
            else nextZ = Math.min(nextZ, 1.45);
          }
        }

        // 3. Air Shower side walls when inside Z in [-2.3, 1.7]
        if (nextZ < 1.68 && nextZ > -2.28) {
          nextX = THREE.MathUtils.clamp(nextX, -1.32, 1.32);
        }

        // 4. Partition Wall 2 (Z = -2.3, thickness ~0.35 -> [-2.55, -2.0])
        const crossingRearWall =
          (pos.z >= -2.3 && nextZ < -2.0) || (pos.z < -2.3 && nextZ > -2.55);
        if (crossingRearWall) {
          const inDoorGap = Math.abs(nextX) < 0.95;
          if (!rearDoorOpen || !inDoorGap) {
            if (pos.z >= -2.3) nextZ = Math.max(nextZ, -2.0);
            else nextZ = Math.min(nextZ, -2.55);
          }
        }

        // 5. Gowning Room Bounds & Furniture Colliders (Z >= 1.7)
        if (nextZ >= 1.7) {
          nextX = THREE.MathUtils.clamp(nextX, -5.25, 5.25);

          // Bench at [1.4, 7.6]
          if (nextX > 0.1 && nextX < 2.7 && nextZ > 7.05 && nextZ < 8.15) {
            if (pos.z <= 7.05) nextZ = 7.05;
            else if (pos.z >= 8.15) nextZ = 8.15;
            else if (pos.x <= 0.1) nextX = 0.1;
            else nextX = 2.7;
          }
          // Gowning Shelf at X > 3.15, Z in [3.9, 7.3]
          if (nextX > 3.15 && nextZ > 3.9 && nextZ < 7.3) {
            nextX = 3.15;
          }
          // Inspection Kiosk at [2.2, 2.6]
          const dxK = nextX - 2.2;
          const dzK = nextZ - 2.6;
          const distK = Math.hypot(dxK, dzK);
          if (distK < 0.62 && distK > 0.001) {
            nextX = 2.2 + (dxK / distK) * 0.62;
            nextZ = 2.6 + (dzK / distK) * 0.62;
          }
          // Senior NPC collider at [-2.4, 5.2]
          const dxN = nextX - -2.4;
          const dzN = nextZ - 5.2;
          const distN = Math.hypot(dxN, dzN);
          if (distN < 0.65 && distN > 0.001) {
            nextX = -2.4 + (dxN / distN) * 0.65;
            nextZ = 5.2 + (dzN / distN) * 0.65;
          }
        }

        // 6. Cleanroom Corridor & 9 Bays Colliders (Z <= -2.3)
        if (nextZ <= -2.3) {
          const inPhotoBayZ = nextZ < -11.45 && nextZ > -16.55;

          if (pos.x < -2.75) {
            // Already inside Photo Bay (Yellow Room): keep inside room bounds
            nextZ = THREE.MathUtils.clamp(nextZ, -16.55, -11.45);
            nextX = THREE.MathUtils.clamp(nextX, -5.0, 2.45);
          } else if (inPhotoBayZ && nextX < 0) {
            // Entering Photo Bay (Yellow Room) from corridor
            nextX = THREE.MathUtils.clamp(nextX, -5.0, 2.95);
          } else {
            // Check if inside one of the 4 lateral bay openings
            const bayBands = [-7.0, -14.0, -21.0, -28.0];
            const inBayOpening = bayBands.some(
              (bz) => nextZ < bz + 2.4 && nextZ > bz - 2.4
            );
            if (inBayOpening) {
              // Can walk up to Load Port fronts (X in [-2.95, 2.95])
              nextX = THREE.MathUtils.clamp(nextX, -2.95, 2.95);
            } else if (nextZ < -30.5) {
              nextX = THREE.MathUtils.clamp(nextX, -2.4, 2.4);
              nextZ = Math.max(nextZ, -31.35);
            } else {
              nextX = THREE.MathUtils.clamp(nextX, -2.45, 2.45);
            }
          }

          // Photo Bay Load Port Pedestal collider at [-3.4, -14.0]
          const dxLP = nextX - -3.4;
          const dzLP = nextZ - -14.0;
          const distLP = Math.hypot(dxLP, dzLP);
          if (distLP < 0.64 && distLP > 0.001) {
            nextX = -3.4 + (dxLP / distLP) * 0.64;
            nextZ = -14.0 + (dzLP / distLP) * 0.64;
          }

          // Fab Process NPC + FOUP Cart Collider at [-1.7, -4.1] & [-1.0, -3.85]
          const dxFN = nextX - -1.7;
          const dzFN = nextZ - -4.1;
          const distFN = Math.hypot(dxFN, dzFN);
          if (distFN < 0.65 && distFN > 0.001) {
            nextX = -1.7 + (dxFN / distFN) * 0.65;
            nextZ = -4.1 + (dzFN / distFN) * 0.65;
          }
          const dxFC = nextX - -1.0;
          const dzFC = nextZ - -3.85;
          const distFC = Math.hypot(dxFC, dzFC);
          if (distFC < 0.62 && distFC > 0.001) {
            nextX = -1.0 + (dxFC / distFC) * 0.62;
            nextZ = -3.85 + (dzFC / distFC) * 0.62;
          }
          // Chemical Cabinet Collider at [2.42, -10.5]
          if (nextZ > -11.35 && nextZ < -9.65 && nextX > 1.82) {
            nextX = 1.82;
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

    // Apply transform to player group
    if (playerGroupRef.current) {
      playerGroupRef.current.position.copy(pos);
      playerGroupRef.current.rotation.y = playerFacingRef.current;
    }

    // Zone arrival detection
    const inAirShower = pos.z < 1.55 && pos.z > -2.15 && Math.abs(pos.x) < 1.5;
    if (inAirShower && !wasInAirShowerRef.current) {
      wasInAirShowerRef.current = true;
      onEnteredAirShower();
    } else if (!inAirShower && wasInAirShowerRef.current) {
      wasInAirShowerRef.current = false;
    }

    const inCorridor = pos.z < -2.65;
    if (inCorridor !== inCleanroomState) {
      setInCleanroomState(inCorridor);
    }
    if (inCorridor && !wasInCorridorRef.current) {
      wasInCorridorRef.current = true;
      onEnteredCorridor();
    }

    const inYellowRoom = pos.x < -2.65 && pos.z < -11.2 && pos.z > -16.8;
    if (inYellowRoom !== wasInYellowRoomRef.current) {
      wasInYellowRoomRef.current = inYellowRoom;
      onYellowRoomChange(inYellowRoom);
    }

    // Live Zone ID detection for AI Senior NPC context
    let detectedZoneId = 'gowning';
    if (inAirShower) {
      detectedZoneId = 'air_shower';
    } else if (inCorridor) {
      detectedZoneId = 'corridor';
      const distChemZone = Math.hypot(pos.x - 1.95, pos.z - -10.5);
      if (distChemZone < 2.2) {
        detectedZoneId = 'chemical_cabinet';
      } else {
        let closestDist = 3.2;
        for (const bay of FAB_BAYS) {
          const d = Math.hypot(pos.x - bay.loadPortPos[0], pos.z - bay.loadPortPos[2]);
          const dEquip =
            bay.id === 'photo' ? Math.hypot(pos.x - -5.3, pos.z - -14.0) : Infinity;
          const minD = Math.min(d, dEquip);
          if (minD < closestDist) {
            closestDist = minD;
            detectedZoneId = bay.id;
          }
        }
      }
    }
    if (detectedZoneId !== lastZoneIdRef.current) {
      lastZoneIdRef.current = detectedZoneId;
      onCurrentZoneChange(detectedZoneId);
    }

    // Proximity interactive target evaluation
    let foundTarget: NearbyTarget | null = null;
    if (!airShowerRunning) {
      // 1. Inside Air Shower: Rear Door vs Start Air Shower vs Front Door
      if (inAirShower) {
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
        // Check distances to room interactables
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

        const distNpc = Math.hypot(pos.x - -2.4, pos.z - 5.2);
        if (distNpc < 2.0) {
          candidates.push({
            id: 'senior_npc',
            label: '민준 선배에게 말 걸기 (AI 질문)',
            dist: distNpc,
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

        // Cleanroom Interior: Process Engineer NPC (수진 선배 · FOUP 25장 수령 & AI 질문)
        const distFabNpc = Math.hypot(pos.x - -1.4, pos.z - -4.0);
        if (pos.z <= -2.3 && distFabNpc < 1.95) {
          candidates.push({
            id: 'fab_npc',
            label:
              !hasFoup && completedBays.length === 0
                ? '수진 선배에게 25장 FOUP 받기'
                : '수진 선배에게 말 걸기 (AI 질문)',
            dist: distFabNpc,
          });
        }

        // Cleanroom Wall Environmental Panel
        const distEnvPanel = Math.hypot(pos.x - 2.3, pos.z - -3.6);
        if (pos.z <= -2.3 && distEnvPanel < 1.85) {
          candidates.push({
            id: 'env_panel',
            label: '실시간 환경 패널 · 정보 카드 보기',
            dist: distEnvPanel,
          });
        }

        // Cleanroom Chemical Cabinet (시약장 · MSDS & GHS 그림 맞추기)
        const distChemCabinet = Math.hypot(pos.x - 1.95, pos.z - -10.5);
        if (pos.z <= -2.3 && distChemCabinet < 1.95) {
          candidates.push({
            id: 'chemical_cabinet',
            label: chemicalQuizDone
              ? '시약장 점검 완료 (MSDS · GHS 다시 보기)'
              : '시약장 점검 · MSDS & GHS 경고 그림 퀴즈',
            dist: distChemCabinet,
          });
        }

        // 9 Fab Bay Load Ports (plus Photo Bay interior equipment)
        if (pos.z <= -3.5) {
          for (const bay of FAB_BAYS) {
            const distLoadPort = Math.hypot(
              pos.x - bay.loadPortPos[0],
              pos.z - bay.loadPortPos[2]
            );
            const distEquip =
              bay.id === 'photo'
                ? Math.hypot(pos.x - -5.3, pos.z - -14.0)
                : Infinity;
            const distBay = Math.min(distLoadPort, distEquip);

            if (distBay < 2.2) {
              const isDone = completedBays.includes(bay.id);
              const isNext = bay.order === activeBayOrder;
              const hasInteractiveLab =
                bay.id === 'cleaning' ||
                bay.id === 'deposition' ||
                bay.id === 'photo' ||
                bay.id === 'etching' ||
                bay.id === 'ion_implant' ||
                bay.id === 'cmp' ||
                bay.id === 'metallization' ||
                bay.id === 'metrology' ||
                bay.id === 'eds_test';
              candidates.push({
                id: `bay_${bay.id}`,
                label: isDone
                  ? `${bay.order}. ${bay.nameKo} 완료 확인 (재체험)`
                  : hasInteractiveLab
                    ? isNext
                      ? `${bay.order}. ${bay.nameKo} 장비 조작하기`
                      : `${bay.order}. ${bay.nameKo} 구역 확인`
                    : isNext
                      ? `${bay.order}. ${bay.nameKo} 로드포트에 FOUP 올리기`
                      : `${bay.order}. ${bay.nameKo} 로드포트 확인`,
                dist: distBay,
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

    // --- 3rd-Person Follow Camera (Smooth Damping) ---
    if (airShowerRunning) {
      // 3/4 Glass Chamber Showcase Camera during 15s Air Shower
      _camGoal.set(3.4, 2.35, 1.55);
      _lookGoal.set(0, 1.05, -0.4);
    } else {
      const yaw = cameraYawRef.current;
      const pitch = cameraPitchRef.current;
      const dist = cameraDistanceRef.current;

      const horizDist = Math.cos(pitch) * dist;
      const vertDist = Math.sin(pitch) * dist;

      _camGoal.set(
        pos.x + Math.sin(yaw) * horizDist,
        Math.max(0.8, pos.y + 1.15 + vertDist),
        pos.z + Math.cos(yaw) * horizDist
      );
      _lookGoal.set(pos.x, pos.y + 1.05, pos.z);
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 7.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 7.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 7.5, dt);

    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _lookGoal.x, 9, dt);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _lookGoal.y, 9, dt);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _lookGoal.z, 9, dt);
    camera.lookAt(_currentLook);
  });

  return (
    <group ref={playerGroupRef} position={MAP_BOUNDS.locations.playerSpawn}>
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
  activeBayOrder,
  chemicalQuizDone,
  isRunningToggle,
  isModalOpen,
  isSoftwareGl,
  inYellowRoom,
  joystickRef,
  activePrompt,
  onNearbyTargetChange,
  onInteractById,
  onEnteredAirShower,
  onEnteredCorridor,
  onYellowRoomChange,
  onRunningInCleanroom,
  onCurrentZoneChange,
}) => {
  const cameraYawRef = useRef(0);
  const cameraPitchRef = useRef(0.38);
  const cameraDistanceRef = useRef(5.3);

  const dragStateRef = useRef<{
    pointerId: number | null;
    lastX: number;
    lastY: number;
  }>({ pointerId: null, lastX: 0, lastY: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.pointerId !== null) return;
    dragStateRef.current.pointerId = e.pointerId;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;

    cameraYawRef.current -= dx * 0.0065;
    cameraPitchRef.current = THREE.MathUtils.clamp(
      cameraPitchRef.current + dy * 0.0055,
      0.12,
      1.05
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.pointerId === e.pointerId) {
      dragStateRef.current.pointerId = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    cameraDistanceRef.current = THREE.MathUtils.clamp(
      cameraDistanceRef.current + e.deltaY * 0.004,
      3.4,
      8.5
    );
  };

  const dpr = useMemo<[number, number]>(
    () => (isSoftwareGl ? [1, 1] : [1, 2]),
    [isSoftwareGl]
  );

  return (
    <div
      className="w-full h-full cursor-grab active:cursor-grabbing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    >
      <Canvas
        shadows={!isSoftwareGl}
        dpr={dpr}
        camera={{ position: [0, 3.2, 12.2], fov: 48, near: 0.1, far: 80 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <color attach="background" args={['#EBF4FA']} />
        <fog attach="fog" args={['#EBF4FA', 20, 56]} />

        <ProceduralEnvironment />

        <DynamicSceneLighting inYellowRoom={inYellowRoom} isSoftwareGl={isSoftwareGl} />

        <CleanroomMap
          wornItems={wornItems}
          quizPassed={quizPassed}
          frontDoorOpen={frontDoorOpen}
          rearDoorOpen={rearDoorOpen}
          airShowerRunning={airShowerRunning}
          airShowerCompleted={airShowerCompleted}
          hasFoup={hasFoup}
          mountedBayId={mountedBayId}
          completedBays={completedBays}
          activeBayOrder={activeBayOrder}
          chemicalQuizDone={chemicalQuizDone}
          activePromptId={activePrompt?.id ?? null}
          onInteractById={onInteractById}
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
          activeBayOrder={activeBayOrder}
          chemicalQuizDone={chemicalQuizDone}
          isRunningToggle={isRunningToggle}
          isModalOpen={isModalOpen}
          joystickRef={joystickRef}
          cameraYawRef={cameraYawRef}
          cameraPitchRef={cameraPitchRef}
          cameraDistanceRef={cameraDistanceRef}
          onNearbyTargetChange={onNearbyTargetChange}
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
