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
 * White cleanroom ESD bunny suit fabric texture with conductive carbon grid stripes.
 */
export function createEsdSuitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F8FBFF';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 2.5;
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

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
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
  return texture;
}

/**
 * Procedural pastel cleanroom tile floor textures per zone (conductive ESD grid on corridor).
 */
export function createCleanroomFloorTexture(
  variant: 'gowning' | 'airshower' | 'corridor' | 'photo'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'gowning') {
    ctx.fillStyle = '#F3F7F5';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#D9E4DF';
    ctx.lineWidth = 4;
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
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#64748B';
    for (let x = 16; x < 512; x += 32) {
      for (let y = 16; y < 512; y += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 506);
  } else if (variant === 'photo') {
    // Photo Bay conductive tile under yellow safe light
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#D97706';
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
    // Conductive ESD Raised Access Floor Tiles
    ctx.fillStyle = '#ECF4FF';
    ctx.fillRect(0, 0, 512, 512);

    // Copper/Carbon Conductive Grid Lines
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 4;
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

    // Subtle conductive carbon weave & airflow perforation dots
    ctx.fillStyle = 'rgba(37, 99, 235, 0.2)';
    for (let tx = 0; tx < 512; tx += 128) {
      for (let ty = 0; ty < 512; ty += 128) {
        for (let dx = 28; dx <= 100; dx += 24) {
          for (let dy = 28; dy <= 100; dy += 24) {
            ctx.beginPath();
            ctx.arc(tx + dx, ty + dy, 2.5, 0, Math.PI * 2);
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
