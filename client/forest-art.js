// Arte procedural do Bosque dos Sussurros (fase 2 da campanha).
// Tudo é desenhado em blocos de pixel para combinar com o resto da arena.
import { CRATE, EMPTY, TILE_SIZE, WALL } from "../shared/constants.js";
import { boulder, floor, layer, piece, place } from "./props.js";
import { R, castShadow, clamp, fbm, hash as rand, noise, sculpt } from "./sculpt.js";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 41.3) * 43758.5453;
  return value - Math.floor(value);
}

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  return [canvas, context];
}

// Cores do bosque: verde fundo puxado para o azul, terra úmida e musgo aceso.
const LEAF = ["#0c2436", "#123f43", "#1b5c4c", "#2c7d55", "#55a862", "#a8dc7c"];
const LEAF2 = ["#0e2a3c", "#164a4e", "#20685c", "#379068", "#6cbc7c", "#bceaa0"];
const HEDGE = ["#081a2e", "#0e2f3a", "#154a46", "#216a50", "#3a8a58", "#68b468"];
const HEDGE2 = ["#0a1c30", "#103440", "#18524e", "#287458", "#469462", "#7cc080"];
const GROUND = ["#12303a", "#184340", "#205748", "#2b6b4e", "#3f8656", "#74b868"];
const EARTH = ["#2c2030", "#46343c", "#5e4a46", "#78624f", "#947e60", "#c0a87c"];

function canopySprite(seed) {
  const variant = Math.floor(seed * 4);
  return sculpt(`forest-canopy:${variant}`, 88, 80, (s) => s.foliage(44, 40, 38, 34, variant % 2 ? LEAF2 : LEAF, { seed: 30 + variant * 7, clump: 12 }));
}

// Células onde ficam as árvores (vazias no layout da fase, servem de esconderijo).
// Ficam nos corredores laterais, longe da clareira da jaula.
const CANOPY_CELLS = [[3, 3], [9, 3], [3, 7], [9, 7], [1, 5], [11, 5]];

function canopyVisible(grid, columns, rows, x, y) {
  return x >= 0 && y >= 0 && x < columns && y < rows && grid[y * columns + x] === EMPTY;
}

/**
 * Copas por cima dos personagens. Quando alguém (ou uma carga) passa por baixo,
 * a copa fica translúcida para a ação continuar legível.
 */
export function drawForestCanopies(context, grid, columns, rows, time = 0, occupants = []) {
  for (const [x, y] of CANOPY_CELLS) {
    if (!canopyVisible(grid, columns, rows, x, y)) continue;
    const seed = hash(x, y);
    const centerX = x * TILE_SIZE + 20, centerY = y * TILE_SIZE + 12;
    const covered = occupants.some((item) => Math.abs(item.x - centerX) < 34 && item.y - centerY > -30 && item.y - centerY < 40);
    // Balanço leve de vento, em passos de pixel.
    const sway = Math.round(Math.sin(time * 0.9 + seed * 6) * 1.2);
    context.globalAlpha = covered ? 0.38 : 1;
    canopySprite(seed).draw(context, centerX - 44 + sway, centerY - 46);
  }
  context.globalAlpha = 1;
}

// Trilha de terra: corta o bosque de lado a lado e abre a clareira da jaula.
const PATH_CELLS = new Set([
  ...Array.from({ length: 11 }, (_, index) => `${index + 1},5`),
  "5,4", "6,4", "7,4", "5,6", "6,6", "7,6", "6,3", "6,7",
]);
const isPath = (x, y) => PATH_CELLS.has(`${x},${y}`);

