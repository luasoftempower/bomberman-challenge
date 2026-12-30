// Arte da missão "Cerco à Torre Ampéria": os andares da prefeitura, o elevador, os capangas, o Mão de
// Ferro, a prefeita e o porteiro. Tudo esculpido com o traço do
// jogo (client/sculpt.js). Cada andar tem o seu piso, a sua parede e os seus móveis.
import { CRATE, EMPTY, TILE_SIZE } from "../shared/constants.js";
import { ELEVATOR, LASER_GROUPS, TOWER_FLOORS } from "./tower-stage.js";
import { characterFor, drawCyborg } from "./identity.js";
import { drawPerson, questMark, speech } from "./plaza-art.js";
import { arrow, bolt, crackle as drawSparks, disc, dizzy as dizzyStars, fallShadow, glow, impact, orb, smoke, burst, tube, warnTile as dangerTile } from "./fx.js";
import { floor, layer, piece, place, plankFloor, plateFloor, woodCrate, column } from "./props.js";
import { INK, R, castShadow, noise, sculpt, solid, tones } from "./sculpt.js";
import { paintDarkness } from "./plant-art.js";

const T = TILE_SIZE;
const OUT = INK;
const GOLD = ["#7a4e10", "#c08a1c", "#f0c238", "#ffe073", "#fff5c4"];
const RED = ["#4a1020", "#7e1c2e", "#b82c3c", "#e8505a", "#ff9a8e"];
const CYAN = ["#0c4a6a", "#1582ac", "#2cc4ea", "#86f0ff", "#e6ffff"];
const MARBLE = ["#8f9bb3", "#b3bed2", "#d2dbe9", "#e8eef6", "#f8fbff"];


const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
/** Raio esculpido, a marca de Ampéria. */
const zap = (s, x, y, k, ramp) => s.poly([[x + 4 * k, y], [x, y + 5 * k], [x + 2.6 * k, y + 5 * k], [x + 1 * k, y + 9 * k], [x + 6 * k, y + 3.6 * k], [x + 3.4 * k, y + 3.6 * k], [x + 5.4 * k, y]], ramp, 0.72, { out: k > 1.4 ? INK : null });
const krantK = (s, x, y, ramp = R.red) => { s.rect(x, y, 3, 10, ramp[2]); s.poly([[x + 3, y + 5], [x + 7, y], [x + 11, y], [x + 6, y + 5], [x + 11, y + 10], [x + 7, y + 10]], ramp, 0.45, { out: null }); };
const floorId = (grid, columns, rows) => {
  // Cada andar tem um desenho só dele: basta comparar as paredes (as caixas podem ter quebrado).
  const solid = (cell) => (cell === "." || cell === "o" || cell === "E" ? 0 : 1);
  return TOWER_FLOORS.find(({ layout }) => layout.every((row, y) => [...row].every((cell, x) => cell === "E" || solid(cell) === ([EMPTY, CRATE].includes(grid[y * columns + x]) ? 0 : 1))) && layout.length === rows)?.id || "lobby";
};

// ------------------------------------------------------------------ pisos (camada fixa)

const STONE_LIGHT = ["#565a8c", "#7c84b0", "#a0aacc", "#c2cce2", "#dfe7f2", "#ffffff"], STONE_DARK = ["#3a3a70", "#545a92", "#727ab0", "#8e98c6", "#aebadc", "#d8e2f2"];
const RUG = ["#481034", "#6c163c", "#8e2042", "#ae304a", "#cc4c58", "#f08a78"], SEA = ["#1c4a5c", "#2a6c78", "#40908e", "#5cb0a4", "#88d0ba", "#c8f0d8"];
const tone = (ramp, light) => ramp[Math.max(0, Math.min(5, Math.floor(light * 6)))];
const FLOORS = {
  // Mármore polido em xadrez, com veios e o reflexo das janelas.
  lobby: (x, y) => {
    const u = x % T, v = y % T, dark = (Math.floor(x / T) + Math.floor(y / T)) % 2;
    if (!u || !v) return "#4a4c80";
    const vein = Math.abs(noise(x / 26 + dark * 9, y / 18, 3) - 0.5) < 0.022 ? -0.2 : 0, shine = (x + y) % 160 < 26 ? 0.1 : 0;
    return tone(dark ? STONE_DARK : STONE_LIGHT, 0.56 + (noise(x / 14, y / 14, 5) - 0.5) * 0.24 + vein + shine + (u < 3 || v < 3 ? 0.16 : u > 37 || v > 37 ? -0.14 : 0));
  },
  archive: plankFloor(R.wood, { board: 10, seed: 21, light: 0.5, wear: 0.06 }),
  canteen: (x, y) => {
    const u = x % 20, v = y % 20, light = (Math.floor(x / 20) + Math.floor(y / 20)) % 2;
    if (!u || !v) return "#3c6470";
    const spill = noise(x / 11, y / 11, 31) > 0.83 ? -0.16 : 0;
    return tone(light ? R.cream : SEA, (light ? 0.62 : 0.52) + (noise(x / 8, y / 8, 7) - 0.5) * 0.18 + spill + (u < 3 || v < 3 ? 0.17 : u > 17 || v > 17 ? -0.15 : 0));
  },
  servers: plateFloor(["#12163c", "#1c2250", "#283064", "#384280", "#5664a4", "#8c9cd4"], { seed: 5, light: 0.4 }),
  lift: plateFloor(["#24284e", "#363c68", "#4a5282", "#626c9c", "#8a94c0", "#c0cae6"], { seed: 9, light: 0.48, rust: R.copper }),
  // Tapete vermelho com medalhões.
  office: (x, y) => {
    const u = (x % T) - 20, v = (y % T) - 20, d = Math.abs(u) + Math.abs(v), weave = ((x + y) % 2 ? 0.03 : -0.03) + (noise(x / 9, y / 9, 2) - 0.5) * 0.16;
    if (d < 3) return R.gold[3];
    if (Math.abs(d - 7) < 1) return R.gold[2];
    if (Math.abs(d - 17) < 1) return tone(RUG, 0.2);
    return tone(RUG, (d < 16 ? 0.54 : 0.42) + weave + (Math.abs(u) > 15 && Math.abs(v) > 15 && Math.hypot(20 - Math.abs(u), 20 - Math.abs(v)) < 4 ? 0.26 : 0));
  },
};
/** Passadeira do elevador até o balcão, com franja e friso dourado. */
const runner = () => sculpt("tower-runner", 40, 124, (s) => {
  s.slab(2, 0, 36, 118, RUG, { r: 1, light: 0.56, out: RUG[0] }); for (const x of [5, 33]) s.rect(x, 0, 2, 118, R.gold[3]).rect(x + 1, 0, 1, 118, R.gold[2]);
  for (let y = 14; y < 108; y += 32) zap(s, 16, y, 1.4, R.gold); for (let x = 3; x < 38; x += 3) s.rect(x, 118, 2, 4, R.gold[4 - (x % 2)]);
});

// ------------------------------------------------------------------ móveis, colunas e caixas

/** Coluna de cada andar: mármore com capitel dourado, torre de refrigeração ou a polia da plataforma. */
const pillar = (id) => (id === "servers" ? piece("tower-cooler", (s) => {
  s.block(6, 14, 36, 55, R.slate, { top: 16, r: 5, light: 0.46 }); s.ball(24, 22, 13, 7, R.iron, { shine: false, bias: -0.2 }); for (let i = 0; i < 6; i += 1) { const a = i * 1.05; s.line(24, 22, 24 + Math.cos(a) * 11, 22 + Math.sin(a) * 5.6, R.steel[4]); } s.ball(24, 22, 3, 2, R.cyan);
  for (let i = 0; i < 5; i += 1) s.slab(12, 36 + i * 5, 24, 4, R.iron, { r: 1, light: 0.24 }); s.rect(12, 63, 15, 2, R.cyan[3]).rect(29, 63, 3, 2, R.moss[4]);
}) : id === "lift" ? piece("tower-pulley", (s) => {
  s.block(5, 24, 38, 45, R.gold, { top: 20, r: 4, light: 0.48 }); for (let i = 0; i < 5; i += 1) s.poly([[6 + i * 8, 67], [11 + i * 8, 57], [15 + i * 8, 57], [10 + i * 8, 67]], R.iron, 0.18, { out: null });
  s.ball(24, 33, 15, 11, R.steel); s.ball(24, 33, 10, 7, R.iron, { shine: false }); s.ball(24, 33, 4.4, 3.4, R.red); s.limb(24, 23, 1.4, 24, 0, 1.4, R.steel);
}) : column(`tower-${id}`, id === "canteen" ? R.wood : id === "office" ? tones("#a8486a") : STONE_LIGHT));

