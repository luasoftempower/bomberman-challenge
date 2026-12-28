// Arte da luta contra o Kraken Voltaico, desenhada em pixels "grossos" no canvas.
// Mar animado na metade de cima, praia na de baixo, a cabeça do Kraken no mar,
// os tentáculos (erguidos, golpeando, caídos e recolhendo), tinta e ondas.
import { TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { PIXEL_ICONS } from "./components/pixel-icons.js";

const T = TILE_SIZE;
const OUTLINE = "#14061f";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Elipse cheia desenhada em faixas de `step` pixels, para o visual de pixel art. */
export function pixelEllipse(context, cx, cy, rx, ry, color, step = 2) {
  if (rx <= 0 || ry <= 0) return;
  context.fillStyle = color;
  for (let dy = -ry; dy < ry; dy += step) {
    const mid = dy + step / 2;
    const half = rx * Math.sqrt(Math.max(0, 1 - (mid * mid) / (ry * ry)));
    if (half < 0.5) continue;
    context.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.max(1, Math.round(half * 2)), step);
  }
}

// ---------------------------------------------------------------- Praia (camada estática)

const SAND = ["#c9a46a", "#c39d63", "#cfab72", "#bf9a60"];

function drawSandTile(context, left, top, x, y, row) {
  px(context, SAND[Math.floor(hash(x, y) * SAND.length)], left, top, T, T);
  for (let i = 0; i < 7; i += 1) {
    const sx = left + Math.floor(hash(x * 3 + i, y * 7) * 38);
    const sy = top + Math.floor(hash(x * 5, y * 3 + i) * 38);
    px(context, i % 3 ? "#a9844f" : "#e8cd92", sx, sy, 2, 2);
  }
  // Areia molhada perto da água.
  if (row === 0) {
    px(context, "#8f7a55", left, top, T, 9);
    px(context, "#a58b5e", left, top + 9, T, 4);
    px(context, "#b79a68", left, top + 13, T, 2);
  } else if (row === 1) px(context, "rgba(120,96,60,.18)", left, top, T, 6);
  // Conchas e estrelas-do-mar aqui e ali.
  const detail = hash(x * 13 + 1, y * 17 + 3);
  if (detail > 0.9) {
    px(context, "#ff8f6b", left + 16, top + 18, 6, 2);
    px(context, "#ff8f6b", left + 18, top + 15, 2, 8);
    px(context, "#ffb79b", left + 18, top + 18, 2, 2);
  } else if (detail > 0.82) {
    px(context, "#f4ecd6", left + 22, top + 24, 6, 4);
    px(context, "#d8c8a8", left + 23, top + 27, 4, 1);
  }
}

function drawBoulder(context, left, top, seed, { small = false } = {}) {
  const cx = left + T / 2, cy = top + T / 2 + (small ? 4 : 2);
  const rx = small ? 15 : 19, ry = small ? 12 : 17;
  pixelEllipse(context, cx + 3, cy + 6, rx, ry * 0.5, "rgba(20,10,20,.35)");
  pixelEllipse(context, cx, cy, rx + 2, ry + 2, OUTLINE);
  pixelEllipse(context, cx, cy, rx, ry, "#4a5468");
  pixelEllipse(context, cx - 3, cy - 4, rx * 0.7, ry * 0.6, "#647089");
  pixelEllipse(context, cx - 6, cy - 8, rx * 0.3, ry * 0.25, "#8f9cb4");
  // Algas e um cristal elétrico preso na pedra.
  px(context, "#2f8a63", cx - rx + 2, cy + ry - 6, 8, 4);
  px(context, "#46b07f", cx - rx + 4, cy + ry - 8, 3, 3);
  if (seed % 2) {
    px(context, OUTLINE, cx + 5, cy - 9, 6, 10);
    px(context, "#4ff3ff", cx + 6, cy - 8, 4, 8);
    px(context, "#d8ffff", cx + 6, cy - 8, 2, 3);
  }
}

