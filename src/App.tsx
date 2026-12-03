/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, X } from 'lucide-react';
import {
  AIR_SHOWER_CONFIG,
  CharacterProfile,
  CLEANROOM_ALL_STATIONS,
  CleanroomInfoCard,
  FAB_BAYS,
  FAB_PROCESS_STAGES,
  FabBayDefinition,
  FabBayId,
  GOWNING_STEPS,
  GowningItemId,
  MAP_BOUNDS,
  PACKAGING_STATION,
  WAFER_MAP_DIES,
} from './data/processSteps';
import { detectSoftwareWebGL } from './three/proceduralTextures';
import {
  FabScene,
  JoystickVector,
  NearbyTarget,
  PlayerPose,
  ScreenShakeRequest,
  TeleportRequest,
} from './components/three/FabScene';
import { ChampionSkillCastEvent } from './components/three/ChampionSkillVfx';
import {
  BasicAttackEvent,
  BasicAttackHitMonsterSnap,
} from './components/three/ChampionBasicAttackVfx';
import {
  MonsterHitVisualState,
  MonsterImpulse,
} from './components/three/CleanroomFabInterior';
import { KillImpactEvent } from './components/three/CombatImpactVfx';
import {
  CameraAimPose,
  CrosshairAimState,
  findBasicAttackTargets,
} from './utils/basicAttackTargeting';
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
import { QuickJumpModal, QuickJumpTargetId } from './components/ui/QuickJumpModal';
import { QuizAssistProvider } from './components/ui/QuizAssistContext';
import { VoiceSettingsModal } from './components/ui/VoiceSettingsModal';
import { GraphicsSettingsModal } from './components/ui/GraphicsSettingsModal';
import { ProcessSimulationModal } from './components/ui/ProcessSimulationModal';
import { HowToPlayModal } from './components/ui/HowToPlayModal';
import { SettingsPauseModal } from './components/ui/SettingsPauseModal';
import {
  GraphicsQuality,
  readSavedGraphicsQuality,
  saveGraphicsQuality,
} from './utils/graphicsSettings';
import {
  DepositionMethodId,
  MiniSimulationRequest,
  SimulationProcessId,
} from './data/processAnimations';
import {
  createRandomParticleMonster,
  GOLD_REWARDS,
  ParticleMonster,
} from './data/gameSystems';
import {
  DEFAULT_CHAMPION_ID,
  getChampionById,
  pickChampionLine,
} from './data/champions';
import {
  ANNOUNCER_CUES,
  AnnouncerCue,
  AnnouncerEventId,
} from './data/announcer';
import {
  cancelChampionSpeech,
  speakAnnouncerLine,
  speakChampionLine,
} from './utils/championVoice';
import {
  getMasterVolume,
  playAnnouncerCueSound,
  playChampionBasicAttackSound,
  playChampionSkillSound,
  playCoinPickupSound,
  playComboMilestoneSound,
  playMonsterHitSqueak,
  playMonsterKillPop,
  playPurifyChime,
  playWarningBeep,
  setCleanroomAmbientActive,
  setMasterVolume,
} from './utils/soundEffects';

const VOICE_MUTE_STORAGE_KEY = 'semicon_fab_voice_muted';

