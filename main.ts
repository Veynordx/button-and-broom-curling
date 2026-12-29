// Button & Broom — championship curling (make.fun best-curling-game entry).
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html plus its ES modules, no library, no
// network request). You skip Ember against Glacier over eight ends, eight
// stones a side, hammer to the team that did not score: aim with the mouse,
// set the handle with Q/E, hold space to charge power, release to deliver,
// then sweep to carry the stone farther and straighter into the house.
//
// This program hands the entry in: it copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library (vendor/makefun-game.ts,
// copied from the kit unchanged).
//
// Serve it locally with any static server, then open game/index.html.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Button & Broom: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: report every cap breach, not just the first --------

function refusalReport(
  root: string,
  gameDir: string,
  caps: DossierCaps,
  first: InstanceType<typeof DossierError>,
): string {
  const lines = [`dossier refused: ${first.message}`];
  const shotsDir = join(root, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length > caps.screenshots.max) {
      lines.push(`dossier cap: screenshots/ holds ${shots.length} images, max ${caps.screenshots.max}`);
    }
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > caps.screenshots.max_bytes) {
        lines.push(`dossier cap: screenshots/${name} is ${size} bytes, max ${caps.screenshots.max_bytes}`);
      }
    }
  }
  let files = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      files++;
      if (Buffer.byteLength(relPath) > caps.game_path_max_bytes) {
        lines.push(`dossier cap: ${gameDir}/${relPath} path over ${caps.game_path_max_bytes} bytes`);
      }
      if (entry.isDirectory()) walk(path, relPath);
      else bytes += lstatSync(path).size;
    }
  };
  const gamePath = join(root, gameDir);
  if (existsSync(gamePath)) walk(gamePath, '');
  if (files > caps.game_max_files) {
    lines.push(`dossier cap: ${gameDir}/ holds ${files} entries, max ${caps.game_max_files}`);
  }
  if (bytes > caps.game_max_bytes) {
    lines.push(`dossier cap: ${gameDir}/ is ${bytes} bytes, max ${caps.game_max_bytes}`);
  }
  const indexPath = join(gamePath, 'index.html');
  if (existsSync(indexPath)) {
    const fd = openSync(indexPath, 'r');
    const head = Buffer.alloc(8);
    readSync(fd, head, 0, 8, 0);
    closeSync(fd);
  }
  return lines.join('\n');
}
