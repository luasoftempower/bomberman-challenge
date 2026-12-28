// Arte da missão "A Rede do Pescador" (debaixo do cais de Ampéria) e do Seu Tobias.
// Mesma escala das outras fases: tiles de 40 px e "pixels" de 2 px, luz vinda de
// cima à esquerda, contorno escuro. A cena é noturna: tábuas molhadas, poços de
// água escura com plâncton brilhando, lampiões pendurados nas vigas e as enguias
// elétricas soltando faíscas amarelas.
import { CRATE, EMPTY, TILE_SIZE, VOID, WALL } from "../shared/constants.js";

const T = TILE_SIZE;
const OUT = "#0a0f1c";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Elipse cheia em faixas de 2 px (visual de pixel art). */
function pixelEllipse(context, cx, cy, rx, ry, color, step = 2) {
  if (rx <= 0 || ry <= 0) return;
  context.fillStyle = color;
  for (let dy = -ry; dy < ry; dy += step) {
    const mid = dy + step / 2;
    const half = rx * Math.sqrt(Math.max(0, 1 - (mid * mid) / (ry * ry)));
    if (half < 0.5) continue;
    context.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.max(1, Math.round(half * 2)), step);
  }
}

const makeCanvas = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  return { canvas, context };
};

const isWater = (grid, columns, rows, x, y) => {
  if (x < 0 || y < 0 || x >= columns || y >= rows) return false;
  return grid[y * columns + x] === VOID;
};
const tileOf = (grid, columns, rows, x, y) => (x < 0 || y < 0 || x >= columns || y >= rows ? undefined : grid[y * columns + x]);
/** Estaca no meio de um poço (parede cercada de água). */
const isInnerPost = (grid, columns, rows, x, y) => tileOf(grid, columns, rows, x, y) === WALL
  && isWater(grid, columns, rows, x - 1, y) && isWater(grid, columns, rows, x + 1, y);

// ------------------------------------------------------------------ tábuas

const BOARD = ["#7a4f2e", "#845632", "#6f4629", "#8c5c35"];
const BOARD_LIGHT = "#a8743f";
const BOARD_DARK = "#4a2e1b";
const SEAM = "#24140c";

function drawPlankTile(context, left, top, x, y, grid, columns, rows) {
  // Quatro tábuas por casa, correndo na horizontal; as emendas mudam de lugar a cada fileira.
  for (let board = 0; board < 4; board += 1) {
    const by = top + board * 10;
    const row = y * 4 + board;
    const tone = BOARD[Math.floor(hash(Math.floor((x + (row % 3)) / 2), row) * BOARD.length)];
    px(context, tone, left, by, T, 10);
    px(context, BOARD_LIGHT, left, by, T, 2);
    px(context, SEAM, left, by + 8, T, 2);
    // Veios da madeira.
    for (let i = 0; i < 2; i += 1) {
      const gx = left + 2 + Math.floor(hash(x * 9 + i, row * 5) * 30);
      px(context, BOARD_DARK, gx, by + 4 + (i % 2) * 2, 6 + Math.floor(hash(x, row + i) * 6), 2);
    }
    // Emenda com dois pregos.
    if (((x + row) % 3) === 0) {
      const sx = left + 4 + Math.floor(hash(x, row * 3) * 28);
      px(context, SEAM, sx, by, 2, 10);
      px(context, "#3a2418", sx + 2, by + 2, 2, 6);
      px(context, "#c9d3db", sx - 3, by + 3, 2, 2);
      px(context, "#c9d3db", sx + 3, by + 3, 2, 2);
    }
  }
  // Tábuas molhadas e com limo na beira da água.
  const wet = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => isWater(grid, columns, rows, x + dx, y + dy));
  if (wet[0]) { px(context, "rgba(10,30,50,.35)", left, top, T, 6); px(context, "#3f6b3a", left + 6, top, 6, 2); px(context, "#3f6b3a", left + 26, top, 4, 2); }
  if (wet[1]) { px(context, "rgba(10,30,50,.3)", left, top + 32, T, 8); px(context, "#4f7f44", left + 12, top + 36, 8, 2); }
  if (wet[2]) { px(context, "rgba(10,30,50,.3)", left, top, 6, T); px(context, "#3f6b3a", left, top + 14, 2, 6); }
  if (wet[3]) { px(context, "rgba(10,30,50,.3)", left + 34, top, 6, T); px(context, "#3f6b3a", left + 38, top + 22, 2, 8); }
  // Detalhes soltos: corda enrolada, escama brilhando, mancha de óleo.
  const detail = hash(x * 13 + 7, y * 17 + 1);
  if (detail > 0.93) {
    pixelEllipse(context, left + 28, top + 28, 7, 5, "#2a1b12");
    pixelEllipse(context, left + 28, top + 28, 6, 4, "#c9a46a");
    pixelEllipse(context, left + 28, top + 28, 3, 2, "#8a6a3a");
    px(context, "#e8cd92", left + 24, top + 25, 4, 2);
  } else if (detail > 0.86) {
    px(context, "#cfe8f0", left + 10, top + 22, 2, 2);
    px(context, "#8fb8c8", left + 12, top + 24, 2, 2);
  }
}

// ------------------------------------------------------------------ caixotes

