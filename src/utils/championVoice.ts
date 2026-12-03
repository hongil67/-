import {
  ANNOUNCER_VOICE_CONFIG,
  STAFF_VOICE_CONFIG,
} from '../data/announcer';
import {
  ChampionDefinition,
  ChampionId,
  ChampionVoiceSituation,
  resolveChampionVoiceFileCandidates,
} from '../data/champions';
import {
  getMasterVolume,
  getSharedAudioContext,
  resetVoiceDuckingImmediate,
  setVoiceDucking,
} from './soundEffects';
import {
  ActiveVoicePlayback,
  playAudioBufferWithEffects,
  VoiceEffectProfile,
} from './voiceAudioEffects';

export interface ChampionVoiceOverride {
  voiceName?: string;
  style?: string;
  pitch?: number;
  rate?: number;
  browserVoiceURI?: string;
}

export interface ResolvedChampionVoice {
  voiceName: string;
  style: string;
  pitch: number;
  rate: number;
  browserVoiceURI?: string;
}

export interface VoicePlaybackStatus {
  mode: 'file' | 'gemini' | 'browser';
  speakerName: string;
  voiceName: string;
  failReason?: string;
  updatedAt: number;
}

interface SpeechFallbackOptions {
  speakerId: string;
  speakerName: string;
  gender: 'female' | 'male';
  slotIndex: number;
  lang?: string;
  pitch: number;
  rate: number;
  volume: number;
  browserVoiceURI?: string;
  preferDeepAnnouncer: boolean;
}

interface TtsPlaybackRequest {
  text: string;
  speakerName: string;
  effectProfile: VoiceEffectProfile;
  fileCandidates?: string[];
  voiceName: string;
  style: string;
  volume: number;
  isAnnouncer?: boolean;
  forceRetry?: boolean;
  fallback: SpeechFallbackOptions;
  onEnd?: () => void;
}

const VOICE_OVERRIDES_STORAGE_KEY = 'semicon_fab_champion_voice_overrides';

let activeToken = 0;
let announcerLockUntil = 0;
let currentAudio: HTMLAudioElement | null = null;
let currentWebAudioPlayback: ActiveVoicePlayback | null = null;
let ttsCooldownUntil = 0;
let pregenCooldownUntil = 0;
let lastGeminiFailReason = 'API 키 또는 할당량 제한';
let activePregenRunId = 0;
let pregenStartTimer: number | null = null;
let speechDelayTimer: number | null = null;
const activeBrowserUtterances = new Set<SpeechSynthesisUtterance>();

/** Decoded AudioBuffer cache for local public/voices/*.wav files ('missing' if 404/invalid) */
const localAudioBufferCache = new Map<string, AudioBuffer | 'missing'>();
const inFlightLocalAudioCache = new Map<string, Promise<AudioBuffer | null>>();

/** Client-side Gemini WAV ArrayBuffer/AudioBuffer & object URL caches */
const geminiRawBytesCache = new Map<string, ArrayBuffer>();
const geminiAudioBufferCache = new Map<string, AudioBuffer>();
const audioUrlCache = new Map<string, string>();

/** Deduplicate concurrent requests for the exact same Gemini TTS clip */
const inFlightAudioCache = new Map<
  string,
  Promise<{
    url: string | null;
    rawBuffer?: ArrayBuffer;
    voiceName: string;
    failReason?: string;
  }>
>();
/** Track champions whose full voice pack has finished pre-generation */
const pregeneratedChampions = new Set<ChampionId>();

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
let lastPlaybackStatus: VoicePlaybackStatus | null = null;

const statusListeners = new Set<(status: VoicePlaybackStatus | null) => void>();
const voiceListListeners = new Set<() => void>();
const overrideListeners = new Set<() => void>();

let voiceOverrides: Partial<Record<ChampionId, ChampionVoiceOverride>> =
  loadStoredOverrides();

function loadStoredOverrides(): Partial<
  Record<ChampionId, ChampionVoiceOverride>
> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VOICE_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<
      Record<ChampionId, ChampionVoiceOverride>
    >;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStoredOverrides(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      VOICE_OVERRIDES_STORAGE_KEY,
      JSON.stringify(voiceOverrides)
    );
  } catch {
    // Ignore localStorage quota / privacy errors
  }
}

