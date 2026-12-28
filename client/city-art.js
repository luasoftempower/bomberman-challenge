// Arte de Ampéria, a cidade da energia: pixel art futurista desenhada no código.
// Regras para tudo combinar (e ficar com cara de jogo grande):
// - 1 pixel da arte = 1 unidade do mapa (32 px por tile), a mesma densidade do personagem.
// - Uma paleta só (P). Luz vem de cima à esquerda: topo e esquerda mais claros,
//   base e direita mais escuras; contorno azul-marinho em volta de cada peça.
// - Visão de cima "três quartos": telhado visto de cima, fachada de frente.
// - Tema elétrico: painéis compostos claros, metal, vidro azul, faixas de LED ciano,
//   letreiros holográficos, trilhos de energia nas avenidas e postes de luz.
// Cada prédio tem uma segunda camada só com as luzes (neon), que pulsa por cima.
import { pixelEllipse } from "./kraken-art.js";
import {
  CITY_BUILDINGS, CITY_HEIGHT, CITY_HQ_COURT, CITY_LAND, CITY_MARKET_SQUARE, CITY_MONUMENT, CITY_PARK, CITY_PIER,
  CITY_PLAZA, CITY_POND, CITY_PROPS, CITY_ROADS, CITY_STALLS, CITY_WIDTH, GROUND_SCALE, TILE, buildingDoor,
} from "./city-map.js";

const T = TILE / GROUND_SCALE; // pixels de arte por tile (32)
const GW = CITY_WIDTH / GROUND_SCALE;
const GH = CITY_HEIGHT / GROUND_SCALE;
const OUT = "#141829";

// Paleta: cada rampa vai do escuro para o claro.
const P = {
  grass: ["#1d5238", "#276a44", "#32804d", "#3f9858", "#5db46a", "#94d988"],
  forest: ["#0e2a26", "#133a30", "#1a4c39", "#236044", "#307852", "#4a9663"],
  leaf: ["#1d5238", "#27703f", "#358c48", "#4aa954", "#73c966", "#b2ec92"],
  trunk: ["#2e2235", "#4a3540", "#6a4d52"],
  white: ["#8f9bb3", "#b3bed2", "#d2dbe9", "#e8eef6", "#f8fbff"],
  metal: ["#2f3750", "#47516e", "#66728f", "#8f9bb6", "#bcc6da", "#e4eaf4"],
  graphite: ["#12162a", "#1a2036", "#232a44", "#2e3654", "#3b4566"],
  glass: ["#0d2547", "#123764", "#1a5288", "#2d78b4", "#5eb1e2", "#bff0ff"],
  lit: ["#4a2b2e", "#8a5236", "#cf8a42", "#f0b964", "#ffe0a0", "#fff7de"],
  cyan: ["#09506e", "#0f86b0", "#25c4ea", "#7cf0ff", "#e2ffff"],
  magenta: ["#5a1a5e", "#962c88", "#d548b2", "#ff86d6", "#ffd2f0"],
  yellow: ["#7a4e10", "#c08a1c", "#f0c238", "#ffe073", "#fff5c4"],
  lime: ["#1d6a3a", "#2fa356", "#5fe07c", "#a8ff9e", "#e2ffd8"],
  orange: ["#7a3418", "#b5521f", "#e57a30", "#ffad5e", "#ffd8b0"],
  red: ["#6a1828", "#a82a3c", "#e04a50", "#ff8a7e", "#ffd0c8"],
  water: ["#0d3a78", "#13519a", "#1c6abc", "#2f88d6", "#62b4ee", "#c2ecff"],
  wood: ["#4a2c26", "#6e4232", "#93603f", "#b88152", "#d8a876"],
};

/** A mesma paleta, para outros lugares da cidade (o laboratório por dentro). */
export const CITY_PALETTE = P;

// ------------------------------------------------------------------ utilidades

