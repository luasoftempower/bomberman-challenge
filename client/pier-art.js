// Arte da missão "A Rede do Pescador" (debaixo do cais de Ampéria) e do Seu Tobias.
// Mesma escala das outras fases: tiles de 40 px e "pixels" de 2 px, luz vinda de
// cima à esquerda, contorno escuro. A cena é noturna: tábuas molhadas, poços de
// água escura com plâncton brilhando, lampiões pendurados nas vigas e as enguias
// elétricas soltando faíscas amarelas.
import { CRATE, EMPTY, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { drawHeart, drawNpc, faceOf, prop, questMark } from "./people.js";
import { bolt, disc, dizzy, glow, ripple as waterRing, sparks, tube, warnTile } from "./fx.js";
import { barrel, drawWater, floor, layer, piece, place, plankFloor, tintLayers, woodCrate } from "./props.js";
import { INK, R, castShadow, hash as rand, mix, sculpt, solid } from "./sculpt.js";

const T = TILE_SIZE;
const OUT = INK;

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}


const isWater = (grid, columns, rows, x, y) => {
  if (x < 0 || y < 0 || x >= columns || y >= rows) return false;
  return grid[y * columns + x] === VOID;
};
const tileOf = (grid, columns, rows, x, y) => (x < 0 || y < 0 || x >= columns || y >= rows ? undefined : grid[y * columns + x]);
/** Estaca no meio de um poço (parede cercada de água). */
const isInnerPost = (grid, columns, rows, x, y) => tileOf(grid, columns, rows, x, y) === WALL
  && isWater(grid, columns, rows, x - 1, y) && isWater(grid, columns, rows, x + 1, y);

// ------------------------------------------------------------------ tábuas, caixotes e bordas

// Madeira velha, molhada e azulada pela noite.
const DECK = R.wood.map((color) => mix(color, "#26305e", 0.3));
const BEAM = R.darkwood.map((color) => mix(color, "#1c2450", 0.2));
const NIGHT_WATER = ["#061236", "#0a2050", "#0f346a", "#175086", "#3486b0", "#a4f4ff"];
const PLANKS = plankFloor(DECK, { board: 10, seed: 14, light: 0.46, wear: 0.12 });

/** Beira do cais em volta de cada poço: ponta das tábuas, limo e a espessura da madeira. */
const lip = (side) => sculpt(`pier-lip:${side}`, T, T, (s) => {
  const moss = (x, y, w) => s.foliage(x, y, w, 2.6, R.moss, { seed: x + y, clump: 2.2, out: R.moss[0] });
  if (side === "n") { s.slab(0, 0, T, 9, BEAM, { r: 0, light: 0.5, out: null }); s.rect(0, 0, T, 1, DECK[5]).rect(0, 8, T, 2, INK); for (let x = 0; x < T; x += 10) { s.rect(x, 1, 1, 7, BEAM[0]); s.px(x + 5, 4, R.steel[4]); } moss(9, 9, 5); moss(30, 10, 4); }
  if (side === "s") { s.rect(0, 35, T, 4, DECK[4]).rect(0, 39, T, 1, DECK[1]).rect(0, 34, T, 1, INK); moss(18, 36, 6); }
  if (side === "w") { s.rect(0, 0, 4, T, DECK[2]).rect(4, 0, 1, T, INK).rect(3, 0, 1, T, DECK[4]); moss(3, 22, 3); }
  if (side === "e") { s.rect(36, 0, 4, T, DECK[2]).rect(35, 0, 1, T, INK).rect(36, 0, 1, T, DECK[4]); moss(37, 12, 3); }
});

