// Moradores do Parque de Ampéria e o Guarda Bento (missão secundária "Peixes Faiscantes").
// Mesma escala dos outros personagens da cidade: "pixels" de 2 px, luz de cima à esquerda e
// contorno escuro. Cada morador é montado com uma cabeça, um corpo e uma paleta.
const OUT = "#0d0b1e";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
/** Elipse cheia em faixas de 2 px. */
export function pixelEllipse(context, cx, cy, rx, ry, color) {
  if (rx <= 0 || ry <= 0) return;
  context.fillStyle = color;
  for (let dy = -ry; dy < ry; dy += 2) {
    const mid = dy + 1;
    const half = rx * Math.sqrt(Math.max(0, 1 - (mid * mid) / (ry * ry)));
    if (half >= 0.5) context.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.max(1, Math.round(half * 2)), 2);
  }
}
const mirror = (rows) => rows.map((half) => half + [...half.slice(0, -1)].reverse().join(""));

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

// ------------------------------------------------------------------ peças (metade esquerda; a última coluna é o meio)
// H/h = cabelo, s/S = pele, e = olho, c = bochecha, m = boca, A/a = roupa de cima, B/b = roupa de baixo, F = sapato.
const FACE = ["..khssss", "..ksesss", "..ksesss", "..kcssSS", "..kkssmm", "...kksss"];
const HEADS = {
  guard: [
    "...kkkkk", "..kAAaaa", ".kAAaaay", ".kAAAAyy", ".kbbbbby", ".kkkkkkk",
    "..khssss", "..ksesss", "..ksesss", "..kcssSS", "..kHHHHH", "...ksssm", "....ksss",
  ],
  short: ["...kkkkk", "..kHhhHH", ".kHhHHHH", ".kHHHHHH", ".kHHsHHs", ".kHsssss", ...FACE.slice(1), "....ksss"],
  bald: [".......k", "....kkks", "...ksssL", "..ksssLL", "..ksssss", ".kHsssss", ".kHssHHs", ".kHsesss", "..kcssSS", "..kHHHHH", "..kHHHmm", "...kHHHH", "....kHHH"],
  helmet: ["...kkkkk", "..kYyYYY", ".kYyYkkk", ".kYyYkww", "kYYYYkkk", "kkkkkkkk", ...FACE, "....ksss"],
  long: ["...kkkkk", "..kHhhHH", ".kHhHHHH", ".kHHHHHs", ".kHHHsss", ".kHHssss", ".kHsesss", ".kHsesss", ".kHcssSS", ".kHkssmm", ".kHHksss", ".kHHkkss", ".kHk.kss"],
  band: ["...kkkkk", "..kHhhHH", ".kHhHHHH", ".kaaaaaa", ".kAAAAAA", ".kHsssss", ...FACE.slice(1), "....ksss"],
  beret: ["......kk", "..kkkkkA", ".kAAaaaa", "kAAAAAAA", "kAAAAAAA", ".kkHHHHH", ".kHHssss", ".kHsesss", ".kHsesss", ".kHcssSS", "..kHssmm", "...kHsss", "....ksss"],
  paper: ["...kkkkk", "...kWWWW", "...kWaWa", "..kWWaWa", "..kAAAAA", ".kHHHHHH", ".kHHssss", ".kHsesss", ".kHsesss", ".kHcssSS", "..kkssmm", "...kksss", "....ksss"],
  // Chapéu de aba larga, óculos escuros (à noite!) e cachecol até o nariz.
  fedora: ["....kkkk", "...khhhH", "..khHHHH", "..khHHHH", "..kaaaaa", "kkkkkkkk", "khhHHHHH", ".kkkkkkk", "..kwwwkw", "..kkwkkk", "..ksssss", "..kaaAAA", "..kAAAAA"],
};
const BODIES = {
  guard: ["..kaakWW", ".kaAAAkk", "kaAyyAAk", "kAAyyAAk", "kAAkAAAk", "kAAkAAAy", "kAAkkkkk", "kAkkbyyb", "ksskBBBB", ".kkkBBBB", "...kBBBk", "...kBBkk", "..kkkkk.", "..kFFFk."],
  shirt: ["...kaakk", "..kaAAAA", ".kaAAAAA", ".kAAAAAA", ".kAkAAAA", ".kAkAAAA", ".kskAAAA", ".kskAAAA", "..kkBBBB", "...kBBBB", "...kBBBk", "...kBBkk", "..kkkkk.", "..kFFFk."],
  vest: ["...kaakk", "..kaAAAA", ".kBAAyAA", ".kBAAyAA", ".kBkAyAA", ".kBkWWWW", ".kskAyAA", ".kskAyAA", "..kktttt", "...kBBBB", "...kBBBk", "...kBBkk", "..kkkkk.", "..kFFFk."],
  dress: ["...kaakk", "..kaAAAA", ".kaAAAAA", ".kAkAAAA", ".kAkBBBB", ".kskAAAA", ".kskAaAA", "..kAAAAA", "..kAaAAA", ".kAAAAAA", ".kAAaAAA", ".kkkkkkk", "...kssk.", "...kFFk."],
  apron: ["...kaakk", "..kaAAAA", ".kaAAWWW", ".kAkWWWW", ".kAkWWWW", ".kskWaWW", ".kskWWWW", "..kkWWWW", "...kWWWW", "...kBBBB", "...kBBBk", "...kBBkk", "..kkkkk.", "..kFFFk."],
  // Sobretudo com a gola levantada, botões dourados e cinto.
  coat: ["..kkaAAA", ".kbbkAAB", "kbBBBkkB", "kbBkBBBy", "kbBkBBBB", "kBBkBBBy", "kBBkttty", "kBBkBBBB", "ksskBBBy", ".kkkBBBB", "..kbBBBB", "..kBBBkk", "..kkkkk.", "..kFFFk."],
};
const SKIN = { light: { s: "#f3c49c", S: "#d79a72", L: "#ffe0c0", c: "#f59a92" }, tan: { s: "#d99a68", S: "#b5734a", L: "#f0bb8c", c: "#d9705c" }, dark: { s: "#8a5638", S: "#69402a", L: "#a86f4a", c: "#a84e46" } };
const BASE = { k: OUT, e: OUT, m: "#a83c50", W: "#fff4e2", y: "#ffe14d" };

