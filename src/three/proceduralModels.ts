import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const geometryCache = new Map<string, THREE.BufferGeometry>();

function cached<T extends THREE.BufferGeometry>(key: string, factory: () => T): T {
  const existing = geometryCache.get(key);
  if (existing) return existing as T;
  const created = factory();
  geometryCache.set(key, created);
  return created;
}

/**
 * Chamfered/rounded box using Three.js RoundedBoxGeometry, cached by rounded dimensions.
 */
export function getRoundedBoxGeo(
  width: number,
  height: number,
  depth: number,
  segments = 3,
  radius = 0.04
): RoundedBoxGeometry {
  const safeR = Math.min(radius, width * 0.45, height * 0.45, depth * 0.45);
  const key = `rb:${width.toFixed(3)}:${height.toFixed(3)}:${depth.toFixed(3)}:${segments}:${safeR.toFixed(3)}`;
  return cached(key, () => new RoundedBoxGeometry(width, height, depth, segments, safeR));
}

/**
 * Sculpted character cleanroom suit torso (broad rounded chest/shoulders, tapered waist, flared hip).
 */
export function getContouredTorsoGeo(): THREE.LatheGeometry {
  return cached('char:torso', () => {
    const pts = [
      new THREE.Vector2(0.001, -0.27),
      new THREE.Vector2(0.185, -0.26),
      new THREE.Vector2(0.205, -0.18),
      new THREE.Vector2(0.172, -0.04),
      new THREE.Vector2(0.195, 0.12),
      new THREE.Vector2(0.212, 0.21),
      new THREE.Vector2(0.165, 0.275),
      new THREE.Vector2(0.088, 0.305),
      new THREE.Vector2(0.001, 0.31),
    ];
    const geo = new THREE.LatheGeometry(pts, 20);
    geo.scale(1.06, 1.0, 0.84);
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Sculpted character sleeve/pant limb with subtle fabric drape bulge and cuff taper.
 */
export function getContouredLimbGeo(
  topR: number,
  midR: number,
  botR: number,
  height: number
): THREE.LatheGeometry {
  const key = `char:limb:${topR.toFixed(3)}:${midR.toFixed(3)}:${botR.toFixed(3)}:${height.toFixed(3)}`;
  return cached(key, () => {
    const h2 = height * 0.5;
    const pts = [
      new THREE.Vector2(0.001, -h2),
      new THREE.Vector2(botR * 0.88, -h2),
      new THREE.Vector2(botR, -h2 * 0.72),
      new THREE.Vector2(midR * 0.94, -h2 * 0.2),
      new THREE.Vector2(midR * 1.05, h2 * 0.15),
      new THREE.Vector2(topR, h2 * 0.76),
      new THREE.Vector2(topR * 0.82, h2),
      new THREE.Vector2(0.001, h2),
    ];
    const geo = new THREE.LatheGeometry(pts, 16);
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Sculpted cleanroom hood/collar neck gaiter ring.
 */
export function getSculptedCollarGeo(): THREE.LatheGeometry {
  return cached('char:collar', () => {
    const pts = [
      new THREE.Vector2(0.135, -0.05),
      new THREE.Vector2(0.165, -0.03),
      new THREE.Vector2(0.148, 0.03),
      new THREE.Vector2(0.125, 0.06),
      new THREE.Vector2(0.105, 0.05),
    ];
    const geo = new THREE.LatheGeometry(pts, 18);
    geo.scale(1.04, 1.0, 0.92);
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Curved 3D cleanroom surgical mask shell wrapping smoothly over the lower face.
 */
export function getCurvedMaskGeo(): THREE.ExtrudeGeometry {
  return cached('char:mask', () => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.145, -0.068);
    shape.quadraticCurveTo(0, -0.105, 0.145, -0.068);
    shape.lineTo(0.155, 0.025);
    shape.quadraticCurveTo(0.06, 0.045, 0, 0.062);
    shape.quadraticCurveTo(-0.06, 0.045, -0.155, 0.025);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.014,
      bevelThickness: 0.016,
    });
    // Curve the flat extruded mask gently around Y so it hugs the head sphere
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const bend = -x * x * 1.95;
      pos.setZ(i, z + bend);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Beveled plasma blade / dagger geometry (Argon 3rd-person & 1st-person).
 */
export function getBeveledBladeGeo(length: number, width: number, thickness: number): THREE.ExtrudeGeometry {
  const key = `blade:${length.toFixed(3)}:${width.toFixed(3)}:${thickness.toFixed(3)}`;
  return cached(key, () => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(width * 0.55, length * 0.16);
    shape.lineTo(width * 0.44, length * 0.72);
    shape.lineTo(0, length);
    shape.lineTo(-width * 0.44, length * 0.72);
    shape.lineTo(-width * 0.55, length * 0.16);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: thickness * 0.45,
      bevelThickness: thickness * 0.65,
    });
    geo.translate(0, 0, -thickness * 0.5);
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Beveled hexagonal-kite copper shield geometry (Ground 3rd-person & 1st-person).
 */
export function getHexShieldGeo(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const key = `shield:${width.toFixed(3)}:${height.toFixed(3)}:${depth.toFixed(3)}`;
  return cached(key, () => {
    const hw = width * 0.5;
    const hh = height * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(0, hh);
    shape.lineTo(hw * 0.88, hh * 0.68);
    shape.lineTo(hw, -hh * 0.08);
    shape.lineTo(hw * 0.56, -hh * 0.76);
    shape.lineTo(0, -hh);
    shape.lineTo(-hw * 0.56, -hh * 0.76);
    shape.lineTo(-hw, -hh * 0.08);
    shape.lineTo(-hw * 0.88, hh * 0.68);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.016,
      bevelThickness: 0.016,
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Recurve S-curved bow limb geometry (Lumen 3rd-person & 1st-person).
 */
export function getBowLimbGeo(side: 1 | -1, scale = 1, radius = 0.016): THREE.TubeGeometry {
  const key = `bow:${side}:${scale.toFixed(3)}:${radius.toFixed(3)}`;
  return cached(key, () => {
    const s = side;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, s * 0.06 * scale, 0.01 * scale),
      new THREE.Vector3(0, s * 0.22 * scale, -0.04 * scale),
      new THREE.Vector3(0, s * 0.36 * scale, -0.11 * scale),
      new THREE.Vector3(0, s * 0.45 * scale, -0.06 * scale),
    ]);
    return new THREE.TubeGeometry(curve, 18, radius * scale, 10, false);
  });
}

/**
 * Sweeping aerodynamic wind ribbon tube (HEPA).
 */
export function getWindRibbonGeo(variant: number, scale = 1): THREE.TubeGeometry {
  const key = `wind:${variant}:${scale.toFixed(3)}`;
  return cached(key, () => {
    const pts: THREE.Vector3[] = [];
    const turns = 1.25;
    const steps = 16;
    const baseAngle = variant * ((Math.PI * 2) / 3);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = baseAngle + t * Math.PI * 2 * turns;
      const r = (0.14 + Math.sin(t * Math.PI) * 0.06) * scale;
      const y = (t - 0.5) * 0.28 * scale;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 24, 0.012 * scale, 8, false);
  });
}

/**
 * Curved industrial piping / corrugated exhaust conduit / cable run for semiconductor equipment.
 */
export function getPipeGeo(
  points: [number, number, number][],
  radius: number,
  tubularSegments = 24
): THREE.TubeGeometry {
  const key = `pipe:${radius.toFixed(3)}:${tubularSegments}:${points.map((p) => p.map((v) => v.toFixed(2)).join(',')).join('|')}`;
  return cached(key, () => {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      'catmullrom',
      0.22
    );
    return new THREE.TubeGeometry(curve, tubularSegments, radius, 12, false);
  });
}

/**
 * Domed semiconductor vacuum bell chamber (Etch / Deposition / Sputter).
 */
export function getVacuumDomeGeo(radius: number, height: number): THREE.LatheGeometry {
  const key = `eq:dome:${radius.toFixed(3)}:${height.toFixed(3)}`;
  return cached(key, () => {
    const pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(radius * 1.12, 0),
      new THREE.Vector2(radius * 1.12, height * 0.14),
      new THREE.Vector2(radius, height * 0.18),
      new THREE.Vector2(radius, height * 0.62),
      new THREE.Vector2(radius * 0.86, height * 0.84),
      new THREE.Vector2(radius * 0.52, height * 0.96),
      new THREE.Vector2(0.001, height),
    ];
    const geo = new THREE.LatheGeometry(pts, 24);
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Stepped EUV / ArF projection optics lens column for Photolithography Scanner.
 */
export function getLensColumnGeo(): THREE.LatheGeometry {
  return cached('eq:photolens', () => {
    const pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.24, 0.08),
      new THREE.Vector2(0.32, 0.12),
      new THREE.Vector2(0.32, 0.36),
      new THREE.Vector2(0.28, 0.4),
      new THREE.Vector2(0.28, 0.64),
      new THREE.Vector2(0.36, 0.68),
      new THREE.Vector2(0.36, 0.88),
      new THREE.Vector2(0.26, 0.94),
      new THREE.Vector2(0.001, 0.96),
    ];
    const geo = new THREE.LatheGeometry(pts, 24);
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Tapered electron-beam / CD-SEM microscope column for Metrology station.
 */
export function getMicroscopeColumnGeo(): THREE.LatheGeometry {
  return cached('eq:cdsem', () => {
    const pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.11, 0.16),
      new THREE.Vector2(0.14, 0.22),
      new THREE.Vector2(0.14, 0.52),
      new THREE.Vector2(0.2, 0.58),
      new THREE.Vector2(0.2, 0.78),
      new THREE.Vector2(0.15, 0.84),
      new THREE.Vector2(0.001, 0.86),
    ];
    const geo = new THREE.LatheGeometry(pts, 22);
    geo.computeVertexNormals();
    return geo;
  });
}