export function drawKrakenStatic(context, grid, columns, rows) {
  let firstLand = rows;
  for (let y = 0; y < rows; y += 1) if (grid[y * columns + 1] !== VOID) { firstLand = Math.min(firstLand, y); }
  for (let y = firstLand; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      if (grid[y * columns + x] === VOID) continue;
      drawSandTile(context, x * T, y * T, x, y, y - firstLand);
    }
  }
  // Rochas: bordas da praia e pedregulhos no meio.
  for (let y = firstLand; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      if (grid[y * columns + x] !== WALL) continue;
      const border = x === 0 || x === columns - 1 || y === rows - 1;
      drawBoulder(context, x * T, y * T, x * 7 + y, { small: border && hash(x, y) > 0.5 });
    }
  }
}

// ---------------------------------------------------------------- Mar animado

export function drawKrakenWater(context, columns, waterRows, time) {
  const width = columns * T, height = waterRows * T;
  const bands = ["#06264a", "#073058", "#093a68", "#0b4679", "#0e548a"];
  const bandHeight = height / bands.length;
  bands.forEach((color, index) => px(context, color, 0, index * bandHeight, width, bandHeight + 1));
  // Ondulações que correm de lado.
  for (let row = 0; row < 14; row += 1) {
    const y = 8 + row * (height - 16) / 14;
    const speed = 10 + (row % 3) * 6;
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 97 + row * 41 + time * speed * (row % 2 ? 1 : -1)) % (width + 40) + width + 40) % (width + 40) - 20;
      const wobble = Math.round(Math.sin(time * 2 + i + row) * 1.5);
      px(context, row > 9 ? "#2a86c2" : "#1a6aa6", x, y + wobble, 10 + (i % 3) * 4, 2);
      if (i % 2) px(context, "#5fc0ec", x + 3, y + wobble - 1, 3, 1);
    }
  }
  // Brilhos elétricos na água.
  for (let i = 0; i < 10; i += 1) {
    const phase = (time * 0.7 + i * 0.37) % 1;
    if (phase > 0.25) continue;
    const x = hash(i, Math.floor(time * 0.7 + i * 0.37)) * width;
    const y = 10 + hash(i + 9, Math.floor(time * 0.7 + i * 0.37)) * (height - 30);
    px(context, "#bffcff", x, y, 2, 2);
    px(context, "#4ff3ff", x - 2, y + 2, 6, 1);
  }
  // Espuma batendo na areia.
  for (let x = 0; x < width; x += 4) {
    const swell = Math.sin(time * 2.2 + x * 0.05) * 2.5 + Math.sin(time * 1.3 + x * 0.11) * 1.5;
    const y = height - 5 + swell;
    px(context, "rgba(230,250,255,.85)", x, y, 4, 3);
    if ((x / 4 + Math.floor(time * 3)) % 5 === 0) px(context, "#ffffff", x, y - 2, 3, 2);
  }
}

// ---------------------------------------------------------------- Cabeça do Kraken

const BODY = [
  { main: "#7a2bb8", light: "#a64fe0", dark: "#4f1880", spot: "#4ff3ff" },
  { main: "#9a2f9c", light: "#c957c4", dark: "#5f1a6a", spot: "#ffe14d" },
  { main: "#b02a5a", light: "#e04f7e", dark: "#6a1736", spot: "#ffe14d" },
];

function palette(view) {
  return BODY[view?.rage || 0];
}