const PEOPLE = {
  guard: { head: "guard", body: "guard", colors: { ...BASE, ...SKIN.tan, m: "#7a3040", H: "#3a2a30", h: "#5a4048", A: "#2a5aa8", a: "#5c94e0", B: "#1f3568", b: "#16244a", F: "#22253a" } },
  kid: { head: "long", body: "dress", short: true, colors: { ...BASE, ...SKIN.dark, H: "#3a2430", h: "#6a4452", A: "#f0b52e", a: "#ffe07a", B: "#e07a3a", F: "#e04a50" } },
  elder: { head: "bald", body: "shirt", colors: { ...BASE, ...SKIN.light, H: "#d2dbe9", h: "#f8fbff", A: "#4aa954", a: "#73c966", B: "#8a6a4a", F: "#4a2c26" } },
  icecream: { head: "paper", body: "apron", colors: { ...BASE, ...SKIN.tan, H: "#7a3040", h: "#a84e5c", A: "#e0588c", a: "#ff9ec4", B: "#3d5aa8", F: "#2f3750" } },
  jogger: { head: "band", body: "shirt", colors: { ...BASE, ...SKIN.dark, H: "#2e2235", h: "#4a3540", A: "#25c4ea", a: "#7cf0ff", B: "#962c88", F: "#ffe073" } },
  painter: { head: "beret", body: "shirt", colors: { ...BASE, ...SKIN.light, H: "#b5521f", h: "#e57a30", A: "#a82a3c", a: "#e04a50", B: "#2f3750", F: "#4a2c26" } },
  student: { head: "short", body: "shirt", colors: { ...BASE, ...SKIN.tan, H: "#27405a", h: "#3f6a8a", A: "#7a5ad0", a: "#a98cf0", B: "#2a3f7a", F: "#e4eaf4" } },
  tourist: { head: "long", body: "dress", colors: { ...BASE, ...SKIN.light, H: "#c08a1c", h: "#ffe073", A: "#25a08a", a: "#7de0c0", B: "#fff4e2", F: "#b5521f" } },
  technician: { head: "helmet", body: "vest", colors: { ...BASE, ...SKIN.tan, H: "#4a2c26", h: "#7a4e3a", Y: "#f0b52e", y: "#ffe073", w: "#c2ecff", A: "#e0662a", a: "#ff9a4e", B: "#2a4a7a", t: "#6e4232", F: "#3a2a2a" } },
  informant: { head: "fedora", body: "coat", colors: { ...BASE, ...SKIN.tan, H: "#3b3560", h: "#5f5890", w: "#59d8ff", A: "#7e1c3e", a: "#c23a5e", B: "#8a6a48", b: "#b8946a", t: "#4a3224", y: "#ffd75e", F: "#221c30" } },
};
export const PEOPLE_IDS = Object.freeze(Object.keys(PEOPLE));

