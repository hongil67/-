import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Cpu, PlayCircle, X } from 'lucide-react';
import {
  FabBayId,
  PROCESS_ENCYCLOPEDIA,
} from '../../data/processSteps';
import {
  PROCESS_ANIMATIONS,
  SimulationProcessId,
} from '../../data/processAnimations';

interface ProcessEncyclopediaModalProps {
  completedBays: FabBayId[];
  gowningPassed: boolean;
  airShowerDone: boolean;
  packagingCompleted: boolean;
  onWatchSimulation?: (processId: SimulationProcessId) => void;
  onClose: () => void;
}

export const ProcessEncyclopediaModal: React.FC<ProcessEncyclopediaModalProps> = ({
  completedBays,
  gowningPassed,
  airShowerDone,
  packagingCompleted,
  onWatchSimulation,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState(PROCESS_ENCYCLOPEDIA[0].id);

  const isEntryUnlocked = (
    rel?:
      | FabBayId
      | 'gowning'
      | 'air_shower'
      | 'oxidation'
      | 'packaging'
      | 'transistor_ending'
  ) => {
    if (!rel) return true;
    if (rel === 'gowning') return gowningPassed;
    if (rel === 'air_shower') return airShowerDone;
    if (rel === 'oxidation') {
      return completedBays.includes('cleaning') || completedBays.includes('photo');
    }
    if (rel === 'packaging' || rel === 'transistor_ending') {
      return packagingCompleted;
    }
    return completedBays.includes(rel);
  };

  const selected =
    PROCESS_ENCYCLOPEDIA.find((e) => e.id === selectedId) ?? PROCESS_ENCYCLOPEDIA[0];

  const completedCount = PROCESS_ENCYCLOPEDIA.filter((e) =>
    isEntryUnlocked(e.relatedBayId)
  ).length;

  const simulatableProcessId: SimulationProcessId | null =
    selected.relatedBayId &&
    selected.relatedBayId !== 'gowning' &&
    selected.relatedBayId !== 'air_shower' &&
    selected.relatedBayId in PROCESS_ANIMATIONS
      ? (selected.relatedBayId as SimulationProcessId)
      : null;

  const canWatchSelectedSim =
    Boolean(simulatableProcessId) &&
    isEntryUnlocked(selected.relatedBayId) &&
    Boolean(onWatchSimulation);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/55"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-indigo-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-700">
                Semiconductor Process Encyclopedia · 체험 도감 ({completedCount}/
                {PROCESS_ENCYCLOPEDIA.length})
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                반도체 공정 & 장비 도감 (Process Guide)
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-indigo-100"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Left Index List */}
          <div className="md:col-span-5 space-y-1.5 max-h-[58vh] overflow-y-auto pr-1">
            {PROCESS_ENCYCLOPEDIA.map((entry) => {
              const active = entry.id === selected.id;
              const done = isEntryUnlocked(entry.relatedBayId);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[10px] font-bold ${
                        active ? 'text-indigo-200' : 'text-indigo-600'
                      }`}
                    >
                      {entry.category}
                    </div>
                    <div className="text-xs font-bold truncate">{entry.titleKo}</div>
                  </div>
                  {done && (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-emerald-300' : 'text-emerald-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Detail Card */}
          <div className="md:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-indigo-700">
                  {selected.category} · {selected.titleEn}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                    isEntryUnlocked(selected.relatedBayId)
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  {isEntryUnlocked(selected.relatedBayId) ? '체험 완료 ✓' : '아직 미체험'}
                </span>
              </div>

              <h3 className="text-xl font-extrabold text-slate-900">
                {selected.titleKo}
              </h3>

              <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2 text-xs text-slate-700">
                <Cpu className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  <strong>주요 장비:</strong> {selected.equipment}
                </span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {selected.summary}
              </p>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950">
                <strong className="block text-amber-800 mb-0.5">핵심 기억 포인트</strong>
                {selected.keyTakeaway}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs text-slate-500">
                지금까지 배운 장비와 원리를 언제든 다시 복습할 수 있습니다.
              </span>

              {canWatchSelectedSim && simulatableProcessId && (
                <button
                  type="button"
                  onClick={() => onWatchSimulation?.(simulatableProcessId)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-extrabold transition-colors shadow-sm"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>공정 시뮬레이션 다시 보기</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