const fishCrate = () => piece("pier-fish-crate", (s) => {
  s.block(5, 32, 38, 36, R.wood, { top: 14, r: 3, light: 0.4, topLight: 0.2, topRamp: R.iron });
  for (const [x, y, ramp, tilt] of [[13, 36, R.steel, -1], [24, 34, R.blue, 1], [34, 37, R.steel, 0], [19, 41, R.teal, 1], [31, 42, R.steel, -1]]) { s.poly([[x - 9, y - 4 + tilt], [x - 9, y + 4 + tilt], [x - 5, y]], ramp, 0.5); s.ball(x, y, 7, 3.8, ramp); s.px(x + 4, y - 1, INK).px(x + 3, y - 1, "#fff"); }
  for (const y of [47, 56]) { s.slab(5, y, 38, 7, R.wood, { r: 1, light: 0.6 }); for (const x of [8, 39]) s.px(x, y + 3, R.steel[5]); }
  for (const x of [5, 38]) s.slab(x, 44, 5, 24, R.wood, { r: 1, light: x < 10 ? 0.72 : 0.5 });
});
const crabTrap = () => piece("pier-crab-trap", (s) => {
  s.slab(5, 32, 38, 36, ["#0e1838", "#14244a", "#1c3260", "#264476", "#3a6090", "#6a90b8"], { r: 6, light: 0.36 });
  for (const side of [-1, 1]) { s.limb(24 + side * 7, 54, 1.4, 24 + side * 14, 60, 1.2, R.red); s.limb(24 + side * 8, 50, 1.8, 24 + side * 14, 46, 1.6, R.red); s.ball(24 + side * 14, 42, 4, 4, R.red); s.line(24 + side * 14, 38, 24 + side * 14, 42, INK); }
  s.ball(24, 54, 10, 7, R.red); for (const x of [-3, 3]) { s.line(24 + x, 48, 24 + x, 45, INK); s.ball(24 + x, 44, 2, 2, R.white, { shine: false }); s.px(24 + x, 44, INK); } s.line(21, 57, 27, 57, INK);
  // Malha de corda e aros por cima do caranguejo.
  for (let i = -5; i < 8; i += 1) for (let y = 36; y < 66; y += 1) { const a = 8 + i * 8 + (y - 36) * 0.5, b = 42 - i * 8 - (y - 36) * 0.5; if (a > 6 && a < 42) s.px(a, y, y % 5 ? R.sand[3] : R.sand[5]); if (b > 6 && b < 42) s.px(b, y, R.sand[1]); }
  for (const y of [31, 47, 63]) { s.slab(4, y, 40, 5, R.wood, { r: 2, light: 0.66 }); } for (const x of [4, 39]) s.slab(x, 31, 5, 37, R.wood, { r: 2, light: x < 10 ? 0.7 : 0.48 });
  s.limb(20, 29, 1.2, 28, 29, 1.2, R.sand);
});

