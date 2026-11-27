// render.js — canvas art helpers + scenery / prop drawing (all original code art).

import { W, H, GROUND } from './world.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawSky(ctx, stage, t) {
  // The kitchen is indoors: warm wall + ceiling beams + hanging lamps,
  // never sky, sun or clouds (those belong to the outdoor stages).
  if (stage.id === 'kitchen') { drawKitchenInterior(ctx, stage, t); return; }
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, stage.skyTop); g.addColorStop(0.55, stage.skyMid); g.addColorStop(1, stage.skyBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND + 2);
  // sun
  ctx.fillStyle = stage.sun;
  ctx.beginPath(); ctx.arc(820, 74, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(820, 74, 44, 0, Math.PI * 2); ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,250,235,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 317 + 120 - t * 12) % (W + 260) + W + 260) % (W + 260) - 130;
    const cy = 52 + i * 34;
    ellipse(ctx, cx, cy, 46, 15); ellipse(ctx, cx + 30, cy + 5, 34, 12); ellipse(ctx, cx - 32, cy + 6, 30, 11);
  }
}

// Indoor kitchen backdrop: same purple-dusk palette as the stage, but a wall
// and ceiling instead of sky. Drawn by drawSky for the kitchen stage only;
// the hanging pots + jar shelf come from drawKitchenDecor on top of this.
export function drawKitchenInterior(ctx, stage, t) {
  // warm plaster wall in the stage's dusk palette
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, stage.skyTop); g.addColorStop(0.55, stage.skyMid); g.addColorStop(1, stage.skyBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND + 2);
  // faint vertical plank seams on the wall
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let x = 60; x < W; x += 120) ctx.fillRect(x, 64, 2, GROUND - 64);
  // wooden ceiling band across the top
  ctx.fillStyle = '#2e1c12'; ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = '#6b4423'; ctx.fillRect(0, 48, W, 10);
  ctx.fillStyle = '#3a2418'; ctx.fillRect(0, 56, W, 3);
  for (const bx of [40, 230, 420, 610, 800]) {
    ctx.fillStyle = '#5f3827'; ctx.fillRect(bx, 0, 30, 58);
    ctx.fillStyle = '#4a2e1e'; ctx.fillRect(bx + 24, 0, 6, 58);
  }
  // hanging lamps with a warm glow (between the hanging pots)
  for (let i = 0; i < 3; i++) {
    const lx = [200, 430, 900][i] + Math.sin(t * 0.8 + i * 2.1) * 2;
    ctx.strokeStyle = '#2c1e1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 58); ctx.lineTo(lx, 104); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, 132, 4, lx, 132, 62);
    glow.addColorStop(0, 'rgba(255,217,138,0.32)'); glow.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, 132, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5a3a';
    ctx.beginPath(); ctx.moveTo(lx - 20, 104); ctx.lineTo(lx + 20, 104); ctx.lineTo(lx + 12, 124); ctx.lineTo(lx - 12, 124); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(lx, 128, 7, 0, Math.PI * 2); ctx.fill();
  }
  // wainscot band along the bottom of the wall, just above the floor
  ctx.fillStyle = '#4a2c22'; ctx.fillRect(0, 400, W, GROUND - 400);
  ctx.fillStyle = '#6b4423'; ctx.fillRect(0, 400, W, 4);
  ctx.fillStyle = 'rgba(255,235,200,0.15)'; ctx.fillRect(0, 404, W, 2);
}

export function drawGround(ctx, stage, scrollX) {
  ctx.fillStyle = stage.ground; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = stage.groundDark; ctx.fillRect(0, GROUND, W, 6);
  // grass / dirt tufts scrolling
  ctx.fillStyle = stage.grass;
  for (let x = -((scrollX * 1) % 48); x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND + 26); ctx.lineTo(x + 6, GROUND + 14); ctx.lineTo(x + 12, GROUND + 26);
    ctx.fill();
  }
  // dirt speckles
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = -((scrollX) % 90); x < W; x += 90) {
    ctx.fillRect(x + 20, GROUND + 52, 14, 4);
    ctx.fillRect(x + 55, GROUND + 70, 10, 3);
  }
}

