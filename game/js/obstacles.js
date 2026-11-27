// obstacles.js — obstacle + pickup types, spawning, collision.

import { GROUND, W, mulberry32 } from './world.js';
import { rr, ellipse } from './render.js';

// kind: fence | haybale | puddle | haystack | oven | knife (falling) | corn | feather | pie
export function createObstacles() {
  return { list: [], spawnX: 1100, nextSpawnIn: 500, rng: mulberry32(20261127) };
}

function pickSpawn(stage, rng) {
  const mix = stage.obstacleMix;
  if (!mix.length) return null;
  const r = rng();
  if (r < 0.72) return mix[Math.floor(rng() * mix.length)];
  if (r < 0.86) return 'corn';
  if (r < 0.94) return 'feather';
  return 'pie';
}

export function updateObstacles(obs, dt, speed, distance, stage, turkey) {
  const move = speed * dt;
  for (const o of obs.list) {
    o.x -= move;
    if (o.kind === 'knife') {
      o.fallV += 3400 * dt;
      o.y += o.fallV * dt;
      if (o.y > GROUND - 6) { o.y = GROUND - 6; o.fallV = 0; o.stuck = true; o.stuckTimer = (o.stuckTimer ?? 2.2); }
      if (o.stuck) o.stuckTimer -= dt;
    }
    if (o.kind === 'corn' || o.kind === 'feather' || o.kind === 'pie') o.bob += dt * 4;
  }
  obs.list = obs.list.filter((o) => o.x > -160 && !(o.kind === 'knife' && o.stuck && o.stuckTimer <= 0));

  // spawn ahead
  obs.nextSpawnIn -= move;
  if (obs.nextSpawnIn <= 0) {
    const gap = 380 + obs.rng() * 320 - Math.min(120, distance * 0.05);
    obs.nextSpawnIn = Math.max(300, gap);
    const kind = pickSpawn(stage, obs.rng);
    if (kind) spawnOne(obs, kind, W + 80, stage, distance);
    // falling knives: extra spawns in barn/kitchen, telegraphed above the turkey's path.
    // They spawn far ahead and fall fast, so they LAND and stick before the turkey
    // arrives — a fair, jumpable blade, never a blind hit from the sky.
    if (obs.rng() < stage.knifeRate * 0.5) {
      const kx = W + 300 + obs.rng() * 200;
      obs.list.push({ kind: 'knife', x: kx, y: -40, fallV: 0, stuck: false, stuckTimer: 0, w: 26, h: 58, warn: 1 });
    }
  }
}

function spawnOne(obs, kind, x, stage, distance) {
  const base = { kind, x, y: GROUND, bob: 0 };
  if (kind === 'fence') Object.assign(base, { w: 54, h: 52 });
  else if (kind === 'haybale') Object.assign(base, { w: 62, h: 46 });
  else if (kind === 'puddle') Object.assign(base, { w: 96, h: 14 });
  else if (kind === 'haystack') Object.assign(base, { w: 84, h: 92 });
  else if (kind === 'oven') Object.assign(base, { w: 110, h: 96, flame: 0 });
  else if (kind === 'corn') Object.assign(base, { w: 30, h: 30, y: GROUND - 60 - (obs.rng() < 0.4 ? 70 : 0) });
  else if (kind === 'feather') Object.assign(base, { w: 30, h: 40, y: GROUND - 130 });
  else if (kind === 'pie') Object.assign(base, { w: 34, h: 26, y: GROUND - 70 });
  obs.list.push(base);
}

