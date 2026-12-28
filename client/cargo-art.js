// Arte da missão "Carga Clandestina": o Armazém do Porto à noite, os contêineres, as esteiras, os
// Olheiros, as empilhadeiras, o Capataz (o guindaste da Krant), a caixa de papelão e o informante.
// Mesma escala das outras fases: tiles de 40 px, "pixels" de 2 px, luz de cima à esquerda e
// contorno escuro.
import { CRATE, EMPTY, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { BELTS, BELT_BOTTOM, BELT_TOP, CONTAINERS, LIGHT_RADIUS } from "./cargo-stage.js";
import { drawPerson, pixelEllipse, speech } from "./plaza-art.js";
import { dangerTile, drawSparks } from "./pond-art.js";
import { paintDarkness } from "./plant-art.js";

const T = TILE_SIZE;
const OUT = "#0d0b1e";
const FLOOR = ["#1f2d38", "#2a3d49", "#334a57", "#3f5a68", "#557684"];
const STEEL = ["#17202c", "#25323f", "#384956", "#526776", "#7a919e", "#a9bdc6", "#dfeaec"];
const WOOD = ["#4a2c1e", "#7a4a2c", "#a86c3c", "#cf9654", "#f0c684"];
const CARD = ["#6e4a2c", "#9a6c40", "#c4925a", "#dcb27a", "#f4d8a8"];
const RED = ["#4a1020", "#7e1c2e", "#b82c3c", "#e8505a", "#ff9a8e"];
const CYAN = ["#0c4a6a", "#1582ac", "#2cc4ea", "#86f0ff", "#e6ffff"];
const YELLOW = ["#7a4e10", "#c08a1c", "#f0b830", "#ffe073", "#fff5c4"];
const GREEN = ["#0f4a3a", "#1c8a64", "#3fd694", "#a4ffd0"];
/** Cores dos contêineres: sombra, base, luz e brilho. */
const HULLS = [["#5c1626", "#a02a3c", "#cf4a54", "#ff8e88"], ["#0f4650", "#1d7a82", "#36aaa8", "#8ce6d6"], ["#6a4414", "#b07a22", "#dba63c", "#ffdc86"]];

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const box = (context, [dark, base, light], x, y, w, h) => {
  px(context, OUT, x, y, w, h);
  px(context, base, x + 2, y + 2, w - 4, h - 4);
  px(context, light, x + 2, y + 2, w - 4, 2);
  px(context, light, x + 2, y + 2, 2, h - 4);
  px(context, dark, x + 2, y + h - 4, w - 4, 2);
  px(context, dark, x + w - 4, y + 4, 2, h - 6);
};
const hazard = (context, x, y, w, h, step = 8) => {
  px(context, OUT, x, y, w, h);
  for (let i = 0; i < w; i += step * 2) px(context, YELLOW[2], x + i, y, Math.min(step, w - i), h);
};
/** "K" da Krant, com 8×9 px. */
const krantMark = (context, color, x, y) => {
  px(context, color, x, y, 3, 9); px(context, color, x + 3, y + 3, 2, 3); px(context, color, x + 5, y, 3, 4); px(context, color, x + 5, y + 5, 3, 4);
};

// ------------------------------------------------------------------ armazém (camada fixa)

function drawFloorTile(context, left, top, x, y) {
  const tone = hash(x * 3 + 1, y * 5 + 2);
  px(context, FLOOR[0], left, top, T, T);
  px(context, tone > 0.62 ? FLOOR[2] : FLOOR[1], left + 1, top + 1, 38, 38);
  px(context, FLOOR[3], left + 1, top + 1, 38, 1); px(context, FLOOR[3], left + 1, top + 1, 1, 38);
  // Concreto gasto: pedrinhas, rachaduras e marcas de pneu.
  for (let i = 0; i < 5; i += 1) px(context, hash(x + i, y * 3) > 0.5 ? FLOOR[3] : FLOOR[0], left + 4 + hash(x * 7 + i, y) * 30, top + 4 + hash(x, y * 7 + i) * 30, 2, 2);
  if (tone > 0.86) for (let i = 0; i < 6; i += 1) px(context, FLOOR[0], left + 8 + i * 3, top + 12 + Math.round(hash(i, x + y) * 4) + i * 2, 3, 2);
  if (tone < 0.2) for (let i = 4; i < 36; i += 6) { px(context, "#1a2630", left + 10, top + i, 5, 4); px(context, "#1a2630", left + 24, top + i, 5, 4); }
}

function drawBeltBase(context, x) {
  const left = x * T, top = BELT_TOP * T, height = (BELT_BOTTOM - BELT_TOP + 1) * T;
  px(context, "rgba(6,10,20,.5)", left + 4, top + 6, 36, height);
  px(context, OUT, left, top - 4, T, height + 8);
  for (const dx of [2, 32]) { px(context, STEEL[2], left + dx, top - 2, 6, height + 4); px(context, STEEL[4], left + dx, top - 2, 2, height + 4); for (let y = 6; y < height; y += 20) { px(context, OUT, left + dx + 2, top + y, 3, 3); px(context, STEEL[5], left + dx + 2, top + y, 2, 1); } }
  px(context, "#141b26", left + 9, top, 22, height);
  for (const y of [top - 4, top + height - 2]) { px(context, OUT, left + 6, y, 28, 6); px(context, STEEL[3], left + 8, y + 1, 24, 3); px(context, STEEL[5], left + 8, y + 1, 24, 1); }
}

/** Caixote de madeira da Krant, com lona em alguns. */
function drawWoodCrate(context, left, top, seed) {
  px(context, "rgba(6,10,20,.5)", left + 5, top + 35, 33, 4);
  box(context, [WOOD[1], WOOD[2], WOOD[4]], left + 2, top + 2, 36, 36);
  px(context, WOOD[3], left + 4, top + 4, 32, 7); px(context, OUT, left + 4, top + 11, 32, 2);
  for (const dy of [20, 28]) px(context, WOOD[0], left + 8, top + dy, 24, 1);
  for (const dx of [4, 31]) { px(context, WOOD[3], left + dx, top + 13, 5, 23); px(context, WOOD[1], left + dx + 4, top + 13, 1, 23); px(context, OUT, left + dx + 1, top + 16, 2, 2); px(context, OUT, left + dx + 1, top + 32, 2, 2); }
  if (seed > 0.55) {
    // Lona azul jogada por cima.
    px(context, OUT, left, top, 40, 18); px(context, "#2c5c86", left + 2, top + 2, 36, 13); px(context, "#5a96c0", left + 2, top + 2, 36, 3); px(context, "#1c3f62", left + 12, top + 5, 2, 10); px(context, "#1c3f62", left + 26, top + 5, 2, 10);
    for (let i = 0; i < 5; i += 1) px(context, OUT, left + 2 + i * 8, top + 16, 4, 4);
    for (let i = 0; i < 4; i += 1) px(context, "#2c5c86", left + 6 + i * 8, top + 15, 4, 4);
  } else krantMark(context, RED[1], left + 16, top + 18);
}

/** Coluna de ferro com protetor listrado. */
function drawPillar(context, left, top) {
  px(context, "rgba(6,10,20,.5)", left + 6, top + 33, 34, 6);
  box(context, [STEEL[1], STEEL[3], STEEL[5]], left + 8, top - 14, 24, 44);
  px(context, STEEL[1], left + 17, top - 10, 6, 36); px(context, STEEL[4], left + 12, top - 10, 2, 36);
  hazard(context, left + 4, top + 22, 32, 14, 5); px(context, STEEL[5], left + 4, top + 22, 32, 2);
}

function drawShelf(context, left, top, seed) {
  // Prateleira com caixas de papelão, latas e rolos de corda.
  px(context, OUT, left, top, 34, T);
  px(context, "#101823", left + 2, top, 30, T);
  px(context, STEEL[3], left, top + 36, 34, 4); px(context, STEEL[5], left, top + 36, 34, 1);
  const kind = Math.floor(seed * 4);
  if (kind === 0) { box(context, [CARD[0], CARD[2], CARD[4]], left + 4, top + 12, 26, 24); px(context, CARD[1], left + 15, top + 14, 4, 20); }
  else if (kind === 1) for (const [dx, tone] of [[4, HULLS[1]], [18, HULLS[2]]]) { box(context, tone, left + dx, top + 14, 13, 22); px(context, "#fff0dc", left + dx + 3, top + 22, 7, 6); }
  else if (kind === 2) { for (const r of [14, 9, 4]) { pixelEllipse(context, left + 17, top + 22, r, r, OUT); pixelEllipse(context, left + 17, top + 22, r - 2, r - 2, r === 9 ? WOOD[2] : WOOD[3]); } }
  else { box(context, [RED[0], RED[1], RED[3]], left + 3, top + 8, 28, 28); krantMark(context, "#fff0dc", left + 13, top + 17); }
}

function drawDoors(context, open) {
  // Três portões da doca, alinhados com as esteiras.
  for (const { x } of BELTS) {
    const left = x * T - 26;
    px(context, OUT, left - 4, 0, 100, T);
    hazard(context, left - 2, 0, 6, T, 5); hazard(context, left + 88, 0, 6, T, 5);
    if (open) {
      // Portão erguido: o mar de noite, a lua na água e as luzes do cais.
      px(context, "#101c3c", left + 4, 0, 84, 22); px(context, "#1d3f6e", left + 4, 22, 84, 14);
      for (let i = 0; i < 9; i += 1) px(context, i % 3 ? "#3a6ea0" : "#a8dcf0", left + 8 + hash(i, x) * 72, 24 + (i % 4) * 3, 8, 1);
      for (let i = 0; i < 5; i += 1) px(context, i % 2 ? "#ffe073" : "#ffffff", left + 12 + hash(i, x + 4) * 70, 6 + hash(x, i) * 12, 2, 2);
      px(context, STEEL[3], left + 4, 0, 84, 5); px(context, STEEL[5], left + 4, 4, 84, 1);
    } else {
      px(context, STEEL[2], left + 4, 0, 84, 36);
      for (let y = 0; y < 36; y += 6) { px(context, STEEL[3], left + 4, y, 84, 3); px(context, STEEL[1], left + 4, y + 5, 84, 1); }
      px(context, "#fff0dc", left + 38, 10, 16, 15); krantMark(context, RED[2], left + 42, 13);
    }
    px(context, OUT, left + 4, 36, 84, 4);
  }
}

function drawWarehouseWalls(context, columns, rows, open) {
  const width = columns * T, height = rows * T;
  px(context, STEEL[0], 0, 0, width, height);
  px(context, "#22303c", 0, 0, width, T);
  for (let x = 0; x < width; x += 12) { px(context, "#1a2530", x, 0, 2, T); px(context, "#2e404d", x + 2, 0, 2, T); }
  drawDoors(context, open);
  for (const right of [false, true]) {
    const x0 = right ? width - T : 0;
    px(context, "#101823", x0, T, T, height - T * 2);
    for (let y = 1; y < rows - 1; y += 1) drawShelf(context, x0 + (right ? 6 : 0), y * T, hash(y * 3, right ? 9 : 4));
    px(context, OUT, right ? x0 + 2 : x0 + 34, T, 4, height - T * 2); px(context, STEEL[4], right ? x0 + 3 : x0 + 35, T, 2, height - T * 2);
  }
  // Parede da frente vista de cima, com a janela quebrada por onde o jogador entrou.
  const top = (rows - 1) * T;
  px(context, OUT, 0, top, width, T); px(context, "#33444f", 0, top + 2, width, 12); px(context, STEEL[4], 0, top + 2, width, 2);
  for (let x = 0; x < width; x += 24) { px(context, "#22303c", x, top + 16, 22, 10); px(context, "#22303c", x - 12, top + 28, 22, 10); }
  px(context, OUT, 30, top, 60, T); px(context, "#16305a", 34, top + 2, 52, 38); px(context, "#2a5488", 34, top + 2, 52, 4);
  for (const [dx, dy, w, h] of [[34, 6, 6, 8], [80, 4, 6, 12], [34, 28, 8, 4], [76, 30, 10, 4]]) { px(context, "#8fd4e6", dx, top + dy, w, h); px(context, "#e6ffff", dx, top + dy, w, 2); }
}

/** Camada fixa: piso, paredes, esteiras paradas, caixotes e colunas. Os contêineres são animados. */
export function drawCargoStatic(context, grid, columns, rows) {
  const open = grid[columns + 1] === VOID;
  drawWarehouseWalls(context, columns, rows, open);
  const inside = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  inside((tile, left, top, x, y) => drawFloorTile(context, left, top, x, y));
  // Faixas pintadas: vagas dos contêineres e o corredor do meio.
  for (const { x, y } of CONTAINERS) for (const [dx, dy, w, h] of [[-3, -3, 86, 2], [-3, 41, 86, 2], [-3, -3, 2, 46], [81, -3, 2, 46]]) px(context, "rgba(240,184,48,.5)", x * T + dx, y * T + dy, w, h);
  for (let x = T + 6; x < columns * T - T; x += 24) { px(context, "rgba(223,234,236,.28)", x, 5 * T + 2, 14, 2); px(context, "rgba(223,234,236,.28)", x, 6 * T - 4, 14, 2); }
  for (const belt of BELTS) drawBeltBase(context, belt.x);
  if (open) {
    // A primeira linha vira o fosso do trilho do guindaste.
    px(context, OUT, T, T, (columns - 2) * T, T); px(context, "#0c1420", T, T + 4, (columns - 2) * T, T - 8);
    for (let x = T; x < (columns - 1) * T; x += 20) px(context, "#1c2836", x + 4, T + 6, 8, T - 12);
    for (const y of [T + 8, T + 28]) { px(context, STEEL[3], T, y, (columns - 2) * T, 4); px(context, STEEL[6], T, y, (columns - 2) * T, 1); }
    hazard(context, T, T * 2 - 6, (columns - 2) * T, 6, 10);
  }
  inside((tile, left, top, x, y) => { if (tile === EMPTY && y > 1 && [WALL, CRATE].includes(grid[(y - 1) * columns + x])) px(context, "rgba(6,10,20,.32)", left, top, T, 6); });
  const containerAt = (x, y) => CONTAINERS.some((entry) => entry.y === y && (entry.x === x || entry.x + 1 === x));
  inside((tile, left, top, x, y) => {
    if (tile === WALL && !containerAt(x, y)) drawPillar(context, left, top);
    else if (tile === CRATE) drawWoodCrate(context, left, top, hash(x * 5 + 3, y * 11 + 7));
  });
}

// ------------------------------------------------------------------ piso animado

function drawBeltMotion(context, belt, stage, time) {
  const left = belt.x * T, top = BELT_TOP * T, height = (BELT_BOTTOM - BELT_TOP + 1) * T;
  const loading = stage.boss.active && belt.dir, speed = loading ? 160 : 84;
  const roll = (((time * speed * belt.dir) % 20) + 20) % 20;
  context.save();
  context.beginPath(); context.rect(left + 9, top, 22, height); context.clip();
  for (let y = -20; y < height + 20; y += 20) px(context, "#232f3e", left + 9, top + y + roll, 22, 2);
  if (belt.dir) {
    // Setas correndo no sentido da esteira: verdes subindo, vermelhas descendo.
    const up = belt.dir < 0, flash = belt.blink && Math.floor(time * 14) % 2;
    const color = flash ? "#ffffff" : loading ? (up ? GREEN[2] : RED[3]) : up ? "#5aa8b4" : "#c88a4a";
    const slide = (((time * speed * belt.dir) % 40) + 40) % 40;
    for (let y = -40; y < height + 40; y += 40) for (let i = 0; i < 4; i += 1) {
      const ay = top + y + slide + (up ? i * 2 : 8 - i * 2);
      px(context, color, left + 19 - i * 3, ay, 3, 3); px(context, color, left + 19 + i * 3, ay, 3, 3);
    }
  }
  context.restore();
  if (loading) for (let y = 0; y < height; y += 40) { const on = Math.floor(time * 8 - (y / 40) * belt.dir) % 3 === 0; for (const dx of [3, 34]) px(context, belt.dir < 0 ? (on ? GREEN[3] : GREEN[1]) : on ? RED[4] : RED[1], left + dx, top + y + 18, 3, 5); }
}

function drawContainer(context, hull, stage, time) {
  const lift = Math.max(0, hull.lift);
  if (lift > 1.4) return;
  const [dark, base, light, glare] = HULLS[hull.color];
  const left = hull.x * T, top = Math.round(hull.y * T - lift ** 2 * 260 + (lift ? Math.sin(time * 20) * 2 : 0)), w = 80;
  px(context, "rgba(6,10,20,.55)", left + 4, hull.y * T + 34, w, 6);
  if (lift) for (const dx of [10, 68]) px(context, STEEL[4], left + dx, 0, 2, Math.max(0, top - 12));
  // Teto e frente de chapa ondulada.
  px(context, OUT, left, top - 14, w, 54);
  px(context, light, left + 2, top - 12, w - 4, 14); px(context, glare, left + 2, top - 12, w - 4, 2);
  for (let i = 6; i < w - 6; i += 8) { px(context, base, left + i, top - 9, 3, 11); }
  px(context, OUT, left + 2, top + 2, w - 4, 2);
  px(context, base, left + 2, top + 4, w - 4, 33);
  for (let i = 4; i < w - 4; i += 6) { px(context, dark, left + i, top + 6, 2, 28); px(context, light, left + i + 2, top + 6, 1, 28); }
  px(context, dark, left + 2, top + 34, w - 4, 3);
  for (const dx of [2, w - 8]) { px(context, STEEL[2], left + dx, top - 12, 6, 6); px(context, STEEL[2], left + dx, top + 31, 6, 6); px(context, STEEL[5], left + dx, top + 31, 6, 1); }
  if (!hull.open) {
    // Selo da Krant e um cadeado eletrônico piscando.
    px(context, "#fff0dc", left + 10, top + 11, 16, 16); px(context, OUT, left + 10, top + 27, 16, 1); krantMark(context, RED[2], left + 14, top + 15);
    px(context, OUT, left + 50, top + 9, 18, 20); px(context, STEEL[2], left + 52, top + 11, 14, 16); px(context, STEEL[4], left + 52, top + 11, 14, 2);
    const blink = Math.floor(time * 3 + hull.x) % 2;
    px(context, blink ? RED[4] : RED[2], left + 56, top + 15, 6, 5); px(context, OUT, left + 56, top + 22, 6, 2);
    return;
  }
  // Aberto: porta dupla escancarada e o interior à vista.
  const p = Math.min(1, hull.time / 0.3), gap = Math.round(24 * p);
  px(context, OUT, left + 40 - gap - 2, top + 5, gap * 2 + 4, 32); px(context, "#0a101a", left + 40 - gap, top + 7, gap * 2, 28);
  if (hull.content === "wasps") for (let i = 0; i < 6; i += 1) { px(context, YELLOW[0], left + 20 + (i % 3) * 14, top + 11 + Math.floor(i / 3) * 12, 10, 8); px(context, OUT, left + 22 + (i % 3) * 14, top + 13 + Math.floor(i / 3) * 12, 6, 4); }
  else { px(context, WOOD[1], left + 22, top + 25, 36, 8); px(context, WOOD[3], left + 22, top + 25, 36, 2); for (let i = 0; i < 6; i += 1) px(context, CARD[3], left + 24 + i * 6, top + 21 + (i % 2) * 2, 5, 4); }
  for (const side of [-1, 1]) { const dx = side < 0 ? 40 - gap - 10 : 40 + gap; px(context, OUT, left + dx, top + 3, 10, 36); px(context, light, left + dx + 2, top + 5, 6, 32); px(context, dark, left + dx + (side < 0 ? 2 : 6), top + 5, 2, 32); }
  if (hull.time < 0.5) {
    // Fumaça da explosão e o cadeado voando.
    for (let i = 0; i < 9; i += 1) { const a = (i / 9) * Math.PI * 2, r = 12 + hull.time * 70; context.globalAlpha = 0.8 * (1 - hull.time * 2); pixelEllipse(context, left + 40 + Math.cos(a) * r, top + 16 + Math.sin(a) * r * 0.6, 9, 8, i % 2 ? STEEL[5] : YELLOW[3]); }
    context.globalAlpha = 1;
  }
}

/** Provas (núcleo, planta, lista) e o colete, girando num pedestal de luz. */
function drawItem(context, item, stage, time) {
  const x = (item.x + 0.5) * T, base = (item.y + 0.5) * T + 8, pop = Math.min(1, item.age / 0.4);
  const y = base - 14 - Math.sin(pop * Math.PI) * 26 - Math.round(Math.sin(time * 4) * 2);
  context.globalAlpha = 0.35 + Math.sin(time * 6) * 0.12; pixelEllipse(context, x, base, 17, 8, item.kind === "vest" ? GREEN[2] : CYAN[2]); context.globalAlpha = 1;
  pixelEllipse(context, x, base, 9, 3, "rgba(6,10,20,.5)");
  if (item.kind === "vest") {
    px(context, OUT, x - 12, y - 12, 24, 24); px(context, "#f07a2c", x - 10, y - 10, 20, 20); px(context, OUT, x - 4, y - 12, 8, 7); px(context, YELLOW[3], x - 10, y + 1, 20, 4); px(context, "#ffb070", x - 10, y - 10, 5, 2); px(context, OUT, x - 1, y - 5, 2, 15);
  } else drawProofIcon(context, stage.proofs, x, y, time);
  for (let i = 0; i < 4; i += 1) { const a = time * 2.5 + i * 1.57; px(context, i % 2 ? "#ffffff" : YELLOW[3], x + Math.cos(a) * 18, y + Math.sin(a) * 12, 2, 2); }
}
function drawProofIcon(context, index, x, y, time = 0) {
  if (index <= 0) {
    // Núcleo de drone.
    pixelEllipse(context, x, y, 13, 13, OUT); pixelEllipse(context, x, y, 11, 11, STEEL[3]); pixelEllipse(context, x - 2, y - 2, 8, 8, STEEL[5]); pixelEllipse(context, x, y, 7, 7, OUT);
    pixelEllipse(context, x, y, 5, 5, Math.floor(time * 4) % 2 ? RED[4] : RED[3]); px(context, "#ffffff", x - 2, y - 3, 2, 2);
  } else if (index === 1) {
    // Planta da Torre Ampéria.
    px(context, OUT, x - 14, y - 11, 28, 22); px(context, "#2a68b0", x - 12, y - 9, 24, 18); px(context, "#8fd4ff", x - 3, y - 7, 6, 14); px(context, "#2a68b0", x - 1, y - 4, 2, 9); px(context, "#8fd4ff", x - 9, y + 5, 18, 2); px(context, "#ff6b6b", x + 5, y - 5, 4, 4);
    px(context, "#e6ffff", x - 14, y - 9, 3, 18); px(context, "#e6ffff", x + 11, y - 9, 3, 18);
  } else {
    // Lista de entrega na prancheta.
    px(context, OUT, x - 11, y - 14, 22, 28); px(context, WOOD[2], x - 9, y - 12, 18, 24); px(context, "#fff4e2", x - 7, y - 9, 14, 19); px(context, STEEL[5], x - 4, y - 14, 8, 5);
    for (let i = 0; i < 4; i += 1) { px(context, i === 1 ? RED[2] : "#6a7288", x - 5, y - 6 + i * 4, 7 + (i % 2) * 3, 2); }
  }
}

export function drawCargoFloor(context, stage, time, { reducedMotion = false } = {}) {
  const now = reducedMotion ? 0 : time;
  for (const belt of stage.belts) drawBeltMotion(context, belt, stage, now);
  // Luz da lua entrando pelas claraboias.
  for (const [x, y] of [[96, 200], [262, 196], [420, 204], [180, 372], [350, 372]]) for (let i = 0; i < 12; i += 1) { context.globalAlpha = 0.09; px(context, "#a8d8ff", x - 24 + i * 2, y - 24 + i * 4, 44, 4); }
  context.globalAlpha = 1;
  const { boss } = stage;
  if (boss.active && boss.state === "load") dangerTile(context, { x: boss.belt, y: BELT_TOP }, 0.9, time, "255,90,80");
  for (const barrel of stage.barrels) if (barrel.alive && barrel.warn < 1) {
    // Coluna marcada antes de o tambor descer.
    const end = barrel.end + 18, left = barrel.col * T;
    px(context, `rgba(232,80,90,${(0.14 + barrel.warn * 0.22).toFixed(2)})`, left + 4, 80, 32, end - 80);
    for (let y = 84 + ((time * 90) % 24); y < end - 8; y += 24) for (let i = 0; i < 5; i += 1) { px(context, barrel.warn > 0.6 ? RED[4] : RED[3], left + 19 - i * 3, y - i * 2 + 8, 3, 3); px(context, barrel.warn > 0.6 ? RED[4] : RED[3], left + 19 + i * 3, y - i * 2 + 8, 3, 3); }
  }
  for (const parcel of stage.parcels) if (!parcel.hit) { dangerTile(context, parcel, parcel.warn, time); pixelEllipse(context, (parcel.x + 0.5) * T, (parcel.y + 0.5) * T, 4 + parcel.warn * 12, 3 + parcel.warn * 8, "rgba(6,10,20,.55)"); }
  for (const robot of stage.robots) if (robot.state === "drop") { dangerTile(context, { x: Math.floor(robot.x / T), y: Math.floor(robot.y / T) }, robot.warn, time, "255,90,80"); pixelEllipse(context, robot.x, robot.y + 8, 4 + robot.warn * 11, 2 + robot.warn * 5, "rgba(6,10,20,.6)"); }
  for (const entry of [...stage.containers].sort((a, b) => a.y - b.y)) drawContainer(context, entry, stage, time);
  for (const item of stage.items) drawItem(context, item, stage, now);
}

// ------------------------------------------------------------------ inimigos

/** Empilhadeira com o caixote no garfo. */
export function drawForklift(context, x, y, time, { dir = { x: 1, y: 0 }, cargo = true, state = "walk", angry = false } = {}) {
  const off = state === "stun", cx = Math.round(x + (off ? Math.sin(time * 40) : 0)), top = Math.round(y) - 24 - (off ? 0 : Math.floor(time * 10) % 2);
  const load = (lx, ly) => {
    px(context, OUT, lx - 1, ly + 14, 20, 4); px(context, STEEL[5], lx, ly + 15, 18, 1);
    if (cargo) { box(context, [WOOD[1], WOOD[2], WOOD[4]], lx, ly - 4, 18, 18); px(context, RED[2], lx + 6, ly + 2, 6, 6); px(context, "#fff0dc", lx + 8, ly + 4, 2, 2); }
  };
  pixelEllipse(context, cx, y + 13, 18, 5, "rgba(6,10,20,.5)");
  if (dir.y < 0) load(cx - 9, top - 4);
  // Rodas.
  for (const dx of [-14, 7]) { px(context, OUT, cx + dx, top + 27, 9, 11); px(context, "#2b3340", cx + dx + 2, top + 29, 5, 7); px(context, STEEL[5], cx + dx + 3, top + 31 + (Math.floor(time * 8) % 2) * 2, 3, 2); }
  // Contrapeso e capô amarelos.
  box(context, [YELLOW[1], YELLOW[2], YELLOW[4]], cx - 14, top + 14, 28, 20);
  for (let i = 0; i < 4; i += 1) px(context, OUT, cx - 11 + i * 6, top + 28, 3, 4);
  // Cabine com o olho do robô.
  px(context, OUT, cx - 12, top - 4, 24, 20); px(context, "#182432", cx - 10, top, 20, 14); px(context, YELLOW[2], cx - 12, top - 4, 24, 5); px(context, YELLOW[4], cx - 12, top - 4, 24, 1); px(context, OUT, cx - 12, top + 1, 24, 1);
  if (dir.y >= 0) {
    const look = dir.x * 4, eye = off ? STEEL[3] : angry ? RED[3] : CYAN[2];
    for (const side of [-1, 1]) { px(context, eye, cx + look + side * 4 - 2, top + 5, 4, off ? 2 : 5); if (!off) px(context, "#ffffff", cx + look + side * 4 - 2, top + 5, 2, 2); }
    if (angry && !off) { px(context, OUT, cx + look - 6, top + 4, 4, 2); px(context, OUT, cx + look + 2, top + 4, 4, 2); }
  } else for (let i = 0; i < 3; i += 1) px(context, STEEL[2], cx - 6 + i * 5, top + 4, 3, 7);
  // Giroflex.
  px(context, OUT, cx - 4, top - 11, 8, 8); px(context, angry && Math.floor(time * 8) % 2 ? RED[4] : angry ? RED[2] : Math.floor(time * 3) % 2 ? "#ffb347" : "#8a4e1c", cx - 2, top - 9, 4, 5);
  if (dir.x) { const sx = dir.x > 0 ? 13 : -31; px(context, OUT, cx + (dir.x > 0 ? 12 : -16), top - 2, 4, 36); load(cx + sx, top + 16); }
  if (dir.y > 0) load(cx - 9, top + 24);
  if (off) for (let i = 0; i < 3; i += 1) { const a = time * 5 + i * 2.1; px(context, OUT, cx + Math.cos(a) * 14 - 3, top - 14 + Math.sin(a) * 4, 6, 6); px(context, YELLOW[3], cx + Math.cos(a) * 14 - 2, top - 13 + Math.sin(a) * 4, 4, 4); }
}

/** Vespa: drone pequeno de corpo listrado, tirado dos contêineres da Krant. */
export function drawWasp(context, x, y, time) {
  const cx = Math.round(x), cy = Math.round(y - 10 + Math.sin(time * 9) * 3);
  pixelEllipse(context, cx, y + 11, 10, 4, "rgba(6,10,20,.45)");
  const spread = Math.floor(time * 30) % 2 ? 14 : 8;
  context.globalAlpha = 0.65; for (const side of [-1, 1]) pixelEllipse(context, cx + side * 11, cy - 11, spread, 3, "#c8f4ff"); context.globalAlpha = 1;
  for (const side of [-1, 1]) { px(context, OUT, cx + side * 11 - 2, cy - 11, 4, 9); px(context, STEEL[5], cx + side * 11 - 1, cy - 10, 2, 7); }
  pixelEllipse(context, cx, cy, 13, 10, OUT); pixelEllipse(context, cx, cy, 11, 8, YELLOW[2]);
  for (const dx of [-7, 0, 7]) px(context, OUT, cx + dx - 1, cy - 7, 3, 14);
  px(context, YELLOW[4], cx - 8, cy - 5, 6, 2);
  px(context, OUT, cx - 7, cy - 3, 14, 7); for (const side of [-1, 1]) px(context, RED[Math.floor(time * 6) % 2 ? 3 : 4], cx + side * 4 - 2, cy - 1, 4, 3);
  px(context, OUT, cx - 2, cy + 9, 4, 7); px(context, CYAN[3], cx - 1, cy + 9, 2, 5);
}

/** Olheiro: um olho voador que segura o holofote. */
export function drawWatcher(context, x, y, time, { off = false, angry = false } = {}) {
  const cx = Math.round(x), cy = Math.round(y + (off ? 0 : Math.sin(time * 3) * 3));
  if (!off) { context.globalAlpha = 0.6; for (const side of [-1, 1]) pixelEllipse(context, cx + side * 20, cy - 12, Math.floor(time * 28) % 2 ? 14 : 9, 3, "#c8f4ff"); context.globalAlpha = 1; }
  for (const side of [-1, 1]) { px(context, OUT, cx + (side > 0 ? 9 : -22), cy - 7, 13, 6); px(context, STEEL[4], cx + (side > 0 ? 9 : -20), cy - 5, 11, 2); px(context, OUT, cx + side * 20 - 3, cy - 13, 6, 11); px(context, RED[2], cx + side * 20 - 1, cy - 11, 2, 7); }
  pixelEllipse(context, cx, cy, 16, 15, OUT); pixelEllipse(context, cx, cy, 14, 13, STEEL[3]); pixelEllipse(context, cx - 2, cy - 3, 10, 8, STEEL[5]); pixelEllipse(context, cx - 5, cy - 7, 4, 2, "#ffffff");
  pixelEllipse(context, cx, cy + 3, 10, 9, OUT);
  if (off) { for (let i = -5; i <= 5; i += 2) { px(context, YELLOW[3], cx + i - 1, cy + 3 + i * 0.8 - 1, 3, 3); px(context, YELLOW[3], cx - i - 1, cy + 3 + i * 0.8 - 1, 3, 3); } return; }
  pixelEllipse(context, cx, cy + 3, 8, 7, angry ? RED[3] : YELLOW[3]); pixelEllipse(context, cx, cy + 4, 4, 4, "#ffffff"); px(context, OUT, cx - 1, cy + 2, 3, 5);
}

/** Desenho parado, para a lista lateral. */
export function cargoIconCanvas(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 56; canvas.height = 52;
  const context = canvas.getContext("2d");
  if (type === "forklift") drawForklift(context, 22, 36, 0.3); else if (type === "container") { context.scale(0.65, 0.65); drawContainer(context, { x: 0, y: 0.6, color: 0, open: false, lift: 0 }, null, 0.4); } else if (type === "watcher") drawWatcher(context, 28, 28, 0.4); else drawWasp(context, 28, 36, 0.2);
  return canvas;
}
export function proofIconCanvas(index) {
  const canvas = document.createElement("canvas");
  canvas.width = 32; canvas.height = 32;
  drawProofIcon(canvas.getContext("2d"), index, 16, 16, 0.3);
  return canvas;
}

function drawWreck(context, robot) {
  const p = robot.time / 0.7, r = 8 + p * 26;
  context.globalAlpha = 1 - p;
  pixelEllipse(context, robot.x, robot.y - 4, 18 * (1 - p), 16 * (1 - p), YELLOW[3]);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + robot.id, lift = Math.sin(p * Math.PI) * 16, size = 6 - Math.floor(p * 4);
    px(context, OUT, robot.x + Math.cos(a) * r - 1, robot.y + Math.sin(a) * r * 0.7 - lift - 1, size + 2, size + 2);
    px(context, [YELLOW[2], STEEL[5], RED[3]][i % 3], robot.x + Math.cos(a) * r, robot.y + Math.sin(a) * r * 0.7 - lift, size, size);
  }
  context.globalAlpha = 1;
}

