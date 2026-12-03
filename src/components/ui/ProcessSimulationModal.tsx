import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { FabBayId } from '../../data/processSteps';
import {
  DEPOSITION_METHOD_LABELS,
  DepositionMethodId,
  estimateNarrationDurationSec,
  getPriorStateForSimulation,
  getProcessAnimationDef,
  LAYER_COLOR_LEGEND,
  SimulationProcessId,
  TRANSISTOR_PART_MAPPINGS,
} from '../../data/processAnimations';
import { WaferCrossSection3D } from '../three/WaferCrossSection3D';
import { cancelChampionSpeech, speakStaffLine } from '../../utils/championVoice';

export interface ProcessSimulationModalProps {
  processId: SimulationProcessId;
  phase: 'diving' | 'viewer';
  completedBays: FabBayId[];
  practicedDepositionMethod?: DepositionMethodId;
  stepIds?: string[];
  customTitleKo?: string;
  customChangeSummary?: string;
  resumeInModal?: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onDiveComplete: () => void;
  onSwitchProcess?: (nextProcessId: SimulationProcessId, withDive?: boolean) => void;
  onReturnToLab: () => void;
}

const MAGNIFICATION_STAGES = [
  { label: '웨이퍼', sub: '300 mm Wafer', scale: '×1' },
  { label: '칩', sub: 'Die / Chip', scale: '×30' },
  { label: '트랜지스터', sub: 'Transistor Gate', scale: '×300,000' },
  { label: '나노미터', sub: 'Nanometer Scale', scale: '×100,000,000' },
] as const;

const TRANSISTOR_DIVE_STAGES = [
  { label: '완성된 칩', sub: 'Packaged IC Chip', scale: '×30' },
  { label: '다층 배선', sub: 'Cu Interconnects', scale: '×10,000' },
  { label: '트랜지스터', sub: 'Single MOSFET', scale: '×300,000' },
  { label: '나노미터', sub: 'Gate & Channel (nm)', scale: '×100,000,000' },
] as const;

const SPEED_OPTIONS = [0.5, 1, 2] as const;
const DEPO_METHODS: DepositionMethodId[] = ['pvd', 'cvd', 'ald'];

