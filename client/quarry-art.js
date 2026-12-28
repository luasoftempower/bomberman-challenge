// Fase 3 (Pedreira Elétrica): arte da arena, golens, pedrinhas e itens da recompensa.
// Tudo em pixel art procedural, na mesma paleta azul-arroxeada da pedreira da ilha.
import { TILE_SIZE } from "../shared/constants.js";
import { PIXEL_ICONS } from "./components/pixel-icons.js";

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

const OUTLINE = "#05030f";
const SLAB = ["#161b3d", "#1b2350", "#222c60", "#29356f", "#313f7e"];
const STONE = ["#141530", "#1d2042", "#272c58", "#333b70", "#45508e", "#5d6bb0", "#8592d6", "#b8c2f2"];

// --- Chão, pilares, borda e pedras quebráveis ---

/** Laje do chão: pedra escura em placas, com cascalho e rachaduras que brilham. */
export function drawQuarryFloor(context, left, top, x, y) {
  const base = SLAB[1 + Math.floor(hash(x, y) * 2)];
  px(context, base, left, top, TILE_SIZE, TILE_SIZE);
  // Cada casa é uma placa com bisel claro em cima e junta escura embaixo.
  px(context, SLAB[3], left + 1, top + 1, 38, 2);
  px(context, SLAB[3], left + 1, top + 1, 2, 36);
  px(context, SLAB[0], left, top + 38, 40, 2);
  px(context, SLAB[0], left + 38, top, 2, 40);
  // Manchas de textura em blocos de 2px.
  for (let i = 0; i < 9; i += 1) {
    const sx = 4 + Math.floor(hash(x * 3 + i, y) * 32);
    const sy = 4 + Math.floor(hash(x, y * 5 + i) * 32);
    px(context, hash(i, x + y) > 0.5 ? SLAB[0] : SLAB[3], left + sx, top + sy, 2, 2);
  }
  // Cascalho com sombra.
  if (hash(x * 7, y * 2) > 0.45) {
    const sx = 6 + Math.floor(hash(x, y * 9) * 24), sy = 8 + Math.floor(hash(x * 9, y) * 22);
    px(context, OUTLINE, left + sx, top + sy + 2, 5, 2);
    px(context, STONE[4], left + sx, top + sy, 4, 3);
    px(context, STONE[6], left + sx, top + sy, 2, 1);
  }
  // Rachadura elétrica em algumas placas.
  if (hash(x * 1.7, y * 2.3) > 0.72) {
    const color = hash(x, y * 3) > 0.5 ? "#4ff3ff" : "#ffe14d";
    let cx = left + 8 + Math.floor(hash(x, y + 1) * 20), cy = top + 6;
    for (let k = 0; k < 7; k += 1) {
      px(context, "#0f2a4a", cx, cy + 2, 2, 2);
      px(context, color, cx, cy, 2, 4);
      cy += 4;
      cx += hash(k, x * y + 3) > 0.5 ? 2 : -2;
    }
  }
  // Brilhos azuis como no chão da ilha.
  if (hash(x * 13, y * 11) > 0.6) px(context, "#6fd8ff", left + 6 + Math.floor(hash(y, x * 2) * 28), top + 6 + Math.floor(hash(x * 2, y) * 28), 2, 2);
}

