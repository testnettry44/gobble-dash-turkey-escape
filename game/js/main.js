// main.js — boot, game loop, state machine, HUD, screens, window.__game.

import { W, H, GROUND, STAGES, stageFor, makeScenery, drawKitchenDecor } from './world.js';
import { drawSky, drawGround, drawProp, drawBarn, drawWoods, rr, ellipse } from './render.js';
import { createTurkey, updateTurkey, drawTurkey, drawBigTurkey, tryJump, TURKEY_X } from './turkey.js';
import { createFarmer, updateFarmer, drawFarmer, stumblePenalty } from './farmer.js';
import { createObstacles, updateObstacles, collide, drawObstacles } from './obstacles.js';
import { createInput } from './input.js';
import { ensureAudio, setMuted, isMuted, sfx, updateAlarm } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const BEST_KEY = 'gobble-dash-best';
const $ = (id) => document.getElementById(id);

const G = {
  screen: 'title', // title | play | pause | caught | escaped
  time: 0, shotMode: false,
  score: 0, bonus: 0, distance: 0, lives: 3, speed: 0,
  stage: STAGES[0], scrollX: 0,
  turkey: createTurkey(),
  farmer: createFarmer(),
  obstacles: createObstacles(),
  scenery: makeScenery(20261127),
  best: Number(localStorage.getItem(BEST_KEY) || 0),
  stumbleTimer: 0, shake: 0, stumbleFlash: 0,
  floaters: [], // {x,y,text,color,t}
  muted: false,
  buttons: [], // clickable rects for the current screen {x,y,w,h,action,label}
};

function resetRun() {
  G.score = 0; G.bonus = 0; G.distance = 0; G.lives = 3;
  G.speed = 260; G.scrollX = 0;
  G.turkey = createTurkey();
  G.farmer = createFarmer();
  G.obstacles = createObstacles();
  G.stage = STAGES[0];
  G.stumbleTimer = 0; G.shake = 0; G.floaters = [];
  G.screen = 'play';
}

function addFloater(x, y, text, color) {
  G.floaters.push({ x, y, text, color, t: 0 });
}

function endRun(escaped) {
  G.screen = escaped ? 'escaped' : 'caught';
  if (G.score > G.best) {
    G.best = G.score;
    localStorage.setItem(BEST_KEY, String(G.best));
  }
  if (escaped) sfx.escape(); else sfx.caught();
}

function speedFor(distance) {
  // 260 -> ~520 px/s by 1200 m; smooth ramp
  return 260 + Math.min(260, distance * 0.22);
}

// ---------- input ----------
const input = createInput({
  canvas,
  canvasRect: () => canvas.getBoundingClientRect(),
  onKey: () => ensureAudio(),
});

function handleActions() {
  for (const a of input.drain()) {
    if (a === 'mute') { G.muted = !G.muted; setMuted(G.muted); continue; }
    if (a === 'restart' && (G.screen === 'caught' || G.screen === 'escaped')) { resetRun(); continue; }
    if (a === 'pause' && (G.screen === 'play' || G.screen === 'pause')) {
      G.screen = G.screen === 'play' ? 'pause' : 'play';
      sfx.click();
      continue;
    }
    if (a === 'confirm' || a === 'jump') {
      if (G.screen === 'title') { ensureAudio(); sfx.gobble(); resetRun(); continue; }
      if (G.screen === 'caught' || G.screen === 'escaped') { resetRun(); continue; }
      if (G.screen === 'play' && a === 'jump') {
        const r = tryJump(G.turkey);
        if (r === 'jump') sfx.jump();
        else if (r === 'double') sfx.doubleJump();
      }
      continue;
    }
    if (a === 'click') {
      const p = input.takeClick();
      if (!p) continue;
      // buttons first
      for (const b of G.buttons) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          sfx.click();
          if (b.action === 'start') { ensureAudio(); sfx.gobble(); resetRun(); }
          else if (b.action === 'resume') { G.screen = 'play'; }
          else if (b.action === 'restart') resetRun();
          else if (b.action === 'mute') { G.muted = !G.muted; setMuted(G.muted); }
          return;
        }
      }
      if (G.screen === 'title') { ensureAudio(); sfx.gobble(); resetRun(); }
      else if (G.screen === 'play') {
        const r = tryJump(G.turkey);
        if (r === 'jump') sfx.jump();
        else if (r === 'double') sfx.doubleJump();
      }
    }
  }
  // slide while held
  if (G.screen === 'play') {
    const held = input.slideHeld();
    if (held && G.turkey.y >= GROUND - 0.5) G.turkey.sliding = true;
  }
}

