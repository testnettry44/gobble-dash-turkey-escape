// farmer.js — the chasing farmer: gap model, search behaviour, catch.

import { GROUND } from './world.js';
import { ellipse } from './render.js';

export function createFarmer() {
  return {
    gap: 300,        // px of breathing room behind the turkey
    maxGap: 340,
    searching: false,
    searchTimer: 0,
    runPhase: 0,
    caughtAnim: 0,
  };
}

// Called every frame while playing. Returns events: { stumbled } handled by caller.
export function updateFarmer(f, dt, speed, turkeyHidden, recentStumble) {
  f.runPhase += dt * (speed / 26);
  if (turkeyHidden) {
    f.searching = true; f.searchTimer = 2.2;
    f.gap = Math.min(f.maxGap, f.gap + 130 * dt); // farmer loses ground, looks around
  } else if (f.searchTimer > 0) {
    f.searchTimer -= dt;
    f.searching = f.searchTimer > 0;
    f.gap = Math.min(f.maxGap, f.gap + 40 * dt);
  } else if (!recentStumble) {
    // farmer slowly falls behind when the turkey runs clean
    f.gap = Math.min(f.maxGap, f.gap + 28 * dt);
  }
  return f.gap <= 12;
}

export function stumblePenalty(f, amount) {
  f.gap = Math.max(0, f.gap - amount);
}

export function drawFarmer(ctx, f, turkeyX, time, screen) {
  const x = turkeyX - f.gap - 40;
  if (x < -120) return; // off-screen left
  const bob = Math.sin(f.runPhase * 2) * 2;
  const legSwing = Math.sin(f.runPhase * 2) * 11;
  ctx.save();
  ctx.translate(x, GROUND + bob);
  // legs (overalls)
  ctx.strokeStyle = '#2c3e6b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(-4 + legSwing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -34); ctx.lineTo(10 - legSwing, 0); ctx.stroke();
  // body: plaid shirt + overalls
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-16, -78, 38, 46);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-16, -64); ctx.lineTo(22, -64); ctx.moveTo(-16, -50); ctx.lineTo(22, -50); ctx.stroke();
  ctx.fillStyle = '#2c3e6b';
  ctx.fillRect(-16, -52, 38, 20);
  // arm reaching forward (grabbing!)
  const reach = f.searching ? Math.sin(time * 6) * 6 : 0;
  ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(14, -70); ctx.lineTo(34 + reach, -58); ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(36 + reach, -57, 6, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(4, -92, 15, 0, Math.PI * 2); ctx.fill();
  // straw hat
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.ellipse(4, -102, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-8, -116, 24, 14);
  // moustache + angry brows
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(-4, -88, 16, 4);
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-4, -100); ctx.lineTo(2, -97); ctx.moveTo(12, -100); ctx.lineTo(6, -97); ctx.stroke();
  // eyes
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(-1, -95, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9, -95, 2, 0, Math.PI * 2); ctx.fill();
  // "!" when searching, "GOBBLE!" shout bubble when very close
  if (f.searching) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('?', 4, -132);
  } else if (f.gap < 90 && screen === 'play') {
    ctx.fillStyle = '#fff8dc'; ctx.strokeStyle = '#8a2f24'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(60, -128, 52, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8a2f24'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('COME BACK!', 60, -123);
  }
  ctx.restore();
  void ellipse;
}