function notifyStatusListeners(status: VoicePlaybackStatus | null): void {
  lastPlaybackStatus = status;
  statusListeners.forEach((cb) => cb(status));
}

function notifyVoiceListListeners(): void {
  voiceListListeners.forEach((cb) => cb());
}

function notifyOverrideListeners(): void {
  overrideListeners.forEach((cb) => cb());
}

function ensureVoicesLoaded(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const synth = window.speechSynthesis;
  const fresh = synth.getVoices();
  if (fresh.length > 0) {
    cachedVoices = fresh;
  }

  if (!voicesListenerAttached) {
    voicesListenerAttached = true;
    const handleVoicesChanged = () => {
      cachedVoices = synth.getVoices();
      notifyVoiceListListeners();
    };
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', handleVoicesChanged);
    } else {
      synth.onvoiceschanged = handleVoicesChanged;
    }
  }

  return cachedVoices;
}

export function getAvailableKoreanVoices(): SpeechSynthesisVoice[] {
  const all = ensureVoicesLoaded();
  return all.filter((v) => v.lang.toLowerCase().startsWith('ko'));
}

export function subscribeAvailableVoices(cb: () => void): () => void {
  ensureVoicesLoaded();
  voiceListListeners.add(cb);
  return () => {
    voiceListListeners.delete(cb);
  };
}

export function getLastVoicePlaybackStatus(): VoicePlaybackStatus | null {
  return lastPlaybackStatus;
}

export function subscribeVoicePlaybackStatus(
  cb: (status: VoicePlaybackStatus | null) => void
): () => void {
  statusListeners.add(cb);
  cb(lastPlaybackStatus);
  return () => {
    statusListeners.delete(cb);
  };
}

export function subscribeVoiceOverrides(cb: () => void): () => void {
  overrideListeners.add(cb);
  return () => {
    overrideListeners.delete(cb);
  };
}

export function getChampionVoiceOverride(
  championId: ChampionId
): ChampionVoiceOverride | undefined {
  return voiceOverrides[championId];
}

export function getChampionVoiceConfig(
  champion: ChampionDefinition
): ResolvedChampionVoice {
  const custom = voiceOverrides[champion.id];
  return {
    voiceName: custom?.voiceName?.trim() || champion.voice.voiceName,
    style:
      custom?.style !== undefined && custom.style.trim().length > 0
        ? custom.style
        : champion.voice.style,
    pitch:
      typeof custom?.pitch === 'number' && Number.isFinite(custom.pitch)
        ? Math.min(2.0, Math.max(0.1, custom.pitch))
        : champion.voice.pitch,
    rate:
      typeof custom?.rate === 'number' && Number.isFinite(custom.rate)
        ? Math.min(2.0, Math.max(0.5, custom.rate))
        : champion.voice.rate,
    browserVoiceURI: custom?.browserVoiceURI || undefined,
  };
}

export function setChampionVoiceOverride(
  championId: ChampionId,
  patch: ChampionVoiceOverride
): void {
  const prev = voiceOverrides[championId] ?? {};
  const next: ChampionVoiceOverride = { ...prev, ...patch };
  if (!next.browserVoiceURI) {
    delete next.browserVoiceURI;
  }
  voiceOverrides = {
    ...voiceOverrides,
    [championId]: next,
  };
  pregeneratedChampions.delete(championId);
  saveStoredOverrides();
  notifyOverrideListeners();
}

export function resetChampionVoiceOverrides(championId?: ChampionId): void {
  if (championId) {
    const next = { ...voiceOverrides };
    delete next[championId];
    voiceOverrides = next;
    pregeneratedChampions.delete(championId);
  } else {
    voiceOverrides = {};
    pregeneratedChampions.clear();
  }
  saveStoredOverrides();
  notifyOverrideListeners();
}

