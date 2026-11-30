/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AIR_SHOWER_CONFIG,
  CharacterProfile,
  CleanroomInfoCard,
  FAB_BAYS,
  FabBayDefinition,
  FabBayId,
  GOWNING_STEPS,
  GowningItemId,
  SENIOR_ENGINEER,
} from './data/processSteps';
import { detectSoftwareWebGL } from './three/proceduralTextures';
import { FabScene, JoystickVector, NearbyTarget } from './components/three/FabScene';
import { CharacterCreator } from './components/ui/CharacterCreator';
import { GameHUD } from './components/ui/GameHUD';
import { GowningShelfModal } from './components/ui/GowningShelfModal';
import { ProhibitedQuizModal } from './components/ui/ProhibitedQuizModal';
import { BayProcessModal } from './components/ui/BayProcessModal';
import { PhotoBayModal } from './components/ui/PhotoBayModal';
import { WaferCrossSectionModal } from './components/ui/WaferCrossSectionModal';
import { CleanroomInfoModal } from './components/ui/CleanroomInfoModal';
import { PackagingModal } from './components/ui/PackagingModal';
import { EndingModal } from './components/ui/EndingModal';
import { ProcessEncyclopediaModal } from './components/ui/ProcessEncyclopediaModal';
import { ChemicalCabinetModal } from './components/ui/ChemicalCabinetModal';
import { NpcChatModal } from './components/ui/NpcChatModal';
import { playWarningBeep } from './utils/soundEffects';

