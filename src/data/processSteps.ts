/**
 * 반도체 클린룸(Cleanroom Fab) 3D 체험 실습 중앙 데이터 파일
 * 공정 이름, 순서, 설명, 퀴즈, 수치, 환경 정보 카드, 캐릭터 커스터마이징 옵션을 한곳에서 관리합니다.
 */

import type { ChampionId } from './champions';

export type HairStyleId = 'short' | 'long' | 'tied';

export interface SkinToneOption {
  id: string;
  label: string;
  color: string;
  blushColor: string;
}

export interface HairStyleOption {
  id: HairStyleId;
  label: string;
  englishLabel: string;
}

export interface HairColorOption {
  id: string;
  label: string;
  color: string;
}

export interface CharacterProfile {
  name: string;
  skinToneId: string;
  hairStyle: HairStyleId;
  hairColorId: string;
  championId?: ChampionId;
  customSuitColorId?: string;
}

export type GowningItemId =
  | 'slippers'
  | 'hairnet'
  | 'mask'
  | 'hood'
  | 'smock'
  | 'boots'
  | 'gloves';

export interface GowningStep {
  order: number;
  id: GowningItemId;
  nameKo: string;
  nameEn: string;
  shortRule: string;
  detailDescription: string;
  wrongOrderReason: string;
  shelfColor: string;
  accentColor: string;
}

export interface ProhibitedQuizItem {
  id: string;
  nameKo: string;
  nameEn: string;
  allowed: boolean; // true = O (반입 가능), false = X (반입 금지)
  reason: string;
  categoryHint: string;
}

export interface FabStage {
  id: string;
  order: number;
  nameKo: string;
  nameEn: string;
  shortDesc: string;
  isImplemented: boolean;
}

export type FabBayId =
  | 'cleaning'
  | 'deposition'
  | 'photo'
  | 'etching'
  | 'ion_implant'
  | 'cmp'
  | 'metallization'
  | 'metrology'
  | 'eds_test';

export interface FabBayDefinition {
  order: number;
  id: FabBayId;
  nameKo: string;
  nameEn: string;
  equipmentName: string;
  shortDesc: string;
  detailExplanation: string;
  keyParamLabel: string;
  keyParamValue: string;
  waferLayerTitle: string;
  waferLayerDesc: string;
  wrongOrderHint: string;
  side: 'west' | 'north' | 'east' | 'south';
  bayCenter: [number, number, number];
  loadPortPos: [number, number, number];
  floorNumPos: [number, number, number];
  equipmentPos: [number, number, number];
  themeColor: string;
  isYellowLight?: boolean;
}

export interface EnvMetricItem {
  id: string;
  labelKo: string;
  labelEn: string;
  value: string;
  note: string;
}

export interface CleanroomInfoCard {
  id: 'cleanliness' | 'positive_pressure' | 'humidity' | 'esd' | 'conduct';
  titleKo: string;
  titleEn: string;
  headline: string;
  summary: string;
  bullets: string[];
  sampleValueLabel: string;
  accentColor: string;
}

export interface MissionDefinition {
  id: string;
  title: string;
  subtitle: string;
}

export const CHARACTER_OPTIONS = {
  skinTones: [
    { id: 'porcelain', label: '밝은 살구빛', color: '#FDE2D0', blushColor: '#F6A6A6' },
    { id: 'warm_peach', label: '따뜻한 피치', color: '#F5C9AA', blushColor: '#EE9595' },
    { id: 'honey', label: '부드러운 허니', color: '#E2AC84', blushColor: '#DE7F7F' },
    { id: 'caramel', label: '건강한 캐러멜', color: '#C1865E', blushColor: '#C96C6C' },
  ] satisfies SkinToneOption[],

  hairStyles: [
    { id: 'short', label: '짧은 머리', englishLabel: 'Short Hair' },
    { id: 'long', label: '긴 머리', englishLabel: 'Long Hair' },
    { id: 'tied', label: '묶은 머리', englishLabel: 'Tied Hair' },
  ] satisfies HairStyleOption[],

  hairColors: [
    { id: 'espresso', label: '다크 브라운', color: '#3E2A23' },
    { id: 'charcoal', label: '소프트 블랙', color: '#272932' },
    { id: 'chestnut', label: '체스트넛', color: '#784830' },
    { id: 'milk_tea', label: '밀크티 베이지', color: '#C9A47C' },
    { id: 'slate_blue', label: '애쉬 네이비', color: '#4A5B7C' },
  ] satisfies HairColorOption[],
};

export const FAB_PROCESS_STAGES: FabStage[] = [
  {
    id: 'gowning',
    order: 1,
    nameKo: '방진복',
    nameEn: 'Gowning',
    shortDesc: '탈의실(Gowning Room)에서 위에서 아래 순서로 방진복을 착용하고 반입 물품을 점검합니다.',
    isImplemented: true,
  },
  {
    id: 'air_shower',
    order: 2,
    nameKo: '에어샤워',
    nameEn: 'Air Shower',
    shortDesc: '인터락(Interlock) 출입문을 거쳐 15초간 고압 청정 공기로 미세 먼지(Particle)를 제거합니다.',
    isImplemented: true,
  },
  {
    id: 'cleaning',
    order: 3,
    nameKo: '세정',
    nameEn: 'Cleaning',
    shortDesc: '실리콘 웨이퍼(Silicon Wafer) 표면의 유기물·미세 먼지를 초순수(UPW)와 약액으로 세정합니다.',
    isImplemented: true,
  },
  {
    id: 'photo',
    order: 4,
    nameKo: '포토',
    nameEn: 'Photolithography',
    shortDesc: '노란 조명(Yellow Light) 유리 구역 안에서 감광액(PR)을 도포하고 회로 패턴을 노광(Exposure)합니다.',
    isImplemented: true,
  },
  {
    id: 'etching',
    order: 5,
    nameKo: '식각',
    nameEn: 'Etching',
    shortDesc: '플라즈마(Plasma)를 이용해 노광된 패턴 외의 영역을 정밀하게 깎아냅니다.',
    isImplemented: true,
  },
  {
    id: 'deposition',
    order: 6,
    nameKo: '증착',
    nameEn: 'Deposition',
    shortDesc: 'CVD/PVD/ALD 공정으로 웨이퍼 위에 절연막·전도성 박막을 균일하게 쌓습니다.',
    isImplemented: true,
  },
  {
    id: 'ion_implant',
    order: 7,
    nameKo: '이온주입',
    nameEn: 'Ion Implantation',
    shortDesc: '고에너지 이온 빔을 웨이퍼에 주입해 반도체가 전기를 띠도록 도핑(Doping)합니다.',
    isImplemented: true,
  },
  {
    id: 'cmp',
    order: 8,
    nameKo: 'CMP',
    nameEn: 'CMP',
    shortDesc: '화학적·기계적 연마(Chemical Mechanical Polishing)로 울퉁불퉁한 웨이퍼 표면을 매끄럽게 평탄화합니다.',
    isImplemented: true,
  },
  {
    id: 'metallization',
    order: 9,
    nameKo: '금속배선',
    nameEn: 'Metallization',
    shortDesc: '수억 개의 소자들을 구리·알루미늄 배선으로 연결해 전기 신호 통로를 만듭니다.',
    isImplemented: true,
  },
  {
    id: 'metrology',
    order: 10,
    nameKo: '계측/검사',
    nameEn: 'Metrology',
    shortDesc: '선폭(CD)·두께·결함(Defect)을 초정밀 광학/전자현미경으로 검사합니다.',
    isImplemented: true,
  },
  {
    id: 'eds_test',
    order: 11,
    nameKo: 'EDS 테스트',
    nameEn: 'EDS Test',
    shortDesc: '완성된 웨이퍼의 각 칩(Die)에 전기 신호를 인가해 양품/불량을 판별합니다.',
    isImplemented: true,
  },
  {
    id: 'packaging',
    order: 12,
    nameKo: '패키징',
    nameEn: 'Packaging',
    shortDesc: '웨이퍼를 잘라(다이싱) 칩을 기판에 붙이고 배선·몰딩 후 최종 완제품 칩을 테스트합니다.',
    isImplemented: true,
  },
];

/**
 * 정사각형 클린룸 실습실 (20m × 20m, X: -10..10, Z: -22.3..-2.3)
 * 벽을 따라 시계 방향으로 1~10번 장비를 배치합니다:
 * 1. 세정 → 2. 포토(유리 칸막이·노란 조명) → 3. 식각 → 4. 증착 → 5. 이온주입 → 6. CMP → 7. 금속배선 → 8. 검사 → 9. EDS → 10. 패키징
 */