/** Linhas de texto do morador inteiro (também usadas nos testes). */
export function personRows(id) {
  const { head, body, short } = PEOPLE[id];
  const lower = BODIES[body];
  return mirror([...HEADS[head], ...(short ? [...lower.slice(0, 4), ...lower.slice(7, 9), ...lower.slice(11)] : lower)]);
}
/** Rosto do morador para o retrato da caixa de diálogo. */
export const personFace = (id) => ({ rows: personRows(id).slice(0, 13), colors: PEOPLE[id].colors });
export const GUARD_FACE = Object.freeze(personFace("guard"));
export const TECHNICIAN_FACE = Object.freeze(personFace("technician"));
export const INFORMANT_FACE = Object.freeze(personFace("informant"));

/** Peixinho faiscante, para os ícones da missão. */
export const FISH_ICON = Object.freeze({
  rows: [
    ".......y.......", "k...kkkkkk..y..", "kk.kOOWWOOkk...", "kOkOLWWWOOOOk..", "kOOOOOWWOOeOOk.",
    "kOOOOOOWOOOOOk.", "kOkOOOOOWWWOk..", "kk.kwwwWWWkk...", "k...kkkkkk..y..", "..y.....y......",
  ],
  colors: { k: OUT, O: "#ff8a3d", L: "#ffd08a", W: "#fff4e2", w: "#e2b48c", e: OUT, y: "#ffe14d" },
});

function questMark(context, x, top, time) {
  const cy = top - 12 - Math.round(Math.abs(Math.sin(time * 4)) * 3);
  px(context, OUT, x - 7, cy - 9, 14, 16);
  px(context, "#ffe14d", x - 6, cy - 8, 12, 14);
  px(context, OUT, x - 1, cy - 6, 2, 7);
  px(context, OUT, x - 1, cy + 3, 2, 2);
  px(context, OUT, x - 2, cy + 7, 4, 2);
}

/**
 * Um morador com os pés em (x, y). `scared` treme de susto, `cheer` pula de alegria,
 * `run` (−1, 1) corre para um lado e `talking` mexe a boca.
 */
