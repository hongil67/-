import React from 'react';
import {
  BookOpen,
  Monitor,
  Navigation,
  Play,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  GRAPHICS_QUALITY_PRESETS,
  GraphicsQuality,
} from '../../utils/graphicsSettings';

interface SettingsPauseModalProps {
  volumePct: number;
  isMuted: boolean;
  graphicsQuality: GraphicsQuality;
  isSoftwareGl: boolean;
  onChangeVolumePct: (pct: number) => void;
  onToggleMute: () => void;
  onSelectGraphicsQuality: (quality: GraphicsQuality) => void;
  onOpenHowToPlay: () => void;
  onOpenQuickJump: () => void;
  onRestartGame: () => void;
  onResume: () => void;
}

const QUALITY_ORDER: GraphicsQuality[] = ['low', 'medium', 'high'];

export const SettingsPauseModal: React.FC<SettingsPauseModalProps> = ({
  volumePct,
  isMuted,
  graphicsQuality,
  isSoftwareGl,
  onChangeVolumePct,
  onToggleMute,
  onSelectGraphicsQuality,
  onOpenHowToPlay,
  onOpenQuickJump,
  onRestartGame,
  onResume,
}) => {
  const effectiveVolume = isMuted ? 0 : volumePct;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onResume}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 text-sky-400 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold">일시정지 · 설정</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="계속하기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5 Menu Items */}
        <div className="p-4 sm:p-5 space-y-3 bg-slate-50/70">
          {/* 1. 게임 방법 다시 보기 */}
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="w-full px-4 py-3 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 flex items-center justify-between text-sm font-bold text-slate-800 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
              <span>게임 방법 다시 보기</span>
            </span>
          </button>

          {/* 2. 음량 */}
          <div className="px-4 py-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                {effectiveVolume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-500 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-sky-600 shrink-0" />
                )}
                <span>음량</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-nums text-xs font-bold text-slate-600 w-9 text-right">
                  {effectiveVolume}%
                </span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                    isMuted
                      ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                      : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {isMuted ? '음소거 해제' : '음소거'}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={effectiveVolume}
              onChange={(e) => {
                const nextPct = Number(e.target.value);
                if (isMuted && nextPct > 0) {
                  onToggleMute();
                }
                onChangeVolumePct(nextPct);
              }}
              aria-label="전체 음량"
              className="w-full accent-sky-600 cursor-pointer"
            />
          </div>

          {/* 3. 그래픽 품질 */}
          <div className="px-4 py-3 rounded-xl bg-white border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Monitor className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>그래픽 품질</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {QUALITY_ORDER.map((q) => {
                const active = graphicsQuality === q;
                const lockedOut = isSoftwareGl && q !== 'low';
                return (
                  <button
                    key={q}
                    type="button"
                    disabled={lockedOut}
                    onClick={() => onSelectGraphicsQuality(q)}
                    className={`py-2 px-2 rounded-lg border text-xs font-extrabold transition-colors ${
                      lockedOut
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        : active
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300'
                    }`}
                  >
                    {GRAPHICS_QUALITY_PRESETS[q].labelKo}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. 공정 바로가기 */}
          <button
            type="button"
            onClick={onOpenQuickJump}
            className="w-full px-4 py-3 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 flex items-center justify-between text-sm font-bold text-slate-800 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Navigation className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>공정 바로가기</span>
            </span>
          </button>

          {/* 5. 처음으로 */}
          <button
            type="button"
            onClick={onRestartGame}
            className="w-full px-4 py-3 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 flex items-center justify-between text-sm font-bold text-rose-700 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-rose-600 shrink-0" />
              <span>처음으로</span>
            </span>
          </button>
        </div>

        {/* Resume Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>계속하기</span>
          </button>
        </div>
      </div>
    </div>
  );
};