export const FAB_BAYS: FabBayDefinition[] = [
  {
    order: 1,
    id: 'cleaning',
    nameKo: '세정',
    nameEn: 'Wafer Cleaning',
    equipmentName: '초순수 세정 장비 (Wet Cleaning Station)',
    shortDesc: '웨이퍼 25장 표면의 미세 먼지와 자연 산화막을 깨끗이 씻어냅니다.',
    detailExplanation:
      '공정 전 웨이퍼 표면에 남아 있는 작은 입자나 유기 오염물은 이후 패턴·박막 불량의 원인이 됩니다. 초순수(UPW)와 세정액을 사용해 원자 수준으로 깨끗한 실리콘 표면을 만듭니다.',
    keyParamLabel: '초순수(UPW) 비저항 (예시값)',
    keyParamValue: '18.2 MΩ·cm · 회전 속도 1,200 RPM',
    waferLayerTitle: '1단계 · 초청정 실리콘 기판 (Clean Si Wafer)',
    waferLayerDesc: '표면 불순물과 자연 산화막이 완벽히 제거된 고순도 단결정 실리콘(Si) 상태입니다.',
    wrongOrderHint: '가장 먼저 1번 세정 장비에서 웨이퍼를 깨끗이 씻어야 다음 공정이 들뜨지 않아요!',
    side: 'west',
    bayCenter: [-8.0, 0, -8.2],
    loadPortPos: [-7.3, 0, -8.2],
    floorNumPos: [-6.0, 0, -8.2],
    equipmentPos: [-8.8, 0, -8.2],
    themeColor: '#38BDF8',
  },
  {
    order: 2,
    id: 'photo',
    nameKo: '포토 (노란 조명)',
    nameEn: 'Photolithography',
    equipmentName: '트랙 & 노광 스캐너 (Track & ArF/EUV Scanner)',
    shortDesc: '유리 칸막이 안 노란 조명 아래에서 감광액(PR)을 바르고 회로를 그립니다.',
    detailExplanation:
      '포토 구역은 감광액(Photoresist, PR)이 일반 형광등의 파란빛·자외선에 미리 반응하지 않도록 500nm 이하 파장을 차단한 노란 조명(Yellow Light)을 사용합니다. 마스크 패턴을 빛으로 축소 투영(노광 Exposure)합니다.',
    keyParamLabel: '광원 파장 / 노광 에너지 (예시값)',
    keyParamValue: 'ArF 193 nm (또는 EUV 13.5 nm) · 32 mJ/cm²',
    waferLayerTitle: '2단계 · 감광액(PR) 회로 패턴 (Photoresist Pattern)',
    waferLayerDesc: '노광(Exposure)과 현상(Develop)을 거쳐 웨이퍼 위에 초미세 회로 마스크 패턴이 형성되었습니다.',
    wrongOrderHint: '세정을 마쳤다면 유리 칸막이 안 2번 포토(옐로우 룸)로 들어가 회로 패턴을 그려야 해요!',
    side: 'west',
    bayCenter: [-7.2, 0, -18.0],
    loadPortPos: [-7.2, 0, -18.0],
    floorNumPos: [-5.9, 0, -18.0],
    equipmentPos: [-8.7, 0, -18.0],
    themeColor: '#F59E0B',
    isYellowLight: true,
  },
  {
    order: 3,
    id: 'etching',
    nameKo: '식각',
    nameEn: 'Plasma Etching',
    equipmentName: '고밀도 플라즈마 식각기 (ICP Etcher)',
    shortDesc: '감광액이 덮이지 않은 부분을 플라즈마로 정밀하게 깎아냅니다.',
    detailExplanation:
      '포토 공정에서 만든 PR 패턴을 방패(Mask) 삼아, 활성화된 플라즈마 이온으로 아래쪽을 수직 방향으로 정밀하게 깎아(Anisotropic Etching) 실제 회로 구조를 만듭니다.',
    keyParamLabel: 'RF 플라즈마 출력 (예시값)',
    keyParamValue: '800 W · 식각 선택비 15:1',
    waferLayerTitle: '3단계 · 식각된 미세 트렌치 패턴 (Etched Pattern)',
    waferLayerDesc: '패턴대로 수직 식각되고 감광액이 제거(Strip)되어 입체 회로 골격이 드러났습니다.',
    wrongOrderHint: '포토 공정으로 회로 패턴을 그린 뒤, 3번 식각 장비에서 패턴대로 깎아내야 해요!',
    side: 'north',
    bayCenter: [-1.4, 0, -20.2],
    loadPortPos: [-1.4, 0, -19.6],
    floorNumPos: [-1.4, 0, -18.3],
    equipmentPos: [-1.4, 0, -21.1],
    themeColor: '#F43F5E',
  },
  {
    order: 4,
    id: 'deposition',
    nameKo: '증착',
    nameEn: 'Thin-Film Deposition',
    equipmentName: '스퍼터링 & 플라즈마 증착기 (PVD · CVD · ALD)',
    shortDesc: '웨이퍼 위에 균일한 절연막(SiO₂)과 전도성 박막을 얇게 입힙니다.',
    detailExplanation:
      '진공 챔버 안에서 스퍼터링(PVD)·화학기상증착(CVD)·원자층증착(ALD)으로 실리콘 웨이퍼와 식각 패턴 표면에 나노미터(nm) 두께의 절연막(SiO₂)과 박막을 균일하게 쌓아 올립니다.',
    keyParamLabel: '증착 두께 / 압력 (예시값)',
    keyParamValue: '박막 12 nm · 챔버 5.0 mTorr',
    waferLayerTitle: '4단계 · 절연 산화막 & 박막 (SiO₂ + Dielectric Layer)',
    waferLayerDesc: '식각 구조 위에 전기를 차단·제어하는 균일한 산화막(SiO₂)과 박막이 증착되었습니다.',
    wrongOrderHint: '식각을 마쳤다면 4번 증착 장비에서 절연막·박막을 입혀주세요!',
    side: 'north',
    bayCenter: [2.8, 0, -20.2],
    loadPortPos: [2.8, 0, -19.6],
    floorNumPos: [2.8, 0, -18.3],
    equipmentPos: [2.8, 0, -21.1],
    themeColor: '#818CF8',
  },
  {
    order: 5,
    id: 'ion_implant',
    nameKo: '이온주입',
    nameEn: 'Ion Implantation',
    equipmentName: '고전류 이온주입기 (High-Current Implanter)',
    shortDesc: '붕소(B)·인(P) 이온을 가속해 웨이퍼에 쏘아 트랜지스터 성질을 부여합니다.',
    detailExplanation:
      '순수 실리콘은 전기가 잘 통하지 않습니다. 이온주입(Ion Implantation)으로 P형/N형 불순물 이온을 정확한 깊이와 농도로 쏘아 넣어 전류가 흐르고 멈추는 트랜지스터 영역을 만듭니다.',
    keyParamLabel: '가속 에너지 / 도즈 (예시값)',
    keyParamValue: '45 keV · Dose 5×10¹⁵ ions/cm²',
    waferLayerTitle: '5단계 · N+/P+ 도핑 영역 (Ion Doped Junction)',
    waferLayerDesc: '실리콘 내부에 불순물 이온이 주입되어 소스/드레인(Source/Drain) 반도체 접합이 완성되었습니다.',
    wrongOrderHint: '증착 후 5번 이온주입 장비에서 반도체 불순물 도핑을 진행해 주세요!',
    side: 'north',
    bayCenter: [7.0, 0, -20.2],
    loadPortPos: [7.0, 0, -19.6],
    floorNumPos: [7.0, 0, -18.3],
    equipmentPos: [7.0, 0, -21.1],
    themeColor: '#A855F7',
  },
  {
    order: 6,
    id: 'cmp',
    nameKo: 'CMP',
    nameEn: 'Chemical Mechanical Polishing',
    equipmentName: '화학·기계적 연마기 (CMP Polisher)',
    shortDesc: '슬러리(Slurry)와 연마 패드로 울퉁불퉁한 웨이퍼 표면을 거울처럼 평탄화합니다.',
    detailExplanation:
      '여러 층을 쌓다 보면 웨이퍼 표면에 단차가 생겨 다음 노광 초점이 흐려집니다. 화학적 반응(Slurry)과 물리적 연마(Pad)를 동시에 적용하는 CMP로 표면을 나노 수준으로 평평하게 만듭니다.',
    keyParamLabel: '연마 압력 / 균일도 (예시값)',
    keyParamValue: '2.4 psi · 평탄도 오차 < 3%',
    waferLayerTitle: '6단계 · 평탄화 층간 절연막 (Planarized ILD)',
    waferLayerDesc: '금속 배선을 올리기 전, 층간 절연막(ILD)의 높낮이 단차가 완벽하게 평탄화되었습니다.',
    wrongOrderHint: '이온주입 후에는 6번 CMP 장비에서 웨이퍼 표면을 매끄럽게 평탄화해야 배선을 올릴 수 있어요!',
    side: 'east',
    bayCenter: [8.0, 0, -15.8],
    loadPortPos: [7.3, 0, -15.8],
    floorNumPos: [6.0, 0, -15.8],
    equipmentPos: [8.8, 0, -15.8],
    themeColor: '#14B8A6',
  },
  {
    order: 7,
    id: 'metallization',
    nameKo: '금속배선',
    nameEn: 'Metallization',
    equipmentName: '구리 배선 증착·도금 설비 (Cu ECP & PVD)',
    shortDesc: '수직 비아(Via)와 구리·알루미늄 배선으로 각 트랜지스터를 전기적으로 연결합니다.',
    detailExplanation:
      '완성된 수십억 개의 메모리 셀과 트랜지스터가 서로 신호를 주고받으려면 도로(배선)가 필요합니다. 구리(Cu)와 알루미늄(Al)을 채워 다층 금속 배선을 완성합니다.',
    keyParamLabel: '배선 비저항 / 다층 구조 (예시값)',
    keyParamValue: 'Cu 1.7 μΩ·cm · 다층 메탈 배선',
    waferLayerTitle: '7단계 · 다층 구리 금속 배선 (Cu Interconnect)',
    waferLayerDesc: '트랜지스터와 소자를 잇는 다층 구리 배선 및 보호막(Passivation)이 형성되었습니다.',
    wrongOrderHint: '평탄화(CMP)가 끝났으니 7번 금속배선 장비에서 전기 회로를 연결해 주세요!',
    side: 'east',
    bayCenter: [8.0, 0, -11.4],
    loadPortPos: [7.3, 0, -11.4],
    floorNumPos: [6.0, 0, -11.4],
    equipmentPos: [8.8, 0, -11.4],
    themeColor: '#F97316',
  },
  {
    order: 8,
    id: 'metrology',
    nameKo: '검사',
    nameEn: 'Metrology & Inspection',
    equipmentName: 'CD-SEM & 광학 결함 검사기 (Inspector)',
    shortDesc: '초정밀 전자현미경으로 회로 선폭(CD)과 결함(Defect) 여부를 검사합니다.',
    detailExplanation:
      '공정이 끝난 웨이퍼의 회로 선폭(Critical Dimension)이 설계 규격에 맞는지, 미세한 단선·합선 결함은 없는지 광학 센서와 주사전자현미경(CD-SEM)으로 정밀 계측합니다.',
    keyParamLabel: '측정 해상도 / 검출 한계 (예시값)',
    keyParamValue: '선폭 오차 ±0.5 nm · 결함 검출 15 nm',
    waferLayerTitle: '8단계 · 정밀 계측·결함 검사 완료 (Inspection Verified)',
    waferLayerDesc: '전체 25장 웨이퍼의 선폭(CD) 및 박막 두께 계측을 통과한 상태입니다.',
    wrongOrderHint: '금속배선까지 완성한 뒤 8번 검사 장비에서 품질을 확인해야 해요!',
    side: 'east',
    bayCenter: [8.0, 0, -7.0],
    loadPortPos: [7.3, 0, -7.0],
    floorNumPos: [6.0, 0, -7.0],
    equipmentPos: [8.8, 0, -7.0],
    themeColor: '#0EA5E9',
  },
  {
    order: 9,
    id: 'eds_test',
    nameKo: 'EDS',
    nameEn: 'Electrical Die Sorting',
    equipmentName: '웨이퍼 프로버 & 테스터 (Wafer Prober & ATE)',
    shortDesc: '웨이퍼 상의 개별 칩(Die)에 전기 프로브를 대어 양품 여부를 최종 판별합니다.',
    detailExplanation:
      'EDS(Electrical Die Sorting)는 패키징 전 웨이퍼 상태에서 수많은 미세 탐침(Probe Card)을 칩 패드에 접촉해 읽기·쓰기 동작과 수율(Yield)을 검사하는 마지막 전공정 테스트입니다.',
    keyParamLabel: '프로브 테스트 수율 (예시값)',
    keyParamValue: '웨이퍼 25장 테스트 완료 · 수율 96.4%',
    waferLayerTitle: '9단계 · EDS 테스트 완료 (Final Tested Good Die)',
    waferLayerDesc: '모든 메모리 셀 전기 테스트를 통과해 10번 패키징 공정으로 출하할 준비가 끝난 반도체 웨이퍼입니다!',
    wrongOrderHint: '검사를 통과한 웨이퍼만 9번 EDS 테스트 장비에서 전기 검사를 받을 수 있어요!',
    side: 'south',
    bayCenter: [6.8, 0, -4.4],
    loadPortPos: [6.8, 0, -5.0],
    floorNumPos: [6.8, 0, -6.3],
    equipmentPos: [6.8, 0, -3.5],
    themeColor: '#10B981',
  },
];

export const PACKAGING_STATION = {
  order: 10,
  id: 'packaging' as const,
  nameKo: '패키징',
  nameEn: 'Packaging & Final Test',
  equipmentName: '다이싱 · 본딩 · 몰딩 · 최종 테스터',
  shortDesc: '웨이퍼를 잘라 칩을 기판에 붙이고 배선·몰딩 후 최종 완제품을 테스트합니다.',
  side: 'south' as const,
  bayCenter: [3.4, 0, -4.4] as [number, number, number],
  loadPortPos: [3.4, 0, -5.0] as [number, number, number],
  floorNumPos: [3.4, 0, -6.3] as [number, number, number],
  equipmentPos: [3.4, 0, -3.5] as [number, number, number],
  themeColor: '#6366F1',
};

export interface CleanroomStationSummary {
  order: number;
  id: FabBayId | 'packaging';
  nameKo: string;
  nameEn: string;
  side: 'west' | 'north' | 'east' | 'south';
  loadPortPos: [number, number, number];
  floorNumPos: [number, number, number];
  equipmentPos: [number, number, number];
  themeColor: string;
  isYellowLight?: boolean;
}

export const CLEANROOM_ALL_STATIONS: CleanroomStationSummary[] = [
  ...FAB_BAYS.map((b) => ({
    order: b.order,
    id: b.id,
    nameKo: b.nameKo,
    nameEn: b.nameEn,
    side: b.side,
    loadPortPos: b.loadPortPos,
    floorNumPos: b.floorNumPos,
    equipmentPos: b.equipmentPos,
    themeColor: b.themeColor,
    isYellowLight: b.isYellowLight,
  })),
  {
    order: PACKAGING_STATION.order,
    id: PACKAGING_STATION.id,
    nameKo: PACKAGING_STATION.nameKo,
    nameEn: PACKAGING_STATION.nameEn,
    side: PACKAGING_STATION.side,
    loadPortPos: PACKAGING_STATION.loadPortPos,
    floorNumPos: PACKAGING_STATION.floorNumPos,
    equipmentPos: PACKAGING_STATION.equipmentPos,
    themeColor: PACKAGING_STATION.themeColor,
  },
];

/**
 * 클린룸 벽면 실시간 환경 패널 수치 (모든 수치는 예시값)
 */
export const CLEANROOM_ENV_METRICS: EnvMetricItem[] = [
  {
    id: 'iso_class',
    labelKo: '청정도 등급',
    labelEn: 'ISO Class',
    value: 'ISO Class 5 (Class 100)',
    note: '예시값 · 1ft³당 0.5μm 이상 입자 100개 이하',
  },
  {
    id: 'temperature',
    labelKo: '실내 온도',
    labelEn: 'Temperature',
    value: '22.0 ± 0.1 ℃',
    note: '예시값 · 열팽창 및 노광 초점 오차 방지',
  },
  {
    id: 'humidity',
    labelKo: '상대 습도',
    labelEn: 'Humidity',
    value: '45.0 ± 1.0 %RH',
    note: '예시값 · 정전기(ESD) 및 부식 동시 억제',
  },
  {
    id: 'pressure',
    labelKo: '실내 양압',
    labelEn: 'Positive Pressure',
    value: '+15.0 Pa',
    note: '예시값 · 외부 오염 공기 역류 차단',
  },
];

/**
 * 클린룸 환경 원리 정보 카드 (청정도, 양압, 습도 관리, 정전기 대책)
 */
