// Arte da missão "Apagão na Usina": a sala de máquinas da Usina Raivolt, os geradores, o reator,
// os robôs de Krant, o Mega Dreno e a iluminação (a sala começa no escuro e acende por setores).
// Mesma escala das outras fases: tiles de 40 px, "pixels" de 2 px, luz de cima à esquerda e
// contorno escuro.
import { CRATE, EMPTY, TILE_SIZE, WALL } from "../shared/constants.js";
import { GENERATORS } from "./plant-stage.js";
import { drawTechnician, pixelEllipse } from "./plaza-art.js";
import { dangerTile, drawSparks } from "./pond-art.js";

const T = TILE_SIZE;
const OUT = "#0d0b1e";
const STEEL = ["#1b2138", "#262e4a", "#343e60", "#47537a", "#66759f", "#9aa9cb", "#d5def0"];
const COPPER = ["#5e2c1c", "#8f4726", "#c4703a", "#eda562", "#ffd9a6"];
const RED = ["#4a1020", "#7e1c2e", "#b82c3c", "#e8505a", "#ff9a8e"];
const CYAN = ["#0c4a6a", "#1582ac", "#2cc4ea", "#86f0ff", "#e6ffff"];
const YELLOW = ["#7a4e10", "#c08a1c", "#f0b830", "#ffe073", "#fff5c4"];
const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
/** Caixa com contorno, luz em cima/à esquerda e sombra embaixo/à direita. */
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

// ------------------------------------------------------------------ sala (camada fixa)

function drawFloorPlate(context, left, top, x, y) {
  const walkway = x === 6 || y === 5;
  px(context, STEEL[1], left, top, T, T);
  if (walkway) {
    // Passarela central de grade, com a tubulação passando por baixo.
    px(context, "#141a30", left + 2, top + 2, 36, 36);
    px(context, COPPER[0], left + (x === 6 ? 14 : 2), top + (x === 6 ? 2 : 14), x === 6 ? 12 : 36, x === 6 ? 36 : 12);
    px(context, COPPER[1], left + (x === 6 ? 16 : 2), top + (x === 6 ? 2 : 16), x === 6 ? 4 : 36, x === 6 ? 36 : 4);
    for (let i = 2; i < 38; i += 6) { px(context, STEEL[3], left + i, top + 2, 2, 36); px(context, STEEL[2], left + 2, top + i, 36, 2); }
    px(context, STEEL[4], left + 2, top + 2, 36, 2); px(context, STEEL[4], left + 2, top + 2, 2, 36);
    return;
  }
  const tone = hash(x * 3, y * 7);
  px(context, tone > 0.6 ? "#323c5e" : tone > 0.3 ? STEEL[2] : "#2f3859", left + 1, top + 1, 38, 38);
  px(context, STEEL[3], left + 1, top + 1, 38, 2); px(context, STEEL[3], left + 1, top + 1, 2, 38);
  px(context, STEEL[1], left + 1, top + 37, 38, 2); px(context, STEEL[1], left + 37, top + 1, 2, 38);
  // Chapa xadrez: tracinhos alternados.
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) {
    const flip = (i + j) % 2;
    px(context, STEEL[3], left + 7 + i * 8, top + 8 + j * 8, flip ? 4 : 2, flip ? 2 : 4);
  }
  for (const [dx, dy] of [[4, 4], [34, 4], [4, 34], [34, 34]]) { px(context, OUT, left + dx, top + dy, 2, 2); px(context, STEEL[5], left + dx, top + dy, 2, 1); }
  if (tone > 0.86) { px(context, "#1e2540", left + 12, top + 18, 14, 6); px(context, "#1e2540", left + 16, top + 14, 6, 14); } // mancha de óleo
}

/** Transformador alto com isoladores de cerâmica. */
function drawTransformer(context, left, top) {
  px(context, "rgba(6,8,24,.5)", left + 4, top + 34, 36, 6);
  box(context, [STEEL[1], STEEL[3], STEEL[5]], left + 3, top + 2, 34, 36);
  for (let i = 0; i < 4; i += 1) { px(context, STEEL[1], left + 8 + i * 7, top + 12, 4, 20); px(context, STEEL[4], left + 8 + i * 7, top + 12, 2, 20); }
  for (const dx of [8, 24]) {
    px(context, OUT, left + dx - 1, top - 12, 10, 18);
    for (let i = 0; i < 3; i += 1) { px(context, COPPER[2], left + dx, top - 10 + i * 5, 8, 3); px(context, COPPER[4], left + dx, top - 10 + i * 5, 3, 1); }
    px(context, STEEL[6], left + dx + 2, top - 14, 4, 4);
  }
  px(context, YELLOW[2], left + 14, top + 18, 12, 11); px(context, OUT, left + 20, top + 19, 2, 4); px(context, OUT, left + 17, top + 22, 5, 2); px(context, OUT, left + 17, top + 24, 2, 4);
}

/** Caixa de equipamento da Krant (quebrável). */
function drawKrantCrate(context, left, top) {
  px(context, "rgba(6,8,24,.5)", left + 5, top + 35, 33, 4);
  box(context, [RED[1], RED[2], RED[3]], left + 2, top + 4, 36, 34);
  px(context, RED[3], left + 4, top + 6, 32, 7); px(context, RED[4], left + 4, top + 6, 32, 2); px(context, OUT, left + 4, top + 13, 32, 2);
  for (const dx of [4, 32]) { px(context, STEEL[2], left + dx, top + 6, 4, 30); px(context, STEEL[5], left + dx, top + 6, 2, 30); }
  px(context, OUT, left + 12, top + 18, 16, 15); px(context, "#fff0dc", left + 13, top + 19, 14, 13);
  // "K" da Krant.
  px(context, RED[2], left + 16, top + 21, 3, 9); px(context, RED[2], left + 19, top + 24, 2, 3); px(context, RED[2], left + 21, top + 21, 3, 4); px(context, RED[2], left + 21, top + 26, 3, 4);
}
/** Tambor de óleo isolante (quebrável). */
function drawDrum(context, left, top) {
  pixelEllipse(context, left + 22, top + 35, 16, 5, "rgba(6,8,24,.5)");
  px(context, OUT, left + 5, top + 8, 30, 28); pixelEllipse(context, left + 20, top + 34, 15, 5, OUT);
  px(context, "#2b6b8a", left + 7, top + 10, 26, 24); pixelEllipse(context, left + 20, top + 33, 13, 4, "#2b6b8a");
  px(context, "#5fb0cc", left + 9, top + 10, 4, 24); px(context, "#17415c", left + 27, top + 10, 6, 24);
  for (const dy of [16, 27]) { px(context, OUT, left + 7, top + dy, 26, 2); px(context, "#8fd4e6", left + 7, top + dy + 2, 26, 1); }
  pixelEllipse(context, left + 20, top + 9, 15, 6, OUT); pixelEllipse(context, left + 20, top + 9, 13, 4, "#4694b0"); px(context, "#c2ecff", left + 12, top + 7, 8, 1);
  px(context, OUT, left + 23, top + 8, 5, 3);
  px(context, YELLOW[2], left + 15, top + 19, 10, 7); px(context, OUT, left + 19, top + 20, 2, 3); px(context, OUT, left + 19, top + 24, 2, 1);
}