function drawHead(context, view, time, focus, waterLine) {
  const { head } = view;
  const colors = palette(view);
  const flash = head.hurt > 0 && Math.floor(head.hurt * 16) % 2 === 0;
  const sinkOffset = head.sink * 110 + (1 - head.rise) * 90;
  const bob = Math.sin(time * 1.6) * 3;
  const cx = head.x;
  const cy = head.y + bob + sinkOffset;
  // A cabeça corta a água numa linha própria: ao afundar ou subir, some nela.
  const surface = Math.min(waterLine - 6, head.y + 30 + bob);
  context.save();
  context.beginPath();
  context.rect(0, 0, context.canvas.width, surface);
  context.clip();
  // Braços curtos acenando ao lado da cabeça.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) {
      const s = i / 8;
      const x = cx + side * (52 + s * 26) + Math.sin(time * 2.4 + s * 4 + side) * 6 * s;
      const y = cy + 26 - s * 28 + Math.cos(time * 2 + s * 3) * 4 * s;
      pixelEllipse(context, x, y, 8 - s * 4 + 2, 8 - s * 4 + 2, OUTLINE);
      pixelEllipse(context, x, y, 8 - s * 4, 8 - s * 4, flash ? "#ffffff" : colors.main);
    }
  }
  // Manto (cúpula).
  pixelEllipse(context, cx, cy - 8, 56, 60, OUTLINE, 3);
  pixelEllipse(context, cx, cy - 8, 52, 56, flash ? "#ffffff" : colors.main, 3);
  if (!flash) {
    pixelEllipse(context, cx + 14, cy + 4, 34, 40, colors.dark, 3);
    pixelEllipse(context, cx - 10, cy - 16, 36, 40, colors.main, 3);
    pixelEllipse(context, cx - 20, cy - 34, 14, 16, colors.light, 3);
    // Manchas elétricas que pulsam.
    const glow = 0.55 + Math.sin(time * 5) * 0.35;
    context.globalAlpha = glow;
    for (const [sx, sy, r] of [[-26, -18, 5], [22, -30, 4], [30, -6, 6], [-6, -46, 4], [10, -10, 3]]) pixelEllipse(context, cx + sx, cy + sy, r, r, colors.spot);
    context.globalAlpha = 1;
  }
  // Olhos que seguem o jogador.
  const angry = head.attack > 0 || view.rage > 0;
  for (const side of [-1, 1]) {
    const ex = cx + side * 22, ey = cy + 8;
    pixelEllipse(context, ex, ey, 13, 11, OUTLINE);
    pixelEllipse(context, ex, ey, 11, 9, flash ? "#ffd0da" : "#ffe46b");
    pixelEllipse(context, ex - 3, ey - 3, 4, 3, "#fff8c8");
    const lookX = focus ? Math.max(-4, Math.min(4, (focus.x - ex) / 30)) : 0;
    const lookY = focus ? Math.max(-2, Math.min(4, (focus.y - ey) / 50)) : 0;
    px(context, OUTLINE, ex - 2 + lookX, ey - 6 + lookY, 4, 12);
    // Pálpebra brava.
    if (angry) {
      context.fillStyle = flash ? "#ffffff" : colors.dark;
      for (let i = 0; i < 14; i += 2) context.fillRect(Math.round(ex - 13 + i), Math.round(ey - 12 + (side < 0 ? i * 0.35 : (12 - i) * 0.35)), 2, 6);
    }
  }
  context.restore();
  // Anel de espuma onde a cabeça corta a água.
  const ringY = surface;
  if (head.sink < 0.95) {
    const spread = 60 + Math.sin(time * 3) * 4;
    for (let i = -spread; i < spread; i += 5) {
      const lift = Math.sin(time * 5 + i * 0.2) * 1.5;
      px(context, "rgba(230,250,255,.8)", cx + i, ringY + lift, 4, 3);
    }
  }
  // Bolhas subindo enquanto ele afunda.
  if (head.sink > 0 && head.sink < 1) {
    for (let i = 0; i < 12; i += 1) {
      const p = (time * 1.4 + i * 0.13) % 1;
      px(context, "#bfeaff", cx - 50 + hash(i, 3) * 100, ringY - p * 40, 3, 3);
    }
  }
}

// ---------------------------------------------------------------- Tentáculos

function pathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return total;
}

/** Pontos igualmente espaçados ao longo de `points`, até a distância `limit`. */
function sample(points, spacing, limit = Infinity) {
  const result = [{ ...points[0] }];
  let carried = 0;
  let walked = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1], b = points[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    let along = spacing - carried;
    while (along <= length) {
      if (walked + along > limit) return result;
      result.push({ x: a.x + (b.x - a.x) * (along / length), y: a.y + (b.y - a.y) * (along / length) });
      along += spacing;
    }
    carried = length - (along - spacing);
    walked += length;
    if (walked > limit) break;
  }
  return result;
}

