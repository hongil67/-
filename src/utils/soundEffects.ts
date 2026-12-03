import { AnnouncerEventId } from '../data/announcer';
import { ChampionId } from '../data/champions';
import { ParticleMonsterTier } from '../data/gameSystems';

/**
 * Web Audio API 기반 클린룸 안전 경고음, 배경음(덕킹 지원) 및 버튼 효과음
 */

const MASTER_VOLUME_STORAGE_KEY = 'semicon_fab_master_volume';

let audioCtx: AudioContext | null = null;
let masterVolumeGain: GainNode | null = null;
let bgDuckGain: GainNode | null = null;
let duckDepthCount = 0;
let duckSafetyTimer: number | null = null;
let masterVolume = readInitialMasterVolume();

function readInitialMasterVolume(): number {
  if (typeof window === 'undefined') return 0.9;
  try {
    const raw = window.localStorage.getItem(MASTER_VOLUME_STORAGE_KEY);
    if (!raw) return 0.9;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return 0.9;
    return Math.min(1, Math.max(0, parsed));
  } catch {
    return 0.9;
  }
}

export function getMasterVolume(): number {
  return masterVolume;
}

export function setMasterVolume(next: number): void {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(next) ? next : 0.9));
  masterVolume = clamped;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MASTER_VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }
  try {
    if (audioCtx && masterVolumeGain) {
      const now = audioCtx.currentTime;
      masterVolumeGain.gain.cancelScheduledValues(now);
      masterVolumeGain.gain.setTargetAtTime(clamped, now, 0.04);
    }
  } catch {
    // Ignore AudioContext errors
  }
}

// Cleanroom subtle FFU airflow ambient sound nodes
let ambientGain: GainNode | null = null;
let ambientSource: AudioBufferSourceNode | null = null;
let ambientPadOsc: OscillatorNode | null = null;
let ambientActiveRequested = false;
let ambientMuted = false;

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function getBackgroundAudioDestination(): AudioNode | null {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;
  if (!masterVolumeGain || masterVolumeGain.context !== ctx) {
    masterVolumeGain = ctx.createGain();
    masterVolumeGain.gain.setValueAtTime(masterVolume, ctx.currentTime);
    masterVolumeGain.connect(ctx.destination);
  }
  if (!bgDuckGain || bgDuckGain.context !== ctx) {
    bgDuckGain = ctx.createGain();
    bgDuckGain.gain.setValueAtTime(1.0, ctx.currentTime);
    bgDuckGain.connect(masterVolumeGain);
  }
  return bgDuckGain;
}

/**
 * 대사가 재생되는 동안 배경음 및 효과음 버스를 부드럽게 낮춥니다(Ducking).
 */
export function setVoiceDucking(active: boolean): void {
  try {
    const ctx = getSharedAudioContext();
    const bus = getBackgroundAudioDestination() as GainNode | null;
    if (!ctx || !bus) return;

    if (active) {
      duckDepthCount += 1;
      if (duckSafetyTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(duckSafetyTimer);
      }
      if (typeof window !== 'undefined') {
        duckSafetyTimer = window.setTimeout(() => {
          duckSafetyTimer = null;
          duckDepthCount = 0;
          try {
            const now = ctx.currentTime;
            bus.gain.cancelScheduledValues(now);
            bus.gain.setTargetAtTime(1.0, now, 0.14);
          } catch {
            // Ignore cleanup errors
          }
        }, 12000);
      }
    } else {
      duckDepthCount = Math.max(0, duckDepthCount - 1);
      if (duckDepthCount === 0 && duckSafetyTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(duckSafetyTimer);
        duckSafetyTimer = null;
      }
    }

    const now = ctx.currentTime;
    const target = duckDepthCount > 0 ? 0.2 : 1.0;
    const timeConstant = duckDepthCount > 0 ? 0.05 : 0.16;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(target, now, timeConstant);
  } catch {
    // Ignore audio context restrictions
  }
}

