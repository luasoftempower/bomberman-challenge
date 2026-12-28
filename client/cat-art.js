// Arte da missão "O Gato Eletrizado": a Dona Celeste e o gato Fiapo (na cidade e na fase)
// e a plataforma no alto da rede elétrica. Mesma escala das outras fases: tiles de 40 px,
// "pixels" de 2 px, luz de cima à esquerda e contorno escuro.
// A cena é um fim de tarde lá no alto: chapa metálica fria, céu quente e a cidade lá embaixo.
import { CRATE, EMPTY, TILE_SIZE, WALL } from "../shared/constants.js";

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
/** Elipse cheia em faixas de 2 px. */
function pixelEllipse(context, cx, cy, rx, ry, color) {
  if (rx <= 0 || ry <= 0) return;
  context.fillStyle = color;
  for (let dy = -ry; dy < ry; dy += 2) {
    const mid = dy + 1;
    const half = rx * Math.sqrt(Math.max(0, 1 - (mid * mid) / (ry * ry)));
    if (half >= 0.5) context.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.max(1, Math.round(half * 2)), 2);
  }
}
const mirror = (rows) => rows.map((half) => half + [...half.slice(0, -1)].reverse().join(""));

// Desenhos em texto viram canvas uma vez só.
const spriteCache = new Map();
function sprite(key, rows, colors, scale = 2) {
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

// ------------------------------------------------------------------ Fiapo, o gato

const CAT_COLORS = {
  k: OUT, O: "#f0943c", o: "#c9692a", L: "#ffc078", W: "#fff4e2", w: "#e2cdb4",
  P: "#ff9ec4", g: "#8dff9a", e: "#10241a", b: "#3ec6e8", y: "#ffe14d",
};
// Metade esquerda (a última coluna é o meio).
const CAT_EARS = ["..k.....", ".kOk....", ".kPOkkkk"];
const CAT_FACES = {
  calm: [".kLOOOoO", "kLOOOOoO", "kOOkOkOO", "kOkOOOkO", "kOWWWWWP", ".kWWWWkW", "..kkWWWk"],
  open: [".kLOOOoO", "kLOOOOoO", "kOOggeOO", "kOOggeOO", "kOWWWWWP", ".kWWWWkW", "..kkWWWk"],
  scared: [".kLOOOoO", "kLOWWWoO", "kOWWeWOO", "kOWWWWOO", "kOWWWWWP", ".kWWWkkk", "..kkWkPP"],
  tired: [".kLOOOoO", "kLOOOOoO", "kOOOOOOO", "kOOkkkOO", "kOWWWWWP", ".kWWWkkk", "..kkWWPP"],
};
const CAT_BODY = ["..kbbbby", ".kOOWWWW", ".kOoOWWW", ".kOOOWWW", ".kOokOkW", ".kWWkWkk", "..kkkkk."];
const catRows = (face) => mirror([...CAT_EARS, ...CAT_FACES[face], ...CAT_BODY]);
/** Rosto do Fiapo, para ícones. */
export const CAT_FACE = Object.freeze({ rows: mirror([...CAT_EARS, ...CAT_FACES.open]), colors: CAT_COLORS });

function drawTail(context, x, y, time, puffed) {
  const wave = Math.round(Math.sin(time * (puffed ? 14 : 2.4)) * 2);
  const w = puffed ? 8 : 4;
  const joints = [[12, -6, 0], [16, -10, 0], [18, -16, wave / 2], [18 + wave, -22, wave]];
  for (const [dx, dy] of joints) px(context, OUT, x + dx - 2, y + dy - 2, w + 4, 10);
  joints.forEach(([dx, dy], index) => px(context, index % 2 ? "#c9692a" : "#f0943c", x + dx, y + dy, w, 6));
  px(context, "#fff4e2", x + 18 + wave, y - 22, w, 2);
}

/**
 * O gato com as patas em (x, y). `mood`: calm, open, scared ou tired. `charge` (0–1) arrepia o
 * pelo e solta faíscas; `hearts` mostra corações.
 */
export function drawCat(context, x, y, time, { mood = "open", charge = 0, hearts = false, shadow = true } = {}) {
  const shiver = charge > 0.3 ? Math.round(Math.sin(time * 46)) : 0;
  const breathe = charge > 0.3 ? 0 : Math.floor(time * 1.6) % 2;
  const cx = Math.round(x) + shiver, bottom = Math.round(y);
  const image = sprite(`cat-${mood}`, catRows(mood), CAT_COLORS);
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
  context.drawImage(image, cx - image.width / 2, top - breathe);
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
  for (const [dx, dy, w] of [[-5, 0, 4], [1, 0, 4], [-5, 2, 10], [-3, 4, 6], [-1, 6, 2]]) px(context, "#ff6b8b", x + dx, y + dy, w, 2);
  px(context, "#ffd0da", x - 4, y + 1, 2, 2);
}

/** Faísquinhas de estática girando em volta de um ponto. */
function drawStatic(context, cx, cy, time, amount, radius) {
  const frame = Math.floor(time * 12);
  for (let i = 0; i < amount; i += 1) {
    const a = hash(i, frame >> 1) * Math.PI * 2;
    const r = radius + hash(i + 9, frame) * 8;
    let sx = cx + Math.cos(a) * r, sy = cy + Math.sin(a) * r;
    for (let s = 0; s < 3; s += 1) {
      px(context, s === 1 ? "#ffffff" : i % 2 ? "#4ff3ff" : "#ffe14d", sx, sy, 2, 4);
      sx += hash(i, frame + s) > 0.5 ? 3 : -3;
      sy += 3;
    }
  }
}

/** O Fiapo agarrado no topo de um poste da cidade: medroso, soltando faíscas e, às vezes, miando. */
export function drawPoleCat(context, x, y, time, { meow = false, meowText = "" } = {}) {
  context.fillStyle = `rgba(255,225,77,${(0.14 + Math.sin(time * 6) * 0.05).toFixed(3)})`;
  context.beginPath();
  context.arc(x, y - 16, 30, 0, Math.PI * 2);
  context.fill();
  drawCat(context, x, y, time, { mood: "scared", charge: 0.6, shadow: false });
  if (!meow) return;
  context.font = "700 9px Silkscreen, monospace";
  context.textBaseline = "middle";
  context.textAlign = "center";
  const width = Math.ceil(context.measureText(meowText).width) + 12;
  const top = y - 68;
  px(context, OUT, x - width / 2 - 2, top - 2, width + 4, 20);
  px(context, "#fff4e2", x - width / 2, top, width, 16);
  px(context, OUT, x - 4, top + 18, 8, 2);
  px(context, "#fff4e2", x - 2, top + 16, 4, 4);
  context.fillStyle = "#a82a3c";
  context.fillText(meowText, x, top + 8);
}

// ------------------------------------------------------------------ Dona Celeste

const LADY_ROWS = mirror([
  "......kk",
  ".....kHh",
  ".....kHH",
  "...kkkkk",
  "..kHhhHH",
  ".kHhHHHH",
  ".kHHHsss",
  ".kHHssss",
  ".kHGGGss",
  ".kHGeGGG",
  "..kGGGsS",
  "..kcssss",
  "..kkssmm",
  "...kksss",
  "..kLLkSS",
  ".kLlLLkk",
  "kLLLlLLy",
  "kLlLLLLL",
  "kLLLkDDD",
  ".kssAAAA",
  ".kkDAAAA",
  "..kDAaAA",
  "..kDAAAA",
  ".kDDAAAA",
  ".kDdDDDD",
  ".kkkkkkk",
  "...kbbk.",
]);
const LADY_COLORS = {
  k: OUT, H: "#c9cfe0", h: "#f4f7ff", s: "#f3c49c", S: "#d79a72", G: "#7a5ad0", e: OUT, c: "#f59a92", m: "#a83c50",
  L: "#e0588c", l: "#ff9ec4", y: "#ffe14d", D: "#3d5aa8", d: "#2a3f7a", A: "#fff4e2", a: "#ff9ec4", b: "#5a3a2a",
};
/** Rosto da Dona Celeste, para o retrato da caixa de diálogo. */
export const LADY_FACE = Object.freeze({ rows: LADY_ROWS.slice(0, 14), colors: LADY_COLORS });

/**
 * Dona Celeste com os pés em (x, y). `attention` mostra o "!" de missão; `worried` faz ela olhar
 * em volta chamando; `withCat` põe o Fiapo aos pés dela.
 */
export function drawCatLady(context, x, y, time, { attention = false, worried = false, withCat = false, talking = false } = {}) {
  const image = sprite("lady", LADY_ROWS, LADY_COLORS);
  const bob = Math.floor(time * 1.3) % 2;
  const sway = worried ? Math.round(Math.sin(time * 2.2) * 2) : 0;
  const left = Math.round(x - image.width / 2) + sway, top = Math.round(y - image.height - bob);
  pixelEllipse(context, x, y, 14, 3, "rgba(10,14,40,.45)");
  context.drawImage(image, left, top);
  if (talking && Math.floor(time * 8) % 2) px(context, "#5a1030", left + 13, top + 24, 4, 3);
  if (worried && Math.floor(time * 2) % 3 === 0) {
    // Gotinha de preocupação.
    px(context, OUT, left + 27, top + 9, 4, 7);
    px(context, "#8fdcff", left + 28, top + 10, 2, 5);
  }
  if (withCat) drawCat(context, x + 30, y + 2, time, { mood: "calm", hearts: Math.floor(time / 3) % 2 === 0 });
  if (attention) {
    const cy = top - 12 - Math.round(Math.abs(Math.sin(time * 4)) * 3);
    px(context, OUT, x - 7, cy - 9, 14, 16);
    px(context, "#ffe14d", x - 6, cy - 8, 12, 14);
    px(context, OUT, x - 1, cy - 6, 2, 7);
    px(context, OUT, x - 1, cy + 3, 2, 2);
    px(context, OUT, x - 2, cy + 7, 4, 2);
  }
}

// ------------------------------------------------------------------ plataforma (camada fixa)

function drawPlate(context, left, top, x, y) {
  const tone = (x + y) % 2 ? "#3a3f62" : "#40466c";
  px(context, "#232741", left, top, T, T);
  px(context, tone, left, top, T - 2, T - 2);
  px(context, "#535a86", left, top, T - 2, 2);
  px(context, "#4a507a", left, top, 2, T - 2);
  // Chapa xadrez antiderrapante.
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) {
    if ((i + j) % 2) px(context, "#4d5480", left + 6 + i * 8, top + 8 + j * 8, 4, 2);
    else px(context, "#33385a", left + 7 + i * 8, top + 7 + j * 8, 2, 4);
  }
  for (const [rx, ry] of [[4, 4], [32, 4], [4, 32], [32, 32]]) { px(context, "#8c94c0", left + rx, top + ry, 2, 2); px(context, "#262a48", left + rx + 2, top + ry + 2, 2, 2); }
  const detail = hash(x * 13 + 3, y * 7 + 5);
  if (detail > 0.9) { px(context, "#8a5236", left + 12, top + 26, 8, 2); px(context, "#6a3e34", left + 14, top + 28, 10, 2); }
  else if (detail < 0.07) { px(context, "#ffb347", left + 14, top + 16, 12, 2); px(context, "#ffb347", left + 18, top + 12, 4, 10); }
}

