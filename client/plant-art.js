// Arte da missão "Apagão na Usina": a sala de máquinas da Usina Raivolt, os geradores, o reator,
// os robôs de Krant, o Mega Dreno e a iluminação (a sala começa no escuro e acende por setores).
// Tudo esculpido com o traço do jogo (client/sculpt.js).
import { CRATE, EMPTY, TILE_SIZE, WALL } from "../shared/constants.js";
import { GENERATORS } from "./plant-stage.js";
import { cone, drawTechnician, pixelEllipse } from "./plaza-art.js";
import { arrow, bolt, boom, burst, crackle as drawSparks, disc, dizzy, fallShadow, glow, impact, orb, smoke, tube, warnTile as dangerTile } from "./fx.js";
import { questMark } from "./people.js";
import { barrel, floor, piece, place, plateFloor } from "./props.js";
import { INK, R, castShadow, noise, sculpt, solid } from "./sculpt.js";

const T = TILE_SIZE;
const OUT = INK;
const STEEL = ["#1b2138", "#262e4a", "#343e60", "#47537a", "#66759f", "#9aa9cb", "#d5def0"];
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
// ------------------------------------------------------------------ sala (camada fixa)

const DECK = ["#1a1c44", "#272b58", "#343a6c", "#454d84", "#6470a6", "#9cacd4"];
const WALLS = ["#14163a", "#20244e", "#2e3464", "#414a80", "#6070a4", "#98a8d0"];
const PLATES = plateFloor(DECK, { seed: 8, light: 0.42, vary: 0.08, rust: R.copper });
/** Listras amarelas e pretas inclinadas, com brilho em cima. */
const stripes = (s, x, y, w, h, step = 6) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) s.px(x + i, y + j, Math.floor((i + j) / step) % 2 ? R.iron[1] : j === 0 ? R.gold[4] : j === h - 1 ? R.gold[1] : R.gold[3]); };

/** Passarela de grade: por baixo dela passa um cano de cobre com energia. */
const grate = (across) => sculpt(`plant-grate:${across}`, T, T, (s) => {
  s.rect(0, 0, T, T, "#0c0e2c");
  if (across) s.limb(-4, 20, 6, 44, 20, 6, R.copper); else s.limb(20, -4, 6, 20, 44, 6, R.copper);
  for (let i = 0; i < T; i += 1) for (let j = 0; j < T; j += 1) { const a = (i + j) % 8, b = (i - j + 80) % 8; if (a < 2 || b < 2) s.px(i, j, a === 0 || b === 0 ? DECK[4] : DECK[2]); }
  if (across) { s.slab(0, 0, T, 4, R.steel, { r: 0, light: 0.7 }); s.slab(0, 36, T, 4, R.steel, { r: 0, light: 0.46 }); } else { s.slab(0, 0, 4, T, R.steel, { r: 0, light: 0.7 }); s.slab(36, 0, 4, T, R.steel, { r: 0, light: 0.46 }); }
});

/** Transformador alto com isoladores de cerâmica. */
const transformer = () => piece("plant-transformer", (s) => {
  s.block(6, 28, 36, 41, R.steel, { top: 11, r: 4, light: 0.44 });
  for (let i = 0; i < 5; i += 1) s.slab(9 + i * 6, 43, 4, 22, R.steel, { r: 1, light: 0.6, out: R.steel[0] });
  for (const x of [15, 33]) { for (let i = 0; i < 4; i += 1) s.drum(x, 26 - i * 5, 6.4, 7, i % 2 ? R.white : R.red, { ry: 2.6 }); s.ball(x, 9, 3.6, 3.4, R.gold); }
  s.poly([[24, 44], [15, 61], [33, 61]], R.gold, (x, y) => 0.95 - (y - 44) / 60); s.poly([[25, 49], [21, 56], [24, 56], [22, 60], [28, 54], [25, 54], [27, 49]], R.iron, 0.1, { out: null });
});
/** Caixa de equipamento da Krant (quebrável). */
const krantCrate = () => piece("krant-crate", (s) => {
  s.block(5, 31, 38, 38, R.red, { top: 13, r: 4, light: 0.42 }); s.slab(17, 34, 14, 5, R.iron, { r: 2, light: 0.3 });
  for (const x of [6, 36]) s.slab(x, 32, 6, 36, R.steel, { r: 2, light: x < 20 ? 0.72 : 0.5 });
  s.slab(14, 47, 20, 18, R.cream, { r: 3, light: 0.82 }); s.rect(18, 50, 4, 12, R.red[2]); s.poly([[22, 56], [27, 50], [31, 50], [25, 56], [31, 62], [27, 62]], R.red, 0.45, { out: null });
  for (const x of [9, 39]) for (const y of [48, 63]) s.ball(x, y, 1.4, 1.4, R.gold, { shine: false });
});