function drawRoomWalls(context, columns, rows) {
  const width = columns * T, height = rows * T;
  px(context, STEEL[0], 0, 0, width, height);
  // Parede do fundo: painéis, canos de cobre e lâmpadas de serviço.
  px(context, STEEL[2], 0, 0, width, T);
  for (let x = 0; x < width; x += 40) { px(context, STEEL[1], x, 0, 2, T); px(context, STEEL[3], x + 2, 0, 2, T); }
  px(context, OUT, 0, 30, width, 6); px(context, COPPER[1], 0, 31, width, 4); px(context, COPPER[3], 0, 31, width, 1);
  for (let x = 20; x < width; x += 80) { px(context, OUT, x - 5, 28, 10, 10); px(context, STEEL[4], x - 4, 29, 8, 8); px(context, STEEL[6], x - 4, 29, 8, 2); }
  hazard(context, T, 36, width - T * 2, 4, 10);
  // Laterais: painéis de controle, canos e válvulas.
  for (const right of [false, true]) {
    const x0 = right ? width - T : 0, inner = right ? x0 : T - 6;
    px(context, STEEL[1], x0, T, T, height - T);
    px(context, OUT, inner, T, 6, height - T * 2); px(context, STEEL[4], inner + 2, T, 2, height - T * 2);
    for (let y = 1; y < rows - 1; y += 1) {
      const top = y * T, left = x0 + (right ? 8 : 2), kind = (y + (right ? 1 : 0)) % 3;
      if (kind === 0) {
        // Quadro de medidores.
        box(context, [STEEL[1], STEEL[3], STEEL[5]], left, top + 3, 30, 34);
        for (const [dx, dy] of [[8, 11], [21, 11]]) { pixelEllipse(context, left + dx, top + dy, 6, 6, OUT); pixelEllipse(context, left + dx, top + dy, 4, 4, "#fff0dc"); px(context, RED[2], left + dx, top + dy - 3, 1, 4); }
        for (let i = 0; i < 4; i += 1) { px(context, OUT, left + 5 + i * 6, top + 21, 3, 11); px(context, STEEL[6], left + 5 + i * 6, top + 22 + (i % 2) * 5, 3, 4); }
      } else if (kind === 1) {
        // Canos verticais com válvula.
        for (const [dx, tone] of [[4, COPPER], [18, STEEL.slice(1)]]) { px(context, OUT, left + dx, top, 10, T); px(context, tone[2], left + dx + 2, top, 6, T); px(context, tone[4], left + dx + 2, top, 2, T); }
        pixelEllipse(context, left + 9, top + 20, 9, 9, OUT); pixelEllipse(context, left + 9, top + 20, 7, 7, RED[2]); pixelEllipse(context, left + 9, top + 20, 4, 4, STEEL[1]); px(context, RED[3], left + 3, top + 19, 12, 2); px(context, RED[3], left + 8, top + 14, 2, 12);
      } else {
        // Armário de disjuntores.
        box(context, [STEEL[0], STEEL[2], STEEL[4]], left + 1, top + 2, 28, 36);
        for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) { px(context, OUT, left + 6 + i * 7, top + 8 + j * 9, 5, 7); px(context, j % 2 ? COPPER[2] : STEEL[5], left + 7 + i * 7, top + 9 + j * 9, 3, 3); }
      }
    }
  }
  // Parede da frente vista de cima, com a porta aberta no meio.
  const top = (rows - 1) * T;
  px(context, OUT, 0, top, width, T); px(context, STEEL[3], 0, top + 2, width, 12); px(context, STEEL[5], 0, top + 2, width, 2);
  hazard(context, 0, top + 14, width, 6, 10);
  px(context, STEEL[1], 0, top + 20, width, 20);
  for (let x = 10; x < width; x += 40) { px(context, STEEL[0], x, top + 24, 22, 10); px(context, STEEL[2], x, top + 24, 22, 2); }
  px(context, OUT, 224, top, 72, T); px(context, "#2f3859", 228, top, 64, T);
  for (let y = 4; y < T; y += 8) px(context, STEEL[1], 228, top + y, 64, 2);
  for (const x of [220, 292]) { box(context, [YELLOW[0], YELLOW[2], YELLOW[3]], x, top - 4, 8, T + 4); for (let y = 4; y < T; y += 12) px(context, OUT, x + 2, top + y, 4, 5); }
}

/** Camada fixa: piso, paredes, transformadores e caixas. Geradores e reator são animados. */
export function drawPlantStatic(context, grid, columns, rows) {
  drawRoomWalls(context, columns, rows);
  const inside = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  const generatorAt = (x, y) => GENERATORS.some((gen) => gen.y === y && (gen.x === x || gen.x + 1 === x));
  inside((tile, left, top, x, y) => drawFloorPlate(context, left, top, x, y));
  // Faixa de segurança em volta do reator.
  for (const [x, y, w, h] of [[196, 156, 128, 4], [196, 280, 128, 4]]) hazard(context, x, y, w, h, 8);
  for (const x of [196, 320]) for (let y = 156; y < 284; y += 16) { px(context, OUT, x, y, 4, 16); px(context, YELLOW[2], x, y, 4, 8); }
  inside((tile, left, top, x, y) => { if (tile === EMPTY && y > 1 && [WALL, CRATE].includes(grid[(y - 1) * columns + x])) px(context, "rgba(6,8,24,.3)", left, top, T, 6); });
  inside((tile, left, top, x, y) => {
    if (tile === WALL && !generatorAt(x, y)) drawTransformer(context, left, top);
    else if (tile === CRATE) (hash(x * 5 + 1, y * 11 + 2) > 0.42 ? drawKrantCrate : drawDrum)(context, left, top);
  });
}

// ------------------------------------------------------------------ cabos, geradores e reator

/** Caminho do cabo de cada gerador até o reator, em quadradinhos de 4 px. */
const CABLES = Object.fromEntries(GENERATORS.map(({ id }) => {
  const fx = id.endsWith("e") ? (x) => 520 - x : (x) => x, fy = id.startsWith("s") ? (y) => 440 - y : (y) => y;
  const points = [[120, 122], [120, 142], [214, 142], [214, 172]], path = [];
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / 4;
    for (let s = 0; s < steps; s += 1) path.push({ x: fx(ax + ((bx - ax) * s) / steps), y: fy(ay + ((by - ay) * s) / steps) });
  }
  return [id, path];
}));

function drawCable(context, grid, columns, gen, stage, time) {
  const path = CABLES[gen.id], lit = gen.power > 0;
  const { boss } = stage, surge = gen.plugged && boss.overload > 0;
  path.forEach(({ x, y }, i) => {
    if (grid[Math.floor(y / T) * columns + Math.floor(x / T)] === CRATE) return;
    px(context, OUT, x - 4, y - 4, 9, 9);
    // A energia corre do gerador para o reator; ligada ao Mega Dreno, ela fica vermelha.
    const flow = (i * 4 - time * (gen.plugged ? 150 : 70)) % 36, pulse = flow < -26 || (flow > 0 && flow < 10);
    const on = gen.power * path.length > i;
    const color = surge && Math.abs(i - boss.overload * path.length) < 5 ? "#ffffff" : gen.plugged ? (pulse ? RED[4] : RED[2]) : lit && on ? (pulse ? CYAN[4] : CYAN[2]) : STEEL[2];
    px(context, color, x - 2, y - 2, 5, 5);
  });
  if (surge) { const at = path[Math.min(path.length - 1, Math.floor(boss.overload * path.length))]; drawSparks(context, at.x, at.y, time, 9, 8); }
}