function drawRobot(context, robot, stage, time) {
  if (!robot.alive) { drawWreck(context, robot); return; }
  if (robot.state === "drop" && robot.warn < 0.5) return;
  const y = robot.state === "drop" ? robot.y - (1 - robot.warn ** 3) * 300 : robot.y;
  if (robot.type === "wasp") drawWasp(context, robot.x, y, time + robot.id);
  else drawForklift(context, robot.x, y, time + robot.id * 0.3, { dir: robot.dir, cargo: robot.cargo, state: robot.state, angry: stage.alarm > 0 });
}

// ------------------------------------------------------------------ caixa de papelão e o informante

/** Caixa de papelão com o fundo em `base`. `eyes` (0 a 1) abre os olhinhos na fresta. */
export function drawCardboardBox(context, x, base, time, { w = 36, h = 30, eyes = 1, open = false } = {}) {
  const left = Math.round(x - w / 2), top = Math.round(base - h);
  pixelEllipse(context, x, base - 1, w / 2 + 3, 4, "rgba(6,10,20,.45)");
  px(context, OUT, left, top, w, h); px(context, CARD[2], left + 2, top + 2, w - 4, h - 4); px(context, CARD[1], left + w - 7, top + 2, 5, h - 4); px(context, CARD[0], left + 2, top + h - 4, w - 4, 2);
  if (open) { for (const side of [-1, 1]) { const fx = side < 0 ? left - 9 : left + w - 1; px(context, OUT, fx, top - 1, 10, 9); px(context, CARD[3], fx + 1, top + 1, 7, 5); } px(context, CARD[4], left + 2, top + 2, w - 4, 2); }
  else { px(context, CARD[4], left + 2, top + 2, w - 4, 5); px(context, CARD[1], left + 2, top + 7, w - 4, 1); px(context, "#e8d9b8", left + w / 2 - 3, top + 2, 6, 9); }
  // Setas de "este lado para cima" e a fresta com os olhos.
  for (const dx of [6, 13]) { px(context, RED[1], left + dx, top + h - 11, 2, 6); px(context, RED[1], left + dx - 1, top + h - 10, 4, 2); }
  const slit = top + 12;
  px(context, OUT, left + 6, slit, w - 12, 6);
  if (eyes > 0 && Math.floor(time * 1.3) % 5) for (const side of [-1, 1]) { const look = Math.round(Math.sin(time * 1.7) * 2); px(context, "#ffffff", x + side * 6 - 2 + look, slit + 1, 4, 4); px(context, OUT, x + side * 6 - 1 + look + Math.sign(look), slit + 2, 2, 2); }
}