/** Isolador de cerâmica: discos empilhados com a ponta de metal. */
function drawInsulator(context, left, top) {
  const cx = left + 20;
  pixelEllipse(context, cx + 3, top + 34, 17, 5, "rgba(8,6,26,.5)");
  px(context, OUT, left + 6, top + 26, 28, 12);
  px(context, "#6a7196", left + 8, top + 28, 24, 8);
  px(context, "#99a1c8", left + 8, top + 28, 24, 2);
  px(context, "#474d70", left + 8, top + 34, 24, 2);
  for (const [dy, rx] of [[25, 15], [17, 14], [9, 13]]) {
    pixelEllipse(context, cx, top + dy, rx, 7, OUT);
    pixelEllipse(context, cx, top + dy + 1, rx - 2, 5, "#8a3f4a");
    pixelEllipse(context, cx, top + dy - 1, rx - 2, 5, "#d06a62");
    pixelEllipse(context, cx - 3, top + dy - 2, rx - 7, 2, "#ffb09a");
  }
  pixelEllipse(context, cx, top + 5, 8, 5, OUT);
  pixelEllipse(context, cx, top + 5, 6, 3, "#c4cae8");
  px(context, "#f4f7ff", cx - 4, top + 3, 4, 2);
}

/** Carretel de cabo. */
function drawSpool(context, left, top) {
  px(context, "rgba(8,6,26,.45)", left + 6, top + 33, 31, 5);
  px(context, OUT, left + 4, top + 5, 32, 31);
  px(context, "#2b3350", left + 9, top + 10, 22, 20);
  for (let i = 0; i < 5; i += 1) { px(context, "#1f86a8", left + 9, top + 11 + i * 4, 22, 2); px(context, "#4fd0ea", left + 11, top + 11 + i * 4, 6, 1); }
  for (const ty of [7, 28]) { px(context, "#9a6a45", left + 6, top + ty, 28, 6); px(context, "#cf9a66", left + 6, top + ty, 28, 2); px(context, "#6a4432", left + 6, top + ty + 4, 28, 2); }
  for (const nx of [9, 19, 29]) px(context, "#f0d0a0", left + nx, top + 9, 2, 2);
}
/** Caixa de ferramentas de papelão com um novelo de lã em cima. */
function drawYarnBox(context, left, top) {
  px(context, "rgba(8,6,26,.45)", left + 6, top + 33, 31, 5);
  px(context, OUT, left + 4, top + 12, 32, 24);
  px(context, "#b07c4e", left + 6, top + 14, 28, 20);
  px(context, "#d8a56c", left + 6, top + 14, 28, 4);
  px(context, "#7f5537", left + 6, top + 30, 28, 4);
  px(context, "#f0d9a8", left + 18, top + 14, 4, 20);
  pixelEllipse(context, left + 19, top + 11, 11, 9, OUT);
  pixelEllipse(context, left + 19, top + 11, 9, 7, "#d548b2");
  px(context, "#ff9ede", left + 13, top + 7, 8, 2); px(context, "#962c88", left + 14, top + 12, 12, 2); px(context, "#ff9ede", left + 17, top + 15, 6, 1);
  px(context, "#d548b2", left + 28, top + 16, 2, 8); px(context, "#d548b2", left + 28, top + 24, 5, 2);
}

