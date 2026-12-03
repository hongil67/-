import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Fan,
  FileText,
  FlaskConical,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  CHEMICAL_CABINET_DATA,
  GhsPictogramItem,
  GhsSymbolId,
} from '../../data/processSteps';
import { useQuizAssist } from './QuizAssistContext';

interface ChemicalCabinetModalProps {
  alreadyPassed: boolean;
  onCompleteChemicalQuiz: () => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  onClose: () => void;
}

const GhsDiamondSvg: React.FC<{ symbolId: GhsSymbolId }> = ({ symbolId }) => {
  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto">
      {/* Rotated Red-Bordered White GHS Diamond */}
      <polygon
        points="50,6 94,50 50,94 6,50"
        fill="#FFFFFF"
        stroke="#DC2626"
        strokeWidth="7"
        strokeLinejoin="round"
      />

      {symbolId === 'skull' && (
        <g fill="#0F172A">
          {/* Crossbones */}
          <line x1="29" y1="68" x2="71" y2="44" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="29" y1="44" x2="71" y2="68" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="29" cy="68" r="3.5" />
          <circle cx="71" cy="44" r="3.5" />
          <circle cx="29" cy="44" r="3.5" />
          <circle cx="71" cy="68" r="3.5" />
          {/* Skull */}
          <circle cx="50" cy="42" r="13" />
          <rect x="43" y="49" width="14" height="8" rx="2" />
          <circle cx="45" cy="41" r="2.7" fill="#FFFFFF" />
          <circle cx="55" cy="41" r="2.7" fill="#FFFFFF" />
          <polygon points="50,44 48,48 52,48" fill="#FFFFFF" />
        </g>
      )}

      {symbolId === 'health' && (
        <g>
          {/* Upper Body Silhouette */}
          <circle cx="50" cy="31" r="7.5" fill="#0F172A" />
          <path
            d="M32 69 C32 52 38 42 50 42 C62 42 68 52 68 69 Z"
            fill="#0F172A"
          />
          {/* White Burst Star on Chest (Respiratory Sensitization / Target Organ) */}
          <polygon
            points="50,45 53,52 60,49 55,56 62,61 53,60 50,67 47,60 38,61 45,56 40,49 47,52"
            fill="#FFFFFF"
          />
        </g>
      )}

      {symbolId === 'flame' && (
        <g fill="#0F172A">
          <rect x="33" y="69" width="34" height="3.5" rx="1.5" />
          <path d="M50 25 C58 36 65 44 63 56 C62 63 57 68 50 68 C43 68 37 62 37 54 C37 47 41 42 44 38 C44 44 47 46 49 44 C47 37 47 31 50 25 Z" />
          <path
            d="M50 48 C54 52 55 57 53 62 C52 64 48 64 46 61 C45 57 47 52 50 48 Z"
            fill="#FFFFFF"
          />
        </g>
      )}

      {symbolId === 'oxidizer' && (
        <g>
          {/* Circle (Oxygen Source) */}
          <circle cx="50" cy="59" r="10.5" fill="none" stroke="#0F172A" strokeWidth="4.2" />
          <rect x="34" y="72" width="32" height="3.2" rx="1.5" fill="#0F172A" />
          {/* Flame sitting on top of the circle */}
          <path
            d="M50 22 C57 31 61 38 59 46 C57 50 54 51 50 51 C46 51 42 49 41 44 C41 39 44 35 46 32 C46 37 48 39 50 37 C48 31 48 27 50 22 Z"
            fill="#0F172A"
          />
        </g>
      )}

      {symbolId === 'corrosive' && (
        <g fill="#0F172A">
          {/* Two Test Tubes dripping onto Metal Bar & Hand */}
          <rect x="30" y="29" width="14" height="6" rx="2" transform="rotate(-32 37 32)" />
          <rect x="56" y="29" width="14" height="6" rx="2" transform="rotate(32 63 32)" />
          <circle cx="40" cy="47" r="2.2" />
          <circle cx="60" cy="47" r="2.2" />
          {/* Corroded Metal Bar on Left */}
          <path d="M27 57 L48 57 L48 63 L41 63 L39 59 L36 63 L27 63 Z" />
          {/* Hand Outline on Right */}
          <path d="M53 56 L69 56 L72 62 L69 65 L54 65 C52 65 51 62 53 56 Z" />
        </g>
      )}

      {symbolId === 'environment' && (
        <g>
          {/* Dead Tree on Left */}
          <line x1="39" y1="64" x2="39" y2="33" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="39" y1="45" x2="31" y2="37" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="39" y1="42" x2="47" y2="35" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="39" y1="52" x2="33" y2="48" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          {/* Hillside & Water */}
          <path d="M26 65 Q42 57 56 64 L74 64 L74 70 L26 70 Z" fill="#0F172A" />
          {/* Dead Fish Belly-Up on Right */}
          <ellipse cx="60" cy="56" rx="9" ry="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <polygon points="68,56 74,52 74,60" fill="#0F172A" />
          <circle cx="55" cy="55.5" r="1.2" fill="#0F172A" />
        </g>
      )}
    </svg>
  );
};