function drawFishCrate(context, left, top) {
  px(context, "rgba(5,8,20,.45)", left + 6, top + 32, 32, 6);
  px(context, OUT, left + 3, top + 6, 34, 30);
  px(context, "#9a6a3a", left + 5, top + 8, 30, 26);
  // Peixes aparecendo por cima.
  px(context, "#24323e", left + 6, top + 9, 28, 8);
  for (const [fx, color] of [[8, "#c9d3db"], [16, "#9fb4c4"], [24, "#d8e2ea"]]) {
    px(context, OUT, left + fx - 1, top + 8, 10, 6);
    px(context, color, left + fx, top + 9, 8, 4);
    px(context, "#ffffff", left + fx + 1, top + 9, 2, 2);
    px(context, OUT, left + fx + 6, top + 10, 1, 1);
  }
  px(context, "#d8e2ea", left + 30, top + 4, 4, 6);
  px(context, OUT, left + 30, top + 2, 4, 2);
  // Ripas.
  for (const sy of [18, 25]) { px(context, "#6b4527", left + 5, top + sy, 30, 2); px(context, "#c28b45", left + 5, top + sy - 2, 30, 2); }
  px(context, "#c28b45", left + 5, top + 8, 2, 26);
  px(context, "#5a3b26", left + 33, top + 8, 2, 26);
  px(context, "#e8cd92", left + 7, top + 28, 8, 2);
}

function drawBarrel(context, left, top) {
  px(context, "rgba(5,8,20,.45)", left + 8, top + 33, 28, 5);
  pixelEllipse(context, left + 20, top + 21, 15, 15, OUT);
  pixelEllipse(context, left + 20, top + 21, 13, 13, "#7a4a2a");
  pixelEllipse(context, left + 18, top + 19, 9, 10, "#9a6238");
  // Aros de metal.
  for (const band of [12, 28]) { px(context, OUT, left + 7, top + band - 1, 26, 4); px(context, "#7f8a96", left + 8, top + band, 24, 2); px(context, "#c9d3db", left + 10, top + band, 6, 1); }
  // Tampa com o raio pintado.
  pixelEllipse(context, left + 20, top + 10, 11, 5, OUT);
  pixelEllipse(context, left + 20, top + 10, 9, 4, "#b07a45");
  px(context, "#ffe14d", left + 19, top + 7, 3, 2);
  px(context, "#ffe14d", left + 18, top + 9, 3, 2);
  px(context, "#ffe14d", left + 20, top + 11, 3, 2);
}

function drawTrap(context, left, top) {
  px(context, "rgba(5,8,20,.45)", left + 5, top + 32, 32, 6);
  px(context, OUT, left + 3, top + 8, 34, 28);
  px(context, "#203440", left + 5, top + 10, 30, 24);
  // Caranguejo lá dentro.
  px(context, OUT, left + 13, top + 19, 14, 9);
  px(context, "#e0503a", left + 14, top + 20, 12, 7);
  px(context, "#ff8f6b", left + 15, top + 20, 6, 2);
  px(context, "#ffffff", left + 16, top + 18, 2, 2);
  px(context, "#ffffff", left + 22, top + 18, 2, 2);
  px(context, "#e0503a", left + 10, top + 18, 3, 4);
  px(context, "#e0503a", left + 27, top + 18, 3, 4);
  // Malha da armadilha por cima.
  for (let gx = 6; gx < 36; gx += 6) px(context, "#d8c8a0", left + gx, top + 10, 1, 24);
  for (let gy = 12; gy < 34; gy += 6) px(context, "#d8c8a0", left + 5, top + gy, 30, 1);
  px(context, "#8a5b31", left + 3, top + 8, 34, 3);
  px(context, "#c28b45", left + 4, top + 8, 32, 1);
  px(context, "#8a5b31", left + 3, top + 33, 34, 3);
}

// ------------------------------------------------------------------ bordas

function drawTopBeam(context, left, top, x) {
  // Por baixo do cais: escuro, com a viga grossa e o "X" de travamento.
  px(context, "#0d0a12", left, top, T, T);
  px(context, "#1c130f", left, top, T, 10);
  if (x % 3 === 0) {
    px(context, OUT, left + 14, top, 12, 26);
    px(context, "#4a2e1b", left + 16, top, 8, 26);
    px(context, "#6b4527", left + 16, top, 2, 26);
  } else {
    // Travamento diagonal.
    const dir = x % 3 === 1 ? 1 : -1;
    for (let i = 0; i < 12; i += 1) {
      const bx = dir > 0 ? left + i * 3 : left + 36 - i * 3;
      px(context, OUT, bx, top + 2 + i * 2, 6, 4);
      px(context, "#3a2418", bx + 1, top + 3 + i * 2, 4, 2);
    }
  }
  // Viga principal.
  px(context, OUT, left, top + 24, T, 16);
  px(context, "#5a3a24", left, top + 26, T, 12);
  px(context, "#8a5b31", left, top + 26, T, 2);
  px(context, "#3a2418", left, top + 36, T, 2);
  if (x % 2) { px(context, "#c9d3db", left + 8, top + 31, 2, 2); px(context, "#c9d3db", left + 30, top + 31, 2, 2); }
}