/**
 * O Corvo, o informante, dentro da caixa de papelão com os "pés" em (x, y).
 * `rise` (0 a 1) é quanto ele saiu da caixa: 0 é só uma caixa muito suspeita.
 */
export function drawInformant(context, x, y, time, { rise = 0, psst = false, psstText = "", attention = false, talking = false, cheer = false, asleep = false } = {}) {
  if (rise <= 0) {
    drawCardboardBox(context, x, y, time, { w: 46, h: 36, eyes: asleep ? 0 : 1 });
    if (asleep) for (let i = 0; i < 2; i += 1) { const p = (time * 0.4 + i * 0.5) % 1; context.globalAlpha = 1 - p; const zx = x + 18 + p * 12, zy = y - 40 - p * 22; px(context, "#ffffff", zx, zy, 7, 2); px(context, "#ffffff", zx + 3, zy + 2, 2, 2); px(context, "#ffffff", zx, zy + 4, 7, 2); context.globalAlpha = 1; }
    return;
  }
  // Fundo da caixa, o Corvo cortado na borda dela e a frente por cima.
  px(context, OUT, x - 23, y - 36, 46, 10); px(context, CARD[0], x - 21, y - 34, 42, 8);
  context.save();
  context.beginPath(); context.rect(x - 60, y - 130, 120, 102); context.clip();
  const peek = Math.round((1 - rise) * 46), look = Math.floor(time * 0.7) % 4 === 0 ? 1 : Math.floor(time * 0.7) % 4 === 2 ? -1 : 0;
  drawPerson(context, "informant", x + look, y - 16 + peek, time, { cheer });
  if (talking) px(context, Math.floor(time * 8) % 2 ? "#a02a4c" : "#7e1c3e", x + look - 5, y - 16 + peek - 31, 10, 3);
  context.restore();
  const front = y - 28;
  px(context, OUT, x - 23, front, 46, 28); px(context, CARD[2], x - 21, front + 2, 42, 24); px(context, CARD[4], x - 21, front + 2, 42, 2); px(context, CARD[1], x + 14, front + 4, 7, 22); px(context, CARD[0], x - 21, front + 24, 42, 2);
  for (const side of [-1, 1]) { const fx = side < 0 ? x - 34 : x + 22; px(context, OUT, fx, front - 2, 12, 9); px(context, CARD[3], fx + 2, front, 8, 5); }
  px(context, OUT, x - 15, front + 9, 30, 6);
  for (const dx of [-14, -6]) { px(context, RED[1], x + dx, front + 18, 2, 6); px(context, RED[1], x + dx - 1, front + 19, 4, 2); }
  const head = y - 72 + peek;
  if (psst && psstText) speech(context, x, head - 4, psstText, "#5a3a8a");
  else if (attention) {
    const cy = head - 14 - Math.round(Math.abs(Math.sin(time * 4)) * 3);
    px(context, OUT, x - 7, cy - 9, 14, 16); px(context, "#ffe14d", x - 6, cy - 8, 12, 14); px(context, OUT, x - 1, cy - 6, 2, 7); px(context, OUT, x - 1, cy + 3, 2, 2); px(context, OUT, x - 2, cy + 7, 4, 2);
  }
}

