import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Disc, Info, X } from 'lucide-react';
import { CMP_DATA, FabBayDefinition } from '../../../data/processSteps';
import { MiniSimulationRequest } from '../../../data/processAnimations';
import { BayQuizSection } from './BayQuizSection';

interface CmpBayModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  onCompleteBay: (bayId: FabBayDefinition['id']) => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  safetySlot?: React.ReactNode;
  safetyLocked?: boolean;
  onEquipmentAction?: () => void;
  onClose: () => void;
}

export const CmpBayModal: React.FC<CmpBayModalProps> = ({
  bay,
  alreadyCompleted,
  onCompleteBay,
  onTriggerMiniSimulation,
  onQuizAttempt,
  safetySlot,
  safetyLocked = false,
  onEquipmentAction,
  onClose,
}) => {
  const [polishing, setPolishing] = useState(false);
  const [pct, setPct] = useState(alreadyCompleted ? 100 : 0);
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;

  useEffect(() => {
    if (!polishing) return;
    const start = Date.now();
    const duration = 2000;
    const timer = window.setInterval(() => {
      const next = Math.min(100, ((Date.now() - start) / duration) * 100);
      setPct(next);
      if (next >= 100) {
        window.clearInterval(timer);
        setPolishing(false);
        triggerMiniSimRef.current?.({
          processId: 'cmp',
          stepIds: ['cmp_1', 'cmp_2', 'cmp_3'],
          customTitleKo: '6. CMP 패드 & 슬러리 평탄화',
          withDive: true,
        });
      }
    }, 45);
    return () => window.clearInterval(timer);
  }, [polishing]);

  const done = pct >= 100;
  // Smoothly flatten bumpy peaks from 26px down to 0px
  const bumpHeight = (1 - pct / 100) * 24;
  const padOffsetX = polishing ? Math.sin(pct * 0.45) * 18 : 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={() => {
        if (!polishing) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-teal-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <Disc className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-teal-700">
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
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-teal-100"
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
          <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-teal-900">
              <Info className="w-4 h-4 text-teal-600 shrink-0" />
              <span>{CMP_DATA.cardTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {CMP_DATA.cardSummary}
            </p>
            <ul className="space-y-1 text-xs text-slate-700 pt-1">
              {CMP_DATA.mechanicsPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="font-bold text-teal-600">•</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="text-[11px] font-mono-nums font-semibold text-teal-800 pt-1">
              {CMP_DATA.sampleParams}
            </div>
          </div>

          {/* Interactive CMP Polishing Animation */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>패드 회전 + 슬러리 평탄화 단면 애니메이션</span>
              <span className="font-mono-nums text-teal-700">
                표면 단차: {Math.round((1 - pct / 100) * 117 + 3)} nm
              </span>
            </div>

            <svg
              viewBox="0 0 400 165"
              className="w-full h-40 rounded-xl bg-slate-900 border border-slate-800"
            >
              {/* Rotating Polishing Pad lowering & oscillating across bumps */}
              <g transform={`translate(${padOffsetX}, ${28 - bumpHeight * 0.4})`}>
                <rect x="45" y="12" width="310" height="16" rx="4" fill="#CBD5E1" />
                <rect x="45" y="28" width="310" height="10" rx="2" fill="#5EEAD4" />
                <text x="200" y="23" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="800">
                  {polishing ? '⟳ 회전 연마 패드 (Polishing Pad)' : '연마 패드 (Polishing Pad)'}
                </text>
              </g>

              {/* Slurry Abrasive Particles */}
              {polishing &&
                [80, 130, 180, 230, 280, 320].map((xPos, i) => (
                  <circle
                    key={i}
                    cx={xPos + Math.sin(pct * 0.4 + i) * 10}
                    cy={64 - bumpHeight * 0.4}
                    r="3.2"
                    fill="#38BDF8"
                  />
                ))}

              {/* Silicon Substrate + Gate Structures Beneath ILD */}
              <rect x="30" y="118" width="340" height="32" rx="4" fill="#475569" />
              <rect x="80" y="96" width="55" height="22" fill="#F43F5E" />
              <rect x="172" y="96" width="55" height="22" fill="#F43F5E" />
              <rect x="265" y="96" width="55" height="22" fill="#F43F5E" />

              {/* Bumpy ILD Layer progressively flattening to flat y=74 */}
              <path
                d={`M 30 74 L 70 74 Q 107 ${74 - bumpHeight} 145 74 L 165 74 Q 200 ${
                  74 - bumpHeight
                } 235 74 L 255 74 Q 292 ${74 - bumpHeight} 330 74 L 370 74 L 370 118 L 30 118 Z`}
                fill="#14B8A6"
                opacity="0.62"
              />
              {done && (
                <line x1="30" y1="74" x2="370" y2="74" stroke="#5EEAD4" strokeWidth="3" />
              )}

              <text
                x="200"
                y="142"
                textAnchor="middle"
                fill={done ? '#6EE7B7' : '#E2E8F0'}
                fontSize="11"
                fontWeight="700"
              >
                {polishing
                  ? '슬러리 화학 반응 + 패드 마찰로 튀어나온 단차 연마 중...'
                  : done
                    ? 'CMP 평탄화 완료! 거울처럼 평평해진 표면 (< 3 nm)'
                    : '연마 전: 아래 소자 모양을 따라 표면이 울퉁불퉁함'}
              </text>
            </svg>

            <button
              type="button"
              disabled={polishing}
              onClick={() => {
                setPct(0);
                setPolishing(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white text-xs sm:text-sm font-bold"
            >
              {done ? <CheckCircle2 className="w-4 h-4" /> : <Disc className="w-4 h-4" />}
              <span>
                {polishing
                  ? 'CMP 연마 진행 중...'
                  : done
                    ? '평탄화 완료 ✓ (다시 연마하기)'
                    : '패드 회전 & 슬러리 CMP 연마 시작'}
              </span>
            </button>
          </div>

          <BayQuizSection
            quiz={CMP_DATA.quiz}
            unlocked={done}
            unlockHint="먼저 CMP 패드 연마 공정을 실행해 주세요"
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