/** Viga de cima com escoras em X, cracas e cordas. */
const topBeam = (width) => sculpt(`pier-top:${width}`, width, 46, (s) => {
  s.rect(0, 0, width, 40, "#070a22");
  for (let x = 0; x < width; x += 3) if (rand(x, 3) > 0.7) s.px(x, 6 + rand(x, 4) * 16, "#1a2656");
  for (let x = 0; x < width; x += 120) { s.limb(x + 44, 2, 4, x + 116, 26, 4, BEAM); s.limb(x + 116, 2, 4, x + 44, 26, 4, BEAM); s.slab(x + 12, -2, 17, 34, BEAM, { light: 0.56, r: 1 }); s.line(x + 18, 2, x + 18, 24, BEAM[1]).line(x + 24, 4, x + 23, 20, BEAM[1]); }
  s.slab(0, 23, width, 19, BEAM, { r: 1, light: 0.62, fall: 0.24 });
  for (let x = 0; x < width; x += 1) { const g = Math.sin(x * 0.09) * 1.6; s.px(x, 30 + g, BEAM[1]).px(x, 36 + g * 0.6, BEAM[1]); }
  for (let x = 20; x < width; x += 40) { s.ball(x, 32, 2.4, 2.4, R.steel); if (rand(x, 8) > 0.4) s.foliage(x + 14, 41, 8, 3.4, R.moss, { seed: x, clump: 2.8, out: R.moss[0] }); }
});
/** Estacas grossas dos lados, amarradas com corda. */
const pilings = (height) => sculpt(`pier-side:${height}`, 44, height, (s) => {
  s.rect(0, 0, 40, height, "#070a22");
  for (const [cx, seed] of [[10, 1], [30, 2]]) {
    s.shape(cx - 10, 0, cx + 10, height, (x, y) => Math.abs(x - cx - Math.sin(y * 0.03 + seed) * 0.8) < 9.4, (x, y) => { const v = (x - cx) / 9.4; return (v < -0.7 ? 0.5 : v < -0.2 ? 0.76 : v < 0.35 ? 0.56 : 0.32) - (Math.sin(x * 2.2 + Math.sin(y * 0.09 + seed) * 2) > 0.8 ? 0.16 : 0); }, BEAM);
    for (let y = 60 + seed * 37; y < height; y += 97) { s.ball(cx, y, 4, 5, BEAM, { bias: -0.2, shine: false, out: BEAM[0] }); }
  }
  for (let y = 66; y < height; y += 120) { for (const dy of [0, 5, 10]) { s.limb(1, y + dy + 2, 2.6, 39, y + dy, 2.6, R.sand); for (let x = 2; x < 40; x += 4) s.line(x, y + dy, x + 1, y + dy + 3, R.sand[1]); } }
  for (let i = 0; i < height / 14; i += 1) { const x = 4 + rand(i, 5) * 32, y = rand(i, 6) * height; s.ball(x, y, 2.4, 2, R.cream, { shine: false }); s.px(x, y, R.cream[0]); if (i % 4 === 0) s.foliage(x, y + 6, 5, 3, R.moss, { seed: i, clump: 2.4, out: R.moss[0] }); }
});
/** Viga da frente, sobre o mar aberto, com boia salva-vidas e corda enrolada. */
const bottomBeam = (width) => sculpt(`pier-bottom:${width}`, width, 52, (s) => {
  s.rect(0, 36, width, 16, NIGHT_WATER[1]); for (let x = 0; x < width; x += 1) { const v = Math.sin(x * 0.13) + Math.sin(x * 0.31 + 2); if (v > 0.7) s.px(x, 42, NIGHT_WATER[4]); if (v < -0.9) s.px(x, 47, NIGHT_WATER[3]); }
  s.slab(0, 10, width, 26, BEAM, { r: 1, light: 0.64, fall: 0.3 }); s.rect(0, 22, width, 1, BEAM[0]);
  for (let x = 0; x < width; x += 1) { const g = Math.sin(x * 0.07 + 1) * 1.5; s.px(x, 16 + g, BEAM[1]).px(x, 29 + g, BEAM[1]); }
  for (let x = 30; x < width; x += 80) { s.rect(x, 11, 1, 24, BEAM[0]); for (const dx of [-5, 6]) for (const y of [15, 28]) s.ball(x + dx, y, 1.8, 1.8, R.steel); }
  for (const cx of [140, 380]) { s.ball(cx, 24, 16, 15, R.white); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) s.shape(cx - 16, 9, cx + 16, 39, (x, y) => ((x - cx) / 16) ** 2 + ((y - 24) / 15) ** 2 <= 1 && (a ? (x - cx) * a > 6 && Math.abs(y - 24) < 7 : (y - 24) * b > 6 && Math.abs(x - cx) < 7), (x, y) => 0.8 - (x - cx + 16) / 70 - (y - 9) / 90, R.red, { out: null }); s.ball(cx, 24, 7, 6.4, BEAM, { shine: false, bias: -0.2 }); }
  for (const [r, y] of [[17, 27], [15, 23], [12, 19]]) { s.ball(260, y, r, 7, R.sand, { shine: false }); for (let a = 0; a < 26; a += 1) { const q = (a / 26) * Math.PI * 2; s.px(260 + Math.cos(q) * r * 0.86, y + Math.sin(q) * 5.6, R.sand[1]); } } s.ball(260, 18, 6, 2.6, R.sand, { bias: -0.5, shine: false });
});

/** Lampiões pendurados na viga de cima (o brilho é animado em drawPierAmbience). */
export const PIER_LANTERNS = Object.freeze([{ x: 2, y: 0 }, { x: 6, y: 0 }, { x: 10, y: 0 }]);

const lantern = () => sculpt("pier-lantern", 26, 40, (s) => {
  s.line(13, 0, 13, 9, INK).line(12, 0, 12, 9, R.steel[3]); s.limb(8, 12, 1.2, 18, 12, 1.2, R.steel);
  s.slab(6, 14, 14, 19, R.gold, { r: 4, light: 0.9, fall: 0.3 }); s.ball(13, 24, 3.4, 5, R.gold, { out: null, bias: 0.4 }); s.rect(12, 21, 2, 6, "#ffffff");
  s.block(3, 9, 20, 7, R.copper, { top: 4, r: 3 }); s.block(4, 31, 18, 6, R.copper, { top: 3, r: 2 }); s.line(9, 16, 9, 31, R.copper[1]).line(17, 16, 17, 31, R.copper[1]);
});

