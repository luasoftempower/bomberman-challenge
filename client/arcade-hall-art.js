// Fliperama Volt, por dentro: esculpido com o mesmo pincel da cidade e dos personagens (sculpt.js),
// 1 px = 1 unidade, luz de cima à esquerda, visão 3/4. A sala mede 16×10 tiles de 32 unidades.
// Fileira de máquinas no fundo (com o VOLT BLASTER no meio), a máquina de garra,
// o pinball, a máquina de fichas, o Pipo e um garoto jogando.
import { DARKBRICK, boltMark, eachDot } from "./build-art.js";
import { rect, tone } from "./land-art.js";
import { drawNpc, faceOf, questMark } from "./people.js";
import { INK, R, Sculpt, hash, noise, sculpt } from "./sculpt.js";

export const HALL_WIDTH = 512;
export const HALL_HEIGHT = 320;
export const HALL_FLOOR_TOP = 112;
const OUT = INK;
const FONT = "Silkscreen, monospace";

/** Lugares da sala (pés / pontos de interação). */
export const HALL_DOOR = Object.freeze({ x: 256, y: 308 });
export const HALL_SPAWN = Object.freeze({ x: 256, y: 270 });
export const HALL_KID = Object.freeze({ x: 318, y: 204 });
export const HALL_PLAYER_KID = Object.freeze({ x: 102, y: 174 });
export const HALL_BLASTER = Object.freeze({ x: 228, w: 60, baseY: 166, height: 120 });
export const HALL_BLASTER_SPOT = Object.freeze({ x: HALL_BLASTER.x + HALL_BLASTER.w / 2, y: HALL_BLASTER.baseY + 20 });
export const HALL_TOKENS = Object.freeze({ x: 30, w: 44, baseY: 296 });
export const HALL_TOKENS_SPOT = Object.freeze({ x: HALL_TOKENS.x + HALL_TOKENS.w + 22, y: HALL_TOKENS.baseY - 14 });

// Cores das telas e dos letreiros animados: sombra, base, luz e brilho.
const lit = (ramp) => [ramp[0], ramp[1], ramp[2], ramp[4], ramp[5]];
const P = { cyan: lit(R.cyan), magenta: lit(R.pink), yellow: lit(R.gold), lime: lit(R.moss), orange: lit(R.copper), red: lit(R.red), white: lit(R.white), wood: lit(R.wood), metal: lit(R.steel) };

// ------------------------------------------------------------------ parede e chão

function drawWall(s) {
  const W = HALL_WIDTH, F = HALL_FLOOR_TOP;
  // Tijolo roxo pintado, gasto, com lambris de madeira embaixo.
  for (let y = 0; y < F; y += 1) for (let x = 0; x < W; x += 1) {
    const row = Math.floor(y / 8), u = (x + (row % 2) * 9) % 18, v = y % 8, id = hash(Math.floor((x + (row % 2) * 9) / 18), row, 5);
    s.px(x, y, u < 1 || v < 1 ? DARKBRICK[0] : tone(DARKBRICK, 0.42 + (id - 0.5) * 0.2 + (v < 2 || u < 2 ? 0.12 : v > 6 ? -0.12 : 0) + (noise(x / 14, y / 10, 3) - 0.5) * 0.18 - (y < 8 ? 0.2 : 0)));
  }
  s.slab(-4, 84, W + 8, 27, R.darkwood, { r: 0, light: 0.46 }); for (let x = 20; x < W; x += 24) s.slab(x, 89, 20, 9, R.darkwood, { r: 1, light: 0.34 }); s.slab(-4, 82, W + 8, 5, R.wood, { r: 1, light: 0.7 }); s.slab(-4, 98, W + 8, 7, R.iron, { r: 0, light: 0.4 }); s.rect(0, F - 2, W, 2, INK);
  // Pôsteres de jogos.
  const poster = (x, ramp, draw) => { s.rect(x + 3, 52, 34, 3, "rgba(12,4,40,.5)"); s.slab(x, 6, 34, 46, R.gold, { r: 2, light: 0.62 }); s.shape(x + 3, 9, x + 31, 41, () => true, (a, b) => 0.2 + (b - 9) / 50, ramp, { grain: 0.1 }); s.slab(x + 3, 41, 28, 8, R.iron, { r: 0, light: 0.2 }); for (let i = 0; i < 4; i += 1) s.rect(x + 6 + i * 6, 44, 4, 2, ramp[4]); draw(x + 17, 25); };
  poster(182, R.purple, (x, y) => { for (let i = 0; i < 12; i += 1) s.px(x - 12 + hash(i, 1) * 24, 11 + hash(1, i) * 26, "#ffffff"); s.poly([[x, y - 12], [x + 5, y + 4], [x, y + 8], [x - 5, y + 4]], R.white, (a) => (a < x ? 0.9 : 0.5)); s.poly([[x - 4, y], [x - 11, y + 8], [x - 3, y + 6]], R.red, 0.7); s.poly([[x + 4, y], [x + 11, y + 8], [x + 3, y + 6]], R.red, 0.4); s.ball(x, y - 2, 2, 3, R.cyan); });
  poster(309, R.copper, (x, y) => { s.ball(x, y + 2, 9, 9, R.iron); s.limb(x + 4, y - 7, 1.6, x + 8, y - 11, 1.2, R.sand); s.ball(x + 9, y - 12, 3, 3, R.gold); });
}

