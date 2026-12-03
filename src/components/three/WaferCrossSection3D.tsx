import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CumulativeWaferState,
  SimulationVisualPhase,
} from '../../data/processAnimations';

export interface WaferCrossSection3DProps {
  baseState: CumulativeWaferState;
  visualPhase?: SimulationVisualPhase | null;
  phaseProgress?: number; // 0..1 within current animation step
  showLabels?: boolean;
  gateVoltageOn?: boolean;
  className?: string;
}

interface LayerLabelProps {
  position: [number, number, number];
  label: string;
  color: string;
  align?: 'left' | 'right';
}

const LayerCalloutLabel: React.FC<LayerLabelProps> = ({
  position,
  label,
  color,
  align = 'right',
}) => {
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.1}
          roughness={0.25}
        />
      </mesh>
      <Html
        position={[align === 'right' ? 0.16 : -0.16, 0, 0]}
        center
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div
          className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-600/90 bg-slate-950/92 px-2 py-0.5 text-[11px] font-bold text-slate-100 shadow-md"
          style={{
            borderLeftColor: color,
            borderLeftWidth: 3,
          }}
        >
          <span>{label}</span>
        </div>
      </Html>
    </group>
  );
};

interface ComputedBlockVisuals {
  mode:
    | 'standard'
    | 'etch_compare'
    | 'ald_trench'
    | 'damascene'
    | 'eds_wafer'
    | 'packaging_seq'
    | 'transistor_ending';
  showPackagingSubstrate: boolean;
  substrateYOffset: number;
  showWireBonds: boolean;
  wireBondProgress: number;
  showEmcMold: boolean;
  emcOpacity: number;
  dustScale: number;
  washActive: boolean;

  // Oxidation bidirectional growth
  oxidationActive: boolean;
  oxidationGrowth: number; // 0..1
  oxygenArriveProgress: number; // 0..1
  showSiSurfaceDashedLine: boolean;

  // Base dielectric & Photoresist
  oxideWingHeight: number;
  nitrideWingHeight: number;
  showGateOxide: boolean;
  showGateNitride: boolean;
  prWingOpacity: number;
  prCenterOpacity: number;
  prScaleXZ: number;
  prCenterHeight: number;
  prExposedFade: number; // 0 = vivid orange, 1 = pale exposed PR
  softBakeProgress: number; // 0..1 steam & hotplate
  showUvMaskAndBeams: boolean;
  uvBeamIntensity: number;
  developFluidActive: boolean;

  // Etching
  plasmaEtchActive: boolean;
  etchCompareProgress: number;
  plasmaAshActive: boolean;

  // Deposition PVD / CVD / ALD
  pvdActive: boolean;
  pvdIonProgress: number;
  pvdFlyProgress: number;
  cvdActive: boolean;
  cvdGasProgress: number;
  cvdByproductProgress: number;
  conformalOxideProgress: number;
  conformalNitrideProgress: number;
  aldCycleCount: number; // 0..3
  aldSubPhase: 'A' | 'Purge1' | 'B' | 'Purge2' | 'Multi';
  aldSubProgress: number;

  // Ion Implant, CMP, Metallization, Metrology, EDS, Packaging, Ending
  ionModeActive: boolean;
  ionBeamProgress: number;
  ionLatticeDisorder: number; // 0 = clean grid, 1 = damaged/jittered
  ionAnnealProgress: number; // 0 = unactivated, 1 = healed & activated
  ionWellProgress: number;
  annealGlow: number;
  cmpFlatness: number;
  cmpPadActive: boolean;
  cmpSlurryActive: boolean;
  damasceneStep: 'etch' | 'barrier' | 'overfill' | 'cmp' | 'multilayer';
  damasceneProgress: number;
  viaCutProgress: number;
  cuFillProgress: number;
  cuLinesProgress: number;
  metrologyScanActive: boolean;
  metrologyScanX: number;
  edsSubPhase: 'descend' | 'signal' | 'grade';
  edsSubProgress: number;
  edsProbeProgress: number;
  edsPassGlow: boolean;
  packSubPhase: 'dicing' | 'mount' | 'wire' | 'mold';
  packSubProgress: number;
  transistorSubPhase: 'parts' | 'map' | 'gate';
  transistorSubProgress: number;
}

function computeVisuals(
  base: CumulativeWaferState,
  phase: SimulationVisualPhase | null | undefined,
  p: number
): ComputedBlockVisuals {
  const clampP = THREE.MathUtils.clamp(p, 0, 1);

  const v: ComputedBlockVisuals = {
    mode: 'standard',
    showPackagingSubstrate: base.packaged,
    substrateYOffset: 0,
    showWireBonds: base.packaged,
    wireBondProgress: base.packaged ? 1 : 0,
    showEmcMold: base.packaged,
    emcOpacity: base.packaged ? 0.3 : 0,
    dustScale: base.cleaned ? 0 : 1,
    washActive: false,

    oxidationActive: false,
    oxidationGrowth: 0,
    oxygenArriveProgress: 0,
    showSiSurfaceDashedLine: false,

    oxideWingHeight: base.hasBaseDielectric && !base.etchedGate ? 0.18 : 0,
    nitrideWingHeight: base.hasBaseDielectric && !base.etchedGate ? 0.2 : 0,
    showGateOxide: base.hasBaseDielectric || base.etchedGate,
    showGateNitride: base.etchedGate,
    prWingOpacity: base.hasPhotoresist && !base.photoresistPatterned ? 0.94 : 0,
    prCenterOpacity: base.hasPhotoresist ? 0.94 : 0,
    prScaleXZ: base.hasPhotoresist ? 1 : 0,
    prCenterHeight: 0.24,
    prExposedFade: 0,
    softBakeProgress: 0,
    showUvMaskAndBeams: false,
    uvBeamIntensity: 0,
    developFluidActive: false,

    plasmaEtchActive: false,
    etchCompareProgress: 0,
    plasmaAshActive: false,

    pvdActive: false,
    pvdIonProgress: 0,
    pvdFlyProgress: 0,
    cvdActive: false,
    cvdGasProgress: 0,
    cvdByproductProgress: 0,
    conformalOxideProgress: base.depositedConformal ? 1 : 0,
    conformalNitrideProgress: base.depositedConformal ? 1 : 0,
    aldCycleCount: 0,
    aldSubPhase: 'A',
    aldSubProgress: 0,

    ionModeActive: false,
    ionBeamProgress: 0,
    ionLatticeDisorder: 0,
    ionAnnealProgress: base.ionDoped ? 1 : 0,
    ionWellProgress: base.ionDoped ? 1 : 0,
    annealGlow: 0,
    cmpFlatness: base.cmpPlanarized ? 1 : 0,
    cmpPadActive: false,
    cmpSlurryActive: false,
    damasceneStep: 'etch',
    damasceneProgress: 0,
    viaCutProgress: base.metallized ? 1 : 0,
    cuFillProgress: base.metallized ? 1 : 0,
    cuLinesProgress: base.metallized ? 1 : 0,
    metrologyScanActive: false,
    metrologyScanX: 0,
    edsSubPhase: 'descend',
    edsSubProgress: 0,
    edsProbeProgress: base.edsTested && !base.packaged ? 0.85 : 0,
    edsPassGlow: base.edsTested && !base.packaged,
    packSubPhase: 'dicing',
    packSubProgress: 0,
    transistorSubPhase: 'parts',
    transistorSubProgress: 0,
  };

  if (!phase) return v;

  switch (phase) {
    // 1. Cleaning
    case 'cleaning_particles':
      v.dustScale = 1;
      break;
    case 'cleaning_wash':
      v.washActive = true;
      v.dustScale = Math.max(0, 1 - clampP * 1.15);
      break;
    case 'cleaning_clean':
      v.dustScale = 0;
      break;

    // 1.5 Thermal Oxidation
    case 'ox_o2_arrive':
      v.oxidationActive = true;
      v.showSiSurfaceDashedLine = true;
      v.oxygenArriveProgress = clampP;
      v.oxidationGrowth = 0.04 * clampP;
      v.showGateOxide = false;
      break;
    case 'ox_grow':
      v.oxidationActive = true;
      v.showSiSurfaceDashedLine = true;
      v.oxygenArriveProgress = 1;
      v.oxidationGrowth = THREE.MathUtils.lerp(0.04, 1, clampP);
      v.showGateOxide = false;
      break;
    case 'ox_done':
      v.oxidationActive = true;
      v.showSiSurfaceDashedLine = true;
      v.oxygenArriveProgress = 0;
      v.oxidationGrowth = 1;
      v.showGateOxide = false;
      break;

    // 2. Photolithography (4 substeps)
    case 'photo_spin_pr':
      v.oxideWingHeight = 0.18;
      v.nitrideWingHeight = 0;
      v.showGateOxide = true;
      v.showGateNitride = false;
      v.prScaleXZ = THREE.MathUtils.lerp(0.22, 1, clampP);
      v.prCenterHeight = THREE.MathUtils.lerp(0.42, 0.24, clampP);
      v.prWingOpacity = clampP > 0.35 ? 0.94 : 0;
      v.prCenterOpacity = 0.94;
      break;
    case 'photo_soft_bake':
      v.oxideWingHeight = 0.18;
      v.nitrideWingHeight = 0;
      v.showGateOxide = true;
      v.showGateNitride = false;
      v.prScaleXZ = 1;
      v.prWingOpacity = 0.94;
      v.prCenterOpacity = 0.94;
      v.softBakeProgress = clampP;
      break;
    case 'photo_uv_expose':
      v.oxideWingHeight = 0.18;
      v.nitrideWingHeight = 0;
      v.showGateOxide = true;
      v.showGateNitride = false;
      v.prScaleXZ = 1;
      v.prWingOpacity = 0.94;
      v.prCenterOpacity = 0.94;
      v.prExposedFade = clampP;
      v.showUvMaskAndBeams = true;
      v.uvBeamIntensity = 0.45 + 0.55 * Math.sin(clampP * Math.PI);
      break;
    case 'photo_develop':
      v.oxideWingHeight = 0.18;
      v.nitrideWingHeight = 0;
      v.showGateOxide = true;
      v.showGateNitride = false;
      v.prScaleXZ = 1;
      v.prExposedFade = 1;
      v.developFluidActive = clampP < 0.85;
      v.prWingOpacity = Math.max(0, 0.94 * (1 - clampP * 1.15));
      v.prCenterOpacity = 0.94;
      break;

    // 3. Etching (Dry vertical -> Side-by-side Dry vs Wet Undercut -> Ashing)
    case 'etch_plasma_carve':
      v.plasmaEtchActive = true;
      v.showGateOxide = true;
      v.showGateNitride = false;
      v.prScaleXZ = 1;
      v.prWingOpacity = 0;
      v.prCenterOpacity = 0.94;
      v.nitrideWingHeight = 0;
      v.oxideWingHeight = Math.max(0, 0.18 * (1 - clampP));
      break;
    case 'etch_wet_compare':
      v.mode = 'etch_compare';
      v.etchCompareProgress = clampP;
      break;
    case 'etch_pr_strip':
      v.plasmaAshActive = clampP < 0.88;
      v.oxideWingHeight = 0;
      v.nitrideWingHeight = 0;
      v.showGateOxide = true;
      v.showGateNitride = false;
      v.prScaleXZ = 1;
      v.prCenterOpacity = Math.max(0, 0.94 * (1 - clampP * 1.15));
      break;

    // 4A. Deposition: Sputtering (PVD)
    case 'dep_pvd_ion_hit':
      v.pvdActive = true;
      v.pvdIonProgress = clampP;
      v.pvdFlyProgress = 0;
      v.conformalOxideProgress = 0;
      v.conformalNitrideProgress = 0;
      break;
    case 'dep_pvd_sputter_fly':
      v.pvdActive = true;
      v.pvdIonProgress = 1;
      v.pvdFlyProgress = clampP;
      v.conformalOxideProgress = clampP * 0.85;
      v.conformalNitrideProgress = 0;
      break;
    case 'dep_pvd_film_done':
      v.pvdActive = true;
      v.pvdIonProgress = 0;
      v.pvdFlyProgress = 1;
      v.conformalOxideProgress = THREE.MathUtils.lerp(0.85, 1, clampP);
      v.conformalNitrideProgress = 0;
      break;

    // 4B. Deposition: CVD
    case 'dep_cvd_gas_in':
      v.cvdActive = true;
      v.cvdGasProgress = clampP;
      v.cvdByproductProgress = 0;
      v.conformalOxideProgress = 0.08 * clampP;
      v.conformalNitrideProgress = 0;
      break;
    case 'dep_cvd_react_byproduct':
      v.cvdActive = true;
      v.cvdGasProgress = 1;
      v.cvdByproductProgress = clampP;
      v.conformalOxideProgress = THREE.MathUtils.lerp(0.08, 0.92, clampP);
      v.conformalNitrideProgress = 0;
      break;
    case 'dep_cvd_film_done':
      v.cvdActive = false;
      v.conformalOxideProgress = 1;
      v.conformalNitrideProgress = clampP;
      break;

    // 4C. Deposition: ALD (Deep Trench + Cycle Counter)
    case 'dep_ald_precursor_a':
      v.mode = 'ald_trench';
      v.aldCycleCount = 1;
      v.aldSubPhase = 'A';
      v.aldSubProgress = clampP;
      break;
    case 'dep_ald_purge_1':
      v.mode = 'ald_trench';
      v.aldCycleCount = 1;
      v.aldSubPhase = 'Purge1';
      v.aldSubProgress = clampP;
      break;
    case 'dep_ald_precursor_b':
      v.mode = 'ald_trench';
      v.aldCycleCount = 1;
      v.aldSubPhase = 'B';
      v.aldSubProgress = clampP;
      break;
    case 'dep_ald_purge_2':
      v.mode = 'ald_trench';
      v.aldCycleCount = 1;
      v.aldSubPhase = 'Purge2';
      v.aldSubProgress = clampP;
      break;
    case 'dep_ald_multicycle':
      v.mode = 'ald_trench';
      v.aldCycleCount = clampP < 0.5 ? 2 : 3;
      v.aldSubPhase = 'Multi';
      v.aldSubProgress = clampP;
      break;

    // 5. Ion Implantation (Yellow Ion Beam + Rp Depth Peak + Crystal Disorder + Annealing)
    case 'ion_beam_shoot':
      v.ionModeActive = true;
      v.ionBeamProgress = clampP;
      v.ionLatticeDisorder = clampP * 0.45;
      v.ionAnnealProgress = 0;
      v.ionWellProgress = clampP * 0.55;
      break;
    case 'ion_lattice_damage':
      v.ionModeActive = true;
      v.ionBeamProgress = clampP < 0.35 ? 1 : 0;
      v.ionLatticeDisorder = THREE.MathUtils.lerp(0.45, 1, clampP);
      v.ionAnnealProgress = 0;
      v.ionWellProgress = THREE.MathUtils.lerp(0.55, 1, clampP);
      break;
    case 'ion_anneal':
      v.ionModeActive = true;
      v.ionBeamProgress = 0;
      v.ionLatticeDisorder = Math.max(0, 1 - clampP * 1.15);
      v.ionAnnealProgress = clampP;
      v.ionWellProgress = 1;
      v.annealGlow = Math.sin(clampP * Math.PI);
      break;

    // 6. CMP (Bumpy Topography -> Slurry + Spinning Pad Polishing Peaks First -> Mirror Flat)
    case 'cmp_bumpy_ready':
      v.cmpFlatness = 0;
      v.cmpPadActive = false;
      v.cmpSlurryActive = false;
      break;
    case 'cmp_slurry_polish':
      v.cmpPadActive = true;
      v.cmpSlurryActive = true;
      v.cmpFlatness = clampP;
      break;
    case 'cmp_flat_done':
      v.cmpFlatness = 1;
      v.cmpPadActive = false;
      v.cmpSlurryActive = false;
      break;

    // 7. Metallization (Copper Damascene + Barrier + Overfill + CMP + Multilayer Via)
    case 'metal_trench_etch':
      v.mode = 'damascene';
      v.damasceneStep = 'etch';
      v.damasceneProgress = clampP;
      break;
    case 'metal_barrier_coat':
      v.mode = 'damascene';
      v.damasceneStep = 'barrier';
      v.damasceneProgress = clampP;
      break;
    case 'metal_cu_overfill':
      v.mode = 'damascene';
      v.damasceneStep = 'overfill';
      v.damasceneProgress = clampP;
      break;
    case 'metal_cu_cmp':
      v.mode = 'damascene';
      v.damasceneStep = 'cmp';
      v.damasceneProgress = clampP;
      break;
    case 'metal_multilayer_via':
      v.mode = 'damascene';
      v.damasceneStep = 'multilayer';
      v.damasceneProgress = clampP;
      break;

    // 8. Metrology
    case 'metrology_laser_scan':
      v.metrologyScanActive = true;
      v.metrologyScanX = Math.sin(clampP * Math.PI * 2.5) * 1.7;
      break;
    case 'metrology_cd_verify':
      v.metrologyScanActive = true;
      v.metrologyScanX = THREE.MathUtils.lerp(1.5, 0, clampP);
      break;

    // 9. EDS Test (Probe Card Needles + Electric Signal + Good Green / Fail Red Chips)
    case 'eds_probe_descend':
      v.mode = 'eds_wafer';
      v.edsSubPhase = 'descend';
      v.edsSubProgress = clampP;
      break;
    case 'eds_signal_flow':
      v.mode = 'eds_wafer';
      v.edsSubPhase = 'signal';
      v.edsSubProgress = clampP;
      break;
    case 'eds_wafer_map_grade':
      v.mode = 'eds_wafer';
      v.edsSubPhase = 'grade';
      v.edsSubProgress = clampP;
      break;

    // 10. Packaging (Dicing Blade -> Die Attach -> Gold Wire Arch -> Black EMC Resin)
    case 'pack_dicing':
      v.mode = 'packaging_seq';
      v.packSubPhase = 'dicing';
      v.packSubProgress = clampP;
      break;
    case 'pack_die_mount':
      v.mode = 'packaging_seq';
      v.packSubPhase = 'mount';
      v.packSubProgress = clampP;
      break;
    case 'pack_wire_bond':
      v.mode = 'packaging_seq';
      v.packSubPhase = 'wire';
      v.packSubProgress = clampP;
      break;
    case 'pack_emc_mold':
      v.mode = 'packaging_seq';
      v.packSubPhase = 'mold';
      v.packSubProgress = clampP;
      break;

    // 11. Ending: Finished Transistor (MOSFET + Process Mappings + Gate Voltage Electron Flow)
    case 'transistor_parts':
      v.mode = 'transistor_ending';
      v.transistorSubPhase = 'parts';
      v.transistorSubProgress = clampP;
      break;
    case 'transistor_process_map':
      v.mode = 'transistor_ending';
      v.transistorSubPhase = 'map';
      v.transistorSubProgress = clampP;
      break;
    case 'transistor_gate_ready':
      v.mode = 'transistor_ending';
      v.transistorSubPhase = 'gate';
      v.transistorSubProgress = clampP;
      break;
  }

  return v;
}

