# Gobble Dash: Turkey's Great Escape

[![make.fun](https://make.fun/badge.svg)](https://make.fun/c/turkey-run-game-01)
[![Gobble Dash](https://img.shields.io/badge/Gobble%20Dash-Turkey's%20Great%20Escape-orange)](https://make.fun/c/turkey-run-game-01)

A turkey escapes becoming Thanksgiving dinner. Outrun the farmer through the
farmyard, the barn and the kitchen — jumping fences and hay bales, sliding
under trouble, hiding in haystacks, dodging falling carving knives and flaming
ovens — and reach the woods at 1200 m.

## How to play

- **Run:** the turkey runs automatically; speed ramps up with distance.
- **Jump:** `Space` / `↑` / `W` / click or tap — jump again in the air for a double jump.
- **Slide & hide:** `↓` / `S` — slide under trouble; slide into a haystack to hide
  while the farmer searches and loses ground.
- **Pause:** `P` — **Mute:** `M` — **Restart** on end screens: `R` or the button.
- **The farmer:** every stumble (fence, hay bale, puddle) lets him close in.
  If he reaches you, you're **CAUGHT**.
- **Lives:** 3 hearts. A falling carving knife or an oven flame costs 1 life
  (plus knockback and brief invulnerability). Lose them all and you're caught.
- **Pickups:** corn +10, golden feather +50, pumpkin-pie slice +1 life (rare).
- **Stages:** Farmyard 0–400 m → Barn 400–800 m → Kitchen 800–1200 m (ovens,
  more knives) → the woods at 1200 m: **ESCAPED!**

Best score is saved in your browser (localStorage).

## How to run

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no external assets — all art is drawn in
code and all sounds are synthesized with WebAudio.

Deterministic screenshot scenes (for testing): `?shot=title|farm|kitchen|caught|escaped&seed=1`.

## Files

- `game/index.html` — canvas + HUD overlay, loads the ES modules
- `game/js/main.js` — boot, game loop, state machine
- `game/js/turkey.js` — player physics + turkey art
- `game/js/farmer.js` — farmer chase AI
- `game/js/obstacles.js` — obstacles, pickups, spawning, collision
- `game/js/world.js` — stages, scenery, seeded RNG
- `game/js/render.js` — canvas art helpers + scenery
- `game/js/audio.js` — WebAudio synth sounds
- `game/js/input.js` — keyboard + mouse + touch
- `game/js/shots.js` — deterministic screenshot scenes