function drawCarpet(s) {
  const F = HALL_FLOOR_TOP, NAVY = ["#0c0a30", "#141242", "#1c1a56", "#28276c", "#3c3c8c", "#6668b8"];
  // Carpete de fliperama: azul-noite felpudo com confete de neon.
  for (let y = F; y < HALL_HEIGHT; y += 1) for (let x = 0; x < HALL_WIDTH; x += 1) {
    if (x < 14 || x >= HALL_WIDTH - 14) { const d = x < 14 ? 13 - x : x - HALL_WIDTH + 14; s.px(x, y, d < 1 ? INK : tone(R.darkwood, 0.42 - d * 0.02 + (y % 34 < 1 ? -0.2 : 0))); continue; }
    s.px(x, y, tone(NAVY, 0.44 + ((x + y) % 2 ? 0.05 : -0.05) + (noise(x / 18, y / 12, 3) - 0.5) * 0.24 + (hash(x, y) > 0.94 ? 0.14 : 0) - (y < F + 14 ? 0.32 - (y - F) * 0.022 : 0)));
  }
  for (let y = F + 14, r = 0; y < HALL_HEIGHT - 6; y += 23, r += 1) for (let x = 28 + (r % 2) * 14; x < HALL_WIDTH - 26; x += 29) {
    const k = Math.floor(hash(x, y) * 6), a = x + hash(y, x) * 9 - 4, b = y + hash(x + 3, y) * 9 - 4, ramp = [R.pink, R.cyan, R.gold, R.moss, R.purple, R.copper][k];
    if (k === 0) s.path([[a - 6, b], [a - 3, b - 4], [a, b], [a + 3, b - 4], [a + 6, b]], ramp[3]).path([[a - 6, b + 1], [a - 3, b - 3], [a, b + 1], [a + 3, b - 3], [a + 6, b + 1]], ramp[2]);
    else if (k === 1) s.poly([[a, b - 5], [a + 5, b + 4], [a - 5, b + 4]], ramp, 0.5, { out: null }).poly([[a, b - 1], [a + 2, b + 2], [a - 2, b + 2]], NAVY, 0.4, { out: null });
    else if (k === 2) boltMark(s, a, b, 0.9, ramp, { out: null }); else if (k === 3) { s.ball(a, b, 4, 4, ramp, { out: null, shine: false }); s.ball(a, b, 2, 2, NAVY, { out: null, shine: false }); } else if (k === 4) { s.rect(a - 4, b, 9, 2, ramp[3]).rect(a - 1, b - 4, 2, 9, ramp[3]); } else for (let i = 0; i < 5; i += 1) s.px(a + hash(i, x) * 12 - 6, b + hash(x, i) * 10 - 5, ramp[4]);
  }
  // Passarela até a porta.
  s.slab(222, 210, 68, 116, R.red, { r: 4, light: 0.42 }); for (let y = 212; y < 320; y += 1) for (let x = 224; x < 288; x += 1) { const d = Math.min(x - 223, 288 - x); if (d === 4 || d === 5) s.px(x, y, R.gold[d === 4 ? 4 : 2]); else if ((x + y) % 2) s.tint(x, y, 1, 1, "rgba(30,4,40,.12)"); }
  for (const y of [240, 278]) boltMark(s, 256, y, 2, R.gold, { out: null });
}

// ------------------------------------------------------------------ máquinas

const strip = (s, x, y, w, h = 8) => { for (let j = 0; j < h; j += 1) for (let i = j; i < w - j; i += 1) s.px(x + i, y + j, `rgba(8,2,30,${0.56 - j * 0.05})`); };

/**
 * Gabinete de fliperama visto de frente (com a lateral direita aparecendo, visão 3/4).
 * Devolve o retângulo da tela, onde o jogo "roda" a cada quadro.
 */