const rect = (c, color, x, y, w, h) => {
  if (w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const tiles = ({ x, y, w, h }) => ({ X: x * T, Y: y * T, W: w * T, H: h * T });
const shadeA = (alpha) => `rgba(10,14,40,${alpha})`;
const lightA = (alpha) => `rgba(255,255,255,${alpha})`;

function outlined(c, color, x, y, w, h) {
  rect(c, OUT, x - 1, y - 1, w + 2, h + 2);
  rect(c, color, x, y, w, h);
}

/** Bloco com contorno, topo/esquerda claros e base/direita escuras. */
function bevel(c, ramp, x, y, w, h, i = 1) {
  outlined(c, ramp[i + 1], x, y, w, h);
  rect(c, ramp[i + 2], x, y, w, 1);
  rect(c, ramp[i + 2], x, y, 1, h);
  rect(c, ramp[i], x, y + h - 1, w, 1);
  rect(c, ramp[i], x + w - 1, y + 1, 1, h - 1);
}

/** Desenha na camada de luz com brilho em volta. */
function glow(n, color, blur, draw) {
  if (!n) return;
  n.save();
  n.shadowColor = color;
  n.shadowBlur = blur;
  draw(n);
  n.restore();
}

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  return { canvas, context };
}

// ------------------------------------------------------------------ noite neon

// De dia a arte aparece como foi pintada. À noite Ampéria vira um fliperama: a arte fica azul-violeta e mais escura,
// mas o que já é luz (LED, janela acesa, letreiro, faixa de energia) continua aceso.
const NIGHT = [0.44, 0.47, 0.84];
const NIGHT_LIFT = [8, 3, 18];
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Aplica a noite neon numa tela já pintada (pixel a pixel, sem borrar nada). `matte`: nada ali é luz (areia, mar). */
function nightGrade(canvas, { strength = 1, matte = false } = {}) {
  const context = canvas.getContext("2d");
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  const mul = NIGHT.map((value) => 1 - (1 - value) * strength);
  const lift = NIGHT_LIFT.map((value) => value * strength);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const chroma = (max - min) / 255;
    // Verde claro é grama/folha (não é luz), a não ser que esteja estourado (LED verde).
    const greenish = g === max && g - Math.max(r, b) > 20 && max < 250;
    const light = greenish || matte ? 0 : smooth(205, 245, max) * smooth(0.07, 0.2, chroma);
    const dark = 1 - light;
    // Superfícies claras (calçada, praça, paredes brancas) escurecem um pouco mais, para a luz se destacar.
    const press = 1 - 0.3 * smooth(120, 250, max) * strength;
    data[i] = Math.min(255, r * (mul[0] * press * dark + light) + lift[0] * dark);
    data[i + 1] = Math.min(255, g * (mul[1] * press * dark + light) + lift[1] * dark);
    data[i + 2] = Math.min(255, b * (mul[2] * press * dark + light) + lift[2] * dark);
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** Poça de luz no chão em anéis de pixel (sem degradê borrado). */
function lightPool(c, cx, cy, rx, ry, color, alpha = 0.07, rings = 4) {
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = alpha;
  for (let i = 0; i < rings; i += 1) {
    const k = 1 - i / rings;
    pixelEllipse(c, Math.round(cx), Math.round(cy), Math.round(rx * k), Math.round(ry * k), color, 1);
  }
  c.restore();
}

// ------------------------------------------------------------------ letreiros (fonte 3×5)

const FONT = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111",
  G: "011100101101011", I: "111010010010111", K: "101110100110101", L: "100100100100111", M: "101111111101101",
  N: "110101101101101", O: "010101101101010", P: "110101110100100", R: "110101110101101", S: "011100010001110",
  T: "111010010010010", U: "101101101101111", V: "101101101101010", Y: "101101010010010", 1: "010110010010111",
  2: "110001010100111", 3: "110001010001110", 4: "101101111001001", 5: "111100110001110", 7: "111001010010010",
  " ": "000000000000000",
};
const textWidth = (text, size) => text.length * 4 * size - size;

function pixelText(c, text, cx, y, size, color, shine = null) {
  let x = Math.round(cx - textWidth(text, size) / 2);
  for (const letter of text) {
    const glyph = FONT[letter] || FONT[" "];
    for (let i = 0; i < 15; i += 1) {
      if (glyph[i] !== "1") continue;
      const px = x + (i % 3) * size, py = y + Math.floor(i / 3) * size;
      rect(c, color, px, py, size, size);
      if (shine && size > 1) rect(c, shine, px, py, size, 1);
    }
    x += 4 * size;
  }
}

/** Letreiro holográfico: placa escura com borda de luz, letras brilhantes e linhas de varredura. */
function holoSign(c, n, text, cx, y, { size = 2, ramp = P.cyan, plate = P.graphite[1] } = {}) {
  const w = textWidth(text, size) + 8 * size;
  const h = 5 * size + 6 * size;
  const x = Math.round(cx - w / 2);
  rect(c, OUT, x - 2, y - 2, w + 4, h + 4);
  rect(c, ramp[1], x - 1, y - 1, w + 2, h + 2);
  rect(c, plate, x, y, w, h);
  rect(c, lightA(0.08), x, y, w, Math.floor(h / 2));
  pixelText(c, text, cx, y + 3 * size, size, ramp[3], ramp[4]);
  for (let sy = y + 1; sy < y + h; sy += 2) rect(c, shadeA(0.25), x, sy, w, 1);
  rect(c, ramp[3], x - 1, y - 1, w + 2, 1);
  glow(n, ramp[2], 6, (g) => {
    pixelText(g, text, cx, y + 3 * size, size, ramp[3]);
    rect(g, ramp[2], x - 1, y - 1, w + 2, 1);
    rect(g, ramp[2], x - 1, y + h, w + 2, 1);
  });
  return { x, w, h };
}

function boltIcon(c, x, y, color, s = 1) {
  const shape = ["...##", "..##.", ".##..", "#####", "..##.", ".##..", "##..."];
  shape.forEach((row, ry) => [...row].forEach((cell, rx) => { if (cell === "#") rect(c, color, x + rx * s, y + ry * s, s, s); }));
}

// ------------------------------------------------------------------ peças de construção

function groundShadow(c, x, y, w) {
  rect(c, shadeA(0.32), x + 4, y, w, 4);
  rect(c, shadeA(0.18), x + 8, y + 4, w - 4, 2);
}

/** Faixa de LED: tubo na arte e luz forte (com brilho) na camada de neon. */
function led(c, n, x, y, w, h, ramp = P.cyan) {
  rect(c, ramp[1], x, y, w, h);
  rect(c, ramp[3], x, y, w, 1);
  glow(n, ramp[2], 6, (g) => rect(g, ramp[3], x, y, w, h));
}

/** Parede de painéis compostos com juntas, sombra do beiral e rodapé de metal. */
function panelWall(c, n, x, y, w, h, ramp, { seamX = 32, seamY = 0, trim = P.cyan, plinth = true } = {}) {
  rect(c, OUT, x - 1, y, w + 2, h + 1);
  rect(c, ramp[2], x, y, w, h);
  rect(c, lightA(0.07), x, y, Math.round(w * 0.35), h);
  for (let sx = x + seamX; sx < x + w - 3; sx += seamX) { rect(c, ramp[0], sx, y, 1, h); rect(c, ramp[3], sx + 1, y, 1, h); }
  if (seamY) for (let sy = y + seamY; sy < y + h - 8; sy += seamY) { rect(c, ramp[0], x, sy, w, 1); rect(c, ramp[3], x, sy + 1, w, 1); }
  rect(c, ramp[3], x, y, 1, h);
  rect(c, shadeA(0.14), x + w - 8, y, 8, h);
  rect(c, shadeA(0.32), x, y, w, 4);
  rect(c, shadeA(0.14), x, y + 4, w, 4);
  if (plinth) {
    rect(c, OUT, x - 1, y + h - 8, w + 2, 1);
    rect(c, P.metal[2], x, y + h - 7, w, 7);
    rect(c, P.metal[4], x, y + h - 7, w, 1);
    rect(c, P.metal[1], x, y + h - 2, w, 2);
    if (trim) for (let lx = x + 6; lx < x + w - 6; lx += 14) led(c, n, lx, y + h - 5, 6, 1, trim);
  }
}

/** Janela de vidro com moldura de metal, reflexos, peitoril e (acesa) cortinas e luz quente. */
function glassWindow(c, n, x, y, w, h, { lit = false, frame = P.metal, mullions = 1, rim = null, sill = true } = {}) {
  rect(c, OUT, x - 1, y - 1, w + 2, h + 2);
  rect(c, frame[3], x, y, w, h);
  rect(c, frame[4], x, y, w, 1);
  rect(c, frame[1], x, y + h - 1, w, 1);
  const gx = x + 2, gy = y + 2, gw = w - 4, gh = h - 4;
  const g = lit ? P.lit : P.glass;
  rect(c, g[2], gx, gy, gw, gh);
  rect(c, g[1], gx, gy, gw, 3);
  rect(c, g[3], gx, gy + Math.round(gh * 0.62), gw, gh - Math.round(gh * 0.62));
  if (lit) {
    // Cortinas dos lados e um abajur aceso.
    rect(c, P.white[3], gx, gy, 3, gh);
    rect(c, P.white[2], gx + 3, gy, 1, gh);
    rect(c, P.white[3], gx + gw - 3, gy, 3, gh);
    if (gw > 16) { rect(c, g[4], gx + Math.round(gw * 0.6), gy + gh - 8, 5, 3); rect(c, g[1], gx + Math.round(gw * 0.6) + 2, gy + gh - 5, 1, 5); }
    glow(n, P.lit[3], 6, (l) => rect(l, P.lit[4], gx + 4, gy + 3, gw - 8, gh - 4));
  }
  // Reflexos em diagonal.
  for (let r = 0; r < gh; r += 1) {
    const s1 = gx + Math.round(gw * 0.58) - r;
    for (let k = 0; k < 3; k += 1) if (s1 + k >= gx && s1 + k < gx + gw) rect(c, g[4], s1 + k, gy + r, 1, 1);
    const s2 = s1 + 6;
    if (s2 >= gx && s2 < gx + gw) rect(c, g[4], s2, gy + r, 1, 1);
  }
  rect(c, g[5], gx + gw - 3, gy + 1, 2, 1);
  for (let i = 1; i <= mullions; i += 1) {
    const mx = Math.round(x + (w * i) / (mullions + 1));
    rect(c, frame[3], mx - 1, y, 2, h);
    rect(c, frame[4], mx - 1, y, 1, h);
  }
  if (sill) {
    rect(c, OUT, x - 3, y + h + 1, w + 6, 4);
    rect(c, P.white[4], x - 2, y + h + 1, w + 4, 1);
    rect(c, P.white[2], x - 2, y + h + 2, w + 4, 2);
  }
  if (rim) led(c, n, x, y - 3, w, 1, rim);
}

function roundWindow(c, n, cx, cy, r, { lit = false } = {}) {
  pixelEllipse(c, cx, cy, r + 2, r + 2, OUT, 1);
  pixelEllipse(c, cx, cy, r + 1, r + 1, P.metal[3], 1);
  pixelEllipse(c, cx, cy, r - 1, r - 1, OUT, 1);
  const g = lit ? P.lit : P.glass;
  pixelEllipse(c, cx, cy, r - 2, r - 2, g[2], 1);
  pixelEllipse(c, cx + 1, cy + 2, r - 4, r - 5, g[3], 1);
  rect(c, g[5], cx - Math.round(r / 2), cy - Math.round(r / 2), 2, 2);
  rect(c, g[4], cx - Math.round(r / 2) + 2, cy - Math.round(r / 2) + 2, 1, 1);
  if (lit) glow(n, P.lit[3], 5, (l) => pixelEllipse(l, cx, cy, r - 3, r - 3, P.lit[4], 1));
}

/** Porta automática de vidro com moldura, faixa de luz em cima e capacho de luz. */
function slidingDoor(c, n, cx, bottom, w, h, { frame = P.metal, ramp = P.cyan, glassRamp = P.glass } = {}) {
  const x = Math.round(cx - w / 2), y = bottom - h;
  rect(c, OUT, x - 4, y - 4, w + 8, h + 4);
  rect(c, frame[3], x - 3, y - 3, w + 6, h + 3);
  rect(c, frame[4], x - 3, y - 3, w + 6, 1);
  rect(c, frame[2], x + w + 1, y - 3, 2, h + 3);
  rect(c, OUT, x, y, w, h);
  const half = Math.floor(w / 2);
  for (const px of [x, x + half + 1]) {
    const pw = px === x ? half - 1 : w - half - 1;
    rect(c, glassRamp[2], px, y, pw, h);
    rect(c, glassRamp[1], px, y, pw, 4);
    rect(c, glassRamp[3], px, y + Math.round(h * 0.6), pw, h - Math.round(h * 0.6));
    for (let r = 0; r < h; r += 1) { const sx = px + Math.round(pw * 0.7) - Math.round(r / 2); if (sx >= px && sx < px + pw) rect(c, glassRamp[4], sx, y + r, 1, 1); }
  }
  rect(c, frame[4], x + half - 2, y + Math.round(h * 0.4), 1, 10);
  rect(c, frame[4], x + half + 2, y + Math.round(h * 0.4), 1, 10);
  led(c, n, x - 2, y - 6, w + 4, 2, ramp);
  // Degrau e capacho de luz.
  rect(c, OUT, x - 6, bottom, w + 12, 5);
  rect(c, P.metal[4], x - 5, bottom, w + 10, 1);
  rect(c, P.metal[3], x - 5, bottom + 1, w + 10, 3);
  led(c, n, x + 2, bottom + 2, w - 4, 1, ramp);
}

/** Telhado curvo de metal visto de cima: faixas claras no alto, juntas com rebites e beiral com LED. */
function curvedRoof(c, n, x, y, w, h, ramp, { trim = P.cyan, seam = 12 } = {}) {
  const corner = (r) => (r < 6 ? Math.round(6 - Math.sqrt(Math.max(0, 36 - (6 - r) ** 2))) : 0);
  for (let r = -1; r <= h; r += 1) rect(c, OUT, x + corner(r) - 1, y + r, w - corner(r) * 2 + 2, 1);
  for (let r = 0; r < h; r += 1) {
    const inset = corner(r) + (r < 6 ? 1 : 0);
    const t = r / h;
    const color = t < 0.12 ? ramp[4] : t < 0.4 ? ramp[3] : t < 0.75 ? ramp[2] : ramp[1];
    rect(c, color, x + inset, y + r, w - inset * 2, 1);
  }
  for (let sx = x + seam; sx < x + w - 4; sx += seam) {
    rect(c, ramp[0], sx, y + 3, 1, h - 8);
    rect(c, ramp[4], sx + 1, y + 3, 1, h - 8);
    for (let ry = y + 8; ry < y + h - 8; ry += 9) rect(c, ramp[5], sx - 1, ry, 1, 1);
  }
  rect(c, ramp[5], x + 6, y + 1, w - 12, 1);
  // Beiral.
  rect(c, ramp[5], x, y + h - 6, w, 1);
  rect(c, ramp[2], x, y + h - 5, w, 3);
  rect(c, ramp[0], x, y + h - 2, w, 2);
  if (trim) led(c, n, x + 2, y + h - 4, w - 4, 1, trim);
}

/** Telhado inclinado coberto de painéis solares, com reflexo do céu em diagonal. */
function solarRoof(c, n, x, y, w, h) {
  rect(c, OUT, x - 1, y - 1, w + 2, h + 2);
  rect(c, P.metal[3], x, y, w, h);
  rect(c, P.metal[5], x, y, w, 1);
  const cw = 15, ch = 11;
  for (let py = y + 3; py + ch <= y + h - 6; py += ch + 2) {
    for (let px = x + 3; px + cw <= x + w - 3; px += cw + 2) {
      const diag = Math.abs((px - x) - (py - y) * 1.6 - w * 0.35);
      rect(c, "#1a2a66", px, py, cw, ch);
      rect(c, diag < 22 ? "#4a6ad0" : "#28409a", px, py, cw, ch - 1);
      for (let gx = px + 5; gx < px + cw; gx += 5) rect(c, "#1a2a66", gx, py, 1, ch);
      rect(c, "#1a2a66", px, py + Math.floor(ch / 2), cw, 1);
      if (diag < 22) rect(c, "#a8c4ff", px + 1, py + 1, 3, 1);
    }
  }
  rect(c, P.metal[4], x, y + h - 6, w, 1);
  rect(c, P.metal[2], x, y + h - 5, w, 3);
  rect(c, P.metal[0], x, y + h - 2, w, 2);
  led(c, n, x + 2, y + h - 4, w - 4, 1, P.yellow);
}

/** Laje vista de cima, com mureta e piso de placas. */
function flatRoof(c, x, y, w, h, ramp = P.metal) {
  outlined(c, ramp[4], x, y, w, h);
  rect(c, ramp[Math.min(5, ramp.length - 1)], x, y, w, 1);
  rect(c, ramp[2], x + 3, y + 3, w - 6, h - 6);
  rect(c, ramp[1], x + 3, y + 3, w - 6, 2);
  for (let gx = x + 3 + 16; gx < x + w - 3; gx += 16) rect(c, ramp[1], gx, y + 5, 1, h - 8);
  for (let gy = y + 3 + 12; gy < y + h - 3; gy += 12) rect(c, ramp[1], x + 3, gy, w - 6, 1);
  rect(c, ramp[3], x + w - 4, y + 3, 1, h - 6);
  rect(c, ramp[1], x, y + h - 1, w, 1);
}

function acUnit(c, x, y) {
  bevel(c, P.metal, x, y, 22, 14, 2);
  pixelEllipse(c, x + 8, y + 7, 5, 5, P.metal[1], 1);
  pixelEllipse(c, x + 8, y + 7, 3, 3, P.metal[2], 1);
  rect(c, P.metal[0], x + 7, y + 3, 2, 8);
  rect(c, P.metal[0], x + 4, y + 6, 8, 2);
  for (let i = 0; i < 4; i += 1) rect(c, P.metal[2], x + 15, y + 3 + i * 3, 5, 1);
}

function antenna(c, n, x, y, h, color = P.red) {
  rect(c, OUT, x - 1, y, 3, h);
  rect(c, P.metal[4], x, y, 1, h);
  for (let ay = y + 6; ay < y + h - 2; ay += 6) rect(c, OUT, x - 3, ay, 7, 1);
  pixelEllipse(c, x, y, 2, 2, color[2], 1);
  glow(n, color[2], 6, (g) => pixelEllipse(g, x, y, 2, 2, color[3], 1));
}

/** Vaso de cerâmica clara com planta cheia (e florzinhas que brilham). */
function plantPod(c, n, cx, bottom, { w = 16, flower = P.magenta } = {}) {
  const x = Math.round(cx - w / 2);
  outlined(c, P.white[3], x, bottom - 9, w, 9);
  rect(c, P.white[4], x, bottom - 9, w, 1);
  rect(c, P.white[1], x, bottom - 2, w, 2);
  led(c, n, x + 2, bottom - 5, w - 4, 1, P.cyan);
  const r = Math.round(w / 2) + 2;
  pixelEllipse(c, cx, bottom - 15, r + 1, 9, OUT, 1);
  pixelEllipse(c, cx, bottom - 15, r, 8, P.leaf[1], 1);
  pixelEllipse(c, cx - 2, bottom - 17, r - 3, 6, P.leaf[2], 1);
  pixelEllipse(c, cx - 4, bottom - 19, r - 7, 3, P.leaf[3], 1);
  for (const [dx, dy] of [[-r + 3, -12], [r - 4, -14], [-2, -21], [4, -10]]) rect(c, P.leaf[0], cx + dx, bottom + dy, 2, 1);
  for (const [dx, dy] of [[-4, -20], [3, -16], [-r + 4, -14]]) {
    rect(c, flower[3], cx + dx, bottom + dy, 2, 2);
    glow(n, flower[2], 4, (g) => rect(g, flower[3], cx + dx, bottom + dy, 2, 2));
  }
}

function wallLamp(c, n, x, y, ramp = P.cyan) {
  outlined(c, P.metal[1], x, y, 5, 8);
  rect(c, ramp[2], x + 1, y + 2, 3, 4);
  rect(c, ramp[4], x + 1, y + 2, 1, 1);
  glow(n, ramp[2], 8, (g) => rect(g, ramp[3], x + 1, y + 2, 3, 4));
}

/** Carregador de parede: caixa com tela e cabo enrolado. */
function wallCharger(c, n, x, y) {
  bevel(c, P.white, x, y, 12, 18, 1);
  rect(c, OUT, x + 2, y + 3, 8, 6);
  rect(c, P.lime[1], x + 3, y + 4, 6, 4);
  rect(c, P.lime[3], x + 3, y + 4, 3, 1);
  glow(n, P.lime[2], 4, (g) => rect(g, P.lime[2], x + 3, y + 4, 6, 4));
  rect(c, OUT, x + 5, y + 18, 2, 6);
  rect(c, OUT, x + 2, y + 23, 8, 2);
}

/** Número da casa holográfico. */
function housePlate(c, n, x, y, number) {
  const text = String(number);
  const w = textWidth(text, 1) + 6;
  outlined(c, P.graphite[2], x, y, w, 9);
  pixelText(c, text, x + w / 2, y + 2, 1, P.cyan[3]);
  glow(n, P.cyan[2], 4, (g) => pixelText(g, text, x + w / 2, y + 2, 1, P.cyan[3]));
}

// ------------------------------------------------------------------ casas

const WALLS = {
  white: P.white,
  warm: ["#a8988a", "#c9b9a8", "#e3d6c6", "#f3ebdf", "#fffaf2"],
  grey: ["#7f8aa0", "#9fa9bc", "#c0c8d6", "#dbe1ea", "#f1f4f8"],
  sand: ["#a58f6e", "#c6ae88", "#dfcaa6", "#efe1c4", "#fbf3e2"],
};
const ROOFS = {
  teal: ["#0b3a4a", "#12566a", "#1b7590", "#2b96ae", "#58bfd0", "#a6eef4"],
  slate: ["#1d2236", "#2a3150", "#3a4468", "#4e5a84", "#6e7ca8", "#a8b6dc"],
  coral: ["#5a1a26", "#842a36", "#ad3f44", "#cf5f56", "#ec8c76", "#ffc4a8"],
  violet: ["#2c1a4e", "#40276e", "#583a92", "#7354b0", "#9a7ed0", "#cfbff0"],
};

function paintHouse({ main: c, neon: n, W, H, style = 0 }) {
  const base = H - 7;
  const cx = Math.round(W / 2);
  groundShadow(c, 12, base + 1, W - 24);
  [paintCapsuleHouse, paintSolarHouse, paintGardenHouse, paintDomeHouse, paintDuplexHouse][style % 5](c, n, W, H, base, cx);
}

// Cápsula: telhado curvo azul-petróleo, janelão panorâmico e janela redonda.
function paintCapsuleHouse(c, n, W, H, base, cx) {
  const wallTop = Math.round(H * 0.5), wx = 12, ww = W - 24;
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.white, { seamX: 36 });
  curvedRoof(c, n, 5, 16, W - 10, wallTop - 12, ROOFS.teal);
  // Faixa de painéis solares no alto do telhado e antena.
  for (let px = 24; px < W - 44; px += 20) {
    rect(c, OUT, px - 1, 22, 18, 11);
    rect(c, "#28409a", px, 23, 16, 9);
    rect(c, "#4a6ad0", px, 23, 16, 2);
    rect(c, "#1a2a66", px + 8, 23, 1, 9);
  }
  antenna(c, n, W - 30, 4, 22);
  glassWindow(c, n, wx + 10, wallTop + 16, 56, 32, { lit: true, mullions: 2, rim: P.cyan });
  roundWindow(c, n, W - wx - 26, wallTop + 30, 12);
  slidingDoor(c, n, cx + 4, base - 7, 28, 42);
  wallLamp(c, n, cx + 24, base - 40);
  housePlate(c, n, cx + 22, base - 26, 12);
  plantPod(c, n, wx + 12, base);
  plantPod(c, n, W - wx - 12, base, { flower: P.yellow });
}

// Solar: telhado inteiro de painéis solares, parede cinza com faixa laranja e carregador.
function paintSolarHouse(c, n, W, H, base, cx) {
  const wallTop = Math.round(H * 0.5), wx = 12, ww = W - 24;
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.grey, { seamX: 24, trim: P.yellow });
  solarRoof(c, n, 4, 14, W - 8, wallTop - 10);
  rect(c, OUT, cx - 21, wallTop + 4, 42, base - wallTop - 11);
  rect(c, P.orange[2], cx - 20, wallTop + 4, 40, base - wallTop - 12);
  rect(c, P.orange[3], cx - 20, wallTop + 4, 1, base - wallTop - 12);
  for (let sy = wallTop + 10; sy < base - 10; sy += 6) rect(c, P.orange[1], cx - 20, sy, 40, 1);
  slidingDoor(c, n, cx, base - 7, 26, 42, { ramp: P.yellow });
  glassWindow(c, n, wx + 10, wallTop + 16, 38, 28, { mullions: 1 });
  glassWindow(c, n, W - wx - 48, wallTop + 16, 38, 28, { mullions: 1, lit: true });
  wallCharger(c, n, W - wx - 22, base - 34);
  housePlate(c, n, wx + 4, wallTop + 8, 24);
  plantPod(c, n, wx + 14, base, { flower: P.yellow });
}