/** Gramado do bosque com a trilha de terra de bordas irregulares, folhas caídas e raízes. */
const GROUND_PAINT = (x, y) => {
  // A borda da trilha ondula: a casa consultada é deslocada pelo ruído.
  const wx = x + (noise(x / 11, y / 9, 61) - 0.5) * 17, wy = y + (noise(x / 9, y / 12, 67) - 0.5) * 17;
  const on = isPath(Math.floor(wx / TILE_SIZE), Math.floor(wy / TILE_SIZE));
  const ramp = on ? EARTH : GROUND;
  let l = 0.52 + (fbm(x / 50, y / 38, 5) - 0.5) * 0.5 + (noise(x / 3.1, y / 2.2, 9) - 0.5) * 0.1;
  if (on) {
    const inner = isPath(Math.floor((wx - 4) / TILE_SIZE), Math.floor((wy - 4) / TILE_SIZE));
    if (!inner) l -= 0.24;
    const gx = Math.floor(x / 17), gy = Math.floor(y / 13), id = rand(gx, gy, 3), u = x - gx * 17 - 6, v = y - gy * 13 - 5;
    if (id > 0.66 && Math.abs(u) + Math.abs(v) * 1.6 < 4) return EARTH[v < 0 ? 5 : v === 0 ? 4 : 1];
  } else {
    const gx = Math.floor(x / 9), gy = Math.floor(y / 8), id = rand(gx, gy, 12), u = x - gx * 9 - 1 - Math.floor(rand(gx, gy, 13) * 4), v = y - gy * 8 - 2;
    if (id > 0.42 && v >= 0 && v < 4 && (v === 3 ? u === 1 || u === 2 : v === 2 ? u === 0 || u === 1 || u === 3 : v === 1 ? u === 0 || u === 2 || u === 4 : u === 2 || u === 4)) l += v < 2 ? 0.2 : -0.2;
    // Folhas secas caídas.
    const lx = Math.floor(x / 29), ly = Math.floor(y / 23), f = rand(lx, ly, 15), a = x - lx * 29 - 5 - Math.floor(rand(lx, ly, 16) * 18), b = y - ly * 23 - 5 - Math.floor(rand(lx, ly, 17) * 12);
    if (f > 0.78 && Math.abs(a + b) < 3 && Math.abs(a - b) < 2) return ["#c8783c", "#e0a848", "#a8503c"][Math.floor(f * 97) % 3];
  }
  return ramp[Math.floor(clamp(l, 0, 0.999) * 6)];
};

const mushrooms = (count) => sculpt(`forest-mushrooms:${count}`, 40, 40, (s) => {
  for (const [x, y, r] of [[10, 28, 4], [18, 33, 5.4], [28, 26, 3.6]].slice(0, count)) { s.limb(x, y - 1, 1.5, x, y + 3, 1.8, R.cream); s.shape(x - r, y - r - 1, x + r, y, (a, b) => ((a - x) / r) ** 2 + ((b - y) / r) ** 2 <= 1, (a, b) => 0.95 - (a - x + r) / (r * 4) - (b - y + r) / (r * 5), R.cyan); s.px(x - 1, y - 3, "#ffffff").px(x + 2, y - 2, R.cyan[5]); }
});
const flowers = (kind) => sculpt(`forest-flowers:${kind}`, 40, 40, (s) => {
  const ramp = [R.purple, R.gold, R.pink][kind];
  for (const [x, y] of [[9, 14], [26, 11], [19, 29]]) { s.line(x, y + 2, x - 1, y + 7, LEAF[1]).line(x + 1, y + 6, x + 3, y + 4, LEAF[4]); s.ball(x - 2, y, 1.8, 1.8, ramp, { shine: false }).ball(x + 2, y, 1.8, 1.8, ramp, { shine: false }).ball(x, y - 2, 1.8, 1.8, ramp, { shine: false }).ball(x, y + 2, 1.8, 1.8, ramp, { shine: false, out: null }); s.rect(x - 1, y - 1, 2, 2, R.gold[5]); }
});
const fern = (kind) => sculpt(`forest-fern:${kind}`, 40, 40, (s) => {
  for (const [dx, dy] of [[-12, -5], [-8, -12], [0, -15], [8, -12], [12, -5]]) { const x = 20, y = 32; for (let i = 0; i <= 10; i += 1) { const t = i / 10, px0 = x + dx * t, py0 = y + dy * Math.sin(t * 1.9) * 1.05; s.px(px0, py0, LEAF[1]).px(px0, py0 - 1, LEAF2[t > 0.6 ? 5 : 4]); if (i % 2) s.px(px0 + (dx > 0 ? 1 : -1), py0 - 2, LEAF2[3]).px(px0, py0 + 1, LEAF[2]); } }
  s.outline(LEAF[0]);
});