/** Disjuntor: armário amarelo com raio, alavanca e luz (a luz é animada). */
function drawFuseBox(context, left, top) {
  px(context, "rgba(8,6,26,.5)", left + 6, top + 34, 31, 5);
  px(context, OUT, left + 4, top - 2, 32, 39);
  px(context, "#f0b52e", left + 6, top, 28, 34);
  px(context, "#ffe07a", left + 6, top, 28, 3);
  px(context, "#ffe07a", left + 6, top, 2, 32);
  px(context, "#a86e18", left + 30, top + 4, 4, 30);
  // Faixa de perigo embaixo.
  px(context, "#1b1a2e", left + 6, top + 28, 28, 6);
  for (let i = 0; i < 4; i += 1) px(context, "#f0b52e", left + 8 + i * 7, top + 28, 3, 6);
  px(context, OUT, left + 9, top + 8, 14, 17);
  px(context, "#fff4c8", left + 10, top + 9, 12, 15);
  for (const [bx, by, w, h] of [[16, 10, 3, 4], [14, 13, 4, 3], [13, 15, 7, 2], [15, 17, 3, 3], [13, 20, 3, 3]]) px(context, "#d8452e", left + bx, top + by, w, h);
  px(context, OUT, left + 25, top + 13, 4, 12);
  px(context, "#d8452e", left + 25, top + 11, 4, 5);
}