export default function App() {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const [started, setStarted] = useState(false);
  const [profile, setProfile] = useState<CharacterProfile>({
    name: '',
    skinToneId: 'porcelain',
    hairStyle: 'short',
    hairColorId: 'espresso',
  });

  // Mission 1 State
  const [wornItems, setWornItems] = useState<GowningItemId[]>([]);
  const [quizPassed, setQuizPassed] = useState(false);

  // Mission 2 State (Air Shower & Interlock)
  const [frontDoorOpen, setFrontDoorOpen] = useState(false);
  const [rearDoorOpen, setRearDoorOpen] = useState(false);
  const [insideAirShower, setInsideAirShower] = useState(false);
  const [airShowerRunning, setAirShowerRunning] = useState(false);
  const [airShowerRemaining, setAirShowerRemaining] = useState(
    AIR_SHOWER_CONFIG.durationSeconds
  );
  const [airShowerCompleted, setAirShowerCompleted] = useState(false);
  const [corridorEntered, setCorridorEntered] = useState(false);

  // Mission 3 & 4 State (Cleanroom Interior: FOUP + 9 Bays + Packaging + Ending Metrics)
  const [hasFoup, setHasFoup] = useState(false);
  const [completedBays, setCompletedBays] = useState<FabBayId[]>([]);
  const [mountedBayId, setMountedBayId] = useState<FabBayId | null>(null);
  const [selectedBay, setSelectedBay] = useState<FabBayDefinition | null>(null);
  const [inYellowRoom, setInYellowRoom] = useState(false);

  const [startTimeMs, setStartTimeMs] = useState<number | null>(null);
  const [finishTimeMs, setFinishTimeMs] = useState<number | null>(null);
  const [processMistakes, setProcessMistakes] = useState(0);
  const [quizStats, setQuizStats] = useState({ correct: 0, attempts: 0 });
  const [edsResult, setEdsResult] = useState({
    yieldPct: 100,
    goodDies: 44,
    totalDies: 44,
  });
  const [packagingCompleted, setPackagingCompleted] = useState(false);

  // Turn 6 Safety, Conduct & AI NPC State
  const [confirmedEStopBays, setConfirmedEStopBays] = useState<FabBayId[]>([]);
  const [chemicalQuizDone, setChemicalQuizDone] = useState(false);
  const [isRunningToggle, setIsRunningToggle] = useState(false);
  const [currentZoneId, setCurrentZoneId] = useState<string>('gowning');

  // Modals & Prompts
  const [openModal, setOpenModal] = useState<
    | 'shelf'
    | 'quiz'
    | 'bay'
    | 'photo'
    | 'wafer'
    | 'info'
    | 'packaging'
    | 'ending'
    | 'encyclopedia'
    | 'chemical'
    | 'npc_chat'
    | null
  >(null);
  const [activeInfoTab, setActiveInfoTab] =
    useState<CleanroomInfoCard['id']>('cleanliness');
  const [activePrompt, setActivePrompt] = useState<NearbyTarget | null>(null);
  const [toastBanner, setToastBanner] = useState<{
    type: 'warning' | 'info' | 'success';
    text: string;
  } | null>(null);
  const [customNpcOverride, setCustomNpcOverride] = useState<string | null>(null);

  const joystickRef = useRef<JoystickVector>({ x: 0, y: 0 });
  const toastTimerRef = useRef<number | null>(null);
  const lastRunWarnRef = useRef<number>(0);

  const activeBayOrder = completedBays.length + 1;

  const showToast = useCallback(
    (type: 'warning' | 'info' | 'success', text: string, durationMs = 3800) => {
      setToastBanner({ type, text });
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastBanner(null);
      }, durationMs);
    },
    []
  );

  // 15-Second Air Shower Countdown Loop
  useEffect(() => {
    if (!airShowerRunning) return;

    const startTime = Date.now();
    const totalMs = AIR_SHOWER_CONFIG.durationSeconds * 1000;

    const timerId = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const leftSec = Math.max(0, (totalMs - elapsed) / 1000);
      setAirShowerRemaining(leftSec);

      if (leftSec <= 0) {
        window.clearInterval(timerId);
        setAirShowerRunning(false);
        setAirShowerCompleted(true);
        setCustomNpcOverride(null);
        showToast(
          'success',
          '15초 에어샤워가 완료되었습니다! 뒷문 인터락이 해제되었습니다.'
        );
      }
    }, 100);

    return () => window.clearInterval(timerId);
  }, [airShowerRunning, showToast]);

  const handleWearItem = useCallback(
    (itemId: GowningItemId) => {
      setWornItems((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
      setCustomNpcOverride(null);
      if (itemId === 'gloves') {
        showToast(
          'info',
          '방진 장갑 착용 완료! 장갑 낀 손으로 절대 얼굴·눈·마스크를 만지지 마세요.',
          4500
        );
      }
    },
    [showToast]
  );

  const handleConfirmEStop = useCallback((bayId: FabBayId) => {
    setConfirmedEStopBays((prev) => (prev.includes(bayId) ? prev : [...prev, bayId]));
  }, []);

  const handleRunningInCleanroom = useCallback(() => {
    const now = Date.now();
    if (now - lastRunWarnRef.current < 3500) return;
    lastRunWarnRef.current = now;
    playWarningBeep();
    setProcessMistakes((m) => m + 1);
    showToast(
      'warning',
      '경고! 클린룸에서 뛰면 안 됩니다! 기류가 흐트러져 먼지가 날리고 장비·웨이퍼와 충돌할 위험이 있어요.',
      4200
    );
  }, [showToast]);

  const handleRecordMistake = useCallback(() => {
    setProcessMistakes((m) => m + 1);
  }, []);

  const handleRecordQuizAttempt = useCallback((isCorrect: boolean) => {
    setQuizStats((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      attempts: prev.attempts + 1,
    }));
    if (!isCorrect) {
      setProcessMistakes((m) => m + 1);
    }
  }, []);

  const handleCompleteBay = useCallback(
    (bayId: FabBayId) => {
      setCompletedBays((prev) => (prev.includes(bayId) ? prev : [...prev, bayId]));
      const bay = FAB_BAYS.find((b) => b.id === bayId);
      if (bay) {
        showToast(
          'success',
          `${bay.order}. ${bay.nameKo} 완료! ${bay.waferLayerTitle}`
        );
      }
    },
    [showToast]
  );

  const handleCompleteEds = useCallback(
    (yieldPct: number, goodCount: number, totalCount: number) => {
      setEdsResult({ yieldPct, goodDies: goodCount, totalDies: totalCount });
      setCompletedBays((prev) =>
        prev.includes('eds_test') ? prev : [...prev, 'eds_test']
      );
      setMountedBayId(null);
      setSelectedBay(null);
      showToast(
        'success',
        `EDS 테스트 완료 (수율 ${yieldPct}%)! 이제 후공정 패키징을 진행합니다.`
      );
      window.setTimeout(() => {
        setOpenModal('packaging');
      }, 150);
    },
    [showToast]
  );

  const handleCompletePackaging = useCallback(() => {
    setPackagingCompleted(true);
    setFinishTimeMs((prev) => prev ?? Date.now());
    setOpenModal('ending');
  }, []);

  const handleRestartGame = useCallback(() => {
    setStarted(false);
    setWornItems([]);
    setQuizPassed(false);
    setFrontDoorOpen(false);
    setRearDoorOpen(false);
    setInsideAirShower(false);
    setAirShowerRunning(false);
    setAirShowerRemaining(AIR_SHOWER_CONFIG.durationSeconds);
    setAirShowerCompleted(false);
    setCorridorEntered(false);
    setHasFoup(false);
    setCompletedBays([]);
    setMountedBayId(null);
    setSelectedBay(null);
    setInYellowRoom(false);
    setStartTimeMs(null);
    setFinishTimeMs(null);
    setProcessMistakes(0);
    setQuizStats({ correct: 0, attempts: 0 });
    setEdsResult({ yieldPct: 100, goodDies: 44, totalDies: 44 });
    setPackagingCompleted(false);
    setConfirmedEStopBays([]);
    setChemicalQuizDone(false);
    setIsRunningToggle(false);
    setCurrentZoneId('gowning');
    setOpenModal(null);
    setCustomNpcOverride(null);
  }, []);

  const handleInteractById = useCallback(
    (targetId: string) => {
      if (airShowerRunning) return;

      const allWorn = wornItems.length === GOWNING_STEPS.length;

      if (targetId === 'gowning_shelf') {
        setOpenModal('shelf');
        return;
      }

      if (targetId === 'inspection_kiosk') {
        if (!allWorn) {
          showToast(
            'warning',
            '먼저 방진복 선반에서 7단계 방진복을 모두 착용해주세요!'
          );
          return;
        }
        setOpenModal('quiz');
        return;
      }

      if (targetId === 'senior_npc') {
        setOpenModal('npc_chat');
        return;
      }

      if (targetId === 'front_door') {
        if (!allWorn || !quizPassed) {
          showToast(
            'warning',
            '방진복 착용과 반입 금지 물품 OX 퀴즈를 모두 통과해야 에어샤워에 입장할 수 있습니다!'
          );
          return;
        }
        if (!frontDoorOpen && rearDoorOpen) {
          setProcessMistakes((m) => m + 1);
          setCustomNpcOverride(SENIOR_ENGINEER.dialogues.interlockBlocked);
          showToast(
            'warning',
            '인터락(Interlock) 작동 중: 뒷문이 닫혀 있어야 앞문을 열 수 있습니다!'
          );
          return;
        }
        setCustomNpcOverride(null);
        setFrontDoorOpen((prev) => !prev);
        return;
      }

      if (targetId === 'air_shower_start') {
        if (airShowerCompleted) {
          showToast('info', '이미 에어샤워를 완료했습니다. 뒷문으로 이동하세요!');
          return;
        }
        if (frontDoorOpen) {
          setFrontDoorOpen(false);
          showToast(
            'info',
            '인터락 안전을 위해 앞문을 닫고 15초 에어샤워를 시작합니다!'
          );
        }
        setCustomNpcOverride(null);
        setAirShowerRemaining(AIR_SHOWER_CONFIG.durationSeconds);
        setAirShowerRunning(true);
        return;
      }

      if (targetId === 'rear_door') {
        if (frontDoorOpen) {
          setProcessMistakes((m) => m + 1);
          setCustomNpcOverride(SENIOR_ENGINEER.dialogues.interlockBlocked);
          showToast(
            'warning',
            '인터락(Interlock) 작동 중: 앞문이 닫혀야 뒷문이 열립니다!'
          );
          return;
        }
        if (!airShowerCompleted) {
          showToast(
            'warning',
            '클린룸 오염 방지를 위해 먼저 15초 에어샤워를 완료해주세요!'
          );
          return;
        }
        setCustomNpcOverride(null);
        setRearDoorOpen((prev) => !prev);
        return;
      }

      if (targetId === 'fab_npc') {
        if (!hasFoup && completedBays.length === 0) {
          setHasFoup(true);
          setCustomNpcOverride(null);
          showToast(
            'success',
            '웨이퍼 25장이 담긴 FOUP을 수령했습니다! 1번 세정 Bay로 이동하거나 다시 말을 걸어 AI 선배에게 질문하세요.'
          );
        } else {
          setOpenModal('npc_chat');
        }
        return;
      }

      if (targetId === 'chemical_cabinet') {
        setOpenModal('chemical');
        return;
      }

      if (targetId === 'env_panel') {
        setOpenModal('info');
        return;
      }

      if (targetId.startsWith('bay_')) {
        const bayId = targetId.replace('bay_', '') as FabBayId;
        const bay = FAB_BAYS.find((b) => b.id === bayId);
        if (!bay) return;

        if (!hasFoup && completedBays.length === 0) {
          showToast(
            'warning',
            '먼저 클린룸 입구 왼쪽의 수진 선배에게 웨이퍼 25장이 든 FOUP을 받아주세요!'
          );
          return;
        }

        const alreadyDone = completedBays.includes(bay.id);
        if (!alreadyDone && bay.order !== activeBayOrder) {
          showToast('warning', bay.wrongOrderHint);
          return;
        }

        setSelectedBay(bay);
        setMountedBayId(bay.id);
        setOpenModal(bay.id === 'photo' ? 'photo' : 'bay');
      }
    },
    [
      activeBayOrder,
      airShowerCompleted,
      airShowerRunning,
      completedBays,
      frontDoorOpen,
      hasFoup,
      quizPassed,
      rearDoorOpen,
      showToast,
      wornItems.length,
    ]
  );

  // Keyboard 'E' interaction binding
  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (openModal !== null) {
        if (e.code === 'Escape') {
          if (openModal === 'bay' || openModal === 'photo') {
            setMountedBayId(null);
            setSelectedBay(null);
          }
          setOpenModal(null);
        }
        return;
      }
      if (e.code === 'KeyE' && activePrompt) {
        e.preventDefault();
        handleInteractById(activePrompt.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, openModal, activePrompt, handleInteractById]);

  const handleEnteredAirShower = useCallback(() => {
    setInsideAirShower(true);
    setCustomNpcOverride(null);
  }, []);

  const handleEnteredCorridor = useCallback(() => {
    if (!corridorEntered) {
      setCorridorEntered(true);
      setCustomNpcOverride(null);
      showToast(
        'success',
        '클린룸 내부(ISO Class 5)에 입장했습니다! 수진 선배에게 FOUP을 받으세요.'
      );
    }
  }, [corridorEntered, showToast]);

  // Context-aware Senior Engineer NPC message
  const npcMessage = useMemo(() => {
    if (customNpcOverride) return customNpcOverride;
    if (inYellowRoom) {
      return SENIOR_ENGINEER.dialogues.enteredYellowRoom;
    }
    if (corridorEntered) {
      if (packagingCompleted) {
        return SENIOR_ENGINEER.dialogues.packagingComplete;
      }
      if (!hasFoup && completedBays.length === 0) {
        return SENIOR_ENGINEER.dialogues.corridorEnteredNeedFoup;
      }
      if (completedBays.length === FAB_BAYS.length) {
        return SENIOR_ENGINEER.dialogues.fabAllComplete;
      }
      const nextBay = FAB_BAYS[completedBays.length];
      return SENIOR_ENGINEER.dialogues.fabStepInProgress(
        completedBays.length,
        nextBay
      );
    }
    if (airShowerRunning) {
      return SENIOR_ENGINEER.dialogues.airShowerRunning(airShowerRemaining);
    }
    if (airShowerCompleted) return SENIOR_ENGINEER.dialogues.airShowerComplete;
    if (insideAirShower) {
      return SENIOR_ENGINEER.dialogues.insideAirShowerNeedCloseDoor;
    }
    if (wornItems.length === GOWNING_STEPS.length && quizPassed) {
      return SENIOR_ENGINEER.dialogues.readyForAirShowerFrontDoor;
    }
    if (wornItems.length === GOWNING_STEPS.length) {
      return SENIOR_ENGINEER.dialogues.gowningCompleteNeedQuiz;
    }
    if (wornItems.length > 0) {
      const nextStep = GOWNING_STEPS[wornItems.length];
      return SENIOR_ENGINEER.dialogues.gowningInProgress(
        wornItems.length,
        GOWNING_STEPS.length,
        nextStep
      );
    }
    return SENIOR_ENGINEER.dialogues.welcome;
  }, [
    airShowerCompleted,
    airShowerRemaining,
    airShowerRunning,
    completedBays.length,
    corridorEntered,
    customNpcOverride,
    hasFoup,
    inYellowRoom,
    insideAirShower,
    packagingCompleted,
    quizPassed,
    wornItems.length,
  ]);

  const effectiveZoneId = useMemo(() => {
    if ((openModal === 'bay' || openModal === 'photo') && selectedBay) {
      return selectedBay.id;
    }
    if (openModal === 'chemical') return 'chemical_cabinet';
    if (openModal === 'packaging') return 'packaging';
    return currentZoneId;
  }, [currentZoneId, openModal, selectedBay]);

  const progressSummary = useMemo(() => {
    const nextBay = FAB_BAYS[completedBays.length];
    return `방진복 ${wornItems.length}/${GOWNING_STEPS.length}, 에어샤워 ${corridorEntered ? '완료' : '전'}, 완료 공정 ${completedBays.length}/9${nextBay ? ` (다음: ${nextBay.nameKo})` : ''}, 시약장 GHS ${chemicalQuizDone ? '이수' : '미이수'}`;
  }, [chemicalQuizDone, completedBays.length, corridorEntered, wornItems.length]);

  if (!started) {
    return (
      <CharacterCreator
        profile={profile}
        isSoftwareGl={isSoftwareGl}
        onChange={setProfile}
        onStart={() => {
          setStartTimeMs(Date.now());
          setStarted(true);
        }}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-50">
      <FabScene
        profile={profile}
        wornItems={wornItems}
        quizPassed={quizPassed}
        frontDoorOpen={frontDoorOpen}
        rearDoorOpen={rearDoorOpen}
        airShowerRunning={airShowerRunning}
        airShowerCompleted={airShowerCompleted}
        hasFoup={hasFoup}
        mountedBayId={mountedBayId}
        completedBays={completedBays}
        activeBayOrder={activeBayOrder}
        chemicalQuizDone={chemicalQuizDone}
        isRunningToggle={isRunningToggle}
        isModalOpen={openModal !== null}
        isSoftwareGl={isSoftwareGl}
        inYellowRoom={inYellowRoom}
        joystickRef={joystickRef}
        activePrompt={activePrompt}
        onNearbyTargetChange={setActivePrompt}
        onInteractById={handleInteractById}
        onEnteredAirShower={handleEnteredAirShower}
        onEnteredCorridor={handleEnteredCorridor}
        onYellowRoomChange={setInYellowRoom}
        onRunningInCleanroom={handleRunningInCleanroom}
        onCurrentZoneChange={setCurrentZoneId}
      />

      {inYellowRoom && (
        <div
          className="pointer-events-none fixed inset-0 z-10 bg-amber-400/12 border-4 border-amber-400/40"
          aria-hidden="true"
        />
      )}

      <GameHUD
        playerName={profile.name}
        wornCount={wornItems.length}
        quizPassed={quizPassed}
        airShowerRunning={airShowerRunning}
        airShowerRemaining={airShowerRemaining}
        airShowerCompleted={airShowerCompleted}
        corridorEntered={corridorEntered}
        inYellowRoom={inYellowRoom}
        hasFoup={hasFoup}
        completedBays={completedBays}
        chemicalQuizDone={chemicalQuizDone}
        isRunningToggle={isRunningToggle}
        packagingCompleted={packagingCompleted}
        frontDoorOpen={frontDoorOpen}
        rearDoorOpen={rearDoorOpen}
        activePrompt={openModal ? null : activePrompt}
        npcMessage={npcMessage}
        toastBanner={toastBanner}
        joystickRef={joystickRef}
        onTriggerInteract={() => {
          if (activePrompt) handleInteractById(activePrompt.id);
        }}
        onToggleRunning={() => setIsRunningToggle((v) => !v)}
        onOpenWaferViewer={() => setOpenModal('wafer')}
        onOpenEncyclopedia={() => setOpenModal('encyclopedia')}
        onOpenChemicalCabinet={() => setOpenModal('chemical')}
        onOpenNpcChat={() => setOpenModal('npc_chat')}
        onOpenPackagingOrEnding={() =>
          setOpenModal(packagingCompleted ? 'ending' : 'packaging')
        }
        onOpenInfoCard={(tab) => {
          setActiveInfoTab(tab);
          setOpenModal('info');
        }}
      />

      {openModal === 'shelf' && (
        <GowningShelfModal
          wornItems={wornItems}
          onWearItem={handleWearItem}
          onRecordMistake={handleRecordMistake}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'quiz' && (
        <ProhibitedQuizModal
          alreadyPassed={quizPassed}
          onPassQuiz={() => {
            setQuizPassed(true);
            setCustomNpcOverride(null);
            showToast(
              'success',
              '반입 금지 물품 점검 통과! 에어샤워 앞문을 열고 입장하세요.'
            );
          }}
          onQuizAttempt={handleRecordQuizAttempt}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'bay' && selectedBay && (
        <BayProcessModal
          bay={selectedBay}
          alreadyCompleted={completedBays.includes(selectedBay.id)}
          eStopConfirmed={confirmedEStopBays.includes(selectedBay.id)}
          processMistakes={processMistakes}
          onConfirmEStop={handleConfirmEStop}
          onCompleteBay={handleCompleteBay}
          onCompleteEds={handleCompleteEds}
          onQuizAttempt={handleRecordQuizAttempt}
          onRecordMistake={handleRecordMistake}
          onClose={() => {
            setMountedBayId(null);
            setSelectedBay(null);
            setOpenModal(null);
          }}
        />
      )}

      {openModal === 'photo' && (
        <PhotoBayModal
          alreadyCompleted={completedBays.includes('photo')}
          eStopConfirmed={confirmedEStopBays.includes('photo')}
          onConfirmEStop={handleConfirmEStop}
          onCompletePhotoBay={() => handleCompleteBay('photo')}
          onQuizAttempt={handleRecordQuizAttempt}
          onRecordMistake={handleRecordMistake}
          onClose={() => {
            setMountedBayId(null);
            setSelectedBay(null);
            setOpenModal(null);
          }}
        />
      )}

      {openModal === 'packaging' && (
        <PackagingModal
          alreadyCompleted={packagingCompleted}
          onCompletePackaging={handleCompletePackaging}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'ending' && (
        <EndingModal
          playerName={profile.name}
          yieldPct={edsResult.yieldPct}
          goodDies={edsResult.goodDies}
          totalDies={edsResult.totalDies}
          quizCorrect={quizStats.correct}
          quizAttempts={quizStats.attempts}
          elapsedSeconds={
            startTimeMs
              ? Math.max(1, ((finishTimeMs ?? Date.now()) - startTimeMs) / 1000)
              : 1
          }
          onOpenEncyclopedia={() => setOpenModal('encyclopedia')}
          onOpenWaferViewer={() => setOpenModal('wafer')}
          onRestart={handleRestartGame}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'encyclopedia' && (
        <ProcessEncyclopediaModal
          completedBays={completedBays}
          gowningPassed={wornItems.length === GOWNING_STEPS.length && quizPassed}
          airShowerDone={corridorEntered}
          packagingCompleted={packagingCompleted}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'wafer' && (
        <WaferCrossSectionModal
          hasFoup={hasFoup}
          completedBays={completedBays}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'info' && (
        <CleanroomInfoModal
          selectedTab={activeInfoTab}
          onSelectTab={setActiveInfoTab}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'chemical' && (
        <ChemicalCabinetModal
          alreadyPassed={chemicalQuizDone}
          onCompleteChemicalQuiz={() => {
            setChemicalQuizDone(true);
            showToast(
              'success',
              '시약장 GHS 경고 그림 퀴즈 및 안전 점검(MSDS·보호구·배기팬)을 완료했습니다!'
            );
          }}
          onQuizAttempt={handleRecordQuizAttempt}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'npc_chat' && (
        <NpcChatModal
          playerName={profile.name}
          currentZoneId={effectiveZoneId}
          progressSummary={progressSummary}
          onClose={() => setOpenModal(null)}
        />
      )}
    </div>
  );
}