// ------------------------------------------------------------------ o Capataz

function drawArm(context, ax, ay, bx, by, w) {
  const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
  for (let i = 0; i <= steps; i += 1) px(context, OUT, ax + ((bx - ax) * i) / steps - w / 2, ay + ((by - ay) * i) / steps - w / 2, w, w);
  for (let i = 0; i <= steps; i += 1) { const x = ax + ((bx - ax) * i) / steps, y = ay + ((by - ay) * i) / steps; px(context, YELLOW[2], x - w / 2 + 2, y - w / 2 + 2, w - 4, w - 4); px(context, i % 3 ? YELLOW[3] : OUT, x - w / 2 + 2, y - w / 2 + 2, 2, 2); }
}
function drawClaw(context, x, y, open, holding) {
  px(context, OUT, x - 9, y - 6, 18, 9); px(context, STEEL[4], x - 7, y - 4, 14, 5); px(context, STEEL[6], x - 7, y - 4, 14, 1);
  if (holding) { pixelEllipse(context, x, y + 12, 10, 10, OUT); pixelEllipse(context, x, y + 12, 8, 8, holding > 0.5 ? "#ffffff" : "#3a4460"); pixelEllipse(context, x - 2, y + 9, 3, 3, "#a9c0e0"); }
  for (const side of [-1, 1]) { const spread = open ? 13 : 9; px(context, OUT, x + side * spread - 3, y + 1, 6, 13); px(context, STEEL[5], x + side * spread - 1, y + 2, 2, 11); px(context, OUT, x + side * (spread - 3) - 3, y + 12, 6, 6); px(context, STEEL[6], x + side * (spread - 3) - 1, y + 13, 2, 3); }
}

