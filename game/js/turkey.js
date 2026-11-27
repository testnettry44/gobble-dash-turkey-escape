// turkey.js — player physics, jump / slide / hide, and the turkey drawing.

import { GROUND } from './world.js';
import { ellipse, rr } from './render.js';

export const TURKEY_X = 210;

export function createTurkey() {
  return {
    x: TURKEY_X, y: GROUND, vy: 0,
    jumps: 0, sliding: false, slideTimer: 0,
    hidden: false, hiddenTimer: 0,
    invuln: 0, runPhase: 0, squash: 0,
    width: 46, height: 62,
  };
}

export function turkeyHitbox(t) {
  if (t.sliding) return { x: t.x - 26, y: t.y - 30, w: 58, h: 30 };
  return { x: t.x - 20, y: t.y - (t.hidden ? 40 : 62), w: 44, h: t.hidden ? 40 : 62 };
}

export function tryJump(t) {
  if (t.hidden) return false;
  if (t.y >= GROUND - 0.5 && t.jumps === 0) {
    t.vy = -760; t.jumps = 1; t.sliding = false; return 'jump';
  }
  if (t.jumps === 1 && t.vy > -500) {
    t.vy = -660; t.jumps = 2; return 'double';
  }
  return false;
}

export function updateTurkey(t, dt, speed, slideHeld) {
  t.invuln = Math.max(0, t.invuln - dt);
  t.hiddenTimer = Math.max(0, t.hiddenTimer - dt);
  if (t.hiddenTimer <= 0) t.hidden = false;
  // gravity
  t.vy += 2150 * dt;
  t.y += t.vy * dt;
  if (t.y >= GROUND) {
    if (t.vy > 500) t.squash = 0.12;
    t.y = GROUND; t.vy = 0; t.jumps = 0;
  }
  t.squash = Math.max(0, t.squash - dt);
  // slide
  if (slideHeld && t.y >= GROUND - 0.5) {
    t.sliding = true; t.slideTimer += dt;
  } else {
    t.sliding = false; t.slideTimer = 0;
  }
  t.runPhase += dt * (speed / 28);
}

export function drawTurkey(ctx, t, time) {
  const bob = t.y >= GROUND - 0.5 ? Math.sin(t.runPhase * 2) * 2 : 0;
  const sq = t.squash > 0 ? 1 - t.squash * 1.2 : 1;
  ctx.save();
  ctx.translate(t.x, t.y + bob);
  if (t.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.scale(1, sq);
  const legSwing = t.y >= GROUND - 0.5 ? Math.sin(t.runPhase * 2) * 10 : 6;
  // legs
  ctx.strokeStyle = '#e07b1e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-6 + legSwing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(8 - legSwing, 0); ctx.stroke();
  // tail feathers (fan)
  const featherCols = ['#b5541e', '#d97b2e', '#8a4a1e', '#e8a13c', '#a85f22'];
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-16, -34); ctx.rotate(i * 0.42 - 0.5);
    ctx.fillStyle = featherCols[i + 2];
    ctx.beginPath(); ctx.ellipse(0, -20, 9, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.beginPath(); ctx.ellipse(0, -34, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // body
  ctx.fillStyle = '#7a4a22';
  ellipse(ctx, 0, -30, 24, 26);
  ctx.fillStyle = '#8f5a2c';
  ellipse(ctx, 2, -28, 19, 21);
  // wing
  const wingFlap = t.y < GROUND - 0.5 ? -0.9 : Math.sin(t.runPhase * 2) * 0.25;
  ctx.save(); ctx.translate(-4, -34); ctx.rotate(wingFlap);
  ctx.fillStyle = '#5f3820'; ellipse(ctx, -6, 0, 14, 9); ctx.restore();
  // head + neck
  ctx.fillStyle = '#8f5a2c';
  ctx.fillRect(12, -66, 10, 24);
  ctx.fillStyle = '#c96a3a';
  ctx.beginPath(); ctx.arc(18, -68, 13, 0, Math.PI * 2); ctx.fill();
  // beak
  ctx.fillStyle = '#f2b01e';
  ctx.beginPath(); ctx.moveTo(28, -70); ctx.lineTo(42, -66); ctx.lineTo(28, -62); ctx.closePath(); ctx.fill();
  // wattle
  ctx.fillStyle = '#d9382b';
  ctx.beginPath(); ctx.ellipse(30, -58, 4, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  // eye
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(22, -72, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(23, -72, 2.2, 0, Math.PI * 2); ctx.fill();
  // head feather tuft
  ctx.strokeStyle = '#5f3820'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(16, -80); ctx.lineTo(14, -88); ctx.moveTo(20, -80); ctx.lineTo(22, -89); ctx.stroke();
  ctx.restore();
  // hide indicator: hay strands over the turkey when hidden
  if (t.hidden) {
    ctx.save(); ctx.translate(t.x, t.y);
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 8, -6); ctx.lineTo(i * 9, -44 - Math.abs(i) * 2); ctx.stroke();
    }
    ctx.restore();
  }
}

// Big title-screen turkey (front-facing, proud).
export function drawBigTurkey(ctx, x, y, s, time) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const wob = Math.sin(time * 2) * 0.03;
  ctx.rotate(wob);
  // tail fan
  const cols = ['#b5541e', '#d97b2e', '#8a4a1e', '#e8a13c', '#a85f22', '#c96a1e', '#7a3a14'];
  for (let i = -3; i <= 3; i++) {
    ctx.save(); ctx.translate(0, -40); ctx.rotate(i * 0.32);
    ctx.fillStyle = cols[i + 3];
    ctx.beginPath(); ctx.ellipse(0, -52, 20, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.beginPath(); ctx.ellipse(0, -96, 9, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // body
  ctx.fillStyle = '#7a4a22'; ellipse(ctx, 0, 0, 62, 66);
  ctx.fillStyle = '#8f5a2c'; ellipse(ctx, 0, 8, 48, 50);
  // wings
  ctx.fillStyle = '#5f3820';
  ellipse(ctx, -52, -6, 20, 34); ellipse(ctx, 52, -6, 20, 34);
  // head
  ctx.fillStyle = '#c96a3a'; ctx.beginPath(); ctx.arc(0, -78, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b01e';
  ctx.beginPath(); ctx.moveTo(6, -80); ctx.lineTo(38, -72); ctx.lineTo(6, -64); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9382b';
  ctx.beginPath(); ctx.ellipse(14, -58, 8, 14, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-10, -86, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -86, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(-8, -86, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, -86, 4.5, 0, Math.PI * 2); ctx.fill();
  // feet
  ctx.strokeStyle = '#e07b1e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, 62); ctx.lineTo(-20, 82); ctx.moveTo(20, 62); ctx.lineTo(20, 82); ctx.stroke();
  ctx.restore();
}
