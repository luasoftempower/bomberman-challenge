// Arte da missão "Peixes Faiscantes": o lago do Parque de Ampéria numa manhã de sol, os peixes,
// a tina do Guarda Bento e o Bagrão. Mesma escala das outras fases: tiles de 40 px, "pixels" de
// 2 px, luz de cima à esquerda e contorno escuro.
import { CRATE, EMPTY, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { drawGuard, drawVillager, pixelEllipse, textSprite } from "./plaza-art.js";

const T = TILE_SIZE;
const OUT = "#0d0b1e";
const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const lerp = (a, b, p) => a + (b - a) * p;

// ------------------------------------------------------------------ parque (camada fixa)

function drawGrass(context, left, top, x, y) {
  px(context, (x + y) % 2 ? "#3f9858" : "#459f5c", left, top, T, T);
  for (let i = 0; i < 9; i += 1) {
    const gx = left + Math.floor(hash(x * 9 + i, y * 5) * 18) * 2, gy = top + Math.floor(hash(x * 3, y * 11 + i) * 18) * 2;
    px(context, i % 3 ? "#5db46a" : "#32804d", gx, gy, 2, 4);
    if (i % 3 === 0) px(context, "#94d988", gx + 2, gy + 2, 2, 2);
  }
  if (hash(x + 4, y * 3) > 0.7) { const fx = left + 8 + Math.floor(hash(x, y) * 10) * 2, fy = top + 10; px(context, "#fff4e2", fx - 2, fy, 6, 2); px(context, "#fff4e2", fx, fy - 2, 2, 6); px(context, "#ffe14d", fx, fy, 2, 2); }
}

/** Caminho de pedras claras com grama nas juntas. */
function drawPath(context, left, top, x, y) {
  px(context, "#6f9a63", left, top, T, T);
  const flip = hash(x * 5, y * 7) > 0.5;
  const stones = flip ? [[1, 1, 22, 18], [25, 1, 14, 18], [1, 21, 14, 18], [17, 21, 22, 18]] : [[1, 1, 14, 18], [17, 1, 22, 18], [1, 21, 22, 18], [25, 21, 14, 18]];
  stones.forEach(([sx, sy, w, h], i) => {
    const tone = ["#d8cdb4", "#cfc3a8", "#e0d6bf", "#c8bb9f"][Math.floor(hash(x * 4 + i, y * 9) * 4)];
    px(context, "#948870", left + sx, top + sy, w, h);
    px(context, tone, left + sx, top + sy, w - 2, h - 2);
    px(context, "#f2ead8", left + sx, top + sy, w - 4, 2);
    px(context, "#f2ead8", left + sx, top + sy, 2, h - 4);
    if (hash(x * 7 + i, y) > 0.6) { px(context, "#b3a78c", left + sx + 5, top + sy + 8, 6, 2); px(context, "#b3a78c", left + sx + 9, top + sy + 10, 4, 2); }
  });
  if (hash(x * 2 + 1, y * 13) > 0.72) { px(context, "#3f9858", left + 15, top + 17, 6, 4); px(context, "#73c966", left + 17, top + 15, 2, 4); }
}

/** Água funda com borda de pedra só nos lados que encostam em terra. */
function drawWaterTile(context, grid, columns, left, top, x, y) {
  const water = (dx, dy) => grid[(y + dy) * columns + x + dx] === VOID;
  px(context, "#1b7fa6", left, top, T, T);
  for (let i = 0; i < 4; i += 1) {
    const wx = left + Math.floor(hash(x * 3 + i, y * 5) * 15) * 2, wy = top + Math.floor(hash(x, y * 7 + i) * 18) * 2;
    px(context, i % 2 ? "#176f96" : "#2391b8", wx, wy, 10, 2);
  }
  if (!water(0, -1)) { px(context, OUT, left, top, T, 2); px(context, "#7d8a98", left, top + 2, T, 8); px(context, "#aab6c2", left, top + 2, T, 2); px(context, "#525e70", left, top + 8, T, 2); px(context, "#125a7e", left, top + 10, T, 6); for (let i = 0; i < 4; i += 1) px(context, "#525e70", left + 4 + i * 10, top + 2, 2, 6); }
  if (!water(0, 1)) { px(context, "#aab6c2", left, top + 34, T, 4); px(context, "#dfe7ee", left, top + 34, T, 2); px(context, OUT, left, top + 38, T, 2); for (let i = 0; i < 4; i += 1) px(context, "#7d8a98", left + 7 + i * 10, top + 34, 2, 4); }
  if (!water(-1, 0)) { px(context, OUT, left, top, 2, T); px(context, "#aab6c2", left + 2, top, 4, T); px(context, "#dfe7ee", left + 2, top, 2, T); px(context, "#125a7e", left + 6, top + (water(0, -1) ? 0 : 10), 4, water(0, -1) ? T : 24); }
  if (!water(1, 0)) { px(context, OUT, left + 38, top, 2, T); px(context, "#8f9dab", left + 34, top, 4, T); px(context, "#c4ced8", left + 34, top, 2, T); }
}

/** Poste de jardim com lanterna de energia. */
function drawLantern(context, left, top) {
  drawBushBase(context, left, top);
  px(context, OUT, left + 16, top - 2, 8, 28); px(context, "#66728f", left + 18, top - 2, 4, 26); px(context, "#bcc6da", left + 18, top - 2, 2, 26);
  px(context, OUT, left + 9, top - 18, 22, 18); px(context, "#ffe07a", left + 11, top - 14, 18, 12); px(context, "#fff7de", left + 13, top - 12, 8, 6);
  px(context, OUT, left + 7, top - 20, 26, 5); px(context, "#47516e", left + 9, top - 19, 22, 2); px(context, OUT, left + 19, top - 16, 2, 14);
}
function drawBushBase(context, left, top) {
  pixelEllipse(context, left + 22, top + 34, 18, 5, "rgba(10,30,30,.35)");
  pixelEllipse(context, left + 20, top + 25, 18, 13, OUT);
  pixelEllipse(context, left + 20, top + 25, 16, 11, "#27703f");
  pixelEllipse(context, left + 17, top + 21, 11, 7, "#4aa954");
  for (const [dx, dy, color] of [[8, 22, "#ff86d6"], [26, 28, "#ffe073"], [30, 20, "#ff86d6"], [13, 31, "#fff4e2"]]) { px(context, color, left + dx, top + dy, 4, 4); px(context, "#ffffff", left + dx, top + dy, 2, 2); }
}
/** Vaso de flores (quebrável). */
function drawPlanter(context, left, top) {
  px(context, "rgba(10,30,30,.35)", left + 6, top + 34, 32, 4);
  px(context, OUT, left + 5, top + 15, 30, 22); px(context, "#c96a3c", left + 7, top + 17, 26, 18); px(context, "#ef9a62", left + 7, top + 17, 4, 18); px(context, "#96452a", left + 27, top + 17, 6, 18);
  px(context, OUT, left + 3, top + 12, 34, 8); px(context, "#e57a30", left + 5, top + 14, 30, 4); px(context, "#ffb27a", left + 5, top + 14, 30, 2);
  pixelEllipse(context, left + 20, top + 8, 16, 10, OUT); pixelEllipse(context, left + 20, top + 8, 14, 8, "#358c48"); pixelEllipse(context, left + 17, top + 5, 8, 4, "#73c966");
  for (const [dx, dy, color] of [[9, 4, "#ffe073"], [19, 0, "#ff86d6"], [28, 5, "#fff4e2"], [17, 9, "#e04a50"], [25, 11, "#ffe073"]]) { px(context, color, left + dx - 2, top + dy, 6, 2); px(context, color, left + dx, top + dy - 2, 2, 6); px(context, "#fff7de", left + dx, top + dy, 2, 2); }
}
/** Caixote de ração de peixe (quebrável). */
function drawFeedCrate(context, left, top) {
  px(context, "rgba(10,30,30,.35)", left + 6, top + 34, 32, 4);
  px(context, OUT, left + 3, top + 4, 34, 33); px(context, "#93603f", left + 5, top + 6, 30, 29); px(context, "#d8a876", left + 5, top + 6, 30, 4);
  for (const dy of [12, 20, 28]) { px(context, "#b88152", left + 5, top + dy, 30, 6); px(context, "#6e4232", left + 5, top + dy + 6, 30, 2); }
  px(context, "#b88152", left + 5, top + 6, 4, 29); px(context, "#6e4232", left + 31, top + 6, 4, 29);
  px(context, OUT, left + 10, top + 13, 20, 14); px(context, "#fff4e2", left + 11, top + 14, 18, 12);
  px(context, "#2f88d6", left + 16, top + 17, 9, 6); px(context, "#2f88d6", left + 13, top + 16, 3, 8); px(context, OUT, left + 22, top + 18, 2, 2);
}

/** Camada fixa: gramado em volta, caminhos, tanques, vasos e lanternas. */
export function drawPondStatic(context, grid, columns, rows) {
  const each = (paint) => { for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  const edge = (x, y) => !x || !y || x === columns - 1 || y === rows - 1;
  each((tile, left, top, x, y) => {
    if (edge(x, y)) drawGrass(context, left, top, x, y);
    else if (tile === VOID) drawWaterTile(context, grid, columns, left, top, x, y);
    else drawPath(context, left, top, x, y);
  });
  // Cerca viva baixa entre o gramado e o caminho, com abertura em frente à tina.
  const hedge = (x, y, w, h) => {
    px(context, OUT, x - 2, y - 2, w + 4, h + 4); px(context, "#27703f", x, y, w, h); px(context, "#4aa954", x, y, w, 4);
    for (let i = 0; i < w; i += 6) for (let j = 4; j < h; j += 6) px(context, (i + j) % 4 ? "#1d5238" : "#73c966", x + i, y + j, 2, 2);
  };
  hedge(T - 10, T - 12, (columns - 2) * T + 20, 10);
  hedge(T - 10, T - 2, 8, (rows - 2) * T + 4);
  hedge((columns - 1) * T + 2, T - 2, 8, (rows - 2) * T + 4);
  hedge(T - 10, (rows - 1) * T + 2, 4 * T, 8);
  hedge(8 * T + 10, (rows - 1) * T + 2, 4 * T, 8);
  each((tile, left, top, x, y) => { if (!edge(x, y) && tile === EMPTY && y > 1 && [WALL, CRATE].includes(grid[(y - 1) * columns + x])) px(context, "rgba(20,40,40,.2)", left, top, T, 6); });
  each((tile, left, top, x, y) => {
    if (edge(x, y)) return;
    if (tile === WALL) drawLantern(context, left, top);
    else if (tile === CRATE) (hash(x * 5 + 2, y * 11 + 3) > 0.45 ? drawPlanter : drawFeedCrate)(context, left, top);
  });
}

// ------------------------------------------------------------------ peixes

const KOI_ROWS = ["kk...kkkkkk....", "kOk.kOOWWOOkk..", "kOOkOLWWWOOOOk.", ".kOOOOOWWOOeOOk", ".kOOOOOOWOOOOOk", "kOOkOOOOOWWWOk.", "kOk.kwwwWWWkk..", "kk...kkkkkk...."];
const TETRA_ROWS = ["k....kkkkk.....", "kOk.kOOOOOkk...", ".kOkLLLLLLLOkk.", ".kOOWWWWWWWeOOk", ".kOOOOOOOOOOOk.", ".kOkwwwwwwwkk..", "kOk.kwwwwkk....", "k....kkkk......"];
const PUFFER_ROWS = ["....k.k.k......", "...kkkkkkkk....", "..kOOLLLOOOk...", "k.kOLLOOOOOOk..", "kkOOOOOOOeWOOk.", "kOOOWOOOOeeOOk.", "kkOOOOWOOOOmmk.", "k.kWWWWWWWWWk..", "..kWWwWWwWWk...", "...kkwwwwkk....", "....k.kk.k....."];
const FISH_LOOK = {
  koi: { rows: KOI_ROWS, colors: [{ O: "#ff8a3d", L: "#ffd08a", W: "#fff4e2", w: "#e2b48c" }, { O: "#e04a50", L: "#ff9a8e", W: "#fff4e2", w: "#e2b4ac" }, { O: "#f0c238", L: "#fff0a0", W: "#ffffff", w: "#dcc890" }] },
  tetra: { rows: TETRA_ROWS, colors: [{ O: "#2f6ae0", L: "#7cf0ff", W: "#e2ffff", w: "#ff5a7a" }] },
  puffer: { rows: PUFFER_ROWS, colors: [{ O: "#a06ae0", L: "#d0a8ff", W: "#fff4e2", w: "#d8c4e8", m: "#5a1030" }] },
};

export function drawSparks(context, cx, cy, time, amount, radius) {
  const frame = Math.floor(time * 12);
  for (let i = 0; i < amount; i += 1) {
    const a = hash(i, frame >> 1) * Math.PI * 2, r = radius + hash(i + 9, frame) * 8;
    let sx = cx + Math.cos(a) * r, sy = cy + Math.sin(a) * r;
    for (let s = 0; s < 3; s += 1) { px(context, s === 1 ? "#ffffff" : i % 2 ? "#4ff3ff" : "#ffe14d", sx, sy, 2, 4); sx += hash(i, frame + s) > 0.5 ? 3 : -3; sy += 3; }
  }
}

function fishImage(entry) {
  const look = FISH_LOOK[entry.type], variant = entry.type === "koi" ? (entry.id - 1) % look.colors.length : 0;
  return textSprite(`pond-${entry.type}-${variant}`, look.rows, { k: OUT, e: OUT, ...look.colors[variant] });
}

function paintFish(context, entry, x, y, { angle = 0, scale = 1, alpha = 1, white = false } = {}) {
  const image = fishImage(entry);
  context.save();
  context.globalAlpha = alpha;
  context.translate(Math.round(x), Math.round(y));
  context.rotate(angle);
  context.scale(entry.flip * scale, scale);
  if (white) context.filter = "brightness(2.2)";
  context.drawImage(image, -image.width / 2, -image.height / 2);
  context.restore();
}

/** Ícone do peixe para a lista lateral. */
export const fishIconCanvas = (index, type) => fishImage({ id: index + 1, type });

function drawRing(context, x, y, r, alpha) {
  context.strokeStyle = `rgba(226,250,255,${alpha.toFixed(2)})`;
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2);
  context.stroke();
}

// ------------------------------------------------------------------ água, avisos e correntes (por baixo do jogador)

export function dangerTile(context, tile, warn, time, color = "255,225,77") {
  const left = tile.x * T, top = tile.y * T, blink = Math.floor(time * (6 + warn * 10)) % 2;
  px(context, `rgba(${color},${(0.18 + warn * 0.3 + (blink ? 0.12 : 0)).toFixed(2)})`, left + 2, top + 2, T - 4, T - 4);
  const line = blink ? "#fff6a8" : "#f0622e";
  for (const [cx, cy, w, h] of [[2, 2, 8, 2], [2, 2, 2, 8], [30, 2, 8, 2], [36, 2, 2, 8], [2, 36, 8, 2], [2, 30, 2, 8], [30, 36, 8, 2], [36, 30, 2, 8]]) px(context, line, left + cx, top + cy, w, h);
}

function drawLilies(context, stage, time) {
  const pads = [[2.4, 2.4, 0], [10.6, 3.5, 1], [2.5, 8.5, 1], [10.4, 7.5, 0]];
  if (stage.act === 1) pads.push([4.6, 6.4, 1], [8.4, 4.6, 0], [6.5, 6.5, 0]);
  for (const [tx, ty, flower] of pads) {
    const x = tx * T + Math.round(Math.sin(time + tx) * 2), y = ty * T + Math.round(Math.cos(time * 0.8 + ty) * 1.5);
    pixelEllipse(context, x, y + 2, 13, 8, "rgba(8,40,70,.4)");
    pixelEllipse(context, x, y, 12, 7, "#1d5238"); pixelEllipse(context, x, y, 10, 5, "#4aa954"); pixelEllipse(context, x - 2, y - 1, 6, 2, "#94d988");
    px(context, "#1b7fa6", x + 2, y - 1, 10, 2);
    if (flower) { pixelEllipse(context, x - 2, y - 4, 6, 4, "#d548b2"); pixelEllipse(context, x - 2, y - 5, 4, 3, "#ff9ede"); px(context, "#ffe073", x - 3, y - 6, 3, 3); }
  }
}

/** Sombra do Bagrão nadando no lago. */
function drawCatfishShadow(context, x, y, angle, alpha, time) {
  context.save();
  context.translate(Math.round(x), Math.round(y));
  if (Math.cos(angle) < 0) context.scale(-1, 1);
  context.globalAlpha = alpha;
  const wag = Math.round(Math.sin(time * 5) * 5);
  pixelEllipse(context, 0, 0, 42, 19, "#0b3450");
  pixelEllipse(context, 26, 0, 24, 17, "#0b3450");
  pixelEllipse(context, -44, wag / 2, 16, 8, "#0b3450");
  pixelEllipse(context, -58, wag - 8, 9, 7, "#0b3450"); pixelEllipse(context, -58, wag + 8, 9, 7, "#0b3450");
  // A bateria brilhando na barriga.
  const glow = 0.5 + Math.sin(time * 6) * 0.3;
  pixelEllipse(context, 0, 0, 13, 9, `rgba(255,225,77,${glow.toFixed(2)})`);
  context.restore();
}

function drawCurrent(context, boss, time) {
  const { lane } = boss, inhaling = boss.state === "inhale";
  for (const tile of lane.tiles) {
    const left = tile.x * T, top = tile.y * T;
    if (!inhaling) dangerTile(context, tile, boss.warnRatio, time, "79,200,255");
    else px(context, "rgba(98,190,240,.32)", left, top, T, T);
    // Setas/risquinhos correndo para a boca.
    const speed = inhaling ? 90 : 34;
    for (let i = 0; i < 4; i += 1) {
      const travel = T - ((time * speed + i * 11 + tile.x * 7 + tile.y * 13) % T), side = 6 + i * 9;
      if (lane.dir.x) px(context, i % 2 ? "#ffffff" : "#c2ecff", lane.dir.x > 0 ? left + travel : left + T - travel, top + side, inhaling ? 12 : 6, 2);
      else px(context, i % 2 ? "#ffffff" : "#c2ecff", left + side, lane.dir.y > 0 ? top + travel : top + T - travel, 2, inhaling ? 12 : 6);
    }
  }
  if (inhaling) {
    const first = lane.tiles[0];
    dangerTile(context, first, 0.9, time, "255,80,90");
  }
}

export function drawPondFloor(context, grid, columns, rows, stage, time, { reducedMotion = false } = {}) {
  const now = reducedMotion ? 0 : time;
  const shaking = stage.phase === "rumble";
  for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) {
    if (grid[y * columns + x] !== VOID) continue;
    // Reflexos do sol que passeiam pela água.
    for (let i = 0; i < 3; i += 1) {
      const phase = (now * 0.35 + hash(x * 3 + i, y * 7)) % 1, width = Math.round(Math.sin(phase * Math.PI) * 7) * 2;
      if (width > 2) px(context, i ? "#4fb4d4" : "#b9f0fa", x * T + 8 + Math.floor(hash(x, y * 3 + i) * 10) * 2 - width / 4, y * T + 13 + i * 8, width, 2);
    }
  }
  if (stage.act === 2 || shaking) {
    // Água escura e carregada no lago grande.
    px(context, `rgba(14,20,70,${shaking ? Math.min(0.4, stage.phaseTime * 0.15).toFixed(2) : "0.4"})`, 4 * T + 6, 4 * T + 10, 5 * T - 12, 3 * T - 16);
    if (Math.floor(time * 5) % 3 === 0) drawSparks(context, (4.8 + hash(Math.floor(time * 5), 2) * 3.4) * T, (4.6 + hash(3, Math.floor(time * 5)) * 1.8) * T, time, 2, 6);
  }
  drawLilies(context, stage, now);
  for (const entry of stage.fish) {
    if (!["swim", "warn"].includes(entry.state)) continue;
    const warn = entry.state === "warn";
    pixelEllipse(context, entry.x + 3, entry.y + 9, 13, 5, "rgba(8,40,70,.35)");
    paintFish(context, entry, entry.x + (warn ? Math.sin(time * 44) * 1.5 : 0), entry.y + Math.sin(time * 3 + entry.id) * 2, { scale: 0.82, alpha: warn ? 1 : 0.86 });
    if (warn) { drawRing(context, entry.x, entry.y, 14 + ((time * 26) % 12), 0.8); drawSparks(context, entry.x, entry.y, time, 3 + Math.round(entry.warnRatio * 4), 14); }
    else if (Math.floor(time * 3 + entry.id * 1.7) % 5 === 0) drawSparks(context, entry.x, entry.y, time, 2, 10);
  }
  for (const entry of stage.fish) if (entry.state === "warn") for (const tile of entry.leap.tiles) dangerTile(context, tile, entry.warnRatio, time);
  if (stage.boss.visible && stage.boss.state === "lurk") {
    const { angle } = stage.boss;
    const grow = shaking ? Math.min(1, stage.phaseTime / 2) : 1;
    drawCatfishShadow(context, 260 + Math.cos(angle) * 46, 220 + Math.sin(angle) * 22, angle + Math.PI / 2, 0.75 * grow, time);
  }
  if (["warn", "inhale"].includes(stage.boss.state) && stage.boss.active) drawCurrent(context, stage.boss, time);
  for (const line of stage.whisks) if (!line.hit) for (const tile of line.tiles) dangerTile(context, tile, line.warn, time);
  for (const drop of stage.drops) {
    dangerTile(context, drop, drop.warn, time);
    pixelEllipse(context, (drop.x + 0.5) * T, (drop.y + 0.5) * T, 4 + drop.warn * 9, 2 + drop.warn * 5, "rgba(10,20,50,.45)");
  }
  for (const shock of stage.shocks) {
    const fade = Math.min(1, (shock.life - shock.age) / 0.2), cx = (shock.x + 0.5) * T, cy = (shock.y + 0.5) * T;
    context.globalAlpha = Math.max(0.15, fade);
    pixelEllipse(context, cx, cy + 3, 18, 13, "rgba(47,136,214,.75)"); pixelEllipse(context, cx - 1, cy + 2, 14, 9, "#62d4f4"); pixelEllipse(context, cx - 3, cy, 7, 3, "#e2ffff");
    drawSparks(context, cx, cy, time + shock.x, 5, 7);
    context.globalAlpha = 1;
  }
  // Onda da virada: uma faixa de espuma que cresce do lago para fora.
  if (stage.waveRatio > 0 && stage.waveRatio < 1) {
    const r = 60 + stage.waveRatio * 260;
    context.lineWidth = 26; context.strokeStyle = `rgba(98,180,238,${(0.75 * (1 - stage.waveRatio)).toFixed(2)})`;
    context.beginPath(); context.ellipse(260, 220, r, r * 0.8, 0, 0, Math.PI * 2); context.stroke();
    context.lineWidth = 6; context.strokeStyle = `rgba(255,255,255,${(1 - stage.waveRatio).toFixed(2)})`;
    context.beginPath(); context.ellipse(260, 220, r + 14, (r + 14) * 0.8, 0, 0, Math.PI * 2); context.stroke();
  }
  // Plateia e tina por baixo do jogador, para nunca escondê-lo.
  drawTub(context, stage, time);
  drawAudience(context, stage, time);
}

