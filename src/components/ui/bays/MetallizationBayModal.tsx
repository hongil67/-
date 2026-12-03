import React, { useEffect, useRef, useState } from 'react';
import { Cable, CheckCircle2, Info, Layers, Play, X } from 'lucide-react';
import { FabBayDefinition, METALLIZATION_DATA } from '../../../data/processSteps';
import { MiniSimulationRequest } from '../../../data/processAnimations';
import { BayQuizSection } from './BayQuizSection';

interface MetallizationBayModalProps {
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

export const MetallizationBayModal: React.FC<MetallizationBayModalProps> = ({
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
  const [running, setRunning] = useState(false);
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;
  // phase 0..100:
  // 0-30: Via holes etched down to N+ and Gate
  // 30-70: Copper fills Vias + Metal 1 + Metal 2 interconnects
  // 70-100: Signal pulses flow through Copper wiring
  const [pct, setPct] = useState(alreadyCompleted ? 100 : 0);

  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const duration = 2400;
    const timer = window.setInterval(() => {
      const next = Math.min(100, ((Date.now() - start) / duration) * 100);
      setPct(next);
      if (next >= 100) {
        window.clearInterval(timer);
        setRunning(false);
        triggerMiniSimRef.current?.({
          processId: 'metallization',
          stepIds: ['metal_1', 'metal_2', 'metal_3', 'metal_4', 'metal_5'],
          customTitleKo: '7. 구리 다마신 배선 & 다층 비아 연결',
          withDive: true,
        });
      }
    }, 45);
    return () => window.clearInterval(timer);
  }, [running]);