/** Camada fixa: tábuas, caixotes e bordas (a água e as estacas do meio são animadas). */
export function drawPierStatic(context, grid, columns, rows) {
  const width = columns * T, height = rows * T;
  floor(context, width, height, PLANKS, "pier");
  const each = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) if (grid[y * columns + x] === CRATE) paint(x * T, y * T, x, y); };
  // Rolos de corda e poças esquecidos nas tábuas.
  for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) {
    if (grid[y * columns + x] !== EMPTY) continue;
    const roll = hash(x * 13 + 7, y * 17 + 1);
    if (roll > 0.9) sculpt("pier-rope", 26, 18, (s) => { for (const [r, h] of [[11, 7], [8, 5], [5, 3]]) s.ball(13, 9, r, h, R.sand, { shine: false, bias: -0.06, out: r > 10 ? INK : R.sand[1] }); s.limb(22, 13, 1.4, 25, 16, 1.2, R.sand); }).draw(context, x * T + 8, y * T + 13);
    else if (roll > 0.74) sculpt("pier-puddle", 30, 16, (s) => { s.shape(0, 0, 30, 16, (a, b) => ((a - 15) / 14) ** 2 + ((b - 8) / (5.4 + Math.sin(a * 0.6) * 1.5)) ** 2 <= 1, (a, b) => 0.5 + Math.sin(a * 0.5 + b) * 0.16, NIGHT_WATER, { out: DECK[1] }); s.line(8, 6, 13, 6, NIGHT_WATER[5]); }).draw(context, x * T + 5, y * T + 12);
  }
  context.fillStyle = "rgba(6,4,30,.45)"; context.fillRect(T, T, width - T * 2, 9);
  each((left, top) => castShadow(context, left + 24, top + 35, 21, 7, 0.45));
  topBeam(width).draw(context, 0, 0);
  each((left, top, x, y) => { const variant = Math.floor(hash(x * 5 + 2, y * 11 + 3) * 4); place(context, variant === 0 ? fishCrate() : variant === 1 ? barrel("pier", R.wood, { mark: "bolt" }) : variant === 2 ? crabTrap() : woodCrate(1, R.wood), left, top); });
  pilings(height).draw(context, 0, 0); pilings(height).draw(context, width - T, 0);
  layer(context, bottomBeam(width), 0, height - 50, height - T);
  // Luz da noite: tudo fica num tom azulado; os lampiões (animados) esquentam a madeira por cima.
  tintLayers(context, width, height, "rgba(20,24,84,.2)");
  for (const { x, y } of PIER_LANTERNS) lantern().draw(context, (x + 0.5) * T - 13, y * T + 8);
}

// ------------------------------------------------------------------ água

/** Estaca grossa saindo da água, com corda, limo e cracas. */
const innerPost = () => piece("pier-post", (s) => {
  s.drum(24, 18, 14, 46, BEAM, { ry: 6, topRamp: R.wood, topLight: 0.62 });
  for (const [rx, ry] of [[9, 3.6], [5, 2]]) for (let i = 0; i < 60; i += 1) { const a = (i / 60) * Math.PI * 2; s.px(24 + Math.cos(a) * rx, 24 + Math.sin(a) * ry, R.wood[1]); }
  for (const x of [15, 20, 28, 33]) for (let y = 32; y < 60; y += 1) if (rand(x, y >> 2) > 0.35) s.px(x, y, BEAM[1]);
  for (const y of [36, 41]) { s.shape(8, y - 3, 40, y + 8, (a, b) => { const v = (a - 24) / 15.4; return Math.abs(v) <= 1 && Math.abs(b - y - Math.sqrt(1 - v * v) * 4) < 2.4; }, (a) => 0.9 - Math.abs(a - 19) / 26, R.sand); }
  s.foliage(24, 60, 13, 4.4, R.moss, { seed: 4, clump: 3, out: R.moss[0] }); for (const [x, y] of [[15, 54], [31, 52], [35, 57], [19, 51]]) { s.ball(x, y, 2.2, 1.9, R.cream, { shine: false }); s.px(x, y, R.cream[0]); }
});