const BOOKS = [R.red, R.blue, R.gold, R.leaf, R.cream, R.purple, R.teal];
/** Móvel inteiro do andar, com `n` casas de largura. Origem do primeiro tile em (4, 28). */
const furniture = (id, n, x, y) => sculpt(`tower-furniture:${id}:${n}:${id === "canteen" && y === 8 ? "buffet" : ""}${id === "archive" || id === "canteen" ? `:${x}:${y}` : ""}`, n * T + 8, 72, (s) => {
  const l = 5, w = n * T - 2;
  if (id === "archive") {
    s.block(l, 9, w, 60, R.wood, { top: 9, r: 2, light: 0.5 });
    for (const sy of [20, 45]) {
      s.rect(l + 4, sy - 1, w - 8, 21, "#24101c");
      for (let bx = l + 5, i = 0; bx < l + w - 9;) { const bw = 4 + Math.floor(hash(x * 9 + i, y + sy) * 3), tall = 13 + Math.floor(hash(i, x + sy) * 6), ramp = BOOKS[Math.floor(hash(i + x * 5, y * 4 + sy) * 7)]; s.slab(bx, sy + 20 - tall, bw, tall, ramp, { r: 1, light: 0.62 }); s.rect(bx + 1, sy + 24 - tall, bw - 2, 2, ramp[5]); bx += bw - 1; i += 1; if (hash(i, sy + x) > 0.88) bx += 5; }
      s.slab(l + 1, sy + 19, w - 2, 5, R.wood, { r: 1, light: 0.74 });
    }
    s.slab(l + w / 2 - 10, 11, 20, 6, R.gold, { r: 1, light: 0.7 }); return;
  }
  if (id === "servers") {
    s.block(l + 1, 9, 36, 60, R.iron, { top: 10, r: 3, light: 0.5 }); s.slab(l + 5, 21, 28, 45, R.iron, { r: 2, light: 0.08 }); for (let i = 0; i < 6; i += 1) s.slab(l + 6, 22 + i * 7, 26, 6, R.slate, { r: 1, light: 0.38, out: R.iron[0] }); for (const dx of [10, 26]) s.rect(l + dx, 12, 4, 3, R.iron[0]); return;
  }
  if (id === "canteen" && y === 8) {
    s.block(l, 20, w, 49, R.red, { top: 26, topRamp: R.steel, topLight: 0.8, r: 3, light: 0.46 });
    for (let i = 0; i < n; i += 1) {
      const cx = l + 19 + i * T; s.slab(cx - 15, 25, 30, 16, R.steel, { r: 3, light: 0.4 }); const food = [R.copper, R.leaf, R.gold, R.red, R.cream][i % 5];
      for (let k = 0; k < 9; k += 1) s.ball(cx - 10 + (k % 5) * 5, 30 + Math.floor(k / 5) * 6 + hash(k, i) * 2, 3.4, 2.8, food); s.limb(cx + 9, 24, 1, cx + 14, 17, 1, R.steel);
    }
    for (let i = 0; i < w - 8; i += 12) s.slab(l + 5 + i, 50, 7, 15, R.cream, { r: 1, light: 0.7 }); return;
  }
  if (id === "canteen") {
    for (const dx of [4, w - 8]) s.slab(l + dx, 54, 5, 15, R.wood, { r: 1 });
    s.block(l, 23, w, 39, R.cream, { top: 30, r: 4, light: 0.5, topLight: 0.82 });
    for (let yy = 24; yy < 61; yy += 1) for (let xx = l + 1; xx < l + w - 1; xx += 1) if ((Math.floor((xx - l) / 7) + Math.floor((yy - 23) / 7)) % 2) s.tint(xx, yy, 1, 1, yy > 52 ? R.red[2] : (xx - l) % 7 === 0 || (yy - 23) % 7 === 0 ? R.red[4] : R.red[3]);
    for (let xx = l; xx < l + w; xx += 6) s.ball(xx + 3, 62, 3, 2, R.cream, { shine: false });
    for (let i = 0; i < n; i += 1) { const cx = l + 19 + i * T, kind = Math.floor(hash(x + i, y * 3) * 3); s.ball(cx, 37, 12, 8, R.white, { shine: false }); s.ball(cx, 37, 8.4, 5.4, R.steel, { shine: false, bias: 0.3, out: R.white[2] }); for (let k = 0; k < 5; k += 1) s.ball(cx - 4 + (k % 3) * 4, 34 + Math.floor(k / 3) * 4, 3, 2.4, [R.copper, R.leaf, R.gold][(kind + (k === 4 ? 1 : 0)) % 3]); s.drum(cx + 14, 27, 3.6, 10, kind ? R.cyan : R.red, { ry: 1.6 }); s.limb(cx - 15, 32, 0.8, cx - 15, 42, 0.8, R.steel); }
    return;
  }
  // Balcão da recepção e mesa da prefeita: madeira nobre com frisos e o brasão.
  s.block(l, 18, w, 51, R.wood, { top: 21, r: 5, light: 0.34, topLight: 0.72 }); s.slab(l, 37, w, 5, R.gold, { r: 1, light: 0.7 }); s.slab(l + 1, 63, w - 2, 6, R.darkwood, { r: 1, light: 0.5 });
  for (let i = 0; i < n; i += 1) s.slab(l + 6 + i * T, 45, 27, 16, R.wood, { r: 2, light: 0.52, out: R.wood[0] });
  if (n > 1) { const cx = l + w / 2; s.ball(cx, 53, 12, 11, R.gold); s.ball(cx, 53, 9, 8, RUG, { shine: false }); zap(s, cx - 4, 46, 1.5, R.gold); }
  s.block(l + 7, 4, 25, 20, R.iron, { top: 3, r: 3 }); s.slab(l + 10, 8, 19, 12, R.cyan, { r: 1, light: 0.5 }); s.line(l + 12, 11, l + 20, 11, R.cyan[5]).line(l + 12, 14, l + 24, 14, R.cyan[4]); s.slab(l + 13, 24, 13, 4, R.iron, { r: 1 });
  if (n > 1) { const e = l + w; s.poly([[e - 36, 26], [e - 22, 23], [e - 18, 32], [e - 33, 35]], R.cream, 0.86); s.line(e - 32, 28, e - 23, 26, R.slate[3]).line(e - 31, 31, e - 22, 29, R.slate[3]); s.limb(e - 9, 28, 1.2, e - 9, 18, 1.2, R.gold); s.poly([[e - 17, 19], [e - 13, 9], [e - 5, 9], [e - 1, 19]], R.leaf, (a) => 0.95 - (a - e + 17) / 26); s.ball(e - 9, 29, 5, 2.4, R.gold); }
});
/** Desenha o móvel que começa nesta casa (se for a primeira da fileira). */
function runLength(layout, x, y) { let n = 1; while (layout[y][x + n] === "D") n += 1; return n; }

const archiveBoxes = (paper) => piece(`tower-files:${paper}`, (s) => {
  s.block(4, 38, 40, 31, R.sand, { top: 10, r: 2, light: 0.5 }); s.slab(4, 45, 40, 6, R.sand, { r: 1, light: 0.72 }); s.slab(17, 53, 14, 8, R.cream, { r: 1, light: 0.86 }); s.line(20, 56, 27, 56, R.red[3]).line(20, 58, 25, 58, R.slate[3]);
  s.block(9, 19, 31, 25, R.copper, { top: 9, r: 2, light: 0.5 }); s.slab(9, 25, 31, 5, R.copper, { r: 1, light: 0.7 }); s.slab(18, 32, 13, 7, R.cream, { r: 1, light: 0.86 }); s.line(21, 35, 27, 35, R.slate[3]);
  if (paper) { s.poly([[14, 17], [28, 14], [32, 22], [18, 26]], R.white, 0.9); s.line(18, 19, 27, 17, R.slate[4]).line(19, 22, 28, 20, R.slate[4]); }
});
const barricade = (id, seed) => (id === "archive" || seed > 0.6 ? archiveBoxes(seed > 0.4) : piece("tower-crate", (s) => { s.put(woodCrate(1, R.wood), 0, 0); s.slab(14, 46, 20, 18, R.cream, { r: 2, light: 0.82 }); krantK(s, 19, 50); }));

// ------------------------------------------------------------------ paredes (camada fixa)