export const CLEANROOM_INFO_CARDS: CleanroomInfoCard[] = [
  {
    id: 'cleanliness',
    titleKo: '청정도 (Cleanliness)',
    titleEn: 'Particle & FFU Downflow',
    headline: '클린룸에서 먼지를 가장 많이 만드는 것은 사람입니다!',
    summary:
      '반도체 회로는 머리카락 굵기의 수만 분의 1 수준인 나노미터(nm) 단위입니다. 눈에 보이지 않는 작은 먼지(Particle) 하나만 웨이퍼에 떨어져도 회로가 끊어지거나 합선됩니다.',
    bullets: [
      '클린룸에서 발생하는 먼지의 약 70~80%는 사람(피부 각질·머리카락·호흡 비말·일반 의류 섬유)에서 나옵니다. 그래서 방진복 착용과 에어샤워가 필수입니다.',
      '천장의 FFU(Fan Filter Unit · HEPA/ULPA 필터)가 99.995% 이상 걸러낸 초청정 공기를 위에서 아래로(Downflow) 흘려보내 먼지가 바닥 격자로 바로 빠져나가게 합니다.',
    ],
    sampleValueLabel: '예시값: ISO Class 5 (Class 100)',
    accentColor: '#0284C7',
  },
  {
    id: 'positive_pressure',
    titleKo: '양압 (Positive Pressure)',
    titleEn: 'Airflow Pressure Cascade',
    headline: '문틈으로도 바깥 먼지가 못 들어오게 공기를 바깥으로 밀어냅니다.',
    summary:
      '클린룸 내부의 공기 압력을 복도나 외부 일반실보다 항상 조금 더 높게(양압, Positive Pressure) 유지합니다.',
    bullets: [
      '공기는 압력이 높은 곳에서 낮은 곳으로 흐르므로, 출입문이 열리거나 작은 틈이 생겨도 내부의 깨끗한 공기가 바깥으로 밀려나갈 뿐 외부 먼지가 안으로 들어오지 않습니다.',
      '반도체 팹 내부에서도 청정도가 가장 높은 공정 Bay → 중앙 복도 → 에어샤워 → 탈의실 순으로 압력을 단계적으로 낮춰 설계합니다.',
    ],
    sampleValueLabel: '예시값: 실내 양압 +15.0 Pa',
    accentColor: '#0EA5E9',
  },
  {
    id: 'humidity',
    titleKo: '습도 관리 (Humidity)',
    titleEn: 'Precision RH Control',
    headline: '너무 건조하면 정전기가, 너무 습하면 부식과 불량이 발생합니다.',
    summary:
      '클린룸은 계절과 상관없이 사계절 내내 상대 습도를 45%RH 내외로 아주 좁은 오차 범위 안에서 유지합니다.',
    bullets: [
      '습도가 너무 낮아 건조해지면(35%RH 이하) 공기 중 전하가 빠져나가지 못해 수천 볼트의 정전기(ESD)가 쉽게 발생합니다.',
      '반대로 습도가 너무 높으면(55%RH 이상) 금속 배선이 부식되거나 포토 공정에서 감광액(PR)이 웨이퍼에 잘 붙지 않는 문제가 생깁니다.',
    ],
    sampleValueLabel: '예시값: 상대 습도 45.0 ± 1.0 %RH · 온도 22.0 ℃',
    accentColor: '#14B8A6',
  },
  {
    id: 'esd',
    titleKo: '정전기 대책 (ESD)',
    titleEn: 'Electrostatic Discharge Control',
    headline: '사람 몸의 작은 정전기가 나노 트랜지스터를 번개처럼 태워버립니다.',
    summary:
      '우리가 문고리를 잡을 때 따끔한 정전기는 수천 볼트(V)에 달합니다. 수 볼트(V) 이하로 동작하는 초미세 반도체 칩에는 치명적인 번개와 같습니다.',
    bullets: [
      '방진복의 전도성 탄소 격자 줄무늬(Conductive Stripe), 방진 장갑, ESD 방진화를 통해 몸에 쌓인 전하를 전도성 바닥 타일과 접지(Ground)로 안전하게 흘려보냅니다.',
      '장비 주변에는 이오나이저(Ionizer)를 설치해 공기 중의 정전기를 중화하고, FOUP 역시 대전 방지 특수 소재로 제작합니다.',
    ],
    sampleValueLabel: '예시값: 표면 저항 10⁶ ~ 10⁹ Ω (접지 연결)',
    accentColor: '#6366F1',
  },
  {
    id: 'conduct',
    titleKo: '행동 수칙 (안전·오염)',
    titleEn: 'Cleanroom Conduct & Safety',
    headline: '클린룸 안에서는 절대 뛰지 말고, 장갑 낀 손으로 얼굴을 만지지 마세요!',
    summary:
      '완벽하게 방진복을 입었더라도 클린룸 안에서 잘못된 행동을 하면 먼지가 날리거나 위험한 약품에 노출될 수 있습니다.',
    bullets: [
      '뛰기 절대 금지: 클린룸 안에서 뛰면 공기의 층류(다운플로우)가 깨져 소용돌이(와류)가 생기고, 바닥·방진복의 미세 먼지가 날아올라 웨이퍼를 오염시킵니다. 또한 고가의 정밀 장비·FOUP과 부딪힐 위험이 큽니다.',
      '장갑 낀 손으로 얼굴 만지기 금지: 방진 장갑을 낀 채 얼굴·마스크·눈을 만지면, 얼굴의 각질·피지가 장갑에 묻어 웨이퍼로 옮겨가고, 반대로 장갑에 묻은 독성·부식성 화학 약품이 피부나 눈에 닿아 크게 다칠 수 있습니다.',
      '장비 비상 정지(EMO): 이상 연기나 경고음이 나면 즉시 노란 커버를 열고 빨간 비상 정지 버튼을 누르세요. 해제할 때는 버튼 위 화살표 방향으로 돌린 뒤 초록 MAIN ON을 누릅니다.',
    ],
    sampleValueLabel: '필수 수칙: 천천히 걷기 · 얼굴 접촉 금지',
    accentColor: '#DC2626',
  },
];

/**
 * 미션 1: 탈의실(Gowning Room) 방진복 착용 7단계
 * 핵심 원칙: "위에서 아래로(Top-Down)" & "바깥 오염이 안쪽으로 들어오지 않도록 밀봉(Overlap)"
 */
export const GOWNING_STEPS: GowningStep[] = [
  {
    order: 1,
    id: 'slippers',
    nameKo: '실내화 갈아신기',
    nameEn: 'Cleanroom Slippers',
    shortRule: '외부 신발 벗고 실내화 착용',
    detailDescription: '탈의실 벤치에서 외부 흙과 먼지가 묻은 신발을 벗고 깨끗한 실내화로 갈아신습니다.',
    wrongOrderReason: '외부 신발의 오염을 막기 위해 가장 먼저 실내화로 갈아신고 스텝오버 벤치를 넘어가야 합니다.',
    shelfColor: '#A7F3D0',
    accentColor: '#059669',
  },
  {
    order: 2,
    id: 'hairnet',
    nameKo: '헤어캡 쓰기',
    nameEn: 'Hairnet / Bouffant Cap',
    shortRule: '머리카락이 밖으로 나오지 않게 착용',
    detailDescription: '머리 전체와 잔머리까지 꼼꼼히 감싸 비듬·머리카락 탈락(Particle)을 막습니다.',
    wrongOrderReason: '방진복을 만지기 전에 머리카락과 상부 분진부터 가려야 방진복이 오염되지 않습니다.',
    shelfColor: '#BAE6FD',
    accentColor: '#0284C7',
  },
  {
    order: 3,
    id: 'mask',
    nameKo: '방진 마스크 쓰기',
    nameEn: 'Cleanroom Face Mask',
    shortRule: '코와 입을 완전히 밀착해 비말 차단',
    detailDescription: '호흡 시 발생하는 미세 침방울(Droplet)이 후드와 웨이퍼로 날아가지 않도록 차단합니다.',
    wrongOrderReason: '후드를 쓰기 전에 마스크를 먼저 써야 코·입 주변을 안정적으로 밀착시킬 수 있습니다.',
    shelfColor: '#E0F2FE',
    accentColor: '#0369A1',
  },
  {
    order: 4,
    id: 'hood',
    nameKo: '방진 후드 쓰기',
    nameEn: 'Cleanroom Hood',
    shortRule: '헤어캡과 목 주변이 보이지 않게 덮기',
    detailDescription: '눈 주변만 남기고 헤어캡과 귀·목 부분을 감싸 방진복 안쪽으로 연결할 준비를 합니다.',
    wrongOrderReason: '후드 자락이 방진복 목 안으로 들어가야 하므로 방진복보다 먼저 후드를 착용해야 합니다.',
    shelfColor: '#F1F5F9',
    accentColor: '#475569',
  },
  {
    order: 5,
    id: 'smock',
    nameKo: '방진복 입기',
    nameEn: 'Cleanroom Bunny Suit',
    shortRule: '목 여밈(Collar Seal)까지 빈틈없이 잠그기',
    detailDescription: '전도성 탄소 섬유(ESD Conductive Stripe)가 짜인 흰 방진복을 입고 목 스냅과 지퍼를 끝까지 여밉니다.',
    wrongOrderReason: '후드 끝단을 방진복 목 안쪽에 넣고 여며야 하므로 후드 다음 순서로 방진복을 입어야 합니다.',
    shelfColor: '#FFFFFF',
    accentColor: '#3B82F6',
  },
  {
    order: 6,
    id: 'boots',
    nameKo: '방진화 신기',
    nameEn: 'Cleanroom Boots',
    shortRule: '방진복 바지 끝을 신발 안으로 넣기',
    detailDescription: '정전기 방지(ESD) 밑창이 적용된 긴 방진화를 신고 방진복 바지 밑단을 신발 안쪽으로 집어넣습니다.',
    wrongOrderReason: '방진복을 입은 뒤 바지 밑단을 신발 안으로 넣어 고정해야 하므로 방진복 다음에 신습니다.',
    shelfColor: '#E2E8F0',
    accentColor: '#0EA5E9',
  },
  {
    order: 7,
    id: 'gloves',
    nameKo: '방진 장갑 끼기',
    nameEn: 'Cleanroom Nitrile Gloves',
    shortRule: '장갑 끝이 방진복 소매 위를 덮게 착용',
    detailDescription: '무분진 니트릴 장갑을 끼고 손목 커프스가 방진복 소매 위를 완전히 덮도록 당겨 밀봉합니다.',
    wrongOrderReason: '장갑을 끼고 다른 옷을 만지면 장갑이 오염되므로 가장 마지막에 장갑을 껴 소매 위를 덮습니다.',
    shelfColor: '#DDD6FE',
    accentColor: '#6366F1',
  },
];

export const SHELF_DISPLAY_ORDER: GowningItemId[] = [
  'smock',
  'hairnet',
  'gloves',
  'slippers',
  'hood',
  'boots',
  'mask',
];

export const PROHIBITED_ITEMS_QUIZ: ProhibitedQuizItem[] = [
  {
    id: 'cosmetics',
    nameKo: '화장품 (파운데이션·립스틱)',
    nameEn: 'Cosmetics',
    allowed: false,
    categoryHint: '피부 메이크업 제품',
    reason: '화장품의 미세 파우더와 유분이 공기 중으로 날려 나노미터(nm)급 반도체 회로 패턴에 결함을 일으킵니다.',
  },
  {
    id: 'perfume',
    nameKo: '향수·방향제',
    nameEn: 'Perfume / Fragrance',
    allowed: false,
    categoryHint: '휘발성 향료',
    reason: '휘발성 유기화합물(VOC)이 클린룸 공기 여과(AMC) 시스템을 오염시키고 산화·노광 불량을 유발합니다.',
  },
  {
    id: 'regular_paper',
    nameKo: '일반 종이 노트',
    nameEn: 'Regular Paper',
    allowed: false,
    categoryHint: '일반 필기류',
    reason: '일반 종이는 넘기거나 찢을 때 수만 개의 셀룰로오스 섬유 분진(Particle)이 쏟아져 나와 반입이 금지됩니다.',
  },
  {
    id: 'pencil',
    nameKo: '연필 및 샤프',
    nameEn: 'Graphite Pencil',
    allowed: false,
    categoryHint: '흑연 필기구',
    reason: '연필심의 흑연(Graphite) 가루는 전기가 통하는 도체여서 웨이퍼 회로 단락(Short)을 유발합니다.',
  },
  {
    id: 'cleanroom_paper',
    nameKo: '클린룸 전용 종이',
    nameEn: 'Cleanroom Paper',
    allowed: true,
    categoryHint: '특수 코팅 무진지',
    reason: '합성 수지(Latex) 코팅 처리되어 섬유 분진이 발생하지 않으므로 클린룸 내부 기록용으로 반입이 허용됩니다.',
  },
  {
    id: 'cleanroom_pen',
    nameKo: '클린룸 전용 펜',
    nameEn: 'Cleanroom Pen',
    allowed: true,
    categoryHint: '저분진 특수 볼펜',
    reason: '저분진·저휘발성 잉크와 대전 방지(ESD) 플라스틱 바디로 제작되어 클린룸 내 필기 시 허용됩니다.',
  },
];

export const AIR_SHOWER_CONFIG = {
  durationSeconds: 15,
  windVelocityMps: 25,
  nozzleCount: 12,
  filterSpec: 'ULPA / HEPA (99.995% @ 0.12μm)',
  cleanlinessClass: 'Class 100 (ISO Class 5)',
  interlockRuleKo:
    '인터락(Interlock) 안전 규칙: 외부 오염 공기가 클린룸으로 유입되지 않도록 앞문과 뒷문은 절대 동시에 열리지 않습니다.',
  postureRuleKo:
    '에어샤워 작동 중에는 양팔을 들어 올리고 제자리에서 천천히 한 바퀴 회전하며 전신 분진을 털어냅니다.',
};

export const MAP_BOUNDS = {
  locations: {
    playerSpawn: [0, 0, 7.6] as [number, number, number],
    seniorNpc: [-2.4, 0, 5.2] as [number, number, number],
    gowningShelf: [3.6, 0, 5.6] as [number, number, number],
    inspectionKiosk: [2.2, 0, 2.6] as [number, number, number],
    frontDoorPanel: [1.65, 0, 1.9] as [number, number, number],
    airShowerCenter: [0, 0, -0.4] as [number, number, number],
    rearDoorPanel: [1.65, 0, -2.0] as [number, number, number],
    fabNpc: [-0.9, 0, -11.8] as [number, number, number],
    foupStand: [0.9, 0, -11.8] as [number, number, number],
    envPanelWall: [-3.2, 1.65, -2.46] as [number, number, number],
    chemicalCabinet: [-6.4, 0, -2.95] as [number, number, number],
  },
  squareLab: {
    minX: -10.0,
    maxX: 10.0,
    minZ: -22.3,
    maxZ: -2.3,
    centerX: 0,
    centerZ: -12.3,
  },
  photoCorner: {
    minX: -10.0,
    maxX: -4.4,
    minZ: -22.3,
    maxZ: -13.6,
  },
  interactRadius: 2.1,
};