/**
 * Side-by-Side 3D Comparison Block: Dry Plasma Etching vs Wet Isotropic Etching (Undercut)
 */
const EtchCompareSubScene: React.FC<{
  progress: number;
  showLabels: boolean;
}> = ({ progress, showLabels }) => {
  const undercutDepth = THREE.MathUtils.lerp(0.05, 0.24, progress);
  const wetOxideWidth = Math.max(0.36, 0.86 - undercutDepth * 2);

  return (
    <group position={[0, -0.22, 0]}>
      {/* LEFT BLOCK: Dry Plasma Etching (Anisotropic, Vertical) */}
      <group position={[-1.55, 0, 0]}>
        {/* Si Substrate */}
        <mesh position={[0, -0.34, 0]}>
          <boxGeometry args={[2.25, 0.68, 2.0]} />
          <meshStandardMaterial color="#64748B" roughness={0.55} metalness={0.22} />
        </mesh>
        {/* Straight Vertical Oxide Pillar */}
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[0.86, 0.28, 2.0]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.35} />
        </mesh>
        {/* PR Mask Cap */}
        <mesh position={[0, 0.39, 0]}>
          <boxGeometry args={[0.86, 0.22, 2.0]} />
          <meshStandardMaterial color="#F97316" roughness={0.35} />
        </mesh>
        {/* Vertical Purple Plasma Streaks */}
        {[-0.78, -0.58, 0.58, 0.78].map((ix, idx) => (
          <mesh key={idx} position={[ix, 0.78, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 1.35, 10]} />
            <meshStandardMaterial
              color="#A855F7"
              emissive="#A855F7"
              emissiveIntensity={1.35}
              toneMapped={false}
              roughness={0.2}
              transparent
              opacity={0.78}
              depthWrite={false}
            />
          </mesh>
        ))}
        {showLabels && (
          <>
            <LayerCalloutLabel
              position={[0, 0.65, 0.7]}
              label="건식 식각 (수직 · 이방성)"
              color="#A855F7"
            />
            <LayerCalloutLabel
              position={[-1.08, -0.34, 0.8]}
              label="실리콘 (Si)"
              color="#94A3B8"
              align="left"
            />
          </>
        )}
      </group>

      {/* RIGHT BLOCK: Wet Chemical Etching (Isotropic Undercut!) */}
      <group position={[1.55, 0, 0]}>
        {/* Si Substrate */}
        <mesh position={[0, -0.34, 0]}>
          <boxGeometry args={[2.25, 0.68, 2.0]} />
          <meshStandardMaterial color="#64748B" roughness={0.55} metalness={0.22} />
        </mesh>
        {/* Translucent Teal Wet Etchant Bath */}
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[2.32, 0.62, 2.06]} />
          <meshStandardMaterial
            color="#2DD4BF"
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
        {/* Undercut Oxide Pillar: Narrower than PR overhang on both sides! */}
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[wetOxideWidth, 0.28, 2.0]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.35} />
        </mesh>
        {/* PR Mask Cap overhanging the undercut voids */}
        <mesh position={[0, 0.39, 0]}>
          <boxGeometry args={[0.86, 0.22, 2.0]} />
          <meshStandardMaterial color="#F97316" roughness={0.35} />
        </mesh>
        {showLabels && (
          <>
            <LayerCalloutLabel
              position={[0, 0.65, 0.7]}
              label="습식 식각 (옆까지 파고드는 언더컷!)"
              color="#F43F5E"
            />
            <LayerCalloutLabel
              position={[0.42, 0.14, 0.98]}
              label="언더컷(Undercut)"
              color="#FB7185"
            />
          </>
        )}
      </group>
    </group>
  );
};

/**
 * Deep Trench ALD Visualization with Per-Cycle Atomic Layer Growth
 */