/** Paredes da usina: canos, medidores, válvulas, disjuntores e o portão aberto embaixo. */
const roomWalls = (width, height, rows) => sculpt("plant-walls", width, height, (s) => {
  s.rect(0, 0, width, T, WALLS[1]); s.rect(0, T, T, height - T, WALLS[1]); s.rect(width - T, T, T, height - T, WALLS[1]);
  for (let x = 0; x < width; x += 52) { s.slab(x + 1, -6, 50, 34, WALLS, { r: 3, light: 0.5, out: WALLS[0] }); for (let i = 0; i < 4; i += 1) s.rect(x + 14, 6 + i * 5, 24, 2, WALLS[0]).rect(x + 14, 8 + i * 5, 24, 1, WALLS[4]); }
  s.limb(-6, 30, 5, width + 6, 30, 5, R.copper); for (let x = 20; x < width; x += 80) { s.slab(x - 5, 23, 10, 14, R.steel, { r: 2, light: 0.66 }); s.px(x - 2, 26, "#fff").px(x + 2, 33, R.steel[0]); }
  stripes(s, T, 36, width - T * 2, 4); s.rect(T, 35, width - T * 2, 1, INK).rect(T, 40, width - T * 2, 1, INK);
  for (const right of [false, true]) for (let y = 1; y < rows - 1; y += 1) {
    const top = y * T, left = right ? width - T + 6 : 2, kind = (y + (right ? 1 : 0)) % 3;
    if (kind === 0) {
      s.block(left, top + 2, 32, 37, WALLS, { top: 6, r: 3, light: 0.56 });
      for (const [dx, tilt] of [[9, -2], [23, 3]]) { s.ball(left + dx, top + 16, 6, 6, R.cream, { shine: false }); s.line(left + dx, top + 17, left + dx + tilt, top + 12, R.red[3]); s.px(left + dx, top + 17, INK); }
      for (let i = 0; i < 4; i += 1) { s.slab(left + 5 + i * 6, top + 25, 4, 11, R.iron, { r: 1, light: 0.24 }); s.ball(left + 7 + i * 6, top + 28 + (i % 2) * 5, 2, 1.8, i % 2 ? R.red : R.gold); }
    } else if (kind === 1) {
      s.limb(left + 8, top - 4, 5, left + 8, top + 44, 5, R.copper); s.limb(left + 23, top - 4, 5, left + 23, top + 44, 5, R.steel); for (const dx of [8, 23]) s.slab(left + dx - 7, top + 30, 14, 6, dx > 9 ? R.steel : R.copper, { r: 2, light: 0.7 });
      const vx = left + 14, vy = top + 15; for (let a = 0; a < 40; a += 1) { const q = (a / 40) * Math.PI * 2; s.ball(vx + Math.cos(q) * 9, vy + Math.sin(q) * 9, 1.8, 1.8, R.red, { shine: false, out: a % 2 ? null : INK }); } for (let a = 0; a < 40; a += 1) { const q = (a / 40) * Math.PI * 2; s.px(vx + Math.cos(q) * 9, vy + Math.sin(q) * 9, R.red[q > 2.6 && q < 5 ? 4 : 3]).px(vx + Math.cos(q) * 8.4, vy + Math.sin(q) * 8.4, R.red[3]); } s.line(vx - 7, vy, vx + 7, vy, R.red[3]).line(vx, vy - 7, vx, vy + 7, R.red[3]); s.ball(vx, vy, 3, 3, R.gold);
    } else {
      s.block(left + 1, top + 1, 30, 38, WALLS, { top: 5, r: 2, light: 0.4 });
      for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) { s.slab(left + 5 + i * 8, top + 9 + j * 10, 6, 8, R.iron, { r: 1, light: 0.2 }); s.rect(left + 6 + i * 8, top + 10 + j * 10 + ((i + j) % 2) * 3, 4, 3, [R.gold[3], R.red[3], R.moss[4]][(i * 2 + j) % 3]); }
    }
  }
  for (const x of [T - 6, width - T]) { s.rect(x, T, 6, height - T * 2, WALLS[3]).rect(x, T, 1, height - T * 2, INK).rect(x + 5, T, 1, height - T * 2, INK).rect(x + 1, T, 1, height - T * 2, WALLS[5]); }
  const top = height - T;
  s.slab(0, top, width, 15, WALLS, { r: 0, light: 0.72 }); stripes(s, 0, top + 14, width, 6); s.rect(0, top + 20, width, 1, INK); s.rect(0, top + 21, width, 19, WALLS[1]);
  for (let x = 8; x < width; x += 40) { s.slab(x, top + 24, 26, 12, WALLS, { r: 2, light: 0.42, out: WALLS[0] }); s.rect(x + 4, top + 28, 18, 1, WALLS[0]).rect(x + 4, top + 31, 18, 1, WALLS[0]); }
  for (let y = top; y < height; y += 1) for (let x = 226; x < 294; x += 1) s.px(x, y, PLATES(x, y));
  for (const x of [218, 292]) { s.slab(x, top - 5, 10, T + 5, R.gold, { r: 2, light: 0.72 }); for (let y = top + 2; y < height; y += 11) s.poly([[x + 1, y + 4], [x + 9, y - 2], [x + 9, y + 3], [x + 1, y + 9]], R.iron, 0.2, { out: null }); s.ball(x + 5, top - 7, 3.4, 3.2, R.red); }
});