// ---------- update ----------
function update(dt) {
  G.time += dt;
  if (G.screen !== 'play') return;
  G.speed = speedFor(G.distance);
  if (G.stumbleTimer > 0) {
    G.stumbleTimer -= dt;
    G.speed *= 0.55; // stumble slows the turkey hard for a moment
  }
  G.distance += (G.speed * dt) / 30;
  G.scrollX += G.speed * dt;
  G.score = Math.floor(G.distance) + G.bonus;
  G.stage = stageFor(G.distance);

  updateTurkey(G.turkey, dt, G.speed, input.slideHeld());
  const caught = updateFarmer(G.farmer, dt, G.speed, G.turkey.hidden, G.stumbleTimer > 0);
  updateObstacles(G.obstacles, dt, G.speed, G.distance, G.stage, G.turkey);
  updateAlarm(G.farmer.gap < 90);

  const ev = collide(G.obstacles, G.turkey, G);
  if (ev.stumble) {
    stumblePenalty(G.farmer, 80);
    G.stumbleTimer = 0.7; G.shake = 8; G.stumbleFlash = 0.35;
    sfx.stumble();
    addFloater(G.turkey.x, G.turkey.y - 90, 'STUMBLE!', '#ff5a3c');
  }
  if (ev.hurt) {
    G.lives -= 1;
    G.turkey.invuln = 1.6;
    stumblePenalty(G.farmer, 45);
    G.shake = 10; G.stumbleFlash = 0.4;
    sfx.hurt();
    addFloater(G.turkey.x, G.turkey.y - 90, '-1 ❤', '#d9382b');
    if (G.lives <= 0) { endRun(false); return; }
  }
  if (ev.pickup) {
    if (ev.pickup === 'corn') { G.bonus += 10; addFloater(G.turkey.x, G.turkey.y - 90, '+10', '#f2b01e'); sfx.pickup(); }
    if (ev.pickup === 'feather') { G.bonus += 50; addFloater(G.turkey.x, G.turkey.y - 90, '+50 ★', '#ffd23c'); sfx.feather(); }
    if (ev.pickup === 'pie') { G.lives = Math.min(5, G.lives + 1); addFloater(G.turkey.x, G.turkey.y - 90, '+1 ❤ PIE!', '#ff8ab0'); sfx.pie(); }
  }
  if (ev.hidden && !G.turkey.hidden) {
    G.turkey.hidden = true; G.turkey.hiddenTimer = 1.6;
    sfx.hide();
    addFloater(G.turkey.x, G.turkey.y - 110, 'HIDDEN!', '#7fae4a');
  }

  for (const f of G.floaters) { f.t += dt; f.y -= 34 * dt; }
  G.floaters = G.floaters.filter((f) => f.t < 1.1);
  G.shake = Math.max(0, G.shake - dt * 30);
  G.stumbleFlash = Math.max(0, G.stumbleFlash - dt);

  if (caught) { endRun(false); return; }
  if (G.distance >= 1200) { endRun(true); return; }
  if (G.distance > 60 && Math.floor(G.distance) % 200 === 0 && G.turkey.y >= GROUND - 0.5) {
    // milestone gobble every 200 m (cheap check, fires once per crossing via floaters guard)
    if (!G._lastMilestone || G._lastMilestone !== Math.floor(G.distance)) {
      G._lastMilestone = Math.floor(G.distance);
      sfx.gobble();
    }
  }
}

// ---------- render ----------
function drawButton(x, y, w, h, label, action, primary) {
  G.buttons.push({ x, y, w, h, action, label });
  ctx.fillStyle = primary ? '#d9382b' : 'rgba(30,20,14,0.75)';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
}