  const done = pct >= 100;
  const viaProgress = Math.min(1, pct / 35);
  const cuFillProgress = Math.max(0, Math.min(1, (pct - 30) / 45));
  const m2Progress = Math.max(0, Math.min(1, (pct - 55) / 35));
  const pulsePos = ((pct - 70) / 30) * 100;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={() => {
        if (!running) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-orange-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
              <Cable className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-orange-700">
                Process 0{bay.order} · {bay.nameEn}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {bay.order}. {bay.nameKo} — 구리(Cu) 배선 & 비아(Via)
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-orange-100"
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
          {/* Multilevel Repetition Explanation Card */}
          <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-950">
              <Info className="w-4 h-4 text-orange-600 shrink-0" />
              <span>{METALLIZATION_DATA.cardTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {METALLIZATION_DATA.cardSummary}
            </p>
            <ul className="space-y-1 text-xs text-slate-700 pt-1">
              {METALLIZATION_DATA.repeatCyclePoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="text-[11px] font-mono-nums font-semibold text-orange-800 pt-1">
              {METALLIZATION_DATA.sampleParams}
            </div>
          </div>

          {/* Interactive Copper & Via Cross-Section Animation */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>구리 배선(Cu) & 비아(Via) 소자 연결 단면 애니메이션</span>
              <span className="font-mono-nums text-orange-700">{Math.round(pct)}%</span>
            </div>

            <svg
              viewBox="0 0 400 185"
              className="w-full h-44 rounded-xl bg-slate-900 border border-slate-800"
            >
              {/* Si Substrate + N+ S/D + Gate */}
              <rect x="25" y="138" width="350" height="36" rx="4" fill="#475569" />
              <rect x="55" y="138" width="75" height="20" rx="3" fill="#A855F7" />
              <rect x="270" y="138" width="75" height="20" rx="3" fill="#A855F7" />
              <text x="92" y="152" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                N+ Source
              </text>
              <text x="307" y="152" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                N+ Drain
              </text>

              {/* Planarized ILD Layers */}
              <rect x="25" y="64" width="350" height="74" fill="#0F766E" opacity="0.38" />
              <rect x="25" y="24" width="350" height="40" fill="#0D9488" opacity="0.25" />

              {/* Gate */}
              <rect x="160" y="114" width="80" height="24" rx="2" fill="#F43F5E" />
              <text x="200" y="130" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                Gate
              </text>

              {/* Via Contact Holes Carved into ILD */}
              {viaProgress > 0 && (
                <>
                  <rect x="84" y="64" width="16" height={74 * viaProgress} fill="#020617" />
                  <rect x="192" y="64" width="16" height={50 * viaProgress} fill="#020617" />
                  <rect x="300" y="64" width="16" height={74 * viaProgress} fill="#020617" />
                </>
              )}

              {/* Copper Fill inside Vias & Metal 1 Lines */}
              {cuFillProgress > 0 && (
                <>
                  {/* Vertical Copper Vias */}
                  <rect
                    x="85"
                    y={138 - 74 * cuFillProgress}
                    width="14"
                    height={74 * cuFillProgress}
                    fill="#F97316"
                  />
                  <rect
                    x="193"
                    y={114 - 50 * cuFillProgress}
                    width="14"
                    height={50 * cuFillProgress}
                    fill="#F97316"
                  />
                  <rect
                    x="301"
                    y={138 - 74 * cuFillProgress}
                    width="14"
                    height={74 * cuFillProgress}
                    fill="#F97316"
                  />

                  {/* Metal 1 Horizontal Copper Interconnects */}
                  <rect x="50" y="54" width={85 * cuFillProgress} height="16" rx="3" fill="#FB923C" />
                  <rect x="160" y="54" width={80 * cuFillProgress} height="16" rx="3" fill="#FB923C" />
                  <rect x="265" y="54" width={85 * cuFillProgress} height="16" rx="3" fill="#FB923C" />
                </>
              )}

              {/* Metal 2 Upper Interconnect + Via 2 (Repeating 증착→포토→식각→CMP!) */}
              {m2Progress > 0 && (
                <>
                  <rect
                    x="85"
                    y={54 - 22 * m2Progress}
                    width="14"
                    height={22 * m2Progress}
                    fill="#EA580C"
                  />
                  <rect
                    x="301"
                    y={54 - 22 * m2Progress}
                    width="14"
                    height={22 * m2Progress}
                    fill="#EA580C"
                  />
                  <rect x="55" y="20" width={290 * m2Progress} height="16" rx="3" fill="#FDBA74" />
                  <text x="200" y="31" textAnchor="middle" fill="#7C2D12" fontSize="9.5" fontWeight="800">
                    Metal 2 (증착→포토→식각→CMP 반복 적층!)
                  </text>
                </>
              )}

              {/* Electrical Signal Pulses Flowing when connected */}
              {pct >= 70 && (
                <>
                  <circle
                    cx={92}
                    cy={34 + ((pulsePos * 1.1) % 104)}
                    r="4"
                    fill="#FDE047"
                  />
                  <circle
                    cx={308}
                    cy={34 + ((pulsePos * 1.1) % 104)}
                    r="4"
                    fill="#FDE047"
                  />
                </>
              )}

              <text
                x="200"
                y="12"
                textAnchor="middle"
                fill={done ? '#6EE7B7' : '#FDBA74'}
                fontSize="10.5"
                fontWeight="700"
              >
                {running
                  ? pct < 35
                    ? '1. 절연막에 수직 비아(Via) 구멍 식각 중...'
                    : pct < 70
                      ? '2. 구리(Cu) 채움 & Metal 1/2 배선 형성 중...'
                      : '3. 비아와 배선으로 트랜지스터 전기 신호 연결 완료!'
                  : done
                    ? '다층 구리 배선 및 비아 연결 완료! (전류 신호 정상 흐름)'
                    : '배선 전: 아래 트랜지스터(Source/Gate/Drain)가 아직 연결되지 않음'}
              </text>
            </svg>

            <button
              type="button"
              disabled={running}
              onClick={() => {
                setPct(0);
                setRunning(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white text-xs sm:text-sm font-bold"
            >
              {done ? <CheckCircle2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>
                {running
                  ? '구리 배선 & 비아 형성 중...'
                  : done
                    ? '배선 연결 완료 ✓ (다시 보기)'
                    : '구리 배선(Cu) & 비아(Via) 연결 시작'}
              </span>
            </button>
          </div>

          <BayQuizSection
            quiz={METALLIZATION_DATA.quiz}
            unlocked={done}
            unlockHint="먼저 구리 배선 & 비아 연결 애니메이션을 실행해 주세요"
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
