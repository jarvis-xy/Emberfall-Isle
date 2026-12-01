// Keyboard and mouse, read once a frame. WASD or arrows move, E gathers,
// Space or a click swings the axe, 1/2/3 build, Q eats a berry, P pauses.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEY_BUILD = { Digit1: 'campfire', Digit2: 'fence', Digit3: 'shelter' };

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let attackQueued = false;
  let mouse = { x: 0, y: 0, clicked: false };

  function down(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'Space') attackQueued = true;
  }
  function up(event) {
    keys.delete(event.code);
  }
  function click(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: true };
    attackQueued = true;
    actions |= ACTION_CONFIRM;
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousedown', click);

  function direction() {
    let dx = 0;
    let dy = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
    return { dx, dy };
  }

  function read() {
    const { dx, dy } = direction();
    let build = null;
    for (const [code, kind] of Object.entries(KEY_BUILD)) {
      if (keys.has(code)) { build = kind; keys.delete(code); }
    }
    const out = {
      dx, dy,
      gather: keys.has('KeyE'),
      attack: attackQueued,
      build,
      eat: keys.has('KeyQ'),
      mouse,
    };
    attackQueued = false;
    mouse = { ...mouse, clicked: false };
    return out;
  }

  function takeActions() {
    const value = actions;
    actions = 0;
    return value;
  }

  return { read, takeActions };
}