export function drawPerson(context, id, x, y, time, { talking = false, scared = false, cheer = false, run = 0, sit = false } = {}) {
  const image = textSprite(`person-${id}`, personRows(id), PEOPLE[id].colors);
  const colors = PEOPLE[id].colors;
  const phase = PEOPLE_IDS.indexOf(id) * 0.7;
  const hop = cheer ? Math.abs(Math.sin(time * 7 + phase)) * 9 : run ? Math.abs(Math.sin(time * 9)) * 4 : 0;
  const breathe = hop ? 0 : Math.floor(time * 1.3 + phase) % 2;
  const shiver = scared && Math.floor(time * 1.1 + phase) % 3 === 0 ? Math.round(Math.sin(time * 40)) : 0;
  const cut = sit ? 10 : run ? 6 : 0;
  const cx = Math.round(x) + shiver;
  const top = Math.round(y - image.height - breathe - hop) + (sit ? 8 : 0);
  pixelEllipse(context, x, y, sit ? 16 : 13, 3, "rgba(10,14,40,.42)");
  if (cut) context.drawImage(image, 0, 0, image.width, image.height - cut, cx - image.width / 2, top, image.width, image.height - cut);
  else context.drawImage(image, cx - image.width / 2, top);
  if (sit) {
    // Pernas dobradas para a frente do banco.
    for (const dx of [-9, 1]) { px(context, OUT, cx + dx - 1, y - 12, 10, 13); px(context, colors.B, cx + dx + 1, y - 11, 6, 8); px(context, colors.F, cx + dx, y - 4, 8, 4); }
  }
  if (run) {
    // Passada: uma perna na frente e a outra atrás.
    const stride = Math.round(Math.sin(time * 9) * 6), feet = Math.round(y - hop);
    for (const dx of [stride, -stride]) { px(context, OUT, cx + dx - 4, feet - 8, 8, 8); px(context, colors.B, cx + dx - 2, feet - 8, 4, 4); px(context, colors.F, cx + dx - 3 + (run > 0 ? 1 : -1), feet - 4, 6, 3); }
  }
  if (cheer) for (const side of [-1, 1]) { px(context, OUT, cx + side * 14 - 3, top + 14, 6, 14); px(context, colors.s, cx + side * 14 - 1, top + 16, 2, 4); px(context, colors.A, cx + side * 14 - 1, top + 20, 2, 7); }
  if (talking && Math.floor(time * 8) % 2) px(context, "#5a1030", cx - 2, top + (id === "elder" || id === "guard" ? 22 : 20), 4, 3);
  return { cx, top };
}

/** Guarda Bento. `whistle` apita com a mão erguida; `salute` bate continência. */
export function drawGuard(context, x, y, time, { attention = false, whistle = false, whistleText = "", salute = false, talking = false, cheer = false } = {}) {
  const { cx, top } = drawPerson(context, "guard", x, y, time, { talking, cheer });
  const colors = PEOPLE.guard.colors;
  if (whistle) {
    // Apito na boca e a mão espalmada: "PARADO!".
    px(context, OUT, cx - 1, top + 22, 9, 6); px(context, "#ffe14d", cx, top + 23, 7, 4); px(context, "#fff6c8", cx + 1, top + 23, 3, 1);
    px(context, OUT, cx - 21, top + 14, 9, 22); px(context, colors.A, cx - 18, top + 23, 5, 11); px(context, "#ffffff", cx - 19, top + 16, 6, 7);
    for (let i = 0; i < 3; i += 1) { const r = 6 + ((time * 26 + i * 6) % 18); px(context, "#fff6a8", cx + 8 + r, top + 20 - r * 0.5 + i * 5, 3, 2); }
    if (whistleText) speech(context, cx, top - 8, whistleText);
  } else if (salute) {
    px(context, OUT, cx + 9, top + 13, 10, 7); px(context, "#ffffff", cx + 10, top + 14, 7, 4);
    px(context, OUT, cx + 14, top + 19, 7, 13); px(context, colors.A, cx + 15, top + 19, 4, 11);
  }
  if (attention && !whistle) questMark(context, x, top, time);
}

/** Caixa de ferramentas do técnico, aberta no chão. */
function drawToolbox(context, x, y) {
  px(context, "rgba(10,14,40,.4)", x - 13, y - 1, 28, 4);
  px(context, OUT, x - 5, y - 21, 3, 9); px(context, "#bcc6da", x - 4, y - 20, 1, 8); px(context, OUT, x + 2, y - 23, 5, 11); px(context, "#ffe073", x + 3, y - 22, 3, 5);
  px(context, OUT, x - 13, y - 14, 26, 15); px(context, "#c23240", x - 11, y - 12, 22, 11); px(context, "#ff8a7e", x - 11, y - 12, 22, 2); px(context, "#7e1c2e", x - 11, y - 3, 22, 2);
  px(context, OUT, x - 3, y - 9, 6, 5); px(context, "#ffe073", x - 2, y - 8, 4, 3);
}