function drawForeman(context, stage, time) {
  const { boss } = stage;
  if (!boss.visible) return;
  const gone = stage.phase === "secured";
  const drop = gone ? Math.min(1, Math.max(0, stage.phaseTime - 1.2) / 0.8) : 0;
  const hurt = boss.state === "hurt", flash = hurt && boss.time < 0.5 && Math.floor(time * 18) % 2 === 0;
  const shake = hurt && boss.time < 0.8 ? Math.sin(time * 60) * 4 : boss.state === "grab" ? Math.sin(time * 44) * 2 : 0;
  const cx = Math.round(boss.x + shake), cy = Math.round(62 - boss.enter * 130 + (boss.enter || hurt ? 0 : Math.sin(time * 3) * 2) + drop * 10);
  // Carrinho no trilho.
  if (!boss.enter) for (const dx of [-40, -14, 14, 40]) { pixelEllipse(context, cx + dx, 76, 6, 6, OUT); pixelEllipse(context, cx + dx, 76, 4, 4, STEEL[4]); px(context, OUT, cx + dx - 1, 75, 2, 2); }
  // Braços: erguidos para jogar, abertos sobre a esteira para pegar carga.
  const loading = boss.state === "load", grabbing = boss.state === "grab", throwing = boss.state === "barrels" || (loading && boss.throwTime < 0.35 && boss.time > 1);
  for (const side of [-1, 1]) {
    const shoulder = { x: cx + side * 42, y: cy + 6 };
    const hand = grabbing ? { x: cx + side * 8, y: cy + 22 } : loading && !throwing ? { x: cx + side * 9, y: 88 + Math.sin(time * 6 + side) * 3 } : throwing ? { x: cx + side * 58, y: cy - 16 + Math.sin(time * 12 + side) * 6 } : hurt ? { x: cx + side * 52, y: cy + 34 } : { x: cx + side * 56, y: cy + 24 + Math.sin(time * 2 + side) * 3 };
    const elbow = { x: (shoulder.x + hand.x) / 2 + side * 14, y: (shoulder.y + hand.y) / 2 + 4 };
    drawArm(context, shoulder.x, shoulder.y, elbow.x, elbow.y, 12); drawArm(context, elbow.x, elbow.y, hand.x, hand.y, 10);
    pixelEllipse(context, elbow.x, elbow.y, 7, 7, OUT); pixelEllipse(context, elbow.x, elbow.y, 5, 5, RED[2]);
    if (!grabbing) drawClaw(context, hand.x, hand.y + 3, loading || throwing, 0);
  }
  // Corpo: motor vermelho com grade e a plaquinha da Krant.
  const shell = flash ? ["#ffffff", "#ffffff", "#ffffff"] : [RED[1], RED[2], RED[3]];
  box(context, shell, cx - 46, cy - 8, 92, 34);
  for (const side of [-1, 1]) { px(context, OUT, cx + side * 36 - 6, cy, 12, 18); for (let i = 0; i < 4; i += 1) px(context, side * Math.sin(time * 6 + i) > 0 ? "#ffb347" : "#7a3a1c", cx + side * 36 - 4, cy + 2 + i * 4, 8, 2); }
  hazard(context, cx - 44, cy + 19, 88, 5, 7);
  // Cabeça com capacete de obra.
  px(context, OUT, cx - 28, cy - 26, 56, 42); px(context, STEEL[flash ? 6 : 4], cx - 26, cy - 24, 52, 38); px(context, STEEL[6], cx - 26, cy - 14, 2, 28); px(context, STEEL[2], cx - 26, cy + 11, 52, 3);
  pixelEllipse(context, cx, cy - 20, 34, 18, OUT); pixelEllipse(context, cx, cy - 20, 32, 16, YELLOW[2]); pixelEllipse(context, cx - 6, cy - 26, 20, 8, YELLOW[3]); pixelEllipse(context, cx - 12, cy - 29, 8, 3, YELLOW[4]);
  px(context, STEEL[flash ? 6 : 4], cx - 26, cy - 14, 52, 8); px(context, OUT, cx - 38, cy - 18, 76, 7); px(context, YELLOW[2], cx - 36, cy - 16, 72, 3); px(context, YELLOW[4], cx - 36, cy - 16, 40, 1);
  px(context, OUT, cx - 7, cy - 32, 14, 12); px(context, "#fff0dc", cx - 5, cy - 31, 10, 10); krantMark(context, RED[2], cx - 4, cy - 31);
  // Olhos-faróis.
  const angry = ["barrels", "inspect"].includes(boss.state);
  for (const side of [-1, 1]) {
    const ex = cx + side * 13, ey = cy - 4;
    pixelEllipse(context, ex, ey, 10, 8, OUT);
    if (hurt) { for (let i = -4; i <= 4; i += 2) { px(context, YELLOW[3], ex + i - 1, ey + i * 0.8 - 1, 3, 3); px(context, YELLOW[3], ex - i - 1, ey + i * 0.8 - 1, 3, 3); } continue; }
    pixelEllipse(context, ex, ey, 8, 6, grabbing ? "#ffffff" : angry ? RED[4] : YELLOW[3]);
    const look = grabbing ? { x: -side * 4, y: 4 } : { x: Math.max(-4, Math.min(4, (stage.player.x - cx) / 30)), y: 2 };
    px(context, OUT, ex + look.x - 2, ey + look.y - 2, grabbing ? 3 : 4, grabbing ? 3 : 5);
    if (!grabbing) for (let i = 0; i < 6; i += 1) px(context, STEEL[3], ex - side * (i * 2 - 6) - 1, ey - 9, 3, angry ? 7 - i * 0.8 : 3);
  }
  // Bigode de escova de aço.
  const twitch = Math.round(Math.sin(time * (angry ? 18 : 4)));
  px(context, OUT, cx - 20, cy + 4, 40, 9);
  for (let i = 0; i < 9; i += 1) { px(context, i % 2 ? "#6e4a38" : "#95684c", cx - 18 + i * 4, cy + 4, 4, 6 + (i % 2) * 2 + (i === 0 || i === 8 ? twitch : 0)); }
  if (grabbing) { pixelEllipse(context, cx, cy + 14, 6, 5, OUT); drawClaw(context, cx, cy + 18, false, Math.floor(time * 16) % 2 ? 1 : 0.3); drawSparks(context, cx, cy + 30, time, 5, 10); }
  // Chaminés.
  for (const side of [-1, 1]) { box(context, [STEEL[1], STEEL[3], STEEL[5]], cx + side * 40 - 5, cy - 24, 10, 18); for (let i = 0; i < 3; i += 1) { const p = (time * 0.9 + i / 3 + (side > 0 ? 0.2 : 0)) % 1; context.globalAlpha = 0.5 * (1 - p); pixelEllipse(context, cx + side * 40 + p * side * 10, cy - 28 - p * 24, 4 + p * 8, 4 + p * 6, hurt ? "#1c1c28" : STEEL[4]); context.globalAlpha = 1; } }
  if (hurt) {
    if (boss.time < 0.5) { const r = 24 + boss.time * 130; for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2; px(context, i % 2 ? YELLOW[3] : "#ffffff", cx + Math.cos(a) * r - 4, cy + Math.sin(a) * r * 0.7 - 4, 8, 8); } }
    drawSparks(context, cx, cy, time, 6, 34);
    if (!gone) for (let i = 0; i < 3; i += 1) { const a = time * 5 + i * 2.1; px(context, OUT, cx + Math.cos(a) * 34 - 4, cy - 34 + Math.sin(a) * 6, 8, 8); px(context, YELLOW[3], cx + Math.cos(a) * 34 - 2, cy - 32 + Math.sin(a) * 6, 4, 4); }
  }
  if (gone) for (let i = 0; i < 5; i += 1) { const p = (stage.phaseTime - i * 0.32) / 0.45; if (p < 0 || p > 1) continue; const ex = cx + (hash(i, 3) - 0.5) * 100, ey = cy + (hash(i, 8) - 0.5) * 60; context.globalAlpha = 1 - p * 0.7; pixelEllipse(context, ex, ey, 10 + p * 24, 9 + p * 20, RED[3]); pixelEllipse(context, ex, ey, 8 + p * 15, 7 + p * 13, YELLOW[3]); pixelEllipse(context, ex, ey, 5 + p * 6, 5 + p * 5, "#ffffff"); context.globalAlpha = 1; }
}