function resample(points, count) {
  const total = pathLength(points);
  const spaced = sample(points, Math.max(1, total / (count - 1)));
  while (spaced.length < count) spaced.push({ ...points[points.length - 1] });
  return spaced.slice(0, count);
}

function raisedPose(tentacle, time, height) {
  const { anchor, side } = tentacle;
  const points = [];
  for (let i = 0; i <= 10; i += 1) {
    const s = i / 10;
    points.push({
      x: anchor.x + Math.sin(time * 4 + s * 3 + tentacle.id) * 10 * s - side * 16 * s * s,
      y: anchor.y - height * s,
    });
  }
  return points;
}

const easeOut = (p) => 1 - (1 - p) * (1 - p);

function drawTentacleBody(context, points, { colors, outline, flash, time, id, thick = 16 }) {
  if (points.length < 2) return;
  const count = points.length;
  const radius = (i) => thick - (thick - 5) * (i / (count - 1));
  for (let i = 0; i < count; i += 1) pixelEllipse(context, points[i].x, points[i].y, radius(i) + 2, radius(i) + 2, outline);
  for (let i = 0; i < count; i += 1) pixelEllipse(context, points[i].x, points[i].y, radius(i), radius(i), flash ? "#ffffff" : colors.main);
  if (flash) return;
  for (let i = 0; i < count; i += 1) pixelEllipse(context, points[i].x - radius(i) * 0.25, points[i].y - radius(i) * 0.35, radius(i) * 0.45, radius(i) * 0.4, colors.light);
  // Ventosas ao longo do braço.
  for (let i = 2; i < count - 1; i += 3) {
    const a = points[i - 1], b = points[i + 1];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
    const offset = radius(i) * 0.5 * (i % 2 ? 1 : -1);
    const size = Math.max(2, Math.round(radius(i) * 0.35));
    px(context, "#ffd0f0", points[i].x + nx * offset - size / 2, points[i].y + ny * offset - size / 2, size, size);
    px(context, colors.dark, points[i].x + nx * offset - 1, points[i].y + ny * offset - 1, 2, 2);
  }
  // Faíscas elétricas na ponta.
  if (Math.floor(time * 10 + id) % 3 === 0) {
    const tip = points[count - 1];
    px(context, "#bffcff", tip.x - 6, tip.y - 2, 4, 2);
    px(context, "#4ff3ff", tip.x + 3, tip.y + 2, 4, 2);
  }
}

function drawTileWarning(context, tiles, progress, time, color = "255,64,96") {
  const pulse = 0.35 + 0.3 * Math.abs(Math.sin(time * (6 + progress * 10)));
  for (const tile of tiles) {
    const left = tile.x * T, top = tile.y * T;
    context.fillStyle = `rgba(${color},${(pulse * (0.4 + progress * 0.6)).toFixed(2)})`;
    context.fillRect(left + 2, top + 2, T - 4, T - 4);
    px(context, `rgba(${color},.9)`, left + 2, top + 2, T - 4, 2);
    px(context, `rgba(${color},.9)`, left + 2, top + T - 4, T - 4, 2);
    px(context, `rgba(${color},.9)`, left + 2, top + 2, 2, T - 4);
    px(context, `rgba(${color},.9)`, left + T - 4, top + 2, 2, T - 4);
  }
  // "!" piscando sobre a primeira casa.
  if (tiles.length && Math.floor(time * 6) % 2 === 0) {
    const tile = tiles[Math.min(tiles.length - 1, 1)];
    const cx = tile.x * T + T / 2, cy = tile.y * T + T / 2;
    px(context, OUTLINE, cx - 4, cy - 12, 8, 24);
    px(context, "#ffe14d", cx - 2, cy - 10, 4, 12);
    px(context, "#ffe14d", cx - 2, cy + 6, 4, 4);
  }
}