function drawSidePiling(context, left, top, x, y) {
  // Estacas grossas lado a lado (cerca do cais), com cracas e corda.
  px(context, "#08101c", left, top, T, T);
  for (const [lx, w] of [[2, 18], [20, 18]]) {
    const tone = hash(x * 3 + lx, y) > 0.5 ? "#5a3a24" : "#4f3220";
    px(context, OUT, left + lx - 1, top, w + 2, T);
    px(context, tone, left + lx, top, w, T);
    px(context, "#7a4f2e", left + lx + 2, top, 4, T);
    px(context, "#2e1d12", left + lx + w - 4, top, 3, T);
    // Anéis do tronco.
    px(context, "#3a2418", left + lx + 7, top + 6 + Math.floor(hash(x, y + lx) * 20), 6, 2);
  }
  if (y % 3 === 1) {
    px(context, OUT, left, top + 18, T, 7);
    px(context, "#c9a46a", left, top + 19, T, 5);
    for (let i = 0; i < T; i += 6) px(context, "#8a6a3a", left + i, top + 19, 3, 5);
  }
  for (let i = 0; i < 3; i += 1) {
    const bx = left + 4 + Math.floor(hash(x * 7 + i, y * 3) * 30), by = top + 30 + Math.floor(hash(x + i, y * 5) * 8);
    px(context, "#d8d4c8", bx, by, 3, 2);
    px(context, "#8c8676", bx, by + 2, 3, 1);
  }
}

function drawBottomBeam(context, left, top, x) {
  // Viga da frente, sobre o mar aberto; aqui e ali uma boia e um rolo de corda.
  px(context, "#08101c", left, top, T, T);
  px(context, "#0b2948", left, top + 26, T, 14);
  px(context, "#17507d", left + ((x * 7) % 20), top + 32, 12, 2);
  px(context, OUT, left, top, T, 26);
  px(context, "#5a3a24", left, top + 2, T, 20);
  px(context, "#8a5b31", left, top + 2, T, 3);
  px(context, "#3a2418", left, top + 18, T, 4);
  px(context, "#2e1d12", left + (x % 2 ? 0 : 38), top + 2, 2, 20);
  if (x === 3 || x === 9) {
    // Boia salva-vidas laranja e branca.
    pixelEllipse(context, left + 20, top + 13, 11, 10, OUT);
    pixelEllipse(context, left + 20, top + 13, 9, 8, "#ff6a3d");
    for (const [bx, by] of [[11, 11], [27, 11], [18, 5], [18, 19]]) px(context, "#f3efff", left + bx, top + by, 4, 3);
    pixelEllipse(context, left + 20, top + 13, 4, 3, "#5a3a24");
    px(context, "#ffb79b", left + 14, top + 7, 4, 2);
  } else if (x === 6) {
    pixelEllipse(context, left + 20, top + 14, 10, 7, OUT);
    pixelEllipse(context, left + 20, top + 14, 9, 6, "#c9a46a");
    pixelEllipse(context, left + 20, top + 14, 5, 3, "#8a6a3a");
    px(context, "#e8cd92", left + 15, top + 10, 5, 2);
  }
}

/** Lampiões pendurados na viga de cima (o brilho é animado em drawPierAmbience). */
export const PIER_LANTERNS = Object.freeze([{ x: 2, y: 0 }, { x: 6, y: 0 }, { x: 10, y: 0 }]);

function drawLantern(context, cx, cy) {
  px(context, OUT, cx - 1, cy - 14, 2, 8);
  px(context, OUT, cx - 6, cy - 7, 12, 16);
  px(context, "#2a1b12", cx - 5, cy - 6, 10, 2);
  px(context, "#ffcf6b", cx - 4, cy - 4, 8, 9);
  px(context, "#fff2b0", cx - 2, cy - 3, 3, 5);
  px(context, "#2a1b12", cx - 5, cy + 5, 10, 3);
}

/** Camada fixa: tábuas, caixotes e bordas (a água e as estacas do meio são animadas). */
export function drawPierStatic(context, grid, columns, rows) {
  px(context, "#0b2948", 0, 0, columns * T, rows * T);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const tile = grid[y * columns + x];
      const left = x * T, top = y * T;
      if (tile === EMPTY || tile === CRATE) drawPlankTile(context, left, top, x, y, grid, columns, rows);
      if (tile === CRATE) {
        const variant = Math.floor(hash(x * 5 + 2, y * 11 + 3) * 3);
        if (variant === 0) drawFishCrate(context, left, top);
        else if (variant === 1) drawBarrel(context, left, top);
        else drawTrap(context, left, top);
      }
      if (tile !== WALL || isInnerPost(grid, columns, rows, x, y)) continue;
      if (y === 0) drawTopBeam(context, left, top, x);
      else if (y === rows - 1) drawBottomBeam(context, left, top, x);
      else drawSidePiling(context, left, top, x, y);
    }
  }
  // Luz da noite: tudo fica num tom azulado; os lampiões (animados) esquentam a madeira por cima.
  px(context, "rgba(16,26,70,.38)", 0, 0, columns * T, rows * T);
  for (const lantern of PIER_LANTERNS) drawLantern(context, (lantern.x + 0.5) * T, lantern.y * T + 30);
}

// ------------------------------------------------------------------ água