export const SENIOR_ENGINEER = {
  nameKo: '삼성전자 관계자',
  roleKo: '삼성전자 관계자 · 클린룸 안내',
  fabNpcNameKo: '삼성전자 관계자',
  fabNpcRoleKo: '삼성전자 관계자 · 공정 안내',
  dialogues: {
    welcome:
      '안녕하세요, 삼성전자 관계자입니다! 반도체 팹(Fab) 실습에 오신 것을 환영합니다. 먼저 오른쪽 방진복 선반(Gowning Rack)에 다가가 E키나 버튼으로 위에서 아래 순서대로 방진복을 착용해 보세요!',
    gowningInProgress: (stepIndex: number, total: number, nextStep: GowningStep) =>
      `좋아요, 지금 ${stepIndex}/${total} 단계 완료! 다음은 "${nextStep.nameKo} (${nextStep.nameEn})" 차례입니다. ${nextStep.shortRule}!`,
    gowningCompleteNeedQuiz:
      '방진복 풀세트 착용 완료! 전도성 줄무늬(ESD Stripe)가 멋지네요. 이제 에어샤워 앞쪽의 반입 물품 점검대(Inspection Kiosk)에서 OX 퀴즈를 통과해 보세요!',
    readyForAirShowerFrontDoor:
      '점검 통과를 축하합니다! 이제 에어샤워(Air Shower) 앞문 버튼에 다가가 문을 열고 안으로 들어가 보세요. 앞문과 뒷문은 인터락(Interlock)으로 연결되어 있습니다.',
    insideAirShowerNeedCloseDoor:
      '에어샤워실에 잘 들어오셨습니다! 먼저 앞문을 닫아야 에어샤워를 가동하고 뒷문 인터락을 해제할 수 있어요. 에어샤워 가동 버튼을 눌러보세요!',
    airShowerRunning: (remaining: number) =>
      `초속 ${AIR_SHOWER_CONFIG.windVelocityMps}m/s HEPA 청정 바람이 불고 있습니다! 양팔을 들고 천천히 돌며 먼지를 털어내세요. (${Math.ceil(remaining)}초 남음)`,
    airShowerComplete:
      '15초 에어샤워 완료! 이제 앞문이 닫혀 있으므로 뒷문 인터락이 해제되었습니다. 뒷문 버튼으로 문을 열고 정사각형 클린룸 실습실로 들어가 보세요!',
    corridorEnteredNeedFoup:
      '정사각형 클린룸 실습실(ISO Class 5)에 잘 들어오셨습니다! 한눈에 1~10번 장비가 다 보이죠? 먼저 방 가운데 있는 삼성전자 관계자와 FOUP 거치대로 가서 웨이퍼 25장이 든 FOUP을 받아보세요.',
    enteredYellowRoom:
      '지금 유리 칸막이 안 포토 구역(옐로우 룸 · Yellow Room)에 들어왔습니다! 감광액(Photoresist)이 자외선(UV)과 짧은 파장의 파란 빛에 반응하기 때문에, 500nm 이하 파장을 차단한 노란 조명을 사용하는 거예요.',
    fabStepInProgress: (completedCount: number, nextBay: FabBayDefinition) =>
      `현재 ${completedCount}/10 공정 완료! 빛나는 바닥 화살표를 따라 시계 방향으로 ${nextBay.order}번 "${nextBay.nameKo} (${nextBay.nameEn})" 장비에 FOUP을 올려놓아 보세요. ${nextBay.shortDesc}`,
    fabAllComplete:
      '9번 EDS 테스트까지 마쳤습니다! 이제 바닥 화살표를 따라 오른쪽 출입구 옆 10번 "패키징" 장비로 이동해서 완제품 반도체 칩을 만들어 보세요!',
    packagingComplete:
      '완벽합니다! 방진복 착용부터 시계 방향 10대 공정·패키징까지 훌륭하게 해내셨어요! 결과 화면과 공정 도감으로 복습해 보세요!',
    interlockBlocked:
      '잠깐! 인터락(Interlock) 작동 중입니다. 앞문이 완전히 닫혀 있어야만 뒷문을 열 수 있어요. 외부 공기가 클린룸으로 들어가면 안 되기 때문이죠!',
  },
};

export const MISSION_CHECKLIST: MissionDefinition[] = [
  {
    id: 'gowning',
    title: '미션 1-A · 방진복 순서대로 착용',
    subtitle: '실내화 → 헤어캡 → 마스크 → 후드 → 방진복 → 방진화 → 장갑',
  },
  {
    id: 'quiz',
    title: '미션 1-B · 반입 금지 물품 OX 퀴즈',
    subtitle: '화장품·향수·일반 종이·연필 vs 전용 종이·펜 구분하기',
  },
  {
    id: 'air_shower_cycle',
    title: '미션 2 · 에어샤워 15초 가동 및 입장',
    subtitle: '앞문 닫고(Interlock) 15초 바람 샤워 후 클린룸 입장',
  },
  {
    id: 'receive_foup',
    title: '미션 3-A · 중앙 거치대에서 FOUP 수령',
    subtitle: '실습실 가운데 삼성전자 관계자·거치대에서 25장 FOUP 받기',
  },
  {
    id: 'chemical_safety',
    title: '미션 3-B · 시약장 MSDS & GHS 안전 점검',
    subtitle: '배기 팬·보호구·MSDS 확인 후 GHS 경고 그림 6종 맞추기',
  },
  {
    id: 'fab_processes',
    title: '미션 3-C · 1~9번 전공정 시계 방향 체험',
    subtitle: '세정→포토→식각→증착→이온주입→CMP→금속배선→검사→EDS',
  },
  {
    id: 'packaging_end',
    title: '미션 4 · 10번 패키징 & 엔딩 결과',
    subtitle: '10번 패키징 장비(다이싱·본딩·몰딩·테스트) 완료',
  },
];

/**
 * 포토 구역(옐로우 룸 · Photolithography) 8단계 상세 데이터 및 OX 퀴즈
 */
export type PhotoStepId =
  | 'hmds'
  | 'spin_coat'
  | 'soft_bake'
  | 'exposure'
  | 'peb'
  | 'develop'
  | 'hard_bake'
  | 'inspection';

export interface PhotoStepQuiz {
  question: string;
  answer: boolean; // true = O, false = X
  explanation: string;
}

export interface PhotoStepDefinition {
  order: number;
  id: PhotoStepId;
  nameKo: string;
  nameEn: string;
  equipmentKo: string;
  shortDesc: string;
  quiz: PhotoStepQuiz;
}

export const PHOTO_LITHO_STEPS: PhotoStepDefinition[] = [
  {
    order: 1,
    id: 'hmds',
    nameKo: '웨이퍼 세정 및 HMDS 처리',
    nameEn: 'Wafer Cleaning & HMDS Priming',
    equipmentKo: 'HMDS 베이퍼 프라임 모듈 (Vapor Prime)',
    shortDesc: '수분을 날리고 HMDS를 처리해 감광액(PR)이 웨이퍼에 단단히 붙게 만듭니다.',
    quiz: {
      question:
        'OX 퀴즈: HMDS 처리는 물을 좋아하는(친수성) 웨이퍼 표면을 소수성으로 바꾸어 감광액(PR) 밀착력을 높이는 과정이다.',
      answer: true,
      explanation:
        '정답은 O! HMDS가 실리콘 산화막 표면의 -OH기를 소수성 메틸기로 치환해 감광액이 들뜨거나 벗겨지는 현상을 막아줍니다.',
    },
  },
  {
    order: 2,
    id: 'spin_coat',
    nameKo: '스핀 코터 (PR 도포)',
    nameEn: 'Spin Coating',
    equipmentKo: '스핀 코터 (Spin Coater)',
    shortDesc: '웨이퍼를 고속 회전(RPM)시켜 감광액을 얇고 균일하게 도포합니다.',
    quiz: {
      question:
        'OX 퀴즈: 스핀 코터에서 웨이퍼의 회전 속도(RPM)를 빠르게 할수록 원심력이 커져 감광액 막이 더 두꺼워진다.',
      answer: false,
      explanation:
        '정답은 X! 회전 속도(RPM)가 빠를수록 감광액이 바깥으로 더 많이 튕겨 나가 막 두께는 오히려 얇아집니다(두께 ∝ 1/√RPM).',
    },
  },
  {
    order: 3,
    id: 'soft_bake',
    nameKo: '핫플레이트 소프트 베이크',
    nameEn: 'Soft Bake (Pre-Bake)',
    equipmentKo: '정밀 핫플레이트 (Precision Hotplate)',
    shortDesc: '감광액 속 용매(Solvent)를 알맞은 온도와 시간으로 날려 막을 안정화합니다.',
    quiz: {
      question:
        'OX 퀴즈: 소프트 베이크 온도가 너무 높으면 감광액이 열경화되어, 이후 현상 공정에서 노광된 부분이 잘 녹지 않는 불량이 생길 수 있다.',
      answer: true,
      explanation:
        '정답은 O! 과도한 고온·장시간 베이크는 감광액의 광활성 성분(PAC)을 파괴하고 열경화를 일으켜 현상 불량(Scum)을 유발합니다.',
    },
  },
  {
    order: 4,
    id: 'exposure',
    nameKo: '노광 (Exposure)',
    nameEn: 'UV / ArF / EUV Exposure',
    equipmentKo: '마스크 얼라이너 또는 스캐너',
    shortDesc: '마스크(Mask) 패턴에 빛을 쏘아 감광액에 초미세 회로를 전사합니다.',
    quiz: {
      question:
        'OX 퀴즈: 극자외선(EUV, 13.5nm) 노광 장비는 공기 중에서도 빛이 잘 통과하므로 일반 대기압 상태에서 렌즈를 사용한다.',
      answer: false,
      explanation:
        '정답은 X! EUV(13.5nm)는 공기 분자에도 쉽게 흡수되므로 반드시 초고진공(Vacuum) 환경과 반사형 거울 광학계를 사용해야 합니다.',
    },
  },
  {
    order: 5,
    id: 'peb',
    nameKo: '노광 후 베이크 (PEB)',
    nameEn: 'Post-Exposure Bake',
    equipmentKo: 'PEB 핫플레이트 (PEB Module)',
    shortDesc: '노광으로 생긴 화학 물질을 살짝 확산시켜 패턴 벽면의 물결무늬(정상파)를 매끄럽게 합니다.',
    quiz: {
      question:
        'OX 퀴즈: 노광 후 베이크(PEB)는 빛의 간섭으로 생긴 패턴 벽면의 울퉁불퉁한 정상파(Standing Wave)를 완화하는 역할을 한다.',
      answer: true,
      explanation:
        '정답은 O! PEB 열에너지로 산(Acid)과 광활성 물질을 미세하게 확산시키면 패턴 측벽이 수직에 가깝고 매끈해집니다.',
    },
  },
  {
    order: 6,
    id: 'develop',
    nameKo: '현상 (Development)',
    nameEn: 'PR Development',
    equipmentKo: '현상 모듈 (Developer Unit)',
    shortDesc: '현상액(TMAH)을 뿌려 빛을 받은 부분의 감광액을 녹여내어 회로 패턴을 드러냅니다.',
    quiz: {
      question:
        'OX 퀴즈: 포지티브 감광액(Positive PR)을 사용할 경우, 빛에 노광되지 않은 부분만 현상액에 녹아 사라진다.',
      answer: false,
      explanation:
        '정답은 X! 포지티브 감광액(Positive PR)은 빛(자외선)을 받은 노광 영역의 화학 결합이 끊어져 현상액에 녹아 나가며 패턴이 드러납니다.',
    },
  },
  {
    order: 7,
    id: 'hard_bake',
    nameKo: '하드 베이크 (Hard Bake)',
    nameEn: 'Hard Bake (Post-Bake)',
    equipmentKo: '고온 핫플레이트 (Hard Bake Plate)',
    shortDesc: '남은 수분과 현상액을 완전히 제거하고 감광액을 단단하게 구워 식각을 견디게 합니다.',
    quiz: {
      question:
        'OX 퀴즈: 하드 베이크는 현상 후 남은 감광액 패턴을 단단히 굳혀 다음 식각(Etching) 및 이온주입 공정에서 웨이퍼를 잘 보호하게 만든다.',
      answer: true,
      explanation:
        '정답은 O! 하드 베이크로 잔류 용매를 날리고 고분자 사슬을 치밀하게 만들면 플라즈마 식각과 약액에 대한 내성이 크게 향상됩니다.',
    },
  },
  {
    order: 8,
    id: 'inspection',
    nameKo: '패턴 검사 (Inspection)',
    nameEn: 'Optical & CD-SEM Inspection',
    equipmentKo: '반사형 광학 현미경 (5x / 10x / 100x)',
    shortDesc: '광학 현미경으로 배율을 바꿔가며 패턴 결함을 찾고, 실제 팹 계측 원리를 배웁니다.',
    quiz: {
      question:
        'OX 퀴즈: 실제 양산 반도체 팹에서는 나노미터(nm) 단위의 미세 선폭을 측정하기 위해 일반 광학 현미경 대신 CD-SEM과 오버레이 계측 장비를 사용한다.',
      answer: true,
      explanation:
        '정답은 O! 가시광선 광학 현미경은 회절 한계로 수십 nm 이하를 볼 수 없어, 실제 팹에서는 전자빔을 쓰는 CD-SEM과 오버레이 계측기를 사용합니다.',
    },
  },
];

export const PHOTO_BAY_PARAMS = {
  spinCoater: {
    minRpm: 1000,
    maxRpm: 6000,
    defaultRpm: 3000,
    optimalMin: 2500,
    optimalMax: 4000,
  },
  softBake: {
    tempOptions: [
      { value: 70, label: '70 ℃ (저온)', status: 'low' as const },
      { value: 100, label: '100 ℃ (적정)', status: 'ok' as const },
      { value: 150, label: '150 ℃ (고온)', status: 'high' as const },
    ],
    timeOptions: [
      { value: 30, label: '30초 (짧음)', status: 'short' as const },
      { value: 90, label: '90초 (적정)', status: 'ok' as const },
      { value: 180, label: '180초 (과열)', status: 'long' as const },
    ],
  },
  maskAligner: {
    vacuumModes: [
      {
        id: 'soft' as const,
        label: 'Soft Contact (약한 밀착)',
        resolutionText: '해상도 보통 (약 3 μm)',
        riskText: '마스크 오염 위험 낮음',
      },
      {
        id: 'hard' as const,
        label: 'Hard Contact (질소 압력 밀착)',
        resolutionText: '해상도 우수 (약 1 μm)',
        riskText: '마스크 오염 위험 보통',
      },
      {
        id: 'vacuum' as const,
        label: 'Vacuum Contact (강한 진공 밀착)',
        resolutionText: '해상도 최고 (약 0.5 μm)',
        riskText: '마스크 오염·스크래치 위험 높음!',
      },
    ],
  },
  scannerComparison: [
    {
      id: 'arf' as const,
      title: 'ArF 액침 노광 (ArF Immersion)',
      wavelength: '파장 193 nm (예시값)',
      optics: '굴절형 유리 렌즈 + 초순수(물) 액침',
      summary:
        '렌즈와 웨이퍼 사이를 굴절률(n≈1.44)이 높은 초순수로 채워 빛의 파장을 실질적으로 줄여 해상도를 높입니다.',
    },
    {
      id: 'euv' as const,
      title: 'EUV 극자외선 노광 (Extreme UV)',
      wavelength: '파장 13.5 nm (예시값)',
      optics: '초고진공 + 다층 반사형 거울(Mirror)',
      summary:
        '파장이 ArF보다 14배 이상 짧아 10nm 이하 초미세 회로를 한 번에 그립니다. 공기와 유리에 흡수되므로 진공에서 거울로 반사합니다.',
    },
  ],
};