/** Pilar indestrutível: bloco de pedra facetado com veio elétrico e cristal. */
export function drawQuarryPillar(context, left, top, x, y) {
  const variant = Math.floor(hash(x * 1.9, y * 3.7) * 3);
  const vein = variant === 1 ? "#ffe14d" : "#4ff3ff";
  // Sombra.
  context.fillStyle = "rgba(0,0,0,.5)";
  context.fillRect(left + 4, top + 34, 36, 6);
  // Massa (topo visível de 12px e face de frente).
  px(context, OUTLINE, left + 2, top + 2, 36, 36);
  px(context, STONE[5], left + 4, top + 4, 32, 12); // topo
  px(context, STONE[6], left + 4, top + 4, 32, 2);
  px(context, STONE[7], left + 6, top + 6, 10, 2);
  px(context, STONE[3], left + 4, top + 16, 32, 20); // face
  px(context, STONE[2], left + 26, top + 16, 10, 20); // lado na sombra
  px(context, STONE[1], left + 4, top + 32, 32, 4);
  px(context, OUTLINE, left + 4, top + 16, 32, 2); // aresta
  // Veio elétrico em zigue-zague na face.
  let cx = left + 12 + variant * 4, cy = top + 18;
  while (cy < top + 32) {
    px(context, "#0f2a4a", cx + 2, cy, 2, 4);
    px(context, vein, cx, cy, 2, 4);
    cy += 4;
    cx += hash(cx, cy) > 0.5 ? 2 : -2;
  }
  // Cristal no topo.
  const crystalX = left + (variant === 2 ? 26 : 22);
  px(context, OUTLINE, crystalX - 2, top - 2, 8, 14);
  px(context, vein === "#ffe14d" ? "#b0701b" : "#1b8fb0", crystalX, top, 4, 10);
  px(context, vein, crystalX, top, 2, 8);
  px(context, "#ffffff", crystalX, top, 2, 2);
}

/** Borda da arena: paredão de rocha do penhasco. */
export function drawQuarryBoundary(context, left, top, x, y) {
  context.save();
  context.beginPath();
  context.rect(left, top, TILE_SIZE, TILE_SIZE);
  context.clip();
  px(context, OUTLINE, left, top, TILE_SIZE, TILE_SIZE);
  // Blocos de pedra empilhados, alternando como tijolos grosseiros.
  for (let row = 0; row < 2; row += 1) {
    const shift = (y * 2 + row) % 2 ? 10 : 0;
    for (let col = -1; col < 2; col += 1) {
      const bx = left + col * 20 + shift, by = top + row * 20;
      const light = hash(x * 3 + col, y * 5 + row);
      px(context, light > 0.5 ? STONE[2] : STONE[1], bx + 1, by + 1, 18, 18);
      px(context, STONE[3], bx + 1, by + 1, 18, 3);
      px(context, STONE[0], bx + 1, by + 15, 18, 4);
      if (light > 0.86) {
        px(context, "#1b8fb0", bx + 8, by + 6, 2, 8);
        px(context, "#4ff3ff", bx + 8, by + 6, 2, 3);
      }
    }
  }
  context.restore();
}

// Rocha quebrável: mais clara e arredondada que os pilares, para ler de longe.
const ROCK_ROWS = [
  "....kkkkkk......",
  "..kkLLLLllkk....",
  ".kLLLLllllllk...",
  ".kLLllllllmmkk..",
  "kLLlllllllmmmmk.",
  "kLlllllllmmmmmk.",
  "kllllllllmmmmmmk",
  "kllllllllmmmmmdk",
  "kmllllllllmmmddk",
  ".kmmlllllmmmddk.",
  ".kmmmmmmmmmddk..",
  "..kkddddddddk...",
  "....kkkkkkkk....",
];
const ROCK_PALETTE = { k: OUTLINE, L: "#b3aad6", l: "#7c73a8", m: "#5a5288", d: "#3b345f" };
let rockSprite = null;
function quarryRockSprite() {
  if (rockSprite) return rockSprite;
  const [canvas, context] = makeCanvas(32, 26);
  ROCK_ROWS.forEach((row, ry) => [...row].forEach((cell, rx) => {
    if (ROCK_PALETTE[cell]) px(context, ROCK_PALETTE[cell], rx * 2, ry * 2, 2, 2);
  }));
  rockSprite = canvas;
  return canvas;
}