let postSprite = null;
function innerPostSprite() {
  if (postSprite) return postSprite;
  const { canvas, context } = makeCanvas(T, T + 12);
  // Estaca grossa saindo da água: corpo, corda e o topo serrado.
  px(context, OUT, 7, 10, 26, 34);
  px(context, "#5a3a24", 9, 10, 22, 34);
  px(context, "#7a4f2e", 11, 10, 4, 34);
  px(context, "#3a2418", 25, 10, 4, 34);
  px(context, "#2e1d12", 9, 34, 22, 10);
  for (const [bx, by] of [[11, 36], [17, 38], [24, 35], [14, 40], [21, 41]]) { px(context, "#d8d4c8", bx, by, 3, 2); px(context, "#8c8676", bx, by + 2, 3, 1); }
  px(context, "#3f6b3a", 9, 32, 22, 2);
  // Corda amarrada.
  px(context, OUT, 7, 20, 26, 6);
  px(context, "#c9a46a", 8, 21, 24, 4);
  for (let i = 9; i < 32; i += 5) px(context, "#8a6a3a", i, 21, 2, 4);
  // Topo.
  pixelEllipse(context, 20, 10, 14, 8, OUT);
  pixelEllipse(context, 20, 10, 12, 6, "#a8743f");
  pixelEllipse(context, 20, 10, 8, 4, "#8a5b31");
  pixelEllipse(context, 20, 10, 4, 2, "#a8743f");
  px(context, "#d9a466", 12, 6, 6, 2);
  postSprite = canvas;
  return canvas;
}

function drawWaterTile(context, left, top, x, y, time, grid, columns, rows) {
  px(context, "#0a2544", left, top, T, T);
  px(context, "#0d2d52", left, top + 8, T, 24);
  // Ondinhas em pixel que andam devagar (e um reflexo da lua tremulando).
  for (let row = 0; row < 5; row += 1) {
    const wy = top + 4 + row * 8;
    const shift = Math.floor((time * 10 + hash(x, y + row) * 40 + row * 7) % 40);
    const segment = 8 + Math.floor(hash(x + row, y) * 10);
    const sx = left + ((shift + row * 13) % 40);
    px(context, "#17497a", Math.min(sx, left + T - segment), wy, segment, 2);
    if (row % 2 === 0) px(context, "#2f74a8", Math.min(sx + 2, left + T - 6), wy, 6, 2);
  }
  const shimmer = Math.sin(time * 2.2 + x * 1.7 + y * 0.6);
  if (shimmer > 0.6) px(context, "#8fd6ff", left + 10 + Math.floor(hash(x, y) * 16), top + 18 + Math.floor(hash(y, x) * 10), 8, 2);
  // Plâncton brilhando.
  for (let i = 0; i < 2; i += 1) {
    const blink = Math.sin(time * 3 + hash(x * 3 + i, y * 7) * 12);
    if (blink < 0.55) continue;
    const bx = left + 4 + Math.floor(hash(x * 11 + i, y * 2) * 32), by = top + 4 + Math.floor(hash(x, y * 13 + i) * 32);
    px(context, blink > 0.85 ? "#9ffcff" : "#2fb8c8", bx, by, 2, 2);
  }
  // Sombra e espessura das tábuas em volta do poço (visão 3/4: a beira de cima aparece mais).
  const solid = (dx, dy) => !isWater(grid, columns, rows, x + dx, y + dy);
  if (solid(0, -1)) {
    px(context, "#3a2418", left, top, T, 6);
    px(context, "#5a3a24", left, top, T, 2);
    px(context, "rgba(2,8,20,.55)", left, top + 6, T, 6);
    px(context, "#3f6b3a", left + 4 + Math.floor(hash(x, y) * 20), top + 5, 6, 2);
  }
  if (solid(-1, 0)) px(context, "rgba(2,8,20,.45)", left, top, 5, T);
  if (solid(1, 0)) px(context, "rgba(2,8,20,.3)", left + T - 3, top, 3, T);
  if (solid(0, 1)) { px(context, "rgba(160,230,255,.18)", left, top + T - 4, T, 2); }
}

/** Ponto (em px) de uma posição contínua do anel de 8 tiles em volta da estaca. */
const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
function ringPoint(pond, pos) {
  const n = RING.length;
  const p = ((pos % n) + n) % n;
  const base = Math.floor(p), frac = p - base;
  const [ax, ay] = RING[base], [bx, by] = RING[(base + 1) % n];
  return { x: (pond.x + ax + (bx - ax) * frac + 0.5) * T, y: (pond.y + ay + (by - ay) * frac + 0.5) * T };
}

const EEL_COLORS = {
  eel: { body: "#2f8f86", dark: "#1d5f5c", light: "#5fd0bd", spot: "#ffe14d", glow: "rgba(255,225,77,", eye: "#fff6a8" },
  queen: { body: "#7a3fc0", dark: "#4a2380", light: "#b47cff", spot: "#ff7bf2", glow: "rgba(255,123,242,", eye: "#ffffff" },
};

function drawUnderwaterEel(context, eel, time) {
  const colors = EEL_COLORS[eel.type];
  const size = eel.type === "queen" ? 1.25 : 1;
  for (let i = 7; i >= 0; i -= 1) {
    const point = ringPoint(eel.pond, eel.pos - eel.heading * i * 0.16);
    const sway = Math.sin(time * 7 + i * 0.9 + eel.wiggle) * 3;
    const r = Math.max(2, (6 - i * 0.5) * size);
    pixelEllipse(context, point.x + sway * 0.6, point.y + sway * 0.4, r + 1, r, "rgba(3,12,28,.75)");
    if (i % 2 === 0 && Math.sin(time * 5 + i) > -0.2) px(context, `${colors.glow}.7)`, point.x - 1 + sway * 0.6, point.y - 1, 2, 2);
  }
}

function drawRipple(context, ripple) {
  const p = ripple.age / 1.2;
  const r = (ripple.big ? 8 : 5) + p * (ripple.big ? 18 : 12);
  context.globalAlpha = Math.max(0, 1 - p);
  context.strokeStyle = "#9fe8ff";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(Math.round(ripple.x), Math.round(ripple.y + 4), r, r * 0.55, 0, 0, Math.PI * 2);
  context.stroke();
  context.globalAlpha = 1;
}