/**
 * 공통 공정 베이 OX 퀴즈 타입
 */
export interface BayQuizItem {
  question: string;
  answer: boolean; // true = O, false = X
  explanation: string;
}

/**
 * 1. 세정 (Wafer Cleaning) 중앙 데이터
 */
export const CLEANING_BAY_DATA = {
  cardTitle: '왜 공정 사이마다 세정(Cleaning)이 필요할까요?',
  cardSummary:
    '반도체 공정은 수백 단계가 이어집니다. 증착·식각·이온주입·CMP 같은 공정이 끝날 때마다 웨이퍼 표면에 미세 먼지, 잔류 가스 부산물, 금속 이온, 슬러리 입자가 남기 때문에 다음 공정으로 넘어가기 전 반드시 깨끗이 씻어내야 합니다.',
  interStepPoints: [
    '증착·포토 전: 자연 산화막(Native Oxide)과 먼지를 제거해 박막·감광액이 들뜨지 않게 합니다.',
    '식각·애싱 후: 식각 부산물(Polymer)과 남은 유기물을 씻어냅니다.',
    'CMP 후: 연마에 쓴 슬러리(Slurry) 나노 입자를 완전히 제거합니다.',
  ],
  sampleParams: '초순수(UPW) 18.2 MΩ·cm · SC-1/HF 세정 (예시값)',
  quiz: {
    question:
      'OX 퀴즈: 반도체 세정은 맨 처음 웨이퍼를 꺼낼 때 한 번만 하면 되고, 중간 공정 사이에는 하지 않아도 된다.',
    answer: false,
    explanation:
      '정답은 X! 증착·포토·식각·CMP 등 공정마다 새로운 입자와 부산물이 생기므로, 전체 반도체 공정의 약 30~40%를 차지할 정도로 공정 사이사이에 반복 세정이 필수입니다.',
  } satisfies BayQuizItem,
};

/**
 * 2. 증착 (Deposition: Co-Sputtering PVD + CVD vs ALD) 중앙 데이터
 */
export type SputterStepId =
  | 'load_lock'
  | 'tmp_vacuum'
  | 'argon_gas'
  | 'throttle_valve'
  | 'power_supply'
  | 'substrate_rotation'
  | 'plasma_ignite'
  | 'deposit';

export interface SputterStepDef {
  order: number;
  id: SputterStepId;
  titleKo: string;
  titleEn: string;
  actionLabel: string;
  pressureLabel: string;
  desc: string;
  wrongOrderHint: string;
}

export const DEPOSITION_BAY_DATA = {
  sputterIntroCard: {
    title: '학교 Co-Sputtering(스퍼터링 · PVD) 원리',
    summary:
      '진공 챔버에 아르곤(Ar) 가스를 넣고 플라즈마를 만들어, 가속된 Ar⁺ 이온으로 타겟(Target) 물질을 당구공처럼 때려(Sputtering) 튕겨 나온 원자를 웨이퍼에 얇게 입히는 물리적 기상 증착(PVD) 방식입니다.',
  },
  sputterSteps: [
    {
      order: 1,
      id: 'load_lock',
      titleKo: '로드락에 기판 넣기',
      titleEn: 'Load Substrate into Load-Lock',
      actionLabel: '로드락(Load-Lock)으로 기판 반입',
      pressureLabel: '760 Torr (대기압)',
      desc: '메인 챔버의 고진공이 깨지지 않도록 보조실인 로드락을 통해 웨이퍼 기판을 넣습니다.',
      wrongOrderHint: '가장 먼저 기판을 로드락(Load-Lock)을 통해 장비 안으로 넣어야 다음 진공 배기를 진행할 수 있습니다!',
    },
    {
      order: 2,
      id: 'tmp_vacuum',
      titleKo: 'TMP로 고진공 만들기',
      titleEn: 'TMP High-Vacuum Pumping',
      actionLabel: '터보분자펌프(TMP) 가동',
      pressureLabel: '1.2 × 10⁻⁶ Torr (고진공 · 예시값)',
      desc: '터보분자펌프(TMP)로 챔버 안 공기 분자와 수분 불순물을 완전히 뽑아내어 고진공을 만듭니다.',
      wrongOrderHint: '아르곤 가스를 넣기 전에 먼저 TMP로 고진공(10⁻⁶ Torr대)을 만들어 공기 불순물을 제거해야 합니다!',
    },
    {
      order: 3,
      id: 'argon_gas',
      titleKo: '아르곤(Ar) 가스 주입',
      titleEn: 'Ar Process Gas Injection',
      actionLabel: 'Ar 가스 밸브 열기 (20 sccm)',
      pressureLabel: '1.5 × 10⁻² Torr (예시값)',
      desc: '플라즈마를 만들 비활성 기체 아르곤(Ar)을 MFC 유량 제어기로 일정하게 흘려줍니다.',
      wrongOrderHint: '고진공을 만든 뒤 플라즈마 원료인 아르곤(Ar) 가스를 먼저 주입해야 압력을 조절할 수 있습니다!',
    },
    {
      order: 4,
      id: 'throttle_valve',
      titleKo: '스로틀 밸브로 압력 유지',
      titleEn: 'Throttle Valve Pressure Control',
      actionLabel: '스로틀 밸브(Throttle)로 5 mTorr 고정',
      pressureLabel: '5.0 mTorr (안정 유지 · 예시값)',
      desc: '배기구 앞 스로틀 밸브 열림 각도를 조절해 플라즈마가 가장 잘 유지되는 작동 압력(수 mTorr)으로 맞춥니다.',
      wrongOrderHint: '아르곤 가스를 넣은 뒤 스로틀 밸브로 공정 압력을 안정시켜야 플라즈마가 꺼지지 않습니다!',
    },
    {
      order: 5,
      id: 'power_supply',
      titleKo: '타겟 종류에 맞는 전원 선택',
      titleEn: 'Select DC or RF Power Supply',
      actionLabel: '타겟별 DC / RF 전원 인가',
      pressureLabel: '5.0 mTorr · 전원 대기',
      desc: '금속(도전성) 타겟은 직류(DC) 전원을, 산화물 같은 절연체 타겟은 고주파 교류(RF) 전원을 연결합니다.',
      wrongOrderHint: '압력을 맞춘 뒤에는 타겟 물질에 알맞은 전원(금속=DC, 절연체=RF)을 선택해야 합니다!',
    },
    {
      order: 6,
      id: 'substrate_rotation',
      titleKo: '기판 회전 켜기',
      titleEn: 'Substrate Holder Rotation ON',
      actionLabel: '기판 홀더 회전 켜기 (20 rpm)',
      pressureLabel: '5.0 mTorr · 회전 ON',
      desc: '기판을 천천히 회전시켜 Co-Sputtering 시 여러 방향의 타겟 원자가 웨이퍼 전면에 균일한 두께로 쌓이게 합니다.',
      wrongOrderHint: '플라즈마를 켜기 전에 기판 회전을 먼저 켜야 처음부터 끝까지 박막 두께가 균일하게 증착됩니다!',
    },
    {
      order: 7,
      id: 'plasma_ignite',
      titleKo: '플라즈마 점화',
      titleEn: 'Ar⁺ Plasma Ignition',
      actionLabel: '플라즈마 점화 (보라색 발광)',
      pressureLabel: '5.0 mTorr · Plasma ON',
      desc: '전력이 인가되면서 아르곤 가스가 이온화되어 영롱한 보라색 빛의 플라즈마(Ar⁺)가 점화됩니다.',
      wrongOrderHint: '기판 회전을 켠 뒤 셔터를 열기 전에 먼저 플라즈마를 점화해야 합니다!',
    },
    {
      order: 8,
      id: 'deposit',
      titleKo: '셔터 열고 박막 증착',
      titleEn: 'Open Shutter & Thin-Film Deposition',
      actionLabel: '타겟 셔터 개방 및 증착 실행',
      pressureLabel: '5.0 mTorr · 증착 진행',
      desc: 'Ar⁺ 이온이 타겟을 때려 날아온 원자들이 회전하는 웨이퍼 표면에 나노 두께의 박막으로 쌓입니다.',
      wrongOrderHint: '플라즈마가 안정적으로 점화된 마지막 단계에 셔터를 열어 증착을 진행합니다!',
    },
  ] satisfies SputterStepDef[],
  powerRules: {
    metal: {
      targetLabel: '금속 타겟 (예: Ti, Cu, Al)',
      correctPower: 'DC' as const,
      correctReason:
        '금속은 전기가 잘 통하므로 구조가 간단하고 증착 속도가 빠른 직류(DC) 전원을 사용합니다!',
      wrongReason:
        '금속 타겟에도 RF를 쓸 수는 있지만 효율이 낮고 비용이 높습니다. 전기가 통하는 금속에는 효율이 높은 DC 전원을 선택해요!',
    },
    oxide: {
      targetLabel: '산화물 절연체 타겟 (예: SiO₂, Al₂O₃)',
      correctPower: 'RF' as const,
      correctReason:
        '절연체는 전기가 통하지 않으므로, 13.56 MHz 고주파(RF)로 극성을 빠르게 바꿔 전하 쌓임(Charge-up)을 막아야 합니다!',
      wrongReason:
        '틀렸어요! 산화물(절연체)에 DC 직류 전원을 걸면 전기가 흐르지 못해 타겟 표면에 양전하(+)가 쌓이고(Charge-up), 스파크(아킹)가 튀며 플라즈마가 바로 꺼져버립니다. 반드시 RF 교류 전원을 써야 해요!',
    },
  },
  methodsComparison: [
    {
      id: 'pvd' as const,
      nameKo: 'PVD (스퍼터링)',
      nameEn: 'Physical Vapor Deposition',
      mechanism: '물리적 충돌로 원자를 튕겨 직진 증착',
      pros: '저온 공정 가능, 금속 배선/전극 증착에 강점',
      stepCoverage: '좁은 구멍 옆벽에는 얇게 쌓임 (직진성)',
      color: '#A855F7',
    },
    {
      id: 'cvd' as const,
      nameKo: 'CVD (화학기상증착)',
      nameEn: 'Chemical Vapor Deposition',
      mechanism: '반응 가스들이 열·플라즈마로 화학 반응해 막 형성',
      pros: '증착 속도가 빠르고 절연막(SiO₂, Si₃N₄) 양산에 핵심',
      stepCoverage: '기체 확산 덕분에 구멍 안쪽도 비교적 고르게 채움',
      color: '#6366F1',
    },
    {
      id: 'ald' as const,
      nameKo: 'ALD (원자층 증착)',
      nameEn: 'Atomic Layer Deposition',
      mechanism: '전구체 A 주입 → 퍼지(N₂) → 반응물 B 주입 → 퍼지(N₂) 반복',
      pros: '한 사이클마다 원자 1층(~0.1nm)씩 자가제한 반응으로 완벽히 균일하게 쌓임',
      stepCoverage: '깊고 좁은 3D 나노 구조도 100%에 가까운 완벽한 단차 피복성!',
      color: '#0EA5E9',
    },
  ],
  quiz: {
    question:
      'OX 퀴즈: 스퍼터링(PVD) 장비에서 SiO₂ 같은 산화물(절연체) 타겟을 증착할 때는 전하 쌓임(Charge-up)을 막기 위해 DC 대신 RF 전원을 사용해야 한다.',
    answer: true,
    explanation:
      '정답은 O! 전기가 통하지 않는 절연체 타겟은 DC 전원을 쓰면 표면에 양전하가 쌓여 플라즈마가 유지되지 않으므로, 교류인 RF(13.56 MHz) 전원을 사용합니다.',
  } satisfies BayQuizItem,
};

/**
 * 3. 식각 (Etching & Plasma Ashing) 중앙 데이터
 */
export type AshingGasId = 'O2' | 'N2' | 'Ar';