const WALLPAPER = { lobby: tones("#6a62a8"), archive: tones("#5a8a6c"), canteen: tones("#d0785a"), servers: R.slate, lift: R.iron, office: tones("#96486a") };
/** Janela em arco com o horizonte de Ampéria. */
function windowPane(s, x, y, w, h, seed) {
  s.slab(x - 3, y - 3, w + 6, h + 6, R.gold, { r: 3, light: 0.62 });
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) s.px(x + i, y + j, ["#3c8ad8", "#58aae8", "#7cc8f4", "#a8e2fa"][Math.min(3, Math.floor((j / h) * 4 + (noise((x + i) / 9, (y + j) / 4, seed) - 0.5) * 1.4 + ((i + j) % 2) * 0.24))]);
  for (let k = 0; k < 3; k += 1) s.ball(x + 8 + hash(seed, k) * (w - 16), y + 4 + k * 3, 6, 2, R.white, { out: null, shine: false });
  for (let bx = 0, k = 0; bx < w; k += 1) { const bw = 6 + Math.floor(hash(seed + k, 2) * 6), tall = Math.floor(h * (0.25 + hash(seed + k, 3) * 0.4)); s.rect(x + bx, y + h - tall, Math.min(bw, w - bx), tall, k % 2 ? "#3f62a8" : "#2f4c90").rect(x + bx, y + h - tall, 1, tall, "#6c94d0"); for (let q = h - tall + 3; q < h - 1; q += 4) if (hash(k, q + seed) > 0.4) s.rect(x + bx + 2, y + q, 2, 2, "#ffe48a"); bx += bw; }
  s.rect(x + w / 2 - 1, y, 2, h, R.gold[3]).rect(x + w / 2 + 1, y, 1, h, R.gold[1]); s.line(x + 5, y + h - 3, x + 13, y + 1, "#ffffff").line(x + 8, y + h - 3, x + 16, y + 1, "#dcf4ff");
}
const walls = (id, width, height, rows) => sculpt(`tower-walls:${id}`, width, height, (s) => {
  const ramp = WALLPAPER[id], wood = id === "servers" ? R.steel : R.gold, plain = (x, y, light) => tone(ramp, light + (noise(x / 7, y / 7, 3) - 0.5) * 0.12 + (Math.floor(x / 10) % 2 ? 0.06 : 0));
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) if (y < T || y >= height - T || x < T || x >= width - T) s.px(x, y, plain(x, y, y < T ? 0.56 : 0.44));
  // Losangos discretos no papel de parede.
  if (id !== "servers") for (let y = 6; y < height; y += 14) for (let x = 5 + ((y / 14) % 2 | 0) * 10; x < width; x += 20) if (y < 30 || x < T - 8 || x > width - T + 8) s.px(x, y - 1, ramp[4]).px(x - 1, y, ramp[4]).px(x + 1, y, ramp[4]).px(x, y + 1, ramp[2]);
  for (let i = 0; i < 4; i += 1) {
    const x = [46, 146, 316, 416][i];
    if (id === "servers") { s.block(x, 2, 58, 30, R.iron, { top: 3, r: 3 }); s.slab(x + 4, 7, 50, 20, R.blue, { r: 2, light: 0.1 }); let last = 20; for (let k = 0; k < 10; k += 1) { const h = 12 + hash(k, i) * 11; s.line(x + 6 + k * 5 - (k ? 5 : 0), last, x + 6 + k * 5, h, i % 2 ? R.cyan[3] : "#5dffb0"); last = h; } }
    else if (id === "archive") { s.block(x, 1, 58, 32, R.wood, { top: 3, r: 2 }); for (let k = 0; k < 6; k += 1) { s.slab(x + 3 + (k % 3) * 18, 5 + Math.floor(k / 3) * 13, 16, 12, R.wood, { r: 1, light: 0.62 }); s.slab(x + 8 + (k % 3) * 18, 9 + Math.floor(k / 3) * 13, 6, 3, R.gold, { r: 1, light: 0.8 }); } }
    else windowPane(s, x, 4, 58, 24, i * 13 + id.length);
  }
  s.slab(-2, 32, width + 4, 8, wood, { r: 0, light: 0.6 }); s.rect(0, 40, width, 1, INK);
  for (const right of [false, true]) {
    const x0 = right ? width - T : 0, edge = right ? x0 : x0 + 33;
    for (let y = 1; y < rows - 1; y += 2) {
      const ox = x0 + (right ? 11 : 4), oy = y * T + 5, k = (y + (right ? 1 : 0)) % 3;
      if (y % 4 === 1) { s.slab(ox, oy, 26, 32, R.gold, { r: 2, light: 0.62 }); s.slab(ox + 4, oy + 4, 18, 24, [R.blue, R.purple, R.leaf][k], { r: 1, light: 0.5 }); if (k === 1) { s.ball(ox + 13, oy + 14, 5, 6, R.skin); s.ball(ox + 13, oy + 24, 8, 5, R.red, { out: null }); } else zap(s, ox + 8, oy + 7, 1.8, R.gold); }
      else { s.limb(ox + 12, oy + 24, 2, ox + 12, oy + 14, 2, R.gold); s.poly([[ox + 4, oy + 15], [ox + 7, oy + 3], [ox + 17, oy + 3], [ox + 20, oy + 15]], R.gold, 0.98); s.rect(ox + 8, oy + 6, 8, 7, "#fffbe0"); s.ball(ox + 12, oy + 25, 4, 3, R.gold); }
    }
    s.slab(edge, T, 7, height - T * 2, wood, { r: 0, light: 0.6 });
  }
  const top = height - T; s.slab(-2, top, width + 4, 8, wood, { r: 0, light: 0.66 });
  for (let x = 6; x < width; x += 46) s.slab(x, top + 13, 38, 22, ramp, { r: 3, light: 0.5, out: ramp[1] });
  for (let y = T + 1; y < top; y += 1) for (let x = T; x < width - T; x += 1) s.erase(x, y);
});

/** Moldura dourada do elevador na parede do fundo (as portas são animadas). */
const elevatorFrame = () => sculpt("tower-lift-frame", 82, 42, (s) => {
  s.slab(2, -4, 60, 46, R.gold, { r: 3, light: 0.66 }); s.slab(5, -4, 54, 46, R.brass, { r: 2, light: 0.42 }); s.rect(10, 0, 44, 42, INK); s.slab(65, 8, 13, 23, R.steel, { r: 3, light: 0.6 }); s.ball(71.5, 24, 2.6, 2.4, R.iron, { shine: false }); s.rect(69, 14, 5, 5, INK);
});

/** Camada fixa do andar: piso, paredes, colunas, móveis e caixas. */
export function drawTowerStatic(context, grid, columns, rows) {
  const id = floorId(grid, columns, rows), { layout } = TOWER_FLOORS.find((entry) => entry.id === id), width = columns * T, height = rows * T;
  const lift = id === "lift", inside = (x, y) => (lift ? layout[y][x] !== "x" : x > 0 && y > 0 && x < columns - 1 && y < rows - 1);
  floor(context, width, height, (x, y) => (inside(Math.min(columns - 1, Math.floor(x / T)), Math.min(rows - 1, Math.floor(y / T))) ? FLOORS[id](x, y) : null), `tower-${id}`);
  const each = (paint) => { for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) if (inside(x, y)) paint(layout[y][x], grid[y * columns + x], x * T, y * T, x, y); };
  if (id === "lobby") runner().draw(context, 6 * T, T);
  if (id === "office") sculpt("tower-rug-edge", 432, 352, (s) => { for (const [k, c] of [[0, R.gold[2]], [1, R.gold[4]], [2, R.gold[1]], [6, R.gold[3]]]) s.rect(k, k, 432 - k * 2, 1, c).rect(k, 351 - k, 432 - k * 2, 1, c).rect(k, k, 1, 352 - k * 2, c).rect(431 - k, k, 1, 352 - k * 2, c); }).draw(context, 44, 44);
  if (id === "servers") for (const group of LASER_GROUPS) for (const beam of group) {
    // Trilhos no chão mostram por onde o laser passa.
    const across = beam.row !== undefined, long = across ? 11 * T : 9 * T;
    sculpt(`tower-rail:${across}`, across ? long : 10, across ? 10 : long, (s) => { s.slab(0, 0, s.width, s.height, R.iron, { r: 1, light: 0.24 }); for (let i = 6; i < long; i += 20) s.ball(across ? i : 5, across ? 5 : i, 2, 2, R.red, { shine: false }); s.rect(across ? 0 : 5, across ? 5 : 0, across ? long : 1, across ? 1 : long, R.red[2]); }).draw(context, across ? T : beam.col * T + 15, across ? beam.row * T + 15 : T);
  }
  if (!lift) { context.fillStyle = "rgba(20,8,50,.34)"; context.fillRect(T, T, width - T * 2, 7); }
  each((cell, tile, left, top, x, y) => {
    if (cell === "D" && layout[y][x - 1] !== "D") { const n = runLength(layout, x, y); castShadow(context, left + n * 20 + 4, top + 35, n * 20 + 1, 7, 0.36); }
    else if (cell === "#" || tile === CRATE) castShadow(context, left + 24, top + 35, 21, 7, 0.36);
  });
  if (lift) {
    // Guarda-corpo da plataforma.
    sculpt("tower-platform", 7 * T + 20, 7 * T + 22, (s) => {
      const w = s.width, h = s.height;
      for (const [x, y, a, b] of [[0, 0, w, 10], [0, h - 12, w, 12], [0, 0, 10, h], [w - 10, 0, 10, h]]) { s.slab(x, y, a, b, R.gold, { r: 3, light: 0.62 }); for (let i = 4; i < Math.max(a, b) - 8; i += 16) if (a > b) s.poly([[x + i + 5, y + 1], [x + i + 12, y + 1], [x + i + 7, y + b - 2], [x + i, y + b - 2]], R.iron, 0.2, { out: null }); else s.poly([[x + 1, y + i + 6], [x + a - 2, y + i], [x + a - 2, y + i + 7], [x + 1, y + i + 13]], R.iron, 0.2, { out: null }); }
      for (const x of [5, w - 6]) for (const y of [5, h - 6]) s.ball(x, y, 6, 6, R.steel);
    }).draw(context, 3 * T - 10, 2 * T - 10);
  } else { walls(id, width, height, rows).draw(context, 0, 0); elevatorFrame().draw(context, ELEVATOR.x * T - 12, 0); }
  each((cell, tile, left, top, x, y) => {
    if (cell === "D") { if (layout[y][x - 1] !== "D") layer(context, furniture(id, runLength(layout, x, y), x, y), left - 4, top - 28, top); }
    else if (cell === "#") place(context, pillar(id), left, top);
    else if (tile === CRATE) place(context, barricade(id, hash(x * 5 + 3, y * 11 + 7)), left, top);
  });
}

// ------------------------------------------------------------------ elevador

function drawElevatorDoor(context, stage, time) {
  const left = ELEVATOR.x * T, gap = Math.round(stage.door * 19);
  // Cabine iluminada por trás das portas, que correm para os lados.
  sculpt("tower-cab", T, T, (s) => { for (let y = 0; y < T; y += 1) for (let x = 0; x < T; x += 1) s.px(x, y, tone(R.sand, 0.95 - y / 90 - Math.abs(x - 20) / 60)); for (const x of [9, 29]) s.rect(x, 0, 2, 27, R.sand[2]); s.slab(0, 25, T, 16, R.wood, { r: 0, light: 0.6 }); s.rect(0, 16, T, 2, R.gold[2]); }).draw(context, left, 0);
  context.save();
  context.beginPath(); context.rect(left, 0, T, 38); context.clip();
  for (const side of [0, 1]) sculpt(`tower-door:${side}`, 21, 40, (s) => { s.slab(0, -2, 21, 42, R.steel, { r: 1, light: 0.66 }); s.slab(4, 4, 13, 28, R.steel, { r: 2, light: 0.5, out: R.steel[1] }); s.line(6, 26, 14, 8, R.steel[5]).line(6, 29, 14, 11, R.steel[5]); }).draw(context, side ? left + 20 + gap : left - 1 - gap, 0);
  context.restore();
  px(context, OUT, left, 37, T, 3); px(context, R.gold[3], left, 38, T, 1);
  const going = stage.cleared || stage.door > 0;
  orb(context, left + 59, 16, 3, going ? R.moss : R.red);
  // Letreiro com o número do andar.
  sculpt("tower-sign", 28, 26, (s) => { s.slab(1, 1, 26, 24, R.gold, { r: 3, light: 0.64 }); s.slab(4, 4, 20, 18, R.iron, { r: 2, light: 0.08 }); }).draw(context, left - 39, 3);
  context.save();
  context.font = "700 12px Silkscreen, monospace"; context.textAlign = "center"; context.textBaseline = "middle";
  context.fillStyle = going && Math.floor(time * 4) % 2 ? "#3fd694" : GOLD[3];
  context.fillText(TOWER_FLOORS[stage.floor].label, left - 24, 17);
  context.restore();
  if (!stage.cleared) return;
  // Porta liberada: luz no chão e setas apontando para cima.
  for (let i = 0; i < 40; i += 1) { context.globalAlpha = 0.3 * (1 - i / 40); px(context, "#ffe9a0", left - i * 0.5, T + i, T + i, 1); }
  context.globalAlpha = 1;
  arrow(context, left + 20, T + 20 + Math.sin(time * 6) * 3, { x: 0, y: -1 }, R.moss);
}

