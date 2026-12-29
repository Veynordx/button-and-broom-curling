// Button & Broom — championship curling. You skip Ember (red) against
// Glacier (blue): eight ends, eight stones a side, hammer to the team that
// did not score. Aim, set the handle, charge power, deliver, then sweep.

import { VIEW, SHEET, TEAMS, ENDS, STONES_PER_END, PHYSICS, DIFFICULTY, makeRng, clamp } from './config.js';
import { makeStone, deliver, stepStones, anyMoving, settleStones, scoreEnd, shotStone } from './physics.js';
import { planShot, aiSweep } from './ai.js';
import { render } from './render.js';
import { shotState } from './shots.js';
import { unlockAudio, toggleMute, setBeds, clack, chime, releaseWhoosh } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 20261228);

const st = {
  screen: 'title', phase: 'aim', end: 1, scores: [0, 0], hammer: 1,
  thrown: [0, 0], turn: 0, stones: [], aimY: SHEET.houseY, spin: 1,
  power01: 0, sweeping: 0, banner: null, message: '', countingIds: new Set(),
  shotId: -1, particles: [], difficulty: 1, difficultyName: DIFFICULTY[1].name,
  endScores: [], time: 0, aiTimer: 0, aiPlan: null, chargeDir: 1, lastMouseX: 0,
};

function announce(msg) { statusEl.textContent = msg; }

function newMatch() {
  st.scores = [0, 0]; st.end = 1; st.hammer = 1; st.endScores = [];
  st.screen = 'play';
  startEnd();
}

function startEnd() {
  st.stones = []; st.thrown = [0, 0]; st.countingIds = new Set(); st.banner = null;
  st.turn = st.hammer === 0 ? 1 : 0; // hammer throws last, so the other team leads
  st.message = '';
  nextThrow();
}

function nextThrow() {
  st.power01 = 0; st.sweeping = 0;
  const shot = shotStone(st.stones);
  st.shotId = shot ? shot.id : -1;
  if (st.turn === 0) {
    st.phase = 'aim';
    announce(`End ${st.end}. Ember to throw. Aim, hold space for power, release to deliver.`);
  } else {
    st.phase = 'ai-aim';
    st.aiTimer = 1.1;
    st.aiPlan = planShot(st.stones, 1, st.thrown[1], DIFFICULTY[st.difficulty], rng);
    st.message = `GLACIER SKIP CALLS: ${st.aiPlan.label.toUpperCase()}`;
  }
}

function throwStone(team, angle, power, spin) {
  const s = makeStone(team, SHEET.hackX + 30, SHEET.centreY);
  st.stones.push(s);
  deliver(s, angle, power, spin);
  st.thrown[team]++;
  st.phase = 'slide';
  st.message = '';
  releaseWhoosh();
}

function playerDeliver() {
  const power = PHYSICS.minPower + st.power01 * (PHYSICS.maxPower - PHYSICS.minPower);
  // Aim line already allows for curl: launch slightly against the bend.
  const angle = Math.atan2(st.aimY - st.spin * 40 - SHEET.centreY, SHEET.houseX - SHEET.hackX);
  throwStone(0, angle, power, st.spin);
}

function afterSlide() {
  const removed = settleStones(st.stones);
  if (removed.length) st.message = 'STONE OUT OF PLAY';
  st.sweeping = 0;
  if (st.thrown[0] >= STONES_PER_END && st.thrown[1] >= STONES_PER_END) return finishEnd();
  st.turn = st.turn === 0 ? 1 : 0;
  nextThrow();
}

function finishEnd() {
  const result = scoreEnd(st.stones);
  st.countingIds = new Set(result.counting.map((s) => s.id));
  const gained = [0, 0];
  if (result.team >= 0) {
    gained[result.team] = result.points;
    st.scores[result.team] += result.points;
    st.hammer = result.team === 0 ? 1 : 0; // scored team gives up the hammer
  }
  st.endScores.push(gained);
  const title = result.team < 0 ? 'BLANK END'
    : `${TEAMS[result.team].name} SCORES ${result.points}`;
  const sub = result.team < 0
    ? `End ${st.end} · hammer stays with ${TEAMS[st.hammer].name}`
    : `End ${st.end} · Ember ${st.scores[0]} — ${st.scores[1]} Glacier · hammer to ${TEAMS[st.hammer].name}`;
  st.banner = { title, sub };
  st.phase = 'banner';
  chime(result.team === 0);
  announce(`${title}. ${sub}.`);
}

function advanceFromBanner() {
  if (st.end >= ENDS) {
    if (st.scores[0] === st.scores[1]) { // extra end decides a tied final
      st.end++; st.banner = null; startEnd();
      st.message = 'EXTRA END — WINNER TAKES THE TITLE';
      return;
    }
    st.screen = 'over';
    chime(st.scores[0] > st.scores[1]);
    return;
  }
  st.end++;
  startEnd();
}

// ---- input ---------------------------------------------------------------
const keys = new Set();
let mouseDown = false, mouseSweep = 0;

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) / r.width * VIEW.w,
    y: (e.clientY - r.top) / r.height * VIEW.h,
  };
}