function makeTtsCacheKey(
  voiceName: string,
  style: string,
  text: string
): string {
  return `${voiceName}::${style}::${text.trim()}`;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToWavObjectUrl(
  bytes: Uint8Array,
  mimeType = 'audio/wav'
): string {
  const copy = new Uint8Array(bytes);
  const blob = new Blob([copy], { type: mimeType });
  return URL.createObjectURL(blob);
}

function stopCurrentPlaybackOnly(): boolean {
  let wasSpeechActive = false;

  if (speechDelayTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(speechDelayTimer);
    speechDelayTimer = null;
  }

  activeBrowserUtterances.forEach((utt) => {
    try {
      utt.onend = null;
      utt.onerror = null;
    } catch {
      // Ignore utterance cleanup errors
    }
  });
  activeBrowserUtterances.clear();

  if (currentWebAudioPlayback) {
    try {
      currentWebAudioPlayback.stop();
    } catch {
      // Ignore Web Audio teardown errors
    }
    currentWebAudioPlayback = null;
  }

  if (currentAudio) {
    try {
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // Ignore HTMLAudioElement teardown errors
    }
    currentAudio = null;
    setVoiceDucking(false);
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      wasSpeechActive =
        window.speechSynthesis.speaking || window.speechSynthesis.pending;
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speechSynthesis cancel failures on restricted environments
    }
  }

  return wasSpeechActive;
}

const MALE_KO_VOICE_RE =
  /injoon|hyunsu|bongjin|gookmin|kookmin|minsu|jinho|minho|junho|chulsoo|wonsuk|eddy|reed|rocko|male|man|남성|아나운서/i;
const FEMALE_KO_VOICE_RE =
  /heami|sunhi|jimin|seohyeon|soonbok|yujin|yuna|sora|narae|jiyeon|mina|sujin|sandy|shelley|google 한국의|female|woman|여성/i;

function getChampionSpeakerSlot(id: ChampionId): {
  gender: 'female' | 'male';
  slotIndex: number;
} {
  switch (id) {
    case 'lumen':
      return { gender: 'female', slotIndex: 0 };
    case 'sputty':
      return { gender: 'female', slotIndex: 1 };
    case 'hepa':
      return { gender: 'female', slotIndex: 2 };
    case 'argon':
      return { gender: 'male', slotIndex: 0 };
    case 'ground':
      return { gender: 'male', slotIndex: 1 };
    case 'dopan':
      return { gender: 'male', slotIndex: 2 };
  }
}

export function pickBrowserKoreanVoice(
  voices: SpeechSynthesisVoice[],
  gender: 'female' | 'male',
  slotIndex: number,
  preferredUri?: string,
  preferDeepAnnouncer = false
): SpeechSynthesisVoice | undefined {
  const koVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ko'));
  if (koVoices.length === 0) return undefined;

  if (preferredUri) {
    const exact = koVoices.find((v) => v.voiceURI === preferredUri);
    if (exact) return exact;
  }

  const maleVoices = koVoices.filter((v) => MALE_KO_VOICE_RE.test(v.name));
  const femaleVoices = koVoices.filter(
    (v) => FEMALE_KO_VOICE_RE.test(v.name) && !MALE_KO_VOICE_RE.test(v.name)
  );

  if (preferDeepAnnouncer) {
    if (maleVoices.length > 0) {
      return maleVoices[slotIndex % maleVoices.length];
    }
    if (koVoices.length > 1) {
      return koVoices[koVoices.length - 1];
    }
    return koVoices[0];
  }

  if (gender === 'male' && maleVoices.length > 0) {
    return maleVoices[slotIndex % maleVoices.length];
  }
  if (gender === 'female' && femaleVoices.length > 0) {
    return femaleVoices[slotIndex % femaleVoices.length];
  }

  // Fallback when system voices lack gender hints: still distribute across all available Korean voices
  if (koVoices.length > 1) {
    const globalOffset = gender === 'male' ? slotIndex + 3 : slotIndex;
    return koVoices[globalOffset % koVoices.length];
  }

  return koVoices[0];
}

/**
 * 긴 한국어 나레이션을 문장·절 단위로 나누어 브라우저 SpeechSynthesis가
 * 중간에 끊기거나 onend 신호를 누락하지 않도록 합니다.
 */