function drawGenerator(context, gen, stage, time) {
  const left = gen.x * T, top = gen.y * T, on = gen.power > 0.2, shake = gen.flash > 0 ? Math.sin(time * 60) * 2 : 0;
  const x = left + shake, cy = top + 14;
  px(context, "rgba(6,8,24,.55)", left + 2, top + 34, 80, 6);
  // Base de ferro com parafusos.
  box(context, [STEEL[1], STEEL[2], STEEL[4]], x + 1, top + 22, 78, 17);
  for (let i = 0; i < 4; i += 1) { px(context, OUT, x + 7 + i * 20, top + 32, 6, 4); px(context, STEEL[5], x + 8 + i * 20, top + 32, 4, 2); }
  // Cilindro deitado: tampas de aço e o enrolamento de cobre no meio.
  px(context, OUT, x + 5, cy - 20, 70, 38);
  for (const dx of [7, 57]) { px(context, STEEL[3], x + dx, cy - 18, 16, 34); px(context, STEEL[6], x + dx, cy - 16, 16, 4); px(context, STEEL[4], x + dx, cy - 12, 16, 8); px(context, STEEL[1], x + dx, cy + 8, 16, 8); }
  for (let i = 0; i < 8; i += 1) {
    const bx = x + 24 + i * 4;
    px(context, COPPER[1], bx, cy - 18, 4, 34); px(context, COPPER[3], bx, cy - 16, 3, 9); px(context, COPPER[4], bx, cy - 15, 2, 3); px(context, COPPER[2], bx, cy - 7, 3, 12); px(context, COPPER[0], bx + 3, cy - 18, 1, 34);
  }
  if (on) for (let i = 0; i < 3; i += 1) { const slide = (time * 40 + i * 11) % 32; px(context, i % 2 ? CYAN[3] : CYAN[4], x + 24 + slide, cy - 18, 2, 34); }
  // Ventoinha na tampa esquerda e mostrador na direita.
  pixelEllipse(context, x + 15, cy + 1, 8, 8, OUT); pixelEllipse(context, x + 15, cy + 1, 6, 6, on ? CYAN[0] : STEEL[0]);
  const spin = on ? time * 14 : 0.6;
  for (let i = 0; i < 3; i += 1) for (let r = 1; r < 6; r += 2) px(context, on ? CYAN[3] : STEEL[4], x + 14 + Math.cos(spin + i * 2.09) * r, cy + Math.sin(spin + i * 2.09) * r, 2, 2);
  px(context, OUT, x + 58, cy - 6, 14, 14); px(context, on ? "#0b3a3a" : "#1a1420", x + 60, cy - 4, 10, 10);
  if (on) for (let i = 0; i < 4; i += 1) px(context, i === 3 ? YELLOW[3] : "#5dffb0", x + 61 + i * 2, cy + 4 - i * 2 - (Math.floor(time * 5 + i) % 2), 2, 2 + i * 2);
  else if (Math.floor(time * 2) % 2) px(context, RED[3], x + 64, cy - 1, 3, 3);
  // Faixa de estado na base.
  px(context, OUT, x + 26, top + 25, 28, 6);
  for (let i = 0; i < 6; i += 1) px(context, gen.plugged ? (Math.floor(time * 10 + i) % 3 ? RED[2] : RED[4]) : gen.power * 6 > i ? CYAN[3] : "#30202c", x + 28 + i * 4, top + 27, 3, 2);
  if (gen.flash > 0 && Math.floor(time * 24) % 2) { context.globalAlpha = 0.6; px(context, "#ffffff", x + 5, cy - 20, 70, 38); context.globalAlpha = 1; }
  if (!gen.on) drawClamp(context, gen, x + 40, cy, time);
  if (gen.plugged) { px(context, OUT, x + 34, cy - 30, 12, 14); px(context, RED[2], x + 36, cy - 28, 8, 12); px(context, RED[4], x + 36, cy - 28, 2, 12); drawSparks(context, x + 40, cy - 20, time, 5, 10); }
}

/** Garra de dreno da Krant agarrada ao gerador. */
function drawClamp(context, gen, x, cy, time) {
  const hurt = gen.hp < 2, wobble = hurt ? Math.round(Math.sin(time * 18)) : 0;
  for (const side of [-1, 1]) {
    const ax = x + side * 17 + wobble;
    px(context, OUT, ax - 4, cy - 20, 8, 36); px(context, STEEL[1], ax - 2, cy - 18, 4, 32); px(context, STEEL[4], ax - 2, cy - 18, 1, 32);
    px(context, OUT, ax - side * 6 - 4, cy + 10, 10, 8); px(context, RED[2], ax - side * 6 - 2, cy + 12, 6, 4);
  }
  pixelEllipse(context, x + wobble, cy - 12, 19, 12, OUT); pixelEllipse(context, x + wobble, cy - 12, 17, 10, RED[1]); pixelEllipse(context, x + wobble - 2, cy - 14, 13, 6, RED[2]); pixelEllipse(context, x + wobble - 5, cy - 17, 5, 2, RED[4]);
  // Tanque de vidro com a energia roubada borbulhando.
  px(context, OUT, x - 8 + wobble, cy - 14, 16, 14); px(context, CYAN[0], x - 6 + wobble, cy - 12, 12, 10);
  const fill = 5 + Math.sin(time * 4) * 2; px(context, CYAN[2], x - 6 + wobble, cy - 2 - fill, 12, fill); px(context, CYAN[4], x - 6 + wobble, cy - 2 - fill, 12, 1);
  // Vida da garra: duas luzes.
  for (let i = 0; i < 2; i += 1) { px(context, OUT, x - 9 + i * 10 + wobble, cy - 27, 8, 6); px(context, i < gen.hp ? (Math.floor(time * 4) % 2 ? RED[3] : RED[4]) : "#2a2030", x - 7 + i * 10 + wobble, cy - 25, 4, 3); }
  if (hurt) { px(context, OUT, x + 5, cy - 20, 2, 5); px(context, OUT, x + 7, cy - 16, 2, 5); drawSparks(context, x + 6, cy - 14, time, 4, 8); }
}