export function resetVoiceDuckingImmediate(): void {
  duckDepthCount = 0;
  if (duckSafetyTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(duckSafetyTimer);
    duckSafetyTimer = null;
  }
  try {
    if (!audioCtx || !bgDuckGain) return;
    const now = audioCtx.currentTime;
    bgDuckGain.gain.cancelScheduledValues(now);
    bgDuckGain.gain.setTargetAtTime(1.0, now, 0.12);
  } catch {
    // Ignore
  }
}

function stopAmbientNodes(): void {
  if (ambientSource) {
    try {
      ambientSource.stop();
      ambientSource.disconnect();
    } catch {
      // Ignore stop errors
    }
    ambientSource = null;
  }
  if (ambientPadOsc) {
    try {
      ambientPadOsc.stop();
      ambientPadOsc.disconnect();
    } catch {
      // Ignore stop errors
    }
    ambientPadOsc = null;
  }
  if (ambientGain) {
    try {
      ambientGain.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    ambientGain = null;
  }
}

function syncAmbientState(): void {
  const shouldPlay = ambientActiveRequested && !ambientMuted;
  if (!shouldPlay) {
    if (ambientGain && audioCtx) {
      try {
        const now = audioCtx.currentTime;
        ambientGain.gain.cancelScheduledValues(now);
        ambientGain.gain.setTargetAtTime(0.0001, now, 0.15);
      } catch {
        // Ignore
      }
    }
    return;
  }

  try {
    const ctx = getSharedAudioContext();
    const bus = getBackgroundAudioDestination();
    if (!ctx || !bus) return;

    if (!ambientGain || !ambientSource) {
      stopAmbientNodes();

      // Gentle pink-tinted cleanroom FFU airflow noise buffer (2 seconds loop)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2) * 0.35;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, ctx.currentTime);
      filter.Q.setValueAtTime(0.6, ctx.currentTime);

      const padOsc = ctx.createOscillator();
      padOsc.type = 'sine';
      padOsc.frequency.setValueAtTime(98, ctx.currentTime);
      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.014, ctx.currentTime);

      const masterAmb = ctx.createGain();
      masterAmb.gain.setValueAtTime(0.0001, ctx.currentTime);

      source.connect(filter);
      filter.connect(masterAmb);
      padOsc.connect(padGain);
      padGain.connect(masterAmb);
      masterAmb.connect(bus);

      source.start(ctx.currentTime);
      padOsc.start(ctx.currentTime);

      ambientSource = source;
      ambientPadOsc = padOsc;
      ambientGain = masterAmb;
    }

    const now = ctx.currentTime;
    ambientGain.gain.cancelScheduledValues(now);
    ambientGain.gain.setTargetAtTime(0.042, now, 0.35);
  } catch {
    // Ignore autoplay restrictions until next user gesture
  }
}

export function setCleanroomAmbientActive(active: boolean, muted: boolean): void {
  ambientActiveRequested = active;
  ambientMuted = muted;
  syncAmbientState();
}

