import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Play, X } from 'lucide-react';
import {
  FabBayDefinition,
  FabBayId,
  METROLOGY_DATA,
} from '../../data/processSteps';
import { ChampionId } from '../../data/champions';
import {
  DepositionMethodId,
  MiniSimulationRequest,
} from '../../data/processAnimations';
import { CleaningBayModal } from './bays/CleaningBayModal';
import { DepositionBayModal } from './bays/DepositionBayModal';
import { EtchingBayModal } from './bays/EtchingBayModal';
import { IonImplantBayModal } from './bays/IonImplantBayModal';
import { CmpBayModal } from './bays/CmpBayModal';
import { MetallizationBayModal } from './bays/MetallizationBayModal';
import { EdsTestBayModal } from './bays/EdsTestBayModal';
import { BayQuizSection } from './bays/BayQuizSection';
import {
  EquipmentSafetyBar,
  useEquipmentSafety,
} from './EquipmentSafetyBar';

interface BayProcessModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  eStopConfirmed: boolean;
  processMistakes: number;
  particleWaferHits?: number;
  championId?: ChampionId;
  depositionMethod?: DepositionMethodId;
  onDepositionMethodChange?: (method: DepositionMethodId) => void;
  onConfirmEStop: (bayId: FabBayId) => void;
  onCompleteBay: (bayId: FabBayDefinition['id']) => void;
  onCompleteEds: (yieldPct: number, goodCount: number, totalCount: number) => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt: (isCorrect: boolean) => void;
  onRecordMistake: () => void;
  onClose: () => void;
}