function drawReactor(context, stage, time) {
  const cx = 260, cy = 222;
  const total = stage.generators.reduce((sum, gen) => sum + gen.power, 0) / 4;
  const blazing = stage.phase === "restored" ? Math.min(1, stage.phaseTime / 1.6) : 0;
  const live = stage.phase === "awaken" ? 1 : total;
  pixelEllipse(context, cx + 2, cy + 6, 62, 56, "rgba(6,8,24,.5)");
  pixelEllipse(context, cx, cy, 60, 56, OUT); pixelEllipse(context, cx, cy, 58, 54, STEEL[2]); pixelEllipse(context, cx - 2, cy - 3, 55, 50, STEEL[4]); pixelEllipse(context, cx, cy, 52, 48, STEEL[3]);
  // Parafusos em volta e luzes que acendem conforme os geradores ligam.
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2, bx = cx + Math.cos(a) * 48, by = cy + Math.sin(a) * 44;
    px(context, OUT, bx - 3, by - 3, 6, 6); px(context, i / 16 < live ? (Math.floor(time * 6 + i) % 4 ? CYAN[2] : CYAN[4]) : STEEL[1], bx - 2, by - 2, 4, 4);
  }
  pixelEllipse(context, cx, cy, 40, 36, OUT); pixelEllipse(context, cx, cy, 38, 34, COPPER[1]); pixelEllipse(context, cx - 2, cy - 2, 36, 32, COPPER[2]); pixelEllipse(context, cx, cy, 32, 28, OUT);
  // Poço de plasma.
  pixelEllipse(context, cx, cy, 30, 26, live ? CYAN[0] : "#120e24");
  if (live) {
    const beat = 1 + Math.sin(time * (3 + live * 5)) * 0.06;
    pixelEllipse(context, cx, cy, 28 * live * beat, 24 * live * beat, CYAN[1]); pixelEllipse(context, cx, cy, 20 * live * beat, 17 * live * beat, CYAN[2]);
    pixelEllipse(context, cx, cy, 12 * live * beat, 10 * live * beat, CYAN[3]); pixelEllipse(context, cx, cy, 6 * live, 5 * live, "#ffffff");
    for (let i = 0; i < 8; i += 1) { const a = time * 2.4 + i * 0.785, r = 10 + ((time * 14 + i * 5) % 18) * live; px(context, i % 2 ? CYAN[4] : CYAN[3], cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.86, 3, 3); }
    if (live > 0.4) drawSparks(context, cx, cy, time, 3 + Math.round(live * 5), 24);
  } else for (let i = 0; i < 3; i += 1) { px(context, STEEL[1], cx - 20, cy - 10 + i * 9, 40, 3); px(context, STEEL[2], cx - 20, cy - 10 + i * 9, 40, 1); }
  if (blazing) {
    // A coluna de luz que sobe do reator quando a energia volta.
    for (const [w, color, alpha] of [[34, CYAN[2], 0.3], [22, CYAN[3], 0.5], [10, "#ffffff", 0.9]]) { context.globalAlpha = alpha * blazing; px(context, color, cx - w * blazing, 0, w * 2 * blazing, cy); pixelEllipse(context, cx, cy, w * blazing, w * 0.7 * blazing, color); }
    context.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ avisos no piso

function drawSight(context, robot, time) {
  const alert = robot.state === "alert";
  robot.sight.forEach((tile, i) => {
    const left = tile.x * T, top = tile.y * T, inset = Math.max(0, 9 - i * 3), blink = alert && Math.floor(time * 16) % 2;
    context.globalAlpha = (alert ? 0.6 : 0.36) - i * 0.05;
    const color = blink ? RED[4] : RED[3];
    if (robot.dir.x) px(context, color, left, top + inset, T, T - inset * 2); else px(context, color, left + inset, top, T - inset * 2, T);
    context.globalAlpha = 1;
  });
}

function drawSector(context, grid, columns, gen, stage, time) {
  const struck = stage.boss.struck, x0 = gen.x < 6 ? 1 : 7, y0 = gen.y < 5 ? 1 : 6;
  for (let y = y0; y < y0 + 4; y += 1) for (let x = x0; x < x0 + 5; x += 1) {
    if (grid[y * columns + x] !== EMPTY) continue;
    if (!struck) { dangerTile(context, { x, y }, gen.warn, time, "255,90,80"); continue; }
    px(context, Math.floor(time * 24 + x + y) % 2 ? "rgba(134,240,255,.75)" : "rgba(255,225,77,.6)", x * T, y * T, T, T);
    drawSparks(context, (x + 0.5) * T, (y + 0.5) * T, time + x * 0.3, 4, 8);
  }
}

function drawSweepWarning(context, boss, time) {
  const { dir, gaps } = boss.sweep;
  for (const row of gaps) {
    // Passagem segura: faixa verde com setas.
    px(context, `rgba(93,255,176,${(0.2 + (Math.floor(time * 6) % 2) * 0.1).toFixed(2)})`, T, row * T + 2, 11 * T, T - 4);
    px(context, "#5dffb0", T, row * T + 2, 11 * T, 2); px(context, "#5dffb0", T, row * T + T - 4, 11 * T, 2);
  }
  // Setas vermelhas na lateral por onde a cerca vai entrar.
  const x = dir > 0 ? T : 12 * T - 14, push = (time * 30) % 10;
  for (let y = 1; y < 10; y += 1) {
    if (gaps.includes(y)) continue;
    for (let i = 0; i < 7; i += 1) px(context, i % 2 ? RED[4] : RED[3], x + (dir > 0 ? i * 2 + push : 12 - i * 2 - push), y * T + 8 + i * 2, 3, 26 - i * 4);
  }
}

export function drawPlantFloor(context, grid, columns, rows, stage, time, { reducedMotion = false } = {}) {
  const now = reducedMotion ? 0 : time;
  for (const gen of stage.generators) drawCable(context, grid, columns, gen, stage, now);
  drawReactor(context, stage, now);
  for (const gen of stage.generators) if (gen.warn) drawSector(context, grid, columns, gen, stage, time);
  if (stage.boss.sweep && stage.boss.active) drawSweepWarning(context, stage.boss, time);
  for (const robot of stage.robots) {
    drawSight(context, robot, time);
    for (const tile of robot.cross) {
      if (robot.state === "charge") dangerTile(context, tile, robot.warn, time);
      else { px(context, "rgba(134,240,255,.55)", tile.x * T + 1, tile.y * T + 1, T - 2, T - 2); drawSparks(context, (tile.x + 0.5) * T, (tile.y + 0.5) * T, time + tile.x, 6, 9); }
    }
    if (robot.state === "drop") { dangerTile(context, { x: Math.floor(robot.x / T), y: Math.floor(robot.y / T) }, robot.warn, time, "255,90,80"); pixelEllipse(context, robot.x, robot.y + 8, 4 + robot.warn * 11, 2 + robot.warn * 5, "rgba(6,8,24,.6)"); }
  }
  for (const piece of stage.debris) if (!piece.hit) { dangerTile(context, piece, piece.warn, time); pixelEllipse(context, (piece.x + 0.5) * T, (piece.y + 0.5) * T, 4 + piece.warn * 12, 3 + piece.warn * 8, "rgba(6,8,24,.55)"); }
  for (const gen of stage.generators) drawGenerator(context, gen, stage, now);
}

// ------------------------------------------------------------------ robôs

/** Vigia: robô de esteira com um farol vermelho na direção em que anda. */
export function drawSentry(context, x, y, time, { dir = { x: 0, y: 1 }, state = "walk", moving = true } = {}) {
  const off = ["stun", "dizzy"].includes(state), alert = ["alert", "dash"].includes(state);
  const cx = Math.round(x), top = Math.round(y) - 20 - (state === "alert" ? Math.round(Math.abs(Math.sin(time * 20)) * 3) : 0);
  const roll = moving && !off ? Math.floor(time * (state === "dash" ? 26 : 10)) % 2 : 0;
  pixelEllipse(context, cx, y + 13, 17, 5, "rgba(6,8,24,.5)");
  // Esteiras.
  for (const dx of [-16, 8]) { px(context, OUT, cx + dx, top + 20, 9, 15); px(context, STEEL[2], cx + dx + 2, top + 22, 5, 11); for (let i = 0; i < 3; i += 1) px(context, STEEL[5], cx + dx + 2, top + 22 + i * 4 + roll * 2, 5, 1); }
  // Corpo.
  box(context, [STEEL[1], STEEL[3], STEEL[5]], cx - 12, top + 14, 24, 18);
  px(context, RED[2], cx - 10, top + 25, 20, 4); px(context, RED[4], cx - 10, top + 25, 20, 1);
  px(context, OUT, cx - 4, top + 18, 8, 6); px(context, off ? STEEL[1] : YELLOW[2 + roll], cx - 2, top + 20, 4, 2);
  // Cabeça com visor.
  px(context, OUT, cx - 10, top, 20, 16); px(context, STEEL[4], cx - 8, top + 2, 16, 12); px(context, STEEL[6], cx - 8, top + 2, 16, 2); px(context, STEEL[2], cx - 8, top + 12, 16, 2);
  if (dir.y < 0) { px(context, OUT, cx - 5, top + 5, 10, 6); for (let i = 0; i < 3; i += 1) px(context, STEEL[2], cx - 4 + i * 3, top + 6, 2, 4); }
  else {
    const shift = dir.x * 4;
    px(context, OUT, cx - 7 + shift / 2, top + 4, 14, 8); px(context, RED[0], cx - 5 + shift / 2, top + 6, 10, 4);
    px(context, off ? STEEL[4] : alert ? "#ffffff" : RED[3], cx - 2 + shift, top + 5, 5, 5); if (!off) px(context, RED[4], cx - 1 + shift, top + 6, 2, 2);
  }
  px(context, OUT, cx + 4, top - 8, 3, 9); px(context, off ? STEEL[3] : Math.floor(time * 5) % 2 ? RED[4] : RED[2], cx + 3, top - 11, 5, 5);
  if (state === "alert") { px(context, OUT, cx - 6, top - 24, 12, 18); px(context, YELLOW[3], cx - 4, top - 22, 8, 14); px(context, RED[2], cx - 1, top - 20, 3, 7); px(context, RED[2], cx - 1, top - 11, 3, 2); }
  if (state === "dash") for (let i = 1; i < 4; i += 1) { context.globalAlpha = 0.6 - i * 0.15; pixelEllipse(context, cx - dir.x * (12 + i * 8), y + 6 - dir.y * (8 + i * 8), 7 - i, 6 - i, i % 2 ? YELLOW[3] : RED[3]); context.globalAlpha = 1; }
  if (off) drawDizzy(context, cx, top - 6, time);
}

/** Bobina: esfera de cobre que rola e solta choques em cruz. */
export function drawCoil(context, x, y, time, { state = "walk", warn = 0 } = {}) {
  const off = state === "stun", charging = state === "charge" || state === "discharge";
  const cx = Math.round(x + (charging ? Math.sin(time * 50) * 1.5 : 0)), cy = Math.round(y) - 4 - (charging ? 0 : Math.round(Math.abs(Math.sin(time * 6)) * 2));
  pixelEllipse(context, x, y + 12, 15, 5, "rgba(6,8,24,.5)");
  if (charging) { context.globalAlpha = 0.25 + warn * 0.3; pixelEllipse(context, cx, cy, 16 + warn * 8, 16 + warn * 8, CYAN[2]); context.globalAlpha = 1; }
  pixelEllipse(context, cx, cy, 16, 16, OUT); pixelEllipse(context, cx, cy, 14, 14, COPPER[1]); pixelEllipse(context, cx - 2, cy - 2, 11, 11, COPPER[2]); pixelEllipse(context, cx - 5, cy - 6, 5, 4, COPPER[4]);
  const roll = off || charging ? 0 : Math.floor(time * 12) % 6;
  for (let i = -2; i < 3; i += 1) { const dy = i * 6 + roll - 3, half = Math.sqrt(Math.max(0, 169 - dy * dy)); if (half > 4) px(context, COPPER[0], cx - half, cy + dy, half * 2, 2); }
  // Cinta de aço com os olhos.
  px(context, OUT, cx - 14, cy - 5, 28, 11); px(context, STEEL[3], cx - 13, cy - 3, 26, 7); px(context, STEEL[5], cx - 13, cy - 3, 26, 1);
  for (const side of [-1, 1]) { px(context, OUT, cx + side * 6 - 4, cy - 4, 8, 8); px(context, off ? STEEL[1] : charging ? "#ffffff" : CYAN[3], cx + side * 6 - 2, cy - 2, 4, 4); if (!off) px(context, OUT, cx + side * 6 - (side > 0 ? 3 : -1), cy - 3, 3, 2); }
  // Pinos em cima.
  for (const side of [-1, 1]) { px(context, OUT, cx + side * 6 - 2, cy - 22, 5, 9); px(context, STEEL[5], cx + side * 6 - 1, cy - 20, 3, 7); pixelEllipse(context, cx + side * 6, cy - 23, 4, 4, OUT); pixelEllipse(context, cx + side * 6, cy - 23, 2, 2, off ? STEEL[3] : YELLOW[3]); }
  if (!off && (charging || Math.floor(time * 7) % 3 === 0)) for (let i = -4; i < 6; i += 2) px(context, CYAN[4], cx + i, cy - 24 + (Math.floor(time * 20 + i) % 2) * 3, 2, 2);
  if (off) drawDizzy(context, cx, cy - 26, time);
}

function drawDizzy(context, x, y, time) {
  for (let i = 0; i < 3; i += 1) { const a = time * 5 + i * 2.1; px(context, OUT, x + Math.cos(a) * 14 - 3, y + Math.sin(a) * 4 - 3, 6, 6); px(context, YELLOW[3], x + Math.cos(a) * 14 - 2, y + Math.sin(a) * 4 - 2, 4, 4); }
}

/** Desenho parado do robô, para a lista lateral. */
export function robotIconCanvas(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 40; canvas.height = 48;
  const context = canvas.getContext("2d");
  if (type === "sentry") drawSentry(context, 20, 32, 0.3, { moving: false }); else drawCoil(context, 20, 32, 0.2);
  return canvas;
}

function drawWreck(context, robot) {
  // Estouro: anel de luz e pedaços voando.
  const p = robot.time / 0.7, r = 8 + p * 26;
  context.globalAlpha = 1 - p;
  pixelEllipse(context, robot.x, robot.y - 4, 18 * (1 - p), 16 * (1 - p), YELLOW[3]);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + robot.id, lift = Math.sin(p * Math.PI) * 16, size = 6 - Math.floor(p * 4);
    px(context, OUT, robot.x + Math.cos(a) * r - 1, robot.y + Math.sin(a) * r * 0.7 - lift - 1, size + 2, size + 2);
    px(context, robot.type === "sentry" ? [RED[3], STEEL[5], YELLOW[3]][i % 3] : [COPPER[3], CYAN[3], STEEL[5]][i % 3], robot.x + Math.cos(a) * r, robot.y + Math.sin(a) * r * 0.7 - lift, size, size);
  }
  context.globalAlpha = 1;
}

