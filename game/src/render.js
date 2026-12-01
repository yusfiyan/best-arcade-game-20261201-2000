// Every pixel the game shows, drawn with canvas paths — no image files, no
// fonts to download. The field is 960x600 logical and scales to the window;
// the HUD lives in the same space, so it is in every screenshot: score at
// the top, lives in the top-left corner, the wave at the top right.
import { BAT, EMBER, FIELD, LANTERN, MOTH, waveName } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function glowCircle(ctx, x, y, r, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view = {
      scale,
      ox: (canvas.width - FIELD.width * scale) / 2,
      oy: (canvas.height - FIELD.height * scale) / 2,
    };
  }

  // Canvas pixels per field unit, for pointer steering in main.js.
  function scale() {
    return view.scale;
  }

  function drawBackground(state) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, '#0a0e24');
    gradient.addColorStop(0.55, '#141233');
    gradient.addColorStop(1, '#241335');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars, twinkling on their seeded phase.
    for (const star of state.stars) {
      ctx.globalAlpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(state.elapsed * 1.6 + star.phase));
      ctx.fillStyle = '#dbe7ff';
      circle(ctx, star.x, star.y, star.r);
    }
    ctx.globalAlpha = 1;

    // The moon, right side, clear of the wave counter.
    glowCircle(ctx, 890, 155, 74, 'rgba(226,232,255,0.35)', 0.8);
    ctx.fillStyle = '#e8ecff';
    circle(ctx, 890, 155, 34);
    ctx.fillStyle = '#c9d2f2';
    circle(ctx, 880, 147, 7);
    circle(ctx, 900, 163, 5);
    circle(ctx, 896, 143, 4);

    // Distant hills, darker than the sky.
    ctx.fillStyle = '#0d0a20';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    ctx.lineTo(0, 512);
    ctx.quadraticCurveTo(240, 462, 480, 512);
    ctx.quadraticCurveTo(720, 556, FIELD.width, 496);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();

    // Fireflies drifting through the dark.
    for (const fly of state.fireflies) {
      const x = fly.x + Math.sin(state.elapsed * fly.speed + fly.phase) * 26;
      const y = fly.y + Math.cos(state.elapsed * fly.speed * 0.7 + fly.phase) * 16;
      const pulse = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(state.elapsed * 2.2 + fly.phase * 3));
      glowCircle(ctx, x, y, 9, 'rgba(190,242,100,0.8)', pulse);
      ctx.fillStyle = '#d9f99d';
      circle(ctx, x, y, 1.8);
    }

    // The lantern: warm light the whole garden leans toward.
    const flicker = 0.86 + 0.08 * Math.sin(state.elapsed * 7) + 0.06 * Math.sin(state.elapsed * 13.7);
    glowCircle(ctx, LANTERN.x, LANTERN.y, 190 * flicker, 'rgba(255,176,66,0.28)', 0.9);
    glowCircle(ctx, LANTERN.x, LANTERN.y, 90 * flicker, 'rgba(255,200,90,0.4)', 0.9);
    ctx.strokeStyle = '#3a2b1c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(LANTERN.x, 0);
    ctx.lineTo(LANTERN.x, LANTERN.y - 34);
    ctx.stroke();
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(LANTERN.x - 22, LANTERN.y - 34, 44, 8);
    ctx.fillStyle = 'rgba(255,214,120,0.9)';
    ctx.beginPath();
    ctx.moveTo(LANTERN.x - 16, LANTERN.y - 26);
    ctx.lineTo(LANTERN.x + 16, LANTERN.y - 26);
    ctx.lineTo(LANTERN.x + 11, LANTERN.y + 14);
    ctx.lineTo(LANTERN.x - 11, LANTERN.y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(LANTERN.x, LANTERN.y - 6, 5, 11 + 2 * Math.sin(state.elapsed * 9), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(LANTERN.x - 22, LANTERN.y + 14, 44, 7);
  }

  function drawEmber(ember, elapsed) {
    const pulse = 1 + 0.14 * Math.sin(elapsed * 5 + ember.seed);
    const r = (ember.gold ? 15 : EMBER.radius) * pulse;
    const halo = ember.gold ? 'rgba(255,233,138,0.55)' : 'rgba(255,157,46,0.5)';
    glowCircle(ctx, ember.x, ember.y, r * 3.2, halo, 0.85);
    ctx.fillStyle = ember.gold ? '#ffe98a' : '#ffcf5c';
    circle(ctx, ember.x, ember.y, r);
    ctx.fillStyle = ember.gold ? '#fffbe6' : '#fff3c4';
    circle(ctx, ember.x - r * 0.25, ember.y - r * 0.25, r * 0.45);
    if (ember.gold) {
      ctx.strokeStyle = '#fffbe6';
      ctx.lineWidth = 2;
      const s = r * 1.7;
      ctx.beginPath();
      ctx.moveTo(ember.x - s, ember.y);
      ctx.lineTo(ember.x + s, ember.y);
      ctx.moveTo(ember.x, ember.y - s);
      ctx.lineTo(ember.x, ember.y + s);
      ctx.stroke();
    }
  }

  function drawBat(bat, nearest, elapsed) {
    const flap = Math.sin(bat.flap) * 0.9;
    ctx.save();
    ctx.translate(bat.x, bat.y);
    ctx.rotate(bat.angle);
    if (nearest) {
      ctx.strokeStyle = `rgba(255,60,60,${0.55 + 0.35 * Math.sin(elapsed * 11)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, BAT.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Wings, flapping.
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, -16 - flap * 12, -30, -6 - flap * 16);
    ctx.quadraticCurveTo(-16, 2, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, 16 + flap * 12, -30, 6 + flap * 16);
    ctx.quadraticCurveTo(-16, -2, 0, -6);
    ctx.closePath();
    ctx.fill();
    // Body and ears.
    ctx.fillStyle = '#2e1065';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -7);
    ctx.lineTo(12, -16);
    ctx.lineTo(15, -6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 7);
    ctx.lineTo(12, 16);
    ctx.lineTo(15, 6);
    ctx.closePath();
    ctx.fill();
    // Red eyes — the thing to watch in the dark.
    ctx.fillStyle = '#ff2d2d';
    circle(ctx, 8, -4, 2.6);
    circle(ctx, 8, 4, 2.6);
    ctx.restore();
  }

  function drawMoth(moth, elapsed) {
    const flap = Math.sin(elapsed * 16) * 0.55;
    const dashing = moth.dashTime > 0;
    ctx.save();
    ctx.translate(moth.x, moth.y);
    ctx.rotate(moth.face);
    if (moth.invulnerable > 0 && !dashing) {
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(elapsed * 30);
    }
    glowCircle(ctx, 0, 0, 46, 'rgba(255,179,71,0.4)', 0.8);
    const stretch = dashing ? 1.35 : 1;
    ctx.scale(stretch, dashing ? 0.8 : 1);
    // Wings: big, orange, unmissable.
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.ellipse(-4, -13 - flap * 6, 15, 9 + flap * 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-4, 13 + flap * 6, 15, 9 + flap * 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    circle(ctx, -6, -14 - flap * 5, 3.4);
    circle(ctx, -6, 14 + flap * 5, 3.4);
    ctx.fillStyle = '#ffd97a';
    circle(ctx, -6, -14 - flap * 5, 1.6);
    circle(ctx, -6, 14 + flap * 5, 1.6);
    // Body and antennae.
    ctx.fillStyle = '#3b2f2f';
    ctx.beginPath();
    ctx.ellipse(2, 0, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.quadraticCurveTo(20, -8, 24, -6);
    ctx.moveTo(13, 3);
    ctx.quadraticCurveTo(20, 8, 24, 6);
    ctx.stroke();
    ctx.fillStyle = '#1a1a1a';
    circle(ctx, 12, -2.5, 1.8);
    circle(ctx, 12, 2.5, 1.8);
    ctx.restore();
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      if (!particle.active) continue;
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      circle(ctx, particle.x, particle.y, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawMiniMoth(x, y, scale, dim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = dim ? 0.22 : 1;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.ellipse(-3, -8, 9, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-3, 8, 9, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2f2f';
    ctx.beginPath();
    ctx.ellipse(2, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state, screen) {
    // Score, dead centre at the top, big enough to read when shrunk.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 62);
    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('S C O R E', FIELD.width / 2, 20);
    if (state.combo > 1) {
      ctx.fillStyle = '#f0abfc';
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 92);
    }

    // Lives, top-left corner, as little moths.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fda4af';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('L I V E S', 20, 26);
    for (let i = 0; i < 3; i += 1) {
      drawMiniMoth(38 + i * 34, 46, 1, i >= state.lives);
    }

    // Wave, top-right corner, with its name.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 20, 46);
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = '#a5f3fc';
    ctx.fillText(waveName(state.wave), FIELD.width - 20, 66);

    // Dash meter, bottom-left corner: the one verb, always visible.
    const ready = state.moth.dashCooldown <= 0;
    const x = 20;
    const y = FIELD.height - 26;
    ctx.textAlign = 'left';
    ctx.fillStyle = ready ? '#86efac' : '#94a3b8';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(ready ? 'DASH READY — SPACE / CLICK' : 'DASH RECHARGING…', x, y - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x, y, 180, 10);
    ctx.fillStyle = ready ? '#4ade80' : '#fbbf24';
    const fill = ready ? 1 : 1 - state.moth.dashCooldown / 0.9;
    ctx.fillRect(x, y, 180 * fill, 10);

    if (screen === SCREEN_PLAY) {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText('P pause · M mute', FIELD.width - 14, FIELD.height - 10);
    }
  }

  function drawBanner(state) {
    if (state.banner <= 0) return;
    const alpha = Math.min(1, state.banner / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f2fe';
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(`WAVE ${state.bannerWave}`, FIELD.width / 2, 190);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(waveName(state.bannerWave), FIELD.width / 2, 224);
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(5,8,20,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a';
    ctx.font = `800 78px ${FONT}`;
    ctx.fillText('EMBER MOTH', FIELD.width / 2, 190);
    ctx.fillStyle = '#f0abfc';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText('One verb: DASH. Keep the lantern lit.', FIELD.width / 2, 232);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('Steer with WASD, arrows or mouse — SPACE or click to DASH.', FIELD.width / 2, 300);
    ctx.fillText('Dash through embers: 15 points. Touch one: 5. Scare a bat: 25.', FIELD.width / 2, 328);
    ctx.fillText('A bat that touches you costs a life. Three lives. Waves never end.', FIELD.width / 2, 356);
    const blink = 0.6 + 0.4 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#86efac';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY', FIELD.width / 2, 430);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, FIELD.width / 2, 472);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,8,20,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 300);
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, 340);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f87171';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 180);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(state.cause || 'The dark wins this round.', FIELD.width / 2, 222);
    ctx.fillStyle = '#ffd97a';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 292);
    ctx.font = `800 72px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 368);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(`BEST  ${String(Math.max(best, state.score)).padStart(6, '0')}      WAVE ${state.wave} — ${waveName(state.wave)}`, FIELD.width / 2, 412);
    const blink = 0.6 + 0.4 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#86efac';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 478);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    resize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a0e24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shake = state.shake > 0 ? state.shake * 7 : 0;
    const sx = shake > 0 ? (Math.sin(state.elapsed * 61) * shake) : 0;
    const sy = shake > 0 ? (Math.cos(state.elapsed * 53) * shake) : 0;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox + sx * view.scale, view.oy + sy * view.scale);

    drawBackground(state);
    for (const ember of state.embers) if (ember.active) drawEmber(ember, state.elapsed);
    // The nearest bat wears a red ring: the eye goes to the closest threat.
    let nearest = null;
    let nearestDistance = Infinity;
    for (const bat of state.bats) {
      if (!bat.active) continue;
      const d = Math.hypot(bat.x - state.moth.x, bat.y - state.moth.y);
      if (d < nearestDistance) {
        nearestDistance = d;
        nearest = bat;
      }
    }
    for (const bat of state.bats) if (bat.active) drawBat(bat, bat === nearest, state.elapsed);
    drawMoth(state.moth, state.elapsed);
    drawParticles(state);
    drawHud(state, screen);
    if (screen === SCREEN_PLAY) drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, scale };
}