export function playWarningBeep(): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(660, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.31);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playEStopThud(): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.16);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playReleaseClick(): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.setValueAtTime(780, now + 0.06);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.16);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playChampionSelectClick(): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(1020, now + 0.07);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playChampionLockInSound(): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(175, now);
    sub.frequency.exponentialRampToValueAtTime(54, now + 0.34);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.42);

    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.52);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export function playPurifyChime(): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const notes = [660, 880, 1320];
    notes.forEach((freq, i) => {
      const t = now + i * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export function playAnnouncerCueSound(eventId: AnnouncerEventId): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;

    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType,
      peakGain: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + startOffset;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    };

    switch (eventId) {
      case 'welcome': {
        playTone(110, 0, 0.9, 'sawtooth', 0.06);
        playTone(164.81, 0.02, 0.9, 'triangle', 0.11);
        [293.66, 440, 587.33, 880].forEach((f, idx) => {
          playTone(f, 0.08 + idx * 0.07, 0.65, 'triangle', 0.1);
        });
        break;
      }
      case 'particle_spawn': {
        playTone(146.83, 0, 0.45, 'triangle', 0.12);
        playTone(523.25, 0.06, 0.3, 'sine', 0.09);
        playTone(783.99, 0.14, 0.42, 'sine', 0.09);
        break;
      }
      case 'first_layer':
      case 'triple_clear': {
        playTone(130.81, 0, 0.55, 'triangle', 0.12);
        [523.25, 659.25, 783.99].forEach((f, idx) => {
          playTone(f, 0.04 + idx * 0.06, 0.48, 'triangle', 0.1);
        });
        break;
      }
      case 'quadra_clear': {
        playTone(146.83, 0, 0.65, 'triangle', 0.13);
        [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
          playTone(f, 0.04 + idx * 0.055, 0.52, 'triangle', 0.1);
        });
        break;
      }
      case 'penta_clear': {
        playTone(164.81, 0, 0.85, 'triangle', 0.14);
        [659.25, 830.61, 987.77, 1318.51, 1661.22].forEach((f, idx) => {
          playTone(f, 0.03 + idx * 0.055, 0.65, 'triangle', 0.11);
        });
        break;
      }
      case 'particle_slain': {
        playTone(196, 0, 0.25, 'triangle', 0.13);
        playTone(783.99, 0.05, 0.25, 'sine', 0.1);
        playTone(1046.5, 0.12, 0.35, 'sine', 0.11);
        break;
      }
      case 'giant_particle_slain': {
        playTone(146.83, 0, 0.72, 'triangle', 0.16);
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
          playTone(f, 0.04 + idx * 0.055, 0.56, 'triangle', 0.12);
        });
        break;
      }
      case 'multi_clean': {
        playTone(146.83, 0, 0.72, 'triangle', 0.14);
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, idx) => {
          playTone(f, 0.03 + idx * 0.05, 0.58, 'triangle', 0.11);
        });
        break;
      }
      case 'wafer_contaminated': {
        playTone(155.56, 0, 0.45, 'sawtooth', 0.07);
        playTone(116.54, 0.12, 0.55, 'sawtooth', 0.07);
        playTone(311.13, 0.05, 0.38, 'square', 0.04);
        break;
      }
      case 'victory': {
        playTone(130.81, 0, 1.15, 'triangle', 0.14);
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
          playTone(f, 0.06 + idx * 0.08, 0.9, 'triangle', 0.11);
        });
        break;
      }
    }
  } catch {
    // Ignore audio context restrictions
  }
}

export function playChampionSkillSound(championId: ChampionId): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    const sweep = (
      fromFreq: number,
      toFreq: number,
      startOffset: number,
      dur: number,
      type: OscillatorType,
      peak: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + startOffset;
      osc.type = type;
      osc.frequency.setValueAtTime(fromFreq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), t + dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    switch (championId) {
      case 'lumen': {
        sweep(1450, 520, 0, 0.34, 'sawtooth', 0.07);
        sweep(1880, 2400, 0.06, 0.28, 'sine', 0.08);
        break;
      }
      case 'argon': {
        sweep(320, 960, 0, 0.09, 'sine', 0.08);
        sweep(1320, 210, 0.07, 0.24, 'sawtooth', 0.09);
        break;
      }
      case 'sputty': {
        [987.77, 1174.66, 1318.51, 1567.98].forEach((f, idx) => {
          sweep(f, f * 1.12, idx * 0.05, 0.22, 'sine', 0.08);
        });
        sweep(260, 420, 0.04, 0.36, 'triangle', 0.07);
        break;
      }
      case 'ground': {
        sweep(180, 44, 0, 0.36, 'triangle', 0.22);
        sweep(780, 140, 0.04, 0.28, 'sawtooth', 0.08);
        sweep(520, 95, 0.12, 0.24, 'square', 0.04);
        break;
      }
      case 'dopan': {
        sweep(420, 1180, 0, 0.16, 'triangle', 0.1);
        sweep(880, 1320, 0.12, 0.14, 'sine', 0.09);
        sweep(1046, 1568, 0.22, 0.15, 'sine', 0.09);
        break;
      }
      case 'hepa': {
        sweep(240, 920, 0, 0.45, 'triangle', 0.11);
        sweep(480, 1440, 0.1, 0.42, 'sine', 0.08);
        break;
      }
    }
  } catch {
    // Ignore audio context restrictions
  }
}