/** Detalhes do chão: sombras das copas, flores, cogumelos e samambaias. */
function drawForestGroundDetails(context, grid, columns, rows) {
  floor(context, columns * TILE_SIZE, rows * TILE_SIZE, GROUND_PAINT, "forest");
  for (const [x, y] of CANOPY_CELLS) if (canopyVisible(grid, columns, rows, x, y)) castShadow(context, x * TILE_SIZE + 26, y * TILE_SIZE + 26, 32, 20, 0.36);
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < columns - 1; x += 1) {
      if (grid[y * columns + x] !== EMPTY || isPath(x, y)) continue;
      const left = x * TILE_SIZE, top = y * TILE_SIZE, roll = hash(x * 3.1, y * 1.7), seed = hash(y, x);
      if (roll < 0.2) {
        const glow = context.createRadialGradient(left + 19, top + 28, 0, left + 19, top + 28, 22);
        glow.addColorStop(0, "rgba(96,240,255,.36)"); glow.addColorStop(1, "rgba(96,240,255,0)");
        context.fillStyle = glow; context.fillRect(left - 3, top + 6, 44, 44);
        mushrooms(2 + Math.floor(seed * 2)).draw(context, left, top);
      } else if (roll < 0.45) flowers(Math.floor(seed * 3)).draw(context, left, top);
      else if (roll < 0.72) fern(0).draw(context, left, top);
    }
  }
}

/** Toco destrutível com raízes, casca, anéis e musgo. */
const stump = (variant) => piece(`forest-stump:${variant}`, (s) => {
  for (const [x, y, dx] of [[10, 62, -5], [37, 62, 5], [21, 65, -1], [31, 65, 2]]) s.limb(x + (24 - x) * 0.3, y - 6, 4, x + dx, y + 1, 2, R.bark);
  s.drum(24, 30, 15, 36, R.bark, { ry: 8, topRamp: R.sand, topLight: 0.5 });
  for (let i = 0; i < 9; i += 1) { const x = 11 + i * 3 + Math.floor(hash(i, variant) * 2); for (let y = 47; y < 63; y += 1) if (s.alpha(x, y) && hash(i, Math.floor(y / 5) + variant) > 0.3) s.px(x + (y % 7 > 4 ? 1 : 0), y, R.bark[i % 2 ? 1 : 4]); }
  // Anéis do tronco, a rachadura e o miolo.
  for (const [rx, ry] of [[14.4, 7.4], [10, 5], [6, 3], [2.4, 1.2]]) for (let i = 0; i < 90; i += 1) { const a = (i / 90) * Math.PI * 2; s.px(24 + Math.cos(a) * rx + noise(i / 9, rx, variant) - 0.5, 38 + Math.sin(a) * ry, rx > 14 ? R.bark[4] : R.sand[1]); }
  s.path([[24, 38], [28, 41], [31, 45]], R.bark[0]);
  const side = variant === 2 ? 34 : 13;
  s.foliage(side, 36, 8, 5, R.moss, { seed: variant + 3, clump: 3.4, out: R.moss[0] }); s.limb(side, 40, 2, side + 1, 48, 1.2, R.moss, { out: null });
  if (variant === 0) for (const [x, y, r] of [[37, 52, 4], [33, 58, 3]]) { s.shape(x - r, y - r, x + r, y + 1, (a, b) => ((a - x) / r) ** 2 + ((b - y) / r) ** 2 <= 1, (a, b) => 0.95 - (b - y + r) / 9, R.cyan); }
  if (variant === 1) { s.limb(36, 48, 2.4, 42, 38, 1.4, R.bark); s.foliage(43, 34, 5, 4, LEAF2, { seed: 5, clump: 2.8 }); }
});

/** Pedra antiga com musgo e um cristal de carga: o pilar indestrutível do bosque. */
const pillar = (variant) => boulder(`forest:${variant}`, ["#1c2438", "#2f3e50", "#46586a", "#647a86", "#8ea6a8", "#cfe0d2"], { seed: 11 + variant * 5, moss: R.moss, crystal: R.cyan });

