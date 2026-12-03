import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CleanroomStationSummary, MAP_BOUNDS } from '../../data/processSteps';
import {
  createEquipmentGrillTexture,
  createEquipmentNameplateTexture,
  createEquipmentScreenTexture,
  createFloorNumberTexture,
  createSignageTexture,
  createWarningStickerTexture,
} from '../../three/proceduralTextures';
import {
  getPipeGeo,
  getRoundedBoxGeo,
} from '../../three/proceduralModels';
import {
  CoSputteringStation,
  FabScannerStation,
  OpticalMicroscopeStation,
  PlasmaAsherStation,
  RoundedFoupPod,
  SignalTower,
} from './DetailedFabEquipment';

export { RoundedFoupPod, SignalTower };

interface StationProp {
  station: CleanroomStationSummary;
  isCompleted: boolean;
  isNextUp: boolean;
  isQuickUnlocked?: boolean;
  isFoupMounted: boolean;
  isHighlighted: boolean;
  signTexture: THREE.CanvasTexture;
  groundMarkTex: THREE.CanvasTexture;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteractById: (targetId: string) => void;
}

interface StationDimensions {
  w: number;
  h: number;
  d: number;
  sticker: 'esd' | 'hv' | 'laser' | 'chem';
  consoleX: number;
}

const STATION_SPECS: Record<string, StationDimensions> = {
  cleaning: { w: 2.42, h: 1.88, d: 1.32, sticker: 'chem', consoleX: 0.86 },
  photo: { w: 2.22, h: 2.52, d: 1.38, sticker: 'laser', consoleX: 0.78 },
  etching: { w: 2.02, h: 2.18, d: 1.32, sticker: 'chem', consoleX: 0.72 },
  deposition: { w: 2.46, h: 2.04, d: 1.34, sticker: 'esd', consoleX: 0.86 },
  ion_implant: { w: 2.56, h: 2.38, d: 1.36, sticker: 'hv', consoleX: 0.9 },
  cmp: { w: 2.38, h: 1.54, d: 1.32, sticker: 'esd', consoleX: 0.84 },
  metallization: { w: 2.22, h: 2.14, d: 1.34, sticker: 'esd', consoleX: 0.78 },
  metrology: { w: 1.78, h: 1.84, d: 1.24, sticker: 'laser', consoleX: 0.62 },
  eds_test: { w: 2.04, h: 1.78, d: 1.28, sticker: 'hv', consoleX: 0.74 },
  packaging: { w: 2.6, h: 1.78, d: 1.3, sticker: 'esd', consoleX: 0.92 },
};

