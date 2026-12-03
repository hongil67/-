import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Hand,
  Settings,
  ShieldCheck,
  Swords,
  Wind,
} from 'lucide-react';
import {
  AIR_SHOWER_CONFIG,
  FAB_BAYS,
  FAB_PROCESS_STAGES,
  FabBayId,
  GOWNING_STEPS,
} from '../../data/processSteps';
import { ChampionId, getChampionById } from '../../data/champions';
import { AnnouncerCue } from '../../data/announcer';
import { JoystickVector, NearbyTarget, PlayerPose } from '../three/FabScene';
import { CrosshairAimState } from '../../utils/basicAttackTargeting';
import { CleanroomMinimap } from './CleanroomMinimap';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHUDProps {
  championId?: ChampionId;
  championSubtitle: { championName: string; text: string } | null;
  announcerBanner: (AnnouncerCue & { keySeq: number }) | null;
  wornCount: number;
  quizPassed: boolean;
  airShowerRunning: boolean;
  airShowerRemaining: number;
  corridorEntered: boolean;
  hasFoup: boolean;
  completedBays: FabBayId[];
  packagingCompleted: boolean;
  isModalOpen: boolean;
  activePrompt: NearbyTarget | null;
  toastBanner: { type: 'warning' | 'info' | 'success'; text: string } | null;
  skillCooldownRemaining: number;
  skillCooldownTotal: number;
  basicAttackCooldownRemaining?: number;
  basicAttackCooldownTotal?: number;
  crosshairState?: CrosshairAimState;
  hitMarker?: { seq: number; isKill: boolean; isHeavy: boolean } | null;
  waferShieldRemaining: number;
  joystickRef: React.MutableRefObject<JoystickVector>;
  playerPoseRef: React.MutableRefObject<PlayerPose>;
  skippedStages: string[];
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  mapExpanded: boolean;
  onToggleMapExpanded: () => void;
  onOpenSettings: () => void;
  onTriggerInteract: () => void;
  onTriggerBasicAttack?: () => void;
  onTriggerSkill: () => void;
}