/** Rocha quebrável: pedra redonda rachada, com veio que brilha. */
export function drawQuarryRock(context, left, top, x, y) {
  const variant = Math.floor(hash(x * 2.7, y * 1.3) * 3);
  context.fillStyle = "rgba(0,0,0,.45)";
  context.beginPath(); context.ellipse(left + 21, top + 34, 16, 4, 0, 0, Math.PI * 2); context.fill();
  const flip = variant === 1;
  context.save();
  if (flip) { context.translate(left * 2 + 40, 0); context.scale(-1, 1); }
  context.drawImage(quarryRockSprite(), left + 4, top + 9);
  context.restore();
  // Rachaduras.
  px(context, OUTLINE, left + 18, top + 16, 2, 6);
  px(context, OUTLINE, left + 20, top + 22, 4, 2);
  px(context, OUTLINE, left + 12, top + 24, 2, 4);
  // Veio elétrico.
  const vein = variant === 0 ? "#ffe14d" : "#4ff3ff";
  px(context, vein, left + 12, top + 16, 2, 2);
  px(context, vein, left + 14, top + 18, 2, 2);
  px(context, vein, left + 12, top + 20, 2, 2);
  if (variant === 2) { px(context, "#4ff3ff", left + 28, top + 20, 2, 4); px(context, "#bffcff", left + 28, top + 20, 2, 1); }
}

// --- Golens ---

/** Cada linha traz só as colunas 0..7; a coluna 7 é o eixo e o resto é espelhado. */
const mirror = (rows) => rows.map((half) => half + [...half.slice(0, -1)].reverse().join(""));
const SCALE = 2;

const GOLEM_TOP = [
  "......kk",
  ".....kcC",
  "....kkcc",
  "..kkkSSS",
  ".kSSSSSS",
  ".kSsEess",
  ".kssssss",
  "kkkdssvs",
  "kSSkssvs",
  "kSskdvss",
  "kssksvss",
  "kkkkdsss",
  "..kddsss",
];
const GOLEM_FRAMES = [
  mirror([...GOLEM_TOP, "..kSSkkk", "..kssk..", "..kkkk.."]),
  mirror([...GOLEM_TOP, "...kSSkk", "...kssk.", "...kkkk."]),
];
const backView = (rows) => rows.map((row) => row.replace(/[Ee]/g, "s"));

export const GOLEM_PALETTES = {
  golem: { k: OUTLINE, S: "#8592d6", s: "#45508e", d: "#272c58", c: "#4ff3ff", C: "#e8ffff", E: "#ffe14d", e: "#ff9d2e", v: "#4ff3ff" },
  crystal: { k: OUTLINE, S: "#c4a2f0", s: "#6a4aa8", d: "#3a2766", c: "#ff7ad9", C: "#ffe0f6", E: "#4ff3ff", e: "#1b8fb0", v: "#ffe14d" },
};

const spriteCache = new Map();
function spriteCanvas(key, rows, palette) {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const [canvas, context] = makeCanvas(rows[0].length * SCALE, rows.length * SCALE);
  rows.forEach((row, y) => [...row].forEach((cell, x) => {
    const color = palette[cell];
    if (color) px(context, color, x * SCALE, y * SCALE, SCALE, SCALE);
  }));
  spriteCache.set(key, canvas);
  return canvas;
}

const whitePalette = (palette) => Object.fromEntries(Object.keys(palette).map((key) => [key, "#ffffff"]));

/** Ícone do golem para a barra lateral e o placar. */
export function golemIconCanvas(type = "golem") {
  return spriteCanvas(`${type}-0-f`, GOLEM_FRAMES[0], GOLEM_PALETTES[type] || GOLEM_PALETTES.golem);
}

/**
 * Desenha um golem. Enquanto prepara o arremesso ele treme, pisca e ergue
 * uma pedrinha sobre a cabeça.
 */
