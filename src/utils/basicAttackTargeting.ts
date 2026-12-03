import { ChampionDefinition } from '../data/champions';
import { ParticleMonster } from '../data/gameSystems';

export interface CameraAimPose {
  originX: number;
  originY: number;
  originZ: number;
  dirX: number;
  dirY: number;
  dirZ: number;
}

export type CrosshairAimState =
  | 'default'
  | 'melee_out_of_range'
  | 'melee_in_range'
  | 'ranged_in_range';

export interface AimedMonsterCandidate {
  monster: ParticleMonster;
  x: number;
  z: number;
  distXZ: number;
  rayError: number;
}

function segmentsIntersect2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): boolean {
  const ccw = (p1x: number, p1z: number, p2x: number, p2z: number, p3x: number, p3z: number) =>
    (p3z - p1z) * (p2x - p1x) > (p2z - p1z) * (p3x - p1x);
  return (
    ccw(ax, az, cx, cz, dx, dz) !== ccw(bx, bz, cx, cz, dx, dz) &&
    ccw(ax, az, bx, bz, cx, cz) !== ccw(ax, az, bx, bz, dx, dz)
  );
}

/**
 * Checks whether solid cleanroom walls/closed doors block line-of-sight on the XZ plane.
 */
export function isBlockedByCleanroomWall(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  rearDoorOpen: boolean
): boolean {
  // Partition wall between air shower and cleanroom (Z = -2.3)
  if ((az > -2.3 && bz < -2.3) || (az < -2.3 && bz > -2.3)) {
    const t = (-2.3 - az) / (bz - az);
    const ix = ax + (bx - ax) * t;
    if (!rearDoorOpen || Math.abs(ix) >= 0.95) {
      return true;
    }
  }

  // Photo zone south glass wall (Z = -13.6, X in [-10, -4.4], doorway in [-8.2, -5.4])
  if (segmentsIntersect2D(ax, az, bx, bz, -10, -13.6, -8.2, -13.6)) return true;
  if (segmentsIntersect2D(ax, az, bx, bz, -5.4, -13.6, -4.4, -13.6)) return true;

  // Photo zone east glass wall (X = -4.4, Z in [-22.3, -13.6], doorway in [-19.4, -16.6])
  if (segmentsIntersect2D(ax, az, bx, bz, -4.4, -16.6, -4.4, -13.6)) return true;
  if (segmentsIntersect2D(ax, az, bx, bz, -4.4, -22.3, -4.4, -19.4)) return true;

  return false;
}

/**
 * Evaluates which monsters are currently aimed at under the center crosshair for a given champion's basicAttack stats.
 */