export const ChemicalCabinetModal: React.FC<ChemicalCabinetModalProps> = ({
  alreadyPassed,
  onCompleteChemicalQuiz,
  onQuizAttempt,
  onClose,
}) => {
  const { forgiveWrongAttempt, hintTokens, consumeHintToken } = useQuizAssist();
  const [revealedHintIds, setRevealedHintIds] = useState<string[]>([]);
  // Pre-use safety steps: MSDS, PPE, Exhaust Fan
  const [checkedMsds, setCheckedMsds] = useState(alreadyPassed);
  const [checkedPpe, setCheckedPpe] = useState(alreadyPassed);
  const [exhaustFanOn, setExhaustFanOn] = useState(alreadyPassed);

  const preChecksReady = checkedMsds && checkedPpe && exhaustFanOn;

  // GHS 6-symbol matching quiz
  const quizOrder: GhsPictogramItem[] = useMemo(
    () => [
      CHEMICAL_CABINET_DATA.ghsPictograms[2], // 불꽃 (인화성)
      CHEMICAL_CABINET_DATA.ghsPictograms[0], // 해골 (급성 독성)
      CHEMICAL_CABINET_DATA.ghsPictograms[4], // 부식 (부식성)
      CHEMICAL_CABINET_DATA.ghsPictograms[3], // 원 위의 불꽃 (산화성)
      CHEMICAL_CABINET_DATA.ghsPictograms[1], // 사람 상반신 (호흡기 과민성)
      CHEMICAL_CABINET_DATA.ghsPictograms[5], // 죽은 나무와 물고기 (수생 환경 유해성)
    ],
    []
  );

  const [answers, setAnswers] = useState<Partial<Record<GhsSymbolId, GhsSymbolId>>>(
    () =>
      alreadyPassed
        ? {
            skull: 'skull',
            health: 'health',
            flame: 'flame',
            oxidizer: 'oxidizer',
            corrosive: 'corrosive',
            environment: 'environment',
          }
        : {}
  );
  const [skippedIds, setSkippedIds] = useState<GhsSymbolId[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    title: string;
    text: string;
  } | null>(null);

  const currentPictogram = quizOrder[activeIdx];
  const solvedCount = quizOrder.filter(
    (item) => answers[item.id] === item.id || skippedIds.includes(item.id)
  ).length;
  const allSolved = solvedCount === quizOrder.length;

  const advanceToNextCard = (
    nextAnswers: Partial<Record<GhsSymbolId, GhsSymbolId>>,
    nextSkipped: GhsSymbolId[]
  ) => {
    const nextUnresolved = quizOrder.findIndex(
      (item, idx) =>
        idx > activeIdx &&
        nextAnswers[item.id] !== item.id &&
        !nextSkipped.includes(item.id)
    );
    const fallbackUnresolved = quizOrder.findIndex(
      (item) => nextAnswers[item.id] !== item.id && !nextSkipped.includes(item.id)
    );
    const target = nextUnresolved >= 0 ? nextUnresolved : fallbackUnresolved;
    if (target >= 0) {
      setActiveIdx(target);
    }
  };

  const handleSelectMeaning = (chosenMeaningId: GhsSymbolId) => {
    if (!preChecksReady) return;
    if (answers[currentPictogram.id] === currentPictogram.id) return;
    if (feedback && !feedback.ok) return;

    const isCorrect = chosenMeaningId === currentPictogram.id;
    onQuizAttempt?.(isCorrect);

    if (isCorrect) {
      const nextAnswers = { ...answers, [currentPictogram.id]: chosenMeaningId };
      const nextSkipped = skippedIds.filter((id) => id !== currentPictogram.id);
      setAnswers(nextAnswers);
      setSkippedIds(nextSkipped);
      setFeedback({
        ok: true,
        title: `정답! "${currentPictogram.symbolTitle}" 그림은 [${currentPictogram.meaningKo}]입니다.`,
        text: currentPictogram.description,
      });

      const nextSolved = quizOrder.filter(
        (item) => nextAnswers[item.id] === item.id || nextSkipped.includes(item.id)
      ).length;
      if (nextSolved === quizOrder.length) {
        onCompleteChemicalQuiz();
      } else {
        window.setTimeout(() => {
          advanceToNextCard(nextAnswers, nextSkipped);
        }, 650);
      }
    } else {
      setFeedback({
        ok: false,
        title: `아쉬워요! 정답은 [${currentPictogram.meaningKo}] (${currentPictogram.meaningEn})입니다.`,
        text: currentPictogram.description,
      });
    }
  };

  const handleRetryCard = () => {
    setFeedback(null);
  };

  const handleSkipCard = () => {
    forgiveWrongAttempt();
    const nextSkipped = skippedIds.includes(currentPictogram.id)
      ? skippedIds
      : [...skippedIds, currentPictogram.id];
    setSkippedIds(nextSkipped);
    setFeedback(null);

    const nextSolved = quizOrder.filter(
      (item) => answers[item.id] === item.id || nextSkipped.includes(item.id)
    ).length;
    if (nextSolved === quizOrder.length) {
      onCompleteChemicalQuiz();
    } else {
      advanceToNextCard(answers, nextSkipped);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-amber-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-800">
                Chemical Safety · MSDS · Exhaust Fan · GHS
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                클린룸 시약장 — 약품 안전 수칙 & GHS 경고 그림 퀴즈
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-amber-100"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Section 1: Pre-use Chemical Safety (MSDS + PPE + Exhaust Fan) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                1단계: 약품 사용 전 필수 점검 (MSDS · 보호구 · 배기 팬)
              </div>
              <span className="font-mono-nums text-xs font-bold text-sky-700">
                {(checkedMsds ? 1 : 0) + (checkedPpe ? 1 : 0) + (exhaustFanOn ? 1 : 0)} / 3 확인
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {/* Card 1: MSDS */}
              <div
                className={`p-3 rounded-xl border space-y-2 transition-colors ${
                  checkedMsds ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>{CHEMICAL_CABINET_DATA.preUseChecks[0].titleKo}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {CHEMICAL_CABINET_DATA.preUseChecks[0].summary}
                </p>
                <button
                  type="button"
                  onClick={() => setCheckedMsds(true)}
                  className={`w-full py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    checkedMsds
                      ? 'bg-emerald-600 text-white'
                      : 'bg-sky-600 hover:bg-sky-700 text-white'
                  }`}
                >
                  {checkedMsds ? 'MSDS 확인 완료 ✓' : 'MSDS 자료 확인하기'}
                </button>
              </div>

              {/* Card 2: PPE */}
              <div
                className={`p-3 rounded-xl border space-y-2 transition-colors ${
                  checkedPpe ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>{CHEMICAL_CABINET_DATA.preUseChecks[1].titleKo}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {CHEMICAL_CABINET_DATA.preUseChecks[1].summary}
                </p>
                <button
                  type="button"
                  onClick={() => setCheckedPpe(true)}
                  className={`w-full py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    checkedPpe
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {checkedPpe ? '내화학 보호구 착용 ✓' : '보안경·내화학 장갑 착용'}
                </button>
              </div>

              {/* Card 3: Exhaust Fan */}
              <div
                className={`p-3 rounded-xl border space-y-2 transition-colors ${
                  exhaustFanOn ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <Fan
                    className={`w-4 h-4 text-teal-600 shrink-0 ${
                      exhaustFanOn ? 'animate-spin' : ''
                    }`}
                  />
                  <span>{CHEMICAL_CABINET_DATA.preUseChecks[2].titleKo}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {CHEMICAL_CABINET_DATA.preUseChecks[2].summary}
                </p>
                <button
                  type="button"
                  onClick={() => setExhaustFanOn(true)}
                  className={`w-full py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    exhaustFanOn
                      ? 'bg-emerald-600 text-white'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {exhaustFanOn ? '국소 배기 팬 가동 중 ✓' : '배기 팬 ON (음압 흡입)'}
                </button>
              </div>
            </div>
          </div>

          {/* Section 2: GHS Hazard Pictogram Matching Quiz */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                2단계: GHS 경고 그림 맞추기 퀴즈 ({solvedCount} / {quizOrder.length})
              </div>
              <div className="flex items-center gap-1">
                {quizOrder.map((item, idx) => {
                  const solved = answers[item.id] === item.id;
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!preChecksReady}
                      onClick={() => {
                        setActiveIdx(idx);
                        setFeedback(null);
                      }}
                      className={`w-7 h-7 rounded-lg font-mono-nums text-xs font-bold border transition-colors ${
                        solved
                          ? 'bg-emerald-500 border-emerald-600 text-white'
                          : active
                            ? 'bg-amber-400 border-amber-500 text-amber-950'
                            : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {!preChecksReady ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900 text-center font-semibold">
                먼저 위 1단계에서 MSDS 확인, 내화학 보호구 착용, 배기 팬 ON을 모두 완료해 주세요!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                {/* Left: Active GHS Pictogram Card */}
                <div className="sm:col-span-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                  <div className="text-[11px] font-bold text-rose-700">
                    문제 {activeIdx + 1} · 이 GHS 그림의 뜻은?
                  </div>
                  <GhsDiamondSvg symbolId={currentPictogram.id} />
                  <div className="text-xs font-bold text-slate-800">
                    그림: {currentPictogram.symbolTitle}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {currentPictogram.fabExample}
                  </div>
                  {answers[currentPictogram.id] !== currentPictogram.id &&
                    !revealedHintIds.includes(currentPictogram.id) &&
                    hintTokens > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (consumeHintToken()) {
                            setRevealedHintIds((prev) => [...prev, currentPictogram.id]);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[11px] font-extrabold transition-colors"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>힌트 1회 ({hintTokens})</span>
                      </button>
                    )}
                  {revealedHintIds.includes(currentPictogram.id) && (
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-[11px] text-amber-950 text-left">
                      <strong className="text-amber-800">상점 힌트:</strong>{' '}
                      {currentPictogram.description}
                    </div>
                  )}
                </div>

                {/* Right: 6 Hazard Meaning Options */}
                <div className="sm:col-span-7 grid grid-cols-2 gap-2">
                  {CHEMICAL_CABINET_DATA.ghsPictograms.map((opt) => {
                    const isSolvedOption = answers[opt.id] === opt.id;
                    const isCurrentAnswer =
                      answers[currentPictogram.id] === currentPictogram.id &&
                      opt.id === currentPictogram.id;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectMeaning(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all min-h-[56px] ${
                          isCurrentAnswer
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-extrabold'
                            : isSolvedOption
                              ? 'bg-slate-100 border-slate-200 text-slate-400'
                              : 'bg-white border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 text-slate-900 font-bold'
                        }`}
                      >
                        <div className="text-xs sm:text-sm flex items-center justify-between gap-1">
                          <span>{opt.meaningKo}</span>
                          {isSolvedOption && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                          {opt.meaningEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`p-3 rounded-xl border text-xs sm:text-sm space-y-2.5 ${
                  feedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-start gap-2">
                  {feedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold">{feedback.title}</div>
                    <p className="mt-0.5 leading-relaxed">{feedback.text}</p>
                  </div>
                </div>

                {!feedback.ok && (
                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    <button
                      type="button"
                      onClick={handleRetryCard}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-100/60 border border-rose-300 text-rose-800 text-xs font-bold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>다시 풀기</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSkipCard}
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
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-600">
            {allSolved
              ? '시약장 안전 점검과 GHS 6대 경고 그림을 모두 마스터했습니다!'
              : 'MSDS·보호구·배기 팬 확인 후 6가지 GHS 경고 그림을 맞춰 보세요.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 ${
              allSolved
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
            }`}
          >
            {allSolved ? '안전 점검 완료 · 돌아가기' : '닫기'}
          </button>
        </div>
      </div>
    </div>
  );
};