/** Camada fixa: piso, paredes, transformadores e caixas. Geradores e reator são animados. */
export function drawPlantStatic(context, grid, columns, rows) {
  const width = columns * T, height = rows * T;
  floor(context, width, height, PLATES, "plant");
  const inside = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  const generatorAt = (x, y) => GENERATORS.some((gen) => gen.y === y && (gen.x === x || gen.x + 1 === x));
  inside((tile, left, top, x, y) => { if (x === 6 || y === 5) grate(y === 5 && x !== 6).draw(context, left, top); });
  // Faixa de segurança em volta do reator.
  sculpt("plant-ring", 132, 132, (s) => { stripes(s, 0, 0, 132, 5); stripes(s, 0, 127, 132, 5); for (const x of [0, 127]) stripes(s, x, 5, 5, 122); }).draw(context, 194, 154);
  context.fillStyle = "rgba(8,4,40,.42)"; context.fillRect(T, T + 1, width - T * 2, 7);
  inside((tile, left, top, x, y) => { if (tile === CRATE || (tile === WALL && !generatorAt(x, y))) castShadow(context, left + 24, top + 35, 21, 7, 0.44); });
  roomWalls(width, height, rows).draw(context, 0, 0);
  inside((tile, left, top, x, y) => {
    if (tile === WALL && !generatorAt(x, y)) place(context, transformer(), left, top);
    else if (tile === CRATE) place(context, hash(x * 5 + 1, y * 11 + 2) > 0.42 ? krantCrate() : barrel("plant-oil", R.teal, { hoop: R.steel, mark: "bolt" }), left, top);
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
  path.forEach(({ x, y }) => disc(context, x, y, 5, OUT));
  path.forEach(({ x, y }) => disc(context, x, y, 4, STEEL[2]));
  path.forEach(({ x, y }, i) => {
    if (grid[Math.floor(y / T) * columns + Math.floor(x / T)] === CRATE) return;
    // A energia corre do gerador para o reator; ligada ao Mega Dreno, ela fica vermelha.
    const flow = (i * 4 - time * (gen.plugged ? 150 : 70)) % 36, pulse = flow < -26 || (flow > 0 && flow < 10);
    const on = gen.power * path.length > i;
    const color = surge && Math.abs(i - boss.overload * path.length) < 5 ? "#ffffff" : gen.plugged ? (pulse ? RED[4] : RED[2]) : lit && on ? (pulse ? CYAN[4] : CYAN[2]) : STEEL[2];
    disc(context, x, y, 2, color); if (color !== STEEL[2]) px(context, "rgba(255,255,255,.6)", x - 1, y - 2, 2, 1);
  });
  if (surge) { const at = path[Math.min(path.length - 1, Math.floor(boss.overload * path.length))]; drawSparks(context, at.x, at.y, time, 9, 8); }
}

/** Gerador deitado: tampas de aço, enrolamento de cobre e base com parafusos. Origem em (4, 26). */
const generator = (on) => sculpt(`plant-generator:${on}`, 90, 70, (s) => {
  const x = 4, y = 26;
  s.block(x + 1, y + 18, 78, 22, R.iron, { top: 7, r: 4, light: 0.56 }); for (let i = 0; i < 5; i += 1) s.ball(x + 9 + i * 15.5, y + 34, 2, 1.8, R.steel);
  const shine = (cy, h) => (a, b) => { const v = (b - cy) / h; return v < -0.8 ? 0.6 : v < -0.45 ? 0.92 : v < 0.05 ? 0.66 : v < 0.5 ? 0.42 : 0.2; };
  s.shape(x + 20, y - 8, x + 62, y + 35, (a, b) => Math.abs(b - y - 13) < 20.4, shine(y + 13, 20), R.copper);
  for (let i = 0; i < 9; i += 1) { const bx = x + 23 + i * 4.3; for (let b = y - 7; b < y + 33; b += 1) s.px(bx, b, R.copper[1]); }
  for (const cx of [x + 13, x + 67]) s.shape(cx - 12, y - 10, cx + 12, y + 37, (a, b) => ((a - cx) / 11.4) ** 6 + ((b - y - 13) / 22.6) ** 6 <= 1, shine(y + 13, 22), R.steel);
  for (const cx of [x + 4, x + 75]) for (const b of [y - 4, y + 29]) s.ball(cx + (cx < 40 ? 1 : -1), b, 1.5, 1.4, R.gold, { shine: false });
  s.ball(x + 13, y + 15, 9.4, 10, R.iron, { bias: -0.3, shine: false });
  s.slab(x + 58, y + 5, 18, 18, R.iron, { r: 3, light: 0.2 }); s.slab(x + 25, y + 24, 30, 9, R.iron, { r: 2, light: 0.2 });
  s.block(x + 34, y - 15, 13, 12, R.steel, { top: 5, r: 2 }); s.limb(x + 40, y - 17, 1.6, x + 40, y - 21, 1.6, R.steel); s.ball(x + 40, y - 21, 3, 2.8, on ? R.moss : R.red);
});
function drawGenerator(context, gen, stage, time) {
  const left = gen.x * T, top = gen.y * T, on = gen.power > 0.2, shake = gen.flash > 0 ? Math.sin(time * 60) * 2 : 0;
  const x = Math.round(left + shake), cy = top + 14;
  castShadow(context, left + 44, top + 37, 43, 7, 0.5);
  const image = generator(on);
  (gen.flash > 0 && Math.floor(time * 24) % 2 ? solid(image) : image).draw(context, x - 4, top - 26);
  if (on) for (let i = 0; i < 3; i += 1) { const slide = Math.round((time * 40 + i * 13) % 38); px(context, "rgba(124,246,255,.8)", x + 22 + slide, cy - 19, 2, 38); px(context, "#ffffff", x + 22 + slide, cy - 15, 1, 14); }
  // Ventoinha na tampa esquerda e mostrador na direita.
  const spin = on ? time * 14 : 0.6;
  for (let i = 0; i < 4; i += 1) for (let r = 2; r < 8; r += 1) for (const twist of [0, 0.24]) px(context, twist ? (on ? CYAN[1] : STEEL[3]) : on ? CYAN[3] : STEEL[5], x + 13 + Math.cos(spin + i * 1.57 + twist) * r - 1, cy + 1 + Math.sin(spin + i * 1.57 + twist) * r - 1, 2, 2);
  disc(context, x + 13, cy + 1, 2, YELLOW[3]);
  if (on) for (let i = 0; i < 5; i += 1) { const h = 3 + i * 2 - (Math.floor(time * 5 + i) % 2); px(context, i === 4 ? YELLOW[3] : "#7dffb8", x + 60 + i * 3, cy + 6 - h, 2, h); }
  else if (Math.floor(time * 2) % 2) { px(context, RED[3], x + 66, cy - 5, 3, 7); px(context, RED[3], x + 66, cy + 4, 3, 3); }
  // Faixa de estado na base.
  for (let i = 0; i < 6; i += 1) px(context, gen.plugged ? (Math.floor(time * 10 + i) % 3 ? RED[2] : RED[4]) : gen.power * 6 > i ? CYAN[3] : "#30203c", x + 27 + i * 4, top + 26, 3, 4);
  if (!gen.on) drawClamp(context, gen, x + 40, cy, time);
  if (gen.plugged) { sculpt("krant-plug", 22, 26, (s) => { s.block(3, 3, 16, 17, R.red, { top: 6, r: 3 }); s.rect(7, 20, 2, 5, R.gold[4]).rect(13, 20, 2, 5, R.gold[4]); s.outline(); }).draw(context, x + 29, cy - 38); drawSparks(context, x + 40, cy - 20, time, 5, 10); }
}

/** Garra de dreno da Krant agarrada ao gerador: pinças, casco vermelho e o tanque de vidro. */
const clamp2 = (hurt) => sculpt(`krant-clamp:${hurt}`, 60, 64, (s) => {
  const cx = 30, cy = 32;
  for (const side of [-1, 1]) { s.limb(cx + side * 14, cy - 14, 5, cx + side * 21, cy + 4, 4, R.iron); s.limb(cx + side * 21, cy + 4, 4, cx + side * 13, cy + 18, 3, R.iron); s.ball(cx + side * 21, cy + 4, 4.4, 4.4, R.gold); s.poly([[cx + side * 15, cy + 13], [cx + side * 6, cy + 21], [cx + side * 14, cy + 22]], R.steel, 0.8); }
  s.ball(cx, cy - 11, 20, 14, R.red, { power: 2.4 }); s.shape(cx - 19, cy - 9, cx + 20, cy - 3, (x, y) => Math.abs(y - cy + 5 - Math.sqrt(Math.max(0, 1 - ((x - cx) / 20) ** 2)) * 2) < 1.4 && Math.abs(x - cx) < 18, () => 0.8, R.gold, { out: null });
  s.slab(cx - 10, cy - 13, 20, 18, R.iron, { r: 5, light: 0.2 });
  for (const x of [-6, 6]) s.slab(cx + x - 5, cy - 30, 10, 9, R.iron, { r: 2, light: 0.3 });
  if (hurt) { s.path([[cx + 9, cy - 24], [cx + 14, cy - 18], [cx + 11, cy - 13], [cx + 17, cy - 8]], INK).path([[cx - 16, cy - 16], [cx - 12, cy - 11], [cx - 15, cy - 6]], INK); }
});
function drawClamp(context, gen, x, cy, time) {
  const hurt = gen.hp < 2, wobble = hurt ? Math.round(Math.sin(time * 18)) : 0;
  clamp2(hurt).draw(context, x - 30 + wobble, cy - 32);
  // Tanque com a energia roubada borbulhando e as duas luzes de vida.
  const fill = Math.round(7 + Math.sin(time * 4) * 2);
  px(context, CYAN[0], x - 8 + wobble, cy - 11, 16, 14); px(context, CYAN[2], x - 8 + wobble, cy + 3 - fill, 16, fill); px(context, CYAN[4], x - 8 + wobble, cy + 3 - fill, 16, 1);
  for (let i = 0; i < 3; i += 1) px(context, CYAN[4], x - 5 + i * 5 + wobble, cy + 2 - ((time * 9 + i * 3) % fill), 2, 2); px(context, "#ffffff", x - 7 + wobble, cy - 10, 2, 6);
  for (let i = 0; i < 2; i += 1) { const lit = i < gen.hp; px(context, lit ? (Math.floor(time * 4) % 2 ? RED[3] : RED[4]) : "#2a2040", x - 9 + i * 12 + wobble, cy - 28, 6, 5); if (lit) px(context, "#ffffff", x - 8 + i * 12 + wobble, cy - 27, 2, 1); }
  if (hurt) drawSparks(context, x + 6, cy - 14, time, 4, 8);
}

/** Boca do reator: anel de aço parafusado com um colar de cobre. Origem em (66, 62). */
const reactor = () => sculpt("plant-reactor", 132, 128, (s) => {
  const cx = 66, cy = 62;
  s.ball(cx, cy + 4, 63, 59, R.iron, { shine: false, bias: -0.2 }); s.ball(cx, cy, 62, 57, R.steel, { shine: false, power: 2 });
  s.shape(cx - 56, cy - 52, cx + 56, cy + 52, (x, y) => ((x - cx) / 55) ** 2 + ((y - cy) / 50) ** 2 <= 1, (x, y) => 0.52 + ((x - cx) + (y - cy)) / 400 + (noise(x / 9, y / 4, 5) - 0.5) * 0.18, R.steel, { out: R.steel[0] });
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + 0.39; s.line(cx + Math.cos(a) * 44, cy + Math.sin(a) * 40, cx + Math.cos(a) * 54, cy + Math.sin(a) * 49, R.steel[0]); }
  s.ball(cx, cy, 42, 38, R.copper, { shine: false }); s.shape(cx - 38, cy - 34, cx + 38, cy + 34, (x, y) => ((x - cx) / 37) ** 2 + ((y - cy) / 33) ** 2 <= 1, (x, y) => 0.3 + ((x - cx) + (y - cy)) / 130, R.copper, { out: R.copper[0] });
  s.shape(cx - 34, cy - 30, cx + 34, cy + 30, (x, y) => ((x - cx) / 32) ** 2 + ((y - cy) / 28) ** 2 <= 1, () => 0.02, R.iron);
});

function drawReactor(context, stage, time) {
  const cx = 260, cy = 222;
  const total = stage.generators.reduce((sum, gen) => sum + gen.power, 0) / 4;
  const blazing = stage.phase === "restored" ? Math.min(1, stage.phaseTime / 1.6) : 0;
  const live = stage.phase === "awaken" ? 1 : total;
  castShadow(context, cx + 5, cy + 12, 64, 58, 0.4);
  reactor().draw(context, cx - 66, cy - 62);
  // Luzes que acendem conforme os geradores ligam.
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2, bx = cx + Math.cos(a) * 48, by = cy + Math.sin(a) * 44, lit = i / 16 < live;
    orb(context, bx, by, 4, lit ? (Math.floor(time * 6 + i) % 4 ? R.cyan : R.white) : R.iron);
  }
  pixelEllipse(context, cx, cy, 30, 26, live ? CYAN[0] : "#120e2c");
  if (live) {
    // Poço de plasma: camadas que ondulam como fogo azul.
    for (const [size, color, speed] of [[28, CYAN[1], 2], [21, CYAN[2], 3], [13, CYAN[3], 4], [6, "#ffffff", 5]]) {
      context.fillStyle = color;
      for (let y = -size; y <= size; y += 1) { const v = y / size, half = size * live * Math.sqrt(Math.max(0, 1 - v * v)) * (0.94 + Math.sin(y * 0.5 + time * speed * 3) * 0.1); if (half >= 1) context.fillRect(Math.round(cx - half + Math.sin(y * 0.3 + time * speed) * 1.4), Math.round(cy + y * 0.86 * live), Math.round(half * 2), 1); }
    }
    for (let i = 0; i < 10; i += 1) { const a = time * 2.4 + i * 0.63, r = 10 + ((time * 14 + i * 5) % 18) * live; px(context, i % 2 ? CYAN[4] : CYAN[3], cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.86, 2, 2); }
    glow(context, cx, cy, 58, "#22dcf6", 0.4 * live);
    if (live > 0.4) drawSparks(context, cx, cy, time, 3 + Math.round(live * 5), 24);
  } else for (let i = 0; i < 4; i += 1) { px(context, STEEL[1], cx - 24 + Math.abs(i - 1.5) * 4, cy - 14 + i * 9, 48 - Math.abs(i - 1.5) * 8, 4); px(context, STEEL[3], cx - 24 + Math.abs(i - 1.5) * 4, cy - 14 + i * 9, 48 - Math.abs(i - 1.5) * 8, 1); }
  if (blazing) {
    // A coluna de luz que sobe do reator quando a energia volta.
    for (const [w, color, alpha] of [[34, CYAN[2], 0.3], [22, CYAN[3], 0.5], [10, "#ffffff", 0.9]]) { context.globalAlpha = alpha * blazing; for (let y = 0; y < cy; y += 2) { const sway = Math.sin(y * 0.08 - time * 12) * 3; px(context, color, cx - w * blazing + sway, y, w * 2 * blazing, 2); } pixelEllipse(context, cx, cy, w * blazing, w * 0.7 * blazing, color); }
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
    for (let x = T; x < 12 * T; x += 14) { px(context, "#5dffb0", x + ((time * 20) % 14), row * T + 2, 9, 2); px(context, "#5dffb0", x + ((time * 20) % 14), row * T + T - 4, 9, 2); }
  }
  // Setas vermelhas na lateral por onde a cerca vai entrar.
  const x = dir > 0 ? T : 12 * T - 14, push = (time * 30) % 10;
  for (let y = 1; y < 10; y += 1) {
    if (gaps.includes(y)) continue;
    arrow(context, x + 8 + (dir > 0 ? push : -push), y * T + 20, { x: dir, y: 0 }, R.red);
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
    if (robot.state === "drop") { dangerTile(context, { x: Math.floor(robot.x / T), y: Math.floor(robot.y / T) }, robot.warn, time, "255,90,80"); fallShadow(context, robot.x, robot.y + 8, robot.warn); }
  }
  for (const item of stage.debris) if (!item.hit) { dangerTile(context, item, item.warn, time); fallShadow(context, (item.x + 0.5) * T, (item.y + 0.5) * T, item.warn); }
}