/**
 * Água animada dos poços, estacas do meio, enguias nadando por baixo e ondas.
 * Vem logo depois da camada fixa, antes de bombas e personagens.
 */
export function drawPierWater(context, grid, columns, rows, time, stage) {
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const inner = isInnerPost(grid, columns, rows, x, y);
      if (grid[y * columns + x] !== VOID && !inner) continue;
      drawWaterTile(context, x * T, y * T, x, y, time, grid, columns, rows);
    }
  }
  if (stage) {
    for (const eel of stage.eels) if (eel.alive && eel.state === "swim") drawUnderwaterEel(context, eel, time);
    for (const ripple of stage.ripples) drawRipple(context, ripple);
  }
  // Estacas no meio dos poços, com a ondinha em volta da base.
  const sprite = innerPostSprite();
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      if (!isInnerPost(grid, columns, rows, x, y)) continue;
      const wave = Math.round(Math.sin(time * 2 + x) * 1.5);
      pixelEllipse(context, x * T + 20, y * T + 36, 17 + wave, 5, "rgba(159,232,255,.35)");
      context.drawImage(sprite, x * T, y * T - 8);
    }
  }
}

// ------------------------------------------------------------------ enguias fora d'água

function drawEelHead(context, cx, baseY, eel, time, rise, { mouthOpen = false, dizzy = false } = {}) {
  const colors = EEL_COLORS[eel.type];
  const queen = eel.type === "queen";
  const flash = eel.hitFlash > 0 && Math.floor(eel.hitFlash * 20) % 2 === 0;
  const body = flash ? "#ffffff" : colors.body;
  const dark = flash ? "#ffe4a8" : colors.dark;
  const light = flash ? "#ffffff" : colors.light;
  const w = queen ? 12 : 10;
  const neck = Math.max(4, Math.round(rise));
  const top = baseY - neck - 14;
  const sway = Math.round(Math.sin(time * 6 + eel.wiggle) * 2);
  // Pescoço saindo da água.
  px(context, OUT, cx - w + 2 + sway, top + 10, (w - 2) * 2, neck + 6);
  px(context, dark, cx - w + 4 + sway, top + 10, (w - 4) * 2, neck + 4);
  px(context, body, cx - w + 4 + sway, top + 10, 6, neck + 4);
  for (let sy = top + 14; sy < baseY - 2; sy += 6) px(context, colors.spot, cx - 2 + sway, sy, 3, 2);
  // Cabeça.
  const hx = cx + sway;
  pixelEllipse(context, hx, top + 6, w + 1, 9, OUT);
  pixelEllipse(context, hx, top + 6, w - 1, 7, body);
  pixelEllipse(context, hx - 3, top + 3, w - 5, 3, light);
  px(context, dark, hx - w + 2, top + 9, (w - 2) * 2, 2);
  // Olhos.
  if (dizzy) {
    for (const ex of [-6, 3]) { px(context, OUT, hx + ex, top + 3, 4, 1); px(context, OUT, hx + ex + 1, top + 2, 2, 3); }
  } else {
    for (const ex of [-7, 3]) {
      px(context, OUT, hx + ex - 1, top + 1, 6, 6);
      px(context, colors.eye, hx + ex, top + 2, 4, 4);
      px(context, OUT, hx + ex + 2, top + 3, 2, 3);
    }
    px(context, OUT, hx - 8, top, 5, 1);
    px(context, OUT, hx + 4, top, 5, 1);
  }
  // Boca.
  if (mouthOpen) {
    px(context, OUT, hx - 5, top + 8, 10, 6);
    px(context, "#5a1030", hx - 4, top + 9, 8, 4);
    px(context, "#ffffff", hx - 4, top + 9, 2, 2);
    px(context, "#ffffff", hx + 2, top + 9, 2, 2);
  } else {
    px(context, OUT, hx - 4, top + 10, 8, 2);
  }
  // Barbatana e coroa da rainha.
  px(context, OUT, hx - 2, top - 5, 4, 3);
  px(context, colors.spot, hx - 1, top - 4, 2, 2);
  if (queen) {
    px(context, OUT, hx - 9, top - 8, 18, 6);
    px(context, "#ffd24d", hx - 8, top - 6, 16, 3);
    for (const sx of [-8, -2, 4]) { px(context, OUT, sx + hx - 1, top - 12, 6, 5); px(context, "#ffd24d", sx + hx, top - 11, 4, 4); }
    px(context, "#ff4fa3", hx - 1, top - 6, 2, 2);
    px(context, "#fff2a8", hx - 7, top - 6, 3, 1);
  }
  // Barbatanas laterais.
  px(context, OUT, hx - w - 4, top + 6, 5, 5);
  px(context, light, hx - w - 3, top + 7, 3, 3);
  px(context, OUT, hx + w - 1, top + 6, 5, 5);
  px(context, light, hx + w, top + 7, 3, 3);
  return { x: hx, y: top + 6 };
}

/** Faíscas em volta da enguia carregando o choque. */
function drawSparks(context, cx, cy, time, color, amount = 6, radius = 18) {
  for (let i = 0; i < amount; i += 1) {
    const a = time * 5 + i * ((Math.PI * 2) / amount);
    const r = radius + Math.sin(time * 13 + i) * 5;
    const sx = cx + Math.cos(a) * r, sy = cy + Math.sin(a) * r * 0.7;
    px(context, color, sx - 1, sy - 3, 2, 6);
    px(context, color, sx - 3, sy - 1, 6, 2);
    px(context, "#ffffff", sx - 1, sy - 1, 2, 2);
  }
}