export function splitNarrationSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const rawSentences = normalized
    .split(/(?<=[.!?。…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of rawSentences) {
    if (sentence.length <= 42) {
      chunks.push(sentence);
      continue;
    }
    const parts = sentence
      .split(/(?<=[,;·])\s+/)
      .map((p) => p.trim())
      .filter(Boolean);

    let buf = '';
    for (const part of parts) {
      if (!buf) {
        buf = part;
      } else if (buf.length + 1 + part.length <= 42) {
        buf = `${buf} ${part}`;
      } else {
        chunks.push(buf);
        buf = part;
      }
    }
    if (buf) {
      chunks.push(buf);
    }
  }

  return chunks.length > 0 ? chunks : [normalized];
}

function speakWithBrowserFallback(
  text: string,
  options: SpeechFallbackOptions,
  failReason: string,
  token: number,
  isAnnouncer: boolean,
  onEnd?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    notifyStatusListeners({
      mode: 'browser',
      speakerName: options.speakerName,
      voiceName: '음성 엔진 미지원',
      failReason,
      updatedAt: Date.now(),
    });
    if (token === activeToken) {
      if (isAnnouncer) announcerLockUntil = 0;
      onEnd?.();
    }
    return;
  }

  try {
    const synth = window.speechSynthesis;
    const wasSpeaking = stopCurrentPlaybackOnly();

    const voices = ensureVoicesLoaded();
    const koVoice = pickBrowserKoreanVoice(
      voices,
      options.gender,
      options.slotIndex,
      options.browserVoiceURI,
      options.preferDeepAnnouncer
    );

    const resolvedVoiceLabel = koVoice
      ? `${koVoice.name} (p:${options.pitch.toFixed(1)}, r:${options.rate.toFixed(2)})`
      : `시스템 기본 한국어 (p:${options.pitch.toFixed(1)}, r:${options.rate.toFixed(2)})`;

    notifyStatusListeners({
      mode: 'browser',
      speakerName: options.speakerName,
      voiceName: resolvedVoiceLabel,
      failReason,
      updatedAt: Date.now(),
    });

    const chunks = splitNarrationSentences(text);
    if (chunks.length === 0) {
      if (token === activeToken) {
        if (isAnnouncer) announcerLockUntil = 0;
        onEnd?.();
      }
      return;
    }

    let duckReleased = false;
    setVoiceDucking(true);

    const finishAll = () => {
      if (!duckReleased) {
        duckReleased = true;
        setVoiceDucking(false);
      }
      if (token === activeToken) {
        if (isAnnouncer) {
          announcerLockUntil = 0;
        }
        onEnd?.();
      }
    };

    const speakChunk = (chunkIdx: number) => {
      if (token !== activeToken) {
        if (!duckReleased) {
          duckReleased = true;
          setVoiceDucking(false);
        }
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[chunkIdx]);
      utterance.lang = options.lang ?? 'ko-KR';
      utterance.pitch = options.pitch;
      utterance.rate = options.rate;
      utterance.volume = Math.min(1, Math.max(0, options.volume * getMasterVolume()));
      if (koVoice) {
        utterance.voice = koVoice;
      }

      activeBrowserUtterances.add(utterance);
      let chunkSettled = false;

      const handleChunkDone = () => {
        if (chunkSettled) return;
        chunkSettled = true;
        activeBrowserUtterances.delete(utterance);

        if (token !== activeToken) {
          if (!duckReleased) {
            duckReleased = true;
            setVoiceDucking(false);
          }
          return;
        }

        if (chunkIdx + 1 < chunks.length) {
          speechDelayTimer = window.setTimeout(() => {
            speechDelayTimer = null;
            speakChunk(chunkIdx + 1);
          }, 30);
        } else {
          finishAll();
        }
      };

      utterance.onend = handleChunkDone;
      utterance.onerror = handleChunkDone;

      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          // Ignore resume errors
        }
      }
      synth.speak(utterance);
    };

    if (wasSpeaking) {
      // Chromium drops or ignores voice/pitch if speak() runs in the exact same tick as cancel()
      speechDelayTimer = window.setTimeout(() => {
        speechDelayTimer = null;
        speakChunk(0);
      }, 45);
    } else {
      speakChunk(0);
    }
  } catch {
    resetVoiceDuckingImmediate();
    notifyStatusListeners({
      mode: 'browser',
      speakerName: options.speakerName,
      voiceName: '브라우저 재생 오류',
      failReason,
      updatedAt: Date.now(),
    });
    if (token === activeToken) {
      if (isAnnouncer) announcerLockUntil = 0;
      onEnd?.();
    }
  }
}

/**
 * public/voices/*.wav 파일 존재 여부를 확인하고 AudioBuffer로 디코딩해 캐시합니다.
 */
