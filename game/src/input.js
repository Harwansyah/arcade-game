// Keyboard and mouse input, kept as plain state the world reads each frame.
// Mouse: the ship glides toward the pointer and aims at it. Keyboard: WASD or
// arrows move, and the cannon aims itself at the nearest rock. Space or a held
// mouse button also fires in a burst; firing is automatic either way.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouseX: 640,
    mouseY: 360,
    mouseInside: false,
    mouseDown: false,
    usingMouse: false,
    pressed: new Set(), // keys pressed since last frame (edge-triggered)
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) state.pressed.add(event.key.toLowerCase());
    keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => {
    keys.clear();
    state.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    state.mouseX = point.x;
    state.mouseY = point.y;
    state.mouseInside = true;
    state.usingMouse = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    state.mouseX = point.x;
    state.mouseY = point.y;
    state.mouseDown = true;
    state.usingMouse = true;
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouseInside = false;
  });

  state.consumePressed = function consumePressed(key) {
    const hit = state.pressed.has(key);
    if (hit) state.pressed.delete(key);
    return hit;
  };
  state.endFrame = function endFrame() {
    state.pressed.clear();
  };
  state.moveVector = function moveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  };

  return state;
}