// ------------------------------------------------------------------ tina, plateia e guarda

function drawTub(context, stage, time) {
  const x = 260, y = 432;
  const saved = stage.fish.filter((entry) => entry.state === "saved");
  const waiting = stage.fish.some((entry) => entry.state === "carried");
  pixelEllipse(context, x, y + 2, 34, 6, "rgba(10,30,30,.35)");
  px(context, OUT, x - 32, y - 22, 64, 24); px(context, "#8a5a3a", x - 30, y - 20, 60, 20);
  for (let i = 0; i < 6; i += 1) { px(context, "#b88152", x - 30 + i * 10, y - 20, 6, 20); px(context, "#6e4232", x - 22 + i * 10, y - 20, 2, 20); }
  px(context, OUT, x - 32, y - 12, 64, 2); px(context, "#bcc6da", x - 32, y - 11, 64, 4); px(context, "#66728f", x - 32, y - 7, 64, 2);
  pixelEllipse(context, x, y - 22, 33, 8, OUT); pixelEllipse(context, x, y - 22, 31, 6, "#d8a876"); pixelEllipse(context, x, y - 21, 27, 4, "#2391b8"); px(context, "#b9f0fa", x - 14, y - 23, 12, 2);
  saved.forEach((entry, index) => {
    const fx = x - 21 + index * 10.5, bob = Math.sin(time * 2.4 + index) * 2;
    context.save();
    context.beginPath(); context.rect(x - 32, y - 60, 64, 39); context.clip();
    paintFish(context, { ...entry, flip: index % 2 ? -1 : 1 }, fx, y - 25 + bob, { scale: 0.6, angle: (index % 2 ? 1 : -1) * 0.5 });
    context.restore();
  });
  if (waiting) {
    // Seta mostrando onde entregar.
    const ay = 374 + Math.round(Math.abs(Math.sin(time * 5)) * 6), ax = 260;
    dangerTile(context, stage.tub, 0.3, time, "125,255,207");
    for (let i = 0; i < 6; i += 1) { px(context, OUT, ax - 12 + i * 2 - 2, ay + i * 2, 28 - i * 4, 2); px(context, "#7dffcf", ax - 12 + i * 2, ay + i * 2, 24 - i * 4, 2); }
    px(context, OUT, ax - 6, ay - 12, 12, 12); px(context, "#7dffcf", ax - 4, ay - 10, 8, 10);
  }
}

