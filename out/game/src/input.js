// Input handling for keyboard and mouse

export function createInput(canvas) {
  const keys = new Set();
  const keysPressed = new Set();
  const keysReleased = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseClicked = false;
  let rightClicked = false;
  let wheelDelta = 0;

  function onKeyDown(e) {
    if (!keys.has(e.code)) {
      keysPressed.add(e.code);
    }
    keys.add(e.code);
    // Prevent default for game keys
    if (['Space', 'KeyR', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    keysReleased.add(e.code);
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  }

  function onMouseDown(e) {
    mouseDown = true;
    mouseClicked = true;
    if (e.button === 2) rightClicked = true;
    e.preventDefault();
  }

  function onMouseUp(e) {
    mouseDown = false;
    rightClicked = false;
  }

  function onWheel(e) {
    wheelDelta = e.deltaY > 0 ? 1 : -1;
    e.preventDefault();
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);

  // Make canvas focusable
  canvas.tabIndex = 0;
  canvas.focus();

  return {
    update() {
      keysPressed.clear();
      keysReleased.clear();
      mouseClicked = false;
      wheelDelta = 0;
    },
    isDown(code) { return keys.has(code); },
    wasPressed(code) { return keysPressed.has(code); },
    wasReleased(code) { return keysReleased.has(code); },
    getMouseX() { return mouseX; },
    getMouseY() { return mouseY; },
    isMouseDown() { return mouseDown; },
    wasMouseClicked() { return mouseClicked; },
    wasRightClicked() { return rightClicked; },
    getWheelDelta() { return wheelDelta; },
    destroy() {
      canvas.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
    },
  };
}

export const ACTION = {
  END_TURN: 'Space',
  RESTART: 'KeyR',
  UP: 'ArrowUp',
  DOWN: 'ArrowDown',
  LEFT: 'ArrowLeft',
  RIGHT: 'ArrowRight',
};