export function drawGolem(context, golem, time) {
  const palette = GOLEM_PALETTES[golem.type] || GOLEM_PALETTES.golem;
  const x = Math.round(golem.x), y = Math.round(golem.y);
  if (golem.dying) {
    // Morte arcade: pisca branco e desmorona em pedaços que se espalham.
    const progress = Math.min(1, golem.dying / 0.7);
    if (progress < 0.35) {
      const sprite = spriteCanvas(`${golem.type}-0-w`, GOLEM_FRAMES[0], whitePalette(palette));
      context.drawImage(sprite, x - sprite.width / 2, y - sprite.height / 2 - 2);
      return;
    }
    const spread = (progress - 0.35) * 40;
    context.globalAlpha = 1 - progress;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + golem.id;
      const fx = x + Math.cos(angle) * spread, fy = y + Math.sin(angle) * spread * 0.6 + spread * 0.3;
      px(context, OUTLINE, fx - 3, fy - 3, 7, 7);
      px(context, i % 3 === 0 ? palette.c : palette.s, fx - 2, fy - 2, 5, 5);
    }
    context.globalAlpha = 1;
    return;
  }
  // Sombra.
  context.fillStyle = "rgba(0,0,0,.45)";
  context.beginPath();
  context.ellipse(x, y + 14, 13, 4, 0, 0, Math.PI * 2);
  context.fill();
  // Aura elétrica do cristal.
  const charging = golem.windup > 0;
  const pulse = charging ? 0.38 : 0.16 + Math.sin(time * 4 + golem.id * 2) * 0.06;
  const aura = context.createRadialGradient(x, y - 4, 0, x, y - 4, 24);
  const auraColor = golem.type === "crystal" ? "255,122,217" : "79,243,255";
  aura.addColorStop(0, `rgba(${auraColor},${pulse})`);
  aura.addColorStop(1, `rgba(${auraColor},0)`);
  context.fillStyle = aura;
  context.fillRect(x - 24, y - 28, 48, 48);

  const moving = Boolean(golem.target);
  const frame = moving ? Math.floor(time * 6 + golem.id) % 2 : 0;
  const back = golem.dir === "up";
  const flash = charging && Math.floor(time * 14) % 2 === 0;
  const rows = back ? backView(GOLEM_FRAMES[frame]) : GOLEM_FRAMES[frame];
  const sprite = spriteCanvas(`${golem.type}-${frame}-${back ? "b" : "f"}-${flash ? "w" : "n"}`, rows, flash ? { ...palette, S: "#ffffff", s: palette.S } : palette);
  const shake = charging ? (Math.floor(time * 30) % 2 ? 1 : -1) : 0;
  const bob = moving ? frame : 0;
  context.drawImage(sprite, x - sprite.width / 2 + shake, y - sprite.height / 2 - 2 - bob);

  if (charging) {
    // Pedrinha erguida, pronta para o arremesso.
    const lift = 6 + Math.round((1 - golem.windup / golem.windupTotal) * 6);
    drawPebbleSprite(context, x, y - 22 - lift, golem.type);
    const blink = Math.floor(time * 8) % 2;
    px(context, OUTLINE, x - 3, y - 50 - lift, 6, 11);
    px(context, blink ? "#ff4d6d" : "#ffd24d", x - 1, y - 49 - lift, 2, 6);
    px(context, blink ? "#ff4d6d" : "#ffd24d", x - 1, y - 42 - lift, 2, 2);
  }
}

function drawPebbleSprite(context, x, y, type) {
  const glow = type === "crystal" ? "#ff7ad9" : "#4ff3ff";
  px(context, OUTLINE, x - 4, y - 3, 8, 7);
  px(context, OUTLINE, x - 3, y - 4, 6, 9);
  px(context, STONE[4], x - 3, y - 3, 6, 6);
  px(context, STONE[6], x - 3, y - 3, 3, 2);
  px(context, STONE[2], x + 1, y + 1, 2, 2);
  px(context, glow, x, y - 1, 2, 2);
}

/** Pedrinha voando, com rastro de faíscas. */
export function drawPebble(context, pebble, time) {
  const glow = pebble.type === "crystal" ? "rgba(255,122,217," : "rgba(79,243,255,";
  for (let k = 1; k <= 3; k += 1) {
    const tx = pebble.x - pebble.vx * 0.028 * k, ty = pebble.y - pebble.vy * 0.028 * k;
    context.fillStyle = `${glow}${0.5 - k * 0.13})`;
    context.fillRect(Math.round(tx) - 2, Math.round(ty) - 2, 4, 4);
  }
  // Sombra no chão um pouco abaixo (a pedra voa).
  context.fillStyle = "rgba(0,0,0,.35)";
  context.fillRect(Math.round(pebble.x) - 3, Math.round(pebble.y) + 10, 6, 2);
  const spin = Math.floor(time * 16) % 2;
  drawPebbleSprite(context, Math.round(pebble.x), Math.round(pebble.y) - spin, pebble.type);
}

