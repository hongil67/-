import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Sparkles } from 'lucide-react';
import { BayQuizItem } from '../../../data/processSteps';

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
  const [selected, setSelected] = useState<boolean | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const handleSelect = (choice: boolean) => {
    const correct = choice === quiz.answer;
    setSelected(choice);
    setIsCorrect(correct);
    onQuizAttempt?.(correct);
  };

  const canFinish = alreadyCompleted || isCorrect === true;

  return (
    <div className="space-y-3">
      <div
        className={`p-4 rounded-2xl border space-y-3 ${
          unlocked
            ? 'bg-indigo-50/70 border-indigo-200'
            : 'bg-slate-50 border-slate-200 opacity-80'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-800">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>공정 마무리 OX 퀴즈</span>
          </div>
          {!unlocked && (
            <span className="text-[11px] font-semibold text-amber-700">
              {unlockHint}
            </span>
          )}
        </div>

        <p className="text-sm font-bold text-slate-900 leading-snug">
          {quiz.question}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          {[
            { val: true, label: 'O (맞다)' },
            { val: false, label: 'X (틀리다)' },
          ].map((opt) => (
            <button
              key={String(opt.val)}
              type="button"
              disabled={!unlocked}
              onClick={() => handleSelect(opt.val)}
              className={`py-2.5 px-4 rounded-xl border-2 font-extrabold text-sm transition-colors ${
                !unlocked
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : selected === opt.val
                    ? opt.val === quiz.answer
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-white border-indigo-200 text-slate-800 hover:border-indigo-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {isCorrect !== null && (
          <div
            className={`p-3 rounded-xl border text-xs sm:text-sm ${
              isCorrect
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="font-bold flex items-center gap-1.5 mb-0.5">
              {isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <RotateCcw className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{isCorrect ? '정답입니다!' : '다시 생각해 보세요!'}</span>
            </div>
            <p>{quiz.explanation}</p>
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