// Jardim: laje com jardim suspenso, revestimento de madeira e janela de canto.
function paintGardenHouse(c, n, W, H, base, cx) {
  const wallTop = Math.round(H * 0.46), wx = 12, ww = W - 24;
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.warm, { seamX: 40, trim: P.magenta });
  const woodW = Math.round(ww * 0.36);
  rect(c, P.wood[2], wx, wallTop + 8, woodW, base - wallTop - 16);
  for (let px = wx + 3; px < wx + woodW; px += 4) { rect(c, P.wood[1], px, wallTop + 8, 1, base - wallTop - 16); rect(c, P.wood[3], px + 1, wallTop + 8, 1, base - wallTop - 16); }
  rect(c, OUT, wx + woodW, wallTop + 8, 1, base - wallTop - 16);
  flatRoof(c, 6, 14, W - 12, wallTop - 10);
  rect(c, OUT, 12, 20, W - 24, wallTop - 22);
  rect(c, P.grass[2], 13, 21, W - 26, wallTop - 24);
  for (let i = 0; i < 260; i += 1) rect(c, hash(i, 5) > 0.5 ? P.grass[1] : P.grass[4], 13 + hash(i, 6) * (W - 27), 21 + hash(i, 7) * (wallTop - 25), 1, 2);
  for (const bx of [28, 58, W - 60, W - 30]) {
    pixelEllipse(c, bx, 32, 11, 8, OUT, 1);
    pixelEllipse(c, bx, 32, 10, 7, P.leaf[2], 1);
    pixelEllipse(c, bx - 2, 30, 6, 4, P.leaf[3], 1);
    rect(c, P.magenta[3], bx + 3, 28, 2, 2);
    glow(n, P.magenta[2], 4, (g) => rect(g, P.magenta[3], bx + 3, 28, 2, 2));
  }
  glassWindow(c, n, wx + 6, wallTop + 18, woodW - 12, 30, { lit: true, mullions: 0, rim: P.magenta });
  glassWindow(c, n, W - wx - 50, wallTop + 16, 40, 28, { mullions: 1 });
  slidingDoor(c, n, cx + 12, base - 7, 26, 42, { ramp: P.magenta });
  wallLamp(c, n, cx + 30, base - 40, P.magenta);
  housePlate(c, n, W - wx - 20, base - 26, 31);
  plantPod(c, n, W - wx - 10, base, { flower: P.cyan });
}

// Domo: casa redonda com cúpula branca e claraboia de vidro.
function paintDomeHouse(c, n, W, H, base, cx) {
  const wallTop = Math.round(H * 0.56), wx = 16, ww = W - 32;
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.white, { seamX: 28, trim: P.yellow });
  const rx = Math.round(W / 2) - 8, ry = wallTop - 10;
  const domeBottom = wallTop + 4;
  const ramp = P.white;
  pixelEllipse(c, cx, domeBottom, rx + 1, ry + 1, OUT, 1);
  [[rx, ry, ramp[1]], [rx - 4, ry - 3, ramp[2]], [rx - 12, ry - 8, ramp[3]], [rx - 26, ry - 16, ramp[4]]].forEach(([a, b, color], i) => pixelEllipse(c, cx - i * 3, domeBottom - i * 2, a, b, color, 1));
  // Claraboia de vidro em faixa e nervuras.
  for (let r = 0; r < ry; r += 1) {
    const y = domeBottom - ry + r;
    const half = rx * Math.sqrt(Math.max(0, 1 - ((ry - r) / ry) ** 2));
    if (r > ry * 0.15 && r < ry * 0.45) rect(c, r % 3 ? P.glass[3] : P.glass[4], cx - half * 0.5, y, half, 1);
    for (const k of [-0.66, 0, 0.66]) rect(c, ramp[0], cx + half * k, y, 1, 1);
  }
  // A cúpula termina num anel amarelo sobre a parede.
  rect(c, OUT, wx - 5, domeBottom - 5, ww + 10, 6);
  rect(c, P.yellow[2], wx - 4, domeBottom - 4, ww + 8, 4);
  rect(c, P.yellow[3], wx - 4, domeBottom - 4, ww + 8, 1);
  led(c, n, wx, domeBottom - 2, ww, 1, P.yellow);
  antenna(c, n, cx, domeBottom - ry - 8, 10, P.yellow);
  roundWindow(c, n, wx + 22, wallTop + 26, 12, { lit: true });
  roundWindow(c, n, W - wx - 22, wallTop + 26, 12);
  slidingDoor(c, n, cx, base - 7, 26, 40, { ramp: P.yellow });
  housePlate(c, n, cx + 20, base - 26, 7);
  plantPod(c, n, wx + 6, base, { flower: P.magenta });
  plantPod(c, n, W - wx - 6, base, { flower: P.cyan });
}

// Duplex: dois andares, o de cima avançado com sacada de vidro.
function paintDuplexHouse(c, n, W, H, base, cx) {
  const upperTop = 26, upperBottom = Math.round(H * 0.56), wx = 12, ww = W - 24;
  panelWall(c, n, wx + 8, upperBottom, ww - 16, base - upperBottom, WALLS.sand, { seamX: 30, trim: P.yellow });
  flatRoof(c, 4, 10, W - 8, upperTop - 8, P.metal);
  acUnit(c, 14, 12);
  panelWall(c, n, wx - 4, upperTop, ww + 8, upperBottom - upperTop, WALLS.white, { seamX: 48, plinth: false });
  glassWindow(c, n, wx + 6, upperTop + 10, ww - 12, 30, { lit: true, mullions: 3, sill: false });
  // Sacada de vidro com corrimão.
  const by = upperBottom - 10;
  rect(c, OUT, wx - 5, by - 1, ww + 10, 13);
  rect(c, "rgba(120,210,255,.45)", wx - 4, by, ww + 8, 10);
  rect(c, P.metal[4], wx - 4, by, ww + 8, 2);
  for (let px = wx; px < wx + ww; px += 14) rect(c, P.metal[2], px, by + 2, 1, 8);
  rect(c, P.glass[5], wx, by + 3, 18, 1);
  rect(c, OUT, wx - 5, upperBottom, ww + 10, 2);
  rect(c, P.metal[2], wx - 4, upperBottom, ww + 8, 1);
  led(c, n, wx - 2, upperBottom + 2, ww + 4, 1, P.yellow);
  rect(c, shadeA(0.35), wx + 8, upperBottom + 3, ww - 16, 6);
  slidingDoor(c, n, cx + 20, base - 7, 26, 38, { ramp: P.yellow });
  glassWindow(c, n, wx + 16, upperBottom + 16, 42, 24, { mullions: 1 });
  housePlate(c, n, cx - 4, upperBottom + 14, 45);
  plantPod(c, n, wx + 6, base, { flower: P.yellow });
  plantPod(c, n, W - wx - 6, base, { flower: P.magenta });
}

// ------------------------------------------------------------------ edifícios altos

function rooftop(c, n, x, y, w, h, seed) {
  flatRoof(c, x, y, w, h);
  acUnit(c, x + 8, y + 6);
  if (w > 110) acUnit(c, x + 36, y + 6);
  const tx = x + w - 22;
  pixelEllipse(c, tx, y + h / 2, 11, 7, OUT, 1);
  pixelEllipse(c, tx, y + h / 2, 10, 6, P.metal[2], 1);
  pixelEllipse(c, tx - 1, y + h / 2 - 1, 7, 3, P.metal[4], 1);
  pixelEllipse(c, tx, y + h / 2, 4, 2, P.cyan[2], 1);
  antenna(c, n, x + Math.round(w * 0.55), y - 6, 18, seed % 2 ? P.red : P.cyan);
}

const TOWER_STYLES = [
  { kind: "grid", wall: WALLS.white, glassLit: 0.22, trim: P.cyan, accent: P.magenta, billboard: false },
  { kind: "curtain", wall: P.metal, glassLit: 0.14, trim: P.cyan, accent: P.cyan, billboard: true },
  { kind: "graphite", wall: P.graphite, glassLit: 0.3, trim: P.magenta, accent: P.yellow, billboard: false },
];

function paintTower({ main: c, neon: n, W, H, style = 0 }) {
  const s = TOWER_STYLES[style % TOWER_STYLES.length];
  const x0 = 8, w = W - 16;
  const roofH = 30;
  const fy = roofH + 10;
  const base = H - 7;
  const lobbyH = 58;
  groundShadow(c, x0, base + 1, w);
  rect(c, OUT, x0 - 1, fy, w + 2, base - fy + 1);
  if (s.kind === "curtain") {
    rect(c, P.glass[2], x0, fy, w, base - fy);
    for (let y = fy; y < base - lobbyH; y += 24) { rect(c, P.glass[3], x0, y + 10, w, 10); rect(c, P.glass[1], x0, y, w, 3); }
    for (let r = 0; r < base - lobbyH - fy; r += 1) {
      const sx = x0 + Math.round(w * 0.8) - Math.round(r * 0.55);
      for (let k = 0; k < 10; k += 1) if (sx + k >= x0 && sx + k < x0 + w) rect(c, lightA(0.13), sx + k, fy + r, 1, 1);
    }
    for (let mx = x0 + 14; mx < x0 + w; mx += 14) { rect(c, P.metal[3], mx, fy, 2, base - lobbyH - fy); rect(c, P.metal[5], mx, fy, 1, base - lobbyH - fy); }
    let floor = 0;
    for (let y = fy + 22; y < base - lobbyH; y += 24, floor += 1) {
      rect(c, P.metal[4], x0, y, w, 2);
      for (let mx = x0 + 2; mx < x0 + w - 12; mx += 14) {
        if (hash(mx, floor + style) < s.glassLit) { rect(c, P.lit[3], mx + 1, y - 18, 11, 16); glow(n, P.lit[3], 4, (g) => rect(g, P.lit[4], mx + 2, y - 16, 9, 12)); }
      }
      if (floor % 2 === 0) led(c, n, x0, y + 2, w, 1, s.trim);
    }
  } else {
    const ramp = s.wall;
    rect(c, ramp[2], x0, fy, w, base - fy);
    rect(c, lightA(0.07), x0, fy, Math.round(w * 0.3), base - fy);
    rect(c, shadeA(0.18), x0 + w - 10, fy, 10, base - fy);
    const winW = s.kind === "graphite" ? 10 : 16, winH = s.kind === "graphite" ? 22 : 18;
    const cols = Math.max(2, Math.floor((w - 12) / (winW + 8)));
    const gap = (w - cols * winW) / (cols + 1);
    let floor = 0;
    for (let y = fy + 14; y + winH < base - lobbyH - 6; y += winH + 12, floor += 1) {
      for (let i = 0; i < cols; i += 1) {
        const wx = Math.round(x0 + gap + i * (winW + gap));
        const lit = hash(i + style * 11, floor) < s.glassLit;
        if (s.kind === "graphite") {
          rect(c, OUT, wx - 1, y - 1, winW + 2, winH + 2);
          rect(c, lit ? P.lit[3] : P.glass[1], wx, y, winW, winH);
          rect(c, lit ? P.lit[4] : P.glass[3], wx, y + winH - 6, winW, 6);
          rect(c, P.cyan[2], wx, y, winW, 1);
          glow(n, lit ? P.lit[3] : P.cyan[1], 4, (g) => rect(g, lit ? P.lit[4] : P.cyan[2], wx, y, winW, lit ? winH : 1));
        } else {
          glassWindow(c, n, wx, y, winW, winH, { lit, mullions: 0, sill: false });
        }
      }
      rect(c, ramp[1], x0, y + winH + 5, w, 1);
      rect(c, ramp[3], x0, y + winH + 6, w, 1);
    }
    led(c, n, x0 + 2, fy + 6, 2, base - lobbyH - fy - 10, s.accent);
    led(c, n, x0 + w - 4, fy + 6, 2, base - lobbyH - fy - 10, s.accent);
  }
  rooftop(c, n, x0 - 3, 8, w + 6, roofH, style);
  rect(c, OUT, x0 - 3, fy, w + 6, 6);
  rect(c, P.metal[3], x0 - 2, fy, w + 4, 5);
  rect(c, P.metal[5], x0 - 2, fy, w + 4, 1);
  led(c, n, x0, fy + 3, w, 1, s.trim);
  if (s.billboard) {
    const bw = Math.round(w * 0.7), bh = 40, bx = Math.round(W / 2 - bw / 2), by = fy + 30;
    rect(c, OUT, bx - 2, by - 2, bw + 4, bh + 4);
    rect(c, P.magenta[1], bx - 1, by - 1, bw + 2, bh + 2);
    rect(c, P.graphite[0], bx, by, bw, bh);
    for (let sy = by; sy < by + bh; sy += 2) rect(c, "rgba(213,72,178,.18)", bx, sy, bw, 1);
    boltIcon(c, bx + bw / 2 - 7, by + 6, P.yellow[3], 3);
    pixelText(c, "VOLT", bx + bw / 2, by + 30, 1, P.magenta[3]);
    glow(n, P.magenta[2], 8, (g) => { boltIcon(g, bx + bw / 2 - 7, by + 6, P.yellow[3], 3); rect(g, P.magenta[2], bx - 1, by - 1, bw + 2, 1); rect(g, P.magenta[2], bx - 1, by + bh, bw + 2, 1); });
  }
  // Térreo: portaria alta de vidro com marquise de metal.
  const ly = base - lobbyH;
  rect(c, OUT, x0 - 1, ly - 1, w + 2, lobbyH + 2);
  rect(c, P.metal[2], x0, ly, w, lobbyH);
  rect(c, P.metal[4], x0, ly, w, 1);
  const sideW = Math.round(w / 2) - 30;
  if (sideW > 10) {
    glassWindow(c, n, x0 + 6, ly + 14, sideW, lobbyH - 26, { mullions: 1, sill: false, lit: true });
    glassWindow(c, n, x0 + w - 6 - sideW, ly + 14, sideW, lobbyH - 26, { mullions: 1, sill: false });
  }
  slidingDoor(c, n, W / 2, base - 7, 32, 40, { ramp: s.trim });
  rect(c, OUT, Math.round(W / 2) - 30, ly + 4, 60, 6);
  rect(c, P.metal[4], Math.round(W / 2) - 29, ly + 5, 58, 4);
  led(c, n, Math.round(W / 2) - 28, ly + 9, 56, 1, s.trim);
  plantPod(c, n, x0 + 10, base, { flower: s.accent });
  plantPod(c, n, x0 + w - 10, base, { flower: s.accent });
}

