import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Lock,
  Monitor,
  Shield,
  SlidersHorizontal,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CHARACTER_OPTIONS,
  CharacterProfile,
  GowningItemId,
} from '../../data/processSteps';
import {
  CHAMPIONS,
  ChampionDefinition,
  ChampionId,
  DEFAULT_CHAMPION_ID,
  getChampionById,
} from '../../data/champions';
import { CuteCharacter } from '../three/CuteCharacter';
import {
  cancelChampionSpeech,
  getChampionVoiceConfig,
  pregenerateChampionVoices,
  speakChampionLine,
  subscribeVoiceOverrides,
} from '../../utils/championVoice';
import {
  playChampionLockInSound,
  playChampionSelectClick,
} from '../../utils/soundEffects';
import {
  getGraphicsQualityConfig,
  GRAPHICS_QUALITY_PRESETS,
  GraphicsQuality,
} from '../../utils/graphicsSettings';

interface CharacterCreatorProps {
  profile: CharacterProfile;
  isSoftwareGl: boolean;
  graphicsQuality?: GraphicsQuality;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenVoiceSettings: () => void;
  onOpenGraphicsSettings?: () => void;
  onChange: (next: CharacterProfile) => void;
  onStart: () => void;
}

const CreatorEnvironment: React.FC<{ envMapIntensity: number }> = ({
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

const PREVIEW_CLEANROOM_SUIT: GowningItemId[] = [
  'slippers',
  'hairnet',
  'mask',
  'hood',
  'smock',
  'boots',
  'gloves',
];

/**
 * Custom crisp SVG champion portraits for the 6 circular MOBA select buttons.
 */
const ChampionPortraitSvg: React.FC<{ id: ChampionId }> = ({ id }) => {
  switch (id) {
    case 'lumen':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <radialGradient id="bg-lumen" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="32" fill="url(#bg-lumen)" />
          {/* Bow of Light arc behind */}
          <path
            d="M 14 14 Q 54 32 14 50"
            fill="none"
            stroke="#C084FC"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Cleanroom Hood & Face */}
          <circle cx="32" cy="33" r="15" fill="#F5F3FF" stroke="#8B5CF6" strokeWidth="2.5" />
          {/* Glowing Goggles */}
          <circle cx="26" cy="32" r="5" fill="#38BDF8" stroke="#1E1B4B" strokeWidth="2" />
          <circle cx="38" cy="32" r="5" fill="#38BDF8" stroke="#1E1B4B" strokeWidth="2" />
          <rect x="30" y="30.5" width="4" height="3" fill="#F59E0B" />
          {/* Mask */}
          <rect x="24" y="39" width="16" height="8" rx="3" fill="#DDD6FE" />
        </svg>
      );
    case 'argon':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <radialGradient id="bg-argon" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#581C87" />
              <stop offset="100%" stopColor="#090D1F" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="32" fill="url(#bg-argon)" />
          {/* Crossed Plasma Blades */}
          <line x1="12" y1="50" x2="26" y2="20" stroke="#E879F9" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="52" y1="50" x2="38" y2="20" stroke="#E879F9" strokeWidth="3.5" strokeLinecap="round" />
          {/* Dark Assassin Hood */}
          <circle cx="32" cy="33" r="15" fill="#1E293B" stroke="#A855F7" strokeWidth="2.5" />
          <circle cx="26.5" cy="31" r="2.6" fill="#E879F9" />
          <circle cx="37.5" cy="31" r="2.6" fill="#E879F9" />
          <rect x="23" y="37" width="18" height="9" rx="3" fill="#0F172A" stroke="#9333EA" strokeWidth="1" />
        </svg>
      );
    case 'sputty':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <radialGradient id="bg-sputty" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#082F49" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="32" fill="url(#bg-sputty)" />
          {/* Orbit Ring + Atoms */}
          <ellipse cx="32" cy="33" rx="24" ry="10" fill="none" stroke="#BAE6FD" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="11" cy="31" r="3.5" fill="#FBBF24" />
          <circle cx="53" cy="35" r="3.5" fill="#E2E8F0" />
          {/* Sky-blue Suit Hood */}
          <circle cx="32" cy="33" r="15" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" />
          <circle cx="26.5" cy="31" r="2.6" fill="#0F172A" />
          <circle cx="37.5" cy="31" r="2.6" fill="#0F172A" />
          <rect x="24" y="38" width="16" height="8" rx="3" fill="#BAE6FD" />
        </svg>
      );
    case 'ground':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <radialGradient id="bg-ground" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#1C1917" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="32" fill="url(#bg-ground)" />
          {/* Copper Grounding Shield */}
          <path
            d="M 14 20 L 50 20 L 47 42 L 32 54 L 17 42 Z"
            fill="#92400E"
            stroke="#F59E0B"
            strokeWidth="2.2"
          />
          <circle cx="32" cy="32" r="13" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <circle cx="27" cy="30" r="2.4" fill="#1E293B" />
          <circle cx="37" cy="30" r="2.4" fill="#1E293B" />
          {/* Lightning Ground Icon */}
          <path d="M 32 37 L 32 43 M 26 43 L 38 43 M 28.5 46 L 35.5 46" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dopan':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <radialGradient id="bg-dopan" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#2A1205" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="32" fill="url(#bg-dopan)" />
          {/* Ion Staff & Orb */}
          <line x1="49" y1="16" x2="46" y2="54" stroke="#F59E0B" strokeWidth="3" />
          <circle cx="49" cy="16" r="5.5" fill="#FB923C" stroke="#C084FC" strokeWidth="2" />
          {/* Orange Suit Hood */}
          <circle cx="29" cy="34" r="15" fill="#FFEDD5" stroke="#F97316" strokeWidth="2.5" />
          <circle cx="24" cy="32" r="2.5" fill="#1E293B" />
          <circle cx="34" cy="32" r="2.5" fill="#1E293B" />
          <rect x="21" y="38" width="16" height="8" rx="3" fill="#FED7AA" />
        </svg>
      );
    case 'hepa':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <radialGradient id="bg-hepa" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#0891B2" />
              <stop offset="100%" stopColor="#082032" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="32" fill="url(#bg-hepa)" />
          {/* Wind Swirls */}
          <path d="M 10 28 Q 32 14 54 28" fill="none" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 12 44 Q 32 54 52 42" fill="none" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
          {/* Ethereal White Filter Spirit */}
          <circle cx="32" cy="33" r="15" fill="#ECFEFF" fillOpacity="0.88" stroke="#67E8F9" strokeWidth="2.5" />
          <circle cx="26.5" cy="31" r="2.8" fill="#06B6D4" />
          <circle cx="37.5" cy="31" r="2.8" fill="#06B6D4" />
          <rect x="24" y="38" width="16" height="7" rx="3" fill="#CFFAFE" />
        </svg>
      );
  }
};

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  profile,
  isSoftwareGl,
  graphicsQuality = 'high',
  isMuted,
  onToggleMute,
  onOpenVoiceSettings,
  onOpenGraphicsSettings,
  onChange,
  onStart,
}) => {
  const selectedChampionId = profile.championId ?? DEFAULT_CHAMPION_ID;
  const selectedChampion: ChampionDefinition = useMemo(
    () => getChampionById(selectedChampionId),
    [selectedChampionId]
  );

  const [isLockingIn, setIsLockingIn] = useState(false);
  const [subtitleText, setSubtitleText] = useState<string>(selectedChampion.selectLine);
  const [, setVoiceTick] = useState(0);

  const hasLockedRef = useRef(false);
  const lockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeVoiceOverrides(() => setVoiceTick((t) => t + 1));
  }, []);

  const resolvedVoice = getChampionVoiceConfig(selectedChampion);

  // Ensure default championId is populated on profile
  useEffect(() => {
    if (!profile.championId) {
      onChange({ ...profile, championId: DEFAULT_CHAMPION_ID });
    }
  }, [onChange, profile]);

  // Cleanup speech and lock timeout on unmount
  useEffect(() => {
    return () => {
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
      cancelChampionSpeech();
    };
  }, []);

  const triggerLockIn = useCallback(() => {
    if (hasLockedRef.current) return;
    hasLockedRef.current = true;
    setIsLockingIn(true);
    playChampionLockInSound();
    cancelChampionSpeech();
    pregenerateChampionVoices(selectedChampion);

    lockTimerRef.current = window.setTimeout(() => {
      onStart();
    }, 380);
  }, [onStart, selectedChampion]);

  const handleSelectChampion = (champ: ChampionDefinition) => {
    if (isLockingIn) return;
    playChampionSelectClick();
    onChange({ ...profile, championId: champ.id });
    setSubtitleText(champ.selectLine);
    pregenerateChampionVoices(champ);
    speakChampionLine(champ.selectLine, champ, isMuted, undefined, {
      situation: 'select',
    });
  };

  const handleReplayLine = () => {
    if (isMuted) {
      onToggleMute();
    }
    setSubtitleText(selectedChampion.selectLine);
    speakChampionLine(selectedChampion.selectLine, selectedChampion, false, undefined, {
      forceRetry: true,
      situation: 'select',
    });
  };

  // Stop active voice immediately when muted
  useEffect(() => {
    if (isMuted) {
      cancelChampionSpeech();
    }
  }, [isMuted]);

  const qualityConfig = useMemo(
    () => getGraphicsQualityConfig(graphicsQuality, isSoftwareGl),
    [graphicsQuality, isSoftwareGl]
  );

  return (
    <div className="relative w-full h-full overflow-y-auto overflow-x-hidden bg-[#071024] text-slate-100 flex flex-col justify-between select-none">
      {/* Subtle MOBA Arena Atmospheric Radial Backdrop */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(30, 58, 138, 0.42) 0%, rgba(10, 17, 40, 0.94) 62%, #050B18 100%)',
        }}
        aria-hidden="true"
      />

      {/* Screen Flash on Lock In */}
      {isLockingIn && (
        <div
          className="pointer-events-none fixed inset-0 z-50 bg-amber-100/90 transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* ==================== TOP BAR: TITLE, VOICE SETTINGS, MUTE ==================== */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 pt-3 pb-2 flex items-center justify-between gap-3 border-b border-amber-500/35">
        <div className="min-w-0">
          <div className="text-[11px] font-bold tracking-wider uppercase text-amber-400">
            CLEANROOM FAB ARENA · CHAMPION SELECT
          </div>
          <h1 className="text-base sm:text-xl font-extrabold text-white truncate">
            반도체 팹 실습 — 챔피언 선택
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenGraphicsSettings && (
            <button
              type="button"
              onClick={onOpenGraphicsSettings}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-400/60 bg-[#0D1C3F] hover:bg-emerald-500/15 text-emerald-200 text-xs font-bold transition-colors"
              title="그래픽 품질 설정 (낮음 / 보통 / 높음)"
            >
              <Monitor className="w-4 h-4 text-emerald-300" />
              <span>그래픽 · {GRAPHICS_QUALITY_PRESETS[graphicsQuality].labelKo}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenVoiceSettings}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky-400/60 bg-[#0D1C3F] hover:bg-sky-500/15 text-sky-200 text-xs font-bold transition-colors"
            title="챔피언별 목소리 설정"
          >
            <SlidersHorizontal className="w-4 h-4 text-sky-300" />
            <span>목소리 설정</span>
          </button>

          {/* Top-Right Mute Button */}
          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors shrink-0 ${
              isMuted
                ? 'bg-slate-900/90 border-slate-600 text-slate-300 hover:border-amber-400/60'
                : 'bg-[#0D1C3F] border-amber-400/75 text-amber-200 hover:bg-amber-500/15'
            }`}
            title={isMuted ? '음성 켜기' : '음성 음소거'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
            <span>{isMuted ? '음소거' : '음성 ON'}</span>
          </button>
        </div>
      </header>

      {/* ==================== CENTER STAGE: 3D ROTATING CHAMPION + INFO & SUMMONER NAME ==================== */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 py-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Left/Center 3D Rotating Champion Pedestal */}
        <div className="lg:col-span-7 relative h-[300px] sm:h-[360px] lg:h-[400px] rounded-2xl border-2 border-amber-500/65 bg-gradient-to-b from-[#0C1938] via-[#09132B] to-[#050B18] shadow-[0_0_40px_rgba(212,175,55,0.12)] overflow-hidden">
          {/* Decorative Gold Corner Accents */}
          <div className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-400" />
          <div className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-400" />
          <div className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-400" />
          <div className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-400" />

          {/* Champion Badge Overlay Top-Left */}
          <div className="pointer-events-none absolute top-3.5 left-4 z-10">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              {selectedChampion.roleKo}
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-baseline gap-2">
              <span>{selectedChampion.nameKo}</span>
              <span className="text-sm font-bold text-slate-400">
                {selectedChampion.nameEn}
              </span>
            </div>
          </div>

          {/* Preview Voice Button & Active Voice Badge Top-Right */}
          <div className="absolute top-3.5 right-4 z-10 flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={handleReplayLine}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1E44]/90 hover:bg-amber-500/20 border border-amber-400/60 text-xs font-bold text-amber-200 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>목소리 미리 듣기</span>
            </button>
            <span className="pointer-events-none px-2 py-0.5 rounded bg-slate-950/75 border border-slate-700/70 text-[10px] font-semibold text-slate-300">
              {resolvedVoice.voiceName} · {selectedChampion.gender === 'female' ? '여성' : '남성'}
            </span>
          </div>

          <Canvas
            shadows={qualityConfig.shadows ? 'soft' : false}
            dpr={qualityConfig.dpr}
            camera={{ position: [0, 1.32, 3.05], fov: 37 }}
            gl={{
              antialias: !isSoftwareGl,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
            }}
          >
            <CreatorEnvironment envMapIntensity={qualityConfig.envMapIntensity} />
            <hemisphereLight args={['#E0F2FE', '#0F172A', 0.68]} />
            <directionalLight
              position={[2.5, 4.2, 3.2]}
              intensity={1.25}
              color="#FFFDF7"
              castShadow={qualityConfig.shadows}
            />
            <directionalLight
              position={[-3, 2, -2.5]}
              intensity={0.8}
              color={selectedChampion.colors.primary}
            />
            <pointLight
              position={[0, 0.4, 1.4]}
              intensity={0.8}
              color={selectedChampion.colors.glow}
              distance={5}
            />

            {/* Glowing Navy & Gold Cleanroom MOBA Pedestal */}
            <group position={[0, -0.78, 0]}>
              <mesh receiveShadow>
                <cylinderGeometry args={[0.92, 1.06, 0.14, 36]} />
                <meshPhysicalMaterial
                  color="#0F172A"
                  metalness={0.62}
                  roughness={0.26}
                  clearcoat={0.5}
                />
              </mesh>
              <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.74, 0.88, 36]} />
                <meshStandardMaterial
                  color="#F59E0B"
                  emissive="#F59E0B"
                  emissiveIntensity={1.15}
                  roughness={0.25}
                  metalness={0.3}
                />
              </mesh>
              <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.45, 0.52, 36]} />
                <meshStandardMaterial
                  color={selectedChampion.colors.glow}
                  emissive={selectedChampion.colors.glow}
                  emissiveIntensity={1.25}
                  roughness={0.25}
                  metalness={0.2}
                />
              </mesh>
            </group>

            <group position={[0, -0.7, 0]}>
              <CuteCharacter
                profile={{
                  ...profile,
                  championId: selectedChampion.id,
                }}
                wornItems={PREVIEW_CLEANROOM_SUIT}
                isIdleBob={true}
                previewSpin={true}
              />
            </group>
          </Canvas>
        </div>

        {/* Right Info Panel: Champion Role, Ability, Summoner Name, Lock In */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Champion Role & Passive Card */}
          <div className="p-4 rounded-2xl bg-[#0B1736]/95 border-2 border-amber-500/60 shadow-lg space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-amber-300">
                  {selectedChampion.titleKo}
                </div>
                <div className="text-lg font-extrabold text-white mt-0.5">
                  {selectedChampion.nameKo} · {selectedChampion.roleKo}
                </div>
              </div>
              <span
                className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border shrink-0"
                style={{
                  backgroundColor: `${selectedChampion.colors.primary}22`,
                  borderColor: `${selectedChampion.colors.primary}88`,
                  color: '#FDE68A',
                }}
              >
                {selectedChampion.abilityBadgeKo}
              </span>
            </div>

            <div className="text-xs text-slate-300">
              <strong className="text-amber-200">외형:</strong>{' '}
              {selectedChampion.appearanceSummary}
            </div>

            {/* Champion Ability Box */}
            <div className="p-3 rounded-xl bg-[#071024] border border-amber-400/40 space-y-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{selectedChampion.abilityNameKo}</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {selectedChampion.abilityDescKo}
                </p>
              </div>
              <div className="pt-1.5 border-t border-amber-500/25 space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-sky-300">
                  <span>고유 스킬 (Q): {selectedChampion.skill.nameKo}</span>
                  <span className="font-mono-nums text-[10px] px-1.5 py-0.5 rounded bg-sky-950 border border-sky-500/40 text-sky-200">
                    쿨타임 {selectedChampion.skill.cooldownSeconds}s
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedChampion.skill.descriptionKo}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-sky-300 font-semibold">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>특화 공정: {selectedChampion.specialtyKo}</span>
            </div>
          </div>

          {/* Summoner Name Input + Compact Skin/Hair Accent */}
          <div className="p-4 rounded-2xl bg-[#0B1736]/95 border border-amber-500/45 space-y-3">
            <div>
              <label
                htmlFor="summoner-name-input"
                className="flex items-center gap-1.5 text-xs font-bold text-amber-200 mb-1.5"
              >
                <User className="w-3.5 h-3.5 text-amber-400" />
                <span>소환사 이름 (실습생 닉네임)</span>
              </label>
              <input
                id="summoner-name-input"
                type="text"
                maxLength={14}
                value={profile.name}
                onChange={(e) => onChange({ ...profile, name: e.target.value })}
                placeholder="소환사 이름을 입력하세요 (미입력 시 신입 엔지니어)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#071024] border border-amber-500/50 text-sm font-bold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Optional Skin Tone quick selector (keeps character customization accessible) */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] font-semibold text-slate-400">
                피부톤 커스텀
              </span>
              <div className="flex items-center gap-2">
                {CHARACTER_OPTIONS.skinTones.map((tone) => {
                  const active = profile.skinToneId === tone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => onChange({ ...profile, skinToneId: tone.id })}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        active
                          ? 'border-amber-400 scale-110'
                          : 'border-slate-600 hover:border-slate-400'
                      }`}
                      style={{ backgroundColor: tone.color }}
                      title={tone.label}
                      aria-label={tone.label}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Lock In CTA */}
          <button
            type="button"
            disabled={isLockingIn}
            onClick={triggerLockIn}
            className="w-full py-3.5 px-6 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-500 hover:from-amber-400 hover:to-yellow-400 active:scale-[0.99] text-slate-950 font-black text-base tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.45)] flex items-center justify-center gap-2 transition-all"
          >
            <Lock className="w-5 h-5" />
            <span>확정 (Lock In)</span>
          </button>
        </div>
      </main>

      {/* ==================== BOTTOM DOCK: 6 CIRCULAR PORTRAITS + VOICE SUBTITLE ==================== */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 pb-8 sm:pb-6 pt-1 space-y-2.5">
        {/* Voice Subtitle Banner */}
        <div className="max-w-2xl mx-auto px-4 py-2 rounded-xl bg-[#050B18]/90 border border-amber-500/45 text-center shadow-md">
          <span className="text-xs font-extrabold text-amber-300 mr-2">
            [{selectedChampion.nameKo}]
          </span>
          <span className="text-xs sm:text-sm font-semibold text-white">
            &ldquo;{subtitleText}&rdquo;
          </span>
        </div>

        {/* 6 Circular Portrait Buttons */}
        <div className="flex items-center justify-center gap-2.5 sm:gap-4 flex-wrap">
          {CHAMPIONS.map((champ) => {
            const active = champ.id === selectedChampion.id;
            return (
              <button
                key={champ.id}
                type="button"
                onClick={() => handleSelectChampion(champ)}
                className="group flex flex-col items-center gap-1 focus:outline-none"
              >
                <div
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 transition-all ${
                    active
                      ? 'ring-4 ring-amber-400 scale-110 shadow-[0_0_18px_rgba(245,158,11,0.65)] bg-amber-400'
                      : 'ring-2 ring-amber-500/35 hover:ring-amber-300/80 opacity-85 hover:opacity-100 bg-[#0B1736]'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden">
                    <ChampionPortraitSvg id={champ.id} />
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold transition-colors ${
                    active ? 'text-amber-300' : 'text-slate-300 group-hover:text-white'
                  }`}
                >
                  {champ.nameKo}
                </span>
                <span className="text-[9px] text-slate-400 hidden sm:block">
                  {champ.roleKo.split('/')[1]?.trim() ?? champ.roleKo}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[11px] text-slate-400 pt-0.5">
          본 게임은 학생 교육용 팬 프로젝트이며 삼성전자와 관련이 없습니다.
        </p>
      </footer>
    </div>
  );
};