export function drawProp(ctx, item, screenX, stage) {
  const s = item.s;
  ctx.save();
  if (stage.id === 'kitchen') {
    // indoors: no trees — cabinets, sacks, pots, stools, barrels instead
    if (item.kind === 'tree') {
      ctx.fillStyle = '#6b4423'; ctx.fillRect(screenX - 26 * s, GROUND - 110 * s, 52 * s, 110 * s);
      ctx.fillStyle = '#8a5a30'; ctx.fillRect(screenX - 20 * s, GROUND - 100 * s, 40 * s, 44 * s);
      ctx.fillRect(screenX - 20 * s, GROUND - 48 * s, 40 * s, 44 * s);
      ctx.fillStyle = '#d9a441'; ctx.fillRect(screenX - 3 * s, GROUND - 80 * s, 6 * s, 6 * s);
      ctx.fillRect(screenX - 3 * s, GROUND - 28 * s, 6 * s, 6 * s);
    } else if (item.kind === 'bush') {
      ctx.fillStyle = '#d8c9a3'; ellipse(ctx, screenX, GROUND - 14 * s, 26 * s, 18 * s);
      ctx.fillStyle = '#b8a67e'; ellipse(ctx, screenX, GROUND - 26 * s, 12 * s, 8 * s);
    } else if (item.kind === 'pumpkin') {
      ctx.fillStyle = '#4a4a52'; ctx.beginPath(); ctx.arc(screenX, GROUND - 14 * s, 18 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c2c32'; ctx.beginPath(); ctx.arc(screenX, GROUND - 14 * s, 12 * s, 0, Math.PI); ctx.fill();
    } else if (item.kind === 'fencepost') {
      ctx.fillStyle = '#7a5a3a'; ctx.fillRect(screenX - 14 * s, GROUND - 26 * s, 28 * s, 8 * s);
      ctx.fillRect(screenX - 10 * s, GROUND - 18 * s, 4 * s, 18 * s); ctx.fillRect(screenX + 6 * s, GROUND - 18 * s, 4 * s, 18 * s);
    } else if (item.kind === 'hayroll') {
      ctx.fillStyle = '#8a5a30'; ctx.fillRect(screenX - 16 * s, GROUND - 44 * s, 32 * s, 44 * s);
      ctx.fillStyle = '#6e4522'; ctx.fillRect(screenX - 16 * s, GROUND - 32 * s, 32 * s, 4 * s);
      ctx.fillRect(screenX - 16 * s, GROUND - 14 * s, 32 * s, 4 * s);
    }
    ctx.restore();
    return;
  }
  if (item.kind === 'tree') {
    ctx.fillStyle = '#6b4423'; ctx.fillRect(screenX - 5 * s, GROUND - 96 * s, 10 * s, 96 * s);
    ctx.fillStyle = stage.id === 'woods' ? '#3f7a2e' : '#c96a1e';
    ellipse(ctx, screenX, GROUND - 118 * s, 42 * s, 36 * s);
    ctx.fillStyle = stage.id === 'woods' ? '#57a03a' : '#e08a2e';
    ellipse(ctx, screenX - 22 * s, GROUND - 96 * s, 26 * s, 20 * s);
    ellipse(ctx, screenX + 24 * s, GROUND - 98 * s, 24 * s, 19 * s);
  } else if (item.kind === 'fencepost') {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(screenX - 4 * s, GROUND - 34 * s, 8 * s, 34 * s);
    ctx.fillRect(screenX - 26 * s, GROUND - 26 * s, 52 * s, 5 * s);
  } else if (item.kind === 'bush') {
    ctx.fillStyle = '#5d8a35';
    ellipse(ctx, screenX, GROUND - 12 * s, 30 * s, 16 * s);
    ellipse(ctx, screenX + 20 * s, GROUND - 9 * s, 20 * s, 12 * s);
  } else if (item.kind === 'pumpkin') {
    ctx.fillStyle = '#e07b1e';
    ellipse(ctx, screenX, GROUND - 12 * s, 20 * s, 15 * s);
    ctx.fillStyle = '#c65f12';
    ctx.fillRect(screenX - 2 * s, GROUND - 30 * s, 4 * s, 8 * s);
    ctx.strokeStyle = '#c65f12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(screenX, GROUND - 12 * s, 12 * s, -1.2, 1.2); ctx.stroke();
  } else if (item.kind === 'hayroll') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.arc(screenX, GROUND - 16 * s, 18 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(screenX, GROUND - 16 * s, 11 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(screenX, GROUND - 16 * s, 5 * s, 0, Math.PI * 2); ctx.stroke();
  } else if (item.kind === 'bird') {
    ctx.strokeStyle = 'rgba(60,30,20,0.8)'; ctx.lineWidth = 2.5;
    const y = 90 + ((item.x * 7) % 60);
    ctx.beginPath(); ctx.arc(screenX - 8, y, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(screenX + 8, y, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  ctx.restore();
}

// Big barn silhouette for the farmyard / barn stages.
export function drawBarn(ctx, screenX) {
  ctx.fillStyle = '#8a2f24';
  ctx.fillRect(screenX, GROUND - 150, 190, 150);
  ctx.fillStyle = '#6e2318';
  ctx.beginPath();
  ctx.moveTo(screenX - 8, GROUND - 150); ctx.lineTo(screenX + 95, GROUND - 205); ctx.lineTo(screenX + 198, GROUND - 150);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(screenX + 72, GROUND - 96, 46, 96);
  ctx.strokeStyle = '#5f3827'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(screenX + 72, GROUND - 96); ctx.lineTo(screenX + 118, GROUND); ctx.moveTo(screenX + 118, GROUND - 96); ctx.lineTo(screenX + 72, GROUND); ctx.stroke();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(screenX + 22, GROUND - 130, 30, 30); ctx.fillRect(screenX + 138, GROUND - 130, 30, 30);
}

// Draw a distant tree line for the woods ending.
export function drawWoods(ctx, scrollX, t) {
  for (let i = 0; i < 14; i++) {
    const x = ((i * 137 - scrollX * 0.6) % (W + 160) + W + 160) % (W + 160) - 80;
    const h = 150 + ((i * 53) % 70);
    ctx.fillStyle = i % 2 ? '#2f6b26' : '#3a7d2e';
    ctx.beginPath();
    ctx.moveTo(x - 34, GROUND); ctx.lineTo(x, GROUND - h); ctx.lineTo(x + 34, GROUND); ctx.closePath(); ctx.fill();
  }
  // sun rays
  ctx.fillStyle = 'rgba(255,248,190,0.20)';
  for (let i = 0; i < 5; i++) {
    const a = 0.5 + i * 0.35 + Math.sin(t * 0.3) * 0.02;
    ctx.save(); ctx.translate(480, 60); ctx.rotate(a);
    ctx.fillRect(0, 0, 500, 14); ctx.restore();
  }
}