const wells = new Map();
/** Grade com as estacas do meio contadas como água, para o desenho da água passar por baixo delas. */
function wellGrid(grid, columns, rows) {
  if (!wells.has(grid)) { if (wells.size > 40) wells.clear(); wells.set(grid, [...grid].map((cell, i) => (isInnerPost(grid, columns, rows, i % columns, Math.floor(i / columns)) ? VOID : cell)).join("")); }
  return wells.get(grid);
}
function drawWaterEdges(context, x, y, time, water) {
  const left = x * T, top = y * T;
  if (!water(x, y - 1)) { px(context, "rgba(3,4,26,.5)", left, top + 9, T, 8); lip("n").draw(context, left, top); }
  if (!water(x - 1, y)) { px(context, "rgba(3,4,26,.4)", left + 4, top, 5, T); lip("w").draw(context, left, top); }
  if (!water(x + 1, y)) lip("e").draw(context, left, top);
  if (!water(x, y + 1)) lip("s").draw(context, left, top);
  // Plâncton brilhando.
  for (let i = 0; i < 2; i += 1) {
    const blink = Math.sin(time * 3 + hash(x * 3 + i, y * 7) * 12);
    if (blink < 0.55) continue;
    const bx = left + 7 + Math.floor(hash(x * 11 + i, y * 2) * 26), by = top + 14 + Math.floor(hash(x, y * 13 + i) * 18);
    px(context, "rgba(60,220,240,.35)", bx - 1, by - 1, 4, 4); px(context, blink > 0.85 ? "#d8ffff" : "#4fe0ee", bx, by, 2, 2);
  }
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
  eel: { ramp: ["#0a2c44", "#0f4c5c", "#1a7476", "#2ca48c", "#6ad8ac", "#d0ffd8"], spot: R.gold, light: "#ffe14d" },
  queen: { ramp: ["#280e58", "#451a86", "#6e2cb4", "#9c4ce0", "#cc88f8", "#f4d8ff"], spot: R.pink, light: "#ff7bf2" },
};

function drawUnderwaterEel(context, eel, time) {
  const { light } = EEL_COLORS[eel.type], size = eel.type === "queen" ? 1.25 : 1, points = [];
  for (let i = 0; i <= 14; i += 1) { const point = ringPoint(eel.pond, eel.pos - eel.heading * i * 0.09), sway = Math.sin(time * 7 + i * 0.5 + eel.wiggle) * 3; points.push({ x: point.x + sway * 0.6, y: point.y + sway * 0.4 }); }
  for (let i = 14; i >= 0; i -= 1) disc(context, points[i].x, points[i].y, Math.max(2, (8 - i * 0.42) * size), "#050d2c");
  for (let i = 14; i >= 0; i -= 1) disc(context, points[i].x - 1, points[i].y - 1, Math.max(1, (5 - i * 0.3) * size), "#0e3a66");
  for (let i = 1; i < 14; i += 3) if (Math.sin(time * 5 + i) > -0.2) { glow(context, points[i].x, points[i].y, 7, light, 0.5); px(context, light, points[i].x - 1, points[i].y - 1, 2, 2); }
  for (const side of [-1, 1]) px(context, light, points[0].x + side * 3 - 1, points[0].y - 1, 2, 2);
}

function drawRipple(context, ripple) {
  const p = ripple.age / 1.2, r = (ripple.big ? 8 : 5) + p * (ripple.big ? 18 : 12);
  waterRing(context, ripple.x, ripple.y + 4, r, 1 - p); waterRing(context, ripple.x, ripple.y + 4, r * 0.6, 0.8 - p);
}

/**
 * Água animada dos poços, estacas do meio, enguias nadando por baixo e ondas.
 * Vem logo depois da camada fixa, antes de bombas e personagens.
 */
export function drawPierWater(context, grid, columns, rows, time, stage) {
  const pool = wellGrid(grid, columns, rows), water = (x, y) => x >= 0 && y >= 0 && x < columns && y < rows && pool[y * columns + x] === VOID;
  drawWater(context, pool, columns, rows, time, { ramp: NIGHT_WATER, seed: 6, light: 0.36, scale: 1.2 });
  if (stage) {
    for (const eel of stage.eels) if (eel.alive && eel.state === "swim") drawUnderwaterEel(context, eel, time);
    for (const ripple of stage.ripples) drawRipple(context, ripple);
  }
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) if (water(x, y)) drawWaterEdges(context, x, y, time, water);
  // Estacas no meio dos poços, com a ondinha em volta da base.
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) {
    if (!isInnerPost(grid, columns, rows, x, y)) continue;
    innerPost().draw(context, x * T - 4, y * T - 34);
    waterRing(context, x * T + 20, y * T + 28, 17 + Math.sin(time * 2 + x) * 1.5, 0.8); waterRing(context, x * T + 20, y * T + 29, 21 + Math.sin(time * 2 + x + 1) * 1.5, 0.35);
  }
}

// ------------------------------------------------------------------ enguias fora d'água

