// world.js — stages, scenery data, parallax, seeded RNG.
// Seeded RNG (mulberry32) so screenshot scenes are deterministic.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const W = 960;
export const H = 540;
export const GROUND = 452; // y of the ground line

export const STAGES = [
  {
    id: 'farmyard', name: 'Farmyard', from: 0, to: 400,
    skyTop: '#f7b733', skyMid: '#fc9a4e', skyBot: '#f27d3d',
    ground: '#c98a3d', groundDark: '#a96f2c', grass: '#7fae4a',
    sun: '#fff3b0', obstacleMix: ['fence', 'haybale', 'puddle', 'haystack'],
    knifeRate: 0.25, oven: false, fog: null,
  },
  {
    id: 'barn', name: 'Barn', from: 400, to: 800,
    skyTop: '#5a3a28', skyMid: '#7a4e30', skyBot: '#96683c',
    ground: '#8a5a30', groundDark: '#6e4522', grass: '#c9a86a',
    sun: '#ffe9a8', obstacleMix: ['haybale', 'fence', 'puddle', 'haystack'],
    knifeRate: 0.45, oven: false, fog: 'rgba(120,80,40,0.18)',
  },
  {
    id: 'kitchen', name: 'Kitchen', from: 800, to: 1200,
    skyTop: '#3d2b3f', skyMid: '#6b3a44', skyBot: '#a8543f',
    ground: '#7d4a35', groundDark: '#5f3827', grass: '#d8c9a3',
    sun: '#ffd98a', obstacleMix: ['oven', 'haybale', 'fence', 'puddle'],
    knifeRate: 0.6, oven: true, fog: 'rgba(60,30,30,0.22)',
  },
  {
    id: 'woods', name: 'The Woods', from: 1200, to: 99999,
    skyTop: '#7ec850', skyMid: '#a8d97a', skyBot: '#e8f5b0',
    ground: '#6a8f3e', groundDark: '#52702e', grass: '#4e7d33',
    sun: '#fff8c0', obstacleMix: [], knifeRate: 0, oven: false, fog: null,
  },
];

export function stageFor(distance) {
  for (const s of STAGES) if (distance >= s.from && distance < s.to) return s;
  return STAGES[STAGES.length - 1];
}

// Scenery strip: deterministic props generated from a seed, scrolled by distance.
export function makeScenery(seed) {
  const rng = mulberry32(seed);
  const items = [];
  // Pre-generate 240 props across a long strip; x in world px (1m = 30px).
  for (let i = 0; i < 240; i++) {
    const x = 200 + i * 170 + rng() * 120;
    const kind = rng();
    items.push({
      x,
      kind: kind < 0.28 ? 'tree' : kind < 0.5 ? 'fencepost' : kind < 0.66 ? 'bush' : kind < 0.8 ? 'pumpkin' : kind < 0.92 ? 'hayroll' : 'bird',
      s: 0.7 + rng() * 0.7,
      layer: rng() < 0.5 ? 0 : 1, // 0 = far (slow parallax), 1 = near
    });
  }
  return items;
}

// Kitchen props (hanging pots, shelves) — drawn as fixed-position decor.
export function drawKitchenDecor(ctx, t, stage) {
  // tiled wall band
  ctx.fillStyle = 'rgba(255,235,200,0.10)';
  for (let x = -((t * 40) % 64); x < W; x += 64) {
    ctx.fillRect(x, 60, 60, 2);
  }
  // hanging pots, swaying gently
  for (let i = 0; i < 4; i++) {
    const x = 90 + i * 230 + Math.sin(t * 0.8 + i * 1.7) * 6;
    ctx.strokeStyle = '#2c1e1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 34); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#4a4a52' : '#7a5a3a';
    ctx.beginPath(); ctx.arc(x, 52, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(x, 52, 14, 0, Math.PI); ctx.fill();
  }
  // shelf with jars
  ctx.fillStyle = '#5f3827'; ctx.fillRect(620, 96, 260, 10);
  const jarCols = ['#e8a13c', '#c95f3c', '#7fae4a', '#d8c9a3'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = jarCols[i];
    ctx.fillRect(636 + i * 58, 66, 34, 30);
    ctx.fillStyle = '#3a2418'; ctx.fillRect(636 + i * 58, 60, 34, 8);
  }
}