/** Cerca viva: mata fechada em volta e uma paliçada de troncos. */
function log(s, x, top, bottom, width) {
  s.slab(x, top + 3, width, bottom - top - 3, R.bark, { r: 1, light: 0.52, fall: 0 });
  for (let y = top + 7; y < bottom - 1; y += 1) { s.px(x + 1, y, R.bark[4]).px(x + 2, y, R.bark[4]).px(x + width - 2, y, R.bark[1]); if (hash(x, Math.floor(y / 4)) > 0.55) s.px(x + 4, y, R.bark[1]); }
  s.ball(x + width / 2, top + 4, width / 2, 3, R.sand, { shine: false, bias: -0.15 }); s.px(x + width / 2, top + 4, R.bark[1]);
}
const borderTop = (width) => sculpt(`forest-top:${width}`, width, 44, (s) => {
  for (let x = -6, i = 0; x < width + 20; x += 24, i += 1) s.foliage(x, 12 + (i % 3) * 2, 21, 17, i % 2 ? HEDGE : HEDGE2, { seed: i + 3, clump: 8 });
  for (let x = 42, i = 0; x < width - 44; x += 10, i += 1) log(s, x, 17 + Math.floor(hash(i, 4) * 5), 41, 10);
  for (const y of [27, 35]) { s.rect(40, y, width - 80, 2, R.sand[3]).rect(40, y + 2, width - 80, 1, R.bark[0]); for (let x = 44; x < width - 40; x += 5) s.px(x, y, R.sand[5]).px(x + 2, y + 1, R.sand[1]); }
  for (let x = 58, i = 0; x < width - 50; x += 57, i += 1) s.foliage(x, 38, 11, 6, LEAF2, { seed: 40 + i, clump: 4 });
});
const borderSide = (height, right) => sculpt(`forest-side:${height}:${right}`, 50, height, (s) => {
  for (let y = -4, i = 0; y < height + 20; y += 22, i += 1) s.foliage(right ? 27 : 19, y, 18, 18, (i + (right ? 1 : 0)) % 2 ? HEDGE : HEDGE2, { seed: i + (right ? 60 : 20), clump: 8 });
});
const borderBottom = (width) => sculpt(`forest-bottom:${width}`, width, 58, (s) => {
  for (let x = 42, i = 0; x < width - 44; x += 10, i += 1) log(s, x, 14 + Math.floor(hash(i, 9) * 5), 58, 10);
  s.rect(40, 27, width - 80, 2, R.sand[3]).rect(40, 29, width - 80, 1, R.bark[0]);
  for (let x = -4, i = 0; x < width + 20; x += 25, i += 1) s.foliage(x, 52, 20, 14, i % 2 ? HEDGE2 : HEDGE, { seed: i + 80, clump: 7 });
});

/** Camada fixa do bosque. `cage` é a casa da jaula, que é desenhada à parte. */
export function drawForestStatic(context, grid, columns, rows, cage) {
  const width = columns * TILE_SIZE, height = rows * TILE_SIZE;
  drawForestGroundDetails(context, grid, columns, rows);
  const each = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) if (grid[y * columns + x] === WALL || (grid[y * columns + x] === CRATE && !(cage?.x === x && cage?.y === y))) paint(grid[y * columns + x], x * TILE_SIZE, y * TILE_SIZE, x, y); };
  each((tile, left, top) => castShadow(context, left + 23, top + 35, tile === WALL ? 23 : 20, 7, 0.4));
  context.fillStyle = "rgba(6,12,34,.34)"; context.fillRect(TILE_SIZE, TILE_SIZE, width - TILE_SIZE * 2, 7);
  borderTop(width).draw(context, 0, 0);
  each((tile, left, top, x, y) => { if (tile === WALL) place(context, pillar(Math.floor(hash(x * 1.9, y * 3.7) * 3)), left, top); else place(context, stump(Math.floor(hash(x * 2.3, y * 4.1) * 3)), left, top); });
  borderSide(height, false).draw(context, -4, 0);
  borderSide(height, true).draw(context, width - 46, 0);
  layer(context, borderBottom(width), 0, height - 54, height - TILE_SIZE);
}

// --- Camada animada: feixes de luz, vagalumes, folhas e vinheta ---