/** Cabeça da enguia (48×48), de frente: focinho largo, barbatanas em leque e a coroa da rainha. */
const eelHead = (type, mode) => sculpt(`eel-head:${type}:${mode}`, 56, 52, (s) => {
  const { ramp, spot } = EEL_COLORS[type], queen = type === "queen", cx = 28, cy = 28, w = queen ? 15 : 13;
  for (const side of [-1, 1]) { s.poly([[cx + side * (w - 3), cy - 2], [cx + side * (w + 10), cy - 9], [cx + side * (w + 8), cy - 1], [cx + side * (w + 11), cy + 5], [cx + side * (w - 2), cy + 6]], spot, (x) => (side < 0 ? 0.8 : 0.55) - Math.abs(x - cx) / 90); s.line(cx + side * w, cy, cx + side * (w + 8), cy - 6, spot[1]).line(cx + side * w, cy + 3, cx + side * (w + 8), cy + 3, spot[1]); }
  s.poly([[cx - 4, cy - 9], [cx, cy - 20], [cx + 5, cy - 9]], spot, (x) => 0.85 - (x - cx + 4) / 22);
  s.ball(cx, cy, w, 11.5, ramp, { power: 2.4 });
  s.ball(cx, cy + 6, w * 0.72, 5.6, ramp, { out: null, shine: false, bias: 0.24 });
  for (const [a, b] of [[-w * 0.6, -6], [w * 0.55, -7], [0, -8]]) s.ball(cx + a, cy + b, 1.6, 1.4, spot, { out: ramp[1], shine: false });
  for (const side of [-1, 1]) {
    const ex = cx + side * 6.4;
    if (mode === "dizzy") { s.line(ex - 2, cy - 4, ex + 2, cy, INK).line(ex + 2, cy - 4, ex - 2, cy, INK); continue; }
    s.ball(ex, cy - 2, 4, 4.2, spot, { bias: 0.25, shine: false }); s.rect(ex + (side < 0 ? 0 : -1), cy - 4, 2, 5, INK).px(ex - 2, cy - 4, "#ffffff"); s.line(ex - side * 4, cy - 5, ex + side * 4, cy - 8, INK).line(ex - side * 4, cy - 6, ex + side * 4, cy - 9, ramp[0]);
  }
  if (mode === "open") { s.ball(cx, cy + 7, 7.4, 5.6, R.red, { bias: -0.35, shine: false }); for (const dx of [-5, -2, 2, 5]) s.poly([[cx + dx - 1.6, cy + 2.4], [cx + dx + 1.6, cy + 2.4], [cx + dx, cy + 6]], R.white, 0.95, { out: null }); s.ball(cx, cy + 10, 3.4, 1.8, R.pink, { out: null }); }
  else { s.path([[cx - 7, cy + 5], [cx - 3, cy + 7], [cx + 3, cy + 7], [cx + 7, cy + 5]], INK); for (const dx of [-4, 4]) s.px(cx + dx, cy + 7, "#ffffff").px(cx + dx, cy + 8, "#ffffff"); }
  if (queen) { s.poly([[cx - 11, cy - 9], [cx - 13, cy - 21], [cx - 6, cy - 14], [cx, cy - 24], [cx + 6, cy - 14], [cx + 13, cy - 21], [cx + 11, cy - 9]], R.gold, (x, y) => 0.95 - (x - cx + 13) / 56 - (y - cy + 24) / 60); s.ball(cx, cy - 13, 2.4, 2.6, R.pink); for (const side of [-1, 1]) s.ball(cx + side * 7, cy - 12, 1.6, 1.6, R.cyan); }
});

function drawEelHead(context, cx, baseY, eel, time, rise, { mouthOpen = false, dizzy: stunned = false } = {}) {
  const { ramp, spot } = EEL_COLORS[eel.type], flash = eel.hitFlash > 0 && Math.floor(eel.hitFlash * 20) % 2 === 0;
  const neck = Math.max(4, Math.round(rise)), top = baseY - neck - 14, sway = Math.sin(time * 6 + eel.wiggle) * 2.4, r = eel.type === "queen" ? 11 : 9;
  // Pescoço saindo da água, em curva.
  const count = Math.ceil((neck + 12) / 3), points = Array.from({ length: count + 1 }, (_, i) => { const p = i / count; return { x: cx + sway * p + Math.sin(p * 3 + time * 5) * 1.4, y: baseY - (neck + 10) * p }; });
  tube(context, points, () => r, ramp, { flash });
  if (!flash) for (let i = 1; i < points.length - 2; i += 2) disc(context, points[i].x + 1, points[i].y, 2, spot[3]);
  const image = eelHead(eel.type, stunned ? "dizzy" : mouthOpen ? "open" : "closed"), hx = Math.round(cx + sway);
  (flash ? solid(image) : image).draw(context, hx - 28, top - 23);
  return { x: hx, y: top + 6 };
}

