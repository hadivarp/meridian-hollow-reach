// Keyboard and mouse. The watch is kept with four keys and the number row: a leg is picked
// by its number or by clicking the world, and everything else is one letter.

/** Wire the window up and call `on(action, payload)` for every command the player gives. */
export function listen(canvas, on) {
  const keys = {
    s: () => on('scan'),
    l: () => on('land'),
    h: () => on('home'),
    r: () => on('restart'),
    ' ': () => on('sail-on'),
    escape: () => on('back'),
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') {
      on('pick', Number(key) - 1);
      event.preventDefault();
      return;
    }
    const handler = keys[key];
    if (handler !== undefined) {
      handler();
      event.preventDefault();
    }
  });
  canvas.addEventListener('mousemove', (event) => on('hover', pointIn(canvas, event)));
  canvas.addEventListener('click', (event) => on('click', pointIn(canvas, event)));
}

/** Where a mouse event landed, in the canvas's own 1280x800 coordinates. */
function pointIn(canvas, event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * canvas.width,
    y: ((event.clientY - box.top) / box.height) * canvas.height,
  };
}
