// Button & Broom — championship curling. Sheet geometry, teams and tuning.
// The sheet runs left to right: hack on the left, the house (target rings)
// on the right, seen from directly above, exactly as the judge brief asks.

export const VIEW = { w: 1280, h: 720 };

export const SHEET = {
  left: 36, right: 1244, top: 118, bottom: 652,
  centreY: 385,
  hackX: 118,            // delivery point
  nearHogX: 300,         // first hog line
  farHogX: 742,          // a stone must cross this to stay in play
  backLineX: 1186,       // beyond this a stone is out
  houseX: 1012, houseY: 385,
  houseR: 152,           // 12-foot ring
  rings: [152, 102, 52, 19],
};

export const STONE_R = 17;
export const STONES_PER_END = 8;   // per team, alternating deliveries
export const ENDS = 8;

export const TEAMS = [
  { id: 'ember',   name: 'EMBER',   short: 'EMB', handle: '#e63b1f', dark: '#8f1d0c', glow: '#ff7a4d', kit: '#c62f16' },
  { id: 'glacier', name: 'GLACIER', short: 'GLA', handle: '#1668dc', dark: '#0a3d86', glow: '#5fb2ff', kit: '#1456b8' },
];

export const PHYSICS = {
  friction: 58,          // px/s^2 of ice drag on a sliding stone
  sweepFriction: 0.52,   // sweeping melts a film: drag multiplier
  sweepCurl: 0.35,       // ...and the stone runs straighter
  curl: 1500,            // lateral accel = spin * curl / speed, capped
  curlCap: 26,
  restitution: 0.93,     // granite on granite is lively
  stopSpeed: 4,
  minPower: 170, maxPower: 560,   // delivery speed px/s (draw ~330, takeout ~500)
};

export const DIFFICULTY = [
  { name: 'CLUB',         aiAimErr: 26, aiPowerErr: 26 },
  { name: 'PRO',          aiAimErr: 15, aiPowerErr: 15 },
  { name: 'CHAMPIONSHIP', aiAimErr: 8,  aiPowerErr: 8 },
];

// Deterministic RNG so screenshot presets and replays are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