export const BayProcessModal: React.FC<BayProcessModalProps> = ({
  bay,
  alreadyCompleted,
  eStopConfirmed,
  processMistakes,
  particleWaferHits = 0,
  championId,
  depositionMethod,
  onDepositionMethodChange,
  onConfirmEStop,
  onCompleteBay,
  onCompleteEds,
  onTriggerMiniSimulation,
  onQuizAttempt,
  onRecordMistake,
  onClose,
}) => {
  const safety = useEquipmentSafety({
    bayId: bay.id,
    eStopConfirmed,
    onConfirmEStop,
  });

  const actionTimerRef = useRef<number | null>(null);
  const actionCountRef = useRef(0);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current) {
        window.clearTimeout(actionTimerRef.current);
      }
    };
  }, []);

  const handleEquipmentAction = useCallback(() => {
    actionCountRef.current += 1;
    if (actionCountRef.current < 1) return;
    if (actionTimerRef.current) {
      window.clearTimeout(actionTimerRef.current);
    }
    actionTimerRef.current = window.setTimeout(() => {
      safety.maybeTriggerAbnormal();
    }, 550);
  }, [safety]);

  const safetySlot = (
    <EquipmentSafetyBar
      equipmentName={bay.equipmentName}
      eStopConfirmed={eStopConfirmed}
      powerState={safety.powerState}
      coverOpen={safety.coverOpen}
      twistAngle={safety.twistAngle}
      abnormalEventIdx={safety.abnormalEventIdx}
      onToggleCover={safety.handleToggleCover}
      onPressMainOn={safety.handlePressMainOn}
      onPressOff={safety.handlePressOff}
      onPressEStop={safety.handlePressEStop}
      onTwistRelease={safety.handleTwistRelease}
    />
  );

  if (bay.id === 'cleaning') {
    return (
      <CleaningBayModal
        bay={bay}
        alreadyCompleted={alreadyCompleted}
        championId={championId}
        onCompleteBay={onCompleteBay}
        onTriggerMiniSimulation={onTriggerMiniSimulation}
        onQuizAttempt={onQuizAttempt}
        safetySlot={safetySlot}
        safetyLocked={safety.isOperationBlocked}
        onEquipmentAction={handleEquipmentAction}
        onClose={onClose}
      />
    );
  }
  if (bay.id === 'deposition') {
    return (
      <DepositionBayModal
        bay={bay}
        alreadyCompleted={alreadyCompleted}
        championId={championId}
        depositionMethod={depositionMethod}
        onDepositionMethodChange={onDepositionMethodChange}
        onCompleteBay={onCompleteBay}
        onTriggerMiniSimulation={onTriggerMiniSimulation}
        onQuizAttempt={onQuizAttempt}
        onRecordMistake={onRecordMistake}
        safetySlot={safetySlot}
        safetyLocked={safety.isOperationBlocked}
        onEquipmentAction={handleEquipmentAction}
        onClose={onClose}
      />
    );
  }
  if (bay.id === 'etching') {
    return (
      <EtchingBayModal
        bay={bay}
        alreadyCompleted={alreadyCompleted}
        championId={championId}
        onCompleteBay={onCompleteBay}
        onTriggerMiniSimulation={onTriggerMiniSimulation}
        onQuizAttempt={onQuizAttempt}
        onRecordMistake={onRecordMistake}
        safetySlot={safetySlot}
        safetyLocked={safety.isOperationBlocked}
        onEquipmentAction={handleEquipmentAction}
        onClose={onClose}
      />
    );
  }
  if (bay.id === 'ion_implant') {
    return (
      <IonImplantBayModal
        bay={bay}
        alreadyCompleted={alreadyCompleted}
        championId={championId}
        onCompleteBay={onCompleteBay}
        onTriggerMiniSimulation={onTriggerMiniSimulation}
        onQuizAttempt={onQuizAttempt}
        safetySlot={safetySlot}
        safetyLocked={safety.isOperationBlocked}
        onEquipmentAction={handleEquipmentAction}
        onClose={onClose}
      />
    );
  }
  if (bay.id === 'cmp') {
    return (
      <CmpBayModal
        bay={bay}
        alreadyCompleted={alreadyCompleted}
        onCompleteBay={onCompleteBay}
        onTriggerMiniSimulation={onTriggerMiniSimulation}
        onQuizAttempt={onQuizAttempt}
        safetySlot={safetySlot}
        safetyLocked={safety.isOperationBlocked}
        onEquipmentAction={handleEquipmentAction}
        onClose={onClose}
      />
    );
  }
  if (bay.id === 'metallization') {
    return (
      <MetallizationBayModal
        bay={bay}
        alreadyCompleted={alreadyCompleted}
        onCompleteBay={onCompleteBay}
        onTriggerMiniSimulation={onTriggerMiniSimulation}
        onQuizAttempt={onQuizAttempt}
        safetySlot={safetySlot}
        safetyLocked={safety.isOperationBlocked}
        onEquipmentAction={handleEquipmentAction}
        onClose={onClose}
      />
    );
  }
  if (bay.id === 'eds_test') {
    return (
      <EdsTestBayModal
        bay={bay}
        alreadyCompleted={alreadyCompleted}
        processMistakes={processMistakes}
        particleWaferHits={particleWaferHits}
        onCompleteEds={onCompleteEds}
        onTriggerMiniSimulation={onTriggerMiniSimulation}
        onQuizAttempt={onQuizAttempt}
        safetySlot={safetySlot}
        safetyLocked={safety.isOperationBlocked}
        onEquipmentAction={handleEquipmentAction}
        onClose={onClose}
      />
    );
  }

  return (
    <MetrologyBayProcessModal
      bay={bay}
      alreadyCompleted={alreadyCompleted}
      onCompleteBay={onCompleteBay}
      onTriggerMiniSimulation={onTriggerMiniSimulation}
      onQuizAttempt={onQuizAttempt}
      safetySlot={safetySlot}
      safetyLocked={safety.isOperationBlocked}
      onEquipmentAction={handleEquipmentAction}
      onClose={onClose}
    />
  );
};

