import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FastForward,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  evaluateEndingGrade,
  FAB_PROCESS_STAGES,
} from '../../data/processSteps';
import { ChampionId, getChampionById } from '../../data/champions';
import {
  ENDING_TIERS,
  evaluateEndingTier,
} from '../../data/gameSystems';
import { exportResultCardPng } from '../../utils/resultCardExport';

interface EndingModalProps {
  playerName: string;
  championId?: ChampionId;
  yieldPct: number;
  goodDies: number;
  totalDies: number;
  quizCorrect: number;
  quizAttempts: number;
  monstersSlain: number;
  gold: number;
  elapsedSeconds: number;
  skippedStages: string[];
  onRetryStage: (stageId: string) => void;
  onOpenEncyclopedia: () => void;
  onOpenWaferViewer: () => void;
  onOpenTransistorEnding?: () => void;
  onRestart: () => void;
  onClose: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  playerName,
  championId,
  yieldPct,
  goodDies,
  totalDies,
  quizCorrect,
  quizAttempts,
  monstersSlain,
  gold,
  elapsedSeconds,
  skippedStages,
  onRetryStage,
  onOpenEncyclopedia,
  onOpenWaferViewer,
  onOpenTransistorEnding,
  onRestart,
  onClose,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);

  const quizAccuracy =
    quizAttempts > 0 ? Math.round((quizCorrect / quizAttempts) * 100) : 100;

  const gradeInfo = evaluateEndingGrade(yieldPct, quizAccuracy);
  const tierEval = evaluateEndingTier({
    yieldPct,
    quizAccuracyPct: quizAccuracy,
    monstersSlain,
    elapsedSeconds,
  });
  const champion = getChampionById(championId);

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = Math.floor(elapsedSeconds % 60);
  const timeFormatted = mins > 0 ? `${mins}분 ${secs}초` : `${secs}초`;

  const skippedStageItems = FAB_PROCESS_STAGES.filter((s) =>
    skippedStages.includes(s.id)
  );

  const handleExportImage = () => {
    exportResultCardPng({
      playerName,
      championNameKo: champion.nameKo,
      championRoleKo: champion.roleKo,
      tier: tierEval.tier,
      totalScore: tierEval.totalScore,
      gradeInfo,
      yieldPct,
      goodDies,
      totalDies,
      quizAccuracy,
      quizCorrect,
      quizAttempts,
      monstersSlain,
      timeFormatted,
      gold,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2800);
  };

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
          {/* Finished IC Chip Graphic + Tier & Grade Badge */}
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

            <div className="sm:col-span-7 space-y-2.5">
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
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-500 truncate">
                    {playerName.trim() || '신입 엔지니어'} · {champion.nameKo}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-black border"
                      style={{
                        backgroundColor: tierEval.tier.bgColor,
                        color: tierEval.tier.color,
                        borderColor: tierEval.tier.borderColor,
                      }}
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>{tierEval.tier.nameKo} 티어</span>
                    </span>
                    <span className="font-mono-nums text-xs font-bold text-slate-600">
                      종합 {tierEval.totalScore}점
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {tierEval.tier.descriptionKo}
              </p>
            </div>
          </div>

          {/* 5-Tier Ladder Progression: 웨이퍼 -> 다이 -> 트랜지스터 -> 칩 -> 마스터 엔지니어 */}
          <div className="p-3.5 rounded-2xl bg-[#071024] text-white border border-amber-400/50 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-amber-300">엔지니어 티어 승급 로드맵</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {ENDING_TIERS.map((tier) => {
                const isCurrent = tier.id === tierEval.tier.id;
                const isPassed = tierEval.tier.order > tier.order;
                return (
                  <div
                    key={tier.id}
                    className={`px-1.5 py-2 rounded-xl border text-center transition-all ${
                      isCurrent
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow-xs'
                        : isPassed
                          ? 'bg-emerald-900/35 border-emerald-500/40 text-emerald-200'
                          : 'bg-slate-900/80 border-slate-700 text-slate-400'
                    }`}
                  >
                    <div className="text-[10px] font-mono-nums opacity-80">
                      TIER {tier.order}
                    </div>
                    <div className="text-[11px] sm:text-xs font-extrabold truncate mt-0.5">
                      {tier.nameKo}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Key Performance Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>웨이퍼 수율</span>
              </div>
              <div className="font-mono-nums text-xl font-extrabold text-emerald-950 mt-1">
                {yieldPct}%
              </div>
              <div className="text-[10px] text-emerald-800">
                양품 {goodDies}/{totalDies}칩
              </div>
            </div>

            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
              <div className="flex items-center gap-1 text-[11px] font-bold text-sky-700">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>퀴즈 정답률</span>
              </div>
              <div className="font-mono-nums text-xl font-extrabold text-sky-950 mt-1">
                {quizAccuracy}%
              </div>
              <div className="text-[10px] text-sky-800">
                정답 {quizCorrect}/{Math.max(1, quizAttempts)}문제
              </div>
            </div>

            <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
              <div className="flex items-center gap-1 text-[11px] font-bold text-purple-700">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>몬스터 처치</span>
              </div>
              <div className="font-mono-nums text-xl font-extrabold text-purple-950 mt-1">
                {monstersSlain}마리
              </div>
              <div className="text-[10px] text-purple-800">
                파티클 방어 성공
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
              <div className="flex items-center gap-1 text-[11px] font-bold text-indigo-700">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>걸린 시간</span>
              </div>
              <div className="font-mono-nums text-xl font-extrabold text-indigo-950 mt-1">
                {timeFormatted}
              </div>
              <div className="text-[10px] text-indigo-800">
                입장 → 칩 완성
              </div>
            </div>
          </div>

          {/* Skipped Stages Section */}
          {skippedStageItems.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
                  <FastForward className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>건너뛴 단계 ({skippedStageItems.length}개)</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRetryStage(skippedStageItems[0].id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>다시 도전하기</span>
                </button>
              </div>
              <p className="text-xs text-amber-800">
                건너뛴 단계는 퀴즈 점수나 수율에서 감점되지 않았습니다. 원하는 단계를 눌러 직접 실습에 다시 도전해 보세요!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {skippedStageItems.map((stage) => (
                  <div
                    key={stage.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-amber-200 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900">
                        {stage.order}. {stage.nameKo}
                      </span>
                      <span className="text-slate-500 ml-1.5 text-[11px]">
                        ({stage.nameEn})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRetryStage(stage.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] shrink-0 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>다시 도전하기</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportImage}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-extrabold shadow-xs transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{savedNotice ? '이미지 저장 완료!' : '결과 이미지 저장하기'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenEncyclopedia}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold"
              >
                <BookOpen className="w-4 h-4" />
                <span>공정 도감</span>
              </button>
              <button
                type="button"
                onClick={onOpenWaferViewer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-bold"
              >
                <Layers className="w-4 h-4 text-sky-400" />
                <span>웨이퍼 단면</span>
              </button>
              {onOpenTransistorEnding && (
                <button
                  type="button"
                  onClick={onOpenTransistorEnding}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-extrabold shadow-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>완성된 트랜지스터 3D</span>
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold"
              >
                <RotateCcw className="w-4 h-4" />
                <span>다시하기</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold"
              >
                <Sparkles className="w-4 h-4" />
                <span>계속 둘러보기</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
