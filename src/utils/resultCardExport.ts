import { EndingTierDefinition, ENDING_TIERS } from '../data/gameSystems';
import { EndingGradeInfo } from '../data/processSteps';

export interface ResultCardExportParams {
  playerName: string;
  championNameKo: string;
  championRoleKo: string;
  tier: EndingTierDefinition;
  totalScore: number;
  gradeInfo: EndingGradeInfo;
  yieldPct: number;
  goodDies: number;
  totalDies: number;
  quizAccuracy: number;
  quizCorrect: number;
  quizAttempts: number;
  monstersSlain: number;
  timeFormatted: string;
  gold: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function exportResultCardPng(params: ResultCardExportParams): void {
  const width = 1200;
  const height = 675;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background Navy Gradient
  const bgGrad = ctx.createRadialGradient(600, 260, 60, 600, 338, 720);
  bgGrad.addColorStop(0, '#13285B');
  bgGrad.addColorStop(0.55, '#09142E');
  bgGrad.addColorStop(1, '#040916');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer Gold Border Frame
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 20, 20, width - 40, height - 40, 24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 32, 32, width - 64, height - 64, 18);
  ctx.stroke();

  // Header
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 16px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText('CLEANROOM FAB ARENA · COMPLETION CERTIFICATE', 60, 76);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  const displayName = params.playerName.trim() || '신입 엔지니어';
  ctx.fillText(`${displayName}의 반도체 팹 완주 리포트`, 60, 120);

  ctx.fillStyle = '#93C5FD';
  ctx.font = 'bold 18px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(`챔피언: ${params.championNameKo} (${params.championRoleKo}) · 보유 골드 ${params.gold} G`, 60, 152);

  // Right Top Grade Stamp
  drawRoundedRect(ctx, 1020, 56, 116, 100, 18);
  ctx.fillStyle = params.gradeInfo.badgeBg;
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = params.gradeInfo.badgeText;
  ctx.textAlign = 'center';
  ctx.font = '900 46px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(params.gradeInfo.grade, 1078, 112);
  ctx.font = 'bold 13px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(`SCORE ${params.totalScore}`, 1078, 140);
  ctx.textAlign = 'left';

  // Center Tier Hero Box
  drawRoundedRect(ctx, 60, 180, 1080, 148, 20);
  ctx.fillStyle = 'rgba(11, 23, 54, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Drawn Mini IC Chip Emblem inside Tier Box
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 92, 208, 92, 92, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38BDF8';
  for (let p = 0; p < 4; p++) {
    ctx.fillRect(104 + p * 19, 198, 10, 10);
    ctx.fillRect(104 + p * 19, 300, 10, 10);
  }
  ctx.fillStyle = '#FDE047';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FAB IC', 138, 250);
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  ctx.fillText('PASS', 138, 270);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FCD34D';
  ctx.font = 'bold 16px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(`획득 티어 · ${params.tier.nameEn.toUpperCase()} TIER`, 212, 224);

  ctx.fillStyle = '#FDE68A';
  ctx.font = '900 44px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(params.tier.nameKo, 212, 275);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 17px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(params.tier.descriptionKo, 212, 308);

  // 4 Stat Cards
  const stats = [
    {
      label: '최종 웨이퍼 수율',
      value: `${params.yieldPct}%`,
      sub: `양품 ${params.goodDies} / ${params.totalDies} 칩`,
      accent: '#34D399',
    },
    {
      label: '퀴즈 정답률',
      value: `${params.quizAccuracy}%`,
      sub: `정답 ${params.quizCorrect} / ${Math.max(1, params.quizAttempts)}문제`,
      accent: '#38BDF8',
    },
    {
      label: '파티클 몬스터 처치',
      value: `${params.monstersSlain}마리`,
      sub: '클린룸 청정 수호',
      accent: '#C084FC',
    },
    {
      label: '총 걸린 시간',
      value: params.timeFormatted,
      sub: '탈의실 → 칩 완성',
      accent: '#FBBF24',
    },
  ];

  stats.forEach((st, idx) => {
    const cx = 60 + idx * 276;
    const cy = 354;
    drawRoundedRect(ctx, cx, cy, 252, 136, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = st.accent;
    ctx.font = 'bold 15px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
    ctx.fillText(st.label, cx + 22, cy + 36);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 36px "JetBrains Mono", "Noto Sans KR", sans-serif';
    ctx.fillText(st.value, cx + 22, cy + 84);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 14px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
    ctx.fillText(st.sub, cx + 22, cy + 114);
  });

  // Bottom 5-Tier Ladder Strip
  drawRoundedRect(ctx, 60, 514, 1080, 96, 16);
  ctx.fillStyle = 'rgba(8, 15, 36, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ENDING_TIERS.forEach((t, idx) => {
    const tx = 84 + idx * 212;
    const isCurrent = t.id === params.tier.id;
    drawRoundedRect(ctx, tx, 534, 186, 56, 12);
    ctx.fillStyle = isCurrent ? 'rgba(245, 158, 11, 0.25)' : 'rgba(30, 41, 59, 0.65)';
    ctx.fill();
    ctx.strokeStyle = isCurrent ? '#FBBF24' : 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = isCurrent ? 2.5 : 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = isCurrent ? '#FDE047' : '#94A3B8';
    ctx.font = `${isCurrent ? '900' : '700'} 16px "Plus Jakarta Sans", "Noto Sans KR", sans-serif`;
    ctx.fillText(`${t.order}. ${t.nameKo}`, tx + 93, 562);
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(t.nameEn.toUpperCase(), tx + 93, 580);
    ctx.textAlign = 'left';

    if (idx < ENDING_TIERS.length - 1) {
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('→', tx + 191, 568);
    }
  });

  // Trigger Download
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const safeName = (params.playerName.trim() || 'engineer').replace(/[^a-zA-Z0-9가-힣_-]/g, '_');
  link.download = `semicon-fab-${safeName}-${params.tier.id}.png`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
