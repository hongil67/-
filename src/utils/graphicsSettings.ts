export type GraphicsQuality = 'low' | 'medium' | 'high';

const STORAGE_KEY = 'semicon_fab_graphics_quality';

export interface GraphicsQualityConfig {
  id: GraphicsQuality;
  labelKo: string;
  descKo: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  enablePostProcessing: boolean;
  enableAO: boolean;
  aoScale: number;
  aoSamples: number;
  aoBlendIntensity: number;
  enableBloom: boolean;
  bloomStrength: number;
  enableFXAA: boolean;
  msaaSamples: number;
  envMapIntensity: number;
}

export const GRAPHICS_QUALITY_PRESETS: Record<GraphicsQuality, GraphicsQualityConfig> = {
  low: {
    id: 'low',
    labelKo: '낮음',
    descKo: '모바일 및 저사양 기기에 최적화된 가벼운 렌더링',
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    enablePostProcessing: false,
    enableAO: false,
    aoScale: 0.5,
    aoSamples: 6,
    aoBlendIntensity: 0.3,
    enableBloom: false,
    bloomStrength: 0,
    enableFXAA: false,
    msaaSamples: 0,
    envMapIntensity: 0.78,
  },
  medium: {
    id: 'medium',
    labelKo: '보통',
    descKo: '부드러운 그림자와 은은한 앰비언트 오클루전 · 선택적 블룸',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    enablePostProcessing: true,
    enableAO: true,
    aoScale: 0.5,
    aoSamples: 8,
    aoBlendIntensity: 0.38,
    enableBloom: true,
    bloomStrength: 0.22,
    enableFXAA: true,
    msaaSamples: 0,
    envMapIntensity: 1.0,
  },
  high: {
    id: 'high',
    labelKo: '높음',
    descKo: '고해상도 · 정밀 앰비언트 오클루전 · 부드러운 그림자 · 안티에일리어싱',
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    enablePostProcessing: true,
    enableAO: true,
    aoScale: 1.0,
    aoSamples: 14,
    aoBlendIntensity: 0.46,
    enableBloom: true,
    bloomStrength: 0.28,
    enableFXAA: true,
    msaaSamples: 4,
    envMapIntensity: 1.15,
  },
};

export function detectIsMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const uaMobile =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
      navigator.userAgent
    );
  const coarsePointer =
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) &&
    window.innerWidth <= 1024;
  return uaMobile || coarsePointer;
}

export function detectDefaultGraphicsQuality(isSoftwareGl = false): GraphicsQuality {
  if (isSoftwareGl || detectIsMobileDevice()) {
    return 'low';
  }
  return 'high';
}

export function readSavedGraphicsQuality(isSoftwareGl = false): GraphicsQuality {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'low' || raw === 'medium' || raw === 'high') {
      return isSoftwareGl && raw !== 'low' ? 'low' : raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return detectDefaultGraphicsQuality(isSoftwareGl);
}

export function saveGraphicsQuality(quality: GraphicsQuality): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, quality);
  } catch {
    // Ignore storage write errors
  }
}

export function getGraphicsQualityConfig(
  quality: GraphicsQuality,
  isSoftwareGl = false
): GraphicsQualityConfig {
  if (isSoftwareGl) {
    return GRAPHICS_QUALITY_PRESETS.low;
  }
  return GRAPHICS_QUALITY_PRESETS[quality] ?? GRAPHICS_QUALITY_PRESETS.high;
}
