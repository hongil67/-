import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import {
  GOWNING_STEPS,
  GowningItemId,
  GowningStep,
  SHELF_DISPLAY_ORDER,
} from '../../data/processSteps';

interface GowningShelfModalProps {
  wornItems: GowningItemId[];
  onWearItem: (itemId: GowningItemId) => void;
  onRecordMistake?: () => void;
  onClose: () => void;
}

export const GowningShelfModal: React.FC<GowningShelfModalProps> = ({
  wornItems,
  onWearItem,
  onRecordMistake,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const nextExpectedStep: GowningStep | undefined = GOWNING_STEPS[wornItems.length];
  const allCompleted = wornItems.length === GOWNING_STEPS.length;

  const handleSelectItem = (step: GowningStep) => {
    if (wornItems.includes(step.id)) return;

    if (nextExpectedStep && step.id === nextExpectedStep.id) {
      onWearItem(step.id);
      setFeedback({
        type: 'success',
        message: `${step.order}단계 완료 · ${step.nameKo} (${step.nameEn}) — ${step.shortRule}`,
      });
    } else {
      onRecordMistake?.();
      // Single-line explanation of why that order is required
      setFeedback({
        type: 'error',
        message: `${step.nameKo}은(는) 지금 순서가 아니에요. ${step.wrongOrderReason}`,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/45"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <div>
            <div className="text-xs font-semibold text-sky-700">
              Mission 1-A · Gowning Rack (위에서 아래 · 밀봉 순서)
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              방진복 착용 선반 · 올바른 순서로 선택하기
            </h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono-nums text-sm font-bold text-sky-700">
              {wornItems.length} / {GOWNING_STEPS.length}
            </span>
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

        {/* Educational Feedback Line */}
        <div className="px-5 pt-4">
          {feedback ? (
            <div
              className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border text-sm font-medium ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          ) : (
            <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sm text-sky-900">
              {allCompleted
                ? '모든 방진복을 올바른 순서로 착용했습니다! 이제 반입 금지 물품 점검대로 이동하세요.'
                : '먼지가 아래로 떨어지지 않고 바깥 오염을 막도록, 올바른 순서대로 선반 아이템을 클릭하세요.'}
            </div>
          )}

          {wornItems.includes('gloves') && (
            <div className="mt-2.5 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-semibold text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                중요 수칙: 방진 장갑을 낀 손으로 절대 얼굴·눈·마스크를 만지면 안 됩니다!
                피부 각질·유분이 장갑에 묻어 웨이퍼를 오염시키고, 공정 약품이 얼굴에 닿을 수 있어요.
              </span>
            </div>
          )}
        </div>

        {/* Shelf Grid (Shuffled items) */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SHELF_DISPLAY_ORDER.map((itemId) => {
            const step = GOWNING_STEPS.find((s) => s.id === itemId)!;
            const isWorn = wornItems.includes(step.id);

            return (
              <button
                key={step.id}
                type="button"
                disabled={isWorn}
                onClick={() => handleSelectItem(step)}
                className={`flex items-center gap-3.5 p-3.5 rounded-xl border text-left transition-all min-h-[72px] ${
                  isWorn
                    ? 'bg-emerald-50/70 border-emerald-200 opacity-85 cursor-default'
                    : 'bg-white border-slate-200 hover:border-sky-400 hover:bg-sky-50/40 active:scale-[0.99]'
                }`}
              >
                {/* Color Swatch / Order Badge */}
                <div
                  className="w-11 h-11 rounded-xl border border-slate-200 flex items-center justify-center shrink-0 font-mono-nums text-sm font-bold"
                  style={{
                    backgroundColor: isWorn ? '#D1FAE5' : step.shelfColor,
                    color: isWorn ? '#065F46' : '#0F172A',
                  }}
                >
                  {isWorn ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <span className="text-xs font-semibold text-slate-600">선택</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {step.nameKo}
                    </span>
                    {isWorn && (
                      <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                        {step.order}단계 완료
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {step.nameEn}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5 truncate">
                    {step.shortRule}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            착용 즉시 3D 캐릭터의 방진복·전도성 줄무늬가 업데이트됩니다.
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              allCompleted
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1.5'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
            }`}
          >
            {allCompleted ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>착용 완료 · 화면으로 돌아가기</span>
              </>
            ) : (
              <span>잠시 닫기</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