export const ETCHING_BAY_DATA = {
  wetVsDry: {
    title: '습식 식각(Wet Etch) vs 건식 플라즈마 식각(Dry Etch)',
    wet: {
      nameKo: '습식 식각 (Wet Etching)',
      isotropy: '등방성 (Isotropic)',
      summary:
        '화학 약액(산/염기 용액)에 담가 녹여냅니다. 아래 방향뿐 아니라 옆 방향(언더컷, Undercut)으로도 똑같이 깎여 미세 패턴에는 불리합니다.',
      rateSample: '선택비 높음 · 언더컷 발생 (예시)',
    },
    dry: {
      nameKo: '건식 플라즈마 식각 (Dry Etching)',
      isotropy: '이방성 (Anisotropic)',
      summary:
        '플라즈마 이온을 전기장으로 수직 가속해 때려 깎습니다. 옆으로는 거의 깎이지 않고 아래로만 수직으로 깎여 나노미터 미세 회로 형성에 필수입니다.',
      rateSample: '이방성 수직 식각 · 미세 선폭 유지 (예시)',
    },
  },
  ashingIntro:
    '식각으로 아래쪽 박막을 깎아낸 뒤에는, 방패 역할을 했던 감광액(PR)을 깨끗이 없애야 합니다. 이때 감광액을 태워 날려버리는 공정을 플라즈마 애싱(Plasma Ashing / Strip)이라고 합니다.',
  ashingGases: [
    {
      id: 'O2' as AshingGasId,
      nameKo: '산소 (O₂)',
      badge: '주력 애싱 가스 (추천)',
      effectLabel: '감광액 완전 제거 ✓',
      summary:
        '산소 라디칼(O*)이 탄소·수소로 이루어진 유기 감광액과 화학 반응해 CO₂, H₂O 기체로 깨끗하게 태워 배기합니다.',
      removesPr: true,
      damageRisk: '낮음 (유기물 선택적 제거)',
    },
    {
      id: 'N2' as AshingGasId,
      nameKo: '질소 (N₂)',
      badge: '저손상 보조 가스',
      effectLabel: '제거 속도 매우 느림 △',
      summary:
        '단독으로는 유기 감광액을 빠르게 태우기 어렵지만, 산소·수소와 섞어 쓰면 하부 저유전율 막(Low-k) 손상을 줄여주는 보조 역할을 합니다.',
      removesPr: false,
      damageRisk: '매우 낮음 (막 손상 보호)',
    },
    {
      id: 'Ar' as AshingGasId,
      nameKo: '아르곤 (Ar)',
      badge: '비활성 물리 충돌 가스',
      effectLabel: '표면 거칠기·손상 위험 ✕',
      summary:
        '화학 반응을 하지 않는 비활성 기체라서 감광액을 태우지 못합니다. 무거운 이온이 물리적으로 때려 웨이퍼 표면만 거칠게 깎아 손상을 줄 수 있습니다.',
      removesPr: false,
      damageRisk: '높음 (물리적 스퍼터링 손상)',
    },
  ],
  quiz: {
    question:
      'OX 퀴즈: 건식 플라즈마 식각은 아래 방향뿐 아니라 옆으로도 똑같이 깎이는 등방성(Isotropic) 식각이므로 언더컷이 크게 발생한다.',
    answer: false,
    explanation:
      '정답은 X! 옆으로도 똑같이 깎이는 것은 습식(Wet) 등방성 식각이고, 건식 플라즈마 식각은 이온을 수직으로 가속해 아래로만 깎는 이방성(Anisotropic) 식각입니다.',
  } satisfies BayQuizItem,
};

/**
 * 4. 이온주입 (Ion Implantation & Annealing) 중앙 데이터
 */
export const ION_IMPLANT_DATA = {
  cardTitle: '이온주입(Ion Implantation)과 열처리(Annealing)의 역할',
  cardSummary:
    '순수 실리콘(Si)은 전기가 잘 안 통합니다. 붕소(B⁺ · P형)나 인(P⁺ · N형) 같은 불순물 이온을 고전압으로 가속해 실리콘 속으로 쏘아 넣으면(도핑) 트랜지스터의 소스/드레인 영역이 만들어집니다.',
  annealingTitle: '왜 이온주입 뒤에 반드시 열처리(어닐링 · Annealing)를 할까요?',
  annealingPoints: [
    '결정 결함 회복: 빠른 이온들이 실리콘 격자와 부딪혀 깨진 결정 구조(Amorphous 손상)를 고온 열에너지로 다시 반듯하게 복구합니다.',
    '도펀트 활성화(Activation): 격자 틈새에 아무렇게나 끼어 있던 불순물 이온이 실리콘 원자의 정확한 격자 자리로 들어가 실제로 전류를 흘릴 수 있게 활성화됩니다.',
  ],
  energyMinKev: 10,
  energyMaxKev: 120,
  defaultEnergyKev: 50,
  dopants: [
    { id: 'P' as const, label: '인 이온 (P⁺ · N형 도핑)', color: '#A855F7' },
    { id: 'B' as const, label: '붕소 이온 (B⁺ · P형 도핑)', color: '#EC4899' },
  ],
  quiz: {
    question:
      'OX 퀴즈: 이온주입에서 이온의 가속 에너지(keV)를 높일수록 이온이 웨이퍼 내부의 더 깊은 곳까지 침투한다.',
    answer: true,
    explanation:
      '정답은 O! 가속 에너지(keV)가 클수록 이온의 운동 에너지가 커져 웨이퍼 표면 아래 더 깊은 목표 깊이(Projected Range)에 도핑됩니다.',
  } satisfies BayQuizItem,
};

/**
 * 5. CMP (Chemical Mechanical Polishing) 중앙 데이터
 */
export const CMP_DATA = {
  cardTitle: '왜 울퉁불퉁한 웨이퍼 표면을 CMP로 평평하게 갈아낼까요?',
  cardSummary:
    '트랜지스터와 배선을 여러 층 쌓다 보면 표면 높낮이 차이(단차)가 생깁니다. 표면이 울퉁불퉁하면 다음 포토 노광 때 빛의 초점(DOF)이 흐려져 미세 패턴이 뭉개지므로, 화학적 부식(Slurry)과 물리적 연마(Pad)를 동시에 써서 거울처럼 평탄화합니다.',
  mechanicsPoints: [
    '화학적 작용 (Slurry): 슬러리 속 화학 성분이 튀어나온 박막 표면을 살짝 반응시켜 부드럽게 만듭니다.',
    '기계적 작용 (Polishing Pad + Slurry 입자): 회전하는 연마 패드와 나노 연마 입자가 부드러워진 높은 언덕 부분만 선택적으로 갈아냅니다.',
  ],
  sampleParams: '연마 패드 60 rpm · 하향 압력 2.4 psi · 단차 120 nm → < 3 nm (예시값)',
  quiz: {
    question:
      'OX 퀴즈: CMP(화학적·기계적 연마) 공정은 연마 패드의 물리적 힘만으로 웨이퍼를 갈아내며 화학 약품(슬러리)은 사용하지 않는다.',
    answer: false,
    explanation:
      '정답은 X! CMP는 이름(Chemical Mechanical Polishing) 그대로 슬러리의 화학적 반응과 패드·연마 입자의 기계적 마찰을 동시에 이용해 손상 없이 평탄화합니다.',
  } satisfies BayQuizItem,
};

/**
 * 6. 금속배선 (Metallization) 중앙 데이터
 */
export const METALLIZATION_DATA = {
  cardTitle: '구리 배선(Cu) & 비아(Via) — 아파트처럼 반복해서 층을 쌓아요!',
  cardSummary:
    '실리콘 기판 위에 수십억 개의 트랜지스터를 만들었더라도, 서로 전기가 통하도록 길(도로)을 깔아주어야 칩이 동작합니다. 수직 통로인 비아(Via)와 수평 구리 배선(Metal Line)을 만들어 소자들을 입체적으로 연결합니다.',
  repeatCyclePoints: [
    '다층 배선(Multilevel Interconnect)의 비밀: 배선 1층을 깔고 절연막을 덮은 뒤, 앞에서 배운 [증착 → 포토 → 식각 → 구리 채움 → CMP 평탄화] 사이클을 10~15층 이상 반복해 올립니다.',
    '구리 다마신(Damascene) 공정: 구리는 건식 식각이 어려워, 먼저 절연막에 홈과 비아 구멍을 파고 구리를 가득 도금한 뒤 CMP로 윗부분만 갈아내어 배선을 완성합니다.',
  ],
  sampleParams: 'Cu 비저항 1.7 μΩ·cm · Metal 1~2 + Via 연결 (예시값)',
  quiz: {
    question:
      'OX 퀴즈: 반도체 금속배선 공정은 단 한 번만 깔면 끝나며, 앞에서 배운 증착·포토·식각·CMP 공정과는 전혀 무관하다.',
    answer: false,
    explanation:
      '정답은 X! 현대 메모리·시스템 반도체는 수직 비아와 수평 구리 배선을 10층 이상 쌓기 위해 증착 → 포토 → 식각 → CMP를 수십 번 반복합니다.',
  } satisfies BayQuizItem,
};

/**
 * 7. 계측/검사 (Metrology) 중앙 데이터
 */
export const METROLOGY_DATA = {
  cardTitle: 'CD-SEM과 오버레이 계측으로 나노 품질 확인',
  cardSummary:
    '배선까지 완성한 웨이퍼가 설계 규격(선폭, 두께, 층간 정렬)을 정확히 맞췄는지 전자빔 주사현미경(CD-SEM)과 광학 오버레이 계측기로 정밀 검사합니다.',
  quiz: {
    question:
      'OX 퀴즈: 계측/검사(Metrology) 공정에서는 웨이퍼를 부수지 않고(비파괴) 회로 선폭(CD)과 층간 정렬 오차(Overlay)를 측정한다.',
    answer: true,
    explanation:
      '정답은 O! 양산 라인의 CD-SEM과 오버레이 계측기는 웨이퍼를 손상시키지 않고 나노미터 오차를 실시간으로 모니터링합니다.',
  } satisfies BayQuizItem,
};

/**
 * 8. EDS 테스트 (Electrical Die Sorting) 중앙 데이터
 */
export interface WaferDieCoord {
  id: number;
  row: number;
  col: number;
}

// 8x8 격자 중 원형 웨이퍼 안쪽에 들어오는 44개 칩(Die) 좌표
export const WAFER_MAP_DIES: WaferDieCoord[] = (() => {
  const list: WaferDieCoord[] = [];
  let id = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const dr = r - 3.5;
      const dc = c - 3.5;
      if (dr * dr + dc * dc <= 13.5) {
        list.push({ id: id++, row: r, col: c });
      }
    }
  }
  return list;
})();

export const EDS_TEST_DATA = {
  cardTitle: '프로브 카드(Probe Card)와 웨이퍼 맵 수율(Yield)',
  cardSummary:
    '웨이퍼 위에는 수십~수백 개의 똑같은 칩(Die)이 빼곡히 들어 있습니다. EDS 테스트에서는 머리카락보다 가는 수천 개의 탐침(Probe Pin)이 달린 프로브 카드를 칩에 하나씩 접촉시켜 전기 신호를 주고받으며 양품(초록)과 불량(빨강)을 가려냅니다.',
  yieldFormulaDesc:
    '수율(Yield %) = (양품 칩 수 ÷ 전체 칩 수) × 100 · 앞 공정에서 실수가 많을수록 불량 칩이 늘어납니다!',
  quiz: {
    question:
      'OX 퀴즈: EDS 테스트는 웨이퍼를 개별 칩으로 자른(다이싱) 뒤에 진행하므로, 웨이퍼 상태의 웨이퍼 맵(Wafer Map)은 만들 수 없다.',
    answer: false,
    explanation:
      '정답은 X! EDS(Electrical Die Sorting)는 다이싱 전 원형 웨이퍼 상태에서 프로브 카드로 각 칩을 검사해 초록/빨강 웨이퍼 맵을 만들고, 불량 칩에는 잉크 마킹이나 데이터를 남겨 패키징 비용 낭비를 막습니다.',
  } satisfies BayQuizItem,
};

/**
 * 9. 패키징 (Packaging & Final Test) 5단계 데이터
 */
export type PackagingStepId =
  | 'dicing'
  | 'die_attach'
  | 'interconnect'
  | 'molding'
  | 'final_test';

export interface PackagingStepDef {
  order: number;
  id: PackagingStepId;
  nameKo: string;
  nameEn: string;
  actionLabel: string;
  summary: string;
}

export const PACKAGING_DATA = {
  intro:
    'EDS 테스트에서 합격한 양품 칩(Good Die)을 실제로 컴퓨터나 스마트폰 메인보드에 꽂아 쓸 수 있도록 잘라내고, 전기 선을 연결한 뒤, 튼튼한 검은 수지로 감싸는 후공정(Back-End Packaging)입니다.',
  steps: [
    {
      order: 1,
      id: 'dicing',
      nameKo: '웨이퍼 절단 (다이싱)',
      nameEn: 'Wafer Dicing',
      actionLabel: '다이아몬드 블레이드로 웨이퍼 절단',
      summary:
        '얇은 다이아몬드 톱날(또는 레이저)로 웨이퍼의 스크라이브 라인(절단선)을 따라 개별 칩(Die) 조각으로 하나씩 잘라냅니다.',
    },
    {
      order: 2,
      id: 'die_attach',
      nameKo: '칩 붙이기 (다이 어태치)',
      nameEn: 'Die Attach / Bonding',
      actionLabel: '양품 칩을 패키지 기판 위에 부착',
      summary:
        'EDS 맵에서 확인된 초록색 양품 칩만 집어 올려 리드프레임(또는 PCB 패키지 기판) 위에 특수 접착제(DAF/에폭시)로 단단히 고정합니다.',
    },
    {
      order: 3,
      id: 'interconnect',
      nameKo: '와이어 본딩 / 범프 연결',
      nameEn: 'Wire Bonding / Flip-Chip Bump',
      actionLabel: '내부 칩과 외부 단자 전기 연결',
      summary:
        '칩의 미세 패드와 패키지 외부 핀을 아주 가는 금(Au) 와이어로 잇거나(와이어 본딩), 칩을 뒤집어 둥근 솔더 범프(Bump)로 직접 연결합니다(플립칩).',
    },
    {
      order: 4,
      id: 'molding',
      nameKo: '몰딩 (봉지 공정)',
      nameEn: 'EMC Molding',
      actionLabel: '검은 에폭시 수지(EMC)로 칩 보호',
      summary:
        '충격·습기·빛·먼지로부터 여린 반도체 칩과 미세 와이어를 보호하기 위해 검은색 에폭시 몰딩 수지(EMC)로 빈틈없이 감쌉니다.',
    },
    {
      order: 5,
      id: 'final_test',
      nameKo: '최종 패키지 테스트',
      nameEn: 'Final Package Test',
      actionLabel: '완제품 칩 소켓 장착 및 최종 동작 검사',
      summary:
        '완성된 반도체 패키지의 외부 핀을 테스트 소켓에 꽂아 고속 동작, 온도 내구성, 입출력 신호를 최종 검증합니다.',
    },
  ] satisfies PackagingStepDef[],
};

/**
 * 엔딩 등급 산정 함수 (수율 + 퀴즈 정답률 기반 S / A / B / C)
 */
export type EndingGrade = 'S' | 'A' | 'B' | 'C';

export interface EndingGradeInfo {
  grade: EndingGrade;
  titleKo: string;
  commentKo: string;
  badgeBg: string;
  badgeText: string;
}

