import { FabBayId } from './processSteps';

export type SimulationProcessId =
  | FabBayId
  | 'oxidation'
  | 'packaging'
  | 'transistor_ending';
export type DepositionMethodId = 'pvd' | 'cvd' | 'ald';

export interface MiniSimulationRequest {
  processId: SimulationProcessId;
  stepIds?: string[];
  customTitleKo?: string;
  customChangeSummary?: string;
  depositionMethod?: DepositionMethodId;
  withDive?: boolean;
  openEndingOnReturn?: boolean;
}

export const SIMULATION_PROCESS_ORDER: SimulationProcessId[] = [
  'cleaning',
  'oxidation',
  'photo',
  'etching',
  'deposition',
  'ion_implant',
  'cmp',
  'metallization',
  'metrology',
  'eds_test',
  'packaging',
  'transistor_ending',
];

export type SimulationVisualPhase =
  | 'cleaning_particles'
  | 'cleaning_wash'
  | 'cleaning_clean'
  | 'ox_o2_arrive'
  | 'ox_grow'
  | 'ox_done'
  | 'photo_spin_pr'
  | 'photo_soft_bake'
  | 'photo_uv_expose'
  | 'photo_develop'
  | 'etch_plasma_carve'
  | 'etch_wet_compare'
  | 'etch_pr_strip'
  | 'dep_pvd_ion_hit'
  | 'dep_pvd_sputter_fly'
  | 'dep_pvd_film_done'
  | 'dep_cvd_gas_in'
  | 'dep_cvd_react_byproduct'
  | 'dep_cvd_film_done'
  | 'dep_ald_precursor_a'
  | 'dep_ald_purge_1'
  | 'dep_ald_precursor_b'
  | 'dep_ald_purge_2'
  | 'dep_ald_multicycle'
  | 'ion_beam_shoot'
  | 'ion_lattice_damage'
  | 'ion_anneal'
  | 'cmp_bumpy_ready'
  | 'cmp_slurry_polish'
  | 'cmp_flat_done'
  | 'metal_trench_etch'
  | 'metal_barrier_coat'
  | 'metal_cu_overfill'
  | 'metal_cu_cmp'
  | 'metal_multilayer_via'
  | 'metrology_laser_scan'
  | 'metrology_cd_verify'
  | 'eds_probe_descend'
  | 'eds_signal_flow'
  | 'eds_wafer_map_grade'
  | 'pack_dicing'
  | 'pack_die_mount'
  | 'pack_wire_bond'
  | 'pack_emc_mold'
  | 'transistor_parts'
  | 'transistor_process_map'
  | 'transistor_gate_ready';

export interface SimulationStep {
  id: string;
  titleKo: string;
  narration: string;
  durationSec: number;
  visualPhase: SimulationVisualPhase;
}

/**
 * 글자 수(공백 제외)와 문장·쉼표 구분을 기준으로 한국어 나레이션 예상 재생 시간(초)을 계산합니다.
 * 종료 신호가 누락되는 예외 상황에서도 예상 시간 + 3초 안전 타이머의 기준으로 사용됩니다.
 */
export function estimateNarrationDurationSec(narration: string): number {
  const trimmed = narration.trim();
  if (!trimmed) return 3.0;
  const nonSpaceChars = trimmed.replace(/\s+/g, '').length;
  const sentenceBreaks = (trimmed.match(/[.!?。…]/g) || []).length;
  const commaBreaks = (trimmed.match(/[,·]/g) || []).length;
  const estimated =
    nonSpaceChars * 0.21 +
    sentenceBreaks * 0.35 +
    commaBreaks * 0.18 +
    0.6;
  return Math.max(3.5, Math.round(estimated * 10) / 10);
}

export interface ProcessAnimationDef {
  id: SimulationProcessId;
  order: number;
  titleKo: string;
  titleEn: string;
  equipmentKo: string;
  changeSummary: string;
  steps: SimulationStep[];
}

export interface CumulativeWaferState {
  /** 1. 세정 완료 (표면 오염 제거 & 초청정 Si 기판) */
  cleaned: boolean;
  /** 기초 게이트 산화막(SiO₂) 적층 여부 (산화/포토 이후 생성) */
  hasBaseDielectric: boolean;
  /** 2. 포토 완료 (감광액 PR 패턴 존재, 단 3번 식각 후엔 스트립되어 제거됨) */
  hasPhotoresist: boolean;
  /** 감광액이 노광·현상으로 패턴화되었는지 여부 */
  photoresistPatterned: boolean;
  /** 3. 식각 완료 (중앙 게이트 적층 구조 남고 좌우 식각됨 + PR 제거) */
  etchedGate: boolean;
  /** 4. 증착 완료 (게이트 위로 컨포멀 SiO₂ + Si₃N₄ 스페이서 적층) */
  depositedConformal: boolean;
  /** 5. 이온주입 완료 (게이트 좌우 Si 기판 내 N+ 도핑 영역 형성) */
  ionDoped: boolean;
  /** 6. CMP 완료 (울퉁불퉁하던 상부 SiO₂ 층이 거울처럼 평탄화됨) */
  cmpPlanarized: boolean;
  /** 7. 금속배선 완료 (수직 Cu 비아 + 상단 Cu 배선) */
  metallized: boolean;
  /** 8. 검사(계측) 완료 */
  metrologyChecked: boolean;
  /** 9. EDS 테스트 완료 */
  edsTested: boolean;
  /** 10. 패키징 완료 (기판 + 와이어 본딩 + EMC 몰딩) */
  packaged: boolean;
}