function drawBarrel(context, barrel, time) {
  const x = (barrel.col + 0.5) * T, y = barrel.y;
  if (!barrel.alive) {
    const p = barrel.age / 0.35;
    context.globalAlpha = 1 - p;
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; px(context, OUT, x + Math.cos(a) * (8 + p * 20) - 4, y + Math.sin(a) * (6 + p * 14) - 4, 9, 9); px(context, i % 2 ? HULLS[1][2] : HULLS[1][1], x + Math.cos(a) * (8 + p * 20) - 2, y + Math.sin(a) * (6 + p * 14) - 2, 5, 5); }
    context.globalAlpha = 1;
    return;
  }
  if (barrel.warn < 1) return;
  pixelEllipse(context, x + 2, y + 12, 17, 5, "rgba(6,10,20,.5)");
  px(context, OUT, x - 18, y - 12, 36, 25); px(context, HULLS[1][1], x - 16, y - 10, 32, 21); px(context, HULLS[1][3], x - 16, y - 7, 32, 3); px(context, HULLS[1][0], x - 16, y + 6, 32, 5);
  const roll = (time * 60) % 18;
  for (const dx of [-14, 11]) px(context, OUT, x + dx, y - 10, 3, 21);
  px(context, YELLOW[2], x - 6, y - 10 + roll, 12, Math.min(5, 21 - roll)); px(context, OUT, x - 2, y - 9 + roll, 4, Math.min(3, 20 - roll));
}

