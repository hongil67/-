import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  Lightbulb,
  Microscope,
  RotateCcw,
  ScanLine,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  FabBayId,
  PHOTO_BAY_PARAMS,
  PHOTO_LITHO_STEPS,
} from '../../data/processSteps';
import { ChampionId } from '../../data/champions';
import { MiniSimulationRequest } from '../../data/processAnimations';
import {
  EquipmentSafetyBar,
  useEquipmentSafety,
} from './EquipmentSafetyBar';
import { useQuizAssist } from './QuizAssistContext';

interface PhotoBayModalProps {
  alreadyCompleted: boolean;
  eStopConfirmed: boolean;
  championId?: ChampionId;
  onConfirmEStop: (bayId: FabBayId) => void;
  onCompletePhotoBay: () => void;
  onTriggerMiniSimulation?: (req: MiniSimulationRequest) => void;
  onQuizAttempt?: (isCorrect: boolean) => void;
  onRecordMistake?: () => void;
  onClose: () => void;
}

export const PhotoBayModal: React.FC<PhotoBayModalProps> = ({
  alreadyCompleted,
  eStopConfirmed,
  championId,
  onConfirmEStop,
  onCompletePhotoBay,
  onTriggerMiniSimulation,
  onQuizAttempt,
  onRecordMistake,
  onClose,
}) => {
  const triggerMiniSimRef = useRef(onTriggerMiniSimulation);
  triggerMiniSimRef.current = onTriggerMiniSimulation;
  const { forgiveWrongAttempt, hintTokens, consumeHintToken } = useQuizAssist();
  const [revealedQuizSteps, setRevealedQuizSteps] = useState<number[]>([]);
  const safety = useEquipmentSafety({
    bayId: 'photo',
    eStopConfirmed,
    onConfirmEStop,
  });

  const actionTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    };
  }, []);

  const handleEquipmentAction = useCallback(() => {
    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    actionTimerRef.current = window.setTimeout(() => {
      safety.maybeTriggerAbnormal();
    }, 550);
  }, [safety]);

  const [stepIdx, setStepIdx] = useState(0);
  const [stepActionDone, setStepActionDone] = useState(false);
  const [quizAnswerCorrect, setQuizAnswerCorrect] = useState<boolean | null>(null);
  const [quizSelected, setQuizSelected] = useState<boolean | null>(null);

  // Step 1: Cleaning & HMDS
  const [cleanedSurface, setCleanedSurface] = useState(false);
  const [hmdsApplied, setHmdsApplied] = useState(false);

  // Step 2: Spin Coater
  const [rpm, setRpm] = useState(PHOTO_BAY_PARAMS.spinCoater.defaultRpm);
  const [spinning, setSpinning] = useState(false);

  // Step 3: Soft Bake
  const [sbTemp, setSbTemp] = useState<number>(100);
  const [sbTime, setSbTime] = useState<number>(90);
  const [sbResult, setSbResult] = useState<'none' | 'under' | 'over' | 'ok'>('none');

  // Step 4: Exposure (Aligner vs Scanner)
  const [exposureMode, setExposureMode] = useState<'aligner' | 'scanner'>('aligner');
  const [alignX, setAlignX] = useState(11);
  const [alignY, setAlignY] = useState(-7);
  const [alignTheta, setAlignTheta] = useState(4);
  const [vacuumMode, setVacuumMode] = useState<'soft' | 'hard' | 'vacuum'>('hard');
  const [uvFlashing, setUvFlashing] = useState(false);
  const [alignerOutcome, setAlignerOutcome] = useState<'none' | 'misaligned' | 'ok'>('none');
  const [scannerSource, setScannerSource] = useState<'arf' | 'euv'>('euv');
  const [scannedDies, setScannedDies] = useState(0);
  const [isScanning, setIsScanning] = useState(false);

  // Step 5: PEB
  const [pebSmoothed, setPebSmoothed] = useState(false);

  // Step 6: Develop
  const [developing, setDeveloping] = useState(false);
  const [developed, setDeveloped] = useState(false);

  // Step 7: Hard Bake
  const [hardBaked, setHardBaked] = useState(false);

  // Step 8: Inspection Microscope
  const [magnification, setMagnification] = useState<5 | 10 | 100>(5);
  const [defectFound, setDefectFound] = useState(false);

  const currentStep = PHOTO_LITHO_STEPS[stepIdx];

  // Computed Spin Coater PR thickness (in micrometers, ~1.0um at 3000rpm)
  const prThicknessUm = useMemo(() => {
    const val = Math.sqrt(3000 / rpm) * 1.0;
    return Number(val.toFixed(2));
  }, [rpm]);

  // Step 2 Spin animation timer
  useEffect(() => {
    if (!spinning) return;
    const t = window.setTimeout(() => {
      setSpinning(false);
      setStepActionDone(true);
      triggerMiniSimRef.current?.({
        processId: 'photo',
        stepIds: ['photo_1'],
        customTitleKo: '2-2. 포토 — 스핀 코팅 (Spin Coating)',
        customChangeSummary:
          '웨이퍼 회전 원심력으로 주황색 감광액(PR)이 얇고 균일한 막으로 코팅되었습니다.',
        withDive: true,
      });
    }, 1100);
    return () => window.clearTimeout(t);
  }, [spinning]);

  // Step 4 Scanner die-by-die animation
  useEffect(() => {
    if (!isScanning) return;
    let count = 0;
    const interval = window.setInterval(() => {
      count += 1;
      if (count >= 16) {
        window.clearInterval(interval);
        setScannedDies(16);
        setIsScanning(false);
        setStepActionDone(true);
        triggerMiniSimRef.current?.({
          processId: 'photo',
          stepIds: ['photo_3'],
          customTitleKo: '2-4. 포토 — 스캐너 자외선 노광 (Exposure)',
          customChangeSummary:
            '노광 빛이 마스크의 열린 틈을 통과해 빛을 받은 감광액 영역이 화학적으로 변화했습니다.',
          withDive: true,
        });
      } else {
        setScannedDies(count);
      }
    }, 140);
    return () => window.clearInterval(interval);
  }, [isScanning]);

  // Step 6 Develop animation timer
  useEffect(() => {
    if (!developing) return;
    const t = window.setTimeout(() => {
      setDeveloping(false);
      setDeveloped(true);
      setStepActionDone(true);
      triggerMiniSimRef.current?.({
        processId: 'photo',
        stepIds: ['photo_4'],
        customTitleKo: '2-6. 포토 — 현상 (Develop · 포지티브 감광액)',
        customChangeSummary:
          '현상액이 빛을 받은 감광액만 녹여내어 산화막 위에 선명한 회로 패턴이 드러났습니다.',
        withDive: true,
      });
    }, 1100);
    return () => window.clearTimeout(t);
  }, [developing]);

  const resetStepLocalState = () => {
    setStepActionDone(false);
    setQuizAnswerCorrect(null);
    setQuizSelected(null);
  };

  const handleAdvanceStep = () => {
    if (stepIdx < PHOTO_LITHO_STEPS.length - 1) {
      setStepIdx((i) => i + 1);
      resetStepLocalState();
    } else {
      onCompletePhotoBay();
      onClose();
    }
  };

  const handleTriggerAlignerExpose = () => {
    setUvFlashing(true);
    setAlignerOutcome('none');
    window.setTimeout(() => {
      setUvFlashing(false);
      const isAligned =
        Math.abs(alignX) <= 3 && Math.abs(alignY) <= 3 && Math.abs(alignTheta) <= 1.5;
      if (isAligned) {
        setAlignerOutcome('ok');
        setStepActionDone(true);
        triggerMiniSimRef.current?.({
          processId: 'photo',
          stepIds: ['photo_3'],
          customTitleKo: '2-4. 포토 — 자외선 노광 (Exposure)',
          customChangeSummary:
            '정밀 정렬 후 자외선 빛이 마스크를 통과해 빛을 받은 감광액 색이 옅게 변했습니다.',
          withDive: true,
        });
      } else {
        setAlignerOutcome('misaligned');
        onRecordMistake?.();
      }
    }, 1200);
  };

  const handleRunSoftBake = () => {
    if (sbTemp < 90 || sbTime < 60) {
      setSbResult('under');
      onRecordMistake?.();
    } else if (sbTemp > 120 || sbTime > 120) {
      setSbResult('over');
      onRecordMistake?.();
    } else {
      setSbResult('ok');
      setStepActionDone(true);
      triggerMiniSimRef.current?.({
        processId: 'photo',
        stepIds: ['photo_2'],
        customTitleKo: '2-3. 포토 — 소프트 베이크 (Soft Bake)',
        customChangeSummary:
          '적정 열처리로 감광액 속 용매가 증발하며 막이 균일하게 안정화되었습니다.',
        withDive: true,
      });
    }
  };

  const handleAnswerQuiz = (choice: boolean) => {
    if (quizAnswerCorrect !== null) return;
    setQuizSelected(choice);
    const isCorrect = choice === currentStep.quiz.answer;
    setQuizAnswerCorrect(isCorrect);
    onQuizAttempt?.(isCorrect);
  };

  const handleRetryQuiz = () => {
    setQuizSelected(null);
    setQuizAnswerCorrect(null);
  };

  const handleSkipQuizAndAdvance = () => {
    forgiveWrongAttempt();
    handleAdvanceStep();
  };

  // Alignment mark offset calculation for Left & Right microscope views
  const leftMarkDx = alignX * 1.4;
  const leftMarkDy = alignY * 1.4 - alignTheta * 2.2;
  const rightMarkDx = alignX * 1.4;
  const rightMarkDy = alignY * 1.4 + alignTheta * 2.2;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-900/55"
      onClick={() => {
        if (!uvFlashing && !spinning && !developing && !isScanning) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl bg-white border-2 border-amber-300 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Yellow Room Header */}
        <div className="px-5 py-3.5 bg-amber-100 border-b border-amber-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-amber-800 truncate">
                Yellow Room (500nm 이하 파장 차단) · Photolithography {stepIdx + 1}/8
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                {currentStep.order}. {currentStep.nameKo} ({currentStep.nameEn})
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-amber-900 hover:bg-amber-200/70 transition-colors shrink-0"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 8-Step Progress Bar */}
        <div className="px-5 py-2 bg-amber-50/70 border-b border-amber-100 flex items-center gap-1.5 overflow-x-auto">
          {PHOTO_LITHO_STEPS.map((st, idx) => {
            const done = idx < stepIdx || (idx === stepIdx && quizAnswerCorrect === true);
            const active = idx === stepIdx;
            return (
              <div
                key={st.id}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border ${
                  done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : active
                      ? 'bg-amber-400 border-amber-500 text-amber-950'
                      : 'bg-white border-slate-200 text-slate-400'
                }`}
              >
                {st.order}. {st.nameKo.split(' ')[0]}
              </div>
            );
          })}
        </div>

        {/* Equipment Power & Emergency Stop Control Bar */}
        <EquipmentSafetyBar
          equipmentName="트랙 & 노광 스캐너 (Track & Scanner)"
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

        {/* Main Interactive Content */}
        <div
          className="relative p-5 overflow-y-auto space-y-4"
          onClickCapture={() => {
            if (!safety.isOperationBlocked) handleEquipmentAction();
          }}
        >
          {safety.isOperationBlocked && (
            <div className="sticky top-0 z-10 p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 text-center shadow-sm">
              먼저 위 제어반에서 안전 점검(비상 정지 확인 / 해제 · MAIN ON)을 완료해 주세요!
            </div>
          )}
          <div className={safety.isOperationBlocked ? 'pointer-events-none opacity-45 space-y-4' : 'space-y-4'}>
          {alreadyCompleted && stepIdx === 0 && !cleanedSurface && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
              <span>이미 포토 공정을 완료했습니다. 복습하거나 다시 체험할 수 있어요!</span>
            </div>
          )}

          <p className="text-sm text-slate-700 leading-relaxed">
            <span className="font-bold text-slate-900">{currentStep.equipmentKo}: </span>
            {currentStep.shortDesc}
          </p>

          {/* ==================== STEP 1: CLEANING & HMDS ==================== */}
          {currentStep.id === 'hmds' && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-4">
              <svg viewBox="0 0 400 130" className="w-full h-32 rounded-xl bg-slate-900 border border-slate-800">
                {/* Oxide & Si */}
                <rect x="30" y="90" width="340" height="28" fill="#475569" />
                <rect x="30" y="74" width="340" height="16" fill="#818CF8" />
                <text x="200" y="109" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="700">
                  Si Wafer + SiO₂ 표면
                </text>

                {/* Hydrophilic Water Drops (before cleaning) */}
                {!cleanedSurface &&
                  [80, 145, 210, 275, 325].map((cx, i) => (
                    <g key={i}>
                      <circle cx={cx} cy="64" r="8" fill="#38BDF8" />
                      <text x={cx} y="50" textAnchor="middle" fill="#7DD3FC" fontSize="9">
                        H₂O
                      </text>
                    </g>
                  ))}

                {/* HMDS Hydrophobic Coupling Layer */}
                {hmdsApplied && (
                  <>
                    <rect x="30" y="66" width="340" height="8" fill="#34D399" />
                    <text x="200" y="56" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">
                      HMDS 소수성 접착층 형성 완료! (감광액 밀착력 ↑)
                    </text>
                  </>
                )}
              </svg>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={cleanedSurface}
                  onClick={() => setCleanedSurface(true)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                    cleanedSurface
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-sky-600 hover:bg-sky-700 text-white'
                  }`}
                >
                  {cleanedSurface ? '① 탈수 세정 완료 ✓' : '① 표면 세정 및 수분 제거'}
                </button>
                <button
                  type="button"
                  disabled={!cleanedSurface || hmdsApplied}
                  onClick={() => {
                    setHmdsApplied(true);
                    setStepActionDone(true);
                    triggerMiniSimRef.current?.({
                      processId: 'oxidation',
                      stepIds: ['ox_1', 'ox_2', 'ox_3'],
                      customTitleKo: '2-1. 열산화막(SiO₂) 성장 & HMDS 표면 준비',
                      customChangeSummary:
                        '실리콘 표면 위아래로 균일한 하늘색 산화막(SiO₂)이 자라고, HMDS 처리로 감광액 밀착 준비가 끝났습니다.',
                      withDive: true,
                    });
                  }}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                    hmdsApplied
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : !cleanedSurface
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-amber-500 hover:bg-amber-600 text-white'
                  }`}
                >
                  {hmdsApplied ? '② HMDS 처리 완료 ✓' : '② HMDS 증기 도포 (밀착력 향상)'}
                </button>
              </div>
            </div>
          )}

          {/* ==================== STEP 2: SPIN COATER ==================== */}
          {currentStep.id === 'spin_coat' && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7">
                  <svg viewBox="0 0 360 140" className="w-full h-36 rounded-xl bg-slate-900 border border-slate-800">
                    {/* Wafer Base */}
                    <rect x="30" y="96" width="300" height="24" rx="3" fill="#475569" />
                    <rect x="30" y="84" width="300" height="12" fill="#818CF8" />
                    {/* Dynamic PR Film Thickness proportional to 1/sqrt(RPM) */}
                    <rect
                      x="30"
                      y={84 - prThicknessUm * 24}
                      width="300"
                      height={prThicknessUm * 24}
                      fill="#FBBF24"
                      opacity="0.92"
                    />
                    <text
                      x="180"
                      y={84 - prThicknessUm * 24 - 10}
                      textAnchor="middle"
                      fill="#FDE047"
                      fontSize="11"
                      fontWeight="700"
                    >
                      감광액(PR) 두께: 약 {prThicknessUm} μm ({rpm.toLocaleString()} rpm)
                    </text>
                    {spinning && (
                      <text x="180" y="24" textAnchor="middle" fill="#38BDF8" fontSize="12" fontWeight="800">
                        고속 회전 중 · 원심력으로 균일 도포 중...
                      </text>
                    )}
                  </svg>
                </div>

                <div className="sm:col-span-5 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
                      <span>회전 속도 (RPM)</span>
                      <span className="font-mono-nums text-amber-700">{rpm} rpm</span>
                    </div>
                    <input
                      type="range"
                      min={PHOTO_BAY_PARAMS.spinCoater.minRpm}
                      max={PHOTO_BAY_PARAMS.spinCoater.maxRpm}
                      step={250}
                      value={rpm}
                      onChange={(e) => {
                        setRpm(Number(e.target.value));
                        setStepActionDone(false);
                      }}
                      className="w-full accent-amber-500"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>1,000 (두꺼움)</span>
                      <span>3,000 (적정)</span>
                      <span>6,000 (얇음)</span>
                    </div>
                  </div>

                  <div className="text-xs p-2.5 rounded-xl bg-white border border-amber-200 text-slate-700">
                    {rpm < PHOTO_BAY_PARAMS.spinCoater.optimalMin
                      ? '속도가 느려 PR 막이 두껍게 형성됩니다.'
                      : rpm > PHOTO_BAY_PARAMS.spinCoater.optimalMax
                        ? '속도가 빨라 PR 막이 매우 얇게 도포됩니다.'
                        : '적정 회전 속도로 균일한 PR 막 두께가 형성됩니다!'}
                  </div>

                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => setSpinning(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold transition-colors"
                  >
                    {spinning ? '스핀 코팅 중...' : '스핀 코팅 실행'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STEP 3: SOFT BAKE ==================== */}
          {currentStep.id === 'soft_bake' && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-700 mb-1.5">
                    베이크 온도 선택 (Temperature)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PHOTO_BAY_PARAMS.softBake.tempOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setSbTemp(opt.value);
                          setSbResult('none');
                        }}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold ${
                          sbTemp === opt.value
                            ? 'bg-amber-500 border-amber-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-700 mb-1.5">
                    베이크 시간 선택 (Time)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PHOTO_BAY_PARAMS.softBake.timeOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setSbTime(opt.value);
                          setSbResult('none');
                        }}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold ${
                          sbTime === opt.value
                            ? 'bg-amber-500 border-amber-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleRunSoftBake}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold"
                >
                  <Flame className="w-4 h-4" />
                  <span>핫플레이트 가열 시작</span>
                </button>
                <span className="font-mono-nums text-xs font-semibold text-slate-600">
                  설정: {sbTemp}℃ · {sbTime}초
                </span>
              </div>

              {sbResult !== 'none' && (
                <div
                  className={`p-3.5 rounded-xl border text-xs sm:text-sm ${
                    sbResult === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {sbResult === 'under' && (
                    <div>
                      <strong>불량 발생 (용매 잔류):</strong> 온도나 시간이 부족해 감광액 속 용매가 충분히 날아가지 않았습니다! 노광 중 기포가 생기거나 현상 시 패턴이 통째로 들뜰 수 있어요. (적정: 100℃ · 90초로 다시 시도해 보세요!)
                    </div>
                  )}
                  {sbResult === 'over' && (
                    <div>
                      <strong>불량 발생 (과열 열경화):</strong> 온도가 너무 높거나 오래 구워 감광액이 타버리듯 열경화되었습니다! 나중에 현상액에 녹지 않는 심각한 불량이 생겨요. (적정: 100℃ · 90초로 다시 시도해 보세요!)
                    </div>
                  )}
                  {sbResult === 'ok' && (
                    <div>
                      <strong>완벽한 소프트 베이크 완료!</strong> 100℃에서 90초간 구워 감광액 내 용매가 균일하게 증발하고 단단히 밀착되었습니다.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ==================== STEP 4: EXPOSURE (ALIGNER vs SCANNER) ==================== */}
          {currentStep.id === 'exposure' && (
            <div className="space-y-3">
              {/* Mode Selector */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setExposureMode('aligner')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                    exposureMode === 'aligner'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  [학교 실습 모드] 마스크 얼라이너
                </button>
                <button
                  type="button"
                  onClick={() => setExposureMode('scanner')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                    exposureMode === 'scanner'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  [실제 팹 모드] 노광 장비 (스캐너)
                </button>
              </div>

              {exposureMode === 'aligner' ? (
                <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
                  {/* Lumen Champion Passive: Alignment Mark Position Hint */}
                  {championId === 'lumen' && (
                    <div className="p-3 rounded-xl bg-violet-950 text-violet-100 border border-violet-400 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-amber-300">
                          루멘 패시브 [EUV 정렬 조준경]:
                        </strong>{' '}
                        {Math.abs(alignX) <= 3 &&
                        Math.abs(alignY) <= 3 &&
                        Math.abs(alignTheta) <= 1.5
                          ? '정렬 범위(±3 μm, ±1.5°) 안에 들어왔습니다! 지금 바로 자외선 노광을 시작하세요.'
                          : `보라색 점선 조준선을 따라 이동하세요 → 권장 보정: X ${
                              alignX === 0 ? '0' : alignX > 0 ? `-${alignX}` : `+${Math.abs(alignX)}`
                            } μm · Y ${
                              alignY === 0 ? '0' : alignY > 0 ? `-${alignY}` : `+${Math.abs(alignY)}`
                            } μm · θ ${
                              alignTheta === 0
                                ? '0'
                                : alignTheta > 0
                                  ? `-${alignTheta}`
                                  : `+${Math.abs(alignTheta)}`
                            }°`}
                      </div>
                      <span className="font-mono-nums px-2 py-0.5 rounded-md bg-violet-800 text-amber-200 font-bold">
                        목표: (0, 0, 0°)
                      </span>
                    </div>
                  )}

                  {/* Two Microscope Views at Top */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { title: '좌측 현미경 (Left Mark)', dx: leftMarkDx, dy: leftMarkDy },
                      { title: '우측 현미경 (Right Mark)', dx: rightMarkDx, dy: rightMarkDy },
                    ].map((scope, idx) => (
                      <div key={idx} className="bg-slate-900 rounded-xl p-2.5 border border-slate-700">
                        <div className="text-[11px] font-bold text-amber-300 text-center mb-1.5">
                          {scope.title}
                        </div>
                        <svg viewBox="0 0 120 80" className="w-full h-24 bg-slate-950 rounded-lg">
                          {/* Lumen Passive Target Crosshair + Guide Vector */}
                          {championId === 'lumen' && (
                            <g>
                              <line
                                x1="60"
                                y1="40"
                                x2={60 + scope.dx}
                                y2={40 + scope.dy}
                                stroke="#C084FC"
                                strokeWidth="1.5"
                                strokeDasharray="3 2"
                              />
                              <circle
                                cx="60"
                                cy="40"
                                r="5"
                                fill="none"
                                stroke="#34D399"
                                strokeWidth="1.2"
                                strokeDasharray="2 2"
                              />
                            </g>
                          )}
                          {/* Mask Fixed Box Target */}
                          <rect
                            x="44"
                            y="24"
                            width="32"
                            height="32"
                            fill="none"
                            stroke="#FBBF24"
                            strokeWidth="2"
                          />
                          {/* Wafer Movable Crosshair (+) */}
                          <g transform={`translate(${scope.dx}, ${scope.dy})`}>
                            <line x1="50" y1="40" x2="70" y2="40" stroke="#38BDF8" strokeWidth="3" />
                            <line x1="60" y1="30" x2="60" y2="50" stroke="#38BDF8" strokeWidth="3" />
                          </g>
                        </svg>
                      </div>
                    ))}
                  </div>

                  {/* X, Y, Theta Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span>X 이동</span>
                        <span className="font-mono-nums text-sky-700">{alignX} μm</span>
                      </div>
                      <input
                        type="range"
                        min={-20}
                        max={20}
                        value={alignX}
                        onChange={(e) => {
                          setAlignX(Number(e.target.value));
                          setAlignerOutcome('none');
                        }}
                        className="w-full accent-sky-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span>Y 이동</span>
                        <span className="font-mono-nums text-sky-700">{alignY} μm</span>
                      </div>
                      <input
                        type="range"
                        min={-20}
                        max={20}
                        value={alignY}
                        onChange={(e) => {
                          setAlignY(Number(e.target.value));
                          setAlignerOutcome('none');
                        }}
                        className="w-full accent-sky-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span>회전 (θ)</span>
                        <span className="font-mono-nums text-sky-700">{alignTheta}°</span>
                      </div>
                      <input
                        type="range"
                        min={-10}
                        max={10}
                        step={0.5}
                        value={alignTheta}
                        onChange={(e) => {
                          setAlignTheta(Number(e.target.value));
                          setAlignerOutcome('none');
                        }}
                        className="w-full accent-sky-600"
                      />
                    </div>
                  </div>

                  {/* Mask Vacuum Contact Strength */}
                  <div>
                    <div className="text-xs font-bold text-slate-800 mb-1.5">
                      Mask Vacuum 밀착 강도 선택 (해상도 vs 마스크 오염 트레이드오프)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {PHOTO_BAY_PARAMS.maskAligner.vacuumModes.map((vm) => (
                        <button
                          key={vm.id}
                          type="button"
                          onClick={() => setVacuumMode(vm.id)}
                          className={`p-2 rounded-xl border text-left text-[11px] transition-colors ${
                            vacuumMode === vm.id
                              ? 'bg-sky-50 border-sky-500 ring-1 ring-sky-500'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="font-bold text-slate-900">{vm.label}</div>
                          <div className="text-sky-700 mt-0.5">{vm.resolutionText}</div>
                          <div className="text-amber-700">{vm.riskText}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* UV Exposure Warning & Trigger */}
                  {uvFlashing && (
                    <div className="p-3 rounded-xl bg-violet-600 text-white font-bold text-sm flex items-center justify-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-300" />
                      <span>자외선(UV) 노광 중! 보안경 착용 · 직접 주시 금지</span>
                    </div>
                  )}

                  {alignerOutcome === 'misaligned' && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2">
                      <div>
                        <strong>정렬 오차 발생! 패턴이 어긋나게 노광되었습니다.</strong>
                        <div className="mt-0.5">
                          파란 십자(+) 마크가 노란 사각형(□) 중앙에 오도록 X, Y, 회전 슬라이더를 ±3 이하로 맞춘 뒤 다시 노광해 보세요!
                        </div>
                      </div>
                      <svg viewBox="0 0 280 56" className="w-full h-14 rounded-lg bg-slate-900 border border-rose-300">
                        <rect x="30" y="14" width="60" height="28" fill="none" stroke="#94A3B8" strokeDasharray="3 2" strokeWidth="1.5" />
                        <rect x="190" y="14" width="60" height="28" fill="none" stroke="#94A3B8" strokeDasharray="3 2" strokeWidth="1.5" />
                        <rect
                          x={30 + Math.max(-18, Math.min(18, alignX))}
                          y={14 + Math.max(-10, Math.min(10, alignY * 0.5))}
                          width="60"
                          height="28"
                          fill="#FB7185"
                          opacity="0.75"
                        />
                        <rect
                          x={190 + Math.max(-18, Math.min(18, alignX))}
                          y={14 + Math.max(-10, Math.min(10, alignY * 0.5))}
                          width="60"
                          height="28"
                          fill="#FB7185"
                          opacity="0.75"
                        />
                        <text x="140" y="32" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontWeight="700">
                          점선(목표) 대비 패턴 어긋남!
                        </text>
                      </svg>
                    </div>
                  )}

                  {alignerOutcome === 'ok' && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <strong>정밀 정렬 및 자외선 노광 성공!</strong> 좌·우 정렬 마크가 정확히 일치하여 회로 패턴이 선명하게 전사되었습니다.
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={uvFlashing}
                      onClick={handleTriggerAlignerExpose}
                      className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold"
                    >
                      {uvFlashing ? '자외선(UV) 노광 중...' : '자외선(UV) 노광 시작'}
                    </button>
                  </div>
                </div>
              ) : (
                /* Mode B: Fab Scanner (ArF Immersion vs EUV) */
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PHOTO_BAY_PARAMS.scannerComparison.map((sc) => {
                      const active = scannerSource === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setScannerSource(sc.id);
                            setScannedDies(0);
                          }}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            active
                              ? 'bg-sky-50 border-sky-600 ring-1 ring-sky-600'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="text-xs font-extrabold text-slate-900">
                            {sc.title}
                          </div>
                          <div className="font-mono-nums text-[11px] font-bold text-sky-700 mt-0.5">
                            {sc.wavelength} · {sc.optics}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                            {sc.summary}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Wafer Step-and-Scan Die Grid Animation */}
                  <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-900 rounded-xl p-4 text-white">
                    <svg viewBox="0 0 140 140" className="w-32 h-32 shrink-0">
                      <circle cx="70" cy="70" r="64" fill="#1E293B" stroke="#475569" strokeWidth="2" />
                      {Array.from({ length: 16 }).map((_, i) => {
                        const row = Math.floor(i / 4);
                        const col = i % 4;
                        const exposed = i < scannedDies;
                        const activeNow = isScanning && i === scannedDies;
                        return (
                          <rect
                            key={i}
                            x={28 + col * 22}
                            y={28 + row * 22}
                            width="18"
                            height="18"
                            rx="2"
                            fill={
                              activeNow
                                ? '#A855F7'
                                : exposed
                                  ? scannerSource === 'euv'
                                    ? '#38BDF8'
                                    : '#34D399'
                                  : '#334155'
                            }
                          />
                        );
                      })}
                    </svg>
                    <div className="space-y-2 flex-1">
                      <div className="text-xs font-bold text-sky-300">
                        스텝-앤-스캔(Step-and-Scan) 웨이퍼 칩 노광
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        실제 팹 스캐너는 웨이퍼 위 16개(실제 수백 개) 칩 영역(Die)을 정밀 스테이지로 이동하며 초고속으로 차례차례 노광합니다.
                      </p>
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={() => {
                          setScannedDies(0);
                          setIsScanning(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold"
                      >
                        <ScanLine className="w-4 h-4" />
                        <span>
                          {isScanning
                            ? `스캔 노광 중 (${scannedDies}/16 Die)`
                            : scannedDies === 16
                              ? '스캔 노광 완료 ✓ (다시 실행)'
                              : `${scannerSource.toUpperCase()} 스캐너 노광 시작`}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== STEP 5: PEB ==================== */}
          {currentStep.id === 'peb' && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
              <svg viewBox="0 0 380 120" className="w-full h-28 rounded-xl bg-slate-900 border border-slate-800">
                <rect x="30" y="90" width="320" height="20" fill="#475569" />
                {!pebSmoothed ? (
                  <>
                    {/* Wavy standing wave sidewalls */}
                    <path
                      d="M 100 90 Q 92 75 100 60 Q 108 45 100 32 L 160 32 Q 152 45 160 60 Q 168 75 160 90 Z"
                      fill="#FBBF24"
                    />
                    <path
                      d="M 220 90 Q 212 75 220 60 Q 228 45 220 32 L 280 32 Q 272 45 280 60 Q 288 75 280 90 Z"
                      fill="#FBBF24"
                    />
                    <text x="190" y="20" textAnchor="middle" fill="#FDE047" fontSize="11">
                      노광 직후: 측벽에 빛 간섭(정상파) 물결무늬 존재
                    </text>
                  </>
                ) : (
                  <>
                    <rect x="100" y="32" width="60" height="58" fill="#FBBF24" />
                    <rect x="220" y="32" width="60" height="58" fill="#FBBF24" />
                    <text x="190" y="20" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">
                      PEB 완료: 매끈하고 수직인 측벽 확보!
                    </text>
                  </>
                )}
              </svg>
              <button
                type="button"
                disabled={pebSmoothed}
                onClick={() => {
                  setPebSmoothed(true);
                  setStepActionDone(true);
                }}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold ${
                  pebSmoothed
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-500 hover:bg-amber-600 text-white'
                }`}
              >
                {pebSmoothed ? 'PEB 완료 (정상파 완화됨) ✓' : 'PEB 핫플레이트 가열 (110℃ · 60초)'}
              </button>
            </div>
          )}

          {/* ==================== STEP 6: DEVELOP (POSITIVE PR) ==================== */}
          {currentStep.id === 'develop' && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
              <svg viewBox="0 0 380 130" className="w-full h-32 rounded-xl bg-slate-900 border border-slate-800">
                <rect x="30" y="96" width="320" height="22" fill="#475569" />
                <rect x="30" y="82" width="320" height="14" fill="#818CF8" />

                {/* Unexposed PR lines stay */}
                <rect x="70" y="42" width="70" height="40" fill="#FBBF24" />
                <rect x="240" y="42" width="70" height="40" fill="#FBBF24" />

                {/* Exposed PR dissolves in developer! */}
                {!developed && (
                  <rect
                    x="140"
                    y="42"
                    width="100"
                    height="40"
                    fill="#FDE047"
                    opacity={developing ? 0.35 : 0.78}
                  />
                )}
                {developing && (
                  <text x="190" y="25" textAnchor="middle" fill="#38BDF8" fontSize="11" fontWeight="700">
                    TMAH 현상액이 노광된 감광액을 녹이는 중...
                  </text>
                )}
                {developed && (
                  <text x="190" y="25" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">
                    현상 완료! 노광된 부분이 녹아 회로 패턴이 드러났습니다
                  </text>
                )}
              </svg>
              <button
                type="button"
                disabled={developing || developed}
                onClick={() => setDeveloping(true)}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold ${
                  developed
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-sky-600 hover:bg-sky-700 text-white'
                }`}
              >
                {developing
                  ? '현상 진행 중...'
                  : developed
                    ? '현상 완료 (패턴 형성) ✓'
                    : '현상액(TMAH) 분사 시작 (포지티브 PR)'}
              </button>
            </div>
          )}

          {/* ==================== STEP 7: HARD BAKE ==================== */}
          {currentStep.id === 'hard_bake' && (
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-amber-200 text-xs sm:text-sm text-slate-700">
                130℃ 고온으로 구워 남아있는 현상액과 수분을 완전히 날리고, 다음 식각(Etching) 플라즈마를 견딜 수 있도록 감광액 패턴을 단단히 경화시킵니다.
              </div>
              <button
                type="button"
                disabled={hardBaked}
                onClick={() => {
                  setHardBaked(true);
                  setStepActionDone(true);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold ${
                  hardBaked
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span>{hardBaked ? '하드 베이크 완료 ✓' : '하드 베이크 실행 (130℃ · 90초)'}</span>
              </button>
            </div>
          )}

          {/* ==================== STEP 8: OPTICAL MICROSCOPE INSPECTION ==================== */}
          {currentStep.id === 'inspection' && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              {/* Lens Magnification Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Microscope className="w-4 h-4 text-sky-600" />
                  <span>반사형 광학 현미경 배율:</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {([5, 10, 100] as const).map((mag) => (
                    <button
                      key={mag}
                      type="button"
                      onClick={() => setMagnification(mag)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        magnification === mag
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {mag}배 ({mag}x)
                    </button>
                  ))}
                </div>
              </div>

              {/* Microscope Viewport */}
              <div className="relative rounded-xl bg-slate-950 border-2 border-slate-800 p-3 flex flex-col items-center">
                <svg viewBox="0 0 360 150" className="w-full h-36">
                  {magnification === 5 && (
                    <g>
                      {Array.from({ length: 12 }).map((_, i) => (
                        <rect
                          key={i}
                          x={24 + (i % 4) * 82}
                          y={14 + Math.floor(i / 4) * 44}
                          width="70"
                          height="34"
                          rx="3"
                          fill="#1E293B"
                          stroke="#FBBF24"
                          strokeWidth="1.5"
                        />
                      ))}
                      <text x="180" y="144" textAnchor="middle" fill="#94A3B8" fontSize="10">
                        5배 저배율: 웨이퍼 위 전체 다이(Die) 배열 확인 — 100배로 확대해 결함을 찾으세요!
                      </text>
                    </g>
                  )}

                  {magnification === 10 && (
                    <g>
                      {Array.from({ length: 8 }).map((_, i) => (
                        <rect
                          key={i}
                          x={20 + i * 42}
                          y="20"
                          width="22"
                          height="98"
                          fill="#F59E0B"
                          opacity="0.85"
                        />
                      ))}
                      <text x="180" y="140" textAnchor="middle" fill="#FDE047" fontSize="10">
                        10배 중배율: 배선 블록 윤곽 보임 — 미세 브리지 결함 확인을 위해 100배 선택!
                      </text>
                    </g>
                  )}

                  {magnification === 100 && (
                    <g>
                      {[45, 115, 185, 255].map((xPos, i) => (
                        <rect
                          key={i}
                          x={xPos}
                          y="16"
                          width="36"
                          height="104"
                          fill="#FBBF24"
                        />
                      ))}
                      {/* Clickable Pattern Bridge Defect between line 2 and 3 */}
                      <g
                        onClick={() => {
                          setDefectFound(true);
                          setStepActionDone(true);
                        }}
                        className="cursor-pointer"
                      >
                        <rect x="151" y="56" width="34" height="18" fill="#EF4444" />
                        <circle
                          cx="168"
                          cy="65"
                          r="22"
                          fill="none"
                          stroke={defectFound ? '#10B981' : '#F87171'}
                          strokeWidth="2.5"
                          strokeDasharray="4 3"
                        />
                      </g>
                      <text x="180" y="140" textAnchor="middle" fill={defectFound ? '#34D399' : '#FCA5A5'} fontSize="10.5" fontWeight="700">
                        {defectFound
                          ? '결함 검출 완료! (라인 간 브리지 불량 포착 ✓)'
                          : '100배 고배율: 두 배선 사이 빨간색 브리지(Bridge) 결함을 클릭하세요!'}
                      </text>
                    </g>
                  )}
                </svg>
              </div>

              {/* Fab CD-SEM & Overlay Metrology Educational Callout */}
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 flex items-start gap-2">
                <Eye className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                <div>
                  <strong>실제 반도체 팹의 계측 원리:</strong> 가시광선 광학 현미경은 빛의 파장 한계로 수십 nm 이하를 볼 수 없어, 실제 양산 팹에서는 전자빔으로 나노 선폭을 재는 <strong>CD-SEM</strong>과 아래층·위층 정렬 오차를 확인하는 <strong>오버레이 계측(Overlay Metrology)</strong> 장비를 사용합니다.
                </div>
              </div>
            </div>
          )}

          {/* ==================== END-OF-STEP OX QUIZ (REQUIRED EACH STEP) ==================== */}
          {stepActionDone && (
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-extrabold text-indigo-800">
                  단계 확인 OX 퀴즈 ({currentStep.order} / 8)
                </div>
                {quizAnswerCorrect === null &&
                  !revealedQuizSteps.includes(currentStep.order) &&
                  hintTokens > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (consumeHintToken()) {
                          setRevealedQuizSteps((prev) => [...prev, currentStep.order]);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[11px] font-extrabold transition-colors"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>힌트 1회 ({hintTokens})</span>
                    </button>
                  )}
              </div>
              <p className="text-sm font-bold text-slate-900 leading-snug">
                {currentStep.quiz.question}
              </p>

              {revealedQuizSteps.includes(currentStep.order) &&
                quizAnswerCorrect === null && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                    <strong className="text-amber-800">상점 힌트:</strong>{' '}
                    {currentStep.quiz.explanation}
                  </div>
                )}

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { val: true, label: 'O (맞다)' },
                  { val: false, label: 'X (틀리다)' },
                ].map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    disabled={quizAnswerCorrect !== null}
                    onClick={() => handleAnswerQuiz(opt.val)}
                    className={`py-2.5 px-4 rounded-xl border-2 font-extrabold text-sm transition-colors ${
                      quizSelected === opt.val
                        ? opt.val === currentStep.quiz.answer
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-rose-600 border-rose-600 text-white'
                        : quizAnswerCorrect !== null
                          ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                          : 'bg-white border-indigo-200 text-slate-800 hover:border-indigo-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {quizAnswerCorrect !== null && (
                <div
                  className={`p-3 rounded-xl border text-xs sm:text-sm space-y-2.5 ${
                    quizAnswerCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div>
                    <div className="font-bold flex items-center gap-1.5 mb-1">
                      {quizAnswerCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <RotateCcw className="w-4 h-4 text-rose-600" />
                      )}
                      <span>
                        {quizAnswerCorrect
                          ? '정답입니다!'
                          : `아쉬워요! 정답은 "${currentStep.quiz.answer ? 'O (맞다)' : 'X (틀리다)'}" 입니다.`}
                      </span>
                    </div>
                    <p className="leading-relaxed">{currentStep.quiz.explanation}</p>
                  </div>

                  {!quizAnswerCorrect && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleRetryQuiz}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-100/60 border border-rose-300 text-rose-800 text-xs font-bold transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>다시 풀기</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSkipQuizAndAdvance}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
                      >
                        <span>다음으로 넘어가기</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            8단계를 모두 마치고 OX 퀴즈를 통과하면 웨이퍼 단면에 감광액 패턴층이 추가됩니다.
          </div>

          <button
            type="button"
            disabled={quizAnswerCorrect !== true}
            onClick={handleAdvanceStep}
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              quizAnswerCorrect === true
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {stepIdx < PHOTO_LITHO_STEPS.length - 1 ? (
              <>
                <span>다음 단계로 ({stepIdx + 2}/8)</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>포토 공정 완료 · 단면 반영</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