function drawRobot(context, robot, time) {
  if (!robot.alive) { drawWreck(context, robot); return; }
  const y = robot.state === "drop" ? robot.y - (1 - Math.min(1, robot.warn ** 3)) * 300 : robot.y;
  if (robot.state === "drop" && robot.warn < 0.5) return;
  if (robot.type === "sentry") drawSentry(context, robot.x, y, time + robot.id, { dir: robot.dir, state: robot.state });
  else drawCoil(context, robot.x, y, time + robot.id, { state: robot.state, warn: robot.warn });
}

// ------------------------------------------------------------------ Mega Dreno

function drawHose(context, gen, cx, cy, plugged, time) {
  // Mangueira do Mega Dreno até o gerador, em arco por cima da sala.
  const tx = (gen.x + 1) * T, ty = gen.y * T - 8, steps = 34;
  for (let i = 0; i <= steps; i += 1) {
    const p = i / steps, x = cx + (tx - cx) * p, y = cy + (ty - cy) * p - Math.sin(p * Math.PI) * 26 + Math.sin(time * 5 + p * 7) * 2;
    px(context, OUT, x - 5, y - 5, 10, 10);
    px(context, plugged && Math.floor(p * 9 + time * 7) % 3 === 0 ? CYAN[3] : i % 2 ? RED[2] : RED[1], x - 3, y - 3, 6, 6);
  }
}

