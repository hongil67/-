import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Cpu, Play, X } from 'lucide-react';
import {
  EDS_TEST_DATA,
  FabBayDefinition,
  WAFER_MAP_DIES,
} from '../../../data/processSteps';
import { MiniSimulationRequest } from '../../../data/processAnimations';
import { BayQuizSection } from './BayQuizSection';

interface EdsTestBayModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  processMistakes: number;
  particleWaferHits?: number;
  onCompleteEds: (yieldPct: number, goodCount: number, totalCount: number) => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  safetySlot?: React.ReactNode;
  safetyLocked?: boolean;
  onEquipmentAction?: () => void;
  onClose: () => void;
}

export const EdsTestBayModal: React.FC<EdsTestBayModalProps> = ({
  bay,
  alreadyCompleted,
  processMistakes,
  particleWaferHits = 0,
  onCompleteEds,
  onTriggerMiniSimulation,
  onQuizAttempt,
  safetySlot,
  safetyLocked = false,
  onEquipmentAction,
  onClose,
}) => {
  const totalDies = WAFER_MAP_DIES.length;
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;

  // Deterministic spread of failed dies proportional to accumulated mistakes & particle wafer contamination
  const failedDieSet = useMemo(() => {
    const defectCount = Math.min(totalDies - 4, processMistakes * 2 + particleWaferHits);
    const set = new Set<number>();
    for (let i = 0; i < defectCount; i++) {
      // Pseudo-random deterministic scatter across the wafer
      const idx = (i * 17 + 5) % totalDies;
      if (!set.has(idx)) {
        set.add(idx);
      } else {
        for (let k = 0; k < totalDies; k++) {
          const fallback = (idx + k) % totalDies;
          if (!set.has(fallback)) {
            set.add(fallback);
            break;
          }
        }
      }
    }
    return set;
  }, [particleWaferHits, processMistakes, totalDies]);

  const goodCount = totalDies - failedDieSet.size;
  const yieldPct = Number(((goodCount / totalDies) * 100).toFixed(1));

  const [scanning, setScanning] = useState(false);
  const [testedCount, setTestedCount] = useState(alreadyCompleted ? totalDies : 0);

  useEffect(() => {
    if (!scanning) return;
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      if (count >= totalDies) {
        window.clearInterval(timer);
        setTestedCount(totalDies);
        setScanning(false);
        triggerMiniSimRef.current?.({
          processId: 'eds_test',
          stepIds: ['eds_1', 'eds_2', 'eds_3'],
          customTitleKo: '9. EDS 프로브 카드 전기 검사',
          withDive: true,
        });
      } else {
        setTestedCount(count);
      }
    }, 65);
    return () => window.clearInterval(timer);
  }, [scanning, totalDies]);

  const scanDone = testedCount >= totalDies;
  const currentDie =
    scanning && testedCount < totalDies ? WAFER_MAP_DIES[testedCount] : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={() => {
        if (!scanning) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-emerald-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-700">
                Process 0{bay.order} · {bay.nameEn}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {bay.order}. {bay.nameKo} — 프로브 카드 & 웨이퍼 맵 수율 측정
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-emerald-100"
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
          {/* Explanation Card */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm text-slate-700 space-y-1">
            <strong className="text-emerald-950 block">{EDS_TEST_DATA.cardTitle}</strong>
            <p className="leading-relaxed">{EDS_TEST_DATA.cardSummary}</p>
            <div className="text-[11px] font-semibold text-emerald-800 pt-0.5">
              {EDS_TEST_DATA.yieldFormulaDesc}
            </div>
          </div>

          {/* Interactive Wafer Map + Probe Card Scanner */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-slate-900 text-white border border-slate-800">
            <div className="md:col-span-6 flex flex-col items-center">
              <div className="text-xs font-bold text-emerald-300 mb-2">
                실시간 웨이퍼 맵 (Wafer Map · {totalDies} Die)
              </div>
              <svg viewBox="0 0 220 220" className="w-52 h-52">
                {/* Silicon Wafer Disk */}
                <circle
                  cx="110"
                  cy="110"
                  r="102"
                  fill="#1E293B"
                  stroke="#64748B"
                  strokeWidth="2.5"
                />
                {/* Wafer Flat Zone Notch */}
                <rect x="96" y="209" width="28" height="4" fill="#0F172A" />

                {/* 44 Dies */}
                {WAFER_MAP_DIES.map((die, idx) => {
                  const x = 30 + die.col * 20;
                  const y = 30 + die.row * 20;
                  const isTested = idx < testedCount;
                  const isFail = failedDieSet.has(idx);
                  const isNow = scanning && idx === testedCount;
                  return (
                    <rect
                      key={die.id}
                      x={x}
                      y={y}
                      width="17"
                      height="17"
                      rx="2"
                      fill={
                        isNow
                          ? '#FDE047'
                          : isTested
                            ? isFail
                              ? '#EF4444'
                              : '#10B981'
                            : '#334155'
                      }
                      stroke={isNow ? '#FFFFFF' : '#0F172A'}
                      strokeWidth={isNow ? 1.8 : 1}
                    />
                  );
                })}

                {/* Moving Probe Card Needle Assembly */}
                {currentDie && (
                  <g
                    transform={`translate(${38 + currentDie.col * 20}, ${
                      38 + currentDie.row * 20
                    })`}
                  >
                    <circle
                      cx="0"
                      cy="0"
                      r="11"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2"
                    />
                    <line x1="-14" y1="-14" x2="-3" y2="-3" stroke="#FBBF24" strokeWidth="2.5" />
                    <line x1="14" y1="-14" x2="3" y2="-3" stroke="#FBBF24" strokeWidth="2.5" />
                  </g>
                )}
              </svg>
              <div className="flex items-center gap-3 text-[11px] mt-1.5 text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                  양품 (Good)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
                  불량 (Fail)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-600 inline-block" />
                  미검사
                </span>
              </div>
            </div>

            {/* Live Yield & Mistake Breakdown */}
            <div className="md:col-span-6 space-y-3">
              <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>검사 진행률</span>
                  <span className="font-mono-nums font-bold text-sky-300">
                    {testedCount} / {totalDies} 칩
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>앞 공정 누적 실수 횟수</span>
                  <span className="font-mono-nums font-bold text-amber-300">
                    {processMistakes}회
                  </span>
                </div>
                {particleWaferHits > 0 && (
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>파티클 몬스터 웨이퍼 오염</span>
                    <span className="font-mono-nums font-bold text-rose-300">
                      {particleWaferHits}회 (-{particleWaferHits}칩)
                    </span>
                  </div>
                )}
                {scanDone && (
                  <>
                    <div className="pt-2 border-t border-slate-700 flex justify-between text-xs">
                      <span className="text-emerald-300 font-bold">양품 / 전체 칩</span>
                      <span className="font-mono-nums font-bold text-white">
                        {goodCount} / {totalDies}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline pt-1">
                      <span className="text-xs font-bold text-slate-200">최종 웨이퍼 수율</span>
                      <span
                        className={`font-mono-nums text-2xl font-extrabold ${
                          yieldPct >= 90
                            ? 'text-emerald-400'
                            : yieldPct >= 75
                              ? 'text-sky-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {yieldPct}%
                      </span>
                    </div>
                  </>
                )}
              </div>

              {(processMistakes > 0 || particleWaferHits > 0) && (
                <div className="p-2.5 rounded-xl bg-amber-950/60 border border-amber-700/60 text-[11px] text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    앞선 공정·퀴즈 실수 {processMistakes}회 및 파티클 오염 {particleWaferHits}회로 인해 빨간색 불량 칩{' '}
                    {failedDieSet.size}개가 검출되었습니다.
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={scanning}
                onClick={() => {
                  setTestedCount(0);
                  setScanning(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                {scanDone ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>
                  {scanning
                    ? '프로브 카드 전기 테스트 중...'
                    : scanDone
                      ? 'EDS 테스트 완료 ✓ (다시 스캔)'
                      : '프로브 카드로 웨이퍼 테스트 시작'}
                </span>
              </button>

              {scanDone && (
                <div className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 shrink-0" />
                  <span>아래 OX 퀴즈를 풀고 완료하면 후공정(패키징)으로 이어집니다!</span>
                </div>
              )}
            </div>
          </div>

          <BayQuizSection
            quiz={EDS_TEST_DATA.quiz}
            unlocked={scanDone}
            unlockHint="먼저 프로브 카드로 44개 칩의 EDS 테스트를 완료해 주세요"
            alreadyCompleted={alreadyCompleted}
            onQuizAttempt={onQuizAttempt}
            onComplete={() => onCompleteEds(yieldPct, goodCount, totalDies)}
            onClose={onClose}
          />
          </div>
        </div>
      </div>
    </div>
  );
};