const isTransformer = (x, y) => x >= 5 && x <= 7 && y >= 4 && y <= 6;

function drawTransformer(context) {
  const left = 5 * T, top = 4 * T, size = 3 * T;
  px(context, "rgba(8,6,26,.5)", left + 6, top + size - 6, size - 4, 10);
  px(context, OUT, left + 2, top + 4, size - 4, size - 6);
  // Tampa (vista de cima) e frente com aletas.
  px(context, "#5a7a8c", left + 4, top + 6, size - 8, 74);
  px(context, "#8fb4c2", left + 4, top + 6, size - 8, 4);
  px(context, "#7598a8", left + 4, top + 6, 4, 74);
  px(context, "#46616f", left + size - 10, top + 10, 6, 70);
  px(context, "#4d6b7b", left + 14, top + 16, size - 28, 54);
  px(context, "#668898", left + 16, top + 18, size - 32, 50);
  px(context, OUT, left + 4, top + 80, size - 8, 2);
  px(context, "#33485a", left + 4, top + 82, size - 8, 32);
  for (let i = 0; i < 11; i += 1) { px(context, "#6a8d9e", left + 8 + i * 10, top + 84, 4, 28); px(context, "#22303f", left + 12 + i * 10, top + 84, 4, 28); }
  // Placa de alta tensão.
  px(context, OUT, left + 40, top + 84, 40, 26);
  px(context, "#ffe14d", left + 42, top + 86, 36, 22);
  for (const [bx, by, w, h] of [[60, 88, 6, 6], [56, 94, 12, 4], [58, 98, 6, 6]]) px(context, "#1b1a2e", left + bx, top + by, w, h);
  // Bobinas de cobre nos cantos da tampa.
  for (const [bx, by] of [[16, 18], [size - 16, 18], [16, 64], [size - 16, 64]]) {
    const cx = left + bx, cy = top + by;
    pixelEllipse(context, cx, cy, 11, 8, OUT);
    pixelEllipse(context, cx, cy, 9, 6, "#a85a2c");
    for (let i = 0; i < 4; i += 1) {
      pixelEllipse(context, cx, cy - 4 - i * 4, 9, 5, OUT);
      pixelEllipse(context, cx, cy - 5 - i * 4, 8, 4, i % 2 ? "#e89a56" : "#c4743a");
    }
    pixelEllipse(context, cx, cy - 20, 5, 4, "#f4f7ff");
  }
}