// Returns events for this frame: { stumble, hurt, pickup, hidden }
// turkey: player object; hit(x,y,w,h) helpers use turkey hitbox.
export function collide(obs, turkey, G) {
  const events = { stumble: false, hurt: false, pickup: null, hidden: false };
  const tb = turkeyHitboxLocal(turkey);
  for (const o of obs.list) {
    const ob = boxOf(o);
    if (!overlap(tb, ob)) continue;
    if (o.kind === 'corn' || o.kind === 'feather' || o.kind === 'pie') {
      events.pickup = o.kind; o.x = -9999; continue;
    }
    if (o.kind === 'haystack') {
      if (turkey.sliding) { events.hidden = true; continue; }
      // running into the haystack without sliding: stumble once
      if (!o.hit) { o.hit = true; events.stumble = true; }
      continue;
    }
    if (o.kind === 'puddle') {
      if (!turkey.sliding && turkey.y >= GROUND - 0.5 && !o.hit) { o.hit = true; events.stumble = true; }
      continue;
    }
    if (o.kind === 'knife') {
      if (turkey.invuln <= 0 && !o.hit) { o.hit = true; events.hurt = true; o.x = -9999; }
      continue;
    }
    if (o.kind === 'oven') {
      if (turkey.invuln <= 0 && !o.hit) { o.hit = true; events.hurt = true; }
      continue;
    }
    // fence / haybale: jumpable; stumble on contact
    if (!o.hit) { o.hit = true; events.stumble = true; }
  }
  return events;
}

export function turkeyHitboxLocal(t) {
  if (t.sliding) return { x: t.x - 26, y: t.y - 30, w: 58, h: 30 };
  return { x: t.x - 20, y: t.y - 62, w: 44, h: 62 };
}