export function evaluateEndingGrade(
  yieldPct: number,
  quizAccuracyPct: number
): EndingGradeInfo {
  if (yieldPct >= 90 && quizAccuracyPct >= 85) {
    return {
      grade: 'S',
      titleKo: '수석 반도체 공정 엔지니어 (Master Fab Engineer)',
      commentKo:
        '거의 완벽한 수율과 정확한 공정 지식을 보여주셨어요! 실제 양산 팹에서도 에이스 엔지니어가 될 자질이 충분합니다.',
      badgeBg: '#FEF3C7',
      badgeText: '#B45309',
    };
  }
  if (yieldPct >= 75 && quizAccuracyPct >= 70) {
    return {
      grade: 'A',
      titleKo: '우수 클린룸 엔지니어 (Senior Process Engineer)',
      commentKo:
        '탄탄한 이론과 꼼꼼한 장비 조작으로 높은 수율을 달성했습니다! 공정 도감에서 헷갈렸던 부분만 가볍게 복습해 보세요.',
      badgeBg: '#E0F2FE',
      badgeText: '#0369A1',
    };
  }
  if (yieldPct >= 60) {
    return {
      grade: 'B',
      titleKo: '성장형 팹 엔지니어 (Associate Fab Engineer)',
      commentKo:
        '반도체 전 공정을 끝까지 완주했습니다! 다음 번엔 장비 순서와 정렬 오차를 더 세심하게 챙겨 S등급에 도전해 보세요.',
      badgeBg: '#D1FAE5',
      badgeText: '#047857',
    };
  }
  return {
    grade: 'C',
    titleKo: '신입 클린룸 실습생 (Junior Fab Trainee)',
    commentKo:
      '무사히 첫 반도체 칩을 완성했어요! 공정 도감으로 각 장비의 핵심 원리를 복습한 뒤 다시 도전하면 수율이 훨씬 올라갈 거예요.',
    badgeBg: '#F1F5F9',
    badgeText: '#334155',
  };
}

/**
 * '공정 도감' 메뉴 전체 항목 데이터
 */
export interface EncyclopediaEntry {
  id: string;
  category: string;
  titleKo: string;
  titleEn: string;
  equipment: string;
  summary: string;
  keyTakeaway: string;
  relatedBayId?:
    | FabBayId
    | 'gowning'
    | 'air_shower'
    | 'oxidation'
    | 'packaging'
    | 'transistor_ending';
}

export const PROCESS_ENCYCLOPEDIA: EncyclopediaEntry[] = [
  {
    id: 'enc_gowning',
    category: '입장 준비',
    titleKo: '방진복 착용 & 반입 물품 점검',
    titleEn: 'Gowning & Cleanroom Protocol',
    equipment: '탈의실 선반 · 반입 금지 점검대',
    summary:
      '클린룸 먼지의 70~80%는 사람에게서 나옵니다. 위에서 아래 순서(실내화→헤어캡→마스크→후드→방진복→방진화→장갑)로 착용해 피부와 일반 의복 분진을 완전히 봉인합니다.',
    keyTakeaway:
      '화장품·향수·일반 종이·연필은 반입 금지! 클린룸 전용 무분진 종이와 전용 펜만 허용됩니다.',
    relatedBayId: 'gowning',
  },
  {
    id: 'enc_airshower',
    category: '입장 준비',
    titleKo: '에어샤워 & 양압·FFU·정전기 대책',
    titleEn: 'Air Shower & Cleanroom Control',
    equipment: '인터락 에어샤워 · FFU · ESD 접지 바닥',
    summary:
      '앞문과 뒷문이 동시에 열리지 않는 인터락(Interlock)을 지키고, 15초간 고압 청정 바람으로 먼지를 털어냅니다. 내부는 +15Pa 양압과 45%RH 습도, FFU 다운플로우로 청정도를 유지합니다.',
    keyTakeaway:
      '방진복의 탄소 줄무늬와 ESD 방진화가 인체 정전기를 전도성 바닥 접지로 안전하게 흘려보냅니다.',
    relatedBayId: 'air_shower',
  },
  {
    id: 'enc_cleaning',
    category: '1. 세정',
    titleKo: '웨이퍼 세정',
    titleEn: 'Wafer Cleaning',
    equipment: '초순수(UPW) Wet Cleaning Station',
    summary:
      '초순수와 약액으로 자연 산화막, 파티클, 유기물, 슬러리 잔여물을 씻어냅니다. 맨 처음 한 번이 아니라 포토·식각·증착·CMP 사이마다 반복 수행합니다.',
    keyTakeaway:
      '반도체 전체 공정의 약 30~40%를 차지할 만큼 수율 확보의 기본이 되는 필수 단계입니다.',
    relatedBayId: 'cleaning',
  },
  {
    id: 'enc_oxidation',
    category: '열산화',
    titleKo: '열산화 (SiO₂ 산화막 성장)',
    titleEn: 'Thermal Oxidation',
    equipment: '고온 확산로 · 열산화 장비',
    summary:
      '깨끗한 실리콘(Si) 웨이퍼를 고온의 산소(O₂) 분위기에서 반응시켜 표면에 균일한 절연 산화막(SiO₂)을 성장시킵니다.',
    keyTakeaway:
      '산화막은 원래 실리콘 표면보다 위로도 자라지만, 실리콘 일부를 소모하며 아래로도 약 44% 깊이만큼 파고들어 자랍니다.',
    relatedBayId: 'oxidation',
  },
  {
    id: 'enc_photo',
    category: '2. 포토 (노란 조명)',
    titleKo: '포토 리소그래피 (노광)',
    titleEn: 'Photolithography (Yellow Room)',
    equipment: '스핀 코터 · 마스크 얼라이너 · ArF/EUV 스캐너 · 광학현미경',
    summary:
      '감광액(PR)이 파란 빛과 자외선에 반응하지 않도록 유리 칸막이 안 노란 조명 아래에서 HMDS 처리→스핀 코팅→소프트 베이크→노광→PEB→현상→하드 베이크→현미경 검사를 진행합니다.',
    keyTakeaway:
      '실제 팹에서는 ArF 액침(193nm)과 초고진공 반사형 거울 기반 EUV(13.5nm), 나노 선폭 측정용 CD-SEM을 사용합니다.',
    relatedBayId: 'photo',
  },
  {
    id: 'enc_etching',
    category: '3. 식각',
    titleKo: '식각 & 플라즈마 애싱',
    titleEn: 'Etching & Plasma Ashing',
    equipment: '습식 식각조 · ICP 건식 플라즈마 식각기 · 애셔',
    summary:
      '습식 식각은 아래·옆 모두 깎이는 등방성(언더컷 발생), 건식 플라즈마 식각은 아래로만 수직으로 깎이는 이방성입니다. 식각 후에는 산소(O₂) 플라즈마 애싱으로 감광액을 태워 제거합니다.',
    keyTakeaway:
      'O₂는 감광액을 CO₂·H₂O로 깨끗이 제거하지만, Ar은 물리 충돌로 표면 손상을 일으킬 수 있습니다.',
    relatedBayId: 'etching',
  },
  {
    id: 'enc_deposition',
    category: '4. 증착',
    titleKo: '박막 증착 (PVD · CVD · ALD)',
    titleEn: 'Thin-Film Deposition',
    equipment: 'Co-Sputtering(PVD) · PECVD · ALD',
    summary:
      '스퍼터링(PVD)은 Ar⁺ 플라즈마로 타겟 원자를 튕겨 증착하며 금속 타겟은 DC, 절연체(산화물) 타겟은 RF 전원을 씁니다. CVD는 기체 화학반응, ALD는 전구체/퍼지 반복으로 원자 1층씩 쌓습니다.',
    keyTakeaway:
      '학교 Co-Sputtering 순서: 로드락→TMP 고진공→Ar 주입→스로틀 밸브→전원(DC/RF)→기판 회전→플라즈마 점화→증착!',
    relatedBayId: 'deposition',
  },
  {
    id: 'enc_ion',
    category: '5. 전공정',
    titleKo: '이온주입 & 열처리(어닐링)',
    titleEn: 'Ion Implantation & Annealing',
    equipment: '고에너지 이온주입기 · 급속 열처리(RTA)',
    summary:
      '붕소(B⁺)나 인(P⁺) 이온을 가속 에너지(keV)로 조절해 원하는 깊이만큼 실리콘에 주입합니다. 이어서 열처리(어닐링)로 깨진 결정 결함을 복구하고 도펀트를 전기적으로 활성화합니다.',
    keyTakeaway:
      '가속 에너지(keV)가 높을수록 이온이 웨이퍼 내부의 더 깊은 위치까지 침투합니다.',
    relatedBayId: 'ion_implant',
  },
  {
    id: 'enc_cmp',
    category: '6. 전공정',
    titleKo: 'CMP 평탄화',
    titleEn: 'Chemical Mechanical Polishing',
    equipment: 'CMP 폴리싱 패드 & 슬러리 공급기',
    summary:
      '공정이 쌓여 울퉁불퉁해진 표면을 슬러리의 화학 반응과 연마 패드의 기계적 마찰로 거울처럼 평평하게 갈아냅니다.',
    keyTakeaway:
      '표면이 평탄해야 다음 노광 단계에서 초점(DOF)이 흐려지지 않고 다층 배선을 올릴 수 있습니다.',
    relatedBayId: 'cmp',
  },
  {
    id: 'enc_metal',
    category: '7. 전공정',
    titleKo: '구리 금속배선 & 비아',
    titleEn: 'Metallization & Multilevel Interconnect',
    equipment: '구리 도금(ECP) · 다마신 배선 설비',
    summary:
      '수직 구멍(Via)과 수평 구리 배선으로 트랜지스터들을 연결합니다. 1층을 깔고 나서 증착→포토→식각→CMP를 10층 이상 반복해 입체 회로 고속도로를 완성합니다.',
    keyTakeaway:
      '구리는 저항이 낮아 신호 전달이 빠르지만 식각이 어려워 다마신(홈 파고 채운 뒤 CMP) 방식을 씁니다.',
    relatedBayId: 'metallization',
  },
  {
    id: 'enc_metrology',
    category: '8. 전공정',
    titleKo: '계측 및 결함 검사',
    titleEn: 'Metrology & Inspection',
    equipment: 'CD-SEM · 오버레이 계측기',
    summary:
      '웨이퍼를 부수지 않고 전자빔(CD-SEM)으로 나노미터 회로 선폭과 층간 정렬 오차(Overlay)를 정밀 측정해 품질을 보증합니다.',
    keyTakeaway:
      '불량 원인을 조기에 발견해 앞선 공정 장비 조건을 즉시 보정(Feedback)하는 핵심 눈 역할을 합니다.',
    relatedBayId: 'metrology',
  },
  {
    id: 'enc_eds',
    category: '9. 전공정 마무리',
    titleKo: 'EDS 웨이퍼 전기 테스트',
    titleEn: 'Electrical Die Sorting',
    equipment: '웨이퍼 프로버 & 프로브 카드',
    summary:
      '웨이퍼를 자르기 전 상태에서 프로브 카드의 미세 바늘을 각 칩(Die)에 접촉시켜 양품(초록)과 불량(빨강)을 판별하고 웨이퍼 맵과 수율(%)을 산출합니다.',
    keyTakeaway:
      '앞 공정에서 실수가 많을수록 불량 칩이 증가해 수율이 떨어집니다.',
    relatedBayId: 'eds_test',
  },
  {
    id: 'enc_packaging',
    category: '10. 후공정',
    titleKo: '반도체 패키징 & 최종 테스트',
    titleEn: 'Semiconductor Packaging',
    equipment: '다이싱 쏘 · 본더 · 몰딩기 · 최종 테스터',
    summary:
      '웨이퍼 절단(다이싱) → 양품 칩 붙이기(다이 어태치) → 와이어 본딩 또는 플립칩 범프 연결 → 에폭시 몰딩(EMC) → 최종 패키지 테스트를 거쳐 완제품 칩이 탄생합니다.',
    keyTakeaway:
      '여린 실리콘 다이를 외부 충격·습기로부터 보호하고 메인보드와 신호를 주고받을 수 있게 해줍니다.',
    relatedBayId: 'packaging',
  },
  {
    id: 'enc_transistor_ending',
    category: '엔딩 · 소자 완성',
    titleKo: '완성된 트랜지스터 (MOSFET) 동작',
    titleEn: 'Finished Transistor & Gate Channel Control',
    equipment: '완제품 칩 내부 나노 트랜지스터',
    summary:
      '산화(게이트 산화막), 증착·포토·식각(게이트), 이온주입(소스·드레인) 공정이 모여 하나의 트랜지스터가 됩니다. 게이트 전압을 켜면 아래 채널이 열려 전자가 소스에서 드레인으로 흐릅니다.',
    keyTakeaway:
      '수십억 개의 이 작은 트랜지스터 스위치가 켜지고 꺼지며 0과 1의 디지털 연산을 수행합니다.',
    relatedBayId: 'transistor_ending',
  },
  {
    id: 'enc_safety',
    category: '팹 안전 & 시약장',
    titleKo: '비상 정지(EMO) · 시약장 GHS · 행동 수칙',
    titleEn: 'EMO Safety · GHS · Cleanroom Conduct',
    equipment: '장비 EMO 스위치 · 배기 시약장 · MSDS',
    summary:
      '모든 장비에는 초록 MAIN ON, 빨간 OFF, 노란 커버 안 빨간 비상 정지(EMO) 버튼이 있습니다. 이상 상황(연기·경고음) 발생 시 EMO를 누르고, 화살표 방향으로 돌려서 해제합니다. 약품 사용 전엔 MSDS·보호구·배기 팬과 GHS 6대 경고 그림을 확인해야 합니다.',
    keyTakeaway:
      '클린룸에서는 절대 뛰지 않고, 방진 장갑을 낀 손으로 얼굴이나 마스크를 만지지 않는 것이 기본 안전 수칙입니다.',
  },
];

/**
 * [비상 정지] 장비 전원 및 EMO 안전 제어 설정
 */
