/**
 * MOBA 스타일 클린룸 게임 아나운서 멘트 및 웅장한 보이스 설정 중앙 데이터
 */

export type AnnouncerEventId =
  | 'welcome'
  | 'particle_spawn'
  | 'first_layer'
  | 'triple_clear'
  | 'quadra_clear'
  | 'penta_clear'
  | 'particle_slain'
  | 'giant_particle_slain'
  | 'multi_clean'
  | 'wafer_contaminated'
  | 'victory';

export type AnnouncerVisualVariant =
  | 'gold'
  | 'cyan'
  | 'emerald'
  | 'crimson';

export type AnnouncerDisplayMode = 'center' | 'top_right' | 'none';

export interface AnnouncerCue {
  id: AnnouncerEventId;
  text: string;
  subtitle: string;
  variant: AnnouncerVisualVariant;
  durationMs: number;
  isGrandCenter: boolean;
  displayMode: AnnouncerDisplayMode;
  voiceFile: string;
}

/**
 * 아나운서 & 삼성전자 관계자 음성 설정
 * - voiceName: Gemini TTS 사전 제작 목소리 (6명의 챔피언과 겹치지 않는 전용 목소리)
 * - style: Gemini TTS 스타일 지시문 (원하는 톤으로 자유롭게 수정 가능)
 * - lang / pitch / rate / volume: 브라우저 음성(SpeechSynthesis) 폴백 파라미터
 */
export const ANNOUNCER_VOICE_CONFIG = {
  voiceName: 'Orus',
  gender: 'male' as const,
  style: '웅장하고 극적인 경기 중계 톤, 낮고 카리스마 넘치는 아나운서 목소리',
  lang: 'ko-KR',
  pitch: 0.45,
  rate: 0.84,
  volume: 1.0,
} as const;

export const STAFF_VOICE_CONFIG = {
  voiceName: 'Iapetus',
  gender: 'male' as const,
  style: '친절하고 신뢰감 있는 직장인 톤, 보통 속도의 따뜻하고 명료한 안내 목소리',
  lang: 'ko-KR',
  pitch: 0.95,
  rate: 1.0,
  volume: 0.92,
} as const;

export const ANNOUNCER_CUES: Record<AnnouncerEventId, AnnouncerCue> = {
  welcome: {
    id: 'welcome',
    text: '클린룸 협곡에 오신 것을 환영합니다.',
    subtitle: 'WELCOME TO THE CLEANROOM RIFT',
    variant: 'gold',
    durationMs: 4400,
    isGrandCenter: true,
    displayMode: 'center',
    voiceFile: '/voices/announcer_welcome.wav',
  },
  particle_spawn: {
    id: 'particle_spawn',
    text: '파티클이 생성되었습니다.',
    subtitle: 'PARTICLE MONSTERS HAVE SPAWNED',
    variant: 'cyan',
    durationMs: 2000,
    isGrandCenter: false,
    displayMode: 'top_right',
    voiceFile: '/voices/announcer_particle_spawn.wav',
  },
  first_layer: {
    id: 'first_layer',
    text: '퍼스트 레이어!',
    subtitle: 'FIRST LAYER COMPLETED',
    variant: 'gold',
    durationMs: 3600,
    isGrandCenter: true,
    displayMode: 'center',
    voiceFile: '/voices/announcer_first_layer.wav',
  },
  triple_clear: {
    id: 'triple_clear',
    text: '트리플 클리어!',
    subtitle: 'TRIPLE CLEAR · 퀴즈 3연속 정답',
    variant: 'gold',
    durationMs: 3600,
    isGrandCenter: false,
    displayMode: 'none',
    voiceFile: '/voices/announcer_triple_clear.wav',
  },
  quadra_clear: {
    id: 'quadra_clear',
    text: '쿼드라 클리어!',
    subtitle: 'QUADRA CLEAR · 퀴즈 4연속 정답',
    variant: 'gold',
    durationMs: 3800,
    isGrandCenter: false,
    displayMode: 'none',
    voiceFile: '/voices/announcer_quadra_clear.wav',
  },
  penta_clear: {
    id: 'penta_clear',
    text: '펜타 클리어!',
    subtitle: 'PENTA CLEAR · 퀴즈 5연속 정답',
    variant: 'gold',
    durationMs: 4200,
    isGrandCenter: false,
    displayMode: 'none',
    voiceFile: '/voices/announcer_penta_clear.wav',
  },
  particle_slain: {
    id: 'particle_slain',
    text: '파티클을 처치했습니다.',
    subtitle: 'PARTICLE HAS BEEN SLAIN',
    variant: 'emerald',
    durationMs: 3300,
    isGrandCenter: false,
    displayMode: 'none',
    voiceFile: '/voices/announcer_particle_slain.wav',
  },
  giant_particle_slain: {
    id: 'giant_particle_slain',
    text: '거대 파티클을 처치했습니다!',
    subtitle: 'GIANT PARTICLE ELIMINATED · BONUS GOLD',
    variant: 'gold',
    durationMs: 4200,
    isGrandCenter: false,
    displayMode: 'none',
    voiceFile: '/voices/announcer_giant_particle_slain.wav',
  },
  multi_clean: {
    id: 'multi_clean',
    text: '멀티 클린!',
    subtitle: 'MULTI CLEAN · 3마리 이상 일괄 정화',
    variant: 'gold',
    durationMs: 3800,
    isGrandCenter: false,
    displayMode: 'none',
    voiceFile: '/voices/announcer_multi_clean.wav',
  },
  wafer_contaminated: {
    id: 'wafer_contaminated',
    text: '웨이퍼가 오염되었습니다.',
    subtitle: 'WAFER CONTAMINATION DETECTED',
    variant: 'crimson',
    durationMs: 2000,
    isGrandCenter: false,
    displayMode: 'top_right',
    voiceFile: '/voices/announcer_wafer_contaminated.wav',
  },
  victory: {
    id: 'victory',
    text: '승리! 칩이 완성되었습니다.',
    subtitle: 'VICTORY · SEMICONDUCTOR CHIP COMPLETE',
    variant: 'gold',
    durationMs: 4800,
    isGrandCenter: true,
    displayMode: 'center',
    voiceFile: '/voices/announcer_victory.wav',
  },
};