async function fetchLocalVoiceBuffer(
  url: string
): Promise<AudioBuffer | null> {
  if (typeof window === 'undefined') return null;

  const cached = localAudioBufferCache.get(url);
  if (cached === 'missing') return null;
  if (cached) return cached;

  const existing = inFlightLocalAudioCache.get(url);
  if (existing) return existing;

  const promise = (async (): Promise<AudioBuffer | null> => {
    try {
      const response = await fetch(url, { cache: 'force-cache' });
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || contentType.includes('text/html')) {
        localAudioBufferCache.set(url, 'missing');
        return null;
      }

      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer.byteLength < 64) {
        localAudioBufferCache.set(url, 'missing');
        return null;
      }

      const ctx = getSharedAudioContext();
      if (!ctx) {
        localAudioBufferCache.set(url, 'missing');
        return null;
      }

      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      localAudioBufferCache.set(url, decoded);
      return decoded;
    } catch {
      localAudioBufferCache.set(url, 'missing');
      return null;
    } finally {
      inFlightLocalAudioCache.delete(url);
    }
  })();

  inFlightLocalAudioCache.set(url, promise);
  return promise;
}

async function resolveFirstAvailableLocalVoice(
  candidates?: string[]
): Promise<{ fileUrl: string; fileName: string; buffer: AudioBuffer } | null> {
  if (!candidates || candidates.length === 0) return null;

  for (const url of candidates) {
    const buffer = await fetchLocalVoiceBuffer(url);
    if (buffer) {
      const fileName = url.split('/').pop() || url;
      return { fileUrl: url, fileName, buffer };
    }
  }
  return null;
}

async function fetchGeminiTtsAudio(
  text: string,
  voiceName: string,
  style: string,
  forceRetry = false,
  isBackgroundPregen = false
): Promise<{
  url: string | null;
  rawBuffer?: ArrayBuffer;
  voiceName: string;
  failReason?: string;
}> {
  if (typeof window === 'undefined') {
    return { url: null, voiceName, failReason: '브라우저 환경 아님' };
  }

  const trimmed = text.trim();
  if (!trimmed) {
    return { url: null, voiceName, failReason: '빈 텍스트' };
  }

  const key = makeTtsCacheKey(voiceName, style, trimmed);
  const cachedUrl = audioUrlCache.get(key);
  if (cachedUrl) {
    return {
      url: cachedUrl,
      rawBuffer: geminiRawBytesCache.get(key),
      voiceName,
    };
  }

  if (isBackgroundPregen && Date.now() < pregenCooldownUntil) {
    return {
      url: null,
      voiceName,
      failReason: lastGeminiFailReason,
    };
  }

  if (!forceRetry && !isBackgroundPregen && Date.now() < ttsCooldownUntil) {
    return {
      url: null,
      voiceName,
      failReason: `${lastGeminiFailReason} (재시도 대기)`,
    };
  }

  const existingInFlight = inFlightAudioCache.get(key);
  if (existingInFlight) {
    return existingInFlight;
  }

  const requestPromise = (async (): Promise<{
    url: string | null;
    rawBuffer?: ArrayBuffer;
    voiceName: string;
    failReason?: string;
  }> => {
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          voiceName,
          style,
        }),
      });

      if (!response.ok) {
        let reason = `HTTP ${response.status}`;
        try {
          const errPayload = (await response.json()) as {
            reason?: string;
            error?: string;
          };
          reason = errPayload.reason || errPayload.error || reason;
        } catch {
          // Keep HTTP status reason
        }
        lastGeminiFailReason = reason;
        if (response.status === 429) {
          if (isBackgroundPregen) {
            pregenCooldownUntil = Date.now() + 45_000;
          } else {
            ttsCooldownUntil = Date.now() + 10_000;
            pregenCooldownUntil = Date.now() + 45_000;
          }
        } else if (response.status === 503 || response.status === 403) {
          ttsCooldownUntil = Date.now() + 30_000;
          pregenCooldownUntil = Date.now() + 60_000;
        }
        return { url: null, voiceName, failReason: reason };
      }

      const data = (await response.json()) as {
        audioBase64?: string;
        mimeType?: string;
        voiceName?: string;
      };
      if (!data.audioBase64) {
        const reason = '오디오 데이터 비어 있음';
        lastGeminiFailReason = reason;
        return { url: null, voiceName, failReason: reason };
      }

      const confirmedVoice = data.voiceName || voiceName;
      const bytes = base64ToUint8Array(data.audioBase64);
      const rawBuffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer;
      const objectUrl = uint8ArrayToWavObjectUrl(
        bytes,
        data.mimeType || 'audio/wav'
      );
      geminiRawBytesCache.set(key, rawBuffer);
      audioUrlCache.set(key, objectUrl);
      return { url: objectUrl, rawBuffer, voiceName: confirmedVoice };
    } catch {
      const reason = '네트워크/서버 연결 실패';
      lastGeminiFailReason = reason;
      return { url: null, voiceName, failReason: reason };
    } finally {
      inFlightAudioCache.delete(key);
    }
  })();

  inFlightAudioCache.set(key, requestPromise);
  return requestPromise;
}