/** Téo Fusível, o técnico da usina. `calling` acena com os dois braços e grita por socorro. */
export function drawTechnician(context, x, y, time, { attention = false, calling = false, callText = "", talking = false, cheer = false, scared = false, toolbox = false } = {}) {
  if (toolbox) drawToolbox(context, x + 28, y + 1);
  const { cx, top } = drawPerson(context, "technician", x, y, time, { talking, cheer, scared });
  const colors = PEOPLE.technician.colors;
  // Lanterna do capacete piscando.
  if (Math.floor(time * 2) % 5) { px(context, "#ffffff", cx - 2, top + 6, 4, 2); context.globalAlpha = 0.3; pixelEllipse(context, cx, top + 7, 8, 6, "#c2ecff"); context.globalAlpha = 1; }
  if (calling) {
    const wave = Math.round(Math.sin(time * 11) * 3);
    for (const side of [-1, 1]) {
      const ax = cx + side * 16 + side * wave;
      px(context, OUT, cx + side * 12 - 4, top + 22, 8, 10); px(context, colors.B, cx + side * 12 - 2, top + 23, 4, 7);
      px(context, OUT, ax - 4, top + 8, 8, 17); px(context, colors.B, ax - 2, top + 15, 4, 9); px(context, colors.s, ax - 2, top + 10, 4, 5);
    }
    // Gotas de suor.
    for (let i = 0; i < 2; i += 1) { const fall = (time * 22 + i * 8) % 14; px(context, "#7cf0ff", cx + (i ? 13 : -15), top + 2 + fall, 2, 4); }
    if (callText) speech(context, cx, top - 8, callText);
  } else if (!cheer) {
    // Chave inglesa na mão.
    px(context, OUT, cx + 12, top + 30, 5, 14); px(context, "#bcc6da", cx + 13, top + 31, 3, 12); px(context, OUT, cx + 9, top + 25, 11, 7); px(context, "#e4eaf4", cx + 11, top + 27, 7, 3); px(context, OUT, cx + 13, top + 25, 3, 3);
  }
  if (attention && !calling) questMark(context, x, top, time);
}

/** Balãozinho de fala com a base em `bottom`. */
export function speech(context, x, bottom, message, color = "#a82a3c") {
  context.save();
  context.font = "700 9px Silkscreen, monospace";
  context.textBaseline = "middle";
  context.textAlign = "center";
  const width = Math.ceil(context.measureText(message).width) + 12, top = bottom - 20;
  px(context, OUT, x - width / 2 - 2, top - 2, width + 4, 20);
  px(context, "#fff4e2", x - width / 2, top, width, 16);
  px(context, OUT, x - 4, top + 18, 8, 2);
  px(context, "#fff4e2", x - 2, top + 16, 4, 4);
  context.fillStyle = color;
  context.fillText(message, x, top + 8);
  context.restore();
}

// ------------------------------------------------------------------ objetos dos moradores