// ------------------------------------------------------------------ robôs

const sentryPiece = (view, mode, roll) => sculpt(`plant-sentry:${view}:${mode}:${roll}`, 48, 62, (s) => {
  const cx = 24, top = 16, off = mode === "off", alert = mode === "alert", side = view === "side", lamp = off ? R.iron : R.red;
  // Esteiras.
  const tread = (x, w) => { s.slab(x, top + 20, w, 17, R.iron, { r: 5, light: 0.44 }); for (let i = 0; i < 4; i += 1) s.rect(x + 2, top + 22 + i * 4 + roll * 2, w - 4, 1, R.iron[4]).rect(x + 2, top + 23 + i * 4 + roll * 2, w - 4, 1, R.iron[0]); };
  if (side) { s.slab(cx - 17, top + 23, 34, 14, R.iron, { r: 7, light: 0.42 }); for (const x of [-10, 0, 10]) s.ball(cx + x, top + 30, 4, 4, R.steel); for (let x = -15; x < 16; x += 5) s.rect(cx + x + roll * 2, top + 23, 2, 2, R.iron[4]).rect(cx + x + roll * 2, top + 35, 2, 2, R.iron[0]); }
  else { tread(cx - 19, 11); tread(cx + 8, 11); }
  // Corpo e faixa vermelha da Krant.
  s.block(cx - 13, top + 12, 26, 20, R.steel, { top: 5, r: 4, light: 0.54 }); s.slab(cx - 12, top + 25, 24, 5, R.red, { r: 1, light: 0.6 });
  if (view !== "back") { s.ball(cx + (side ? 7 : 0), top + 21, 3.4, 2.6, off ? R.iron : R.gold); } else for (let i = 0; i < 3; i += 1) s.rect(cx - 7, top + 18 + i * 2, 14, 1, R.steel[0]);
  for (const x of side ? [0] : [-15, 15]) { s.ball(cx + x, top + 19, 4, 4, R.red); s.limb(cx + x, top + 21, 2, cx + x + (side ? 5 : 0), top + 28, 2, R.iron); }
  // Cabeça com visor.
  s.block(cx - 12, top - 4, 24, 20, R.steel, { top: 6, r: 6, light: 0.62, topLight: 0.86 });
  if (view === "back") { for (let i = 0; i < 4; i += 1) s.rect(cx - 6 + i * 4, top + 5, 2, 7, R.steel[0]); }
  else {
    const vx = side ? cx - 2 : cx - 10, vw = side ? 15 : 20; s.slab(vx, top + 3, vw, 10, R.iron, { r: 4, light: 0.1 });
    if (off) { s.rect(vx + vw / 2 - 5, top + 8, 10, 1, R.iron[4]); }
    else { const ex = side ? cx + 7 : cx; s.ball(ex, top + 8, 4.6, 4, alert ? R.gold : R.red, { bias: 0.2 }); s.rect(ex - 1, top + 6, 2, 3, "#ffffff"); s.line(vx + 1, top + 3, vx + vw - 2, top + (alert ? 4 : 3), INK); }
  }
  s.limb(cx + (side ? -6 : 6), top - 4, 1, cx + (side ? -7 : 7), top - 9, 1, R.steel); s.ball(cx + (side ? -7 : 7), top - 11, 3, 3, roll && !off ? R.gold : lamp);
});
/** Vigia: robô de esteira com um farol vermelho na direção em que anda. */
export function drawSentry(context, x, y, time, { dir = { x: 0, y: 1 }, state = "walk", moving = true } = {}) {
  const off = ["stun", "dizzy"].includes(state), alert = ["alert", "dash"].includes(state);
  const cx = Math.round(x), top = Math.round(y) - 20 - (state === "alert" ? Math.round(Math.abs(Math.sin(time * 20)) * 3) : 0);
  const roll = moving && !off ? Math.floor(time * (state === "dash" ? 26 : 10)) % 2 : 0;
  castShadow(context, cx + 2, y + 14, 19, 5, 0.46);
  if (state === "dash") for (let i = 1; i < 4; i += 1) orb(context, cx - dir.x * (14 + i * 9), y + 6 - dir.y * (8 + i * 9), 8 - i * 1.6, i % 2 ? R.gold : R.red);
  sentryPiece(dir.x ? "side" : dir.y < 0 ? "back" : "front", off ? "off" : alert ? "alert" : "walk", roll).draw(context, cx - 24, top - 16, { flip: dir.x < 0 });
  if (state === "alert") questMark(context, cx, top - 12, time);
  if (off) dizzy(context, cx, top - 8, time);
}

