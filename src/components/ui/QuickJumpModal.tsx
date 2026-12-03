import React from 'react';
import {
  CheckCircle2,
  FastForward,
  FlaskConical,
  Navigation,
  Package,
  ShieldCheck,
  Wind,
  X,
} from 'lucide-react';
import {
  CLEANROOM_ALL_STATIONS,
  FabBayId,
} from '../../data/processSteps';

export type QuickJumpTargetId =
  | FabBayId
  | 'packaging'
  | 'gowning'
  | 'air_shower'
  | 'foup_hub'
  | 'chemical_cabinet';

interface QuickJumpModalProps {
  completedBays: FabBayId[];
  packagingCompleted: boolean;
  skippedStages: string[];
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  onSelectTarget: (targetId: QuickJumpTargetId) => void;
  onClose: () => void;
}

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({
  completedBays,
  packagingCompleted,
  skippedStages,
  activeBayOrder,
  chemicalQuizDone,
  onSelectTarget,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/55"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-sky-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-sky-700">
                Quick Teleport · 원하는 장비 번호로 순간이동
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                공정 바로가기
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

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
            원하는 장비 번호를 누르면 해당 장비 앞 바닥 번호 위치로 즉시 순간이동하여 바로 실습할 수 있습니다.
            (탈의실·에어샤워·FOUP 수령 전이라면 클린룸 안전 착용과 FOUP을 자동으로 준비해 드립니다.)
          </div>

          {/* 1~10 Main Equipment Grid */}
          <div>
            <div className="text-xs font-extrabold text-slate-700 mb-2">
              클린룸 주요 공정 장비 (1~10번 · 시계 방향 배치)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CLEANROOM_ALL_STATIONS.map((st) => {
                const isDone =
                  st.id === 'packaging'
                    ? packagingCompleted
                    : completedBays.includes(st.id as FabBayId);
                const isSkipped = skippedStages.includes(st.id);
                const isActive = !isDone && st.order === activeBayOrder;

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectTarget(st.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 hover:shadow-sm active:scale-[0.99] ${
                      isSkipped
                        ? 'bg-amber-50/80 border-amber-300 hover:border-amber-400'
                        : isDone
                          ? 'bg-emerald-50/80 border-emerald-200 hover:border-emerald-400'
                          : isActive
                            ? 'bg-sky-50 border-sky-400 hover:bg-sky-100/70'
                            : 'bg-white border-slate-200 hover:border-sky-400 hover:bg-sky-50/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-xl text-white font-mono-nums font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs"
                        style={{
                          backgroundColor: isSkipped
                            ? '#F59E0B'
                            : isDone
                              ? '#10B981'
                              : st.themeColor,
                        }}
                      >
                        {st.order}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                          {st.nameKo}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {st.nameEn}
                        </div>
                      </div>
                    </div>

                    {isSkipped ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-200 text-amber-950 text-[10px] font-bold shrink-0">
                        <FastForward className="w-3 h-3" />
                        건너뜀
                      </span>
                    ) : isDone ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        완료
                      </span>
                    ) : isActive ? (
                      <span className="px-2 py-0.5 rounded-lg bg-sky-600 text-white text-[10px] font-bold shrink-0">
                        다음 공정
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-sky-700 shrink-0">
                        이동 ▶
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pre-Cleanroom & Utility Locations */}
          <div className="pt-2 border-t border-slate-200">
            <div className="text-xs font-extrabold text-slate-700 mb-2">
              입장 구역 & 안전 점검 바로가기
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => onSelectTarget('gowning')}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 text-left transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>탈의실</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">방진복 선반 앞</div>
              </button>

              <button
                type="button"
                onClick={() => onSelectTarget('air_shower')}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 text-left transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Wind className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>에어샤워실</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">출입 인터락 앞</div>
              </button>

              <button
                type="button"
                onClick={() => onSelectTarget('foup_hub')}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 text-left transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Package className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>중앙 FOUP</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">중앙 FOUP 거치대</div>
              </button>

              <button
                type="button"
                onClick={() => onSelectTarget('chemical_cabinet')}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  chemicalQuizDone
                    ? 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-400'
                    : 'border-amber-200 bg-amber-50/70 hover:border-amber-400'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FlaskConical className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>시약장 GHS</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {chemicalQuizDone ? '점검 완료' : 'GHS 안전 퀴즈'}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end text-xs text-slate-500">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
