// Rendering: top-down championship sheet under arena lights. The house is
// big and saturated, both teams' stones read at thumbnail size, the brush
// trail and sweepers sell the sweep, and end / hammer / score never leave
// the top bar. Everything is drawn in code; no image assets.

import { VIEW, SHEET, STONE_R, TEAMS, ENDS, STONES_PER_END, makeRng, clamp } from './config.js';

const FONT = '"Arial Black", "Segoe UI", system-ui, sans-serif';
const BODY = '"Segoe UI", system-ui, sans-serif';

// Pre-rendered pebbled ice so the sheet has texture without per-frame cost.
let icePattern = null;
function makeIce() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dceefb'; g.fillRect(0, 0, 256, 256);
  const rng = makeRng(20261228);
  for (let i = 0; i < 2600; i++) {
    const x = rng() * 256, y = rng() * 256, r = 0.6 + rng() * 1.7;
    g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(150,190,225,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 26; i++) { // faint skate scuffs
    g.strokeStyle = 'rgba(170,205,235,0.25)'; g.lineWidth = 1 + rng() * 2;
    g.beginPath();
    const x = rng() * 256, y = rng() * 256;
    g.moveTo(x, y); g.quadraticCurveTo(x + 30 - rng() * 60, y + 8 - rng() * 16, x + 70 - rng() * 140, y + 14 - rng() * 28);
    g.stroke();
  }
  return c;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function text(g, str, x, y, size, color, align = 'center', font = FONT, weight = '') {
  g.font = `${weight || (font === FONT ? '900' : '')} ${size}px ${font}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
  g.fillText(str, x, y);
}

function drawArena(g, t) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#0a1a30'); grad.addColorStop(0.5, '#10263f'); grad.addColorStop(1, '#081426');
  g.fillStyle = grad; g.fillRect(0, 0, VIEW.w, VIEW.h);
  // Crowd banks top and bottom: rows of coloured dots under floodlights.
  const rng = makeRng(777);
  for (const bandY of [96, 660]) {
    for (let i = 0; i < 340; i++) {
      const x = rng() * VIEW.w, y = bandY + rng() * 20;
      const hues = ['#e63b1f', '#1668dc', '#f2f5f9', '#f5b921', '#7fd4ff', '#ff8a5c'];
      g.fillStyle = hues[(rng() * hues.length) | 0];
      g.globalAlpha = 0.5 + rng() * 0.5;
      g.beginPath(); g.arc(x, y + Math.sin(t * 3 + x * 0.05) * 1.2, 2.6, 0, 7); g.fill();
    }
  }
  g.globalAlpha = 1;
}

function drawSheet(g) {
  const { left, right, top, bottom } = SHEET;
  // Boards and shadow.
  g.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(g, left - 8, top - 4, right - left + 16, bottom - top + 18, 14); g.fill();
  g.fillStyle = '#f7fbff';
  roundRect(g, left - 6, top - 6, right - left + 12, bottom - top + 12, 12); g.fill();

  if (!icePattern) icePattern = makeIce();
  g.save();
  roundRect(g, left, top, right - left, bottom - top, 8); g.clip();
  g.fillStyle = g.createPattern(icePattern, 'repeat');
  g.fillRect(left, top, right - left, bottom - top);
  const sheen = g.createLinearGradient(left, top, right, bottom);
  sheen.addColorStop(0, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(120,170,220,0.18)');
  g.fillStyle = sheen; g.fillRect(left, top, right - left, bottom - top);

  // Centre line and tee line.
  g.strokeStyle = 'rgba(20,70,140,0.35)'; g.lineWidth = 2;
  g.setLineDash([10, 8]);
  g.beginPath(); g.moveTo(left, SHEET.centreY); g.lineTo(right, SHEET.centreY); g.stroke();
  g.setLineDash([]);
  g.beginPath(); g.moveTo(SHEET.houseX, top); g.lineTo(SHEET.houseX, bottom); g.stroke();

  // Hog lines (red) and back line.
  for (const x of [SHEET.nearHogX, SHEET.farHogX]) {
    g.fillStyle = 'rgba(214,40,40,0.75)'; g.fillRect(x - 3, top, 6, bottom - top);
  }
  g.fillStyle = 'rgba(20,70,140,0.55)'; g.fillRect(SHEET.backLineX - 2, top, 4, bottom - top);
  text(g, 'HOG LINE', SHEET.farHogX, top + 16, 13, 'rgba(160,25,25,0.8)');
  text(g, 'BACK LINE', SHEET.backLineX, top + 16, 13, 'rgba(20,70,140,0.75)');

  // The house: 12 / 8 / 4 foot rings and the button.
  const ringColors = ['#1668dc', '#ffffff', '#e63b1f', '#ffffff'];
  SHEET.rings.forEach((r, i) => {
    g.fillStyle = ringColors[i];
    g.beginPath(); g.arc(SHEET.houseX, SHEET.houseY, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(10,40,80,0.25)'; g.lineWidth = 1.5; g.stroke();
  });
  g.fillStyle = '#12263f';
  g.beginPath(); g.arc(SHEET.houseX, SHEET.houseY, 5, 0, 7); g.fill();
  text(g, 'THE HOUSE', SHEET.houseX, SHEET.houseY + SHEET.houseR + 22, 15, 'rgba(18,50,90,0.65)');

  // Hack (delivery foothold) and the stone rack beside it.
  g.fillStyle = '#33475e';
  roundRect(g, SHEET.hackX - 26, SHEET.centreY - 30, 16, 60, 5); g.fill();
  g.fillStyle = '#5b748e';
  roundRect(g, SHEET.hackX - 23, SHEET.centreY - 26, 10, 52, 4); g.fill();
  text(g, 'HACK', SHEET.hackX - 18, SHEET.centreY + 48, 13, 'rgba(18,50,90,0.65)');
  g.restore();
}

export function drawStone(g, s, opts = {}) {
  const team = TEAMS[s.team];
  g.save();
  g.translate(s.x, s.y);
  // Shadow and granite body.
  g.fillStyle = 'rgba(15,40,70,0.30)';
  g.beginPath(); g.ellipse(3, 5, STONE_R, STONE_R * 0.92, 0, 0, 7); g.fill();
  const body = g.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#f4f6f8'); body.addColorStop(0.55, '#c9d2da'); body.addColorStop(1, '#8d9aa6');
  g.fillStyle = body;
  g.beginPath(); g.arc(0, 0, STONE_R, 0, 7); g.fill();
  g.strokeStyle = 'rgba(40,55,70,0.55)'; g.lineWidth = 1.6; g.stroke();
  // Granite speckle, fixed per stone.
  const rng = makeRng(s.id * 131 + 7);
  g.fillStyle = 'rgba(90,105,120,0.5)';
  for (let i = 0; i < 22; i++) {
    const a = rng() * 7, r = rng() * (STONE_R - 3);
    g.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1.6, 1.6);
  }
  // Coloured handle: the team colour that must read at thumbnail size.
  g.rotate(s.angle || 0);
  g.fillStyle = team.handle;
  g.beginPath(); g.arc(0, 0, STONE_R * 0.62, 0, 7); g.fill();
  g.strokeStyle = team.dark; g.lineWidth = 2; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(g, -STONE_R * 0.52, -3.4, STONE_R * 1.04, 6.8, 3.4); g.fill();
  g.fillStyle = team.dark;
  g.beginPath(); g.arc(0, 0, 3.2, 0, 7); g.fill();
  g.restore();
  if (opts.counting) {
    g.strokeStyle = '#f5b921'; g.lineWidth = 3.5;
    g.setLineDash([7, 5]);
    g.beginPath(); g.arc(s.x, s.y, STONE_R + 6, 0, 7); g.stroke();
    g.setLineDash([]);
  }
  if (opts.shot) {
    text(g, 'SHOT', s.x, s.y - STONE_R - 13, 13, '#8a5a00');
  }
}

// Two sweepers with brooms working the ice just ahead of the sliding stone,
// plus the glossy brush trail they leave behind it.
function drawSweepers(g, s, t, hard) {
  const speed = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / speed, uy = s.vy / speed;
  const px = -uy, py = ux;
  const team = TEAMS[s.team];

  // Brush trail: a polished streak along the stone's path.
  if (s.trail.length > 1) {
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, style] of [[30, 'rgba(90,160,230,0.35)'], [18, 'rgba(160,210,250,0.55)'], [8, 'rgba(255,255,255,0.85)']]) {
      g.strokeStyle = style;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(s.trail[0].x, s.trail[0].y);
      for (const p of s.trail) g.lineTo(p.x, p.y);
      g.lineTo(s.x, s.y);
      g.stroke();
    }
    // Broom strokes fanning across the trail near the stone.
    g.strokeStyle = 'rgba(30,110,200,0.65)'; g.lineWidth = 3.5;
    const n = Math.min(9, s.trail.length);
    for (let i = 0; i < n; i++) {
      const p = s.trail[s.trail.length - 1 - i];
      const sway = Math.sin(t * 22 + i * 1.7) * (hard ? 15 : 8);
      g.beginPath();
      g.moveTo(p.x + px * (sway - 17), p.y + py * (sway - 17));
      g.lineTo(p.x + px * (sway + 17), p.y + py * (sway + 17));
      g.stroke();
    }
    g.restore();
  }

  for (const side of [-1, 1]) {
    const bx = s.x + ux * 38 + px * side * 36;
    const by = s.y + uy * 38 + py * side * 36;
    const bob = Math.sin(t * (hard ? 16 : 9) + side * 2) * 2.5;
    // Broom: shaft from hands to a brush head scrubbing ahead of the stone.
    const headX = s.x + ux * 30 + px * side * 8 + px * Math.sin(t * 24 + side) * (hard ? 13 : 6);
    const headY = s.y + uy * 30 + py * side * 8 + py * Math.sin(t * 24 + side) * (hard ? 13 : 6);
    g.strokeStyle = '#7a4a21'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx, by + bob); g.lineTo(headX, headY); g.stroke();
    g.save(); g.translate(headX, headY); g.rotate(Math.atan2(uy, ux));
    g.fillStyle = '#f5b921'; roundRect(g, -4, -15, 8, 30, 3); g.fill();
    g.fillStyle = '#c98a0a'; roundRect(g, -4, -15, 8, 6, 3); g.fill();
    g.restore();
    // Sweeper figure from above: kit-coloured body, head, sliding legs.
    g.fillStyle = 'rgba(15,40,70,0.30)';
    g.beginPath(); g.ellipse(bx + 3, by + 6, 13, 10, 0, 0, 7); g.fill();
    g.strokeStyle = '#22344a'; g.lineWidth = 6;
    g.beginPath();
    g.moveTo(bx - ux * 6, by - uy * 6 + bob);
    g.lineTo(bx - ux * 24 + px * 7, by - uy * 24 + py * 7 + bob);
    g.moveTo(bx - ux * 6, by - uy * 6 + bob);
    g.lineTo(bx - ux * 20 - px * 9, by - uy * 20 - py * 9 + bob);
    g.stroke();
    g.fillStyle = team.kit;
    g.beginPath(); g.ellipse(bx, by + bob, 16, 13, Math.atan2(uy, ux), 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(bx - ux * 2, by - uy * 2 + bob, 9, 4.5, Math.atan2(uy, ux), 0, 7); g.fill();
    g.strokeStyle = team.dark; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#f2c49b';
    g.beginPath(); g.arc(bx + ux * 8, by + uy * 8 + bob, 6.5, 0, 7); g.fill();
    g.fillStyle = team.handle;
    g.beginPath(); g.arc(bx + ux * 8, by + uy * 8 + bob, 6.5, Math.PI, Math.PI * 2); g.fill();
  }
}

function drawHammerIcon(g, x, y, scale = 1) {
  g.save(); g.translate(x, y); g.rotate(-0.6); g.scale(scale, scale);
  g.fillStyle = '#7a4a21'; roundRect(g, -3, -2, 6, 26, 3); g.fill();
  g.fillStyle = '#d8dee6'; roundRect(g, -13, -13, 26, 12, 3); g.fill();
  g.strokeStyle = '#7d8b99'; g.lineWidth = 1.6; g.stroke();
  g.restore();
}

function drawScorebar(g, st) {
  g.fillStyle = 'rgba(6,18,34,0.92)';
  g.fillRect(0, 0, VIEW.w, 92);
  g.fillStyle = '#f5b921'; g.fillRect(0, 92, VIEW.w, 3);

  TEAMS.forEach((team, i) => {
    const leftSide = i === 0;
    const x = leftSide ? 26 : VIEW.w - 26;
    const align = leftSide ? 'left' : 'right';
    const dir = leftSide ? 1 : -1;
    // Team chip + name.
    g.fillStyle = team.handle;
    roundRect(g, leftSide ? x : x - 196, 12, 196, 40, 9); g.fill();
    text(g, team.name, leftSide ? x + 16 : x - 16, 33, 26, '#ffffff', align);
    // Big score.
    text(g, String(st.scores[i]), x + dir * 238, 34, 52, '#ffffff');
    // Stones remaining this end, as mini stones.
    const left = STONES_PER_END - st.thrown[i];
    for (let k = 0; k < STONES_PER_END; k++) {
      const px = x + dir * (16 + k * 24), py = 72;
      g.globalAlpha = k < left ? 1 : 0.18;
      g.fillStyle = '#dfe6ec';
      g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill();
      g.fillStyle = team.handle;
      g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // Hammer marker beside the team holding last stone.
    if (st.hammer === i) {
      const hx = x + dir * 286;
      drawHammerIcon(g, hx, 30, 1.05);
      text(g, 'HAMMER', hx, 66, 14, '#f5b921');
    }
  });

  // Centre: title, end, whose turn.
  text(g, 'BUTTON & BROOM', VIEW.w / 2, 24, 21, '#f5b921');
  text(g, `END ${st.end} OF ${ENDS}`, VIEW.w / 2, 56, 30, '#ffffff');
  const turnTeam = TEAMS[st.turn];
  g.fillStyle = turnTeam.handle;
  roundRect(g, VIEW.w / 2 - 118, 70, 236, 19, 9); g.fill();
  text(g, st.phase === 'banner' ? 'END COMPLETE' : `${turnTeam.name} TO THROW`, VIEW.w / 2, 80, 13, '#ffffff');
}

function drawAim(g, st, t) {
  const hx = SHEET.hackX + 30, hy = SHEET.centreY;
  const targetY = st.aimY;
  // Predicted curling path (dotted), bending with the chosen handle.
  g.save();
  for (let i = 0; i <= 46; i++) {
    const f = i / 46;
    const x = hx + (SHEET.houseX - hx) * f;
    const bend = st.spin * 46 * f * f;
    const y = hy + (targetY - hy) * f + bend - st.spin * 46 * f;
    if (i % 2 === 0) {
      g.fillStyle = i > 40 ? '#e63b1f' : 'rgba(18,50,90,0.65)';
      g.beginPath(); g.arc(x, y, i > 40 ? 5 : 3.6, 0, 7); g.fill();
    }
  }
  // Target reticle where the stone should finish.
  const pulse = 1 + Math.sin(t * 5) * 0.08;
  g.strokeStyle = '#e63b1f'; g.lineWidth = 3.5;
  g.beginPath(); g.arc(SHEET.houseX, targetY, 24 * pulse, 0, 7); g.stroke();
  g.beginPath();
  g.moveTo(SHEET.houseX - 34, targetY); g.lineTo(SHEET.houseX - 12, targetY);
  g.moveTo(SHEET.houseX + 12, targetY); g.lineTo(SHEET.houseX + 34, targetY);
  g.stroke();
  g.restore();

  // Stone waiting at the hack, handle showing the spin.
  drawStone(g, { id: 999, team: st.turn, x: hx, y: hy, angle: st.spin * 0.7 });

  // Power meter, left side, with draw / takeout zones marked.
  const mx = 58, my = 190, mh = 380;
  g.fillStyle = 'rgba(6,18,34,0.85)';
  roundRect(g, mx - 30, my - 44, 92, mh + 92, 12); g.fill();
  text(g, 'POWER', mx + 16, my - 24, 17, '#ffffff');
  g.fillStyle = '#22344a'; roundRect(g, mx, my, 32, mh, 8); g.fill();
  const zones = [[0.52, 0.68, '#37b24d', 'DRAW'], [0.86, 1, '#e63b1f', 'HIT']];
  for (const [a, b, color, label] of zones) {
    g.fillStyle = color; g.globalAlpha = 0.55;
    g.fillRect(mx, my + mh * (1 - b), 32, mh * (b - a));
    g.globalAlpha = 1;
    text(g, label, mx + 48, my + mh * (1 - (a + b) / 2), 12, color, 'left');
  }
  if (st.phase === 'charge' || st.power01 > 0) {
    const ph = mh * clamp(st.power01, 0, 1);
    const grad = g.createLinearGradient(0, my + mh, 0, my);
    grad.addColorStop(0, '#37b24d'); grad.addColorStop(0.65, '#f5b921'); grad.addColorStop(1, '#e63b1f');
    g.fillStyle = grad;
    roundRect(g, mx, my + mh - ph, 32, ph, 8); g.fill();
  }
  text(g, st.spin > 0 ? 'HANDLE ↷' : st.spin < 0 ? 'HANDLE ↶' : 'NO TURN', mx + 16, my + mh + 26, 14, '#7fd4ff');
}

function drawBanner(g, banner, t) {
  if (!banner) return;
  const w = 700, h = 168, x = 150, y = 250;
  const cx = x + w / 2;
  g.fillStyle = 'rgba(6,18,34,0.90)';
  roundRect(g, x, y, w, h, 20); g.fill();
  g.strokeStyle = '#f5b921'; g.lineWidth = 4; g.stroke();
  text(g, banner.title, cx, y + 58, banner.title.length > 22 ? 44 : 56, '#ffffff');
  if (banner.sub) text(g, banner.sub, cx, y + 118, 23, '#f5b921', 'center', BODY, 'bold');
}

function drawHintBar(g, st) {
  g.fillStyle = 'rgba(6,18,34,0.92)';
  g.fillRect(0, VIEW.h - 38, VIEW.w, 38);
  const hints = {
    aim: 'MOUSE / ←→ AIM   ·   Q/E HANDLE   ·   HOLD SPACE OR MOUSE = POWER, RELEASE = DELIVER',
    charge: 'RELEASE TO DELIVER — GREEN IS DRAW WEIGHT, RED IS TAKEOUT WEIGHT',
    slide: 'SWEEP! HOLD SPACE / MOUSE (OR WIGGLE) TO CARRY THE STONE FARTHER AND STRAIGHTER',
    'ai-aim': 'GLACIER IS READING THE HOUSE…',
    banner: 'SPACE / CLICK FOR THE NEXT END',
  };
  text(g, st.message || hints[st.phase] || '', VIEW.w / 2, VIEW.h - 19, 16, '#dbe9f7', 'center', BODY, 'bold');
}

function drawTitle(g, st, t) {
  g.fillStyle = 'rgba(6,18,34,0.55)';
  g.fillRect(0, 92, VIEW.w, VIEW.h - 92);
  text(g, 'BUTTON & BROOM', VIEW.w / 2, 205, 86, '#ffffff');
  text(g, 'CHAMPIONSHIP CURLING', VIEW.w / 2, 262, 34, '#f5b921');
  text(g, 'Eight ends. Eight stones a side. Last stone — the hammer — wins championships.',
    VIEW.w / 2, 312, 21, '#dbe9f7', 'center', BODY, 'bold');
  const diff = st.difficultyName;
  g.fillStyle = 'rgba(6,18,34,0.9)';
  roundRect(g, VIEW.w / 2 - 330, 352, 660, 196, 18); g.fill();
  g.strokeStyle = '#f5b921'; g.lineWidth = 3; g.stroke();
  text(g, `OPPONENT: ${diff}   (1 / 2 / 3 TO CHANGE)`, VIEW.w / 2, 388, 22, '#7fd4ff');
  text(g, 'Aim with mouse or arrows · Q/E sets the handle', VIEW.w / 2, 430, 20, '#ffffff', 'center', BODY);
  text(g, 'Hold SPACE for power, release to deliver', VIEW.w / 2, 462, 20, '#ffffff', 'center', BODY);
  text(g, 'Then sweep — brooms carry the stone farther and straighter', VIEW.w / 2, 494, 20, '#ffffff', 'center', BODY);
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  g.globalAlpha = pulse;
  text(g, 'PRESS ENTER OR CLICK TO PLAY', VIEW.w / 2, 592, 30, '#f5b921');
  g.globalAlpha = 1;
}

function drawGameOver(g, st) {
  g.fillStyle = 'rgba(6,18,34,0.62)';
  g.fillRect(0, 92, VIEW.w, VIEW.h - 92);
  const winner = st.scores[0] === st.scores[1] ? -1 : (st.scores[0] > st.scores[1] ? 0 : 1);
  // Trophy.
  const cx = VIEW.w / 2, cy = 238;
  g.fillStyle = '#f5b921';
  g.beginPath();
  g.moveTo(cx - 52, cy - 58); g.lineTo(cx + 52, cy - 58); g.lineTo(cx + 38, cy + 6);
  g.quadraticCurveTo(cx, cy + 34, cx - 38, cy + 6); g.closePath(); g.fill();
  g.strokeStyle = '#c98a0a'; g.lineWidth = 7;
  g.beginPath(); g.arc(cx - 58, cy - 34, 24, Math.PI * 0.5, Math.PI * 1.55); g.stroke();
  g.beginPath(); g.arc(cx + 58, cy - 34, 24, Math.PI * 1.45, Math.PI * 0.5); g.stroke();
  g.fillStyle = '#c98a0a'; g.fillRect(cx - 9, cy + 26, 18, 30);
  g.fillRect(cx - 42, cy + 56, 84, 12);
  text(g, winner < 0 ? 'A DRAWN FINAL' : `${TEAMS[winner].name} WINS THE TITLE`,
    VIEW.w / 2, 392, 54, '#ffffff');
  text(g, `EMBER ${st.scores[0]} — ${st.scores[1]} GLACIER · ${ENDS} ENDS`,
    VIEW.w / 2, 448, 30, '#f5b921');
  if (st.endScores && st.endScores.length) {
    const line = st.endScores.map((e, i) => `E${i + 1} ${e[0]}–${e[1]}`).join('   ');
    text(g, line, VIEW.w / 2, 496, 19, '#dbe9f7', 'center', BODY, 'bold');
  }
  text(g, 'PRESS ENTER FOR A REMATCH', VIEW.w / 2, 556, 26, '#ffffff');
}

export function render(g, st) {
  const t = st.time;
  drawArena(g, t);
  drawSheet(g);

  // Brush trails under stones, sweepers over them.
  const sliding = st.stones.find((s) => !s.out && s.moving);
  for (const s of st.stones) {
    if (s.out) continue;
    drawStone(g, s, {
      counting: st.countingIds && st.countingIds.has(s.id),
      shot: st.shotId === s.id && st.phase !== 'slide',
    });
  }
  if (sliding && st.phase === 'slide') drawSweepers(g, sliding, t, st.sweeping > 0);
  if (st.phase === 'slide' && st.sweeping > 0) {
    text(g, 'SWEEP!', clamp(sliding ? sliding.x : 640, 200, 1080),
      (sliding ? sliding.y : 300) - 86, 44, '#e63b1f');
  }

  // Collision sparks.
  for (const p of st.particles || []) {
    g.globalAlpha = Math.max(0, p.life);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(p.x, p.y, 3.2, 0, 7); g.fill();
  }
  g.globalAlpha = 1;

  if ((st.phase === 'aim' || st.phase === 'charge') && st.screen === 'play') drawAim(g, st, t);
  drawScorebar(g, st);
  if (st.screen === 'title') drawTitle(g, st, t);
  if (st.screen === 'over') drawGameOver(g, st);
  if (st.phase === 'banner' && st.screen === 'play') drawBanner(g, st.banner, t);
  drawHintBar(g, st);

  // Floodlight vignette.
  const vig = g.createRadialGradient(VIEW.w / 2, VIEW.h / 2, 420, VIEW.w / 2, VIEW.h / 2, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,12,24,0.38)');
  g.fillStyle = vig; g.fillRect(0, 0, VIEW.w, VIEW.h);
}