export const LAYER_COLOR_LEGEND = [
  { id: 'si', labelKo: '실리콘 (Si)', color: '#64748B' },
  { id: 'sio2', labelKo: '산화막 (SiO₂)', color: '#38BDF8' },
  { id: 'pr', labelKo: '감광액 (PR)', color: '#F97316' },
  { id: 'si3n4', labelKo: '질화막 (Si₃N₄)', color: '#22C55E' },
  { id: 'doped', labelKo: 'N+ 도핑 영역', color: '#A855F7' },
  { id: 'barrier', labelKo: '배리어 막 (TaN)', color: '#14B8A6' },
  { id: 'cu', labelKo: '금속 배선 (Cu)', color: '#D97706' },
] as const;

export interface TransistorPartMapping {
  id: 'source' | 'drain' | 'gate' | 'gate_oxide' | 'channel';
  partNameKo: string;
  originProcessKo: string;
  color: string;
  descKo: string;
}

export const TRANSISTOR_PART_MAPPINGS: TransistorPartMapping[] = [
  {
    id: 'source',
    partNameKo: '소스 (Source)',
    originProcessKo: '이온주입 + 어닐링 공정',
    color: '#A855F7',
    descKo: '전자가 출발하는 N+ 도핑 영역입니다.',
  },
  {
    id: 'drain',
    partNameKo: '드레인 (Drain)',
    originProcessKo: '이온주입 + 어닐링 공정',
    color: '#C084FC',
    descKo: '채널을 건너온 전자가 도착하는 N+ 도핑 영역입니다.',
  },
  {
    id: 'gate',
    partNameKo: '게이트 (Gate)',
    originProcessKo: '증착 · 포토 · 식각 공정',
    color: '#22C55E',
    descKo: '전압을 걸어 아래 채널을 켜고 끄는 스위치 전극입니다.',
  },
  {
    id: 'gate_oxide',
    partNameKo: '게이트 산화막 (SiO₂)',
    originProcessKo: '산화 공정',
    color: '#38BDF8',
    descKo: '게이트와 실리콘 기판 사이를 절연하면서 전기장만 전달합니다.',
  },
  {
    id: 'channel',
    partNameKo: '채널 (Channel)',
    originProcessKo: '세정 · 이온주입 · 게이트 전압',
    color: '#3B82F6',
    descKo: '게이트 전압을 켜면 전자가 소스에서 드레인으로 흐르는 통로가 됩니다.',
  },
];

export const DEPOSITION_METHOD_LABELS: Record<
  DepositionMethodId,
  { short: string; full: string }
> = {
  pvd: { short: '스퍼터링 (PVD)', full: '스퍼터링 (PVD · 물리적 기상 증착)' },
  cvd: { short: 'CVD', full: 'CVD (화학기상증착)' },
  ald: { short: 'ALD', full: 'ALD (원자층증착)' },
};

export const DEPOSITION_METHOD_ANIMATIONS: Record<
  DepositionMethodId,
  ProcessAnimationDef
