// The game's rules and state, with no drawing and no browser in it: the moth,
// the embers born from the lantern, the bats that swoop in from the dark,
// waves, combo, score, lives and particles. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react — and play
// the sounds — without the world knowing about screens or audio.
import { BAT, COMBO, EMBER, FIELD, LANTERN, LIVES, MOTH, WAVE, waveName } from './config.js';

export const EVENT_EMBER = 1;
export const EVENT_GOLD = 2;
export const EVENT_SCARE = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_WAVE = 32;
export const EVENT_DASH = 64;

const EMBER_POOL = 26;
const BAT_POOL = 18;
const PARTICLE_POOL = 90;
const STAR_COUNT = 70;
const FIREFLY_COUNT = 24;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function overlaps(ax, ay, ar, bx, by, br) {
  return distance(ax, ay, bx, by) < ar + br;
}

export function createWorld(random) {
  const moth = {
    x: FIELD.width / 2, y: FIELD.height - 90, vx: 0, vy: 0, face: -Math.PI / 2,
    dashTime: 0, dashCooldown: 0, invulnerable: 0,
  };
  const embers = [];
  for (let i = 0; i < EMBER_POOL; i += 1) {
    embers.push({ active: false, gold: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, seed: 0 });
  }
  const bats = [];
  for (let i = 0; i < BAT_POOL; i += 1) {
    bats.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, angle: 0, flap: 0, seed: 0 });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffcf5c' });
  }
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height * 0.7, r: 0.6 + random() * 1.6, phase: random() * 6.28 });
  }
  const fireflies = [];
  for (let i = 0; i < FIREFLY_COUNT; i += 1) {
    fireflies.push({ x: random() * FIELD.width, y: random() * FIELD.height, phase: random() * 6.28, speed: 0.4 + random() * 0.8 });
  }
  const state = {
    moth, embers, bats, particles, stars, fireflies,
    score: 0, lives: LIVES, wave: 1, elapsed: 0,
    combo: 0, comboTimer: 0, emberTimer: 0.6, batTimer: 1.4,
    banner: 0, bannerWave: 1, shake: 0, cause: '',
  };

  function reset() {
    moth.x = FIELD.width / 2;
    moth.y = FIELD.height - 90;
    moth.vx = 0;
    moth.vy = 0;
    moth.face = -Math.PI / 2;
    moth.dashTime = 0;
    moth.dashCooldown = 0;
    moth.invulnerable = 0;
    for (const ember of embers) ember.active = false;
    for (const bat of bats) bat.active = false;
    for (const particle of particles) particle.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.emberTimer = 0.6;
    state.batTimer = 1.4;
    state.banner = 2.2;
    state.bannerWave = 1;
    state.shake = 0;
    state.cause = '';
  }

  function free(pool) {
    for (let i = 0; i < pool.length; i += 1) if (!pool[i].active) return pool[i];
    return null;
  }

  function burst(x, y, count, color, speed, size) {
    for (let i = 0; i < count; i += 1) {
      const particle = free(particles);
      if (particle === null) return;
      const angle = random() * Math.PI * 2;
      const power = speed * (0.4 + random() * 0.6);
      particle.active = true;
      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(angle) * power;
      particle.vy = Math.sin(angle) * power;
      particle.maxLife = 0.5 + random() * 0.4;
      particle.life = particle.maxLife;
      particle.size = size * (0.6 + random() * 0.8);
      particle.color = color;
    }
  }

  function spawnEmber() {
    const ember = free(embers);
    if (ember === null) return;
    const angle = random() * Math.PI * 2;
    const radius = 26 + random() * 30;
    ember.active = true;
    ember.gold = random() < EMBER.goldChance;
    ember.x = LANTERN.x + Math.cos(angle) * radius;
    ember.y = LANTERN.y + Math.sin(angle) * radius * 0.6;
    const outward = Math.atan2(ember.y - LANTERN.y, ember.x - LANTERN.x);
    ember.vx = Math.cos(outward) * (14 + random() * 16);
    ember.vy = Math.sin(outward) * (10 + random() * 14) + 12;
    ember.age = 0;
    ember.seed = random() * 6.28;
  }

  function spawnBat() {
    const bat = free(bats);
    if (bat === null) return;
    const side = Math.floor(random() * 4);
    if (side === 0) { bat.x = -30; bat.y = random() * FIELD.height * 0.6; }
    else if (side === 1) { bat.x = FIELD.width + 30; bat.y = random() * FIELD.height * 0.6; }
    else if (side === 2) { bat.x = random() * FIELD.width; bat.y = -30; }
    else { bat.x = random() * FIELD.width; bat.y = FIELD.height + 30; }
    bat.active = true;
    bat.angle = Math.atan2(moth.y - bat.y, moth.x - bat.x);
    bat.vx = Math.cos(bat.angle) * BAT.speed;
    bat.vy = Math.sin(bat.angle) * BAT.speed;
    bat.flap = random() * 6.28;
    bat.seed = random() * 6.28;
  }

  function batInterval() {
    return Math.max(BAT.minInterval, BAT.spawnInterval - 0.22 * (state.wave - 1));
  }

  function batSpeed() {
    return BAT.speed + BAT.speedPerWave * (state.wave - 1);
  }

  function collectEmber(ember, dashing) {
    ember.active = false;
    state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, COMBO.max) : 1;
    state.comboTimer = COMBO.window;
    const base = ember.gold
      ? (dashing ? EMBER.goldDashPoints : EMBER.goldTouchPoints)
      : (dashing ? EMBER.dashPoints : EMBER.touchPoints);
    state.score += base * state.combo;
    burst(ember.x, ember.y, ember.gold ? 14 : 8, ember.gold ? '#ffe98a' : '#ffb347', 130, 3);
    return ember.gold ? EVENT_GOLD : EVENT_EMBER;
  }

  /**
   * One fixed step. `mx, my` is the steering vector (length at most 1),
   * `dash` queues a dash, `harmless` is the title screen's backdrop: things
   * drift and glow but nothing scores and nothing can hurt the moth.
   */
  function step(dt, mx, my, dash, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (wave !== state.wave) {
      state.wave = wave;
      state.banner = 2.4;
      state.bannerWave = wave;
      events |= EVENT_WAVE;
    }
    if (state.banner > 0) state.banner = Math.max(0, state.banner - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);

    // The moth: steer, dash, drift, and stay inside the garden.
    if (moth.dashCooldown > 0) moth.dashCooldown -= dt;
    if (moth.invulnerable > 0) moth.invulnerable = Math.max(0, moth.invulnerable - dt);
    const moving = Math.hypot(mx, my) > 0.05;
    if (moving) moth.face = Math.atan2(my, mx);
    if (dash && moth.dashCooldown <= 0 && moth.dashTime <= 0) {
      const dx = moving ? mx : Math.cos(moth.face);
      const dy = moving ? my : Math.sin(moth.face);
      const length = Math.hypot(dx, dy) || 1;
      moth.vx = (dx / length) * MOTH.dashSpeed;
      moth.vy = (dy / length) * MOTH.dashSpeed;
      moth.dashTime = MOTH.dashTime;
      moth.dashCooldown = MOTH.dashCooldown;
      events |= EVENT_DASH;
      burst(moth.x, moth.y, 10, '#ffd97a', 90, 3);
    }
    if (moth.dashTime > 0) {
      moth.dashTime -= dt;
      const trail = free(particles);
      if (trail) {
        trail.active = true;
        trail.x = moth.x;
        trail.y = moth.y;
        trail.vx = -moth.vx * 0.08;
        trail.vy = -moth.vy * 0.08;
        trail.maxLife = 0.35;
        trail.life = 0.35;
        trail.size = 4;
        trail.color = '#ff9d2e';
      }
    } else {
      moth.vx += mx * MOTH.accel * dt;
      moth.vy += my * MOTH.accel * dt;
      const drag = Math.exp(-MOTH.friction * dt);
      moth.vx *= drag;
      moth.vy *= drag;
      const speed = Math.hypot(moth.vx, moth.vy);
      if (speed > MOTH.maxSpeed) {
        moth.vx = (moth.vx / speed) * MOTH.maxSpeed;
        moth.vy = (moth.vy / speed) * MOTH.maxSpeed;
      }
    }
    moth.x += moth.vx * dt;
    moth.y += moth.vy * dt;
    if (moth.x < MOTH.radius) { moth.x = MOTH.radius; moth.vx = Math.abs(moth.vx) * 0.4; }
    if (moth.x > FIELD.width - MOTH.radius) { moth.x = FIELD.width - MOTH.radius; moth.vx = -Math.abs(moth.vx) * 0.4; }
    if (moth.y < MOTH.radius) { moth.y = MOTH.radius; moth.vy = Math.abs(moth.vy) * 0.4; }
    if (moth.y > FIELD.height - MOTH.radius) { moth.y = FIELD.height - MOTH.radius; moth.vy = -Math.abs(moth.vy) * 0.4; }

    // Embers are born from the lantern and drift out into the dark.
    state.emberTimer -= dt;
    if (state.emberTimer <= 0) {
      spawnEmber();
      state.emberTimer += EMBER.spawnInterval * (0.85 + random() * 0.3);
    }
    state.batTimer -= dt;
    if (!harmless && state.batTimer <= 0) {
      spawnBat();
      state.batTimer += batInterval() * (0.8 + random() * 0.4);
    }

    for (let i = 0; i < embers.length; i += 1) {
      const ember = embers[i];
      if (!ember.active) continue;
      ember.age += dt;
      if (ember.age > EMBER.lifetime) { ember.active = false; continue; }
      ember.x += (ember.vx + Math.sin(state.elapsed * 2 + ember.seed) * 14) * dt;
      ember.y += ember.vy * dt;
      if (ember.y > FIELD.height + 20 || ember.x < -20 || ember.x > FIELD.width + 20) ember.active = false;
    }

    // Bats steer toward the moth with a limited turn, and wobble as they fly.
    for (let i = 0; i < bats.length; i += 1) {
      const bat = bats[i];
      if (!bat.active) continue;
      bat.flap += dt * 14;
      const wanted = Math.atan2(moth.y - bat.y, moth.x - bat.x);
      let turn = wanted - bat.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      bat.angle += Math.max(-BAT.turnRate * dt, Math.min(BAT.turnRate * dt, turn));
      const speed = batSpeed() * (0.9 + 0.2 * Math.sin(state.elapsed + bat.seed));
      bat.vx = Math.cos(bat.angle) * speed;
      bat.vy = Math.sin(bat.angle) * speed;
      bat.x += (bat.vx + Math.cos(state.elapsed * 3 + bat.seed) * 26) * dt;
      bat.y += (bat.vy + Math.sin(state.elapsed * 3 + bat.seed) * 26) * dt;
      if (bat.x < -70 || bat.x > FIELD.width + 70 || bat.y < -70 || bat.y > FIELD.height + 70) bat.active = false;
    }

    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) { particle.active = false; continue; }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.96;
      particle.vy *= 0.96;
    }

    if (harmless) return events;

    // The moth gathers embers — a dash through one pays triple.
    const dashing = moth.dashTime > 0;
    for (let i = 0; i < embers.length; i += 1) {
      const ember = embers[i];
      if (!ember.active) continue;
      if (overlaps(moth.x, moth.y, MOTH.radius + 4, ember.x, ember.y, EMBER.radius)) {
        events |= collectEmber(ember, dashing);
      }
    }

    // Bats: a dash scares one off, a touch costs a life.
    for (let i = 0; i < bats.length; i += 1) {
      const bat = bats[i];
      if (!bat.active) continue;
      if (!overlaps(moth.x, moth.y, MOTH.radius, bat.x, bat.y, BAT.radius)) continue;
      if (dashing) {
        bat.active = false;
        state.score += BAT.scarePoints * Math.max(1, state.combo);
        burst(bat.x, bat.y, 12, '#c084fc', 160, 3);
        events |= EVENT_SCARE;
      } else if (moth.invulnerable === 0) {
        bat.active = false;
        state.lives -= 1;
        moth.invulnerable = MOTH.invulnerable;
        state.shake = 1;
        state.combo = 0;
        state.comboTimer = 0;
        moth.vx = -moth.vx * 0.5;
        moth.vy = -moth.vy * 0.5;
        burst(moth.x, moth.y, 16, '#ff5c5c', 180, 3);
        events |= EVENT_HIT;
        if (state.lives === 0) {
          state.cause = 'A bat caught you in the dark.';
          events |= EVENT_OVER;
          return events;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, waveName };
}
