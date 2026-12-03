import { ChampionId } from '../data/champions';
import { getSharedAudioContext, setVoiceDucking } from './soundEffects';

export type VoiceEffectProfile = ChampionId | 'announcer' | 'staff';

export interface ActiveVoicePlayback {
  stop: () => void;
}

const irCache = new WeakMap<
  AudioContext,
  {
    argonShort?: AudioBuffer;
    hepaWide?: AudioBuffer;
    stadium?: AudioBuffer;
    windNoise?: AudioBuffer;
  }
>();

function getOrCreateContextBuffers(ctx: AudioContext) {
  let entry = irCache.get(ctx);
  if (!entry) {
    entry = {};
    irCache.set(ctx, entry);
  }
  return entry;
}

function buildImpulseResponse(
  ctx: AudioContext,
  durationSec: number,
  decayPower: number,
  dampingCutoffHz?: number
): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    const alpha = dampingCutoffHz
      ? Math.min(1, (2 * Math.PI * dampingCutoffHz) / ctx.sampleRate)
      : 1;
    for (let i = 0; i < length; i += 1) {
      const progress = i / length;
      const env = Math.pow(1 - progress, decayPower);
      const raw = (Math.random() * 2 - 1) * env;
      lp = lp + alpha * (raw - lp);
      data[i] = lp;
    }
  }
  return buffer;
}

function buildWindNoiseBuffer(ctx: AudioContext, durationSec = 3.0): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.032;
    b1 = 0.985 * b1 + white * 0.035;
    b2 = 0.95 * b2 + white * 0.045;
    data[i] = (b0 + b1 + b2) * 0.4;
  }
  return buffer;
}

/**
 * 모든 음성 클립(로컬 .wav 파일 및 Gemini TTS)의 체감 음량을 균일하게 맞춥니다.
 */
export function computeVoiceNormalizationGain(
  buffer: AudioBuffer,
  targetRms = 0.165
): number {
  const numChannels = buffer.numberOfChannels;
  if (numChannels === 0 || buffer.length === 0) return 1.0;

  let sumSq = 0;
  let activeSamples = 0;
  let peak = 0;

  for (let ch = 0; ch < numChannels; ch += 1) {
    const data = buffer.getChannelData(ch);
    // Stride by 2 for fast calculation on long WAV files without losing accuracy
    for (let i = 0; i < data.length; i += 2) {
      const sample = data[i];
      const abs = Math.abs(sample);
      if (abs > peak) peak = abs;
      if (abs > 0.004) {
        sumSq += sample * sample;
        activeSamples += 1;
      }
    }
  }

  if (activeSamples === 0 || peak < 0.001) return 1.0;

  const activeRms = Math.sqrt(sumSq / activeSamples);
  const desiredGain = targetRms / Math.max(0.018, activeRms);
  const peakSafeMax = 0.92 / peak;
  return Math.max(0.35, Math.min(desiredGain, peakSafeMax, 2.8));
}

