const WIDTH = 320;
const HEIGHT = 432;
const SCALE = 141;
const BASE = 397;
const ELEVATION = Math.PI / 14;
const VERTICAL = Math.cos(ELEVATION);
const HORIZONTAL = Math.sin(ELEVATION);
const FULL_TURN = 2 * Math.PI;
const STEP = Math.PI / 6;
const GREENS = [
  "#102618", "#1a331f", "#254423", "#31542a",
  "#3e632e", "#4d7132", "#62853d", "#789a4d", "#92ac59"
];

// Each pair chooses a tier and the approximate azimuth of a branch tip.
const PLACEMENTS = [
  [5, 6], [3, -48], [3, 43], [8, -19], [6, 86], [6, -87],
  [10, 4], [2, -15], [2, 54], [7, 17], [2, -113], [5, 124],
  [1, 150], [1, -150], [3, 119], [3, -105], [5, 166], [5, -138],
  [7, 136], [7, -124], [8, 177], [8, -91], [9, 107], [10, -157]
];

function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

function mix(a, b, t) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t
  };
}

function firSprig(first, last, width, random, light) {
  const dx = last.x - first.x;
  const dz = last.z - first.z;
  const length = Math.hypot(dx, dz) || 1;
  const outline = [first];
  const farEdge = [];
  for (let i = 1; i <= 7; i++) {
    const at = i / 8;
    const root = mix(first, last, at);
    const end = mix(first, last, at + .095);
    const spread = width * Math.sin(Math.PI * (at * .88 + .08)) * (.76 + .3 * random());
    outline.push(root, {x: end.x - dz / length * spread, y: end.y + .018, z: end.z + dx / length * spread});
    farEdge.unshift({x: end.x + dz / length * spread, y: end.y - .012, z: end.z - dx / length * spread}, root);
  }
  outline.push(last, ...farEdge);
  return {outline, first, last, center: mix(first, last, .53), light};
}

function createTree() {
  const random = randomGenerator(12062026);
  const sprigs = [];
  const tiers = [];
  for (let tier = 0; tier < 13; tier++) {
    const y = .43 + .158 * tier;
    const radius = .94 * (1 - tier / 14.2) ** .88;
    const branchCount = Math.max(4, 10 - Math.floor(tier / 2));
    const ringAngle = tier * 1.19;
    const branches = [];
    for (let i = 0; i < branchCount; i++) {
      const angle = ringAngle + i * FULL_TURN / branchCount + (random() - .5) * .22;
      const sine = Math.sin(angle), cosine = Math.cos(angle);
      const reach = radius * (.86 + .21 * random());
      const level = y + (random() - .5) * .085;
      const branchPoint = (t, spread = 0) => ({
        x: sine * reach * t + cosine * spread,
        y: level + (.16 * t - .22 * t * t) * (1 - tier / 21) + Math.abs(spread) * .13,
        z: cosine * reach * t - sine * spread
      });
      for (let j = 0; j < 6; j++) {
        const at = .12 + j * .128;
        for (const side of [-1, 1]) {
          const base = branchPoint(at + (side === 1 ? .035 : 0));
          const spread = side * reach * (.32 - at * .23) * (.8 + .35 * random());
          const tip = branchPoint(Math.min(1.02, at + .23 + random() * .09), spread);
          sprigs.push(firSprig(base, tip, reach * (.058 + .016 * random()), random,
            1.1 + at * 2.7 + random() * 1.55));
        }
      }
      sprigs.push(firSprig(branchPoint(.3), branchPoint(1.04), reach * .048, random, 4.1 + random()));
      branches.push({angle, anchor: branchPoint(.96)});
    }
    tiers.push(branches);
  }

  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    sprigs.push(firSprig(
      {x: Math.sin(angle) * .105, y: 2.25 + .021 * i, z: Math.cos(angle) * .105},
      {x: Math.sin(angle) * .012, y: 2.59 - .011 * i, z: Math.cos(angle) * .012},
      .035, random, 4.4 + random()
    ));
  }

  const used = new Set();
  const anchors = PLACEMENTS.map(([tier, degrees]) => {
    const angle = degrees * Math.PI / 180;
    const candidates = tiers[tier].filter(branch => !used.has(branch));
    let best = candidates[0];
    for (const branch of candidates) {
      if (Math.cos(branch.angle - angle) > Math.cos(best.angle - angle)) best = branch;
    }
    used.add(best);
    return best.anchor;
  });
  return {sprigs, anchors};
}

const tree = createTree();

