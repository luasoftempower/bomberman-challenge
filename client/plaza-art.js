// Moradores do Parque de Ampéria e o Guarda Bento (missão secundária "Peixes Faiscantes").
// Mesma escala dos outros personagens da cidade: "pixels" de 2 px, luz de cima à esquerda e
// contorno escuro. Cada morador é montado com uma cabeça, um corpo e uma paleta.
import { disc, ripple, sparks } from "./fx.js";
import { INK, R, castShadow, sculpt } from "./sculpt.js";
import { LOOKS, drawNpc, faceOf, prop, questMark } from "./people.js";

const OUT = "#14081a";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
/** Elipse cheia, com a borda em degraus de 1 px. */
export function pixelEllipse(context, cx, cy, rx, ry, color) {
  if (rx <= 0 || ry <= 0) return;
  context.fillStyle = color;
  for (let dy = -Math.ceil(ry); dy < ry; dy += 1) {
    const mid = dy + 0.5, half = rx * Math.sqrt(Math.max(0, 1 - (mid * mid) / (ry * ry)));
    if (half >= 0.5) context.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.max(1, Math.round(half * 2)), 1);
  }
}

const spriteCache = new Map();
/** Desenho em texto → canvas, feito uma vez só. */
export function textSprite(key, rows, colors, scale = 2) {
  if (!spriteCache.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = rows[0].length * scale;
    canvas.height = rows.length * scale;
    const context = canvas.getContext("2d");
    rows.forEach((row, y) => [...row].forEach((cell, x) => {
      if (colors[cell]) px(context, colors[cell], x * scale, y * scale, scale, scale);
    }));
    spriteCache.set(key, canvas);
  }
  return spriteCache.get(key);
}

// ------------------------------------------------------------------ moradores
export const PEOPLE_IDS = Object.freeze(Object.keys(LOOKS));
export const personFace = faceOf;
export const GUARD_FACE = faceOf("guard");
export const TECHNICIAN_FACE = faceOf("technician");
export const INFORMANT_FACE = faceOf("informant");
export const DOORMAN_FACE = faceOf("doorman");
export const COMMANDER_FACE = faceOf("commander");
export const NINA_FACE = faceOf("nina");
export const VENDOR_FACE = faceOf("vendor");
export const drawPerson = drawNpc;
export { questMark };

/** Peixinho faiscante, para os ícones da missão. */
export const FISH_ICON = Object.freeze({
  rows: [
    ".......y.......", "k...kkkkkk..y..", "kk.kOOWWOOkk...", "kOkOLWWWOOOOk..", "kOOOOOWWOOeOOk.",
    "kOOOOOOWOOOOOk.", "kOkOOOOOWWWOk..", "kk.kwwwWWWkk...", "k...kkkkkk..y..", "..y.....y......",
  ],
  colors: { k: OUT, O: "#ff8a3d", L: "#ffd08a", W: "#fff4e2", w: "#e2b48c", e: OUT, y: "#ffe14d" },
});

/** Guarda Bento. `whistle` apita com a mão erguida; `salute` bate continência. */
export function drawGuard(context, x, y, time, { attention = false, whistle = false, whistleText = "", salute = false, talking = false, cheer = false } = {}) {
  const { cx, top, headY } = drawPerson(context, "guard", x, y, time, { talking, cheer, raised: cheer ? "both" : whistle ? "left" : salute ? "right" : "" });
  if (whistle) {
    // Apito na boca, soltando o som para o lado.
    WHISTLE.draw(context, cx + 4, headY + 9);
    for (let i = 0; i < 3; i += 1) { const r = 6 + ((time * 26 + i * 6) % 18); px(context, "#fff6a8", cx + 8 + r, headY + 4 - r * 0.5 + i * 5, 3, 1); px(context, "#ffffff", cx + 9 + r, headY + 5 - r * 0.5 + i * 5, 2, 1); }
    if (whistleText) speech(context, cx, top - 10, whistleText);
  }
  if (attention && !whistle) questMark(context, x, top - 8, time);
}
const WHISTLE = prop("whistle", 11, 8, (s) => { s.ball(4, 4, 3, 3, R.gold); s.slab(5, 1, 5, 3, R.gold, { r: 1 }); s.px(4, 4, INK); });