export const SquareLabStation: React.FC<StationProp> = ({
  station,
  isCompleted,
  isNextUp,
  isQuickUnlocked = false,
  isFoupMounted,
  isHighlighted,
  signTexture,
  groundMarkTex,
  brushedSteelRoughnessTex,
  onInteractById,
}) => {
  const isRunning = isFoupMounted || isNextUp || Boolean(isQuickUnlocked && !isCompleted);
  const rotY =
    station.side === 'west'
      ? Math.PI / 2
      : station.side === 'east'
        ? -Math.PI / 2
        : station.side === 'north'
          ? 0
          : Math.PI;

  const spec = STATION_SPECS[station.id] ?? {
    w: 2.16,
    h: 2.1,
    d: 1.32,
    sticker: 'esd' as const,
    consoleX: 0.76,
  };

  const floorTex = useMemo(
    () =>
      createFloorNumberTexture(
        station.order,
        station.nameKo.split(' ')[0],
        station.themeColor,
        isCompleted ? 'completed' : isNextUp ? 'next' : 'pending'
      ),
    [isCompleted, isNextUp, station.nameKo, station.order, station.themeColor]
  );

  const screenTex = useMemo(
    () => createEquipmentScreenTexture(station.id, station.nameKo, station.themeColor),
    [station.id, station.nameKo, station.themeColor]
  );

  const nameplateTex = useMemo(
    () =>
      createEquipmentNameplateTexture(
        station.order,
        station.nameKo,
        station.nameEn,
        station.themeColor
      ),
    [station.nameEn, station.nameKo, station.order, station.themeColor]
  );

  const warningTex = useMemo(() => createWarningStickerTexture(spec.sticker), [spec.sticker]);
  const grillTex = useMemo(() => createEquipmentGrillTexture(), []);

  // Cached sculpted chassis geometries for this station's unique dimensions
  const bodyGeo = useMemo(
    () => getRoundedBoxGeo(spec.w, spec.h, spec.d, 3, 0.085),
    [spec.d, spec.h, spec.w]
  );
  const skirtGeo = useMemo(
    () => getRoundedBoxGeo(spec.w + 0.03, 0.28, spec.d + 0.03, 2, 0.045),
    [spec.d, spec.w]
  );
  const highlightGeo = useMemo(
    () => getRoundedBoxGeo(spec.w + 0.11, spec.h + 0.12, spec.d + 0.11, 2, 0.095),
    [spec.d, spec.h, spec.w]
  );
  const accentBandGeo = useMemo(
    () => getRoundedBoxGeo(spec.w + 0.02, 0.14, spec.d + 0.02, 2, 0.035),
    [spec.d, spec.w]
  );
  const consoleBezelGeo = useMemo(() => getRoundedBoxGeo(0.5, 0.44, 0.06, 2, 0.024), []);
  const buttonPodGeo = useMemo(() => getRoundedBoxGeo(0.46, 0.17, 0.05, 2, 0.02), []);
  const loadPortBodyGeo = useMemo(() => getRoundedBoxGeo(0.78, 0.82, 0.68, 3, 0.06), []);
  const loadPortHighlightGeo = useMemo(() => getRoundedBoxGeo(0.86, 0.9, 0.76, 2, 0.07), []);
  const loadPortDeckGeo = useMemo(() => getRoundedBoxGeo(0.68, 0.05, 0.56, 2, 0.018), []);

  // Industrial pipes & braided utility cables tailored to cabinet width/height
  const leftPipeGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [-spec.w * 0.46, spec.h * 0.84, -0.35],
          [-spec.w * 0.54, spec.h * 0.84, -0.35],
          [-spec.w * 0.56, spec.h * 0.48, -0.45],
          [-spec.w * 0.55, 0.16, -0.58],
        ],
        0.042
      ),
    [spec.h, spec.w]
  );
  const rightCableGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [spec.w * 0.48, spec.h * 0.65, -0.42],
          [spec.w * 0.56, spec.h * 0.44, -0.48],
          [spec.w * 0.53, 0.2, -0.52],
          [spec.w * 0.45, 0.06, -0.62],
        ],
        0.028
      ),
    [spec.h, spec.w]
  );

  // Specialized curved geometries
  const beamlineArcGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [-0.78, 1.98, -0.25],
          [-0.45, 2.38, -0.18],
          [0.05, 2.42, -0.15],
          [0.55, 2.1, -0.18],
          [0.78, 1.72, -0.22],
        ],
        0.13,
        28
      ),
    []
  );
  const manifoldGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [-0.86, 2.26, -0.18],
          [-0.86, 2.52, -0.18],
          [0, 2.55, -0.18],
          [0.86, 2.52, -0.18],
          [0.86, 2.26, -0.18],
        ],
        0.038,
        24
      ),
    []
  );
  const slurryTubeGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [-0.75, 1.88, -0.34],
          [-0.48, 2.02, -0.14],
          [-0.38, 1.72, -0.05],
        ],
        0.022,
        18
      ),
    []
  );

  const frontZ = -0.2 + spec.d * 0.5;
  const bodyPaintColor = station.isYellowLight ? '#FBF2CF' : '#F2F6FB';
  const loadPortLedColor = isCompleted ? '#10B981' : isNextUp ? '#0EA5E9' : '#64748B';
  const loadPortRingColor = isCompleted
    ? '#10B981'
    : isHighlighted
      ? '#0284C7'
      : isNextUp
        ? '#38BDF8'
        : '#94A3B8';

  const bodyMat = (
    <meshPhysicalMaterial
      color={bodyPaintColor}
      roughness={0.24}
      metalness={0.26}
      clearcoat={0.46}
      clearcoatRoughness={0.16}
      envMapIntensity={1.2}
    />
  );

  const steelMat = (
    <meshPhysicalMaterial
      color="#CBD5E1"
      roughness={0.2}
      roughnessMap={brushedSteelRoughnessTex}
      metalness={0.92}
      anisotropy={0.7}
      envMapIntensity={1.38}
    />
  );

  return (
    <group>
      {/* Floor Number Decal (1~10) directly in front of each Load Port */}
      <mesh
        position={[station.floorNumPos[0], 0.018, station.floorNumPos[2]]}
        rotation={[-Math.PI / 2, 0, rotY]}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${station.id}`);
        }}
      >
        <planeGeometry args={[0.92, 0.92]} />
        <meshStandardMaterial
          map={floorTex}
          emissiveMap={floorTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.14}
          roughness={0.28}
          transparent
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* ESD Grounding Mark beside Load Port */}
      <mesh
        position={[
          station.floorNumPos[0] + (station.side === 'north' || station.side === 'south' ? 0.72 : 0),
          0.015,
          station.floorNumPos[2] + (station.side === 'west' || station.side === 'east' ? 0.72 : 0),
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[0.5, 0.5]} />
        <meshStandardMaterial
          map={groundMarkTex}
          roughness={0.3}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* ==================== BESPOKE STATION OVERRIDES (2: SCANNER, 3: ASHER, 4: CO-SPUTTER, 8: MICROSCOPE) ==================== */}
      {station.id === 'photo' ? (
        <FabScannerStation
          station={station}
          rotY={rotY}
          isCompleted={isCompleted}
          isNextUp={isNextUp}
          isRunning={isRunning}
          isFoupMounted={isFoupMounted}
          isHighlighted={isHighlighted}
          signTexture={signTexture}
          brushedSteelRoughnessTex={brushedSteelRoughnessTex}
          onInteractById={onInteractById}
        />
      ) : station.id === 'etching' ? (
        <PlasmaAsherStation
          station={station}
          rotY={rotY}
          isCompleted={isCompleted}
          isNextUp={isNextUp}
          isRunning={isRunning}
          isFoupMounted={isFoupMounted}
          isHighlighted={isHighlighted}
          signTexture={signTexture}
          brushedSteelRoughnessTex={brushedSteelRoughnessTex}
          onInteractById={onInteractById}
        />
      ) : station.id === 'deposition' ? (
        <CoSputteringStation
          station={station}
          rotY={rotY}
          isCompleted={isCompleted}
          isNextUp={isNextUp}
          isRunning={isRunning}
          isFoupMounted={isFoupMounted}
          isHighlighted={isHighlighted}
          signTexture={signTexture}
          brushedSteelRoughnessTex={brushedSteelRoughnessTex}
          onInteractById={onInteractById}
        />
      ) : station.id === 'metrology' ? (
        <OpticalMicroscopeStation
          station={station}
          rotY={rotY}
          isCompleted={isCompleted}
          isNextUp={isNextUp}
          isRunning={isRunning}
          isFoupMounted={isFoupMounted}
          isHighlighted={isHighlighted}
          signTexture={signTexture}
          brushedSteelRoughnessTex={brushedSteelRoughnessTex}
          onInteractById={onInteractById}
        />
      ) : (
        <>
          {/* ==================== MAIN SCULPTED EQUIPMENT CHASSIS ==================== */}
          <group
            position={station.equipmentPos}
            rotation={[0, rotY, 0]}
            userData={{ interactId: `bay_${station.id}` }}
            onClick={(e) => {
              e.stopPropagation();
              onInteractById(`bay_${station.id}`);
            }}
          >
            {/* Overhead Korean + English Sign above Machine */}
            <mesh position={[0, Math.max(3.16, spec.h + 0.94), 0.15]}>
              <planeGeometry args={[2.15, 0.78]} />
              <meshStandardMaterial
                map={signTexture}
                emissiveMap={signTexture}
                emissive="#FFFFFF"
                emissiveIntensity={0.22}
                roughness={0.3}
              />
            </mesh>

            {/* Common 3-Tier Signal Tower (Green when running, Yellow on standby) */}
            <SignalTower
              position={[
                station.id === 'ion_implant' ? 0.65 : spec.consoleX * 0.85,
                spec.h,
                -0.15,
              ]}
              isRunning={isRunning}
              poleHeight={0.22}
            />

        {/* Rounded Main Painted Metal Enclosure */}
        <mesh geometry={bodyGeo} position={[0, spec.h * 0.5, -0.2]} castShadow receiveShadow>
          {bodyMat}
        </mesh>

        {/* Lower Brushed Service Skirting + 4 Stainless Leveling Feet */}
        <mesh geometry={skirtGeo} position={[0, 0.14, -0.2]} receiveShadow>
          <meshPhysicalMaterial
            color="#CFD8E3"
            roughness={0.28}
            metalness={0.38}
            clearcoat={0.3}
          />
        </mesh>
        {[
          [-spec.w * 0.42, 0.03, -0.2 + spec.d * 0.38],
          [spec.w * 0.42, 0.03, -0.2 + spec.d * 0.38],
          [-spec.w * 0.42, 0.03, -0.2 - spec.d * 0.38],
          [spec.w * 0.42, 0.03, -0.2 - spec.d * 0.38],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]}>
            <cylinderGeometry args={[0.065, 0.08, 0.06, 12]} />
            {steelMat}
          </mesh>
        ))}

        {/* Highlight Outline when Targeted */}
        {isHighlighted && (
          <mesh
            geometry={highlightGeo}
            position={[0, spec.h * 0.5, -0.2]}
            userData={{ noRaycast: true }}
          >
            <meshStandardMaterial
              color={station.isYellowLight ? '#FACC15' : '#38BDF8'}
              emissive={station.isYellowLight ? '#FACC15' : '#38BDF8'}
              emissiveIntensity={1.25}
              side={THREE.BackSide}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Process Color Accent Trim Band around Top Rim */}
        <mesh geometry={accentBandGeo} position={[0, spec.h - 0.18, -0.2]}>
          <meshPhysicalMaterial
            color={station.themeColor}
            emissive={station.themeColor}
            emissiveIntensity={0.32}
            metalness={0.35}
            roughness={0.24}
            clearcoat={0.5}
          />
        </mesh>

        {/* Stainless Process Piping & Braided Cable Runs */}
        <mesh geometry={leftPipeGeo} castShadow>
          {steelMat}
        </mesh>
        <mesh position={[-spec.w * 0.54, spec.h * 0.84, -0.35]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.065, 0.065, 0.05, 14]} />
          {steelMat}
        </mesh>
        <mesh geometry={rightCableGeo} castShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.22} />
        </mesh>

        {/* Side Ventilation Louver Grille */}
        <mesh position={[-spec.w * 0.5 - 0.008, 0.62, -0.2]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.64, 0.34]} />
          <meshStandardMaterial map={grillTex} roughness={0.4} metalness={0.5} />
        </mesh>

        {/* Front Metallic Equipment Nameplate Label */}
        <mesh position={[-0.25, spec.h - 0.38, frontZ + 0.012]}>
          <planeGeometry args={[0.92, 0.22]} />
          <meshStandardMaterial
            map={nameplateTex}
            emissiveMap={nameplateTex}
            emissive="#FFFFFF"
            emissiveIntensity={0.2}
            roughness={0.32}
            metalness={0.45}
          />
        </mesh>

        {/* Hazard / ESD Warning Sticker */}
        <mesh position={[-spec.w * 0.34, 0.56, frontZ + 0.012]}>
          <planeGeometry args={[0.32, 0.16]} />
          <meshStandardMaterial map={warningTex} roughness={0.35} />
        </mesh>

        {/* Front Observation Glass Chamber Window with Stainless Bezel */}
        <group position={[-0.26, Math.min(1.22, spec.h * 0.58), frontZ]}>
          <mesh>
            <boxGeometry args={[spec.w * 0.48 + 0.06, 0.64, 0.035]} />
            {steelMat}
          </mesh>
          <mesh position={[0, 0, 0.015]}>
            <boxGeometry args={[spec.w * 0.48, 0.58, 0.02]} />
            <meshPhysicalMaterial
              color={station.isYellowLight ? '#FDE047' : '#BAE6FD'}
              emissive={station.isYellowLight ? '#F59E0B' : '#0284C7'}
              emissiveIntensity={0.24}
              transparent
              opacity={0.42}
              roughness={0.05}
              ior={1.52}
              clearcoat={1.0}
              depthWrite={false}
            />
          </mesh>
          {/* Visible internal glowing wafer/chuck silhouette inside glass window */}
          <mesh position={[0, -0.1, -0.08]}>
            <cylinderGeometry args={[0.22, 0.24, 0.06, 20]} />
            {steelMat}
          </mesh>
        </group>

        {/* ==================== OPERATOR HMI MONITOR + BUTTONS + GUARDED EMO ==================== */}
        <group position={[spec.consoleX, 1.18, frontZ + 0.06]}>
          {/* Articulated Stainless Monitor Arm */}
          <mesh position={[-0.1, -0.1, -0.06]} rotation={[0.35, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.032, 0.18, 12]} />
            {steelMat}
          </mesh>
          {/* Angled Glowing Touchscreen Monitor */}
          <group position={[0, 0.1, 0.03]} rotation={[-0.26, -0.14, 0]}>
            <mesh geometry={consoleBezelGeo} castShadow>
              <meshPhysicalMaterial color="#1E293B" roughness={0.28} metalness={0.68} />
            </mesh>
            <mesh position={[0, 0, 0.033]}>
              <planeGeometry args={[0.44, 0.34]} />
              <meshPhysicalMaterial
                map={screenTex}
                emissiveMap={screenTex}
                emissive="#FFFFFF"
                emissiveIntensity={1.22}
                roughness={0.1}
                clearcoat={0.95}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Lower Tactile Button Deck + Guarded Red EMO Mushroom Button */}
          <group position={[0, -0.22, 0.03]} rotation={[-0.12, 0, 0]}>
            <mesh geometry={buttonPodGeo} castShadow>
              <meshPhysicalMaterial color="#0F172A" roughness={0.3} metalness={0.65} />
            </mesh>
            {/* START (Green), STOP (Red), RESET (Amber) */}
            <mesh position={[-0.16, 0.03, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.024, 14]} />
              <meshStandardMaterial
                color="#10B981"
                emissive="#10B981"
                emissiveIntensity={1.35}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[-0.08, 0.03, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.024, 14]} />
              <meshStandardMaterial
                color="#F59E0B"
                emissive="#F59E0B"
                emissiveIntensity={1.2}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[-0.12, -0.038, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.024, 14]} />
              <meshStandardMaterial
                color="#EF4444"
                emissive="#EF4444"
                emissiveIntensity={1.25}
                toneMapped={false}
              />
            </mesh>
            {/* Yellow Protective EMO Collar + Red Mushroom Switch */}
            <mesh position={[0.11, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.062, 0.068, 0.032, 18]} />
              <meshPhysicalMaterial color="#FACC15" roughness={0.28} metalness={0.2} />
            </mesh>
            <mesh position={[0.11, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.042, 0.032, 0.038, 18]} />
              <meshPhysicalMaterial
                color="#DC2626"
                emissive="#EF4444"
                emissiveIntensity={1.25}
                roughness={0.14}
                clearcoat={0.95}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>

        {/* ==================== STATION-SPECIFIC SILHOUETTES (1~10) ==================== */}

        {/* 1. CLEANING: Wide Wet Bench with 3 Chemical Baths + Curved Splash Hood + UPW Arch */}
        {station.id === 'cleaning' && (
          <group>
            <mesh position={[-0.18, spec.h + 0.16, -0.18]} castShadow>
              <boxGeometry args={[1.95, 0.3, 0.94]} />
              <meshPhysicalMaterial
                color="#BAE6FD"
                transparent
                opacity={0.36}
                roughness={0.06}
                clearcoat={1.0}
                depthWrite={false}
              />
            </mesh>
            {[-0.72, -0.18, 0.36].map((bx, i) => (
              <mesh key={i} position={[bx, spec.h + 0.05, -0.18]}>
                <cylinderGeometry args={[0.2, 0.2, 0.16, 18]} />
                {steelMat}
              </mesh>
            ))}
            <mesh geometry={manifoldGeo} position={[0, -0.2, 0]}>
              {steelMat}
            </mesh>
          </group>
        )}

        {/* 5. ION IMPLANT: Tall Asymmetric HV Source Tower + Sweeping Beamline Analyzer Magnet */}
        {station.id === 'ion_implant' && (
          <group>
            <mesh
              geometry={getRoundedBoxGeo(0.76, 0.68, 0.92, 3, 0.07)}
              position={[-0.78, spec.h + 0.28, -0.22]}
              castShadow
            >
              {bodyMat}
            </mesh>
            {/* Ribbed Ceramic HV Insulators */}
            {[0, 0.12, 0.24].map((ry, i) => (
              <mesh key={i} position={[-0.78, spec.h + 0.68 + ry, -0.22]}>
                <cylinderGeometry args={[0.24, 0.24, 0.06, 18]} />
                <meshPhysicalMaterial color="#E0F2FE" roughness={0.18} clearcoat={0.8} />
              </mesh>
            ))}
            {/* Sweeping Curved Beamline Analyzer Conduit */}
            <mesh geometry={beamlineArcGeo} castShadow>
              <meshPhysicalMaterial
                color="#B45309"
                roughness={0.28}
                metalness={0.78}
                clearcoat={0.3}
              />
            </mesh>
            {/* Right End-Station Disk Wheel Chamber */}
            <mesh position={[0.78, 1.65, -0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.28, 22]} />
              {steelMat}
            </mesh>
          </group>
        )}

        {/* 6. CMP: Low-Profile Polisher + Twin Rotary Platens + Carrier Arms + Slurry Tubes */}
        {station.id === 'cmp' && (
          <group>
            {[-0.45, 0.45].map((px, i) => (
              <group key={i} position={[px, spec.h + 0.02, -0.18]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.42, 0.45, 0.12, 24]} />
                  {steelMat}
                </mesh>
                <mesh position={[0, 0.07, 0]}>
                  <cylinderGeometry args={[0.37, 0.37, 0.03, 24]} />
                  <meshPhysicalMaterial color={i === 0 ? '#14B8A6' : '#0D9488'} roughness={0.55} />
                </mesh>
                {/* Wafer carrier head arm */}
                <mesh position={[0.08, 0.14, 0.06]}>
                  <cylinderGeometry args={[0.14, 0.14, 0.08, 18]} />
                  {steelMat}
                </mesh>
              </group>
            ))}
            <mesh geometry={slurryTubeGeo} castShadow>
              <meshStandardMaterial color="#38BDF8" roughness={0.35} transparent opacity={0.82} />
            </mesh>
          </group>
        )}

        {/* 7. METALLIZATION: Cu Electroplating Cells + Heavy Copper Busbar Conduits */}
        {station.id === 'metallization' && (
          <group>
            {[-0.6, 0, 0.6].map((cx, i) => (
              <group key={i} position={[cx, spec.h + 0.12, -0.2]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.24, 0.26, 0.32, 20]} />
                  {steelMat}
                </mesh>
                <mesh position={[0, 0.17, 0]}>
                  <torusGeometry args={[0.22, 0.026, 10, 20]} />
                  <meshPhysicalMaterial
                    color="#D97706"
                    metalness={0.88}
                    roughness={0.22}
                    clearcoat={0.4}
                  />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* 9. EDS TEST: Circular Wafer Chuck + Cantilevered ATE Test-Head Manipulator */}
        {station.id === 'eds_test' && (
          <group>
            <mesh position={[-0.15, spec.h + 0.04, -0.14]} castShadow>
              <cylinderGeometry args={[0.42, 0.46, 0.12, 22]} />
              {steelMat}
            </mesh>
            {/* Gold-plated probe ring */}
            <mesh position={[-0.15, spec.h + 0.11, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.32, 0.028, 10, 24]} />
              <meshPhysicalMaterial color="#FBBF24" metalness={0.9} roughness={0.18} />
            </mesh>
            {/* Manipulator boom & suspended circular ATE Test Head */}
            <mesh position={[0.48, spec.h + 0.25, -0.35]}>
              <cylinderGeometry args={[0.07, 0.08, 0.52, 14]} />
              {steelMat}
            </mesh>
            <mesh position={[0.16, spec.h + 0.48, -0.22]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.05, 0.05, 0.72, 12]} />
              {steelMat}
            </mesh>
            <mesh position={[-0.15, spec.h + 0.36, -0.14]} castShadow>
              <cylinderGeometry args={[0.34, 0.28, 0.24, 20]} />
              <meshPhysicalMaterial color="#1E293B" roughness={0.28} metalness={0.62} />
            </mesh>
          </group>
        )}

        {/* 10. PACKAGING: Inline Conveyor Tunnel + Dual Gantry Heads + Tape-and-Reel Wheel */}
        {station.id === 'packaging' && (
          <group>
            <mesh position={[-0.15, spec.h + 0.18, -0.16]} castShadow>
              <boxGeometry args={[1.95, 0.34, 0.76]} />
              <meshPhysicalMaterial
                color="#E0F2FE"
                transparent
                opacity={0.34}
                roughness={0.05}
                clearcoat={1.0}
                depthWrite={false}
              />
            </mesh>
            {[-0.65, 0.25].map((gx, i) => (
              <mesh
                key={i}
                geometry={getRoundedBoxGeo(0.28, 0.3, 0.56, 2, 0.03)}
                position={[gx, spec.h + 0.22, -0.16]}
                castShadow
              >
                <meshPhysicalMaterial color="#334155" roughness={0.3} metalness={0.68} />
              </mesh>
            ))}
            {/* Rotary Tape-and-Reel Feeder Wheel on right */}
            <group position={[1.02, spec.h + 0.26, -0.16]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.34, 0.34, 0.14, 24]} />
                {steelMat}
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.28, 0.025, 8, 22]} />
                <meshStandardMaterial color="#6366F1" roughness={0.35} metalness={0.4} />
              </mesh>
            </group>
          </group>
        )}
      </group>

      {/* ==================== INTERACTIVE LOAD PORT DOCK ==================== */}
      <group
        position={station.loadPortPos}
        rotation={[0, rotY, 0]}
        userData={{ interactId: `bay_${station.id}` }}
        onClick={(e) => {
          e.stopPropagation();
          onInteractById(`bay_${station.id}`);
        }}
      >
        <mesh geometry={loadPortBodyGeo} position={[0, 0.41, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#DCE4EE"
            roughness={0.24}
            metalness={0.34}
            clearcoat={0.42}
          />
        </mesh>
        {isHighlighted && (
          <mesh
            geometry={loadPortHighlightGeo}
            position={[0, 0.41, 0]}
            userData={{ noRaycast: true }}
          >
            <meshStandardMaterial
              color={station.isYellowLight ? '#FACC15' : '#38BDF8'}
              emissive={station.isYellowLight ? '#FACC15' : '#38BDF8'}
              emissiveIntensity={1.25}
              side={THREE.BackSide}
              toneMapped={false}
            />
          </mesh>
        )}
        {/* Brushed Stainless Kinematic Docking Plate + Alignment Pins */}
        <mesh geometry={loadPortDeckGeo} position={[0, 0.85, 0]}>
          {steelMat}
        </mesh>
        {[
          [-0.14, 0.89, 0.12],
          [0.14, 0.89, 0.12],
          [0, 0.89, -0.14],
        ].map(([px, py, pz], idx) => (
          <mesh key={idx} position={[px, py, pz]}>
            <cylinderGeometry args={[0.014, 0.018, 0.04, 10]} />
            {steelMat}
          </mesh>
        ))}

        {/* Front Glowing Load Port Status Bar */}
        <mesh position={[0, 0.74, 0.342]}>
          <boxGeometry args={[0.52, 0.065, 0.025]} />
          <meshStandardMaterial
            color={loadPortLedColor}
            emissive={loadPortLedColor}
            emissiveIntensity={isCompleted || isNextUp ? 1.35 : 0.35}
            roughness={0.18}
            toneMapped={false}
          />
        </mesh>

        {/* Mounted Rounded FOUP Pod */}
        {isFoupMounted && (
          <group position={[0, 1.06, 0]}>
            <RoundedFoupPod scale={0.96} />
          </group>
        )}

        {/* Load Port Floor Ring */}
        <mesh position={[0, 0.016, 0.56]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.36, 0.47, 24]} />
          <meshStandardMaterial
            color={loadPortRingColor}
            emissive={loadPortRingColor}
            emissiveIntensity={isCompleted || isNextUp || isHighlighted ? 1.15 : 0.25}
            roughness={0.25}
            polygonOffset
            polygonOffsetFactor={-1}
            toneMapped={false}
          />
        </mesh>
      </group>
        </>
      )}
    </group>
  );
};

export const ChemicalCabinetStation: React.FC<{
  chemicalQuizDone: boolean;
  isHighlighted: boolean;
  brushedSteelRoughnessTex: THREE.CanvasTexture;
  onInteract: () => void;
}> = ({ chemicalQuizDone, isHighlighted, brushedSteelRoughnessTex, onInteract }) => {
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
  const chemWarningTex = useMemo(() => createWarningStickerTexture('chem'), []);
  const bodyGeo = useMemo(() => getRoundedBoxGeo(1.26, 2.08, 0.62, 3, 0.065), []);
  const crownGeo = useMemo(() => getRoundedBoxGeo(1.32, 0.14, 0.66, 2, 0.04), []);
  const highlightGeo = useMemo(() => getRoundedBoxGeo(1.36, 2.18, 0.72, 2, 0.075), []);
  const exhaustPipeGeo = useMemo(
    () =>
      getPipeGeo(
        [
          [0, 2.24, 0],
          [0, 2.52, -0.02],
          [0.32, 2.66, -0.18],
        ],
        0.16,
        16
      ),
    []
  );

  useFrame((_, delta) => {
    if (fanRef.current) {
      fanRef.current.rotation.y += delta * 6.5;
    }
  });

  const ringCol = chemicalQuizDone ? '#10B981' : isHighlighted ? '#D97706' : '#F59E0B';

  return (
    <group
      position={MAP_BOUNDS.locations.chemicalCabinet}
      rotation={[0, Math.PI, 0]}
      userData={{ interactId: 'chemical_cabinet' }}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      <mesh geometry={bodyGeo} position={[0, 1.04, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#F3F6FA"
          roughness={0.24}
          metalness={0.28}
          clearcoat={0.44}
        />
      </mesh>
      {isHighlighted && (
        <mesh geometry={highlightGeo} position={[0, 1.04, 0]} userData={{ noRaycast: true }}>
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#F59E0B"
            emissiveIntensity={1.25}
            side={THREE.BackSide}
            toneMapped={false}
          />
        </mesh>
      )}
      <mesh geometry={crownGeo} position={[0, 2.14, 0]} castShadow>
        <meshPhysicalMaterial color="#FBBF24" roughness={0.26} metalness={0.35} clearcoat={0.4} />
      </mesh>

      {/* Glass Cabinet Doors + Stainless Handles */}
      <mesh position={[0, 1.24, 0.312]}>
        <boxGeometry args={[0.96, 1.12, 0.03]} />
        <meshPhysicalMaterial
          color="#E0F2FE"
          transparent
          opacity={0.28}
          roughness={0.05}
          ior={1.52}
          clearcoat={1.0}
          envMapIntensity={1.5}
          depthWrite={false}
        />
      </mesh>
      {[-0.08, 0.08].map((hx, idx) => (
        <mesh key={idx} position={[hx, 1.18, 0.34]}>
          <capsuleGeometry args={[0.012, 0.16, 4, 8]} />
          <meshPhysicalMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}

      {/* Labeled Chemical Bottles */}
      {[
        { x: -0.28, h: 0.24, c: '#B45309' },
        { x: 0, h: 0.26, c: '#0284C7' },
        { x: 0.28, h: 0.22, c: '#7C3AED' },
      ].map((b, i) => (
        <group key={i} position={[b.x, 0.92, 0.12]}>
          <mesh>
            <cylinderGeometry args={[0.072, 0.072, b.h, 14]} />
            <meshPhysicalMaterial color={b.c} roughness={0.18} clearcoat={0.65} />
          </mesh>
          <mesh position={[0, b.h * 0.5 + 0.03, 0]}>
            <cylinderGeometry args={[0.032, 0.04, 0.05, 10]} />
            <meshStandardMaterial color="#1E293B" roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* GHS Diamond & Chemical Caution Sticker */}
      <mesh position={[-0.26, 0.45, 0.316]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.2, 0.2, 0.02]} />
        <meshStandardMaterial color="#DC2626" roughness={0.35} />
      </mesh>
      <mesh position={[-0.26, 0.45, 0.326]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.14, 0.14, 0.01]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </mesh>
      <mesh position={[0.22, 0.45, 0.318]}>
        <planeGeometry args={[0.38, 0.19]} />
        <meshStandardMaterial map={chemWarningTex} roughness={0.35} />
      </mesh>

      {/* Curved Stainless Exhaust Duct & Rotating Fan */}
      <mesh geometry={exhaustPipeGeo} castShadow>
        <meshPhysicalMaterial
          color="#CBD5E1"
          roughness={0.22}
          roughnessMap={brushedSteelRoughnessTex}
          metalness={0.92}
          anisotropy={0.65}
        />
      </mesh>
      <group ref={fanRef} position={[0, 2.55, 0]}>
        <mesh>
          <boxGeometry args={[0.3, 0.03, 0.06]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.25} metalness={0.45} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.3, 0.03, 0.06]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.25} metalness={0.45} />
        </mesh>
      </group>

      <mesh position={[0, 2.95, 0.12]}>
        <planeGeometry args={[1.5, 0.55]} />
        <meshStandardMaterial
          map={cabinetSignTex}
          emissiveMap={cabinetSignTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.2}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 0.02, 0.78]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.54, 24]} />
        <meshStandardMaterial
          color={ringCol}
          emissive={ringCol}
          emissiveIntensity={1.15}
          roughness={0.25}
          polygonOffset
          polygonOffsetFactor={-1}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};