async function decodeGeminiBuffer(
  cacheKey: string,
  rawBuffer?: ArrayBuffer
): Promise<AudioBuffer | null> {
  const existing = geminiAudioBufferCache.get(cacheKey);
  if (existing) return existing;

  const bytes = rawBuffer ?? geminiRawBytesCache.get(cacheKey);
  if (!bytes) return null;

  const ctx = getSharedAudioContext();
  if (!ctx) return null;

  try {
    const decoded = await ctx.decodeAudioData(bytes.slice(0));
    geminiAudioBufferCache.set(cacheKey, decoded);
    return decoded;
  } catch {
    return null;
  }
}

function playDecodedBuffer(
  buffer: AudioBuffer,
  req: TtsPlaybackRequest,
  token: number,
  statusPayload: VoicePlaybackStatus
): boolean {
  stopCurrentPlaybackOnly();

  const handle = playAudioBufferWithEffects(
    buffer,
    req.effectProfile,
    Math.min(1, Math.max(0, req.volume * getMasterVolume())),
    () => {
      if (currentWebAudioPlayback === handle) {
        currentWebAudioPlayback = null;
      }
      if (token === activeToken) {
        if (req.isAnnouncer) {
          announcerLockUntil = 0;
        }
        req.onEnd?.();
      }
    }
  );

  if (!handle) {
    return false;
  }

  currentWebAudioPlayback = handle;
  notifyStatusListeners(statusPayload);
  return true;
}

async function playVoiceWithPriority(
  req: TtsPlaybackRequest,
  token: number
): Promise<void> {
  // 1순위: public/voices/*.wav 첨부 음성 파일
  const localVoice = await resolveFirstAvailableLocalVoice(req.fileCandidates);
  if (token !== activeToken) return;

  if (localVoice) {
    const played = playDecodedBuffer(localVoice.buffer, req, token, {
      mode: 'file',
      speakerName: req.speakerName,
      voiceName: localVoice.fileName,
      updatedAt: Date.now(),
    });
    if (played) {
      return;
    }
  }

  // 2순위: Gemini TTS (파일이 없는 대사 폴백)
  const geminiResult = await fetchGeminiTtsAudio(
    req.text,
    req.voiceName,
    req.style,
    Boolean(req.forceRetry)
  );
  if (token !== activeToken) return;

  if (!geminiResult.url) {
    // 3순위: 브라우저 SpeechSynthesis 폴백
    speakWithBrowserFallback(
      req.text,
      req.fallback,
      geminiResult.failReason || lastGeminiFailReason,
      token,
      Boolean(req.isAnnouncer),
      req.onEnd
    );
    return;
  }

  const cacheKey = makeTtsCacheKey(req.voiceName, req.style, req.text);
  const decodedGemini = await decodeGeminiBuffer(
    cacheKey,
    geminiResult.rawBuffer
  );
  if (token !== activeToken) return;

  if (decodedGemini) {
    const played = playDecodedBuffer(decodedGemini, req, token, {
      mode: 'gemini',
      speakerName: req.speakerName,
      voiceName: geminiResult.voiceName,
      updatedAt: Date.now(),
    });
    if (played) {
      return;
    }
  }

  // Fallback to plain HTMLAudioElement if Web Audio decode failed
  try {
    stopCurrentPlaybackOnly();
    const audio = new Audio(geminiResult.url);
    audio.volume = Math.min(1, Math.max(0, req.volume * getMasterVolume()));
    currentAudio = audio;
    setVoiceDucking(true);

    const finish = () => {
      setVoiceDucking(false);
      if (currentAudio === audio) {
        currentAudio = null;
      }
      if (token === activeToken) {
        if (req.isAnnouncer) {
          announcerLockUntil = 0;
        }
        req.onEnd?.();
      }
    };

    audio.onended = finish;
    audio.onerror = () => {
      setVoiceDucking(false);
      if (currentAudio === audio) {
        currentAudio = null;
      }
      if (token === activeToken) {
        speakWithBrowserFallback(
          req.text,
          req.fallback,
          'WAV 오디오 디코딩 실패',
          token,
          Boolean(req.isAnnouncer),
          req.onEnd
        );
      }
    };

    await audio.play();
    if (token !== activeToken) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.currentTime = 0;
      if (currentAudio === audio) {
        currentAudio = null;
      }
      setVoiceDucking(false);
      return;
    }
    notifyStatusListeners({
      mode: 'gemini',
      speakerName: req.speakerName,
      voiceName: geminiResult.voiceName,
      updatedAt: Date.now(),
    });
  } catch {
    setVoiceDucking(false);
    if (token === activeToken) {
      speakWithBrowserFallback(
        req.text,
        req.fallback,
        '오디오 자동재생 차단/실패',
        token,
        Boolean(req.isAnnouncer),
        req.onEnd
      );
    }
  }
}