export function findBasicAttackTargets(
  champion: ChampionDefinition,
  aim: CameraAimPose,
  monsters: ParticleMonster[],
  monsterPositions: Record<string, { x: number; z: number }>,
  rearDoorOpen: boolean,
  comboStep = 0
): AimedMonsterCandidate[] {
  if (monsters.length === 0) return [];

  const atk = champion.basicAttack;
  const range = atk.range;
  const hLen = Math.hypot(aim.dirX, aim.dirZ);
  const fwdX = hLen > 0.001 ? aim.dirX / hLen : 0;
  const fwdZ = hLen > 0.001 ? aim.dirZ / hLen : -1;

  if (atk.type === 'melee' || atk.type === 'mid') {
    if (aim.dirY > 0.62) return [];
    const halfConeRad = (((atk.coneAngleDeg ?? 60) * 0.5) * Math.PI) / 180;
    const cosLimit = Math.cos(halfConeRad);
    const maxDist = range + 0.15;

    const inCone: AimedMonsterCandidate[] = [];
    for (let i = 0; i < monsters.length; i++) {
      const m = monsters[i];
      if (m.hp <= 0) continue;
      const live = monsterPositions[m.id];
      const mx = live ? live.x : m.x;
      const mz = live ? live.z : m.z;
      const dx = mx - aim.originX;
      const dz = mz - aim.originZ;
      const distXZ = Math.hypot(dx, dz);
      if (distXZ > maxDist) continue;

      const dotXZ = distXZ > 0.001 ? (dx * fwdX + dz * fwdZ) / distXZ : 1;
      if (dotXZ < cosLimit && distXZ > 0.72) continue;

      if (isBlockedByCleanroomWall(aim.originX, aim.originZ, mx, mz, rearDoorOpen)) {
        continue;
      }

      inCone.push({
        monster: m,
        x: mx,
        z: mz,
        distXZ,
        rayError: 1 - dotXZ,
      });
    }

    inCone.sort((a, b) => a.rayError - b.rayError || a.distXZ - b.distXZ);

    // Ground (cone AoE) and HEPA (wind cone AoE) hit all enemies inside the cone
    if (champion.id === 'ground' || champion.id === 'hepa') {
      return inCone;
    }

    // Argon: hits primary aimed target (up to 2 on 3rd X-slash)
    const maxTargets = comboStep % 3 === 2 ? 2 : 1;
    return inCone.slice(0, maxTargets);
  }

  // Ranged (Lumen, Sputty, Dopan): pick single closest target along center crosshair ray
  let best: AimedMonsterCandidate | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < monsters.length; i++) {
    const m = monsters[i];
    if (m.hp <= 0) continue;
    const live = monsterPositions[m.id];
    const mx = live ? live.x : m.x;
    const mz = live ? live.z : m.z;

    const dx = mx - aim.originX;
    const dz = mz - aim.originZ;
    const distXZ = Math.hypot(dx, dz);
    if (distXZ > range + 0.25) continue;

    const t =
      dx * aim.dirX + (0.72 - aim.originY) * aim.dirY + dz * aim.dirZ;
    if (t < 0.2 || t > range + 0.4) continue;

    const rx = aim.originX + aim.dirX * t;
    const ry = aim.originY + aim.dirY * t;
    const rz = aim.originZ + aim.dirZ * t;
    const clampedY = Math.max(0.24, Math.min(1.26, ry));
    const err3D = Math.hypot(rx - mx, ry - clampedY, rz - mz);

    const dotXZ = distXZ > 0.001 ? (dx * fwdX + dz * fwdZ) / distXZ : 1;
    const perpXZ = Math.abs(dx * fwdZ - dz * fwdX);
    const levelAimHit =
      Math.abs(aim.dirY) < 0.24 && dotXZ > 0.96 && perpXZ <= 0.58;

    if (err3D > 0.65 && !levelAimHit) continue;
    if (isBlockedByCleanroomWall(aim.originX, aim.originZ, mx, mz, rearDoorOpen)) {
      continue;
    }

    const score = err3D + t * 0.03;
    if (score < bestScore) {
      bestScore = score;
      best = {
        monster: m,
        x: mx,
        z: mz,
        distXZ,
        rayError: err3D,
      };
    }
  }

  return best ? [best] : [];
}

/**
 * Lightweight zero-allocation crosshair state evaluator called inside FabScene useFrame.
 */
export function evaluateCrosshairAimState(
  champion: ChampionDefinition,
  aim: CameraAimPose,
  monsters: ParticleMonster[],
  monsterPositions: Record<string, { x: number; z: number }>,
  rearDoorOpen: boolean
): CrosshairAimState {
  const isMelee = champion.basicAttack.type === 'melee';
  if (monsters.length === 0) {
    return isMelee ? 'melee_out_of_range' : 'default';
  }
  const hits = findBasicAttackTargets(champion, aim, monsters, monsterPositions, rearDoorOpen, 0);
  if (isMelee) {
    return hits.length > 0 ? 'melee_in_range' : 'melee_out_of_range';
  }
  return hits.length > 0 ? 'ranged_in_range' : 'default';
}