// --- Itens da recompensa ---

const REWARD_PIXELS = { capacitor: PIXEL_ICONS.capacitor, rod: PIXEL_ICONS.rod };

/** Item da recompensa parado no chão: sobe e desce, com brilho e estrelinhas. */
export function drawReward(context, reward, time) {
  if (reward.collected) return;
  const cx = (reward.x + 0.5) * TILE_SIZE, cy = (reward.y + 0.5) * TILE_SIZE;
  const appear = Math.min(1, reward.age / 0.6);
  const bob = Math.round(Math.sin(time * 4 + reward.x) * 3);
  // Raio de luz que "entrega" o item.
  if (reward.age < 0.8) {
    context.fillStyle = `rgba(255,241,160,${0.7 * (1 - reward.age / 0.8)})`;
    context.fillRect(cx - 6, 0, 12, cy);
  }
  const glow = context.createRadialGradient(cx, cy - 4, 0, cx, cy - 4, 26);
  glow.addColorStop(0, `rgba(255,225,77,${0.35 * appear})`);
  glow.addColorStop(1, "rgba(255,225,77,0)");
  context.fillStyle = glow;
  context.fillRect(cx - 26, cy - 30, 52, 52);
  context.fillStyle = "rgba(0,0,0,.4)";
  context.fillRect(cx - 9, cy + 12, 18, 3);
  const { rows, colors } = REWARD_PIXELS[reward.kind];
  const sprite = spriteCanvas(`reward-${reward.kind}`, rows, colors);
  const size = Math.round(sprite.width * 1.25 * appear);
  if (size > 0) context.drawImage(sprite, Math.round(cx - size / 2), Math.round(cy - size / 2 - 4 + bob), size, size);
  // Estrelinhas girando em volta.
  for (let i = 0; i < 3; i += 1) {
    const angle = time * 2.4 + (i / 3) * Math.PI * 2;
    const sx = cx + Math.cos(angle) * 18, sy = cy - 4 + Math.sin(angle) * 10;
    if (Math.floor(time * 8 + i) % 3 === 0) continue;
    px(context, "#fff7b2", sx - 1, sy - 3, 2, 6);
    px(context, "#fff7b2", sx - 3, sy - 1, 6, 2);
  }
}

// --- Ambiente: faíscas no ar e um clarão de raio de vez em quando ---

const SPARKS = Array.from({ length: 14 }, (_, index) => ({
  x: hash(index, 21), y: hash(index, 22), speed: 10 + hash(index, 23) * 18, phase: hash(index, 24) * 20,
  color: index % 3 === 0 ? "#ffe14d" : "#4ff3ff",
}));

export function drawQuarryAmbience(context, width, height, time, { reducedMotion = false } = {}) {
  const t = reducedMotion ? 0 : time;
  for (const spark of SPARKS) {
    const y = (spark.y * height - ((t * spark.speed + spark.phase * 10) % height) + height) % height;
    const x = spark.x * width + Math.sin(t * 2 + spark.phase) * 6;
    if (!reducedMotion && Math.floor(t * 6 + spark.phase) % 4 === 0) continue;
    px(context, spark.color, x, y, 2, 2);
  }
  if (reducedMotion) return;
  // Clarão rápido a cada ~7s, como um raio caindo na pedreira.
  const cycle = time % 7;
  if (cycle < 0.08 || (cycle > 0.16 && cycle < 0.22)) {
    context.fillStyle = "rgba(200,240,255,.12)";
    context.fillRect(0, 0, width, height);
  }
}
