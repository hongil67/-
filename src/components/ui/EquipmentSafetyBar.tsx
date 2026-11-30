import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Power,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { EMERGENCY_STOP_CONFIG, FabBayId } from '../../data/processSteps';
import {
  playEStopThud,
  playReleaseClick,
  playWarningBeep,
} from '../../utils/soundEffects';

export type EquipmentPowerState = 'on' | 'off' | 'alarm' | 'estopped';

interface UseEquipmentSafetyOptions {
  bayId: FabBayId;
  eStopConfirmed: boolean;
  onConfirmEStop: (bayId: FabBayId) => void;
}

export function useEquipmentSafety({
  bayId,
  eStopConfirmed,
  onConfirmEStop,
}: UseEquipmentSafetyOptions) {
  const [powerState, setPowerState] = useState<EquipmentPowerState>('on');
  const [coverOpen, setCoverOpen] = useState(false);
  const [twistAngle, setTwistAngle] = useState(0);
  const [abnormalEventIdx, setAbnormalEventIdx] = useState(0);
  const hasTriggeredAbnormalHereRef = useRef(false);

  // Periodic warning beep when abnormal smoke/alarm is active
  useEffect(() => {
    if (powerState !== 'alarm') return;
    playWarningBeep();
    const timer = window.setInterval(() => {
      playWarningBeep();
    }, 1150);
    return () => window.clearInterval(timer);
  }, [powerState]);

  const handleToggleCover = useCallback(() => {
    setCoverOpen((prev) => !prev);
    playReleaseClick();
  }, []);

  const handlePressMainOn = useCallback(() => {
    if (powerState === 'alarm' || powerState === 'estopped') return;
    setPowerState('on');
    setCoverOpen(false);
    playReleaseClick();
  }, [powerState]);

  const handlePressOff = useCallback(() => {
    if (powerState === 'alarm' || powerState === 'estopped') return;
    setPowerState('off');
    playReleaseClick();
  }, [powerState]);

  const handlePressEStop = useCallback(() => {
    if (!coverOpen) return;
    playEStopThud();

    if (!eStopConfirmed) {
      // First-time equipment location check completes cleanly
      onConfirmEStop(bayId);
      setCoverOpen(false);
      setPowerState('on');
      return;
    }

    setPowerState('estopped');
    setTwistAngle(0);
  }, [bayId, coverOpen, eStopConfirmed, onConfirmEStop]);

  const handleTwistRelease = useCallback(() => {
    if (powerState !== 'estopped') return;
    playReleaseClick();
    setTwistAngle(90);
    window.setTimeout(() => {
      setTwistAngle(0);
      setCoverOpen(false);
      setPowerState('off');
    }, 320);
  }, [powerState]);

  /**
   * Occasionally triggers an abnormal smoke + warning alarm during equipment operation.
   * Returns true if an abnormal alarm was triggered (caller should pause action).
   */
  const maybeTriggerAbnormal = useCallback(() => {
    if (!eStopConfirmed) return false;
    if (powerState !== 'on') return false;
    if (hasTriggeredAbnormalHereRef.current) return false;

    const guaranteedBay =
      bayId === 'deposition' || bayId === 'etching' || bayId === 'metallization';
    const shouldTrigger = guaranteedBay || Math.random() < 0.35;

    if (shouldTrigger) {
      hasTriggeredAbnormalHereRef.current = true;
      setAbnormalEventIdx(Math.floor(Math.random() * EMERGENCY_STOP_CONFIG.abnormalEvents.length));
      setCoverOpen(false);
      setPowerState('alarm');
      return true;
    }
    return false;
  }, [bayId, eStopConfirmed, powerState]);

  const isOperationBlocked = !eStopConfirmed || powerState !== 'on';

  return {
    powerState,
    coverOpen,
    twistAngle,
    abnormalEventIdx,
    isOperationBlocked,
    handleToggleCover,
    handlePressMainOn,
    handlePressOff,
    handlePressEStop,
    handleTwistRelease,
    maybeTriggerAbnormal,
  };
}

