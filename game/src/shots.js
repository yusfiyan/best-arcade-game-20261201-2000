// The screenshot scenes behind ?shot=start|play|dash|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const DASH_SECONDS = 30;
const END_LIMIT_SECONDS = 600;

/** The autopilot's steering: chase the nearest ember, flinch from close bats. */
function pilotMove(state, skillful) {
  const moth = state.moth;
  let ember = null;
  let emberDistance = Infinity;
  for (let i = 0; i < state.embers.length; i += 1) {
    const item = state.embers[i];
    if (!item.active) continue;
    const d = Math.hypot(item.x - moth.x, item.y - moth.y);
    const score = d - (item.gold ? 120 : 0);
    if (score < emberDistance) {
      emberDistance = score;
      ember = item;
    }
  }
  let mx = 0;
  let my = 0;
  if (ember) {
    const d = Math.max(1, Math.hypot(ember.x - moth.x, ember.y - moth.y));
    mx = (ember.x - moth.x) / d;
    my = (ember.y - moth.y) / d;
  }
  // Flinch: a bat closing in pushes the moth sideways, away from its path.
  for (let i = 0; i < state.bats.length; i += 1) {
    const bat = state.bats[i];
    if (!bat.active) continue;
    const dx = moth.x - bat.x;
    const dy = moth.y - bat.y;
    const d = Math.hypot(dx, dy);
    if (d < 200) {
      const push = skillful ? (200 - d) / 200 : (200 - d) / 400;
      mx += (dx / Math.max(1, d)) * push;
      my += (dy / Math.max(1, d)) * push;
    }
  }
  const length = Math.hypot(mx, my);
  if (length > 1) {
    mx /= length;
    my /= length;
  }
  return { x: mx, y: my };
}

/** Dash when a bat is close ahead, or an ember sits just beyond reach. */
function pilotDash(state, move) {
  if (state.moth.dashCooldown > 0) return false;
  const moth = state.moth;
  for (let i = 0; i < state.bats.length; i += 1) {
    const bat = state.bats[i];
    if (!bat.active) continue;
    const dx = bat.x - moth.x;
    const dy = bat.y - moth.y;
    const d = Math.hypot(dx, dy);
    if (d < 140 && (dx * move.x + dy * move.y) / Math.max(1, d) > 0.2) return true;
  }
  for (let i = 0; i < state.embers.length; i += 1) {
    const ember = state.embers[i];
    if (!ember.active) continue;
    const d = Math.hypot(ember.x - moth.x, ember.y - moth.y);
    if (d > 90 && d < 190) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. start: the title over a living backdrop. play: a
 * busy mid-wave fight, kept alive by a skillful pilot. dash: the same fight
 * frozen mid-dash through an ember. end: a careless pilot's game over.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'dash' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, 0, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'dash') {
    for (let i = 0; i < DASH_SECONDS / STEP; i += 1) {
      const move = pilotMove(world.state, true);
      world.step(STEP, move.x, move.y, pilotDash(world.state, move), false);
    }
    // Freeze the frame mid-dash: steer at the nearest ember and dash now.
    const move = pilotMove(world.state, true);
    world.state.moth.dashCooldown = 0;
    world.step(STEP, move.x, move.y, true, false);
    for (let i = 0; i < 2; i += 1) world.step(STEP, move.x, move.y, false, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    // Play: a skillful pilot all the way. End: skillful for the first half
    // minute, then careless — it scores, then the faster waves catch it.
    const skillful = name !== 'end' || world.state.elapsed < 30;
    const move = pilotMove(world.state, skillful);
    const dash = skillful && pilotDash(world.state, move);
    if (world.step(STEP, move.x, move.y, dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
