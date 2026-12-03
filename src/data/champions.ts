/**
 * MOBA 스타일 반도체 클린룸 챔피언 중앙 데이터 파일
 * 6명의 오리지널 방진복 챔피언, 외형 테마, 고유 패시브 능력, Web Speech API 음성 설정, 상황별 대사(선택/장비접근/성공/실패)를 관리합니다.
 */

export type ChampionId = 'lumen' | 'argon' | 'sputty' | 'ground' | 'dopan' | 'hepa';

export interface ChampionSkillDefinition {
  nameKo: string;
  nameEn: string;
  cooldownSeconds: number;
  descriptionKo: string;
  castLine: string;
  color: string;
  secondaryColor: string;
  range: number;
}

export interface GeminiVoiceCatalogEntry {
  id: string;
  gender: 'female' | 'male';
  labelKo: string;
}

/**
 * Gemini TTS 공식 사전 제작 목소리 30종 카탈로그
 * (루멘·스퍼티·헤파 = 여성 3종 / 아르곤·그라운드·도펀 = 남성 3종, 아나운서·관계자 별도)
 */
export const GEMINI_TTS_VOICE_CATALOG: GeminiVoiceCatalogEntry[] = [
  { id: 'Kore', gender: 'female', labelKo: 'Kore (단단하고 차분한 여성)' },
  { id: 'Zephyr', gender: 'female', labelKo: 'Zephyr (밝고 경쾌한 여성)' },
  { id: 'Aoede', gender: 'female', labelKo: 'Aoede (맑고 부드러운 여성)' },
  { id: 'Leda', gender: 'female', labelKo: 'Leda (젊고 생기 있는 여성)' },
  { id: 'Callirrhoe', gender: 'female', labelKo: 'Callirrhoe (편안하고 온화한 여성)' },
  { id: 'Autonoe', gender: 'female', labelKo: 'Autonoe (밝고 화사한 여성)' },
  { id: 'Despina', gender: 'female', labelKo: 'Despina (매끄럽고 단아한 여성)' },
  { id: 'Erinome', gender: 'female', labelKo: 'Erinome (또렷하고 깔끔한 여성)' },
  { id: 'Laomedeia', gender: 'female', labelKo: 'Laomedeia (활기찬 여성)' },
  { id: 'Achernar', gender: 'female', labelKo: 'Achernar (부드럽고 섬세한 여성)' },
  { id: 'Gacrux', gender: 'female', labelKo: 'Gacrux (성숙하고 차분한 여성)' },
  { id: 'Pulcherrima', gender: 'female', labelKo: 'Pulcherrima (발랄한 전진감 여성)' },
  { id: 'Vindemiatrix', gender: 'female', labelKo: 'Vindemiatrix (잔잔하고 온순한 여성)' },
  { id: 'Sulafat', gender: 'female', labelKo: 'Sulafat (따뜻한 여성)' },
  { id: 'Charon', gender: 'male', labelKo: 'Charon (낮고 차가운 남성)' },
  { id: 'Fenrir', gender: 'male', labelKo: 'Fenrir (굵고 우렁찬 남성)' },
  { id: 'Puck', gender: 'male', labelKo: 'Puck (경쾌하고 영민한 남성)' },
  { id: 'Orus', gender: 'male', labelKo: 'Orus (단호하고 묵직한 남성)' },
  { id: 'Iapetus', gender: 'male', labelKo: 'Iapetus (명료하고 신뢰감 있는 남성)' },
  { id: 'Enceladus', gender: 'male', labelKo: 'Enceladus (숨소리 섞인 부드러운 남성)' },
  { id: 'Umbriel', gender: 'male', labelKo: 'Umbriel (여유롭고 느긋한 남성)' },
  { id: 'Algieba', gender: 'male', labelKo: 'Algieba (매끄러운 중저음 남성)' },
  { id: 'Algenib', gender: 'male', labelKo: 'Algenib (허스키하고 거친 남성)' },
  { id: 'Rasalgethi', gender: 'male', labelKo: 'Rasalgethi (지적이고 설명조 남성)' },
  { id: 'Alnilam', gender: 'male', labelKo: 'Alnilam (단단하고 힘 있는 남성)' },
  { id: 'Schedar', gender: 'male', labelKo: 'Schedar (균형 잡힌 안정적 남성)' },
  { id: 'Achird', gender: 'male', labelKo: 'Achird (친근한 남성)' },
  { id: 'Zubenelgenubi', gender: 'male', labelKo: 'Zubenelgenubi (자연스러운 일상 톤 남성)' },
  { id: 'Sadachbia', gender: 'male', labelKo: 'Sadachbia (생동감 있는 남성)' },
  { id: 'Sadaltager', gender: 'male', labelKo: 'Sadaltager (박식하고 차분한 남성)' },
];

