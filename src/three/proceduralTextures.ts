import * as THREE from 'three';

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, etc.)
 * Used strictly for scaling rendering cost (DPR, shadows), never altering scene content or logic.
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * White cleanroom ESD bunny suit fabric texture with subtle weave, fold shading, and conductive carbon grid stripes.
 */
export function createEsdSuitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 256, 256);
  baseGrad.addColorStop(0, '#F8FBFF');
  baseGrad.addColorStop(0.5, '#EEF4FB');
  baseGrad.addColorStop(1, '#F5F9FF');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle diagonal micro-twill cleanroom fabric weave
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let i = -256; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }

  // Soft fabric drape & wrinkle shading streaks
  for (let i = 0; i < 6; i++) {
    const y = 24 + i * 42;
    const g = ctx.createLinearGradient(0, y - 10, 0, y + 10);
    g.addColorStop(0, 'rgba(148, 163, 184, 0)');
    g.addColorStop(0.5, 'rgba(148, 163, 184, 0.12)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 10, 256, 20);
  }

  // Conductive carbon-fiber ESD grid stripes
  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 2.2;
  const step = 32;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
  ctx.lineWidth = 1;
  for (let i = 16; i < 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Procedural realistic cleanroom floor textures:
 * - corridor & gowning: light gray subtly reflective epoxy with crisp conductive seams
 * - photo: warm amber-yellow epoxy safe-light zone
 * - airshower: brushed stainless steel perforated grating
 */
export function createCleanroomFloorTexture(
  variant: 'gowning' | 'airshower' | 'corridor' | 'photo'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'gowning') {
    // Light gray seamless architectural epoxy slab
    ctx.fillStyle = '#DFE5EC';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle epoxy resin tone mottling
    for (let i = 0; i < 180; i++) {
      const rx = (i * 97) % 512;
      const ry = (i * 173) % 512;
      const rad = 16 + (i % 5) * 9;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(148,163,184,0.06)';
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#C2CCD8';
    ctx.lineWidth = 3;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  } else if (variant === 'airshower') {
    // Brushed stainless steel perforated floor plate
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#BCC6D3');
    grad.addColorStop(0.5, '#CFD8E3');
    grad.addColorStop(1, '#B4BFCF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Fine brushed metal grain lines
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 512; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Recessed stainless suction holes
    for (let x = 16; x < 512; x += 32) {
      for (let y = 16; y < 512; y += 32) {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(x, y, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 506);
  } else if (variant === 'photo') {
    // Photo Bay conductive gray-amber epoxy under yellow safe-light
    ctx.fillStyle = '#EBE3BA';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 160; i++) {
      const rx = (i * 113) % 512;
      const ry = (i * 199) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254,240,138,0.12)' : 'rgba(180,83,9,0.05)';
      ctx.beginPath();
      ctx.arc(rx, ry, 18 + (i % 4) * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#C8A858';
    ctx.lineWidth = 3;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  } else {
    // Main Lab Cleanroom Floor: Sleek Light-Gray Conductive Epoxy
    ctx.fillStyle = '#DAE1E9';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic epoxy trowel polish & micro mineral flecks
    for (let i = 0; i < 240; i++) {
      const rx = (i * 131 + 19) % 512;
      const ry = (i * 223 + 37) % 512;
      const rad = 14 + (i % 6) * 7;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.065)' : 'rgba(100,116,139,0.045)';
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp dark-gray conductive epoxy expansion joints
    ctx.strokeStyle = '#B8C3D0';
    ctx.lineWidth = 3.5;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Fine carbon-conductive grounding micro-grid dots
    ctx.fillStyle = 'rgba(71, 85, 105, 0.14)';
    for (let tx = 0; tx < 512; tx += 128) {
      for (let ty = 0; ty < 512; ty += 128) {
        for (let dx = 32; dx <= 96; dx += 32) {
          for (let dy = 32; dy <= 96; dy += 32) {
            ctx.beginPath();
            ctx.arc(tx + dx, ty + dy, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Linear roughness map for epoxy floors so specular reflections vary organically across slabs and seams.
 */
export function createEpoxyRoughnessTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base glossy-satin epoxy (~0.22 roughness -> ~56/255)
  ctx.fillStyle = 'rgb(54, 54, 54)';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 220; i++) {
    const x = (i * 89) % 256;
    const y = (i * 151) % 256;
    const r = 8 + (i % 5) * 6;
    const shade = i % 2 === 0 ? 44 : 68;
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slightly rougher conductive joint lines (~0.45 -> 115/255)
  ctx.strokeStyle = 'rgb(120, 120, 120)';
  ctx.lineWidth = 3;
  for (let p = 0; p <= 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Linear brushed stainless steel roughness map for nozzles, OHT rails, frames, and chambers.
 */
export function createBrushedSteelRoughnessTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgb(64, 64, 64)';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const shade = 48 + ((y * 37) % 36);
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Procedural micro-perforated FFU ULPA ceiling grille texture.
 */
export function createCeilingFfuGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#DCE3EC';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle honeycomb / louver filter mesh
  ctx.fillStyle = '#94A3B8';
  for (let y = 8; y < 256; y += 12) {
    for (let x = 8; x < 256; x += 12) {
      ctx.fillRect(x, y, 5, 5);
    }
  }

  // Brushed aluminum perimeter bezel
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates ESD Floor Grounding Symbol Decal Texture (접지 표시).
 */
export function createEsdGroundMarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Standard Ground Symbol (⏚)
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 48);
  ctx.lineTo(128, 115);
  ctx.moveTo(74, 115);
  ctx.lineTo(182, 115);
  ctx.moveTo(92, 138);
  ctx.lineTo(164, 138);
  ctx.moveTo(110, 161);
  ctx.lineTo(146, 161);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 28px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ESD 접지', 128, 206);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates crisp Korean/English signage textures for walls and bays.
 */
export function createSignageTexture(
  title: string,
  subtitle: string,
  options?: {
    bgColor?: string;
    borderColor?: string;
    titleColor?: string;
    subtitleColor?: string;
    badgeText?: string;
    badgeBg?: string;
  }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;

  const bgColor = options?.bgColor ?? '#FFFFFF';
  const borderColor = options?.borderColor ?? '#CBD5E1';
  const titleColor = options?.titleColor ?? '#0F172A';
  const subtitleColor = options?.subtitleColor ?? '#475569';

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 640, 240);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 620, 220);

  if (options?.badgeText) {
    ctx.fillStyle = options.badgeBg ?? '#0284C7';
    ctx.fillRect(205, 24, 230, 38);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.badgeText, 320, 44);
  }

  ctx.fillStyle = titleColor;
  ctx.font = '800 42px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 320, options?.badgeText ? 114 : 96);

  ctx.fillStyle = subtitleColor;
  ctx.font = '600 24px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(subtitle, 320, options?.badgeText ? 172 : 158);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates Wall Environmental Panel Texture showing Cleanliness, Temp, Humidity, Positive Pressure (예시값).
 */
export function createWallEnvPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 640, 420);

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 624, 404);

  // Header
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(16, 16, 608, 64);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '800 24px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('클린룸 실시간 환경 모니터 (예시값)', 34, 56);

  const rows = [
    { label: '청정도 (ISO Class)', val: 'Class 5 (100)', color: '#34D399' },
    { label: '실내 온도 (Temp)', val: '22.0 ± 0.1 ℃', color: '#FBBF24' },
    { label: '상대 습도 (Humidity)', val: '45.0 ± 1.0 %RH', color: '#60A5FA' },
    { label: '실내 양압 (Pressure)', val: '+15.0 Pa', color: '#A78BFA' },
  ];

  rows.forEach((row, i) => {
    const y = 104 + i * 74;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(24, y, 592, 60);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.label, 42, y + 38);

    ctx.fillStyle = row.color;
    ctx.font = '700 24px "JetBrains Mono", "Noto Sans KR", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(row.val, 596, y + 38);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates diagonal pastel safety floor tape texture.
 */
export function createSafetyStripeTexture(
  colorA = '#FDE68A',
  colorB = '#475569'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = colorB;
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 64, 64);
    ctx.lineTo(x + 32, 64);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Generates crisp floor number tile decal (1~10) placed in front of each cleanroom station.
 */
export function createFloorNumberTexture(
  order: number,
  labelKo: string,
  themeColor: string,
  state: 'completed' | 'next' | 'pending'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);

  const ringColor =
    state === 'completed' ? '#10B981' : state === 'next' ? '#0EA5E9' : themeColor;
  const bgColor =
    state === 'completed'
      ? '#ECFDF5'
      : state === 'next'
        ? '#E0F2FE'
        : '#FFFFFF';

  // Outer drop shadow ring
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = state === 'next' ? 16 : 11;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  // Inner subtle circle
  ctx.fillStyle = ringColor;
  ctx.beginPath();
  ctx.arc(128, 104, 58, 0, Math.PI * 2);
  ctx.fill();

  // Large Step Number (1~10)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 66px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(order), 128, 106);

  // Station Label beneath number
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 30px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.fillText(labelKo, 128, 196);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates high-detail glowing semiconductor HMI monitor UI texture for equipment control consoles.
 */
export function createEquipmentScreenTexture(
  stationId: string,
  nameKo: string,
  themeColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B1220';
  ctx.fillRect(0, 0, 512, 320);

  // Header bar
  ctx.fillStyle = '#162238';
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillStyle = themeColor;
  ctx.fillRect(0, 46, 512, 3);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 20px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`HMI // ${nameKo}`, 18, 24);

  // Status pill inside screen
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(392, 10, 104, 28);
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2;
  ctx.strokeRect(392, 10, 104, 28);
  ctx.fillStyle = '#6EE7B7';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ACTIVE', 444, 25);

  // Left: Wafer chamber map schematic
  ctx.fillStyle = '#111C30';
  ctx.fillRect(16, 62, 188, 188);
  ctx.strokeStyle = '#253654';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 62, 188, 188);

  const cx = 110;
  const cy = 156;
  ctx.strokeStyle = themeColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();

  // Die grid on wafer schematic
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  for (let dx = -42; dx <= 42; dx += 14) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy - 48);
    ctx.lineTo(cx + dx, cy + 48);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy + dx);
    ctx.lineTo(cx + 48, cy + dx);
    ctx.stroke();
  }

  // Right: Telemetry waveform & recipe parameters
  ctx.fillStyle = '#111C30';
  ctx.fillRect(218, 62, 278, 104);
  ctx.strokeStyle = '#253654';
  ctx.strokeRect(218, 62, 278, 104);

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const seed = stationId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  for (let x = 0; x <= 250; x += 10) {
    const y = 116 + Math.sin((x + seed) * 0.06) * 24 + Math.cos((x + seed) * 0.13) * 8;
    if (x === 0) ctx.moveTo(232 + x, y);
    else ctx.lineTo(232 + x, y);
  }
  ctx.stroke();

  // Bottom right metric cards
  const metrics = [
    { k: 'PRESS', v: '12.4 mT', c: '#38BDF8' },
    { k: 'TEMP', v: '22.0 ℃', c: '#34D399' },
    { k: 'FLOW', v: '420 sccm', c: '#FBBF24' },
  ];
  metrics.forEach((m, idx) => {
    const mx = 218 + idx * 95;
    ctx.fillStyle = '#111C30';
    ctx.fillRect(mx, 178, 88, 72);
    ctx.strokeStyle = '#253654';
    ctx.strokeRect(mx, 178, 88, 72);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(m.k, mx + 8, 198);
    ctx.fillStyle = m.c;
    ctx.font = '800 15px "JetBrains Mono", monospace';
    ctx.fillText(m.v, mx + 8, 228);
  });

  // Footer recipe progress bar
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(16, 266, 480, 34);
  ctx.fillStyle = themeColor;
  ctx.fillRect(20, 270, 340, 26);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('RECIPE STEP 04 / 05  72%', 486, 284);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates crisp yellow/black cleanroom safety & hazard warning sticker texture.
 */
export function createWarningStickerTexture(
  variant: 'esd' | 'hv' | 'laser' | 'chem' = 'esd'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, 256, 128);

  // Diagonal hazard border at top & bottom
  ctx.fillStyle = '#111827';
  for (let x = -20; x < 280; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 14, 0);
    ctx.lineTo(x + 6, 14);
    ctx.lineTo(x - 8, 14);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, 114);
    ctx.lineTo(x + 14, 114);
    ctx.lineTo(x + 6, 128);
    ctx.lineTo(x - 8, 128);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 122);

  // Left hazard triangle
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(54, 28);
  ctx.lineTo(90, 94);
  ctx.lineTo(18, 94);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(54, 38);
  ctx.lineTo(80, 88);
  ctx.lineTo(28, 88);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 54, 70);

  // Right text
  const title =
    variant === 'hv'
      ? '고전압 주의'
      : variant === 'laser'
        ? '레이저 주의'
        : variant === 'chem'
          ? '약품 주의'
          : '정전기(ESD)';
  const sub =
    variant === 'hv'
      ? 'HIGH VOLTAGE'
      : variant === 'laser'
        ? 'CLASS 4 OPTICS'
        : variant === 'chem'
          ? 'CORROSIVE GAS'
          : 'CAUTION / CLEAN';

  ctx.fillStyle = '#111827';
  ctx.font = '900 26px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 102, 54);
  ctx.font = '800 15px "JetBrains Mono", monospace';
  ctx.fillText(sub, 102, 84);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates dark brushed-metal equipment nameplate badge mounted on the front bezel.
 */
export function createEquipmentNameplateTexture(
  order: number,
  nameKo: string,
  nameEn: string,
  themeColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 122);

  // Left step index badge
  ctx.fillStyle = themeColor;
  ctx.fillRect(14, 14, 96, 100);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 48px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(order).padStart(2, '0'), 62, 66);

  // Equipment name
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 34px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(nameKo, 130, 48);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(nameEn.toUpperCase(), 130, 88);

  // Corner mounting rivet dots
  ctx.fillStyle = '#94A3B8';
  [
    [492, 20],
    [492, 108],
  ].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates equipment ventilation louver grill texture.
 */
export function createEquipmentGrillTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 12; y < 118; y += 14) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(14, y, 228, 7);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(14, y + 7, 228, 2);
  }

  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Linear fibrous roughness texture for fluffy cotton-ball particle monsters.
 */
export function createFluffyFurRoughnessTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgb(218, 218, 218)';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const len = 6 + (i % 7) * 2;
    const ang = ((i * 53) % 360) * (Math.PI / 180);
    const shade = 165 + ((i * 29) % 75);
    ctx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.55)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

/**
 * Spin Coater front digital panel displaying RPM and Time (no company logos).
 */
export function createSpinCoaterPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 124);

  // Digital readout boxes
  ctx.fillStyle = '#020617';
  ctx.fillRect(14, 14, 138, 62);
  ctx.fillRect(162, 14, 80, 62);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 138, 62);
  ctx.strokeRect(162, 14, 80, 62);

  ctx.fillStyle = '#64748B';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SPEED (RPM)', 22, 30);
  ctx.fillText('TIME', 170, 30);

  ctx.fillStyle = '#38BDF8';
  ctx.font = '900 28px "JetBrains Mono", monospace';
  ctx.fillText('3000', 22, 62);

  ctx.fillStyle = '#34D399';
  ctx.fillText('00:30', 168, 62);

  // Membrane buttons at bottom
  const btns = [
    { x: 14, w: 68, label: 'RUN', bg: '#059669', fg: '#ECFDF5' },
    { x: 92, w: 68, label: 'STOP', bg: '#DC2626', fg: '#FEF2F2' },
    { x: 170, w: 72, label: 'VAC', bg: '#0284C7', fg: '#F0F9FF' },
  ];
  btns.forEach((b) => {
    ctx.fillStyle = b.bg;
    ctx.fillRect(b.x, 88, b.w, 26);
    ctx.fillStyle = b.fg;
    ctx.font = '800 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, 106);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Hotplate front red 7-segment temperature readout texture.
 */
export function createHotplateDisplayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 124);

  // Recessed black LED window
  ctx.fillStyle = '#050505';
  ctx.fillRect(18, 22, 168, 72);
  ctx.strokeStyle = '#27272A';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 22, 168, 72);

  // Dim segment ghost + bright red temperature digits
  ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
  ctx.font = '900 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('888.8', 172, 72);

  ctx.fillStyle = '#EF4444';
  ctx.fillText('110.0', 172, 72);

  ctx.fillStyle = '#FCA5A5';
  ctx.font = '800 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('°C', 194, 48);

  // HEAT indicator dot
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(204, 78, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('HEAT', 216, 82);

  ctx.fillStyle = '#6B7280';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText('BAKE TEMP SET', 18, 112);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Mask Aligner alignment monitor texture with dual microscope fields & crosshairs.
 */
export function createMaskAlignerScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 40);
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('MASK ALIGNER // SPLIT-FIELD OPTICS', 16, 26);

  // Dual microscope viewports (Left & Right optical channels)
  [132, 380].forEach((cx, idx) => {
    const cy = 154;
    ctx.fillStyle = '#171408';
    ctx.fillRect(cx - 108, 56, 216, 196);
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 108, 56, 216, 196);

    // Mask alignment square
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - 34, cy - 34, 68, 68);

    // Wafer crosshair inside mask box
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx, cy + 24);
    ctx.stroke();

    // Microscope reticle cross
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 96, cy);
    ctx.lineTo(cx + 96, cy);
    ctx.moveTo(cx, cy - 84);
    ctx.lineTo(cx, cy + 84);
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(idx === 0 ? 'LEFT OBJ' : 'RIGHT OBJ', cx, 240);
  });

  // Footer alignment telemetry
  ctx.fillStyle = '#111827';
  ctx.fillRect(16, 266, 480, 38);
  ctx.fillStyle = '#34D399';
  ctx.font = '800 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('dX: +0.1 um   dY: 0.0 um   dTheta: 0.00 deg', 28, 290);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * 19-inch black equipment rack front faceplate texture for Co-Sputtering system:
 * stacked RF Power, DC Power, Pressure Gauge, Rotation Controller, and Throttle Valve Controller.
 */