export function cancelChampionSpeech(): void {
  activeToken += 1;
  announcerLockUntil = 0;
  stopCurrentPlaybackOnly();
  resetVoiceDuckingImmediate();
}

export function speakChampionLine(
  text: string,
  champion: ChampionDefinition,
  muted: boolean,
  onEnd?: () => void,
  options?: { forceRetry?: boolean; situation?: ChampionVoiceSituation }
): void {
  // Do not interrupt an active high-priority Announcer line
  if (Date.now() < announcerLockUntil && !options?.forceRetry) {
    return;
  }

  activeToken += 1;
  const currentToken = activeToken;

  if (muted) {
    stopCurrentPlaybackOnly();
    resetVoiceDuckingImmediate();
    return;
  }

  // Unlock AudioContext synchronously during user interaction before async awaits
  getSharedAudioContext();

  const resolvedVoice = getChampionVoiceConfig(champion);
  const slot = getChampionSpeakerSlot(champion.id);
  const fileCandidates = resolveChampionVoiceFileCandidates(
    champion,
    text,
    options?.situation
  );

  void playVoiceWithPriority(
    {
      text,
      speakerName: champion.nameKo,
      effectProfile: champion.id,
      fileCandidates,
      voiceName: resolvedVoice.voiceName,
      style: resolvedVoice.style,
      volume: 0.94,
      isAnnouncer: false,
      forceRetry: options?.forceRetry,
      fallback: {
        speakerId: champion.id,
        speakerName: champion.nameKo,
        gender: slot.gender,
        slotIndex: slot.slotIndex,
        lang: 'ko-KR',
        pitch: resolvedVoice.pitch,
        rate: resolvedVoice.rate,
        volume: 0.92,
        browserVoiceURI: resolvedVoice.browserVoiceURI,
        preferDeepAnnouncer: false,
      },
      onEnd,
    },
    currentToken
  );
}

export function speakAnnouncerLine(
  text: string,
  muted: boolean,
  onEnd?: () => void,
  voiceFile?: string
): void {
  activeToken += 1;
  const currentToken = activeToken;
  announcerLockUntil = Date.now() + 4500;

  if (muted) {
    announcerLockUntil = 0;
    stopCurrentPlaybackOnly();
    resetVoiceDuckingImmediate();
    return;
  }

  getSharedAudioContext();

  void playVoiceWithPriority(
    {
      text,
      speakerName: '아나운서',
      effectProfile: 'announcer',
      fileCandidates: voiceFile ? [voiceFile] : undefined,
      voiceName: ANNOUNCER_VOICE_CONFIG.voiceName,
      style: ANNOUNCER_VOICE_CONFIG.style,
      volume: ANNOUNCER_VOICE_CONFIG.volume,
      isAnnouncer: true,
      fallback: {
        speakerId: 'announcer',
        speakerName: '아나운서',
        gender: ANNOUNCER_VOICE_CONFIG.gender,
        slotIndex: 3,
        lang: ANNOUNCER_VOICE_CONFIG.lang,
        pitch: ANNOUNCER_VOICE_CONFIG.pitch,
        rate: ANNOUNCER_VOICE_CONFIG.rate,
        volume: ANNOUNCER_VOICE_CONFIG.volume,
        preferDeepAnnouncer: true,
      },
      onEnd,
    },
    currentToken
  );
}