/** Beirada da plataforma: o céu do entardecer em cima, a cidade lá embaixo e o guarda-corpo. */
function drawEdges(context, columns, rows) {
  const width = columns * T, height = rows * T;
  // Alto: faixas do céu e prédios distantes.
  ["#2a2458", "#4a2f72", "#7a3f7e", "#b8586f", "#f08a5c"].forEach((color, i) => px(context, color, 0, i * 8, width, 8));
  for (let i = 0; i < 26; i += 1) {
    const w = 14 + Math.floor(hash(i, 1) * 5) * 4, h = 6 + Math.floor(hash(i, 2) * 8) * 2, x = i * 21 - 4;
    px(context, "#241c46", x, 38 - h, w, h);
    for (let wy = 38 - h + 3; wy < 36; wy += 5) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (hash(wx, wy) > 0.5) px(context, "#ffcf7a", wx, wy, 2, 2);
  }
  // Lados e baixo: telhados e ruas acesas, vistos do alto.
  const abyss = (x0, y0, w, h) => {
    px(context, "#17132f", x0, y0, w, h);
    for (let y = y0; y < y0 + h; y += 16) for (let x = x0; x < x0 + w; x += 20) {
      const n = hash(x, y);
      px(context, n > 0.6 ? "#2b2450" : n > 0.3 ? "#221c42" : "#322a5a", x + 1, y + 1, Math.min(17, x0 + w - x - 1), 12);
      if (n > 0.45) px(context, n > 0.75 ? "#ffcf7a" : "#4fd0ea", x + 4 + Math.floor(n * 8), y + 5, 2, 2);
      if (n > 0.7) px(context, "#ffcf7a", x + 10, y + 8, 2, 2);
    }
  };
  abyss(0, T, T, height - T);
  abyss(width - T, T, T, height - T);
  abyss(T, height - T, width - T * 2, T);
  // Guarda-corpo em volta da plataforma.
  const rail = (x, y, w, h) => { px(context, OUT, x - 1, y - 1, w + 2, h + 2); px(context, "#e07a3a", x, y, w, h); px(context, "#ffb06a", x, y, w > h ? w : 2, w > h ? 2 : h); };
  px(context, OUT, T - 6, T - 4, width - T * 2 + 12, 4);
  px(context, OUT, T - 6, height - T, width - T * 2 + 12, 8);
  px(context, "#6a7196", T - 4, height - T + 2, width - T * 2 + 8, 4);
  px(context, OUT, T - 6, T - 4, 6, height - T * 2 + 8);
  px(context, OUT, width - T, T - 4, 6, height - T * 2 + 8);
  for (let x = T; x <= width - T; x += T * 2) { rail(x - 2, T - 18, 4, 16); rail(x - 2, height - T + 6, 4, 14); }
  rail(T - 6, T - 18, width - T * 2 + 12, 4);
  rail(T - 6, height - T + 18, width - T * 2 + 12, 4);
  rail(T - 10, T - 18, 4, height - T * 2 + 38);
  rail(width - T + 6, T - 18, 4, height - T * 2 + 38);
}