export type ChampionVoiceSituation =
  | 'select'
  | 'skill'
  | 'approach'
  | 'success'
  | 'fail';

export interface ChampionVoiceFiles {
  select: string;
  skill: string;
  approach: string[];
  success: string[];
  fail: string[];
}

function createChampionVoiceFiles(id: ChampionId): ChampionVoiceFiles {
  return {
    select: `/voices/${id}_select.wav`,
    skill: `/voices/${id}_skill.wav`,
    approach: [
      `/voices/${id}_approach_1.wav`,
      `/voices/${id}_approach_2.wav`,
      `/voices/${id}_approach_3.wav`,
    ],
    success: [
      `/voices/${id}_success_1.wav`,
      `/voices/${id}_success_2.wav`,
      `/voices/${id}_success_3.wav`,
    ],
    fail: [
      `/voices/${id}_fail_1.wav`,
      `/voices/${id}_fail_2.wav`,
      `/voices/${id}_fail_3.wav`,
    ],
  };
}

export type ChampionBasicAttackType = 'ranged' | 'melee' | 'mid';

export interface ChampionBasicAttackDefinition {
  /** 공격 종류: 'ranged'(원거리) | 'melee'(근접) | 'mid'(중거리) */
  type: ChampionBasicAttackType;
  /** 기본 공격 이름 */
  nameKo: string;
  /** 기본 공격 사거리 (m) */
  range: number;
  /** 공격 속도 (초당 공격 횟수, 예: 2.5 = 0.4초마다 1회 공격) */
  attackSpeed: number;
  /** 1인칭 손·소품 공격 모션 길이 (초, 0.3~0.5초 권장) */
  animDurationSec: number;
  /** 기본 피해량 */
  damage: number;
  /** 연속 3번째 강화 공격 피해량 (아르곤 X자 베기 등) */
  comboFinishDamage?: number;
  /** 전방 부채꼴/원뿔 각도 (도 단위) */
  coneAngleDeg?: number;
  /** 적중 시 넉백 거리 (m) */
  knockbackDistance?: number;
  /** 적중 시 빙글빙글 회전 날아가기 지속 시간 (초) */
  spinSeconds?: number;
  /** 기본 공격 설명 */
  descriptionKo: string;
}

export interface ChampionDefinition {
  id: ChampionId;
  nameKo: string;
  nameEn: string;
  gender: 'female' | 'male';
  titleKo: string;
  roleKo: string;
  specialtyKo: string;
  appearanceSummary: string;
  abilityNameKo: string;
  abilityDescKo: string;
  abilityBadgeKo: string;
  /** 기본 공격 설정 (공격 종류 · 사거리 · 공격 속도를 이곳에서 직접 조절할 수 있습니다) */
  basicAttack: ChampionBasicAttackDefinition;
  skill: ChampionSkillDefinition;
  /** Theme colors used across 3D primitives, portraits & Champion Select HUD */
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    suitBase: string;
    stripe: string;
    glow: string;
  };
  /**
   * 음성 설정:
   * - voiceName: Gemini TTS 사전 제작 목소리 (여성: Kore/Zephyr/Aoede, 남성: Charon/Fenrir/Puck 등 30종 지원)
   * - style: Gemini TTS 스타일 지시문 (원하는 톤으로 자유롭게 수정 가능)
   * - pitch / rate: Gemini TTS 실패 또는 할당량 초과 시 자동 전환되는 브라우저 음성 폴백 파라미터
   */
  voice: {
    voiceName: string;
    style: string;
    pitch: number;
    rate: number;
  };
  /** public/voices/ 폴더의 사전 녹음 .wav 파일 연결 경로 */
  voiceFiles: ChampionVoiceFiles;
  selectLine: string;
  /** 상황별 대사 1: 장비 앞에 섰을 때 */
  approachLines: string[];
  /** 상황별 대사 2: 단계/공정 성공 시 */
  successLines: string[];
  /** 상황별 대사 3: 실수/오답/경고 발생 시 */
  failLines: string[];
}