function drawCabinet(s, { x, w, baseY, height = 100, body, trim, big = false }) {
  const top = baseY - height, side = big ? 8 : 6, screenTop = top + (big ? 26 : 21), screenH = big ? 44 : 36, panelY = screenTop + screenH + 2;
  strip(s, x - 3, baseY - 1, w + side + 10);
  // Lateral com a silhueta clássica (recuada na tela) e a faixa da arte.
  s.poly([[x + w - 1, top + 2], [x + w + side, top + 7], [x + w + side, screenTop], [x + w + side - 3, panelY - 4], [x + w + side + 2, panelY + 8], [x + w + side, baseY - 4], [x + w - 1, baseY]], body, 0.26); s.limb(x + w + side / 2, top + 14, 1.2, x + w + side / 2, baseY - 14, 1.2, trim);
  s.slab(x - 1, top, w + 2, height, body, { r: 4, light: 0.56 }); s.slab(x + 1, top + 1, w - 2, 3, trim, { r: 1, light: 0.8, out: null });
  // Letreiro iluminado.
  s.slab(x + 2, top + 2, w - 4, big ? 20 : 16, R.iron, { r: 3, light: 0.4 }); s.shape(x + 4, top + 4, x + w - 4, top + (big ? 20 : 16), () => true, (a, b) => 0.84 - (b - top) / 60 + (Math.abs(a - x - w / 2) < w * 0.3 ? 0.06 : 0), trim, { out: null });
  // Moldura da tela.
  s.slab(x + 2, screenTop - 2, w - 4, screenH + 3, R.iron, { r: 5, light: 0.42 }); s.slab(x + 5, screenTop + 1, w - 10, screenH - 3, R.iron, { r: 4, light: 0.1, edge: 0 });
  const screen = { x: x + 7, y: screenTop + 3, w: w - 14, h: screenH - 6 };
  // Painel de controle saliente, com joystick e botões.
  s.slab(x - 4, panelY, w + 8, 11, body, { r: 3, light: 0.82 }); s.rect(x - 2, panelY + 8, w + 4, 1, trim[3]); s.limb(x + 11, panelY - 5, 1.4, x + 11, panelY + 3, 1.4, R.steel); s.ball(x + 11, panelY - 7, 3.6, 3.6, R.red);
  (big ? [R.gold, R.cyan, R.pink] : [R.gold, R.cyan]).forEach((ramp, i) => s.ball(x + w - 9 - i * 8, panelY + 4, 3, 2.4, ramp));
  // Arte da frente, portinha das fichas e rodapé.
  const doorY = panelY + 15, dh = Math.min(20, baseY - doorY - 8); if (dh > 8) { s.slab(x + w / 2 - 11, doorY, 22, dh, R.iron, { r: 2, light: 0.46 }); for (const k of [-5, 4]) { s.rect(x + w / 2 + k, doorY + 4, 3, 6, R.copper[4]).rect(x + w / 2 + k + 1, doorY + 5, 1, 4, INK); } }
  for (const k of [6, w - 6]) boltMark(s, x + k, doorY + 8, 0.9, trim, { out: null }); s.slab(x - 1, baseY - 6, w + 2, 6, R.iron, { r: 1, light: 0.4 });
  return { screen, marquee: { x: x + 4, y: top + 4, w: w - 8, h: big ? 16 : 12 } };
}

const CABINETS = [
  { id: "astro", x: 30, w: 44, baseY: 160, body: R.blue, trim: R.cyan, game: "astro" },
  { id: "turbo", x: 82, w: 44, baseY: 160, body: R.red, trim: R.gold, game: "turbo" },
  { id: "blaster", x: HALL_BLASTER.x, w: HALL_BLASTER.w, baseY: HALL_BLASTER.baseY, height: HALL_BLASTER.height, body: R.iron, trim: R.gold, game: "blaster", big: true },
  { id: "kraken", x: 350, w: 44, baseY: 160, body: R.teal, trim: R.moss, game: "kraken" },
  { id: "galaxy", x: 404, w: 44, baseY: 160, body: R.purple, trim: R.pink, game: "galaxy" },
];

const plush = (kind) => sculpt(`plush:${kind}`, 18, 18, (s) => {
  const ramp = [R.pink, R.cyan, R.gold, R.moss, R.copper, R.red][kind]; for (const dx of [-4, 4]) s.ball(9 + dx, 4, kind % 2 ? 2 : 3, kind % 2 ? 4 : 3, ramp); s.ball(9, 9.5, 7, 6.8, ramp); s.rect(6, 8, 2, 3, INK).rect(11, 8, 2, 3, INK).px(6, 8, "#ffffff").px(11, 8, "#ffffff").px(9, 12, INK); s.px(5, 12, R.pink[4]).px(13, 12, R.pink[4]);
});
function drawClaw(s) {
  // Máquina de garra: caixa de vidro cheia de pelúcias (a garra se mexe a cada quadro).
  const x = 140, w = 60, baseY = 164, top = baseY - 104; strip(s, x - 3, baseY - 1, w + 16);
  s.poly([[x + w, top + 3], [x + w + 7, top + 8], [x + w + 7, baseY - 4], [x + w, baseY]], R.copper, 0.22); s.slab(x - 1, top, w + 2, 104, R.copper, { r: 4, light: 0.6 }); s.slab(x + 2, top + 2, w - 4, 15, R.gold, { r: 3, light: 0.78 });
  s.slab(x + 3, top + 18, w - 6, 57, R.iron, { r: 3, light: 0.34 }); s.shape(x + 5, top + 20, x + w - 5, top + 73, () => true, (a, b) => 0.18 + (b - top) / 260 + (Math.abs(a - x - 22 + (b - top) * 0.5) < 3 ? 0.16 : 0), R.blue, { out: null });
  for (const [i, dx, dy] of [[4, 14, 52], [5, 32, 51], [1, 24, 53], [0, 5, 58], [2, 17, 59], [3, 28, 58], [0, 39, 58]]) s.put(plush(i), x + dx, top + dy - 2); s.shape(x + 7, top + 22, x + 10, top + 68, () => true, () => 0.5, ["rgba(230,250,255,.5)"], { out: null });
  s.slab(x - 3, top + 75, w + 6, 11, R.copper, { r: 3, light: 0.84 }); s.limb(x + 13, top + 71, 1.4, x + 13, top + 78, 1.4, R.steel); s.ball(x + 13, top + 69, 3.6, 3.6, R.red); s.ball(x + 30, top + 79, 3, 2.4, R.moss); s.slab(x + w - 25, top + 88, 20, 12, R.iron, { r: 2, light: 0.1 }); for (let i = 0; i < 3; i += 1) s.ball(x + 9 + i * 8, top + 94, 2.4, 2.4, [R.gold, R.pink, R.cyan][i]); s.slab(x - 1, baseY - 5, w + 2, 5, R.iron, { r: 1, light: 0.4 });
}

