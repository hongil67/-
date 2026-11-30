import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { evaluateEndingGrade } from '../../data/processSteps';

interface EndingModalProps {
  playerName: string;
  yieldPct: number;
  goodDies: number;
  totalDies: number;
  quizCorrect: number;
  quizAttempts: number;
  elapsedSeconds: number;
  onOpenEncyclopedia: () => void;
  onOpenWaferViewer: () => void;
  onRestart: () => void;
  onClose: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  playerName,
  yieldPct,
  goodDies,
  totalDies,
  quizCorrect,
  quizAttempts,
  elapsedSeconds,
  onOpenEncyclopedia,
  onOpenWaferViewer,
  onRestart,
  onClose,
}) => {
  const quizAccuracy =
    quizAttempts > 0 ? Math.round((quizCorrect / quizAttempts) * 100) : 100;

  const gradeInfo = evaluateEndingGrade(yieldPct, quizAccuracy);

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = Math.floor(elapsedSeconds % 60);
  const timeFormatted = mins > 0 ? `${mins}분 ${secs}초` : `${secs}초`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-sky-300">
                Semiconductor Fab Completion Report
              </div>
              <h2 className="text-lg font-extrabold">
                반도체 칩 완성! 최종 실습 결과
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Finished IC Chip Graphic + Rank Badge */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="sm:col-span-5 flex justify-center">
              <svg viewBox="0 0 180 140" className="w-44 h-36">
                {/* Metallic Lead Pins (Top, Bottom, Left, Right) */}
                {[55, 75, 95, 115, 135].map((x, i) => (
                  <g key={i}>
                    <rect x={x - 4} y="16" width="8" height="14" rx="1" fill="#CBD5E1" />
                    <rect x={x - 4} y="110" width="8" height="14" rx="1" fill="#CBD5E1" />
                  </g>
                ))}
                {[45, 65, 85].map((y, i) => (
                  <g key={i}>
                    <rect x="26" y={y - 4} width="14" height="8" rx="1" fill="#CBD5E1" />
                    <rect x="140" y={y - 4} width="14" height="8" rx="1" fill="#CBD5E1" />
                  </g>
                ))}
                {/* Package Body */}
                <rect
                  x="40"
                  y="28"
                  width="100"
                  height="84"
                  rx="8"
                  fill="#1E293B"
                  stroke="#475569"
                  strokeWidth="2.5"
                />
                {/* Inner Heatspreader Sheen */}
                <rect x="50" y="38" width="80" height="64" rx="4" fill="#0F172A" />
                <circle cx="58" cy="46" r="3" fill="#38BDF8" />
                <text x="90" y="64" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="800">
                  {playerName.trim() || 'FAB'}-CHIP
                </text>
                <text x="90" y="80" textAnchor="middle" fill="#38BDF8" fontSize="8.5" fontWeight="700">
                  16Gb MEMORY IC
                </text>
                <text x="90" y="94" textAnchor="middle" fill="#34D399" fontSize="8" fontWeight="700">
                  FINAL TEST PASS
                </text>
              </svg>
            </div>

            <div className="sm:col-span-7 space-y-2">
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl font-black shrink-0 border border-black/10"
                  style={{
                    backgroundColor: gradeInfo.badgeBg,
                    color: gradeInfo.badgeText,
                  }}
                >
                  {gradeInfo.grade}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-500">
                    {playerName.trim() || '신입 엔지니어'}님의 종합 등급
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-slate-900">
                    {gradeInfo.titleKo}
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {gradeInfo.commentKo}
              </p>
            </div>
          </div>

          {/* 3 Key Performance Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <TrendingUp className="w-4 h-4" />
                <span>최종 웨이퍼 수율</span>
              </div>
              <div className="font-mono-nums text-2xl font-extrabold text-emerald-950 mt-1">
                {yieldPct}%
              </div>
              <div className="text-[11px] text-emerald-800">
                양품 {goodDies} / 전체 {totalDies} 칩
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>퀴즈 정답률</span>
              </div>
              <div className="font-mono-nums text-2xl font-extrabold text-sky-950 mt-1">
                {quizAccuracy}%
              </div>
              <div className="text-[11px] text-sky-800">
                정답 {quizCorrect} / {Math.max(1, quizAttempts)}문제
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                <Clock className="w-4 h-4" />
                <span>총 걸린 시간</span>
              </div>
              <div className="font-mono-nums text-2xl font-extrabold text-indigo-950 mt-1">
                {timeFormatted}
              </div>
              <div className="text-[11px] text-indigo-800">
                탈의실 입장 → 최종 칩 완성
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenEncyclopedia}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold"
              >
                <BookOpen className="w-4 h-4" />
                <span>공정 도감 보기</span>
              </button>
              <button
                type="button"
                onClick={onOpenWaferViewer}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-bold"
              >
                <Layers className="w-4 h-4 text-sky-400" />
                <span>웨이퍼 단면 보기</span>
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold"
              >
                <RotateCcw className="w-4 h-4" />
                <span>처음부터 다시하기</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold"
              >
                <Sparkles className="w-4 h-4" />
                <span>클린룸 계속 둘러보기</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