export const CHAMPIONS: ChampionDefinition[] = [
  {
    id: 'lumen',
    nameKo: '루멘',
    nameEn: 'Lumen',
    gender: 'female',
    titleKo: '나노 노광의 명사수',
    roleKo: '원거리 딜러 / 포토 공정',
    specialtyKo: '포토 리소그래피 (Photolithography)',
    appearanceSummary: '보라색 줄무늬 방진복 · 빛나는 렌즈 고글 · 등에 빛의 활',
    abilityNameKo: '패시브: EUV 정렬 조준경',
    abilityDescKo: '포토 구역 마스크 얼라이너에서 목표 정렬 마크의 정밀 위치 힌트와 보정 방향을 표시합니다.',
    abilityBadgeKo: '포토 정렬 힌트',
    basicAttack: {
      type: 'ranged',
      nameKo: '빛의 화살',
      range: 15.0,
      attackSpeed: 2.2,
      animDurationSec: 0.42,
      damage: 1,
      knockbackDistance: 0.4,
      descriptionKo: '빛의 활을 당겨 가장 긴 사거리로 보라색 빛 화살을 발사하고, 적중 시 작은 빛 폭발을 일으킵니다.',
    },
    skill: {
      nameKo: '노광 빔',
      nameEn: 'Exposure Beam',
      cooldownSeconds: 8,
      descriptionKo: '바라보는 방향으로 보라색 자외선 빔을 일직선으로 쏘아 맞은 몬스터를 모두 굳혀 부숩니다.',
      castLine: '노광 시작. 일렬로 서라.',
      color: '#A855F7',
      secondaryColor: '#38BDF8',
      range: 11.5,
    },
    colors: {
      primary: '#8B5CF6',
      secondary: '#38BDF8',
      accent: '#F59E0B',
      suitBase: '#F5F3FF',
      stripe: '#7C3AED',
      glow: '#C084FC',
    },
    voice: {
      voiceName: 'Kore',
      style: '차분하고 냉정한 저격수, 낮고 또박또박한 여성 목소리',
      pitch: 1.0,
      rate: 0.9,
    },
    voiceFiles: createChampionVoiceFiles('lumen'),
    selectLine: '13.5나노미터. 내 빛은 빗나가지 않아.',
    approachLines: [
      '노광 조건 확인 완료. 파장 오차 제로로 맞춘다.',
      '광학 정렬 준비 끝. 목표 패턴을 조준하지.',
      '감광액 위 회로, 내 빛으로 정교하게 새겨주겠어.',
    ],
    successLines: [
      '완벽한 선폭 구현! 단 1나노미터의 흔들림도 없어.',
      '타겟 패턴 정중앙 명중. 다음 웨이퍼로 넘어가지.',
      '초점 심도 완벽. 완벽한 노광이었어.',
    ],
    failLines: [
      '광축이 조금 어긋났어. 정렬 마크부터 다시 잡자.',
      '노출 에너지가 흔들렸군. 즉시 재정렬한다.',
      '잠깐의 방심이 오버레이 오차를 불러오는 법이지.',
    ],
  },
  {
    id: 'argon',
    nameKo: '아르곤',
    nameEn: 'Argon',
    gender: 'male',
    titleKo: '플라즈마 수직 절단자',
    roleKo: '암살자 / 식각 공정',
    specialtyKo: '건식 플라즈마 식각 (Dry Etch)',
    appearanceSummary: '검은 후드 방진복 · 양손에 보라색 플라즈마 칼날',
    abilityNameKo: '패시브: 이방성 시간 가속',
    abilityDescKo: '식각 구역 엔드포인트 정밀 제어 미니게임 제한 시간이 2배(10초 → 20초)로 늘어납니다.',
    abilityBadgeKo: '식각 시간 2배',
    basicAttack: {
      type: 'melee',
      nameKo: '플라즈마 연속 베기',
      range: 3.1,
      attackSpeed: 2.8,
      animDurationSec: 0.34,
      damage: 1,
      comboFinishDamage: 2,
      coneAngleDeg: 75,
      knockbackDistance: 0.65,
      descriptionKo: '오른손·왼손 플라즈마 칼날로 번갈아 대각선 베기를 하며, 연속 3번째 공격은 강력한 X자 베기가 나갑니다.',
    },
    skill: {
      nameKo: '이방성 절단',
      nameEn: 'Anisotropic Slash',
      cooldownSeconds: 8,
      descriptionKo: '가장 가까운 몬스터 앞으로 순간이동해 수직 베기를 합니다. 처치 시 쿨타임이 절반으로 줄어듭니다.',
      castLine: '옆은 건드리지 않아. 아래로만.',
      color: '#D946EF',
      secondaryColor: '#7C3AED',
      range: 12.0,
    },
    colors: {
      primary: '#A855F7',
      secondary: '#1E293B',
      accent: '#E879F9',
      suitBase: '#334155',
      stripe: '#9333EA',
      glow: '#D946EF',
    },
    voice: {
      voiceName: 'Charon',
      style: '속삭이듯 낮고 차가운 암살자, 짧게 끊어 말하는 남성 목소리',
      pitch: 0.5,
      rate: 0.85,
    },
    voiceFiles: createChampionVoiceFiles('argon'),
    selectLine: '필요한 곳만, 수직으로 정확하게 깎는다.',
    approachLines: [
      '이온 플라즈마 칼날 대기 중. 직진만 남았군.',
      '언더컷은 용납 못 해. 수직 벽면만 남긴다.',
      '타겟 박막 포착. 이방성 식각 개시하지.',
    ],
    successLines: [
      '깔끔한 수직 프로파일. 단면 하나 흠잡을 데 없군.',
      '필요 없는 막만 정확히 도려냈다.',
      '엔드포인트 포착 완료. 플라즈마 종료.',
    ],
    failLines: [
      '식각 타이밍이 어긋났군. 과식각은 치명적이다.',
      '가스를 잘못 선택하면 하부 소자까지 상처를 입는다.',
      '정밀도가 흐트러졌어. 플라즈마 출력을 다시 잡지.',
    ],
  },
  {
    id: 'sputty',
    nameKo: '스퍼티',
    nameEn: 'Sputty',
    gender: 'female',
    titleKo: '박막 적층의 수호자',
    roleKo: '서포터 / 증착 공정',
    specialtyKo: '박막 증착 (PVD · CVD · ALD)',
    appearanceSummary: '하늘색 방진복 · 주위를 맴도는 작은 금속 원자 구슬들',
    abilityNameKo: '패시브: 원자층 레시피 내비',
    abilityDescKo: '증착 구역에서 8단계 스퍼터링 장비 조작 순서를 한눈에 미리 확인할 수 있습니다.',
    abilityBadgeKo: '증착 순서 미리보기',
    basicAttack: {
      type: 'ranged',
      nameKo: '원자 부메랑',
      range: 10.5,
      attackSpeed: 2.15,
      animDurationSec: 0.46,
      damage: 1,
      knockbackDistance: 0.5,
      descriptionKo: '손을 앞으로 뻗어 주위를 돌던 원자 구슬 하나를 날려 적을 맞히고 다시 손 주위로 되돌려 받습니다.',
    },
    skill: {
      nameKo: '원자 증착막',
      nameEn: 'Atomic Deposition',
      cooldownSeconds: 8,
      descriptionKo: '주변 원형 범위에 금속 원자를 비처럼 내려 몬스터를 굳히고, 3초간 웨이퍼 보호막을 생성합니다.',
      castLine: '균일하게, 빈틈없이 덮어줄게!',
      color: '#38BDF8',
      secondaryColor: '#FBBF24',
      range: 5.0,
    },
    colors: {
      primary: '#0EA5E9',
      secondary: '#BAE6FD',
      accent: '#FBBF24',
      suitBase: '#E0F2FE',
      stripe: '#0284C7',
      glow: '#38BDF8',
    },
    voice: {
      voiceName: 'Zephyr',
      style: '밝고 통통 튀는 서포터, 높고 명랑한 여성 목소리',
      pitch: 1.8,
      rate: 1.25,
    },
    voiceFiles: createChampionVoiceFiles('sputty'),
    selectLine: '한 층 한 층, 내가 쌓아줄게!',
    approachLines: [
      '고진공 펌프 체크! 원자 알갱이들 출격 대기 완료!',
      '스텝 커버리지 100% 도전! 순서대로 차근차근 쌓자!',
      '플라즈마 켤 준비됐어? 균일한 박막을 만들어줄게!',
    ],
    successLines: [
      '반짝반짝 균일한 박막 완성! 완벽한 두께야!',
      '원자 한 층 한 층이 빈틈없이 착 붙었어!',
      '대성공! 이 정도 품질이면 수율 걱정은 끝이지!',
    ],
    failLines: [
      '앗, 순서가 바뀌면 진공이 깨지거나 오염돼!',
      '타겟 재질에 맞는 전원을 골라야 플라즈마가 안정돼!',
      '괜찮아! 진공 게이지부터 차분하게 다시 맞춰보자!',
    ],
  },
  {
    id: 'ground',
    nameKo: '그라운드',
    nameEn: 'Ground',
    gender: 'male',
    titleKo: '무결점 접지의 수호 방패',
    roleKo: '탱커 / 정전기 방지',
    specialtyKo: 'ESD 접지 & 팹 안전 수호 (Safety)',
    appearanceSummary: '몸집이 큰 방진복 · 구리색 접지 방패 · 발밑으로 흐르는 번개',
    abilityNameKo: '패시브: 구리 접지 배리어',
    abilityDescKo: '공정 실수나 오답으로 인한 수율 감소 패널티를 1회 완전히 방어해 줍니다.',
    abilityBadgeKo: '수율 감소 1회 방어',
    basicAttack: {
      type: 'melee',
      nameKo: '구리 방패 밀치기',
      range: 2.8,
      attackSpeed: 2.25,
      animDurationSec: 0.4,
      damage: 1,
      coneAngleDeg: 105,
      knockbackDistance: 4.5,
      descriptionKo: '사거리는 짧지만 구리 방패를 앞으로 힘껏 내질러 부채꼴 범위의 몬스터를 번개와 함께 멀리 튕겨 보냅니다.',
    },
    skill: {
      nameKo: '접지 충격',
      nameEn: 'Ground Shock',
      cooldownSeconds: 8,
      descriptionKo: '방패를 바닥에 내려찍어 주변 몬스터의 전기를 번개로 바닥에 빼내 납작하게 만들어 처치합니다.',
      castLine: '전부 땅으로 꺼져라!',
      color: '#F59E0B',
      secondaryColor: '#38BDF8',
      range: 5.2,
    },
    colors: {
      primary: '#D97706',
      secondary: '#92400E',
      accent: '#38BDF8',
      suitBase: '#FEF3C7',
      stripe: '#B45309',
      glow: '#F59E0B',
    },
    voice: {
      voiceName: 'Fenrir',
      style: '굵고 묵직한 탱커, 느리고 우렁찬 남성 목소리',
      pitch: 0.3,
      rate: 0.75,
    },
    voiceFiles: createChampionVoiceFiles('ground'),
    selectLine: '정전기? 전부 땅으로 보내주지.',
    approachLines: [
      '접지 임피던스 1옴 이하. 어떤 장비든 안전하게 돌파한다.',
      '전도성 타일 연결 완료. 스파크 따윈 내 방패에 못 닿아.',
      '장비 전원과 비상 정지부터 확인해. 안전이 최우선이다.',
    ],
    successLines: [
      '든든하게 막고 완벽하게 끝냈다. 수율은 내가 지킨다.',
      '전하 제로, 결함 제로. 완벽한 방어였군.',
      '이 웨이퍼에 정전기 대미지는 0%다.',
    ],
    failLines: [
      '크윽, 정전기가 튀려 했군! 내 접지 방패로 흘려보낸다!',
      '실수가 나와도 당황하지 마. 다음엔 더 단단히 막아주지.',
      '클린룸 수칙을 잊지 마. 바닥으로 전류를 빼내야 해.',
    ],
  },
  {
    id: 'dopan',
    nameKo: '도펀',
    nameEn: 'Dopan',
    gender: 'male',
    titleKo: '고전압 이온 마도사',
    roleKo: '마법사 / 이온주입',
    specialtyKo: '이온주입 & 어닐링 (Ion Implant)',
    appearanceSummary: '주황색 방진복 · 끝에 빛나는 이온 구슬이 달린 지팡이',
    abilityNameKo: '패시브: 이온 빔 집속 렌즈',
    abilityDescKo: '이온주입 깊이 맞추기의 적정 에너지 정답 범위(keV)가 3배 넓어집니다.',
    abilityBadgeKo: '주입 깊이 범위 확장',
    basicAttack: {
      type: 'ranged',
      nameKo: '지그재그 이온탄',
      range: 12.0,
      attackSpeed: 2.35,
      animDurationSec: 0.4,
      damage: 1,
      knockbackDistance: 0.55,
      descriptionKo: '지팡이를 휘둘러 주황색 이온 구슬을 지그재그 전기 궤적으로 날리고, 맞은 자리에서 작은 전기 폭발을 일으킵니다.',
    },
    skill: {
      nameKo: '이온 가속탄',
      nameEn: 'Ion Accelerator Orb',
      cooldownSeconds: 8,
      descriptionKo: '지팡이에서 주황색 이온 구슬을 발사해 몬스터 사이를 튕기며 최대 3마리까지 연쇄로 맞힙니다.',
      castLine: '가속 전압 최대. 관통한다.',
      color: '#F97316',
      secondaryColor: '#C084FC',
      range: 10.5,
    },
    colors: {
      primary: '#F97316',
      secondary: '#7C2D12',
      accent: '#C084FC',
      suitBase: '#FFEDD5',
      stripe: '#EA580C',
      glow: '#FB923C',
    },
    voice: {
      voiceName: 'Puck',
      style: '지적이고 약간 거만한 마법사, 기계음이 살짝 섞인 듯한 남성 목소리',
      pitch: 0.7,
      rate: 1.05,
    },
    voiceFiles: createChampionVoiceFiles('dopan'),
    selectLine: '에너지 충전 완료. 깊숙이 꽂아주지.',
    approachLines: [
      '가속 전압 상승 중. 실리콘 격자 속으로 비전을 쏘아볼까.',
      '인 이온과 붕소 이온, 어떤 도펀트가 필요하지?',
      '목표 접합 깊이 계산 완료. 빔 집속 시작한다.',
    ],
    successLines: [
      '정확한 Rp 깊이 도달! 어닐링으로 결정까지 완벽히 복구했어.',
      'N형과 P형의 마법 같은 조화. 전류가 경쾌하게 흐르겠군.',
      '도핑 프로파일 최상급. 마력… 아니, 전하량 완벽해.',
    ],
    failLines: [
      '가속 에너지가 너무 흔들렸어! 접합 깊이를 다시 계산하자.',
      '격자가 깨진 채 두면 안 돼. 어닐링 타이밍을 놓치지 마.',
      '이온 빔이 살짝 빗나갔군. 전압 슬라이더를 조율해.',
    ],
  },
  {
    id: 'hepa',
    nameKo: '헤파',
    nameEn: 'HEPA',
    gender: 'female',
    titleKo: '초청정 층류의 정령',
    roleKo: '정글러 / 클린룸 관리',
    specialtyKo: '클린룸 청정 · 세정 공정 (Cleaning & FFU)',
    appearanceSummary: '하얗고 반투명한 필터 정령 · 몸 주변에 도는 바람 이펙트',
    abilityNameKo: '패시브: 울파(ULPA) 돌풍 정화',
    abilityDescKo: '클린룸 파티클 몬스터 정화 및 초순수 세정 속도가 2배 빨라집니다.',
    abilityBadgeKo: '파티클 처치 2배',
    basicAttack: {
      type: 'mid',
      nameKo: '돌풍 손바닥',
      range: 6.8,
      attackSpeed: 2.25,
      animDurationSec: 0.42,
      damage: 2,
      coneAngleDeg: 46,
      knockbackDistance: 3.6,
      spinSeconds: 0.75,
      descriptionKo: '손바닥을 앞으로 밀어 중거리 원뿔 모양 돌풍을 날리며, 맞은 몬스터를 빙글빙글 돌며 날려 보냅니다.',
    },
    skill: {
      nameKo: '필터 흡입',
      nameEn: 'ULPA Vortex Suction',
      cooldownSeconds: 8,
      descriptionKo: '강력한 회오리바람으로 넓은 범위의 몬스터를 빨아들여 천장 필터 쪽으로 날려 제거합니다.',
      castLine: '깨끗한 공기만 남긴다.',
      color: '#06B6D4',
      secondaryColor: '#34D399',
      range: 6.6,
    },
    colors: {
      primary: '#06B6D4',
      secondary: '#ECFEFF',
      accent: '#34D399',
      suitBase: '#F8FAFC',
      stripe: '#0891B2',
      glow: '#67E8F9',
    },
    voice: {
      voiceName: 'Aoede',
      style: '맑고 신비로운 정령, 바람처럼 부드럽고 숨소리가 섞인 목소리',
      pitch: 1.5,
      rate: 0.8,
    },
    voiceFiles: createChampionVoiceFiles('hepa'),
    selectLine: '먼지 한 톨도 내 눈은 못 피해.',
    approachLines: [
      'ISO Class 5 기류 감지! 불순물 흔적까지 싹 쓸어버리자.',
      '층류 다운플로우 정상! 세정과 정화는 내게 맡겨.',
      '나노 파티클 반응 포착… 초순수 바람으로 날려줄게.',
    ],
    successLines: [
      '99.999% 청정 달성! 숨 쉬기조차 상쾌한 완벽한 웨이퍼야.',
      '파티클 제로 클리어. 어떤 먼지도 내 바람을 못 버텨.',
      '깨끗하게 맑게! 다음 공정으로 산뜻하게 보내자.',
    ],
    failLines: [
      '으악, 와류가 일어났어! 클린룸에선 뛰지 말고 천천히!',
      '미세 먼지가 묻으면 수율이 떨어져. 다시 꼼꼼히 점검하자.',
      '기류가 흐트러졌어. 천장 FFU 흐름을 따라 침착하게 움직여.',
    ],
  },
];