function drawPinball(s) {
  // Pinball (o "fliperama" de verdade): mesa vista de cima, com o encosto iluminado no fundo.
  const x = 392, y = 222, w = 92, h = 52; strip(s, x + 2, y + h + 13, w + 2, 7);
  for (const lx of [x + 7, x + w - 6]) s.limb(lx, y + h - 4, 2.4, lx, y + h + 14, 2.2, R.steel);
  s.slab(x + 16, y - 2, w - 14, h + 9, R.purple, { r: 5, light: 0.4 }); s.slab(x + 16, y - 4, w - 14, h + 3, R.purple, { r: 5, light: 0.66 });
  s.shape(x + 21, y + 1, x + w - 3, y + h - 6, () => true, (a, b) => 0.2 + noise(a / 14, b / 10, 4) * 0.24 + (Math.abs(a - b * 0.8 - 252) < 2 ? 0.2 : 0), R.blue);
  for (let i = 0; i < 8; i += 1) s.ball(x + 28 + i * 7, y + 5, 1.4, 1.4, i % 2 ? R.gold : R.pink, { out: null });
  for (const [bx, by, ramp] of [[x + 44, y + 15, R.gold], [x + 58, y + 26, R.cyan], [x + 44, y + 35, R.moss]]) { s.ball(bx, by, 6, 5.4, ramp); s.ball(bx, by, 2.6, 2.4, R.white, { out: null }); }
  s.path([[x + 27, y + 10], [x + 26, y + 24], [x + 28, y + 40]], R.steel[4]).path([[x + 68, y + 8], [x + 80, y + 9], [x + 84, y + 14]], R.steel[4]); s.limb(x + w - 12, y + 12, 1.8, x + w - 20, y + 19, 1.8, R.white); s.limb(x + w - 12, y + h - 14, 1.8, x + w - 20, y + h - 21, 1.8, R.white);
  // Encosto em pé.
  s.slab(x - 6, y - 34, 25, h + 34, R.purple, { r: 4, light: 0.54 }); s.slab(x - 3, y - 29, 19, 37, R.gold, { r: 3, light: 0.68 }); s.slab(x - 1, y - 26, 15, 31, R.iron, { r: 2, light: 0.1, edge: 0 }); boltMark(s, x + 6.5, y + 22, 1.6); for (const b of [y + 11, y + h - 13]) s.ball(x + w + 2, b, 2, 2.6, R.gold);
}