function drawBalloon(context, x, y, time) {
  const sway = Math.round(Math.sin(time * 1.4) * 3);
  for (let i = 0; i < 9; i += 1) px(context, "#e4eaf4", x + (sway * i) / 9, y - i * 4, 1, 4);
  const cy = y - 46;
  pixelEllipse(context, x + sway, cy, 11, 13, OUT); pixelEllipse(context, x + sway, cy, 9, 11, "#e04a50");
  pixelEllipse(context, x + sway - 3, cy - 4, 4, 4, "#ff8a7e"); px(context, "#ffffff", x + sway - 5, cy - 7, 3, 3);
  px(context, OUT, x + sway - 2, cy + 12, 4, 3);
}
function drawIceCart(context, x, y, time) {
  // Guarda-sol listrado, caixa rosa e uma casquinha de placa.
  pixelEllipse(context, x, y, 27, 4, "rgba(10,14,40,.42)");
  px(context, OUT, x + 6, y - 74, 4, 46); px(context, "#d2dbe9", x + 7, y - 74, 2, 46);
  for (let i = 0; i < 6; i += 1) { const w = 16 + i * 8; px(context, OUT, x + 8 - w / 2 - 2, y - 84 + i * 3, w + 4, 4); }
  for (let i = 0; i < 6; i += 1) { const w = 16 + i * 8; for (let s = 0; s < w; s += 8) px(context, Math.floor((s - w / 2) / 8) % 2 ? "#ff86d6" : "#fff4e2", x + 8 - w / 2 + s, y - 83 + i * 3, Math.min(8, w - s), 3); }
  px(context, OUT, x - 24, y - 34, 50, 28); px(context, "#e0588c", x - 22, y - 32, 46, 24); px(context, "#ff9ec4", x - 22, y - 32, 46, 4); px(context, "#a83c6c", x - 22, y - 12, 46, 4);
  px(context, "#fff4e2", x - 17, y - 26, 36, 11);
  for (const [dx, color] of [[-12, "#7de0c0"], [-1, "#ffe07a"], [10, "#ff9ec4"]]) { px(context, "#c98a4a", x + dx, y - 20, 4, 4); px(context, color, x + dx - 1, y - 24, 6, 4); }
  for (const dx of [-14, 16]) { pixelEllipse(context, x + dx, y - 4, 7, 7, OUT); pixelEllipse(context, x + dx, y - 4, 4, 4, "#8f9bb6"); px(context, "#fff", x + dx - 1, y - 5, 2, 2); }
  if (Math.floor(time * 2) % 4 === 0) px(context, "#ffffff", x - 18, y - 31, 6, 1);
}
function drawEasel(context, x, y) {
  px(context, "rgba(10,14,40,.35)", x - 14, y - 1, 32, 4);
  for (const dx of [-13, 11]) { px(context, OUT, x + dx, y - 36, 5, 37); px(context, "#b88152", x + dx + 1, y - 36, 3, 36); }
  px(context, OUT, x - 17, y - 48, 36, 29); px(context, "#fff4e2", x - 15, y - 46, 32, 25);
  px(context, "#8fd4ff", x - 13, y - 44, 28, 10); px(context, "#2f88d6", x - 13, y - 34, 28, 11);
  px(context, "#ff8a3d", x - 6, y - 38, 10, 5); px(context, "#ff8a3d", x - 9, y - 40, 3, 8); px(context, "#ffe14d", x + 6, y - 42, 3, 5); px(context, "#ffe14d", x + 4, y - 39, 3, 5);
  px(context, OUT, x - 17, y - 20, 36, 4); px(context, "#d8a876", x - 15, y - 19, 32, 2);
}

/** Morador com o objeto dele (balão, carrinho, cavalete…), com os pés em (x, y). */
export function drawVillager(context, id, x, y, time, options = {}) {
  if (id === "painter") drawEasel(context, x - 34, y + 2);
  drawPerson(context, id, x, y, time, { ...options, sit: id === "elder" && !options.cheer });
  if (id === "kid") drawBalloon(context, x + 15, y - 20, time);
  if (id === "icecream") drawIceCart(context, x + 38, y + 2, time);
  if (id === "painter") { px(context, OUT, x - 20, y - 25, 9, 3); px(context, "#ffe14d", x - 22, y - 25, 3, 3); }
  if (id === "elder" && !options.cheer) {
    // Jornal aberto: "KRANT".
    px(context, OUT, x - 14, y - 27, 28, 17); px(context, "#fff4e2", x - 12, y - 25, 12, 13); px(context, "#e2d6c2", x, y - 25, 12, 13);
    for (let i = 0; i < 4; i += 1) { px(context, "#8f8a9a", x - 10, y - 23 + i * 3, 8, 1); px(context, "#8f8a9a", x + 2, y - 23 + i * 3, 8, 1); }
  }
  if (id === "student") { px(context, OUT, x - 9, y - 26, 18, 12); px(context, "#ff86d6", x - 7, y - 24, 14, 8); px(context, "#fff4e2", x - 5, y - 22, 10, 2); }
  if (id === "tourist") { px(context, OUT, x - 8, y - 27, 16, 11); px(context, "#66728f", x - 6, y - 25, 12, 7); pixelEllipse(context, x, y - 21, 3, 3, "#7cf0ff"); if (Math.floor(time) % 7 === 0 && time % 1 < 0.12) pixelEllipse(context, x, y - 21, 13, 13, "rgba(255,255,255,.7)"); }
}