/** Caixa de ferramentas do técnico, aberta no chão. */
const TOOLBOX = prop("toolbox", 34, 30, (s) => {
  s.limb(12, 14, 1.4, 9, 4, 1.4, R.steel); s.ball(9, 4, 3, 3, R.steel); s.px(9, 3, INK).px(9, 2, INK);
  s.limb(20, 14, 1.2, 22, 8, 1.2, R.steel); s.limb(22, 7, 2.2, 23, 2, 2, R.gold);
  s.block(3, 12, 28, 16, R.red, { top: 5, topRamp: R.iron, topLight: 0.35 });
  s.slab(14, 17, 6, 5, R.gold, { r: 1 }); s.rect(5, 23, 24, 1, R.red[1]);
});
const WRENCH = prop("wrench", 14, 22, (s) => { s.limb(7, 19, 2, 7, 8, 1.6, R.steel); s.ball(7, 5, 4.4, 4, R.steel); s.rect(6, 1, 3, 4, "rgba(0,0,0,0)"); for (let y = 0; y < 5; y += 1) for (let x = 6; x < 9; x += 1) s.erase(x, y); s.line(6, 5, 8, 5, INK); });

/** Téo Fusível, o técnico da usina. `calling` acena com os dois braços e grita por socorro. */
export function drawTechnician(context, x, y, time, { attention = false, calling = false, callText = "", talking = false, cheer = false, scared = false, toolbox = false } = {}) {
  if (toolbox) { castShadow(context, x + 28, y + 1, 16, 3.4); TOOLBOX.draw(context, x + 28, y + 3); }
  const wave = calling && Math.floor(time * 6) % 2;
  const { cx, top, headY } = drawPerson(context, "technician", x, y, time, { talking, cheer, scared, raised: cheer || (calling && !wave) ? "both" : calling ? "left" : "" });
  // Lanterna do capacete piscando.
  if (Math.floor(time * 2) % 5) { context.globalAlpha = 0.28; pixelEllipse(context, cx, headY - 8, 8, 6, "#c2f6ff"); context.globalAlpha = 1; px(context, "#ffffff", cx - 1, headY - 9, 2, 2); }
  if (calling) {
    // Gotas de suor.
    for (let i = 0; i < 2; i += 1) { const fall = (time * 22 + i * 8) % 14; px(context, "#2a8ad0", cx + (i ? 15 : -17), top + 9 + fall, 2, 4); px(context, "#c2f6ff", cx + (i ? 15 : -17), top + 9 + fall, 1, 2); }
    if (callText) speech(context, cx, top - 10, callText);
  } else if (!cheer) WRENCH.draw(context, cx + 12, y - 3);
  if (attention && !calling) questMark(context, x, top - 8, time);
}

/** Balãozinho de fala com a base em `bottom`. */
export function speech(context, x, bottom, message, color = "#a82a3c") {
  context.save();
  context.font = "700 9px Silkscreen, monospace";
  context.textBaseline = "middle";
  context.textAlign = "center";
  const width = Math.ceil(context.measureText(message).width) + 14, top = bottom - 20, left = Math.round(x - width / 2);
  // Balão arredondado: contorno, papel claro com brilho em cima e sombra embaixo, e o biquinho.
  px(context, OUT, left + 1, top - 2, width - 2, 21); px(context, OUT, left - 1, top, width + 2, 17);
  px(context, "#fff4e2", left + 1, top - 1, width - 2, 19); px(context, "#fff4e2", left, top + 1, width, 15);
  px(context, "#ffffff", left + 3, top - 1, width - 6, 1); px(context, "#dcc0b4", left + 2, top + 16, width - 4, 1); px(context, "#ead6bc", left + 1, top + 15, width - 2, 1);
  for (let i = 0; i < 4; i += 1) { px(context, OUT, x - 5 + i, top + 18 + i, 10 - i * 2, 1); px(context, "#fff4e2", x - 4 + i, top + 17 + i, 8 - i * 2, 1); }
  context.fillStyle = color;
  context.fillText(message, x, top + 8);
  context.restore();
}

// ------------------------------------------------------------------ objetos dos moradores

