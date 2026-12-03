import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  PROHIBITED_ITEMS_QUIZ,
  ProhibitedQuizItem,
} from '../../data/processSteps';
import { useQuizAssist } from './QuizAssistContext';

interface ProhibitedQuizModalProps {
  alreadyPassed: boolean;
  onPassQuiz: () => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  onClose: () => void;
}

export const ProhibitedQuizModal: React.FC<ProhibitedQuizModalProps> = ({
  alreadyPassed,
  onPassQuiz,
  onQuizAttempt,
  onClose,
}) => {
  const { forgiveWrongAttempt, hintTokens, consumeHintToken } = useQuizAssist();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [revealedHintIds, setRevealedHintIds] = useState<string[]>([]);
  const [lastResult, setLastResult] = useState<{
    isCorrect: boolean;
    item: ProhibitedQuizItem;
  } | null>(null);

  const total = PROHIBITED_ITEMS_QUIZ.length;
  const currentItem = PROHIBITED_ITEMS_QUIZ[currentIndex];
  const resolvedCount = PROHIBITED_ITEMS_QUIZ.filter(
    (item) => item.id in answers || skippedIds.includes(item.id)
  ).length;
  const correctCount = PROHIBITED_ITEMS_QUIZ.filter(
    (item) => answers[item.id] === item.allowed
  ).length;
  const allClearedOrSkipped = PROHIBITED_ITEMS_QUIZ.every(
    (item) => answers[item.id] === item.allowed || skippedIds.includes(item.id)
  );
  const isFinished = resolvedCount === total;
  const allCorrect = correctCount === total;

  const handleAnswer = (choiceAllowed: boolean) => {
    if (!currentItem || lastResult) return;
    const isCorrect = choiceAllowed === currentItem.allowed;
    onQuizAttempt?.(isCorrect);
    setAnswers((prev) => ({ ...prev, [currentItem.id]: choiceAllowed }));
    setSkippedIds((prev) => prev.filter((id) => id !== currentItem.id));
    setLastResult({ isCorrect, item: currentItem });
  };

  const handleRetryCurrent = () => {
    if (!currentItem) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentItem.id];
      return next;
    });
    setLastResult(null);
  };

  const handleSkipCurrentAndNext = () => {
    if (!currentItem) return;
    forgiveWrongAttempt();
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentItem.id];
      return next;
    });
    setSkippedIds((prev) => (prev.includes(currentItem.id) ? prev : [...prev, currentItem.id]));
    setLastResult(null);
    if (currentIndex < total - 1) {
      setCurrentIndex((i) => i + 1);
    }
  };

  const handleNext = () => {
    setLastResult(null);
    if (currentIndex < total - 1) {
      setCurrentIndex((i) => i + 1);
    }
  };

  const handleRetryAll = () => {
    setCurrentIndex(0);
    setAnswers({});
    setSkippedIds([]);
    setLastResult(null);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/45"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-indigo-700">
              Mission 1-B · Cleanroom Entry Check
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              반입 금지 물품 OX 퀴즈
            </h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono-nums text-sm font-bold text-indigo-700">
              {Math.min(currentIndex + 1, total)} / {total}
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

        {/* Body */}
        <div className="p-5 space-y-4">
          {alreadyPassed && resolvedCount === 0 ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>반입 물품 점검을 이미 통과했습니다!</span>
              </div>
              <p className="text-sm text-emerald-800">
                이제 에어샤워(Air Shower) 앞문 버튼으로 이동해 문을 열고 입장할 수 있습니다.
              </p>
            </div>
          ) : isFinished && !lastResult ? (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-xl border ${
                  allCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : allClearedOrSkipped
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-base">
                  {allCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                  )}
                  <span>
                    점검 결과: {correctCount} / {total} 정답
                    {skippedIds.length > 0 ? ` (건너뜀 ${skippedIds.length}문제)` : ''}
                  </span>
                </div>
                <p className="text-sm mt-1.5">
                  {allCorrect
                    ? '완벽해요! 클린룸 반입 허용/금지 기준을 정확히 이해했습니다. 이제 에어샤워 앞문이 열립니다.'
                    : '다시 도전해 만점을 노리거나, 그대로 다음 단계(에어샤워)로 넘어갈 수 있어요.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {!allCorrect && (
                  <button
                    type="button"
                    onClick={handleRetryAll}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>다시 풀기</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onPassQuiz();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {allCorrect ? '점검 통과 · 에어샤워로 이동' : '다음으로 넘어가기'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            currentItem && (
              <>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1.5">
                  <div className="text-xs font-medium text-slate-500">
                    {currentItem.categoryHint}
                  </div>
                  <div className="text-xl font-bold text-slate-900">
                    {currentItem.nameKo}
                  </div>
                  <div className="text-sm font-medium text-slate-600">
                    {currentItem.nameEn}
                  </div>
                  {!lastResult && hintTokens > 0 && !revealedHintIds.includes(currentItem.id) && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (consumeHintToken()) {
                            setRevealedHintIds((prev) => [...prev, currentItem.id]);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[11px] font-extrabold"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>힌트 1회 사용 ({hintTokens})</span>
                      </button>
                    </div>
                  )}
                  {!lastResult && revealedHintIds.includes(currentItem.id) && (
                    <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 text-left">
                      <strong>상점 힌트:</strong> {currentItem.reason}
                    </div>
                  )}
                </div>

                {!lastResult ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleAnswer(true)}
                      className="p-4 rounded-xl border-2 border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/70 hover:border-emerald-400 text-emerald-900 transition-all text-center min-h-[92px]"
                    >
                      <div className="text-2xl font-extrabold">O</div>
                      <div className="text-sm font-bold mt-1">반입 가능</div>
                      <div className="text-[11px] text-emerald-700">Allowed</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAnswer(false)}
                      className="p-4 rounded-xl border-2 border-rose-200 bg-rose-50/60 hover:bg-rose-100/70 hover:border-rose-400 text-rose-900 transition-all text-center min-h-[92px]"
                    >
                      <div className="text-2xl font-extrabold">X</div>
                      <div className="text-sm font-bold mt-1">반입 금지</div>
                      <div className="text-[11px] text-rose-700">Prohibited</div>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div
                      className={`p-4 rounded-xl border text-sm space-y-1.5 ${
                        lastResult.isCorrect
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5">
                        {lastResult.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-600" />
                        )}
                        <span>
                          {lastResult.isCorrect
                            ? '정답입니다!'
                            : `아쉬워요! 정답은 "${lastResult.item.allowed ? 'O · 반입 가능' : 'X · 반입 금지'}" 입니다.`}
                        </span>
                      </div>
                      <p className="leading-relaxed">{lastResult.item.reason}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {!lastResult.isCorrect ? (
                        <>
                          <button
                            type="button"
                            onClick={handleRetryCurrent}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-300 text-rose-800 text-sm font-bold transition-colors"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>다시 풀기</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleSkipCurrentAndNext}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold transition-colors"
                          >
                            <span>다음으로 넘어가기</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNext}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold transition-colors"
                        >
                          <span>
                            {currentIndex < total - 1 ? '다음 물품' : '점검 결과 보기'}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
};