/** Poço do elevador passando em volta da plataforma, na emboscada. */
function drawShaft(context, stage, time, still) {
  const width = 13 * T, height = 11 * T, x0 = 3 * T - 8, x1 = 10 * T + 8, y0 = 2 * T - 8, y1 = 9 * T + 10;
  // Durante a luta a plataforma sobe aos trancos.
  const scroll = still ? 0 : stage.phase === "playing" ? stage.floorTime * 34 : 0;
  context.save();
  context.beginPath();
  for (const [x, y, w, h] of [[0, 0, width, y0], [0, y1, width, height - y1], [0, y0, x0, y1 - y0], [x1, y0, width - x1, y1 - y0]]) context.rect(x, y, w, h);
  context.clip();
  const bricks = sculpt("tower-shaft", 520, 240, (s) => {
    const B = ["#14143a", "#1e1f4c", "#2a2c60", "#383c78", "#505698", "#7a82c0"];
    for (let y = 0; y < 240; y += 1) for (let x = 0; x < 520; x += 1) { const r = Math.floor(y / 20), u = (x + (r % 2) * 20) % 40, v = y % 20, id = hash(Math.floor((x + (r % 2) * 20) / 40) % 13, r); s.px(x, y, u < 2 || v < 2 ? B[0] : tone(B, 0.26 + id * 0.22 + (v < 4 || u < 4 ? 0.14 : v > 17 ? -0.1 : 0) + (noise(x / 6, y / 6, 2) - 0.5) * 0.2)); }
  });
  for (let y = (scroll % 240) - 240; y < height; y += 240) bricks.draw(context, 0, y);
  // Trilhos, cabos e as lâmpadas de serviço que descem.
  const rail = sculpt("tower-shaft-rail", 16, 60, (s) => { s.slab(0, -3, 16, 66, R.steel, { r: 0, light: 0.54 }); for (const y of [10, 40]) { s.slab(-2, y, 20, 8, R.iron, { r: 1, light: 0.5 }); s.ball(8, y + 4, 2, 2, R.gold, { shine: false }); } });
  for (const x of [22, 482]) for (let y = (scroll % 60) - 60; y < height; y += 60) rail.draw(context, x, y);
  const cable = sculpt("tower-cable", 6, 16, (s) => { for (let y = 0; y < 16; y += 1) for (let x = 0; x < 6; x += 1) s.px(x, y, x < 1 || x > 4 ? INK : R.steel[(x + y) % 4 < 2 ? 4 : 2]); });
  for (const x of [84, 432]) for (let y = ((scroll * 1.6) % 16) - 16; y < height; y += 16) cable.draw(context, x - 1, y);
  for (let i = -1; i < 3; i += 1) for (const x of [62, 458]) { const y = i * 220 + (scroll % 220) + (x > 200 ? 110 : 0), lit = Math.floor(time * 3 + i) % 2; sculpt(`tower-lamp:${lit}`, 24, 34, (s) => { s.slab(3, 2, 18, 30, R.iron, { r: 4, light: 0.5 }); s.slab(6, 6, 12, 22, R.red, { r: 5, light: lit ? 0.9 : 0.3 }); if (lit) s.rect(9, 10, 2, 9, "#fff0e0"); }).draw(context, x - 12, y - 4); if (lit) glow(context, x, y + 12, 34, "#ff4a5a", 0.5); }
  context.restore();
}

export function drawTowerFloor(context, stage, time, { reducedMotion = false } = {}) {
  const now = reducedMotion ? 0 : time;
  if (stage.floorId === "lift") drawShaft(context, stage, time, reducedMotion); else drawElevatorDoor(context, stage, now);
  if (stage.floorId === "servers") {
    TOWER_FLOORS[stage.floor].layout.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === "D") for (let i = 0; i < 6; i += 1) for (let k = 0; k < 4; k += 1) if (hash(x * 13 + i * 3 + k, y * 7 + Math.floor(now * 4 + hash(x, i) * 9)) > 0.45) px(context, [CYAN[2], "#3fd694", GOLD[2], RED[3]][(i + k * 3 + x) % 4], x * T + 11 + k * 5, y * T - 5 + i * 7, 3, 2);
    }));
    drawLaserFloor(context, stage.laser, time);
  }
  for (const shock of stage.shocks) for (const tile of shock.tiles) if (!shock.hit) dangerTile(context, tile, shock.warn, time, "255,90,80");
  for (const grenade of stage.grenades) if (!grenade.hit) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (canLand(stage, grenade.x + dx, grenade.y + dy)) dangerTile(context, { x: grenade.x + dx, y: grenade.y + dy }, grenade.warn * (dx || dy ? 0.6 : 1), time);
  for (const goon of stage.goons) if (goon.state === "drop") { dangerTile(context, { x: Math.floor(goon.x / T), y: Math.floor(goon.y / T) }, goon.warn, time, "255,90,80"); fallShadow(context, goon.x, goon.y + 10, goon.warn); }
  if (stage.goons.some((goon) => goon.state === "exit")) dangerTile(context, { x: ELEVATOR.x, y: 1 }, 0.8, time, "255,90,80");
  const { boss } = stage;
  if (boss.active && ["aim", "charge"].includes(boss.state)) {
    // Corredor da investida, com setas no sentido dela.
    for (const tile of boss.lane) {
      dangerTile(context, tile, boss.warn, time, "232,80,90");
      const push = ((time * 60) % 14) - 7; arrow(context, (tile.x + 0.5) * T + boss.dir.x * push, (tile.y + 0.5) * T + boss.dir.y * push, boss.dir, R.red);
    }
  }
}
const canLand = (stage, x, y) => ".oE".includes(TOWER_FLOORS[stage.floor].layout[y]?.[x] || "#") && y > 0;

function drawLaserFloor(context, laser, time) {
  if (!laser || (!laser.warn && !laser.on)) return;
  for (const beam of LASER_GROUPS[laser.group]) {
    const row = beam.row !== undefined, blink = Math.floor(time * 12) % 2;
    if (!laser.on) { px(context, `rgba(255,70,90,${blink ? 0.3 : 0.12})`, row ? T : beam.col * T + 4, row ? beam.row * T + 4 : T, row ? 11 * T : 32, row ? 32 : 9 * T); continue; }
    const long = row ? 11 * T : 9 * T, mid = row ? (beam.row + 0.5) * T : (beam.col + 0.5) * T;
    for (const [half, color] of [[14, "rgba(255,60,90,.22)"], [9, "rgba(255,60,90,.4)"], [6, RED[3]], [3, "#ffc0c8"], [1, "#ffffff"]]) for (let k = 0; k < long; k += 8) { const pulse = half > 3 ? Math.round(Math.sin(k * 0.12 - time * 30) * 1.6) : 0, h = half + pulse; if (row) px(context, color, T + k, mid - h, 8, h * 2); else px(context, color, mid - h, T + k, h * 2, 8); }
  }
}

// ------------------------------------------------------------------ capangas

const SPRITES = { thug: "thug", bomber: "bomber", shield: "riot" };
function drawBaton(context, x, y, raised, time) {
  // Cassetete elétrico.
  const lit = Math.floor(time * 12) % 2;
  sculpt(`tower-baton:${lit}`, 12, 30, (s) => { s.limb(6, 20, 2.6, 6, 26, 2.6, R.iron); s.slab(1, 16, 10, 4, R.gold, { r: 1 }); s.limb(6, 15, 2.4, 6, 4, 2, lit ? R.cyan : R.blue); }).draw(context, x - 6, raised ? y - 25 : y - 11);
}
function drawShockBomb(context, x, y, time) {
  sculpt("tower-grenade", 24, 26, (s) => { s.slab(8, 2, 8, 6, R.steel, { r: 1, light: 0.7 }); s.ball(12, 15, 9, 8.4, R.copper); s.shape(3, 12, 21, 20, (a, b) => { const v = (a - 12) / 8.6; return Math.abs(v) <= 1 && Math.abs(b - 14 - Math.sqrt(1 - v * v) * 3) < 1.6; }, (a) => 0.9 - Math.abs(a - 9) / 18, R.gold, { out: null }); }).draw(context, x - 12, y - 14);
  disc(context, x, y - 13, 2, Math.floor(time * 10) % 2 ? "#ffffff" : CYAN[2]);
}
/** Escudo de choque virado para `dir`; `lowered` quando a guarda está aberta. */
const riotShield = (mode) => sculpt(`tower-shield:${mode}`, mode === "low" ? 40 : mode === "side" ? 18 : 42, mode === "low" ? 18 : 48, (s) => {
  if (mode === "low") { s.poly([[2, 12], [7, 4], [36, 3], [38, 9], [34, 15], [5, 16]], R.blue, (x, y) => 0.95 - (y - 3) / 18); s.line(8, 6, 26, 5, "#ffffff"); return; }
  if (mode === "side") { s.slab(4, 1, 10, 45, R.blue, { r: 4, light: 0.6 }); s.rect(10, 5, 2, 36, R.blue[5]); s.slab(4, 20, 10, 7, R.gold, { r: 1, light: 0.7 }); return; }
  s.slab(2, 1, 38, 44, R.steel, { r: 7, light: 0.6 }); s.slab(5, 4, 32, 38, R.blue, { r: 6, light: 0.62, fall: 0.3 }); s.slab(9, 8, 24, 11, R.cyan, { r: 3, light: 0.86 }); s.line(11, 17, 19, 9, "#ffffff").line(14, 17, 22, 9, "#ffffff"); s.slab(5, 23, 32, 8, R.gold, { r: 1, light: 0.66 }); krantK(s, 16, 31, R.white);
});
function drawRiotShield(context, x, y, dir, lowered) {
  if (lowered) { riotShield("low").draw(context, x - 34, y + 2); return; }
  if (dir.x) { riotShield("side").draw(context, x + dir.x * 15 - 9, y - 30, { flip: dir.x < 0 }); return; }
  context.globalAlpha = dir.y > 0 ? 0.94 : 0.7; riotShield("front").draw(context, x - 21, dir.y > 0 ? y - 24 : y - 36); context.globalAlpha = 1;
}