function drawDrainer(context, stage, time) {
  const { boss } = stage;
  if (!boss.visible) return;
  const gone = stage.phase === "restored";
  if (gone && stage.phaseTime > 1.8) return;
  const hurt = boss.state === "hurt", flash = hurt && boss.time < 0.5 && Math.floor(time * 18) % 2 === 0;
  const shake = hurt && boss.time < 0.8 ? Math.sin(time * 60) * 4 : boss.state === "overload" ? Math.sin(time * 44) * 2 : 0;
  const breathe = Math.round(Math.sin(time * 3) * 2);
  const cx = Math.round(260 + shake), cy = Math.round(212 - boss.fall * 320 + (boss.fall ? 0 : breathe));
  const plugged = stage.generators.find((gen) => gen.plugged);
  if (!boss.fall && plugged) drawHose(context, plugged, cx, cy - 30, true, time);
  if (boss.fall) pixelEllipse(context, 260, 226, 56 * (1 - boss.fall), 44 * (1 - boss.fall), "rgba(6,8,24,.6)");
  // Quatro patas de garra cravadas na borda do reator.
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const knee = { x: cx + sx * 52, y: cy - 16 + sy * 16 }, foot = { x: 260 + sx * 50, y: (boss.fall ? cy + 12 : 224) + sy * 34 };
    for (const [ax, ay, bx, by, w] of [[cx + sx * 30, cy + sy * 10, knee.x, knee.y, 12], [knee.x, knee.y, foot.x, foot.y, 10]]) {
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
      for (let i = 0; i <= steps; i += 1) px(context, OUT, ax + ((bx - ax) * i) / steps - w / 2, ay + ((by - ay) * i) / steps - w / 2, w, w);
      for (let i = 0; i <= steps; i += 1) { const lx = ax + ((bx - ax) * i) / steps, ly = ay + ((by - ay) * i) / steps; px(context, STEEL[3], lx - w / 2 + 2, ly - w / 2 + 2, w - 4, w - 4); px(context, STEEL[5], lx - w / 2 + 2, ly - w / 2 + 2, 2, 2); }
    }
    pixelEllipse(context, knee.x, knee.y, 9, 9, OUT); pixelEllipse(context, knee.x, knee.y, 7, 7, RED[2]); pixelEllipse(context, knee.x - 2, knee.y - 2, 3, 3, RED[4]);
    for (const d of [-6, 2]) { px(context, OUT, foot.x + d - 1, foot.y, 7, 11); px(context, STEEL[6], foot.x + d + 1, foot.y, 3, 8); }
  }
  const shell = flash ? ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"] : RED;
  // Barriga: tanque de vidro com a energia roubada.
  pixelEllipse(context, cx, cy + 14, 38, 27, OUT); pixelEllipse(context, cx, cy + 14, 36, 25, STEEL[2]); pixelEllipse(context, cx, cy + 15, 31, 21, OUT); pixelEllipse(context, cx, cy + 15, 29, 19, CYAN[0]);
  context.save();
  context.beginPath(); context.ellipse(cx, cy + 15, 29, 19, 0, 0, Math.PI * 2); context.clip();
  const fill = 12 + (boss.hp / boss.maxHp) * 20 + (boss.state === "plug" ? Math.sin(time * 8) * 2 : 0);
  px(context, CYAN[1], cx - 30, cy + 34 - fill, 60, fill); px(context, CYAN[3], cx - 30, cy + 34 - fill, 60, 2);
  for (let i = 0; i < 7; i += 1) { const by = (time * (16 + i * 3) + i * 13) % fill; px(context, CYAN[4], cx - 24 + i * 8, cy + 34 - by, 3, 3); }
  context.restore();
  px(context, "#ffffff", cx - 20, cy + 5, 8, 3); px(context, "#ffffff", cx - 23, cy + 8, 3, 6);
  // Carcaça vermelha com a placa da Krant.
  pixelEllipse(context, cx, cy - 18, 46, 28, OUT); pixelEllipse(context, cx, cy - 18, 44, 26, shell[1]); pixelEllipse(context, cx - 3, cy - 22, 38, 20, shell[2]); pixelEllipse(context, cx - 10, cy - 31, 20, 8, shell[3]); pixelEllipse(context, cx - 16, cy - 35, 8, 3, shell[4]);
  px(context, OUT, cx - 44, cy - 12, 88, 4); for (let i = 0; i < 7; i += 1) px(context, YELLOW[2], cx - 38 + i * 12, cy - 12, 6, 3);
  // Chaminés nas costas.
  for (const side of [-1, 1]) { box(context, [STEEL[1], STEEL[3], STEEL[5]], cx + side * 26 - 6, cy - 54, 12, 18); if (!hurt) for (let i = 0; i < 3; i += 1) { const p = (time * 0.8 + i / 3 + (side > 0 ? 0.2 : 0)) % 1; context.globalAlpha = 0.45 * (1 - p); pixelEllipse(context, cx + side * 26 + p * side * 8, cy - 56 - p * 26, 4 + p * 7, 4 + p * 6, STEEL[4]); context.globalAlpha = 1; } }
  // Olho único: segue o estado da luta.
  const angry = ["sweep", "sector"].includes(boss.state), eyeY = cy - 20;
  pixelEllipse(context, cx, eyeY, 21, 14, OUT); pixelEllipse(context, cx, eyeY, 19, 12, STEEL[1]);
  if (hurt) { for (let i = -8; i <= 8; i += 4) { px(context, YELLOW[3], cx + i - 1, eyeY + i * 0.7 - 1, 5, 4); px(context, YELLOW[3], cx - i - 1, eyeY + i * 0.7 - 1, 5, 4); } }
  else {
    const look = { x: Math.max(-7, Math.min(7, (stage.player.x - 260) / 20)), y: Math.max(-3, Math.min(3, (stage.player.y - 200) / 50)) };
    pixelEllipse(context, cx + look.x, eyeY + look.y, 10, 9, angry ? RED[4] : YELLOW[2]); pixelEllipse(context, cx + look.x, eyeY + look.y, 6, 6, angry ? "#ffffff" : YELLOW[4]); px(context, OUT, cx + look.x - 2, eyeY + look.y - 5, 4, 10);
    const lid = angry ? 7 : 3; for (const side of [-1, 1]) for (let i = 0; i < 9; i += 1) px(context, shell[2], cx + side * (i * 2 + 2) - 1, eyeY - 13, 3, lid - i * 0.5 + 2);
  }
  if (boss.state === "overload" || (hurt && boss.time < 0.9)) drawSparks(context, cx, cy, time, 14, 40);
  if (hurt) { if (boss.time < 0.5) { const r = 24 + boss.time * 130; for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2; px(context, i % 2 ? YELLOW[3] : "#ffffff", cx + Math.cos(a) * r - 4, cy - 8 + Math.sin(a) * r * 0.7 - 4, 8, 8); } } if (!gone) drawDizzy(context, cx, cy - 50, time); }
  if (gone) {
    // Explosões em cadeia antes de o reator engolir a máquina.
    for (let i = 0; i < 5; i += 1) { const p = (stage.phaseTime - i * 0.32) / 0.45; if (p < 0 || p > 1) continue; const ex = cx + (hash(i, 3) - 0.5) * 90, ey = cy + (hash(i, 8) - 0.5) * 70; context.globalAlpha = 1 - p * 0.7; pixelEllipse(context, ex, ey, 10 + p * 24, 9 + p * 20, RED[3]); pixelEllipse(context, ex, ey, 8 + p * 15, 7 + p * 13, YELLOW[3]); pixelEllipse(context, ex, ey, 5 + p * 6, 5 + p * 5, "#ffffff"); context.globalAlpha = 1; }
  }
}

/** Cerca elétrica que varre a sala, com duas passagens. */
function drawSweep(context, boss, time) {
  if (!boss.active || !boss.sweep || boss.sweep.column === null) return;
  const x = (boss.sweep.column + 0.5) * T;
  if (x < T || x > 12 * T) return;
  for (let y = 1; y < 10; y += 1) {
    if (boss.sweep.gaps.includes(y)) continue;
    for (let i = 0; i < T; i += 4) {
      const wave = Math.sin(i * 0.5 + time * 34 + y) * 5;
      px(context, "rgba(44,196,234,.35)", x - 13, y * T + i, 26, 4); px(context, CYAN[2], x + wave - 5, y * T + i, 10, 4); px(context, "#ffffff", x + wave - 2, y * T + i, 4, 4);
    }
    drawSparks(context, x, y * T + 20, time + y, 3, 8);
  }
  // Postes nas pontas das passagens.
  for (const row of boss.sweep.gaps) for (const y of [row * T, row * T + T]) { px(context, OUT, x - 8, y - 5, 16, 10); px(context, YELLOW[2], x - 6, y - 3, 12, 6); px(context, YELLOW[4], x - 6, y - 3, 12, 2); }
}