const AldDeepTrenchSubScene: React.FC<{
  cycleCount: number;
  subPhase: 'A' | 'Purge1' | 'B' | 'Purge2' | 'Multi';
  subProgress: number;
  showLabels: boolean;
}> = ({ cycleCount, subPhase, subProgress, showLabels }) => {
  const D = 2.2;
  const completedLayers =
    subPhase === 'A' || subPhase === 'Purge1'
      ? 0
      : subPhase === 'B'
        ? subProgress > 0.5
          ? 1
          : 0
        : subPhase === 'Purge2'
          ? 1
          : cycleCount;

  const showPrecursorAMolecules = subPhase === 'A' || subPhase === 'Purge1';
  const showPrecursorBMolecules = subPhase === 'B' || subPhase === 'Purge2';
  const purgeDriftY =
    subPhase === 'Purge1' || subPhase === 'Purge2' ? subProgress * 1.3 : 0;
  const moleculeOpacity =
    subPhase === 'Purge1' || subPhase === 'Purge2'
      ? Math.max(0, 1 - subProgress * 1.15)
      : 0.95;

  // Adsorbed monolayer highlight during Cycle 1 A/Purge1
  const showAdsorbedALayer = subPhase === 'A' || subPhase === 'Purge1' || subPhase === 'B';

  return (
    <group position={[0, -0.3, 0]}>
      {/* Deep Trench Silicon Base */}
      <mesh position={[0, -0.42, 0]}>
        <boxGeometry args={[4.2, 0.44, D]} />
        <meshStandardMaterial color="#64748B" roughness={0.55} />
      </mesh>
      {/* Left & Right Tall Trench Shoulders (Oxide SiO₂ forming deep high-aspect-ratio trench) */}
      {[-1.38, 1.38].map((sx, idx) => (
        <mesh key={idx} position={[sx, 0.36, 0]}>
          <boxGeometry args={[1.44, 1.12, D]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.35} />
        </mesh>
      ))}

      {/* Conformal Atomic Layers (100% uniform on top, deep vertical sidewalls, and deep trench floor!) */}
      {Array.from({ length: completedLayers }).map((_, idx) => {
        const t = 0.055;
        const offset = (idx + 0.5) * t;
        const layerColor = idx % 2 === 0 ? '#22C55E' : '#A855F7';
        const innerWallX = 0.66 - offset;
        const floorY = -0.2 + offset;
        const topY = 0.92 + offset;
        const floorSpan = Math.max(0.4, (0.66 - idx * t) * 2);
        const wallH = topY - floorY + t;
        return (
          <group key={idx}>
            {/* Top Left & Right Surfaces */}
            <mesh position={[-1.38, topY, 0]}>
              <boxGeometry args={[1.44, t, D + 0.01]} />
              <meshStandardMaterial color={layerColor} roughness={0.3} />
            </mesh>
            <mesh position={[1.38, topY, 0]}>
              <boxGeometry args={[1.44, t, D + 0.01]} />
              <meshStandardMaterial color={layerColor} roughness={0.3} />
            </mesh>
            {/* Deep Vertical Trench Sidewalls */}
            <mesh position={[-innerWallX, (topY + floorY) / 2, 0]}>
              <boxGeometry args={[t, wallH, D + 0.01]} />
              <meshStandardMaterial color={layerColor} roughness={0.3} />
            </mesh>
            <mesh position={[innerWallX, (topY + floorY) / 2, 0]}>
              <boxGeometry args={[t, wallH, D + 0.01]} />
              <meshStandardMaterial color={layerColor} roughness={0.3} />
            </mesh>
            {/* Deep Trench Bottom Floor */}
            <mesh position={[0, floorY, 0]}>
              <boxGeometry args={[floorSpan, t, D + 0.01]} />
              <meshStandardMaterial color={layerColor} roughness={0.3} />
            </mesh>
          </group>
        );
      })}

      {/* Adsorbed Self-Limiting Precursor A Monolayer Dots inside Deep Trench */}
      {showAdsorbedALayer &&
        [
          [-1.7, 0.96, 0.4],
          [-1.2, 0.96, -0.3],
          [-0.8, 0.96, 0.2],
          [-0.63, 0.65, 0.3],
          [-0.63, 0.25, -0.2],
          [-0.63, -0.05, 0.4],
          [-0.35, -0.17, 0.2],
          [0.0, -0.17, -0.3],
          [0.35, -0.17, 0.3],
          [0.63, -0.05, -0.2],
          [0.63, 0.25, 0.3],
          [0.63, 0.65, -0.3],
          [0.8, 0.96, 0.2],
          [1.2, 0.96, -0.2],
          [1.7, 0.96, 0.3],
        ].map(([ax, ay, az], idx) => (
          <mesh key={idx} position={[ax, ay, az]}>
            <sphereGeometry args={[0.048, 10, 10]} />
            <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={0.4} />
          </mesh>
        ))}

      {/* Floating Precursor A or B Molecules (swept away during Purge) */}
      {(showPrecursorAMolecules || showPrecursorBMolecules) &&
        moleculeOpacity > 0.04 &&
        [
          [-1.5, 1.45, 0.3],
          [-0.4, 1.35, -0.2],
          [0.0, 0.55, 0.1],
          [0.35, 1.25, 0.4],
          [1.4, 1.42, -0.3],
          [-0.15, 0.95, -0.4],
        ].map(([mx, my, mz], idx) => {
          const fallY =
            subPhase === 'A' || subPhase === 'B'
              ? THREE.MathUtils.lerp(my + 0.5, my - 0.15, subProgress)
              : my + purgeDriftY;
          const color = showPrecursorAMolecules ? '#34D399' : '#FBBF24';
          return (
            <mesh key={idx} position={[mx + purgeDriftY * 0.4, fallY, mz]}>
              <sphereGeometry args={[0.065, 12, 12]} />
              <meshStandardMaterial
                color={color}
                transparent
                opacity={moleculeOpacity}
              />
            </mesh>
          );
        })}

      {showLabels && (
        <>
          <LayerCalloutLabel
            position={[2.1, -0.42, 0.7]}
            label="실리콘 기판 (Si)"
            color="#94A3B8"
          />
          <LayerCalloutLabel
            position={[2.1, 0.36, 0.7]}
            label="깊은 홈 구조 (SiO₂)"
            color="#38BDF8"
          />
          {completedLayers > 0 && (
            <LayerCalloutLabel
              position={[0.68, 0.32, 0.95]}
              label={`ALD 원자층 ${completedLayers}층 (100% 균일)`}
              color="#22C55E"
            />
          )}
        </>
      )}
    </group>
  );
};

/**
 * 7. Copper Dual-Damascene & Multilevel Via Interconnection Sub-Scene
 */
const DamasceneSubScene: React.FC<{
  step: 'etch' | 'barrier' | 'overfill' | 'cmp' | 'multilayer';
  progress: number;
  showLabels: boolean;
}> = ({ step, progress, showLabels }) => {
  const padRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Group>(null);
  const D = 2.2;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (padRef.current && step === 'cmp') {
      padRef.current.rotation.y += dt * 5.2;
    }
    if (pulseRef.current && step === 'multilayer') {
      const t = (state.clock.elapsedTime * 0.9) % 1;
      pulseRef.current.children.forEach((child, idx) => {
        const localT = (t + idx * 0.33) % 1;
        // Move along bottom M1 -> vertical via -> top M2
        if (localT < 0.35) {
          const u = localT / 0.35;
          child.position.set(THREE.MathUtils.lerp(-1.6, 0, u), 0.14, 0.25);
        } else if (localT < 0.65) {
          const u = (localT - 0.35) / 0.3;
          child.position.set(0, THREE.MathUtils.lerp(0.14, 0.88, u), 0.25);
        } else {
          const u = (localT - 0.65) / 0.35;
          child.position.set(THREE.MathUtils.lerp(0, 1.6, u), 0.88, 0.25);
        }
      });
    }
  });

  if (step === 'multilayer') {
    const reveal = THREE.MathUtils.clamp(progress * 1.4, 0.15, 1);
    return (
      <group position={[0, -0.35, 0]}>
        {/* Lower Si Substrate & Transistor Base */}
        <mesh position={[0, -0.38, 0]}>
          <boxGeometry args={[4.2, 0.42, D]} />
          <meshStandardMaterial color="#64748B" roughness={0.55} />
        </mesh>
        {/* Lower ILD Dielectric */}
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[4.2, 0.62, D]} />
          <meshStandardMaterial color="#38BDF8" transparent opacity={0.34} roughness={0.28} />
        </mesh>
        {/* Metal 1 Lower Copper Line */}
        <mesh position={[-0.55, 0.14, 0]}>
          <boxGeometry args={[2.5, 0.22, 0.95]} />
          <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Middle Dielectric surrounding Via */}
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[4.2, 0.34 * reveal, D]} />
          <meshStandardMaterial color="#38BDF8" transparent opacity={0.3} roughness={0.28} />
        </mesh>
        {/* Vertical Copper Via Pillar connecting Metal 1 <-> Metal 2 */}
        <mesh position={[0, 0.51, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.72 * reveal, 18]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.88} roughness={0.18} />
        </mesh>
        {/* Upper ILD & Metal 2 Copper Line */}
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[4.2, 0.3 * reveal, D]} />
          <meshStandardMaterial color="#38BDF8" transparent opacity={0.28} roughness={0.28} />
        </mesh>
        <mesh position={[0.65, 0.88, 0]}>
          <boxGeometry args={[2.3, 0.22 * reveal, 0.95]} />
          <meshStandardMaterial color="#EA580C" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Animated Electric Signal Pulses through M1 -> Via -> M2 */}
        <group ref={pulseRef}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0.14, 0.25]}>
              <sphereGeometry args={[0.075, 12, 12]} />
              <meshStandardMaterial
                color="#FDE047"
                emissive="#FACC15"
                emissiveIntensity={1.4}
                toneMapped={false}
                roughness={0.18}
              />
            </mesh>
          ))}
        </group>
        {showLabels && (
          <>
            <LayerCalloutLabel
              position={[-1.65, 0.14, 0.7]}
              label="아래층 구리 배선 (M1)"
              color="#D97706"
              align="left"
            />
            <LayerCalloutLabel
              position={[0.2, 0.52, 0.7]}
              label="수직 연결 비아 (Via)"
              color="#FBBF24"
            />
            <LayerCalloutLabel
              position={[1.65, 0.9, 0.7]}
              label="위층 구리 배선 (M2)"
              color="#EA580C"
            />
          </>
        )}
      </group>
    );
  }

  // Single-Layer Damascene Sequence: Etch -> Barrier -> Cu Overfill -> Cu CMP
  const etchDepth = step === 'etch' ? THREE.MathUtils.lerp(0.05, 1, progress) : 1;
  const barrierOp =
    step === 'etch'
      ? 0
      : step === 'barrier'
        ? THREE.MathUtils.clamp(progress * 1.3, 0, 1)
        : 1;
  const cuTrenchFill =
    step === 'overfill'
      ? THREE.MathUtils.clamp(progress * 1.45, 0, 1)
      : step === 'cmp'
        ? 1
        : 0;
  const overburdenHeight =
    step === 'overfill'
      ? Math.max(0, (progress - 0.45) / 0.55) * 0.28
      : step === 'cmp'
        ? Math.max(0, (1 - progress * 1.05) * 0.28)
        : 0;

  return (
    <group position={[0, -0.35, 0]}>
      {/* Base Si + Transistor Substrate */}
      <mesh position={[0, -0.38, 0]}>
        <boxGeometry args={[4.2, 0.46, D]} />
        <meshStandardMaterial color="#64748B" roughness={0.55} />
      </mesh>

      {/* Sky-Blue SiO₂ Dielectric Pillars forming TWO Damascene Trenches at x = -0.9 and x = +0.9 */}
      {[-1.78, 0, 1.78].map((px, idx) => {
        const w = idx === 1 ? 0.92 : 0.64;
        return (
          <mesh key={idx} position={[px, 0.28, 0]}>
            <boxGeometry args={[w, 0.86, D]} />
            <meshStandardMaterial color="#38BDF8" transparent opacity={0.72} roughness={0.28} />
          </mesh>
        );
      })}
      {/* Dielectric Floor inside trenches (carved down during step === 'etch') */}
      {[-0.95, 0.95].map((tx, idx) => {
        const floorH = Math.max(0.08, 0.86 - etchDepth * 0.74);
        return (
          <mesh key={idx} position={[tx, -0.15 + floorH / 2, 0]}>
            <boxGeometry args={[0.98, floorH, D]} />
            <meshStandardMaterial color="#38BDF8" transparent opacity={0.72} roughness={0.28} />
          </mesh>
        );
      })}

      {/* Thin Teal Barrier Liner (Ta/TaN) coating trench sidewalls & bottoms */}
      {barrierOp > 0.02 &&
        [-0.95, 0.95].map((tx, idx) => (
          <group key={idx}>
            <mesh position={[tx, 0.01, 0]}>
              <boxGeometry args={[0.96, 0.045, D + 0.01]} />
              <meshStandardMaterial
                color="#14B8A6"
                transparent={barrierOp < 0.99}
                opacity={barrierOp}
              />
            </mesh>
            <mesh position={[tx - 0.46, 0.35, 0]}>
              <boxGeometry args={[0.045, 0.72, D + 0.01]} />
              <meshStandardMaterial
                color="#14B8A6"
                transparent={barrierOp < 0.99}
                opacity={barrierOp}
              />
            </mesh>
            <mesh position={[tx + 0.46, 0.35, 0]}>
              <boxGeometry args={[0.045, 0.72, D + 0.01]} />
              <meshStandardMaterial
                color="#14B8A6"
                transparent={barrierOp < 0.99}
                opacity={barrierOp}
              />
            </mesh>
          </group>
        ))}

      {/* Copper Filling Inside Trenches */}
      {cuTrenchFill > 0.02 &&
        [-0.95, 0.95].map((tx, idx) => {
          const ch = 0.68 * cuTrenchFill;
          return (
            <mesh key={idx} position={[tx, 0.03 + ch / 2, 0]}>
              <boxGeometry args={[0.88, ch, D + 0.015]} />
              <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.2} />
            </mesh>
          );
        })}

      {/* Copper Overburden Blanket on Top (Removed during CMP step!) */}
      {overburdenHeight > 0.008 && (
        <mesh position={[0, 0.71 + overburdenHeight / 2, 0]}>
          <boxGeometry args={[4.2, overburdenHeight, D + 0.015]} />
          <meshStandardMaterial color="#EA580C" metalness={0.85} roughness={0.22} />
        </mesh>
      )}

      {/* Spinning CMP Pad grinding away excess Cu overburden */}
      {step === 'cmp' && progress < 0.95 && (
        <group ref={padRef} position={[0, 0.86 + overburdenHeight, 0]}>
          <mesh>
            <cylinderGeometry args={[1.95, 1.95, 0.14, 32]} />
            <meshStandardMaterial color="#0EA5E9" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.24, 16]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      )}

      {showLabels && (
        <>
          <LayerCalloutLabel
            position={[2.1, 0.32, 0.75]}
            label="절연막 (SiO₂) 홈"
            color="#38BDF8"
          />
          {barrierOp > 0.2 && (
            <LayerCalloutLabel
              position={[-1.4, 0.4, 0.9]}
              label="배리어 막 (TaN)"
              color="#14B8A6"
              align="left"
            />
          )}
          {cuTrenchFill > 0.2 && (
            <LayerCalloutLabel
              position={[0.95, 0.65, 0.9]}
              label={overburdenHeight > 0.05 ? '넘친 구리 도금' : '홈 안 구리 배선 (Cu)'}
              color="#EA580C"
            />
          )}
        </>
      )}
    </group>
  );
};

