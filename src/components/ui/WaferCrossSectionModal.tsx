import React from 'react';
import { CheckCircle2, Layers, X } from 'lucide-react';
import { FAB_BAYS, FabBayId } from '../../data/processSteps';

interface WaferCrossSectionModalProps {
  hasFoup: boolean;
  completedBays: FabBayId[];
  onClose: () => void;
}

export const WaferCrossSectionModal: React.FC<WaferCrossSectionModalProps> = ({
  hasFoup,
  completedBays,
  onClose,
}) => {
  const has = (id: FabBayId) => completedBays.includes(id);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/45"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-sky-700">
                Wafer Cross-Section Viewer · 25 Wafers in FOUP
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                내 웨이퍼 단면 보기 (적층 구조 변화)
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

        {/* Body */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Live SVG Semiconductor Wafer Cross-Section */}
          <div className="md:col-span-7 flex flex-col justify-between bg-slate-900 rounded-2xl p-4 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
              <span className="font-semibold">실시간 소자 단면도 (Cross-Section)</span>
              <span className="font-mono-nums text-sky-400">
                {completedBays.length} / {FAB_BAYS.length} 공정 반영
              </span>
            </div>

            <svg
              viewBox="0 0 420 270"
              className="w-full h-auto rounded-xl bg-slate-950 border border-slate-800"
              role="img"
              aria-label="웨이퍼 반도체 소자 단면도"
            >
              {/* Subtle Grid */}
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path
                    d="M 20 0 L 0 0 0 20"
                    fill="none"
                    stroke="rgba(148,163,184,0.08)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="420" height="270" fill="url(#grid)" />

              {/* 0. Base Silicon Substrate (Always present) */}
              <rect x="30" y="180" width="360" height="65" rx="4" fill="#475569" />
              <text
                x="210"
                y="218"
                textAnchor="middle"
                fill="#E2E8F0"
                fontSize="12"
                fontWeight="700"
              >
                P-type Silicon Wafer 기판 (Si Substrate)
              </text>

              {/* 1. Cleaning: Ultra-clean surface glow */}
              {has('cleaning') && (
                <rect x="30" y="176" width="360" height="4" fill="#38BDF8" />
              )}

              {/* 5. Ion Implantation: N+ Source / Drain Wells inside Si */}
              {has('ion_implant') && (
                <>
                  <rect x="55" y="180" width="85" height="26" rx="4" fill="#A855F7" opacity="0.88" />
                  <text x="97" y="197" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
                    N+ 도핑
                  </text>
                  <rect x="280" y="180" width="85" height="26" rx="4" fill="#A855F7" opacity="0.88" />
                  <text x="322" y="197" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
                    N+ 도핑
                  </text>
                </>
              )}

              {/* 2. Deposition & 4. Etching: Oxide + Gate Layer */}
              {has('deposition') && !has('etching') && (
                <>
                  {/* Full un-etched Oxide + Poly/Dielectric */}
                  <rect x="30" y="160" width="360" height="16" fill="#818CF8" />
                  <rect x="30" y="138" width="360" height="22" fill="#6366F1" />
                  <text x="210" y="153" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                    증착된 절연막(SiO₂) & 박막 (Deposition)
                  </text>
                </>
              )}

              {/* 3. Photolithography: Photoresist Pattern (Before Etching) */}
              {has('photo') && !has('etching') && (
                <>
                  <rect x="155" y="114" width="110" height="24" rx="3" fill="#FBBF24" />
                  <text x="210" y="130" textAnchor="middle" fill="#78350F" fontSize="10" fontWeight="800">
                    감광액(PR) 노광 패턴
                  </text>
                </>
              )}

              {/* 4. Etching: Etched Gate Structure */}
              {has('etching') && (
                <>
                  <rect x="155" y="160" width="110" height="16" fill="#818CF8" />
                  <rect x="155" y="132" width="110" height="28" rx="2" fill="#F43F5E" />
                  <text x="210" y="150" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
                    식각된 게이트(Gate)
                  </text>
                </>
              )}

              {/* 6. CMP: Planarized Interlayer Dielectric (ILD) */}
              {has('cmp') && (
                <>
                  <path
                    d="M 30 112 L 390 112 L 390 180 L 265 180 L 265 132 L 155 132 L 155 180 L 30 180 Z"
                    fill="#14B8A6"
                    opacity="0.45"
                  />
                  <line x1="30" y1="112" x2="390" y2="112" stroke="#5EEAD4" strokeWidth="3" />
                  <text x="210" y="104" textAnchor="middle" fill="#5EEAD4" fontSize="10" fontWeight="700">
                    CMP 평탄화 완료 (Planarized ILD)
                  </text>
                </>
              )}

              {/* 7. Metallization: Cu Via + Top Metal Interconnects */}
              {has('metallization') && (
                <>
                  {/* Contact Vias down to N+ and Gate */}
                  <rect x="88" y="88" width="18" height="92" fill="#F97316" />
                  <rect x="201" y="88" width="18" height="44" fill="#F97316" />
                  <rect x="314" y="88" width="18" height="92" fill="#F97316" />
                  {/* Top Copper Metal Lines */}
                  <rect x="55" y="68" width="90" height="20" rx="3" fill="#FB923C" />
                  <rect x="165" y="68" width="90" height="20" rx="3" fill="#FB923C" />
                  <rect x="275" y="68" width="90" height="20" rx="3" fill="#FB923C" />
                  <text x="210" y="82" textAnchor="middle" fill="#FFF7ED" fontSize="10" fontWeight="800">
                    구리 금속배선(Cu) & 비아(Via)
                  </text>
                </>
              )}

              {/* 8. Metrology Inspection Scan Beam */}
              {has('metrology') && (
                <g>
                  <rect
                    x="46"
                    y="56"
                    width="328"
                    height="4"
                    rx="2"
                    fill="#38BDF8"
                    opacity="0.85"
                  />
                  <text x="210" y="48" textAnchor="middle" fill="#38BDF8" fontSize="10" fontWeight="700">
                    계측/검사(CD-SEM) 합격
                  </text>
                </g>
              )}

              {/* 9. EDS Test Probe Pins */}
              {has('eds_test') && (
                <g>
                  <line x1="100" y1="26" x2="100" y2="68" stroke="#34D399" strokeWidth="3" />
                  <line x1="210" y1="26" x2="210" y2="68" stroke="#34D399" strokeWidth="3" />
                  <line x1="320" y1="26" x2="320" y2="68" stroke="#34D399" strokeWidth="3" />
                  <rect x="135" y="10" width="150" height="20" rx="4" fill="#059669" />
                  <text x="210" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
                    EDS 양품 판정 (PASS)
                  </text>
                </g>
              )}
            </svg>

            <div className="mt-2.5 text-xs text-slate-400 leading-relaxed">
              {!hasFoup && completedBays.length === 0
                ? '아직 FOUP을 수령하지 않았습니다. 클린룸 복도의 수진 선배에게 웨이퍼 25장이 든 FOUP을 받아 공정을 시작하세요.'
                : completedBays.length === 0
                  ? '현재 세정 전 상태의 생 실리콘 웨이퍼입니다. 1번 세정 Bay부터 순서대로 로드포트에 올려보세요!'
                  : `가장 최근 완료 공정: ${FAB_BAYS[completedBays.length - 1]?.waferLayerTitle}`}
            </div>
          </div>

          {/* Right: Layer-by-Layer Checklist */}
          <div className="md:col-span-5 space-y-2">
            <div className="text-xs font-bold text-slate-700 mb-1">
              공정별 적층 히스토리 (Layer Stack)
            </div>
            {FAB_BAYS.map((bay) => {
              const done = has(bay.id);
              return (
                <div
                  key={bay.id}
                  className={`p-2.5 rounded-xl border text-xs transition-colors ${
                    done
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="flex items-center gap-1.5">
                      {done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: done ? '#10B981' : '#CBD5E1' }}
                        />
                      )}
                      <span>
                        {bay.order}. {bay.nameKo}
                      </span>
                    </span>
                    <span className="text-[10px]">{done ? '적용됨' : '대기'}</span>
                  </div>
                  {done && (
                    <div className="mt-1 text-[11px] text-emerald-800 leading-snug">
                      {bay.waferLayerTitle}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
