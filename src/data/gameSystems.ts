import { MAP_BOUNDS } from './processSteps';

export type ParticleMonsterTier = 'small' | 'normal' | 'giant';

export interface ParticleMonster {
  id: string;
  tier: ParticleMonsterTier;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  phase: number;
  goldReward: number;
  fromRuleBreak?: boolean;
}

export const GOLD_REWARDS = {
  quizCorrect: 30,
  quizStreakBonus: 20,
  stageSuccess: 70,
  gowningFull: 40,
  airShower: 50,
  monsterSlain: 25,
  monsterSlainNormal: 50,
  monsterSlainGiant: 180,
} as const;

export const SHOP_PRICES = {
  hint: 50,
  timeBoost: 60,
  suitColor: 40,
} as const;

export interface SuitColorPreset {
  id: string;
  labelKo: string;
  baseColor: string;
  stripeColor: string;
  accentColor: string;
  price: number;
}

export const SUIT_COLOR_PRESETS: SuitColorPreset[] = [
  {
    id: 'default',
    labelKo: '챔피언 기본',
    baseColor: '#F8FAFC',
    stripeColor: '#60A5FA',
    accentColor: '#38BDF8',
    price: 0,
  },
  {
    id: 'sky',
    labelKo: '스카이 블루',
    baseColor: '#E0F2FE',
    stripeColor: '#0284C7',
    accentColor: '#38BDF8',
    price: SHOP_PRICES.suitColor,
  },
  {
    id: 'mint',
    labelKo: '민트 그린',
    baseColor: '#D1FAE5',
    stripeColor: '#059669',
    accentColor: '#34D399',
    price: SHOP_PRICES.suitColor,
  },
  {
    id: 'rose',
    labelKo: '로즈 핑크',
    baseColor: '#FFE4E6',
    stripeColor: '#E11D48',
    accentColor: '#FB7185',
    price: SHOP_PRICES.suitColor,
  },
  {
    id: 'gold',
    labelKo: '골드 앰버',
    baseColor: '#FEF3C7',
    stripeColor: '#D97706',
    accentColor: '#FBBF24',
    price: SHOP_PRICES.suitColor,
  },
  {
    id: 'navy',
    labelKo: '다크 네이비',
    baseColor: '#1E293B',
    stripeColor: '#38BDF8',
    accentColor: '#F59E0B',
    price: SHOP_PRICES.suitColor,
  },
];

export function getSuitColorPreset(id?: string | null): SuitColorPreset | null {
  if (!id || id === 'default') return null;
  return SUIT_COLOR_PRESETS.find((c) => c.id === id) ?? null;
}

export function createRandomParticleMonster(
  id: string,
  avoidX: number,
  avoidZ: number,
  options?: {
    fromRuleBreak?: boolean;
    tier?: ParticleMonsterTier;
    allowGiant?: boolean;
  }
): ParticleMonster {
  const { minX, maxX, minZ, maxZ } = MAP_BOUNDS.squareLab;
  const pad = 1.4;
  let rx = 0;
  let rz = -12.3;

  for (let attempt = 0; attempt < 18; attempt++) {
    const candidateX = minX + pad + Math.random() * (maxX - minX - pad * 2);
    const candidateZ = minZ + pad + Math.random() * (maxZ - minZ - pad * 2);
    const dist = Math.hypot(candidateX - avoidX, candidateZ - avoidZ);
    rx = candidateX;
    rz = candidateZ;
    if (dist >= 3.6 && dist <= 11.5) {
      break;
    }
  }

  const fromRuleBreak = Boolean(options?.fromRuleBreak);
  let tier: ParticleMonsterTier;
  if (options?.tier) {
    tier = options.tier;
  } else if (fromRuleBreak) {
    tier = 'normal';
  } else {
    const allowGiant = options?.allowGiant !== false;
    const roll = Math.random();
    if (allowGiant && roll < 0.2) {
      tier = 'giant';
    } else if (roll < 0.62) {
      tier = 'normal';
    } else {
      tier = 'small';
    }
  }

  const hp = tier === 'giant' ? 10 : tier === 'normal' ? 3 : 1;
  const speed =
    tier === 'giant'
      ? 0.34 + Math.random() * 0.08
      : tier === 'normal'
        ? (fromRuleBreak ? 0.62 : 0.45) + Math.random() * 0.12
        : 0.56 + Math.random() * 0.14;
  const goldReward =
    tier === 'giant'
      ? GOLD_REWARDS.monsterSlainGiant
      : tier === 'normal'
        ? GOLD_REWARDS.monsterSlainNormal
        : GOLD_REWARDS.monsterSlain;

  return {
    id,
    tier,
    x: rx,
    z: rz,
    hp,
    maxHp: hp,
    speed,
    phase: Math.random() * Math.PI * 2,
    goldReward,
    fromRuleBreak,
  };
}

