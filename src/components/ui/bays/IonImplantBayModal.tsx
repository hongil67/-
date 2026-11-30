import React, { useEffect, useState } from 'react';
import { Atom, CheckCircle2, Flame, Info, X } from 'lucide-react';
import { FabBayDefinition, ION_IMPLANT_DATA } from '../../../data/processSteps';
import { BayQuizSection } from './BayQuizSection';

interface IonImplantBayModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  onCompleteBay: (bayId: FabBayDefinition['id']) => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  safetySlot?: React.ReactNode;
  safetyLocked?: boolean;
  onEquipmentAction?: () => void;
  onClose: () => void;
}

export const IonImplantBayModal: React.FC<IonImplantBayModalProps> = ({
  bay,
  alreadyCompleted,
  onCompleteBay,
  onQuizAttempt,
  safetySlot,
  safetyLocked = false,
  onEquipmentAction,
  onClose,
}) => {
  const [dopantId, setDopantId] = useState<'P' | 'B'>('P');
  const [energyKev, setEnergyKev] = useState<number>(ION_IMPLANT_DATA.defaultEnergyKev);
  const [implanting, setImplanting] = useState(false);
  const [implanted, setImplanted] = useState(alreadyCompleted);
  const [annealing, setAnnealing] = useState(false);
  const [annealed, setAnnealed] = useState(alreadyCompleted);

  useEffect(() => {
    if (!implanting) return;
    const t = window.setTimeout(() => {
      setImplanting(false);
      setImplanted(true);
      setAnnealed(false);
    }, 1000);
    return () => window.clearTimeout(t);
  }, [implanting]);

  useEffect(() => {
    if (!annealing) return;
    const t = window.setTimeout(() => {
      setAnnealing(false);
      setAnnealed(true);
    }, 1000);
    return () => window.clearTimeout(t);
  }, [annealing]);

  const activeDopant =
    ION_IMPLANT_DATA.dopants.find((d) => d.id === dopantId) ??
    ION_IMPLANT_DATA.dopants[0];

  // Map energy (10..120 keV) -> Silicon penetration depth offset (12..62 px below y=64)
  const depthRatio =
    (energyKev - ION_IMPLANT_DATA.energyMinKev) /
    (ION_IMPLANT_DATA.energyMaxKev - ION_IMPLANT_DATA.energyMinKev);
  const targetDepthY = 74 + depthRatio * 46;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={() => {
        if (!implanting && !annealing) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-purple-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
              <Atom className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-purple-700">
                Process 0{bay.order} · {bay.nameEn}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {bay.order}. {bay.nameKo} — 도핑 & 어닐링(열처리)
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-purple-100"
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
          {/* Intro Card */}
          <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 text-xs sm:text-sm text-slate-700">
            <strong className="text-purple-950 block mb-1">
              {ION_IMPLANT_DATA.cardTitle}
            </strong>
            {ION_IMPLANT_DATA.cardSummary}
          </div>

          {/* Interactive Beam + Energy Slider */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {ION_IMPLANT_DATA.dopants.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDopantId(d.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      dopantId === d.id
                        ? 'bg-purple-600 border-purple-600 text-white'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <span className="font-mono-nums text-xs font-bold text-purple-700">
                가속 에너지: {energyKev} keV (예상 깊이 약 {Math.round(energyKev * 1.4)} nm)
              </span>
            </div>

            <svg
              viewBox="0 0 400 160"
              className="w-full h-40 rounded-xl bg-slate-900 border border-slate-800"
            >
              {/* Annealing Warm Glow */}
              {annealing && (
                <rect x="20" y="54" width="360" height="96" rx="6" fill="#F97316" opacity="0.28" />
              )}

              {/* Silicon Substrate */}
              <rect x="30" y="64" width="340" height="80" rx="4" fill="#334155" />

              {/* Gate Mask Blocking Center Channel */}
              <rect x="155" y="34" width="90" height="30" rx="2" fill="#F43F5E" />
              <text x="200" y="53" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
                게이트 (차단 마스크)
              </text>

              {/* Predicted Depth Guide Line */}
              <line
                x1="35"
                y1={targetDepthY}
                x2="150"
                y2={targetDepthY}
                stroke="#94A3B8"
                strokeDasharray="4 3"
                strokeWidth="1"
              />
              <line
                x1="250"
                y1={targetDepthY}
                x2="365"
                y2={targetDepthY}
                stroke="#94A3B8"
                strokeDasharray="4 3"
                strokeWidth="1"
              />

              {/* Accelerating Ion Beam Streaks */}
              {implanting &&
                [60, 95, 130, 270, 305, 340].map((xPos, i) => (
                  <line
                    key={i}
                    x1={xPos}
                    y1="8"
                    x2={xPos}
                    y2={targetDepthY}
                    stroke={activeDopant.color}
                    strokeWidth="3"
                    strokeDasharray="6 4"
                  />
                ))}

              {/* Implanted Doped Junction Zones (Left Source & Right Drain) */}
              {implanted && (
                <>
                  <rect
                    x="45"
                    y={targetDepthY - 12}
                    width="95"
                    height="24"
                    rx="10"
                    fill={activeDopant.color}
                    opacity={annealed ? 0.92 : 0.6}
                  />
                  <rect
                    x="260"
                    y={targetDepthY - 12}
                    width="95"
                    height="24"
                    rx="10"
                    fill={activeDopant.color}
                    opacity={annealed ? 0.92 : 0.6}
                  />

                  {/* Lattice Damage X Marks before Annealing */}
                  {!annealed &&
                    [62, 92, 118, 278, 308, 334].map((xPos, i) => (
                      <text
                        key={i}
                        x={xPos}
                        y={targetDepthY + 4}
                        textAnchor="middle"
                        fill="#FCA5A5"
                        fontSize="11"
                        fontWeight="800"
                      >
                        ✕
                      </text>
                    ))}
                </>
              )}

              <text
                x="200"
                y="22"
                textAnchor="middle"
                fill={annealed ? '#6EE7B7' : '#E9D5FF'}
                fontSize="11"
                fontWeight="700"
              >
                {implanting
                  ? `고전압(${energyKev} keV)으로 ${activeDopant.id}⁺ 이온 쏘는 중...`
                  : annealing
                    ? '고온 열처리(어닐링)로 결정 결함 회복 & 도펀트 활성화 중...'
                    : annealed
                      ? '어닐링 완료! 격자 결함 회복 및 N+/P+ 도핑 활성화 완료'
                      : implanted
                        ? '이온주입 완료 (붉은 ✕ 표시: 충돌로 깨진 실리콘 격자 결함 존재)'
                        : '슬라이더로 에너지를 조절해 주입 깊이를 정하고 이온을 쏘세요'}
              </text>
            </svg>

            {/* Energy Slider */}
            <div className="space-y-1">
              <input
                type="range"
                min={ION_IMPLANT_DATA.energyMinKev}
                max={ION_IMPLANT_DATA.energyMaxKev}
                step={5}
                value={energyKev}
                onChange={(e) => {
                  setEnergyKev(Number(e.target.value));
                  setImplanted(false);
                  setAnnealed(false);
                }}
                className="w-full accent-purple-600"
              />
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>10 keV (표면 얕게 주입)</span>
                <span>60 keV (중간 깊이)</span>
                <span>120 keV (깊숙이 주입)</span>
              </div>
            </div>

            {/* Action Buttons: Step 1 Implant -> Step 2 Anneal */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={implanting || annealing}
                onClick={() => setImplanting(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white text-xs sm:text-sm font-bold"
              >
                <Atom className="w-4 h-4" />
                <span>
                  {implanting
                    ? '이온주입 중...'
                    : implanted
                      ? '이온주입 다시 실행'
                      : '1. 이온 빔 가속 주입 시작'}
                </span>
              </button>

              <button
                type="button"
                disabled={!implanted || annealing}
                onClick={() => setAnnealing(true)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                  annealed
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : !implanted
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-orange-600 hover:bg-orange-700 text-white'
                }`}
              >
                {annealed ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Flame className="w-4 h-4" />
                )}
                <span>
                  {annealing
                    ? '열처리(어닐링) 중...'
                    : annealed
                      ? '2. 열처리(어닐링) 완료 ✓'
                      : '2. 열처리(어닐링)로 결함 회복·활성화'}
                </span>
              </button>
            </div>
          </div>

          {/* Annealing Explanation Card */}
          <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 space-y-1.5 text-xs text-slate-700">
            <div className="flex items-center gap-1.5 font-extrabold text-orange-900">
              <Info className="w-4 h-4 text-orange-600 shrink-0" />
              <span>{ION_IMPLANT_DATA.annealingTitle}</span>
            </div>
            {ION_IMPLANT_DATA.annealingPoints.map((pt, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <span className="font-bold text-orange-600">•</span>
                <span>{pt}</span>
              </div>
            ))}
          </div>

          <BayQuizSection
            quiz={ION_IMPLANT_DATA.quiz}
            unlocked={implanted && annealed}
            unlockHint="먼저 이온주입과 열처리(어닐링)를 순서대로 실행해 주세요"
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