function drawTokenMachine(s) {
  const { x, w, baseY } = HALL_TOKENS, top = baseY - 74; strip(s, x - 3, baseY - 1, w + 14);
  s.poly([[x + w, top + 3], [x + w + 7, top + 8], [x + w + 7, baseY - 4], [x + w, baseY]], R.teal, 0.2); s.slab(x - 1, top, w + 2, 74, R.teal, { r: 5, light: 0.6 }); s.slab(x + 2, top + 2, w - 4, 18, R.gold, { r: 3, light: 0.68 }); s.slab(x + 5, top + 5, w - 10, 12, R.pink, { r: 2, light: 0.1, edge: 0 });
  s.slab(x + 6, top + 22, w - 12, 13, R.iron, { r: 2, light: 0.5 }); s.slab(x + 8, top + 24, w - 16, 9, R.moss, { r: 1, light: 0.02, edge: 0 });
  s.slab(x + 7, top + 38, 13, 15, R.steel, { r: 2, light: 0.7 }); s.rect(x + 12, top + 41, 3, 9, INK); s.ball(x + w - 13, top + 46, 6, 6, R.iron); s.ball(x + w - 13.5, top + 46, 4.4, 4.4, R.moss);
  s.slab(x + 4, top + 56, w - 8, 13, R.steel, { r: 3, light: 0.68 }); s.slab(x + 7, top + 59, w - 14, 8, R.iron, { r: 1, light: 0.06 }); s.slab(x - 1, baseY - 5, w + 2, 5, R.iron, { r: 1, light: 0.4 });
}
function drawStool(s, x, y) { strip(s, x - 11, y, 24, 5); s.drum(x, y - 3, 8, 4, R.steel, { ry: 2 }); s.limb(x, y - 14, 1.8, x, y - 2, 1.8, R.steel); s.drum(x, y - 19, 9, 6, R.red, { ry: 3 }); }
function drawPlant(s) { strip(s, 466, 301, 32, 5); s.drum(483, 283, 13, 18, R.purple, { ry: 4 }); s.slab(469, 280, 28, 7, R.purple, { r: 3, light: 0.72 }); for (const [dx, dy, w] of [[-15, 262, 5], [-8, 248, 6], [2, 242, 6], [12, 252, 6], [16, 266, 4]]) { s.poly([[481, 282], [483 + dx - w, dy + 10], [483 + dx, dy], [483 + dx + w, dy + 11], [486, 282]], R.leaf, (x, y) => 0.82 - (x - 483 - dx + w) / 30 - (y - dy) / 140); s.line(483, 280, 483 + dx, dy + 3, R.leaf[4]); } }
function drawBench(s) {
  // Sofá baixo na lateral, onde a criançada espera a vez.
  strip(s, 22, 214, 88); for (const x of [28, 98]) s.limb(x, 208, 2, x, 215, 2, R.wood); s.slab(23, 182, 80, 20, R.pink, { r: 7, light: 0.56 }); for (const x of [44, 63, 82]) { s.line(x, 185, x, 199, R.pink[1]); s.ball(x, 191, 1.6, 1.6, R.gold, { out: null }); }
  for (const x of [26, 63]) s.slab(x, 197, 37, 13, R.pink, { r: 5, light: 0.74 }); for (const x of [18, 98]) s.slab(x, 190, 11, 22, R.pink, { r: 5, light: 0.62 });
}

function furnitureCanvas(draw) { const s = new Sculpt(HALL_WIDTH, HALL_HEIGHT), result = draw(s); return { canvas: s.canvas(), result }; }

let roomCache = null;

/** Fundo (parede e carpete) e móveis da sala, desenhados uma vez só. */
export function hallRoomArt() {
  if (roomCache) return roomCache;
  const { canvas: background } = furnitureCanvas((s) => { drawWall(s); drawCarpet(s); });
  const furniture = [];
  const screens = {};
  for (const cab of CABINETS) {
    const { canvas, result } = furnitureCanvas((c) => drawCabinet(c, cab));
    screens[cab.id] = { ...result, game: cab.game };
    const width = cab.w + (cab.big ? 8 : 6);
    furniture.push({ id: cab.id, baseY: cab.baseY, canvas, blocker: { x: cab.x - 2, y: cab.baseY - 22, w: width + 4, h: 22 } });
  }
  furniture.push(
    { id: "claw", baseY: 164, canvas: furnitureCanvas(drawClaw).canvas, blocker: { x: 138, y: 142, w: 70, h: 22 } },
    { id: "pinball", baseY: 290, canvas: furnitureCanvas(drawPinball).canvas, blocker: { x: 386, y: 216, w: 104, h: 76 } },
    { id: "tokens", baseY: HALL_TOKENS.baseY, canvas: furnitureCanvas(drawTokenMachine).canvas, blocker: { x: HALL_TOKENS.x - 2, y: HALL_TOKENS.baseY - 26, w: HALL_TOKENS.w + 10, h: 26 } },
    { id: "stool", baseY: 178, canvas: furnitureCanvas((c) => drawStool(c, HALL_PLAYER_KID.x + 2, 178)).canvas, blocker: { x: HALL_PLAYER_KID.x - 12, y: 166, w: 26, h: 14 } },
    { id: "bench", baseY: 214, canvas: furnitureCanvas(drawBench).canvas, blocker: { x: 24, y: 196, w: 80, h: 20 } },
    { id: "plant", baseY: 302, canvas: furnitureCanvas(drawPlant).canvas, blocker: { x: 466, y: 286, w: 30, h: 18 } },
  );
  roomCache = { background, furniture, screens };
  return roomCache;
}

// ------------------------------------------------------------------ telas e luzes (a cada quadro)

/** Letras de pixel (3×5) centradas em x. */
const dots = (c, label, x, y, color) => { c.fillStyle = color; eachDot(label, x, y, 1, (a, b) => c.fillRect(a, b, 1, 1)); };

const MARQUEE_TEXT = { astro: "ASTRO", turbo: "TURBO", blaster: "VOLT BLASTER", kraken: "KRAKEN", galaxy: "GALAXY" };