/** Camada fixa: plataforma, isoladores, caixas, disjuntores inteiros e o transformador. */
export function drawCatStatic(context, grid, columns, rows, fuses = []) {
  px(context, "#17132f", 0, 0, columns * T, rows * T);
  const each = (paint) => { for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  const inner = (x, y) => x > 0 && y > 0 && x < columns - 1 && y < rows - 1;
  each((_, left, top, x, y) => { if (inner(x, y)) drawPlate(context, left, top, x, y); });
  drawEdges(context, columns, rows);
  // Sombra do que é alto sobre a chapa logo abaixo.
  each((tile, left, top, x, y) => { if (inner(x, y) && tile === EMPTY && y > 1 && grid[(y - 1) * columns + x] !== EMPTY) px(context, "rgba(8,6,26,.28)", left, top, T, 6); });
  drawTransformer(context);
  each((tile, left, top, x, y) => {
    if (!inner(x, y) || isTransformer(x, y)) return;
    if (tile === WALL) drawInsulator(context, left, top);
    else if (tile === CRATE && !fuses.some((fuse) => fuse.x === x && fuse.y === y)) (hash(x * 5 + 2, y * 11 + 3) > 0.45 ? drawSpool : drawYarnBox)(context, left, top);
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
  if (line.alive && !flicker) each("#4fd0ea", 2);
  // Presilhas.
  for (const point of line.path) { px(context, OUT, point.x * T + 13, point.y * T + 13, 14, 14); px(context, line.alive ? "#8c94c0" : "#4a4e68", point.x * T + 15, point.y * T + 15, 10, 10); px(context, flicker ? "#ffe14d" : line.alive ? "#4fd0ea" : "#26263a", point.x * T + 18, point.y * T + 18, 4, 4); }
}

function drawBolt(context, x1, y1, x2, y2, seed, time, color = "#4ff3ff") {
  const frame = Math.floor(time * 18), length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const points = [[x1, y1]];
  for (let i = 1; i < 5; i += 1) {
    const p = i / 5, jitter = (hash(seed * 3 + i, frame) - 0.5) * 16;
    points.push([x1 + (x2 - x1) * p - ((y2 - y1) / length) * jitter, y1 + (y2 - y1) * p + ((x2 - x1) / length) * jitter]);
  }
  points.push([x2, y2]);
  for (const [width, stroke] of [[6, "rgba(79,243,255,.3)"], [4, color], [2, "#ffffff"]]) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.beginPath();
    points.forEach(([x, y], index) => (index ? context.lineTo(Math.round(x), Math.round(y)) : context.moveTo(Math.round(x), Math.round(y))));
    context.stroke();
  }
}

export function drawCatFloor(context, stage, time) {
  if (!stage) return;
  for (const line of stage.lines) {
    drawLine(context, line, time);
    const left = line.fuse.x * T, top = line.fuse.y * T;
    if (line.alive) {
      drawFuseBox(context, left, top);
      const on = line.warn > 0 ? Math.floor(time * 12) % 2 : Math.floor(time * 2) % 2;
      px(context, OUT, left + 24, top + 4, 7, 6);
      px(context, on ? "#7dffcf" : "#1a8a62", left + 25, top + 5, 5, 4);
    } else {
      // Base queimada, com fumaça.
      pixelEllipse(context, left + 20, top + 24, 16, 10, "#1d1930");
      px(context, OUT, left + 9, top + 22, 22, 10);
      px(context, "#7a5420", left + 11, top + 24, 18, 6);
      px(context, "#2b2333", left + 14, top + 22, 5, 6); px(context, "#2b2333", left + 23, top + 25, 5, 5);
      const p = (time * 0.5 + line.fuse.x * 0.3) % 1;
      pixelEllipse(context, left + 20 + Math.sin(p * 5) * 3, top + 18 - p * 24, 4 + p * 4, 3 + p * 3, `rgba(150,150,180,${(0.4 * (1 - p)).toFixed(2)})`);
    }
    // Pulso: um clarão com raios correndo pelo cabo.
    line.pulse.forEach((tile, index) => {
      px(context, "rgba(79,243,255,.35)", tile.x * T, tile.y * T, T, T);
      pixelEllipse(context, tile.x * T + 20, tile.y * T + 20, 15, 13, "rgba(159,252,255,.65)");
      pixelEllipse(context, tile.x * T + 20, tile.y * T + 20, 8, 7, "#ffffff");
      drawBolt(context, tile.x * T + 3, tile.y * T + 5 + index * 8, tile.x * T + 37, tile.y * T + 34 - index * 8, line.id * 9 + index, time);
    });
  }
  // Casas que vão levar a descarga do gato.
  for (const tile of stage.danger) {
    const left = tile.x * T, top = tile.y * T;
    const blink = Math.floor(time * (6 + tile.warn * 10)) % 2;
    px(context, `rgba(255,225,77,${(0.2 + tile.warn * 0.3 + (blink ? 0.12 : 0)).toFixed(2)})`, left + 2, top + 2, T - 4, T - 4);
    const color = blink ? "#ffe14d" : "#ff6b3d";
    for (const [cx, cy, w, h] of [[2, 2, 8, 2], [2, 2, 2, 8], [30, 2, 8, 2], [36, 2, 2, 8], [2, 36, 8, 2], [2, 30, 2, 8], [30, 36, 8, 2], [36, 30, 2, 8]]) px(context, color, left + cx, top + cy, w, h);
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

const RAT_COLORS = {
  rat: { body: "#6f7fa8", dark: "#475478", light: "#a9b8dc", glow: "#4ff3ff" },
  dasher: { body: "#a8527c", dark: "#6e2f54", light: "#e08cb4", glow: "#ffe14d" },
};

function drawRat(context, rat, time, { fleeing = false } = {}) {
  const c = RAT_COLORS[rat.type];
  const dashing = rat.mode === "dash", alert = rat.mode === "alert", resting = rat.mode === "rest";
  const run = Math.floor(time * (dashing || fleeing ? 18 : 8) + rat.id) % 2;
  const flip = rat.dir === "left" || (rat.dir === "up" && rat.id % 2) ? -1 : 1;
  context.save();
  context.translate(Math.round(rat.x) + (alert ? Math.round(Math.sin(time * 50)) : 0), Math.round(rat.y));
  context.scale(flip, 1);
  if (!rat.alive) {
    context.globalAlpha = Math.max(0, 1 - rat.dying / 0.9);
    context.translate(0, -rat.dying * 26);
    context.scale(1, -1);
  } else pixelEllipse(context, 0, 13, 14, 4, "rgba(8,6,26,.45)");
  // Rabo de fio com a tomada na ponta.
  px(context, OUT, -22, 3 + run, 12, 4); px(context, c.glow, -21, 4 + run, 11, 2);
  px(context, OUT, -26, 0 + run, 6, 8); px(context, "#e4eaf4", -25, 1 + run, 4, 6); px(context, "#c9a43a", -28, 2 + run, 3, 1); px(context, "#c9a43a", -28, 5 + run, 3, 1);
  // Patas.
  for (const fx of [-7, 5]) px(context, OUT, fx + (run ? 2 : -1), 9, 5, 5);
  // Corpo e cabeça.
  pixelEllipse(context, -2, 3, 13, 10, OUT);
  pixelEllipse(context, -2, 3, 11, 8, c.body);
  pixelEllipse(context, -4, 0, 7, 4, c.light);
  px(context, c.dark, -9, 8, 14, 2);
  pixelEllipse(context, 9, 3, 9, 8, OUT);
  pixelEllipse(context, 9, 3, 7, 6, c.body);
  px(context, OUT, 15, 3, 5, 5); px(context, c.light, 14, 4, 4, 3); px(context, "#ff9ec4", 17, 3, 3, 3);
  // Orelhas.
  pixelEllipse(context, 3, -6, 6, 6, OUT); pixelEllipse(context, 3, -6, 4, 4, "#ff9ec4");
  // Olho: vermelho quando vai disparar, fechado quando descansa.
  if (resting) px(context, OUT, 9, 2, 5, 2);
  else { px(context, "#ffffff", 9, 0, 5, 5); px(context, alert || dashing ? "#ff2f4f" : OUT, 11, 1, 3, 3); }
  px(context, "#ffffff", 13, 8, 2, 3);
  context.restore();
  if (!rat.alive) return;
  if (dashing || (rat.type === "rat" && Math.floor(time * 4 + rat.id) % 4 === 0)) drawStatic(context, rat.x, rat.y, time, dashing ? 4 : 2, 14);
  if (alert) { px(context, OUT, rat.x - 4, rat.y - 32, 8, 16); px(context, "#ff4d6d", rat.x - 2, rat.y - 30, 4, 7); px(context, "#ff4d6d", rat.x - 2, rat.y - 21, 4, 3); }
}

// ------------------------------------------------------------------ gato na fase e efeitos por cima

export function drawCatEntities(context, stage, time) {
  if (!stage) return;
  const { cat } = stage;
  const fleeing = stage.phase === "blackout";
  for (const rat of stage.rats) {
    // No apagão os ratos correm para fora da plataforma.
    const away = fleeing ? stage.phaseTime * 260 * (rat.x < 260 ? -1 : 1) : 0;
    drawRat(context, fleeing ? { ...rat, x: rat.x + away, dir: away < 0 ? "left" : "right", mode: "walk" } : rat, time, { fleeing });
  }
  for (const orb of stage.orbs) {
    // Bolinha de estática: nasce pequena, quica e some.
    const r = 4 + orb.grow * 6 + Math.round(Math.sin(time * 12) * orb.grow);
    const y = orb.y - Math.abs(Math.sin(time * 7)) * 5;
    context.globalAlpha = Math.max(0.2, orb.fade);
    pixelEllipse(context, orb.x, orb.y + 12, r, 3, "rgba(8,6,26,.4)");
    pixelEllipse(context, orb.x, y, r + 4, r + 4, "rgba(255,225,77,.3)");
    pixelEllipse(context, orb.x, y, r, r, "#f0a92e");
    pixelEllipse(context, orb.x, y, r - 2, r - 2, "#ffe14d");
    pixelEllipse(context, orb.x - 1, y - 2, r - 5, r - 5, "#ffffff");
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
      for (let i = 0; i < 28; i += 1) {
        const a = (i / 28) * Math.PI * 2 + time * 0.7;
        const color = i % 7 < alive + 1 ? "#4ff3ff" : "#33587a";
        px(context, color, cat.x + Math.cos(a) * (36 + pulse) - 2, y - 17 + Math.sin(a) * (30 + pulse) - 1, 4, 3);
      }
      context.fillStyle = `rgba(79,243,255,${(0.05 + alive * 0.03).toFixed(2)})`;
      context.beginPath();
      context.ellipse(cat.x, y - 17, 36 + pulse, 30 + pulse, 0, 0, Math.PI * 2);
      context.fill();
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
    context.fillStyle = "rgba(255,246,168,.35)";
    context.beginPath(); context.arc(cat.x, feet - 14, 32, 0, Math.PI * 2); context.fill();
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