export function playChampionBasicAttackSound(
  championId: ChampionId,
  comboStep = 0
): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    const sweep = (
      fromFreq: number,
      toFreq: number,
      startOffset: number,
      dur: number,
      type: OscillatorType,
      peak: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + startOffset;
      osc.type = type;
      osc.frequency.setValueAtTime(fromFreq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), t + dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    const noiseBurst = (
      dur: number,
      startOffset: number,
      centerFreq: number,
      toFreq: number,
      qVal: number,
      peak: number
    ) => {
      const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const env = Math.sin((i / sampleCount) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const t = now + startOffset;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq, t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, toFreq), t + dur);
      filter.Q.value = qVal;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(t);
    };

    switch (championId) {
      case 'lumen': {
        // Bowstring twang + bright light arrow zing
        sweep(320, 1580, 0, 0.14, 'triangle', 0.11);
        sweep(1980, 920, 0.04, 0.19, 'sine', 0.08);
        noiseBurst(0.11, 0.01, 2200, 3400, 2.2, 0.07);
        break;
      }
      case 'argon': {
        if (comboStep % 3 === 2) {
          // Stronger 3rd hit X-slash dual plasma cut
          sweep(1480, 240, 0, 0.22, 'sawtooth', 0.1);
          sweep(1040, 170, 0.03, 0.24, 'triangle', 0.12);
          noiseBurst(0.16, 0, 2400, 900, 1.4, 0.12);
        } else if (comboStep % 3 === 1) {
          // Left-hand diagonal slash
          sweep(1120, 310, 0, 0.15, 'sawtooth', 0.08);
          sweep(540, 220, 0.02, 0.13, 'triangle', 0.08);
          noiseBurst(0.12, 0, 1900, 820, 1.5, 0.08);
        } else {
          // Right-hand diagonal slash
          sweep(1260, 340, 0, 0.15, 'sawtooth', 0.08);
          sweep(620, 240, 0.02, 0.13, 'triangle', 0.08);
          noiseBurst(0.12, 0, 2100, 900, 1.5, 0.08);
        }
        break;
      }
      case 'sputty': {
        // Atom boomerang out & ping-back chime
        sweep(680, 1360, 0, 0.14, 'sine', 0.1);
        sweep(1320, 860, 0.16, 0.18, 'sine', 0.08);
        sweep(1760, 2240, 0.04, 0.1, 'triangle', 0.045);
        break;
      }
      case 'ground': {
        // Heavy copper shield bash thud + metallic ring + electric spark
        sweep(175, 46, 0, 0.26, 'triangle', 0.24);
        sweep(360, 110, 0, 0.2, 'sawtooth', 0.09);
        sweep(1140, 420, 0.02, 0.15, 'square', 0.04);
        noiseBurst(0.14, 0.01, 1400, 380, 1.1, 0.11);
        break;
      }
      case 'dopan': {
        // High-voltage zigzag electric orb zap
        sweep(580, 1520, 0, 0.1, 'sawtooth', 0.07);
        sweep(1420, 460, 0.08, 0.14, 'square', 0.055);
        sweep(960, 1880, 0.14, 0.09, 'sawtooth', 0.045);
        break;
      }
      case 'hepa': {
        // Crisp mid-range gust whoosh + clean airflow shimmer
        noiseBurst(0.24, 0, 720, 1780, 1.5, 0.22);
        sweep(360, 780, 0.01, 0.19, 'sine', 0.07);
        break;
      }
    }
  } catch {
    // Ignore audio context restrictions
  }
}

