import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flame, Info, Scissors, Timer, X } from 'lucide-react';
import {
  AshingGasId,
  ETCHING_BAY_DATA,
  FabBayDefinition,
} from '../../../data/processSteps';
import { ChampionId } from '../../../data/champions';
import { MiniSimulationRequest } from '../../../data/processAnimations';
import { BayQuizSection } from './BayQuizSection';
import { useQuizAssist } from '../QuizAssistContext';

interface EtchingBayModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  championId?: ChampionId;
  onCompleteBay: (bayId: FabBayDefinition['id']) => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  onRecordMistake?: () => void;
  safetySlot?: React.ReactNode;
  safetyLocked?: boolean;
  onEquipmentAction?: () => void;
  onClose: () => void;
}

export const EtchingBayModal: React.FC<EtchingBayModalProps> = ({
  bay,
  alreadyCompleted,
  championId,
  onCompleteBay,
  onTriggerMiniSimulation,
  onQuizAttempt,
  onRecordMistake,
  safetySlot,
  safetyLocked = false,
  onEquipmentAction,
  onClose,
}) => {
  const { timeBoostTokens, consumeTimeBoostToken } = useQuizAssist();
  const isArgon = championId === 'argon';
  const maxEtchSeconds = isArgon ? 20 : 10;
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;

  // Part 1: Wet vs Dry comparison animation + interactive Endpoint Detection (EPD) timer window
  const [etching, setEtching] = useState(false);
  const [etchPct, setEtchPct] = useState(alreadyCompleted ? 100 : 0);
  const [etchCaptured, setEtchCaptured] = useState(alreadyCompleted);
  const [etchTimeLeft, setEtchTimeLeft] = useState<number>(maxEtchSeconds);
  const [etchTimedOut, setEtchTimedOut] = useState(false);

  // Part 2: Plasma Ashing gas selection
  const [selectedGas, setSelectedGas] = useState<AshingGasId>('O2');
  const [ashingGasTested, setAshingGasTested] = useState<AshingGasId | null>(
    alreadyCompleted ? 'O2' : null
  );
  const [ashingRunning, setAshingRunning] = useState(false);

  useEffect(() => {
    if (!etching) return;
    let lastTick = Date.now();
    let elapsedMs = 0;
    const rampDurationMs = 1800;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const dtSec = (now - lastTick) / 1000;
      lastTick = now;
      elapsedMs += dtSec * 1000;
      const pct = Math.min(100, (elapsedMs / rampDurationMs) * 100);
      setEtchPct(pct);
      setEtchTimeLeft((prev) => {
        const next = Math.max(0, prev - dtSec);
        if (next <= 0) {
          window.clearInterval(timer);
          setEtching(false);
          setEtchTimedOut(true);
          onRecordMistake?.();
        }
        return next;
      });
    }, 45);
    return () => window.clearInterval(timer);
  }, [etching, onRecordMistake]);

  useEffect(() => {
    if (!ashingRunning) return;
    const t = window.setTimeout(() => {
      setAshingRunning(false);
      setAshingGasTested(selectedGas);
      if (selectedGas === 'Ar') {
        onRecordMistake?.();
      } else if (selectedGas === 'O2') {
        triggerMiniSimRef.current?.({
          processId: 'etching',
          stepIds: ['etch_3'],
          customTitleKo: '3-2. 산소(O₂) 플라즈마 애싱 (감광액 제거)',
          customChangeSummary:
            '산소 플라즈마가 남은 감광액(PR)을 태워 없애고 수직 패턴이 새겨진 산화막만 남겼습니다.',
          withDive: true,
        });
      }
    }, 950);
    return () => window.clearTimeout(t);
  }, [ashingRunning, selectedGas, onRecordMistake]);

  const etchDone = etchCaptured && etchPct >= 100;
  const prStrippedCleanly = ashingGasTested === 'O2' || alreadyCompleted;
  const currentGasInfo = ETCHING_BAY_DATA.ashingGases.find(
    (g) => g.id === (ashingGasTested ?? selectedGas)
  );

  // Etch depths in SVG units (max 40px oxide thickness from y=70 to y=110)
  const etchDepth = (etchPct / 100) * 40;
  const wetUndercut = (etchPct / 100) * 28; // Sideways isotropic undercut!

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={() => {
        if (!etching && !ashingRunning) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-rose-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-rose-700">
                Process 0{bay.order} · {bay.nameEn}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {bay.order}. {bay.nameKo} — 습식/건식 식각 & 플라즈마 애싱
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-rose-100"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {safetySlot}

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
          {/* Part 1: Side-by-Side Wet vs Dry Comparison Animation */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            {isArgon && (
              <div className="p-2.5 rounded-xl bg-purple-950 text-purple-100 border border-purple-400 text-xs flex items-center justify-between gap-2">
                <span>
                  <strong className="text-amber-300">아르곤 패시브 [이방성 시간 가속]:</strong>{' '}
                  식각 정밀 제어(EPD) 미니게임 제한 시간이 <strong>2배 (10초 → 20초)</strong>로 늘어났습니다!
                </span>
                <span className="font-mono-nums font-bold text-purple-200 shrink-0">
                  20.0s
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                1단계: {ETCHING_BAY_DATA.wetVsDry.title}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {etching && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300 font-mono-nums text-xs font-bold">
                    <Clock className="w-3.5 h-3.5" />
                    {etchTimeLeft.toFixed(1)}s
                  </span>
                )}
                {etching && timeBoostTokens > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (consumeTimeBoostToken()) {
                        setEtchTimeLeft((t) => t + 10);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-extrabold transition-colors"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    <span>시간 +10초 ({timeBoostTokens})</span>
                  </button>
                )}
                {!etching ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEtchPct(0);
                      setEtchCaptured(false);
                      setEtchTimedOut(false);
                      setEtchTimeLeft(maxEtchSeconds);
                      setEtching(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                  >
                    {etchDone
                      ? '다시 식각 비교하기'
                      : `습식 vs 건식 동시에 식각 실행 (${maxEtchSeconds}초 제한)`}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={etchPct < 95}
                    onClick={() => {
                      setEtching(false);
                      setEtchCaptured(true);
                      triggerMiniSimRef.current?.({
                        processId: 'etching',
                        stepIds: ['etch_1', 'etch_2'],
                        customTitleKo: '3-1. 플라즈마 수직 식각 & 습식 언더컷 비교',
                        customChangeSummary:
                          '보라색 플라즈마 이온이 산화막을 아래로 곧게 깎아내어 습식 식각의 언더컷 없이 정밀 패턴을 만들었습니다.',
                        withDive: true,
                      });
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors ${
                      etchPct >= 95
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                        : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    {etchPct >= 95
                      ? '엔드포인트(100%) 포착 · 식각 정지!'
                      : `식각 진행 중 (${Math.round(etchPct)}%)`}
                  </button>
                )}
              </div>
            </div>

            {etchTimedOut && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-xs font-bold text-rose-900">
                제한 시간({maxEtchSeconds}초)이 초과되어 과식각(Over-etch)이 발생했습니다! 다시 실행 버튼을 눌러 정지시켜 주세요.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Left: Wet Etching (Isotropic) */}
              <div className="p-3 rounded-xl bg-slate-900 text-white space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300">
                    {ETCHING_BAY_DATA.wetVsDry.wet.nameKo}
                  </span>
                  <span className="text-[10px] font-bold text-rose-300">
                    {ETCHING_BAY_DATA.wetVsDry.wet.isotropy}
                  </span>
                </div>
                <svg viewBox="0 0 220 135" className="w-full h-32 bg-slate-950 rounded-lg">
                  {/* Si Base */}
                  <rect x="15" y="108" width="190" height="20" fill="#475569" />
                  {/* Oxide Layer */}
                  <rect x="15" y="68" width="190" height="40" fill="#818CF8" />
                  {/* Left & Right etched cavity expanding sideways under PR! */}
                  {etchPct > 0 && (
                    <path
                      d={`M ${80 - wetUndercut} 68 L 140 68 L ${140 + wetUndercut} 68 Q ${
                        140 + wetUndercut * 0.7
                      } ${68 + etchDepth * 0.6} 140 ${68 + etchDepth} L 80 ${
                        68 + etchDepth
                      } Q ${80 - wetUndercut * 0.7} ${68 + etchDepth * 0.6} ${
                        80 - wetUndercut
                      } 68 Z`}
                      fill="#020617"
                    />
                  )}
                  {/* Photoresist Mask on Left & Right */}
                  <rect x="20" y="46" width="60" height="22" fill="#FBBF24" />
                  <rect x="140" y="46" width="60" height="22" fill="#FBBF24" />
                  <text x="110" y="25" textAnchor="middle" fill="#FCA5A5" fontSize="10" fontWeight="700">
                    {etchDone
                      ? '옆으로도 깎여 언더컷(Undercut) 발생!'
                      : '약액이 아래 + 옆으로 동시에 녹임'}
                  </text>
                </svg>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {ETCHING_BAY_DATA.wetVsDry.wet.summary}
                </p>
              </div>

              {/* Right: Dry Plasma Etching (Anisotropic) */}
              <div className="p-3 rounded-xl bg-slate-900 text-white space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-sky-300">
                    {ETCHING_BAY_DATA.wetVsDry.dry.nameKo}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-300">
                    {ETCHING_BAY_DATA.wetVsDry.dry.isotropy}
                  </span>
                </div>
                <svg viewBox="0 0 220 135" className="w-full h-32 bg-slate-950 rounded-lg">
                  <rect x="15" y="108" width="190" height="20" fill="#475569" />
                  <rect x="15" y="68" width="190" height="40" fill="#818CF8" />
                  {/* Vertical Anisotropic Cut */}
                  {etchPct > 0 && (
                    <rect
                      x="80"
                      y="68"
                      width="60"
                      height={etchDepth}
                      fill="#020617"
                    />
                  )}
                  {/* Vertical Plasma Ion Arrows */}
                  {etching &&
                    [92, 110, 128].map((xPos, i) => (
                      <line
                        key={i}
                        x1={xPos}
                        y1="14"
                        x2={xPos}
                        y2={68 + etchDepth}
                        stroke="#E879F9"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                      />
                    ))}
                  {/* Photoresist Mask (Removed after O2 Ashing!) */}
                  {!prStrippedCleanly && (
                    <>
                      <rect x="20" y="46" width="60" height="22" fill="#FBBF24" />
                      <rect x="140" y="46" width="60" height="22" fill="#FBBF24" />
                    </>
                  )}
                  <text
                    x="110"
                    y="25"
                    textAnchor="middle"
                    fill={prStrippedCleanly ? '#6EE7B7' : '#7DD3FC'}
                    fontSize="10"
                    fontWeight="700"
                  >
                    {prStrippedCleanly
                      ? '애싱 완료: 수직 패턴만 깨끗이 남음!'
                      : etchDone
                        ? '아래로만 수직 식각 완료!'
                        : '플라즈마 이온이 수직으로 깎음'}
                  </text>
                </svg>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {ETCHING_BAY_DATA.wetVsDry.dry.summary}
                </p>
              </div>
            </div>
          </div>

          {/* Part 2: Plasma Ashing (Gas Choice: O2 vs N2 vs Ar) */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              etchDone
                ? 'bg-amber-50/50 border-amber-200'
                : 'bg-slate-50 border-slate-200 opacity-75'
            }`}
          >
            <div className="flex items-start gap-2 text-xs text-slate-700">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">
                  2단계: 플라즈마 애싱 (Plasma Ashing)으로 남은 감광액(PR) 제거
                </strong>
                <p className="mt-0.5 leading-relaxed">{ETCHING_BAY_DATA.ashingIntro}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ETCHING_BAY_DATA.ashingGases.map((gas) => (
                <button
                  key={gas.id}
                  type="button"
                  disabled={!etchDone || ashingRunning}
                  onClick={() => setSelectedGas(gas.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    selectedGas === gas.id
                      ? 'bg-white border-amber-500 ring-1 ring-amber-500'
                      : 'bg-white/80 border-slate-200 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-900">
                    <span>{gas.nameKo}</span>
                    <span className="text-[10px] text-amber-700">{gas.badge}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                    {gas.summary}
                  </p>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={!etchDone || ashingRunning}
                onClick={() => setAshingRunning(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold"
              >
                <Flame className="w-4 h-4" />
                <span>
                  {ashingRunning
                    ? `${selectedGas} 플라즈마 애싱 가동 중...`
                    : `${selectedGas} 가스로 감광액 애싱 실행`}
                </span>
              </button>

              {ashingGasTested && currentGasInfo && (
                <div
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                    ashingGasTested === 'O2'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {ashingGasTested === 'O2' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <span>
                    {currentGasInfo.nameKo}: {currentGasInfo.effectLabel} (
                    {currentGasInfo.damageRisk})
                  </span>
                </div>
              )}
            </div>
          </div>

          <BayQuizSection
            quiz={ETCHING_BAY_DATA.quiz}
            unlocked={etchDone && prStrippedCleanly}
            unlockHint="습식/건식 식각을 비교하고 산소(O₂) 애싱으로 감광액을 제거해 주세요"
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
