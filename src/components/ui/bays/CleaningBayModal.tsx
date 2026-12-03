import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Droplets, Info, Sparkles, X } from 'lucide-react';
import { CLEANING_BAY_DATA, FabBayDefinition } from '../../../data/processSteps';
import { ChampionId } from '../../../data/champions';
import { MiniSimulationRequest } from '../../../data/processAnimations';
import { BayQuizSection } from './BayQuizSection';

interface CleaningBayModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  championId?: ChampionId;
  onCompleteBay: (bayId: FabBayDefinition['id']) => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  safetySlot?: React.ReactNode;
  safetyLocked?: boolean;
  onEquipmentAction?: () => void;
  onClose: () => void;
}

export const CleaningBayModal: React.FC<CleaningBayModalProps> = ({
  bay,
  alreadyCompleted,
  championId,
  onCompleteBay,
  onTriggerMiniSimulation,
  onQuizAttempt,
  safetySlot,
  safetyLocked = false,
  onEquipmentAction,
  onClose,
}) => {
  const isHepa = championId === 'hepa';
  const [washing, setWashing] = useState(false);
  const [progress, setProgress] = useState(alreadyCompleted ? 100 : 0);
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;

  useEffect(() => {
    if (!washing) return;
    const start = Date.now();
    const duration = isHepa ? 850 : 1800;
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        setWashing(false);
        triggerMiniSimRef.current?.({
          processId: 'cleaning',
          stepIds: ['clean_2', 'clean_3'],
          customTitleKo: '1. 초순수(UPW) 웨이퍼 세정',
          customChangeSummary:
            '초순수와 세정액으로 웨이퍼 표면의 미세 먼지와 자연 산화막을 말끔히 제거했습니다.',
          withDive: true,
        });
      }
    }, 35);
    return () => window.clearInterval(timer);
  }, [isHepa, washing]);

  const cleaned = progress >= 100;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={() => {
        if (!washing) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-sky-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-sky-700">
                Process 0{bay.order} · {bay.nameEn}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {bay.order}. {bay.nameKo} — {bay.equipmentName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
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
          {/* Easy Explanation Card */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-800">
              <Info className="w-4 h-4 shrink-0" />
              <span>{CLEANING_BAY_DATA.cardTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {CLEANING_BAY_DATA.cardSummary}
            </p>
            <ul className="space-y-1 text-xs text-slate-700 pt-1">
              {CLEANING_BAY_DATA.interStepPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-sky-600 font-bold">•</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="text-[11px] font-mono-nums font-semibold text-sky-800 pt-1">
              {CLEANING_BAY_DATA.sampleParams}
            </div>
          </div>

          {isHepa && (
            <div className="p-2.5 rounded-xl bg-cyan-950 text-cyan-100 border border-cyan-400 text-xs flex items-center justify-between gap-2">
              <span>
                <strong className="text-amber-300">헤파 패시브 [울파 돌풍 정화]:</strong>{' '}
                초순수 세정 및 클린룸 파티클 몬스터 처치 속도가 <strong>2배</strong> 빨라집니다!
              </span>
              <span className="font-mono-nums font-bold text-cyan-300 shrink-0">
                2x SPEED
              </span>
            </div>
          )}

          {/* Interactive Cross-Section Cleaning Animation */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>웨이퍼 표면 세정 단면 애니메이션 (UPW 초순수 세정)</span>
              <span className="font-mono-nums text-sky-700">
                {Math.round(progress)}%
              </span>
            </div>

            <svg
              viewBox="0 0 400 155"
              className="w-full h-36 rounded-xl bg-slate-900 border border-slate-800"
            >
              {/* UPW Spray Nozzle */}
              <rect x="172" y="8" width="56" height="14" rx="4" fill="#94A3B8" />
              {washing && (
                <g opacity="0.85">
                  {[160, 180, 200, 220, 240].map((xEnd, i) => (
                    <line
                      key={i}
                      x1="200"
                      y1="22"
                      x2={xEnd + Math.sin(progress * 0.25 + i) * 8}
                      y2="92"
                      stroke="#38BDF8"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                  ))}
                  {/* Sweeping Water Sheet */}
                  <rect
                    x="35"
                    y="88"
                    width="330"
                    height="8"
                    rx="4"
                    fill="#38BDF8"
                    opacity="0.6"
                  />
                </g>
              )}

              {/* Silicon Substrate */}
              <rect x="35" y="102" width="330" height="34" rx="4" fill="#475569" />
              <text
                x="200"
                y="124"
                textAnchor="middle"
                fill="#E2E8F0"
                fontSize="11"
                fontWeight="700"
              >
                실리콘 웨이퍼 기판 (Si Substrate)
              </text>

              {/* Thin Native Oxide / Contamination Film fading out */}
              <rect
                x="35"
                y="95"
                width="330"
                height="7"
                fill="#A16207"
                opacity={Math.max(0, 1 - progress / 85)}
              />

              {/* Dust Particles & Organic Residue Washing Away */}
              {[70, 125, 185, 245, 310].map((px, i) => {
                const lift = (progress / 100) * 55;
                const slide = (i % 2 === 0 ? -1 : 1) * (progress / 100) * 45;
                const op = Math.max(0, 1 - progress / 90);
                return (
                  <circle
                    key={i}
                    cx={px + slide}
                    cy={92 - Math.sin((progress / 100) * Math.PI) * 18 - lift * 0.1}
                    r="5"
                    fill="#F59E0B"
                    opacity={op}
                  />
                );
              })}

              {/* Clean Surface Sheen after wash */}
              {cleaned && (
                <rect x="35" y="98" width="330" height="4" fill="#38BDF8" />
              )}

              <text
                x="200"
                y="54"
                textAnchor="middle"
                fill={cleaned ? '#34D399' : '#FDE047'}
                fontSize="11.5"
                fontWeight="700"
              >
                {washing
                  ? '초순수(UPW)와 세정액으로 불순물·자연산화막 제거 중...'
                  : cleaned
                    ? '세정 완료! 먼지·산화막이 제거된 초청정 표면'
                    : '세정 전: 표면에 미세 먼지(주황)와 자연 산화막 존재'}
              </text>
            </svg>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={washing}
                onClick={() => {
                  setProgress(0);
                  setWashing(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                {cleaned ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {washing
                    ? '초순수 세정 진행 중...'
                    : cleaned
                      ? '세정 완료 ✓ (다시 세정하기)'
                      : '초순수(UPW) 세정 장비 가동'}
                </span>
              </button>
              <span className="text-xs text-slate-500">
                모든 공정 전후 반복 필수!
              </span>
            </div>
          </div>

          <BayQuizSection
            quiz={CLEANING_BAY_DATA.quiz}
            unlocked={cleaned}
            unlockHint="먼저 위 세정 장비를 가동해 주세요"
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