function paintHq({ main: c, neon: n, W, H }) {
  const x0 = 10, w = W - 20;
  const base = H - 7;
  const cx = Math.round(W / 2);
  const crownY = 92;
  const gold = P.yellow;
  groundShadow(c, x0, base + 1, w);
  // Mastro com bobina de cobre e esfera de energia.
  rect(c, OUT, cx - 4, 22, 8, crownY - 18);
  rect(c, P.metal[3], cx - 3, 22, 6, crownY - 18);
  rect(c, P.metal[5], cx - 3, 22, 1, crownY - 18);
  for (let y = 34; y < crownY - 10; y += 4) { rect(c, "#b8692e", cx - 6, y, 12, 3); rect(c, "#e89a56", cx - 6, y, 4, 1); }
  for (const [y, rx] of [[crownY - 10, 18], [48, 13], [30, 9]]) {
    pixelEllipse(c, cx, y, rx + 1, 5, OUT, 1);
    pixelEllipse(c, cx, y, rx, 4, P.metal[3], 1);
    pixelEllipse(c, cx - 2, y - 1, rx - 5, 2, P.metal[5], 1);
  }
  pixelEllipse(c, cx, 13, 12, 12, OUT, 1);
  pixelEllipse(c, cx, 13, 11, 11, gold[2], 1);
  pixelEllipse(c, cx - 2, 11, 7, 7, gold[3], 1);
  rect(c, gold[4], cx - 6, 6, 3, 3);
  glow(n, gold[2], 14, (g) => pixelEllipse(g, cx, 13, 11, 11, gold[3], 1));
  // Coroa em degraus.
  flatRoof(c, x0 + 16, crownY - 6, w - 32, 16);
  flatRoof(c, x0 + 6, crownY + 6, w - 12, 12);
  led(c, n, x0 + 18, crownY + 8, w - 36, 1, gold);
  // Corpo.
  const by = crownY + 18;
  panelWall(c, n, x0, by, w, base - by, WALLS.white, { seamX: 22, seamY: 30, trim: gold });
  rect(c, OUT, x0 - 3, by, w + 6, 7);
  rect(c, gold[1], x0 - 2, by, w + 4, 6);
  rect(c, gold[3], x0 - 2, by, w + 4, 1);
  // Coluna central de vidro com o raio de energia correndo.
  const colW = 28, colTop = by + 10, colBottom = base - 74;
  rect(c, OUT, cx - colW / 2 - 2, colTop, colW + 4, colBottom - colTop);
  rect(c, gold[2], cx - colW / 2 - 1, colTop, colW + 2, colBottom - colTop);
  rect(c, P.glass[2], cx - colW / 2, colTop, colW, colBottom - colTop);
  for (let y = colTop + 4; y < colBottom; y += 12) { rect(c, P.glass[3], cx - colW / 2, y, colW, 6); rect(c, P.glass[4], cx - colW / 2, y, colW, 1); }
  led(c, n, cx - 2, colTop, 4, colBottom - colTop, P.cyan);
  // Emblema do raio.
  const ey = by + 40;
  pixelEllipse(c, cx, ey, 19, 19, OUT, 1);
  pixelEllipse(c, cx, ey, 18, 18, gold[2], 1);
  pixelEllipse(c, cx, ey, 15, 15, gold[1], 1);
  pixelEllipse(c, cx, ey, 13, 13, P.graphite[1], 1);
  boltIcon(c, cx - 7, ey - 10, gold[3], 3);
  glow(n, gold[2], 10, (g) => boltIcon(g, cx - 7, ey - 10, gold[4], 3));
  // Janelas laterais.
  let floor = 0;
  for (let y = by + 72; y + 22 < base - 80; y += 30, floor += 1) {
    for (const wx of [x0 + 8, W - x0 - 30]) glassWindow(c, n, wx, y, 22, 20, { lit: hash(wx, floor) < 0.25, mullions: 1, sill: false });
  }
  // Térreo nobre.
  const ly = base - 70;
  rect(c, OUT, x0 - 1, ly - 1, w + 2, 2);
  rect(c, gold[2], x0, ly, w, 3);
  holoSign(c, n, "AMPERIA", cx, ly + 8, { size: 2, ramp: gold });
  slidingDoor(c, n, cx, base - 7, 36, 36, { ramp: gold, frame: [gold[0], gold[1], gold[2], gold[2], gold[3], gold[4]] });
  for (const px of [x0 + 5, x0 + 16, W - x0 - 22, W - x0 - 11]) {
    outlined(c, P.white[3], px, ly + 34, 6, base - ly - 41);
    rect(c, P.white[4], px, ly + 34, 2, base - ly - 41);
    rect(c, P.white[1], px + 5, ly + 34, 1, base - ly - 41);
  }
}

// ------------------------------------------------------------------ serviços e lojas

function paintRecharge({ main: c, neon: n, W, H }) {
  const base = H - 7;
  const wallTop = Math.round(H * 0.47);
  const wx = 12, ww = W - 24;
  const cx = Math.round(W / 2);
  groundShadow(c, wx, base + 1, ww);
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.white, { seamX: 30 });
  curvedRoof(c, n, 4, 26, W - 8, wallTop - 22, ROOFS.teal, { seam: 14 });
  // Torre central com o emblema do raio.
  rect(c, OUT, cx - 44, 6, 88, wallTop + 2);
  rect(c, P.white[3], cx - 43, 7, 86, wallTop);
  rect(c, P.white[4], cx - 43, 7, 86, 1);
  rect(c, shadeA(0.12), cx + 32, 7, 11, wallTop);
  curvedRoof(c, n, cx - 48, 2, 96, 14, ROOFS.teal, { seam: 12 });
  pixelEllipse(c, cx, 46, 25, 25, OUT, 1);
  pixelEllipse(c, cx, 46, 24, 24, P.yellow[2], 1);
  pixelEllipse(c, cx, 46, 20, 20, P.yellow[3], 1);
  pixelEllipse(c, cx, 46, 17, 17, P.graphite[1], 1);
  boltIcon(c, cx - 10, 32, P.yellow[3], 4);
  glow(n, P.yellow[2], 14, (g) => { pixelEllipse(g, cx, 46, 24, 24, "rgba(255,224,115,.35)", 1); boltIcon(g, cx - 10, 32, P.yellow[4], 4); });
  holoSign(c, n, "RECARGA", cx, wallTop - 20, { size: 2, ramp: P.cyan });
  led(c, n, wx, wallTop + 6, ww, 2, P.cyan);
  slidingDoor(c, n, cx, base - 7, 52, 46);
  for (const x of [wx + 12, wx + 58, W - wx - 46, W - wx - 92]) glassWindow(c, n, x, wallTop + 20, 34, 28, { mullions: 1, lit: x > cx });
  // Postos de recarga na frente.
  for (const px of [cx - 64, cx + 52]) {
    bevel(c, P.white, px, base - 40, 14, 36, 1);
    rect(c, OUT, px + 2, base - 36, 10, 12);
    rect(c, P.cyan[1], px + 3, base - 35, 8, 10);
    rect(c, P.cyan[3], px + 3, base - 35, 8, 2);
    boltIcon(c, px + 4, base - 33, P.yellow[3], 1);
    glow(n, P.cyan[2], 6, (g) => rect(g, P.cyan[2], px + 3, base - 35, 8, 10));
    rect(c, OUT, px + 14, base - 20, 4, 2);
    rect(c, OUT, px + 16, base - 20, 2, 14);
  }
}

function paintBattery({ main: c, neon: n, W, H }) {
  const base = H - 7;
  const wallTop = Math.round(H * 0.44);
  const wx = 12, ww = W - 24;
  const cx = Math.round(W / 2);
  groundShadow(c, wx, base + 1, ww);
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.white, { seamX: 26, trim: P.lime });
  flatRoof(c, 6, 18, W - 12, wallTop - 14);
  acUnit(c, 14, 26);
  // Bateria gigante sobre a laje.
  const bx = cx - 52, by = 4, bw = 98, bh = 44;
  rect(c, OUT, bx - 2, by - 2, bw + 4, bh + 4);
  rect(c, P.white[2], bx - 1, by - 1, bw + 2, bh + 2);
  rect(c, P.graphite[1], bx + 2, by + 2, bw - 4, bh - 4);
  rect(c, OUT, bx + bw + 2, by + 13, 9, 18);
  rect(c, P.white[2], bx + bw + 2, by + 14, 7, 16);
  for (let i = 0; i < 4; i += 1) {
    const cx2 = bx + 6 + i * 23;
    rect(c, P.lime[1], cx2, by + 6, 19, bh - 12);
    rect(c, P.lime[2], cx2, by + 6, 19, 6);
    rect(c, P.lime[3], cx2 + 2, by + 7, 4, bh - 14);
    glow(n, P.lime[2], 8, (g) => rect(g, P.lime[2], cx2, by + 6, 19, bh - 12));
  }
  holoSign(c, n, "BATERIAS", cx, wallTop - 22, { size: 2, ramp: P.lime });
  // Toldo de luz.
  const ay = wallTop + 14;
  rect(c, OUT, wx - 4, ay - 1, ww + 8, 12);
  rect(c, "rgba(95,224,124,.55)", wx - 3, ay, ww + 6, 10);
  rect(c, P.lime[3], wx - 3, ay, ww + 6, 2);
  for (let px = wx; px < wx + ww; px += 18) rect(c, P.lime[1], px, ay + 2, 1, 8);
  led(c, n, wx - 3, ay + 10, ww + 6, 1, P.lime);
  // Vitrine com pilhas e porta.
  const vx = wx + 10, vw = Math.round(ww * 0.48), vy = ay + 22;
  glassWindow(c, n, vx, vy, vw, base - vy - 16, { mullions: 0, sill: false, lit: true });
  for (let i = 0; i < 5; i += 1) {
    const px = vx + 6 + i * ((vw - 16) / 5);
    const color = i % 2 ? P.cyan : P.lime;
    outlined(c, color[1], px, base - 40, 12, 20);
    rect(c, color[2], px, base - 40, 12, 4);
    rect(c, P.white[3], px + 3, base - 43, 6, 3);
    glow(n, color[2], 4, (g) => rect(g, color[3], px + 2, base - 34, 3, 12));
  }
  slidingDoor(c, n, W - wx - 34, base - 7, 30, 42, { ramp: P.lime });
  wallCharger(c, n, W - wx - 14, base - 36);
}

function paintMarket({ main: c, neon: n, W, H }) {
  const base = H - 7;
  const wallTop = Math.round(H * 0.46);
  const wx = 12, ww = W - 24;
  const cx = Math.round(W / 2);
  groundShadow(c, wx, base + 1, ww);
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.sand, { seamX: 22, trim: P.orange });
  curvedRoof(c, n, 4, 16, W - 8, wallTop - 12, ROOFS.coral, { trim: P.yellow, seam: 14 });
  antenna(c, n, 26, 6, 14, P.yellow);
  holoSign(c, n, "MERCADO", cx, wallTop - 22, { size: 2, ramp: P.yellow });
  // Toldo listrado com borda de luz.
  const ay = wallTop + 12;
  rect(c, OUT, wx - 6, ay - 1, ww + 12, 16);
  for (let i = 0; i < ww + 10; i += 10) rect(c, (i / 10) % 2 ? P.white[4] : P.orange[2], wx - 5 + i, ay, Math.min(10, ww + 10 - i), 12);
  for (let i = 0; i < ww + 10; i += 10) pixelEllipse(c, wx + i, ay + 12, 5, 3, (i / 10) % 2 ? P.white[4] : P.orange[2], 1);
  rect(c, lightA(0.35), wx - 5, ay, ww + 10, 2);
  led(c, n, wx - 5, ay + 15, ww + 10, 1, P.yellow);
  glassWindow(c, n, wx + 10, ay + 26, Math.round(ww * 0.42), base - ay - 40, { lit: true, mullions: 1, sill: false });
  slidingDoor(c, n, W - wx - 40, base - 7, 30, 40, { ramp: P.orange });
  // Caixotes de frutas na calçada.
  for (let i = 0; i < 3; i += 1) {
    const fx = wx + 6 + i * 26;
    outlined(c, P.wood[2], fx, base - 16, 22, 12);
    rect(c, P.wood[3], fx, base - 16, 22, 2);
    rect(c, P.wood[1], fx, base - 9, 22, 1);
    for (let j = 0; j < 5; j += 1) {
      const color = [P.red, P.yellow, P.orange, P.lime, P.magenta][(i + j) % 5];
      pixelEllipse(c, fx + 3 + j * 4, base - 18, 3, 3, color[2], 1);
      rect(c, color[4], fx + 2 + j * 4, base - 20, 1, 1);
    }
  }
}

function paintArcade({ main: c, neon: n, W, H }) {
  const base = H - 7;
  const wallTop = Math.round(H * 0.36);
  const wx = 12, ww = W - 24;
  const cx = Math.round(W / 2);
  const wall = ["#24144a", "#2f1d62", "#3e2880", "#5638a6", "#7454c8", "#9a7ee0"];
  groundShadow(c, wx, base + 1, ww);
  panelWall(c, n, wx, wallTop, ww, base - wallTop, wall, { seamX: 16, trim: P.magenta });
  flatRoof(c, 6, 12, W - 12, wallTop - 8, wall);
  // Marquise com lâmpadas.
  const sy = wallTop - 32, sh = 40;
  rect(c, OUT, wx + 8, sy - 2, ww - 16, sh + 4);
  rect(c, P.graphite[0], wx + 10, sy, ww - 20, sh);
  for (let x = wx + 14; x < wx + ww - 14; x += 8) { rect(c, P.yellow[2], x, sy + 3, 3, 3); rect(c, P.yellow[2], x, sy + sh - 6, 3, 3); }
  pixelText(c, "ARCADE", cx, sy + 13, 4, P.magenta[3], P.magenta[4]);
  glow(n, P.magenta[2], 10, (g) => pixelText(g, "ARCADE", cx, sy + 13, 4, P.magenta[3]));
  glow(n, P.yellow[2], 5, (g) => { for (let x = wx + 14; x < wx + ww - 14; x += 16) { rect(g, P.yellow[4], x, sy + 3, 3, 3); rect(g, P.yellow[4], x + 8, sy + sh - 6, 3, 3); } });
  // Telão com um robô de pixel.
  const tx = wx + 12, ty = wallTop + 20, tw = 74, th = 58;
  rect(c, OUT, tx - 2, ty - 2, tw + 4, th + 4);
  rect(c, P.metal[2], tx - 1, ty - 1, tw + 2, th + 2);
  rect(c, "#0b0826", tx, ty, tw, th);
  for (let y = ty; y < ty + th; y += 2) rect(c, "#15124a", tx, y, tw, 1);
  const robot = ["..1111..", ".122221.", ".121121.", ".122221.", "..1111..", ".1.11.1.", "1..11..1", "..1..1.."];
  robot.forEach((row, ry) => [...row].forEach((v, rx) => {
    if (v === ".") return;
    const color = v === "1" ? P.cyan[3] : P.yellow[3];
    rect(c, color, tx + tw / 2 - 20 + rx * 5, ty + 9 + ry * 5, 5, 5);
    glow(n, v === "1" ? P.cyan[2] : P.yellow[2], 4, (g) => rect(g, color, tx + tw / 2 - 20 + rx * 5, ty + 9 + ry * 5, 5, 5));
  }));
  // Entrada com máquinas de fliperama (fica no centro: é a porta do lugar).
  const dx = cx + 24;
  rect(c, OUT, dx - 4, base - 66, 48, 60);
  rect(c, P.magenta[1], dx - 3, base - 65, 46, 58);
  rect(c, "#100828", dx, base - 62, 40, 55);
  for (let i = 0; i < 3; i += 1) {
    const mx = dx + 3 + i * 13;
    outlined(c, "#3a2f8a", mx, base - 44, 10, 36);
    rect(c, "#5a4fc0", mx, base - 44, 10, 2);
    const color = [P.cyan, P.magenta, P.yellow][i];
    rect(c, color[2], mx + 1, base - 40, 8, 7);
    glow(n, color[2], 5, (g) => rect(g, color[3], mx + 1, base - 40, 8, 7));
    rect(c, P.red[2], mx + 4, base - 28, 2, 2);
  }
  led(c, n, dx - 3, base - 65, 46, 1, P.magenta);
  led(c, n, wx, wallTop + 8, ww, 2, P.cyan);
  plantPod(c, n, W - wx - 12, base, { flower: P.magenta });
}

