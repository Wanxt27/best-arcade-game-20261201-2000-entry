// NEON COMET — Arcade Rush: keyboard and mouse input.
// One job: turn raw DOM events into a clean per-frame input state
// (held keys, fresh presses, pointer position) for the game loop.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, inside: false, clicked: false };

  const KEY_ALIASES = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyS: 'down',
    KeyA: 'left',
    KeyD: 'right',
    Space: 'blast',
    KeyP: 'pause',
    KeyR: 'restart',
    Enter: 'start',
  };

  function onKeyDown(event) {
    const action = KEY_ALIASES[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(action);
    held.add(action);
  }

  function onKeyUp(event) {
    const action = KEY_ALIASES[event.code];
    if (action) held.delete(action);
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    pointer.inside = true;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    pointer.clicked = true;
  }

  function onBlur() {
    held.clear();
    pointer.inside = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // Is a steering action held right now?
    held(action) {
      return held.has(action);
    },
    // Was an action pressed since the last frame? (consumed by endFrame)
    pressed(action) {
      return pressed.has(action);
    },
    // Pointer position in canvas pixels, and whether it is over the game.
    pointer,
    // Was the canvas clicked since the last frame?
    get clicked() {
      return pointer.clicked;
    },
    // Call once per frame after the game has read the input.
    endFrame() {
      pressed.clear();
      pointer.clicked = false;
    },
  };
}