function drawParcel(context, parcel, time) {
  const x = (parcel.x + 0.5) * T, ground = (parcel.y + 0.5) * T;
  if (parcel.hit) {
    const p = (parcel.age - 1.1) / 0.3;
    for (let i = 0; i < 9; i += 1) { const a = (i / 9) * Math.PI * 2; px(context, OUT, x + Math.cos(a) * (8 + p * 18) - 4, ground + Math.sin(a) * (6 + p * 12) - 4, 9, 9); px(context, i % 2 ? CARD[3] : WOOD[2], x + Math.cos(a) * (8 + p * 18) - 2, ground + Math.sin(a) * (6 + p * 12) - 2, 5, 5); }
    return;
  }
  if (parcel.warn < 0.4) return;
  const y = ground - (1 - ((parcel.warn - 0.4) / 0.6) ** 2) * 240, tilt = Math.round(Math.sin(time * 14) * 3);
  box(context, [WOOD[1], WOOD[2], WOOD[4]], x - 15 + tilt, y - 16, 30, 28); krantMark(context, RED[1], x - 4 + tilt, y - 7);
}

/** Facho de luz de um holofote voador: um cone em degraus até o chão. */
function drawBeam(context, watcher, color, alpha) {
  context.save();
  context.globalCompositeOperation = "lighter";
  context.globalAlpha = alpha;
  for (let i = 0; i < 12; i += 1) { const p = i / 11, half = 6 + p * (LIGHT_RADIUS - 6); px(context, color, watcher.x - half, watcher.y - 54 + i * 5, half * 2, 5); }
  context.restore();
}

export function drawCargoEntities(context, stage, time) {
  // O Corvo espia pela janela quebrada (e comemora a cada prova).
  drawInformant(context, 60, 446, time, { rise: stage.cheer ? 1 : 0.55, cheer: stage.cheer });
  for (const robot of [...stage.robots].sort((a, b) => a.y - b.y)) drawRobot(context, robot, stage, time);
  const { player } = stage;
  if (player.alive && (stage.hidden || stage.hiding)) {
    // A caixa cai por cima do jogador.
    const fall = stage.hidden ? 0 : (1 - stage.hiding) * 34;
    context.globalAlpha = stage.hidden ? 1 : 0.35 + stage.hiding * 0.65;
    drawCardboardBox(context, player.x, player.y + 18 - fall, time, { w: 38, h: 46, eyes: stage.hidden ? 1 : 0 });
    context.globalAlpha = 1;
  }
  for (const barrel of stage.barrels) drawBarrel(context, barrel, time);
  drawForeman(context, stage, time);
  for (const parcel of stage.parcels) drawParcel(context, parcel, time);
}

// ------------------------------------------------------------------ iluminação

const LAMPS = [[180, 60], [340, 60], [60, 220], [460, 220], [260, 220], [120, 400], [400, 400]];

function roomLights(stage, time, still) {
  const lights = [], { boss, player } = stage;
  if (player.alive) lights.push({ x: player.x, y: player.y - 4, r: stage.hidden ? 70 : 104, p: 1 });
  const bright = stage.phase === "secured" ? Math.min(1.6, stage.phaseTime) : 0;
  LAMPS.forEach(([x, y], i) => lights.push({ x, y, r: 128, p: (stage.act === 2 ? 0.75 : 0.52) + (still || i !== 3 ? 0 : Math.floor(time * 9) % 7 ? 0 : -0.35) }));
  lights.push({ x: 60, y: 430, r: 90, p: 0.8 });
  if (bright) lights.push({ x: 260, y: 220, r: 700, p: bright });
  for (const watcher of stage.watchers) if (watcher.state !== "off") lights.push({ x: watcher.x, y: watcher.y, r: LIGHT_RADIUS + 26, p: 1.2 });
  for (const entry of stage.containers) if (!entry.lift) lights.push({ x: (entry.x + 1) * T, y: entry.y * T + 16, r: 54, p: 0.4 });
  for (const item of stage.items) lights.push({ x: (item.x + 0.5) * T, y: (item.y + 0.5) * T, r: 72, p: 0.9 });
  for (const robot of stage.robots) if (robot.alive && robot.state !== "drop") { lights.push({ x: robot.x, y: robot.y - 6, r: 46, p: 0.55 }); if (robot.type === "forklift") for (let i = 1; i < 4; i += 1) lights.push({ x: robot.x + robot.dir.x * i * 26, y: robot.y + robot.dir.y * i * 26, r: 26 + i * 8, p: 0.3 }); }
  for (const bomb of stage.bombs) lights.push({ x: (bomb.x + 0.5) * T, y: (bomb.y + 0.5) * T, r: 66, p: still ? 0.6 : 0.55 + Math.sin(time * 12) * 0.12 });
  for (const blast of stage.blasts) lights.push({ x: (blast.x + 0.5) * T, y: (blast.y + 0.5) * T, r: 80, p: 1 });
  if (boss.visible) lights.push({ x: boss.x, y: 70, r: 150, p: 1 });
  if (boss.active) for (const belt of stage.belts) if (belt.dir) for (let y = BELT_TOP; y <= BELT_BOTTOM; y += 2) lights.push({ x: (belt.x + 0.5) * T, y: (y + 0.5) * T, r: 52, p: 0.6 });
  if (stage.landed) for (const { x } of BELTS) lights.push({ x: (x + 0.5) * T, y: 20, r: 90, p: 0.6 });
  if (boss.beam !== null) for (let y = 80; y < 420; y += 40) lights.push({ x: (boss.beam + 0.5) * T, y, r: 70, p: 1 });
  return lights;
}

/** Marca em cima do jogador: "?" enchendo na luz e "!" com o alarme. */
function drawExposure(context, stage, time) {
  const { player, exposure, alarm } = stage;
  if (!player.alive || (!exposure && !alarm) || (alarm && stage.hidden)) return;
  const x = Math.round(player.x), y = Math.round(player.y) - 58 - (alarm ? Math.round(Math.abs(Math.sin(time * 12)) * 3) : 0);
  px(context, OUT, x - 9, y - 11, 18, 22); px(context, "#fff4e2", x - 7, y - 9, 14, 18);
  px(context, alarm ? RED[3] : YELLOW[2], x - 7, y + 9 - Math.round(18 * (alarm ? 1 : exposure)), 14, Math.round(18 * (alarm ? 1 : exposure)));
  if (alarm) { px(context, "#ffffff", x - 2, y - 7, 4, 9); px(context, "#ffffff", x - 2, y + 4, 4, 3); }
  else { px(context, OUT, x - 4, y - 7, 8, 2); px(context, OUT, x + 2, y - 5, 2, 4); px(context, OUT, x - 1, y - 1, 3, 4); px(context, OUT, x - 1, y + 5, 3, 2); }
}