function paintLab({ main: c, neon: n, W, H }) {
  const base = H - 7;
  const wallTop = Math.round(H * 0.46);
  const wx = 12, ww = W - 24;
  const cx = Math.round(W / 2);
  groundShadow(c, wx, base + 1, ww);
  panelWall(c, n, wx, wallTop, ww, base - wallTop, WALLS.white, { seamX: 34 });
  flatRoof(c, 6, 22, W - 12, wallTop - 18);
  // Cúpula do observatório.
  const dx = 70, dy = wallTop - 22;
  pixelEllipse(c, dx, dy, 44, 40, OUT, 1);
  pixelEllipse(c, dx, dy, 43, 39, P.glass[2], 1);
  pixelEllipse(c, dx - 5, dy - 5, 34, 30, P.glass[3], 1);
  pixelEllipse(c, dx - 14, dy - 16, 12, 9, P.glass[4], 1);
  rect(c, P.glass[5], dx - 20, dy - 22, 5, 2);
  for (let r = -38; r < 0; r += 1) { const half = Math.round(43 * Math.sqrt(1 - (r / 39) ** 2)); for (const k of [-0.5, 0.5]) rect(c, P.glass[1], dx + half * k, dy + r, 1, 1); }
  rect(c, OUT, dx - 4, dy - 40, 8, 40);
  rect(c, P.graphite[3], dx - 3, dy - 40, 6, 40);
  rect(c, OUT, dx - 48, dy, 96, 26);
  rect(c, P.metal[4], dx - 47, dy, 94, 24);
  rect(c, P.metal[5], dx - 47, dy, 94, 1);
  rect(c, P.metal[2], dx - 47, dy + 20, 94, 4);
  led(c, n, dx - 44, dy + 12, 88, 1, P.cyan);
  // Tanques de energia e antena parabólica.
  for (const tx of [W - 128, W - 100]) {
    outlined(c, P.white[3], tx, 30, 20, 40);
    rect(c, P.white[4], tx, 30, 4, 40);
    rect(c, P.white[1], tx + 16, 30, 4, 40);
    rect(c, OUT, tx + 6, 38, 8, 24);
    rect(c, P.cyan[1], tx + 7, 39, 6, 22);
    rect(c, P.cyan[3], tx + 7, 39, 2, 22);
    glow(n, P.cyan[2], 6, (g) => rect(g, P.cyan[2], tx + 7, 45, 6, 16));
  }
  pixelEllipse(c, W - 46, 46, 22, 15, OUT, 1);
  pixelEllipse(c, W - 46, 46, 21, 14, P.white[3], 1);
  pixelEllipse(c, W - 44, 48, 13, 8, P.white[1], 1);
  rect(c, OUT, W - 46, 58, 3, 20);
  pixelEllipse(c, W - 44, 46, 3, 3, P.red[2], 1);
  holoSign(c, n, "LAB", cx, wallTop - 26, { size: 3, ramp: P.cyan });
  led(c, n, wx, wallTop + 6, ww, 2, P.cyan);
  for (let x = wx + 14; x < W - wx - 40; x += 44) {
    if (Math.abs(x + 17 - cx) < 46) continue;
    glassWindow(c, n, x, wallTop + 22, 34, 28, { mullions: 1, lit: hash(x, 3) > 0.6 });
  }
  slidingDoor(c, n, cx, base - 7, 42, 46);
  wallLamp(c, n, cx - 34, base - 46);
  wallLamp(c, n, cx + 29, base - 46);
  outlined(c, P.yellow[2], W - wx - 26, base - 34, 14, 14);
  rect(c, OUT, W - wx - 20, base - 31, 2, 6);
  rect(c, OUT, W - wx - 20, base - 23, 2, 2);
  for (let i = 0; i < 4; i += 1) rect(c, P.metal[1], wx + 8, base - 38 + i * 5, 22, 2);
}

function paintPlant({ main: c, neon: n, W, H }) {
  const base = H - 7;
  const wallTop = Math.round(H * 0.5);
  const wx = 10, ww = W - 20;
  const cx = Math.round(W / 2);
  groundShadow(c, wx, base + 1, ww);
  panelWall(c, n, wx, wallTop, ww, base - wallTop, P.metal, { seamX: 24, seamY: 26, trim: P.yellow });
  flatRoof(c, 4, 28, W - 8, wallTop - 24, [...P.graphite, P.graphite[4]]);
  for (let x = wx; x < wx + ww; x += 14) rect(c, (x / 14) % 2 ? OUT : P.yellow[2], x, wallTop, 14, 5);
  // Transformadores.
  for (let i = 0; i < 4; i += 1) {
    const tx = 104 + i * 46;
    bevel(c, P.metal, tx, 40, 34, 44, 1);
    for (let y = 46; y < 80; y += 7) { rect(c, P.metal[1], tx + 3, y, 28, 2); glow(n, P.cyan[2], 4, (g) => rect(g, P.cyan[2], tx + 5, y + 2, 24, 1)); }
    for (const ix of [tx + 8, tx + 22]) { rect(c, OUT, ix, 33, 4, 8); rect(c, P.metal[4], ix + 1, 33, 2, 7); }
  }
  // Bobinas de Tesla com esferas de energia.
  for (const bx of [46, W - 46]) {
    rect(c, OUT, bx - 8, 30, 16, wallTop - 28);
    rect(c, P.metal[3], bx - 7, 30, 14, wallTop - 28);
    for (let y = 36; y < wallTop - 4; y += 4) { rect(c, "#b8692e", bx - 9, y, 18, 3); rect(c, "#e89a56", bx - 9, y, 5, 1); }
    for (const [y, rx] of [[32, 20], [22, 14]]) {
      pixelEllipse(c, bx, y, rx + 1, 6, OUT, 1);
      pixelEllipse(c, bx, y, rx, 5, P.metal[3], 1);
      pixelEllipse(c, bx - 2, y - 1, rx - 6, 2, P.metal[5], 1);
    }
    pixelEllipse(c, bx, 11, 11, 11, OUT, 1);
    pixelEllipse(c, bx, 11, 10, 10, P.cyan[2], 1);
    pixelEllipse(c, bx - 3, 8, 4, 4, P.cyan[4], 1);
    glow(n, P.cyan[2], 14, (g) => pixelEllipse(g, bx, 11, 10, 10, P.cyan[3], 1));
  }
  holoSign(c, n, "USINA", cx, wallTop + 12, { size: 3, ramp: P.yellow });
  // Portão de enrolar com faixas de perigo.
  const gw = 80;
  rect(c, OUT, cx - gw / 2 - 2, base - 58, gw + 4, 52);
  rect(c, P.metal[2], cx - gw / 2, base - 56, gw, 49);
  for (let y = base - 55; y < base - 7; y += 4) { rect(c, P.metal[3], cx - gw / 2, y, gw, 2); rect(c, P.metal[1], cx - gw / 2, y + 3, gw, 1); }
  for (let x = cx - gw / 2; x < cx + gw / 2; x += 10) rect(c, ((x - cx) / 10) % 2 ? OUT : P.yellow[2], x, base - 60, 10, 4);
  for (const x of [wx + 18, wx + 62, W - wx - 46, W - wx - 90]) glassWindow(c, n, x, wallTop + 40, 28, 22, { mullions: 1 });
  for (const px of [wx + 6, W - wx - 12]) { outlined(c, P.metal[3], px, wallTop + 8, 6, base - wallTop - 16); led(c, n, px + 2, wallTop + 10, 2, base - wallTop - 20, P.cyan); }
}

function paintWarehouse({ main: c, neon: n, W, H, seed = 1 }) {
  const base = H - 7;
  const wallTop = Math.round(H * 0.46);
  const wx = 10, ww = W - 20;
  groundShadow(c, wx, base + 1, ww);
  panelWall(c, n, wx, wallTop, ww, base - wallTop, P.metal, { seamX: 16 });
  curvedRoof(c, n, 3, 8, W - 6, wallTop - 4, ROOFS.slate, { seam: 8, trim: P.yellow });
  for (let x = wx; x < wx + ww; x += 14) rect(c, (x / 14) % 2 ? OUT : P.yellow[2], x, wallTop + 2, 14, 3);
  const doorW = 66;
  const cx = W / 2;
  [cx - doorW - 34, cx, cx + doorW + 34].forEach((dcx, i) => {
    const dx = Math.round(dcx - doorW / 2);
    rect(c, OUT, dx - 2, base - 48, doorW + 4, 42);
    rect(c, P.metal[2], dx, base - 46, doorW, 39);
    for (let y = base - 45; y < base - 7; y += 4) { rect(c, P.metal[3], dx, y, doorW, 2); rect(c, P.metal[1], dx, y + 3, doorW, 1); }
    rect(c, P.metal[4], dx, base - 46, doorW, 1);
    const label = `${seed === 2 ? "B" : "A"}${i + 1}`;
    holoSign(c, n, label, dx + doorW / 2, base - 72, { size: 2, ramp: P.cyan });
    led(c, n, dx, base - 50, doorW, 1, P.yellow);
  });
}

const PAINTERS = {
  house: paintHouse, tower: paintTower, hq: paintHq, recharge: paintRecharge, battery: paintBattery,
  market: paintMarket, arcade: paintArcade, lab: paintLab, plant: paintPlant, warehouse: paintWarehouse,
};

/** Cópia de uma tela já pintada. */
function copyCanvas(source) {
  const copy = makeCanvas(source.width, source.height);
  copy.context.drawImage(source, 0, 0);
  return copy;
}

/** Desenha um prédio. Devolve a arte de dia, a de noite e a camada de luzes (data URLs), em 1 px = 1 unidade. */
export function drawProceduralBuilding(building) {
  const W = Math.round(building.w * T), H = Math.round(building.h * T);
  const main = makeCanvas(W, H);
  const neon = makeCanvas(W, H);
  PAINTERS[building.kind]({ main: main.context, neon: neon.context, W, H, style: building.style || 0, seed: building.seed });
  const night = copyCanvas(main.canvas);
  nightGrade(night.canvas);
  night.context.globalAlpha = 0.7;
  night.context.drawImage(neon.canvas, 0, 0);
  return { dayHref: main.canvas.toDataURL(), nightHref: night.canvas.toDataURL(), neonHref: neon.canvas.toDataURL() };
}

// ------------------------------------------------------------------ chão

function drawWater(c, width = GW, height = GH) {
  const w = P.water;
  rect(c, w[2], 0, 0, width, height);
  for (let y = 0; y < height; y += 3) {
    for (let x = (y / 3) % 2 ? 0 : 14; x < width; x += 28) {
      const v = hash(x, y);
      if (v < 0.17) { rect(c, w[3], x + v * 30, y, 8 + v * 40, 1); rect(c, w[4], x + v * 30 + 3, y, 4, 1); }
      else if (v > 0.94) rect(c, w[1], x, y + 1, 16, 2);
      else if (v > 0.93) rect(c, w[5], x + 8, y, 2, 1);
    }
  }
}

/** Árvore cheia de folhas: tronco, copa em camadas, tufos e brilho do lado da luz. */
function drawTree(c, x, bottom, scale = 1, ramp = P.leaf, shadow = true) {
  const s = (v) => Math.max(1, Math.round(v * scale));
  if (shadow) pixelEllipse(c, x + s(4), bottom - 1, s(20), s(5), shadeA(0.3), 1);
  rect(c, OUT, x - s(5), bottom - s(20), s(10), s(20));
  rect(c, P.trunk[1], x - s(4), bottom - s(20), s(8), s(19));
  rect(c, P.trunk[2], x - s(4), bottom - s(20), s(2), s(19));
  rect(c, P.trunk[0], x + s(2), bottom - s(18), s(2), s(17));
  rect(c, OUT, x - s(8), bottom - s(2), s(16), s(2));
  const cy = bottom - s(40);
  pixelEllipse(c, x, cy, s(27), s(24), OUT, 1);
  pixelEllipse(c, x, cy, s(26), s(23), ramp[0], 1);
  pixelEllipse(c, x - s(1), cy - s(2), s(24), s(20), ramp[1], 1);
  pixelEllipse(c, x - s(4), cy - s(5), s(18), s(15), ramp[2], 1);
  pixelEllipse(c, x - s(8), cy - s(9), s(11), s(9), ramp[3], 1);
  pixelEllipse(c, x - s(11), cy - s(12), s(5), s(4), ramp[4], 1);
  for (let i = 0; i < 28; i += 1) {
    const a = hash(i, scale * 9) * Math.PI * 2, d = hash(i, 3) * 0.9;
    const px = x + Math.cos(a) * s(24) * d, py = cy + Math.sin(a) * s(20) * d;
    rect(c, py > cy ? ramp[0] : ramp[3], px, py, s(3), 1);
    if (i % 3 === 0) rect(c, ramp[5], px - s(6), py - s(4), 1, 1);
  }
  for (const [dx, dy] of [[-24, 6], [22, 4], [-12, 20], [14, 18], [26, -6]]) rect(c, ramp[0], x + s(dx), cy + s(dy), s(4), s(2));
}

function drawForest(c) {
  const landX = CITY_LAND.x0 * T, landY = CITY_LAND.y0 * T, landBottom = CITY_LAND.y1 * T, right = CITY_LAND.x1 * T;
  rect(c, P.forest[1], 0, 0, right, landY);
  rect(c, P.forest[1], 0, 0, landX, landBottom);
  for (let y = 4; y < landBottom + 20; y += 26) {
    for (let x = -10 + ((y / 26) % 2) * 22; x < right + 10; x += 44) {
      if (x > landX - 16 && y > landY + 12) continue;
      const v = hash(x, y);
      drawTree(c, x + v * 14, y + 26 + v * 6, 0.85 + v * 0.3, P.forest, false);
    }
  }
}

function drawGrass(c) {
  const { x0, y0, x1, y1 } = CITY_LAND;
  const g = P.grass;
  rect(c, g[3], x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
  for (let i = 0; i < 520; i += 1) {
    const px = x0 * T + hash(i, 1) * (x1 - x0) * T, py = y0 * T + hash(i, 2) * (y1 - y0) * T;
    pixelEllipse(c, px, py, 18 + hash(i, 3) * 36, 9 + hash(i, 4) * 16, i % 3 ? g[2] : g[4], 2);
  }
  for (let y = y0 * T; y < y1 * T; y += 4) {
    for (let x = x0 * T; x < x1 * T; x += 4) {
      const v = hash(x, y);
      if (v < 0.09) { rect(c, g[1], x, y + 1, 1, 3); rect(c, g[1], x + 2, y, 1, 4); rect(c, g[4], x + 1, y + 1, 1, 1); }
      else if (v > 0.95) { rect(c, g[5], x + 1, y, 1, 2); rect(c, g[4], x + 2, y + 1, 1, 2); }
      if (v > 0.9972) {
        const ramp = [P.white, P.yellow, P.magenta, P.cyan][Math.floor(hash(y, x) * 4)];
        for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [0, 2]]) rect(c, ramp[3], x + dx, y + dy, 2, 2);
        rect(c, P.yellow[3], x, y, 2, 2);
      }
    }
  }
}

function inAnyRoad(tx, ty) {
  return CITY_ROADS.some((road) => tx >= road.x && tx < road.x + road.w && ty >= road.y && ty < road.y + road.h);
}

