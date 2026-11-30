import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Droplets,
  FastForward,
  FlaskConical,
  Gauge,
  Hand,
  Layers,
  MessageCircle,
  Package,
  ShieldCheck,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import {
  AIR_SHOWER_CONFIG,
  CleanroomInfoCard,
  FAB_BAYS,
  FAB_PROCESS_STAGES,
  FabBayId,
  GOWNING_STEPS,
  MISSION_CHECKLIST,
  SENIOR_ENGINEER,
} from '../../data/processSteps';
import { JoystickVector, NearbyTarget } from '../three/FabScene';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHUDProps {
  playerName: string;
  wornCount: number;
  quizPassed: boolean;
  airShowerRunning: boolean;
  airShowerRemaining: number;
  airShowerCompleted: boolean;
  corridorEntered: boolean;
  inYellowRoom: boolean;
  hasFoup: boolean;
  completedBays: FabBayId[];
  chemicalQuizDone: boolean;
  isRunningToggle: boolean;
  packagingCompleted: boolean;
  frontDoorOpen: boolean;
  rearDoorOpen: boolean;
  activePrompt: NearbyTarget | null;
  npcMessage: string;
  toastBanner: { type: 'warning' | 'info' | 'success'; text: string } | null;
  joystickRef: React.MutableRefObject<JoystickVector>;
  onTriggerInteract: () => void;
  onToggleRunning: () => void;
  onOpenWaferViewer: () => void;
  onOpenEncyclopedia: () => void;
  onOpenChemicalCabinet: () => void;
  onOpenNpcChat: () => void;
  onOpenPackagingOrEnding: () => void;
  onOpenInfoCard: (tab: CleanroomInfoCard['id']) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  playerName,
  wornCount,
  quizPassed,
  airShowerRunning,
  airShowerRemaining,
  airShowerCompleted,
  corridorEntered,
  inYellowRoom,
  hasFoup,
  completedBays,
  chemicalQuizDone,
  isRunningToggle,
  packagingCompleted,
  activePrompt,
  npcMessage,
  toastBanner,
  joystickRef,
  onTriggerInteract,
  onToggleRunning,
  onOpenWaferViewer,
  onOpenEncyclopedia,
  onOpenChemicalCabinet,
  onOpenNpcChat,
  onOpenPackagingOrEnding,
  onOpenInfoCard,
}) => {
  const [missionsCollapsed, setMissionsCollapsed] = useState(false);

  const gowningDone = wornCount === GOWNING_STEPS.length;
  const mission1Complete = gowningDone && quizPassed;
  const edsCompleted = completedBays.includes('eds_test');
  const totalStages = FAB_PROCESS_STAGES.length;
  const completedStageCount =
    (mission1Complete ? 1 : 0) +
    (corridorEntered ? 1 : 0) +
    completedBays.length +
    (packagingCompleted ? 1 : 0);

  const nextBay = FAB_BAYS[completedBays.length];
  const currentStageId = !mission1Complete
    ? 'gowning'
    : !corridorEntered
      ? 'air_shower'
      : nextBay?.id ?? 'packaging';

  const getMissionStatus = (id: string) => {
    switch (id) {
      case 'gowning':
        return {
          done: gowningDone,
          progress: `${wornCount}/${GOWNING_STEPS.length}`,
        };
      case 'quiz':
        return {
          done: quizPassed,
          progress: quizPassed ? '통과' : gowningDone ? '대기' : '잠금',
        };
      case 'air_shower_cycle':
        return {
          done: corridorEntered,
          progress: airShowerRunning
            ? `${Math.ceil(airShowerRemaining)}s`
            : corridorEntered
              ? '입장'
              : airShowerCompleted
                ? '완료'
                : '대기',
        };
      case 'receive_foup':
        return {
          done: hasFoup || completedBays.length > 0,
          progress: hasFoup || completedBays.length > 0 ? '25장 보유' : '대기',
        };
      case 'fab_processes':
        return {
          done: completedBays.length === FAB_BAYS.length,
          progress: `${completedBays.length}/${FAB_BAYS.length}`,
        };
      case 'chemical_safety':
        return {
          done: chemicalQuizDone,
          progress: chemicalQuizDone ? '이수' : corridorEntered ? '대기' : '잠금',
        };
      case 'packaging_end':
        return {
          done: packagingCompleted,
          progress: packagingCompleted ? '완성' : edsCompleted ? '진행' : '잠금',
        };
      default:
        return { done: false, progress: '' };
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* ==================== TOP: OVERALL FAB PROGRESS BAR & TOOLS ==================== */}
      <div className="flex flex-col items-center gap-2">
        <div className="pointer-events-auto w-full max-w-6xl bg-white/95 border border-slate-200 rounded-2xl shadow-sm px-3 py-2.5 sm:px-4">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                반도체 팹 전 공정 진행도
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-slate-500 truncate">
                {playerName.trim() || '신입 엔지니어'} 실습생
              </span>
            </div>
            <span className="font-mono-nums text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0">
              {completedStageCount} / {totalStages} 단계 완료
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {FAB_PROCESS_STAGES.map((stage) => {
              const isCompleted =
                (stage.id === 'gowning' && mission1Complete) ||
                (stage.id === 'air_shower' && corridorEntered) ||
                (stage.id === 'packaging' && packagingCompleted) ||
                completedBays.includes(stage.id as FabBayId);
              const isActive = stage.id === currentStageId && !isCompleted;

              return (
                <div
                  key={stage.id}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs whitespace-nowrap shrink-0 transition-colors ${
                    isCompleted
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold'
                      : isActive
                        ? 'bg-sky-600 border-sky-600 text-white font-bold shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 font-medium'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="font-mono-nums text-[11px] font-bold">
                      {stage.order}
                    </span>
                  )}
                  <span>{stage.nameKo}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Strip: Wafer Viewer + Process Encyclopedia + Packaging/Ending + 4 Info Cards */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenWaferViewer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap min-h-[38px]"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>웨이퍼 단면 보기</span>
            <span className="font-mono-nums text-[11px] text-sky-300">
              ({completedBays.length}/9)
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenEncyclopedia}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap min-h-[38px]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>공정 도감</span>
          </button>

          {edsCompleted && (
            <button
              type="button"
              onClick={onOpenPackagingOrEnding}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap min-h-[38px]"
            >
              {packagingCompleted ? (
                <>
                  <Award className="w-3.5 h-3.5" />
                  <span>최종 결과 보기</span>
                </>
              ) : (
                <>
                  <Package className="w-3.5 h-3.5" />
                  <span>패키징 공정 시작</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenInfoCard('cleanliness')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/95 hover:bg-sky-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap min-h-[38px]"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-600" />
            <span>청정도</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoCard('positive_pressure')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/95 hover:bg-sky-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap min-h-[38px]"
          >
            <Gauge className="w-3.5 h-3.5 text-sky-600" />
            <span>양압</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoCard('humidity')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/95 hover:bg-sky-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap min-h-[38px]"
          >
            <Droplets className="w-3.5 h-3.5 text-teal-600" />
            <span>습도 관리</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoCard('esd')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/95 hover:bg-sky-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap min-h-[38px]"
          >
            <Zap className="w-3.5 h-3.5 text-indigo-600" />
            <span>정전기 대책</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoCard('conduct')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/95 hover:bg-rose-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-colors whitespace-nowrap min-h-[38px]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
            <span>행동 수칙</span>
          </button>

          <button
            type="button"
            onClick={onOpenChemicalCabinet}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold shadow-xs transition-colors whitespace-nowrap min-h-[38px] ${
              chemicalQuizDone
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>시약장 GHS</span>
            {chemicalQuizDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
          </button>
        </div>

        {/* Toast / Interlock Alert Banner */}
        {toastBanner && (
          <div
            className={`pointer-events-auto max-w-xl px-4 py-2.5 rounded-xl border shadow-md flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
              toastBanner.type === 'warning'
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : toastBanner.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-sky-50 border-sky-300 text-sky-900'
            }`}
          >
            {toastBanner.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{toastBanner.text}</span>
          </div>
        )}

        {/* Active 15-Second Air Shower Countdown HUD */}
        {airShowerRunning && (
          <div className="pointer-events-auto bg-white/95 border-2 border-sky-400 rounded-2xl shadow-lg px-5 py-3 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-sky-700">
                에어샤워 가동 중 (Air Shower Active · {AIR_SHOWER_CONFIG.windVelocityMps}m/s)
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                양팔을 들고 천천히 회전하며 미세 먼지(Particle)를 제거하세요
              </div>
            </div>
            <div className="pl-3 border-l border-slate-200 text-right shrink-0">
              <div className="font-mono-nums text-2xl font-extrabold text-sky-700">
                {airShowerRemaining.toFixed(1)}s
              </div>
              <div className="text-[10px] text-slate-500">남은 시간</div>
            </div>
          </div>
        )}
      </div>

      {/* ==================== MIDDLE RIGHT: MISSION LIST ==================== */}
      <div className="flex justify-end items-start my-auto py-1">
        <div className="pointer-events-auto w-60 sm:w-72 bg-white/95 border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setMissionsCollapsed((c) => !c)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-left"
          >
            <div>
              <div className="text-xs font-bold text-slate-900">
                실습 미션 목록 (Missions)
              </div>
            </div>
            {missionsCollapsed ? (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {!missionsCollapsed && (
            <div className="p-2.5 space-y-1.5 max-h-[42vh] overflow-y-auto">
              {MISSION_CHECKLIST.map((mission) => {
                const status = getMissionStatus(mission.id);
                return (
                  <div
                    key={mission.id}
                    className={`p-2 rounded-xl border transition-colors ${
                      status.done
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-1.5 min-w-0">
                        {status.done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-[11px] font-bold leading-snug ${
                              status.done ? 'text-emerald-900' : 'text-slate-800'
                            }`}
                          >
                            {mission.title}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                            {mission.subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono-nums text-[10px] font-bold shrink-0 ${
                          status.done ? 'text-emerald-700' : 'text-sky-700'
                        }`}
                      >
                        {status.progress}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ==================== BOTTOM: JOYSTICK + INTERACT + NPC SPEECH ==================== */}
      <div className="flex flex-col gap-2">
        <div className="flex items-end justify-between gap-3">
          {/* Mobile / Touch Virtual Joystick */}
          <div className="pointer-events-auto lg:hidden">
            <VirtualJoystick joystickRef={joystickRef} />
          </div>
          {/* Desktop Controls Hint & Run Toggle */}
          <div className="flex items-center gap-2">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/90 border border-slate-200 text-xs text-slate-600 shadow-xs">
              <span>WASD / 방향키 이동</span>
              <span className="text-slate-300">·</span>
              <span>Shift 뛰기</span>
              <span className="text-slate-300">·</span>
              <span>마우스 드래그 시점 회전</span>
              <span className="text-slate-300">·</span>
              <span>E 상호작용</span>
            </div>

            <button
              type="button"
              onClick={onToggleRunning}
              className={`pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-xs transition-colors min-h-[36px] ${
                isRunningToggle
                  ? 'bg-rose-600 border-rose-700 text-white'
                  : 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="클린룸 내부에서는 뛰면 경고가 울립니다"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>{isRunningToggle ? '뛰기 ON' : '뛰기 (Shift)'}</span>
            </button>
          </div>

          {/* Interactive Action Prompt Button */}
          {activePrompt && (
            <button
              type="button"
              onClick={onTriggerInteract}
              className="pointer-events-auto inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white shadow-lg border-2 border-white transition-transform active:scale-95 min-h-[48px]"
            >
              <span className="px-2 py-0.5 rounded-md bg-white/20 font-mono-nums text-xs font-extrabold">
                E / 터치
              </span>
              <Hand className="w-4 h-4 shrink-0" />
              <span className="text-sm font-bold whitespace-nowrap">
                {activePrompt.label}
              </span>
            </button>
          )}
        </div>

        {/* Senior Engineer NPC Speech Bubble */}
        <div
          className={`pointer-events-auto w-full max-w-3xl mx-auto rounded-2xl shadow-sm px-4 py-2.5 flex items-start gap-3 border transition-colors ${
            inYellowRoom
              ? 'bg-amber-50/95 border-amber-300'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 text-[11px] font-extrabold ${
              inYellowRoom
                ? 'bg-amber-200 border-amber-300 text-amber-950'
                : 'bg-sky-100 border-sky-200 text-sky-800'
            }`}
          >
            선배
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs min-w-0">
                <span className="font-bold text-slate-900 shrink-0">
                  {corridorEntered ? SENIOR_ENGINEER.fabNpcNameKo : SENIOR_ENGINEER.nameKo}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className={`font-medium truncate ${inYellowRoom ? 'text-amber-800' : 'text-sky-700'}`}>
                  {inYellowRoom
                    ? '옐로우 룸 (Yellow Room · 500nm 이하 파장 차단)'
                    : corridorEntered
                      ? SENIOR_ENGINEER.fabNpcRoleKo
                      : SENIOR_ENGINEER.roleKo}
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenNpcChat}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 min-h-[32px]"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>말 걸기 (AI 선배)</span>
              </button>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {npcMessage}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