function render() {
  G.buttons = [];
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  const stage = G.stage;
  drawSky(ctx, stage, G.time);
  // far scenery (parallax 0.35)
  for (const item of G.scenery) {
    if (item.layer !== 0) continue;
    const sx = ((item.x - G.scrollX * 0.35) % 4200 + 4200) % 4200 - 200;
    drawProp(ctx, item, sx, stage);
  }
  // barn silhouette in farmyard/barn stages
  if (stage.id === 'farmyard' || stage.id === 'barn') {
    const bx = ((900 - G.scrollX * 0.5) % 2400 + 2400) % 2400 - 300;
    drawBarn(ctx, bx);
  }
  if (stage.id === 'kitchen') drawKitchenDecor(ctx, G.time, stage);
  if (stage.id === 'woods') drawWoods(ctx, G.scrollX, G.time);
  drawGround(ctx, stage, G.scrollX);
  // near scenery (parallax 0.8)
  for (const item of G.scenery) {
    if (item.layer !== 1) continue;
    const sx = ((item.x - G.scrollX * 0.8) % 4200 + 4200) % 4200 - 200;
    drawProp(ctx, item, sx, stage);
  }
  drawObstacles(ctx, G.obstacles, G.time);
  drawFarmer(ctx, G.farmer, TURKEY_X, G.time, G.screen);
  drawTurkey(ctx, G.turkey, G.time);
  // floaters
  ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  if (stage.fog) { ctx.fillStyle = stage.fog; ctx.fillRect(0, 0, W, H); }
  if (G.stumbleFlash > 0) {
    ctx.fillStyle = `rgba(217,56,43,${G.stumbleFlash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  // farmer-danger vignette
  if (G.screen === 'play' && G.farmer.gap < 90) {
    const a = (90 - G.farmer.gap) / 90 * 0.35;
    const g = ctx.createLinearGradient(0, 0, 220, 0);
    g.addColorStop(0, `rgba(217,56,43,${a})`); g.addColorStop(1, 'rgba(217,56,43,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 220, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('⚠ HE\'S RIGHT BEHIND YOU!', 14, 84);
  }
  ctx.restore();

  if (G.screen === 'title') drawTitle();
  else if (G.screen === 'pause') drawPause();
  else if (G.screen === 'caught') drawCaught();
  else if (G.screen === 'escaped') drawEscaped();
  updateHUD();
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(28,16,10,0.72)';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,0.7)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
}

function drawTitle() {
  ctx.fillStyle = 'rgba(20,10,6,0.35)'; ctx.fillRect(0, 0, W, H);
  drawBigTurkey(ctx, 480, 265, 0.75, G.time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('GOBBLE DASH', 480, 76);
  ctx.font = 'italic bold 23px Georgia, serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText("Turkey's Great Escape", 480, 108);
  panel(300, 330, 360, 118);
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 21px sans-serif';
  ctx.fillText('Press SPACE to run', 480, 362);
  ctx.font = '15px sans-serif'; ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Jump: SPACE / ↑ / W / click  •  Slide & hide: ↓ / S', 480, 390);
  ctx.fillText('Double jump in the air  •  P pause  •  M mute', 480, 412);
  ctx.fillText('Outrun the farmer. Reach the woods at 1200 m!', 480, 434);
  if (G.best > 0) {
    ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`Best score: ${G.best}`, 480, 468);
  }
  drawButton(380, 482, 200, 46, '▶  START RUN', 'start', true);
}

function drawPause() {
  ctx.fillStyle = 'rgba(20,10,6,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(330, 190, 300, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Paused', 480, 240);
  ctx.fillStyle = '#ffe9b0'; ctx.font = '16px sans-serif';
  ctx.fillText('Press P to keep running', 480, 272);
  ctx.fillText(`Score ${G.score}  •  ${Math.floor(G.distance)} m`, 480, 298);
  drawButton(380, 356, 200, 44, '▶  RESUME', 'resume', true);
}

function drawCaught() {
  ctx.fillStyle = 'rgba(40,8,6,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(230, 110, 500, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a'; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('CAUGHT!', 480, 168);
  ctx.fillStyle = '#fff3d6'; ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('The farmer got you… dinner is served.', 480, 202);
  drawBigTurkey(ctx, 480, 282, 0.5, G.time);
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Score: ${G.score}    Best: ${G.best}`, 480, 348);
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`You ran ${Math.floor(G.distance)} m of 1200 m — the woods were so close!`, 480, 374);
  drawButton(330, 428, 130, 44, 'RUN AGAIN', 'restart', true);
  drawButton(480, 428, 130, 44, 'MUTE: ' + (G.muted ? 'ON' : 'OFF'), 'mute', false);
}