canvas.addEventListener('pointermove', (e) => {
  const p = canvasPos(e);
  if (st.phase === 'aim' || st.phase === 'charge') {
    st.aimY = clamp(p.y, SHEET.top + 30, SHEET.bottom - 30);
  }
  if (st.phase === 'slide' && Math.abs(p.x - st.lastMouseX) > 6) mouseSweep = 0.35;
  st.lastMouseX = p.x;
});

canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  mouseDown = true;
  if (st.screen === 'title') return newMatch();
  if (st.screen === 'over') return newMatch();
  if (st.phase === 'banner') return advanceFromBanner();
  if (st.phase === 'aim' && st.turn === 0) { st.phase = 'charge'; st.power01 = 0; st.chargeDir = 1; }
});

window.addEventListener('pointerup', () => {
  if (mouseDown && st.phase === 'charge') playerDeliver();
  mouseDown = false;
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  unlockAudio();
  keys.add(e.code);
  if (st.screen === 'title') {
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
      st.difficulty = Number(e.code.slice(-1)) - 1;
      st.difficultyName = DIFFICULTY[st.difficulty].name;
    }
    if (e.code === 'Enter' || e.code === 'Space') newMatch();
    return;
  }
  if (st.screen === 'over' && (e.code === 'Enter' || e.code === 'Space')) return newMatch();
  if (e.code === 'KeyM') { st.message = toggleMute() ? 'SOUND OFF' : 'SOUND ON'; return; }
  if (e.code === 'KeyR') return newMatch();
  if (st.phase === 'banner' && (e.code === 'Space' || e.code === 'Enter')) return advanceFromBanner();
  if (st.phase === 'aim' && st.turn === 0) {
    if (e.code === 'KeyQ') st.spin = -1;
    if (e.code === 'KeyE') st.spin = 1;
    if (e.code === 'KeyW') st.spin = 0;
    if (e.code === 'Space') { st.phase = 'charge'; st.power01 = 0; st.chargeDir = 1; }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space' && st.phase === 'charge') playerDeliver();
});

// ---- simulation ----------------------------------------------------------
function update(dt) {
  st.time += dt;
  if (st.screen !== 'play') return;

  if (st.phase === 'aim' && st.turn === 0) {
    if (keys.has('ArrowLeft') || keys.has('ArrowUp')) st.aimY -= 150 * dt;
    if (keys.has('ArrowRight') || keys.has('ArrowDown')) st.aimY += 150 * dt;
    st.aimY = clamp(st.aimY, SHEET.top + 30, SHEET.bottom - 30);
  }

  if (st.phase === 'charge') {
    st.power01 += st.chargeDir * dt * 0.85;
    if (st.power01 >= 1) { st.power01 = 1; st.chargeDir = -1; }
    if (st.power01 <= 0) { st.power01 = 0; st.chargeDir = 1; }
  }

  if (st.phase === 'ai-aim') {
    st.aiTimer -= dt;
    if (st.aiTimer <= 0 && st.aiPlan) {
      throwStone(1, st.aiPlan.angle, st.aiPlan.power, st.aiPlan.spin);
    }
  }

  if (st.phase === 'slide') {
    const sliding = st.stones.find((s) => !s.out && s.moving);
    if (st.turn === 0) {
      mouseSweep = Math.max(0, mouseSweep - dt);
      st.sweeping = (keys.has('Space') || mouseDown || mouseSweep > 0) ? 1 : 0;
    } else {
      st.sweeping = aiSweep(sliding);
    }
    const events = [];
    const steps = 3;
    for (let i = 0; i < steps; i++) stepStones(st.stones, dt / steps, st.sweeping, events);
    for (const ev of events) {
      clack(ev.strength);
      for (let i = 0; i < 8; i++) {
        st.particles.push({
          x: ev.x, y: ev.y,
          vx: (rng() - 0.5) * 160, vy: (rng() - 0.5) * 160, life: 0.5,
        });
      }
    }
    setBeds(sliding ? Math.hypot(sliding.vx, sliding.vy) : 0, st.sweeping);
    if (!anyMoving(st.stones)) { setBeds(0, 0); afterSlide(); }
  }

  for (const p of st.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.6; }
  st.particles = st.particles.filter((p) => p.life > 0);
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = VIEW.w; canvas.height = VIEW.h;
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
  canvas.style.left = `${(window.innerWidth - VIEW.w * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - VIEW.h * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', resize);
resize();

// Screenshot preset: pose a real state and hold it still for the camera.
const shot = Number(params.get('shot'));
if (shot >= 1 && shot <= 4) {
  Object.assign(st, shotState(shot));
  st.difficultyName = DIFFICULTY[st.difficulty].name;
  // Hold the posed state, repainting each frame so the camera sees it.
  const hold = () => { render(g, st); requestAnimationFrame(hold); };
  requestAnimationFrame(hold);
  announce(`Screenshot preset ${shot}: end ${st.end}, Ember ${st.scores[0]}, Glacier ${st.scores[1]}.`);
} else {
  // Title over a posed sheet so the first frame already shows the game.
  const posed = shotState(4);
  st.stones = posed.stones;
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render(g, st);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
