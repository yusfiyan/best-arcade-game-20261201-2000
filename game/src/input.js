// Keyboard and mouse, nothing else: arrows or WASD steer, Space or a click
// dashes, P pauses, R restarts after game over, M mutes. The moth steers toward
// the pointer when the mouse has moved recently, otherwise the keys drive it.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function createInput(canvas) {
  const keys = { left: false, right: false, up: false, down: false };
  const pointer = { x: 0, y: 0, active: false, movedAt: 0 };
  let actions = 0;
  let dashQueued = false;

  function press(code) {
    if (code === 'Space' || code === 'Enter') actions |= ACTION_CONFIRM;
    else if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
    else if (code === 'KeyR') actions |= ACTION_RESTART;
    else if (code === 'KeyM') actions |= ACTION_MUTE;
  }

  window.addEventListener('keydown', (event) => {
    const direction = KEYMAP[event.code];
    if (direction) {
      keys[direction] = true;
      event.preventDefault();
    } else if (event.code === 'Space') {
      dashQueued = true;
      event.preventDefault();
    } else {
      press(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    const direction = KEYMAP[event.code];
    if (direction) keys[direction] = false;
  });
  window.addEventListener('blur', () => {
    keys.left = keys.right = keys.up = keys.down = false;
  });

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const at = pointerPosition(event);
    pointer.x = at.x;
    pointer.y = at.y;
    pointer.active = true;
    pointer.movedAt = performance.now();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const at = pointerPosition(event);
    pointer.x = at.x;
    pointer.y = at.y;
    pointer.active = true;
    pointer.movedAt = performance.now();
    dashQueued = true;
    actions |= ACTION_CONFIRM;
  });

  // The steering vector for this frame, in canvas pixels, plus whether a dash
  // was queued since the last read. Mouse steering wins only while the mouse
  // is the freshest input; keys always work.
  function steer(mothX, mothY, scale) {
    let x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    let y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (x === 0 && y === 0 && pointer.active && performance.now() - pointer.movedAt < 4000) {
      const dx = pointer.x / scale - mothX;
      const dy = pointer.y / scale - mothY;
      const distance = Math.hypot(dx, dy);
      if (distance > 14) {
        x = dx / distance;
        y = dy / distance;
      }
    }
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    const dash = dashQueued;
    dashQueued = false;
    return { x, y, dash };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { steer, takeActions };
}