/** Linha de raio em zigue-zague, estável por alguns quadros (sem tremer demais). */
function drawBolt(context, x1, y1, x2, y2, seed, time) {
  const segments = 5;
  const frame = Math.floor(time * 18);
  const points = [[x1, y1]];
  for (let i = 1; i < segments; i += 1) {
    const p = i / segments;
    const jitter = (hash(seed * 3 + i, frame) - 0.5) * 16;
    const nx = -(y2 - y1), ny = x2 - x1;
    const len = Math.hypot(nx, ny) || 1;
    points.push([x1 + (x2 - x1) * p + (nx / len) * jitter, y1 + (y2 - y1) * p + (ny / len) * jitter]);
  }
  points.push([x2, y2]);
  for (const [width, color] of [[6, "rgba(79,243,255,.35)"], [4, "#4ff3ff"], [2, "#ffffff"]]) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineJoin = "miter";
    context.beginPath();
    points.forEach(([x, y], index) => (index ? context.lineTo(Math.round(x), Math.round(y)) : context.moveTo(Math.round(x), Math.round(y))));
    context.stroke();
  }
}

/** Pedaço da rede: trouxa de malha com boias de cortiça. */
export function drawNetPiece(context, cx, cy, time, { glow = true } = {}) {
  if (glow) {
    const pulse = 0.5 + Math.sin(time * 4) * 0.5;
    pixelEllipse(context, cx, cy + 9, 16 + pulse * 3, 5, `rgba(255,225,77,${(0.25 + pulse * 0.2).toFixed(2)})`);
  }
  px(context, "rgba(5,8,20,.45)", cx - 12, cy + 8, 24, 4);
  pixelEllipse(context, cx, cy, 14, 10, OUT);
  pixelEllipse(context, cx, cy, 12, 8, "#2c4250");
  // Malha.
  context.fillStyle = "#e8dcb8";
  for (let i = -12; i <= 12; i += 5) {
    for (let j = -8; j <= 8; j += 2) {
      const a = cx + i + j * 0.5, b = cy + j;
      if (((a - cx) / 12) ** 2 + ((b - cy) / 8) ** 2 < 1) context.fillRect(Math.round(a), Math.round(b), 1, 1);
      const c2 = cx + i - j * 0.5;
      if (((c2 - cx) / 12) ** 2 + ((b - cy) / 8) ** 2 < 1) context.fillRect(Math.round(c2), Math.round(b), 1, 1);
    }
  }
  // Boias.
  for (const [fx, fy] of [[-9, -4], [8, -5], [0, 5]]) {
    px(context, OUT, cx + fx - 3, cy + fy - 3, 7, 6);
    px(context, "#ff8f3d", cx + fx - 2, cy + fy - 2, 5, 4);
    px(context, "#ffd0a0", cx + fx - 2, cy + fy - 2, 2, 1);
  }
  // Brilho girando.
  if (glow && Math.floor(time * 3) % 3 === 0) {
    px(context, "#ffffff", cx + 10, cy - 12, 2, 6);
    px(context, "#ffffff", cx + 8, cy - 10, 6, 2);
  }
}

