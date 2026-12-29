// Glacier's skip: reads the house and picks a draw, guard, freeze or takeout,
// then delivers with difficulty-scaled error. Sweeping judgement included.

import { SHEET, PHYSICS, clamp, dist } from './config.js';
import { inHouse, shotStone } from './physics.js';

function gauss(rng) {
  return (rng() + rng() + rng() - 1.5) / 1.5; // -1..1, centre-weighted
}

// Speed that stops a stone at distance d under plain friction.
function drawPower(d) {
  return clamp(Math.sqrt(2 * PHYSICS.friction * d) * 1.02, PHYSICS.minPower, PHYSICS.maxPower);
}

// Choose a shot for `team`. Returns {angle, power, spin, kind, label}.
export function planShot(stones, team, thrown, diff, rng) {
  const hx = SHEET.hackX, hy = SHEET.centreY;
  const shot = shotStone(stones);
  const mine = stones.filter((s) => !s.out && s.team === team && inHouse(s));
  const theirs = stones.filter((s) => !s.out && s.team !== team && inHouse(s));
  const guards = stones.filter((s) => !s.out && s.x > SHEET.farHogX - 60 && !inHouse(s));
  let targetX = SHEET.houseX, targetY = SHEET.houseY, kind = 'draw', label = 'Draw to the button';

  if (shot && shot.team !== team && thrown >= 2 && rng() < 0.78) {
    // Take out the counting stone, aiming through its centre.
    kind = 'takeout'; label = 'Takeout on the shot stone';
    targetX = shot.x; targetY = shot.y;
  } else if (thrown < 2 && mine.length === 0 && rng() < 0.55) {
    kind = 'guard'; label = 'Guard out front';
    targetX = SHEET.farHogX + 95; targetY = SHEET.houseY + (rng() < 0.5 ? -52 : 52);
  } else if (mine.length > 0 && theirs.length === 0 && guards.length === 0 && thrown < 5) {
    kind = 'guard'; label = 'Guard the shot stone';
    targetX = SHEET.houseX - 205; targetY = shot ? shot.y : SHEET.houseY;
  } else if (shot && shot.team === team) {
    // Already counting: draw a second one in beside it.
    kind = 'draw'; label = 'Draw for a second counter';
    targetX = SHEET.houseX + (rng() < 0.5 ? -46 : 40);
    targetY = SHEET.houseY + (rng() < 0.5 ? -58 : 58);
  } else {
    targetX = SHEET.houseX + gauss(rng) * 26;
    targetY = SHEET.houseY + gauss(rng) * 26;
  }

  const spin = targetY >= hy ? 1 : -1;
  // Aim off-line to allow for curl bending the stone back.
  const aimY = targetY - spin * 34;
  const angle = Math.atan2(aimY - hy, targetX - hx) + gauss(rng) * diff.aiAimErr / 900;
  const d = dist(hx, hy, targetX, targetY);
  let power = kind === 'takeout' ? drawPower(d) + 165 : drawPower(d);
  power = clamp(power + gauss(rng) * diff.aiPowerErr, PHYSICS.minPower, PHYSICS.maxPower);
  return { angle, power, spin, kind, label, targetX, targetY };
}

// The AI sweeps when its stone looks light, holds off when it looks heavy.
export function aiSweep(stone) {
  if (!stone || !stone.moving) return 0;
  const speed = Math.hypot(stone.vx, stone.vy);
  const remaining = Math.max(0, SHEET.houseX - stone.x);
  const needed = Math.sqrt(2 * PHYSICS.friction * remaining);
  return speed < needed * 1.02 && stone.x > SHEET.nearHogX ? 1 : 0;
}
