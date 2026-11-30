import React from 'react';
import {
  Activity,
  Droplets,
  Gauge,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  CLEANROOM_ENV_METRICS,
  CLEANROOM_INFO_CARDS,
  CleanroomInfoCard,
} from '../../data/processSteps';

interface CleanroomInfoModalProps {
  selectedTab: CleanroomInfoCard['id'];
  onSelectTab: (tab: CleanroomInfoCard['id']) => void;
  onClose: () => void;
}

export const CleanroomInfoModal: React.FC<CleanroomInfoModalProps> = ({
  selectedTab,
  onSelectTab,
  onClose,
}) => {
  const activeCard =
    CLEANROOM_INFO_CARDS.find((c) => c.id === selectedTab) ?? CLEANROOM_INFO_CARDS[0];

  const getTabIcon = (id: CleanroomInfoCard['id']) => {
    switch (id) {
      case 'cleanliness':
        return <Sparkles className="w-4 h-4" />;
      case 'positive_pressure':
        return <Gauge className="w-4 h-4" />;
      case 'humidity':
        return <Droplets className="w-4 h-4" />;
      case 'esd':
        return <Zap className="w-4 h-4" />;
      case 'conduct':
        return <ShieldCheck className="w-4 h-4" />;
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
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-sky-700">
                Cleanroom Environmental Control · 모든 수치는 예시값입니다
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                클린룸 환경 패널 & 원리 설명 카드
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Wall Real-Time Environmental Panel Snapshot (예시값 명시) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CLEANROOM_ENV_METRICS.map((metric) => (
              <div
                key={metric.id}
                className="p-3 rounded-xl bg-slate-900 text-white border border-slate-800"
              >
                <div className="text-[11px] text-slate-400">
                  {metric.labelKo} ({metric.labelEn})
                </div>
                <div className="font-mono-nums text-sm font-bold text-sky-300 mt-1">
                  {metric.value}
                </div>
                <div className="text-[10px] text-amber-300 mt-1">
                  {metric.note}
                </div>
              </div>
            ))}
          </div>

          {/* Info Card Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CLEANROOM_INFO_CARDS.map((card) => {
              const active = card.id === activeCard.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onSelectTab(card.id)}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all min-h-[42px] ${
                    active
                      ? 'bg-sky-600 border-sky-600 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {getTabIcon(card.id)}
                  <span className="truncate">{card.titleKo.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Active Educational Explanation Card */}
          <div className="p-5 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-sky-700">
                  {activeCard.titleEn}
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {activeCard.titleKo}
                </h3>
              </div>
              <span className="font-mono-nums text-xs font-bold text-slate-700 bg-white border border-slate-200 px-3 py-1 rounded-lg">
                {activeCard.sampleValueLabel}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white border border-sky-100 flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm font-bold text-slate-900 leading-snug">
                {activeCard.headline}
              </p>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              {activeCard.summary}
            </p>

            <ul className="space-y-2 pt-1">
              {activeCard.bullets.map((b, idx) => (
                <li
                  key={idx}
                  className="text-xs sm:text-sm text-slate-700 bg-white/80 border border-slate-200/80 rounded-xl p-3 leading-relaxed"
                >
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
