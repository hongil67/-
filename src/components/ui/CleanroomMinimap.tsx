import React, { useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Compass,
  FlaskConical,
  Maximize2,
  Minimize2,
  Package,
  X,
} from 'lucide-react';
import {
  CLEANROOM_ALL_STATIONS,
  CleanroomStationSummary,
  FabBayId,
} from '../../data/processSteps';
import { PlayerPose } from '../three/FabScene';

interface CleanroomMinimapProps {
  playerPoseRef: React.MutableRefObject<PlayerPose>;
  hasFoup: boolean;
  completedBays: FabBayId[];
  skippedStages?: string[];
  packagingCompleted: boolean;
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  expanded: boolean;
  onToggleExpanded: () => void;
}

const getBadgeCenter = (st: CleanroomStationSummary): [number, number] => {
  const [ex, , ez] = st.equipmentPos;
  if (st.side === 'west') return [ex + 1.55, ez];
  if (st.side === 'east') return [ex - 1.55, ez];
  if (st.side === 'north') return [ex, ez + 1.65];
  return [ex, ez - 1.65];
};

const getLabelOffset = (
  st: CleanroomStationSummary
): { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' } => {
  if (st.side === 'west') return { dx: 1.05, dy: 0.25, anchor: 'start' };
  if (st.side === 'east') return { dx: -1.05, dy: 0.25, anchor: 'end' };
  if (st.side === 'north') return { dx: 0, dy: 1.45, anchor: 'middle' };
  return { dx: 0, dy: -1.15, anchor: 'middle' };
};

interface FloorplanSvgProps {
  playerPoseRef: React.MutableRefObject<PlayerPose>;
  hasFoup: boolean;
  completedBays: FabBayId[];
  skippedStages: string[];
  packagingCompleted: boolean;
  activeBayOrder: number;
  chemicalQuizDone: boolean;
  detailed: boolean;
}