const BALLOON = prop("balloon", 28, 34, (s) => { s.ball(14, 14, 11, 13, R.red); s.poly([[11, 29], [17, 29], [14, 26]], R.red, 0.4); s.limb(8, 8, 1.2, 10, 5, 1, R.red, { out: null, bias: 0.4 }); });
function drawBalloon(context, x, y, time) {
  const sway = Math.round(Math.sin(time * 1.4) * 3);
  for (let i = 0; i < 30; i += 1) px(context, "#e4eaf4", x + (sway * i) / 30, y - i, 1, 1);
  BALLOON.draw(context, x + sway, y - 27);
}
const ICE_CART = prop("ice-cart", 76, 98, (s) => {
  // Guarda-sol listrado em gomos, caixa rosa arredondada e uma casquinha de placa.
  s.limb(46, 26, 1.6, 46, 66, 1.6, R.steel);
  for (let i = -3; i <= 3; i += 1) {
    const a = 46 + i * 8;
    s.shape(a - 5, 8, a + 5, 30, (x, y) => { const d = (x - 46) / 29; const edge = 27 + Math.sin((x - 46) * 0.78) * 1.6; return x >= a - 4 && x < a + 4 && Math.abs(d) < 1 && y > 27 - 19 * Math.sqrt(1 - d * d) && y < edge; },
      (x, y) => 0.92 - (x - 17) / 74 - (y - 8) / 60, i % 2 ? R.pink : R.cream, { out: null });
  }
  s.ball(46, 7, 2.6, 2.6, R.gold, { out: null });
  s.outline();
  s.block(12, 60, 52, 28, R.pink, { top: 8, r: 5, topRamp: R.cream, topLight: 0.8 });
  s.slab(18, 71, 40, 11, R.cream, { r: 3, light: 0.72 });
  for (const [x, ramp] of [[26, R.teal], [38, R.gold], [50, R.pink]]) { s.poly([[x - 2.6, 76], [x + 2.6, 76], [x, 82]], R.wood, 0.7, { out: null }); s.ball(x, 74.5, 3.2, 3, ramp, { out: null }); }
  for (const x of [22, 54]) { s.ball(x, 90, 7, 7, R.iron); s.ball(x, 90, 3.6, 3.6, R.steel, { out: null }); }
});
function drawIceCart(context, x, y, time) {
  castShadow(context, x, y, 30, 4.4);
  ICE_CART.draw(context, x, y + 2);
  if (Math.floor(time * 2) % 4 === 0) px(context, "#ffffff", x - 18, y - 33, 6, 1);
}
const EASEL = prop("easel", 44, 58, (s) => {
  s.limb(12, 20, 1.6, 7, 54, 1.6, R.wood); s.limb(32, 20, 1.6, 37, 54, 1.6, R.wood); s.limb(22, 4, 1.6, 22, 20, 1.6, R.wood);
  s.slab(4, 8, 36, 30, R.cream, { r: 1, light: 0.76 });
  s.shape(7, 11, 37, 35, () => true, (x, y) => (y < 22 ? 0.75 - (y - 11) / 40 : 0.5 - (y - 22) / 40), R.water, { out: null, grain: 0.16 });
  s.foliage(12, 31, 7, 5, R.leaf, { seed: 2, clump: 3, out: null }); s.ball(24, 24, 5, 3, R.copper, { out: null }); s.poly([[18, 24], [15, 21], [15, 27]], R.copper, 0.6, { out: null });
  s.slab(3, 38, 38, 4, R.wood, { r: 1 });
});
function drawEasel(context, x, y) { castShadow(context, x, y, 18, 3.4); EASEL.draw(context, x, y + 3); }
const PAPER = prop("newspaper", 32, 22, (s) => {
  s.poly([[2, 3], [16, 5], [16, 20], [2, 18]], R.cream, (x) => 0.95 - (16 - x) / 60); s.poly([[16, 5], [30, 3], [30, 18], [16, 20]], R.cream, (x) => 0.62 + (x - 16) / 70);
  for (let i = 0; i < 4; i += 1) { s.line(5, 7 + i * 3, 13, 8 + i * 3, "#8c7c8c"); s.line(19, 8 + i * 3, 27, 7 + i * 3, "#74667c"); }
  s.rect(4, 5, 8, 2, "#8c2038");
});
const BOOK = prop("book", 22, 16, (s) => { s.slab(2, 3, 18, 11, R.pink, { r: 1 }); s.slab(4, 1, 7, 11, R.cream, { r: 1, light: 0.9 }); s.slab(11, 1, 7, 11, R.cream, { r: 1, light: 0.75 }); for (let i = 0; i < 3; i += 1) { s.rect(6, 4 + i * 2, 4, 1, "#a08c98"); s.rect(12, 4 + i * 2, 4, 1, "#a08c98"); } });
const CAMERA = prop("camera", 20, 15, (s) => { s.slab(2, 4, 16, 9, R.iron, { r: 2 }); s.slab(5, 1, 6, 4, R.steel, { r: 1 }); s.ball(10, 8, 4, 4, R.steel); s.ball(10, 8, 2.6, 2.6, R.cyan, { out: null }); s.px(9, 7, "#fff"); });
const BRUSH = prop("brush", 16, 8, (s) => { s.limb(5, 4, 1, 14, 3, 1, R.wood); s.ball(3, 4, 2.4, 1.8, R.gold); });

