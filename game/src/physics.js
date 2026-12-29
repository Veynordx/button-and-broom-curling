// Stone physics: ice friction, curl from handle rotation, granite collisions,
// hog-line and boundary removal, and end scoring (closest stones count).

import { SHEET, STONE_R, PHYSICS, dist } from './config.js';

let nextId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: 0, moving: false, out: false,
    touched: false, trail: [],
  };
}

export function deliver(stone, angle, power, spin) {
  stone.vx = Math.cos(angle) * power;
  stone.vy = Math.sin(angle) * power;
  stone.spin = spin;
  stone.moving = true;
  stone.touched = false;
  stone.trail = [{ x: stone.x, y: stone.y }];
}

// One physics step. `sweeping` is 0..1 (how hard the brooms are working on
// the moving stone). Returns collision events for sound and sparks.
export function stepStones(stones, dt, sweeping, events) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= PHYSICS.stopSpeed) { s.vx = s.vy = 0; s.moving = false; continue; }

    // Curl: rotation bends the path, more as the stone slows.
    if (s.spin !== 0) {
      const lat = Math.min(PHYSICS.curlCap, PHYSICS.curl / Math.max(speed, 70))
        * s.spin * (sweeping > 0 ? PHYSICS.sweepCurl : 1);
      const px = -s.vy / speed, py = s.vx / speed;
      s.vx += px * lat * dt;
      s.vy += py * lat * dt;
    }
    // Friction opposes motion; sweeping carries the stone farther.
    const drag = PHYSICS.friction * (sweeping > 0 ? PHYSICS.sweepFriction : 1);
    const ns = Math.max(0, speed - drag * dt);
    s.vx *= ns / speed; s.vy *= ns / speed;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (s.trail.length === 0 || dist(s.x, s.y, s.trail[s.trail.length - 1].x, s.trail[s.trail.length - 1].y) > 9) {
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 90) s.trail.shift();
    }
    if (ns <= PHYSICS.stopSpeed) { s.vx = s.vy = 0; s.moving = false; }
  }

  // Equal-mass circle collisions with a little energy loss.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d === 0 || d >= STONE_R * 2) continue;
      const nx = dx / d, ny = dy / d;
      const overlap = STONE_R * 2 - d;
      a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
      b.x += nx * overlap / 2; b.y += ny * overlap / 2;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * PHYSICS.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = b.moving = true;
      a.touched = b.touched = true;
      if (b.trail.length === 0) b.trail = [{ x: b.x, y: b.y }];
      events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: rel });
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.out && s.moving);
}

// After everything stops: remove stones that never crossed the far hog line
// (unless they struck another stone), left the sheet, or passed the back line.
export function settleStones(stones) {
  const removed = [];
  for (const s of stones) {
    if (s.out) continue;
    const hogged = s.x + STONE_R < SHEET.farHogX && !s.touched;
    const side = s.y < SHEET.top + 4 || s.y > SHEET.bottom - 4;
    const back = s.x - STONE_R > SHEET.backLineX;
    if (hogged || side || back) { s.out = true; removed.push(s); }
  }
  return removed;
}

export function inHouse(s) {
  return dist(s.x, s.y, SHEET.houseX, SHEET.houseY) <= SHEET.houseR + STONE_R * 0.55;
}

// Score an end: the team with the stone closest to the button counts one for
// every stone of theirs closer than the opponent's best. Blank end = 0-0.
export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.out && inHouse(s))
    .map((s) => ({ team: s.team, d: dist(s.x, s.y, SHEET.houseX, SHEET.houseY), stone: s }))
    .sort((a, b) => a.d - b.d);
  if (live.length === 0) return { team: -1, points: 0, counting: [] };
  const winner = live[0].team;
  const counting = [];
  for (const e of live) {
    if (e.team !== winner) break;
    counting.push(e.stone);
  }
  return { team: winner, points: counting.length, counting };
}

// Shot stone = currently counting closest, for the HUD and the AI.
export function shotStone(stones) {
  let best = null, bestD = Infinity;
  for (const s of stones) {
    if (s.out || !inHouse(s)) continue;
    const d = dist(s.x, s.y, SHEET.houseX, SHEET.houseY);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