export const EMERGENCY_STOP_CONFIG = {
  mainOnLabel: 'MAIN ON (초록)',
  offLabel: 'OFF (빨강)',
  emoLabel: '비상 정지 EMO (노란 커버 안 빨강)',
  firstCheckTitle: '장비 안전 점검: 비상 정지(EMO) 버튼 위치 확인',
  firstCheckDesc:
    '장비를 처음 가동하기 전에 반드시 비상 정지 버튼의 위치를 익혀야 합니다. 위 조작 패널에서 노란 안전 커버를 열어 빨간 비상 정지 버튼을 직접 클릭해 확인하세요!',
  abnormalEvents: [
    {
      title: '장비 챔버 과열 및 연기(Smoke) 감지!',
      detail: '전원부 과부하로 연기가 발생하고 경고음이 울리고 있습니다! 즉시 노란 커버를 열고 빨간 비상 정지(EMO) 버튼을 누르세요!',
    },
    {
      title: '가스/진공 압력 이상 경고음 발생!',
      detail: '공정 라인에 이상 압력과 연기가 감지되었습니다! 즉시 노란 커버 안의 빨간 비상 정지(EMO) 버튼을 눌러 장비를 차단하세요!',
    },
  ],
  releaseGuide:
    '비상 정지 버튼이 눌려 잠긴 상태입니다. 원인을 점검한 뒤 버튼 위 화살표(↻ 시계 방향)로 돌려서 해제하고, 초록 MAIN ON을 눌러 다시 가동하세요.',
};

/**
 * [시약장] MSDS · 보호구 · 배기 팬 & GHS 경고 그림 6종
 */
export type GhsSymbolId =
  | 'skull'
  | 'health'
  | 'flame'
  | 'oxidizer'
  | 'corrosive'
  | 'environment';

export interface GhsPictogramItem {
  id: GhsSymbolId;
  symbolTitle: string;
  meaningKo: string;
  meaningEn: string;
  description: string;
  fabExample: string;
}

export const CHEMICAL_CABINET_DATA = {
  preUseChecks: [
    {
      id: 'msds' as const,
      titleKo: '1. MSDS (물질안전보건자료) 확인',
      subtitle: 'Material Safety Data Sheet',
      summary:
        '약품을 꺼내기 전 반드시 MSDS를 읽어 유해성, 끓는점, 섞으면 안 되는 물질(금수성/혼촉금지), 누출 및 피부 접촉 시 응급조치 방법을 확인합니다.',
    },
    {
      id: 'ppe' as const,
      titleKo: '2. 내화학 보호구 (PPE) 착용',
      subtitle: 'Personal Protective Equipment',
      summary:
        '일반 방진복과 방진 장갑은 산(Acid)·유기용제에 뚫릴 수 있으므로, 약품 취급 전에는 반드시 보안경(고글), 내화학 장갑, 내산성 앞치마를 추가로 착용합니다.',
    },
    {
      id: 'exhaust' as const,
      titleKo: '3. 국소 배기 팬 (Exhaust Fan) 가동 확인',
      subtitle: 'Fume Hood & Scrubber',
      summary:
        '시약장과 습식 세정 스테이션 위쪽의 배기 팬이 작동해 유해 가스와 증기를 음압으로 빨아들여 정화(Scrubber) 배출합니다. 배기 팬이 꺼진 상태에서는 절대 시약병을 열면 안 됩니다.',
    },
  ],
  ghsPictograms: [
    {
      id: 'skull',
      symbolTitle: '해골과 X자 뼈',
      meaningKo: '급성 독성',
      meaningEn: 'Acute Toxicity',
      description: '소량만 들이마시거나 삼키고 피부에 닿아도 생명을 위협할 수 있는 고독성 물질입니다.',
      fabExample: '예: 불산(HF), 아르신(AsH₃) 등 독성 가스',
    },
    {
      id: 'health',
      symbolTitle: '사람 상반신 (가슴 별표)',
      meaningKo: '호흡기 과민성',
      meaningEn: 'Respiratory Sensitizer / Health Hazard',
      description: '들이마셨을 때 호흡기 과민성(천식·알레르기)이나 발암성·장기 손상을 일으킬 수 있는 물질입니다.',
      fabExample: '예: 일부 감광액 성분, NMP 용제, 실란 계열',
    },
    {
      id: 'flame',
      symbolTitle: '불꽃',
      meaningKo: '인화성',
      meaningEn: 'Flammable',
      description: '열, 스파크, 불꽃에 닿으면 매우 쉽게 불이 붙는 가연성 액체·기체입니다.',
      fabExample: '예: IPA(이소프로필 알코올), 아세톤, 포토레지스트 시너',
    },
    {
      id: 'oxidizer',
      symbolTitle: '원 위의 불꽃',
      meaningKo: '산화성',
      meaningEn: 'Oxidizing',
      description: '스스로 타지 않더라도 산소를 공급해 다른 물질의 불을 폭발적으로 크게 만드는 물질입니다.',
      fabExample: '예: 고농도 과산화수소(H₂O₂), 질산(HNO₃)',
    },
    {
      id: 'corrosive',
      symbolTitle: '부식 (손과 금속에 액체 방울)',
      meaningKo: '부식성',
      meaningEn: 'Corrosive',
      description: '피부와 눈에 닿으면 심각한 화학 화상을 입히고 금속 설비를 녹이는 강산·강염기 물질입니다.',
      fabExample: '예: 황산(H₂SO₄), 염산(HCl), TMAH 현상액',
    },
    {
      id: 'environment',
      symbolTitle: '죽은 나무와 물고기',
      meaningKo: '수생 환경 유해성',
      meaningEn: 'Hazardous to the Aquatic Environment',
      description: '하수나 강으로 그대로 흘려보내면 물고기와 수생 생태계를 파괴하므로 반드시 전용 폐액통에 수거해야 합니다.',
      fabExample: '예: 중금속 이온 포함 CMP 슬러리 폐액, 구리 도금액',
    },
  ] satisfies GhsPictogramItem[],
};

/**
 * [AI 안내 NPC] 구역별 컨텍스트 및 추천 질문
 */
export interface ZoneContextInfo {
  id: string;
  nameKo: string;
  nameEn: string;
  description: string;
  quickQuestions: string[];
}

export const ZONE_CONTEXT_MAP: Record<string, ZoneContextInfo> = {
  gowning: {
    id: 'gowning',
    nameKo: '탈의실 (방진복 착용 구역)',
    nameEn: 'Gowning Room',
    description: '위에서 아래 순서로 방진복 7단계를 입고 반입 금지 물품을 점검하는 구역',
    quickQuestions: [
      '왜 방진복을 위에서 아래 순서로 입나요?',
      '왜 일반 종이와 연필은 클린룸 반입 금지인가요?',
      '장갑 낀 손으로 얼굴을 만지면 왜 안 되나요?',
    ],
  },
  air_shower: {
    id: 'air_shower',
    nameKo: '에어샤워실',
    nameEn: 'Air Shower Chamber',
    description: '앞문·뒷문 인터락과 15초 HEPA 고압 바람으로 먼지를 제거하는 구역',
    quickQuestions: [
      '앞문과 뒷문이 동시에 안 열리는 인터락이 뭔가요?',
      '에어샤워에서 왜 팔을 들고 회전하나요?',
      '클린룸 양압(+15 Pa)이 왜 필요한가요?',
    ],
  },
  corridor: {
    id: 'corridor',
    nameKo: '정사각형 클린룸 실습실 중앙',
    nameEn: 'Cleanroom Practice Lab Center',
    description: 'FFU 다운플로우, OHT 자동 반송 레일, ESD 접지 바닥, 가운데 삼성전자 관계자와 FOUP 거치대 구역',
    quickQuestions: [
      '천장에 매달려 움직이는 OHT와 FOUP은 무엇인가요?',
      '클린룸에서 왜 뛰면 안 되나요?',
      '천장 FFU에서 공기가 위에서 아래로 흐르는 이유는 뭔가요?',
    ],
  },
  chemical_cabinet: {
    id: 'chemical_cabinet',
    nameKo: '클린룸 시약장 (안전 점검 구역)',
    nameEn: 'Chemical Storage Cabinet',
    description: 'MSDS 확인, 보호구 착용, 배기 팬 가동, GHS 경고 그림 6종 점검 구역',
    quickQuestions: [
      '약품을 쓰기 전에 MSDS를 왜 꼭 확인해야 하나요?',
      '시약장 위 배기 팬은 어떤 원리로 보호해 주나요?',
      '불꽃 그림과 원 위의 불꽃(산화성) 차이는 뭔가요?',
    ],
  },
  cleaning: {
    id: 'cleaning',
    nameKo: '1번 세정 장비',
    nameEn: 'Wafer Cleaning Station',
    description: '초순수(UPW)와 세정액으로 웨이퍼 표면의 파티클과 자연 산화막을 씻어내는 구역',
    quickQuestions: [
      '초순수(UPW)는 일반 수돗물과 어떻게 다른가요?',
      '왜 다른 공정 사이마다 세정을 계속 반복하나요?',
      '장비 비상 정지(EMO) 버튼은 언제 어떻게 해제하나요?',
    ],
  },
  photo: {
    id: 'photo',
    nameKo: '2번 포토 구역 (옐로우 룸)',
    nameEn: 'Photolithography Yellow Room',
    description: '유리 칸막이 안 노란 조명 아래 감광액 도포·노광·현상·현미경 검사를 하는 구역',
    quickQuestions: [
      '포토 구역만 왜 노란색 조명을 쓰나요?',
      '스핀 코터 RPM이 빠를수록 막이 얇아지는 이유가 뭔가요?',
      'ArF 액침(193nm)과 EUV(13.5nm)의 가장 큰 차이는 무엇인가요?',
    ],
  },
  etching: {
    id: 'etching',
    nameKo: '3번 식각 장비',
    nameEn: 'Plasma Etching Station',
    description: '습식(등방성) vs 건식 플라즈마(이방성) 식각과 산소 플라즈마 애싱을 진행하는 구역',
    quickQuestions: [
      '등방성 식각과 이방성 식각의 차이가 뭔가요?',
      '식각 후 플라즈마 애싱에는 왜 산소(O₂) 가스를 쓰나요?',
      '아르곤(Ar) 가스로 애싱하면 왜 문제가 생기나요?',
    ],
  },
  deposition: {
    id: 'deposition',
    nameKo: '4번 증착 장비',
    nameEn: 'Thin-Film Deposition Station',
    description: 'Co-Sputtering(PVD), CVD, ALD로 나노 두께 박막을 입히는 구역',
    quickQuestions: [
      '스퍼터링에서 금속은 DC, 산화물은 RF 전원을 쓰는 이유가 뭔가요?',
      'TMP 고진공을 먼저 만드는 이유는 무엇인가요?',
      'CVD와 ALD(원자층 증착)는 어떤 차이가 있나요?',
    ],
  },
  ion_implant: {
    id: 'ion_implant',
    nameKo: '5번 이온주입 Bay',
    nameEn: 'Ion Implantation Bay',
    description: '붕소/인 이온을 가속해 실리콘에 주입하고 열처리(어닐링)하는 구역',
    quickQuestions: [
      '이온 가속 에너지(keV)를 높이면 웨이퍼 안에서 어떻게 달라지나요?',
      '이온주입 후 왜 반드시 열처리(어닐링)를 해야 하나요?',
      'P형(붕소)과 N형(인) 도핑은 어떤 역할을 하나요?',
    ],
  },
  cmp: {
    id: 'cmp',
    nameKo: '6번 CMP 평탄화 Bay',
    nameEn: 'Chemical Mechanical Polishing Bay',
    description: '연마 패드와 슬러리로 울퉁불퉁한 웨이퍼 표면을 평평하게 갈아내는 구역',
    quickQuestions: [
      '웨이퍼 표면을 CMP로 평탄화하지 않으면 다음 포토 공정에서 어떤 문제가 생기나요?',
      'CMP에서 화학적 작용과 기계적 작용은 각각 누가 하나요?',
    ],
  },
  metallization: {
    id: 'metallization',
    nameKo: '7번 금속배선 Bay',
    nameEn: 'Metallization Bay',
    description: '수직 비아(Via)와 다층 구리(Cu) 배선으로 트랜지스터들을 연결하는 구역',
    quickQuestions: [
      '비아(Via)와 금속배선은 어떤 역할을 하나요?',
      '왜 다층 배선에서 증착·포토·식각·CMP를 반복하나요?',
      '구리 다마신(Damascene) 공정이란 무엇인가요?',
    ],
  },
  metrology: {
    id: 'metrology',
    nameKo: '8번 계측/검사 Bay',
    nameEn: 'Metrology & Inspection Bay',
    description: 'CD-SEM과 오버레이 계측기로 나노 선폭과 층간 정렬 오차를 검사하는 구역',
    quickQuestions: [
      '일반 광학 현미경 대신 CD-SEM을 쓰는 이유가 뭔가요?',
      '오버레이(Overlay) 계측은 무엇을 확인하는 건가요?',
    ],
  },
  eds_test: {
    id: 'eds_test',
    nameKo: '9번 EDS 테스트 Bay',
    nameEn: 'Electrical Die Sorting Bay',
    description: '프로브 카드로 개별 칩(Die)의 전기 동작을 검사하고 수율(%)과 웨이퍼 맵을 산출하는 구역',
    quickQuestions: [
      'EDS 테스트에서 프로브 카드의 역할이 뭔가요?',
      '수율(Yield)이 중요한 이유와 불량을 줄이는 방법이 궁금해요.',
    ],
  },
  packaging: {
    id: 'packaging',
    nameKo: '후공정 패키징 구역',
    nameEn: 'Packaging & Final Test',
    description: '다이싱 → 다이 어태치 → 와이어 본딩/범프 → 몰딩 → 최종 테스트를 진행하는 구역',
    quickQuestions: [
      '와이어 본딩과 플립칩 범프 방식의 차이가 뭔가요?',
      '검은 수지(EMC)로 몰딩을 하는 이유가 무엇인가요?',
    ],
  },
};