const coilPiece = (mode, roll) => sculpt(`plant-coil:${mode}:${roll}`, 50, 62, (s) => {
  const cx = 25, cy = 38, off = mode === "off", charging = mode === "charge";
  for (const side of [-1, 1]) { s.limb(cx + side * 6, cy - 14, 2, cx + side * 8, cy - 23, 1.8, R.steel); s.ball(cx + side * 8, cy - 25, 4, 4, off ? R.iron : R.gold); }
  s.ball(cx, cy, 17, 16.4, R.copper);
  for (let i = -3; i < 4; i += 1) { const dy = i * 5.4 + roll * 1.8; for (let x = -16; x <= 16; x += 1) { const y = dy + Math.sqrt(Math.max(0, 1 - (x / 17) ** 2)) * 3; if ((x / 16.4) ** 2 + (y / 15.8) ** 2 < 1) s.px(cx + x, cy + y, R.copper[1]).px(cx + x, cy + y + 1, x < 4 ? R.copper[5] : R.copper[3]); } }
  s.shape(cx - 18, cy - 6, cx + 18, cy + 8, (x, y) => { const v = (x - cx) / 17.6; return Math.abs(v) <= 1 && Math.abs(y - cy + 1 - Math.sqrt(1 - v * v) * 3) < 5; }, (x) => 0.88 - Math.abs(x - cx + 6) / 30, R.steel);
  for (const side of [-1, 1]) { const ex = cx + side * 6; if (off) { s.line(ex - 2, cy, ex + 2, cy + 4, INK).line(ex + 2, cy, ex - 2, cy + 4, INK); continue; } s.ball(ex, cy + 2, 4, 4, charging ? R.white : R.cyan, { shine: false, bias: 0.15 }); s.rect(ex - 1, cy + 1, 2, 3, INK); s.px(ex - 2, cy, "#ffffff"); s.line(ex - side * 4, cy, ex + side * 4, cy - 4, INK).line(ex - side * 4, cy - 1, ex + side * 4, cy - 5, R.steel[1]); }
});
/** Bobina: esfera de cobre que rola e solta choques em cruz. */
export function drawCoil(context, x, y, time, { state = "walk", warn = 0 } = {}) {
  const off = state === "stun", charging = state === "charge" || state === "discharge";
  const cx = Math.round(x + (charging ? Math.sin(time * 50) * 1.5 : 0)), cy = Math.round(y) - 4 - (charging ? 0 : Math.round(Math.abs(Math.sin(time * 6)) * 2));
  castShadow(context, x + 2, y + 13, 17, 5, 0.46);
  if (charging) glow(context, cx, cy, 30 + warn * 14, "#22dcf6", 0.5 + warn * 0.4);
  coilPiece(off ? "off" : charging ? "charge" : "walk", off || charging ? 0 : Math.floor(time * 12) % 3).draw(context, cx - 25, cy - 38);
  if (!off && (charging || Math.floor(time * 7) % 3 === 0)) for (let i = -7; i < 8; i += 2) px(context, i % 4 ? "#ffffff" : CYAN[3], cx + i, cy - 26 + (Math.floor(time * 20 + i) % 2) * 4, 2, 2);
  if (charging) drawSparks(context, cx, cy, time, 4, 18);
  if (off) dizzy(context, cx, cy - 28, time);
}