/** Um capanga com o centro do corpo em (x, y). */
export function drawGoon(context, goon, time) {
  const { type, state, dir } = goon, moving = Boolean(goon.target) && ["walk", "run"].includes(state);
  const x = goon.x, feet = goon.y + 16, back = dir.y < 0 && state !== "stun";
  if (type === "shield" && back) drawRiotShield(context, x, goon.y, dir, false);
  const lean = state === "run" ? dir.x * 3 : 0;
  drawPerson(context, SPRITES[type], x + lean, feet, time + (goon.id || 0) * 0.37, { run: moving ? dir.x : 0, back, step: moving && !dir.x ? Math.floor(time * 9) : null, scared: state === "stun" });
  if (type === "thug") drawBaton(context, x + (back ? -13 : 13) + lean, goon.y - 2, ["run", "spot"].includes(state), time);
  else if (type === "bomber") { if (state === "aim") drawShockBomb(context, x + 12, goon.y - 34 - Math.min(8, goon.time * 14), time); else drawShockBomb(context, x + (back ? -13 : 13), goon.y + 1, time); }
  else if (state === "stun") drawRiotShield(context, x, goon.y, dir, true); else if (!back) drawRiotShield(context, x, goon.y, dir, false);
  if (state === "stun") dizzyStars(context, x, goon.y - 42, time);
  if (state === "pant") for (let i = 0; i < 2; i += 1) { const p = (time * 1.6 + i * 0.5) % 1; smoke(context, x + 13 + p * 10, goon.y - 20 - p * 5, 2 + p * 3, 0.9 * (1 - p)); }
  if (state === "spot" || state === "aim") questMark(context, x, goon.y - 38, time);
}

function drawKnockedOut(context, goon, time) {
  // O capanga voa, cai sentado vendo estrelas e some numa fumaça, deixando o chapéu.
  const p = goon.time / 1.1;
  if (p < 0.65) {
    const hop = Math.sin(Math.min(1, p / 0.35) * Math.PI) * 26;
    drawPerson(context, SPRITES[goon.type], goon.x, goon.y + 18 - hop, time, { sit: p > 0.35, cheer: false });
    dizzyStars(context, goon.x, goon.y - 36 - hop, time);
  } else for (let i = 0; i < 7; i += 1) { const a = (i / 7) * Math.PI * 2, q = (p - 0.65) / 0.35; smoke(context, goon.x + Math.cos(a) * (6 + q * 16), goon.y - 8 + Math.sin(a) * (4 + q * 12), 9 - q * 4, 0.95 * (1 - q)); }
}

function drawGrenade(context, grenade, time) {
  const x = (grenade.x + 0.5) * T, y = (grenade.y + 0.5) * T;
  if (!grenade.hit) {
    const p = Math.min(1, grenade.warn / 0.75), gx = grenade.from.x + (x - grenade.from.x) * p, gy = grenade.from.y + (y - grenade.from.y) * p - Math.sin(p * Math.PI) * 60;
    drawShockBomb(context, gx, gy, time);
    return;
  }
  for (const [i, [dx, dy]] of [[1, 0], [-1, 0], [0, 1], [0, -1]].entries()) bolt(context, x, y, x + dx * 54, y + dy * 54, i + grenade.x, time);
  glow(context, x, y, 40, "#22dcf6", 0.8); disc(context, x, y, 11, CYAN[3], 9); disc(context, x, y, 7, "#ffffff", 6); drawSparks(context, x, y, time, 6, 18);
}

function drawHostage(context, hostage, time) {
  const x = (hostage.x + 0.5) * T, y = (hostage.y + 0.5) * T + 14;
  if (hostage.freed) {
    if (hostage.time > 2) return;
    if (hostage.time > 1.7) context.globalAlpha = (2 - hostage.time) / 0.3;
    drawPerson(context, hostage.who, x, y, time, { cheer: true });
    context.globalAlpha = 1;
    return;
  }
  const { cx, top } = drawPerson(context, hostage.who, x, y, time, { scared: true });
  // Amarrado com corda.
  for (const dy of [30, 36]) sculpt("tower-rope", 34, 9, (s) => { s.limb(3, 4, 2.4, 31, 4, 2.4, R.sand); for (let i = 0; i < 7; i += 1) s.line(5 + i * 4, 2, 7 + i * 4, 6, R.sand[1]); }).draw(context, cx - 17, top + dy - 2);
  if (Math.floor(time * 1.2) % 3 === 0) questMark(context, cx + 16, top + 4, time);
}

// ------------------------------------------------------------------ o Mão de Ferro

const SUIT = ["#1c1030", "#2e1c48", "#442c64", "#5e4284", "#866cb0", "#c4b0e0"];
const gauntlet = (size) => sculpt(`iron-fist:${size}`, size * 2 + 8, size * 2 + 8, (s) => {
  const c = size + 4; s.ball(c, c, size + 1, size, R.steel, { power: 2.5 });
  for (let i = 0; i < 4; i += 1) { const fx = c - size * 0.72 + i * size * 0.48; s.ball(fx, c + size * 0.42, size * 0.3, size * 0.44, R.steel, { bias: 0.06 }); }
  s.slab(c - size * 0.5, c - size * 0.55, size, size * 0.55, R.iron, { r: 3, light: 0.3 }); for (const [a, b] of [[-0.75, -0.3], [0.75, -0.3]]) s.ball(c + a * size, c + b * size, 1.8, 1.8, R.gold, { shine: false });
});
function drawGauntlet(context, x, y, time, { flash = false, size = 15 } = {}) {
  const image = gauntlet(size);
  (flash ? solid(image) : image).draw(context, x - size - 4, y - size - 4);
  orb(context, x, y - size * 0.28, 4, Math.floor(time * 8) % 2 ? R.gold : R.copper);
}
const bossTorso = (back) => sculpt(`iron-hand:torso:${back}`, 72, 52, (s) => {
  const cx = 36;
  s.shape(4, 2, 68, 48, (x, y) => { const v = (y - 3) / 44, half = v < 0.3 ? 20 + Math.sqrt(v / 0.3) * 11 : 31 - (v - 0.3) * 13; return v >= 0 && v <= 1 && Math.abs(x - cx) <= half; }, (x, y) => 0.74 - (x - 6) / 100 - (y - 2) / 110, SUIT);
  for (let x = -24; x <= 24; x += 6) for (let y = 7; y < 45; y += 1) if (s.alpha(cx + x, y) && (y + x) % 5) s.px(cx + x, y, SUIT[4]);
  if (back) { s.line(cx, 6, cx, 46, SUIT[0]); return; }
  s.poly([[cx - 9, 3], [cx + 9, 3], [cx, 26]], R.white, (x, y) => 0.95 - (y - 3) / 40); s.poly([[cx - 3, 5], [cx + 3, 5], [cx + 4, 24], [cx, 30], [cx - 4, 24]], R.red, (x) => 0.8 - (x - cx + 4) / 16); s.slab(cx - 5, 15, 10, 4, R.gold, { r: 1, light: 0.8 });
  for (const side of [-1, 1]) s.poly([[cx + side * 7, 2], [cx + side * 17, 5], [cx + side * 12, 19], [cx + side * 1, 33]], SUIT, side < 0 ? 0.86 : 0.6); s.ball(cx, 38, 1.8, 1.8, R.gold); s.poly([[cx - 24, 17], [cx - 16, 15], [cx - 17, 21]], R.red, 0.8);
});
const bossHead = (mode) => sculpt(`iron-hand:head:${mode}`, 44, 44, (s) => {
  const cx = 22, cy = 21, back = mode === "back";
  for (const side of [-1, 1]) s.ball(cx + side * 14, cy + 1, 3.4, 4.4, R.skin);
  s.shape(cx - 15, cy - 17, cx + 15, cy + 17, (x, y) => { const v = (y - cy) / 16; return Math.abs(v) <= 1 && Math.abs(x - cx) <= (v < 0 ? 13.6 * Math.sqrt(1 - v * v * 0.94) : 13.6 - v ** 4 * 4); }, (x, y) => 0.9 - (x - cx + 14) / 58 - (y - cy + 16) / 80, R.skin);
  s.shape(cx - 9, cy - 14, cx + 1, cy - 8, (x, y) => ((x - cx + 4) / 5) ** 2 + ((y - cy + 11) / 2.4) ** 2 <= 1, () => 0.99, R.skin, { out: null });
  if (back) { for (const y of [6, 10]) s.path([[cx - 9, cy + y], [cx, cy + y + 1], [cx + 9, cy + y]], R.skin[1]); return; }
  s.path([[cx + 8, cy - 14], [cx + 10, cy - 8], [cx + 8, cy - 3]], R.red[2]).line(cx + 7, cy - 10, cx + 12, cy - 11, R.red[2]);
  if (mode === "dizzy") { for (const side of [-1, 1]) for (const d of [0, 1]) s.line(cx + side * 6 - 3 + d, cy - 4, cx + side * 6 + 2 + d, cy + 1, INK).line(cx + side * 6 + 2 + d, cy - 4, cx + side * 6 - 3 + d, cy + 1, INK); }
  else { for (const side of [-1, 1]) { s.slab(cx + side * 7 - 6, cy - 5, 12, 8, R.iron, { r: 3, light: 0.14 }); s.line(cx + side * 7 - 3, cy - 1, cx + side * 7 + 1, cy - 3, mode === "aim" ? R.red[4] : R.cyan[3]); s.limb(cx + side * 3, cy - 6, 1.4, cx + side * 11, cy - 9, 1.4, R.darkwood); } s.rect(cx - 1, cy - 4, 2, 2, INK); }
  s.ball(cx, cy + 3, 3, 2.4, R.skin, { shine: false }); s.shape(cx - 11, cy + 5, cx + 11, cy + 17, (x, y) => Math.abs(x - cx) < 11 - (y - cy - 5) * 0.3 && (hash(x, y) > 0.72), () => 0.3, R.skin, { out: null });
  if (mode === "dizzy" || mode === "shout") { s.slab(cx - 6, cy + 7, 12, 7, R.iron, { r: 3, light: 0.1 }); s.rect(cx - 4, cy + 8, 8, 2, "#fffdf2"); } else { s.path([[cx - 7, cy + 10], [cx - 3, cy + 8], [cx + 4, cy + 8], [cx + 7, cy + 10]], INK); s.rect(cx + 1, cy + 8, 3, 2, R.gold[4]); }
});
const bossLeg = () => sculpt("iron-hand:leg", 24, 30, (s) => { s.limb(12, 2, 7, 12, 19, 6, SUIT); s.ball(12, 24, 9, 4.6, R.iron); s.rect(7, 22, 5, 1, R.iron[5]); });