> = {
  pvd: {
    id: 'deposition',
    order: 4,
    titleKo: '4. 증착 — 스퍼터링 (PVD)',
    titleEn: 'Physical Vapor Deposition (Sputtering)',
    equipmentKo: 'Co-Sputtering 진공 챔버 (PVD)',
    changeSummary:
      '아르곤 이온 충돌로 튕겨 나온 박막 원자가 식각된 웨이퍼 표면 위로 쌓여 새로운 박막층을 형성했습니다.',
    steps: [
      {
        id: 'pvd_1',
        titleKo: '아르곤 이온(Ar⁺) 타겟 충돌',
        narration:
          '고진공 챔버에서 플라즈마로 만든 보라색 아르곤 이온들이 위쪽 타겟 물질을 강하게 때립니다.',
        durationSec: 7.0,
        visualPhase: 'dep_pvd_ion_hit',
      },
      {
        id: 'pvd_2',
        titleKo: '타겟 원자 비산 및 웨이퍼 적층',
        narration:
          '충격으로 타겟에서 원자들이 튀어나와 아래로 직진해 날아가며 웨이퍼 표면 위에 차곡차곡 쌓입니다.',
        durationSec: 8.5,
        visualPhase: 'dep_pvd_sputter_fly',
      },
      {
        id: 'pvd_3',
        titleKo: '스퍼터링(PVD) 박막 완성',
        narration:
          '직진성이 강한 물리적 증착으로 윗면 중심에 치밀한 박막이 완성되었습니다. 이제 CVD·ALD와도 비교해 보세요.',
        durationSec: 8.0,
        visualPhase: 'dep_pvd_film_done',
      },
    ],
  },
  cvd: {
    id: 'deposition',
    order: 4,
    titleKo: '4. 증착 — CVD (화학기상증착)',
    titleEn: 'Chemical Vapor Deposition',
    equipmentKo: 'PECVD / 열 CVD 챔버',
    changeSummary:
      '반응 기체 분자가 웨이퍼 표면에서 화학 반응해 박막이 쌓이고 부산물 기체는 배기되어 단차 피복성이 좋은 막이 완성되었습니다.',
    steps: [
      {
        id: 'cvd_1',
        titleKo: '반응 기체 분자 공급',
        narration:
          '기체 상태의 원료 분자들이 웨이퍼 표면 전체와 식각된 단차 주변으로 고르게 흘러들어옵니다.',
        durationSec: 7.0,
        visualPhase: 'dep_cvd_gas_in',
      },
      {
        id: 'cvd_2',
        titleKo: '표면 화학 반응 및 부산물 배기',
        narration:
          '기체 분자가 표면에 닿아 화학 반응하면서 하늘색 산화막이 자라고, 남은 부산물 기체는 위로 빠져나갑니다.',
        durationSec: 8.5,
        visualPhase: 'dep_cvd_react_byproduct',
      },
      {
        id: 'cvd_3',
        titleKo: 'CVD 절연 박막 완성',
        narration:
          '기체 화학 반응을 통해 옆면까지 비교적 고르게 덮이는 균일한 박막을 빠르게 증착했습니다.',
        durationSec: 7.0,
        visualPhase: 'dep_cvd_film_done',
      },
    ],
  },
  ald: {
    id: 'deposition',
    order: 4,
    titleKo: '4. 증착 — ALD (원자층증착)',
    titleEn: 'Atomic Layer Deposition',
    equipmentKo: 'ALD 원자층 증착 챔버',
    changeSummary:
      '전구체 A·퍼지·전구체 B·퍼지 1사이클마다 원자 1층씩 쌓아 깊은 홈 안쪽까지 100% 균일한 두께로 덮였습니다.',
    steps: [
      {
        id: 'ald_1',
        titleKo: 'Cycle 1 · 전구체 A 표면 흡착',
        narration:
          '전구체 A 분자가 들어와 깊은 홈 바닥과 수직 옆벽까지 표면 전체를 빈틈없이 딱 한 층만 덮습니다.',
        durationSec: 7.5,
        visualPhase: 'dep_ald_precursor_a',
      },
      {
        id: 'ald_2',
        titleKo: 'Cycle 1 · 1차 질소(N₂) 퍼지',
        narration:
          '표면에 붙지 못한 여분의 전구체 A 분자를 질소 퍼지 기체로 챔버 밖으로 말끔히 쓸어냅니다.',
        durationSec: 6.5,
        visualPhase: 'dep_ald_purge_1',
      },
      {
        id: 'ald_3',
        titleKo: 'Cycle 1 · 전구체 B 화학 반응',
        narration:
          '이번엔 전구체 B가 들어와 이미 붙어 있는 전구체 A와 반응하며 첫 번째 원자층 한 층을 만듭니다.',
        durationSec: 7.5,
        visualPhase: 'dep_ald_precursor_b',
      },
      {
        id: 'ald_4',
        titleKo: 'Cycle 1 · 2차 퍼지 (원자 1층 완성)',
        narration:
          '반응 부산물을 다시 퍼지로 내보내면 한 사이클이 끝나며 정확히 원자 한 층 두께의 막이 완성됩니다.',
        durationSec: 7.5,
        visualPhase: 'dep_ald_purge_2',
      },
      {
        id: 'ald_5',
        titleKo: 'Cycle 2 → 3 반복 · 깊은 홈 균일 피복',
        narration:
          '사이클 카운터가 올라갈수록 원자층이 한 층씩 더해지며, 깊은 홈 안쪽 바닥과 벽면까지 똑같은 두께로 덮입니다.',
        durationSec: 8.5,
        visualPhase: 'dep_ald_multicycle',
      },
    ],
  },
};

