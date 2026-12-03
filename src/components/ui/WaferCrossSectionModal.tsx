import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Layers, Play, X } from 'lucide-react';
import { FAB_BAYS, FabBayId } from '../../data/processSteps';
import {
  getCumulativeWaferState,
  LAYER_COLOR_LEGEND,
  SimulationProcessId,
} from '../../data/processAnimations';
import { WaferCrossSection3D } from '../three/WaferCrossSection3D';

interface WaferCrossSectionModalProps {
  hasFoup: boolean;
  completedBays: FabBayId[];
  packagingCompleted?: boolean;
  onReplaySimulation?: (processId: SimulationProcessId) => void;
  onClose: () => void;
}

export const WaferCrossSectionModal: React.FC<WaferCrossSectionModalProps> = ({
  hasFoup,
  completedBays,
  packagingCompleted = false,
  onReplaySimulation,
  onClose,
}) => {
  const [showLabels, setShowLabels] = useState(true);
  const has = (id: FabBayId) => completedBays.includes(id);

  const cumulativeState = useMemo(
    () => getCumulativeWaferState(completedBays, packagingCompleted),
    [completedBays, packagingCompleted]
  );

  const totalCompleted = completedBays.length + (packagingCompleted ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/55"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-sky-700">
                3D Wafer Cross-Section Viewer · Cumulative Block
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                내 웨이퍼 3D 단면 보기 (누적 적층 구조)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                showLabels
                  ? 'bg-sky-50 border-sky-300 text-sky-800'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
              }`}
            >
              {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>이름표</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
              aria-label="닫기"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Left: Interactive 3D Semiconductor Wafer Cross-Section Block */}
          <div className="md:col-span-7 flex flex-col justify-between bg-slate-900 rounded-2xl p-3.5 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
              <span className="font-semibold">누적 3D 소자 단면 블록 (드래그·터치 회전)</span>
              <span className="font-mono-nums text-sky-400 font-bold">
                {totalCompleted} / 10 공정 반영
              </span>
            </div>

            <div className="relative w-full h-[300px] sm:h-[340px] rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <WaferCrossSection3D
                baseState={cumulativeState}
                visualPhase={null}
                phaseProgress={1}
                showLabels={showLabels}
                className="w-full h-full"
              />

              <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1 max-w-[75%]">
                {LAYER_COLOR_LEGEND.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1 rounded bg-slate-950/85 border border-slate-700/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-200"
                  >
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.labelKo}</span>
                  </span>
                ))}
              </div>

              <div className="pointer-events-none absolute bottom-2 right-2 rounded bg-slate-950/88 border border-amber-500/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                실제 비율이 아닌 교육용 단순화 표현입니다
              </div>
            </div>

            <div className="mt-2.5 text-xs text-slate-300 leading-relaxed">
              {!hasFoup && completedBays.length === 0
                ? '아직 FOUP을 수령하지 않았습니다. 클린룸 중앙의 FOUP 거치대에서 웨이퍼 25장이 든 FOUP을 받아 공정을 시작하세요.'
                : packagingCompleted
                  ? '10번 패키징까지 모두 완료되어 기판·와이어·에폭시 몰딩이 결합된 최종 완제품 칩 상태입니다.'
                  : completedBays.length === 0
                    ? '현재 세정 전 상태의 생 실리콘(Si) 웨이퍼입니다. 1번 세정 장비부터 시계 방향으로 진행해 보세요!'
                    : `가장 최근 완료 공정: ${
                        FAB_BAYS.find(
                          (b) => b.id === completedBays[completedBays.length - 1]
                        )?.waferLayerTitle ?? ''
                      }`}
            </div>
          </div>

          {/* Right: Layer-by-Layer Checklist */}
          <div className="md:col-span-5 space-y-2 max-h-[430px] overflow-y-auto pr-1">
            <div className="text-xs font-bold text-slate-700 mb-1">
              공정별 적층 히스토리 (완료 공정 시뮬레이션 재시청 가능)
            </div>
            {FAB_BAYS.map((bay) => {
              const done = has(bay.id);
              const oxidationUnlocked = has('cleaning') || has('photo');
              return (
                <React.Fragment key={bay.id}>
                  <div
                    className={`p-2.5 rounded-xl border text-xs transition-colors ${
                      done
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="flex items-center gap-1.5">
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-slate-300" />
                        )}
                        <span>
                          {bay.order}. {bay.nameKo}
                        </span>
                      </span>
                      {done && onReplaySimulation ? (
                        <button
                          type="button"
                          onClick={() => onReplaySimulation(bay.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition-colors"
                        >
                          <Play className="w-2.5 h-2.5" />
                          <span>시뮬레이션</span>
                        </button>
                      ) : (
                        <span className="text-[10px]">{done ? '적용됨' : '대기'}</span>
                      )}
                    </div>
                    {done && (
                      <div className="mt-1 text-[11px] text-emerald-800 leading-snug">
                        {bay.waferLayerTitle}
                      </div>
                    )}
                  </div>

                  {bay.id === 'cleaning' && (
                    <div
                      className={`p-2.5 rounded-xl border text-xs transition-colors ${
                        oxidationUnlocked
                          ? 'bg-sky-50/80 border-sky-200 text-sky-950'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className="flex items-center gap-1.5">
                          {oxidationUnlocked ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          ) : (
                            <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-slate-300" />
                          )}
                          <span>열산화 (SiO₂ 산화막 성장)</span>
                        </span>
                        {oxidationUnlocked && onReplaySimulation ? (
                          <button
                            type="button"
                            onClick={() => onReplaySimulation('oxidation')}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold transition-colors"
                          >
                            <Play className="w-2.5 h-2.5" />
                            <span>시뮬레이션</span>
                          </button>
                        ) : (
                          <span className="text-[10px]">
                            {oxidationUnlocked ? '확인 가능' : '대기'}
                          </span>
                        )}
                      </div>
                      {oxidationUnlocked && (
                        <div className="mt-1 text-[11px] text-sky-800 leading-snug">
                          산소(O₂) 반응으로 실리콘 표면 위·아래로 SiO₂ 성장
                        </div>
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            })}

            {/* 10. Packaging */}
            <div
              className={`p-2.5 rounded-xl border text-xs transition-colors ${
                packagingCompleted
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="flex items-center gap-1.5">
                  {packagingCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-slate-300" />
                  )}
                  <span>10. 패키징 (Packaging)</span>
                </span>
                {packagingCompleted && onReplaySimulation ? (
                  <button
                    type="button"
                    onClick={() => onReplaySimulation('packaging')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition-colors"
                  >
                    <Play className="w-2.5 h-2.5" />
                    <span>시뮬레이션</span>
                  </button>
                ) : (
                  <span className="text-[10px]">
                    {packagingCompleted ? '적용됨' : '대기'}
                  </span>
                )}
              </div>
              {packagingCompleted && (
                <div className="mt-1 text-[11px] text-emerald-800 leading-snug">
                  10단계 · 패키지 기판 · 와이어 본딩 · EMC 몰딩 완료
                </div>
              )}
            </div>

            {/* Ending: Finished Transistor */}
            <div
              className={`p-2.5 rounded-xl border text-xs transition-colors ${
                packagingCompleted
                  ? 'bg-sky-50/80 border-sky-300 text-sky-950'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="flex items-center gap-1.5">
                  {packagingCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-slate-300" />
                  )}
                  <span>엔딩: 완성된 트랜지스터 (MOSFET)</span>
                </span>
                {packagingCompleted && onReplaySimulation ? (
                  <button
                    type="button"
                    onClick={() => onReplaySimulation('transistor_ending')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold transition-colors"
                  >
                    <Play className="w-2.5 h-2.5" />
                    <span>시뮬레이션</span>
                  </button>
                ) : (
                  <span className="text-[10px]">
                    {packagingCompleted ? '확인 가능' : '대기'}
                  </span>
                )}
              </div>
              {packagingCompleted && (
                <div className="mt-1 text-[11px] text-sky-800 leading-snug">
                  소스·드레인·게이트·산화막·채널 & 게이트 전압 전자 흐름 제어
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