function drawDebris(context, piece, time) {
  const x = (piece.x + 0.5) * T, ground = (piece.y + 0.5) * T;
  if (piece.hit) {
    const p = (piece.age - 1.2) / 0.3;
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; px(context, OUT, x + Math.cos(a) * (8 + p * 18) - 4, ground + Math.sin(a) * (6 + p * 12) - 4, 9, 9); px(context, i % 2 ? STEEL[5] : STEEL[3], x + Math.cos(a) * (8 + p * 18) - 2, ground + Math.sin(a) * (6 + p * 12) - 2, 5, 5); }
    return;
  }
  if (piece.warn < 0.55) return;
  const y = ground - (1 - ((piece.warn - 0.55) / 0.45) ** 2) * 260, tilt = Math.sin(time * 14) * 4;
  box(context, [STEEL[1], STEEL[3], STEEL[6]], x - 16, y - 12 + tilt / 2, 32, 22); hazard(context, x - 14, y - 2 + tilt / 2, 28, 5, 6);
}

export function drawPlantEntities(context, stage, time) {
  // O técnico espia da porta (e comemora a cada gerador).
  drawTechnician(context, 260, 438, time, { cheer: stage.cheer, scared: stage.act === 2 && !stage.cheer });
  for (const robot of [...stage.robots].sort((a, b) => a.y - b.y)) drawRobot(context, robot, time);
  drawDrainer(context, stage, time);
  drawSweep(context, stage.boss, time);
  for (const piece of stage.debris) drawDebris(context, piece, time);
}

// ------------------------------------------------------------------ iluminação

const CELL = 4; // a escuridão é calculada em quadradinhos de 4 px, com pontilhado nas bordas da luz
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const STEPS = 6;
const MAX_DARK = 0.8;
const LAMPS = { nw: [130, 100], ne: [390, 100], sw: [130, 340], se: [390, 340] };
let darkLayer = null;

/** Quanto cada setor está aceso (0 a 1), contando as piscadas do Mega Dreno. */
function lampLevel(gen, stage, time, still) {
  if (gen.warn) return stage.boss.struck ? 1.2 : still ? 0.5 : Math.floor(time * (4 + gen.warn * 10)) % 2 ? 1 : 0.25;
  if (gen.plugged) return 0.62 + (still ? 0 : Math.sin(time * 7) * 0.1);
  // Ao ligar, a lâmpada pisca duas vezes antes de firmar.
  if (gen.power > 0 && gen.power < 1 && !still) return Math.floor(gen.power * 8) % 2 ? gen.power : gen.power * 0.3;
  return gen.power;
}

/** Escuridão (0 = claro, 1 = breu) num ponto da sala, somando todas as luzes. */
function darknessAt(x, y, lights) {
  let light = 0;
  for (const { x: lx, y: ly, r, p } of lights) {
    const dx = x - lx, dy = y - ly, d2 = dx * dx + dy * dy;
    if (d2 < r * r) light += p * (1 - Math.sqrt(d2) / r) * 1.7;
    if (light >= 1) return 0;
  }
  return 1 - light;
}

function roomLights(stage, time, still) {
  const lights = [];
  if (stage.player.alive) lights.push({ x: stage.player.x, y: stage.player.y - 4, r: 118, p: 1 });
  for (const gen of stage.generators) {
    const [x, y] = LAMPS[gen.id], level = lampLevel(gen, stage, time, still);
    if (level > 0) lights.push({ x, y, r: 285, p: level * 1.15 });
    lights.push({ x: (gen.x + 1) * T, y: gen.y * T + 10, r: 58, p: 0.55 });
  }
  const power = stage.generators.reduce((sum, gen) => sum + gen.power, 0) / 4;
  lights.push({ x: 260, y: 222, r: 70 + power * 130, p: 0.35 + power * 0.7 });
  if (stage.phase === "restored") lights.push({ x: 260, y: 222, r: 700, p: Math.min(1.6, stage.phaseTime) });
  lights.push({ x: 260, y: 440, r: 80, p: 0.7 }); // a claridade que entra pela porta
  for (const bomb of stage.bombs) lights.push({ x: (bomb.x + 0.5) * T, y: (bomb.y + 0.5) * T, r: 66, p: still ? 0.6 : 0.55 + Math.sin(time * 12) * 0.12 });
  for (const blast of stage.blasts) lights.push({ x: (blast.x + 0.5) * T, y: (blast.y + 0.5) * T, r: 80, p: 1 });
  for (const robot of stage.robots) {
    if (!robot.alive || robot.state === "drop") continue;
    lights.push({ x: robot.x, y: robot.y, r: robot.state === "discharge" ? 110 : 46, p: 0.6 });
    for (const tile of robot.sight) lights.push({ x: (tile.x + 0.5) * T, y: (tile.y + 0.5) * T, r: 36, p: 0.42 });
  }
  return lights;
}

/** Pinta a escuridão pontilhada por cima da sala, com buracos de luz ({ x, y, r, p }). */
export function paintDarkness(context, width, height, lights, { maxDark = MAX_DARK, tint = [7, 8, 30] } = {}) {
  const columns = Math.ceil(width / CELL), rows = Math.ceil(height / CELL);
  if (!darkLayer) {
    const canvas = document.createElement("canvas");
    canvas.width = columns; canvas.height = rows;
    const layer = canvas.getContext("2d");
    darkLayer = { canvas, layer, image: layer.createImageData(columns, rows) };
  }
  const { data } = darkLayer.image;
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) {
    const dark = darknessAt((x + 0.5) * CELL, (y + 0.5) * CELL, lights), i = (y * columns + x) * 4;
    const level = Math.min(STEPS, Math.floor(dark * STEPS + (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16)) / STEPS;
    data[i] = tint[0]; data[i + 1] = tint[1]; data[i + 2] = tint[2]; data[i + 3] = Math.round(level * maxDark * 255);
  }
  darkLayer.layer.putImageData(darkLayer.image, 0, 0);
  context.imageSmoothingEnabled = false;
  context.drawImage(darkLayer.canvas, 0, 0, columns * CELL, rows * CELL);
}

/** Brilhos por cima da escuridão: olhos dos robôs, garras, plasma e lâmpadas. */
function drawGlows(context, stage, time, still) {
  context.save();
  context.globalCompositeOperation = "lighter";
  const glow = (x, y, r, color, alpha) => { context.globalAlpha = alpha; pixelEllipse(context, x, y, r, r, color); context.globalAlpha = alpha * 0.8; pixelEllipse(context, x, y, r * 0.55, r * 0.55, color); };
  for (const gen of stage.generators) {
    const x = (gen.x + 1) * T, y = gen.y * T;
    if (!gen.on) glow(x, y + 4, 24, "#7e1c2e", 0.35 + (still ? 0 : Math.sin(time * 4 + gen.x) * 0.1));
    else if (gen.plugged) glow(x, y + 8, 38, "#b82c3c", 0.32); else glow(x, y + 12, 34, "#1582ac", 0.2 * gen.power);
  }
  for (const robot of stage.robots) {
    if (!robot.alive || ["stun", "dizzy", "drop"].includes(robot.state)) continue;
    if (robot.type === "sentry") glow(robot.x + robot.dir.x * 6, robot.y - 12, robot.state === "walk" ? 13 : 20, "#b82c3c", 0.5); else glow(robot.x, robot.y - 4, 18 + robot.warn * 16, "#1582ac", 0.3 + robot.warn * 0.3);
  }
  const power = stage.generators.reduce((sum, gen) => sum + gen.power, 0) / 4;
  if (power) glow(260, 222, 46 + (still ? 0 : Math.sin(time * 5) * 3), "#1582ac", 0.24 * power);
  context.restore();
}