/** Tile de calçada: quatro placas compostas claras, com juntas e um pino de LED no canto. */
function drawWalkTile(c, tx, ty, curbs = true) {
  const x = tx * T, y = ty * T;
  const p = P.white;
  for (const [dx, dy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
    const v = hash(tx * 2 + dx, ty * 2 + dy);
    rect(c, v > 0.82 ? p[1] : p[2], x + dx, y + dy, 16, 16);
    rect(c, p[3], x + dx, y + dy, 15, 1);
    rect(c, p[3], x + dx, y + dy, 1, 15);
    rect(c, p[0], x + dx + 15, y + dy, 1, 16);
    rect(c, p[0], x + dx, y + dy + 15, 16, 1);
    if (v < 0.12) { rect(c, p[1], x + dx + 4, y + dy + 6, 5, 1); rect(c, p[1], x + dx + 8, y + dy + 7, 3, 1); }
  }
  if ((tx + ty) % 2 === 0) { rect(c, P.cyan[1], x - 1, y - 1, 3, 3); rect(c, P.cyan[3], x, y, 1, 1); }
  if (!curbs) return;
  // Meio-fio de metal com luz do lado da rua.
  const m = P.metal;
  const ledOn = (tx * 3 + ty) % 2 === 0;
  if (inAnyRoad(tx, ty + 1)) { rect(c, m[4], x, y + T - 6, T, 1); rect(c, m[3], x, y + T - 5, T, 3); rect(c, m[1], x, y + T - 2, T, 2); if (ledOn) rect(c, P.cyan[3], x + 4, y + T - 4, 12, 1); }
  if (inAnyRoad(tx, ty - 1)) { rect(c, m[2], x, y, T, 2); rect(c, m[3], x, y + 2, T, 3); rect(c, m[4], x, y + 5, T, 1); if (ledOn) rect(c, P.cyan[3], x + 4, y + 3, 12, 1); }
  if (inAnyRoad(tx - 1, ty)) { rect(c, m[2], x, y, 2, T); rect(c, m[3], x + 2, y, 3, T); rect(c, m[4], x + 5, y, 1, T); if (ledOn) rect(c, P.cyan[3], x + 3, y + 4, 1, 12); }
  if (inAnyRoad(tx + 1, ty)) { rect(c, m[4], x + T - 6, y, 1, T); rect(c, m[3], x + T - 5, y, 3, T); rect(c, m[1], x + T - 2, y, 2, T); if (ledOn) rect(c, P.cyan[3], x + T - 4, y + 4, 1, 12); }
}

function drawSidewalks(c) {
  const { x0, y0, x1, y1 } = CITY_LAND;
  const done = new Set();
  const once = (tx, ty) => {
    const key = `${tx},${ty}`;
    if (done.has(key) || inAnyRoad(tx, ty)) return;
    done.add(key);
    drawWalkTile(c, tx, ty);
  };
  for (const road of CITY_ROADS) {
    for (let ty = Math.max(y0, road.y - 1); ty < Math.min(y1, road.y + road.h + 1); ty += 1) {
      for (let tx = Math.max(x0, road.x - 1); tx < Math.min(x1, road.x + road.w + 1); tx += 1) once(tx, ty);
    }
  }
  for (let tx = x0; tx < x1; tx += 1) for (const ty of [y1 - 2, y1 - 1]) once(tx, ty);
  for (let ty = y0; ty < y1; ty += 1) once(x1 - 1, ty);
}

function crossesOtherRoad(road, tx, ty) {
  return CITY_ROADS.some((other) => other !== road && tx >= other.x - 1 && tx < other.x + other.w + 1 && ty >= other.y - 1 && ty < other.y + other.h + 1);
}

function drawRoads(c) {
  const g = P.graphite;
  for (const road of CITY_ROADS) {
    const { X, Y, W, H } = tiles(road);
    rect(c, g[2], X, Y, W, H);
    for (let y = Y; y < Y + H; y += 2) for (let x = X; x < X + W; x += 2) {
      const v = hash(x, y);
      if (v > 0.88) rect(c, g[3], x, y, 1, 1);
      else if (v < 0.07) rect(c, g[1], x, y, 2, 1);
      else if (v > 0.997) rect(c, g[4], x, y, 1, 1);
    }
  }
  for (const road of CITY_ROADS) {
    const horizontal = road.w > road.h;
    const wide = (horizontal ? road.h : road.w) >= 4;
    const { X, Y, W, H } = tiles(road);
    const length = horizontal ? W : H;
    const center = horizontal ? Y + H / 2 : X + W / 2;
    for (let step = 0; step < length; step += 2) {
      const along = (horizontal ? X : Y) + step;
      const tx = Math.floor((horizontal ? along : center) / T), ty = Math.floor((horizontal ? center : along) / T);
      if (crossesOtherRoad(road, tx, ty)) continue;
      // Sombra do meio-fio e faixas de rodagem mais gastas.
      if (horizontal) { rect(c, g[0], along, Y, 2, 3); rect(c, g[0], along, Y + H - 3, 2, 3); rect(c, g[1], along, center - T * 0.75, 2, 6); rect(c, g[1], along, center + T * 0.5, 2, 6); }
      else { rect(c, g[0], X, along, 3, 2); rect(c, g[0], X + W - 3, along, 3, 2); rect(c, g[1], center - T * 0.75, along, 6, 2); rect(c, g[1], center + T * 0.5, along, 6, 2); }
      if (wide) {
        // Trilho de energia no meio das avenidas.
        const seg = step % 24 < 12 ? P.cyan[4] : P.cyan[3];
        if (horizontal) { rect(c, OUT, along, center - 5, 2, 10); rect(c, P.metal[1], along, center - 4, 2, 8); rect(c, P.cyan[1], along, center - 3, 2, 6); rect(c, seg, along, center - 1, 2, 2); }
        else { rect(c, OUT, center - 5, along, 10, 2); rect(c, P.metal[1], center - 4, along, 8, 2); rect(c, P.cyan[1], center - 3, along, 6, 2); rect(c, seg, center - 1, along, 2, 2); }
        if (step % 32 < 16) {
          if (horizontal) { rect(c, P.white[3], along, Y + 8, 2, 2); rect(c, P.white[3], along, Y + H - 10, 2, 2); }
          else { rect(c, P.white[3], X + 8, along, 2, 2); rect(c, P.white[3], X + W - 10, along, 2, 2); }
        }
      } else if (step % 32 < 16) {
        if (horizontal) { rect(c, P.white[4], along, center - 1, 2, 2); rect(c, P.white[1], along, center + 1, 2, 1); }
        else { rect(c, P.white[4], center - 1, along, 2, 2); rect(c, P.white[1], center + 1, along, 1, 2); }
      }
      if (step % 192 === 96) {
        const mx = horizontal ? along : X + 14, my = horizontal ? Y + H - 14 : along;
        pixelEllipse(c, mx, my, 8, 6, OUT, 1);
        pixelEllipse(c, mx, my, 7, 5, g[4], 1);
        for (let i = -4; i <= 4; i += 2) rect(c, g[1], mx + i, my - 3, 1, 6);
      }
    }
  }
  // Faixas de pedestre com pontos de luz nos cruzamentos.
  for (const road of CITY_ROADS) {
    for (const other of CITY_ROADS) {
      if (other === road || road.w <= road.h || other.w > other.h) continue;
      if (other.x + other.w <= road.x || other.x >= road.x + road.w || road.y + road.h <= other.y || road.y >= other.y + other.h) continue;
      const left = other.x * T, right = (other.x + other.w) * T, top = road.y * T, bottom = (road.y + road.h) * T;
      const bar = (x, y, w, h) => { rect(c, P.white[4], x, y, w, h); rect(c, P.white[1], x, y + h - 1, w, 1); rect(c, P.white[1], x + w - 1, y, 1, h); };
      for (let x = left + 4; x < right - 4; x += 10) {
        if (inAnyRoad(Math.floor(x / T), road.y - 1)) { bar(x, top - 24, 6, 20); rect(c, P.cyan[3], x + 2, top - 26, 2, 1); }
        if (inAnyRoad(Math.floor(x / T), road.y + road.h)) { bar(x, bottom + 4, 6, 20); rect(c, P.cyan[3], x + 2, bottom + 25, 2, 1); }
      }
      for (let y = top + 4; y < bottom - 4; y += 10) {
        if (inAnyRoad(other.x - 1, Math.floor(y / T))) { bar(left - 24, y, 20, 6); rect(c, P.cyan[3], left - 26, y + 2, 1, 2); }
        if (inAnyRoad(other.x + other.w, Math.floor(y / T))) { bar(right + 4, y, 20, 6); rect(c, P.cyan[3], right + 25, y + 2, 1, 2); }
      }
    }
  }
}

function plazaRings(c, cx, cy, from, to) {
  const p = P.white;
  for (let ring = from, k = 0; ring > to; ring -= 18, k += 1) {
    pixelEllipse(c, cx, cy, ring, ring, p[0], 1);
    pixelEllipse(c, cx, cy, ring - 1, ring - 1, k % 2 ? p[3] : p[2], 1);
  }
  for (let i = 0; i < 36; i += 1) {
    const a = (i * Math.PI) / 18;
    for (let d = to + 2; d < from - 2; d += 1) rect(c, p[1], cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1, 1);
  }
}

function drawPlaza(c) {
  const cx = CITY_PLAZA.x * T, cy = CITY_PLAZA.y * T, radius = CITY_PLAZA.r * T;
  pixelEllipse(c, cx, cy, radius + 3, radius + 3, OUT, 1);
  pixelEllipse(c, cx, cy, radius + 2, radius + 2, P.metal[2], 1);
  pixelEllipse(c, cx, cy, radius - 2, radius - 2, P.white[2], 1);
  plazaRings(c, cx, cy, radius - 2, 126);
  // Anel de energia.
  pixelEllipse(c, cx, cy, 126, 126, OUT, 1);
  pixelEllipse(c, cx, cy, 124, 124, P.cyan[2], 1);
  pixelEllipse(c, cx, cy, 122, 122, P.cyan[4], 1);
  pixelEllipse(c, cx, cy, 120, 120, P.cyan[2], 1);
  pixelEllipse(c, cx, cy, 118, 118, OUT, 1);
  pixelEllipse(c, cx, cy, 117, 117, P.white[2], 1);
  plazaRings(c, cx, cy, 117, 70);
  // Luzes amarelas e ciano na borda.
  for (let i = 0; i < 48; i += 1) {
    const a = (i * Math.PI) / 24;
    rect(c, OUT, cx + Math.cos(a) * (radius - 1) - 2, cy + Math.sin(a) * (radius - 1) - 2, 4, 4);
    rect(c, i % 2 ? P.yellow[3] : P.cyan[3], cx + Math.cos(a) * (radius - 1) - 1, cy + Math.sin(a) * (radius - 1) - 1, 2, 2);
  }
  // Canteiros em volta da fonte.
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const fx = cx + Math.cos(a) * 94, fy = cy + Math.sin(a) * 94;
    pixelEllipse(c, fx, fy, 15, 11, OUT, 1);
    pixelEllipse(c, fx, fy, 14, 10, P.white[3], 1);
    pixelEllipse(c, fx, fy - 1, 11, 7, P.leaf[1], 1);
    pixelEllipse(c, fx - 2, fy - 3, 7, 4, P.leaf[3], 1);
    for (let j = 0; j < 4; j += 1) rect(c, [P.magenta, P.yellow, P.cyan, P.white][(i + j) % 4][3], fx - 7 + j * 5, fy - 3 + (j % 2) * 5, 2, 2);
  }
  // Fonte de energia em volta do monumento.
  const fr = CITY_MONUMENT.r * T + 12;
  pixelEllipse(c, cx, cy, fr + 7, fr + 6, OUT, 1);
  pixelEllipse(c, cx, cy, fr + 6, fr + 5, P.metal[3], 1);
  pixelEllipse(c, cx, cy, fr + 4, fr + 3, P.metal[4], 1);
  pixelEllipse(c, cx, cy, fr, fr - 1, OUT, 1);
  pixelEllipse(c, cx, cy, fr - 1, fr - 2, P.water[2], 1);
  pixelEllipse(c, cx - 3, cy - 3, fr - 9, fr - 10, P.water[3], 1);
  pixelEllipse(c, cx - 2, cy - 2, fr - 22, fr - 23, P.cyan[2], 1);
  for (let i = 0; i < 10; i += 1) rect(c, P.water[5], cx - 30 + i * 7, cy + 16 - (i % 3) * 16, 5, 1);
}

function drawHqCourt(c) {
  const { X, Y, W, H } = tiles(CITY_HQ_COURT);
  for (let y = Y; y < Y + H; y += 16) {
    for (let x = X; x < X + W; x += 16) {
      rect(c, ((x + y) / 16) % 2 ? P.metal[3] : P.metal[4], x, y, 16, 16);
      rect(c, P.metal[5], x, y, 15, 1);
      rect(c, P.metal[2], x + 15, y, 1, 16);
      rect(c, P.metal[2], x, y + 15, 16, 1);
      if ((x / 16 + y / 16) % 4 === 0) rect(c, P.cyan[3], x + 15, y + 15, 2, 2);
    }
  }
  const cx = X + W / 2;
  rect(c, OUT, cx - 22, Y + H * 0.5 - 2, 44, H * 0.5 + 2);
  rect(c, P.red[1], cx - 21, Y + H * 0.5, 42, H * 0.5);
  rect(c, P.red[2], cx - 18, Y + H * 0.5, 36, H * 0.5);
  rect(c, P.yellow[2], cx - 21, Y + H * 0.5, 2, H * 0.5);
  rect(c, P.yellow[2], cx + 19, Y + H * 0.5, 2, H * 0.5);
  for (const fx of [X + W * 0.2, X + W * 0.8]) {
    const fy = Y + H * 0.7;
    pixelEllipse(c, fx, fy, 36, 20, OUT, 1);
    pixelEllipse(c, fx, fy, 35, 19, P.metal[4], 1);
    pixelEllipse(c, fx, fy, 30, 15, OUT, 1);
    pixelEllipse(c, fx, fy, 29, 14, P.water[2], 1);
    pixelEllipse(c, fx - 4, fy - 2, 18, 7, P.water[3], 1);
    pixelEllipse(c, fx, fy, 8, 4, P.cyan[3], 1);
    outlined(c, P.metal[4], fx - 3, fy - 16, 6, 14);
    rect(c, P.cyan[4], fx - 1, fy - 24, 2, 8);
  }
  for (const hx of [X + 8, X + W - 24]) hedge(c, hx, Y + H * 0.3, 16, H * 0.64);
}

/** Cerca viva baixa (vista de cima). */
function hedge(c, x, y, w, h) {
  outlined(c, P.leaf[1], x, y, w, h);
  rect(c, P.leaf[2], x, y, w, 4);
  rect(c, P.leaf[3], x + 1, y, Math.max(1, w - 2), 1);
  for (let i = 0; i < w; i += 3) for (let j = 5; j < h; j += 4) rect(c, (i + j) % 2 ? P.leaf[0] : P.leaf[2], x + i + (j % 8 ? 1 : 0), y + j, 2, 1);
  rect(c, P.leaf[0], x, y + h - 2, w, 2);
}