function tentaclePose(tentacle, time) {
  const progress = Math.min(1, tentacle.time / tentacle.duration);
  const laid = tentacle.path;
  const total = pathLength(laid);
  if (tentacle.state === "warn") return raisedPose(tentacle, time, 30 + 80 * easeOut(progress));
  if (tentacle.state === "strike") {
    if (tentacle.kind === "sweep") {
      const lead = pathLength(laid.slice(0, 2));
      return sample(laid, 5, lead + (total - lead) * progress);
    }
    const raised = resample(raisedPose(tentacle, time, 110), 24);
    const flat = resample(laid, 24);
    return flat.map((point, i) => ({ x: raised[i].x + (point.x - raised[i].x) * progress, y: raised[i].y + (point.y - raised[i].y) * progress }));
  }
  if (tentacle.state === "rest") {
    // Caído na areia, a ponta ainda se mexe um pouco.
    const points = sample(laid, 5);
    const n = points.length;
    return points.map((point, i) => {
      const s = i / Math.max(1, n - 1);
      return { x: point.x + Math.sin(time * 3 + i * 0.4) * 1.5 * s, y: point.y + Math.cos(time * 3 + i * 0.3) * 1.5 * s };
    });
  }
  if (tentacle.state === "retract" || tentacle.state === "hurt") return sample(laid, 5, total * (1 - easeOut(progress)));
  return [];
}

// ---------------------------------------------------------------- Itens

const iconCache = new Map();
function iconCanvas(kind) {
  if (iconCache.has(kind)) return iconCache.get(kind);
  const { rows, colors } = PIXEL_ICONS[kind];
  const canvas = document.createElement("canvas");
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const context = canvas.getContext("2d");
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (!colors[key]) return;
    context.fillStyle = colors[key];
    context.fillRect(x, y, 1, 1);
  }));
  iconCache.set(kind, canvas);
  return canvas;
}

function drawPart(context, reward, time) {
  const rise = Math.min(1, reward.age / 0.9);
  const targetX = (reward.x + 0.5) * T, targetY = (reward.y + 0.5) * T;
  const startY = 3.4 * T;
  const x = targetX;
  const y = rise < 1 ? startY + (targetY - startY) * rise - Math.sin(Math.PI * rise) * 46 : targetY + Math.sin(time * 4 + reward.x) * 3;
  // Brilho e respingo.
  const glow = 14 + Math.sin(time * 6) * 3;
  context.fillStyle = "rgba(255,225,77,.22)";
  context.beginPath(); context.arc(x, y, glow + 6, 0, Math.PI * 2); context.fill();
  if (rise >= 1) pixelEllipse(context, targetX, targetY + 16, 14, 4, "rgba(20,10,20,.35)");
  context.imageSmoothingEnabled = false;
  context.drawImage(iconCanvas(reward.kind), Math.round(x - 15), Math.round(y - 15), 30, 30);
  if (rise >= 1 && Math.floor(time * 4) % 2 === 0) {
    px(context, "#fff7a8", x + 12, y - 16, 3, 3);
    px(context, "#fff7a8", x - 16, y + 8, 2, 2);
  }
}

// ---------------------------------------------------------------- Cena

/** Tudo o que fica por baixo do personagem: cabeça, avisos, poças e peças. */
export function drawKrakenBack(context, view, time, focus, waterLine) {
  drawHead(context, view, time, focus, waterLine);
  for (const tentacle of view.tentacles) {
    if (tentacle.state !== "warn") continue;
    const progress = Math.min(1, tentacle.time / tentacle.duration);
    drawTileWarning(context, tentacle.tiles, progress, time);
  }
  for (const ink of view.inks) {
    if (ink.time < 0) continue;
    const progress = Math.min(1, ink.time / ink.flight);
    drawTileWarning(context, [{ x: ink.x, y: ink.y }], progress, time, "150,60,255");
  }
  if (view.wave && view.wave.time < view.wave.warn) {
    const tiles = [];
    for (const y of view.wave.rows) for (let x = 1; x < 12; x += 1) tiles.push({ x, y });
    drawTileWarning(context, tiles, view.wave.time / view.wave.warn, time, "70,170,255");
  }
  for (const puddle of view.puddles) {
    const fade = Math.max(0, 1 - puddle.age / 1.6);
    context.globalAlpha = fade;
    const cx = (puddle.x + 0.5) * T, cy = (puddle.y + 0.5) * T;
    pixelEllipse(context, cx, cy + 4, 17, 10, "#1a0b2e");
    pixelEllipse(context, cx - 10, cy - 6, 5, 4, "#1a0b2e");
    pixelEllipse(context, cx + 12, cy - 3, 4, 3, "#1a0b2e");
    pixelEllipse(context, cx - 4, cy + 1, 6, 3, "#3c1d66");
    context.globalAlpha = 1;
  }
  for (const reward of view.rewards) drawPart(context, reward, time);
}