/** Desenho parado do robô, para a lista lateral. */
export function robotIconCanvas(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 48; canvas.height = 64;
  const context = canvas.getContext("2d");
  if (type === "sentry") drawSentry(context, 24, 47, 0.3, { moving: false }); else drawCoil(context, 24, 44, 0.2);
  return canvas;
}

function drawWreck(context, robot) {
  const p = robot.time / 0.7;
  boom(context, robot.x, robot.y - 6, p, 26);
  burst(context, robot.x, robot.y - 4, p, robot.type === "sentry" ? [R.red, R.steel, R.gold] : [R.copper, R.cyan, R.steel], { seed: robot.id });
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
  const points = Array.from({ length: steps + 1 }, (_, i) => { const p = i / steps; return { x: cx + (tx - cx) * p, y: cy + (ty - cy) * p - Math.sin(p * Math.PI) * 26 + Math.sin(time * 5 + p * 7) * 2 }; });
  tube(context, points, () => 5, R.red);
  points.forEach(({ x, y }, i) => { if (plugged && Math.floor((i / steps) * 9 + time * 7) % 3 === 0) disc(context, x - 1, y - 1, 2, CYAN[3]); else if (i % 3 === 0) px(context, R.red[1], x - 1, y - 4, 1, 8); });
}

/** Casco do Mega Dreno: cúpula vermelha, placas rebitadas, chifres e chaminés. Origem em (64, 70). */
const drainerShell = () => sculpt("mega-drain", 128, 120, (s) => {
  const cx = 64, cy = 70;
  for (const side of [-1, 1]) { s.drum(cx + side * 27, cy - 60, 8, 24, R.iron, { ry: 3 }); s.shape(cx + side * 27 - 9, cy - 53, cx + side * 27 + 9, cy - 47, (x) => Math.abs(x - cx - side * 27) < 8.4, (x) => 0.8 - (x - cx - side * 27 + 8) / 30, R.gold); }
  s.poly([[cx - 6, cy - 40], [cx, cy - 58], [cx + 7, cy - 40]], R.gold, (x) => 0.9 - (x - cx + 6) / 24);
  s.ball(cx, cy - 18, 47, 28, R.red, { power: 2.3 });
  for (const x of [-26, 26]) s.path([[cx + x, cy - 42], [cx + x * 1.25, cy - 26], [cx + x * 1.3, cy - 8]], R.red[1]);
  for (const [x, y] of [[-34, -30], [-16, -40], [16, -40], [34, -30], [-40, -14], [40, -14]]) s.ball(cx + x, cy + y, 1.8, 1.6, R.gold, { shine: false });
  s.shape(cx - 48, cy - 12, cx + 48, cy + 2, (x, y) => { const v = (x - cx) / 46.6; return Math.abs(v) <= 1 && Math.abs(y - cy + 8 - Math.sqrt(1 - v * v) * 5) < 3.4; }, (x, y) => (Math.floor((x + y) / 6) % 2 ? 0.04 : 0.66), R.gold);
  s.ball(cx, cy - 20, 23, 16, R.steel); s.ball(cx, cy - 20, 19, 12.4, R.iron, { bias: -0.36, shine: false });
  for (const side of [-1, 1]) s.poly([[cx + side * 38, cy - 30], [cx + side * 58, cy - 48], [cx + side * 47, cy - 18]], R.steel, side < 0 ? 0.86 : 0.6);
});
const drainerTank = () => sculpt("mega-drain-tank", 84, 60, (s) => { s.ball(42, 30, 39, 27, R.steel, { shine: false }); for (let i = 0; i < 10; i += 1) { const a = 0.2 + (i / 9) * 2.74; s.ball(42 + Math.cos(a) * 35, 31 + Math.sin(a) * 23.6, 1.6, 1.5, R.gold, { shine: false }); } s.ball(42, 31, 31, 21, R.iron, { shine: false, bias: -0.4 }); });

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
  const legs = (front) => { for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if ((sy > 0) !== front) continue;
    const knee = { x: cx + sx * 54, y: cy - 18 + sy * 16 }, foot = { x: 260 + sx * 52, y: (boss.fall ? cy + 12 : 224) + sy * 34 };
    const line = (a, b, w) => tube(context, Array.from({ length: 13 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 12, y: a.y + ((b.y - a.y) * i) / 12 })), () => w, R.steel, { flash });
    line({ x: cx + sx * 30, y: cy + sy * 10 }, knee, 6); line(knee, foot, 5);
    orb(context, knee.x, knee.y, 8, R.red);
    sculpt("mega-drain-claw", 24, 20, (s) => { for (const [a, b] of [[4, 1], [12, 12], [20, 23]]) s.poly([[a - 3, 3], [a + 4, 3], [b, 18]], R.white, (x) => 0.95 - (x - a + 3) / 14); s.ball(12, 5, 10, 5, R.iron); }).draw(context, foot.x - 12, foot.y - 4);
  } };
  legs(false);
  // Barriga: tanque de vidro com a energia roubada.
  drainerTank().draw(context, cx - 42, cy - 16);
  const fill = 12 + (boss.hp / boss.maxHp) * 26 + (boss.state === "plug" ? Math.sin(time * 8) * 2 : 0);
  for (let dy = -19; dy <= 19; dy += 1) {
    const half = 29 * Math.sqrt(1 - (dy / 19.6) ** 2), level = 19 - fill + Math.sin(time * 4) * 1.2;
    px(context, dy < level ? "#0a2c50" : dy < level + 2 ? CYAN[4] : dy < level + 9 ? CYAN[2] : CYAN[1], cx - half, cy + 15 + dy, half * 2, 1);
  }
  for (let i = 0; i < 7; i += 1) { const by = (time * (16 + i * 3) + i * 13) % Math.max(6, fill - 6); disc(context, cx - 20 + i * 7, cy + 30 - by, 1 + (i % 2), CYAN[4]); }
  for (let i = 0; i < 9; i += 1) px(context, "#ffffff", cx - 22 + i, cy + 8 - i * 0.7, 2, 3); px(context, "#ffffff", cx - 25, cy + 12, 2, 5);
  const shellImage = drainerShell();
  (flash ? solid(shellImage) : shellImage).draw(context, cx - 64, cy - 70);
  legs(true);
  if (!hurt) for (const side of [-1, 1]) for (let i = 0; i < 3; i += 1) { const p = (time * 0.8 + i / 3 + (side > 0 ? 0.2 : 0)) % 1; smoke(context, cx + side * 27 + p * side * 8, cy - 62 - p * 24, 3 + p * 6, 0.55 * (1 - p), R.slate); }
  // Olho único: segue o estado da luta.
  const angry = ["sweep", "sector"].includes(boss.state), eyeY = cy - 20;
  if (hurt) { for (let i = -8; i <= 8; i += 1) { px(context, YELLOW[3], cx + i - 1, eyeY + i * 0.8 - 1, 4, 3); px(context, YELLOW[3], cx - i - 1, eyeY + i * 0.8 - 1, 4, 3); } }
  else {
    const look = { x: Math.max(-7, Math.min(7, (stage.player.x - 260) / 20)), y: Math.max(-2, Math.min(2, (stage.player.y - 200) / 50)) };
    glow(context, cx + look.x, eyeY + look.y, 26, angry ? "#ff4a4a" : "#ffc636", 0.6);
    orb(context, cx + look.x, eyeY + look.y, 9, angry ? R.red : R.gold); px(context, OUT, cx + look.x - 1, eyeY + look.y - 6, 3, 12); px(context, "#ffffff", cx + look.x - 5, eyeY + look.y - 5, 3, 3);
    if (angry) for (let i = -17; i <= 17; i += 1) { const h = 9 - Math.abs(i) * 0.36; px(context, R.steel[3], cx + i, eyeY - 12 + Math.abs(i) * 0.24, 1, h); px(context, OUT, cx + i, eyeY - 12 + Math.abs(i) * 0.24 + h, 1, 2); }
  }
  if (boss.state === "overload" || (hurt && boss.time < 0.9)) drawSparks(context, cx, cy, time, 14, 40);
  if (hurt) { impact(context, cx, cy - 8, boss.time / 0.5, 74); if (!gone) dizzy(context, cx, cy - 56, time, 30); }
  if (gone) {
    // Explosões em cadeia antes de o reator engolir a máquina.
    for (let i = 0; i < 5; i += 1) boom(context, cx + (hash(i, 3) - 0.5) * 90, cy + (hash(i, 8) - 0.5) * 70, (stage.phaseTime - i * 0.32) / 0.45, 30);
  }
}