export const PROCESS_ANIMATIONS: Record<SimulationProcessId, ProcessAnimationDef> = {
  cleaning: {
    id: 'cleaning',
    order: 1,
    titleKo: '1. 세정 (Wafer Cleaning)',
    titleEn: 'Wafer Wet Cleaning',
    equipmentKo: '초순수 세정 장비',
    changeSummary:
      '실리콘(Si) 웨이퍼 표면의 미세 먼지와 자연 산화막이 제거되어 깨끗한 기판이 준비되었습니다.',
    steps: [
      {
        id: 'clean_1',
        titleKo: '표면 오염물 확인',
        narration:
          '공정 전 실리콘 웨이퍼 위에는 눈에는 보이지 않지만 미세 먼지와 자연 산화막이 붙어 있습니다.',
        durationSec: 7.0,
        visualPhase: 'cleaning_particles',
      },
      {
        id: 'clean_2',
        titleKo: '초순수·세정액 분사',
        narration:
          '초순수와 세정액을 회전하는 웨이퍼 위에 분사해 표면의 불순물을 말끔히 씻어냅니다.',
        durationSec: 6.5,
        visualPhase: 'cleaning_wash',
      },
      {
        id: 'clean_3',
        titleKo: '초청정 실리콘 기판 완성',
        narration:
          '깨끗해진 단결정 실리콘 기판이 드러났습니다. 이제 산화막을 키우고 회로를 그려도 들뜨지 않습니다.',
        durationSec: 7.5,
        visualPhase: 'cleaning_clean',
      },
    ],
  },
  oxidation: {
    id: 'oxidation',
    order: 1.5,
    titleKo: '열산화 (Thermal Oxidation)',
    titleEn: 'Silicon Dioxide (SiO₂) Growth',
    equipmentKo: '고온 확산로 · 열산화 장비',
    changeSummary:
      '원래 실리콘 표면 점선 위로도 자라고 아래 실리콘을 소모하며 파고들어 균일한 하늘색 산화막(SiO₂)이 형성되었습니다.',
    steps: [
      {
        id: 'ox_1',
        titleKo: '산소 분자(O₂) 표면 도달',
        narration:
          '고온 챔버 속에서 빨간 산소 분자들이 깨끗한 실리콘 웨이퍼 표면 위로 날아와 내려앉습니다.',
        durationSec: 7.0,
        visualPhase: 'ox_o2_arrive',
      },
      {
        id: 'ox_2',
        titleKo: '실리콘 위·아래 양방향 SiO₂ 성장',
        narration:
          '산소가 실리콘과 반응해 하늘색 산화막이 자랍니다. 점선으로 표시된 원래 실리콘 표면보다 위로도 자라지만, 실리콘 일부를 먹어 들어가며 아래로도 자랍니다.',
        durationSec: 10.0,
        visualPhase: 'ox_grow',
      },
      {
        id: 'ox_3',
        titleKo: '절연 산화막(SiO₂) 완성',
        narration:
          '원래 실리콘 경계 점선 위아래로 치밀하고 균일한 산화막이 완성되어 이제 포토 공정을 진행할 준비가 되었습니다.',
        durationSec: 7.5,
        visualPhase: 'ox_done',
      },
    ],
  },
  photo: {
    id: 'photo',
    order: 2,
    titleKo: '2. 포토 리소그래피 (Photolithography)',
    titleEn: 'Spin Coat, Soft Bake, Exposure & Develop',
    equipmentKo: '옐로우 룸 트랙 & 노광 스캐너',
    changeSummary:
      '포지티브 감광액(PR)을 고르게 바르고 빛을 쬔 부분을 현상액으로 녹여내어 산화막 위에 선명한 회로 패턴이 드러났습니다.',
    steps: [
      {
        id: 'photo_1',
        titleKo: '1. 스핀 코팅 (Spin Coating)',
        narration:
          '웨이퍼가 회전하면서 가운데에 떨어진 주황색 감광액이 바깥쪽으로 퍼져 얇고 고른 막이 됩니다.',
        durationSec: 7.0,
        visualPhase: 'photo_spin_pr',
      },
      {
        id: 'photo_2',
        titleKo: '2. 소프트 베이크 (Soft Bake)',
        narration:
          '열을 가해주면 감광액 막 속에 남아 있던 용매가 하얀 김처럼 위로 빠져나가며 막이 단단히 안정화됩니다.',
        durationSec: 7.5,
        visualPhase: 'photo_soft_bake',
      },
      {
        id: 'photo_3',
        titleKo: '3. 자외선 노광 (Exposure)',
        narration:
          '위에서 보라색 빛이 마스크의 열린 틈을 통과하고, 빛을 받은 부분만 감광액 색이 옅게 변합니다.',
        durationSec: 7.0,
        visualPhase: 'photo_uv_expose',
      },
      {
        id: 'photo_4',
        titleKo: '4. 현상 (Develop · 포지티브 감광액)',
        narration:
          '현상액이 닿으면 빛을 받아 옅어진 부분이 녹아 사라지고, 산화막 위에 원하던 감광액 패턴이 드러납니다.',
        durationSec: 7.5,
        visualPhase: 'photo_develop',
      },
    ],
  },
  etching: {
    id: 'etching',
    order: 3,
    titleKo: '3. 식각 (Plasma Etching & Ashing)',
    titleEn: 'Dry vs Wet Etching & Plasma Ashing',
    equipmentKo: '고밀도 플라즈마 식각기 & 애셔',
    changeSummary:
      '수직 플라즈마 식각과 애싱으로 감광액을 제거하여 언더컷 없이 곧게 깎인 산화막(SiO₂) 회로 패턴이 완성되었습니다.',
    steps: [
      {
        id: 'etch_1',
        titleKo: '1. 플라즈마 이온 수직 식각',
        narration:
          '보라색 플라즈마 이온 빛줄기가 위에서 수직으로 떨어져, 감광액이 없는 부분의 산화막만 아래로 곧게 깎입니다.',
        durationSec: 8.0,
        visualPhase: 'etch_plasma_carve',
      },
      {
        id: 'etch_2',
        titleKo: '2. 건식 vs 습식 식각 비교 (언더컷)',
        narration:
          '왼쪽 건식 식각은 아래로만 곧게 깎이지만, 오른쪽 습식 식각은 약액이 감광액 아래 옆으로도 파고드는 언더컷이 생깁니다.',
        durationSec: 9.0,
        visualPhase: 'etch_wet_compare',
      },
      {
        id: 'etch_3',
        titleKo: '3. 산소 플라즈마 애싱 (PR 제거)',
        narration:
          '산소 플라즈마가 역할을 마친 위쪽 감광액을 깨끗이 태워 없애고, 패턴이 새겨진 하늘색 산화막만 남깁니다.',
        durationSec: 7.5,
        visualPhase: 'etch_pr_strip',
      },
    ],
  },
  deposition: DEPOSITION_METHOD_ANIMATIONS.pvd,
  ion_implant: {
    id: 'ion_implant',
    order: 5,
    titleKo: '5. 이온주입 (Ion Implantation)',
    titleEn: 'Ion Beam, Depth Profile & Annealing',
    equipmentKo: '고전류 이온주입기 · RTA 급속 열처리',
    changeSummary:
      '노란 이온 빔이 마스크 밖 실리콘 특정 깊이에 집중 주입된 뒤, 열처리(어닐링)로 결정 배열이 복구되며 N+ 영역이 활성화되었습니다.',
    steps: [
      {
        id: 'ion_1',
        titleKo: '1. 이온 빔 가속 및 비마스크 영역 주입',
        narration:
          '가속된 노란색 불순물 이온들이 빔처럼 날아와, 중앙 게이트 마스크가 가리지 않은 좌우 실리콘 표면에만 깊숙이 박힙니다.',
        durationSec: 8.0,
        visualPhase: 'ion_beam_shoot',
      },
      {
        id: 'ion_2',
        titleKo: '2. 특정 깊이 집중 분포 & 원자 배열 흐트러짐',
        narration:
          '박힌 이온들은 실리콘 내부의 특정 깊이(Rp)에 가장 많이 몰려 분포하며, 충돌 충격으로 주변 실리콘 원자 배열이 일시적으로 흐트러집니다.',
        durationSec: 9.0,
        visualPhase: 'ion_lattice_damage',
      },
      {
        id: 'ion_3',
        titleKo: '3. 어닐링(열처리) · 결정 복구 및 활성화',
        narration:
          '이어서 고온 어닐링 열처리를 하면 흐트러졌던 실리콘 원자 배열이 다시 반듯하게 정렬되고, 주입된 영역이 전기적으로 활성화되며 선명한 색으로 바뀝니다.',
        durationSec: 9.5,
        visualPhase: 'ion_anneal',
      },
    ],
  },
  cmp: {
    id: 'cmp',
    order: 6,
    titleKo: '6. CMP 평탄화 (Planarization)',
    titleEn: 'Chemical Mechanical Polishing',
    equipmentKo: 'CMP 폴리싱 패드 & 슬러리 공급기',
    changeSummary:
      '회전하는 패드와 슬러리가 튀어나온 높은 부분부터 정밀하게 갈아내어 전후 높이 단차가 거울처럼 평평해졌습니다.',
    steps: [
      {
        id: 'cmp_1',
        titleKo: '1. 연마 전 표면 단차 확인',
        narration:
          '소자 위로 막을 쌓으면서 중앙 게이트 위가 언덕처럼 높게 튀어나왔습니다. 왼쪽 비교 그래프처럼 단차가 크면 다음 노광 초점이 흐려집니다.',
        durationSec: 8.5,
        visualPhase: 'cmp_bumpy_ready',
      },
      {
        id: 'cmp_2',
        titleKo: '2. 회전 패드 · 슬러리 하강 및 돌출부 연마',
        narration:
          '화학 약액 슬러리를 뿌리고 회전하는 연마 패드가 내려오면, 가장 높게 튀어나온 중앙 부분부터 우선적으로 깎여 내려갑니다.',
        durationSec: 8.5,
        visualPhase: 'cmp_slurry_polish',
      },
      {
        id: 'cmp_3',
        titleKo: '3. 전후 표면 높이 비교 · 나노 평탄화 완료',
        narration:
          '비교 그래프에서 보이듯 연마 전 울퉁불퉁했던 단차가 사라지고 전체 웨이퍼 표면 높이가 거울처럼 평평하게 맞춰졌습니다.',
        durationSec: 8.0,
        visualPhase: 'cmp_flat_done',
      },
    ],
  },
  metallization: {
    id: 'metallization',
    order: 7,
    titleKo: '7. 금속배선 (구리 다마신 공정)',
    titleEn: 'Copper Dual-Damascene & Multilevel Via',
    equipmentKo: '식각기 · 배리어 스퍼터 · 구리 도금(ECP) · CMP',
    changeSummary:
      '절연막에 홈을 파고 배리어 막과 구리 도금을 넘치게 채운 뒤 CMP로 갈아내어 정밀한 구리 배선과 다층 비아 연결을 완성했습니다.',
    steps: [
      {
        id: 'metal_1',
        titleKo: '1. 절연막 홈(트렌치·비아) 식각',
        narration:
          '구리는 직접 깎기가 어려워 먼저 평탄화된 하늘색 절연막에 배선이 들어갈 홈과 수직 비아 구멍을 식각해 팝니다.',
        durationSec: 7.5,
        visualPhase: 'metal_trench_etch',
      },
      {
        id: 'metal_2',
        titleKo: '2. 얇은 배리어(Barrier) 막 코팅',
        narration:
          '구리 원자가 옆 절연막으로 새어나가지 않도록, 파놓은 홈 벽면과 바닥을 따라 얇은 청록색 배리어 막을 먼저 입힙니다.',
        durationSec: 7.5,
        visualPhase: 'metal_barrier_coat',
      },
      {
        id: 'metal_3',
        titleKo: '3. 구리 도금 과충전 (Overfill)',
        narration:
          '전기화학 구리 도금(ECP)으로 홈과 비아 구멍 안쪽까지 빈틈없이 채우고, 윗면 위로 구리가 넉넉히 넘치도록 덮습니다.',
        durationSec: 8.0,
        visualPhase: 'metal_cu_overfill',
      },
      {
        id: 'metal_4',
        titleKo: '4. CMP로 넘친 구리 연마 · 배선 완성',
        narration:
          '다시 CMP 패드로 윗면에 넘친 구리를 갈아내면 절연막이 드러나면서 파놓은 홈 안에만 정밀한 구리 배선이 남습니다.',
        durationSec: 7.5,
        visualPhase: 'metal_cu_cmp',
      },
      {
        id: 'metal_5',
        titleKo: '5. 다층 구리 배선 & 수직 비아(Via) 연결',
        narration:
          '이 다마신 과정을 반복해 아래층과 위층 구리 배선을 수직 비아 기둥으로 이어주면 수십 층의 입체 회로 고속도로가 완성됩니다.',
        durationSec: 8.0,
        visualPhase: 'metal_multilayer_via',
      },
    ],
  },
  metrology: {
    id: 'metrology',
    order: 8,
    titleKo: '8. 계측 · 검사 (Metrology)',
    titleEn: 'CD-SEM & Overlay Inspection',
    equipmentKo: 'CD-SEM & 광학 검사기',
    changeSummary:
      '전자빔 스캔을 통해 배선 폭(CD)과 층별 두께·정렬이 설계 규격에 부합함을 검증했습니다.',
    steps: [
      {
        id: 'met_1',
        titleKo: '비파괴 전자빔 스캔',
        narration:
          '완성된 미세 구조를 부수지 않고 위에서 전자빔을 좌우로 훑으며 구리 배선과 절연막 상태를 촬영합니다.',
        durationSec: 8.0,
        visualPhase: 'metrology_laser_scan',
      },
      {
        id: 'met_2',
        titleKo: '선폭 및 정렬 오차 검증',
        narration:
          '회로 선폭과 층간 정렬 오차가 모두 기준치 안으로 확인되어 다음 전기 검사 단계로 합격했습니다.',
        durationSec: 7.5,
        visualPhase: 'metrology_cd_verify',
      },
    ],
  },
  eds_test: {
    id: 'eds_test',
    order: 9,
    titleKo: '9. EDS 테스트 (Electrical Die Sorting)',
    titleEn: 'Probe Card Contact & Wafer Map Sorting',
    equipmentKo: '웨이퍼 프로버 & 프로브 카드',
    changeSummary:
      '프로브 카드 탐침이 칩 패드에 닿아 전기 신호를 시험하고, 웨이퍼 위 칩마다 양품(초록)과 불량(빨강)이 구분되었습니다.',
    steps: [
      {
        id: 'eds_1',
        titleKo: '1. 프로브 카드 바늘 하강 · 칩 패드 접촉',
        narration:
          '머리카락보다 가는 금속 바늘이 달린 프로브 카드가 웨이퍼 위로 내려와 각 칩(Die)의 금속 패드에 정확히 닿습니다.',
        durationSec: 7.5,
        visualPhase: 'eds_probe_descend',
      },
      {
        id: 'eds_2',
        titleKo: '2. 전기 신호 인가 및 동작 검사',
        narration:
          '탐침 바늘이 패드에 닿는 순간 밝은 전기 신호가 칩 내부 회로로 흘러 들어가 정상 동작 여부를 빠르게 측정합니다.',
        durationSec: 7.5,
        visualPhase: 'eds_signal_flow',
      },
      {
        id: 'eds_3',
        titleKo: '3. 칩별 양품(초록) · 불량(빨강) 판정',
        narration:
          '전기 신호 시험을 통과한 칩은 초록색 양품, 결함이 발견된 칩은 빨간색 불량으로 표시되어 웨이퍼 맵이 완성됩니다.',
        durationSec: 8.0,
        visualPhase: 'eds_wafer_map_grade',
      },
    ],
  },
  packaging: {
    id: 'packaging',
    order: 10,
    titleKo: '10. 패키징 (Packaging & Final Test)',
    titleEn: 'Dicing, Die Attach, Wire Bonding & Molding',
    equipmentKo: '다이싱 쏘 · 다이 본더 · 와이어 본더 · 몰딩기',
    changeSummary:
      '다이싱 블레이드로 자른 양품 칩을 기판에 붙이고 금선 와이어 본딩 후 검은 몰딩 수지로 덮어 완제품 반도체를 완성했습니다.',
    steps: [
      {
        id: 'pack_1',
        titleKo: '1. 다이싱 블레이드 웨이퍼 절단',
        narration:
          '고속 회전하는 다이아몬드 다이싱 블레이드가 절단선을 따라 웨이퍼를 개별 칩(Die) 단위로 정밀하게 잘라냅니다.',
        durationSec: 7.5,
        visualPhase: 'pack_dicing',
      },
      {
        id: 'pack_2',
        titleKo: '2. 양품 칩 픽업 및 기판 부착 (Die Attach)',
        narration:
          '잘라낸 양품 칩 하나를 집어 올려 아래쪽 초록색 패키지 기판 중앙에 접착 필름으로 단단히 붙여 고정합니다.',
        durationSec: 7.5,
        visualPhase: 'pack_die_mount',
      },
      {
        id: 'pack_3',
        titleKo: '3. 금선(Au) 아치형 와이어 본딩',
        narration:
          '칩 가장자리 패드와 기판 단자를 가느다란 금빛 와이어로 아치 모양을 그리며 연결해 외부와 신호가 통하게 합니다.',
        durationSec: 7.5,
        visualPhase: 'pack_wire_bond',
      },
      {
        id: 'pack_4',
        titleKo: '4. 검은 에폭시 몰딩(EMC) 밀봉 완성',
        narration:
          '마지막으로 검은 몰딩 수지(EMC)가 칩과 금선을 안전하게 덮어 충격과 습기를 막아주는 완제품 칩 패키지가 탄생했습니다.',
        durationSec: 8.5,
        visualPhase: 'pack_emc_mold',
      },
    ],
  },
  transistor_ending: {
    id: 'transistor_ending',
    order: 11,
    titleKo: '엔딩: 완성된 트랜지스터 (MOSFET)',
    titleEn: 'Finished Transistor Structure & Electron Flow',
    equipmentKo: '완제품 칩 내부 · 나노스케일 트랜지스터',
    changeSummary:
      '산화·포토·식각·증착·이온주입 공정으로 만든 부품들이 하나로 모여, 게이트 전압을 켜면 전자가 흐르는 트랜지스터 스위치가 완성되었습니다!',
    steps: [
      {
        id: 'tr_1',
        titleKo: '1. 완성된 칩 속 나노 트랜지스터 구조',
        narration:
          '방금 완성한 검은 패키지 칩 안으로 다시 확대해 들어왔습니다. 여기 놓인 트랜지스터 하나가 컴퓨터 연산을 담당하는 핵심 스위치입니다.',
        durationSec: 8.0,
        visualPhase: 'transistor_parts',
      },
      {
        id: 'tr_2',
        titleKo: '2. 5대 핵심 부품과 제작 공정 연결',
        narration:
          '게이트 산화막은 산화 공정, 게이트는 증착·포토·식각 공정, 양옆 소스와 드레인은 이온주입 공정에서 만들어져 하나의 소자로 모였습니다.',
        durationSec: 9.0,
        visualPhase: 'transistor_process_map',
      },
      {
        id: 'tr_3',
        titleKo: '3. 게이트 전압 스위치로 전자 흐름 제어',
        narration:
          '이제 아래쪽 게이트 전압 켜기 스위치를 눌러 보세요! 게이트 아래에 채널 길이 열리면서 파란 전자가 소스에서 드레인으로 힘차게 흘러갑니다.',
        durationSec: 8.5,
        visualPhase: 'transistor_gate_ready',
      },
    ],
  },
};