/**
 * 9. EDS Wafer Probe Card & Good(Green) / Fail(Red) Die Sorting Sub-Scene
 */
const EdsTestSubScene: React.FC<{
  subPhase: 'descend' | 'signal' | 'grade';
  progress: number;
  showLabels: boolean;
}> = ({ subPhase, progress, showLabels }) => {
  const pulseRef = useRef<THREE.Group>(null);
  const dies = useMemo(() => {
    const arr: { x: number; z: number; pass: boolean; idx: number }[] = [];
    let idx = 0;
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        if (r * r + c * c > 5.5) continue;
        // Two realistic defect dies, rest good
        const isFail = (r === 1 && c === -1) || (r === -1 && c === 2);
        arr.push({ x: c * 0.62, z: r * 0.62, pass: !isFail, idx: idx++ });
      }
    }
    return arr;
  }, []);

  const probeY =
    subPhase === 'descend'
      ? THREE.MathUtils.lerp(1.25, 0.3, progress)
      : 0.3;

  const activeDieIdx =
    subPhase === 'descend'
      ? Math.floor(dies.length / 2)
      : subPhase === 'signal'
        ? Math.floor(dies.length / 2)
        : Math.min(dies.length - 1, Math.floor(progress * dies.length));
  const probeOffset =
    subPhase === 'grade'
      ? dies[activeDieIdx] ?? { x: 0, z: 0 }
      : dies[Math.floor(dies.length / 2)] ?? { x: 0, z: 0 };

  useFrame((state) => {
    if (pulseRef.current && (subPhase === 'signal' || subPhase === 'grade')) {
      const t = (state.clock.elapsedTime * 3.2) % 1;
      pulseRef.current.children.forEach((c, i) => {
        const u = (t + i * 0.25) % 1;
        c.position.y = THREE.MathUtils.lerp(0.68, 0.04, u);
        c.scale.setScalar(0.8 + 0.4 * Math.sin(u * Math.PI));
      });
    }
  });

  return (
    <group position={[0, -0.35, 0]}>
      {/* Circular 300mm Silicon Wafer Base */}
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[2.25, 2.28, 0.22, 48]} />
        <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.3} />
      </mesh>
      {/* Wafer Flat/Notch Rim */}
      <mesh position={[0, -0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.18, 2.25, 48]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={0.85}
          roughness={0.25}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Grid of Individual Square Chip Dies */}
      {dies.map((die, i) => {
        let color = '#475569';
        let emissive = '#0F172A';
        if (subPhase === 'signal' && i === activeDieIdx) {
          color = '#38BDF8';
          emissive = '#0284C7';
        } else if (subPhase === 'grade' && i <= activeDieIdx) {
          color = die.pass ? '#22C55E' : '#EF4444';
          emissive = die.pass ? '#15803D' : '#991B1B';
        }
        return (
          <group key={die.idx} position={[die.x, 0.02, die.z]}>
            <mesh>
              <boxGeometry args={[0.5, 0.08, 0.5]} />
              <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={0.45}
                roughness={0.35}
              />
            </mesh>
            {/* Tiny Gold Bond Pads on Each Chip */}
            {[-0.14, 0.14].map((px, pIdx) => (
              <mesh key={pIdx} position={[px, 0.048, 0]}>
                <boxGeometry args={[0.07, 0.018, 0.28]} />
                <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Overhead Probe Card Ring + Fine Gold Needles */}
      <group position={[probeOffset.x * 0.45, probeY, probeOffset.z * 0.45]}>
        {/* Probe Card PCB Ring */}
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[1.25, 1.25, 0.1, 32]} />
          <meshStandardMaterial color="#0F766E" roughness={0.4} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.64, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.12, 24]} />
          <meshStandardMaterial color="#1E293B" />
        </mesh>
        {/* 4 Fine Metallic Probe Needles angling down to chip pads */}
        {[
          [-0.14, -0.09, 0.18],
          [-0.14, 0.09, 0.18],
          [0.14, -0.09, -0.18],
          [0.14, 0.09, -0.18],
        ].map(([nx, nz, tilt], idx) => (
          <mesh
            key={idx}
            position={[nx * 1.6, 0.33, nz]}
            rotation={[0, 0, tilt]}
          >
            <cylinderGeometry args={[0.025, 0.008, 0.66, 10]} />
            <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} />
          </mesh>
        ))}

        {/* Electric Signal Pulses flowing through needles onto chip pads */}
        {(subPhase === 'signal' || subPhase === 'grade') && (
          <group ref={pulseRef} position={[0, -0.02, 0]}>
            {[-0.14, 0.14, -0.14, 0.14].map((px, idx) => (
              <mesh key={idx} position={[px, 0.25, idx < 2 ? 0.09 : -0.09]}>
                <sphereGeometry args={[0.048, 10, 10]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={1.4}
                  toneMapped={false}
                  roughness={0.2}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {showLabels && (
        <>
          <LayerCalloutLabel
            position={[0.95, probeY + 0.68, 0.4]}
            label="프로브 카드 · 탐침 바늘"
            color="#14B8A6"
          />
          {subPhase !== 'descend' && (
            <LayerCalloutLabel
              position={[-1.4, 0.22, 0.9]}
              label="전기 신호 검사"
              color="#38BDF8"
              align="left"
            />
          )}
          {subPhase === 'grade' && (
            <>
              <LayerCalloutLabel
                position={[1.35, 0.12, 0.7]}
                label="양품 (초록)"
                color="#22C55E"
              />
              <LayerCalloutLabel
                position={[-0.65, 0.12, 0.7]}
                label="불량 (빨강)"
                color="#EF4444"
                align="left"
              />
            </>
          )}
        </>
      )}
    </group>
  );
};

/**
 * 10. Packaging Sub-Scene: Dicing Blade -> Die Attach -> Gold Wire Arch -> Black EMC Molding
 */
const PackagingSubScene: React.FC<{
  subPhase: 'dicing' | 'mount' | 'wire' | 'mold';
  progress: number;
  showLabels: boolean;
}> = ({ subPhase, progress, showLabels }) => {
  const bladeRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (bladeRef.current && subPhase === 'dicing') {
      bladeRef.current.rotation.z -= Math.min(delta, 0.05) * 18;
    }
  });

  const { leftWireGeo, rightWireGeo, frontLeftGeo, frontRightGeo } = useMemo(() => {
    const mkArch = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0, y0, z0),
        new THREE.Vector3((x0 + x1) * 0.45, Math.max(y0, y1) + 0.45, (z0 + z1) * 0.5),
        new THREE.Vector3((x0 + x1) * 0.75, Math.max(y0, y1) + 0.28, (z0 + z1) * 0.75),
        new THREE.Vector3(x1, y1, z1),
      ]);
      return new THREE.TubeGeometry(curve, 22, 0.026, 8, false);
    };
    return {
      leftWireGeo: mkArch(-0.88, 0.05, -0.35, -1.78, -0.3, -0.35),
      rightWireGeo: mkArch(0.88, 0.05, -0.35, 1.78, -0.3, -0.35),
      frontLeftGeo: mkArch(-0.88, 0.05, 0.35, -1.78, -0.3, 0.35),
      frontRightGeo: mkArch(0.88, 0.05, 0.35, 1.78, -0.3, 0.35),
    };
  }, []);

  if (subPhase === 'dicing') {
    const cutSplit = Math.max(0, (progress - 0.3) / 0.7) * 0.16;
    const sawX = THREE.MathUtils.lerp(-1.95, 1.95, progress);
    return (
      <group position={[0, -0.2, 0]}>
        {/* Blue Dicing Tape Frame */}
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[4.4, 0.1, 3.0]} />
          <meshStandardMaterial color="#0284C7" roughness={0.45} />
        </mesh>
        {/* Multiple Chip Dies separated along cut scribe lines */}
        {[-1.15, 0, 1.15].map((dx, xi) =>
          [-0.75, 0.75].map((dz, zi) => (
            <mesh
              key={`${xi}_${zi}`}
              position={[dx + (xi - 1) * cutSplit, -0.05, dz + (zi === 0 ? -cutSplit : cutSplit)]}
            >
              <boxGeometry args={[0.98, 0.22, 1.18]} />
              <meshStandardMaterial color="#475569" metalness={0.45} roughness={0.32} />
            </mesh>
          ))
        )}
        {/* High-Speed Spinning Diamond Dicing Blade slicing Z=0 line */}
        <group position={[sawX, 0.32, 0]}>
          <mesh ref={bladeRef}>
            <cylinderGeometry args={[0.58, 0.58, 0.045, 32]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.14} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.16, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
        {showLabels && (
          <>
            <LayerCalloutLabel
              position={[sawX, 0.95, 0.2]}
              label="다이싱 블레이드 (톱날)"
              color="#E2E8F0"
            />
            <LayerCalloutLabel
              position={[-1.2, -0.05, 0.95]}
              label="개별 칩 (Die) 절단"
              color="#38BDF8"
              align="left"
            />
          </>
        )}
      </group>
    );
  }

  // Die Attach -> Wire Bonding -> Black EMC Molding
  const dieY =
    subPhase === 'mount'
      ? THREE.MathUtils.lerp(1.25, -0.08, THREE.MathUtils.clamp(progress * 1.15, 0, 1))
      : -0.08;
  const showCollet = subPhase === 'mount' && progress < 0.85;
  const wireScale =
    subPhase === 'wire'
      ? THREE.MathUtils.clamp(progress * 1.2, 0.05, 1)
      : subPhase === 'mold'
        ? 1
        : 0;
  const moldProgress = subPhase === 'mold' ? progress : 0;

  return (
    <group position={[0, -0.25, 0]}>
      {/* Teal Package PCB Substrate */}
      <mesh position={[0, -0.44, 0]}>
        <boxGeometry args={[4.4, 0.28, 2.8]} />
        <meshStandardMaterial color="#0F766E" roughness={0.45} metalness={0.2} />
      </mesh>
      {/* Substrate Gold Lead Fingers */}
      {[-1.82, 1.82].map((lx, idx) => (
        <mesh key={idx} position={[lx, -0.29, 0]}>
          <boxGeometry args={[0.38, 0.035, 1.65]} />
          <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} />
        </mesh>
      ))}
      {/* Thin Die Attach Film (DAF) */}
      <mesh position={[0, -0.29, 0]}>
        <boxGeometry args={[2.15, 0.025, 1.55]} />
        <meshStandardMaterial color="#38BDF8" />
      </mesh>

      {/* Picked-and-Placed Chip Die */}
      <group position={[0, dieY, 0]}>
        <mesh>
          <boxGeometry args={[2.05, 0.26, 1.45]} />
          <meshStandardMaterial color="#475569" metalness={0.48} roughness={0.3} />
        </mesh>
        {/* Top Chip Circuit Pattern Sheen */}
        <mesh position={[0, 0.135, 0]}>
          <boxGeometry args={[1.6, 0.015, 1.05]} />
          <meshStandardMaterial color="#0EA5E9" metalness={0.55} roughness={0.25} />
        </mesh>
        {/* Chip Peripheral Gold Pads */}
        {[-0.88, 0.88].map((px, idx) => (
          <mesh key={idx} position={[px, 0.14, 0]}>
            <boxGeometry args={[0.14, 0.02, 1.1]} />
            <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} />
          </mesh>
        ))}
      </group>

      {/* Pick-and-Place Vacuum Collet Tool */}
      {showCollet && (
        <group position={[0, dieY + 0.55, 0]}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.28, 0.8, 16]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* Gold Wire Arches connecting Die Pads -> Substrate Fingers */}
      {wireScale > 0.06 && (
        <group scale={[1, wireScale, 1]}>
          {[leftWireGeo, rightWireGeo, frontLeftGeo, frontRightGeo].map((geo, idx) => (
            <mesh key={idx} geometry={geo}>
              <meshStandardMaterial color="#FACC15" metalness={0.92} roughness={0.16} />
            </mesh>
          ))}
        </group>
      )}

      {/* Dark Charcoal/Black Epoxy Molding Compound (EMC Resin) */}
      {moldProgress > 0.02 && (
        <group>
          <mesh position={[0, THREE.MathUtils.lerp(-0.28, 0.16, moldProgress), 0]}>
            <boxGeometry
              args={[4.15, Math.max(0.08, 0.96 * moldProgress), 2.55]}
            />
            <meshStandardMaterial
              color="#111827"
              roughness={0.42}
              metalness={0.15}
              transparent
              opacity={THREE.MathUtils.lerp(0.6, 0.86, moldProgress)}
            />
          </mesh>
          {/* Pin-1 Index Dot on molded package */}
          {moldProgress > 0.7 && (
            <mesh position={[-1.65, 0.65, 0.92]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.12, 16]} />
              <meshStandardMaterial color="#94A3B8" roughness={0.45} metalness={0.3} />
            </mesh>
          )}
        </group>
      )}

      {showLabels && (
        <>
          <LayerCalloutLabel
            position={[2.2, -0.44, 0.8]}
            label="패키지 기판 (Substrate)"
            color="#14B8A6"
          />
          <LayerCalloutLabel
            position={[0, dieY + 0.25, 0.7]}
            label="반도체 칩 (Die)"
            color="#38BDF8"
          />
          {wireScale > 0.3 && moldProgress < 0.75 && (
            <LayerCalloutLabel
              position={[-1.55, 0.45, 0.35]}
              label="금선 와이어 본딩 (Au)"
              color="#FACC15"
              align="left"
            />
          )}
          {moldProgress > 0.25 && (
            <LayerCalloutLabel
              position={[-2.05, 0.52, 0.95]}
              label="검은 몰딩 수지 (EMC)"
              color="#94A3B8"
              align="left"
            />
          )}
        </>
      )}
    </group>
  );
};