/** O chefe dos capangas, um armário de terno com uma manopla de ferro. */
export function drawIronHand(context, boss, time) {
  const { state, dir } = boss, hurt = state === "hurt", dizzy = state === "dizzy" || state === "gone";
  const flash = hurt && boss.time < 0.5 && Math.floor(time * 18) % 2 === 0;
  const shake = hurt && boss.time < 0.8 ? Math.sin(time * 60) * 4 : state === "aim" ? Math.sin(time * 50) * 1.5 : 0;
  const step = boss.target ? Math.sin(time * (state === "charge" ? 26 : 9)) : 0;
  const x = Math.round(boss.x + shake + (dizzy ? Math.sin(time * 4) * 3 : 0)), y = Math.round(boss.y + 16);
  const wind = state === "slam" ? Math.min(1, boss.time / 0.95) : 0, slammed = state === "slam" && boss.time > 1.02;
  const top = y - 72 - (step ? Math.abs(step) * 3 : Math.floor(time * 1.4) % 2) + (state === "charge" ? 8 : 0) + (slammed ? 8 : 0);
  const back = dir.y < 0 && ["stalk", "aim", "charge", "call"].includes(state), side = dir.x || 1;
  castShadow(context, x + 2, y, 30, 8, 0.44);
  if (state === "charge") for (let i = 1; i < 4; i += 1) smoke(context, x - dir.x * i * 18, y - 6 - dir.y * i * 14, 11 - i * 2, 0.7 - i * 0.16);
  const paint = (image, px0, py0, options) => (flash ? solid(image) : image).draw(context, px0, py0, options);
  const fistY = slammed ? y - 6 : wind ? top + 8 - wind * 22 : state === "charge" || state === "aim" ? top + 38 : top + 48 + step * 3;
  const fist = { x: slammed ? x + 20 : state === "charge" && dir.x ? x + dir.x * 34 : x + side * 30, y: state === "charge" && dir.y ? y - 26 + dir.y * 22 : fistY };
  const arm = () => {
    const sx = x + Math.sign(fist.x - x || 1) * 22, sy = top + 32;
    const points = Array.from({ length: 9 }, (_, i) => ({ x: sx + ((fist.x - sx) * i) / 8, y: sy + ((fist.y - sy) * i) / 8 }));
    tube(context, points, () => 8, SUIT, { flash }); tube(context, points.slice(5), () => 8.6, R.steel, { flash });
    drawGauntlet(context, fist.x, fist.y, time, { flash, size: wind > 0.4 || state === "charge" ? 18 : 15 });
  };
  if (back) arm();
  // Pernas, tronco de terno risca de giz, o outro braço e a cabeça careca.
  for (const s of [-1, 1]) paint(bossLeg(), x + s * 10 - 12, y - 27 - (step * s > 0 ? Math.round(Math.abs(step) * 5) : 0));
  const other = -Math.sign(fist.x - x || 1), ox = x + other * 28;
  tube(context, [0, 1, 2, 3, 4, 5].map((i) => ({ x: x + other * (23 + i * 1.2), y: top + 30 + i * 4 })), () => 7, SUIT, { flash });
  paint(bossTorso(back), x - 36, top + 17);
  orb(context, ox + other, top + 55, 6, R.skin);
  const tilt = dizzy ? Math.round(Math.sin(time * 6) * 3) : 0, hx = x + tilt;
  paint(bossHead(back ? "back" : dizzy || hurt ? "dizzy" : state === "aim" ? "aim" : state === "call" ? "shout" : "calm"), hx - 22, top - 9);
  if (!back) arm();
  if (dizzy) { dizzyStars(context, hx, top - 12, time, 22); if (state === "dizzy") { const p = Math.max(0, 1 - boss.time / 3.5); px(context, OUT, x - 20, top - 28, 40, 8); px(context, "#24304c", x - 18, top - 26, 36, 4); px(context, "#7cf0c0", x - 18, top - 26, 36 * p, 4); px(context, "#e0fff0", x - 18, top - 26, 36 * p, 1); } }
  if (state === "aim") questMark(context, x, top - 6, time);
  if (hurt) impact(context, x, top + 36, boss.time / 0.5, 62);
}

function drawMayor(context, stage, time) {
  const x = 6.5 * T, freed = stage.phase === "secured";
  const { cx, top } = drawPerson(context, "mayor", x, 9 * T + 18, time, { cheer: freed, scared: !freed });
  if (!freed)for (const dy of [30, 36]) sculpt("tower-rope", 34, 9, (s) => { s.limb(3, 4, 2.4, 31, 4, 2.4, R.sand); for (let i = 0; i < 7; i += 1) s.line(5 + i * 4, 2, 7 + i * 4, 6, R.sand[1]); }).draw(context, cx - 17, top + dy - 2);
  // A mesa fica na frente dela.
  furniture("office", 3, 5, 9).draw(context, 5 * T - 4, 9 * T - 28);
}

/**
 * Personagens do andar, de trás para a frente; `drawHero` desenha o jogador, que entra na mesma fila.
 * Depois `drawFront` repõe o topo de estantes, colunas e caixas, que escondem quem está atrás.
 */
export function drawTowerEntities(context, stage, time, { drawHero = () => {}, drawFront = () => {} } = {}) {
  if (stage.phase === "ride") return;
  const { boss } = stage;
  const cast = [], airborne = [];
  if (stage.hostage) cast.push({ y: (stage.hostage.y + 0.5) * T, draw: () => drawHostage(context, stage.hostage, time) });
  if (stage.floorId === "office") cast.push({ y: 9 * T + 2, draw: () => drawMayor(context, stage, time) });
  cast.push({ y: stage.player.y, draw: () => { drawHero(); if (stage.vest && stage.player.alive) drawVest(context, stage.player); } });
  for (const goon of stage.goons) (goon.alive && goon.state === "drop" ? airborne : cast).push({ y: goon.y, draw: () => {
    if (!goon.alive) { drawKnockedOut(context, goon, time); return; }
    if (goon.state === "drop") { if (goon.warn > 0.5) drawGoon(context, { ...goon, y: goon.y - (1 - goon.warn ** 3) * 320 }, time); return; }
    if (goon.state === "exit") { if (goon.time < 0) return; const p = Math.min(1, goon.time / 0.7); drawGoon(context, { ...goon, y: goon.y - (1 - p) * 34, dir: { x: 0, y: 1 }, target: p < 1, state: "walk" }, time); return; }
    drawGoon(context, goon, time);
  } });
  if (boss.visible) cast.push({ y: boss.y, draw: () => {
    if (stage.phase !== "secured") { drawIronHand(context, stage.phase === "meet" && stage.phaseTime < 1.2 ? { ...boss, dir: { x: 0, y: -1 }, state: "stalk" } : stage.phase === "meet" ? { ...boss, dir: { x: 0, y: 1 }, state: "call" } : boss, time); return; }
    // Dentro do elevador, as portas fecham por cima dele.
    const w = Math.round(stage.door * 19);
    context.save();
    if (stage.phaseTime > 2.7) { context.beginPath(); context.rect(ELEVATOR.x * T + 20 - w, 0, w * 2, 37); context.clip(); }
    drawIronHand(context, { ...boss, y: Math.max(boss.y, 58), state: "gone", target: true, dir: { x: 1, y: 0 } }, time);
    context.restore();
  } });
  for (const actor of cast.sort((a, b) => a.y - b.y)) actor.draw();
  drawFront();
  for (const actor of airborne) actor.draw();
  for (const grenade of stage.grenades) drawGrenade(context, grenade, time);
  for (const shock of stage.shocks) if (shock.hit) for (const tile of shock.tiles) {
    // Pedaços do piso pulando com a pancada.
    const cx = (tile.x + 0.5) * T, cy = (tile.y + 0.5) * T, p = Math.min(1, (shock.age - 1.05) / 0.35);
    smoke(context, cx, cy, 7 + p * 7, 0.6 * (1 - p), R.sand); burst(context, cx, cy + 4, p, [R.gold, R.red, R.stone], { seed: tile.x, count: 6, spread: 16, rise: 26 });
  }
}