function drawPark(c) {
  const { X, Y, W, H } = tiles(CITY_PARK);
  const px = CITY_POND.x * T, py = CITY_POND.y * T, rx = CITY_POND.rx * T, ry = CITY_POND.ry * T;
  const p = P.white;
  const path = (x, y, w, h) => {
    rect(c, p[0], x - 1, y, w + 2, h);
    rect(c, p[2], x, y, w, h);
    for (let yy = y; yy < y + h; yy += 12) { rect(c, p[1], x, yy, w, 1); rect(c, p[3], x, yy + 1, w, 1); }
    rect(c, P.cyan[2], x, y, 1, h);
    rect(c, P.cyan[2], x + w - 1, y, 1, h);
  };
  pixelEllipse(c, px, py, rx + 34, ry + 28, p[0], 1);
  pixelEllipse(c, px, py, rx + 33, ry + 27, P.cyan[2], 1);
  pixelEllipse(c, px, py, rx + 31, ry + 25, p[2], 1);
  path(px - 18, Y, 36, py - Y - ry - 24);
  path(px - 18, py + ry + 24, 36, Y + H - py - ry - 24);
  pixelEllipse(c, px, py, rx + 12, ry + 9, P.grass[3], 1);
  pixelEllipse(c, px, py, rx + 6, ry + 6, OUT, 1);
  pixelEllipse(c, px, py, rx + 5, ry + 5, P.metal[3], 1);
  pixelEllipse(c, px, py, rx + 2, ry + 2, P.metal[4], 1);
  pixelEllipse(c, px, py, rx, ry, P.water[1], 1);
  pixelEllipse(c, px - 6, py - 4, rx - 14, ry - 10, P.water[2], 1);
  pixelEllipse(c, px - 10, py - 7, rx - 40, ry - 24, P.water[3], 1);
  for (let i = 0; i < 12; i += 1) rect(c, P.water[5], px - 80 + i * 14, py - 22 + (i % 3) * 18, 7, 1);
  for (const [lx, ly] of [[-56, 12], [44, -16], [60, 20], [-24, -24], [10, 26]]) {
    pixelEllipse(c, px + lx, py + ly, 8, 5, OUT, 1);
    pixelEllipse(c, px + lx, py + ly, 7, 4, P.leaf[2], 1);
    rect(c, P.leaf[4], px + lx - 4, py + ly - 2, 4, 1);
    rect(c, P.water[1], px + lx, py + ly - 2, 3, 3);
  }
  rect(c, P.magenta[3], px + 44, py - 20, 3, 3);
  rect(c, P.magenta[4], px + 45, py - 20, 1, 1);
  hedge(c, X + 4, Y + 4, px - 24 - X - 4, 12);
  hedge(c, px + 24, Y + 4, X + W - px - 28, 12);
  hedge(c, X + 4, Y + H - 16, px - 24 - X - 4, 12);
  hedge(c, px + 24, Y + H - 16, X + W - px - 28, 12);
  for (const [fx, fy] of [[X + 56, Y + 44], [X + W - 80, Y + 44], [X + 60, Y + H - 60], [X + W - 88, Y + H - 68]]) {
    outlined(c, P.white[3], fx, fy, 48, 20);
    rect(c, P.white[4], fx, fy, 48, 1);
    rect(c, P.grass[1], fx + 2, fy + 2, 44, 16);
    for (let i = 0; i < 44; i += 4) for (let j = 2; j < 16; j += 5) rect(c, [P.magenta, P.yellow, P.cyan, P.white][(i + j) % 4][3], fx + 3 + i, fy + 2 + j, 2, 2);
    rect(c, P.cyan[2], fx, fy + 19, 48, 1);
  }
}

/** Praça da feira: placas escuras com frisos dourados. */
function drawMarketSquare(c) {
  const { X, Y, W, H } = tiles(CITY_MARKET_SQUARE);
  const g = P.graphite;
  for (let y = Y; y < Y + H; y += 16) {
    for (let x = X; x < X + W; x += 16) {
      const v = hash(x, y);
      rect(c, v > 0.7 ? g[4] : g[3], x, y, 16, 16);
      rect(c, P.metal[2], x, y, 15, 1);
      rect(c, g[1], x + 15, y, 1, 16);
      rect(c, g[1], x, y + 15, 16, 1);
    }
  }
  for (let x = X + 32; x < X + W; x += 64) rect(c, P.yellow[1], x, Y, 2, H);
  for (let y = Y + 32; y < Y + H; y += 64) rect(c, P.yellow[1], X, y, W, 2);
  rect(c, P.metal[3], X, Y, W, 3);
  rect(c, P.metal[3], X, Y + H - 3, W, 3);
  rect(c, P.metal[3], X, Y, 3, H);
  rect(c, P.metal[3], X + W - 3, Y, 3, H);
  for (let x = X + 8; x < X + W; x += 24) { rect(c, P.yellow[3], x, Y + 1, 4, 1); rect(c, P.yellow[3], x, Y + H - 2, 4, 1); }
}

function drawShore(c) {
  const { x0, y0, y1, x1 } = CITY_LAND;
  const bottom = y1 * T, right = x1 * T, left = x0 * T, top = y0 * T;
  const m = P.metal;
  rect(c, OUT, left - 2, bottom, right - left + 26, 24);
  rect(c, m[2], left, bottom + 1, right - left + 24, 21);
  rect(c, m[4], left, bottom + 1, right - left + 24, 2);
  rect(c, m[1], left, bottom + 16, right - left + 24, 6);
  for (let x = left; x < right + 24; x += 32) { rect(c, m[0], x, bottom + 3, 1, 13); rect(c, m[5], x + 3, bottom + 6, 1, 1); rect(c, m[5], x + 3, bottom + 12, 1, 1); }
  for (let x = left + 6; x < right + 20; x += 16) rect(c, P.cyan[3], x, bottom + 9, 8, 1);
  rect(c, OUT, right, top, 24, bottom - top + 1);
  rect(c, m[2], right + 1, top, 21, bottom - top);
  rect(c, m[4], right + 1, top, 2, bottom - top);
  rect(c, m[1], right + 16, top, 6, bottom - top);
  for (let y = top; y < bottom; y += 32) { rect(c, m[0], right + 3, y, 13, 1); rect(c, m[5], right + 6, y + 3, 1, 1); rect(c, m[5], right + 12, y + 3, 1, 1); }
  for (let y = top + 6; y < bottom; y += 16) rect(c, P.cyan[3], right + 9, y, 1, 8);
  for (let x = left; x < right + 24; x += 3) if (hash(x, 1) > 0.3) rect(c, P.water[5], x, bottom + 24 + (hash(x, 2) > 0.5 ? 1 : 0), 2, 1);
  for (let y = top; y < bottom + 24; y += 3) if (hash(y, 3) > 0.3) rect(c, P.water[5], right + 24 + (hash(y, 4) > 0.5 ? 1 : 0), y, 1, 2);
  for (let x = left; x < right + 24; x += 7) rect(c, P.water[4], x, bottom + 28, 4, 1);
  for (let y = top; y < bottom + 24; y += 7) rect(c, P.water[4], right + 28, y, 1, 4);
  // Gradil do calçadão.
  rect(c, OUT, left, bottom - 9, right - left, 1);
  rect(c, m[4], left, bottom - 8, right - left, 1);
  for (let x = left; x < right; x += 16) { rect(c, OUT, x, bottom - 9, 2, 9); rect(c, P.cyan[3], x, bottom - 10, 2, 1); }
}

function drawPier(c, pier = CITY_PIER) {
  const { X, Y, W, H } = tiles(pier);
  const m = P.metal;
  for (let x = X + 12; x < X + W; x += 40) { outlined(c, m[2], x, Y + H, 10, 14); rect(c, m[4], x, Y + H, 2, 14); rect(c, P.water[5], x - 2, Y + H + 14, 14, 1); }
  rect(c, OUT, X - 1, Y - 1, W + 2, H + 2);
  for (let y = Y; y < Y + H; y += 32) {
    for (let x = X; x < X + W; x += 32) {
      rect(c, m[3], x, y, 32, 32);
      rect(c, m[4], x, y, 31, 1);
      rect(c, m[4], x, y, 1, 31);
      rect(c, m[1], x + 31, y, 1, 32);
      rect(c, m[1], x, y + 31, 32, 1);
      for (let dy = 4; dy < 30; dy += 6) for (let dx = 4 + (dy % 12 ? 3 : 0); dx < 30; dx += 6) { rect(c, m[2], x + dx, y + dy, 2, 1); rect(c, m[4], x + dx, y + dy - 1, 1, 1); }
    }
  }
  for (let x = X; x < X + W; x += 8) rect(c, ((x - X) / 8) % 2 ? OUT : P.yellow[2], x, Y + H - 5, 8, 5);
  for (let y = Y; y < Y + H; y += 8) rect(c, ((y - Y) / 8) % 2 ? OUT : P.yellow[2], X + W - 5, y, 5, 8);
  for (let x = X + 16; x < X + W - 8; x += 32) { rect(c, P.cyan[3], x, Y + 3, 4, 2); rect(c, P.cyan[1], x - 1, Y + 5, 6, 1); }
  for (const [bx, by] of [[X + 10, Y + H - 18], [X + W - 20, Y + H - 18], [X + W - 20, Y + 10]]) {
    pixelEllipse(c, bx + 4, by + 4, 7, 6, OUT, 1);
    pixelEllipse(c, bx + 4, by + 4, 6, 5, m[1], 1);
    pixelEllipse(c, bx + 3, by + 3, 3, 2, m[3], 1);
    rect(c, P.yellow[2], bx + 2, by, 4, 1);
  }
}

function drawFence(c) {
  const left = CITY_LAND.x0 * T, top = CITY_LAND.y0 * T, right = CITY_LAND.x1 * T, bottom = CITY_LAND.y1 * T;
  // Cerca de energia: postes de metal com raios de luz entre eles.
  rect(c, shadeA(0.3), left, top, right - left, 4);
  for (const y of [top - 16, top - 8]) { rect(c, P.cyan[1], left, y - 1, right - left, 3); rect(c, P.cyan[3], left, y, right - left, 1); }
  for (const x of [left - 12, left - 5]) { rect(c, P.cyan[1], x - 1, top, 3, bottom - top); rect(c, P.cyan[3], x, top, 1, bottom - top); }
  for (let x = left; x <= right; x += 64) {
    bevel(c, P.metal, x - 3, top - 26, 7, 26, 1);
    rect(c, P.cyan[3], x - 3, top - 29, 7, 3);
    rect(c, P.cyan[4], x - 1, top - 28, 3, 1);
  }
  for (let y = top; y <= bottom; y += 64) {
    bevel(c, P.metal, left - 12, y - 20, 9, 20, 1);
    rect(c, P.cyan[3], left - 12, y - 23, 9, 3);
  }
}

const CANOPIES = [P.cyan, P.magenta, P.yellow];

function drawStall(c, stall) {
  const X = stall.x * T, Y = stall.y * T, W = 3 * T, H = 2 * T;
  const ramp = CANOPIES[stall.color];
  rect(c, shadeA(0.32), X + 4, Y + H - 2, W, 5);
  // Balcão de metal com tela e produtos.
  outlined(c, P.white[3], X + 2, Y + 30, W - 4, H - 31);
  rect(c, P.white[4], X + 2, Y + 30, W - 4, 2);
  rect(c, P.white[1], X + 2, Y + H - 4, W - 4, 3);
  rect(c, OUT, X + W / 2 - 10, Y + 40, 20, 10);
  rect(c, ramp[1], X + W / 2 - 9, Y + 41, 18, 8);
  rect(c, ramp[3], X + W / 2 - 9, Y + 41, 18, 2);
  for (let i = 0; i < 8; i += 1) {
    const color = [P.red, P.yellow, P.orange, P.lime, P.cyan, P.magenta][(i + stall.color) % 6];
    pixelEllipse(c, X + 9 + i * 11, Y + 29, 4, 4, OUT, 1);
    pixelEllipse(c, X + 9 + i * 11, Y + 29, 3, 3, color[2], 1);
    rect(c, color[4], X + 7 + i * 11, Y + 27, 1, 1);
  }
  // Postes e toldo de luz translúcido.
  rect(c, OUT, X + 3, Y + 8, 3, 23);
  rect(c, OUT, X + W - 6, Y + 8, 3, 23);
  rect(c, OUT, X - 4, Y - 2, W + 8, 16);
  rect(c, ramp[1], X - 3, Y - 1, W + 6, 14);
  for (let x = X - 3; x < X + W + 3; x += 12) { rect(c, ramp[2], x, Y - 1, 6, 14); rect(c, ramp[3], x, Y - 1, 6, 2); }
  rect(c, lightA(0.3), X - 3, Y - 1, W + 6, 1);
  rect(c, ramp[4], X - 3, Y + 12, W + 6, 1);
}

/** Contêiner de carga; `x`, `y` é o canto de baixo à esquerda da área sólida. */
function drawCrate(c, x, y, color) {
  const ramp = [P.red, ["#1d3a6a", "#2a5296", "#3a6ec0", "#5c94e0", "#9cc4ff"], ["#1d5a3a", "#2a7a4c", "#3a9a5e", "#5cbe7a", "#9ce4a8"]][color];
  rect(c, shadeA(0.32), x + 4, y + 8, 88, 5);
  outlined(c, ramp[1], x - 4, y - 44, 88, 52);
  for (let i = 2; i < 88; i += 6) { rect(c, ramp[0], x - 4 + i, y - 36, 1, 42); rect(c, ramp[2], x - 3 + i, y - 36, 1, 42); }
  rect(c, ramp[3], x - 4, y - 44, 88, 2);
  rect(c, ramp[2], x - 4, y - 42, 88, 6);
  rect(c, ramp[0], x - 4, y + 5, 88, 3);
  outlined(c, P.white[3], x + 28, y - 26, 24, 10);
  rect(c, OUT, x + 31, y - 23, 18, 1);
  rect(c, OUT, x + 31, y - 20, 12, 1);
  for (const cxp of [x - 1, x + 77]) { rect(c, P.metal[3], cxp, y - 42, 4, 48); rect(c, P.metal[5], cxp, y - 42, 1, 48); }
}

function drawGroundProps(c) {
  for (const prop of CITY_PROPS) {
    const x = (prop.x * TILE) / GROUND_SCALE, y = (prop.y * TILE) / GROUND_SCALE;
    if (prop.kind === "bench") {
      rect(c, shadeA(0.3), x - 24, y - 2, 54, 4);
      outlined(c, P.wood[3], x - 26, y - 20, 52, 6);
      rect(c, P.wood[4], x - 26, y - 20, 52, 1);
      for (let i = 0; i < 52; i += 8) rect(c, P.wood[2], x - 26 + i, y - 20, 1, 6);
      outlined(c, P.wood[2], x - 26, y - 11, 52, 6);
      rect(c, P.wood[3], x - 26, y - 11, 52, 1);
      outlined(c, P.metal[2], x - 22, y - 5, 4, 6);
      outlined(c, P.metal[2], x + 18, y - 5, 4, 6);
      rect(c, P.cyan[3], x - 20, y - 4, 40, 1);
    } else if (prop.kind === "crate") drawCrate(c, x, y, prop.color);
  }
}