/**
 * 몬스터 피격 시 귀여운 '삐익!' 효과음 (Web Audio 합성)
 */
export function playMonsterHitSqueak(tier: ParticleMonsterTier = 'normal'): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    const base = tier === 'giant' ? 680 : tier === 'normal' ? 980 : 1220;
    const peak = tier === 'giant' ? 1120 : tier === 'normal' ? 1680 : 1960;
    const end = tier === 'giant' ? 540 : tier === 'normal' ? 840 : 1040;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(peak, now + 0.036);
    osc.frequency.exponentialRampToValueAtTime(end, now + 0.13);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.155);

    // Cute soft triangle harmonic chirp
    const harm = ctx.createOscillator();
    const hGain = ctx.createGain();
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(peak * 1.15, now + 0.01);
    harm.frequency.exponentialRampToValueAtTime(end * 1.1, now + 0.1);
    hGain.gain.setValueAtTime(0.001, now + 0.01);
    hGain.gain.linearRampToValueAtTime(0.055, now + 0.025);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    harm.connect(hGain);
    hGain.connect(dest);
    harm.start(now + 0.01);
    harm.stop(now + 0.12);
  } catch {
    // Ignore audio context restrictions
  }
}

/**
 * 몬스터 처치 시 '퐁!' 하고 먼지 구름으로 터지는 효과음 (Web Audio 합성)
 */
export function playMonsterKillPop(tier: ParticleMonsterTier = 'normal'): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    const isGiant = tier === 'giant';
    const startFreq = isGiant ? 210 : tier === 'normal' ? 320 : 400;
    const endFreq = isGiant ? 760 : tier === 'normal' ? 980 : 1180;
    const dur = isGiant ? 0.14 : 0.095;

    // Bubbly '퐁!' pitch-up pop
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(startFreq, now);
    popOsc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    popGain.gain.setValueAtTime(0.001, now);
    popGain.gain.linearRampToValueAtTime(isGiant ? 0.24 : 0.18, now + 0.012);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.03);

    popOsc.connect(popGain);
    popGain.connect(dest);
    popOsc.start(now);
    popOsc.stop(now + dur + 0.04);

    // Soft dust cloud puff noise
    const puffDur = isGiant ? 0.22 : 0.14;
    const sampleCount = Math.floor(ctx.sampleRate * puffDur);
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isGiant ? 950 : 1350, now);
    const puffGain = ctx.createGain();
    puffGain.gain.setValueAtTime(isGiant ? 0.18 : 0.11, now);
    puffGain.gain.exponentialRampToValueAtTime(0.001, now + puffDur);
    src.connect(filter);
    filter.connect(puffGain);
    puffGain.connect(dest);
    src.start(now);

    if (isGiant) {
      // Extra celebratory chord sparkle when defeating a Giant Particle
      [587.33, 880, 1174.66].forEach((freq, i) => {
        const t = now + 0.06 + i * 0.055;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  } catch {
    // Ignore audio context restrictions
  }
}

/**
 * 골드 동전 흡수 효과음
 */
export function playCoinPickupSound(isBig = false): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    const notes = isBig ? [987.77, 1318.51, 1567.98, 1975.53] : [987.77, 1318.51];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

/**
 * 연속 처치 콤보(2콤보+) 상승 효과음
 */
export function playComboMilestoneSound(comboCount: number): void {
  try {
    const ctx = getSharedAudioContext();
    const dest = getBackgroundAudioDestination();
    if (!ctx || !dest || comboCount < 2) return;
    const now = ctx.currentTime;

    const semitones = Math.min(12, comboCount - 2);
    const freq = 523.25 * Math.pow(2, semitones / 12);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.22);
  } catch {
    // Ignore audio context restrictions
  }
}