function drawScreenGame(c, game, s, time) {
  rect(c, "#05030f", s.x, s.y, s.w, s.h);
  const t = time;
  if (game === "astro") {
    // Naves descendo e a navinha atirando.
    for (let i = 0; i < 8; i += 1) rect(c, "#6c64a8", s.x + hash(i, 1) * s.w, s.y + ((hash(i, 2) * s.h + t * 20) % s.h), 1, 1);
    const sway = Math.round(Math.sin(t * 1.5) * 4);
    for (let row = 0; row < 2; row += 1) for (let col = 0; col < 4; col += 1) {
      rect(c, row ? P.lime[2] : P.magenta[3], s.x + 4 + col * 7 + sway, s.y + 4 + row * 6, 4, 3);
    }
    const shipX = s.x + s.w / 2 + Math.round(Math.sin(t * 2.2) * 10);
    rect(c, P.cyan[3], shipX - 3, s.y + s.h - 5, 7, 3);
    rect(c, P.cyan[3], shipX - 1, s.y + s.h - 7, 3, 2);
    rect(c, P.yellow[3], shipX, s.y + s.h - 8 - ((t * 60) % (s.h - 8)), 1, 3);
    return;
  }
  if (game === "turbo") {
    // Pista de corrida em perspectiva.
    rect(c, "#123a24", s.x, s.y + 8, s.w, s.h - 8);
    rect(c, "#1a4a8a", s.x, s.y, s.w, 8);
    for (let i = 0; i < s.h - 8; i += 2) {
      const half = 3 + i * 0.6;
      rect(c, "#3b4566", s.x + s.w / 2 - half, s.y + 8 + i, half * 2, 2);
      if (Math.floor(i / 4 + t * 10) % 2) rect(c, P.white[3], s.x + s.w / 2 - 0.5, s.y + 8 + i, 1, 2);
      rect(c, Math.floor(i / 3 + t * 12) % 2 ? P.red[2] : P.white[4], s.x + s.w / 2 - half - 1, s.y + 8 + i, 1, 2);
    }
    rect(c, P.red[3], s.x + s.w / 2 - 4 + Math.round(Math.sin(t * 3) * 5), s.y + s.h - 6, 8, 4);
    return;
  }
  if (game === "kraken") {
    // Mar com tentáculos subindo.
    rect(c, "#0d3a78", s.x, s.y, s.w, s.h);
    for (let i = 0; i < 3; i += 1) {
      const tx = s.x + 6 + i * 10, rise = Math.round((Math.sin(t * 2 + i * 2) + 1) * 6);
      rect(c, P.magenta[2], tx, s.y + s.h - 6 - rise, 3, rise + 6);
      rect(c, P.magenta[4], tx, s.y + s.h - 6 - rise, 3, 1);
    }
    rect(c, P.wood[3], s.x + s.w / 2 - 5, s.y + 6 + Math.round(Math.sin(t * 2) * 1), 10, 3);
    return;
  }
  if (game === "galaxy") {
    // Espiral de pontinhos girando.
    for (let i = 0; i < 18; i += 1) {
      const angle = t * 1.6 + i * 0.7, radius = i * 0.75;
      rect(c, i % 3 ? P.magenta[3] : P.yellow[3], s.x + s.w / 2 + Math.cos(angle) * radius, s.y + s.h / 2 + Math.sin(angle) * radius * 0.8, 2, 2);
    }
    return;
  }
  // VOLT BLASTER: modo de demonstração (logo, glitches marchando e "INSIRA FICHA").
  const cycle = t % 6;
  if (cycle < 3) {
    for (let y = s.y + s.h - 10; y < s.y + s.h; y += 3) rect(c, "rgba(255,79,163,.55)", s.x, y, s.w, 1);
    c.save();
    c.font = `700 8px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = P.cyan[3];
    c.fillText("VOLT", s.x + s.w / 2, s.y + 8);
    c.fillStyle = P.magenta[3];
    c.fillText("BLASTER", s.x + s.w / 2, s.y + 17);
    if (Math.floor(t * 2) % 2) { c.font = `700 5px ${FONT}`; c.fillStyle = P.yellow[3]; c.fillText("INSERT COIN", s.x + s.w / 2, s.y + s.h - 6); }
    c.restore();
    return;
  }
  // Glitches correndo pelo labirintinho.
  for (let gx = s.x + 3; gx < s.x + s.w - 3; gx += 8) for (let gy = s.y + 4; gy < s.y + s.h - 2; gy += 8) rect(c, "#0d7f9c", gx, gy, 3, 3);
  const colors = [P.magenta[3], P.yellow[3], "#c38bff"];
  for (let i = 0; i < 3; i += 1) {
    const gx = s.x + ((t * 18 + i * 14) % s.w), gy = s.y + 8 + i * 8;
    rect(c, colors[i], gx - 2, gy - 2, 5, 4);
  }
  rect(c, P.white[4], s.x + s.w - 10 - ((t * 10) % 20), s.y + s.h - 8, 3, 4);
}

function glow(c, x, y, r, color, alpha) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color.replace("ALPHA", alpha));
  gradient.addColorStop(1, color.replace("ALPHA", 0));
  c.fillStyle = gradient;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Neon da parede, piso iluminado pelas telas e placa do recorde (atrás dos móveis). */
export function drawHallWallEffects(c, time, { record = "", recordHolder = "" } = {}) {
  const flick = hash(Math.floor(time * 9), 3) > 0.94;
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const cab of CABINETS) glow(c, cab.x + cab.w / 2, cab.baseY + 10, cab.big ? 60 : 44, cab.big ? "rgba(255,225,77,ALPHA)" : "rgba(79,243,255,ALPHA)", cab.big ? 0.16 : 0.08);
  glow(c, 440, 250, 70, "rgba(255,79,163,ALPHA)", 0.1);
  glow(c, 52, 250, 50, "rgba(95,224,124,ALPHA)", 0.08);
  c.restore();
  // Letreiro principal "FLIPERAMA VOLT" (pisca de leve, como neon de verdade).
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 15px ${FONT}`;
  const neon = (label, x, y, color, glowColor) => {
    c.shadowColor = glowColor;
    c.shadowBlur = 8;
    c.fillStyle = color;
    c.fillText(label, x, y);
    c.shadowBlur = 0;
  };
  if (!flick) neon("FLIPERAMA", 100, 30, "#ffd2f0", "#ff4fa3");
  neon("VOLT", 90, 50, "#e2ffff", "#25c4ea");
  rect(c, P.yellow[3], 120, 42, 3, 7);
  rect(c, P.yellow[3], 117, 48, 7, 2);
  rect(c, P.yellow[3], 118, 50, 3, 6);
  // Placa do recorde em cima do VOLT BLASTER.
  const bx = HALL_BLASTER.x - 8, by = 10, bw = HALL_BLASTER.w + 22;
  sculpt("hall-record", bw + 6, 38, (s) => { s.slab(0, 0, bw + 6, 37, R.gold, { r: 5, light: 0.68 }); s.slab(4, 4, bw - 2, 29, R.iron, { r: 3, light: 0.08, edge: 0 }); for (let k = 8; k < bw; k += 9) for (const b of [2.4, 34]) s.ball(k, b, 1.4, 1.4, R.cream, { out: null }); }).draw(c, bx - 3, by - 4);
  c.font = `700 6px ${FONT}`;
  c.fillStyle = Math.floor(time * 2) % 2 ? P.yellow[3] : P.orange[3];
  c.fillText("HI-SCORE", bx + bw / 2, by + 9);
  c.font = `700 8px ${FONT}`;
  c.fillStyle = "#e2ffff";
  c.fillText(`${recordHolder} ${record}`, bx + bw / 2, by + 21);
  // Neon "INSERT COIN" do lado direito.
  c.font = `700 11px ${FONT}`;
  if (Math.floor(time * 1.5) % 2) neon("INSERT COIN", 424, 22, "#fff5c4", "#f0c238");
  c.font = `700 8px ${FONT}`;
  neon("HIGH SCORE ZONE", 424, 42, "#ffd2f0", "#d548b2");
  c.restore();
  // LED do rodapé correndo.
  for (let x = 0; x < HALL_WIDTH; x += 12) {
    const on = Math.floor(x / 12 + time * 8) % 4 === 0;
    rect(c, on ? P.magenta[4] : P.magenta[1], x, 100, 6, 2);
  }
}

/** Telas e letreiros das máquinas (desenhados por cima do móvel de cada uma). */
export function drawHallFurnitureEffects(c, id, time, { tokens = 0 } = {}) {
  const room = hallRoomArt();
  const cab = room.screens[id];
  if (cab) {
    drawScreenGame(c, cab.game, cab.screen, time + id.length);
    // Brilho do vidro e linhas de varredura.
    for (let y = cab.screen.y; y < cab.screen.y + cab.screen.h; y += 2) rect(c, "rgba(5,3,15,.35)", cab.screen.x, y, cab.screen.w, 1);
    rect(c, "rgba(255,255,255,.12)", cab.screen.x + 1, cab.screen.y + 1, 4, cab.screen.h - 4);
    const m = cab.marquee;
    dots(c, MARQUEE_TEXT[id], m.x + m.w / 2, m.y + m.h / 2 - 2, id === "blaster" && Math.floor(time * 3) % 2 ? R.red[1] : OUT);
    if (id === "blaster") {
      // Lampadinhas correndo em volta do letreiro da máquina do recorde.
      const lights = 14;
      for (let i = 0; i < lights; i += 1) {
        const on = (i + Math.floor(time * 10)) % 3 === 0;
        const lx = m.x + (i / (lights - 1)) * (m.w - 2);
        rect(c, on ? P.yellow[4] : P.orange[1], lx, m.y - 2, 2, 2);
        rect(c, on ? P.yellow[4] : P.orange[1], lx, m.y + m.h, 2, 2);
      }
    }
    return;
  }
  if (id === "claw") {
    // A garra passeia de um lado para o outro e desce de vez em quando.
    const x = 140, top = 60;
    const cx = x + 14 + Math.round((Math.sin(time * 0.9) + 1) * 15);
    const drop = Math.max(0, Math.sin(time * 0.45)) ** 6 * 26;
    rect(c, P.metal[3], x + 6, top + 20, 48, 2);
    rect(c, P.metal[4], cx, top + 22, 1, 6 + drop);
    rect(c, P.metal[4], cx - 3, top + 28 + drop, 7, 2);
    rect(c, P.metal[4], cx - 4, top + 30 + drop, 2, 4);
    rect(c, P.metal[4], cx + 3, top + 30 + drop, 2, 4);
    dots(c, "PREMIOS", x + 30, top + 8, Math.floor(time * 2) % 2 ? OUT : R.red[1]);
    return;
  }
  if (id === "pinball") {
    // Bolinha quicando entre os bumpers e luzes do encosto.
    const x = 392, y = 222;
    const bx = x + 30 + Math.abs(((time * 46) % 104) - 52), by = y + 8 + Math.abs(((time * 31) % 64) - 32);
    rect(c, P.white[4], Math.min(x + 82, bx), Math.min(y + 36, by), 3, 3);
    for (let i = 0; i < 4; i += 1) rect(c, (i + Math.floor(time * 6)) % 4 === 0 ? P.yellow[4] : P.magenta[1], x + 1 + (i % 2) * 7, y - 20 + Math.floor(i / 2) * 12, 5, 8);
    return;
  }
  if (id === "tokens") {
    const { x, w, baseY } = HALL_TOKENS;
    const top = baseY - 74;
    dots(c, "FICHAS", x + w / 2, top + 9, Math.floor(time * 2) % 2 ? "#ff9ae0" : "#ffe4f6");
    dots(c, "10", x + w / 2 - 4, top + 26, R.moss[4]); rect(c, R.gold[3], x + w / 2 + 6, top + 26, 4, 5); rect(c, R.gold[5], x + w / 2 + 6, top + 26, 2, 2);
    // Fichas na bandeja (uma para cada ficha que o jogador tem guardada, até 4).
    for (let i = 0; i < Math.min(4, tokens); i += 1) {
      rect(c, P.yellow[3], x + 10 + i * 7, top + 61, 5, 3);
      rect(c, P.yellow[4], x + 10 + i * 7, top + 61, 5, 1);
    }
    if (Math.floor(time * 3) % 2) rect(c, P.lime[4], x + w - 17, top + 43, 3, 2);
  }
}

// ------------------------------------------------------------------ Pipo, o garoto do fliperama

/** Rosto do Pipo para o retrato da caixa de diálogo. */
export const KID_FACE = faceOf("pipo");

/** Desenha o Pipo com os pés em (x, y): masca chiclete, fala gesticulando e chama atenção com um "!". */
export function drawKid(c, x, y, time, { talking = false, attention = false, cheering = false } = {}) {
  const { cx, top, headY } = drawNpc(c, "pipo", x, y, time, { talking, cheer: cheering, raised: cheering ? "both" : talking && Math.floor(time * 2) % 2 ? "left" : "" });
  if (!talking && !cheering) {
    // Chiclete: a bola cresce e estoura.
    const cycle = time % 4;
    if (cycle < 1.6) { const r = 1 + Math.floor(cycle * 2.5); sculpt(`gum-${r}`, 14, 14, (s) => s.ball(7, 7, r + 0.6, r + 0.6, R.pink)).draw(c, cx - 7, headY - 2); }
    else if (cycle < 1.75) rect(c, "#ff9cc0", cx - 5, headY + 3, 10, 2);
  }
  if (attention) questMark(c, x, top, time);
}

/** O garoto que joga no TURBO, de costas, se mexendo junto com o jogo. */
export function drawPlayingKid(c, x, y, time) {
  drawNpc(c, "player", x + Math.round(Math.sin(time * 3) * 1.5), y - 12, 0, { back: true, step: Math.floor(time * 3) % 2 * 3, shadow: 0 });
}

/** Ficha do fliperama em pixel art (ícone do HUD e da caixa de compra). */
export const TOKEN_ICON = Object.freeze({
  rows: [
    "...kkkkkk...",
    ".kkYYYYYYkk.",
    ".kYYOOOOYYk.",
    "kYYOYYkYOYYk",
    "kYOYYkkYYOYk",
    "kYOYkkkkYOYk",
    "kYOYYYkkYOYk",
    "kYOYYkkYYOYk",
    "kYYOYkYYOYYk",
    ".kYYOOOOYYk.",
    ".kkYYYYYYkk.",
    "...kkkkkk...",
  ],
  colors: { k: "#0a0f1c", Y: "#ffd24d", O: "#ff8f3d" },
});