export type EndingTierId =
  | 'wafer'
  | 'die'
  | 'transistor'
  | 'chip'
  | 'master_engineer';

export interface EndingTierDefinition {
  id: EndingTierId;
  order: number;
  nameKo: string;
  nameEn: string;
  minScore: number;
  color: string;
  bgColor: string;
  borderColor: string;
  descriptionKo: string;
}

export const ENDING_TIERS: EndingTierDefinition[] = [
  {
    id: 'wafer',
    order: 1,
    nameKo: '웨이퍼',
    nameEn: 'Wafer',
    minScore: 0,
    color: '#475569',
    bgColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    descriptionKo: '반도체 여정의 출발점! 수율과 클린룸 수칙을 다듬어 다음 티어에 도전해 보세요.',
  },
  {
    id: 'die',
    order: 2,
    nameKo: '다이',
    nameEn: 'Die',
    minScore: 45,
    color: '#0369A1',
    bgColor: '#E0F2FE',
    borderColor: '#7DD3FC',
    descriptionKo: '기초 공정을 완주한 유망주! 파티클 방어와 퀴즈 정확도를 높이면 금방 성장할 거예요.',
  },
  {
    id: 'transistor',
    order: 3,
    nameKo: '트랜지스터',
    nameEn: 'Transistor',
    minScore: 60,
    color: '#047857',
    bgColor: '#D1FAE5',
    borderColor: '#6EE7B7',
    descriptionKo: '안정적인 공정 제어 능력! 핵심 반도체 소자를 만들어내는 실력을 갖추었습니다.',
  },
  {
    id: 'chip',
    order: 4,
    nameKo: '칩',
    nameEn: 'Chip',
    minScore: 75,
    color: '#6D28D9',
    bgColor: '#EDE9FE',
    borderColor: '#C4B5FD',
    descriptionKo: '고수율 완제품 달성! 팹 전반의 원리와 청정 관리 능력을 훌륭히 소화했습니다.',
  },
  {
    id: 'master_engineer',
    order: 5,
    nameKo: '마스터 엔지니어',
    nameEn: 'Master Engineer',
    minScore: 90,
    color: '#B45309',
    bgColor: '#FEF3C7',
    borderColor: '#F59E0B',
    descriptionKo: '최정상 클린룸 수호자! 완벽에 가까운 수율, 지식, 스피드를 모두 증명했습니다.',
  },
];

export interface EndingTierEvaluation {
  tier: EndingTierDefinition;
  totalScore: number;
  breakdown: {
    yieldPoints: number;
    quizPoints: number;
    slainPoints: number;
    timePoints: number;
  };
}

export function evaluateEndingTier(params: {
  yieldPct: number;
  quizAccuracyPct: number;
  monstersSlain: number;
  elapsedSeconds: number;
}): EndingTierEvaluation {
  const yieldPoints = Math.round((Math.max(0, Math.min(100, params.yieldPct)) / 100) * 45);
  const quizPoints = Math.round((Math.max(0, Math.min(100, params.quizAccuracyPct)) / 100) * 30);
  const slainPoints = Math.min(15, params.monstersSlain * 3);
  const timePoints =
    params.elapsedSeconds <= 240
      ? 10
      : params.elapsedSeconds <= 420
        ? 7
        : params.elapsedSeconds <= 600
          ? 4
          : 2;

  const totalScore = Math.min(100, yieldPoints + quizPoints + slainPoints + timePoints);

  let tier = ENDING_TIERS[0];
  for (const candidate of ENDING_TIERS) {
    if (totalScore >= candidate.minScore) {
      tier = candidate;
    }
  }

  return {
    tier,
    totalScore,
    breakdown: {
      yieldPoints,
      quizPoints,
      slainPoints,
      timePoints,
    },
  };
}
