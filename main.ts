// EMBER MOTH — the hand-in program (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the sealed gate enforces (see the kit's RULES.txt): the dossier
// text is capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/
// at most 993 entries and 48 MiB in all, and no path under game/ over 1,000
// bytes. buildDossier refuses an entry over any of them; the checks below
// list every refusal at once instead of stopping at the first.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isPngOrJpeg(path) {
  const head = readFileSync(path).subarray(0, 8);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return head.equals(png) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff);
}

function listRefusals() {
  const found = [];
  const fmt = (v) => v.toLocaleString('en-US');

  // game/: plain files and directories only, within the count and byte caps.
  const gameDir = join(out, 'game');
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop();
    let listing;
    try {
      listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > CAPS.game_path_max_bytes) {
        found.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(CAPS.game_path_max_bytes)})`);
      }
      const full = join(gameDir, path);
      const stat = lstatSync(full);
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) {
        bytes += stat.size;
        if (path === 'index.html') indexBytes = stat.size;
      } else {
        found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }
  if (indexBytes === -1) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  else if (indexBytes > 1048576) found.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max 1,048,576)`);
  if (entries > CAPS.game_max_files) found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(CAPS.game_max_files)})`);
  if (bytes > CAPS.game_max_bytes) found.push(`dossier cap: game/'s files come to ${fmt(bytes)} bytes (max ${fmt(CAPS.game_max_bytes)})`);

  // screenshots/: 1 to 4 images, each a whole PNG or JPEG under 256 KiB.
  const shotsDir = join(out, 'screenshots');
  let shots = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  }
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > CAPS.screenshots.max) found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${CAPS.screenshots.max})`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > CAPS.screenshots.max_bytes) found.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(CAPS.screenshots.max_bytes)})`);
    else if (!isPngOrJpeg(join(shotsDir, name))) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const refusals = listRefusals();
  if (refusals.length === 0) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
  } else {
    console.error([
      `main.ts: no dossier.json written: buildDossier refuses this entry (${refusals.length === 1 ? '1 reason' : `${refusals.length} reasons`}):`,
      ...refusals.map((line) => `  ${line}`),
      `(buildDossier stopped at the first it met: ${err.message})`,
    ].join('\n'));
  }
  process.exitCode = 1;
}