/** Luzes de emergência, poeira no ar, clarões e o tremor das pancadas. */
export function drawPlantAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  paintDarkness(context, width, height, roomLights(stage, time, reducedMotion));
  drawGlows(context, stage, time, reducedMotion);
  const { boss, phase, phaseTime } = stage;
  if (phase === "restored" && phaseTime > 1.6 && phaseTime < 2.4 && !reducedMotion) { context.globalAlpha = 1 - (phaseTime - 1.6) / 0.8; px(context, "#e6ffff", 0, 0, width, height); context.globalAlpha = 1; }
  if (reducedMotion) return;
  for (let i = 0; i < 16; i += 1) {
    const x = (hash(i, 5) * 700 + Math.sin(time * 0.6 + i) * 22 + time * 5) % width, y = height - ((time * (7 + hash(i, 4) * 9) + hash(i, 7) * 600) % height);
    px(context, i % 4 ? "rgba(154,169,203,.35)" : "rgba(255,224,115,.5)", x, y, 2, 2);
  }
  // Pancadas sacodem a tela inteira.
  const since = phase === "awaken" ? phaseTime - 3.2 : boss.state === "hurt" ? boss.time : phase === "restored" && phaseTime < 1.8 ? 0.2 : -1;
  const force = since >= 0 && since < 0.6 ? (0.6 - since) * 12 : phase === "awaken" && phaseTime > 1.8 && phaseTime < 3.2 ? 1.5 : 0;
  if (force) context.drawImage(context.canvas, Math.round(Math.sin(time * 70) * force), Math.round(Math.cos(time * 57) * force));
}

// ------------------------------------------------------------------ a usina vista da cidade

/**
 * O que muda na fachada da usina em Ampéria, num canvas de 384×300 em que (0, 44) é o canto de
 * cima da arte do prédio. No apagão: bobinas apagadas, fumaça, letreiro falhando, olhos vermelhos
 * nas janelas e o portão lacrado pela Krant. Depois da missão: arcos de energia entre as bobinas.
 */
export function drawCityPlant(context, time, { restored = false } = {}) {
  context.save();
  context.translate(0, 44);
  if (restored) {
    for (const [bx, i] of [[46, 0], [338, 1]]) { context.globalAlpha = 0.25 + Math.sin(time * 3 + i) * 0.1; pixelEllipse(context, bx, 11, 20, 20, CYAN[2]); context.globalAlpha = 1; drawSparks(context, bx, 11, time + i, 4, 11); }
    if (Math.floor(time * 1.4) % 3 === 0) {
      // Um arco comemorativo de uma bobina à outra.
      let y = 11;
      for (let x = 56; x < 328; x += 4) { const p = (x - 56) / 272; y = 11 - Math.sin(p * Math.PI) * 30 + (hash(x, Math.floor(time * 16)) - 0.5) * 12; px(context, "rgba(44,196,234,.4)", x - 1, y - 2, 6, 6); px(context, "#e6ffff", x, y, 4, 2); }
    }
    context.restore();
    return;
  }
  // Fachada sem luz.
  px(context, "rgba(8,10,30,.42)", 4, 28, 376, 104); px(context, "rgba(8,10,30,.42)", 10, 132, 364, 116);
  for (const bx of [46, 338]) { pixelEllipse(context, bx, 11, 11, 11, OUT); pixelEllipse(context, bx, 11, 10, 10, STEEL[2]); pixelEllipse(context, bx - 3, 8, 4, 4, STEEL[4]); }
  if (Math.floor(time * 3) % 7 < 2) drawSparks(context, 338, 14, time, 4, 8);
  // Fumaça saindo dos transformadores.
  for (let i = 0; i < 8; i += 1) { const p = (time * 0.32 + i / 8) % 1, sx = (i % 2 ? 214 : 122) + Math.sin(time + i * 2) * 5 + p * 22; context.globalAlpha = 0.5 * (1 - p); pixelEllipse(context, sx, 38 - p * 74, 7 + p * 13, 6 + p * 11, i % 3 ? "#2a2c40" : "#474a62"); context.globalAlpha = 1; }
  // Letreiro falhando.
  if (hash(Math.floor(time * 9), 3) > 0.24) px(context, "rgba(10,12,30,.72)", 151, 139, 83, 35);
  // Janelas escuras, com os robôs espiando lá de dentro.
  [28, 72, 284, 328].forEach((x, i) => {
    px(context, "#0a0c1e", x + 2, 170, 24, 18); px(context, "#1b2138", x + 2, 170, 24, 2); px(context, OUT, x + 13, 170, 2, 18);
    const watch = Math.sin(time * 0.7 + i * 1.9), open = (time + i * 1.3) % 3.4 > 0.16;
    if (watch > -0.35 && open) { const ex = x + 11 + Math.sin(time * 0.9 + i) * 6; for (const dx of [-4, 3]) { px(context, RED[2], ex + dx - 1, 177, 5, 4); px(context, RED[4], ex + dx, 178, 3, 2); } }
  });
  // Portão lacrado: faixas da Krant em X, cadeado e uma sirene girando.
  for (let i = 0; i < 80; i += 4) for (const y of [196 + i * 0.52, 238 - i * 0.52]) { px(context, OUT, 152 + i, y - 1, 5, 9); px(context, Math.floor(i / 12) % 2 ? "#fff0dc" : RED[2], 152 + i, y, 4, 7); }
  px(context, OUT, 182, 208, 20, 20); px(context, RED[3], 184, 210, 16, 16); px(context, "#fff0dc", 188, 213, 3, 10); px(context, "#fff0dc", 191, 216, 2, 4); px(context, "#fff0dc", 193, 213, 3, 4); px(context, "#fff0dc", 193, 219, 3, 4);
  const beam = Math.sin(time * 5);
  // Os dois feixes da sirene varrem a parede: em degraus, cada vez mais fracos.
  for (const side of [-1, 1]) for (let i = 0; i < 9; i += 1) {
    const h = 4 + i * 2;
    context.globalAlpha = Math.max(0, 0.42 - i * 0.045) * (0.25 + 0.75 * Math.max(0, beam * side));
    px(context, RED[3], 192 + side * (12 + i * 5) - (side < 0 ? 5 : 0), 184 - h / 2, 5, h);
  }
  context.globalAlpha = 1;
  px(context, OUT, 184, 178, 16, 12); px(context, beam > 0 ? RED[4] : RED[2], 186, 180, 12, 8); px(context, "#ffffff", 188 + (beam + 1) * 3, 181, 3, 4);
  // Cones e fita na frente do portão.
  for (const x of [140, 236]) { px(context, OUT, x - 8, 251, 18, 4); for (let i = 0; i < 9; i += 1) { const w = 3 + i; px(context, OUT, x - w / 2, 234 + i * 2, w + 2, 2); px(context, i > 2 && i < 6 ? "#fff0dc" : "#e57a30", x - w / 2 + 1, 234 + i * 2, w, 2); } }
  for (let x = 144; x < 232; x += 6) px(context, (x / 6) % 2 ? OUT : YELLOW[2], x, 240 + Math.sin(((x - 144) / 88) * Math.PI) * 5, 6, 4);
  context.restore();
}

/** Raio dentro de uma engrenagem, para os ícones da missão. */
export const PLANT_ICON = Object.freeze({
  rows: [
    ".....kkk.....", ".kk.kgggk.kk.", "kggkkGGGkkggk", "kgGGGGyyGGGgk", ".kGGkyyykGGk.", "kkGkyyykkkGkk", "kGGkyyyyykGGk",
    "kkGkkkyykkGkk", ".kGGkyykGGGk.", "kgGGGykGGGGgk", "kggkkGGGkkggk", ".kk.kgggk.kk.", ".....kkk.....",
  ],
  colors: { k: OUT, g: STEEL[5], G: STEEL[4], y: YELLOW[3] },
});
