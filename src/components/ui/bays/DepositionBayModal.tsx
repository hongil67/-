import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gauge,
  Play,
  RotateCw,
  X,
  Zap,
} from 'lucide-react';
import {
  DEPOSITION_BAY_DATA,
  FabBayDefinition,
  SputterStepDef,
} from '../../../data/processSteps';
import { ChampionId } from '../../../data/champions';
import {
  DepositionMethodId,
  MiniSimulationRequest,
} from '../../../data/processAnimations';
import { BayQuizSection } from './BayQuizSection';

interface DepositionBayModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  championId?: ChampionId;
  depositionMethod?: DepositionMethodId;
  onDepositionMethodChange?: (method: DepositionMethodId) => void;
  onCompleteBay: (bayId: FabBayDefinition['id']) => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  onRecordMistake?: () => void;
  safetySlot?: React.ReactNode;
  safetyLocked?: boolean;
  onEquipmentAction?: () => void;
  onClose: () => void;
}

export const DepositionBayModal: React.FC<DepositionBayModalProps> = ({
  bay,
  alreadyCompleted,
  championId,
  depositionMethod = 'pvd',
  onDepositionMethodChange,
  onCompleteBay,
  onTriggerMiniSimulation,
  onQuizAttempt,
  onRecordMistake,
  safetySlot,
  safetyLocked = false,
  onEquipmentAction,
  onClose,
}) => {
  const isSputty = championId === 'sputty';
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;
  const [sputtyPreviewState, setSputtyPreviewState] = useState<'ready' | 'open' | 'used'>('ready');
  const [activeTab, setActiveTab] = useState<'sputter' | 'compare'>('sputter');
  const [practicedMethod, setPracticedMethod] = useState<DepositionMethodId>(depositionMethod);

  const selectPracticedMethod = (m: DepositionMethodId) => {
    setPracticedMethod(m);
    onDepositionMethodChange?.(m);
  };

  // Co-Sputtering 8-step sequence state
  const [completedStepIdx, setCompletedStepIdx] = useState<number>(
    alreadyCompleted ? DEPOSITION_BAY_DATA.sputterSteps.length : 0
  );
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);

  // Step 5: Target material & DC/RF Power Selection
  const [selectedTarget, setSelectedTarget] = useState<'metal' | 'oxide'>('oxide');
  const [powerFeedback, setPowerFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Deposition animation progress (Step 8)
  const [depositing, setDepositing] = useState(false);
  const [filmThicknessPct, setFilmThicknessPct] = useState(
    alreadyCompleted ? 100 : 0
  );

  // CVD vs ALD comparison animation state
  const [aldCycles, setAldCycles] = useState(1);
  const [aldPhase, setAldPhase] = useState<'A' | 'Purge1' | 'B' | 'Purge2'>('A');
  const [cvdRunning, setCvdRunning] = useState(false);
  const [cvdFillPct, setCvdFillPct] = useState(30);

  const steps = DEPOSITION_BAY_DATA.sputterSteps;
  const currentStep: SputterStepDef | undefined = steps[completedStepIdx];
  const sputterDone = completedStepIdx >= steps.length && !depositing;

  useEffect(() => {
    if (!depositing) return;
    const start = Date.now();
    const duration = 1800;
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100);
      setFilmThicknessPct(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        setDepositing(false);
        triggerMiniSimRef.current?.({
          processId: 'deposition',
          depositionMethod: 'pvd',
          stepIds: ['pvd_1', 'pvd_2', 'pvd_3'],
          customTitleKo: '4-1. 스퍼터링 (PVD) 박막 증착',
          withDive: true,
        });
      }
    }, 45);
    return () => window.clearInterval(timer);
  }, [depositing]);

  useEffect(() => {
    if (!cvdRunning) return;
    const start = Date.now();
    const duration = 1400;
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100);
      setCvdFillPct(Math.round(pct));
      if (pct >= 100) {
        window.clearInterval(timer);
        setCvdRunning(false);
        triggerMiniSimRef.current?.({
          processId: 'deposition',
          depositionMethod: 'cvd',
          stepIds: ['cvd_1', 'cvd_2', 'cvd_3'],
          customTitleKo: '4-2. CVD 화학기상증착',
          withDive: true,
        });
      }
    }, 45);
    return () => window.clearInterval(timer);
  }, [cvdRunning]);

  const handleClickSputterStep = (idx: number) => {
    setWrongMsg(null);
    if (idx < completedStepIdx) return;
    if (idx > completedStepIdx) {
      setWrongMsg(steps[completedStepIdx].wrongOrderHint);
      onRecordMistake?.();
      return;
    }

    const step = steps[idx];
    // Step 5 (power_supply) uses the DC / RF selector panel instead of instant advance
    if (step.id === 'power_supply') {
      setWrongMsg('아래 타겟 종류(금속 또는 산화물)에 맞는 DC / RF 전원 버튼을 눌러주세요!');
      return;
    }

    setCompletedStepIdx(idx + 1);
    selectPracticedMethod('pvd');
    if (step.id === 'deposit') {
      setFilmThicknessPct(0);
      setDepositing(true);
    }
  };

  const handleSelectPower = (choice: 'DC' | 'RF') => {
    setWrongMsg(null);
    const rule = DEPOSITION_BAY_DATA.powerRules[selectedTarget];
    if (choice === rule.correctPower) {
      setPowerFeedback({ ok: true, text: rule.correctReason });
      if (completedStepIdx === 4) {
        setCompletedStepIdx(5);
      }
    } else {
      setPowerFeedback({ ok: false, text: rule.wrongReason });
      onRecordMistake?.();
    }
  };

  const handleAdvanceAldPhase = () => {
    selectPracticedMethod('ald');
    if (aldPhase === 'A') setAldPhase('Purge1');
    else if (aldPhase === 'Purge1') setAldPhase('B');
    else if (aldPhase === 'B') setAldPhase('Purge2');
    else {
      setAldPhase('A');
      setAldCycles((c) => (c >= 4 ? 1 : c + 1));
      triggerMiniSimRef.current?.({
        processId: 'deposition',
        depositionMethod: 'ald',
        stepIds: ['ald_1', 'ald_2', 'ald_3', 'ald_4', 'ald_5'],
        customTitleKo: '4-3. ALD 원자층증착 사이클',
        withDive: true,
      });
    }
  };

  const hasVacuum = completedStepIdx >= 2;
  const hasArgon = completedStepIdx >= 3;
  const hasThrottle = completedStepIdx >= 4;
  const hasRotation = completedStepIdx >= 6;
  const hasPlasma = completedStepIdx >= 7;

  const pressureDisplay =
    completedStepIdx === 0
      ? '760 Torr (대기압)'
      : completedStepIdx === 1
        ? '760 Torr (로드락 장입)'
        : completedStepIdx === 2
          ? '1.2 × 10⁻⁶ Torr (고진공)'
          : completedStepIdx === 3
            ? '1.5 × 10⁻² Torr (Ar 주입)'
            : '5.0 mTorr (스로틀 유지)';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={() => {
        if (!depositing) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-indigo-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-700">
                Process 0{bay.order} · {bay.nameEn}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {bay.order}. {bay.nameKo} — Co-Sputtering & CVD / ALD
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-indigo-100"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {safetySlot}

        {/* Mode Tabs */}
        <div className="px-5 pt-3 bg-slate-50 border-b border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('sputter')}
            className={`px-4 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'sputter'
                ? 'bg-white border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            1. 학교 Co-Sputtering(PVD) 조작 실습
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`px-4 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'compare'
                ? 'bg-white border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            2. CVD vs ALD 비교 카드 · 원자층 애니메이션
          </button>
        </div>

        {/* Body */}
        <div
          className="relative p-5 overflow-y-auto space-y-4"
          onClickCapture={() => {
            if (!safetyLocked) onEquipmentAction?.();
          }}
        >
          {safetyLocked && (
            <div className="sticky top-0 z-10 p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 text-center shadow-sm">
              먼저 위 제어반에서 안전 점검(비상 정지 확인 / 해제 · MAIN ON)을 완료해 주세요!
            </div>
          )}
          <div className={safetyLocked ? 'pointer-events-none opacity-45 space-y-4' : 'space-y-4'}>
          {activeTab === 'sputter' ? (
            <>
              {/* Intro Card */}
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs sm:text-sm text-slate-700">
                <strong className="text-indigo-900 block mb-1">
                  {DEPOSITION_BAY_DATA.sputterIntroCard.title}
                </strong>
                {DEPOSITION_BAY_DATA.sputterIntroCard.summary}
              </div>

              {/* Sputty Champion Passive: One-Time 8-Step Sequence Preview */}
              {isSputty && (
                <div className="p-3 rounded-xl bg-sky-950 text-sky-100 border border-sky-400 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-amber-300">
                        스퍼티 패시브 [원자층 레시피 내비]:
                      </strong>{' '}
                      스퍼터링 장비의 8단계 조작 순서를 1회 미리 확인할 수 있습니다.
                    </div>
                    {sputtyPreviewState === 'ready' && (
                      <button
                        type="button"
                        onClick={() => setSputtyPreviewState('open')}
                        className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold shrink-0"
                      >
                        조작 순서 1회 미리보기
                      </button>
                    )}
                    {sputtyPreviewState === 'open' && (
                      <button
                        type="button"
                        onClick={() => setSputtyPreviewState('used')}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-200 font-bold shrink-0"
                      >
                        미리보기 닫기
                      </button>
                    )}
                    {sputtyPreviewState === 'used' && (
                      <span className="text-[11px] font-bold text-sky-300">
                        미리보기 사용 완료 ✓
                      </span>
                    )}
                  </div>

                  {sputtyPreviewState === 'open' && (
                    <div className="p-2.5 rounded-lg bg-slate-900/90 border border-sky-500/40 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                      {steps.map((st) => (
                        <div
                          key={st.id}
                          className="px-2 py-1 rounded-md bg-sky-900/50 border border-sky-500/30 text-sky-100 font-semibold"
                        >
                          {st.order}. {st.titleKo}
                        </div>
                      ))}
                      <div className="col-span-2 sm:col-span-4 text-[11px] text-amber-300 font-bold pt-1">
                        핵심 팁: 5단계 전원 선택은 금속 타겟 = DC / 산화물(절연체) 타겟 = RF!
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Chamber Cross-Section Visualization + Pressure Gauge */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <div className="md:col-span-7 bg-slate-900 rounded-2xl p-3 border border-slate-800 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
                    <span className="font-bold">Co-Sputtering 진공 챔버 단면</span>
                    <span className="font-mono-nums flex items-center gap-1 text-sky-300 font-bold">
                      <Gauge className="w-3.5 h-3.5" />
                      {pressureDisplay}
                    </span>
                  </div>

                  <svg viewBox="0 0 360 185" className="w-full h-44 bg-slate-950 rounded-xl">
                    {/* Chamber Vacuum Cavity */}
                    <rect
                      x="30"
                      y="18"
                      width="300"
                      height="148"
                      rx="8"
                      fill={hasVacuum ? '#0F172A' : '#1E293B'}
                      stroke="#475569"
                      strokeWidth="2"
                    />

                    {/* Purple Plasma Glow when ignited */}
                    {hasPlasma && (
                      <ellipse
                        cx="180"
                        cy="86"
                        rx="115"
                        ry="42"
                        fill="#A855F7"
                        opacity="0.36"
                      />
                    )}

                    {/* Left & Right Angled Co-Sputter Targets */}
                    <polygon
                      points="70,26 126,26 116,44 62,38"
                      fill="#94A3B8"
                      stroke="#E2E8F0"
                    />
                    <text x="95" y="21" textAnchor="middle" fill="#CBD5E1" fontSize="9">
                      금속 타겟 (DC)
                    </text>

                    <polygon
                      points="234,26 290,26 298,38 244,44"
                      fill="#BAE6FD"
                      stroke="#E0F2FE"
                    />
                    <text x="265" y="21" textAnchor="middle" fill="#BAE6FD" fontSize="9">
                      산화물 타겟 (RF)
                    </text>

                    {/* Argon Gas Atoms */}
                    {hasArgon &&
                      [95, 145, 185, 225, 265].map((xPos, i) => (
                        <circle
                          key={i}
                          cx={xPos}
                          cy={62 + (i % 2) * 18}
                          r="4"
                          fill={hasPlasma ? '#E879F9' : '#38BDF8'}
                        />
                      ))}

                    {/* Sputtered Atoms during deposition */}
                    {(depositing || filmThicknessPct > 0) &&
                      [115, 148, 180, 212, 245].map((xPos, i) => (
                        <circle
                          key={i}
                          cx={xPos}
                          cy={depositing ? 78 + ((filmThicknessPct + i * 19) % 45) : 122}
                          r="3"
                          fill="#FBBF24"
                          opacity={depositing ? 0.95 : 0}
                        />
                      ))}

                    {/* Load Lock Gate on Left */}
                    <rect
                      x="24"
                      y="108"
                      width="10"
                      height="36"
                      fill={completedStepIdx >= 1 ? '#10B981' : '#EF4444'}
                    />

                    {/* Rotating Substrate Holder + Wafer */}
                    {completedStepIdx >= 1 && (
                      <g>
                        <rect x="90" y="138" width="180" height="14" rx="3" fill="#64748B" />
                        <rect x="105" y="130" width="150" height="8" rx="2" fill="#475569" />
                        {/* Grown Thin Film Layer */}
                        {filmThicknessPct > 0 && (
                          <rect
                            x="105"
                            y={130 - (filmThicknessPct / 100) * 10}
                            width="150"
                            height={(filmThicknessPct / 100) * 10}
                            fill="#818CF8"
                          />
                        )}
                        {hasRotation && (
                          <text
                            x="180"
                            y="150"
                            textAnchor="middle"
                            fill="#FDE047"
                            fontSize="9"
                            fontWeight="700"
                          >
                            ⟳ 기판 회전 ON (균일 두께)
                          </text>
                        )}
                      </g>
                    )}

                    {/* TMP & Throttle Valve at Bottom Right */}
                    <rect x="292" y="156" width="26" height="16" fill="#475569" />
                    <text x="305" y="167" textAnchor="middle" fill="#E2E8F0" fontSize="8">
                      {hasThrottle ? 'Throttle' : 'TMP'}
                    </text>

                    <text x="180" y="106" textAnchor="middle" fill="#E2E8F0" fontSize="10.5" fontWeight="700">
                      {depositing
                        ? `박막 증착 진행 중 (${Math.round(filmThicknessPct)}%)...`
                        : hasPlasma
                          ? 'Ar⁺ 보라색 플라즈마 점화 완료!'
                          : currentStep
                            ? `다음 단계: ${currentStep.order}. ${currentStep.titleKo}`
                            : 'Co-Sputtering 박막 증착 완료!'}
                    </text>
                  </svg>
                </div>

                {/* 8-Step Sequence Control Panel */}
                <div className="md:col-span-5 flex flex-col gap-1.5">
                  <div className="text-xs font-bold text-slate-700 mb-0.5">
                    장비 조작 순서 (1 → 8단계 순서대로 클릭)
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {steps.map((st, idx) => {
                      const done = idx < completedStepIdx;
                      const active = idx === completedStepIdx;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleClickSputterStep(idx)}
                          className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors flex items-center justify-between gap-2 ${
                            done
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : active
                                ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate">
                            {st.order}. {st.titleKo}
                          </span>
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : active ? (
                            <Play className="w-3.5 h-3.5 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Wrong Order Alert */}
              {wrongMsg && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{wrongMsg}</span>
                </div>
              )}

              {/* Step 5 Interactive DC vs RF Power Selector */}
              {(completedStepIdx === 4 || powerFeedback !== null) && (
                <div className="p-4 rounded-2xl bg-slate-50 border-2 border-indigo-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
                      <Zap className="w-4 h-4 text-indigo-600" />
                      <span>5단계: 타겟 종류에 맞는 전원 선택 (DC vs RF)</span>
                    </div>
                    <div className="flex gap-1.5">
                      {(['oxide', 'metal'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setSelectedTarget(t);
                            setPowerFeedback(null);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            selectedTarget === t
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {t === 'metal' ? '금속 타겟 (Ti/Cu)' : '산화물 절연체 (SiO₂)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs text-slate-700">
                    현재 선택한 타겟:{' '}
                    <strong>{DEPOSITION_BAY_DATA.powerRules[selectedTarget].targetLabel}</strong>
                    {' — '}어떤 전원을 연결할까요?
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSelectPower('DC')}
                      className="py-2.5 px-4 rounded-xl bg-white hover:bg-indigo-50 border-2 border-indigo-200 text-xs sm:text-sm font-bold text-slate-900"
                    >
                      DC 전원 (직류 전원)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPower('RF')}
                      className="py-2.5 px-4 rounded-xl bg-white hover:bg-indigo-50 border-2 border-indigo-200 text-xs sm:text-sm font-bold text-slate-900"
                    >
                      RF 전원 (13.56 MHz 고주파)
                    </button>
                  </div>

                  {powerFeedback && (
                    <div
                      className={`p-3 rounded-xl border text-xs ${
                        powerFeedback.ok
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      {powerFeedback.text}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            /* Tab 2: CVD vs ALD Comparison Cards + Animation */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DEPOSITION_BAY_DATA.methodsComparison.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                  >
                    <div className="text-xs font-extrabold" style={{ color: m.color }}>
                      {m.nameKo}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {m.nameEn}
                    </div>
                    <p className="text-xs text-slate-700 leading-snug">{m.mechanism}</p>
                    <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                      <strong>특징:</strong> {m.stepCoverage}
                    </div>
                  </div>
                ))}
              </div>

              {/* Side-by-Side CVD vs ALD Trench Animation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* CVD */}
                <div className="p-3.5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-2.5">
                  <div className="text-xs font-bold text-indigo-300">
                    CVD (화학기상증착 · 빠른 연속 반응)
                  </div>
                  <svg viewBox="0 0 220 120" className="w-full h-28 bg-slate-950 rounded-lg">
                    {/* Trench U-shape */}
                    <path
                      d="M 20 50 L 75 50 L 75 102 L 145 102 L 145 50 L 200 50 L 200 114 L 20 114 Z"
                      fill="#475569"
                    />
                    {/* CVD layer thicker at top corners, continuous */}
                    <path
                      d={`M 20 ${50 - cvdFillPct * 0.14} L 75 ${50 - cvdFillPct * 0.14} L 75 ${
                        102 - cvdFillPct * 0.08
                      } L 145 ${102 - cvdFillPct * 0.08} L 145 ${50 - cvdFillPct * 0.14} L 200 ${
                        50 - cvdFillPct * 0.14
                      } L 200 50 L 145 50 L 145 102 L 75 102 L 75 50 L 20 50 Z`}
                      fill="#6366F1"
                    />
                    <text x="110" y="22" textAnchor="middle" fill="#A5B4FC" fontSize="10">
                      기체 반응으로 빠르게 두껍게 증착 ({cvdFillPct}%)
                    </text>
                  </svg>
                  <button
                    type="button"
                    disabled={cvdRunning}
                    onClick={() => {
                      selectPracticedMethod('cvd');
                      setCvdFillPct(0);
                      setCvdRunning(true);
                    }}
                    className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold"
                  >
                    {cvdRunning ? 'CVD 증착 중...' : 'CVD 반응 증착 실행'}
                  </button>
                </div>

                {/* ALD */}
                <div className="p-3.5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-sky-300">
                    <span>ALD (원자층 1층씩 쌓기)</span>
                    <span className="font-mono-nums">{aldCycles} Atomic Layers</span>
                  </div>
                  <svg viewBox="0 0 220 120" className="w-full h-28 bg-slate-950 rounded-lg">
                    <path
                      d="M 20 50 L 75 50 L 75 102 L 145 102 L 145 50 L 200 50 L 200 114 L 20 114 Z"
                      fill="#475569"
                    />
                    {/* Render individual atomic layers per cycle */}
                    {Array.from({ length: aldCycles }).map((_, idx) => {
                      const t = (idx + 1) * 4;
                      return (
                        <path
                          key={idx}
                          d={`M 20 ${50 - t} L ${75 + idx * 4} ${50 - t} L ${75 + idx * 4} ${
                            102 - t
                          } L ${145 - idx * 4} ${102 - t} L ${145 - idx * 4} ${50 - t} L 200 ${
                            50 - t
                          }`}
                          fill="none"
                          stroke={idx % 2 === 0 ? '#38BDF8' : '#34D399'}
                          strokeWidth="3.5"
                        />
                      );
                    })}
                    <text x="110" y="22" textAnchor="middle" fill="#7DD3FC" fontSize="9.5" fontWeight="700">
                      현재 단계: {aldPhase === 'A' ? '전구체 A 흡착' : aldPhase === 'Purge1' ? 'N₂ 퍼지' : aldPhase === 'B' ? '반응물 B 결합' : 'N₂ 퍼지 (1층 완성!)'}
                    </text>
                  </svg>
                  <button
                    type="button"
                    onClick={handleAdvanceAldPhase}
                    className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>ALD 다음 사이클 진행 ({aldPhase})</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700">
              완료 시 시뮬레이션으로 볼 증착 방식 선택:
            </span>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'pvd', label: '스퍼터링 (PVD)' },
                  { id: 'cvd', label: 'CVD' },
                  { id: 'ald', label: 'ALD' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectPracticedMethod(m.id)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                    practicedMethod === m.id
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <BayQuizSection
            quiz={DEPOSITION_BAY_DATA.quiz}
            unlocked={sputterDone}
            unlockHint="먼저 1번 탭에서 Co-Sputtering 8단계를 모두 완료해 주세요"
            alreadyCompleted={alreadyCompleted}
            onQuizAttempt={onQuizAttempt}
            onComplete={() => onCompleteBay(bay.id)}
            onClose={onClose}
          />
          </div>
        </div>
      </div>
    </div>
  );
};