const FloorplanSvg: React.FC<FloorplanSvgProps> = ({
  playerPoseRef,
  hasFoup,
  completedBays,
  skippedStages,
  packagingCompleted,
  activeBayOrder,
  chemicalQuizDone,
  detailed,
}) => {
  const playerMarkerRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const syncMarker = () => {
      const el = playerMarkerRef.current;
      if (el) {
        const { x, z, yaw } = playerPoseRef.current;
        const deg = ((Math.PI - yaw) * 180) / Math.PI;
        el.setAttribute(
          'transform',
          `translate(${x.toFixed(2)}, ${z.toFixed(2)}) rotate(${deg.toFixed(1)})`
        );
      }
      rafId = window.requestAnimationFrame(syncMarker);
    };
    rafId = window.requestAnimationFrame(syncMarker);
    return () => window.cancelAnimationFrame(rafId);
  }, [playerPoseRef]);

  const isStationDone = (st: CleanroomStationSummary) =>
    st.id === 'packaging'
      ? packagingCompleted
      : completedBays.includes(st.id as FabBayId);

  return (
    <svg
      viewBox="-11.0 -23.4 22.0 34.2"
      className="w-full h-full select-none"
      role="img"
      aria-label="클린룸 실습실 평면 미니맵"
    >
      <defs>
        <pattern
          id={detailed ? 'minimap-grid-lg' : 'minimap-grid-sm'}
          width="2"
          height="2"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 2 0 L 0 0 0 2"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="0.06"
            opacity="0.5"
          />
        </pattern>
      </defs>

      {/* Background */}
      <rect x="-11.0" y="-23.4" width="22.0" height="34.2" rx="1.2" fill="#F1F5F9" />

      {/* 1. Square Cleanroom Lab (20m x 20m: X -10..10, Z -22.3..-2.3) */}
      <rect
        x="-10.0"
        y="-22.3"
        width="20.0"
        height="20.0"
        rx="0.4"
        fill="#FFFFFF"
        stroke="#64748B"
        strokeWidth="0.22"
      />
      <rect
        x="-10.0"
        y="-22.3"
        width="20.0"
        height="20.0"
        fill={`url(#${detailed ? 'minimap-grid-lg' : 'minimap-grid-sm'})`}
      />

      {/* NW Photo Corner (Yellow Room Glass Enclosure: X -10..-4.4, Z -22.3..-13.6) */}
      <rect
        x="-10.0"
        y="-22.3"
        width="5.6"
        height="8.7"
        fill="#FEF08A"
        opacity="0.48"
      />
      {/* Photo glass partition walls with South (X -8.2..-5.4) & East (Z -19.4..-16.6) doorways */}
      <line x1="-10.0" y1="-13.6" x2="-8.2" y2="-13.6" stroke="#D97706" strokeWidth="0.2" />
      <line x1="-5.4" y1="-13.6" x2="-4.4" y2="-13.6" stroke="#D97706" strokeWidth="0.2" />
      <line x1="-4.4" y1="-22.3" x2="-4.4" y2="-19.4" stroke="#D97706" strokeWidth="0.2" />
      <line x1="-4.4" y1="-16.6" x2="-4.4" y2="-13.6" stroke="#D97706" strokeWidth="0.2" />
      <text
        x="-7.2"
        y="-20.9"
        textAnchor="middle"
        fill="#B45309"
        fontSize={detailed ? '0.68' : '0.82'}
        fontWeight="800"
      >
        옐로우 룸 (유리)
      </text>

      {/* Center Open Hub Ring & FOUP Stand */}
      <circle
        cx="0"
        cy="-11.8"
        r="2.4"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="0.14"
        strokeDasharray="0.45 0.35"
      />
      {/* FOUP Stand */}
      <rect
        x="0.45"
        y="-12.25"
        width="0.9"
        height="0.9"
        rx="0.18"
        fill={hasFoup ? '#10B981' : '#38BDF8'}
        stroke="#FFFFFF"
        strokeWidth="0.12"
      />
      {detailed && (
        <text x="1.25" y="-10.75" textAnchor="middle" fill="#0F172A" fontSize="0.48" fontWeight="700">
          FOUP 거치대
        </text>
      )}

      {/* Clockwise Process Ring Hint */}
      <circle
        cx="0"
        cy="-12.3"
        r="5.2"
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="0.12"
        strokeDasharray="0.5 0.5"
      />

      {/* Chemical Cabinet Marker (SW near exit wall) */}
      <rect
        x="-7.1"
        y="-3.3"
        width="1.4"
        height="0.8"
        rx="0.15"
        fill={chemicalQuizDone ? '#10B981' : '#F59E0B'}
        stroke="#FFFFFF"
        strokeWidth="0.1"
      />
      <text
        x="-6.4"
        y="-2.75"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="0.46"
        fontWeight="800"
      >
        GHS
      </text>

      {/* 2. Air Shower (X -1.7..1.7, Z -2.3..1.7) */}
      <rect
        x="-1.7"
        y="-2.3"
        width="3.4"
        height="4.0"
        fill="#E0F2FE"
        stroke="#0284C7"
        strokeWidth="0.18"
      />
      <text
        x="0"
        y="-0.1"
        textAnchor="middle"
        fill="#0369A1"
        fontSize={detailed ? '0.62' : '0.72'}
        fontWeight="800"
      >
        에어샤워
      </text>

      {/* 3. Gowning Room (X -5.8..5.8, Z 1.7..9.7) */}
      <rect
        x="-5.8"
        y="1.7"
        width="11.6"
        height="8.0"
        rx="0.35"
        fill="#EFF6FF"
        stroke="#64748B"
        strokeWidth="0.2"
      />
      <line x1="-5.6" y1="6.4" x2="5.6" y2="6.4" stroke="#CBD5E1" strokeWidth="0.14" strokeDasharray="0.35 0.3" />
      <text
        x="0"
        y="5.7"
        textAnchor="middle"
        fill="#475569"
        fontSize={detailed ? '0.76' : '0.9'}
        fontWeight="800"
      >
        탈의실 (Gowning)
      </text>
      {detailed && (
        <>
          <rect x="2.9" y="5.1" width="1.4" height="1.0" rx="0.15" fill="#93C5FD" />
          <text x="3.6" y="4.7" textAnchor="middle" fill="#1E40AF" fontSize="0.54" fontWeight="700">
            방진복 선반
          </text>
          <rect x="1.7" y="2.2" width="1.0" height="0.7" rx="0.15" fill="#7DD3FC" />
          <text x="2.2" y="3.5" textAnchor="middle" fill="#0369A1" fontSize="0.54" fontWeight="700">
            OX 점검대
          </text>
        </>
      )}

      {/* 4. 10 Stations along the Perimeter Walls (Clockwise 1 -> 10) */}
      {CLEANROOM_ALL_STATIONS.map((st) => {
        const done = isStationDone(st);
        const skipped = skippedStages.includes(st.id);
        const isActive = !done && st.order === activeBayOrder;
        const [bx, bz] = getBadgeCenter(st);
        const [ex, , ez] = st.equipmentPos;
        const label = getLabelOffset(st);

        const eqW = st.side === 'west' || st.side === 'east' ? 1.45 : 2.1;
        const eqH = st.side === 'west' || st.side === 'east' ? 2.1 : 1.45;

        return (
          <g key={st.id}>
            {/* Equipment Footprint Block */}
            <rect
              x={ex - eqW / 2}
              y={ez - eqH / 2}
              width={eqW}
              height={eqH}
              rx="0.22"
              fill={skipped ? '#FEF3C7' : done ? '#D1FAE5' : isActive ? '#E0F2FE' : '#E2E8F0'}
              stroke={skipped ? '#F59E0B' : done ? '#10B981' : isActive ? st.themeColor : '#94A3B8'}
              strokeWidth={isActive ? '0.2' : '0.12'}
            />

            {/* Active Target Ring */}
            {isActive && (
              <circle
                cx={bx}
                cy={bz}
                r={detailed ? 1.15 : 1.25}
                fill="none"
                stroke="#0284C7"
                strokeWidth="0.16"
                strokeDasharray="0.35 0.2"
              />
            )}

            {/* Station Number Circle */}
            <circle
              cx={bx}
              cy={bz}
              r={detailed ? 0.85 : 0.96}
              fill={skipped ? '#F59E0B' : done ? '#10B981' : isActive ? st.themeColor : '#475569'}
              stroke="#FFFFFF"
              strokeWidth="0.16"
            />

            {/* Inside Circle: Number (and Checkmark Badge if done!) */}
            <text
              x={bx}
              y={bz + (detailed ? 0.3 : 0.34)}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={detailed ? '0.82' : '0.94'}
              fontWeight="900"
            >
              {st.order}
            </text>

            {/* Green Checkmark Badge on Completed Equipment */}
            {done && (
              <g transform={`translate(${bx + 0.72}, ${bz - 0.72})`}>
                <circle cx="0" cy="0" r="0.54" fill="#059669" stroke="#FFFFFF" strokeWidth="0.13" />
                <path
                  d="M -0.24 0.02 L -0.05 0.22 L 0.28 -0.2"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="0.16"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Detailed Name Label in Expanded View */}
            {detailed && (
              <text
                x={bx + label.dx}
                y={bz + label.dy}
                textAnchor={label.anchor}
                fill={done ? '#065F46' : isActive ? '#0C4A6E' : '#334155'}
                fontSize="0.62"
                fontWeight="800"
              >
                {st.nameKo}
              </text>
            )}
          </g>
        );
      })}

      {/* 5. Live Player Position & Facing Cone */}
      <g ref={playerMarkerRef} transform="translate(0, 7.6) rotate(0)">
        {/* Facing Direction Cone (points Up = -Z at rotation 0) */}
        <polygon
          points="0,-1.75 0.78,0.1 0,-0.25 -0.78,0.1"
          fill="#0284C7"
          opacity="0.35"
        />
        {/* Outer Ring */}
        <circle cx="0" cy="0" r="0.68" fill="#FFFFFF" stroke="#0284C7" strokeWidth="0.2" />
        {/* Inner Player Dot */}
        <circle cx="0" cy="0" r="0.4" fill="#EF4444" />
      </g>
    </svg>
  );
};

