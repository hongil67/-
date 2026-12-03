import React, { useEffect } from 'react';
import { CheckCircle2, Monitor, RotateCcw, Smartphone, X } from 'lucide-react';
import {
  detectDefaultGraphicsQuality,
  detectIsMobileDevice,
  GRAPHICS_QUALITY_PRESETS,
  GraphicsQuality,
} from '../../utils/graphicsSettings';

interface GraphicsSettingsModalProps {
  quality: GraphicsQuality;
  isSoftwareGl: boolean;
  onSelectQuality: (next: GraphicsQuality) => void;
  onClose: () => void;
}

const QUALITY_ORDER: GraphicsQuality[] = ['low', 'medium', 'high'];

export const GraphicsSettingsModal: React.FC<GraphicsSettingsModalProps> = ({
  quality,
  isSoftwareGl,
  onSelectQuality,
  onClose,
}) => {
  const isMobile = detectIsMobileDevice();
  const recommended = detectDefaultGraphicsQuality(isSoftwareGl);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] bg-[#0B1736] text-slate-100 border-2 border-amber-400/70 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-amber-500/30 bg-[#071024] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/60 text-sky-300 flex items-center justify-center shrink-0">
              {isMobile ? (
                <Smartphone className="w-4 h-4" />
              ) : (
                <Monitor className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                그래픽 품질 설정
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {isSoftwareGl
                  ? '소프트웨어 WebGL 환경이 감지되어 낮음 품질로 동작합니다.'
                  : isMobile
                    ? '모바일 기기가 감지되어 기본 품질이 "낮음"으로 시작됩니다.'
                    : 'PC 환경에 맞춰 조명, 그림자, 앰비언트 오클루전, 블룸 효과를 조절하세요.'}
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
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
          {QUALITY_ORDER.map((id) => {
            const preset = GRAPHICS_QUALITY_PRESETS[id];
            const isSelected = quality === id;
            const isRecommended = recommended === id;
            const disabled = isSoftwareGl && id !== 'low';

            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectQuality(id)}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                  disabled
                    ? 'opacity-45 cursor-not-allowed bg-slate-900/60 border-slate-700/70'
                    : isSelected
                      ? 'bg-[#10224D] border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                      : 'bg-[#08122B] border-slate-700/80 hover:border-sky-400/70 hover:bg-[#0D1C40]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-extrabold text-white">
                        {preset.labelKo}
                      </span>
                      {isRecommended && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/60 text-sky-200 text-[10px] font-bold">
                          현재 기기 권장
                        </span>
                      )}
                      {isSelected && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/70 text-amber-200 text-[10px] font-bold">
                          적용 중
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{preset.descKo}</p>

                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-slate-300">
                        해상도 {preset.dpr[1]}x
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border ${
                          preset.shadows
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-900/90 border-slate-700 text-slate-400'
                        }`}
                      >
                        그림자 {preset.shadows ? `${preset.shadowMapSize}px` : '끔'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border ${
                          preset.enableAO
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-900/90 border-slate-700 text-slate-400'
                        }`}
                      >
                        AO {preset.enableAO ? '켜짐' : '끔'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border ${
                          preset.enableBloom
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-900/90 border-slate-700 text-slate-400'
                        }`}
                      >
                        선택적 블룸 {preset.enableBloom ? '켜짐' : '끔'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border ${
                          preset.enableFXAA
                            ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-900/90 border-slate-700 text-slate-400'
                        }`}
                      >
                        안티에일리어싱 {preset.enableFXAA ? 'FXAA' : '기본'}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 mt-1">
                    {isSelected ? (
                      <CheckCircle2 className="w-5 h-5 text-amber-400" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-600" />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-amber-500/25 bg-[#071024] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSelectQuality(recommended)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>기기 권장값({GRAPHICS_QUALITY_PRESETS[recommended].labelKo})으로 복원</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};
