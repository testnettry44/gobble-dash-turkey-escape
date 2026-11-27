// shots.js — deterministic screenshot scenes via ?shot=...&seed=N.
// Each scene builds a complete, readable frame of the real game and freezes it.

import { mulberry32, stageFor } from './world.js';

// Populate a plausible mid-run obstacle field from a seed.
function fieldFor(G, seed, stageId, count) {
  const rng = mulberry32(seed * 7919 + 13);
  const kinds = stageId === 'kitchen'
    ? ['oven', 'fence', 'haybale', 'puddle', 'corn', 'feather']
    : ['fence', 'haybale', 'puddle', 'haystack', 'corn', 'feather'];
  G.obstacles.list = [];
  let x = 430;
  for (let i = 0; i < count; i++) {
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const o = { kind, x, y: 452, bob: rng() * 6, fallV: 0, stuck: false, stuckTimer: 0, w: 40, h: 40 };
    if (kind === 'corn') o.y = 452 - 60 - (rng() < 0.4 ? 70 : 0);
    if (kind === 'feather') o.y = 452 - 130;
    if (kind === 'knife') { o.y = 120; }
    G.obstacles.list.push(o);
    x += 150 + rng() * 160;
  }
  return rng;
}

export function applyShot(G, name, seed) {
  G.shotMode = true;
  G.time = 1.234; // frozen clock: identical frame every load
  const rng = mulberry32(seed);
  if (name === 'title') {
    G.screen = 'title';
    G.best = Math.max(G.best, 1250);
    G.score = 0; G.distance = 0; G.lives = 3;
    G.farmer.gap = 300;
    G.obstacles.list = [];
    return;
  }
  if (name === 'farm') {
    G.screen = 'play';
    G.distance = 214; G.score = 640; G.lives = 3; G.speed = 330;
    G.stage = stageFor(214);
    G.turkey.y = 452; G.turkey.vy = 0; G.turkey.runPhase = 2.1;
    G.farmer.gap = 80; // farmer well inside the frame, right on the turkey's tail
    fieldFor(G, seed, 'farmyard', 5);
    return;
  }
  if (name === 'kitchen') {
    G.screen = 'play';
    G.distance = 940; G.score = 2310; G.lives = 2; G.speed = 470;
    G.stage = stageFor(940);
    G.turkey.y = 452 - 130; G.turkey.vy = -200; G.turkey.jumps = 1; G.turkey.runPhase = 4.4;
    // high leap: the turkey's tail clears the farmer's "COME BACK!" bubble
    G.farmer.gap = 62; // farmer right on the turkey's tail
    fieldFor(G, seed, 'kitchen', 5);
    // a knife mid-fall, telegraphed
    G.obstacles.list.push({ kind: 'knife', x: 560, y: 150, fallV: 300, stuck: false, stuckTimer: 0, w: 26, h: 58 });
    G.obstacles.list.push({ kind: 'oven', x: 700, y: 452, bob: 0, w: 110, h: 96 });
    return;
  }
  if (name === 'caught') {
    G.screen = 'caught';
    G.distance = 512; G.score = 1480; G.lives = 0; G.speed = 0;
    G.stage = stageFor(512);
    G.turkey.y = 452; G.farmer.gap = 8;
    G.obstacles.list = [];
    return;
  }
  if (name === 'escaped') {
    G.screen = 'escaped';
    G.distance = 1200; G.score = 3420; G.lives = 2; G.speed = 0;
    G.stage = stageFor(1200);
    G.turkey.y = 452; G.turkey.runPhase = 1.2;
    G.farmer.gap = 340;
    G.obstacles.list = [];
    return;
  }
  // unknown shot name: fall back to title
  G.screen = 'title';
  void rng;
}