/** Tentáculos, bolas de tinta e a onda, por cima do personagem. */
export function drawKrakenFront(context, view, time) {
  const colors = palette(view);
  // Tentáculos caídos primeiro; os que estão no ar ficam por cima.
  const order = [...view.tentacles].sort((a, b) => (a.state === "rest" ? 0 : 1) - (b.state === "rest" ? 0 : 1));
  for (const tentacle of order) {
    if (tentacle.state === "wait") continue;
    const points = tentaclePose(tentacle, time);
    const vulnerable = tentacle.state === "rest";
    const blink = vulnerable && Math.floor(time * 5) % 2 === 0;
    drawTentacleBody(context, points, {
      colors,
      outline: blink ? "#ffe14d" : OUTLINE,
      flash: tentacle.state === "hurt" && Math.floor(time * 16) % 2 === 0,
      time,
      id: tentacle.id,
    });
    if (tentacle.state === "strike" && tentacle.kind === "slam" && tentacle.time / tentacle.duration > 0.7) {
      // Poeira do impacto.
      for (const tile of tentacle.tiles) {
        const cx = (tile.x + 0.5) * T, cy = (tile.y + 0.5) * T;
        px(context, "rgba(232,205,146,.8)", cx - 20, cy + 10, 6, 4);
        px(context, "rgba(232,205,146,.8)", cx + 14, cy + 8, 6, 4);
      }
    }
  }
  for (const ink of view.inks) {
    if (ink.time < 0) continue;
    const p = Math.min(1, ink.time / ink.flight);
    const tx = (ink.x + 0.5) * T, ty = (ink.y + 0.5) * T;
    const x = ink.fromX + (tx - ink.fromX) * p;
    const y = ink.fromY + (ty - ink.fromY) * p - Math.sin(Math.PI * p) * 80;
    const size = 7 + Math.sin(Math.PI * p) * 3;
    pixelEllipse(context, x, y, size + 2, size + 2, OUTLINE);
    pixelEllipse(context, x, y, size, size, "#3c1d66");
    pixelEllipse(context, x - 2, y - 2, size * 0.4, size * 0.4, "#9a6cff");
  }
  const { wave } = view;
  if (wave && wave.time >= wave.warn) {
    const hit = Math.min(1, (wave.time - wave.warn) / 0.6);
    const top = wave.rows[0] * T - 18;
    const bottom = (wave.rows[wave.rows.length - 1] + 1) * T;
    const reach = top + (bottom - top) * easeOut(Math.min(1, hit * 1.6));
    const fade = wave.time > wave.warn + 0.6 ? Math.max(0, 1 - (wave.time - wave.warn - 0.6) / 0.4) : 1;
    context.globalAlpha = fade;
    px(context, "rgba(20,110,190,.75)", T, top, 11 * T, reach - top);
    for (let x = T; x < 12 * T; x += 4) {
      const crest = reach + Math.sin(time * 9 + x * 0.12) * 3;
      px(context, "#e6faff", x, crest - 4, 4, 5);
      if ((x / 4) % 3 === 0) px(context, "#9fe6ff", x, crest - 9, 3, 3);
    }
    context.globalAlpha = 1;
  }
}