function drawEscaped() {
  ctx.fillStyle = 'rgba(10,40,10,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(230, 100, 500, 320);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b8f58a'; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('ESCAPED!', 480, 158);
  ctx.fillStyle = '#fff3d6'; ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Safe in the woods — no Thanksgiving dinner today!', 480, 192);
  drawBigTurkey(ctx, 480, 282, 0.5, G.time);
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Score: ${G.score}    Best: ${G.best}`, 480, 348);
  ctx.font = '16px sans-serif'; ctx.fillStyle = '#ffe9b0';
  ctx.fillText('You outran the farmer all 1200 m. Gobble gobble!', 480, 374);
  drawButton(330, 428, 130, 44, 'RUN AGAIN', 'restart', true);
  drawButton(480, 428, 130, 44, 'MUTE: ' + (G.muted ? 'ON' : 'OFF'), 'mute', false);
}

// ---------- HUD ----------
let lastHud = '';
function updateHUD() {
  const hud = $('hud');
  if (!hud) return;
  const gapPct = Math.max(0, Math.min(100, Math.round((G.farmer.gap / G.farmer.maxGap) * 100)));
  const hearts = '❤'.repeat(Math.max(0, G.lives)) + '🖤'.repeat(Math.max(0, 5 - G.lives));
  const key = [G.score, Math.floor(G.distance), G.lives, G.stage.name, gapPct, Math.round(G.speed), G.screen, G.muted].join('|');
  if (key === lastHud) return;
  lastHud = key;
  $('hud-score').textContent = `Score ${G.score}`;
  $('hud-dist').textContent = `${Math.floor(G.distance)} m`;
  $('hud-lives').textContent = hearts;
  $('hud-stage').textContent = G.stage.name;
  $('hud-speed').textContent = `${Math.round(G.speed * 0.06)} km/h`;
  $('hud-gapfill').style.width = `${gapPct}%`;
  $('hud-gapfill').style.background = gapPct > 50 ? '#57a03a' : gapPct > 25 ? '#f2b01e' : '#d9382b';
  $('hud-gaplabel').textContent = gapPct > 50 ? 'Farmer: far behind' : gapPct > 25 ? 'Farmer: closing in…' : 'Farmer: ON YOUR TAIL!';
  hud.style.display = G.screen === 'play' || G.screen === 'pause' ? 'flex' : 'none';
  $('hud-mute').textContent = G.muted ? '🔇' : '🔊';
}

// ---------- test hooks ----------
window.__game = {
  get screen() { return G.screen; },
  get score() { return G.score; },
  get distance() { return Math.floor(G.distance); },
  get lives() { return G.lives; },
  get farmerGap() { return Math.round(G.farmer.gap); },
  get speed() { return Math.round(G.speed); },
  get stage() { return G.stage.name; },
  get turkeyY() { return Math.round(G.turkey.y); },
  get state() { return G.screen; },
  get best() { return G.best; },
  start() { ensureAudio(); resetRun(); },
  debugState() {
    return {
      screen: G.screen, score: G.score, distance: Math.floor(G.distance),
      lives: G.lives, farmerGap: Math.round(G.farmer.gap), speed: Math.round(G.speed),
      stage: G.stage.name, turkeyY: Math.round(G.turkey.y),
      obstacles: G.obstacles.list.length, muted: G.muted, best: G.best,
      next: G.obstacles.list.filter((o) => o.x > 120).sort((a, b) => a.x - b.x).slice(0, 4)
        .map((o) => ({ kind: o.kind, x: Math.round(o.x), y: Math.round(o.y) })),
    };
  },
};

// ---------- boot ----------
const muteBtn = document.getElementById('hud-mute');
if (muteBtn) muteBtn.addEventListener('click', () => {
  ensureAudio();
  G.muted = !G.muted; setMuted(G.muted);
  updateHUD();
});

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 1);
  applyShot(G, shot, seed);
  render(); // frozen deterministic frame
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    handleActions();
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