export const ProcessSimulationModal: React.FC<ProcessSimulationModalProps> = ({
  processId,
  phase,
  completedBays,
  practicedDepositionMethod = 'pvd',
  stepIds,
  customTitleKo,
  customChangeSummary,
  resumeInModal = false,
  isMuted,
  onToggleMute,
  onDiveComplete,
  onSwitchProcess,
  onReturnToLab,
}) => {
  const [activeDepoMethod, setActiveDepoMethod] = useState<DepositionMethodId>(
    practicedDepositionMethod
  );

  useEffect(() => {
    setActiveDepoMethod(practicedDepositionMethod);
  }, [practicedDepositionMethod, processId]);

  const isMiniMode = Boolean(stepIds && stepIds.length > 0);
  const rawAnimDef = useMemo(
    () => getProcessAnimationDef(processId, activeDepoMethod),
    [processId, activeDepoMethod]
  );

  const animDef = useMemo(() => {
    if (!stepIds || stepIds.length === 0) return rawAnimDef;
    const filtered = rawAnimDef.steps.filter((s) => stepIds.includes(s.id));
    if (filtered.length === 0) return rawAnimDef;
    // Keep mini-practice visual pacing brisk; step advancement always waits for narration end + 0.5s
    const scaledSteps = filtered.map((s) => ({
      ...s,
      durationSec: Math.max(4.5, Math.round(s.durationSec * 0.72 * 10) / 10),
    }));
    const lastStep = scaledSteps[scaledSteps.length - 1];
    return {
      ...rawAnimDef,
      titleKo: customTitleKo ?? rawAnimDef.titleKo,
      changeSummary:
        customChangeSummary ??
        (filtered.length === rawAnimDef.steps.length
          ? rawAnimDef.changeSummary
          : lastStep.narration),
      steps: scaledSteps,
    };
  }, [rawAnimDef, stepIds, customTitleKo, customChangeSummary]);

  // --- Phase A: Camera Dive-In Magnification Sequence ---
  const [diveIdx, setDiveIdx] = useState(0);
  const [diveProgress, setDiveProgress] = useState(0);

  useEffect(() => {
    if (phase !== 'diving') return;
    setDiveIdx(0);
    setDiveProgress(0);
    const totalMs = isMiniMode ? 1100 : 2000;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / totalMs);
      setDiveProgress(t);
      const stage = Math.min(
        MAGNIFICATION_STAGES.length - 1,
        Math.floor(t * MAGNIFICATION_STAGES.length)
      );
      setDiveIdx(stage);
      if (t >= 1) {
        onDiveComplete();
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, processId, isMiniMode, onDiveComplete]);

  // --- Phase B: Interactive 3D Simulation Viewer State ---
  const [stepIdx, setStepIdx] = useState(0);
  const [stepProgress, setStepProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [finished, setFinished] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [gateVoltageOn, setGateVoltageOn] = useState(false);

  const baseState = useMemo(
    () => getPriorStateForSimulation(processId, completedBays),
    [processId, completedBays]
  );

  const currentStep = animDef.steps[stepIdx] ?? animDef.steps[0];
  const stepRunIdRef = useRef(0);
  const postNarrationTimerRef = useRef<number | null>(null);
  const watchdogTimerRef = useRef<number | null>(null);

  const stepKeySig = stepIds?.join(',') ?? '';

  const clearStepTimers = useCallback(() => {
    if (postNarrationTimerRef.current !== null) {
      window.clearTimeout(postNarrationTimerRef.current);
      postNarrationTimerRef.current = null;
    }
    if (watchdogTimerRef.current !== null) {
      window.clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
  }, []);

  // Reset playback state when entering viewer, changing processId, stepIds, or switching deposition comparison method
  useEffect(() => {
    if (phase !== 'viewer') return;
    stepRunIdRef.current += 1;
    clearStepTimers();
    cancelChampionSpeech();
    setStepIdx(0);
    setStepProgress(0);
    setPlaying(true);
    setFinished(false);
    setGateVoltageOn(false);
  }, [phase, processId, activeDepoMethod, stepKeySig, clearStepTimers]);

  useEffect(() => {
    return () => {
      stepRunIdRef.current += 1;
      clearStepTimers();
      cancelChampionSpeech();
    };
  }, [clearStepTimers]);

  // Narration-driven step progression:
  // Advance ONLY after narration ended/onend (+ 0.5s rest), or fallback at (char-estimated + 3s) if signal is missing.
  useEffect(() => {
    if (phase !== 'viewer' || !playing || finished || !currentStep) return;

    const runId = ++stepRunIdRef.current;
    clearStepTimers();
    cancelChampionSpeech();

    const scheduleAdvanceAfterPause = () => {
      if (stepRunIdRef.current !== runId) return;
      if (watchdogTimerRef.current !== null) {
        window.clearTimeout(watchdogTimerRef.current);
        watchdogTimerRef.current = null;
      }
      if (postNarrationTimerRef.current !== null) return;

      postNarrationTimerRef.current = window.setTimeout(() => {
        postNarrationTimerRef.current = null;
        if (stepRunIdRef.current !== runId) return;
        if (stepIdx < animDef.steps.length - 1) {
          setStepIdx((i) => i + 1);
          setStepProgress(0);
        } else {
          setStepProgress(1);
          setPlaying(false);
          setFinished(true);
        }
      }, 500);
    };

    const expectedNarrationSec = estimateNarrationDurationSec(currentStep.narration);

    if (!isMuted) {
      // Safety fallback: estimated duration + 3 seconds in case browser/audio end event never fires
      const watchdogMs = Math.round((expectedNarrationSec + 3.0) * 1000);
      watchdogTimerRef.current = window.setTimeout(() => {
        watchdogTimerRef.current = null;
        if (stepRunIdRef.current !== runId) return;
        cancelChampionSpeech();
        scheduleAdvanceAfterPause();
      }, watchdogMs);

      speakStaffLine(
        currentStep.narration,
        false,
        () => {
          if (stepRunIdRef.current !== runId) return;
          scheduleAdvanceAfterPause();
        },
        { bypassAnnouncerLock: true }
      );
    } else {
      // Muted mode: allow reading subtitles & finishing animation, then 0.5s rest
      const mutedWaitMs = Math.round(
        Math.max(currentStep.durationSec, expectedNarrationSec) * 1000
      );
      watchdogTimerRef.current = window.setTimeout(() => {
        watchdogTimerRef.current = null;
        if (stepRunIdRef.current !== runId) return;
        scheduleAdvanceAfterPause();
      }, mutedWaitMs);
    }

    return () => {
      stepRunIdRef.current += 1;
      clearStepTimers();
      cancelChampionSpeech();
    };
  }, [
    phase,
    playing,
    finished,
    currentStep,
    processId,
    activeDepoMethod,
    stepKeySig,
    stepIdx,
    animDef.steps.length,
    isMuted,
    clearStepTimers,
  ]);

  // Animation loop: progresses visuals up to 1.0 and holds at final pose while waiting for narration to finish
  useEffect(() => {
    if (phase !== 'viewer' || !playing || finished || !currentStep) return;

    let lastTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      setStepProgress((prev) => {
        if (prev >= 1) return 1;
        return Math.min(1, prev + (dt * speed) / currentStep.durationSec);
      });

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, playing, finished, speed, currentStep]);

  const handleTogglePlay = useCallback(() => {
    if (finished) {
      stepRunIdRef.current += 1;
      clearStepTimers();
      cancelChampionSpeech();
      setStepIdx(0);
      setStepProgress(0);
      setFinished(false);
      setPlaying(true);
      return;
    }

    setPlaying((prev) => {
      const next = !prev;
      if (!next) {
        stepRunIdRef.current += 1;
        clearStepTimers();
        cancelChampionSpeech();
      }
      return next;
    });
  }, [finished, clearStepTimers]);

  const handleReplay = useCallback(() => {
    stepRunIdRef.current += 1;
    clearStepTimers();
    cancelChampionSpeech();
    setStepIdx(0);
    setStepProgress(0);
    setFinished(false);
    setPlaying(true);
  }, [clearStepTimers]);

  // Only explicit '건너뛰기' button allows advancing during active narration
  const handleSkipStep = useCallback(() => {
    stepRunIdRef.current += 1;
    clearStepTimers();
    cancelChampionSpeech();
    if (stepIdx < animDef.steps.length - 1) {
      setStepIdx((i) => i + 1);
      setStepProgress(0);
      setFinished(false);
      setPlaying(true);
    } else {
      setStepProgress(1);
      setPlaying(false);
      setFinished(true);
    }
  }, [stepIdx, animDef.steps.length, clearStepTimers]);

  const handleSelectDepoMethod = useCallback(
    (method: DepositionMethodId) => {
      stepRunIdRef.current += 1;
      clearStepTimers();
      cancelChampionSpeech();
      setActiveDepoMethod(method);
      setStepIdx(0);
      setStepProgress(0);
      setFinished(false);
      setPlaying(true);
    },
    [clearStepTimers]
  );

  const handleCloseAndReturn = useCallback(() => {
    stepRunIdRef.current += 1;
    clearStepTimers();
    cancelChampionSpeech();
    onReturnToLab();
  }, [clearStepTimers, onReturnToLab]);

  // Derived ALD cycle status for HUD counter
  const isAldActive = currentStep?.visualPhase.startsWith('dep_ald_') ?? false;
  const aldCycleNum =
    currentStep?.visualPhase === 'dep_ald_multicycle'
      ? stepProgress < 0.5
        ? 2
        : 3
      : 1;
  const aldPhaseLabel =
    currentStep?.visualPhase === 'dep_ald_precursor_a'
      ? '전구체 A 흡착'
      : currentStep?.visualPhase === 'dep_ald_purge_1'
        ? '1차 N₂ 퍼지'
        : currentStep?.visualPhase === 'dep_ald_precursor_b'
          ? '전구체 B 반응'
          : currentStep?.visualPhase === 'dep_ald_purge_2'
            ? '2차 N₂ 퍼지 (1층 완성)'
            : '반복 적층 · 깊은 홈 100% 피복';

  // Derived CMP flatness (0 = bumpy, 1 = flat) for Before/After comparison graph
  const cmpFlatness =
    currentStep?.visualPhase === 'cmp_flat_done'
      ? 1
      : currentStep?.visualPhase === 'cmp_slurry_polish'
        ? finished
          ? 1
          : stepProgress
        : 0;
  const cmpStepNm = Math.round(120 * (1 - cmpFlatness) + 2);
  // Dynamic SVG points for live CMP surface profile (center ridge flattens smoothly)
  const cmpLiveY = (baseY: number, flatY: number) =>
    Math.round((baseY + (flatY - baseY) * cmpFlatness) * 10) / 10;
  const cmpLivePath = `M 8 ${cmpLiveY(40, 22)} L 64 ${cmpLiveY(40, 22)} L 76 ${cmpLiveY(10, 22)} L 128 ${cmpLiveY(10, 22)} L 140 ${cmpLiveY(40, 22)} L 196 ${cmpLiveY(40, 22)}`;

  // --- Phase A: Dive-In Zoom Transition Overlay ---
  if (phase === 'diving') {
    const stages =
      processId === 'transistor_ending'
        ? TRANSISTOR_DIVE_STAGES
        : MAGNIFICATION_STAGES;
    const activeMag = stages[diveIdx] ?? stages[0];
    return (
      <div
        className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center overflow-hidden"
        aria-live="polite"
      >
        <div
          className="absolute inset-0 pointer-events-none border-[14px] border-sky-500/25 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle at center, rgba(15,23,42,0) 32%, rgba(2,6,23,0.72) 100%)',
          }}
        />

        <div
          className="relative flex items-center justify-center pointer-events-none transition-transform duration-150"
          style={{
            transform: `scale(${1 + diveProgress * 0.45})`,
          }}
        >
          <div className="w-40 h-40 rounded-full border-2 border-sky-400/75 flex items-center justify-center">
            <div className="w-24 h-24 rounded-full border border-dashed border-cyan-300/80 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-sky-400" />
            </div>
          </div>
          <div className="absolute -bottom-10 whitespace-nowrap rounded-lg bg-slate-950/90 border border-sky-500/50 px-3 py-1 text-xs font-extrabold text-sky-200 shadow-lg">
            {processId === 'transistor_ending'
              ? '완성된 칩 내부 · 트랜지스터 확대 중...'
              : `${animDef.titleKo} · 웨이퍼 내부 확대 중...`}
          </div>
        </div>

        <div className="fixed bottom-6 right-6 z-50 bg-slate-950/92 border border-sky-500/60 rounded-2xl p-3.5 shadow-2xl min-w-[230px]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-2">
            Optical Scale Zoom · {activeMag.scale}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {stages.map((stage, idx) => {
              const isCurrent = idx === diveIdx;
              const isPast = idx < diveIdx;
              return (
                <React.Fragment key={stage.label}>
                  <span
                    className={`px-2 py-1 rounded-lg text-xs font-extrabold transition-all ${
                      isCurrent
                        ? 'bg-sky-500 text-slate-950 shadow-sm scale-105'
                        : isPast
                          ? 'bg-sky-900/60 text-sky-300'
                          : 'bg-slate-800/80 text-slate-500'
                    }`}
                  >
                    {stage.label}
                  </span>
                  {idx < stages.length - 1 && (
                    <span className="text-slate-500 text-xs font-bold">→</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
          <div className="mt-2 text-[11px] font-semibold text-slate-300">
            현재 배율: <span className="text-sky-300 font-bold">{activeMag.sub}</span>
          </div>
        </div>
      </div>
    );
  }

  // --- Phase B: 3D Process Simulation Viewer ---
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/88">
      <div className="w-full max-w-5xl h-[92vh] max-h-[840px] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-100">
        {/* Top Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-300 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-sky-400 truncate">
                공정 시뮬레이션 뷰어 · {animDef.equipmentKo}
              </div>
              <h2 className="text-sm sm:text-lg font-extrabold text-white truncate">
                {animDef.titleKo}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {!isMiniMode &&
              onSwitchProcess &&
              (processId === 'cleaning' || processId === 'photo') && (
                <button
                  type="button"
                  onClick={() => onSwitchProcess('oxidation')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-500/60 bg-sky-950/80 hover:bg-sky-900 text-xs font-bold text-sky-200 transition-colors"
                >
                  <span>열산화(SiO₂ 성장) 보기</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

            {!isMiniMode && onSwitchProcess && processId === 'oxidation' && (
              <button
                type="button"
                onClick={() => onSwitchProcess('photo')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-500/60 bg-amber-950/70 hover:bg-amber-900 text-xs font-bold text-amber-200 transition-colors"
              >
                <span>다음: 포토 공정 보기</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {!isMiniMode && onSwitchProcess && processId === 'packaging' && (
              <button
                type="button"
                onClick={() => onSwitchProcess('transistor_ending', true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-400/70 bg-sky-600/90 hover:bg-sky-500 text-xs font-extrabold text-white transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>칩 내부 확대 · 트랜지스터</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                showLabels
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>이름표</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors"
              aria-label={isMuted ? '해설 음성 켜기' : '해설 음성 끄기'}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span className="hidden sm:inline">{isMuted ? '음소거' : '해설 음성'}</span>
            </button>

            <button
              type="button"
              onClick={handleCloseAndReturn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{resumeInModal ? '실습 계속하기' : '실습실로 돌아가기'}</span>
            </button>
          </div>
        </div>

        {/* Deposition Method Comparison Bar (PVD / CVD / ALD) */}
        {!isMiniMode && processId === 'deposition' && (
          <div className="px-4 sm:px-5 py-2 border-b border-slate-800 bg-slate-900 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-300">
              증착 방식 비교 보기:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {DEPO_METHODS.map((method) => {
                const active = activeDepoMethod === method;
                const isPracticed = practicedDepositionMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => handleSelectDepoMethod(method)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-extrabold transition-colors ${
                      active
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <span>{DEPOSITION_METHOD_LABELS[method].short}</span>
                    {isPracticed && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                          active
                            ? 'bg-slate-950/20 text-slate-950'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        실습한 방식
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Center 3D Cross-Section Canvas */}
        <div className="relative flex-1 min-h-[250px] bg-slate-950">
          <WaferCrossSection3D
            baseState={baseState}
            visualPhase={currentStep.visualPhase}
            phaseProgress={finished ? 1 : stepProgress}
            showLabels={showLabels}
            gateVoltageOn={gateVoltageOn}
            className="w-full h-full"
          />

          {/* Top-Left Layer Color Legend */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[68%]">
            {LAYER_COLOR_LEGEND.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-950/85 border border-slate-700/80 px-2 py-0.5 text-[11px] font-bold text-slate-200"
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.labelKo}</span>
              </span>
            ))}
          </div>

          {/* ALD Live Cycle Counter Overlay */}
          {isAldActive && (
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-slate-950/92 border border-emerald-500/60 px-3 py-2 shadow-lg">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                <span>ALD 사이클 카운터: Cycle {aldCycleNum} / 3</span>
                <span className="text-slate-500">|</span>
                <span className="text-sky-300">원자층 {aldCycleNum}층 적층</span>
              </div>
              <div className="text-[11px] font-semibold text-slate-200 mt-0.5">
                단계: <span className="text-amber-300">{aldPhaseLabel}</span> · 깊은 홈 피복률 100%
              </div>
            </div>
          )}

          {/* CMP Before vs After Surface Height Comparison Chart */}
          {processId === 'cmp' && (
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-slate-950/94 border border-sky-500/60 p-2.5 shadow-xl w-[235px]">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-sky-300 mb-1">
                <span>CMP 전후 표면 높이 비교</span>
                <span className="font-mono-nums text-emerald-300">
                  단차 {cmpStepNm} nm
                </span>
              </div>
              <svg viewBox="0 0 204 52" className="w-full h-12 bg-slate-900/90 rounded-lg border border-slate-800">
                {/* Before CMP (Bumpy Step Dashed Rose/Amber) */}
                <path
                  d="M 8 40 L 64 40 L 76 10 L 128 10 L 140 40 L 196 40"
                  fill="none"
                  stroke="#FB7185"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                {/* Live / After CMP (Solid Cyan/Emerald) */}
                <path
                  d={cmpLivePath}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="2.5"
                />
              </svg>
              <div className="mt-1 flex items-center justify-between text-[10px] font-bold">
                <span className="text-rose-300">--- 연마 전 (120 nm)</span>
                <span className="text-emerald-300">── 연마 후 (&lt; 3 nm)</span>
              </div>
            </div>
          )}

          {/* Ending Transistor: Interactive Gate Voltage Switch + Part-to-Process Origin Cards */}
          {processId === 'transistor_ending' && (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto flex flex-col gap-2 max-w-md z-10">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setGateVoltageOn((v) => !v)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-black shadow-lg transition-all active:scale-95 ${
                    gateVoltageOn
                      ? 'bg-sky-500 border-cyan-200 text-slate-950'
                      : 'bg-slate-900/95 hover:bg-slate-800 border-amber-400 text-amber-300'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>
                    {gateVoltageOn
                      ? '게이트 전압 켜짐 (ON · 전자 흐름) — 끄기'
                      : '게이트 전압 켜기 (Switch ON)'}
                  </span>
                </button>
              </div>

              <div className="pointer-events-none grid grid-cols-1 sm:grid-cols-2 gap-1 rounded-xl bg-slate-950/92 border border-slate-700/90 p-2 shadow-xl">
                {TRANSISTOR_PART_MAPPINGS.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 text-[10px]"
                  >
                    <span className="font-extrabold flex items-center gap-1 text-slate-100">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      {m.partNameKo}
                    </span>
                    <span className="font-bold text-sky-300 shrink-0">
                      ← {m.originProcessKo}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Corner Simplified Educational Disclaimer */}
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-slate-950/88 border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
            실제 비율이 아닌 교육용 단순화 표현입니다
          </div>
        </div>

        {/* Single-Line Compact Bottom Narration Subtitle + Completion Summary + Playback Controls */}
        <div className="border-t border-slate-800 bg-slate-900 px-4 sm:px-5 py-2.5 space-y-2.5">
          <div className="rounded-lg bg-slate-950/90 border border-slate-700/80 px-3 py-1.5 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <p
                className="flex-1 min-w-0 text-xs font-medium text-slate-100 truncate"
                title={currentStep.narration}
              >
                {currentStep.narration}
              </p>
              <span className="text-[11px] font-mono-nums font-bold text-slate-400 shrink-0">
                {stepIdx + 1}/{animDef.steps.length}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {animDef.steps.map((st, idx) => {
                const isDone = idx < stepIdx || (idx === stepIdx && finished);
                const isActive = idx === stepIdx && !finished;
                return (
                  <div
                    key={st.id}
                    className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden"
                    title={`${idx + 1}. ${st.titleKo}`}
                  >
                    <div
                      className={`h-full transition-all duration-75 ${
                        isDone
                          ? 'bg-emerald-400'
                          : isActive
                            ? 'bg-sky-400'
                            : 'bg-transparent'
                      }`}
                      style={{
                        width: isDone
                          ? '100%'
                          : isActive
                            ? `${Math.round(stepProgress * 100)}%`
                            : '0%',
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {finished && (
            <div className="rounded-xl bg-emerald-950/75 border border-emerald-500/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>이 공정으로 바뀐 점</span>
                  </div>
                  <p className="text-sm font-bold text-white leading-snug">
                    {animDef.changeSummary}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {!isMiniMode && onSwitchProcess && processId === 'cleaning' && (
                  <button
                    type="button"
                    onClick={() => onSwitchProcess('oxidation')}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors"
                  >
                    <span>열산화(SiO₂) 이어보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {!isMiniMode && onSwitchProcess && processId === 'packaging' && (
                  <button
                    type="button"
                    onClick={() => onSwitchProcess('transistor_ending', true)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-black transition-colors shadow-lg"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>완성된 칩 안으로 확대 · 트랜지스터 보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCloseAndReturn}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold transition-colors shadow-md"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>
                    {processId === 'transistor_ending'
                      ? '최종 결과 보기 · 실습실로'
                      : resumeInModal
                        ? '실습 계속하기'
                        : '실습실로 돌아가기'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Bottom Playback Controls */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors"
              >
                {playing && !finished ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>일시정지</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>{finished ? '처음부터 재생' : '재생'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs sm:text-sm font-bold transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>다시보기</span>
              </button>

              <button
                type="button"
                onClick={handleSkipStep}
                disabled={finished}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-700 disabled:cursor-not-allowed border border-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors"
                title="현재 장면 나레이션을 건너뛰고 다음 장면으로 넘어갑니다"
              >
                <SkipForward className="w-4 h-4" />
                <span>건너뛰기</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl p-1">
              <span className="px-2 text-[11px] font-bold text-slate-400">속도</span>
              {SPEED_OPTIONS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeed(sp)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-colors ${
                    speed === sp
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {sp}배
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