export function playAudioBufferWithEffects(
  buffer: AudioBuffer,
  profile: VoiceEffectProfile,
  baseVolume: number,
  onEnded: () => void
): ActiveVoicePlayback | null {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime;
  const buffers = getOrCreateContextBuffers(ctx);

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const normGain = ctx.createGain();
  const normMultiplier = computeVoiceNormalizationGain(buffer);
  normGain.gain.setValueAtTime(normMultiplier * baseVolume, now);

  // Gentle leveling compressor so voices never clip or wildly fluctuate
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-16, now);
  compressor.knee.setValueAtTime(14, now);
  compressor.ratio.setValueAtTime(3.2, now);
  compressor.attack.setValueAtTime(0.004, now);
  compressor.release.setValueAtTime(0.16, now);

  const outputMaster = ctx.createGain();
  outputMaster.gain.setValueAtTime(1.0, now);
  outputMaster.connect(ctx.destination);

  source.connect(normGain);
  normGain.connect(compressor);

  const extraStoppables: Array<{ stop: () => void }> = [];
  const cleanupNodes: AudioNode[] = [source, normGain, compressor, outputMaster];

  switch (profile) {
    case 'argon': {
      // 살짝 낮아지는 필터(다크 로우패스 + 저역 보강) + 짧은 잔향
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.setValueAtTime(175, now);
      lowShelf.gain.setValueAtTime(2.6, now);

      const lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.setValueAtTime(2650, now);
      lowPass.Q.setValueAtTime(0.75, now);

      if (!buffers.argonShort) {
        buffers.argonShort = buildImpulseResponse(ctx, 0.42, 2.8, 3200);
      }
      const convolver = ctx.createConvolver();
      convolver.buffer = buffers.argonShort;

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.88, now);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.25, now);

      compressor.connect(lowShelf);
      lowShelf.connect(lowPass);
      lowPass.connect(dryGain);
      lowPass.connect(convolver);
      convolver.connect(wetGain);

      dryGain.connect(outputMaster);
      wetGain.connect(outputMaster);

      cleanupNodes.push(lowShelf, lowPass, convolver, dryGain, wetGain);
      break;
    }

    case 'dopan': {
      // 아주 약한 기계음(링 모듈레이션) 효과 — 명료도를 유지하는 병렬 믹스
      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.88, now);

      const ringCarrier = ctx.createOscillator();
      ringCarrier.type = 'sine';
      ringCarrier.frequency.setValueAtTime(58, now);

      const ringDepth = ctx.createGain();
      ringDepth.gain.setValueAtTime(0.85, now);

      const ringMul = ctx.createGain();
      ringMul.gain.setValueAtTime(0, now);

      const ringHp = ctx.createBiquadFilter();
      ringHp.type = 'highpass';
      ringHp.frequency.setValueAtTime(280, now);

      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.16, now);

      ringCarrier.connect(ringDepth);
      ringDepth.connect(ringMul.gain);

      compressor.connect(dryGain);
      dryGain.connect(outputMaster);

      compressor.connect(ringMul);
      ringMul.connect(ringHp);
      ringHp.connect(wetGain);
      wetGain.connect(outputMaster);

      ringCarrier.start(now);
      extraStoppables.push({
        stop: () => {
          try {
            ringCarrier.stop();
          } catch {
            // Ignore
          }
        },
      });
      cleanupNodes.push(dryGain, ringCarrier, ringDepth, ringMul, ringHp, wetGain);
      break;
    }

    case 'hepa': {
      // 넓은 공간 잔향 + 부드러운 바람 소리
      if (!buffers.hepaWide) {
        buffers.hepaWide = buildImpulseResponse(ctx, 1.55, 2.2, 4600);
      }
      if (!buffers.windNoise) {
        buffers.windNoise = buildWindNoiseBuffer(ctx, 3.0);
      }

      const convolver = ctx.createConvolver();
      convolver.buffer = buffers.hepaWide;

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.84, now);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.35, now);

      compressor.connect(dryGain);
      compressor.connect(convolver);
      convolver.connect(wetGain);
      dryGain.connect(outputMaster);
      wetGain.connect(outputMaster);

      // Soft airy laminar wind bed accompanying the voice
      const windSource = ctx.createBufferSource();
      windSource.buffer = buffers.windNoise;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.Q.setValueAtTime(1.8, now);
      windFilter.frequency.setValueAtTime(420, now);
      windFilter.frequency.linearRampToValueAtTime(
        860,
        now + Math.max(0.5, buffer.duration)
      );

      const windGain = ctx.createGain();
      const dur = Math.max(0.5, buffer.duration);
      windGain.gain.setValueAtTime(0.0001, now);
      windGain.gain.linearRampToValueAtTime(0.036 * baseVolume, now + 0.24);
      windGain.gain.setValueAtTime(
        0.032 * baseVolume,
        now + Math.max(0.28, dur - 0.35)
      );
      windGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.25);

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(outputMaster);
      windSource.start(now);

      extraStoppables.push({
        stop: () => {
          try {
            windSource.stop();
          } catch {
            // Ignore
          }
        },
      });
      cleanupNodes.push(
        convolver,
        dryGain,
        wetGain,
        windSource,
        windFilter,
        windGain
      );
      break;
    }

    case 'announcer': {
      // 경기장처럼 울리는 에코 (딜레이 에코 + 스타디움 잔향)
      if (!buffers.stadium) {
        buffers.stadium = buildImpulseResponse(ctx, 1.35, 2.35, 3800);
      }
      const convolver = ctx.createConvolver();
      convolver.buffer = buffers.stadium;

      const delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.setValueAtTime(0.18, now);

      const echoFeedback = ctx.createGain();
      echoFeedback.gain.setValueAtTime(0.24, now);

      const echoTone = ctx.createBiquadFilter();
      echoTone.type = 'lowpass';
      echoTone.frequency.setValueAtTime(2300, now);

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.9, now);
      const echoWet = ctx.createGain();
      echoWet.gain.setValueAtTime(0.24, now);
      const reverbWet = ctx.createGain();
      reverbWet.gain.setValueAtTime(0.25, now);

      compressor.connect(dryGain);
      dryGain.connect(outputMaster);

      compressor.connect(delayNode);
      delayNode.connect(echoTone);
      echoTone.connect(echoWet);
      echoWet.connect(outputMaster);
      echoTone.connect(echoFeedback);
      echoFeedback.connect(delayNode);

      compressor.connect(convolver);
      convolver.connect(reverbWet);
      reverbWet.connect(outputMaster);

      cleanupNodes.push(
        convolver,
        delayNode,
        echoFeedback,
        echoTone,
        dryGain,
        echoWet,
        reverbWet
      );
      break;
    }

    default: {
      // 루멘, 스퍼티, 그라운드, 삼성전자 관계자: 효과 없이 깨끗하게
      compressor.connect(outputMaster);
      break;
    }
  }

  let finished = false;
  let tailTimer: number | null = null;

  const releaseNodes = () => {
    extraStoppables.forEach((s) => s.stop());
    cleanupNodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    });
  };

  setVoiceDucking(true);

  source.onended = () => {
    if (finished) return;
    finished = true;
    setVoiceDucking(false);
    // Allow natural reverb/echo tail to finish cleanly before disconnecting DSP nodes
    const tailMs =
      profile === 'hepa' || profile === 'announcer'
        ? 950
        : profile === 'argon'
          ? 420
          : 80;
    tailTimer = window.setTimeout(() => {
      tailTimer = null;
      releaseNodes();
    }, tailMs);
    onEnded();
  };

  source.start(now);

  return {
    stop: () => {
      if (tailTimer !== null) {
        window.clearTimeout(tailTimer);
        tailTimer = null;
      }
      if (!finished) {
        finished = true;
        setVoiceDucking(false);
      }
      try {
        source.onended = null;
        source.stop();
      } catch {
        // Ignore stop errors
      }
      releaseNodes();
    },
  };
}