/** Colete laranja em cima do personagem. */
function drawVest(context, player) {
  const x = Math.round(player.x), y = Math.round(player.y);
  sculpt("hero-vest", 22, 18, (s) => { s.poly([[2, 2], [8, 1], [11, 5], [14, 1], [20, 2], [19, 16], [3, 16]], R.copper, (a) => 0.86 - a / 46); s.rect(4, 9, 15, 3, R.gold[4]); s.line(11, 5, 11, 15, INK); }).draw(context, x - 11, y - 6);
}

// ------------------------------------------------------------------ viagem de elevador

/** Altura de cada parada no corte do prédio (a emboscada fica entre o 4 e o 5). */
const STOPS = [0, 1, 2, 3, 3.5, 4];
const GAP = 170;

const roomSlice = (id, flip) => sculpt(`tower-room:${id}:${flip}`, 190, GAP, (s) => {
  const ramp = WALLPAPER[id], base = GAP - 16;
  for (let y = 0; y < base; y += 1) for (let x = 0; x < 190; x += 1) s.px(x, y, tone(ramp, (y > base - 26 ? 0.3 : 0.52) + (Math.floor(x / 12) % 2 ? 0.05 : 0) + (noise(x / 8, y / 8, 4) - 0.5) * 0.12 + (y < 6 ? -0.2 : 0)));
  s.slab(-2, base - 29, 194, 5, id === "servers" ? R.steel : R.gold, { r: 0, light: 0.64 }); for (let x = 6; x < 190; x += 32) s.slab(x, base - 20, 24, 15, ramp, { r: 2, light: 0.4, out: ramp[1] });
  for (let i = 0; i < 2; i += 1) windowPane(s, 22 + i * 86, 24, 58, 46, id.length * 3 + i + (flip ? 5 : 0));
  for (let y = base; y < base + 8; y += 1) for (let x = 0; x < 190; x += 1) s.px(x, y, FLOORS[id](x, y - base + 6)); s.slab(-2, base + 7, 194, 10, R.darkwood, { r: 0, light: 0.5 });
  s.put(furniture(id === "lift" ? "office" : id, 1, 2, 2), flip ? 116 : 36, base - 66);
});
function drawRoomSlice(context, id, x, y, w, stage, index, time, flip) {
  const done = index <= stage.floor;
  roomSlice(id, flip).draw(context, x, y - GAP + 16);
  const walk = x + 40 + ((Math.sin(time * 0.8 + index + (flip ? 2 : 0)) + 1) / 2) * (w - 80);
  if (done) drawPerson(context, ["clerk", "archivist", "cook", "analyst"][index % 4], walk, y + 2, time, { cheer: true });
  else drawGoon(context, { id: index, type: ["thug", "bomber", "shield"][(index + (flip ? 1 : 0)) % 3], x: walk, y: y - 14, dir: { x: Math.cos(time * 0.8 + index + (flip ? 2 : 0)) > 0 ? 1 : -1, y: 0 }, state: "walk", target: true, time: 0 }, time);
}

/** O prédio em corte, com a cabine subindo entre dois andares. */
function drawRide(context, width, height, time, stage) {
  const p = Math.min(1, Math.max(0, (stage.phaseTime - 0.5) / 2.6)), ease = p * p * (3 - 2 * p);
  const from = STOPS[stage.floor], to = STOPS[stage.floor + 1], level = from + (to - from) * ease;
  const stuck = TOWER_FLOORS[stage.floor + 1].id === "lift" && p >= 0.92, jolt = stuck ? Math.sin(time * 70) * 4 : 0;
  const floorY = (i) => 285 + (level - i) * GAP, x0 = 200, w = 120;
  px(context, "#12142a", 0, 0, width, height);
  // Andares dos dois lados do poço.
  TOWER_FLOORS.filter((floor) => floor.id !== "lift").forEach((floor, i) => {
    const y = floorY(i);
    if (y < -30 || y - GAP > height) return;
    drawRoomSlice(context, floor.id, 0, y, x0 - 10, stage, i, time, false);
    drawRoomSlice(context, floor.id, x0 + w + 10, y, x0 - 10, stage, i, time, true);
  });
  const roof = floorY(4) - GAP + 12;
  if (roof > 0) { for (let y = 0; y < roof; y += 6) px(context, ["#3c8ad8", "#4c9ce0", "#64b4ec", "#88d0f6"][Math.min(3, Math.floor((y / roof) * 4))], 0, y, width, Math.min(6, roof - y)); for (let i = 0; i < 4; i += 1) smoke(context, 60 + i * 130, roof - 60 - (i % 2) * 34, 17, 0.9); sculpt("tower-roof", 520, 12, (s) => s.slab(-2, 0, 524, 12, R.gold, { r: 0, light: 0.64 })).draw(context, 0, roof - 10); }
  const ground = floorY(0) + 16;
  if (ground < height) { px(context, R.bark[1], 0, ground, width, height - ground); for (let i = 0; i < 26; i += 1) orb(context, hash(i, 1) * width, ground + 10 + hash(i, 2) * 120, 4 + hash(i, 4) * 5, R.bark, 3 + hash(i, 5) * 3); }
  // Poço com trilhos, cabos e o número de cada andar.
  px(context, OUT, x0 - 10, 0, w + 20, height);
  const well = sculpt("tower-well", 132, 120, (s) => { const B = ["#14143a", "#1e1f4c", "#2a2c60", "#383c78", "#505698", "#7a82c0"]; for (let y = 0; y < 120; y += 1) for (let x = 0; x < 132; x += 1) { const r = Math.floor(y / 15), u = (x + (r % 2) * 16) % 33, v = y % 15; s.px(x, y, u < 1 || v < 1 ? B[0] : tone(B, 0.24 + hash(Math.floor((x + (r % 2) * 16) / 33), r) * 0.2 + (v < 3 ? 0.14 : 0))); } for (const x of [6, 120]) { s.slab(x, -3, 7, 126, R.steel, { r: 0, light: 0.6 }); } });
  for (let y = ((level * GAP) % 120) - 120; y < height; y += 120) well.draw(context, x0 - 6, y);
  const top = Math.round(285 - 96 + jolt);
  for (const dx of [-8, 4]) for (let y = -16 + ((level * GAP * 2) % 16); y < top; y += 16) sculpt("tower-cable", 6, 16, (s) => { for (let j = 0; j < 16; j += 1) for (let i = 0; i < 6; i += 1) s.px(i, j, i < 1 || i > 4 ? INK : R.steel[(i + j) % 4 < 2 ? 4 : 2]); }).draw(context, x0 + w / 2 + dx - 1, y);
  context.save();
  context.font = "700 14px Silkscreen, monospace"; context.textAlign = "center"; context.textBaseline = "middle";
  ["T", "2", "3", "4", "5"].forEach((label, i) => { const y = floorY(i) - 118; sculpt(`tower-stop:${i <= stage.floor}`, 32, 30, (s) => { s.slab(1, 1, 30, 28, R.gold, { r: 5, light: 0.62 }); s.slab(5, 5, 22, 20, i <= stage.floor ? R.pine : R.red, { r: 3, light: 0.4 }); }).draw(context, x0 + w / 2 - 16, y - 15); context.fillStyle = "#fff5c4"; context.fillText(label, x0 + w / 2 + 1, y + 1); });
  // Cabine.
  const cx = x0 + 10, cw = w - 20;
  sculpt("tower-cabin", 112, 118, (s) => {
    s.slab(2, 10, 108, 100, R.gold, { r: 4, light: 0.6 }); s.slab(8, 16, 96, 84, R.wood, { r: 2, light: 0.6 }); for (let i = 0; i < 4; i += 1) s.slab(11 + i * 23, 20, 21, 42, R.wood, { r: 2, light: 0.72, out: R.wood[1] }); for (let i = 0; i < 4; i += 1) s.slab(11 + i * 23, 72, 21, 22, R.wood, { r: 2, light: 0.46, out: R.wood[1] });
    s.limb(10, 67, 2.4, 102, 67, 2.4, R.gold); s.slab(3, 98, 106, 12, R.steel, { r: 2, light: 0.62 }); s.block(20, 0, 72, 13, R.gold, { top: 5, r: 4 }); s.ball(56, 4, 6, 4, R.steel);
  }).draw(context, cx - 6, top - 14);
  const lit = !stuck || Math.floor(time * 14) % 3;
  px(context, lit ? "#fffbe0" : "#6a5a40", cx + 28, top + 4, cw - 56, 5);
  if (lit) for (let i = 0; i < 4; i += 1) { context.globalAlpha = 0.12; px(context, "#fff5c4", cx + 28 - i * 7, top + 9 + i * 18, cw - 56 + i * 14, 18); context.globalAlpha = 1; }
  drawCyborg(context, cx + cw / 2, top + 72, characterFor(0), { direction: "down", frame: Math.floor(time * 4), moving: false, mood: stuck ? "crying" : "idle" });
  if (stuck) { questMark(context, cx + cw / 2, top + 28, time); drawSparks(context, x0 + 4, top + 4, time, 4, 8); drawSparks(context, x0 + w - 4, top + 4, time, 4, 8); }
  context.restore();
  if (stuck && Math.floor(time * 10) % 2) { context.globalAlpha = 0.18; px(context, "#ff2a3c", 0, 0, width, height); context.globalAlpha = 1; }
  // Cortina que abre e fecha a cena, como as portas do elevador.
  const shut = stage.phaseTime < 0.4 ? 1 - stage.phaseTime / 0.4 : stage.phaseTime > 3.2 ? (stage.phaseTime - 3.2) / 0.4 : 0;
  drawCurtain(context, width, height, Math.min(1, shut));
}
function drawCurtain(context, width, height, shut) {
  const half = Math.round((width / 2) * shut);
  if (half <= 0) return;
  const door = sculpt("tower-curtain", 262, 442, (s) => { s.slab(0, -2, 262, 446, R.steel, { r: 0, light: 0.5 }); for (let i = 0; i < 4; i += 1) { s.slab(18, 16 + i * 106, 226, 92, R.steel, { r: 5, light: 0.58, out: R.steel[1] }); for (const x of [26, 236]) for (const y of [24, 100]) s.ball(x, y + i * 106, 2.4, 2.4, R.gold); } s.rect(250, 0, 3, 442, R.steel[5]); });
  door.draw(context, half - 262, 0); door.draw(context, width - half, 0, { flip: true });
}