/** Avisos no chão, raios, enguias de fora d'água e os pedaços da rede. */
export function drawPierEntities(context, stage, time) {
  if (!stage) return;
  // Aviso: casas que vão levar choque piscam em amarelo.
  for (const tile of stage.danger) {
    const blink = Math.floor(time * (6 + tile.warn * 10)) % 2;
    const alpha = 0.18 + tile.warn * 0.3 + (blink ? 0.12 : 0);
    px(context, `rgba(255,225,77,${alpha.toFixed(2)})`, tile.x * T + 2, tile.y * T + 2, T - 4, T - 4);
    const color = blink ? "#ffe14d" : "#ff6b3d";
    for (const [cx, cy, w, h] of [[2, 2, 8, 2], [2, 2, 2, 8], [30, 2, 8, 2], [36, 2, 2, 8], [2, 36, 8, 2], [2, 30, 2, 8], [30, 36, 8, 2], [36, 30, 2, 8]]) px(context, color, tile.x * T + cx, tile.y * T + cy, w, h);
  }
  // Casas eletrificadas.
  for (const zap of stage.zaps) {
    const fade = 1 - zap.age / zap.life;
    for (const tile of zap.tiles) {
      px(context, `rgba(159,252,255,${(0.2 + fade * 0.35).toFixed(2)})`, tile.x * T, tile.y * T, T, T);
      if (Math.floor(time * 20 + tile.x) % 2) px(context, "#ffffff", tile.x * T + 8 + ((tile.y * 7) % 20), tile.y * T + 10, 2, 2);
    }
  }
  for (const net of stage.nets) {
    const p = Math.min(1, net.flight / 0.7);
    const toX = (net.x + 0.5) * T, toY = (net.y + 0.5) * T;
    const x = net.fromX + (toX - net.fromX) * p;
    const y = net.fromY + (toY - net.fromY) * p - Math.sin(p * Math.PI) * 46;
    const bob = p >= 1 ? Math.round(Math.sin(net.age * 4) * 2) : 0;
    drawNetPiece(context, x, y + bob, time, { glow: p >= 1 });
  }
  for (const eel of stage.eels) {
    const colors = EEL_COLORS[eel.type];
    const rules = stage.rules[eel.type];
    if (!eel.alive) {
      // Desmaiada: boia de barriga para cima, com estrelinhas, e afunda.
      const p = eel.dying / 1.1;
      context.globalAlpha = Math.max(0, 1 - p);
      drawEelHead(context, eel.x, eel.y + 6 + p * 8, eel, time, 4, { dizzy: true });
      for (let i = 0; i < 3; i += 1) {
        const a = time * 6 + i * 2.1;
        px(context, "#ffe14d", eel.x + Math.cos(a) * 12 - 1, eel.y - 22 + Math.sin(a) * 4, 3, 3);
      }
      context.globalAlpha = 1;
      continue;
    }
    if (eel.state === "swim") continue;
    let rise = 0;
    if (eel.state === "rise") rise = Math.min(1, eel.stateTime / Math.min(rules.rise, 0.5)) * 14;
    else if (eel.state === "zap") rise = 18;
    else if (eel.state === "dive") rise = Math.max(0, 1 - eel.stateTime / rules.dive) * 16;
    // Corcovas do corpo atrás da cabeça.
    const back = ringPoint(eel.pond, eel.pos - eel.heading * 0.45);
    pixelEllipse(context, back.x, back.y + 4, 8, 5, OUT);
    pixelEllipse(context, back.x, back.y + 3, 6, 3, colors.body);
    px(context, colors.spot, back.x - 1, back.y + 1, 3, 2);
    // Água borbulhando em volta.
    const ring = 10 + Math.sin(time * 9) * 2;
    pixelEllipse(context, eel.x, eel.y + 6, ring + 4, 5, "rgba(159,232,255,.45)");
    const head = drawEelHead(context, eel.x, eel.y + 6, eel, time, rise, { mouthOpen: eel.state === "zap" });
    if (eel.state === "rise") {
      context.fillStyle = `${colors.glow}${(0.18 + Math.min(1, eel.stateTime / rules.rise) * 0.3).toFixed(2)})`;
      context.beginPath();
      context.arc(head.x, head.y, 22, 0, Math.PI * 2);
      context.fill();
      drawSparks(context, head.x, head.y, time, colors.spot, eel.type === "queen" ? 8 : 6);
    }
    if (eel.state === "zap") {
      context.fillStyle = `${colors.glow}.35)`;
      context.beginPath();
      context.arc(head.x, head.y, 28, 0, Math.PI * 2);
      context.fill();
      const zap = stage.zaps.find((entry) => entry.eelId === eel.id);
      zap?.tiles.forEach((tile, index) => drawBolt(context, head.x, head.y, (tile.x + 0.5) * T, (tile.y + 0.5) * T, eel.id * 10 + index, time));
      drawSparks(context, head.x, head.y, time, "#ffffff", 4, 14);
    }
    // Vida da rainha.
    if (eel.maxHp > 1) {
      for (let i = 0; i < eel.maxHp; i += 1) {
        px(context, OUT, head.x - 9 + i * 10, head.y - 30, 8, 5);
        px(context, i < eel.hp ? "#ff4fa3" : "#2b2f3a", head.x - 8 + i * 10, head.y - 29, 6, 3);
      }
    }
  }
}

