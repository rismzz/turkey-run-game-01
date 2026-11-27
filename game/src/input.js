// Gobble Dash — Turkey Escape: keyboard + mouse input. One clear job:
// turn key presses, clicks and taps into the held-key state the world
// steps on, plus edge-triggered actions (start, pause, mute, restart).
export function createInput(canvas) {
  const keys = { left: false, right: false, up: false, down: false, dash: false };
  const actions = { start: false, pause: false, mute: false, jumpTap: false };

  function keyDown(e) {
    if (e.repeat) return;
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': keys.left = true; e.preventDefault(); break;
      case 'ArrowRight': case 'KeyD': keys.right = true; e.preventDefault(); break;
      case 'ArrowUp': case 'KeyW': case 'Space': keys.up = true; actions.jumpTap = true; e.preventDefault(); break;
      case 'ArrowDown': case 'KeyS': keys.down = true; e.preventDefault(); break;
      case 'ShiftLeft': case 'ShiftRight': keys.dash = true; break;
      case 'Enter': actions.start = true; break;
      case 'KeyP': actions.pause = true; break;
      case 'KeyM': actions.mute = true; break;
    }
  }
  function keyUp(e) {
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': keys.left = false; break;
      case 'ArrowRight': case 'KeyD': keys.right = false; break;
      case 'ArrowUp': case 'KeyW': case 'Space': keys.up = false; break;
      case 'ArrowDown': case 'KeyS': keys.down = false; break;
      case 'ShiftLeft': case 'ShiftRight': keys.dash = false; break;
    }
  }
  function pointer(e) {
    // Click / tap: jump while playing, start / restart on the menus.
    actions.jumpTap = true;
    actions.start = true;
    e.preventDefault();
  }
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointer);

  return {
    keys,
    /** Take and clear the one-shot actions since the last frame. */
    takeActions() {
      const a = { ...actions };
      actions.start = false;
      actions.pause = false;
      actions.mute = false;
      actions.jumpTap = false;
      return a;
    },
  };
}
