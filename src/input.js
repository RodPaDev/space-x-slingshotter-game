const keys = {};
let spaceJustPressed = false;
let escJustPressed = false;

let onSpaceCallback = null;
let onEscCallback = null;

let initialized = false;

export function initInput(onSpace, onEsc) {
  if (initialized) return;
  initialized = true;

  onSpaceCallback = onSpace;
  onEscCallback = onEsc;

  document.addEventListener('keydown', (e) => {
    keys[e.code] = true;

    if (e.code === 'Space') {
      // Don't intercept space when typing in an input
      if (e.target.tagName === 'INPUT') return;
      e.preventDefault();
      if (!spaceJustPressed) {
        spaceJustPressed = true;
        if (onSpaceCallback) onSpaceCallback();
      }
    }
    if (e.code === 'Escape') {
      if (!escJustPressed) {
        escJustPressed = true;
        if (onEscCallback) onEscCallback();
      }
    }
  });

  document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'Space') spaceJustPressed = false;
    if (e.code === 'Escape') escJustPressed = false;
  });
}

export function getScrollInput() {
  return {
    left: !!keys['ArrowLeft'],
    right: !!keys['ArrowRight'],
    up: !!keys['ArrowUp'],
    down: !!keys['ArrowDown'],
  };
}