export function createSputterRackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B0F17';
  ctx.fillRect(0, 0, 512, 1024);

  // Vertical 19-inch rack rails with screw holes
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 26, 1024);
  ctx.fillRect(486, 0, 26, 1024);
  ctx.fillStyle = '#64748B';
  for (let y = 24; y < 1010; y += 36) {
    ctx.beginPath();
    ctx.arc(13, y, 4, 0, Math.PI * 2);
    ctx.arc(499, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const modules = [
    {
      y: 28,
      h: 162,
      title: 'RF POWER SUPPLY (13.56 MHz)',
      readout: '200 W  |  REF: 1 W',
      accent: '#A855F7',
      ledColor: '#34D399',
    },
    {
      y: 206,
      h: 162,
      title: 'DC POWER SUPPLY',
      readout: '380 V  |  0.45 A',
      accent: '#38BDF8',
      ledColor: '#34D399',
    },
    {
      y: 384,
      h: 152,
      title: 'VACUUM PRESSURE GAUGE',
      readout: '3.2E-6 Torr  |  5.0 mT',
      accent: '#34D399',
      ledColor: '#38BDF8',
    },
    {
      y: 552,
      h: 148,
      title: 'STAGE ROTATION CONTROLLER',
      readout: '20.0 RPM  CW',
      accent: '#F59E0B',
      ledColor: '#FBBF24',
    },
    {
      y: 716,
      h: 148,
      title: 'THROTTLE VALVE CONTROLLER',
      readout: 'OPEN 48.5%  AUTO',
      accent: '#06B6D4',
      ledColor: '#34D399',
    },
  ];

  modules.forEach((m) => {
    // Module bezel
    ctx.fillStyle = '#18212F';
    ctx.fillRect(32, m.y, 448, m.h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, m.y, 448, m.h);

    // Top accent strip
    ctx.fillStyle = m.accent;
    ctx.fillRect(34, m.y + 2, 444, 6);

    // Title
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(m.title, 48, m.y + 34);

    // Glowing LED digital display screen
    ctx.fillStyle = '#030712';
    ctx.fillRect(48, m.y + 50, 290, 62);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, m.y + 50, 290, 62);

    ctx.fillStyle = m.accent;
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.fillText(m.readout, 62, m.y + 89);

    // Status LED + small rotary dial graphic
    ctx.fillStyle = m.ledColor;
    ctx.beginPath();
    ctx.arc(372, m.y + 72, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(424, m.y + 82, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Bottom vent slots
    ctx.fillStyle = '#0F172A';
    for (let vx = 48; vx < 440; vx += 24) {
      ctx.fillRect(vx, m.y + m.h - 24, 16, 10);
    }
  });

  // Lower blank louver panel
  ctx.fillStyle = '#111827';
  ctx.fillRect(32, 882, 448, 114);
  ctx.strokeStyle = '#1F2937';
  ctx.strokeRect(32, 882, 448, 114);
  ctx.fillStyle = '#05080F';
  for (let ly = 898; ly < 986; ly += 14) {
    ctx.fillRect(52, ly, 408, 6);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Optical Inspection Microscope widescreen monitor display texture (no logos).
 */
export function createMicroscopeScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B1120';
  ctx.fillRect(0, 0, 640, 384);

  // Header
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 640, 44);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('OPTICAL INSPECTION // BRIGHT-FIELD 50X', 18, 28);

  // Main live optical wafer field view
  ctx.fillStyle = '#17253D';
  ctx.fillRect(16, 58, 412, 308);

  // Illuminated copper/silicon circuit traces
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3;
  for (let x = 44; x <= 400; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 76);
    ctx.lineTo(x, 348);
    ctx.stroke();
  }
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  for (let y = 94; y <= 336; y += 44) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(412, y);
    ctx.stroke();
  }

  // Measurement crosshair reticle
  ctx.strokeStyle = '#22C55E';
  ctx.lineWidth = 2;
  ctx.strokeRect(162, 160, 120, 104);
  ctx.beginPath();
  ctx.moveTo(110, 212);
  ctx.lineTo(334, 212);
  ctx.moveTo(222, 110);
  ctx.lineTo(222, 314);
  ctx.stroke();

  // Right telemetry panel
  ctx.fillStyle = '#111827';
  ctx.fillRect(442, 58, 182, 308);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(442, 58, 182, 308);

  const specs = [
    { k: 'OBJECTIVE', v: '50x / 0.80 NA', c: '#38BDF8' },
    { k: 'ILLUM', v: 'EPI LED 92%', c: '#FDE047' },
    { k: 'FOCUS Z', v: '+14.2 um', c: '#34D399' },
    { k: 'DEFECTS', v: '0 FOUND', c: '#34D399' },
  ];
  specs.forEach((s, idx) => {
    const sy = 80 + idx * 70;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(s.k, 456, sy);
    ctx.fillStyle = s.c;
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.fillText(s.v, 456, sy + 26);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}


