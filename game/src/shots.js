// Screenshot presets (?shot=1..4&seed=n): real game states posed at the
// moments the brief asks to show — sheet from above, house, both teams'
// stones, a brush trail with sweepers, and end / hammer / score on screen.
// The same states occur in normal play; presets just freeze them.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function placed(team, x, y, angle = 0) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  return s;
}

// A stone mid-slide with a brush trail curving in toward the house.
function slidingStone(team) {
  const s = makeStone(team, 672, 318);
  s.vx = 235; s.vy = 26; s.spin = 1; s.moving = true; s.angle = 0.9;
  s.trail = [];
  for (let i = 0; i <= 26; i++) {
    const f = i / 26;
    s.trail.push({ x: 148 + (672 - 148) * f, y: 385 - 67 * f * f - 6 * Math.sin(f * 5) });
  }
  return s;
}

function houseStones() {
  return [
    placed(0, SHEET.houseX - 14, SHEET.houseY + 20, 0.4),   // Ember counting
    placed(1, SHEET.houseX + 44, SHEET.houseY - 38, 2.1),   // Glacier second
    placed(0, SHEET.houseX + 78, SHEET.houseY + 54, 1.2),   // Ember third
    placed(1, SHEET.houseX - 96, SHEET.houseY - 66, 0.8),   // Glacier on the 12-foot
    placed(1, SHEET.houseX - 196, SHEET.houseY - 34, 1.7),  // Glacier guard
    placed(0, SHEET.houseX - 238, SHEET.houseY + 88, 2.6),  // Ember guard
  ];
}

export function shotState(n) {
  const base = {
    screen: 'play', phase: 'slide', end: 4, scores: [5, 3], hammer: 0,
    thrown: [5, 5], turn: 0, aimY: SHEET.houseY, spin: 1, power01: 0,
    sweeping: 1, banner: null, message: '', countingIds: new Set(),
    shotId: -1, particles: [], difficultyName: 'PRO', endScores: [],
    stones: [], time: 2.4,
  };
  if (n === 1) {
    // Hero: Ember's draw curling in under the brooms, house already busy.
    base.stones = [...houseStones(), slidingStone(0)];
    base.shotId = base.stones[0].id;
  } else if (n === 2) {
    // Aim: dotted curl path, reticle on the button, power meter charged.
    base.phase = 'charge'; base.sweeping = 0; base.power01 = 0.6;
    base.thrown = [7, 7]; base.end = 6; base.scores = [6, 6]; base.hammer = 1;
    base.aimY = SHEET.houseY + 98;
    base.stones = houseStones();
    base.shotId = base.stones[0].id;
  } else if (n === 3) {
    // End scored: counting stones ringed in gold, banner over the sheet.
    base.phase = 'banner'; base.sweeping = 0; base.end = 5;
    base.scores = [7, 3]; base.hammer = 1; base.thrown = [8, 8];
    base.stones = [
      placed(0, SHEET.houseX - 10, SHEET.houseY + 14, 0.4),
      placed(0, SHEET.houseX + 40, SHEET.houseY - 30, 1.9),
      placed(1, SHEET.houseX + 92, SHEET.houseY + 40, 0.7),
      placed(1, SHEET.houseX - 118, SHEET.houseY - 52, 2.4),
      placed(0, SHEET.houseX - 210, SHEET.houseY + 70, 1.1),
    ];
    base.countingIds = new Set([base.stones[0].id, base.stones[1].id]);
    base.banner = { title: 'EMBER SCORES 2', sub: 'End 5 · Ember 7 — 3 Glacier · hammer passes to Glacier' };
  } else {
    // Title over a live sheet, house full, final end score on the bar.
    base.screen = 'title'; base.phase = 'aim'; base.sweeping = 0;
    base.end = 1; base.scores = [0, 0]; base.thrown = [0, 0];
    base.stones = [...houseStones(), slidingStone(1)];
  }
  return base;
}
