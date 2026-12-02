const WIDTH = 320;
const HEIGHT = 432;
const FULL_TURN = 2 * Math.PI;
const STEP = Math.PI / 6;

// The three values place each ornament along the height, around the trunk, and out on a branch.
const PLACEMENTS = [
  [157, 8, 86], [196, -47, 98], [200, 49, 100], [106, -22, 56],
  [144, 78, 82], [151, -77, 84], [65, 12, 38], [254, -18, 123],
  [280, 53, 134], [128, 28, 67], [283, -124, 132], [224, 120, 115],
  [304, 155, 141], [301, -158, 142], [257, 121, 121], [253, -105, 117],
  [211, 165, 104], [213, -137, 101], [177, 143, 89], [171, -119, 88],
  [136, 176, 75], [126, -95, 69], [94, 103, 53], [80, -151, 44]
];

function prepareArtwork(image) {
  const texture = document.createElement("canvas");
  texture.width = WIDTH;
  texture.height = HEIGHT;
  const brush = texture.getContext("2d");
  const scale = Math.min(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  brush.imageSmoothingQuality = "high";
  brush.drawImage(image, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
  return texture;
}

function drawArtwork(ctx, artwork, angle) {
  const side = Math.sin(angle);
  const turn = 1 - Math.cos(angle);
  if (Math.abs(side) + turn < .001) {
    ctx.drawImage(artwork, 0, 0);
    return;
  }
  // Subtle parallax across the different branch levels keeps the motion visible on an empty tree.
  for (let y = 0; y < HEIGHT; y += 3) {
    const level = y / HEIGHT;
    const crown = Math.sin(Math.PI * level) * Math.min(1, (1 - level) * 5);
    const phase = level * 10 * Math.PI;
    const shift = crown * (side * (2 + 5 * Math.cos(phase)) - 3 * turn * Math.sin(phase));
    const width = WIDTH * (1 - .042 * crown * side * side + .016 * crown * turn * Math.cos(phase));
    ctx.drawImage(artwork, 0, y, WIDTH, 3, (WIDTH - width) / 2 + shift, y, width, 3);
  }
}

function drawOrnament(ctx, {image, x, y, size}) {
  const ratio = size / Math.max(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * ratio;
  const height = image.naturalHeight * ratio;
  ctx.drawImage(image, x - width / 2, y - height * .16, width, height);
}

function projectBranch([height, degrees, radius], angle) {
  const direction = angle + degrees * Math.PI / 180;
  const near = Math.cos(direction);
  return {
    depth: radius * near,
    x: WIDTH / 2 + radius * Math.sin(direction),
    y: height + radius * near * .15,
    size: (49 - (HEIGHT - height) * .022) * (1 + near * .08)
  };
}

function paint(ctx, artwork, angle, ornaments) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const arranged = [];
  for (const {placement, image} of ornaments) {
    if (!image.complete || !image.naturalWidth) continue;
    arranged.push({image, ...projectBranch(placement, angle)});
  }
  arranged.sort((a, b) => a.depth - b.depth);
  for (const item of arranged) {
    if (item.depth < 0) drawOrnament(ctx, item);
  }
  drawArtwork(ctx, artwork, angle);
  ctx.save();
  ctx.shadowColor = "#1c160bb8";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  for (const item of arranged) {
    if (item.depth >= 0) drawOrnament(ctx, item);
  }
  ctx.restore();
}

export function mountTree(container, image, {controlsHost, onBranches} = {}) {
  const canvas = document.createElement("canvas");
  const pixelScale = window.devicePixelRatio > 1 ? 2 : 1;
  canvas.width = Math.round(WIDTH * pixelScale);
  canvas.height = Math.round(HEIGHT * pixelScale);
  canvas.className = "tree-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(pixelScale, pixelScale);
  const artwork = prepareArtwork(image);

  const controls = document.createElement("div");
  controls.className = "tree-turn-controls";
  const tip = document.createElement("span");
  tip.textContent = "Потяни ёлку, чтобы повернуть";
  const button = (direction, label, icon) => {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "tree-turn";
    node.setAttribute("aria-label", label);
    node.title = label;
    node.textContent = icon;
    node.addEventListener("click", () => rotate(direction * STEP));
    return node;
  };
  controls.append(button(-1, "Повернуть ёлку влево", "↶"), tip, button(1, "Повернуть ёлку вправо", "↷"));

  let angle = 0;
  let frame = null;
  let drag = null;
  let ornaments = [];
  let activeDays = "";
  const cache = new Map();

  function draw() {
    paint(ctx, artwork, angle, ornaments);
    if (onBranches) {
      onBranches(PLACEMENTS.map((placement, index) => {
        const {x, y, depth} = projectBranch(placement, angle);
        return {slot: index + 1, x: x / WIDTH, y: y / HEIGHT, front: depth > 10};
      }));
    }
  }

  function requestPaint() {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      draw();
    });
  }

  function rotate(delta) {
    angle = (angle + delta) % FULL_TURN;
    requestPaint();
  }

  function setOrnaments(items) {
    const days = items.map(({day, slot = day}) => day + ":" + slot).join(",");
    if (days === activeDays) return;
    activeDays = days;
    ornaments = items
      .filter(({day, slot = day}) => PLACEMENTS[slot - 1])
      .map(({day, slot = day, file}) => {
        if (!cache.has(file)) {
          const image = new Image();
          image.addEventListener("load", requestPaint, {once: true});
          image.src = file;
          cache.set(file, image);
        }
        return {image: cache.get(file), placement: PLACEMENTS[slot - 1]};
      });
    requestPaint();
  }

  container.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    drag = {id: event.pointerId, x: event.clientX};
    container.setPointerCapture(event.pointerId);
    container.classList.add("tree-dragging");
  });
  container.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    drag.x = event.clientX;
    rotate(distance * Math.PI / Math.max(container.clientWidth, 100));
  });
  function stopDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    container.classList.remove("tree-dragging");
  }
  container.addEventListener("pointerup", stopDrag);
  container.addEventListener("pointercancel", stopDrag);
  container.addEventListener("lostpointercapture", stopDrag);
  container.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    rotate(event.key === "ArrowLeft" ? -STEP : STEP);
  });

  draw();
  container.classList.add("tree-is-interactive");
  container.tabIndex = 0;
  container.setAttribute("role", "img");
  container.setAttribute("aria-label", "Общая ёлка Хронбурга. Для поворота используй стрелки влево и вправо.");
  container.replaceChildren(canvas);
  if (controlsHost) controlsHost.append(controls);
  else container.after(controls);
  return {setOrnaments};
}