/** Pedaço da rede: trouxa de malha com boias de cortiça. */
export function drawNetPiece(context, cx, cy, time, { glow: lit = true } = {}) {
  if (lit) glow(context, cx, cy, 26 + Math.sin(time * 4) * 3, "#ffe14d", 0.42);
  castShadow(context, cx, cy + 10, 15, 4, 0.4);
  sculpt("net-bundle", 40, 32, (s) => {
    s.ball(20, 16, 16, 12, ["#16244a", "#1e345e", "#2a4a78", "#3c6490", "#6490b0", "#a8c8d8"], { shine: false });
    for (let y = 4; y < 29; y += 1) for (let x = 3; x < 37; x += 1) if (((x - 20) / 16) ** 2 + ((y - 16) / 12) ** 2 < 0.98) { const a = (x + y + Math.round(Math.sin(y * 0.4) * 1.5)) % 6, b = (x - y + 60 + Math.round(Math.sin(x * 0.4) * 1.5)) % 6; if (!a || !b) s.px(x, y, !a && !b ? R.sand[5] : y < 14 ? R.sand[4] : R.sand[2]); }
    s.limb(27, 25, 1.4, 36, 28, 1.2, R.sand);
    for (const [x, y] of [[8, 11], [29, 9], [20, 24], [17, 5]]) s.ball(x, y, 4, 3.4, R.copper);
  }).draw(context, cx - 20, cy - 16);
  if (lit) sparks(context, cx, cy - 2, time * 0.5, { amount: 2, radius: 17, color: R.gold[4] });
}