export const DEFAULT_CHAMPION_ID: ChampionId = 'lumen';

export function getChampionById(id?: ChampionId | null): ChampionDefinition {
  return CHAMPIONS.find((c) => c.id === id) ?? CHAMPIONS[0];
}

export function pickChampionLine(
  champion: ChampionDefinition,
  situation: 'approach' | 'success' | 'fail'
): string {
  const pool =
    situation === 'approach'
      ? champion.approachLines
      : situation === 'success'
        ? champion.successLines
        : champion.failLines;
  return pool[Math.floor(Math.random() * pool.length)] ?? champion.selectLine;
}

export function resolveChampionVoiceFileCandidates(
  champion: ChampionDefinition,
  text: string,
  situation?: ChampionVoiceSituation
): string[] {
  const trimmed = text.trim();
  const candidates: string[] = [];

  if (situation === 'select' || trimmed === champion.selectLine.trim()) {
    candidates.push(champion.voiceFiles.select);
  }
  if (situation === 'skill' || trimmed === champion.skill.castLine.trim()) {
    candidates.push(champion.voiceFiles.skill);
  }

  const approachIdx = champion.approachLines.findIndex(
    (line) => line.trim() === trimmed
  );
  if (approachIdx >= 0) {
    if (champion.voiceFiles.approach[approachIdx]) {
      candidates.push(champion.voiceFiles.approach[approachIdx]);
    }
    candidates.push(`/voices/${champion.id}_approach.wav`);
  } else if (situation === 'approach') {
    candidates.push(
      ...champion.voiceFiles.approach,
      `/voices/${champion.id}_approach.wav`
    );
  }

  const successIdx = champion.successLines.findIndex(
    (line) => line.trim() === trimmed
  );
  if (successIdx >= 0) {
    if (champion.voiceFiles.success[successIdx]) {
      candidates.push(champion.voiceFiles.success[successIdx]);
    }
    candidates.push(`/voices/${champion.id}_success.wav`);
  } else if (situation === 'success') {
    candidates.push(
      ...champion.voiceFiles.success,
      `/voices/${champion.id}_success.wav`
    );
  }

  const failIdx = champion.failLines.findIndex(
    (line) => line.trim() === trimmed
  );
  if (failIdx >= 0) {
    if (champion.voiceFiles.fail[failIdx]) {
      candidates.push(champion.voiceFiles.fail[failIdx]);
    }
    candidates.push(`/voices/${champion.id}_fail.wav`);
  } else if (situation === 'fail') {
    candidates.push(
      ...champion.voiceFiles.fail,
      `/voices/${champion.id}_fail.wav`
    );
  }

  return Array.from(new Set(candidates));
}
