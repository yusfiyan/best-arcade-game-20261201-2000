// EMBER MOTH — tuning numbers and the named wave table.
// One file, one job: every number the rules and the renderer share lives here,
// so a wave or a speed is changed in one place and stays in sync everywhere.
export const FIELD = { width: 960, height: 600 };
export const STEP = 1 / 60;
export const BEST_KEY = 'ember-moth-best';
export const LIVES = 3;

// The moth: acceleration steering, a dash burst, and the cooldown that paces it.
export const MOTH = {
  radius: 15,
  accel: 1500,
  maxSpeed: 265,
  friction: 3.2,
  dashSpeed: 640,
  dashTime: 0.2,
  dashCooldown: 0.9,
  invulnerable: 1.3,
};

// Embers drift out of the lantern and fade; a dash through one pays triple.
export const EMBER = {
  radius: 10,
  touchPoints: 5,
  dashPoints: 15,
  goldChance: 0.09,
  goldTouchPoints: 25,
  goldDashPoints: 50,
  spawnInterval: 1.05,
  lifetime: 9,
};

// Bats swoop in from the dark edges. A dash through one scares it off.
export const BAT = {
  radius: 17,
  spawnInterval: 2.6,
  minInterval: 0.85,
  speed: 128,
  speedPerWave: 17,
  turnRate: 3.4,
  scarePoints: 25,
};

// Waves are named, twenty-two seconds each, and each one is visibly meaner.
export const WAVE = { seconds: 22, max: 9 };
export const WAVE_NAMES = [
  'DUSK',
  'MOONRISE',
  'MIDNIGHT',
  'WITCHING HOUR',
  'DEEP NIGHT',
  'THE LONG DARK',
  'EMBERFALL',
  'LAST LIGHT',
  'DAWN BREAKS',
];
export function waveName(wave) {
  return WAVE_NAMES[Math.min(wave, WAVE_NAMES.length) - 1];
}

// Combo: embers chained inside this window multiply ember points, up to x5.
export const COMBO = { window: 2.5, max: 5 };

// The lantern hangs here; embers are born from its flame.
export const LANTERN = { x: FIELD.width / 2, y: 258 };