/** Brilho dos lampiões, gotas pingando das vigas, névoa e vinheta. */
export function drawPierAmbience(context, width, height, time, { reducedMotion = false } = {}) {
  const t = reducedMotion ? 0 : time;
  context.save();
  context.globalCompositeOperation = "lighter";
  for (const lantern of PIER_LANTERNS) {
    const cx = (lantern.x + 0.5) * T, cy = lantern.y * T + 30;
    const flicker = 0.85 + Math.sin(t * 9 + lantern.x) * 0.05 + Math.sin(t * 23 + lantern.x * 3) * 0.04;
    const glow = context.createRadialGradient(cx, cy, 2, cx, cy + 30, 120);
    glow.addColorStop(0, `rgba(255,200,110,${(0.38 * flicker).toFixed(3)})`);
    glow.addColorStop(0.45, `rgba(255,150,60,${(0.1 * flicker).toFixed(3)})`);
    glow.addColorStop(1, "rgba(255,150,60,0)");
    context.fillStyle = glow;
    context.fillRect(cx - 130, cy - 40, 260, 200);
  }
  context.restore();
  // Gotas caindo da viga de cima.
  if (!reducedMotion) {
    for (let i = 0; i < 5; i += 1) {
      const period = 2.4 + hash(i, 3) * 1.8;
      const p = ((time + hash(i, 9) * period) % period) / period;
      const dx = Math.floor(hash(i, 1) * 11 + 1) * T + 10 + Math.floor(hash(i, 2) * 20);
      const fall = Math.min(1, p * 1.6);
      const dy = 40 + fall * (height * 0.55 + hash(i, 4) * height * 0.3);
      if (fall < 1) {
        px(context, "#9fe8ff", dx, dy, 2, 5);
        px(context, "#ffffff", dx, dy, 2, 2);
      } else {
        const splash = (p - 0.625) / 0.375;
        context.globalAlpha = Math.max(0, 1 - splash);
        px(context, "#9fe8ff", dx - 6 - splash * 6, dy - 2 - splash * 4, 2, 2);
        px(context, "#9fe8ff", dx + 6 + splash * 6, dy - 2 - splash * 4, 2, 2);
        context.globalAlpha = 1;
      }
    }
  }
  // Névoa noturna e cantos escuros.
  const vignette = context.createRadialGradient(width / 2, height / 2, height * 0.35, width / 2, height / 2, height * 0.9);
  vignette.addColorStop(0, "rgba(4,8,24,0)");
  vignette.addColorStop(1, "rgba(4,8,24,.55)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}

// ------------------------------------------------------------------ Seu Tobias, o pescador

const mirror = (rows) => rows.map((half) => half + [...half.slice(0, -1)].reverse().join(""));
const FISHER_ROWS = mirror([
  "....kkkk",
  "...kYYYY",
  "..kYYYhY",
  "..kYYYYY",
  "kkyyyyyy",
  ".kySSSSS",
  "..ksesss",
  "..kssssS",
  "..kbsbbb",
  "..kbbbbb",
  ".kcbbbbb",
  "kcCkbbbb",
  "kcCcckbb",
  "kcCccccc",
  ".kcccccc",
  ".kmmmmGm",
  "..kddddd",
  "...kddkk",
  "...kDDk.",
  "...kkkk.",
]);
const FISHER_COLORS = {
  k: OUT, Y: "#ffd24d", y: "#c99a22", h: "#fff2a8", S: "#c98a62", s: "#f1b98a", e: OUT,
  b: "#eef2f4", c: "#2f6b5a", C: "#4f9a7f", m: "#6b4527", G: "#ffd24d", d: "#2b4f8a", D: "#1b2233",
};
/** Rosto do pescador em pixel art, para o retrato da caixa de diálogo. */
export const FISHER_FACE = Object.freeze({ rows: FISHER_ROWS.slice(0, 12), colors: FISHER_COLORS });

let fisherSprite = null;
function fisherCanvas() {
  if (fisherSprite) return fisherSprite;
  const scale = 2;
  const { canvas, context } = makeCanvas(FISHER_ROWS[0].length * scale, FISHER_ROWS.length * scale);
  FISHER_ROWS.forEach((row, y) => [...row].forEach((cell, x) => {
    if (FISHER_COLORS[cell]) px(context, FISHER_COLORS[cell], x * scale, y * scale, scale, scale);
  }));
  fisherSprite = canvas;
  return canvas;
}

/**
 * Seu Tobias com os pés em (x, y), segurando a vara (linha caindo para o mar) e com o
 * balde de peixes ao lado. `attention` mostra o "!" de missão; `happy` mostra um coração.
 */
export function drawFisher(context, x, y, time, { talking = false, attention = false, happy = false } = {}) {
  const sprite = fisherCanvas();
  const bob = Math.floor(time * 1.4) % 2;
  const left = Math.round(x - sprite.width / 2), top = Math.round(y - sprite.height - bob);
  pixelEllipse(context, x, y, 13, 3, "rgba(10,14,40,.45)");
  // Balde com peixes à esquerda.
  const bx = left - 14, by = y - 14;
  px(context, OUT, bx, by, 14, 14);
  px(context, "#5f7f96", bx + 1, by + 2, 12, 11);
  px(context, "#8fb0c4", bx + 2, by + 2, 3, 10);
  px(context, "#24323e", bx + 1, by + 1, 12, 3);
  px(context, "#c9d3db", bx + 3, by - 3, 3, 5);
  px(context, "#9fb4c4", bx + 8, by - 2, 3, 4);
  px(context, OUT, bx + 2, by - 4, 5, 1);
  // Vara na mão direita, subindo para a direita, com a linha e a boia no mar.
  const rodSway = Math.sin(time * 1.3) * 1.5;
  const handX = left + sprite.width - 6, handY = top + 26;
  const tipX = handX + 22, tipY = handY - 26 + rodSway;
  context.strokeStyle = OUT;
  context.lineWidth = 3;
  context.beginPath(); context.moveTo(handX, handY); context.lineTo(tipX, tipY); context.stroke();
  context.strokeStyle = "#a8743f";
  context.lineWidth = 1;
  context.beginPath(); context.moveTo(handX, handY); context.lineTo(tipX, tipY); context.stroke();
  context.strokeStyle = "rgba(232,241,255,.75)";
  context.beginPath(); context.moveTo(tipX, tipY); context.lineTo(tipX + 3, tipY - 6 + rodSway); context.stroke();
  px(context, "#ff4d6d", tipX + 2, tipY - 9 + rodSway, 3, 3);
  context.drawImage(sprite, left, top);
  // Mão segurando a vara.
  px(context, OUT, handX - 3, handY - 3, 6, 6);
  px(context, "#f1b98a", handX - 2, handY - 2, 4, 4);
  if (talking && Math.floor(time * 8) % 2) px(context, "#5a1030", left + 13, top + 18, 4, 2);
  if (attention) {
    // Balão com "!" pulando, como nas missões de RPG.
    const hop = Math.round(Math.abs(Math.sin(time * 4)) * 3);
    const cx = x, cy = top - 12 - hop;
    px(context, OUT, cx - 7, cy - 9, 14, 16);
    px(context, "#ffe14d", cx - 6, cy - 8, 12, 14);
    px(context, OUT, cx - 1, cy - 6, 2, 7);
    px(context, OUT, cx - 1, cy + 3, 2, 2);
    px(context, OUT, cx - 2, cy + 7, 4, 2);
  } else if (happy) {
    const cy = top - 10 - Math.round(Math.abs(Math.sin(time * 2)) * 2);
    for (const [hx, hy, w] of [[-5, 0, 4], [1, 0, 4], [-6, 2, 12], [-5, 4, 10], [-3, 6, 6], [-1, 8, 2]]) px(context, "#ff6b8b", x + hx, cy + hy, w, 2);
  }
}