function drawAudience(context, stage, time) {
  const scared = stage.phase === "rumble" || (stage.act === 2 && !stage.cheer);
  for (const [id, x, y] of [["kid", 14, 176], ["elder", 14, 318], ["student", 506, 176], ["jogger", 506, 318]]) drawVillager(context, id, x, y, time, { scared, cheer: stage.cheer });
  const blowing = stage.phase === "playing" && stage.phaseTime < 1.2;
  drawGuard(context, 200, 438, time, { whistle: blowing || stage.phase === "rumble", cheer: stage.cheer, salute: stage.phase === "freed" });
}

// ------------------------------------------------------------------ Bagrão fora d'água

function drawCatfish(context, stage, time) {
  const { boss } = stage;
  const freed = stage.phase === "freed", emerging = stage.phase === "rumble" && stage.phaseTime > 2.2;
  if (!emerging && !freed && (!boss.active || boss.state === "lurk")) return;
  const dir = freed || emerging || ["spit", "whisk"].includes(boss.state) ? { x: 0, y: 0 } : boss.lane.dir;
  const intro = emerging ? Math.min(1, (stage.phaseTime - 2.2) / 0.5) : Math.min(1, boss.time / 0.3);
  const leaving = boss.state === "close" ? Math.min(1, boss.time / 0.6) : ["spit", "whisk"].includes(boss.state) ? Math.max(0, (boss.time - 1.1) / 0.4) : boss.state === "hurt" && !freed ? Math.max(0, (boss.time - 1.8) / 0.4) : 0;
  const rise = Math.max(0, boss.state === "warn" ? intro * 0.55 : ["inhale", "gulp", "hurt"].includes(boss.state) ? 1 - leaving : intro - leaving);
  const shake = boss.state === "hurt" && boss.time < 0.7 && !freed ? Math.sin(time * 60) * 4 : 0;
  const cx = Math.round(260 + dir.x * 62 + shake), water = Math.round(238 + dir.y * 30);
  const open = boss.state === "inhale" ? 1 : boss.state === "warn" ? 0.25 + Math.sin(time * 14) * 0.1 : boss.state === "spit" && boss.time < 0.6 ? 0.6 : emerging ? 0.8 : 0;
  const puffed = boss.state === "gulp" ? 1 + Math.sin(time * 26) * 0.05 + boss.time * 0.18 : 1;
  const dizzy = boss.state === "hurt" && !freed;
  const flash = dizzy && boss.time < 0.4 && Math.floor(time * 16) % 2 === 0;
  const skin = flash ? "#ffffff" : freed ? "#7a94b8" : "#5a6a94", dark = flash ? "#ffe4a8" : "#39456c", light = flash ? "#ffffff" : "#91a6cc", belly = flash ? "#ffffff" : "#e2d2c0";
  // Só aparece o que está acima da linha da água.
  context.save();
  context.beginPath(); context.rect(cx - 110, water - 130, 220, 130); context.clip();
  const top = water - Math.round(66 * rise);
  const w = 48 * puffed;
  // Bigodes compridos, com a ponta elétrica.
  for (const side of [-1, 1]) for (const [k, len] of [[0, 46], [1, 32]]) {
    let bx = cx + side * (w - 12), by = top + 40 + k * 8;
    for (let i = 0; i < len / 4; i += 1) {
      px(context, OUT, bx - 3, by - 1, 7, 6);
      px(context, i > len / 4 - 4 ? "#ffe14d" : dark, bx - 2, by, 5, 4);
      bx += side * 4; by += Math.sin(time * 4 + i * 0.6 + k) * 3 - 0.6;
    }
    if (!freed) drawSparks(context, bx, by, time + k, 2, 3);
  }
  // Barbatana das costas e cabeça larga.
  for (let i = 0; i < 6; i += 1) { px(context, OUT, cx - 13 + i * 2, top - 14 + i * 3, 26 - i * 2, 4); px(context, "#c8587a", cx - 10 + i * 2, top - 12 + i * 3, 20 - i * 2, 4); }
  pixelEllipse(context, cx, top + 40, w + 2, 40, OUT); pixelEllipse(context, cx, top + 40, w, 38, skin);
  pixelEllipse(context, cx - 10, top + 18, w * 0.56, 10, light); pixelEllipse(context, cx - 10, top + 21, w * 0.52, 8, skin);
  for (const [sx, sy] of [[-34, 28], [-26, 14], [30, 20], [22, 10], [38, 34]]) pixelEllipse(context, cx + sx, top + sy, 4, 3, dark);
  pixelEllipse(context, cx, top + 62, w - 8, 18, belly);
  // Boca enorme.
  const mw = 26 + open * 10, mh = 3 + open * 21, my = top + 46;
  if (open > 0) {
    pixelEllipse(context, cx, my, mw + 5, mh + 5, OUT); pixelEllipse(context, cx, my, mw + 3, mh + 3, "#d87a92"); pixelEllipse(context, cx, my, mw, mh, "#4a1030"); pixelEllipse(context, cx, my + 2, mw * 0.7, mh * 0.66, "#1d0618");
    if (boss.state === "inhale") for (let i = 0; i < 3; i += 1) { const r = 1 - ((time * 1.8 + i / 3) % 1); context.lineWidth = 2; context.strokeStyle = `rgba(194,236,255,${(0.9 * r).toFixed(2)})`; context.beginPath(); context.ellipse(cx, my, mw * r, mh * r, time * 3, 0, Math.PI * 1.5); context.stroke(); }
    px(context, "#ffe14d", cx - 5, my + mh * 0.25, 10, 5); // o brilho da bateria lá no fundo
  } else if (freed) { px(context, OUT, cx - 22, my - 4, 4, 6); px(context, OUT, cx - 18, my, 36, 4); px(context, OUT, cx + 18, my - 4, 4, 6); }
  else { px(context, OUT, cx - 26, my, 52, 4); px(context, OUT, cx - 28, my + 2, 4, 6); px(context, OUT, cx + 24, my + 2, 4, 6); }
  if (freed) { px(context, "#ff9aa8", cx - 34, top + 40, 10, 5); px(context, "#ff9aa8", cx + 24, top + 40, 10, 5); }
  // Olhos separados.
  for (const side of [-1, 1]) {
    const ex = cx + side * 30, ey = top + 22;
    pixelEllipse(context, ex, ey, 9, 9, OUT);
    if (dizzy) { pixelEllipse(context, ex, ey, 7, 7, "#fff4e2"); const a = time * 9 * side; px(context, OUT, ex + Math.cos(a) * 3 - 2, ey + Math.sin(a) * 3 - 2, 4, 4); }
    else if (freed) { pixelEllipse(context, ex, ey, 7, 7, skin); px(context, OUT, ex - 5, ey, 3, 3); px(context, OUT, ex - 2, ey - 2, 4, 3); px(context, OUT, ex + 2, ey, 3, 3); }
    else { pixelEllipse(context, ex, ey, 7, 7, "#ffe14d"); px(context, OUT, ex - 2, ey - 5, 4, 10); px(context, "#ffffff", ex - 5, ey - 4, 3, 3); for (let i = 0; i < 5; i += 1) px(context, OUT, ex + side * (i * 3 - 7) - 2, ey - 7 - i, 4, 4); }
  }
  context.restore();
  // Espuma em volta de onde ele sai da água.
  for (let i = 0; i < 13; i += 1) pixelEllipse(context, cx - 60 + i * 10, water + Math.sin(time * 5 + i) * 2, 7, 4, i % 2 ? "#c2ecff" : "#ffffff");
  if (boss.state === "gulp") { context.strokeStyle = "#ffe14d"; context.lineWidth = 4; context.beginPath(); context.ellipse(cx, top + 42, 58 + boss.time * 14, 42 + boss.time * 10, 0, 0, Math.PI * 2); context.stroke(); }
  if (dizzy) {
    if (boss.time < 0.45) { const r = 22 + boss.time * 110; for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; px(context, i % 2 ? "#ffe14d" : "#ffffff", cx + Math.cos(a) * r - 3, top + 40 + Math.sin(a) * r * 0.7 - 3, 7, 7); } }
    for (let i = 0; i < 4; i += 1) { const a = time * 4 + i * 1.57; px(context, OUT, cx + Math.cos(a) * 34 - 4, top - 10 + Math.sin(a) * 7 - 4, 8, 8); px(context, "#ffe14d", cx + Math.cos(a) * 34 - 2, top - 10 + Math.sin(a) * 7 - 2, 4, 4); }
  }
  if (freed) drawFreedBattery(context, stage.phaseTime, time);
}

