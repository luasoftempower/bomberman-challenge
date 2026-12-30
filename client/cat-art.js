// Arte da missão "O Gato Eletrizado": a Dona Celeste e o gato Fiapo (na cidade e na fase)
// e a plataforma no alto da rede elétrica. Mesma escala das outras fases: tiles de 40 px,
// "pixels" de 2 px, luz de cima à esquerda e contorno escuro.
// A cena é um fim de tarde lá no alto: chapa metálica fria, céu quente e a cidade lá embaixo.
import { CRATE, EMPTY, TILE_SIZE, WALL } from "../shared/constants.js";
import { drawHeart, drawNpc, faceOf, questMark } from "./people.js";
import { pixelEllipse, speech } from "./plaza-art.js";
import { bolt as drawBolt, disc, dizzy, glow, orb as drawOrb, smoke, sparks, warnTile } from "./fx.js";
import { floor, layer, piece, place, plateFloor } from "./props.js";
import { INK, R, castShadow, hash as rand, noise, sculpt } from "./sculpt.js";

const T = TILE_SIZE;
const OUT = INK;

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
// ------------------------------------------------------------------ Fiapo, o gato

const FUR = ["#5a2018", "#93391c", "#c85e22", "#f0903a", "#ffb866", "#ffe2a8"];
/** O gato sentado de frente: orelhas, listras, focinho branco, peito e patinhas. `mood` muda os olhos e a boca. */
function paintCat(s, mood) {
  const cx = 18;
  s.limb(cx, 30, 8.5, cx, 24, 7, FUR);
  s.shape(cx - 5, 22, cx + 5, 37, (x, y) => ((x - cx) / 4.8) ** 2 + ((y - 29) / 8) ** 2 <= 1, (x) => 0.86 - (x - cx + 5) / 40, R.cream, { out: null });
  for (const side of [-1, 1]) { s.ball(cx + side * 6, 36.4, 3.6, 2.4, R.cream, { shine: false }); s.line(cx + side * 9, 26, cx + side * 6, 27, FUR[1]).line(cx + side * 9, 30, cx + side * 6, 30, FUR[1]); }
  for (const side of [-1, 1]) {
    s.poly([[cx + side * 12, 13], [cx + side * 11, 2], [cx + side * 3, 7]], FUR, side < 0 ? 0.72 : 0.5);
    s.poly([[cx + side * 10, 10], [cx + side * 9.6, 5.4], [cx + side * 6, 8]], R.pink, 0.75, { out: null });
  }
  s.ball(cx, 14, 13, 9.5, FUR, { power: 2.3, shine: false });
  for (const dx of [-3, 0, 3]) s.line(cx + dx, 5, cx + dx, dx ? 7 : 9, FUR[1]);
  for (const side of [-1, 1]) { s.line(cx + side * 12, 13, cx + side * 9, 14, FUR[1]).line(cx + side * 11, 17, cx + side * 9, 17, FUR[1]); }
  s.shape(cx - 7, 14, cx + 7, 23, (x, y) => ((x - cx) / 6.4) ** 2 + ((y - 19) / 4) ** 2 <= 1, (x) => 0.94 - (x - cx + 6) / 46, R.cream, { out: null });
  s.rect(cx - 1, 16, 3, 1, R.pink[2]).px(cx, 17, R.pink[1]);
  for (const side of [-1, 1]) {
    const ex = cx + side * 6;
    if (mood === "calm") s.path([[ex - 2, 14], [ex, 12], [ex + 2, 14]], INK);
    else if (mood === "tired") s.line(ex - 2, 14, ex + 2, 14, INK).line(ex - 2, 13, ex + 2, 13, FUR[1]);
    else { s.ball(ex, 13, mood === "scared" ? 3.6 : 3, mood === "scared" ? 3.8 : 3.2, mood === "scared" ? R.white : R.moss, { bias: 0.25, shine: false }); s.rect(ex - (mood === "scared" ? 0 : 1), 12, mood === "scared" ? 1 : 2, mood === "scared" ? 2 : 4, INK).px(ex - 1, 12, "#ffffff"); }
  }
  if (mood === "scared") { s.ball(cx, 20, 2.4, 2, R.red, { shine: false }); s.px(cx - 1, 19, "#fff").px(cx + 1, 19, "#fff"); } else s.path([[cx - 2, 19], [cx, 18], [cx + 2, 19]], INK);
  s.slab(cx - 7, 22, 14, 3, R.cyan, { r: 1, light: 0.62, out: null }); s.ball(cx, 25, 2.2, 2.2, R.gold);
}
const catPiece = (mood) => sculpt(`cat-${mood}`, 37, 40, (s) => paintCat(s, mood));
/** Rosto do Fiapo, para ícones. */
export const CAT_FACE = (() => {
  const piece = catPiece("open"), colors = {}, names = new Map();
  const rows = Array.from({ length: 26 }, (_, y) => Array.from({ length: 32 }, (_, x) => {
    const k = (y * piece.width + x + 2) * 4, d = piece.data;
    if (!d[k + 3]) return ".";
    const color = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`;
    if (!names.has(color)) { names.set(color, String.fromCharCode(0x4e00 + names.size)); colors[names.get(color)] = color; }
    return names.get(color);
  }).join(""));
  return Object.freeze({ rows, colors });
})();

function drawTail(context, x, y, time, puffed) {
  const frame = Math.floor(time * (puffed ? 14 : 5)) % 4;
  sculpt(`cat-tail-${puffed}-${frame}`, 36, 42, (s) => {
    const wave = [0, 2, 0, -2][frame], fat = puffed ? 5 : 2.8;
    s.limb(6, 34, fat, 14, 32, fat, FUR, { out: null }); s.limb(14, 32, fat, 19, 22, fat, FUR, { out: null }); s.limb(19, 22, fat, 20 + wave, 10, fat * 0.9, FUR, { out: null });
    s.ball(20 + wave, 9, fat, fat, R.cream, { shine: false, out: null });
    s.outline();
  }).draw(context, x + 1, y - 38);
}

/**
 * O gato com as patas em (x, y). `mood`: calm, open, scared ou tired. `charge` (0–1) arrepia o
 * pelo e solta faíscas; `hearts` mostra corações.
 */
export function drawCat(context, x, y, time, { mood = "open", charge = 0, hearts = false, shadow = true } = {}) {
  const shiver = charge > 0.3 ? Math.round(Math.sin(time * 46)) : 0;
  const breathe = charge > 0.3 ? 0 : Math.floor(time * 1.6) % 2;
  const cx = Math.round(x) + shiver, bottom = Math.round(y);
  const image = catPiece(mood);
  const top = bottom - image.height;
  if (shadow) pixelEllipse(context, x, bottom, 15, 3, "rgba(8,6,26,.45)");
  drawTail(context, cx, bottom, time, charge > 0.3);
  if (charge > 0.3) {
    // Pelo arrepiado: tufos em volta do corpo, com a ponta clara.
    const spikes = 18;
    for (let i = 0; i < spikes; i += 1) {
      const a = (i / spikes) * Math.PI * 2;
      const jitter = Math.floor(time * 12 + i * 3) % 3;
      for (let step = 0; step < 4; step += 1) {
        const r = 12 + step * 2 + (step === 3 ? jitter : 0);
        const size = 7 - step * 2;
        const sx = cx + Math.cos(a) * r, sy = bottom - 17 + Math.sin(a) * (r + 1);
        px(context, step === 3 ? "#fff6a8" : step === 2 ? "#ffc078" : "#f0943c", sx - size / 2, sy - size / 2, Math.max(2, size), Math.max(2, size));
      }
    }
  }
  image.draw(context, cx - 18, top - breathe + 1);
  if (charge > 0) drawStatic(context, cx, bottom - 16, time, 3 + Math.round(charge * 5), 20 + charge * 5);
  if (hearts) {
    for (let i = 0; i < 3; i += 1) {
      const p = (time * 0.6 + i / 3) % 1;
      context.globalAlpha = 1 - p;
      drawTinyHeart(context, x - 14 + i * 13 + Math.sin(time * 3 + i) * 3, top - 4 - p * 20);
      context.globalAlpha = 1;
    }
  }
}

function drawTinyHeart(context, x, y) {
  drawHeart(context, x, y + 12);
}

/** Faísquinhas de estática girando em volta de um ponto. */
const drawStatic = (context, cx, cy, time, amount, radius) => sparks(context, cx, cy, time * 0.8, { amount, radius });

/** O Fiapo agarrado no topo de um poste da cidade: medroso, soltando faíscas e, às vezes, miando. */
export function drawPoleCat(context, x, y, time, { meow = false, meowText = "" } = {}) {
  glow(context, x, y - 16, 34, "#ffe14d", 0.36 + Math.sin(time * 6) * 0.1);
  drawCat(context, x, y, time, { mood: "scared", charge: 0.6, shadow: false });
  if (!meow) return;
  speech(context, x, y - 48, meowText);
}

// ------------------------------------------------------------------ Dona Celeste

/** Rosto da Dona Celeste, para o retrato da caixa de diálogo. */
export const LADY_FACE = faceOf("lady");

/**
 * Dona Celeste com os pés em (x, y). `attention` mostra o "!" de missão; `worried` faz ela olhar
 * em volta chamando; `withCat` põe o Fiapo aos pés dela.
 */
export function drawCatLady(context, x, y, time, { attention = false, worried = false, withCat = false, talking = false } = {}) {
  const sway = worried ? Math.round(Math.sin(time * 2.2) * 2) : 0;
  const { cx, top, headY } = drawNpc(context, "lady", x + sway, y, time, { talking, raised: worried && time % 4 < 2 ? "left" : "" });
  if (worried && Math.floor(time * 2) % 3 === 0) { px(context, "#2a8ad0", cx + 14, headY - 10, 3, 5); px(context, "#c2f6ff", cx + 14, headY - 10, 1, 3); }
  if (withCat) drawCat(context, x + 30, y + 2, time, { mood: "calm", hearts: Math.floor(time / 3) % 2 === 0 });
  if (attention) questMark(context, x, top - 10, time);
}

// ------------------------------------------------------------------ plataforma (camada fixa)

const DECK = plateFloor(["#1c1c46", "#2a2c5c", "#393e74", "#4b538c", "#6a76ae", "#a2b0dc"], { seed: 5, light: 0.4, vary: 0.05 });

/** Isolador de cerâmica: discos empilhados com a ponta de metal. */
const insulator = () => piece("cat-insulator", (s) => {
  s.block(7, 56, 34, 13, R.steel, { top: 6, r: 3 }); for (const x of [11, 35]) s.ball(x, 60, 1.6, 1.4, R.gold, { shine: false });
  for (const [y, r] of [[45, 17], [38, 16], [31, 15]]) { s.drum(24, y, r, 13, R.red, { ry: 5.4, topLight: 0.62 }); s.shape(24 - r, y, 24 + r, y + 11, (a, b) => ((a - 24) / r) ** 2 + ((b - y - 5.4) / 5.4) ** 2 <= 1 && ((a - 24) / (r - 3)) ** 2 + ((b - y - 5.4) / 3.9) ** 2 >= 1 && a < 24, () => 0.94, R.red, { out: null }); }
  s.drum(24, 25, 8, 12, R.steel, { ry: 3.4 }); s.px(20, 28, "#ffffff").px(21, 27, "#ffffff");
});
/** Carretel de cabo. */
const spool = () => piece("cat-spool", (s) => {
  s.drum(24, 48, 18, 20, R.wood, { ry: 7 });
  s.drum(24, 36, 12, 24, R.blue, { ry: 5 }); for (let i = 0; i < 6; i += 1) s.shape(10, 40 + i * 3, 38, 50 + i * 3, (a, b) => { const v = (a - 24) / 12.4; return Math.abs(v) <= 1 && Math.abs(b - 42 - i * 3 - Math.sqrt(1 - v * v) * 4.4) < 1; }, (a) => 0.95 - Math.abs(a - 19) / 20, R.cyan, { out: null });
  s.drum(24, 27, 18, 19, R.wood, { ry: 7 }); s.ball(24, 34, 4.4, 2, R.iron, { shine: false }); for (const [x, y] of [[13, 34], [35, 34], [24, 29], [24, 39]]) s.px(x, y, R.steel[5]).px(x + 1, y + 1, R.wood[0]);
  s.limb(36, 53, 1.6, 43, 62, 1.4, R.cyan); s.limb(43, 62, 1.4, 38, 67, 1.4, R.cyan);
});
/** Caixa de papelão com um novelo de lã em cima. */
const yarnBox = () => piece("cat-yarn", (s) => {
  const card = ["#5a3030", "#8a5040", "#b87a50", "#dca468", "#f4c888", "#ffecb8"];
  s.block(6, 38, 36, 30, card, { top: 12, r: 2, light: 0.5 }); s.rect(21, 38, 6, 30, card[5]).rect(26, 38, 1, 30, card[2]); s.poly([[6, 39], [2, 46], [11, 49], [15, 41]], card, 0.8); s.poly([[42, 39], [46, 46], [37, 49], [33, 41]], card, 0.5);
  s.ball(23, 34, 13, 12, R.pink); for (const [a, b] of [[-0.6, 1], [0.2, 1], [0.9, 0.6]]) for (let i = -10; i <= 10; i += 1) { const x = 23 + i * b * 0.9 + a * 3, y = 34 + Math.sin(i / 5 + a * 3) * 4 + i * a * 0.6; if (((x - 23) / 12) ** 2 + ((y - 34) / 11) ** 2 < 0.9) s.px(x, y, i % 3 ? R.pink[1] : R.pink[2]).px(x, y - 1, R.pink[5]); }
  s.path([[34, 40], [38, 46], [36, 53], [40, 59], [44, 60]], R.pink[2]).path([[35, 40], [39, 46], [37, 53], [41, 59]], R.pink[4]);
  s.ball(14, 58, 1.6, 1.4, card, { bias: -0.4, shine: false, out: null }); for (const [x, y] of [[11, 55], [14, 54], [17, 55]]) s.px(x, y, card[1]);
});

/** Disjuntor: armário amarelo com raio, alavanca e luz (a luz é animada). */
const fuseBox = () => piece("cat-fuse", (s) => {
  s.block(6, 26, 36, 42, R.gold, { top: 9, r: 4, light: 0.56 });
  s.slab(11, 38, 17, 21, R.cream, { r: 2, light: 0.78, out: R.gold[0] }); s.poly([[21, 40], [14, 50], [19, 50], [17, 58], [26, 47], [21, 47], [24, 40]], R.red, 0.62);
  s.slab(32, 38, 6, 20, R.iron, { r: 2, light: 0.3 }); s.limb(35, 50, 1.6, 35, 42, 1.6, R.steel); s.ball(35, 40, 3, 3, R.red);
  for (let i = 0; i < 6; i += 1) s.poly([[7 + i * 6, 67], [10 + i * 6, 61], [13 + i * 6, 61], [10 + i * 6, 67]], R.iron, 0.2, { out: null });
  for (const x of [10, 37]) s.ball(x, 31, 1.6, 1.4, R.steel, { shine: false });
});
const burntBox = () => piece("cat-fuse-burnt", (s) => {
  s.ball(24, 60, 21, 10, ["#0c0818", "#14102a", "#1e1838", "#2a2448", "#3a3458", "#54506c"], { out: null, shine: false });
  s.poly([[8, 67], [7, 52], [13, 55], [17, 47], [22, 54], [28, 49], [33, 55], [40, 51], [40, 67]], ["#2c1a24", "#4c2c28", "#74481f", "#a06c20", "#c8943a", "#f0c868"], (x, y) => 0.7 - (y - 47) / 50 - (x - 8) / 120); s.limb(20, 55, 1, 17, 43, 0.8, R.cyan); s.limb(29, 55, 1, 34, 44, 0.8, R.red); s.path([[12, 60], [18, 63], [24, 59], [31, 64]], INK);
});

const isTransformer = (x, y) => x >= 5 && x <= 7 && y >= 4 && y <= 6;

/** O transformador (3×3 casas): carcaça com aletas, bobinas de cobre e a placa de alta tensão. */
const transformer = () => sculpt("cat-transformer", 128, 142, (s) => {
  const shell = ["#17284c", "#234268", "#336284", "#4c88a0", "#84bcc4", "#d4f4e8"], x = 4, y = 20;
  s.block(x, y, 120, 118, shell, { top: 82, r: 8, light: 0.42, topLight: 0.6 });
  s.slab(x + 12, y + 12, 96, 60, shell, { r: 7, light: 0.42, out: shell[1] }); s.slab(x + 26, y + 20, 68, 44, shell, { r: 6, light: 0.52, out: shell[1] });
  for (let i = 0; i < 4; i += 1) s.rect(x + 36, y + 30 + i * 7, 48, 2, shell[1]).rect(x + 36, y + 32 + i * 7, 48, 1, shell[5]);
  for (let i = 0; i < 12; i += 1) { const fx = x + 5 + i * 9.6; s.slab(fx, y + 87, 6, 27, shell, { r: 2, light: 0.56, out: shell[0] }); }
  s.slab(x + 38, y + 87, 44, 28, R.gold, { r: 4, light: 0.76 }); s.poly([[x + 60, y + 90], [x + 52, y + 111], [x + 70, y + 111]], R.iron, 0.12, { out: null }); s.poly([[x + 61, y + 94], [x + 57, y + 103], [x + 61, y + 103], [x + 59, y + 109], [x + 65, y + 101], [x + 61, y + 101], [x + 63, y + 95]], R.gold, 0.9, { out: null });
  for (const [bx, by] of [[17, 26], [103, 26], [17, 72], [103, 72]]) {
    const cx = x + bx, cy = y + by; s.drum(cx, cy - 6, 13, 14, shell, { ry: 5 });
    for (let i = 0; i < 4; i += 1) s.drum(cx, cy - 13 - i * 5, 11, 11, i % 2 ? R.copper : R.gold, { ry: 4.4 });
    s.ball(cx, cy - 31, 6, 5, R.white);
  }
  for (const [a, b] of [[8, 8], [112, 8], [8, 76], [112, 76]]) s.ball(x + a, y + b, 2.4, 2.2, R.steel);
});

/** Volta da plataforma: o céu do entardecer em cima, a cidade lá embaixo e o guarda-corpo. */
const edges = (width, height) => sculpt(`cat-edges:${width}`, width, height, (s) => {
  const sky = ["#2a1a5e", "#4c2678", "#7c3488", "#b84c84", "#ee7470", "#ffaa62", "#ffd98a"];
  for (let y = 0; y < T; y += 1) for (let x = 0; x < width; x += 1) { const v = (y / 36) * 6.4 + (noise(x / 40, y / 7, 3) - 0.5) * 1.7 + ((x + y) % 2 ? 0.2 : -0.2); s.px(x, y, sky[Math.max(0, Math.min(6, Math.floor(v)))]); }
  s.ball(396, 26, 13, 13, R.gold, { out: null, bias: 0.3, shine: false });
  for (const [x, y, w] of [[60, 13, 26], [170, 8, 34], [300, 15, 22], [462, 10, 30]]) for (let i = 0; i < 4; i += 1) s.ball(x + (i - 1.5) * w * 0.3, y + (i % 2), w * 0.24, 2.6, ["#7c3488", "#a84c8c", "#d86c8c", "#f89890", "#ffc09c", "#ffe8b8"], { out: null, shine: false });
  // Prédios distantes, em duas camadas.
  for (const [seed, color, light, base] of [[1, "#5a2a74", "#8a3c84", 0], [2, "#2e1a56", "#4c2a70", 1]]) for (let x = -6, i = 0; x < width; i += 1) {
    const w = 12 + Math.floor(rand(i, seed) * 18), h = 8 + Math.floor(rand(i, seed + 4) * (base ? 13 : 22)); s.rect(x, 40 - h, w, h, color).rect(x, 40 - h, 1, h, light).rect(x, 40 - h, w, 1, light); if (rand(i, 9 + seed) > 0.6) s.line(x + w / 2, 40 - h - 5, x + w / 2, 40 - h, color);
    if (base) for (let wy = 43 - h; wy < 38; wy += 4) for (let wx = x + 3; wx < x + w - 3; wx += 4) if (rand(wx, wy) > 0.45) s.rect(wx, wy, 2, 2, rand(wx, wy + 1) > 0.3 ? "#ffd06a" : "#7cf0ff");
    x += w + (rand(i, seed + 7) > 0.7 ? 4 : 0);
  }
  // Telhados e ruas acesas, vistos do alto, dos lados e embaixo.
  for (let y = T; y < height; y += 1) for (let x = 0; x < width; x += 1) if (x < T || x >= width - T || y >= height - T) s.px(x, y, "#160f38");
  for (let gy = T - 4, r = 0; gy < height; gy += 25, r += 1) for (let gx = -4 + (r % 2) * 9; gx < width; gx += 29) {
    if (gx > 24 && gx < width - T - 8 && gy < height - T - 6) continue;
    const n = rand(gx, gy), ramp = [["#1a1240", "#251a54", "#35276c", "#483686", "#6a54a8", "#a48cd4"], ["#24123e", "#3a1c50", "#542a62", "#743c74", "#a05a8c", "#e098b0"], ["#121c44", "#1a2c5c", "#264276", "#365c90", "#5a88b0", "#a0d0e0"]][Math.floor(n * 3)];
    s.block(gx, gy, 24, 21, ramp, { top: 14, r: 1, light: 0.24, topLight: 0.4 }); if (n > 0.4) s.slab(gx + 5, gy + 3, 8, 6, ramp, { r: 1, light: 0.6, out: ramp[0] }); for (let i = 0; i < 4; i += 1) if (rand(gx + i, gy + 2) > 0.4) s.rect(gx + 4 + i * 5, gy + 16, 2, 3, "#ffcf6a"); if (n > 0.75) s.ball(gx + 18, gy + 5, 2, 2, R.red, { shine: false });
  }
  for (let y = T; y < height - T; y += 1) for (let x = T; x < width - T; x += 1) s.erase(x, y);
  // Laje da plataforma e guarda-corpo laranja.
  s.slab(T - 7, height - T, width - T * 2 + 14, 9, R.steel, { r: 2, light: 0.62 }); s.slab(T - 7, T - 5, 7, height - T * 2 + 8, R.steel, { r: 1, light: 0.62 }); s.slab(width - T, T - 5, 7, height - T * 2 + 8, R.steel, { r: 1, light: 0.44 }); s.slab(T - 7, T - 5, width - T * 2 + 14, 5, R.steel, { r: 1, light: 0.72 });
  const L = T - 9, Rr = width - T + 9, top = T - 18, low = height - T + 18;
  for (let x = L; x <= Rr + 1; x += (Rr - L) / 6) { s.limb(x, top, 2, x, T - 3, 2, R.copper); s.limb(x, height - T + 3, 2, x, low, 2, R.copper); }
  s.limb(L, top, 2.4, L, low, 2.4, R.copper); s.limb(Rr, top, 2.4, Rr, low, 2.4, R.copper); s.limb(L, top, 2.4, Rr, top, 2.4, R.copper); s.limb(L, low, 2.4, Rr, low, 2.4, R.copper);
  for (const x of [L, Rr]) for (const y of [top, low]) s.ball(x, y, 4, 4, R.gold);
});

/** Camada fixa: plataforma, isoladores, caixas, disjuntores inteiros e o transformador. */
export function drawCatStatic(context, grid, columns, rows, fuses = []) {
  const width = columns * T, height = rows * T;
  floor(context, width, height, DECK, "cat");
  const each = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) if (!isTransformer(x, y)) paint(grid[y * columns + x], x * T, y * T, x, y); };
  const loose = (x, y) => !fuses.some((fuse) => fuse.x === x && fuse.y === y);
  context.fillStyle = "rgba(14,6,44,.34)"; context.fillRect(T, T, width - T * 2, 6);
  each((tile, left, top) => { if (tile !== EMPTY) castShadow(context, left + 24, top + 35, 21, 7, 0.4); });
  castShadow(context, 6.5 * T + 5, 7 * T - 4, 68, 13, 0.42);
  edges(width, height).draw(context, 0, 0);
  each((tile, left, top, x, y) => {
    if (y === 4 && x === 1) layer(context, transformer(), 5 * T - 4, 4 * T - 20, 4 * T);
    if (tile === WALL) place(context, insulator(), left, top);
    else if (tile === CRATE && loose(x, y)) place(context, hash(x * 5 + 2, y * 11 + 3) > 0.45 ? spool() : yarnBox(), left, top);
  });
}

// ------------------------------------------------------------------ cabos, avisos e descargas (por baixo do jogador)

/** Do meio de uma casa até o meio da vizinha. */
function cableSegment(context, color, a, b, thickness) {
  const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), half = thickness / 2;
  px(context, color, x0 * T + 20 - half, y0 * T + 20 - half, Math.abs(a.x - b.x) * T + thickness, Math.abs(a.y - b.y) * T + thickness);
}

function drawLine(context, line, time) {
  const first = line.path[0];
  // O começo do cabo encosta na parede do transformador.
  const start = { x: (Math.max(5, Math.min(7, first.x)) + first.x) / 2, y: (Math.max(4, Math.min(6, first.y)) + first.y) / 2 };
  const points = [start, ...line.path, line.fuse];
  const each = (color, thickness) => { for (let i = 1; i < points.length; i += 1) cableSegment(context, color, points[i - 1], points[i], thickness); };
  const flicker = line.warn > 0 && Math.floor(time * (8 + line.warn * 10)) % 2 === 0;
  if (line.warn > 0) each(`rgba(255,225,77,${(0.1 + line.warn * 0.22).toFixed(2)})`, 26);
  each(OUT, 12);
  each(line.alive ? "#2d3358" : "#26263a", 8);
  each(!line.alive ? "#33334a" : flicker ? "#ffe14d" : "#1f86a8", 4);
  if (line.alive && !flicker) each("#8cf0ff", 1);
  // Presilhas.
  for (const point of line.path) { drawOrb(context, point.x * T + 20, point.y * T + 20, 8, line.alive ? R.steel : R.iron); drawOrb(context, point.x * T + 20, point.y * T + 20, 3, flicker ? R.gold : line.alive ? R.cyan : R.iron); }
}

export function drawCatFloor(context, stage, time) {
  if (!stage) return;
  for (const line of stage.lines) {
    drawLine(context, line, time);
    const left = line.fuse.x * T, top = line.fuse.y * T;
    if (line.alive) {
      fuseBox().draw(context, left - 4, top - 28);
      const on = line.warn > 0 ? Math.floor(time * 12) % 2 : Math.floor(time * 2) % 2;
      drawOrb(context, left + 20, top + 3, 3, on ? R.moss : R.pine); if (on) glow(context, left + 20, top + 3, 10, "#7dffcf", 0.6);
    } else {
      // Base queimada, com fumaça.
      burntBox().draw(context, left - 4, top - 28);
      for (let i = 0; i < 2; i += 1) { const p = (time * 0.5 + line.fuse.x * 0.3 + i * 0.5) % 1; smoke(context, left + 20 + Math.sin(p * 5) * 4, top + 18 - p * 28, 3 + p * 5, 0.5 * (1 - p), R.slate); }
    }
    // Pulso: um clarão com raios correndo pelo cabo.
    line.pulse.forEach((tile, index) => {
      glow(context, tile.x * T + 20, tile.y * T + 20, 30, "#4ff3ff", 0.9);
      disc(context, tile.x * T + 20, tile.y * T + 20, 8, "#ffffff", 7);
      drawBolt(context, tile.x * T + 3, tile.y * T + 5 + index * 8, tile.x * T + 37, tile.y * T + 34 - index * 8, line.id * 9 + index, time);
    });
  }
  // Casas que vão levar a descarga do gato.
  for (const tile of stage.danger) {
    warnTile(context, tile, tile.warn, time, "255,204,61");
  }
  for (const zap of stage.zaps) {
    const fade = 1 - zap.age / zap.life;
    zap.tiles.forEach((tile, index) => {
      px(context, `rgba(159,252,255,${(0.25 + fade * 0.4).toFixed(2)})`, tile.x * T, tile.y * T, T, T);
      drawBolt(context, zap.from.x * T + 20, zap.from.y * T + 8, tile.x * T + 20, tile.y * T + 22, index + 40, time, index % 2 ? "#ffe14d" : "#4ff3ff");
    });
  }
}

// ------------------------------------------------------------------ ratos-volt

const RAT_RAMPS = { rat: ["#1e2350", "#343c74", "#505c98", "#7684bc", "#a8b6e0", "#e4ecff"], dasher: R.pink };
/** Rato-volt de lado: corpo roliço, orelhão, rabo de fio com tomada e dentinhos. */
const ratPiece = (type, mode, run) => sculpt(`volt-rat:${type}:${mode}:${run}`, 66, 46, (s) => {
  const ramp = RAT_RAMPS[type], cx = 30, cy = 26, wire = type === "rat" ? R.cyan : R.gold;
  s.limb(cx - 12, cy + 4, 1.6, cx - 19, cy + 6 - run * 2, 1.4, wire); s.limb(cx - 19, cy + 6 - run * 2, 1.4, cx - 23, cy - 2 + run, 1.4, wire);
  s.slab(cx - 28, cy - 10 + run, 9, 8, R.white, { r: 2, light: 0.8 }); s.rect(cx - 26, cy - 13 + run, 2, 3, R.gold[3]).rect(cx - 22, cy - 13 + run, 2, 3, R.gold[3]);
  for (const [x, lift] of [[-9, run * 2], [-3, 2 - run * 2], [8, run * 2], [13, 2 - run * 2]]) s.ball(cx + x + (run ? 1 : -1), cy + 13 - lift, 3, 2.2, R.pink, { shine: false });
  s.ball(cx - 2, cy + 3, 14, 10.4, ramp); s.ball(cx - 1, cy + 8, 9, 4.4, ramp, { out: null, shine: false, bias: 0.24 });
  for (const x of [-9, -5, -1]) s.line(cx + x, cy - 6, cx + x - 2, cy - 1, ramp[1]);
  s.ball(cx + 5, cy - 9, 7.4, 7.6, ramp); s.ball(cx + 5.6, cy - 8.4, 4.8, 5, R.pink, { out: null });
  s.shape(cx + 2, cy - 8, cx + 25, cy + 11, (x, y) => ((x - cx - 11) / (x > cx + 11 ? 13 : 9)) ** 2 + ((y - cy - 2) / (8.4 - Math.max(0, x - cx - 11) * 0.3)) ** 2 <= 1, (x, y) => 0.84 - (x - cx) / 70 - (y - cy + 8) / 30, ramp);
  s.ball(cx + 24, cy + 2, 2.6, 2.4, R.pink); s.rect(cx + 18, cy + 8, 2, 4, "#ffffff").rect(cx + 21, cy + 7, 2, 4, "#ffffff"); for (const [a, b] of [[4, -2], [5, 1]]) s.line(cx + 19, cy + 5, cx + 19 + a, cy + 5 + b, ramp[1]);
  if (mode === "rest") s.path([[cx + 10, cy], [cx + 12, cy + 1], [cx + 15, cy]], INK);
  else { const eye = mode === "dash" ? R.red : R.white; s.ball(cx + 12, cy - 1, 3.6, 3.8, eye, { shine: false }); s.rect(cx + 13, cy - 2, 2, 3, mode === "dash" ? "#ffffff" : INK); if (mode === "dash") s.line(cx + 8, cy - 7, cx + 16, cy - 4, INK).line(cx + 8, cy - 6, cx + 16, cy - 3, INK); else s.px(cx + 11, cy - 3, "#ffffff"); }
});

function drawRat(context, rat, time, { fleeing = false } = {}) {
  const dashing = rat.mode === "dash", alert = rat.mode === "alert", resting = rat.mode === "rest";
  const run = Math.floor(time * (dashing || fleeing ? 18 : 8) + rat.id) % 2, flip = rat.dir === "left" || (rat.dir === "up" && rat.id % 2);
  const image = ratPiece(rat.type, alert || dashing ? "dash" : resting ? "rest" : "walk", resting ? 0 : run), x = Math.round(rat.x) + (alert ? Math.round(Math.sin(time * 50)) : 0), y = Math.round(rat.y);
  if (!rat.alive) {
    context.save();
    context.globalAlpha = Math.max(0, 1 - rat.dying / 0.9);
    context.translate(x, y - rat.dying * 26); context.scale(flip ? -1 : 1, -1);
    image.draw(context, -30, -26);
    context.restore();
    dizzy(context, x, y - 22 - rat.dying * 26, time);
    return;
  }
  castShadow(context, x, y + 14, 18, 4, 0.42);
  if (dashing) for (let i = 1; i < 3; i += 1) smoke(context, x + (flip ? 1 : -1) * (14 + i * 9), y + 11, 5 - i, 0.6 / i);
  image.draw(context, flip ? x - 36 : x - 30, y - 26 - (resting ? 0 : run), { flip });
  if (resting) dizzy(context, x + (flip ? -10 : 10), y - 20, time * 0.5, 10);
  if (dashing || (rat.type === "rat" && Math.floor(time * 4 + rat.id) % 4 === 0)) drawStatic(context, x, y, time, dashing ? 4 : 2, 18);
  if (alert) questMark(context, x, y - 20, time);
}

// ------------------------------------------------------------------ gato na fase e efeitos por cima

export function drawCatEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  if (!stage) { drawHero(); drawFront(); return; }
  const { cat } = stage;
  const fleeing = stage.phase === "blackout";
  const rats = [...stage.rats].sort((a, b) => a.y - b.y).map((rat) => {
    // No apagão os ratos correm para fora da plataforma.
    const away = fleeing ? stage.phaseTime * 260 * (rat.x < 260 ? -1 : 1) : 0;
    return fleeing ? { ...rat, x: rat.x + away, dir: away < 0 ? "left" : "right", mode: "walk" } : rat;
  });
  for (const rat of rats) if (rat.y <= heroY) drawRat(context, rat, time, { fleeing });
  drawHero();
  for (const rat of rats) if (rat.y > heroY) drawRat(context, rat, time, { fleeing });
  drawFront();
  for (const orb of stage.orbs) {
    // Bolinha de estática: nasce pequena, quica e some.
    const r = 4 + orb.grow * 6 + Math.round(Math.sin(time * 12) * orb.grow);
    const y = orb.y - Math.abs(Math.sin(time * 7)) * 5;
    context.globalAlpha = Math.max(0.2, orb.fade);
    castShadow(context, orb.x, orb.y + 13, r, 3, 0.36);
    glow(context, orb.x, y, r + 14, "#ffe14d", 0.7);
    drawOrb(context, orb.x, y, r, R.gold); disc(context, orb.x - 1, y - 1, Math.max(1, r - 6), "#ffffff");
    if (orb.grow === 1) drawStatic(context, orb.x, y, time + orb.x, 3, 11);
    context.globalAlpha = 1;
  }
  if (cat.state === "trapped") {
    const y = cat.y + 6;
    drawCat(context, cat.x, y, time, { mood: "scared", charge: fleeing ? 0.2 : 0.7 });
    if (!fleeing) {
      // Campo de estática: quanto mais cabos ligados, mais forte.
      const alive = stage.lines.filter((line) => line.alive).length;
      const pulse = Math.sin(time * 5) * 2;
      glow(context, cat.x, y - 17, 46 + pulse, "#4ff3ff", 0.12 + alive * 0.09);
      for (let i = 0; i < 90; i += 1) {
        const a = (i / 90) * Math.PI * 2 + time * 0.7, lit = i % 24 < alive * 5 + 3, wob = Math.sin(a * 9 + time * 8) * 1.6;
        px(context, lit ? (i % 3 ? "#4ff3ff" : "#ffffff") : "#33587a", cat.x + Math.cos(a) * (36 + pulse + wob) - 1, y - 17 + Math.sin(a) * (31 + pulse + wob) - 1, 2, 2);
      }
      sparks(context, cat.x, y - 17, time * 0.4, { amount: alive + 1, radius: 36, color: "#4ff3ff" });
    }
    return;
  }
  // No isolador as patas ficam sobre a ponta de metal.
  const feet = cat.y - 10 - cat.height;
  if (cat.state === "hop") {
    pixelEllipse(context, cat.x, cat.y + 8, 12, 4, "rgba(8,6,26,.35)");
    drawCat(context, cat.x, feet, time, { mood: "scared", charge: 0.5, shadow: false });
  } else if (cat.state === "charge") {
    drawCat(context, cat.x, feet, time, { mood: "open", charge: Math.min(1, 0.4 + cat.time * 0.6), shadow: false });
  } else if (cat.state === "zap") {
    glow(context, cat.x, feet - 14, 46, "#fff6a8", 0.9);
    drawCat(context, cat.x, feet, time, { mood: "scared", charge: 1, shadow: false });
  } else if (cat.state === "tired") {
    drawCat(context, cat.x, feet, time, { mood: stage.petRatio > 0 ? "calm" : "tired", hearts: stage.petRatio > 0, shadow: false });
    // Mão chamando para o carinho e o tempo que falta; ao fazer carinho, a barra enche em rosa.
    const top = Math.max(34, feet - 52);
    px(context, OUT, cat.x - 19, top, 38, 8);
    px(context, "#2b2450", cat.x - 17, top + 2, 34, 4);
    if (stage.petRatio > 0) px(context, "#ff6b9c", cat.x - 17, top + 2, 34 * Math.min(1, stage.petRatio), 4);
    else px(context, "#7dffcf", cat.x - 17, top + 2, 34 * stage.tiredRatio, 4);
  } else if (cat.state === "calm") drawCat(context, cat.x, feet, time, { mood: "calm", hearts: true, shadow: false });
}

/** Vento, luz quente do pôr do sol, nuvens passando e o apagão entre os atos. */
export function drawCatAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const now = reducedMotion ? 0 : time;
  const sun = context.createLinearGradient(0, 0, width * 0.6, height);
  sun.addColorStop(0, "rgba(255,160,90,.16)");
  sun.addColorStop(0.5, "rgba(255,120,140,.04)");
  sun.addColorStop(1, "rgba(30,20,90,.24)");
  context.fillStyle = sun;
  context.fillRect(0, 0, width, height);
  if (!reducedMotion) {
    for (let i = 0; i < 6; i += 1) {
      const speed = 70 + hash(i, 2) * 60;
      const x = ((now * speed + hash(i, 5) * 900) % (width + 160)) - 80;
      px(context, "rgba(255,236,214,.2)", x, 50 + hash(i, 7) * (height - 100), 26 + hash(i, 3) * 24, 2);
    }
  }
  if (stage?.phase === "blackout") {
    const p = stage.phaseTime;
    // A energia cai: escurece devagar e volta antes do gato saltar (sem piscar a tela).
    const dark = Math.min(0.55, p * 1.4) * Math.min(1, Math.max(0, (2.4 - p) / 0.6));
    px(context, `rgba(6,4,20,${dark.toFixed(2)})`, 0, 0, width, height);
  }
}