/**
 * 11. Ending: Single Finished Transistor (MOSFET) with Process Origins & Live Gate-Controlled Electron Flow
 */
const TransistorEndingSubScene: React.FC<{
  subPhase: 'parts' | 'map' | 'gate';
  progress: number;
  gateVoltageOn: boolean;
  showLabels: boolean;
}> = ({ subPhase, gateVoltageOn, showLabels }) => {
  const electronsRef = useRef<THREE.Group>(null);
  const D = 2.3;

  useFrame((state) => {
    if (!electronsRef.current) return;
    const t = state.clock.elapsedTime;
    electronsRef.current.children.forEach((el, idx) => {
      if (gateVoltageOn) {
        // Stream continuously Left (Source) -> Center Channel -> Right (Drain)
        const u = (t * 0.58 + idx / 12) % 1;
        const x = THREE.MathUtils.lerp(-1.55, 1.55, u);
        // Dip into channel beneath Gate Oxide, slight vertical jitter
        const inChannel = Math.abs(x) < 0.75;
        const y = inChannel
          ? -0.07 + Math.sin(u * 18 + idx) * 0.018
          : -0.15 + Math.sin(u * 14 + idx) * 0.03;
        const z = ((idx % 3) - 1) * 0.42;
        el.position.set(x, y, z);
      } else {
        // Voltage OFF: Blue electrons remain idle inside Left Source N+ pocket
        const phase = t * 2.1 + idx * 0.9;
        const x = -1.35 + ((idx % 4) - 1.5) * 0.22 + Math.sin(phase) * 0.04;
        const y = -0.18 + Math.floor(idx / 4) * 0.09 + Math.cos(phase) * 0.02;
        const z = ((idx % 3) - 1) * 0.45;
        el.position.set(x, y, z);
      }
    });
  });

  return (
    <group position={[0, -0.25, 0]}>
      {/* Gray P-Type Silicon Body */}
      <mesh position={[0, -0.44, 0]}>
        <boxGeometry args={[4.4, 0.88, D]} />
        <meshStandardMaterial color="#64748B" roughness={0.52} metalness={0.22} />
      </mesh>

      {/* Left N+ Source Pocket (Ion Implantation) */}
      <mesh position={[-1.4, -0.16, 0]}>
        <boxGeometry args={[1.38, 0.34, D + 0.02]} />
        <meshStandardMaterial color="#A855F7" emissive="#6B21A8" emissiveIntensity={0.28} />
      </mesh>
      {/* Left Source Metal Contact */}
      <mesh position={[-1.6, 0.24, 0]}>
        <boxGeometry args={[0.42, 0.46, 1.4]} />
        <meshStandardMaterial color="#D97706" metalness={0.86} roughness={0.22} />
      </mesh>

      {/* Right N+ Drain Pocket (Ion Implantation) */}
      <mesh position={[1.4, -0.16, 0]}>
        <boxGeometry args={[1.38, 0.34, D + 0.02]} />
        <meshStandardMaterial color="#C084FC" emissive="#6B21A8" emissiveIntensity={0.28} />
      </mesh>
      {/* Right Drain Metal Contact */}
      <mesh position={[1.6, 0.24, 0]}>
        <boxGeometry args={[0.42, 0.46, 1.4]} />
        <meshStandardMaterial color="#D97706" metalness={0.86} roughness={0.22} />
      </mesh>

      {/* Center Channel Region beneath Gate Oxide */}
      <mesh position={[0, -0.075, 0]}>
        <boxGeometry args={[1.44, 0.14, D + 0.025]} />
        <meshStandardMaterial
          color={gateVoltageOn ? '#0EA5E9' : '#334155'}
          emissive={gateVoltageOn ? '#0284C7' : '#000000'}
          emissiveIntensity={gateVoltageOn ? 0.95 : 0}
          transparent
          opacity={gateVoltageOn ? 0.88 : 0.45}
        />
      </mesh>

      {/* Thin Sky-Blue Gate Oxide (SiO₂ ← Oxidation Process) */}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[1.46, 0.14, D + 0.01]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.25} />
      </mesh>

      {/* Central Gate Electrode (← Deposition + Photo + Etch) */}
      <mesh position={[0, 0.34, 0]}>
        <boxGeometry args={[1.28, 0.4, D]} />
        <meshStandardMaterial
          color={gateVoltageOn ? '#10B981' : '#22C55E'}
          emissive={gateVoltageOn ? '#059669' : '#14532D'}
          emissiveIntensity={gateVoltageOn ? 0.65 : 0.15}
          metalness={0.3}
          roughness={0.35}
        />
      </mesh>
      {/* Gate Top Voltage Contact Cap */}
      <mesh position={[0, 0.61, 0]}>
        <boxGeometry args={[0.55, 0.16, 1.1]} />
        <meshStandardMaterial
          color={gateVoltageOn ? '#FACC15' : '#94A3B8'}
          emissive={gateVoltageOn ? '#CA8A04' : '#000000'}
          emissiveIntensity={gateVoltageOn ? 0.65 : 0}
          metalness={0.82}
          roughness={0.2}
        />
      </mesh>

      {/* Blue Sphere Electrons (파란 구) flowing Source -> Channel -> Drain when Gate Voltage ON */}
      <group ref={electronsRef}>
        {Array.from({ length: 12 }).map((_, idx) => (
          <mesh key={idx}>
            <sphereGeometry args={[0.068, 12, 12]} />
            <meshStandardMaterial
              color="#3B82F6"
              emissive="#60A5FA"
              emissiveIntensity={gateVoltageOn ? 0.9 : 0.35}
            />
          </mesh>
        ))}
      </group>

      {/* Toggleable Nameplates + Process Origin Mapping */}
      {showLabels && (
        <>
          <LayerCalloutLabel
            position={[-1.7, -0.18, 1.15]}
            label="소스 (Source) ← 이온주입"
            color="#A855F7"
            align="left"
          />
          <LayerCalloutLabel
            position={[1.7, -0.18, 1.15]}
            label="드레인 (Drain) ← 이온주입"
            color="#C084FC"
          />
          <LayerCalloutLabel
            position={[0, 0.65, 0.7]}
            label={
              subPhase === 'parts'
                ? '게이트 (Gate) · 증착·포토·식각'
                : '게이트 ← 증착·포토·식각'
            }
            color="#22C55E"
          />
          <LayerCalloutLabel
            position={[-0.78, 0.08, 1.12]}
            label="게이트 산화막 (SiO₂) ← 산화 공정"
            color="#38BDF8"
            align="left"
          />
          <LayerCalloutLabel
            position={[0, -0.12, 1.18]}
            label={
              gateVoltageOn
                ? '채널 ON · 전자 이동 (소스→드레인)'
                : '채널 OFF (게이트 전압 켜기 대기)'
            }
            color={gateVoltageOn ? '#60A5FA' : '#94A3B8'}
          />
        </>
      )}
    </group>
  );
};

const WaferEnvironment: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const target = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.75;
    return () => {
      scene.environment = null;
      target.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
};