// ------------------------------------------------------------------ lago da cidade

/**
 * O lago do parque visto da cidade, num canvas de 320×230 com o centro em (160, 130).
 * Enquanto a missão não é feita, ele fica interditado e os peixes pulam soltando faíscas.
 */
export function drawCityPond(context, time, { calm = false } = {}) {
  const cx = 160, cy = 130, rx = 128, ry = 77;
  const colors = ["#ff8a3d", "#7cf0ff", "#ffe07a", "#ff86d6"];
  for (let i = 0; i < 4; i += 1) {
    const a = time * (0.25 + i * 0.06) * (i % 2 ? -1 : 1) + i * 1.7, r = 0.35 + (i % 3) * 0.17;
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r, side = -Math.sin(a) * (i % 2 ? -1 : 1) > 0 ? 1 : -1;
    context.globalAlpha = 0.55;
    pixelEllipse(context, x, y, 8, 4, colors[i]); px(context, colors[i], x - side * 11 - 2, y - 4, 4, 7);
    context.globalAlpha = 1;
    if (!calm && Math.floor(time * 6 + i) % 5 === 0) px(context, "#fff6a8", x - 6 + (i * 5) % 12, y - 5, 2, 4);
  }
  if (calm) return;
  // Saltos: cada peixe tem seu lugar e seu ritmo.
  for (const [i, sx, sy, dir] of [[0, 88, 118, 1], [1, 226, 140, -1], [2, 130, 172, 1]]) {
    const p = ((time + i * 1.25) % 3.4) / 0.9;
    if (p > 1.25) continue;
    if (p > 1) { pixelEllipse(context, sx + dir * 62, sy + 2, 6 + (p - 1) * 50, 2 + (p - 1) * 16, "rgba(194,236,255,.6)"); continue; }
    const x = sx + dir * 62 * p, y = sy - Math.sin(p * Math.PI) * 50;
    pixelEllipse(context, x, sy + 2, 9, 3, "rgba(8,20,60,.35)");
    context.save();
    context.translate(Math.round(x), Math.round(y));
    context.rotate(dir * (p - 0.5) * 1.5);
    context.scale(dir, 1);
    const fish = textSprite("fish-icon", FISH_ICON.rows, FISH_ICON.colors);
    context.drawImage(fish, -15, -10);
    context.restore();
    for (let s = 0; s < 5; s += 1) { const a = s * 1.3 + Math.floor(time * 14); px(context, s % 2 ? "#ffffff" : "#ffe14d", x + Math.cos(a) * 18, y + Math.sin(a) * 13, 2, 5); }
  }
  // Fita de interdição em volta da margem, presa em cones.
  const posts = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.26; return [cx + Math.cos(a) * (rx + 9), cy + Math.sin(a) * (ry + 7)]; });
  posts.forEach(([x, y], i) => {
    const [nx, ny] = posts[(i + 1) % posts.length], steps = Math.ceil(Math.hypot(nx - x, ny - y) / 5);
    for (let s = 0; s < steps; s += 1) { const p = s / steps, sag = Math.sin(p * Math.PI) * 4; px(context, Math.floor(s / 2) % 2 ? "#1b1a2e" : "#ffe14d", x + (nx - x) * p, y - 13 + (ny - y) * p + sag, 5, 4); }
  });
  for (const [x, y] of posts) {
    px(context, OUT, x - 7, y - 1, 14, 4); px(context, "#e57a30", x - 6, y - 1, 12, 2);
    for (let i = 0; i < 8; i += 1) { const w = 3 + i; px(context, OUT, x - w / 2 - 1, y - 17 + i * 2, w + 2, 2); px(context, i > 2 && i < 5 ? "#fff4e2" : "#e57a30", x - w / 2, y - 17 + i * 2, w, 2); }
  }
}