interface MetrologyBayProcessModalProps {
  bay: FabBayDefinition;
  alreadyCompleted: boolean;
  onCompleteBay: (bayId: FabBayDefinition['id']) => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt: (isCorrect: boolean) => void;
  safetySlot?: React.ReactNode;
  safetyLocked?: boolean;
  onEquipmentAction?: () => void;
  onClose: () => void;
}

const MetrologyBayProcessModal: React.FC<MetrologyBayProcessModalProps> = ({
  bay,
  alreadyCompleted,
  onCompleteBay,
  onTriggerMiniSimulation,
  onQuizAttempt,
  safetySlot,
  safetyLocked = false,
  onEquipmentAction,
  onClose,
}) => {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(alreadyCompleted ? 100 : 0);
  const [justFinished, setJustFinished] = useState(false);
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;

  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const duration = 1600;
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        setRunning(false);
        setJustFinished(true);
        triggerMiniSimRef.current?.({
          processId: 'metrology',
          stepIds: ['met_1', 'met_2'],
          customTitleKo: '8. CD-SEM & 오버레이 비파괴 계측',
          withDive: true,
        });
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [running]);

  const isDone = alreadyCompleted || justFinished;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/45"
      onClick={() => {
        if (!running) onClose();
      }}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4"
          style={{ backgroundColor: '#F0F9FF' }}
        >
          <div>
            <div className="text-xs font-bold" style={{ color: bay.themeColor }}>
              Process 0{bay.order} · {bay.nameEn}
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {bay.order}. {bay.nameKo} — {bay.equipmentName}
            </h2>
          </div>
          {!running && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-black/5 transition-colors"
              aria-label="닫기"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {safetySlot}

        {/* Body */}
        <div
          className="relative p-5 overflow-y-auto space-y-4"
          onClickCapture={() => {
            if (!safetyLocked) onEquipmentAction?.();
          }}
        >
          {safetyLocked && (
            <div className="sticky top-0 z-10 p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 text-center shadow-sm">
              먼저 위 제어반에서 안전 점검(비상 정지 확인 / 해제 · MAIN ON)을 완료해 주세요!
            </div>
          )}
          <div className={safetyLocked ? 'pointer-events-none opacity-45 space-y-4' : 'space-y-4'}>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="text-xs font-bold text-sky-700">
              {METROLOGY_DATA.cardTitle}
            </div>
            <p className="text-sm text-slate-800 leading-relaxed">
              {METROLOGY_DATA.cardSummary}
            </p>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600">{bay.keyParamLabel}</span>
              <span className="font-mono-nums font-bold text-sky-700">
                {bay.keyParamValue}
              </span>
            </div>
          </div>

          {/* CD-SEM Scan Progress */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-700">
                CD-SEM 선폭 & 오버레이 비파괴 계측
              </span>
              <span className="font-mono-nums text-sky-700">
                {Math.round(progress)}%
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${progress}%`,
                  backgroundColor: isDone ? '#10B981' : bay.themeColor,
                }}
              />
            </div>

            {isDone && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{bay.waferLayerTitle}</span>
                </div>
                <p className="text-emerald-800">{bay.waferLayerDesc}</p>
              </div>
            )}

            <button
              type="button"
              disabled={running}
              onClick={() => {
                setProgress(0);
                setRunning(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>
                {running
                  ? 'CD-SEM 계측 진행 중...'
                  : isDone
                    ? '계측 통과 ✓ (다시 스캔)'
                    : 'CD-SEM & 오버레이 계측 시작'}
              </span>
            </button>
          </div>

          <BayQuizSection
            quiz={METROLOGY_DATA.quiz}
            unlocked={isDone}
            unlockHint="먼저 위 CD-SEM 계측 버튼을 눌러 스캔해 주세요"
            alreadyCompleted={alreadyCompleted}
            onQuizAttempt={onQuizAttempt}
            onComplete={() => onCompleteBay(bay.id)}
            onClose={onClose}
          />
          </div>
        </div>
      </div>
    </div>
  );
};