/** A bateria da Krant cuspida: sobe, gira e apaga do lado do guarda. */
function drawFreedBattery(context, elapsed, time) {
  const p = Math.min(1, elapsed / 1.3);
  const x = lerp(260, 322, p), y = lerp(200, 380, p) - Math.sin(p * Math.PI) * 120;
  context.save();
  context.translate(Math.round(x), Math.round(y));
  if (p < 1) context.rotate(p * Math.PI * 4);
  px(context, OUT, -15, -20, 30, 40); px(context, "#a82a3c", -13, -14, 26, 32); px(context, "#e04a50", -13, -14, 6, 32); px(context, "#6a1828", 7, -14, 6, 32);
  px(context, OUT, -11, -26, 8, 8); px(context, OUT, 3, -26, 8, 8); px(context, "#ffe073", -9, -24, 4, 6); px(context, "#bcc6da", 5, -24, 4, 6);
  px(context, "#fff4e2", -9, -6, 18, 14); px(context, OUT, -5, -4, 3, 10); px(context, OUT, -2, 0, 3, 3); px(context, OUT, 1, -4, 3, 4); px(context, OUT, 1, 3, 3, 3);
  context.restore();
  if (p < 1) drawSparks(context, x, y, time, 6, 20);
}

export function drawPondEntities(context, stage, time) {
  drawCatfish(context, stage, time);
  for (const line of stage.whisks) {
    if (!line.hit) continue;
    // Bigode estalando pelo caminho, do lago para fora.
    const reach = Math.min(1, line.strike * 3), first = line.tiles[0], last = line.tiles[line.tiles.length - 1];
    const dx = Math.sign(last.x - first.x) || (line.side === "left" ? -1 : line.side === "right" ? 1 : 0), dy = dx ? 0 : line.side === "up" ? -1 : 1;
    const length = line.tiles.length * T * reach, sx = (first.x + 0.5) * T - dx * 24, sy = (first.y + 0.5) * T - dy * 24;
    for (const tile of line.tiles) px(context, "rgba(255,240,140,.35)", tile.x * T, tile.y * T, T, T);
    for (let i = 0; i < length + 4; i += 4) {
      const wave = Math.sin(i * 0.12 + time * 30) * 6, x = sx + dx * i + (dy ? wave : 0), y = sy + dy * i + (dx ? wave : 0);
      px(context, OUT, x - 5, y - 5, 10, 10); px(context, i > length - 24 ? "#ffe14d" : "#5a6a94", x - 3, y - 3, 6, 6);
    }
    drawSparks(context, sx + dx * length, sy + dy * length, time, 7, 8);
  }
  for (const drop of stage.drops) {
    const p = drop.warn, x = lerp(260, (drop.x + 0.5) * T, p), y = lerp(200, (drop.y + 0.5) * T, p) - Math.sin(p * Math.PI) * 110;
    pixelEllipse(context, x, y, 8, 9, OUT); pixelEllipse(context, x, y, 6, 7, "#2f88d6"); pixelEllipse(context, x - 1, y - 2, 3, 3, "#c2ecff"); drawSparks(context, x, y, time + drop.x, 3, 8);
  }
  for (const entry of stage.fish) {
    const bubble = entry.type === "puffer" && entry.hp > 1 ? 1.3 : 1;
    if (entry.state === "leap") {
      pixelEllipse(context, entry.x, entry.y + 8, 13, 5, "rgba(10,20,50,.4)");
      const y = entry.y - entry.height - 4;
      if (entry.hitBy === false || entry.hp > 0) drawSparks(context, entry.x, y, time, 7, 15);
      paintFish(context, entry, entry.x, y, { angle: Math.sin(time * 16) * 0.25, scale: bubble * 1.1, white: entry.flash > 0 && Math.floor(time * 20) % 2 === 0 });
    } else if (entry.state === "slip") paintFish(context, entry, entry.x, entry.y - entry.height, { angle: time * 9 });
    else if (entry.state === "flop") {
      const hop = Math.abs(Math.sin(time * 9 + entry.id)) * 7;
      pixelEllipse(context, entry.x, entry.y + 9, 14, 4, "rgba(10,20,50,.35)");
      paintFish(context, entry, entry.x, entry.y - hop, { angle: Math.sin(time * 9) * 0.4 });
      drawBreath(context, entry.x, entry.y - 30, entry.breathRatio, time);
      for (let i = 0; i < 3; i += 1) { const a = time * 5 + i * 2.1; px(context, "#ffe14d", entry.x + Math.cos(a) * 16 - 1, entry.y - 16 + Math.sin(a) * 4, 3, 3); }
    } else if (entry.state === "carried" && stage.player.alive) {
      // No colo, acima da cabeça.
      // (na fileira de cima ele desce um pouco, para não sumir atrás do placar).
      const y = Math.max(52, stage.player.y - 40);
      paintFish(context, entry, stage.player.x, y + Math.sin(time * 12) * 2, { angle: Math.sin(time * 10) * 0.16 });
      drawBreath(context, stage.player.x, y - 18, entry.breathRatio, time);
    }
  }
}