const WaferBlockScene: React.FC<{
  baseState: CumulativeWaferState;
  visualPhase?: SimulationVisualPhase | null;
  phaseProgress: number;
  showLabels: boolean;
  gateVoltageOn: boolean;
}> = ({ baseState, visualPhase, phaseProgress, showLabels, gateVoltageOn }) => {
  const vis = useMemo(
    () => computeVisuals(baseState, visualPhase, phaseProgress),
    [baseState, visualPhase, phaseProgress]
  );

  const cmpPadRef = useRef<THREE.Group>(null);
  const washRingRef = useRef<THREE.Mesh>(null);
  const spinGroupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (cmpPadRef.current && vis.cmpPadActive) {
      cmpPadRef.current.rotation.y += dt * 4.5;
    }
    if (washRingRef.current && vis.washActive) {
      washRingRef.current.rotation.y += dt * 5.2;
    }
    if (spinGroupRef.current && visualPhase === 'photo_spin_pr') {
      spinGroupRef.current.rotation.y += dt * 3.4;
    } else if (spinGroupRef.current) {
      spinGroupRef.current.rotation.y = THREE.MathUtils.damp(
        spinGroupRef.current.rotation.y,
        0,
        8,
        dt
      );
    }
  });

  // Wire bond arc geometries (Left & Right)
  const { leftWireGeo, rightWireGeo } = useMemo(() => {
    const leftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, 0.92, 0),
      new THREE.Vector3(-1.82, 1.32, 0),
      new THREE.Vector3(-2.12, 0.42, 0),
      new THREE.Vector3(-2.32, -0.71, 0),
    ]);
    const rightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.35, 0.92, 0),
      new THREE.Vector3(1.82, 1.32, 0),
      new THREE.Vector3(2.12, 0.42, 0),
      new THREE.Vector3(2.32, -0.71, 0),
    ]);
    return {
      leftWireGeo: new THREE.TubeGeometry(leftCurve, 24, 0.035, 10, false),
      rightWireGeo: new THREE.TubeGeometry(rightCurve, 24, 0.035, 10, false),
    };
  }, []);

  // Exposed PR color interpolation (#F97316 vivid orange -> #FED7AA pale exposed)
  const exposedPrColor = useMemo(() => {
    const c = new THREE.Color('#F97316');
    c.lerp(new THREE.Color('#FED7AA'), vis.prExposedFade);
    return `#${c.getHexString()}`;
  }, [vis.prExposedFade]);

  const W = 4.2;
  const D = 2.4;
  const gateW = 1.2;

  // Derived conformal / CMP oxide heights (dramatic central step before CMP -> mirror flat after CMP)
  const ildWingHeight =
    vis.conformalOxideProgress > 0
      ? THREE.MathUtils.lerp(0.2 * vis.conformalOxideProgress, 0.68, vis.cmpFlatness)
      : 0;
  const ildCenterTop =
    0.44 +
    0.34 * vis.conformalOxideProgress -
    0.1 * vis.cmpFlatness;
  const nitrideCapVisible =
    vis.conformalNitrideProgress > 0.02 && vis.cmpFlatness < 0.72;
  const nitrideCapOpacity =
    vis.conformalNitrideProgress * Math.max(0, 1 - vis.cmpFlatness / 0.72);

  // Bidirectional oxidation geometry calculation
  const oxDownConsume = vis.oxidationActive ? 0.16 * vis.oxidationGrowth : 0;
  const oxUpGrowth = vis.oxidationActive ? 0.2 * vis.oxidationGrowth : 0;
  const siHeight = Math.max(0.45, 0.72 - oxDownConsume);
  const siCenterY = -0.36 - oxDownConsume / 2;

  return (
    <>
      <color attach="background" args={['#0B1120']} />
      <WaferEnvironment />
      <ambientLight intensity={0.48} />
      <directionalLight position={[5, 8, 6]} intensity={1.2} color="#FFFFFF" />
      <directionalLight position={[-6, 4, -5]} intensity={0.5} color="#BAE6FD" />

      {/* Subtle Ground Grid */}
      <gridHelper args={[14, 18, '#1E293B', '#172033']} position={[0, -1.25, 0]} />

      {vis.mode === 'etch_compare' ? (
        <EtchCompareSubScene
          progress={vis.etchCompareProgress}
          showLabels={showLabels}
        />
      ) : vis.mode === 'ald_trench' ? (
        <AldDeepTrenchSubScene
          cycleCount={vis.aldCycleCount}
          subPhase={vis.aldSubPhase}
          subProgress={vis.aldSubProgress}
          showLabels={showLabels}
        />
      ) : vis.mode === 'damascene' ? (
        <DamasceneSubScene
          step={vis.damasceneStep}
          progress={vis.damasceneProgress}
          showLabels={showLabels}
        />
      ) : vis.mode === 'eds_wafer' ? (
        <EdsTestSubScene
          subPhase={vis.edsSubPhase}
          progress={vis.edsSubProgress}
          showLabels={showLabels}
        />
      ) : vis.mode === 'packaging_seq' ? (
        <PackagingSubScene
          subPhase={vis.packSubPhase}
          progress={vis.packSubProgress}
          showLabels={showLabels}
        />
      ) : vis.mode === 'transistor_ending' ? (
        <TransistorEndingSubScene
          subPhase={vis.transistorSubPhase}
          progress={vis.transistorSubProgress}
          gateVoltageOn={gateVoltageOn}
          showLabels={showLabels}
        />
      ) : (
        <group ref={spinGroupRef} position={[0, -0.25, 0]}>
          {/* 0. Packaging Substrate */}
          {vis.showPackagingSubstrate && (
            <group position={[0, vis.substrateYOffset, 0]}>
              <mesh position={[0, -0.93, 0]}>
                <boxGeometry args={[5.1, 0.38, 3.1]} />
                <meshStandardMaterial color="#0F766E" roughness={0.45} metalness={0.2} />
              </mesh>
              <mesh position={[-2.32, -0.73, 0]}>
                <boxGeometry args={[0.32, 0.04, 1.4]} />
                <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} />
              </mesh>
              <mesh position={[2.32, -0.73, 0]}>
                <boxGeometry args={[0.32, 0.04, 1.4]} />
                <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} />
              </mesh>
              {showLabels && (
                <LayerCalloutLabel
                  position={[2.55, -0.93, 0.9]}
                  label="패키지 기판 (Substrate)"
                  color="#14B8A6"
                />
              )}
            </group>
          )}

          {/* 1. Silicon Substrate (Gray Si, shrinks slightly downward during Oxidation) */}
          <mesh position={[0, siCenterY, 0]}>
            <boxGeometry args={[W, siHeight, D]} />
            <meshStandardMaterial color="#64748B" roughness={0.55} metalness={0.25} />
          </mesh>
          {showLabels && (
            <LayerCalloutLabel
              position={[2.1, -0.44, 0.8]}
              label="실리콘 기판 (Si)"
              color="#94A3B8"
            />
          )}

          {/* Thermal Oxidation: Bidirectional Sky-Blue SiO₂ + Original Surface Dashed Line + Red O₂ Spheres */}
          {vis.oxidationActive && (
            <group>
              {/* Grown SiO₂ spanning above AND below Y=0.00 */}
              {oxUpGrowth + oxDownConsume > 0.005 && (
                <mesh position={[0, (oxUpGrowth - oxDownConsume) / 2, 0]}>
                  <boxGeometry args={[W + 0.01, oxUpGrowth + oxDownConsume, D + 0.01]} />
                  <meshStandardMaterial
                    color="#38BDF8"
                    transparent
                    opacity={0.78}
                    roughness={0.28}
                  />
                </mesh>
              )}

              {/* Original Silicon Surface Yellow Dashed Line at Y = 0.00 */}
              {vis.showSiSurfaceDashedLine && (
                <group>
                  {[-1.85, -1.45, -1.05, -0.65, -0.25, 0.15, 0.55, 0.95, 1.35, 1.75].map(
                    (dx, idx) => (
                      <mesh key={idx} position={[dx + 0.05, 0.0, D / 2 + 0.03]}>
                        <boxGeometry args={[0.24, 0.032, 0.025]} />
                        <meshStandardMaterial
                          color="#FACC15"
                          emissive="#EAB308"
                          emissiveIntensity={0.95}
                          roughness={0.25}
                        />
                      </mesh>
                    )
                  )}
                  {[-0.9, -0.45, 0, 0.45, 0.9].map((dz, idx) => (
                    <mesh key={idx} position={[W / 2 + 0.03, 0.0, dz]}>
                      <boxGeometry args={[0.025, 0.032, 0.24]} />
                      <meshStandardMaterial
                        color="#FACC15"
                        emissive="#EAB308"
                        emissiveIntensity={0.95}
                        roughness={0.25}
                      />
                    </mesh>
                  ))}
                </group>
              )}

              {/* Red Oxygen Molecules (O₂) flying down and settling on surface */}
              {vis.oxygenArriveProgress > 0.02 &&
                [
                  [-1.6, 0.5],
                  [-1.0, -0.4],
                  [-0.4, 0.6],
                  [0.2, -0.5],
                  [0.8, 0.3],
                  [1.4, -0.2],
                  [-1.3, -0.7],
                  [0.5, 0.8],
                  [1.7, 0.5],
                ].map(([ox, oz], idx) => {
                  const startY = 1.55 + (idx % 3) * 0.22;
                  const endY =
                    visualPhase === 'ox_o2_arrive'
                      ? 0.06
                      : THREE.MathUtils.lerp(0.06, -oxDownConsume + 0.04, 0.7);
                  const curY = THREE.MathUtils.lerp(
                    startY,
                    endY,
                    Math.min(1, vis.oxygenArriveProgress * (1 + (idx % 3) * 0.15))
                  );
                  return (
                    <group key={idx} position={[ox, curY, oz]}>
                      <mesh position={[-0.04, 0, 0]}>
                        <sphereGeometry args={[0.052, 12, 12]} />
                        <meshStandardMaterial color="#EF4444" emissive="#991B1B" emissiveIntensity={0.35} />
                      </mesh>
                      <mesh position={[0.04, 0, 0]}>
                        <sphereGeometry args={[0.052, 12, 12]} />
                        <meshStandardMaterial color="#EF4444" emissive="#991B1B" emissiveIntensity={0.35} />
                      </mesh>
                    </group>
                  );
                })}

              {showLabels && (
                <>
                  <LayerCalloutLabel
                    position={[-2.1, 0.0, 0.95]}
                    label="원래 실리콘 표면 (점선)"
                    color="#FACC15"
                    align="left"
                  />
                  {oxUpGrowth > 0.04 && (
                    <LayerCalloutLabel
                      position={[2.1, oxUpGrowth * 0.5, 0.55]}
                      label="성장한 산화막 (SiO₂)"
                      color="#38BDF8"
                    />
                  )}
                </>
              )}
            </group>
          )}

          {/* Soft Bake Hotplate Glow + Rising Solvent Steam */}
          {vis.softBakeProgress > 0.01 && (
            <group>
              <mesh position={[0, -0.76, 0]}>
                <boxGeometry args={[W + 0.35, 0.07, D + 0.35]} />
                <meshStandardMaterial
                  color="#EA580C"
                  emissive="#F97316"
                  emissiveIntensity={0.85}
                />
              </mesh>
              {[
                [-1.4, 0.4],
                [-0.7, -0.4],
                [0.0, 0.5],
                [0.7, -0.3],
                [1.4, 0.3],
                [-0.3, -0.7],
                [1.1, 0.7],
              ].map(([vx, vz], idx) => {
                const cycle = (vis.softBakeProgress * 1.8 + idx * 0.17) % 1;
                const yPos = 0.48 + cycle * 1.1;
                const op = Math.sin(cycle * Math.PI) * 0.72;
                return (
                  <mesh key={idx} position={[vx + Math.sin(cycle * 6) * 0.06, yPos, vz]}>
                    <sphereGeometry args={[0.07 + cycle * 0.04, 10, 10]} />
                    <meshStandardMaterial
                      color="#E2E8F0"
                      emissive="#CBD5E1"
                      emissiveIntensity={0.35}
                      roughness={0.6}
                      transparent
                      opacity={op}
                      depthWrite={false}
                    />
                  </mesh>
                );
              })}
            </group>
          )}

          {/* Cleaning Dust Particles & Natural Oxide Specks */}
          {vis.dustScale > 0.02 && (
            <group scale={[1, vis.dustScale, 1]}>
              {[
                [-1.4, 0.05, 0.4],
                [-0.6, 0.06, -0.5],
                [0.2, 0.05, 0.7],
                [1.1, 0.06, -0.2],
                [1.6, 0.05, 0.5],
                [-1.0, 0.04, -0.7],
              ].map(([px, py, pz], idx) => (
                <mesh key={idx} position={[px, py, pz]}>
                  <dodecahedronGeometry args={[0.075, 0]} />
                  <meshStandardMaterial color="#94A3B8" roughness={0.85} />
                </mesh>
              ))}
              <mesh position={[0, 0.015, 0]}>
                <boxGeometry args={[W, 0.03, D]} />
                <meshStandardMaterial
                  color="#7DD3FC"
                  transparent
                  opacity={0.45 * vis.dustScale}
                />
              </mesh>
            </group>
          )}

          {/* Cleaning Ultra-Pure Water Wave */}
          {vis.washActive && (
            <mesh ref={washRingRef} position={[0, 0.14, 0]}>
              <cylinderGeometry args={[1.9, 2.05, 0.18, 28, 1, true]} />
              <meshStandardMaterial
                color="#38BDF8"
                transparent
                opacity={0.42}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 5. Ion Implantation N+ Source/Drain Wells inside Si + Color Shift on Annealing */}
          {vis.ionWellProgress > 0.02 && (
            <group>
              {[-1.38, 1.38].map((wx, idx) => {
                const h = 0.34 * vis.ionWellProgress;
                const pocketColor = vis.ionModeActive
                  ? `#${new THREE.Color('#78350F')
                      .lerp(new THREE.Color('#A855F7'), vis.ionAnnealProgress)
                      .getHexString()}`
                  : '#A855F7';
                return (
                  <mesh key={idx} position={[wx, -h / 2 + 0.004, 0]}>
                    <boxGeometry args={[1.24, h, D + 0.02]} />
                    <meshStandardMaterial
                      color={pocketColor}
                      emissive={vis.ionAnnealProgress > 0.3 ? '#7E22CE' : '#451A03'}
                      emissiveIntensity={0.22 + vis.annealGlow * 0.75 + vis.ionAnnealProgress * 0.18}
                      roughness={0.4}
                    />
                  </mesh>
                );
              })}

              {/* Detailed Ion Implantation Visualization: Yellow Ion Beam, Rp Peak Depth & Si Crystal Lattice */}
              {vis.ionModeActive && (
                <group>
                  {/* Silicon Crystal Lattice Grid on Front Face (Disordered in unmasked zones -> Re-aligned on Anneal!) */}
                  {[-1.78, -1.52, -1.26, -1.0, -0.35, 0.0, 0.35, 1.0, 1.26, 1.52, 1.78].map(
                    (lx, ci) =>
                      [-0.1, -0.24, -0.38, -0.52].map((ly, ri) => {
                        const inUnmaskedZone = Math.abs(lx) > 0.75 && ly > -0.42;
                        const jitter = inUnmaskedZone ? vis.ionLatticeDisorder : 0;
                        const dx = Math.sin(ci * 3.1 + ri * 2.7) * 0.085 * jitter;
                        const dy = Math.cos(ci * 2.3 + ri * 4.1) * 0.075 * jitter;
                        const atomColor =
                          inUnmaskedZone && jitter > 0.25
                            ? '#FB923C'
                            : inUnmaskedZone && vis.ionAnnealProgress > 0.5
                              ? '#E9D5FF'
                              : '#CBD5E1';
                        return (
                          <mesh
                            key={`${ci}_${ri}`}
                            position={[lx + dx, ly + dy, D / 2 + 0.032]}
                          >
                            <sphereGeometry args={[0.03, 8, 8]} />
                            <meshStandardMaterial
                              color={atomColor}
                              emissive={atomColor}
                              emissiveIntensity={0.35}
                              metalness={0.3}
                              roughness={0.35}
                            />
                          </mesh>
                        );
                      })
                  )}

                  {/* Yellow Accelerated Ion Spheres shooting down ONLY on unmasked left/right regions */}
                  {vis.ionBeamProgress > 0.02 &&
                    [-1.7, -1.4, -1.1, 1.1, 1.4, 1.7].map((ix, idx) => {
                      const travel = (vis.ionBeamProgress * 1.9 + idx * 0.19) % 1;
                      const yPos = THREE.MathUtils.lerp(1.55, -0.22, travel);
                      return (
                        <mesh key={idx} position={[ix, yPos, idx % 2 === 0 ? 0.35 : -0.35]}>
                          <sphereGeometry args={[0.056, 10, 10]} />
                          <meshStandardMaterial
                            color="#FACC15"
                            emissive="#EAB308"
                            emissiveIntensity={0.65}
                          />
                        </mesh>
                      );
                    })}

                  {/* Gaussian Projected Range (Rp) Peak-Depth Yellow Implanted Ions inside Si */}
                  {[-1.65, -1.45, -1.35, -1.22, -1.05, 1.05, 1.22, 1.35, 1.45, 1.65].map(
                    (ix, idx) => {
                      // Most ions concentrated near peak depth y = -0.21 (Rp), fewer above/below
                      const depthLayer = idx % 5 === 0 ? -0.11 : idx % 5 === 4 ? -0.31 : -0.21;
                      const op = Math.max(0.25, 1 - vis.ionAnnealProgress * 0.55);
                      return (
                        <mesh key={idx} position={[ix, depthLayer, D / 2 + 0.045]}>
                          <sphereGeometry args={[0.04, 10, 10]} />
                          <meshStandardMaterial
                            color={vis.ionAnnealProgress > 0.55 ? '#FDE047' : '#FACC15'}
                            transparent
                            opacity={op * vis.ionWellProgress}
                          />
                        </mesh>
                      );
                    }
                  )}

                  {/* Rp Peak Concentration Depth Dashed Line */}
                  {[-1.82, -1.52, -1.22, -0.92, 0.92, 1.22, 1.52, 1.82].map((dx, idx) => (
                    <mesh key={idx} position={[dx, -0.21, D / 2 + 0.048]}>
                      <boxGeometry args={[0.16, 0.018, 0.015]} />
                      <meshStandardMaterial
                        color="#FDE047"
                        emissive="#EAB308"
                        emissiveIntensity={1.0}
                        roughness={0.25}
                      />
                    </mesh>
                  ))}

                  {/* Thermal Annealing Heat Halo */}
                  {vis.annealGlow > 0.05 && (
                    <mesh position={[0, -0.1, 0]}>
                      <boxGeometry args={[W + 0.16, 0.9, D + 0.16]} />
                      <meshStandardMaterial
                        color="#F97316"
                        emissive="#F97316"
                        emissiveIntensity={0.9}
                        roughness={0.3}
                        transparent
                        opacity={0.22 * vis.annealGlow}
                        depthWrite={false}
                      />
                    </mesh>
                  )}

                  {showLabels && (
                    <>
                      <LayerCalloutLabel
                        position={[0, 0.45, 0.7]}
                        label="중앙 마스크 (이온 차단)"
                        color="#22C55E"
                      />
                      <LayerCalloutLabel
                        position={[1.95, -0.21, 0.95]}
                        label="최대 농도 깊이 (Rp)"
                        color="#FDE047"
                      />
                    </>
                  )}
                </group>
              )}

              {showLabels && (
                <LayerCalloutLabel
                  position={[-2.1, -0.14, 0.7]}
                  label={
                    vis.ionModeActive
                      ? vis.ionAnnealProgress > 0.55
                        ? '격자 복구 · N+ 활성화'
                        : vis.ionLatticeDisorder > 0.35
                          ? '이온 박힘 · 격자 흐트러짐'
                          : '노란 이온 빔 주입'
                      : 'N+ 도핑 영역'
                  }
                  color="#A855F7"
                  align="left"
                />
              )}
            </group>
          )}

          {/* 2 & 3. Gate Oxide (SiO₂) + Gate Nitride (Si₃N₄) */}
          {vis.showGateOxide && (
            <mesh position={[0, 0.09, 0]}>
              <boxGeometry args={[gateW, 0.18, D]} />
              <meshStandardMaterial color="#38BDF8" roughness={0.35} metalness={0.1} />
            </mesh>
          )}
          {vis.showGateNitride && (
            <mesh position={[0, 0.28, 0]}>
              <boxGeometry args={[gateW, 0.2, D]} />
              <meshStandardMaterial color="#22C55E" roughness={0.4} metalness={0.12} />
            </mesh>
          )}

          {/* Etchable Left/Right Oxide & Nitride Wings */}
          {vis.oxideWingHeight > 0.01 &&
            [-1.35, 1.35].map((wx, idx) => (
              <mesh key={idx} position={[wx, vis.oxideWingHeight / 2, 0]}>
                <boxGeometry args={[1.5, vis.oxideWingHeight, D]} />
                <meshStandardMaterial color="#38BDF8" roughness={0.35} />
              </mesh>
            ))}
          {vis.nitrideWingHeight > 0.01 &&
            [-1.35, 1.35].map((wx, idx) => (
              <mesh
                key={idx}
                position={[wx, vis.oxideWingHeight + vis.nitrideWingHeight / 2, 0]}
              >
                <boxGeometry args={[1.5, vis.nitrideWingHeight, D]} />
                <meshStandardMaterial color="#22C55E" roughness={0.4} />
              </mesh>
            ))}

          {/* Labels for Oxide & Nitride */}
          {showLabels && vis.showGateOxide && ildWingHeight <= 0.02 && (
            <LayerCalloutLabel
              position={[2.1, 0.1, 0.6]}
              label="산화막 (SiO₂)"
              color="#38BDF8"
            />
          )}
          {showLabels && vis.showGateNitride && !nitrideCapVisible && (
            <LayerCalloutLabel
              position={[0.62, 0.3, 0.9]}
              label="질화막 (Si₃N₄)"
              color="#22C55E"
            />
          )}

          {/* 2. Photoresist (Orange PR — turns pale where exposed by UV!) */}
          {(vis.prCenterOpacity > 0.02 || vis.prWingOpacity > 0.02) && (
            <group scale={[vis.prScaleXZ, 1, vis.prScaleXZ]}>
              {/* Center Unexposed PR (vivid orange) */}
              {vis.prCenterOpacity > 0.02 && (
                <mesh
                  position={[
                    0,
                    (vis.showGateNitride ? 0.38 : 0.18) + vis.prCenterHeight / 2,
                    0,
                  ]}
                >
                  <boxGeometry args={[gateW, vis.prCenterHeight, D]} />
                  <meshStandardMaterial
                    color="#F97316"
                    transparent={vis.prCenterOpacity < 0.93}
                    opacity={vis.prCenterOpacity}
                    roughness={0.35}
                  />
                </mesh>
              )}

              {/* Left/Right PR wings (fade to pale peach on UV exposure, dissolve on develop) */}
              {vis.prWingOpacity > 0.02 &&
                [-1.35, 1.35].map((wx, idx) => (
                  <mesh
                    key={idx}
                    position={[
                      wx,
                      (vis.showGateNitride ? 0.38 : 0.18) + vis.prCenterHeight / 2,
                      0,
                    ]}
                  >
                    <boxGeometry args={[1.5, vis.prCenterHeight, D]} />
                    <meshStandardMaterial
                      color={exposedPrColor}
                      transparent={vis.prWingOpacity < 0.93}
                      opacity={vis.prWingOpacity}
                      roughness={0.35}
                    />
                  </mesh>
                ))}

              {showLabels && vis.prCenterOpacity > 0.2 && (
                <LayerCalloutLabel
                  position={[-0.65, 0.34, 0.85]}
                  label="감광액 (PR)"
                  color="#F97316"
                  align="left"
                />
              )}
            </group>
          )}

          {/* Developer Liquid Sheet during Develop step */}
          {vis.developFluidActive && (
            <mesh position={[0, 0.36, 0]}>
              <boxGeometry args={[W + 0.12, 0.34, D + 0.12]} />
              <meshStandardMaterial
                color="#38BDF8"
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* Photolithography Mask & Purple UV Rays */}
          {vis.showUvMaskAndBeams && (
            <group>
              <mesh position={[0, 1.36, 0]}>
                <boxGeometry args={[gateW + 0.15, 0.08, D + 0.2]} />
                <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.2} />
              </mesh>
              <mesh position={[0, 1.36, 0]}>
                <boxGeometry args={[W + 0.3, 0.04, D + 0.2]} />
                <meshStandardMaterial color="#BAE6FD" transparent opacity={0.24} />
              </mesh>
              {[-1.35, 1.35].map((bx, idx) => (
                <mesh key={idx} position={[bx, 0.88, 0]}>
                  <boxGeometry args={[1.4, 0.92, D - 0.1]} />
                  <meshStandardMaterial
                    color="#A855F7"
                    emissive="#9333EA"
                    emissiveIntensity={1.25}
                    toneMapped={false}
                    roughness={0.2}
                    transparent
                    opacity={0.36 * vis.uvBeamIntensity}
                    depthWrite={false}
                  />
                </mesh>
              ))}
            </group>
          )}

          {/* Etching Plasma Ion Light Streaks / Ashing O₂ Glow */}
          {vis.plasmaEtchActive && (
            <group>
              {[-1.75, -1.35, -0.95, 0.95, 1.35, 1.75].map((ix, idx) => (
                <mesh key={idx} position={[ix, 0.82, 0]}>
                  <cylinderGeometry args={[0.032, 0.032, 1.4, 10]} />
                  <meshStandardMaterial
                    color="#A855F7"
                    emissive="#A855F7"
                    emissiveIntensity={1.4}
                    toneMapped={false}
                    roughness={0.2}
                    transparent
                    opacity={0.82}
                    depthWrite={false}
                  />
                </mesh>
              ))}
            </group>
          )}
          {vis.plasmaAshActive && (
            <mesh position={[0, 0.45, 0]}>
              <boxGeometry args={[1.48, 0.55, D - 0.1]} />
              <meshStandardMaterial
                color="#F43F5E"
                emissive="#F43F5E"
                emissiveIntensity={1.15}
                roughness={0.25}
                transparent
                opacity={0.35}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* PVD Sputtering Target, Argon Ions, & Flying Target Atoms */}
          {vis.pvdActive && (
            <group>
              {/* Upper Sputter Target */}
              <mesh position={[0, 1.72, 0]}>
                <boxGeometry args={[3.4, 0.16, 1.8]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} />
              </mesh>
              {/* Argon Ions striking Target */}
              {vis.pvdIonProgress > 0.05 &&
                [-1.1, -0.4, 0.4, 1.1].map((ix, idx) => {
                  const yPos = THREE.MathUtils.lerp(
                    1.25,
                    1.64,
                    (vis.pvdIonProgress * 1.8 + idx * 0.25) % 1
                  );
                  return (
                    <mesh key={idx} position={[ix, yPos, 0.2]}>
                      <sphereGeometry args={[0.055, 10, 10]} />
                      <meshStandardMaterial
                        color="#C084FC"
                        emissive="#A855F7"
                        emissiveIntensity={1.25}
                        toneMapped={false}
                        roughness={0.2}
                      />
                    </mesh>
                  );
                })}
              {/* Sputtered Target Atoms flying down to Wafer */}
              {vis.pvdFlyProgress > 0.02 &&
                vis.pvdFlyProgress < 0.98 &&
                [-1.4, -0.7, 0.0, 0.7, 1.4].map((ax, idx) => {
                  const travel = (vis.pvdFlyProgress * 2.1 + idx * 0.2) % 1;
                  const yPos = THREE.MathUtils.lerp(1.6, 0.35, travel);
                  return (
                    <mesh key={idx} position={[ax, yPos, idx % 2 === 0 ? 0.3 : -0.3]}>
                      <sphereGeometry args={[0.05, 10, 10]} />
                      <meshStandardMaterial color="#38BDF8" />
                    </mesh>
                  );
                })}
            </group>
          )}

          {/* CVD Reactant Gas Molecules & Rising Byproduct Gas */}
          {vis.cvdActive && (
            <group>
              {/* Incoming Reactant Gas */}
              {[-1.5, -0.6, 0.0, 0.6, 1.5].map((gx, idx) => {
                const t = (vis.cvdGasProgress * 1.8 + idx * 0.21) % 1;
                const yPos = THREE.MathUtils.lerp(1.55, 0.45, t);
                return (
                  <mesh key={idx} position={[gx, yPos, 0.25]}>
                    <sphereGeometry args={[0.055, 10, 10]} />
                    <meshStandardMaterial color="#60A5FA" />
                  </mesh>
                );
              })}
              {/* Escaping Byproduct Gas moving UP */}
              {vis.cvdByproductProgress > 0.02 &&
                [-1.1, -0.25, 0.35, 1.2].map((bx, idx) => {
                  const t = (vis.cvdByproductProgress * 1.9 + idx * 0.24) % 1;
                  const yPos = THREE.MathUtils.lerp(0.5, 1.75, t);
                  return (
                    <mesh key={idx} position={[bx, yPos, -0.3]}>
                      <sphereGeometry args={[0.048, 10, 10]} />
                      <meshStandardMaterial
                        color="#A3E635"
                        transparent
                        opacity={1 - t * 0.85}
                      />
                    </mesh>
                  );
                })}
            </group>
          )}

          {/* 4 & 6. Conformal Oxide (SiO₂) / CMP Planarized ILD */}
          {ildWingHeight > 0.01 && (
            <group>
              {[-1.43, 1.43].map((wx, idx) => (
                <mesh key={idx} position={[wx, ildWingHeight / 2, 0]}>
                  <boxGeometry args={[1.34, ildWingHeight, D]} />
                  <meshStandardMaterial
                    color="#38BDF8"
                    transparent
                    opacity={0.62}
                    roughness={0.28}
                  />
                </mesh>
              ))}
              <mesh position={[0, (0.38 + ildCenterTop) / 2, 0]}>
                <boxGeometry
                  args={[gateW, Math.max(0.06, ildCenterTop - 0.38), D]}
                />
                <meshStandardMaterial
                  color="#38BDF8"
                  transparent
                  opacity={0.62}
                  roughness={0.28}
                />
              </mesh>
              {[-0.68, 0.68].map((sx, idx) => (
                <mesh key={idx} position={[sx, ildCenterTop / 2, 0]}>
                  <boxGeometry args={[0.16, ildCenterTop, D]} />
                  <meshStandardMaterial
                    color="#38BDF8"
                    transparent
                    opacity={0.62}
                    roughness={0.28}
                  />
                </mesh>
              ))}

              {showLabels && (
                <LayerCalloutLabel
                  position={[2.1, Math.max(0.16, ildWingHeight * 0.65), 0.7]}
                  label={vis.cmpFlatness > 0.7 ? '평탄화 산화막 (SiO₂)' : '산화막 (SiO₂)'}
                  color="#38BDF8"
                />
              )}
            </group>
          )}

          {/* Conformal Green Nitride (Si₃N₄) Protective Cap */}
          {nitrideCapVisible && (
            <group>
              {[-1.42, 1.42].map((wx, idx) => (
                <mesh
                  key={idx}
                  position={[wx, 0.22 + 0.06 * vis.conformalNitrideProgress, 0]}
                >
                  <boxGeometry
                    args={[1.36, 0.12 * vis.conformalNitrideProgress, D]}
                  />
                  <meshStandardMaterial
                    color="#22C55E"
                    transparent
                    opacity={0.85 * nitrideCapOpacity}
                    roughness={0.35}
                  />
                </mesh>
              ))}
              <mesh position={[0, ildCenterTop + 0.06 * vis.conformalNitrideProgress, 0]}>
                <boxGeometry
                  args={[gateW + 0.5, 0.12 * vis.conformalNitrideProgress, D]}
                />
                <meshStandardMaterial
                  color="#22C55E"
                  transparent
                  opacity={0.85 * nitrideCapOpacity}
                  roughness={0.35}
                />
              </mesh>
              {showLabels && (
                <LayerCalloutLabel
                  position={[-2.1, 0.34, 0.55]}
                  label="질화막 (Si₃N₄)"
                  color="#22C55E"
                  align="left"
                />
              )}
            </group>
          )}

          {/* 6. CMP Spinning Polish Pad & Slurry Droplets */}
          {vis.cmpSlurryActive && (
            <group>
              {/* Translucent Aqua Chemical Slurry Layer across Top Peaks */}
              <mesh position={[0, ildCenterTop + 0.03, 0]}>
                <boxGeometry args={[W - 0.1, 0.045, D]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  transparent
                  opacity={0.42}
                  roughness={0.2}
                />
              </mesh>
              {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((sx, idx) => (
                <mesh key={idx} position={[sx, ildCenterTop + 0.06, idx % 2 === 0 ? 0.45 : -0.45]}>
                  <sphereGeometry args={[0.045, 8, 8]} />
                  <meshStandardMaterial
                    color="#BAE6FD"
                    emissive="#7DD3FC"
                    emissiveIntensity={0.45}
                    roughness={0.2}
                  />
                </mesh>
              ))}
            </group>
          )}
          {vis.cmpPadActive && (
            <group ref={cmpPadRef} position={[0, ildCenterTop + 0.15, 0]}>
              <mesh>
                <cylinderGeometry args={[2.05, 2.05, 0.14, 32]} />
                <meshStandardMaterial color="#0EA5E9" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.35, 0.35, 0.25, 16]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
              </mesh>
            </group>
          )}

          {/* 7. Metallization: Copper Vias & Top Copper Metal Lines */}
          {(vis.viaCutProgress > 0.02 || vis.cuFillProgress > 0.02) && (
            <group>
              {[-1.35, 1.35].map((vx, idx) => {
                const hFull = 0.7;
                const cutH = hFull * vis.viaCutProgress;
                const fillH = hFull * vis.cuFillProgress;
                return (
                  <group key={idx}>
                    {vis.viaCutProgress > 0.02 && vis.cuFillProgress < 0.98 && (
                      <mesh position={[vx, hFull - cutH / 2, 0]}>
                        <boxGeometry args={[0.26, cutH, D + 0.025]} />
                        <meshStandardMaterial color="#0F172A" roughness={0.9} />
                      </mesh>
                    )}
                    {vis.cuFillProgress > 0.02 && (
                      <mesh position={[vx, fillH / 2, 0]}>
                        <boxGeometry args={[0.25, fillH, D + 0.03]} />
                        <meshStandardMaterial
                          color="#D97706"
                          metalness={0.82}
                          roughness={0.24}
                        />
                      </mesh>
                    )}
                  </group>
                );
              })}

              {vis.cuFillProgress > 0.02 && (
                <mesh position={[0, 0.38 + (0.32 * vis.cuFillProgress) / 2, 0]}>
                  <boxGeometry args={[0.25, 0.32 * vis.cuFillProgress, D + 0.03]} />
                  <meshStandardMaterial
                    color="#D97706"
                    metalness={0.82}
                    roughness={0.24}
                  />
                </mesh>
              )}

              {vis.cuLinesProgress > 0.02 &&
                [-1.35, 0, 1.35].map((tx, idx) => {
                  const lh = 0.22 * vis.cuLinesProgress;
                  return (
                    <mesh key={idx} position={[tx, 0.69 + lh / 2, 0]}>
                      <boxGeometry args={[0.92, lh, D]} />
                      <meshStandardMaterial
                        color="#EA580C"
                        metalness={0.82}
                        roughness={0.22}
                      />
                    </mesh>
                  );
                })}

              {showLabels && vis.cuFillProgress > 0.35 && (
                <LayerCalloutLabel
                  position={[1.82, 0.8, 0.8]}
                  label="금속 배선 (Cu)"
                  color="#EA580C"
                />
              )}
            </group>
          )}

          {/* 8. Metrology CD-SEM Scan Laser */}
          {vis.metrologyScanActive && (
            <group position={[vis.metrologyScanX, 0, 0]}>
              <mesh position={[0, 1.5, 0]}>
                <boxGeometry args={[0.28, 0.14, 0.28]} />
                <meshStandardMaterial color="#0284C7" metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[0, 1.05, 0]}>
                <cylinderGeometry args={[0.025, 0.06, 0.9, 12]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#38BDF8"
                  emissiveIntensity={1.45}
                  toneMapped={false}
                  roughness={0.18}
                  transparent
                  opacity={0.85}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 0.93, 0]}>
                <boxGeometry args={[0.12, 0.02, D + 0.04]} />
                <meshStandardMaterial
                  color="#7DD3FC"
                  emissive="#38BDF8"
                  emissiveIntensity={1.45}
                  toneMapped={false}
                  roughness={0.18}
                />
              </mesh>
            </group>
          )}

          {/* 9. EDS Probe Needles */}
          {vis.edsProbeProgress > 0.02 && (
            <group>
              {[-1.35, 0, 1.35].map((px, idx) => {
                const tipY = THREE.MathUtils.lerp(1.65, 0.93, vis.edsProbeProgress);
                return (
                  <group key={idx} position={[px, tipY, 0]}>
                    <mesh position={[0, 0.26, 0]}>
                      <cylinderGeometry args={[0.06, 0.018, 0.52, 12]} />
                      <meshStandardMaterial
                        color={vis.edsPassGlow ? '#10B981' : '#FACC15'}
                        metalness={0.85}
                        roughness={0.2}
                      />
                    </mesh>
                    {vis.edsPassGlow && (
                      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <ringGeometry args={[0.1, 0.2, 20]} />
                        <meshStandardMaterial
                          color="#34D399"
                          emissive="#10B981"
                          emissiveIntensity={1.25}
                          toneMapped={false}
                          roughness={0.2}
                          side={THREE.DoubleSide}
                        />
                      </mesh>
                    )}
                  </group>
                );
              })}
            </group>
          )}

          {/* 10. Packaging Wire Bonds & Translucent EMC Mold */}
          {vis.showWireBonds && (
            <group scale={[1, Math.max(0.1, vis.wireBondProgress), 1]}>
              <mesh geometry={leftWireGeo}>
                <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh geometry={rightWireGeo}>
                <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} />
              </mesh>
            </group>
          )}
          {vis.showEmcMold && (
            <group>
              <mesh position={[0, 0.34, 0]}>
                <boxGeometry args={[5.06, 2.22, 3.06]} />
                <meshStandardMaterial
                  color="#1E293B"
                  transparent
                  opacity={vis.emcOpacity}
                  roughness={0.3}
                  depthWrite={false}
                />
              </mesh>
              {showLabels && (
                <LayerCalloutLabel
                  position={[-2.52, 1.15, 0.9]}
                  label="에폭시 몰딩 (EMC)"
                  color="#94A3B8"
                  align="left"
                />
              )}
            </group>
          )}
        </group>
      )}
    </>
  );
};

export const WaferCrossSection3D: React.FC<WaferCrossSection3DProps> = ({
  baseState,
  visualPhase = null,
  phaseProgress = 1,
  showLabels = true,
  gateVoltageOn = false,
  className = 'w-full h-full',
}) => {
  return (
    <div className={className}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [4.5, 3.0, 5.2], fov: 39, near: 0.1, far: 40 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <WaferBlockScene
          baseState={baseState}
          visualPhase={visualPhase}
          phaseProgress={phaseProgress}
          showLabels={showLabels}
          gateVoltageOn={gateVoltageOn}
        />
        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={3.8}
          maxDistance={10.5}
          maxPolarAngle={Math.PI * 0.54}
          minPolarAngle={0.22}
          target={[0, 0.1, 0]}
        />
      </Canvas>
    </div>
  );
};
