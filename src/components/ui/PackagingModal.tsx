import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Cpu, Package, Sparkles, X } from 'lucide-react';
import { PACKAGING_DATA } from '../../data/processSteps';
import { MiniSimulationRequest } from '../../data/processAnimations';

interface PackagingModalProps {
  alreadyCompleted: boolean;
  onCompletePackaging: () => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onClose: () => void;
}

const PACKAGING_MINI_SIM_MAP: Record<
  string,
  { stepId: string; titleKo: string; summary: string }
> = {
  dicing: {
    stepId: 'pack_1',
    titleKo: '10-1. 웨이퍼 다이싱 (Wafer Dicing)',
    summary: '다이아몬드 다이싱 블레이드가 절단선을 따라 웨이퍼를 개별 칩 단위로 잘라냈습니다.',
  },
  die_attach: {
    stepId: 'pack_2',
    titleKo: '10-2. 다이 어태치 (Die Attach)',
    summary: '잘라낸 양품 칩을 패키지 기판 중앙에 접착 필름으로 단단히 부착했습니다.',
  },
  interconnect: {
    stepId: 'pack_3',
    titleKo: '10-3. 와이어 본딩 (Wire Bonding)',
    summary: '가느다란 금선(Au)이 아치 모양으로 칩 패드와 패키지 기판 단자를 연결했습니다.',
  },
  molding: {
    stepId: 'pack_4',
    titleKo: '10-4. 에폭시 몰딩 (EMC Molding)',
    summary: '검은 몰딩 수지(EMC)가 칩과 금선을 밀봉해 완제품 반도체 패키지가 완성되었습니다.',
  },
};