function boxOf(o) {
  if (o.kind === 'fence') return { x: o.x - 27, y: o.y - 52, w: 54, h: 52 };
  if (o.kind === 'haybale') return { x: o.x - 31, y: o.y - 46, w: 62, h: 46 };
  if (o.kind === 'puddle') return { x: o.x - 48, y: o.y - 14, w: 96, h: 14 };
  if (o.kind === 'haystack') return { x: o.x - 42, y: o.y - 92, w: 84, h: 92 };
  if (o.kind === 'oven') return { x: o.x - 55, y: o.y - 96, w: 110, h: 96 };
  if (o.kind === 'knife') return { x: o.x - 13, y: o.y - 50, w: 26, h: 58 };
  return { x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function drawObstacles(ctx, obs, time) {
  for (const o of obs.list) {
    ctx.save();
    if (o.kind === 'fence') {
      ctx.fillStyle = '#7a4a22';
      ctx.fillRect(o.x - 27, o.y - 52, 8, 52); ctx.fillRect(o.x + 19, o.y - 52, 8, 52);
      ctx.fillRect(o.x - 30, o.y - 46, 60, 7); ctx.fillRect(o.x - 30, o.y - 26, 60, 7);
      ctx.fillStyle = '#9a6232';
      ctx.beginPath(); ctx.moveTo(o.x - 27, o.y - 52); ctx.lineTo(o.x - 23, o.y - 60); ctx.lineTo(o.x - 19, o.y - 52); ctx.fill();
      ctx.beginPath(); ctx.moveTo(o.x + 19, o.y - 52); ctx.lineTo(o.x + 23, o.y - 60); ctx.lineTo(o.x + 27, o.y - 52); ctx.fill();
    } else if (o.kind === 'haybale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.arc(o.x, o.y - 23, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(o.x, o.y - 23, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(o.x, o.y - 23, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e8bc5a';
      ctx.fillRect(o.x - 24, o.y - 8, 48, 8);
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = '#5a8fc9';
      ellipse(ctx, o.x, o.y - 5, 48, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, o.x - 14, o.y - 7, 16, 3);
    } else if (o.kind === 'haystack') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.moveTo(o.x - 42, o.y); ctx.quadraticCurveTo(o.x - 40, o.y - 92, o.x, o.y - 96); ctx.quadraticCurveTo(o.x + 40, o.y - 92, o.x + 42, o.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b8862e'; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(o.x + i * 14, o.y - 10); ctx.lineTo(o.x + i * 18, o.y - 80); ctx.stroke();
      }
      // hint label
      ctx.fillStyle = 'rgba(255,248,220,0.95)'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE!  ↓', o.x, o.y - 104);
    } else if (o.kind === 'oven') {
      // oven body
      ctx.fillStyle = '#3a3a42'; rr(ctx, o.x - 55, o.y - 96, 110, 96, 8); ctx.fill();
      ctx.fillStyle = '#22222a'; rr(ctx, o.x - 44, o.y - 78, 88, 52, 4); ctx.fill();
      // glowing interior + flame
      const fl = 0.7 + Math.sin(time * 9 + o.x) * 0.3;
      ctx.fillStyle = `rgba(255,${Math.floor(120 + 80 * fl)},30,${0.75 + 0.25 * fl})`;
      ctx.beginPath(); ctx.ellipse(o.x, o.y - 52, 30, 18 + 6 * fl, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a1e';
      ctx.beginPath();
      ctx.moveTo(o.x - 16, o.y - 96);
      ctx.quadraticCurveTo(o.x - 22, o.y - 128 - 10 * fl, o.x, o.y - 118 - 14 * fl);
      ctx.quadraticCurveTo(o.x + 22, o.y - 128 - 10 * fl, o.x + 16, o.y - 96);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.moveTo(o.x - 8, o.y - 96);
      ctx.quadraticCurveTo(o.x - 10, o.y - 118 - 8 * fl, o.x, o.y - 112 - 10 * fl);
      ctx.quadraticCurveTo(o.x + 10, o.y - 118 - 8 * fl, o.x + 8, o.y - 96);
      ctx.closePath(); ctx.fill();
      // knobs
      ctx.fillStyle = '#c9c9d1';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(o.x - 30 + i * 30, o.y - 88, 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ff5a3c'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HOT!', o.x, o.y - 138);
    } else if (o.kind === 'knife') {
      // telegraph: red shadow + warning when high
      if (o.y < GROUND - 120) {
        ctx.fillStyle = 'rgba(217,56,43,0.35)';
        ellipse(ctx, o.x, GROUND + 4, 22, 6);
        ctx.fillStyle = '#d9382b'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('!', o.x, o.y + 90);
      }
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(0.15);
      ctx.fillStyle = '#c9c9d1';
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(10, -6); ctx.lineTo(6, 22); ctx.lineTo(-6, 22); ctx.lineTo(-10, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-7, 22, 14, 12);
      ctx.restore();
    } else if (o.kind === 'corn') {
      const y = o.y + Math.sin(o.bob) * 5;
      ctx.fillStyle = '#f2b01e';
      ctx.beginPath(); ctx.ellipse(o.x, y, 11, 15, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe27a';
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(o.x + i * 6, y - 6, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(o.x + i * 6, y + 2, 2.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#57a03a';
      ctx.beginPath(); ctx.moveTo(o.x - 8, y + 12); ctx.lineTo(o.x, y + 24); ctx.lineTo(o.x + 8, y + 12); ctx.closePath(); ctx.fill();
    } else if (o.kind === 'feather') {
      const y = o.y + Math.sin(o.bob) * 6;
      ctx.save(); ctx.translate(o.x, y); ctx.rotate(Math.sin(o.bob * 0.7) * 0.3);
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(0, -6, 4, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9961a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 20); ctx.stroke();
      ctx.restore();
    } else if (o.kind === 'pie') {
      const y = o.y + Math.sin(o.bob) * 4;
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath(); ctx.moveTo(o.x - 17, y + 8); ctx.lineTo(o.x + 17, y + 8); ctx.lineTo(o.x + 12, y - 12); ctx.lineTo(o.x - 12, y - 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8a13c'; ctx.fillRect(o.x - 12, y - 12, 24, 5);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x, y - 14, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9382b'; ctx.beginPath(); ctx.arc(o.x, y - 16, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
