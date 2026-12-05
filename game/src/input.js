// Stellar Drift — keyboard and mouse input, one object the loop reads.
// Keys: WASD / arrows to thrust, E to scan or dock, Space to mine,
// P pause, M mute, Enter to start / restart. Mouse click sets a scan target.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    mine: false,           // Space held
    actionPressed: false,  // E pressed this frame (edge-triggered, consumed by main)
    pausePressed: false,
    mutePressed: false,
    enterPressed: false,
    click: null,           // {x, y} in canvas pixels, consumed by main
    mouse: { x: 0, y: 0 },
  };
}

const KEYMAP = {
  KeyW: "up", ArrowUp: "up",
  KeyS: "down", ArrowDown: "down",
  KeyA: "left", ArrowLeft: "left",
  KeyD: "right", ArrowRight: "right",
  Space: "mine",
};

export function attachInput(input, canvas) {
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") e.preventDefault();
    const dir = KEYMAP[e.code];
    if (dir) {
      if (!e.repeat) input[dir] = true;
      if (dir === "mine" && !e.repeat) input.mine = true;
      return;
    }
    if (e.repeat) return;
    if (e.code === "KeyE") input.actionPressed = true;
    if (e.code === "KeyP") input.pausePressed = true;
    if (e.code === "KeyM") input.mutePressed = true;
    if (e.code === "Enter") input.enterPressed = true;
  });
  window.addEventListener("keyup", (e) => {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  });
  window.addEventListener("blur", () => {
    input.up = input.down = input.left = input.right = input.mine = false;
  });
}

// Edge-triggered flags are consumed once per frame by the game loop.
export function consumeEdges(input) {
  const edges = {
    action: input.actionPressed,
    pause: input.pausePressed,
    mute: input.mutePressed,
    enter: input.enterPressed,
    click: input.click,
  };
  input.actionPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.enterPressed = false;
  input.click = null;
  return edges;
}
