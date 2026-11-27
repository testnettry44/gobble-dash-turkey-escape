// input.js — keyboard + mouse + touch. Exposes a simple action queue.

export function createInput(callbacks) {
  const keys = {};
  const queue = []; // pending actions: 'jump' | 'slideStart' | 'slideEnd' | 'pause' | 'mute' | 'restart' | 'confirm' | 'click'
  let clickPos = null;

  function push(a) { queue.push(a); }

  const keyMap = {
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
    ArrowDown: 'slide', KeyS: 'slide',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute', KeyR: 'restart', Enter: 'confirm',
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    const a = keyMap[e.code];
    if (!a) return;
    e.preventDefault();
    keys[e.code] = true;
    if (a === 'jump') push('jump');
    else if (a === 'slide') push('slideStart');
    else if (a === 'pause') push('pause');
    else if (a === 'mute') push('mute');
    else if (a === 'restart') push('restart');
    else if (a === 'confirm') push('confirm');
    callbacks.onKey && callbacks.onKey(a);
  }
  function onKeyUp(e) {
    keys[e.code] = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') push('slideEnd');
  }
  function onPointer(e, isDown) {
    const rect = callbacks.canvasRect ? callbacks.canvasRect() : null;
    const x = rect ? (e.clientX - rect.left) * (960 / rect.width) : e.clientX;
    const y = rect ? (e.clientY - rect.top) * (540 / rect.height) : e.clientY;
    if (isDown) { clickPos = { x, y }; push('click'); }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  const c = callbacks.canvas;
  if (c) {
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); onPointer(e, true); });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  return {
    drain() { const out = queue.splice(0); return out; },
    takeClick() { const p = clickPos; clickPos = null; return p; },
    slideHeld() { return !!(keys.ArrowDown || keys.KeyS); },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