export function getProcessAnimationDef(
  processId: SimulationProcessId,
  depositionMethod: DepositionMethodId = 'pvd'
): ProcessAnimationDef {
  if (processId === 'deposition') {
    return DEPOSITION_METHOD_ANIMATIONS[depositionMethod];
  }
  return PROCESS_ANIMATIONS[processId];
}

/**
 * 현재까지 완료된 공정들을 바탕으로 누적 3D 웨이퍼 단면 상태를 계산합니다.
 */
export function getCumulativeWaferState(
  completedBays: FabBayId[],
  packagingCompleted: boolean
): CumulativeWaferState {
  const has = (id: FabBayId) => completedBays.includes(id);

  const cleaning = has('cleaning');
  const photo = has('photo');
  const etching = has('etching');
  const deposition = has('deposition');
  const ionImplant = has('ion_implant');
  const cmp = has('cmp');
  const metallization = has('metallization');
  const metrology = has('metrology');
  const eds = has('eds_test');

  return {
    cleaned: cleaning,
    hasBaseDielectric:
      photo ||
      etching ||
      deposition ||
      ionImplant ||
      cmp ||
      metallization ||
      metrology ||
      eds ||
      packagingCompleted,
    hasPhotoresist:
      photo &&
      !etching &&
      !deposition &&
      !ionImplant &&
      !cmp &&
      !metallization &&
      !packagingCompleted,
    photoresistPatterned: photo && !etching,
    etchedGate:
      etching ||
      deposition ||
      ionImplant ||
      cmp ||
      metallization ||
      metrology ||
      eds ||
      packagingCompleted,
    depositedConformal:
      deposition ||
      ionImplant ||
      cmp ||
      metallization ||
      metrology ||
      eds ||
      packagingCompleted,
    ionDoped:
      ionImplant ||
      cmp ||
      metallization ||
      metrology ||
      eds ||
      packagingCompleted,
    cmpPlanarized:
      cmp || metallization || metrology || eds || packagingCompleted,
    metallized: metallization || metrology || eds || packagingCompleted,
    metrologyChecked: metrology || eds || packagingCompleted,
    edsTested: eds || packagingCompleted,
    packaged: packagingCompleted,
  };
}