export const PackagingModal: React.FC<PackagingModalProps> = ({
  alreadyCompleted,
  onCompletePackaging,
  onTriggerMiniSimulation,
  onClose,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [stepCompleted, setStepCompleted] = useState(alreadyCompleted);
  const [bondType, setBondType] = useState<'wire' | 'bump'>('wire');
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;

  const steps = PACKAGING_DATA.steps;
  const currentStep = steps[stepIdx];

  useEffect(() => {
    if (!animating) return;
    const activeId = currentStep.id;
    const t = window.setTimeout(() => {
      setAnimating(false);
      setStepCompleted(true);
      const miniInfo = PACKAGING_MINI_SIM_MAP[activeId];
      if (miniInfo) {
        triggerMiniSimRef.current?.({
          processId: 'packaging',
          stepIds: [miniInfo.stepId],
          customTitleKo: miniInfo.titleKo,
          customChangeSummary: miniInfo.summary,
          withDive: true,
        });
      }
    }, 950);
    return () => window.clearTimeout(t);
  }, [animating, currentStep.id]);

  const handleRunStep = () => {
    setStepCompleted(false);
    setAnimating(true);
  };

  const handleNext = () => {
    if (stepIdx < steps.length - 1) {
      setStepIdx((i) => i + 1);
      setStepCompleted(alreadyCompleted);
    } else {
      onCompletePackaging();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/55"
      onClick={() => {
        if (!animating) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-sky-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-sky-700">
                Back-End Packaging {stepIdx + 1}/5 · {currentStep.nameEn}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                반도체 패키징 — {currentStep.order}. {currentStep.nameKo}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-sky-100"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5-Step Progress Pills */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
          {steps.map((st, idx) => {
            const done = idx < stepIdx || (idx === stepIdx && stepCompleted);
            const active = idx === stepIdx;
            return (
              <div
                key={st.id}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border ${
                  done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : active
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-white border-slate-200 text-slate-400'
                }`}
              >
                {st.order}. {st.nameKo.split(' ')[0]}
              </div>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 text-xs sm:text-sm text-slate-700">
            <strong className="text-slate-900">{currentStep.nameKo}: </strong>
            {currentStep.summary}
          </div>

          {/* Step 3 Toggle: Wire Bonding vs Flip-Chip Bump */}
          {currentStep.id === 'interconnect' && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setBondType('wire')}
                className={`py-2 px-3 rounded-lg text-xs font-bold ${
                  bondType === 'wire'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                와이어 본딩 (Au Wire Bonding)
              </button>
              <button
                type="button"
                onClick={() => setBondType('bump')}
                className={`py-2 px-3 rounded-lg text-xs font-bold ${
                  bondType === 'bump'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                플립칩 범프 연결 (Flip-Chip Bump)
              </button>
            </div>
          )}

          {/* Visual Animation Viewport */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <svg viewBox="0 0 400 175" className="w-full h-44 bg-slate-950 rounded-xl">
              {/* STEP 1: Wafer Dicing */}
              {currentStep.id === 'dicing' && (
                <g>
                  <circle cx="200" cy="96" r="62" fill="#334155" stroke="#64748B" strokeWidth="2" />
                  {/* Grid cut lines */}
                  {[-36, -12, 12, 36].map((off, i) => (
                    <g key={i} opacity={stepCompleted || animating ? 0.9 : 0.25}>
                      <line
                        x1={200 + off}
                        y1="38"
                        x2={200 + off}
                        y2="154"
                        stroke="#38BDF8"
                        strokeWidth={stepCompleted ? 2 : 1.5}
                      />
                      <line
                        x1="142"
                        y1={96 + off}
                        x2="258"
                        y2={96 + off}
                        stroke="#38BDF8"
                        strokeWidth={stepCompleted ? 2 : 1.5}
                      />
                    </g>
                  ))}
                  {/* Diamond Saw Blade */}
                  {animating && (
                    <g>
                      <circle cx="200" cy="50" r="18" fill="#E2E8F0" stroke="#38BDF8" strokeWidth="2" />
                      <line x1="200" y1="20" x2="200" y2="155" stroke="#FDE047" strokeWidth="2" strokeDasharray="5 3" />
                    </g>
                  )}
                  <text x="200" y="20" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="700">
                    {animating
                      ? '다이아몬드 블레이드로 칩 조각 절단 중...'
                      : stepCompleted
                        ? '웨이퍼 다이싱 완료! 개별 칩(Die)으로 분리됨'
                        : '절단선을 따라 원형 웨이퍼를 개별 칩으로 자릅니다'}
                  </text>
                </g>
              )}

              {/* STEP 2: Die Attach */}
              {currentStep.id === 'die_attach' && (
                <g>
                  {/* Leadframe / Package Substrate */}
                  <rect x="60" y="122" width="280" height="22" rx="4" fill="#10B981" opacity="0.65" />
                  <rect x="90" y="114" width="220" height="8" fill="#64748B" />
                  {/* Good Die lowering onto Substrate */}
                  <rect
                    x="145"
                    y={stepCompleted ? 76 : animating ? 54 : 26}
                    width="110"
                    height="38"
                    rx="3"
                    fill="#34D399"
                    stroke="#A7F3D0"
                    strokeWidth="1.5"
                  />
                  <text
                    x="200"
                    y={stepCompleted ? 99 : animating ? 77 : 49}
                    textAnchor="middle"
                    fill="#064E3B"
                    fontSize="10.5"
                    fontWeight="800"
                  >
                    Good Die (양품 칩)
                  </text>
                  <text x="200" y="162" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontWeight="700">
                    {stepCompleted
                      ? '다이 어태치 완료: 기판 위에 양품 칩 고정!'
                      : '양품 칩을 패키지 기판(Substrate) 중앙에 부착합니다'}
                  </text>
                </g>
              )}

              {/* STEP 3: Wire Bonding vs Flip-Chip Bump */}
              {currentStep.id === 'interconnect' && (
                <g>
                  <rect x="55" y="122" width="290" height="22" rx="4" fill="#0D9488" />
                  {/* External Leads */}
                  <rect x="45" y="114" width="40" height="8" fill="#FBBF24" />
                  <rect x="315" y="114" width="40" height="8" fill="#FBBF24" />

                  {bondType === 'wire' ? (
                    <>
                      <rect x="135" y="84" width="130" height="38" rx="3" fill="#34D399" />
                      <text x="200" y="106" textAnchor="middle" fill="#064E3B" fontSize="10" fontWeight="800">
                        Si Die
                      </text>
                      {(stepCompleted || animating) && (
                        <>
                          <path
                            d="M 145 84 Q 105 46 65 114"
                            fill="none"
                            stroke="#FDE047"
                            strokeWidth="2.5"
                          />
                          <path
                            d="M 255 84 Q 295 46 335 114"
                            fill="none"
                            stroke="#FDE047"
                            strokeWidth="2.5"
                          />
                        </>
                      )}
                      <text x="200" y="25" textAnchor="middle" fill="#FDE047" fontSize="11" fontWeight="700">
                        {stepCompleted
                          ? '금(Au) 와이어 본딩 연결 완료!'
                          : '미세 금선(Au)으로 칩 패드와 외부 핀을 아치 형태로 연결합니다'}
                      </text>
                    </>
                  ) : (
                    <>
                      {/* Flipped Die on top of Solder Bumps */}
                      <rect x="130" y="64" width="140" height="38" rx="3" fill="#38BDF8" />
                      <text x="200" y="87" textAnchor="middle" fill="#082F49" fontSize="10" fontWeight="800">
                        Flipped Si Die
                      </text>
                      {[148, 174, 200, 226, 252].map((bx, i) => (
                        <circle
                          key={i}
                          cx={bx}
                          cy="112"
                          r={stepCompleted || animating ? 8 : 5}
                          fill="#CBD5E1"
                          stroke="#FDE047"
                          strokeWidth="1.5"
                        />
                      ))}
                      <text x="200" y="25" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="700">
                        {stepCompleted
                          ? '플립칩 솔더 범프(Bump) 직접 연결 완료!'
                          : '칩을 뒤집어 둥근 솔더 범프(Bump)로 기판과 고밀도 연결합니다'}
                      </text>
                    </>
                  )}
                </g>
              )}

              {/* STEP 4: EMC Molding */}
              {currentStep.id === 'molding' && (
                <g>
                  <rect x="55" y="122" width="290" height="20" rx="3" fill="#0D9488" />
                  <rect x="135" y="84" width="130" height="38" rx="3" fill="#34D399" />
                  <path d="M 145 84 Q 105 46 65 122" fill="none" stroke="#FDE047" strokeWidth="2.5" />
                  <path d="M 255 84 Q 295 46 335 122" fill="none" stroke="#FDE047" strokeWidth="2.5" />

                  {/* Black Epoxy Molding Encapsulation */}
                  {(animating || stepCompleted) && (
                    <rect
                      x="55"
                      y="46"
                      width="290"
                      height="76"
                      rx="8"
                      fill="#1E293B"
                      stroke="#475569"
                      strokeWidth="2"
                      opacity={stepCompleted ? 0.96 : 0.65}
                    />
                  )}
                  <text x="200" y="26" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="700">
                    {stepCompleted
                      ? 'EMC 몰딩 완료! 외부 충격과 습기로부터 완벽히 보호됨'
                      : '검은 에폭시 수지(EMC)로 내부 칩과 와이어를 밀봉합니다'}
                  </text>
                </g>
              )}

              {/* STEP 5: Final Package Test */}
              {currentStep.id === 'final_test' && (
                <g>
                  {/* Test Socket */}
                  <rect x="85" y="114" width="230" height="32" rx="4" fill="#334155" stroke="#64748B" />
                  {/* Pins */}
                  {[110, 140, 170, 200, 230, 260, 290].map((px, i) => (
                    <rect key={i} x={px - 4} y="102" width="8" height="14" fill="#CBD5E1" />
                  ))}
                  {/* Finished Molded IC Chip */}
                  <rect
                    x="95"
                    y="48"
                    width="210"
                    height="56"
                    rx="6"
                    fill="#1E293B"
                    stroke={stepCompleted ? '#10B981' : '#64748B'}
                    strokeWidth="2.5"
                  />
                  <text x="200" y="79" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="800">
                    FAB-DRAM 16Gb IC
                  </text>
                  {stepCompleted && (
                    <g>
                      <rect x="155" y="14" width="90" height="22" rx="5" fill="#059669" />
                      <text x="200" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
                        FINAL PASS ✓
                      </text>
                    </g>
                  )}
                </g>
              )}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={animating}
              onClick={handleRunStep}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-xs sm:text-sm font-bold"
            >
              {stepCompleted ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Cpu className="w-4 h-4" />
              )}
              <span>
                {animating
                  ? `${currentStep.nameKo} 진행 중...`
                  : stepCompleted
                    ? `${currentStep.nameKo} 완료 ✓`
                    : currentStep.actionLabel}
              </span>
            </button>

            <button
              type="button"
              disabled={!stepCompleted || animating}
              onClick={handleNext}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                stepCompleted && !animating
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {stepIdx < steps.length - 1 ? (
                <>
                  <span>다음 단계 ({stepIdx + 2}/5)</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>완성된 칩 출하 · 최종 결과 보기</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