/** Cerca elétrica que varre a sala, com duas passagens. */
function drawSweep(context, boss, time) {
  if (!boss.active || !boss.sweep || boss.sweep.column === null) return;
  const x = (boss.sweep.column + 0.5) * T;
  if (x < T || x > 12 * T) return;
  for (let y = 1; y < 10; y += 1) {
    if (boss.sweep.gaps.includes(y)) continue;
    for (let i = 0; i < T; i += 1) {
      const wave = Math.sin(i * 0.5 + time * 34 + y) * 4 + Math.sin(i * 0.21 - time * 22) * 3;
      px(context, "rgba(44,196,234,.3)", x - 13, y * T + i, 26, 1); px(context, CYAN[2], x + wave - 4, y * T + i, 8, 1); px(context, "#ffffff", x + wave - 1, y * T + i, 3, 1); px(context, YELLOW[3], x - wave, y * T + i, 1, 1);
    }
    drawSparks(context, x, y * T + 20, time + y, 3, 8);
  }
  // Postes nas pontas das passagens.
  for (const row of boss.sweep.gaps) for (const y of [row * T, row * T + T]) sculpt("sweep-post", 26, 20, (s) => { s.block(3, 2, 20, 16, R.gold, { top: 7, r: 4 }); s.ball(13, 6, 4, 2.6, R.cyan); }).draw(context, x - 13, y - 10);
}

function drawDebris(context, item, time) {
  const x = (item.x + 0.5) * T, ground = (item.y + 0.5) * T;
  if (item.hit) { const p = (item.age - 1.2) / 0.3; smoke(context, x, ground, 8 + p * 12, 0.7 * (1 - p), R.stone); burst(context, x, ground, p, [R.steel, R.iron, R.gold], { spread: 24 }); return; }
  if (item.warn < 0.55) return;
  const y = ground - (1 - ((item.warn - 0.55) / 0.45) ** 2) * 260;
  sculpt("plant-debris", 44, 36, (s) => { s.poly([[3, 9], [34, 2], [41, 24], [30, 27], [27, 33], [8, 32]], R.steel, (a, b) => 0.86 - a / 90 - b / 60); s.poly([[6, 18], [38, 12], [40, 19], [7, 26]], R.gold, 0.6, { out: null }); for (let i = 0; i < 5; i += 1) s.poly([[9 + i * 7, 18 - i], [12 + i * 7, 17 - i], [10 + i * 7, 25 - i], [7 + i * 7, 26 - i]], R.iron, 0.2, { out: null }); for (const [a, b] of [[7, 12], [32, 6], [12, 29]]) s.ball(a, b, 1.6, 1.6, R.white, { shine: false }); s.outline(); }).draw(context, x - 22 + Math.sin(time * 14) * 2, y - 20);
}

export function drawPlantEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  // O técnico espia da porta (e comemora a cada gerador).
  drawTechnician(context, 260, 438, time, { cheer: stage.cheer, scared: stage.act === 2 && !stage.cheer });
  // Fila de profundidade: geradores, robôs, Mega Dreno e jogador.
  const flying = stage.robots.filter((robot) => robot.alive && robot.state === "drop");
  const cast = [
    ...stage.generators.map((gen) => ({ y: (gen.y + 0.5) * T, draw: () => drawGenerator(context, gen, stage, time) })),
    ...stage.robots.filter((robot) => !flying.includes(robot)).map((robot) => ({ y: robot.y, draw: () => drawRobot(context, robot, time) })),
    { y: 250, draw: () => drawDrainer(context, stage, time) },
    { y: heroY, draw: drawHero },
  ];
  cast.sort((a, b) => a.y - b.y).forEach((entry) => entry.draw());
  drawFront();
  for (const robot of flying) drawRobot(context, robot, time);
  drawSweep(context, stage.boss, time);
  for (const item of stage.debris) drawDebris(context, item, time);
}

// ------------------------------------------------------------------ iluminação