function drawBreath(context, x, y, ratio, time) {
  const low = ratio < 0.35;
  px(context, OUT, x - 19, y, 38, 8); px(context, "#12304a", x - 17, y + 2, 34, 4);
  px(context, low && Math.floor(time * 8) % 2 ? "#ffffff" : low ? "#ff6b8b" : "#4fd4f4", x - 17, y + 2, 34 * ratio, 4);
}

/** Luz da manhã, pétalas ao vento e o céu que fecha quando o Bagrão aparece. */
export function drawPondAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const dark = stage.phase === "rumble" ? Math.min(1, stage.phaseTime / 2) : stage.phase === "freed" ? Math.max(0, 1 - stage.phaseTime / 1.5) : stage.act - 1;
  const sun = context.createLinearGradient(0, 0, width * 0.7, height);
  sun.addColorStop(0, `rgba(255,240,170,${(0.2 * (1 - dark)).toFixed(3)})`);
  sun.addColorStop(1, `rgba(20,60,110,${(0.08 + dark * 0.1).toFixed(3)})`);
  context.fillStyle = sun;
  context.fillRect(0, 0, width, height);
  if (dark) px(context, `rgba(24,16,70,${(dark * 0.2).toFixed(3)})`, 0, 0, width, height);
  if (reducedMotion) return;
  for (let i = 0; i < 10; i += 1) {
    const x = (time * (14 + hash(i, 2) * 16) + hash(i, 5) * 700) % (width + 40) - 20;
    const y = (time * (9 + hash(i, 4) * 10) + hash(i, 7) * 600) % (height + 40) - 20;
    px(context, i % 2 ? "rgba(255,158,222,.8)" : "rgba(255,244,226,.8)", x + Math.sin(time * 2 + i) * 8, y, 4, 2);
  }
}