const SkillIconSvg: React.FC<{ championId: ChampionId; color: string }> = ({
  championId,
  color,
}) => {
  switch (championId) {
    case 'lumen':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path d="M5 29L29 5" stroke="#F5D0FE" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M5 29L29 5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="28" cy="8" r="4" fill="#38BDF8" />
          <path d="M22 4L28 8L32 14" fill="none" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'argon':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path d="M18 3V33" stroke="#F5D0FE" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M13 8L18 3L23 8" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M9 17H27" stroke="#A855F7" strokeWidth="1.8" strokeDasharray="2 2" />
          <path d="M11 26L18 33L25 26" fill="none" stroke="#E879F9" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'sputty':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <circle cx="11" cy="9" r="3" fill="#7DD3FC" />
          <circle cx="24" cy="11" r="2.8" fill="#FBBF24" />
          <circle cx="17" cy="17" r="3.2" fill="#BAE6FD" />
          <path d="M6 25C10 21 26 21 30 25" fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M9 30H27" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'ground':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path d="M19 4L11 18H18L15 30L26 15H19L19 4Z" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1.2" />
          <path d="M7 31H29" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M11 34H25" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dopan':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <circle cx="18" cy="18" r="6.5" fill="#F97316" stroke="#FFEDD5" strokeWidth="1.8" />
          <ellipse cx="18" cy="18" rx="13" ry="5.5" transform="rotate(-28 18 18)" fill="none" stroke="#C084FC" strokeWidth="2" />
          <circle cx="28" cy="12" r="2.2" fill="#FDE047" />
        </svg>
      );
    case 'hepa':
      return (
        <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path d="M7 11C12 7 24 7 29 11" fill="none" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 18C14 15 22 15 26 18" fill="none" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M13 25C16 23 20 23 23 25" fill="none" stroke="#06B6D4" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M18 31V9M14 12L18 7L22 12" fill="none" stroke="#ECFEFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const GameHUD: React.FC<GameHUDProps> = ({
  championId,
  championSubtitle,
  announcerBanner,
  wornCount,
  quizPassed,
  airShowerRunning,
  airShowerRemaining,
  corridorEntered,
  hasFoup,
  completedBays,
  packagingCompleted,
  isModalOpen,
  activePrompt,
  toastBanner,
  skillCooldownRemaining,
  skillCooldownTotal,
  basicAttackCooldownRemaining = 0,
  basicAttackCooldownTotal = 0.45,
  crosshairState = 'default',
  hitMarker = null,
  waferShieldRemaining,
  joystickRef,
  playerPoseRef,
  skippedStages,
  activeBayOrder,
  chemicalQuizDone,
  mapExpanded,
  onToggleMapExpanded,
  onOpenSettings,
  onTriggerInteract,
  onTriggerBasicAttack,
  onTriggerSkill,
}) => {
  const champion = getChampionById(championId);

  const gowningDone = wornCount === GOWNING_STEPS.length;
  const mission1Complete = gowningDone && quizPassed;
  const totalStages = FAB_PROCESS_STAGES.length;
  const completedStageCount =
    (mission1Complete ? 1 : 0) +
    (corridorEntered ? 1 : 0) +
    completedBays.length +
    (packagingCompleted ? 1 : 0);
  const progressPct = Math.round((completedStageCount / Math.max(1, totalStages)) * 100);

  const nextBay = FAB_BAYS.find((b) => !completedBays.includes(b.id));
  const currentProcessName = !mission1Complete
    ? '방진복 & 반입 점검'
    : !corridorEntered
      ? '에어샤워'
      : !hasFoup && completedBays.length === 0
        ? 'FOUP 수령'
        : nextBay
          ? nextBay.nameKo
          : !packagingCompleted
            ? '패키징'
            : '공정 완료';

  const showCrosshair = !isModalOpen && !airShowerRunning;
  const isNonMonsterPrompt = Boolean(
    activePrompt && !activePrompt.id.startsWith('particle_')
  );
  const isMeleeChampion = champion.basicAttack.type === 'melee';
  const effectiveCrosshairState: CrosshairAimState =
    crosshairState !== 'default'
      ? crosshairState
      : isMeleeChampion
        ? 'melee_out_of_range'
        : 'default';

  const canTouchInteract = Boolean(
    activePrompt && !activePrompt.id.startsWith('particle_')
  );

  return (
    <>
      {/* Center Crosshair Reticle */}
      {showCrosshair && (
        <div
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="relative flex items-center justify-center">
            {isNonMonsterPrompt ? (
              <div className="w-6 h-6 rounded-full border-2 border-sky-400 bg-sky-400/15 flex items-center justify-center shadow-sm transition-transform scale-105">
                <div className="w-1.5 h-1.5 rounded-full bg-sky-500 border border-white" />
              </div>
            ) : effectiveCrosshairState === 'melee_in_range' ? (
              <div className="relative w-7 h-7 rounded-full border-2 border-rose-500 bg-rose-500/20 flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.6)] transition-all scale-110">
                <div className="w-2 h-2 rounded-full bg-rose-500 border border-white" />
              </div>
            ) : effectiveCrosshairState === 'melee_out_of_range' ? (
              <div className="relative w-6 h-6 rounded-full border-2 border-slate-400 bg-slate-400/15 flex items-center justify-center shadow-xs transition-all">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-400 border border-slate-200/80" />
              </div>
            ) : effectiveCrosshairState === 'ranged_in_range' ? (
              <div className="relative w-6 h-6 rounded-full border-2 border-amber-400 bg-amber-400/15 flex items-center justify-center shadow-[0_0_8px_rgba(251,191,36,0.55)] transition-all scale-105">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500 border border-white" />
              </div>
            ) : (
              <div className="w-2 h-2 rounded-full bg-white/90 border border-slate-700/80 shadow-xs" />
            )}

            {/* Crisp X Hit Marker Flash on Monster Hit */}
            {hitMarker && (
              <svg
                key={hitMarker.seq}
                viewBox="0 0 32 32"
                className={`animate-hit-marker absolute pointer-events-none ${
                  hitMarker.isKill
                    ? 'w-11 h-11 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                    : hitMarker.isHeavy
                      ? 'w-10 h-10 drop-shadow-[0_0_6px_rgba(251,113,133,0.85)]'
                      : 'w-8 h-8 drop-shadow-[0_0_5px_rgba(255,255,255,0.85)]'
                }`}
              >
                <line
                  x1="5"
                  y1="5"
                  x2="12"
                  y2="12"
                  stroke={hitMarker.isKill ? '#FBBF24' : hitMarker.isHeavy ? '#FB7185' : '#FFFFFF'}
                  strokeWidth={hitMarker.isKill ? '3.4' : '2.8'}
                  strokeLinecap="round"
                />
                <line
                  x1="27"
                  y1="5"
                  x2="20"
                  y2="12"
                  stroke={hitMarker.isKill ? '#FBBF24' : hitMarker.isHeavy ? '#FB7185' : '#FFFFFF'}
                  strokeWidth={hitMarker.isKill ? '3.4' : '2.8'}
                  strokeLinecap="round"
                />
                <line
                  x1="5"
                  y1="27"
                  x2="12"
                  y2="20"
                  stroke={hitMarker.isKill ? '#FBBF24' : hitMarker.isHeavy ? '#FB7185' : '#FFFFFF'}
                  strokeWidth={hitMarker.isKill ? '3.4' : '2.8'}
                  strokeLinecap="round"
                />
                <line
                  x1="27"
                  y1="27"
                  x2="20"
                  y2="20"
                  stroke={hitMarker.isKill ? '#FBBF24' : hitMarker.isHeavy ? '#FB7185' : '#FFFFFF'}
                  strokeWidth={hitMarker.isKill ? '3.4' : '2.8'}
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Top-Right Compact Notification (2s auto-dismiss, small text) */}
      {toastBanner && (
        <div
          className={`pointer-events-none fixed right-3 sm:right-4 z-[85] max-w-[230px] sm:max-w-[280px] px-2.5 py-1.5 rounded-lg border shadow-sm flex items-start gap-1.5 text-[11px] font-semibold leading-snug ${
            isModalOpen ? 'top-3 sm:top-4' : 'top-13 sm:top-14'
          } ${
            toastBanner.type === 'warning'
              ? 'bg-amber-50/95 border-amber-300 text-amber-900'
              : toastBanner.type === 'success'
                ? 'bg-emerald-50/95 border-emerald-300 text-emerald-900'
                : 'bg-sky-50/95 border-sky-300 text-sky-900'
          }`}
          role="status"
          aria-live="polite"
        >
          {toastBanner.type === 'warning' ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <span>{toastBanner.text}</span>
        </div>
      )}

      {/* Center Screen MOBA Announcer Banner (Welcome & Process Completion Only) */}
      {announcerBanner && (
        <div
          key={announcerBanner.keySeq}
          className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center px-4"
          aria-live="polite"
        >
          <div
            className={`animate-announcer-in relative max-w-2xl w-full sm:w-auto sm:min-w-[440px] px-7 py-5 rounded-2xl border-2 text-center shadow-[0_14px_45px_rgba(5,11,24,0.68)] ${
              announcerBanner.variant === 'crimson'
                ? 'bg-[#220912]/95 border-rose-400'
                : announcerBanner.variant === 'emerald'
                  ? 'bg-[#062018]/95 border-emerald-400'
                  : announcerBanner.variant === 'cyan'
                    ? 'bg-[#061A2E]/95 border-cyan-400'
                    : 'bg-[#071024]/95 border-amber-400'
            }`}
          >
            <div
              className={`pointer-events-none absolute inset-1.5 rounded-xl border ${
                announcerBanner.variant === 'crimson'
                  ? 'border-rose-300/35'
                  : announcerBanner.variant === 'emerald'
                    ? 'border-emerald-300/35'
                    : announcerBanner.variant === 'cyan'
                      ? 'border-cyan-300/35'
                      : 'border-amber-300/45'
              }`}
              aria-hidden="true"
            />
            <div
              className={`relative text-[11px] sm:text-xs font-extrabold tracking-[0.22em] uppercase mb-1.5 ${
                announcerBanner.variant === 'crimson'
                  ? 'text-rose-300'
                  : announcerBanner.variant === 'emerald'
                    ? 'text-emerald-300'
                    : announcerBanner.variant === 'cyan'
                      ? 'text-cyan-300'
                      : 'text-amber-300'
              }`}
            >
              {announcerBanner.subtitle}
            </div>
            <div
              className={`relative text-2xl sm:text-4xl font-black tracking-tight text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] ${
                announcerBanner.variant === 'crimson'
                  ? 'text-rose-100'
                  : announcerBanner.variant === 'emerald'
                    ? 'text-emerald-200'
                    : announcerBanner.variant === 'cyan'
                      ? 'text-cyan-200'
                      : 'text-amber-300'
              }`}
            >
              {announcerBanner.text}
            </div>
          </div>
        </div>
      )}

      {/* ==================== ULTRA-MINIMAL HUD OVERLAY ==================== */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
        {/* TOP: Top-Left Minimap + Thin Center Progress Bar + Single Top-Right Gear Button */}
        <div className="relative flex flex-col items-center">
          {/* Top-Left: Cleanroom Minimap */}
          {(!isModalOpen || mapExpanded) && (
            <div className="fixed top-14 left-3 sm:top-4 sm:left-4 z-20">
              <CleanroomMinimap
                playerPoseRef={playerPoseRef}
                hasFoup={hasFoup}
                completedBays={completedBays}
                skippedStages={skippedStages}
                packagingCompleted={packagingCompleted}
                activeBayOrder={activeBayOrder}
                chemicalQuizDone={chemicalQuizDone}
                expanded={mapExpanded}
                onToggleExpanded={onToggleMapExpanded}
              />
            </div>
          )}

          {/* Top-Center: Thin Progress Bar with Current Process Name Only */}
          <div className="w-52 sm:w-64 bg-slate-950/78 border border-white/15 rounded-xl px-3.5 py-1.5 shadow-sm backdrop-blur-xs">
            <div className="text-center text-xs font-extrabold text-white truncate">
              {currentProcessName}
            </div>
            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Active 15-Second Air Shower Countdown */}
          {airShowerRunning && (
            <div className="mt-2 bg-slate-950/85 border border-sky-400/70 rounded-xl px-4 py-2 flex items-center gap-3 text-white shadow-md">
              <Wind className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-xs font-bold">
                에어샤워 ({AIR_SHOWER_CONFIG.windVelocityMps}m/s)
              </span>
              <span className="font-mono-nums text-sm font-black text-sky-300">
                {airShowerRemaining.toFixed(1)}s
              </span>
            </div>
          )}

          {/* Top-Right: Single Small Gear (Settings) Icon Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="설정"
            className="pointer-events-auto absolute top-0 right-0 w-9 h-9 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-slate-200 hover:text-white flex items-center justify-center shadow-sm transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* BOTTOM: Mobile Controls (Hidden on Desktop) + Bottom-Center Single Skill Icon */}
        <div className="relative flex flex-col items-center gap-2">
          {/* Champion Voice Subtitle (only briefly when speaking) */}
          {championSubtitle && (
            <div className="pointer-events-none max-w-md px-3 py-1.5 rounded-lg bg-slate-950/85 border border-amber-400/50 text-center shadow-md">
              <span className="text-[11px] font-extrabold text-amber-300 mr-1.5">
                [{championSubtitle.championName}]
              </span>
              <span className="text-xs font-medium text-white">
                {championSubtitle.text}
              </span>
            </div>
          )}

          {waferShieldRemaining > 0 && !airShowerRunning && (
            <div className="pointer-events-none inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-sky-950/90 border border-sky-400 text-sky-200 text-[11px] font-extrabold shadow-md">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
              <span className="font-mono-nums">{waferShieldRemaining.toFixed(1)}s</span>
            </div>
          )}

          <div className="w-full flex items-end justify-between gap-3">
            {/* Mobile Left: Touch Joystick */}
            <div className="w-24 flex justify-start">
              <div className="pointer-events-auto lg:hidden">
                <VirtualJoystick joystickRef={joystickRef} />
              </div>
            </div>

            {/* Bottom-Center: Single Skill Icon (Q) */}
            {!airShowerRunning ? (
              <div className="pointer-events-auto flex items-center justify-center">
                <button
                  type="button"
                  onClick={onTriggerSkill}
                  disabled={skillCooldownRemaining > 0}
                  aria-label={champion.skill.nameKo}
                  className={`relative w-13 h-13 sm:w-14 sm:h-14 rounded-2xl border-2 flex items-center justify-center overflow-hidden shadow-lg transition-transform ${
                    skillCooldownRemaining > 0
                      ? 'border-slate-600 bg-[#071024] cursor-not-allowed'
                      : 'border-amber-400 bg-[#0B1736] hover:scale-105 active:scale-95 shadow-[0_0_14px_rgba(245,158,11,0.45)] cursor-pointer'
                  }`}
                >
                  <SkillIconSvg championId={champion.id} color={champion.skill.color} />

                  {skillCooldownRemaining > 0 && (
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      style={{
                        background: `conic-gradient(from 0deg, rgba(2, 6, 23, 0.14) ${
                          (1 - Math.min(1, skillCooldownRemaining / Math.max(1, skillCooldownTotal))) *
                          360
                        }deg, rgba(2, 6, 23, 0.86) ${
                          (1 - Math.min(1, skillCooldownRemaining / Math.max(1, skillCooldownTotal))) *
                          360
                        }deg)`,
                      }}
                    >
                      <span className="font-mono-nums text-base font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                        {skillCooldownRemaining >= 1
                          ? Math.ceil(skillCooldownRemaining)
                          : skillCooldownRemaining.toFixed(1)}
                      </span>
                    </div>
                  )}

                  <span
                    className={`absolute bottom-0.5 right-0.5 px-1.5 rounded text-[10px] font-mono-nums font-black border ${
                      skillCooldownRemaining > 0
                        ? 'bg-slate-900/90 border-slate-600 text-slate-400'
                        : 'bg-amber-400 border-amber-200 text-slate-950'
                    }`}
                  >
                    Q
                  </span>
                </button>
              </div>
            ) : (
              <div />
            )}

            {/* Mobile Right: Touch Use + Basic Attack Buttons */}
            <div className="w-24 flex items-end justify-end gap-2">
              {canTouchInteract && (
                <button
                  type="button"
                  onClick={onTriggerInteract}
                  aria-label="사용"
                  className="pointer-events-auto lg:hidden [@media(pointer:coarse)]:inline-flex items-center justify-center w-12 h-12 rounded-full bg-sky-600 hover:bg-sky-700 active:scale-95 text-white shadow-lg border-2 border-white"
                >
                  <Hand className="w-5 h-5" />
                </button>
              )}
              {!airShowerRunning && onTriggerBasicAttack && (
                <button
                  type="button"
                  onClick={onTriggerBasicAttack}
                  aria-label={champion.basicAttack.nameKo}
                  className="pointer-events-auto lg:hidden [@media(pointer:coarse)]:flex relative w-13 h-13 rounded-full border-2 items-center justify-center overflow-hidden shadow-lg active:scale-90 bg-[#0B1736]"
                  style={{
                    borderColor: champion.colors.accent,
                    boxShadow: `0 0 12px ${champion.colors.glow}66`,
                  }}
                >
                  <Swords className="w-5 h-5 text-white" />
                  {basicAttackCooldownRemaining > 0 && (
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `conic-gradient(from 0deg, rgba(2, 6, 23, 0.12) ${
                          (1 -
                            Math.min(
                              1,
                              basicAttackCooldownRemaining /
                                Math.max(0.1, basicAttackCooldownTotal)
                            )) *
                          360
                        }deg, rgba(2, 6, 23, 0.72) ${
                          (1 -
                            Math.min(
                              1,
                              basicAttackCooldownRemaining /
                                Math.max(0.1, basicAttackCooldownTotal)
                            )) *
                          360
                        }deg)`,
                      }}
                    />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