function readSavedVoiceMuted(): boolean {
  try {
    return window.localStorage.getItem(VOICE_MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

const EMPTY_MONSTERS: ParticleMonster[] = [];

export default function App() {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const [started, setStarted] = useState(false);
  const [profile, setProfile] = useState<CharacterProfile>({
    name: '',
    skinToneId: 'porcelain',
    hairStyle: 'short',
    hairColorId: 'espresso',
    championId: DEFAULT_CHAMPION_ID,
    customSuitColorId: 'default',
  });
  const [isMuted, setIsMuted] = useState<boolean>(readSavedVoiceMuted);
  const [volumePct, setVolumePct] = useState<number>(() =>
    Math.round(getMasterVolume() * 100)
  );
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [howToPlayReviewMode, setHowToPlayReviewMode] = useState(false);
  const [groundShieldUsed, setGroundShieldUsed] = useState(false);
  const [particlesSpawned, setParticlesSpawned] = useState(false);
  const [particleMonsters, setParticleMonsters] = useState<ParticleMonster[]>([]);
  const [monstersSlain, setMonstersSlain] = useState(0);
  const [particleWaferHits, setParticleWaferHits] = useState(0);
  const [gold, setGold] = useState(0);
  const [hintTokens, setHintTokens] = useState(0);
  const [timeBoostTokens, setTimeBoostTokens] = useState(0);
  const [championSubtitle, setChampionSubtitle] = useState<{
    championName: string;
    text: string;
  } | null>(null);
  const [announcerBanner, setAnnouncerBanner] = useState<
    (AnnouncerCue & { keySeq: number }) | null
  >(null);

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
  const [mountedBayId, setMountedBayId] = useState<FabBayId | 'packaging' | null>(null);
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

  // Turn 6 Safety & Conduct State
  const [confirmedEStopBays, setConfirmedEStopBays] = useState<FabBayId[]>([]);
  const [chemicalQuizDone, setChemicalQuizDone] = useState(false);
  const [isRunningToggle, setIsRunningToggle] = useState(false);

  // Skip & Quick-Jump State
  const [skippedStages, setSkippedStages] = useState<string[]>([]);
  const [quickUnlockedStations, setQuickUnlockedStations] = useState<(FabBayId | 'packaging')[]>([]);
  const [skipConfirmOpen, setSkipConfirmOpen] = useState(false);
  const [teleportRequest, setTeleportRequest] = useState<TeleportRequest | null>(null);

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
    | 'quick_jump'
    | 'settings'
    | null
  >(null);
  const [activeInfoTab, setActiveInfoTab] =
    useState<CleanroomInfoCard['id']>('cleanliness');
  const [activePrompt, setActivePrompt] = useState<NearbyTarget | null>(null);
  const [toastBanner, setToastBanner] = useState<{
    type: 'warning' | 'info' | 'success';
    text: string;
  } | null>(null);

  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  const [graphicsSettingsOpen, setGraphicsSettingsOpen] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    readSavedGraphicsQuality(isSoftwareGl)
  );
  const [simulationSession, setSimulationSession] = useState<{
    processId: SimulationProcessId;
    phase: 'diving' | 'viewer';
    stepIds?: string[];
    customTitleKo?: string;
    customChangeSummary?: string;
    depositionMethodOverride?: DepositionMethodId;
    openEndingOnReturn?: boolean;
  } | null>(null);
  const [practicedDepositionMethod, setPracticedDepositionMethod] =
    useState<DepositionMethodId>('pvd');
  const [envPanelInspect, setEnvPanelInspect] = useState(false);
  const [skillCooldownRemaining, setSkillCooldownRemaining] = useState(0);
  const [basicAttackCooldownRemaining, setBasicAttackCooldownRemaining] = useState(0);
  const [crosshairState, setCrosshairState] = useState<CrosshairAimState>('default');
  const [waferShieldRemaining, setWaferShieldRemaining] = useState(0);
  const [skillCasts, setSkillCasts] = useState<ChampionSkillCastEvent[]>([]);
  const [basicAttackEvents, setBasicAttackEvents] = useState<BasicAttackEvent[]>([]);
  const [shakeSeq, setShakeSeq] = useState(0);
  const [shakeRequest, setShakeRequest] = useState<ScreenShakeRequest | null>(null);
  const [killImpacts, setKillImpacts] = useState<KillImpactEvent[]>([]);
  const [hitMarker, setHitMarker] = useState<{
    seq: number;
    isKill: boolean;
    isHeavy: boolean;
  } | null>(null);

  const joystickRef = useRef<JoystickVector>({ x: 0, y: 0 });
  const playerPoseRef = useRef<PlayerPose>({ x: 0, z: 7.6, yaw: Math.PI });
  const aimPoseRef = useRef<CameraAimPose>({
    originX: 0,
    originY: 1.58,
    originZ: 7.6,
    dirX: 0,
    dirY: 0,
    dirZ: -1,
  });
  const monsterPositionsRef = useRef<Record<string, { x: number; z: number }>>({});
  const monsterImpulsesRef = useRef<Record<string, MonsterImpulse>>({});
  const monsterHitStatesRef = useRef<Record<string, MonsterHitVisualState>>({});
  const hitStopUntilRef = useRef<number>(0);
  const skillCooldownEndRef = useRef<number>(0);
  const skillCooldownTotalRef = useRef<number>(8);
  const basicAttackCooldownEndRef = useRef<number>(0);
  const basicAttackCooldownTotalRef = useRef<number>(0.45);
  const basicAttackSeqRef = useRef<number>(0);
  const killImpactSeqRef = useRef<number>(0);
  const shakeReqSeqRef = useRef<number>(0);
  const hitMarkerSeqRef = useRef<number>(0);
  const killComboCountRef = useRef<number>(0);
  const argonComboRef = useRef<{ step: number; lastAt: number }>({ step: 0, lastAt: 0 });
  const waferShieldEndRef = useRef<number>(0);
  const skillSeqRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const subtitleTimerRef = useRef<number | null>(null);
  const announcerTimerRef = useRef<number | null>(null);
  const particleSpawnTimerRef = useRef<number | null>(null);
  const killComboTimerRef = useRef<number | null>(null);
  const hitMarkerTimerRef = useRef<number | null>(null);
  const announcerSeqRef = useRef<number>(0);
  const welcomeAnnouncedRef = useRef<boolean>(false);
  const firstLayerAnnouncedRef = useRef<boolean>(false);
  const quizStreakRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;
  const lastRunWarnRef = useRef<number>(0);
  const lastFaceWarnRef = useRef<number>(0);
  const monsterSeqRef = useRef<number>(0);
  const hintTokensRef = useRef<number>(0);
  hintTokensRef.current = hintTokens;
  const timeBoostTokensRef = useRef<number>(0);
  timeBoostTokensRef.current = timeBoostTokens;
  const lastApproachVoiceRef = useRef<{ id: string; time: number }>({
    id: '',
    time: 0,
  });
  const teleportSeqRef = useRef<number>(0);

  const activeChampion = useMemo(
    () => getChampionById(profile.championId),
    [profile.championId]
  );

  const expectedYieldPct = useMemo(() => {
    const totalDies = WAFER_MAP_DIES.length;
    const defects = Math.min(totalDies - 4, processMistakes * 2 + particleWaferHits);
    return Number((((totalDies - defects) / totalDies) * 100).toFixed(1));
  }, [particleWaferHits, processMistakes]);

  const spawnParticleMonsters = useCallback(
    (count: number, fromRuleBreak = false) => {
      setParticleMonsters((prev) => {
        const roomLeft = Math.max(0, 9 - prev.length);
        const spawnCount = Math.min(count, roomLeft);
        if (spawnCount <= 0) return prev;
        let hasGiant = prev.some((m) => m.tier === 'giant');
        const created: ParticleMonster[] = [];
        for (let i = 0; i < spawnCount; i++) {
          monsterSeqRef.current += 1;
          const m = createRandomParticleMonster(
            `pm_${monsterSeqRef.current}`,
            playerPoseRef.current.x,
            playerPoseRef.current.z,
            { fromRuleBreak, allowGiant: !hasGiant }
          );
          if (m.tier === 'giant') hasGiant = true;
          created.push(m);
        }
        return [...prev, ...created];
      });
    },
    []
  );

  const showToast = useCallback(
    (type: 'warning' | 'info' | 'success', text: string, durationMs = 2000) => {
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

  const triggerAnnouncer = useCallback(
    (eventId: AnnouncerEventId) => {
      const cue = ANNOUNCER_CUES[eventId];

      if (cue.displayMode === 'center') {
        announcerSeqRef.current += 1;
        setAnnouncerBanner({ ...cue, keySeq: announcerSeqRef.current });

        if (announcerTimerRef.current) {
          window.clearTimeout(announcerTimerRef.current);
        }
        announcerTimerRef.current = window.setTimeout(() => {
          setAnnouncerBanner(null);
        }, cue.durationMs);
      } else if (cue.displayMode === 'top_right') {
        showToast(
          cue.variant === 'crimson' ? 'warning' : 'info',
          cue.text,
          2000
        );
      }

      const mutedNow = isMutedRef.current;
      if (!mutedNow) {
        playAnnouncerCueSound(eventId);
      }
      speakAnnouncerLine(cue.text, mutedNow, undefined, cue.voiceFile);
    },
    [showToast]
  );

  const triggerCleanroomWelcomeSequence = useCallback(() => {
    if (welcomeAnnouncedRef.current) return;
    welcomeAnnouncedRef.current = true;
    triggerAnnouncer('welcome');
    if (particleSpawnTimerRef.current) {
      window.clearTimeout(particleSpawnTimerRef.current);
    }
    particleSpawnTimerRef.current = window.setTimeout(() => {
      setParticlesSpawned(true);
      spawnParticleMonsters(3, false);
      triggerAnnouncer('particle_spawn');
    }, 5000);
  }, [spawnParticleMonsters, triggerAnnouncer]);

  const triggerChampionSpeech = useCallback(
    (
      situation: 'select' | 'skill' | 'approach' | 'success' | 'fail',
      customLine?: string
    ) => {
      const text =
        customLine ??
        (situation === 'select'
          ? activeChampion.selectLine
          : situation === 'skill'
            ? activeChampion.skill.castLine
            : pickChampionLine(activeChampion, situation));
      setChampionSubtitle({ championName: activeChampion.nameKo, text });
      if (subtitleTimerRef.current) {
        window.clearTimeout(subtitleTimerRef.current);
      }
      subtitleTimerRef.current = window.setTimeout(() => {
        setChampionSubtitle(null);
      }, 4200);

      speakChampionLine(text, activeChampion, isMutedRef.current, undefined, {
        situation,
      });
    },
    [activeChampion]
  );

  const handleChangeGraphicsQuality = useCallback(
    (nextQuality: GraphicsQuality) => {
      const normalized = isSoftwareGl ? 'low' : nextQuality;
      setGraphicsQuality(normalized);
      saveGraphicsQuality(normalized);
    },
    [isSoftwareGl]
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      try {
        window.localStorage.setItem(VOICE_MUTE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      if (next) {
        cancelChampionSpeech();
      }
      return next;
    });
  }, []);

  const handleChangeVolumePct = useCallback((pct: number) => {
    const clampedPct = Math.min(100, Math.max(0, Math.round(pct)));
    setVolumePct(clampedPct);
    setMasterVolume(clampedPct / 100);
  }, []);

  useEffect(() => {
    setCleanroomAmbientActive(started && corridorEntered, isMuted);
  }, [started, corridorEntered, isMuted]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (subtitleTimerRef.current) window.clearTimeout(subtitleTimerRef.current);
      if (announcerTimerRef.current) window.clearTimeout(announcerTimerRef.current);
      if (particleSpawnTimerRef.current) window.clearTimeout(particleSpawnTimerRef.current);
      if (killComboTimerRef.current) window.clearTimeout(killComboTimerRef.current);
      if (hitMarkerTimerRef.current) window.clearTimeout(hitMarkerTimerRef.current);
      setCleanroomAmbientActive(false, true);
      cancelChampionSpeech();
    };
  }, []);

  const nextUncompletedBay = useMemo(
    () => FAB_BAYS.find((b) => !completedBays.includes(b.id)) ?? null,
    [completedBays]
  );

  const activeBayOrder = nextUncompletedBay
    ? nextUncompletedBay.order
    : !packagingCompleted
      ? 10
      : 11;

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
        setGold((g) => g + GOLD_REWARDS.airShower);
        triggerChampionSpeech('success');
        showToast(
          'success',
          '15초 에어샤워가 완료되었습니다! 뒷문 인터락이 해제되었습니다.'
        );
      }
    }, 100);

    return () => window.clearInterval(timerId);
  }, [airShowerRunning, showToast, triggerChampionSpeech]);

  // Skill, Basic Attack & Sputty 3-Second Wafer Shield Countdown Loop
  useEffect(() => {
    if (
      skillCooldownRemaining <= 0 &&
      basicAttackCooldownRemaining <= 0 &&
      waferShieldRemaining <= 0
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      const now = Date.now();
      setSkillCooldownRemaining(Math.max(0, (skillCooldownEndRef.current - now) / 1000));
      setBasicAttackCooldownRemaining(
        Math.max(0, (basicAttackCooldownEndRef.current - now) / 1000)
      );
      setWaferShieldRemaining(Math.max(0, (waferShieldEndRef.current - now) / 1000));
    }, 60);
    return () => window.clearInterval(timer);
  }, [basicAttackCooldownRemaining, skillCooldownRemaining, waferShieldRemaining]);

  // Periodic Particle Monster spawning inside Cleanroom while exploring
  useEffect(() => {
    if (!started || !corridorEntered || !particlesSpawned || packagingCompleted) {
      return;
    }
    const timer = window.setInterval(() => {
      if (openModal !== null || howToPlayOpen || skipConfirmOpen) return;
      setParticleMonsters((prev) => {
        if (prev.length >= 5) return prev;
        monsterSeqRef.current += 1;
        const hasGiant = prev.some((m) => m.tier === 'giant');
        return [
          ...prev,
          createRandomParticleMonster(
            `pm_${monsterSeqRef.current}`,
            playerPoseRef.current.x,
            playerPoseRef.current.z,
            { fromRuleBreak: false, allowGiant: !hasGiant }
          ),
        ];
      });
    }, 11000);
    return () => window.clearInterval(timer);
  }, [corridorEntered, howToPlayOpen, openModal, packagingCompleted, particlesSpawned, skipConfirmOpen, started]);

  const applyProcessMistakeWithShield = useCallback(
    (speakFail = true, announceContamination = true) => {
      if (activeChampion.id === 'ground' && !groundShieldUsed) {
        setGroundShieldUsed(true);
        showToast(
          'success',
          '그라운드 접지 방패 발동! 수율 감소 실수 1회를 방어했습니다.'
        );
        if (speakFail) {
          triggerChampionSpeech('fail', activeChampion.failLines[0]);
        }
        return true;
      }
      setProcessMistakes((m) => m + 1);
      const insideCleanroomOrHasWafer =
        corridorEntered || hasFoup || completedBays.length > 0;
      if (announceContamination && insideCleanroomOrHasWafer) {
        triggerAnnouncer('wafer_contaminated');
      } else if (speakFail) {
        triggerChampionSpeech('fail');
      }
      return false;
    },
    [
      activeChampion,
      completedBays.length,
      corridorEntered,
      groundShieldUsed,
      hasFoup,
      showToast,
      triggerAnnouncer,
      triggerChampionSpeech,
    ]
  );

  const handleWearItem = useCallback(
    (itemId: GowningItemId) => {
      setWornItems((prev) => {
        const next = prev.includes(itemId) ? prev : [...prev, itemId];
        if (next.length === GOWNING_STEPS.length && prev.length < GOWNING_STEPS.length) {
          setGold((g) => g + GOLD_REWARDS.gowningFull);
          triggerChampionSpeech('success');
        }
        return next;
      });
      if (itemId === 'gloves') {
        showToast(
          'info',
          '방진 장갑 착용 완료! 장갑 낀 손으로 절대 얼굴·눈·마스크를 만지지 마세요.'
        );
      }
    },
    [showToast, triggerChampionSpeech]
  );

  const handleConfirmEStop = useCallback((bayId: FabBayId) => {
    setConfirmedEStopBays((prev) => (prev.includes(bayId) ? prev : [...prev, bayId]));
  }, []);

  const handleRunningInCleanroom = useCallback(() => {
    const now = Date.now();
    if (now - lastRunWarnRef.current < 3500) return;
    lastRunWarnRef.current = now;
    playWarningBeep();
    const blocked = applyProcessMistakeWithShield(true, true);
    if (corridorEntered) {
      setParticlesSpawned(true);
      spawnParticleMonsters(2, true);
    }
    if (!blocked) {
      showToast(
        'warning',
        '경고! 클린룸에서 뛰면 기류가 흐트러져 파티클이 추가로 나타납니다!'
      );
    }
  }, [applyProcessMistakeWithShield, corridorEntered, showToast, spawnParticleMonsters]);

  const handleTouchFaceWithGloves = useCallback(() => {
    if (!wornItems.includes('gloves')) return;
    const now = Date.now();
    if (now - lastFaceWarnRef.current < 3000) return;
    lastFaceWarnRef.current = now;
    playWarningBeep();
    const blocked = applyProcessMistakeWithShield(true, true);
    if (corridorEntered) {
      setParticlesSpawned(true);
      spawnParticleMonsters(2, true);
    }
    if (!blocked) {
      showToast(
        'warning',
        '수칙 위반! 장갑 낀 손으로 얼굴을 만져 파티클이 추가 출현했습니다.'
      );
    }
  }, [applyProcessMistakeWithShield, corridorEntered, showToast, spawnParticleMonsters, wornItems]);

  const handleCoinArrived = useCallback((isBig: boolean) => {
    if (!isMutedRef.current) {
      playCoinPickupSound(isBig);
    }
  }, []);

  const registerMonsterCombatFeedback = useCallback(
    (params: {
      hits: Array<{
        monster: ParticleMonster;
        x: number;
        z: number;
        damage: number;
        killed: boolean;
        burstX?: number;
        burstZ?: number;
        burstDelayMs?: number;
      }>;
      isHeavy: boolean;
      shakeIntensity: number;
      shakeDurationSec: number;
      hitStopMs?: number;
    }) => {
      const { hits, isHeavy, shakeIntensity, shakeDurationSec, hitStopMs = 50 } = params;
      if (hits.length === 0) return;

      const nowMs = Date.now();
      const perfNow = performance.now();

      // 1. Hit-stop freeze (~0.05s)
      hitStopUntilRef.current = Math.max(hitStopUntilRef.current, perfNow + hitStopMs);

      // 2. Camera screen shake scaled by attack weight & giant kill
      const killedList = hits.filter((h) => h.killed);
      const hasGiantKill = killedList.some((h) => h.monster.tier === 'giant');
      shakeReqSeqRef.current += 1;
      setShakeRequest({
        seq: shakeReqSeqRef.current,
        intensity: shakeIntensity + (hasGiantKill ? 0.065 : 0),
        durationSec: shakeDurationSec + (hasGiantKill ? 0.08 : 0),
      });

      // 3. Center crosshair X hit marker flash
      hitMarkerSeqRef.current += 1;
      setHitMarker({
        seq: hitMarkerSeqRef.current,
        isKill: killedList.length > 0,
        isHeavy,
      });
      if (hitMarkerTimerRef.current) {
        window.clearTimeout(hitMarkerTimerRef.current);
      }
      hitMarkerTimerRef.current = window.setTimeout(() => {
        setHitMarker(null);
      }, 210);

      // 4. Monster white hit-flash & elastic squash (no floating damage numbers)
      for (const h of hits) {
        if (!h.killed) {
          monsterHitStatesRef.current[h.monster.id] = {
            flashUntil: perfNow + 130,
            squashStart: perfNow,
            squashDur: 360,
          };
        } else {
          delete monsterHitStatesRef.current[h.monster.id];
        }
      }

      // 5. Monster hit squeak (highest tier struck)
      const hitTier = hits.some((h) => h.monster.tier === 'giant')
        ? 'giant'
        : hits.some((h) => h.monster.tier === 'normal')
          ? 'normal'
          : 'small';
      if (!isMutedRef.current) {
        playMonsterHitSqueak(hitTier);
      }

      // 6. Kill impacts (dust cloud, magnetized coins, pop SFX, combo audio)
      if (killedList.length > 0) {
        const killTier = hasGiantKill
          ? 'giant'
          : killedList.some((h) => h.monster.tier === 'normal')
            ? 'normal'
            : 'small';

        if (!isMutedRef.current) {
          playMonsterKillPop(killTier);
        }

        const newKillImpacts: KillImpactEvent[] = killedList.map((h) => {
          killImpactSeqRef.current += 1;
          return {
            id: killImpactSeqRef.current,
            x: h.burstX ?? h.x,
            z: h.burstZ ?? h.z,
            tier: h.monster.tier,
            fromRuleBreak: h.monster.fromRuleBreak,
            coinCount: h.monster.tier === 'giant' ? 14 : h.monster.tier === 'normal' ? 5 : 3,
            delayMs: h.burstDelayMs ?? 0,
            createdAt: nowMs,
          };
        });
        const killImpactIds = new Set(newKillImpacts.map((k) => k.id));
        const maxDelay = Math.max(...newKillImpacts.map((k) => k.delayMs ?? 0));
        setKillImpacts((prev) => [...prev, ...newKillImpacts]);
        window.setTimeout(() => {
          setKillImpacts((prev) => prev.filter((k) => !killImpactIds.has(k.id)));
        }, 1220 + maxDelay);

        const nextCombo = killComboCountRef.current + killedList.length;
        killComboCountRef.current = nextCombo;
        if (nextCombo >= 2 && !isMutedRef.current) {
          playComboMilestoneSound(nextCombo);
        }
        if (killComboTimerRef.current) {
          window.clearTimeout(killComboTimerRef.current);
        }
        killComboTimerRef.current = window.setTimeout(() => {
          killComboCountRef.current = 0;
        }, 6000);
      }
    },
    []
  );

  const handleMonsterTouchWafer = useCallback(
    (monsterId: string) => {
      const touched = particleMonsters.find((m) => m.id === monsterId);
      const livePos = monsterPositionsRef.current[monsterId] ?? {
        x: touched?.x ?? playerPoseRef.current.x,
        z: touched?.z ?? playerPoseRef.current.z,
      };
      setParticleMonsters((prev) => prev.filter((m) => m.id !== monsterId));
      delete monsterPositionsRef.current[monsterId];
      delete monsterImpulsesRef.current[monsterId];
      delete monsterHitStatesRef.current[monsterId];

      if (Date.now() < waferShieldEndRef.current) {
        const reward = touched?.goldReward ?? GOLD_REWARDS.monsterSlain;
        setMonstersSlain((c) => c + 1);
        setGold((g) => g + reward);
        if (touched) {
          registerMonsterCombatFeedback({
            hits: [
              {
                monster: touched,
                x: livePos.x,
                z: livePos.z,
                damage: touched.hp,
                killed: true,
              },
            ],
            isHeavy: touched.tier === 'giant',
            shakeIntensity: 0.09,
            shakeDurationSec: 0.2,
          });
          if (touched.tier === 'giant') {
            triggerAnnouncer('giant_particle_slain');
          }
        } else if (!isMutedRef.current) {
          playPurifyChime();
        }
        return;
      }

      if (activeChampion.id === 'ground' && !groundShieldUsed) {
        setGroundShieldUsed(true);
        triggerChampionSpeech('fail', activeChampion.failLines[0]);
        showToast(
          'success',
          '그라운드 접지 방패 발동! 웨이퍼 오염을 1회 방어했습니다.'
        );
        return;
      }
      playWarningBeep();
      setParticleWaferHits((h) => h + 1);
      triggerAnnouncer('wafer_contaminated');
    },
    [
      activeChampion,
      groundShieldUsed,
      particleMonsters,
      registerMonsterCombatFeedback,
      showToast,
      triggerAnnouncer,
      triggerChampionSpeech,
    ]
  );

  const handleRecordMistake = useCallback(() => {
    applyProcessMistakeWithShield(true, true);
    if (corridorEntered) {
      setParticlesSpawned(true);
      spawnParticleMonsters(1, true);
    }
  }, [applyProcessMistakeWithShield, corridorEntered, spawnParticleMonsters]);

  const handleRecordQuizAttempt = useCallback(
    (isCorrect: boolean) => {
      setQuizStats((prev) => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        attempts: prev.attempts + 1,
      }));
      if (isCorrect) {
        const nextStreak = quizStreakRef.current + 1;
        quizStreakRef.current = nextStreak;
        const streakBonus = nextStreak >= 3 ? GOLD_REWARDS.quizStreakBonus : 0;
        setGold((g) => g + GOLD_REWARDS.quizCorrect + streakBonus);
        if (nextStreak === 3) {
          triggerAnnouncer('triple_clear');
        } else if (nextStreak === 4) {
          triggerAnnouncer('quadra_clear');
        } else if (nextStreak === 5) {
          triggerAnnouncer('penta_clear');
        } else {
          triggerChampionSpeech('success');
        }
      } else {
        quizStreakRef.current = 0;
        applyProcessMistakeWithShield(true, false);
      }
    },
    [applyProcessMistakeWithShield, triggerAnnouncer, triggerChampionSpeech]
  );

  const forgiveWrongQuizAttempt = useCallback(() => {
    setQuizStats((prev) => ({
      correct: prev.correct,
      attempts: Math.max(prev.correct, prev.attempts - 1),
    }));
    setProcessMistakes((m) => Math.max(0, m - 1));
  }, []);

  const consumeHintToken = useCallback(() => {
    if (hintTokensRef.current <= 0) return false;
    hintTokensRef.current -= 1;
    setHintTokens((n) => Math.max(0, n - 1));
    return true;
  }, []);

  const consumeTimeBoostToken = useCallback(() => {
    if (timeBoostTokensRef.current <= 0) return false;
    timeBoostTokensRef.current -= 1;
    setTimeBoostTokens((n) => Math.max(0, n - 1));
    return true;
  }, []);

  const handleTriggerMiniSimulation = useCallback(
    (req: MiniSimulationRequest) => {
      setSimulationSession({
        processId: req.processId,
        phase: req.withDive === false ? 'viewer' : 'diving',
        stepIds: req.stepIds,
        customTitleKo: req.customTitleKo,
        customChangeSummary: req.customChangeSummary,
        depositionMethodOverride: req.depositionMethod,
        openEndingOnReturn: req.openEndingOnReturn,
      });
    },
    []
  );

  const handleCompleteBay = useCallback(
    (bayId: FabBayId) => {
      const isNew = !completedBays.includes(bayId);
      setCompletedBays((prev) => (prev.includes(bayId) ? prev : [...prev, bayId]));
      setSkippedStages((prev) => prev.filter((id) => id !== bayId));
      if (isNew) {
        setGold((g) => g + GOLD_REWARDS.stageSuccess);
      }
      if (!firstLayerAnnouncedRef.current) {
        firstLayerAnnouncedRef.current = true;
        triggerAnnouncer('first_layer');
      } else {
        triggerChampionSpeech('success');
      }
      const bay = FAB_BAYS.find((b) => b.id === bayId);
      if (bay) {
        showToast('success', `${bay.order}. ${bay.nameKo} 완료! ${bay.waferLayerTitle}`);
      }
    },
    [completedBays, showToast, triggerAnnouncer, triggerChampionSpeech]
  );

  const handleCompleteEds = useCallback(
    (yieldPct: number, goodCount: number, totalCount: number) => {
      const isNew = !completedBays.includes('eds_test');
      setEdsResult({ yieldPct, goodDies: goodCount, totalDies: totalCount });
      setCompletedBays((prev) =>
        prev.includes('eds_test') ? prev : [...prev, 'eds_test']
      );
      setSkippedStages((prev) => prev.filter((id) => id !== 'eds_test'));
      setMountedBayId(null);
      setSelectedBay(null);
      if (isNew) {
        setGold((g) => g + GOLD_REWARDS.stageSuccess);
      }
      if (!firstLayerAnnouncedRef.current) {
        firstLayerAnnouncedRef.current = true;
        triggerAnnouncer('first_layer');
      } else {
        triggerChampionSpeech('success');
      }
      showToast(
        'success',
        `9. EDS 테스트 완료 (수율 ${yieldPct}%)! 10번 패키징 장비로 이동하세요.`
      );
    },
    [completedBays, showToast, triggerAnnouncer, triggerChampionSpeech]
  );

  const handleCompletePackaging = useCallback(() => {
    const isNew = !packagingCompleted;
    setPackagingCompleted(true);
    setSkippedStages((prev) => prev.filter((id) => id !== 'packaging'));
    setMountedBayId(null);
    setFinishTimeMs((prev) => prev ?? Date.now());
    if (isNew) {
      setGold((g) => g + GOLD_REWARDS.stageSuccess);
    }
    setOpenModal(null);
    setSimulationSession({
      processId: 'transistor_ending',
      phase: 'diving',
      openEndingOnReturn: true,
    });
  }, [packagingCompleted]);

  const handleDiveComplete = useCallback(() => {
    setSimulationSession((prev) =>
      prev ? { ...prev, phase: 'viewer' } : null
    );
  }, []);

  const handleReturnFromSimulation = useCallback(() => {
    cancelChampionSpeech();
    const shouldOpenEnding = Boolean(simulationSession?.openEndingOnReturn);
    setSimulationSession(null);
    if (shouldOpenEnding) {
      triggerAnnouncer('victory');
      setOpenModal('ending');
    }
  }, [simulationSession, triggerAnnouncer]);

  const triggerTeleport = useCallback(
    (x: number, z: number, lookAtX: number, lookAtZ: number) => {
      const dx = lookAtX - x;
      const dz = lookAtZ - z;
      const camYaw = Math.atan2(-dx, -dz);
      const facingYaw = Math.atan2(dx, dz);
      teleportSeqRef.current += 1;
      setTeleportRequest({
        x,
        z,
        camYaw,
        facingYaw,
        seq: teleportSeqRef.current,
      });
    },
    []
  );

  const ensureCleanroomEntryReady = useCallback(() => {
    setWornItems(GOWNING_STEPS.map((s) => s.id));
    setQuizPassed(true);
    setAirShowerRunning(false);
    setAirShowerCompleted(true);
    setFrontDoorOpen(false);
    setRearDoorOpen(true);
    setCorridorEntered(true);
    setHasFoup(true);
    triggerCleanroomWelcomeSequence();
  }, [triggerCleanroomWelcomeSequence]);

  const handleRestartGame = useCallback(() => {
    cancelChampionSpeech();
    if (announcerTimerRef.current) window.clearTimeout(announcerTimerRef.current);
    if (particleSpawnTimerRef.current) window.clearTimeout(particleSpawnTimerRef.current);
    if (killComboTimerRef.current) window.clearTimeout(killComboTimerRef.current);
    if (hitMarkerTimerRef.current) window.clearTimeout(hitMarkerTimerRef.current);
    welcomeAnnouncedRef.current = false;
    firstLayerAnnouncedRef.current = false;
    quizStreakRef.current = 0;
    hitStopUntilRef.current = 0;
    killComboCountRef.current = 0;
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
    setGroundShieldUsed(false);
    setParticlesSpawned(false);
    setParticleMonsters([]);
    setMonstersSlain(0);
    setParticleWaferHits(0);
    setGold(0);
    setHintTokens(0);
    setTimeBoostTokens(0);
    setProfile((p) => ({ ...p, customSuitColorId: 'default' }));
    setChampionSubtitle(null);
    setAnnouncerBanner(null);
    setQuizStats({ correct: 0, attempts: 0 });
    setEdsResult({ yieldPct: 100, goodDies: 44, totalDies: 44 });
    setPackagingCompleted(false);
    setConfirmedEStopBays([]);
    setChemicalQuizDone(false);
    setIsRunningToggle(false);
    setSkippedStages([]);
    setQuickUnlockedStations([]);
    setSkipConfirmOpen(false);
    setHowToPlayOpen(false);
    setHowToPlayReviewMode(false);
    setSimulationSession(null);
    setPracticedDepositionMethod('pvd');
    setTeleportRequest(null);
    setOpenModal(null);
    setEnvPanelInspect(false);
    setMapExpanded(false);
    skillCooldownEndRef.current = 0;
    skillCooldownTotalRef.current = 8;
    basicAttackCooldownEndRef.current = 0;
    basicAttackCooldownTotalRef.current = 0.45;
    argonComboRef.current = { step: 0, lastAt: 0 };
    waferShieldEndRef.current = 0;
    setSkillCooldownRemaining(0);
    setBasicAttackCooldownRemaining(0);
    setCrosshairState('default');
    setWaferShieldRemaining(0);
    setSkillCasts([]);
    setBasicAttackEvents([]);
    setShakeSeq(0);
    setShakeRequest(null);
    setKillImpacts([]);
    setHitMarker(null);
    monsterPositionsRef.current = {};
    monsterImpulsesRef.current = {};
    monsterHitStatesRef.current = {};
    playerPoseRef.current = { x: 0, z: 7.6, yaw: Math.PI };
  }, []);

  const handleCastChampionSkill = useCallback(() => {
    if (airShowerRunning || openModal !== null || howToPlayOpen || skipConfirmOpen) return;

    const now = Date.now();
    if (now < skillCooldownEndRef.current) {
      const left = Math.max(0.1, (skillCooldownEndRef.current - now) / 1000);
      showToast('info', `[${activeChampion.skill.nameKo}] 쿨타임 중입니다 (${left.toFixed(1)}초 남음)`);
      return;
    }

    const originX = playerPoseRef.current.x;
    const originZ = playerPoseRef.current.z;
    const yaw = playerPoseRef.current.yaw;
    const dirX = Math.sin(yaw);
    const dirZ = Math.cos(yaw);

    const alive = particleMonsters.map((m) => {
      const live = monsterPositionsRef.current[m.id];
      return {
        monster: m,
        x: live?.x ?? m.x,
        z: live?.z ?? m.z,
      };
    });

    type HitMonsterItem = { monster: ParticleMonster; x: number; z: number };
    let hitList: HitMonsterItem[] = [];
    let centerPos: { x: number; z: number } | undefined;

    if (activeChampion.id === 'lumen') {
      // Straight purple UV beam along player look direction
      hitList = alive.filter((item) => {
        const dx = item.x - originX;
        const dz = item.z - originZ;
        const proj = dx * dirX + dz * dirZ;
        const perp = Math.abs(dx * dirZ - dz * dirX);
        return proj >= -0.35 && proj <= activeChampion.skill.range && perp <= 1.45;
      });
    } else if (activeChampion.id === 'argon') {
      // Blink to nearest monster within range and vertical top-to-bottom slash
      let nearest: HitMonsterItem | null = null;
      let nearestDist = activeChampion.skill.range;
      for (const item of alive) {
        const d = Math.hypot(item.x - originX, item.z - originZ);
        if (d <= nearestDist) {
          nearestDist = d;
          nearest = item;
        }
      }

      if (nearest) {
        const dx = originX - nearest.x;
        const dz = originZ - nearest.z;
        const d = Math.hypot(dx, dz);
        let landX = d > 0.1 ? nearest.x + (dx / d) * 0.92 : nearest.x - dirX * 0.92;
        let landZ = d > 0.1 ? nearest.z + (dz / d) * 0.92 : nearest.z - dirZ * 0.92;

        if (corridorEntered || originZ <= -2.3) {
          landX = Math.max(-9.0, Math.min(9.0, landX));
          landZ = Math.max(-21.2, Math.min(-2.9, landZ));
          // Keep clear of center NPC/FOUP stand
          const dNpc = Math.hypot(landX - -0.9, landZ - -11.8);
          if (dNpc < 0.72 && dNpc > 0.001) {
            landX = -0.9 + ((landX - -0.9) / dNpc) * 0.72;
            landZ = -11.8 + ((landZ - -11.8) / dNpc) * 0.72;
          }
          const dStand = Math.hypot(landX - 0.9, landZ - -11.8);
          if (dStand < 0.86 && dStand > 0.001) {
            landX = 0.9 + ((landX - 0.9) / dStand) * 0.86;
            landZ = -11.8 + ((landZ - -11.8) / dStand) * 0.86;
          }
        } else {
          landX = Math.max(-4.8, Math.min(4.8, landX));
          landZ = Math.max(2.2, Math.min(8.8, landZ));
        }

        triggerTeleport(landX, landZ, nearest.x, nearest.z);
        centerPos = { x: nearest.x, z: nearest.z };
        hitList = alive.filter(
          (item) => Math.hypot(item.x - nearest.x, item.z - nearest.z) <= 1.35
        );
      } else {
        const fx = Math.max(-8.8, Math.min(8.8, originX + dirX * 3.0));
        const fz =
          corridorEntered || originZ <= -2.3
            ? Math.max(-21.0, Math.min(-3.0, originZ + dirZ * 3.0))
            : Math.max(2.2, Math.min(8.8, originZ + dirZ * 3.0));
        centerPos = { x: fx, z: fz };
      }
    } else if (activeChampion.id === 'sputty') {
      // Circular metallic atom rain + 3s Wafer Shield
      hitList = alive.filter(
        (item) => Math.hypot(item.x - originX, item.z - originZ) <= activeChampion.skill.range
      );
      waferShieldEndRef.current = now + 3000;
      setWaferShieldRemaining(3);
    } else if (activeChampion.id === 'ground') {
      // Ground slam + camera shake + lightning drain
      hitList = alive.filter(
        (item) => Math.hypot(item.x - originX, item.z - originZ) <= activeChampion.skill.range
      );
      setShakeSeq((s) => s + 1);
    } else if (activeChampion.id === 'dopan') {
      // Bouncing orange ion orb chaining up to 3 monsters
      let firstTarget: HitMonsterItem | null = null;
      let bestScore = Infinity;
      for (const item of alive) {
        const dx = item.x - originX;
        const dz = item.z - originZ;
        const d = Math.hypot(dx, dz);
        if (d > activeChampion.skill.range) continue;
        const dot = d > 0.01 ? (dx * dirX + dz * dirZ) / d : 1;
        // Prefer targets roughly in look direction, while still allowing nearby hits
        const score = d - (dot > 0.15 ? 3.2 * dot : 0);
        if (score < bestScore) {
          bestScore = score;
          firstTarget = item;
        }
      }

      if (firstTarget) {
        hitList.push(firstTarget);
        let cur = firstTarget;
        while (hitList.length < 3) {
          let nextBest: HitMonsterItem | null = null;
          let nextDist = 6.8;
          for (const candidate of alive) {
            if (hitList.some((h) => h.monster.id === candidate.monster.id)) continue;
            const d = Math.hypot(candidate.x - cur.x, candidate.z - cur.z);
            if (d <= nextDist) {
              nextDist = d;
              nextBest = candidate;
            }
          }
          if (!nextBest) break;
          hitList.push(nextBest);
          cur = nextBest;
        }
      }
    } else if (activeChampion.id === 'hepa') {
      // Wide ULPA vortex pulling monsters up to ceiling filter
      hitList = alive.filter(
        (item) => Math.hypot(item.x - originX, item.z - originZ) <= activeChampion.skill.range
      );
    }

    const killedIds = new Set(hitList.map((h) => h.monster.id));
    const killedCount = hitList.length;
    const totalSkillGold = hitList.reduce((sum, h) => sum + h.monster.goldReward, 0);
    const hasGiantKill = hitList.some((h) => h.monster.tier === 'giant');

    if (killedCount > 0) {
      setParticleMonsters((prev) => prev.filter((m) => !killedIds.has(m.id)));
      killedIds.forEach((id) => {
        delete monsterPositionsRef.current[id];
        delete monsterImpulsesRef.current[id];
      });
      setMonstersSlain((c) => c + killedCount);
      setGold((g) => g + totalSkillGold);
      registerMonsterCombatFeedback({
        hits: hitList.map((h) => ({
          monster: h.monster,
          x: h.x,
          z: h.z,
          damage: h.monster.hp,
          killed: true,
        })),
        isHeavy: true,
        shakeIntensity: activeChampion.id === 'ground' ? 0.22 : 0.14,
        shakeDurationSec: activeChampion.id === 'ground' ? 0.36 : 0.24,
      });
    }

    // Argon halves cooldown on kill (8s -> 4s)
    const cdSec =
      activeChampion.id === 'argon' && killedCount > 0
        ? activeChampion.skill.cooldownSeconds / 2
        : activeChampion.skill.cooldownSeconds;

    skillCooldownTotalRef.current = cdSec;
    skillCooldownEndRef.current = now + cdSec * 1000;
    setSkillCooldownRemaining(cdSec);

    if (!isMutedRef.current) {
      playChampionSkillSound(activeChampion.id);
    }
    triggerChampionSpeech('skill', activeChampion.skill.castLine);

    if (hasGiantKill) {
      triggerAnnouncer('giant_particle_slain');
    } else if (killedCount >= 3) {
      triggerAnnouncer('multi_clean');
    } else if (killedCount > 0) {
      triggerAnnouncer('particle_slain');
    }

    if (activeChampion.id === 'sputty') {
      showToast('info', '[원자 증착막] 3초간 웨이퍼 보호막이 활성화되었습니다.');
    } else if (killedCount === 0) {
      showToast('info', `[${activeChampion.skill.nameKo}] 발동! (${cdSec}초 후 재사용 가능)`);
    }

    skillSeqRef.current += 1;
    const castSeq = skillSeqRef.current;
    const durationMs = 950;
    const castEvent: ChampionSkillCastEvent = {
      seq: castSeq,
      championId: activeChampion.id,
      originX,
      originZ,
      dirX,
      dirZ,
      centerPos,
      killedMonsters: hitList.map((h) => ({
        id: h.monster.id,
        x: h.x,
        z: h.z,
        fromRuleBreak: h.monster.fromRuleBreak,
      })),
      createdAt: now,
      durationMs,
    };
    setSkillCasts((prev) => [...prev, castEvent]);
    window.setTimeout(() => {
      setSkillCasts((prev) => prev.filter((c) => c.seq !== castSeq));
    }, durationMs + 140);
  }, [
    activeChampion,
    airShowerRunning,
    corridorEntered,
    howToPlayOpen,
    openModal,
    particleMonsters,
    registerMonsterCombatFeedback,
    showToast,
    skipConfirmOpen,
    triggerAnnouncer,
    triggerChampionSpeech,
    triggerTeleport,
  ]);

  const handleBasicAttack = useCallback(() => {
    if (
      airShowerRunning ||
      openModal !== null ||
      howToPlayOpen ||
      skipConfirmOpen ||
      simulationSession !== null
    ) {
      return;
    }

    const now = Date.now();
    if (now < basicAttackCooldownEndRef.current) return;

    const atk = activeChampion.basicAttack;
    const intervalMs = Math.max(220, Math.round(1000 / Math.max(0.5, atk.attackSpeed)));
    basicAttackCooldownTotalRef.current = intervalMs / 1000;
    basicAttackCooldownEndRef.current = now + intervalMs;
    setBasicAttackCooldownRemaining(intervalMs / 1000);

    let comboStep = 0;
    if (activeChampion.id === 'argon') {
      comboStep = now - argonComboRef.current.lastAt > 1800 ? 0 : argonComboRef.current.step;
      argonComboRef.current = { step: (comboStep + 1) % 3, lastAt: now };
    }

    const aim = aimPoseRef.current;
    const liveMonsters = particlesSpawned ? particleMonsters : EMPTY_MONSTERS;
    const targets = findBasicAttackTargets(
      activeChampion,
      aim,
      liveMonsters,
      monsterPositionsRef.current,
      rearDoorOpen,
      comboStep
    );

    const dmg =
      activeChampion.id === 'argon' && comboStep % 3 === 2
        ? (atk.comboFinishDamage ?? atk.damage * 2)
        : atk.damage;
    const knockDist = atk.knockbackDistance ?? 0.5;
    const impulseKnock = Math.max(0.95, knockDist);
    const spinSec = atk.spinSeconds ?? 0;

    const killedMonsters: ParticleMonster[] = [];
    const killedIds = new Set<string>();
    const hitDamageMap = new Map<string, number>();
    const hitSnaps: BasicAttackHitMonsterSnap[] = [];
    const feedbackHits: Array<{
      monster: ParticleMonster;
      x: number;
      z: number;
      damage: number;
      killed: boolean;
      burstX?: number;
      burstZ?: number;
      burstDelayMs?: number;
    }> = [];

    const hLen = Math.hypot(aim.dirX, aim.dirZ);
    const fwdX = hLen > 0.001 ? aim.dirX / hLen : 0;
    const fwdZ = hLen > 0.001 ? aim.dirZ / hLen : -1;

    const hasLaunchKillAnim =
      activeChampion.id === 'ground' || activeChampion.id === 'hepa';

    for (const candidate of targets) {
      const m = candidate.monster;
      const nextHp = Math.max(0, m.hp - dmg);
      const killed = nextHp <= 0;

      const dx = candidate.x - aim.originX;
      const dz = candidate.z - aim.originZ;
      const d = Math.hypot(dx, dz);
      const kx = d > 0.05 ? dx / d : fwdX;
      const kz = d > 0.05 ? dz / d : fwdZ;

      if (killed) {
        killedIds.add(m.id);
        killedMonsters.push(m);
      } else {
        hitDamageMap.set(m.id, nextHp);
        monsterImpulsesRef.current[m.id] = {
          vx: kx * impulseKnock * 4.2,
          vz: kz * impulseKnock * 4.2,
          timeLeft: 0.42,
          spinTimeLeft: spinSec,
        };
      }

      hitSnaps.push({
        id: m.id,
        x: candidate.x,
        z: candidate.z,
        killed,
        tier: m.tier,
        fromRuleBreak: m.fromRuleBreak,
        knockDirX: kx,
        knockDirZ: kz,
        knockDistance: knockDist,
        spinSeconds: spinSec,
      });

      feedbackHits.push({
        monster: m,
        x: candidate.x,
        z: candidate.z,
        damage: dmg,
        killed,
        burstX: killed && hasLaunchKillAnim ? candidate.x + kx * knockDist * 0.85 : candidate.x,
        burstZ: killed && hasLaunchKillAnim ? candidate.z + kz * knockDist * 0.85 : candidate.z,
        burstDelayMs: killed && hasLaunchKillAnim ? 240 : 0,
      });
    }

    if (killedIds.size > 0 || hitDamageMap.size > 0) {
      setParticleMonsters((prev) =>
        prev
          .filter((m) => !killedIds.has(m.id))
          .map((m) =>
            hitDamageMap.has(m.id) ? { ...m, hp: hitDamageMap.get(m.id)! } : m
          )
      );
      killedIds.forEach((id) => {
        delete monsterPositionsRef.current[id];
        delete monsterImpulsesRef.current[id];
      });
    }

    if (!isMutedRef.current) {
      playChampionBasicAttackSound(activeChampion.id, comboStep);
    }

    if (feedbackHits.length > 0) {
      const isArgonFinisher = activeChampion.id === 'argon' && comboStep % 3 === 2;
      const isHeavyAttack =
        activeChampion.id === 'ground' ||
        activeChampion.id === 'hepa' ||
        isArgonFinisher;
      const shakeIntensity =
        activeChampion.id === 'ground'
          ? 0.21
          : isArgonFinisher
            ? 0.145
            : activeChampion.id === 'hepa'
              ? 0.115
              : activeChampion.id === 'argon'
                ? 0.085
                : 0.06;
      const shakeDurationSec =
        activeChampion.id === 'ground'
          ? 0.3
          : isArgonFinisher
            ? 0.24
            : activeChampion.id === 'hepa'
              ? 0.22
              : 0.18;

      registerMonsterCombatFeedback({
        hits: feedbackHits,
        isHeavy: isHeavyAttack,
        shakeIntensity,
        shakeDurationSec,
      });
    }

    const killedCount = killedMonsters.length;
    if (killedCount > 0) {
      const totalGoldReward = killedMonsters.reduce((sum, m) => sum + m.goldReward, 0);
      const hasGiantKill = killedMonsters.some((m) => m.tier === 'giant');
      setMonstersSlain((c) => c + killedCount);
      setGold((g) => g + totalGoldReward);
      if (hasGiantKill) {
        triggerAnnouncer('giant_particle_slain');
      } else if (killedCount >= 3) {
        triggerAnnouncer('multi_clean');
      } else {
        triggerAnnouncer('particle_slain');
      }
    }

    // Compute 3D endpoint for ranged/mid projectiles when missing or hitting
    let targetX = aim.originX + aim.dirX * atk.range;
    let targetY = aim.originY + aim.dirY * atk.range;
    let targetZ = aim.originZ + aim.dirZ * atk.range;
    if (targets.length > 0) {
      targetX = targets[0].x;
      targetY = targets[0].monster.tier === 'giant' ? 1.05 : 0.72;
      targetZ = targets[0].z;
    } else {
      targetY = Math.max(0.28, Math.min(3.3, targetY));
      targetX = Math.max(-9.6, Math.min(9.6, targetX));
      targetZ = Math.max(-21.8, Math.min(8.8, targetZ));
    }

    basicAttackSeqRef.current += 1;
    const seq = basicAttackSeqRef.current;
    const durationMs = Math.max(
      300,
      Math.min(500, Math.round((atk.animDurationSec || 0.4) * 1000))
    );
    const ev: BasicAttackEvent = {
      seq,
      championId: activeChampion.id,
      comboStep,
      originX: aim.originX,
      originY: aim.originY,
      originZ: aim.originZ,
      dirX: aim.dirX,
      dirY: aim.dirY,
      dirZ: aim.dirZ,
      targetX,
      targetY,
      targetZ,
      range: atk.range,
      hits: hitSnaps,
      createdAt: now,
      durationMs,
    };

    setBasicAttackEvents((prev) => [...prev, ev]);
    const cleanupDelay = Math.max(durationMs + 80, spinSec * 1000 + 80, 520);
    window.setTimeout(() => {
      setBasicAttackEvents((prev) => prev.filter((item) => item.seq !== seq));
    }, cleanupDelay);
  }, [
    activeChampion,
    airShowerRunning,
    howToPlayOpen,
    openModal,
    particleMonsters,
    particlesSpawned,
    rearDoorOpen,
    registerMonsterCombatFeedback,
    showToast,
    simulationSession,
    skipConfirmOpen,
    triggerAnnouncer,
  ]);

  const handleInteractById = useCallback(
    (targetId: string) => {
      if (airShowerRunning) return;

      if (targetId.startsWith('particle_')) {
        handleBasicAttack();
        return;
      }

      const allWorn = wornItems.length === GOWNING_STEPS.length;

      if (targetId === 'gowning_shelf') {
        setOpenModal('shelf');
        return;
      }

      if (targetId === 'gowning_mirror') {
        const nextItem = GOWNING_STEPS[wornItems.length];
        showToast(
          allWorn ? 'success' : 'info',
          allWorn
            ? `전신 거울 확인 완료! [${activeChampion.nameKo}] 7단계 방진복 착용 완료.`
            : `전신 거울 확인 (${wornItems.length}/${GOWNING_STEPS.length}): 다음으로 "${nextItem?.nameKo ?? ''}"을 착용하세요.`
        );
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

      if (targetId === 'front_door') {
        if (!allWorn || !quizPassed) {
          showToast(
            'warning',
            '방진복 착용과 반입 금지 물품 OX 퀴즈를 모두 통과해야 에어샤워에 입장할 수 있습니다!'
          );
          return;
        }
        if (!frontDoorOpen && rearDoorOpen) {
          applyProcessMistakeWithShield(true);
          showToast(
            'warning',
            '인터락(Interlock) 작동 중: 뒷문이 닫혀 있어야 앞문을 열 수 있습니다!'
          );
          return;
        }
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
        setAirShowerRemaining(AIR_SHOWER_CONFIG.durationSeconds);
        setAirShowerRunning(true);
        return;
      }

      if (targetId === 'rear_door') {
        if (frontDoorOpen) {
          applyProcessMistakeWithShield(true);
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
        setRearDoorOpen((prev) => !prev);
        return;
      }

      if (targetId === 'fab_npc') {
        if (!hasFoup && completedBays.length === 0) {
          setHasFoup(true);
          showToast(
            'success',
            '중앙 거치대에서 웨이퍼 25장이 담긴 FOUP을 수령했습니다! 바닥 1번 세정 장비부터 시계 방향으로 이동하세요.'
          );
        }
        return;
      }

      if (targetId === 'chemical_cabinet') {
        setOpenModal('chemical');
        return;
      }

      if (targetId === 'env_panel') {
        setEnvPanelInspect(true);
        setOpenModal('info');
        return;
      }

      if (targetId === 'bay_packaging') {
        const canAccessPackaging =
          completedBays.length >= FAB_BAYS.length ||
          quickUnlockedStations.includes('packaging');
        if (!canAccessPackaging) {
          showToast(
            'warning',
            '먼저 9번 EDS 테스트까지 완료해야 10번 패키징 장비로 칩을 보낼 수 있어요!'
          );
          return;
        }
        setMountedBayId('packaging');
        setOpenModal('packaging');
        return;
      }

      if (targetId.startsWith('bay_')) {
        const bayId = targetId.replace('bay_', '') as FabBayId;
        const bay = FAB_BAYS.find((b) => b.id === bayId);
        if (!bay) return;

        if (!hasFoup && completedBays.length === 0) {
          showToast(
            'warning',
            '먼저 실습실 중앙의 FOUP 거치대에서 웨이퍼 25장이 든 FOUP을 받아주세요!'
          );
          return;
        }

        const alreadyDone = completedBays.includes(bay.id);
        const unlockedByJump = quickUnlockedStations.includes(bay.id);
        if (!alreadyDone && !unlockedByJump && bay.order !== activeBayOrder) {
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
      activeChampion.nameKo,
      airShowerCompleted,
      airShowerRunning,
      applyProcessMistakeWithShield,
      completedBays,
      frontDoorOpen,
      handleBasicAttack,
      hasFoup,
      quickUnlockedStations,
      quizPassed,
      rearDoorOpen,
      showToast,
      wornItems.length,
    ]
  );

  // Trigger Champion situational voice + subtitle when approaching equipment/stations
  useEffect(() => {
    if (!started || openModal !== null || howToPlayOpen || !activePrompt) return;
    const isEquip =
      activePrompt.id.startsWith('bay_') ||
      activePrompt.id === 'chemical_cabinet' ||
      activePrompt.id === 'gowning_shelf' ||
      activePrompt.id === 'inspection_kiosk';
    if (!isEquip) return;

    const now = Date.now();
    if (
      lastApproachVoiceRef.current.id === activePrompt.id &&
      now - lastApproachVoiceRef.current.time < 12000
    ) {
      return;
    }
    if (now - lastApproachVoiceRef.current.time < 5500) {
      return;
    }

    lastApproachVoiceRef.current = { id: activePrompt.id, time: now };
    triggerChampionSpeech('approach');
  }, [activePrompt, howToPlayOpen, openModal, started, triggerChampionSpeech]);

  const currentSkippableStage = useMemo(() => {
    if (openModal === 'shelf' || openModal === 'quiz') {
      return { id: 'gowning', label: '1. 방진복 & 반입 점검' };
    }
    if (openModal === 'chemical') {
      return { id: 'chemical_safety', label: '시약장 GHS 안전 점검' };
    }
    if ((openModal === 'bay' || openModal === 'photo') && selectedBay) {
      const st = FAB_PROCESS_STAGES.find((s) => s.id === selectedBay.id);
      return {
        id: selectedBay.id,
        label: st ? `${st.order}. ${st.nameKo}` : selectedBay.nameKo,
      };
    }
    if (openModal === 'packaging') {
      return { id: 'packaging', label: '12. 패키징' };
    }

    const gowningComplete = wornItems.length === GOWNING_STEPS.length && quizPassed;
    if (!gowningComplete) {
      return { id: 'gowning', label: '1. 방진복 & 반입 점검' };
    }
    if (!corridorEntered) {
      return { id: 'air_shower', label: '2. 에어샤워' };
    }
    if (nextUncompletedBay) {
      const st = FAB_PROCESS_STAGES.find((s) => s.id === nextUncompletedBay.id);
      return {
        id: nextUncompletedBay.id,
        label: st ? `${st.order}. ${st.nameKo}` : nextUncompletedBay.nameKo,
      };
    }
    if (!packagingCompleted) {
      return { id: 'packaging', label: '12. 패키징' };
    }
    return null;
  }, [
    corridorEntered,
    nextUncompletedBay,
    openModal,
    packagingCompleted,
    quizPassed,
    selectedBay,
    wornItems.length,
  ]);

  const showSkipStepButton =
    Boolean(currentSkippableStage) &&
    !howToPlayOpen &&
    simulationSession === null &&
    openModal !== 'ending' &&
    openModal !== 'encyclopedia' &&
    openModal !== 'wafer' &&
    openModal !== 'info' &&
    openModal !== 'settings' &&
    openModal !== 'quick_jump';

  const handleConfirmSkipStage = useCallback(() => {
    if (!currentSkippableStage) return;
    const { id, label } = currentSkippableStage;
    setSkipConfirmOpen(false);

    if (id === 'gowning') {
      setWornItems(GOWNING_STEPS.map((s) => s.id));
      setQuizPassed(true);
      setSkippedStages((prev) => (prev.includes('gowning') ? prev : [...prev, 'gowning']));
      if (openModal === 'shelf' || openModal === 'quiz') {
        setOpenModal(null);
      }
      showToast('info', `${label} 단계를 건너뛰어 완료 처리했습니다. 에어샤워 앞문으로 이동하세요!`);
      return;
    }

    if (id === 'air_shower') {
      setWornItems(GOWNING_STEPS.map((s) => s.id));
      setQuizPassed(true);
      setAirShowerRunning(false);
      setAirShowerCompleted(true);
      setFrontDoorOpen(false);
      setRearDoorOpen(true);
      setCorridorEntered(true);
      setSkippedStages((prev) =>
        prev.includes('air_shower') ? prev : [...prev, 'air_shower']
      );
      triggerTeleport(0, -4.4, 0, -11.8);
      triggerCleanroomWelcomeSequence();
      showToast('info', `${label} 단계를 건너뛰고 클린룸 내부로 입장했습니다!`);
      return;
    }

    if (id === 'chemical_safety') {
      setChemicalQuizDone(true);
      setOpenModal(null);
      showToast('info', '시약장 GHS 안전 점검을 건너뛰어 완료 처리했습니다.');
      return;
    }

    if (id === 'packaging') {
      ensureCleanroomEntryReady();
      setSkippedStages((prev) =>
        prev.includes('packaging') ? prev : [...prev, 'packaging']
      );
      setPackagingCompleted(true);
      setMountedBayId(null);
      setSelectedBay(null);
      setFinishTimeMs((prev) => prev ?? Date.now());
      setOpenModal(null);
      setSimulationSession({
        processId: 'packaging',
        phase: 'diving',
        openEndingOnReturn: true,
      });
      showToast('info', `${label} 단계를 건너뛰어 공정 시뮬레이션을 확인한 뒤 결과 화면으로 이동합니다.`);
      return;
    }

    // Standard Cleanroom Bay (cleaning .. eds_test)
    const bayId = id as FabBayId;
    ensureCleanroomEntryReady();
    if (bayId === 'eds_test') {
      const totalDies = WAFER_MAP_DIES.length;
      const defectCount = Math.min(totalDies - 4, processMistakes * 2 + particleWaferHits);
      const goodCount = totalDies - defectCount;
      const yieldPct = Number(((goodCount / totalDies) * 100).toFixed(1));
      setEdsResult({ yieldPct, goodDies: goodCount, totalDies });
    }
    setCompletedBays((prev) => (prev.includes(bayId) ? prev : [...prev, bayId]));
    setSkippedStages((prev) => (prev.includes(bayId) ? prev : [...prev, bayId]));
    setMountedBayId(null);
    setSelectedBay(null);
    if (openModal === 'bay' || openModal === 'photo') {
      setOpenModal(null);
    }
    setSimulationSession({
      processId: bayId,
      phase: 'diving',
    });
    showToast('info', `${label} 단계를 건너뛰어 완료 처리하고 공정 시뮬레이션으로 이동합니다.`);
  }, [
    currentSkippableStage,
    ensureCleanroomEntryReady,
    openModal,
    particleWaferHits,
    processMistakes,
    showToast,
    triggerCleanroomWelcomeSequence,
    triggerTeleport,
  ]);

  const handleQuickJump = useCallback(
    (targetId: QuickJumpTargetId) => {
      setOpenModal(null);
      setMapExpanded(false);

      if (targetId === 'gowning') {
        const [sx, , sz] = MAP_BOUNDS.locations.gowningShelf;
        triggerTeleport(sx - 1.5, sz, sx, sz);
        showToast('info', '탈의실 방진복 선반 앞으로 이동했습니다!');
        return;
      }

      if (targetId === 'air_shower') {
        setWornItems(GOWNING_STEPS.map((s) => s.id));
        setQuizPassed(true);
        triggerTeleport(0, 2.9, 0, -0.4);
        showToast('info', '에어샤워실 입구 앞으로 이동했습니다!');
        return;
      }

      if (targetId === 'foup_hub') {
        ensureCleanroomEntryReady();
        triggerTeleport(0, -9.8, 0, -11.8);
        showToast('info', '실습실 중앙 FOUP 거치대 앞으로 이동했습니다!');
        return;
      }

      if (targetId === 'chemical_cabinet') {
        ensureCleanroomEntryReady();
        const [cx, , cz] = MAP_BOUNDS.locations.chemicalCabinet;
        triggerTeleport(cx, cz - 1.7, cx, cz);
        showToast('info', '시약장(GHS 안전 점검) 앞으로 이동했습니다!');
        return;
      }

      const st = CLEANROOM_ALL_STATIONS.find((s) => s.id === targetId);
      if (!st) return;

      ensureCleanroomEntryReady();
      setQuickUnlockedStations((prev) =>
        prev.includes(st.id) ? prev : [...prev, st.id]
      );
      triggerTeleport(
        st.floorNumPos[0],
        st.floorNumPos[2],
        st.equipmentPos[0],
        st.equipmentPos[2]
      );
      showToast('success', `${st.order}번 ${st.nameKo} 장비 앞으로 순간이동했습니다!`);
    },
    [ensureCleanroomEntryReady, showToast, triggerTeleport]
  );

  const handleRetrySkippedStage = useCallback(
    (stageId: string) => {
      setOpenModal(null);

      if (stageId === 'gowning') {
        const [sx, , sz] = MAP_BOUNDS.locations.gowningShelf;
        triggerTeleport(sx - 1.5, sz, sx, sz);
        setOpenModal(wornItems.length < GOWNING_STEPS.length ? 'shelf' : 'quiz');
        return;
      }

      if (stageId === 'air_shower') {
        setWornItems(GOWNING_STEPS.map((s) => s.id));
        setQuizPassed(true);
        setAirShowerRunning(false);
        setAirShowerCompleted(false);
        setFrontDoorOpen(false);
        setRearDoorOpen(false);
        setCorridorEntered(false);
        triggerTeleport(0, 2.9, 0, -0.4);
        showToast('info', '에어샤워실 앞으로 이동했습니다. 앞문을 열고 15초 에어샤워를 직접 체험해 보세요!');
        return;
      }

      if (stageId === 'packaging') {
        ensureCleanroomEntryReady();
        setQuickUnlockedStations((prev) =>
          prev.includes('packaging') ? prev : [...prev, 'packaging']
        );
        triggerTeleport(
          PACKAGING_STATION.floorNumPos[0],
          PACKAGING_STATION.floorNumPos[2],
          PACKAGING_STATION.equipmentPos[0],
          PACKAGING_STATION.equipmentPos[2]
        );
        setMountedBayId('packaging');
        setOpenModal('packaging');
        return;
      }

      const bay = FAB_BAYS.find((b) => b.id === stageId);
      if (!bay) return;
      ensureCleanroomEntryReady();
      setQuickUnlockedStations((prev) =>
        prev.includes(bay.id) ? prev : [...prev, bay.id]
      );
      triggerTeleport(
        bay.floorNumPos[0],
        bay.floorNumPos[2],
        bay.equipmentPos[0],
        bay.equipmentPos[2]
      );
      setSelectedBay(bay);
      setMountedBayId(bay.id);
      setOpenModal(bay.id === 'photo' ? 'photo' : 'bay');
    },
    [ensureCleanroomEntryReady, showToast, triggerTeleport, wornItems.length]
  );

  // Keyboard 'E' interact, 'Q' skill, 'N' skip stage, & 'ESC' pause settings
  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (e.code === 'Escape') {
        if (simulationSession?.phase === 'viewer') {
          handleReturnFromSimulation();
          return;
        }
        if (skipConfirmOpen) {
          setSkipConfirmOpen(false);
          return;
        }
        if (howToPlayOpen && howToPlayReviewMode) {
          setHowToPlayOpen(false);
          setOpenModal('settings');
          return;
        }
        if (voiceSettingsOpen) {
          setVoiceSettingsOpen(false);
          return;
        }
        if (graphicsSettingsOpen) {
          setGraphicsSettingsOpen(false);
          return;
        }
        if (mapExpanded) {
          setMapExpanded(false);
          return;
        }
        if (openModal !== null) {
          if (openModal === 'bay' || openModal === 'photo' || openModal === 'packaging') {
            setMountedBayId(null);
            setSelectedBay(null);
          }
          if (openModal === 'info') {
            setEnvPanelInspect(false);
          }
          setOpenModal(null);
        } else if (simulationSession === null) {
          setOpenModal('settings');
        }
        return;
      }

      if (isTyping || simulationSession !== null || howToPlayOpen) return;

      if (e.code === 'KeyN' && showSkipStepButton && !skipConfirmOpen) {
        e.preventDefault();
        setSkipConfirmOpen(true);
        return;
      }

      if (skipConfirmOpen || openModal !== null) return;

      if (e.code === 'KeyM') {
        e.preventDefault();
        setMapExpanded((prev) => !prev);
        return;
      }

      if (mapExpanded) return;

      if (e.code === 'KeyF' && wornItems.includes('gloves')) {
        e.preventDefault();
        handleTouchFaceWithGloves();
        return;
      }

      if (e.code === 'KeyQ') {
        e.preventDefault();
        handleCastChampionSkill();
        return;
      }

      if (e.code === 'KeyE') {
        e.preventDefault();
        if (activePrompt && !activePrompt.id.startsWith('particle_')) {
          handleInteractById(activePrompt.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    started,
    openModal,
    howToPlayOpen,
    howToPlayReviewMode,
    voiceSettingsOpen,
    graphicsSettingsOpen,
    mapExpanded,
    skipConfirmOpen,
    simulationSession,
    handleReturnFromSimulation,
    showSkipStepButton,
    activePrompt,
    handleInteractById,
    handleCastChampionSkill,
    handleTouchFaceWithGloves,
    wornItems,
  ]);

  const handleEnteredAirShower = useCallback(() => {
    setInsideAirShower(true);
  }, []);

  const handleEnteredCorridor = useCallback(() => {
    if (!corridorEntered) {
      setCorridorEntered(true);
      triggerCleanroomWelcomeSequence();
      showToast(
        'success',
        '클린룸 내부(ISO Class 5)에 입장했습니다! 중앙 거치대에서 FOUP을 받으세요.'
      );
    }
  }, [corridorEntered, showToast, triggerCleanroomWelcomeSequence]);

  const inspectTargetId = useMemo(() => {
    if ((openModal === 'bay' || openModal === 'photo') && selectedBay) {
      return `bay_${selectedBay.id}`;
    }
    if (openModal === 'packaging') return 'bay_packaging';
    if (openModal === 'chemical') return 'chemical_cabinet';
    if (openModal === 'shelf') return 'gowning_shelf';
    if (openModal === 'quiz') return 'inspection_kiosk';
    if (openModal === 'info' && envPanelInspect) return 'env_panel';
    return null;
  }, [envPanelInspect, openModal, selectedBay]);

  if (!started) {
    return (
      <>
        <CharacterCreator
          profile={profile}
          isSoftwareGl={isSoftwareGl}
          graphicsQuality={graphicsQuality}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onOpenVoiceSettings={() => setVoiceSettingsOpen(true)}
          onOpenGraphicsSettings={() => setGraphicsSettingsOpen(true)}
          onChange={setProfile}
          onStart={() => {
            setHowToPlayReviewMode(false);
            setHowToPlayOpen(true);
          }}
        />
        {howToPlayOpen && (
          <HowToPlayModal
            reviewMode={false}
            onConfirmStart={() => {
              setHowToPlayOpen(false);
              setGroundShieldUsed(false);
              setStartTimeMs(Date.now());
              setStarted(true);
            }}
          />
        )}
        {voiceSettingsOpen && (
          <VoiceSettingsModal
            isMuted={isMuted}
            onUnmuteAndPreview={() => {
              if (isMuted) handleToggleMute();
            }}
            onClose={() => setVoiceSettingsOpen(false)}
          />
        )}
        {graphicsSettingsOpen && (
          <GraphicsSettingsModal
            quality={graphicsQuality}
            isSoftwareGl={isSoftwareGl}
            onSelectQuality={handleChangeGraphicsQuality}
            onClose={() => setGraphicsSettingsOpen(false)}
          />
        )}
      </>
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
        quickUnlockedStations={quickUnlockedStations}
        packagingCompleted={packagingCompleted}
        activeBayOrder={activeBayOrder}
        chemicalQuizDone={chemicalQuizDone}
        particleMonsters={particlesSpawned ? particleMonsters : EMPTY_MONSTERS}
        monsterPositionsRef={monsterPositionsRef}
        monsterImpulsesRef={monsterImpulsesRef}
        monsterHitStatesRef={monsterHitStatesRef}
        hitStopUntilRef={hitStopUntilRef}
        killImpacts={killImpacts}
        onCoinArrived={handleCoinArrived}
        skillCasts={skillCasts}
        basicAttackEvents={basicAttackEvents}
        waferShieldActive={waferShieldRemaining > 0}
        shakeSeq={shakeSeq}
        shakeRequest={shakeRequest}
        isRunningToggle={isRunningToggle}
        isModalOpen={
          openModal !== null ||
          howToPlayOpen ||
          skipConfirmOpen ||
          voiceSettingsOpen ||
          graphicsSettingsOpen ||
          mapExpanded ||
          simulationSession !== null
        }
        isSoftwareGl={isSoftwareGl}
        graphicsQuality={graphicsQuality}
        inspectTargetId={inspectTargetId}
        diveZoomTargetId={
          simulationSession?.phase === 'diving'
            ? `bay_${simulationSession.processId}`
            : null
        }
        joystickRef={joystickRef}
        playerPoseRef={playerPoseRef}
        aimPoseRef={aimPoseRef}
        teleportRequest={teleportRequest}
        activePrompt={activePrompt}
        onNearbyTargetChange={setActivePrompt}
        onInteractById={handleInteractById}
        onTriggerBasicAttack={handleBasicAttack}
        onCrosshairStateChange={setCrosshairState}
        onMonsterTouchWafer={handleMonsterTouchWafer}
        onEnteredAirShower={handleEnteredAirShower}
        onEnteredCorridor={handleEnteredCorridor}
        onYellowRoomChange={setInYellowRoom}
        onRunningInCleanroom={handleRunningInCleanroom}
        onCurrentZoneChange={() => {}}
      />

      {inYellowRoom && (
        <div
          className="pointer-events-none fixed inset-0 z-10 bg-amber-400/12 border-4 border-amber-400/40"
          aria-hidden="true"
        />
      )}

      <GameHUD
        championId={profile.championId}
        championSubtitle={championSubtitle}
        announcerBanner={announcerBanner}
        wornCount={wornItems.length}
        quizPassed={quizPassed}
        airShowerRunning={airShowerRunning}
        airShowerRemaining={airShowerRemaining}
        corridorEntered={corridorEntered}
        hasFoup={hasFoup}
        completedBays={completedBays}
        packagingCompleted={packagingCompleted}
        isModalOpen={
          openModal !== null ||
          howToPlayOpen ||
          voiceSettingsOpen ||
          graphicsSettingsOpen ||
          mapExpanded ||
          simulationSession !== null
        }
        activePrompt={
          openModal ||
          howToPlayOpen ||
          voiceSettingsOpen ||
          graphicsSettingsOpen ||
          mapExpanded ||
          simulationSession
            ? null
            : activePrompt
        }
        toastBanner={toastBanner}
        skillCooldownRemaining={skillCooldownRemaining}
        skillCooldownTotal={skillCooldownTotalRef.current}
        basicAttackCooldownRemaining={basicAttackCooldownRemaining}
        basicAttackCooldownTotal={basicAttackCooldownTotalRef.current}
        crosshairState={crosshairState}
        hitMarker={hitMarker}
        waferShieldRemaining={waferShieldRemaining}
        joystickRef={joystickRef}
        playerPoseRef={playerPoseRef}
        skippedStages={skippedStages}
        activeBayOrder={activeBayOrder}
        chemicalQuizDone={chemicalQuizDone}
        mapExpanded={mapExpanded}
        onToggleMapExpanded={() => setMapExpanded((prev) => !prev)}
        onOpenSettings={() => {
          setMapExpanded(false);
          setOpenModal('settings');
        }}
        onTriggerInteract={() => {
          if (activePrompt) handleInteractById(activePrompt.id);
        }}
        onTriggerBasicAttack={handleBasicAttack}
        onTriggerSkill={handleCastChampionSkill}
      />

      <QuizAssistProvider
        forgiveWrongAttempt={forgiveWrongQuizAttempt}
        hintTokens={hintTokens}
        consumeHintToken={consumeHintToken}
        timeBoostTokens={timeBoostTokens}
        consumeTimeBoostToken={consumeTimeBoostToken}
      >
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
              if (wornItems.length === GOWNING_STEPS.length) {
                setSkippedStages((prev) => prev.filter((id) => id !== 'gowning'));
              }
              triggerChampionSpeech('success');
              showToast(
                'success',
                '반입 금지 물품 점검 통과! 에어샤워 앞문을 열고 입장하세요.'
              );
            }}
            onQuizAttempt={handleRecordQuizAttempt}
            onClose={() => setOpenModal(null)}
          />
        )}

        <div className={simulationSession ? 'hidden' : 'contents'}>
          {openModal === 'bay' && selectedBay && (
            <BayProcessModal
              bay={selectedBay}
              alreadyCompleted={completedBays.includes(selectedBay.id)}
              eStopConfirmed={confirmedEStopBays.includes(selectedBay.id)}
              processMistakes={processMistakes}
              particleWaferHits={particleWaferHits}
              championId={profile.championId}
              depositionMethod={practicedDepositionMethod}
              onDepositionMethodChange={setPracticedDepositionMethod}
              onConfirmEStop={handleConfirmEStop}
              onCompleteBay={handleCompleteBay}
              onCompleteEds={handleCompleteEds}
              onTriggerMiniSimulation={handleTriggerMiniSimulation}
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
              championId={profile.championId}
              onConfirmEStop={handleConfirmEStop}
              onCompletePhotoBay={() => handleCompleteBay('photo')}
              onTriggerMiniSimulation={handleTriggerMiniSimulation}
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
              onTriggerMiniSimulation={handleTriggerMiniSimulation}
              onClose={() => {
                setMountedBayId(null);
                setOpenModal(null);
              }}
            />
          )}
        </div>

        {openModal === 'ending' && (
          <EndingModal
            playerName={profile.name}
            championId={profile.championId}
            yieldPct={edsResult.yieldPct}
            goodDies={edsResult.goodDies}
            totalDies={edsResult.totalDies}
            quizCorrect={quizStats.correct}
            quizAttempts={quizStats.attempts}
            monstersSlain={monstersSlain}
            gold={gold}
            elapsedSeconds={
              startTimeMs
                ? Math.max(1, ((finishTimeMs ?? Date.now()) - startTimeMs) / 1000)
                : 1
            }
            skippedStages={skippedStages}
            onRetryStage={handleRetrySkippedStage}
            onOpenEncyclopedia={() => setOpenModal('encyclopedia')}
            onOpenWaferViewer={() => setOpenModal('wafer')}
            onOpenTransistorEnding={() => {
              setOpenModal(null);
              setSimulationSession({
                processId: 'transistor_ending',
                phase: 'diving',
                openEndingOnReturn: true,
              });
            }}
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
            onWatchSimulation={(processId) => {
              setOpenModal(null);
              setSimulationSession({
                processId,
                phase: 'viewer',
              });
            }}
            onClose={() => setOpenModal(null)}
          />
        )}

        {openModal === 'wafer' && (
          <WaferCrossSectionModal
            hasFoup={hasFoup}
            completedBays={completedBays}
            packagingCompleted={packagingCompleted}
            onReplaySimulation={(processId) => {
              setOpenModal(null);
              setSimulationSession({
                processId,
                phase: 'viewer',
              });
            }}
            onClose={() => setOpenModal(null)}
          />
        )}

        {openModal === 'info' && (
          <CleanroomInfoModal
            selectedTab={activeInfoTab}
            onSelectTab={setActiveInfoTab}
            onClose={() => {
              setEnvPanelInspect(false);
              setOpenModal(null);
            }}
          />
        )}

        {openModal === 'chemical' && (
          <ChemicalCabinetModal
            alreadyPassed={chemicalQuizDone}
            onCompleteChemicalQuiz={() => {
              const isNew = !chemicalQuizDone;
              setChemicalQuizDone(true);
              if (isNew) {
                setGold((g) => g + GOLD_REWARDS.stageSuccess);
              }
              triggerChampionSpeech('success');
              showToast(
                'success',
                '시약장 GHS 경고 그림 퀴즈 및 안전 점검을 완료했습니다!'
              );
            }}
            onQuizAttempt={handleRecordQuizAttempt}
            onClose={() => setOpenModal(null)}
          />
        )}

        {openModal === 'quick_jump' && (
          <QuickJumpModal
            completedBays={completedBays}
            packagingCompleted={packagingCompleted}
            skippedStages={skippedStages}
            activeBayOrder={activeBayOrder}
            chemicalQuizDone={chemicalQuizDone}
            onSelectTarget={handleQuickJump}
            onClose={() => setOpenModal(null)}
          />
        )}

        {openModal === 'settings' && (
          <SettingsPauseModal
            volumePct={volumePct}
            isMuted={isMuted}
            graphicsQuality={graphicsQuality}
            isSoftwareGl={isSoftwareGl}
            onChangeVolumePct={handleChangeVolumePct}
            onToggleMute={handleToggleMute}
            onSelectGraphicsQuality={handleChangeGraphicsQuality}
            onOpenHowToPlay={() => {
              setOpenModal(null);
              setHowToPlayReviewMode(true);
              setHowToPlayOpen(true);
            }}
            onOpenQuickJump={() => setOpenModal('quick_jump')}
            onRestartGame={handleRestartGame}
            onResume={() => setOpenModal(null)}
          />
        )}
      </QuizAssistProvider>

      {howToPlayOpen && (
        <HowToPlayModal
          reviewMode={howToPlayReviewMode}
          onConfirmStart={() => setHowToPlayOpen(false)}
          onClose={() => {
            setHowToPlayOpen(false);
            setOpenModal('settings');
          }}
        />
      )}

      {/* Skip Confirmation Dialog */}
      {skipConfirmOpen && currentSkippableStage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/55"
          onClick={() => setSkipConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-amber-50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <FastForward className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-800">
                    현재 진행: {currentSkippableStage.label}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    이 단계를 건너뛸까요?
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSkipConfirmOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-amber-100"
                aria-label="취소"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <p>
                건너뛰면 <strong>{currentSkippableStage.label}</strong> 단계가 자동으로 완료 처리되어
                웨이퍼 단면과 다음 공정으로 정상 이어집니다.
              </p>
              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900">
                건너뛴 단계는 위쪽 진행 바에 <strong>노란색</strong>으로 표시되며,
                퀴즈 점수나 최종 웨이퍼 수율은 깎이지 않습니다. 결과 화면에서 언제든 다시 도전할 수 있어요!
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSkipConfirmOpen(false)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs sm:text-sm font-bold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmSkipStage}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-extrabold"
              >
                <FastForward className="w-4 h-4" />
                <span>예, 건너뛰기</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {voiceSettingsOpen && (
        <VoiceSettingsModal
          isMuted={isMuted}
          onUnmuteAndPreview={() => {
            if (isMuted) handleToggleMute();
          }}
          onClose={() => setVoiceSettingsOpen(false)}
        />
      )}

      {graphicsSettingsOpen && (
        <GraphicsSettingsModal
          quality={graphicsQuality}
          isSoftwareGl={isSoftwareGl}
          onSelectQuality={handleChangeGraphicsQuality}
          onClose={() => setGraphicsSettingsOpen(false)}
        />
      )}

      {simulationSession && (
        <ProcessSimulationModal
          processId={simulationSession.processId}
          phase={simulationSession.phase}
          completedBays={completedBays}
          practicedDepositionMethod={
            simulationSession.depositionMethodOverride ?? practicedDepositionMethod
          }
          stepIds={simulationSession.stepIds}
          customTitleKo={simulationSession.customTitleKo}
          customChangeSummary={simulationSession.customChangeSummary}
          resumeInModal={
            openModal === 'bay' || openModal === 'photo' || openModal === 'packaging'
          }
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onDiveComplete={handleDiveComplete}
          onSwitchProcess={(nextProcessId, withDive) =>
            setSimulationSession((prev) =>
              prev
                ? {
                    ...prev,
                    processId: nextProcessId,
                    stepIds: undefined,
                    customTitleKo: undefined,
                    customChangeSummary: undefined,
                    depositionMethodOverride: undefined,
                    phase: withDive ? 'diving' : 'viewer',
                  }
                : null
            )
          }
          onReturnToLab={handleReturnFromSimulation}
        />
      )}
    </div>
  );
}