/** Avisos no chão, raios, enguias de fora d'água e os pedaços da rede. */
export function drawPierEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  if (!stage) { drawHero(); drawFront(); return; }
  // Aviso: casas que vão levar choque piscam em amarelo.
  for (const tile of stage.danger) warnTile(context, tile, tile.warn, time, "255,204,61");
  // Casas eletrificadas.
  for (const zap of stage.zaps) {
    const fade = 1 - zap.age / zap.life;
    for (const tile of zap.tiles) {
      px(context, `rgba(159,252,255,${(0.2 + fade * 0.35).toFixed(2)})`, tile.x * T + 1, tile.y * T + 1, T - 2, T - 2);
      sparks(context, (tile.x + 0.5) * T, (tile.y + 0.5) * T, time + tile.x, { amount: 2, radius: 12, color: R.cyan[4] });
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
  // As enguias entram na fila de profundidade: quem está mais embaixo cobre quem está atrás.
  const eels = [...stage.eels].sort((a, b) => a.y - b.y);
  for (const eel of eels) if (eel.y <= heroY) drawSurfaceEel(context, stage, eel, time);
  drawHero(); drawFront();
  for (const eel of eels) if (eel.y > heroY) drawSurfaceEel(context, stage, eel, time);
  for (const eel of eels) if (eel.alive && eel.state === "zap") {
    const zap = stage.zaps.find((entry) => entry.eelId === eel.id);
    zap?.tiles.forEach((tile, index) => bolt(context, eel.x, eel.y - 20, (tile.x + 0.5) * T, (tile.y + 0.5) * T, eel.id * 10 + index, time));
  }
}

function drawSurfaceEel(context, stage, eel, time) {
    const colors = EEL_COLORS[eel.type];
    const rules = stage.rules[eel.type];
    if (!eel.alive) {
      // Desmaiada: boia de barriga para cima, com estrelinhas, e afunda.
      const p = eel.dying / 1.1;
      context.globalAlpha = Math.max(0, 1 - p);
      drawEelHead(context, eel.x, eel.y + 6 + p * 8, eel, time, 4, { dizzy: true });
      dizzy(context, eel.x, eel.y - 34, time);
      context.globalAlpha = 1;
      return;
    }
    if (eel.state === "swim") return;
    let rise = 0;
    if (eel.state === "rise") rise = Math.min(1, eel.stateTime / Math.min(rules.rise, 0.5)) * 14;
    else if (eel.state === "zap") rise = 18;
    else if (eel.state === "dive") rise = Math.max(0, 1 - eel.stateTime / rules.dive) * 16;
    // Corcovas do corpo atrás da cabeça.
    const back = ringPoint(eel.pond, eel.pos - eel.heading * 0.45);
    const hump = [-9, -5, 0, 5, 9].map((dx) => ({ x: back.x + dx, y: back.y + 5 - Math.cos(dx / 8) * 5 }));
    tube(context, hump, () => 6, colors.ramp); disc(context, back.x, back.y - 2, 2, colors.spot[3]);
    waterRing(context, back.x, back.y + 9, 15, 0.7);
    // Água borbulhando em volta.
    const ring = 14 + Math.sin(time * 9) * 2, zapping = eel.state === "zap", queen = eel.type === "queen";
    if (eel.state === "rise") glow(context, eel.x, eel.y - 14, 34, colors.light, 0.2 + Math.min(1, eel.stateTime / rules.rise) * 0.4);
    if (zapping) glow(context, eel.x, eel.y - 18, 44, colors.light, 0.55);
    const head = drawEelHead(context, eel.x, eel.y + 6, eel, time, rise, { mouthOpen: zapping });
    waterRing(context, eel.x, eel.y + 8, ring, 0.95, "#e8fcff"); waterRing(context, eel.x, eel.y + 9, ring + 5, 0.5);
    for (let i = 0; i < 5; i += 1) { const p = (time * 2.2 + i * 0.21) % 1, a = i * 1.26; px(context, "#e8fcff", eel.x + Math.cos(a) * (10 + p * 9), eel.y + 6 + Math.sin(a) * 4 - Math.sin(p * Math.PI) * 9, 2, 2); }
    if (eel.state === "rise") sparks(context, head.x, head.y - 4, time, { amount: queen ? 8 : 6, radius: 22, color: colors.spot[3] });
    if (zapping) sparks(context, head.x, head.y - 4, time, { amount: 5, radius: 20, color: "#ffffff" });
    // Vida da rainha.
    if (eel.maxHp > 1) {
      for (let i = 0; i < eel.maxHp; i += 1) {
        px(context, OUT, head.x - 11 + i * 11, head.y - 40, 10, 6);
        px(context, i < eel.hp ? "#ff4fa3" : "#2b2f3a", head.x - 10 + i * 11, head.y - 39, 8, 4); if (i < eel.hp) px(context, "#ffb0d8", head.x - 10 + i * 11, head.y - 39, 8, 1);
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

/** Rosto do pescador, para o retrato da caixa de diálogo. */
export const FISHER_FACE = faceOf("fisher");
const FISH_BUCKET = prop("fish-bucket", 26, 28, (s) => {
  for (const [x, ramp, tilt] of [[9, R.steel, -2], [15, R.copper, 1]]) { s.limb(x, 14, 3, x + tilt, 6, 2.4, ramp); s.poly([[x + tilt - 4, 1], [x + tilt + 4, 1], [x + tilt, 6]], ramp, 0.6); }
  s.drum(13, 9, 9, 17, R.steel, { topRamp: R.water, topLight: 0.45, bulge: 1 });
  s.rect(4, 19, 18, 1, R.steel[1]);
});

/**
 * Seu Tobias com os pés em (x, y), segurando a vara (linha caindo para o mar) e com o
 * balde de peixes ao lado. `attention` mostra o "!" de missão; `happy` mostra um coração.
 */
export function drawFisher(context, x, y, time, { talking = false, attention = false, happy = false } = {}) {
  castShadow(context, x - 26, y, 11, 3);
  FISH_BUCKET.draw(context, x - 26, y + 2);
  const { cx, top } = drawNpc(context, "fisher", x, y, time, { talking });
  // Vara na mão direita, subindo para a direita, com a linha e a boia no mar.
  const handX = cx + 12, handY = Math.round(y - 15), tipX = handX + 25, tipY = Math.round(handY - 30 + Math.sin(time * 1.3) * 1.5);
  const steps = 30;
  for (let i = -5; i <= steps; i += 1) {
    const p = i / steps, rx = Math.round(handX + (tipX - handX) * p), ry = Math.round(handY + (tipY - handY) * p - Math.sin(Math.max(0, p) * Math.PI) * 3);
    px(context, OUT, rx - 1, ry - 1, 3, 3);
    px(context, i < 3 ? "#5e2e28" : i % 7 === 0 ? "#ffd35a" : "#ad673a", rx, ry, i < 12 ? 2 : 1, i < 12 ? 2 : 1);
  }
  for (let i = 0; i < 10; i += 1) px(context, "rgba(232,241,255,.8)", tipX + 1 + i * 0.3, tipY + i, 1, 1);
  px(context, OUT, tipX + 2, tipY + 9, 5, 6); px(context, "#ffffff", tipX + 3, tipY + 13, 3, 1); px(context, "#e34c48", tipX + 3, tipY + 10, 3, 3); px(context, "#ff8264", tipX + 3, tipY + 10, 1, 2);
  if (attention) questMark(context, x, top - 10, time);
  else if (happy) drawHeart(context, x, top - 6 - Math.round(Math.abs(Math.sin(time * 2)) * 2));
}