/**
 * 특정 공정(processId) 시뮬레이션 시작 직전의 누적 웨이퍼 상태를 반환합니다.
 */
export function getPriorStateForSimulation(
  processId: SimulationProcessId,
  completedBays: FabBayId[]
): CumulativeWaferState {
  const targetIdx = SIMULATION_PROCESS_ORDER.indexOf(processId);
  const completedBefore = completedBays.filter((id) => {
    const idx = SIMULATION_PROCESS_ORDER.indexOf(id);
    return idx >= 0 && idx < targetIdx;
  });

  const base = getCumulativeWaferState(completedBefore, false);

  if (processId === 'cleaning') {
    return {
      cleaned: false,
      hasBaseDielectric: false,
      hasPhotoresist: false,
      photoresistPatterned: false,
      etchedGate: false,
      depositedConformal: false,
      ionDoped: false,
      cmpPlanarized: false,
      metallized: false,
      metrologyChecked: false,
      edsTested: false,
      packaged: false,
    };
  }

  if (processId === 'oxidation') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: false,
      hasPhotoresist: false,
      photoresistPatterned: false,
      etchedGate: false,
    };
  }

  if (processId === 'photo') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      photoresistPatterned: false,
    };
  }

  if (processId === 'etching') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: true,
      photoresistPatterned: true,
      etchedGate: false,
    };
  }

  if (processId === 'deposition') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      etchedGate: true,
      depositedConformal: false,
    };
  }

  if (processId === 'ion_implant') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      etchedGate: true,
      depositedConformal: true,
      ionDoped: false,
    };
  }

  if (processId === 'cmp') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      etchedGate: true,
      depositedConformal: true,
      ionDoped: base.ionDoped || completedBefore.includes('ion_implant'),
      cmpPlanarized: false,
    };
  }

  if (processId === 'metallization') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      etchedGate: true,
      depositedConformal: true,
      ionDoped: base.ionDoped || completedBefore.includes('ion_implant'),
      cmpPlanarized: true,
      metallized: false,
    };
  }

  if (processId === 'metrology') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      etchedGate: true,
      depositedConformal: true,
      ionDoped: base.ionDoped || completedBefore.includes('ion_implant'),
      cmpPlanarized: true,
      metallized: true,
    };
  }

  if (processId === 'eds_test') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      etchedGate: true,
      depositedConformal: true,
      ionDoped: base.ionDoped || completedBefore.includes('ion_implant'),
      cmpPlanarized: true,
      metallized: true,
      metrologyChecked: true,
    };
  }

  if (processId === 'packaging') {
    return {
      ...base,
      cleaned: true,
      hasBaseDielectric: true,
      hasPhotoresist: false,
      etchedGate: true,
      depositedConformal: true,
      ionDoped: base.ionDoped || completedBefore.includes('ion_implant'),
      cmpPlanarized: true,
      metallized: true,
      metrologyChecked: true,
      edsTested: true,
      packaged: false,
    };
  }

  return {
    ...base,
    cleaned: true,
    hasBaseDielectric: true,
    hasPhotoresist: false,
    etchedGate: true,
    depositedConformal: true,
    ionDoped: true,
    cmpPlanarized: true,
    metallized: true,
    metrologyChecked: true,
    edsTested: true,
    packaged: true,
  };
}