/** Escuridão, holofotes, giroflex do alarme, inspeção do Capataz e o tremor das pancadas. */
export function drawCargoAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const { boss, phase, phaseTime, alarm } = stage;
  paintDarkness(context, width, height, roomLights(stage, time, reducedMotion), { maxDark: 0.74, tint: [6, 12, 34] });
  context.save();
  context.globalCompositeOperation = "lighter";
  const glow = (x, y, r, color, alpha) => { context.globalAlpha = alpha; pixelEllipse(context, x, y, r, r, color); context.globalAlpha = alpha * 0.8; pixelEllipse(context, x, y, r * 0.55, r * 0.55, color); };
  for (const [x, y] of LAMPS) glow(x, y, 42, "#7a4a18", 0.1);
  for (const entry of stage.containers) if (!entry.open && !entry.lift) glow(entry.x * T + 59, entry.y * T + 17, 11, "#b82c3c", 0.3);
  for (const robot of stage.robots) if (robot.alive && robot.type === "wasp" && robot.state !== "drop") glow(robot.x, robot.y - 8, 16, "#b82c3c", 0.3);
  // Poça de luz de cada holofote: contorno firme, para dar para ler a área perigosa.
  for (const watcher of stage.watchers) if (watcher.state !== "off") {
    const color = alarm ? "#c02838" : watcher.seeing ? "#c0801c" : "#8a8448";
    context.globalAlpha = 0.34; pixelEllipse(context, watcher.x, watcher.y, LIGHT_RADIUS, LIGHT_RADIUS, color); context.globalAlpha = 0.22; pixelEllipse(context, watcher.x, watcher.y, LIGHT_RADIUS - 12, LIGHT_RADIUS - 12, color);
  }
  context.restore();
  for (const watcher of stage.watchers) {
    const off = watcher.state === "off", lift = off ? Math.max(0, 54 - watcher.time * 180) : Math.min(54, 54);
    if (!off) {
      drawBeam(context, watcher, alarm ? "#c02838" : "#a89850", 0.13);
      for (let i = 0; i < 28; i += 1) { const a = (i / 28) * Math.PI * 2 + (reducedMotion ? 0 : time * 0.4); px(context, alarm ? RED[4] : watcher.seeing ? "#ffd75e" : "#fff5c4", watcher.x + Math.cos(a) * LIGHT_RADIUS - 1, watcher.y + Math.sin(a) * LIGHT_RADIUS - 1, 3, 3); }
    }
    drawWatcher(context, watcher.x, watcher.y - lift - (off ? 0 : 6), time + watcher.id, { off, angry: alarm > 0 });
  }
  if (boss.active && boss.state === "inspect") {
    if (boss.beam === null) {
      // Aviso: a tela escurece nas bordas e setas mostram de que lado vem a luz.
      const from = boss.beamDir > 0 ? T + 6 : width - T - 18, push = reducedMotion ? 0 : (time * 30) % 10;
      for (let y = 100; y < 400; y += 40) for (let i = 0; i < 6; i += 1) px(context, i % 2 ? YELLOW[3] : YELLOW[2], from + (boss.beamDir > 0 ? i * 2 + push : 10 - i * 2 - push), y + i * 2, 3, 22 - i * 4);
    } else {
      const x = (boss.beam + 0.5) * T;
      context.save();
      context.globalCompositeOperation = "lighter";
      for (const [half, alpha] of [[44, 0.2], [32, 0.2], [16, 0.2]]) { context.globalAlpha = alpha; px(context, "#d8c860", x - half, 80, half * 2, height - 120); }
      context.restore();
      for (const side of [-1, 1]) for (let y = 80; y < height - 40; y += 10) px(context, "#fff5c4", x + side * 44 - 1, y, 3, 6);
    }
  }
  drawExposure(context, stage, time);
  if (phase === "secured" && phaseTime > 1.4 && phaseTime < 2.2 && !reducedMotion) { context.globalAlpha = 1 - (phaseTime - 1.4) / 0.8; px(context, "#fff5c4", 0, 0, width, height); context.globalAlpha = 1; }
  if (alarm > 0) {
    // Alarme: a sala inteira pulsa em vermelho.
    context.globalAlpha = reducedMotion ? 0.1 : 0.07 + Math.abs(Math.sin(time * 5)) * 0.12; px(context, "#ff2a3c", 0, 0, width, height); context.globalAlpha = 1;
  }
  if (reducedMotion) return;
  for (let i = 0; i < 14; i += 1) {
    const x = (hash(i, 5) * 700 + Math.sin(time * 0.6 + i) * 22 + time * 4) % width, y = height - ((time * (5 + hash(i, 4) * 7) + hash(i, 7) * 600) % height);
    px(context, "rgba(200,225,240,.3)", x, y, 2, 2);
  }
  // Pancadas sacodem a tela inteira.
  const since = phase === "arrival" ? phaseTime - 3.2 : boss.state === "hurt" ? boss.time : -1;
  const force = since >= 0 && since < 0.6 ? (0.6 - since) * 12 : phase === "arrival" && phaseTime > 1.6 && phaseTime < 3.2 ? 1.5 : 0;
  if (force) context.drawImage(context.canvas, Math.round(Math.sin(time * 70) * force), Math.round(Math.cos(time * 57) * force));
}

// ------------------------------------------------------------------ o armazém visto da cidade

/**
 * O armazém à noite em Ampéria, num canvas de 384×230 em que (0, 64) é o canto de cima da arte do
 * prédio: luz vazando por baixo dos portões, sombras passando, sirene da Krant e um Olheiro de ronda.
 */
export function drawCityWarehouse(context, time) {
  context.save();
  context.translate(0, 64);
  const base = 159;
  [92, 192, 292].forEach((cx, i) => {
    const flicker = 0.5 + Math.sin(time * 5 + i * 2) * 0.12;
    context.globalAlpha = flicker;
    px(context, "#ffd75e", cx - 33, base - 10, 66, 3);
    for (let s = 0; s < 4; s += 1) { context.globalAlpha = flicker * (0.3 - s * 0.07); px(context, "#ffd75e", cx - 35 - s * 3, base - 6 + s * 4, 70 + s * 6, 4); }
    context.globalAlpha = 1;
    // Pés de robô passando na fresta.
    const walk = ((time * 22 + i * 40) % 120) - 20;
    if (walk > 0 && walk < 60) { px(context, OUT, cx - 32 + walk, base - 10, 8, 3); px(context, OUT, cx - 18 + walk, base - 10, 5, 3); }
  });
  const beam = Math.sin(time * 4);
  px(context, OUT, 140, 74, 14, 11); px(context, beam > 0 ? RED[4] : RED[2], 142, 76, 10, 7); px(context, "#ffffff", 144 + (beam + 1) * 2, 77, 2, 3);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i += 1) { context.globalAlpha = Math.max(0, 0.36 - i * 0.05) * Math.max(0, beam * side); px(context, RED[3], 147 + side * (9 + i * 5) - (side < 0 ? 5 : 0), 79 - i, 5, 3 + i * 2); }
  context.globalAlpha = 1;
  // Olheiro de ronda na frente do prédio.
  const x = 190 + Math.sin(time * 0.35) * 120, y = 26 + Math.sin(time * 0.9) * 6;
  for (let i = 0; i < 18; i += 1) { const p = i / 17, half = 6 + p * 24; context.globalAlpha = 0.17 * (1 - p * 0.5); px(context, "#ffe9a0", x - half, y + 14 + i * 6, half * 2, 6); }
  context.globalAlpha = 1;
  drawWatcher(context, x, y, time);
  context.restore();
}

/** Contêiner com um "?" para os ícones da missão. */
export const CARGO_ICON = Object.freeze({
  rows: [
    ".kkkkkkkkkkkkk.", "krrrrrrrrrrrrrk", "kRRRRRRRRRRRRRk", "kkkkkkkkkkkkkkk", "kRdRdkkkkkdRdRk", "kRdRkyyyyykdRdk", "kRdRkykkkykdRdk",
    "kRdRkkkyyykdRdk", "kRdRdkkyykkRdRk", "kRdRdRkkkkdRdRk", "kRdRdRkyykdRdRk", "kdddddkkkkddddk", "kkkkkkkkkkkkkkk",
  ],
  colors: { k: OUT, r: HULLS[0][3], R: HULLS[0][2], d: HULLS[0][1], y: YELLOW[3] },
});
