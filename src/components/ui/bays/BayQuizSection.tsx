import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Lightbulb, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { BayQuizItem } from '../../../data/processSteps';
import { useQuizAssist } from '../QuizAssistContext';

interface BayQuizSectionProps {
  quiz: BayQuizItem;
  unlocked: boolean;
  unlockHint: string;
  alreadyCompleted: boolean;
  onQuizAttempt?: (isCorrect: boolean) => void;
  onComplete: () => void;
  onClose: () => void;
}

export const BayQuizSection: React.FC<BayQuizSectionProps> = ({
  quiz,
  unlocked,
  unlockHint,
  alreadyCompleted,
  onQuizAttempt,
  onComplete,
  onClose,
}) => {
  const { forgiveWrongAttempt, hintTokens, consumeHintToken } = useQuizAssist();
  const [selected, setSelected] = useState<boolean | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [quizSkipped, setQuizSkipped] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);

  const handleSelect = (choice: boolean) => {
    if (!unlocked || isCorrect !== null) return;
    const correct = choice === quiz.answer;
    setSelected(choice);
    setIsCorrect(correct);
    onQuizAttempt?.(correct);
  };

  const handleRetry = () => {
    setSelected(null);
    setIsCorrect(null);
  };

  const handleSkipQuiz = () => {
    forgiveWrongAttempt();
    setQuizSkipped(true);
    onComplete();
    onClose();
  };

  const canFinish = alreadyCompleted || isCorrect === true || quizSkipped;

  return (
    <div className="space-y-3">
      <div
        className={`p-4 rounded-2xl border space-y-3 ${
          unlocked
            ? 'bg-indigo-50/70 border-indigo-200'
            : 'bg-slate-50 border-slate-200 opacity-80'
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-800">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>공정 마무리 OX 퀴즈</span>
          </div>
          <div className="flex items-center gap-2">
            {unlocked && isCorrect === null && !hintRevealed && hintTokens > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (consumeHintToken()) setHintRevealed(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[11px] font-extrabold transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>힌트 1회 ({hintTokens})</span>
              </button>
            )}
            {!unlocked && (
              <span className="text-[11px] font-semibold text-amber-700">
                {unlockHint}
              </span>
            )}
          </div>
        </div>

        <p className="text-sm font-bold text-slate-900 leading-snug">
          {quiz.question}
        </p>

        {hintRevealed && isCorrect === null && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
            <strong className="text-amber-800">상점 힌트:</strong> {quiz.explanation}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          {[
            { val: true, label: 'O (맞다)' },
            { val: false, label: 'X (틀리다)' },
          ].map((opt) => (
            <button
              key={String(opt.val)}
              type="button"
              disabled={!unlocked || isCorrect !== null}
              onClick={() => handleSelect(opt.val)}
              className={`py-2.5 px-4 rounded-xl border-2 font-extrabold text-sm transition-colors ${
                !unlocked
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : selected === opt.val
                    ? opt.val === quiz.answer
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-rose-600 border-rose-600 text-white'
                    : isCorrect !== null
                      ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                      : 'bg-white border-indigo-200 text-slate-800 hover:border-indigo-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {isCorrect !== null && (
          <div
            className={`p-3 rounded-xl border text-xs sm:text-sm space-y-2.5 ${
              isCorrect
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div>
              <div className="font-bold flex items-center gap-1.5 mb-1">
                {isCorrect ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>
                  {isCorrect
                    ? '정답입니다!'
                    : `아쉬워요! 정답은 "${quiz.answer ? 'O (맞다)' : 'X (틀리다)'}" 입니다.`}
                </span>
              </div>
              <p className="leading-relaxed">{quiz.explanation}</p>
            </div>

            {!isCorrect && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-100/60 border border-rose-300 text-rose-800 text-xs font-bold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>다시 풀기</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipQuiz}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
                >
                  <span>다음으로 넘어가기</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!canFinish}
          onClick={() => {
            onComplete();
            onClose();
          }}
          className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
            canFinish
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>공정 완료 · 웨이퍼 단면 반영</span>
        </button>
      </div>
    </div>
  );
};