export function speakStaffLine(
  text: string,
  muted: boolean,
  onEnd?: () => void,
  options?: { bypassAnnouncerLock?: boolean }
): void {
  if (!options?.bypassAnnouncerLock && Date.now() < announcerLockUntil) {
    return;
  }

  activeToken += 1;
  const currentToken = activeToken;

  if (muted) {
    stopCurrentPlaybackOnly();
    resetVoiceDuckingImmediate();
    return;
  }

  getSharedAudioContext();

  void playVoiceWithPriority(
    {
      text,
      speakerName: '삼성전자 관계자',
      effectProfile: 'staff',
      voiceName: STAFF_VOICE_CONFIG.voiceName,
      style: STAFF_VOICE_CONFIG.style,
      volume: STAFF_VOICE_CONFIG.volume,
      isAnnouncer: false,
      fallback: {
        speakerId: 'staff',
        speakerName: '삼성전자 관계자',
        gender: STAFF_VOICE_CONFIG.gender,
        slotIndex: 4,
        lang: STAFF_VOICE_CONFIG.lang,
        pitch: STAFF_VOICE_CONFIG.pitch,
        rate: STAFF_VOICE_CONFIG.rate,
        volume: STAFF_VOICE_CONFIG.volume,
        preferDeepAnnouncer: false,
      },
      onEnd,
    },
    currentToken
  );
}

/**
 * 선택한 챔피언의 대사 중 로컬 .wav 파일이 없는 대사만 백그라운드에서 순차적으로 Gemini TTS 캐시에 준비합니다.
 */
export function pregenerateChampionVoices(champion: ChampionDefinition): void {
  if (typeof window === 'undefined') return;
  if (pregeneratedChampions.has(champion.id)) return;
  if (Date.now() < pregenCooldownUntil) return;

  if (pregenStartTimer !== null) {
    window.clearTimeout(pregenStartTimer);
    pregenStartTimer = null;
  }

  activePregenRunId += 1;
  const runId = activePregenRunId;
  const resolvedVoice = getChampionVoiceConfig(champion);

  const entries: Array<{ text: string; situation: ChampionVoiceSituation }> = [
    { text: champion.skill.castLine, situation: 'skill' },
    ...champion.approachLines.map((text) => ({
      text,
      situation: 'approach' as const,
    })),
    ...champion.successLines.map((text) => ({
      text,
      situation: 'success' as const,
    })),
    ...champion.failLines.map((text) => ({
      text,
      situation: 'fail' as const,
    })),
  ];

  const seen = new Set<string>();
  const uniqueEntries = entries.filter((item) => {
    const t = item.text.trim();
    if (!t || seen.has(t)) return false;
    seen.add(t);
    return true;
  });

  // Wait briefly so rapid champion browsing or foreground selectLine finishes first
  pregenStartTimer = window.setTimeout(() => {
    pregenStartTimer = null;
    if (runId !== activePregenRunId || Date.now() < pregenCooldownUntil) {
      return;
    }

    void (async () => {
      let completedAll = true;
      for (const item of uniqueEntries) {
        if (runId !== activePregenRunId || Date.now() < pregenCooldownUntil) {
          completedAll = false;
          return;
        }

        const line = item.text.trim();
        const fileCandidates = resolveChampionVoiceFileCandidates(
          champion,
          line,
          item.situation
        );
        const localVoice = await resolveFirstAvailableLocalVoice(fileCandidates);
        if (localVoice) {
          continue;
        }

        if (runId !== activePregenRunId || Date.now() < pregenCooldownUntil) {
          completedAll = false;
          return;
        }

        const key = makeTtsCacheKey(
          resolvedVoice.voiceName,
          resolvedVoice.style,
          line
        );
        if (!audioUrlCache.has(key)) {
          const res = await fetchGeminiTtsAudio(
            line,
            resolvedVoice.voiceName,
            resolvedVoice.style,
            false,
            true
          );
          if (!res.url) {
            completedAll = false;
            return;
          }
          await new Promise<void>((resolve) => window.setTimeout(resolve, 850));
        }
      }

      if (completedAll && runId === activePregenRunId) {
        pregeneratedChampions.add(champion.id);
      }
    })();
  }, 1200);
}