let glowDot = null;
function fireflyGlow() {
  if (glowDot) return glowDot;
  const [canvas, context] = makeCanvas(24, 24);
  const gradient = context.createRadialGradient(12, 12, 0, 12, 12, 12);
  gradient.addColorStop(0, "rgba(214,255,140,.95)");
  gradient.addColorStop(0.3, "rgba(170,255,120,.4)");
  gradient.addColorStop(1, "rgba(120,255,160,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 24, 24);
  glowDot = canvas;
  return canvas;
}

const vignettes = new Map();
function vignette(width, height) {
  const key = `${width}x${height}`;
  if (vignettes.has(key)) return vignettes.get(key);
  const [canvas, context] = makeCanvas(width, height);
  const gradient = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.38, width / 2, height / 2, Math.max(width, height) * 0.72);
  gradient.addColorStop(0, "rgba(2,8,14,0)");
  gradient.addColorStop(1, "rgba(2,8,14,.55)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  vignettes.set(key, canvas);
  return canvas;
}

const FIREFLIES = Array.from({ length: 16 }, (_, index) => ({
  x: 0.1 + hash(index, 1) * 0.8, y: 0.12 + hash(index, 2) * 0.76,
  rx: 18 + hash(index, 3) * 40, ry: 12 + hash(index, 4) * 28,
  speed: 0.25 + hash(index, 5) * 0.4, phase: hash(index, 6) * 10, blink: 1.2 + hash(index, 7) * 1.8,
}));
const LEAVES_FALLING = Array.from({ length: 9 }, (_, index) => ({
  x: hash(index, 11), speed: 18 + hash(index, 12) * 16, phase: hash(index, 13) * 40,
  drift: 10 + hash(index, 14) * 18, color: ["#3b875a", "#5aa56a", "#b6a64a", "#8fd08a"][index % 4],
}));

export function drawForestAmbience(context, width, height, time, { reducedMotion = false } = {}) {
  const t = reducedMotion ? 0 : time;
  context.save();
  // Feixes de luz da lua passando entre as copas.
  context.globalCompositeOperation = "lighter";
  for (let beam = 0; beam < 3; beam += 1) {
    const baseX = width * (0.2 + beam * 0.3) + Math.sin(t * 0.25 + beam * 2) * 18;
    const alpha = 0.05 + Math.sin(t * 0.5 + beam) * 0.02;
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `rgba(150,235,255,${alpha + 0.03})`);
    gradient.addColorStop(1, "rgba(150,235,255,0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(baseX, 0);
    context.lineTo(baseX + 46, 0);
    context.lineTo(baseX - 40, height);
    context.lineTo(baseX - 120, height);
    context.closePath();
    context.fill();
  }
  // Vagalumes.
  const glow = fireflyGlow();
  for (const fly of FIREFLIES) {
    const brightness = Math.max(0, Math.sin(t * fly.blink + fly.phase));
    if (brightness < 0.08) continue;
    const fx = fly.x * width + Math.sin(t * fly.speed + fly.phase) * fly.rx;
    const fy = fly.y * height + Math.sin(t * fly.speed * 1.7 + fly.phase * 2) * fly.ry;
    context.globalAlpha = brightness;
    context.drawImage(glow, Math.round(fx - 12), Math.round(fy - 12));
    px(context, "#f4ffc8", fx - 1, fy - 1, 2, 2);
  }
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  // Folhas caindo.
  if (!reducedMotion) {
    for (const leaf of LEAVES_FALLING) {
      const travel = (t * leaf.speed + leaf.phase * leaf.speed) % (height + 40);
      const lx = leaf.x * width + Math.sin((t + leaf.phase) * 1.3) * leaf.drift;
      const ly = travel - 20;
      const flip = Math.floor((t * 3 + leaf.phase) % 3);
      context.globalAlpha = 0.85;
      if (flip === 0) { px(context, leaf.color, lx, ly, 5, 3); px(context, "#1f5a46", lx + 1, ly + 3, 3, 1); }
      else if (flip === 1) { px(context, leaf.color, lx, ly, 3, 3); px(context, leaf.color, lx + 1, ly + 3, 3, 2); }
      else { px(context, leaf.color, lx, ly, 2, 5); }
    }
    context.globalAlpha = 1;
  }
  context.drawImage(vignette(width, height), 0, 0);
  context.restore();
}