/** Morador com o objeto dele (balão, carrinho, cavalete…), com os pés em (x, y). */
export function drawVillager(context, id, x, y, time, options = {}) {
  if (id === "painter") drawEasel(context, x - 34, y + 2);
  drawPerson(context, id, x, y, time, { ...options, sit: id === "elder" && !options.cheer });
  if (id === "kid") drawBalloon(context, x + 15, y - 20, time);
  if (id === "icecream") drawIceCart(context, x + 38, y + 2, time);
  if (id === "painter") BRUSH.draw(context, x - 17, y - 15);
  if (id === "elder" && !options.cheer) PAPER.draw(context, x, y - 8);
  if (id === "student") BOOK.draw(context, x, y - 13);
  if (id === "tourist") { CAMERA.draw(context, x, y - 14); if (Math.floor(time) % 7 === 0 && time % 1 < 0.12) pixelEllipse(context, x, y - 21, 13, 13, "rgba(255,255,255,.7)"); }
}

// ------------------------------------------------------------------ lago da cidade

/**
 * O lago do parque visto da cidade, num canvas de 320×230 com o centro em (160, 130).
 * Enquanto a missão não é feita, ele fica interditado e os peixes pulam soltando faíscas.
 */
const FISH_RAMPS = [R.copper, R.cyan, R.gold, R.pink];
/** Peixe do lago visto de cima. */
const koi = (kind, wag) => sculpt(`koi:${kind}:${wag}`, 30, 18, (s) => {
  const ramp = FISH_RAMPS[kind]; s.poly([[8, 9], [1, 4 + wag * 2], [3, 9 + wag], [1, 14 + wag * 2]], ramp, 0.5); s.poly([[16, 5], [12, 1], [20, 4]], ramp, 0.7); s.poly([[16, 13], [12, 17], [20, 14]], ramp, 0.4);
  s.ball(17, 9, 10, 5, ramp); s.ball(15, 8, 4, 2.4, R.cream, { out: null, shine: false }); s.ball(23, 9, 2, 2, R.cream, { out: null, shine: false }); s.px(24, 6, INK).px(24, 12, INK);
});
/** Peixe faiscante de lado, no meio do salto. */
const jumper = (kind) => sculpt(`jumper:${kind}`, 46, 34, (s) => {
  const ramp = FISH_RAMPS[kind]; s.poly([[13, 17], [1, 6], [5, 17], [1, 28]], ramp, (x, y) => 0.8 - y / 60); s.poly([[16, 10], [22, 2], [31, 9]], ramp, 0.66); s.poly([[21, 24], [18, 32], [29, 26]], ramp, 0.4);
  s.ball(25, 17, 16, 10, ramp); s.ball(25, 22, 11, 4.4, R.cream, { out: null, shine: false }); for (const [x, y] of [[17, 13], [21, 16], [16, 18], [24, 12]]) s.path([[x, y], [x + 2, y + 2], [x, y + 4]], ramp[1]);
  s.ball(35, 14, 4, 4, R.white, { shine: false, bias: 0.3 }); s.rect(36, 13, 2, 3, INK); s.path([[37, 21], [39, 20], [40, 18]], INK);
});
const CONE = () => sculpt("pond-cone", 24, 30, (s) => { s.slab(2, 23, 20, 6, R.copper, { r: 2, light: 0.52 }); s.shape(3, 1, 21, 25, (x, y) => Math.abs(x - 12) < 1.6 + (y - 1) * 0.29 && y > 1, (x, y) => 0.86 - (x - 6) / 18, R.copper); s.shape(3, 9, 21, 16, (x, y) => Math.abs(x - 12) < 0.8 + (y - 1) * 0.29 && y > 9.5 && y < 15.5, (x) => 0.95 - (x - 6) / 22, R.white, { out: null }); });
export const cone = CONE;

