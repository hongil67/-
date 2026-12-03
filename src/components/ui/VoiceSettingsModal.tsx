import React, { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Volume2, X } from 'lucide-react';
import {
  CHAMPIONS,
  ChampionDefinition,
  ChampionId,
  GEMINI_TTS_VOICE_CATALOG,
} from '../../data/champions';
import {
  getAvailableKoreanVoices,
  getChampionVoiceConfig,
  pickBrowserKoreanVoice,
  resetChampionVoiceOverrides,
  setChampionVoiceOverride,
  speakChampionLine,
  subscribeAvailableVoices,
  subscribeVoiceOverrides,
} from '../../utils/championVoice';

interface VoiceSettingsModalProps {
  isMuted: boolean;
  onUnmuteAndPreview?: () => void;
  onClose: () => void;
}

const FEMALE_VOICES = GEMINI_TTS_VOICE_CATALOG.filter(
  (v) => v.gender === 'female'
);
const MALE_VOICES = GEMINI_TTS_VOICE_CATALOG.filter(
  (v) => v.gender === 'male'
);

function getChampionSlotIndex(id: ChampionId): number {
  switch (id) {
    case 'lumen':
    case 'argon':
      return 0;
    case 'sputty':
    case 'ground':
      return 1;
    case 'hepa':
    case 'dopan':
      return 2;
  }
}

export const VoiceSettingsModal: React.FC<VoiceSettingsModalProps> = ({
  isMuted,
  onUnmuteAndPreview,
  onClose,
}) => {
  const [, setTick] = useState(0);
  const [koVoices, setKoVoices] = useState<SpeechSynthesisVoice[]>(() =>
    getAvailableKoreanVoices()
  );

  useEffect(() => {
    const unsubVoices = subscribeAvailableVoices(() => {
      setKoVoices(getAvailableKoreanVoices());
    });
    const unsubOverrides = subscribeVoiceOverrides(() => {
      setTick((t) => t + 1);
    });
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      unsubVoices();
      unsubOverrides();
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  const handlePreview = (champ: ChampionDefinition) => {
    if (isMuted && onUnmuteAndPreview) {
      onUnmuteAndPreview();
    }
    speakChampionLine(champ.selectLine, champ, false, undefined, {
      forceRetry: true,
      situation: 'select',
    });
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-[#0B1736] text-slate-100 border-2 border-amber-400/70 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-amber-500/30 bg-[#071024] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-300 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                챔피언 목소리 설정
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                감지된 브라우저 한국어 음성: {koVoices.length}개{' '}
                {koVoices.length > 0
                  ? `(${koVoices.map((v) => v.name).join(', ')})`
                  : '(음성 1개 이하일 때 높이/속도 차이로 구분)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {CHAMPIONS.map((champ) => {
            const resolved = getChampionVoiceConfig(champ);
            const autoBrowserVoice = pickBrowserKoreanVoice(
              koVoices,
              champ.gender,
              getChampionSlotIndex(champ.id),
              undefined,
              false
            );
            const autoLabel = autoBrowserVoice
              ? autoBrowserVoice.name
              : '시스템 기본 한국어';

            return (
              <div
                key={champ.id}
                className="p-3.5 rounded-xl bg-[#071024] border border-slate-700/80 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: champ.colors.primary }}
                    />
                    <span className="text-sm font-extrabold text-white">
                      {champ.nameKo}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {champ.nameEn} · {champ.gender === 'female' ? '여성' : '남성'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreview(champ)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>미리 듣기</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => resetChampionVoiceOverrides(champ.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold text-slate-200 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>기본값</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Gemini Voice Selector */}
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-amber-200">
                      Gemini TTS 목소리
                    </span>
                    <select
                      value={resolved.voiceName}
                      onChange={(e) =>
                        setChampionVoiceOverride(champ.id, {
                          voiceName: e.target.value,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1736] border border-slate-600 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      <optgroup label="여성 목소리 (Female)">
                        {FEMALE_VOICES.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.labelKo}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="남성 목소리 (Male)">
                        {MALE_VOICES.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.labelKo}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </label>

                  {/* Browser Fallback Voice Selector */}
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-sky-200">
                      브라우저 한국어 목소리 (폴백용)
                    </span>
                    <select
                      value={resolved.browserVoiceURI ?? ''}
                      onChange={(e) =>
                        setChampionVoiceOverride(champ.id, {
                          browserVoiceURI: e.target.value || undefined,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1736] border border-slate-600 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                    >
                      <option value="">자동 배정 (권장 · {autoLabel})</option>
                      {koVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Pitch / Rate Sliders + Style Prompt */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <label className="sm:col-span-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>높이 (Pitch)</span>
                      <span className="font-mono-nums font-bold text-amber-300">
                        {resolved.pitch.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.0}
                      step={0.05}
                      value={resolved.pitch}
                      onChange={(e) =>
                        setChampionVoiceOverride(champ.id, {
                          pitch: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="sm:col-span-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>속도 (Rate)</span>
                      <span className="font-mono-nums font-bold text-sky-300">
                        {resolved.rate.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.6}
                      step={0.05}
                      value={resolved.rate}
                      onChange={(e) =>
                        setChampionVoiceOverride(champ.id, {
                          rate: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="sm:col-span-6 space-y-1">
                    <span className="text-[11px] text-slate-300 block">
                      Gemini 스타일 지시문
                    </span>
                    <input
                      type="text"
                      maxLength={200}
                      value={resolved.style}
                      onChange={(e) =>
                        setChampionVoiceOverride(champ.id, {
                          style: e.target.value,
                        })
                      }
                      className="w-full px-2.5 py-1 rounded-lg bg-[#0B1736] border border-slate-600 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-amber-500/30 bg-[#071024] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => resetChampionVoiceOverrides()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>전체 기본값 복원</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};