function drawTrunk(ctx) {
  const trunk = ctx.createLinearGradient(149, 0, 174, 0);
  trunk.addColorStop(0, "#34251c");
  trunk.addColorStop(.4, "#825c39");
  trunk.addColorStop(.7, "#5e432d");
  trunk.addColorStop(1, "#37271e");
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(143, BASE + 5);
  ctx.quadraticCurveTo(152, BASE - 8, 153, BASE - 62);
  ctx.lineTo(166, BASE - 62);
  ctx.quadraticCurveTo(165, BASE - 7, 176, BASE + 4);
  ctx.quadraticCurveTo(161, BASE + 9, 143, BASE + 5);
  ctx.fill();
  ctx.strokeStyle = "#af815055";
  ctx.lineWidth = 1.4;
  for (const x of [153, 158, 163]) {
    ctx.beginPath();
    ctx.moveTo(x + (x - 160) * .55, BASE + 1);
    ctx.quadraticCurveTo(x + 1, BASE - 19, x, BASE - 50);
    ctx.stroke();
  }
}

function paint(ctx, angle, ornaments) {
  const sine = Math.sin(angle), cosine = Math.cos(angle);
  const depth = point => (-point.x * sine + point.z * cosine) * VERTICAL + point.y * HORIZONTAL;
  function project(point) {
    return [
      WIDTH / 2 + (point.x * cosine + point.z * sine) * SCALE,
      BASE - (point.y * VERTICAL - (-point.x * sine + point.z * cosine) * HORIZONTAL) * SCALE
    ];
  }
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.translate(WIDTH / 2, BASE + 7);
  ctx.scale(1, .17);
  const shadow = ctx.createRadialGradient(0, 0, 3, 0, 0, 86);
  shadow.addColorStop(0, "#030c17a8");
  shadow.addColorStop(1, "#030c1700");
  ctx.fillStyle = shadow;
  ctx.fillRect(-86, -86, 172, 172);
  ctx.restore();

  const layers = tree.sprigs.map(sprig => ({depth: depth(sprig.center), sprig}));
  // A trunk at zero depth is concealed by foreground needles and covers rear branches.
  layers.push({depth: .07});
  for (const {anchor, image} of ornaments) {
    if (image.naturalWidth) layers.push({depth: depth(anchor) + .032, anchor, image});
  }
  layers.sort((a, b) => a.depth - b.depth);

  for (const item of layers) {
    if (item.sprig) {
      const sprig = item.sprig;
      const x = sprig.center.x * cosine + sprig.center.z * sine;
      const shade = Math.min(GREENS.length - 1, Math.max(0,
        Math.round(sprig.light + item.depth * 1.36 - x * 1.55)));
      ctx.beginPath();
      ctx.moveTo(...project(sprig.outline[0]));
      for (let i = 1; i < sprig.outline.length; i++) ctx.lineTo(...project(sprig.outline[i]));
      ctx.closePath();
      ctx.fillStyle = GREENS[shade];
      ctx.fill();
      if (shade >= 4) {
        ctx.beginPath();
        ctx.moveTo(...project(sprig.first));
        ctx.lineTo(...project(sprig.last));
        ctx.strokeStyle = GREENS[Math.min(8, shade + 2)] + "78";
        ctx.lineWidth = .7;
        ctx.stroke();
      }
    } else if (item.image) {
      const [x, y] = project(item.anchor);
      const size = 49 - 6 * item.anchor.y / 2.6;
      const ratio = size / Math.max(item.image.naturalWidth, item.image.naturalHeight);
      const width = item.image.naturalWidth * ratio;
      const height = item.image.naturalHeight * ratio;
      ctx.save();
      ctx.shadowColor = "#1c160bb8";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.drawImage(item.image, x - width / 2, y - height * .16, width, height);
      ctx.restore();
    } else {
      drawTrunk(ctx);
    }
  }
}

export function mountTree(container) {
  const canvas = document.createElement("canvas");
  const pixelScale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(WIDTH * pixelScale);
  canvas.height = Math.round(HEIGHT * pixelScale);
  canvas.className = "tree-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(canvas.width / WIDTH, canvas.height / HEIGHT);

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

  function requestPaint() {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      paint(ctx, angle, ornaments);
    });
  }

  function rotate(delta) {
    angle = (angle + delta) % FULL_TURN;
    requestPaint();
  }

  function setOrnaments(items) {
    const days = items.map(({day}) => day).join(",");
    if (days === activeDays) return;
    activeDays = days;
    ornaments = items
      .filter(({day}) => tree.anchors[day - 1])
      .map(({day, file}) => {
        if (!cache.has(file)) {
          const image = new Image();
          image.addEventListener("load", requestPaint, {once: true});
          image.src = file;
          cache.set(file, image);
        }
        return {image: cache.get(file), anchor: tree.anchors[day - 1]};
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

  paint(ctx, angle, ornaments);
  container.classList.add("tree-is-interactive");
  container.tabIndex = 0;
  container.setAttribute("role", "img");
  container.setAttribute("aria-label", "Общая ёлка Хронбурга. Для поворота используй стрелки влево и вправо.");
  container.replaceChildren(canvas);
  container.after(controls);
  return {setOrnaments};
}