const CELL = 2; // a escuridão sai em quadradinhos de 2 px, com pontilhado nas bordas da luz
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const STEPS = 9;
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
    darkLayer = { canvas, layer, image: layer.createImageData(columns, rows), map: new Float32Array((Math.ceil(columns / 2) + 2) * (Math.ceil(rows / 2) + 2)) };
  }
  // A luz é medida de 4 em 4 px e o pontilhado sai de 2 em 2, com a borda bem mais fina.
  const { data } = darkLayer.image, gw = Math.ceil(columns / 2) + 1, gh = Math.ceil(rows / 2) + 1, map = darkLayer.map;
  for (let y = 0; y < gh; y += 1) for (let x = 0; x < gw; x += 1) map[y * gw + x] = darknessAt(x * CELL * 2, y * CELL * 2, lights);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) {
    const k = (y >> 1) * gw + (x >> 1), a = x & 1 ? (map[k] + map[k + 1]) / 2 : map[k], b = x & 1 ? (map[k + gw] + map[k + gw + 1]) / 2 : map[k + gw], dark = y & 1 ? (a + b) / 2 : a, i = (y * columns + x) * 4;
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
  const halo = (x, y, r, color, alpha) => glow(context, x, y, r * 1.5, color, alpha * 1.7);
  for (const gen of stage.generators) {
    const x = (gen.x + 1) * T, y = gen.y * T;
    if (!gen.on) halo(x, y + 4, 24, "#7e1c2e", 0.35 + (still ? 0 : Math.sin(time * 4 + gen.x) * 0.1));
    else if (gen.plugged) halo(x, y + 8, 38, "#b82c3c", 0.32); else halo(x, y + 12, 34, "#1582ac", 0.2 * gen.power);
  }
  for (const robot of stage.robots) {
    if (!robot.alive || ["stun", "dizzy", "drop"].includes(robot.state)) continue;
    if (robot.type === "sentry") halo(robot.x + robot.dir.x * 6, robot.y - 12, robot.state === "walk" ? 13 : 20, "#b82c3c", 0.5); else halo(robot.x, robot.y - 4, 18 + robot.warn * 16, "#1582ac", 0.3 + robot.warn * 0.3);
  }
  const power = stage.generators.reduce((sum, gen) => sum + gen.power, 0) / 4;
  if (power) halo(260, 222, 46 + (still ? 0 : Math.sin(time * 5) * 3), "#1582ac", 0.24 * power);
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
const wantedGate = () => sculpt("plant-gate-seal", 104, 64, (s) => {
  for (const [a, b] of [[[4, 8], [100, 54]], [[4, 54], [100, 8]]]) {
    s.poly([[a[0], a[1] - 5], [b[0], b[1] - 5], [b[0], b[1] + 6], [a[0], a[1] + 6]], R.red, (x, y) => 0.72 - (y - Math.min(a[1], b[1])) / 160);
    for (let x = a[0] + 6; x < b[0] - 6; x += 20) { const y = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]), d = (b[1] - a[1]) / (b[0] - a[0]); s.poly([[x, y - 4], [x + 9, y - 4 + 9 * d], [x + 6, y + 5 + 6 * d], [x - 3, y + 5 - 3 * d]], R.cream, 0.84, { out: null }); }
  }
  s.path([[45, 24], [45, 17], [48, 13], [56, 13], [59, 17], [59, 24]], INK); s.limb(46, 23, 1.6, 47, 16, 1.6, R.steel); s.limb(47, 15, 1.6, 57, 15, 1.6, R.steel); s.limb(58, 16, 1.6, 58, 23, 1.6, R.steel);
  s.slab(39, 22, 26, 23, R.gold, { r: 4, light: 0.66 }); s.ball(52, 32, 4, 4, R.iron, { shine: false, bias: -0.3 }); s.rect(51, 33, 3, 7, INK);
});
const siren = () => sculpt("plant-siren", 26, 20, (s) => { s.shape(4, 1, 22, 15, (x, y) => ((x - 13) / 8) ** 2 + ((y - 13) / 11) ** 2 < 1 && y < 14, (x, y) => 0.86 - (x - 5) / 26 - y / 60, R.red); s.slab(2, 13, 22, 6, R.steel, { r: 2, light: 0.7 }); });
const deadOrb = () => sculpt("plant-dead-orb", 30, 30, (s) => { s.ball(15, 15, 11.4, 11.4, R.iron); s.path([[9, 8], [13, 13], [11, 17], [16, 22]], INK).path([[13, 13], [18, 11]], INK); });
const robotEyes = () => sculpt("plant-eyes", 18, 12, (s) => { s.slab(1, 1, 16, 10, R.iron, { r: 3, light: 0.3 }); for (const x of [5, 12]) { s.ball(x, 6, 2.6, 2.6, R.red); s.px(x, 5, "#ffffff"); } });

export function drawCityPlant(context, time, { restored = false } = {}) {
  context.save();
  context.translate(0, 44);
  if (restored) {
    for (const [bx, i] of [[46, 0], [338, 1]]) { glow(context, bx, 11, 28 + Math.sin(time * 3 + i) * 4, R.cyan[3], 0.5); drawSparks(context, bx, 11, time + i, 4, 13); }
    // Um arco comemorativo de uma bobina à outra.
    if (Math.floor(time * 1.4) % 3 === 0) for (const [x, y, a, b] of [[56, 9, 130, -14], [130, -14, 254, -14], [254, -14, 328, 9]]) bolt(context, x, y, a, b, x, time);
    context.restore();
    return;
  }
  // Fachada sem luz.
  px(context, "rgba(14,6,44,.44)", 5, 38, 374, 92); px(context, "rgba(14,6,44,.44)", 12, 132, 360, 118);
  for (const bx of [46, 338]) deadOrb().draw(context, bx - 15, -4);
  if (Math.floor(time * 3) % 7 < 2) drawSparks(context, 338, 14, time, 4, 12);
  // Fumaça saindo dos transformadores.
  for (let i = 0; i < 8; i += 1) { const p = (time * 0.32 + i / 8) % 1, sx = (i % 2 ? 214 : 122) + Math.sin(time + i * 2) * 5 + p * 22; smoke(context, sx, 40 - p * 70, 8 + p * 12, 0.7 * (1 - p), R.iron); }
  // Letreiro falhando.
  if (hash(Math.floor(time * 9), 3) > 0.24) px(context, "rgba(14,6,40,.72)", 150, 140, 85, 34);
  // Janelas escuras, com os robôs espiando lá de dentro.
  [28, 72, 328, 284].forEach((x, i) => {
    px(context, "rgba(10,4,34,.82)", x + 1, 167, 12, 20); px(context, "rgba(10,4,34,.82)", x + 16, 167, 11, 20);
    const watch = Math.sin(time * 0.7 + i * 1.9), open = (time + i * 1.3) % 3.4 > 0.16;
    if (watch > -0.35 && open) robotEyes().draw(context, x + 5 + Math.sin(time * 0.9 + i) * 4, 172);
  });
  // Portão lacrado: faixas da Krant em X, cadeado e uma sirene girando.
  wantedGate().draw(context, 140, 188);
  const beam = Math.sin(time * 5);
  // Os dois feixes da sirene varrem a parede, cada vez mais fracos.
  for (const side of [-1, 1]) for (let i = 0; i < 22; i += 1) { const h = 4 + i * 1.7; context.globalAlpha = Math.max(0, 0.44 - i * 0.02) * (0.2 + 0.8 * Math.max(0, beam * side)); px(context, R.red[4], 192 + side * (11 + i * 3) - (side < 0 ? 3 : 0), 180 - h / 2, 3, h); }
  context.globalAlpha = 1;
  siren().draw(context, 179, 170); disc(context, 192 + beam * 5, 177, 3, "#ffffff");
  // Cones e fita na frente do portão.
  for (let pass = 0; pass < 2; pass += 1) for (let x = 142; x < 236; x += 1) { const y = 238 + Math.sin(((x - 142) / 94) * Math.PI) * 6; if (!pass) px(context, INK, x - 1, y - 1, 3, 7); else px(context, Math.floor(x / 6) % 2 ? R.iron[1] : R.gold[4], x, y, 1, 5); }
  for (const x of [140, 236]) cone().draw(context, x - 12, 226);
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