export function drawCityPond(context, time, { calm = false } = {}) {
  const cx = 160, cy = 130, rx = 128, ry = 77;
  for (let i = 0; i < 4; i += 1) {
    const turn = i % 2 ? -1 : 1, a = time * (0.25 + i * 0.06) * turn + i * 1.7, r = 0.35 + (i % 3) * 0.17;
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r, flip = -Math.sin(a) * turn < 0;
    context.globalAlpha = 0.72; koi(i, Math.round(Math.sin(time * 6 + i))).draw(context, x - 15, y - 9, { flip }); context.globalAlpha = 1;
    if (!calm && Math.floor(time * 6 + i) % 5 === 0) sparks(context, x, y, time + i, { amount: 2, radius: 10 });
  }
  if (calm) return;
  // Saltos: cada peixe tem seu lugar e seu ritmo.
  for (const [i, sx, sy, dir] of [[0, 88, 118, 1], [1, 226, 140, -1], [2, 130, 172, 1]]) {
    const p = ((time + i * 1.25) % 3.4) / 0.9;
    if (p > 1.25) continue;
    if (p > 1) { ripple(context, sx + dir * 62, sy + 2, 8 + (p - 1) * 60, 0.8); ripple(context, sx + dir * 62, sy + 2, 3 + (p - 1) * 34, 0.8); continue; }
    const x = sx + dir * 62 * p, y = sy - Math.sin(p * Math.PI) * 50;
    pixelEllipse(context, x, sy + 2, 11, 4, "rgba(10,10,50,.35)");
    if (p < 0.3) for (let k = 0; k < 6; k += 1) disc(context, sx + (k - 2.5) * 5, sy - Math.sin(Math.min(1, p / 0.3) * Math.PI) * (8 + (k % 3) * 6), 2, k % 2 ? R.water[5] : R.water[4]);
    context.save();
    context.translate(Math.round(x), Math.round(y));
    context.rotate(dir * (p - 0.5) * 1.5);
    context.scale(dir, 1);
    jumper(i).draw(context, -24, -17);
    context.restore();
    sparks(context, x, y, time * 1.6 + i, { amount: 5, radius: 24 });
  }
  // Fita de interdição em volta da margem, presa em cones. Os de trás primeiro.
  const posts = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.26; return [cx + Math.cos(a) * (rx + 9), cy + Math.sin(a) * (ry + 7)]; });
  posts.forEach(([x, y], i) => {
    const [nx, ny] = posts[(i + 1) % posts.length], steps = Math.ceil(Math.hypot(nx - x, ny - y));
    for (let pass = 0; pass < 2; pass += 1) for (let s = 0; s < steps; s += 1) {
      const p = s / steps, sag = Math.sin(p * Math.PI) * (4 + Math.sin(time * 2 + i)), tx = x + (nx - x) * p, ty = y - 14 + (ny - y) * p + sag;
      if (!pass) { px(context, INK, tx - 1, ty - 1, 3, 7); continue; }
      const dark = Math.floor(s / 5) % 2; px(context, dark ? R.iron[1] : R.gold[4], tx, ty, 1, 2); px(context, dark ? R.iron[0] : R.gold[3], tx, ty + 2, 1, 3);
    }
  });
  for (const [x, y] of [...posts].sort((a, b) => a[1] - b[1])) CONE().draw(context, x - 12, y - 25);
}