interface EquipmentSafetyBarProps {
  equipmentName: string;
  eStopConfirmed: boolean;
  powerState: EquipmentPowerState;
  coverOpen: boolean;
  twistAngle: number;
  abnormalEventIdx: number;
  onToggleCover: () => void;
  onPressMainOn: () => void;
  onPressOff: () => void;
  onPressEStop: () => void;
  onTwistRelease: () => void;
}

export const EquipmentSafetyBar: React.FC<EquipmentSafetyBarProps> = ({
  equipmentName,
  eStopConfirmed,
  powerState,
  coverOpen,
  twistAngle,
  abnormalEventIdx,
  onToggleCover,
  onPressMainOn,
  onPressOff,
  onPressEStop,
  onTwistRelease,
}) => {
  const eventInfo =
    EMERGENCY_STOP_CONFIG.abnormalEvents[abnormalEventIdx] ??
    EMERGENCY_STOP_CONFIG.abnormalEvents[0];

  return (
    <div className="border-b border-slate-200 bg-slate-900 text-white px-4 py-3 space-y-2.5 shrink-0">
      {/* Top Control Switch Strip: MAIN ON (Green) · OFF (Red) · Yellow Cover + Red E-Stop */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            장비 주전원 및 비상 정지 제어반 (EMO Panel)
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full ${
                powerState === 'on'
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34D399]'
                  : powerState === 'alarm'
                    ? 'bg-rose-500 animate-ping'
                    : powerState === 'estopped'
                      ? 'bg-amber-400'
                      : 'bg-slate-500'
              }`}
            />
            <span className="text-xs font-bold truncate">
              {powerState === 'on'
                ? `${equipmentName} · MAIN ON 정상 가동`
                : powerState === 'off'
                  ? '전원 OFF (초록 MAIN ON을 눌러 켜세요)'
                  : powerState === 'alarm'
                    ? '경고! 이상 연기·경고음 발생 — 비상 정지 누르세요!'
                    : '비상 정지(EMO) 잠금 — 화살표 방향으로 돌려서 해제'}
            </span>
          </div>
        </div>

        {/* Physical-style Control Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Green MAIN ON */}
          <button
            type="button"
            disabled={powerState === 'alarm' || powerState === 'estopped'}
            onClick={onPressMainOn}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition-all ${
              powerState === 'on'
                ? 'bg-emerald-500 border-emerald-300 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                : 'bg-emerald-800/70 hover:bg-emerald-700 border-emerald-600 text-emerald-100 disabled:opacity-40'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>MAIN ON</span>
          </button>

          {/* Red OFF */}
          <button
            type="button"
            disabled={powerState === 'alarm' || powerState === 'estopped'}
            onClick={onPressOff}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition-all ${
              powerState === 'off'
                ? 'bg-rose-600 border-rose-300 text-white shadow-sm'
                : 'bg-rose-900/70 hover:bg-rose-800 border-rose-700 text-rose-100 disabled:opacity-40'
            }`}
          >
            <span>OFF</span>
          </button>

          {/* Yellow Safety Cover enclosing Red Mushroom E-Stop Button */}
          <div className="relative flex items-center gap-1.5 pl-2 border-l border-slate-700">
            <div className="relative p-1 rounded-xl bg-amber-400/20 border-2 border-amber-400 flex items-center gap-1.5">
              {/* Yellow Flip Cover */}
              <button
                type="button"
                onClick={onToggleCover}
                title={coverOpen ? '노란 커버 닫기' : '노란 커버 열기'}
                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border transition-all ${
                  coverOpen
                    ? 'bg-amber-300 border-amber-200 text-amber-950 -translate-y-0.5'
                    : 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-amber-950 shadow-sm'
                }`}
              >
                {coverOpen ? '커버 열림 ▾' : '노란 커버 열기'}
              </button>

              {/* Red EMO Button inside Yellow Cover */}
              {powerState === 'estopped' ? (
                <button
                  type="button"
                  onClick={onTwistRelease}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 border-2 border-white text-white text-[11px] font-extrabold transition-transform"
                  style={{ transform: `rotate(${twistAngle}deg)` }}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>화살표(↻) 돌려 해제</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!coverOpen}
                  onClick={onPressEStop}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 text-[11px] font-extrabold transition-all ${
                    coverOpen
                      ? 'bg-red-600 hover:bg-red-500 border-white text-white shadow-[0_0_12px_rgba(239,68,68,0.8)] animate-pulse'
                      : 'bg-red-900/50 border-amber-400/50 text-red-200/70 cursor-not-allowed'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>비상 정지</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* First-time Equipment Mission Banner */}
      {!eStopConfirmed && (
        <div className="p-3 rounded-xl bg-amber-400/15 border border-amber-400/60 flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-100 leading-relaxed">
            <div className="font-extrabold text-amber-300">
              {EMERGENCY_STOP_CONFIG.firstCheckTitle}
            </div>
            <p className="mt-0.5">{EMERGENCY_STOP_CONFIG.firstCheckDesc}</p>
          </div>
        </div>
      )}

      {/* Abnormal Situation Smoke + Warning Alarm Banner */}
      {powerState === 'alarm' && (
        <div className="p-3 rounded-xl bg-rose-950/90 border-2 border-rose-500 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 animate-bounce">
              <Flame className="w-5 h-5" />
            </div>
            <div className="text-xs min-w-0">
              <div className="font-extrabold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{eventInfo.title}</span>
              </div>
              <p className="text-rose-100 mt-0.5 leading-relaxed">
                {eventInfo.detail}
              </p>
            </div>
          </div>

          {/* Animated Smoke Plume SVG */}
          <svg
            viewBox="0 0 90 54"
            className="w-20 h-12 shrink-0 rounded-lg bg-slate-950/80 border border-rose-500/40"
          >
            <g fill="#94A3B8" opacity="0.8">
              <circle cx="30" cy="40" r="8">
                <animate attributeName="cy" values="42;12;42" dur="1.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.85;0.15;0.85" dur="1.6s" repeatCount="indefinite" />
              </circle>
              <circle cx="48" cy="34" r="10">
                <animate attributeName="cy" values="38;8;38" dur="1.9s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.75;0.1;0.75" dur="1.9s" repeatCount="indefinite" />
              </circle>
              <circle cx="62" cy="42" r="7">
                <animate attributeName="cy" values="44;14;44" dur="1.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.8;0.15;0.8" dur="1.4s" repeatCount="indefinite" />
              </circle>
            </g>
            <text x="45" y="49" textAnchor="middle" fill="#FCA5A5" fontSize="8" fontWeight="700">
              연기 감지!
            </text>
          </svg>
        </div>
      )}

      {/* E-Stop Locked -> Twist Arrow Release Guide */}
      {powerState === 'estopped' && (
        <div className="p-3 rounded-xl bg-amber-950/80 border border-amber-400 flex items-center justify-between gap-3">
          <div className="text-xs text-amber-100 leading-relaxed">
            <div className="font-extrabold text-amber-300 flex items-center gap-1.5">
              <RotateCw className="w-4 h-4" />
              <span>비상 정지 작동 완료! 이제 화살표 방향으로 돌려서 해제하세요</span>
            </div>
            <p className="mt-0.5">{EMERGENCY_STOP_CONFIG.releaseGuide}</p>
          </div>
          <button
            type="button"
            onClick={onTwistRelease}
            className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 shadow-sm"
          >
            <RotateCw className="w-4 h-4" />
            <span>↻ 화살표 방향 회전 해제</span>
          </button>
        </div>
      )}

      {/* Power OFF Reminder */}
      {eStopConfirmed && powerState === 'off' && (
        <div className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-between gap-2 text-xs text-slate-200">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>장비가 안전하게 정지 상태입니다. 공정을 진행하려면 초록 MAIN ON 버튼을 누르세요.</span>
          </div>
          <button
            type="button"
            onClick={onPressMainOn}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0"
          >
            MAIN ON 켜기
          </button>
        </div>
      )}
    </div>
  );
};