export const CleanroomMinimap: React.FC<CleanroomMinimapProps> = ({
  playerPoseRef,
  hasFoup,
  completedBays,
  skippedStages = [],
  packagingCompleted,
  activeBayOrder,
  chemicalQuizDone,
  expanded,
  onToggleExpanded,
}) => {
  const completedCount = completedBays.length + (packagingCompleted ? 1 : 0);

  if (expanded) {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-900/55"
        onClick={onToggleExpanded}
      >
        <div
          className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Fullscreen Map Header */}
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-sky-700">
                  Cleanroom Lab Floorplan · 시계 방향 1~10번 공정
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  실습실 전체 지도
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono-nums text-xs font-bold px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                완료 {completedCount}/10
              </span>
              <button
                type="button"
                onClick={onToggleExpanded}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
              >
                <Minimize2 className="w-4 h-4" />
                <span>축소</span>
              </button>
              <button
                type="button"
                onClick={onToggleExpanded}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
                aria-label="지도 닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Large Map SVG */}
            <div className="lg:col-span-7 bg-slate-100 border border-slate-200 rounded-2xl p-3 flex flex-col items-center">
              <div className="w-full max-w-[440px] aspect-[22/34]">
                <FloorplanSvg
                  playerPoseRef={playerPoseRef}
                  hasFoup={hasFoup}
                  completedBays={completedBays}
                  skippedStages={skippedStages}
                  packagingCompleted={packagingCompleted}
                  activeBayOrder={activeBayOrder}
                  chemicalQuizDone={chemicalQuizDone}
                  detailed={true}
                />
              </div>

              {/* Legend */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-red-500 border-2 border-sky-600 inline-block" />
                  내 위치 및 시선
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center text-[9px] font-bold">
                    ✓
                  </span>
                  완료한 장비
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-amber-300 border border-amber-600 inline-block" />
                  유리 칸막이 포토(노란 조명)
                </span>
              </div>
            </div>

            {/* Station Directory (1~10 Clockwise List) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-xs text-sky-900 leading-relaxed">
                <strong className="font-bold">배치 안내:</strong> 에어샤워를 나오면 정사각형
                실습실 전체가 한눈에 보입니다. 벽을 따라{' '}
                <strong className="font-bold">시계 방향(1번 → 10번)</strong>으로 이동하며
                장비 앞 바닥 번호와 빛나는 화살표를 따라가세요!
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                {CLEANROOM_ALL_STATIONS.map((st) => {
                  const done =
                    st.id === 'packaging'
                      ? packagingCompleted
                      : completedBays.includes(st.id as FabBayId);
                  const skipped = skippedStages.includes(st.id);
                  const isActive = !done && st.order === activeBayOrder;

                  return (
                    <div
                      key={st.id}
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                        skipped
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : done
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : isActive
                              ? 'bg-sky-50 border-sky-400 text-sky-950 font-bold'
                              : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-6 h-6 rounded-lg text-white font-mono-nums font-extrabold text-xs flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: skipped
                              ? '#F59E0B'
                              : done
                                ? '#10B981'
                                : st.themeColor,
                          }}
                        >
                          {st.order}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold truncate">
                            {st.nameKo}
                            {st.isYellowLight ? ' · 유리 칸막이' : ''}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {st.nameEn}
                          </div>
                        </div>
                      </div>

                      {skipped ? (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-200 text-amber-900 text-[10px] font-bold shrink-0">
                          건너뜀
                        </span>
                      ) : done ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          완료
                        </span>
                      ) : isActive ? (
                        <span className="px-2 py-0.5 rounded-lg bg-sky-600 text-white text-[10px] font-bold shrink-0">
                          다음 공정
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-semibold shrink-0">
                          대기
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div
                  className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                    chemicalQuizDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <FlaskConical className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">
                    시약장 GHS {chemicalQuizDone ? '완료' : '대기'}
                  </span>
                </div>
                <div
                  className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                    hasFoup || completedBays.length > 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <Package className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">
                    중앙 FOUP {hasFoup || completedBays.length > 0 ? '수령' : '대기'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Compact Top-Left Minimap Card
  return (
    <div className="pointer-events-auto w-28 sm:w-40 bg-white/92 border border-slate-200/90 rounded-2xl shadow-md overflow-hidden backdrop-blur-xs">
      <div className="px-2 sm:px-2.5 py-1 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 min-w-0">
          <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-600 shrink-0" />
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-900 truncate">
            {completedCount}/10
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleExpanded}
          className="inline-flex items-center justify-center p-1 rounded-md bg-sky-100 hover:bg-sky-200 text-sky-800 transition-colors shrink-0"
          aria-label="지도 크게 보기"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      </div>

      <button
        type="button"
        onClick={onToggleExpanded}
        className="block w-full p-1 sm:p-1.5 hover:bg-slate-50/80 transition-colors text-left"
        aria-label="미니맵 확대"
      >
        <div className="w-full h-28 sm:h-36">
          <FloorplanSvg
            playerPoseRef={playerPoseRef}
            hasFoup={hasFoup}
            completedBays={completedBays}
            skippedStages={skippedStages}
            packagingCompleted={packagingCompleted}
            activeBayOrder={activeBayOrder}
            chemicalQuizDone={chemicalQuizDone}
            detailed={false}
          />
        </div>
      </button>
    </div>
  );
};