// ------------------------------------------------------------------ iluminação

function floorLights(stage, time, still) {
  const lights = [{ x: stage.player.x, y: stage.player.y - 4, r: 120, p: 1 }, { x: 260, y: 20, r: 110, p: 0.8 }];
  for (const goon of stage.goons) if (goon.alive && goon.state !== "drop") lights.push({ x: goon.x, y: goon.y - 8, r: 62, p: 0.7 });
  for (const bomb of stage.bombs) lights.push({ x: (bomb.x + 0.5) * T, y: (bomb.y + 0.5) * T, r: 66, p: still ? 0.6 : 0.55 + Math.sin(time * 12) * 0.12 });
  for (const blast of stage.blasts) lights.push({ x: (blast.x + 0.5) * T, y: (blast.y + 0.5) * T, r: 80, p: 1 });
  if (stage.floorId === "lift") { for (const [x, y] of [[140, 100], [380, 100], [140, 340], [380, 340]]) lights.push({ x, y, r: 150, p: 0.7 }); return lights; }
  if (stage.cleared) lights.push({ x: 260, y: 220, r: 700, p: Math.min(1.4, stage.phaseTime * 2) });
  if (stage.hostage && !stage.hostage.freed) lights.push({ x: (stage.hostage.x + 0.5) * T, y: (stage.hostage.y + 0.5) * T, r: 60, p: 0.8 });
  for (const x of [2, 4, 8, 10]) for (const y of [2, 5, 8]) lights.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, r: 78, p: 0.5 });
  if (stage.laser?.on) for (const beam of LASER_GROUPS[stage.laser.group]) for (let i = 1; i < 12; i += 1) lights.push(beam.row !== undefined ? { x: (i + 0.5) * T, y: (beam.row + 0.5) * T, r: 60, p: 0.8 } : { x: (beam.col + 0.5) * T, y: (i + 0.5) * T, r: 60, p: 0.8 });
  return lights;
}

/** Luz de cada andar, poeira, tremores e as cenas do elevador. */
export function drawTowerAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const { phase, phaseTime, floorId: id, boss } = stage;
  if (phase === "ride") { drawRide(context, width, height, reducedMotion ? 0 : time, stage); return; }
  if (id === "servers") paintDarkness(context, width, height, floorLights(stage, time, reducedMotion), { maxDark: 0.6, tint: [6, 10, 40] });
  else if (id === "lift") paintDarkness(context, width, height, floorLights(stage, time, reducedMotion), { maxDark: 0.62, tint: [20, 6, 24] });
  else {
    // Luz do dia entrando pelas janelas do fundo.
    for (const x of [46, 146, 316, 416]) for (let i = 0; i < 9; i += 1) { context.globalAlpha = 0.07; px(context, "#fff5c4", x + i * 5, 42 + i * 14, 58, 14); }
    context.globalAlpha = 1;
  }
  if ((phase === "arrive" || phase === "meet") && phaseTime < 0.4) drawCurtain(context, width, height, 1 - phaseTime / 0.4);
  if (reducedMotion) return;
  for (let i = 0; i < 12; i += 1) {
    const x = (hash(i, 5) * 700 + Math.sin(time * 0.6 + i) * 22 + time * 4) % width, y = height - ((time * (5 + hash(i, 4) * 7) + hash(i, 7) * 600) % height);
    px(context, "rgba(255,248,220,.4)", x, y, 2, 2);
  }
  // Trombadas do chefe e o tranco do elevador sacodem a tela.
  const slam = stage.shocks.find((shock) => shock.hit);
  const since = id === "lift" && phase === "arrive" ? phaseTime : slam ? slam.age - 1.05 : ["hurt", "dizzy"].includes(boss.state) && boss.active ? boss.time : -1;
  const force = since >= 0 && since < 0.5 ? (0.5 - since) * 12 : 0;
  if (force) shakeScreen(context, width, height, Math.round(Math.sin(time * 70) * force), Math.round(Math.cos(time * 57) * force));
}

// O tremor copia a cena para um canvas à parte antes de redesenhá-la deslocada.
let shakeCopy = null;
function shakeScreen(context, width, height, dx, dy) {
  shakeCopy ??= document.createElement("canvas");
  if (shakeCopy.width !== width || shakeCopy.height !== height) { shakeCopy.width = width; shakeCopy.height = height; }
  shakeCopy.getContext("2d").drawImage(context.canvas, 0, 0, width, height, 0, 0, width, height);
  context.drawImage(shakeCopy, dx, dy);
}

// ------------------------------------------------------------------ lista lateral

export function towerIconCanvas(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 56; canvas.height = 64;
  const context = canvas.getContext("2d");
  if (type === "hostage") drawPerson(context, "clerk", 28, 60, 0.3); else drawGoon(context, { id: 1, type, x: 28, y: 46, dir: { x: 0, y: 1 }, state: "walk", target: null, time: 0 }, 0.3);
  return canvas;
}

// ------------------------------------------------------------------ a torre e o porteiro, vistos da cidade

/** O porteiro da Torre Ampéria. `calling` balança os braços e grita por socorro. */
export function drawDoorman(context, x, y, time, { attention = false, calling = false, callText = "", talking = false, salute = false } = {}) {
  const { cx, top } = drawPerson(context, "doorman", x, y, time, { talking, cheer: calling, scared: calling, raised: calling ? "both" : salute ? "right" : "" });
  if (calling) {
    for (let i = 0; i < 2; i += 1) { const fall = (time * 22 + i * 8) % 14; px(context, "#7cf0ff", cx + (i ? 13 : -15), top + 2 + fall, 2, 4); }
    if (callText) speech(context, cx, top - 8, callText);
  } else if (salute) { px(context, OUT, cx + 8, top + 11, 11, 7); px(context, "#ffffff", cx + 9, top + 12, 8, 4); px(context, OUT, cx + 12, top + 17, 8, 16); px(context, "#a8243c", cx + 14, top + 17, 4, 14); }
  if (attention && !calling) questMark(context, x, top - 6, time);
}

/**
 * A torre sitiada, num canvas de 160×500 alinhado ao canto de cima da arte do prédio: janelas em
 * alerta, sombras de capangas, a faixa da Krant e a barricada na porta.
 */
export function drawCitySiege(context, time) {
  const mid = 77;
  for (let i = 0; i < 7; i += 1) for (const [k, x] of [[0, 18], [1, 114]]) {
    const y = 182 + i * 30, on = Math.sin(time * 5 + i * 0.9 + k * 2) > 0;
    context.globalAlpha = on ? 0.62 : 0.28; px(context, "#ff3a4a", x + 2, y + 2, 20, 18); context.globalAlpha = 1;
    // Sombra de chapéu-coco andando atrás do vidro.
    if ((i + k) % 2) continue;
    const walk = x + 2 + ((time * 7 + i * 11 + k * 5) % 30) - 8;
    context.save(); context.beginPath(); context.rect(x + 2, y + 2, 20, 18); context.clip();
    px(context, OUT, walk + 2, y + 6, 8, 4); px(context, OUT, walk, y + 9, 12, 2); px(context, OUT, walk + 3, y + 10, 6, 5); px(context, OUT, walk, y + 14, 12, 8);
    context.restore();
  }
  // Faixa vermelha pendurada pela Krant.
  const sway = Math.round(Math.sin(time * 1.6) * 2);
  sculpt(`siege-banner:${sway}`, 56, 92, (s) => {
    s.shape(6, 5, 50, 90, (x, y) => { const lean = sway * ((y - 5) / 80), edge = 80 - (Math.abs(((x + 60) % 12) - 6) < 3 ? 0 : 5); return Math.abs(x - 28 - lean) < 17 && y < edge + 5; }, (x, y) => 0.62 + Math.sin((x - sway) * 0.42 + y * 0.03) * 0.18, R.red);
    s.slab(17 + sway * 0.5, 24, 23, 25, R.cream, { r: 3, light: 0.84 }); krantK(s, Math.round(23 + sway * 0.5), 31); s.limb(6, 4, 2.4, 50, 4, 2.4, R.wood); for (const x of [6, 50]) s.ball(x, 4, 3.4, 3.4, R.gold);
  }).draw(context, mid - 28, 205);
  // Tábuas pregadas na porta.
  sculpt("siege-boards", 60, 40, (s) => { for (const [a, b] of [[8, 13], [26, 21], [18, 34]]) { s.poly([[4, a - 4], [56, b - 4], [55, b + 4], [5, a + 5]], R.wood, (x, y) => 0.76 - (y - Math.min(a, b) + 4) / 40); s.line(9, a, 50, b, R.wood[2]); s.ball(9, a + 1, 1.4, 1.4, R.steel, { shine: false }).ball(51, b, 1.4, 1.4, R.steel, { shine: false }); } }).draw(context, mid - 30, 442);
}

/** A torre com o raio, para os ícones da missão. */
export const TOWER_ICON = Object.freeze({
  rows: [
    "......k......", ".....kyk.....", ".....kgk.....", "...kkkgkkk...", "..kwwwwwwwk..", "..kwbwwwbwk..", "..kwwwgwwwk..", "..kwbggwbwk..",
    "..kwwgggwwk..", "..kwbwggbwk..", "..kwwwgwwwk..", ".kgggggggggk.", ".kwwbkkkbwwk.", ".kwwwkykwwwk.", "kkkkkkkkkkkkk",
  ],
  colors: { k: OUT, w: MARBLE[3], g: GOLD[2], y: GOLD[4], b: "#5eb1e2" },
});