/** Caminho de placas de luz da porta de cada casa até a calçada, e flores no jardim. */
function drawYards(c) {
  for (const b of CITY_BUILDINGS) {
    if (b.kind !== "house") continue;
    const door = buildingDoor(b);
    const dx = door.x / GROUND_SCALE, dy = b.bottom * T;
    for (let i = 0; i < 3; i += 1) {
      const sx = dx + (i % 2 ? 2 : -2), sy = dy + 8 + i * 11;
      pixelEllipse(c, sx, sy, 9, 4, OUT, 1);
      pixelEllipse(c, sx, sy, 8, 3, P.white[2], 1);
      rect(c, P.white[4], sx - 5, sy - 2, 8, 1);
      rect(c, P.cyan[3], sx - 1, sy + 1, 3, 1);
    }
    const fx = b.x * T + 12, fy = dy + 8;
    for (let i = 0; i < 6; i += 1) {
      rect(c, P.leaf[1], fx + i * 6, fy + 2, 5, 3);
      rect(c, P.leaf[3], fx + i * 6, fy + 2, 5, 1);
      rect(c, [P.magenta, P.yellow, P.cyan, P.white][(i + Math.round(b.x)) % 4][3], fx + i * 6 + 1, fy, 2, 2);
    }
  }
}

/** Desenha o chão inteiro de Ampéria (o que fica sempre embaixo do personagem), de dia e de noite. */
export function drawCityGround() {
  const { canvas, context } = makeCanvas(GW, GH);
  drawWater(context);
  drawForest(context);
  drawGrass(context);
  drawHqCourt(context);
  drawSidewalks(context);
  drawRoads(context);
  drawMarketSquare(context);
  drawPark(context);
  drawPlaza(context);
  drawYards(context);
  drawShore(context);
  drawPier(context);
  drawFence(context);
  for (const stall of CITY_STALLS) drawStall(context, stall);
  drawGroundProps(context);
  const night = copyCanvas(canvas);
  nightGrade(night.canvas);
  drawNightLights(night.context);
  return { day: canvas, night: night.canvas };
}

/** Luzes da noite no chão: postes, semáforos, portas acesas e o brilho das barracas. */
function drawNightLights(c) {
  for (const prop of CITY_PROPS) {
    const x = (prop.x * TILE) / GROUND_SCALE, y = (prop.y * TILE) / GROUND_SCALE;
    if (prop.kind === "lamp") lightPool(c, x + 9, y - 4, 46, 24, P.cyan[2], 0.085, 3);
    else if (prop.kind === "signal") lightPool(c, x, y - 2, 20, 10, P.red[2], 0.09, 2);
  }
  for (const building of CITY_BUILDINGS) {
    const door = buildingDoor(building);
    lightPool(c, door.x / GROUND_SCALE, (door.y - 12) / GROUND_SCALE, building.w * 5, 16, P.lit[3], 0.07, 3);
  }
  for (const stall of CITY_STALLS) {
    lightPool(c, (stall.x + 1.5) * T, (stall.y + 1.4) * T, 64, 30, CANOPIES[stall.color][2], 0.07, 3);
  }
  // A praça do monumento brilha em volta da bobina.
  lightPool(c, CITY_MONUMENT.x * T, CITY_MONUMENT.y * T, 150, 110, P.yellow[3], 0.035, 6);
}

// ------------------------------------------------------------------ enfeites altos e carros (1 px = 1 unidade)

const SPRITES = {
  lamp: { width: 30, height: 84, anchorX: 12, anchorY: 82, paint: (c) => {
    c.globalAlpha = 0.18; pixelEllipse(c, 21, 14, 9, 8, P.cyan[3], 1); c.globalAlpha = 0.3; pixelEllipse(c, 21, 14, 5, 4, P.cyan[4], 1); c.globalAlpha = 1;
    rect(c, shadeA(0.3), 7, 80, 18, 3);
    outlined(c, P.graphite[3], 6, 74, 12, 7);
    rect(c, P.graphite[4], 6, 74, 12, 1);
    rect(c, OUT, 9, 14, 6, 61);
    rect(c, P.graphite[3], 10, 14, 4, 61);
    rect(c, P.metal[2], 10, 14, 1, 61);
    rect(c, P.cyan[2], 10, 50, 4, 3);
    rect(c, P.cyan[4], 10, 50, 1, 1);
    rect(c, OUT, 10, 8, 18, 5);
    rect(c, P.graphite[3], 11, 9, 16, 3);
    rect(c, P.metal[2], 11, 9, 16, 1);
    rect(c, OUT, 15, 12, 13, 3);
    rect(c, P.cyan[3], 16, 12, 11, 2);
    rect(c, P.cyan[4], 16, 12, 6, 1);
  } },
  signal: { width: 24, height: 88, anchorX: 12, anchorY: 86, paint: (c) => {
    rect(c, shadeA(0.3), 6, 84, 14, 3);
    outlined(c, P.graphite[3], 7, 80, 10, 5);
    rect(c, OUT, 9, 32, 6, 49); rect(c, P.metal[2], 10, 32, 4, 49); rect(c, P.metal[4], 10, 32, 1, 49);
    outlined(c, P.graphite[1], 4, 2, 16, 34);
    rect(c, P.graphite[3], 4, 2, 16, 1);
    rect(c, P.cyan[2], 4, 35, 16, 1);
    for (const [y, ramp, on] of [[9, P.red, true], [19, P.yellow, false], [29, P.lime, false]]) {
      rect(c, P.graphite[0], 6, y - 6, 12, 1);
      pixelEllipse(c, 12, y, 5, 4, OUT, 1);
      pixelEllipse(c, 12, y, 4, 3, on ? ramp[2] : ramp[0], 1);
      if (on) { rect(c, ramp[3], 10, y - 2, 2, 1); c.globalAlpha = 0.3; pixelEllipse(c, 12, y, 8, 7, ramp[3], 1); c.globalAlpha = 1; }
    }
  } },
  tree: { width: 64, height: 76, anchorX: 32, anchorY: 72, paint: (c) => drawTree(c, 32, 72) },
  bush: { width: 34, height: 26, anchorX: 17, anchorY: 22, paint: (c) => {
    pixelEllipse(c, 19, 22, 15, 3, shadeA(0.3), 1);
    pixelEllipse(c, 17, 13, 16, 11, OUT, 1);
    pixelEllipse(c, 17, 13, 15, 10, P.leaf[1], 1);
    pixelEllipse(c, 15, 11, 11, 7, P.leaf[2], 1);
    pixelEllipse(c, 12, 9, 6, 4, P.leaf[3], 1);
    rect(c, P.leaf[5], 9, 7, 3, 1);
    for (const [x, y] of [[24, 17], [6, 16], [28, 11]]) rect(c, P.leaf[0], x, y, 3, 1);
    rect(c, P.magenta[3], 22, 8, 2, 2); rect(c, P.yellow[3], 8, 13, 2, 2); rect(c, P.cyan[3], 26, 14, 2, 2);
  } },
  pylon: { width: 60, height: 140, anchorX: 30, anchorY: 136, paint: (c) => {
    rect(c, shadeA(0.3), 8, 134, 48, 4);
    for (const [x0, x1] of [[8, 24], [52, 36]]) {
      c.beginPath(); c.moveTo(x0, 136); c.lineTo(x1, 14);
      c.strokeStyle = OUT; c.lineWidth = 5; c.stroke();
      c.strokeStyle = P.metal[3]; c.lineWidth = 2; c.stroke();
    }
    for (let y = 30; y < 132; y += 16) {
      const half = 6 + (y - 14) * 0.13;
      c.beginPath(); c.moveTo(30 - half, y); c.lineTo(30 + half, y + 16); c.moveTo(30 + half, y); c.lineTo(30 - half, y + 16);
      c.strokeStyle = P.metal[2]; c.lineWidth = 1; c.stroke();
      rect(c, P.metal[3], 30 - half, y, half * 2, 2);
    }
    for (const [y, half] of [[22, 28], [8, 20]]) { rect(c, OUT, 30 - half - 1, y - 1, half * 2 + 2, 6); rect(c, P.metal[3], 30 - half, y, half * 2, 4); rect(c, P.metal[5], 30 - half, y, half * 2, 1); }
    for (const x of [3, 28, 55]) { rect(c, OUT, x - 1, 26, 5, 8); rect(c, P.cyan[2], x, 27, 3, 6); rect(c, P.cyan[4], x, 27, 1, 2); }
    pixelEllipse(c, 30, 3, 3, 3, P.red[2], 1);
  } },
  monument: { width: 96, height: 190, anchorX: 48, anchorY: 182, paint: (c) => {
    outlined(c, P.metal[3], 26, 150, 44, 30);
    rect(c, P.metal[5], 26, 150, 44, 2);
    rect(c, P.metal[1], 62, 152, 8, 28);
    rect(c, P.cyan[2], 30, 168, 36, 2);
    rect(c, P.cyan[4], 30, 168, 36, 1);
    outlined(c, P.metal[4], 20, 142, 56, 9);
    rect(c, P.metal[5], 20, 142, 56, 2);
    outlined(c, P.metal[3], 40, 54, 16, 88);
    for (let y = 60; y < 140; y += 5) { rect(c, "#b8692e", 38, y, 20, 3); rect(c, "#e89a56", 38, y, 6, 1); rect(c, "#7a3e1e", 54, y + 2, 4, 1); }
    for (const [y, rx] of [[58, 32], [38, 22]]) {
      pixelEllipse(c, 48, y, rx + 1, 9, OUT, 1);
      pixelEllipse(c, 48, y, rx, 8, P.metal[3], 1);
      pixelEllipse(c, 46, y - 2, rx - 8, 4, P.metal[5], 1);
      pixelEllipse(c, 48, y + 3, rx - 4, 3, P.metal[1], 1);
    }
    pixelEllipse(c, 48, 18, 17, 17, OUT, 1);
    pixelEllipse(c, 48, 18, 16, 16, P.yellow[2], 1);
    pixelEllipse(c, 45, 15, 11, 11, P.yellow[3], 1);
    pixelEllipse(c, 42, 11, 5, 5, P.yellow[4], 1);
    rect(c, "#ffffff", 40, 9, 3, 2);
  } },
};

const CAR_COLORS = [
  ["#16305e", "#2a529a", "#4a7ad0", "#8ab4f4"], ["#5a1428", "#a82a40", "#e0505e", "#ff9a9a"],
  ["#6a4410", "#c08a1c", "#f0c238", "#fff09a"], ["#0e4a4a", "#1a8a82", "#2fc4b0", "#9af4e0"],
];

// Carro flutuante; virado para a direita, ou para baixo quando `vertical`.
function paintCar(c, [deep, dark, body, light], vertical) {
  if (vertical) {
    c.globalAlpha = 0.35; pixelEllipse(c, 16, 52, 12, 4, P.cyan[3], 1); c.globalAlpha = 1;
    pixelEllipse(c, 16, 50, 9, 2, P.cyan[2], 1);
    rect(c, OUT, 5, 2, 22, 46); rect(c, OUT, 3, 6, 26, 38);
    rect(c, body, 4, 6, 24, 38); rect(c, body, 6, 3, 20, 44);
    rect(c, light, 6, 3, 20, 2); rect(c, light, 4, 6, 2, 36);
    rect(c, dark, 26, 8, 2, 34); rect(c, dark, 6, 42, 20, 4);
    rect(c, deep, 6, 46, 20, 1);
    rect(c, OUT, 7, 13, 18, 22);
    rect(c, P.glass[2], 8, 14, 16, 20);
    rect(c, P.glass[3], 8, 14, 16, 6);
    rect(c, P.glass[5], 9, 15, 5, 1);
    rect(c, dark, 8, 25, 16, 2);
    rect(c, P.cyan[3], 4, 22, 1, 10);
    rect(c, P.cyan[3], 27, 22, 1, 10);
    rect(c, P.yellow[4], 7, 45, 5, 2); rect(c, P.yellow[4], 20, 45, 5, 2);
  } else {
    c.globalAlpha = 0.35; pixelEllipse(c, 32, 28, 26, 4, P.cyan[3], 1); c.globalAlpha = 1;
    pixelEllipse(c, 32, 27, 20, 2, P.cyan[2], 1);
    rect(c, OUT, 3, 10, 58, 14); rect(c, OUT, 6, 8, 52, 18);
    rect(c, body, 4, 10, 56, 13); rect(c, body, 7, 9, 50, 15);
    rect(c, light, 7, 9, 50, 2); rect(c, light, 4, 12, 3, 6);
    rect(c, dark, 4, 20, 56, 3); rect(c, deep, 7, 23, 50, 1);
    rect(c, OUT, 18, 2, 26, 10); rect(c, OUT, 16, 4, 30, 8);
    rect(c, P.glass[2], 18, 4, 26, 7); rect(c, P.glass[2], 17, 6, 28, 5);
    rect(c, P.glass[3], 18, 4, 26, 2);
    rect(c, P.glass[5], 20, 4, 6, 1);
    rect(c, body, 31, 4, 2, 7);
    rect(c, P.cyan[3], 10, 17, 44, 1);
    rect(c, P.yellow[4], 57, 13, 3, 4); rect(c, "#ffffff", 58, 14, 1, 1);
    rect(c, P.red[3], 3, 13, 2, 4);
  }
}

function spriteHrefs(width, height, paint, strength = 1) {
  const { canvas, context } = makeCanvas(width, height);
  paint(context);
  const dayHref = canvas.toDataURL();
  nightGrade(canvas, { strength });
  return { dayHref, nightHref: canvas.toDataURL() };
}

let spriteCache = null;

/** Enfeites altos (uma imagem por tipo) e onde cada um fica, em unidades do mapa. */
export function cityTallSprites() {
  if (!spriteCache) {
    const hrefs = Object.fromEntries(Object.entries(SPRITES).map(([kind, sprite]) => [kind, spriteHrefs(sprite.width, sprite.height, sprite.paint)]));
    const place = (kind, x, y) => {
      const sprite = SPRITES[kind];
      const s = GROUND_SCALE;
      return { kind, ...hrefs[kind], x: x - sprite.anchorX * s, y: y - sprite.anchorY * s, width: sprite.width * s, height: sprite.height * s, baseY: y };
    };
    spriteCache = [
      ...CITY_PROPS.filter((prop) => SPRITES[prop.kind]).map((prop) => place(prop.kind, prop.x * TILE, prop.y * TILE)),
      place("monument", CITY_MONUMENT.x * TILE, CITY_MONUMENT.y * TILE + 28),
    ];
  }
  return spriteCache;
}

let carCache = null;

/** Imagens dos carros flutuantes, por cor: { horizontal, vertical } em unidades do mapa. */
export function cityCarSprites() {
  if (!carCache) {
    carCache = CAR_COLORS.map((colors) => ({
      horizontal: { ...spriteHrefs(64, 32, (c) => paintCar(c, colors, false), 0.6), width: 64 * GROUND_SCALE, height: 32 * GROUND_SCALE },
      vertical: { ...spriteHrefs(32, 56, (c) => paintCar(c, colors, true), 0.6), width: 32 * GROUND_SCALE, height: 56 * GROUND_SCALE },
    }));
  }
  return carCache;
}

/** Um enfeite da cidade (lamp, tree, bush...) para usar em outros mapas: tamanho, pé e pintura. */
export const citySprite = (kind) => SPRITES[kind];

/** Ferramentas de desenho da cidade, para a ilha usar o mesmo traço, a mesma luz e a mesma noite. */
export const CITY_BRUSH = Object.freeze({
  OUT, rect, hash, shadeA, lightA, outlined, bevel, led, makeCanvas, copyCanvas, nightGrade, lightPool, spriteHrefs,
  drawWater, drawTree, drawWalkTile, drawPier, drawCrate, boltIcon,
});
