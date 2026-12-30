// Peças de construção de Ampéria e da ilha: paredes de tijolo e reboco, telhados de telha, janelas, portas, toldos,
// letreiros e tudo o que vai em cima das lajes. Cada função esculpe em `s` (sculpt.js); `n` é a camada só de luz, que
// fica acesa à noite.
import { INK, R, hash, noise, sculpt } from "./sculpt.js";
import { flower, glow, rect, tone } from "./land-art.js";

export const PLASTER = {
  white: ["#6a6088", "#928aa8", "#bcb6c6", "#ded9da", "#f4efe4", "#fffdf4"],
  cream: ["#7c5a62", "#a8807a", "#d0aa92", "#eccfa8", "#fae6c0", "#fff6da"],
  mint: ["#2f5a6c", "#4c8486", "#76ada0", "#a4d2ba", "#cdecd0", "#f0fbe6"],
  rose: ["#6e3c5c", "#a0606e", "#cc8a84", "#eab39c", "#fad4b4", "#fff0d4"],
  sky: ["#34487c", "#5470a4", "#7f9dc6", "#aac6e0", "#d2e6f0", "#f6fdff"],
};
export const BRICK = ["#3c1c3a", "#642c42", "#8e4048", "#b45a50", "#d27e62", "#eeac84"];
export const DARKBRICK = ["#1c143e", "#2c2058", "#423074", "#5c4894", "#7e6ab4", "#b0a0da"];
export const TILE_TEAL = ["#0c2c50", "#12486c", "#1a6c88", "#2794a0", "#56bcb4", "#b0ecd4"];

/** Parede inteira. `kind`: brick, plaster (reboco com tijolo aparecendo), plank ou metal. */
export function wall(s, x, y, w, h, ramp, { kind = "plaster", under = BRICK, seed = 1, eave = true, plinth = R.stone, wear = 0 } = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const brick = (a, b, colors, base) => {
    const row = Math.floor((b - y) / 7), u = (a - x + (row % 2) * 8 + 160) % 16, v = (b - y) % 7, id = hash(Math.floor((a - x + (row % 2) * 8) / 16), row, seed);
    return u < 1 || v >= 6 ? colors[0] : tone(colors, base + (id - 0.5) * 0.26 + (v < 1 ? 0.14 : v >= 5 ? -0.12 : 0) + (u < 2 ? 0.07 : 0));
  };
  s.rect(x - 1, y, w + 2, h + 1, INK);
  for (let b = y; b < y + h; b += 1) for (let a = x; a < x + w; a += 1) {
    const from = b - y, shadow = eave ? (from < 7 ? -0.3 : from < 11 + noise(a / 3, 1, seed) * 3 ? -0.14 : 0) : 0;
    const base = 0.66 + shadow - ((a - x) / w) * 0.16 - (from / h) * 0.06 + (a < x + 2 ? 0.12 : a > x + w - 3 ? -0.16 : 0) + (noise(a / 5, b / 3.4, seed) - 0.5) * 0.12;
    let color;
    if (kind === "brick") color = brick(a, b, ramp, base - 0.08);
    else if (kind === "plank") { const u = (a - x) % 9, id = hash(Math.floor((a - x) / 9), 3, seed); color = u < 1 ? ramp[0] : tone(ramp, base - 0.06 + (id - 0.5) * 0.2 + (u < 2 ? 0.12 : 0) + (Math.sin(a * 2.1 + noise(b / 14, id * 40, seed) * 9) > 0.8 ? -0.14 : 0)); }
    else if (kind === "metal") { const u = (a - x) % 8; color = tone(ramp, base - 0.08 + (u < 2 ? -0.2 : u < 4 ? 0.14 : 0)); if (noise(a / 15, b / 11, seed + 4) > 0.8) color = tone(R.copper, base - 0.1); }
    else {
      const worn = noise(a / 17, b / 12, seed + 6) + (noise(a / 4, b / 4, seed) - 0.5) * 0.12, crack = Math.abs(noise(a / 20, b / 20, seed + 8) - 0.5);
      color = worn > 0.83 + wear ? brick(a, b, under, base - 0.14) : tone(ramp, base + (worn > 0.805 + wear ? -0.3 : 0) - (crack < 0.008 && worn > 0.55 ? 0.26 : 0) + (noise(a / 26, b / 16, seed + 2) > 0.62 ? -0.07 : 0));
    }
    s.px(a, b, color);
  }
  if (plinth) for (let a = x - 2, i = 0; a < x + w - 2; i += 1) { const width = Math.min(12 + Math.floor(hash(i, seed, 7) * 9), x + w + 2 - a); s.slab(a, y + h - 10, width, 10, plinth, { r: 3, light: 0.52 + (hash(seed, i) - 0.5) * 0.16 - (a - x) / w * 0.08 }); a += width - 1; }
  return s;
}

/** Telhado de telhas arredondadas, com cumeeira, beiral de madeira e telhas soltas de outro tom. */
export function tileRoof(s, x, y, w, h, ramp, { inset = 12, seed = 1, eave = R.wood, ridge = ramp } = {}) {
  const row = 8, half = 6, bottom = y + h, side = (b) => inset * (1 - (b - y) / h);
  s.shape(x, y, x + w, bottom, (a, b) => a > x + side(b) && a < x + w - side(b), (a, b) => {
    const r = Math.floor((b - y) / row), v = (b - y) - r * row, off = (r % 2) * half, u = ((a - x + off) % (half * 2) + half * 2) % (half * 2) - half, col = Math.floor((a - x + off) / (half * 2)), id = hash(col, r, seed);
    const lip = row - 0.6 - (u / half) ** 2 * 3.4, t = (b - y) / h;
    let l = 0.76 - t * 0.2 - ((a - x) / w) * 0.17 + (id - 0.5) * 0.14 + (id > 0.93 ? 0.13 : id < 0.05 ? -0.16 : 0);
    if (v > lip) l -= 0.36; else if (v > lip - 1.7) l += 0.15; else if (v < 1.5) l -= 0.1;
    if (Math.abs(u) > half - 0.8) l -= 0.18; else if (u < -half * 0.3 && v > 2) l += 0.05;
    return l;
  }, ramp, { grain: 0.04, seed });
  s.slab(x - 3, bottom - 3, w + 6, 7, eave, { r: 2, light: 0.7 });
  for (const k of [0, 1]) s.limb(k ? x + w - inset : x + inset, y + 1, 3.2, k ? x + w + 1 : x - 1, bottom - 1, 3.2, ridge);
  s.limb(x + inset - 2, y + 1, 4, x + w - inset + 2, y + 1, 4, ridge);
  for (let a = x + inset + 8; a < x + w - inset - 4; a += 15) s.line(a, y - 2, a, y + 4, ridge[1]).line(a + 1, y - 2, a + 1, y + 1, ridge[5]);
}

/** Telhado de chapa ondulada, com remendos de ferrugem e claraboias. */
export function metalRoof(s, x, y, w, h, ramp, { seed = 1, lights = 4 } = {}) {
  const bow = (a) => Math.sin(((a - x) / w) * Math.PI) * 3;
  s.shape(x, y, x + w, y + h, (a, b) => b > y + 3 - bow(a) && a > x + 1 && a < x + w - 1, (a, b) => { const t = (b - y) / h, wave = Math.sin((a - x) * 0.785); return 0.7 - t * 0.28 - ((a - x) / w) * 0.12 + wave * 0.11 + (Math.abs(((b - y) % 27) - 13) < 0.8 ? -0.2 : 0); }, ramp, { seed, grain: 0.05 });
  for (let i = 0; i < 6; i += 1) { const cx = x + 20 + hash(i, seed) * (w - 40), cy = y + 12 + hash(seed, i) * (h - 26); s.shape(cx - 15, cy - 7, cx + 15, cy + 7, (a, b) => ((a - cx) / 14) ** 2 + ((b - cy) / 6) ** 2 < 0.5 + noise(a / 4, b / 3, i) * 0.7, (a) => 0.44 + Math.sin((a - x) * 0.785) * 0.12, R.copper, { out: null }); }
  for (let i = 0; i < lights; i += 1) { const cx = x + (w * (i + 0.5)) / lights; s.slab(cx - 15, y + h * 0.28, 30, 21, R.steel, { r: 3, light: 0.72 }); s.slab(cx - 12, y + h * 0.28 + 3, 24, 15, R.cyan, { r: 2, light: 0.62, fall: 0.4 }); s.line(cx - 8, y + h * 0.28 + 15, cx - 1, y + h * 0.28 + 5, R.white[5]); }
  s.slab(x - 2, y + h - 6, w + 4, 8, R.gold, { r: 2, light: 0.64 }); for (let a = x + 4; a < x + w - 8; a += 17) s.poly([[a, y + h], [a + 5, y + h - 5], [a + 12, y + h - 5], [a + 7, y + h]], R.iron, 0.2, { out: null });
}

/** Laje com mureta de pedra e cascalho, vista em 3/4. */
export function flatRoof(s, x, y, w, h, ramp = R.stone, { deck = R.slate, seed = 1, lip = 9 } = {}) {
  s.slab(x, y, w, h, ramp, { r: 4, light: 0.76 });
  s.shape(x + 5, y + 5, x + w - 5, y + h - lip, () => true, (a, b) => 0.5 - (b < y + 10 ? 0.24 : 0) - (a < x + 9 ? 0.1 : 0) + (hash(Math.floor(a), Math.floor(b), seed) > 0.93 ? 0.2 : 0) + (noise(a / 14, b / 9, seed) > 0.64 ? -0.1 : 0), deck, { grain: 0.2, seed });
  for (let a = x + 2, i = 0; a < x + w - 3; i += 1) { const width = Math.min(18 + Math.floor(hash(i, seed) * 10), x + w - 2 - a); s.slab(a, y + h - lip + 1, width, lip - 1, ramp, { r: 1, light: 0.52 + hash(seed, i) * 0.12, out: ramp[0] }); a += width; }
}

/** Janela acesa à noite: o desenho de dia continua nela (`s.lit`), com um brilho leve em volta. */
export function halo(s, n, x, y, w, h, color = "#ffb84a") {
  (s.lit ||= []).push([x, y, w, h].map(Math.round));
  if (n) { n.save(); n.globalAlpha = 0.16; glow(n, color, 12, (g) => { for (let i = 0; i < 2; i += 1) rect(g, color, x, y, w, h); }); n.restore(); }
}

/** Janela com moldura, vidro pintado, cortina e floreira. */
export function win(s, n, x, y, w, h, { lit = false, frame = R.wood, panes = 2, cross = true, sill = true, box = false, shutter = null, curtain = R.red, seed = 1 } = {}) {
  x = Math.round(x); y = Math.round(y);
  if (shutter) for (const k of [0, 1]) { const sx = k ? x + w + 2 : x - 11; s.slab(sx, y - 1, 9, h + 2, shutter, { r: 1, light: 0.6 }); for (let b = y + 3; b < y + h - 2; b += 4) s.rect(sx + 2, b, 5, 1, shutter[1]).rect(sx + 2, b + 1, 5, 1, shutter[4]); }
  s.slab(x - 2, y - 2, w + 4, h + 4, frame, { r: 2, light: 0.66 });
  const glass = lit ? ["#d06a34", "#f09a44", "#ffc55c", "#ffe48a", "#fff6c4", "#ffffff"] : ["#16285e", "#1f4688", "#2f72b4", "#4fa4d8", "#90d8f0", "#e8fdff"];
  s.shape(x + 1, y + 1, x + w - 1, y + h - 1, () => true, (a, b) => {
    const u = (a - x) / w, v = (b - y) / h, beam = (a - x) + (b - y) * 0.8, band = w * 0.62;
    if (lit) return 0.72 - Math.hypot(u - 0.5, (v - 0.4) * 0.8) * 0.72 + (v < 0.12 ? -0.2 : 0);
    return 0.34 + v * 0.26 + (Math.abs(beam - band) < 4 ? 0.34 : Math.abs(beam - band - 8) < 1.6 ? 0.3 : 0) - (v < 0.14 ? 0.16 : 0);
  }, glass, { out: INK, grain: 0.09, seed });
  if (lit) {
    for (const k of [0, 1]) for (let b = y + 2; b < y + h - 2; b += 1) { const fold = Math.max(2, Math.round(w * 0.2 * (1 - Math.sin(((b - y) / h) * Math.PI) * 0.5))); for (let i = 0; i < fold; i += 1) s.px(k ? x + w - 2 - i : x + 1 + i, b, curtain[i % 3 === 0 ? 2 : i % 3 === 1 ? 4 : 3]); }
    if (w > 26) { const cx = x + w * (0.34 + hash(seed, x) * 0.32); s.ball(cx, y + h - 6, 5, 4, R.leaf, { out: null, shine: false }); s.rect(cx - 2, y + h - 4, 5, 3, R.copper[2]); }
    halo(s, n, x + 1, y + 1, w - 2, h - 2);
  }
  for (let i = 1; i < panes; i += 1) { const mx = Math.round(x + (w * i) / panes); s.rect(mx - 1, y, 2, h, frame[4]).rect(mx + 1, y, 1, h, frame[1]); }
  if (cross) s.rect(x, Math.round(y + h * 0.42), w, 2, frame[4]).rect(x, Math.round(y + h * 0.42) + 2, w, 1, frame[1]);
  if (sill || box) s.slab(x - 5, y + h + 1, w + 10, 5, R.stone, { r: 1, light: 0.76 });
  if (box) {
    s.slab(x - 2, y + h - 1, w + 4, 9, R.copper, { r: 2, light: 0.56 });
    for (let a = x; a < x + w; a += 6) s.foliage(a + 3, y + h - 2, 5, 4, R.leaf, { seed: a + seed, clump: 3, out: null }); for (let a = x + 1, i = 0; a < x + w - 5; a += 7, i += 1) s.put(flower(seed + (i % 2)), a, y + h - 9 + (i % 2) * 2);
  }
}
/** Janela redonda de navio. */
export function porthole(s, n, cx, cy, r, { lit = false, frame = R.gold } = {}) {
  s.ball(cx, cy, r + 3, r + 3, frame); s.ball(cx, cy, r, r, lit ? ["#d06a34", "#f09a44", "#ffc55c", "#ffe48a", "#fff6c4", "#ffffff"] : R.blue, { bias: 0.1 }); s.rect(cx - 1, cy - r, 2, r * 2, frame[3]).rect(cx - r, cy - 1, r * 2, 2, frame[3]);
  if (lit) halo(s, n, cx - r * 0.7, cy - r * 0.7, r * 1.4, r * 1.4);
}

/** Porta com degrau: de vidro (lojas e torres) ou de madeira (casas). */
export function door(s, n, cx, bottom, w, h, { kind = "wood", ramp = R.red, light = R.cyan, frame = R.stone, step = true } = {}) {
  const x = Math.round(cx - w / 2), y = Math.round(bottom - h);
  s.slab(x - 5, y - 5, w + 10, h + 5, frame, { r: 4, light: 0.64 });
  if (kind === "wood") {
    s.slab(x, y, w, h, ramp, { r: 5, light: 0.56 }); for (let a = x + 6; a < x + w - 3; a += 6) s.rect(a, y + 3, 1, h - 4, ramp[1]).rect(a + 1, y + 3, 1, h - 4, ramp[4]);
    s.slab(cx - 7, y + 6, 14, 11, R.gold, { r: 3, light: 0.7 }); s.slab(cx - 5, y + 8, 10, 7, ["#d06a34", "#f09a44", "#ffc55c", "#ffe48a", "#fff6c4", "#ffffff"], { r: 2, light: 0.7 }); glow(n, "#ffb84a", 5, (g) => rect(g, "#ffd98a", cx - 4, y + 9, 8, 5));
    for (const b of [y + 8, y + h - 9]) s.rect(x + 1, b, 5, 3, R.iron[1]).rect(x + 1, b, 5, 1, R.iron[4]); s.ball(x + w - 6, y + h * 0.56, 2.4, 2.4, R.gold);
  } else {
    for (const k of [0, 1]) { const dw = Math.floor(w / 2), dx = x + k * dw; s.slab(dx, y, dw, h, R.steel, { r: 1, light: 0.7 }); s.shape(dx + 3, y + 3, dx + dw - 3, y + h - 6, () => true, (a, b) => 0.28 + ((b - y) / h) * 0.34 + (Math.abs(a - dx + (b - y) * 0.7 - dw * 0.95) < 3 ? 0.32 : 0), R.blue, { grain: 0.08 }); s.limb(k ? dx + 4 : dx + dw - 5, y + h * 0.42, 1.2, k ? dx + 4 : dx + dw - 5, y + h * 0.64, 1.2, R.gold); }
  }
  s.slab(x - 3, y - 9, w + 6, 5, light, { r: 2, light: 0.74 }); glow(n, light[3], 7, (g) => rect(g, light[4], x - 1, y - 8, w + 2, 2));
  if (step) { s.slab(x - 8, bottom, w + 16, 7, R.stone, { r: 2, light: 0.76 }); s.rect(x - 1, bottom + 1, w + 2, 3, ramp[2]).rect(x - 1, bottom + 1, w + 2, 1, ramp[4]); }
}

/** Toldo listrado de pano, com barra em ondas. */
export function awning(s, x, y, w, h, a = R.red, b = R.cream, { stripe = 11, flare = 5 } = {}) {
  s.shape(x - flare, y, x + w + flare, y + h + 5, (px, py) => { const t = (py - y) / h, out = flare * Math.min(1, t), u = (px - x + 220) % stripe - stripe / 2; return px > x - out && px < x + w + out && py < y + h + 4.4 * Math.sqrt(Math.max(0, 1 - (u / (stripe / 2)) ** 2)); },
    (px, py) => 0.84 - ((py - y) / h) * 0.34 - ((px - x) / w) * 0.1 - (py > y + h - 1 ? 0.12 : 0), b);
  for (let py = y; py < y + h + 5; py += 1) for (let px = Math.floor(x - flare); px < x + w + flare; px += 1) if (Math.floor((px - x + 220) / stripe) % 2 && s.alpha(px, py)) { const t = (py - y) / h, out = flare * Math.min(1, t), u = (px + 0.5 - x + 220) % stripe - stripe / 2; if (px > x - out && px < x + w + out - 1 && py < y + h + 4 * Math.sqrt(Math.max(0, 1 - (u / (stripe / 2)) ** 2))) s.px(px, py, tone(a, 0.8 - t * 0.34 - ((px - x) / w) * 0.1 + (noise(px / 4, py / 3, 5) - 0.5) * 0.12)); }
  s.limb(x - 1, y, 2.4, x + w + 1, y, 2.4, R.wood);
}

export function lantern(s, n, x, y, light = R.gold) {
  s.limb(x, y - 5, 1.2, x + 5, y - 6, 1.2, R.iron); s.poly([[x + 1, y - 2], [x + 5, y - 6], [x + 9, y - 2]], R.iron, 0.6); s.slab(x + 1, y - 1, 8, 10, light, { r: 2, light: 0.84 }); s.rect(x + 4, y + 1, 2, 5, "#fffdf0"); s.slab(x + 1, y + 8, 8, 3, R.iron, { r: 1 });
  glow(n, light[3], 9, (g) => rect(g, light[4], x + 3, y + 1, 4, 6));
}
/** Vaso com planta florida. */
export function pod(s, cx, bottom, { w = 16, pot = R.copper, kind = 0, seed = 1 } = {}) {
  s.drum(cx, bottom - 13, w / 2, 13, pot, { ry: 3 }); s.foliage(cx, bottom - 19, w / 2 + 4, 10, R.leaf, { seed, clump: 5 });
  for (let i = 0; i < 5; i += 1) s.put(flower(kind + (i % 2)), Math.round(cx - w / 2 - 3 + hash(i, seed) * (w - 2)), Math.round(bottom - 28 + hash(seed, i) * 11));
}
/** Trepadeira que sobe pela parede. */
export function ivy(s, x, y, w, h, seed = 1) {
  const count = Math.round((w * h) / 90);
  for (let i = 0; i < count; i += 1) { const t = hash(i, 2, seed), half = (w / 2) * (0.4 + t * 0.6) * (0.7 + 0.3 * Math.sin(t * 9 + seed)); const cx = x + w / 2 + (hash(i, 3, seed) - 0.5) * 2 * half; s.foliage(cx, y + t * h, 5, 4, R.leaf, { seed: seed + i, clump: 3, out: i % 3 ? null : R.leaf[0] }); }
  for (let i = 0; i < count / 4; i += 1) s.put(flower(seed), Math.round(x + hash(i, 7, seed) * (w - 9)), Math.round(y + h * 0.3 + hash(i, 8, seed) * h * 0.6));
}

// ------------------------------------------------------------------ em cima do telhado

export function chimney(s, n, x, y, w = 18, h = 34, ramp = BRICK) {
  s.slab(x, y + 5, w, h, ramp, { r: 1, light: 0.5 }); for (let r = 0; r * 6 < h - 4; r += 1) { s.rect(x + 1, y + 10 + r * 6, w - 2, 1, ramp[0]); for (let a = (r % 2) * 5 + 4; a < w - 2; a += 10) s.rect(x + a, y + 5 + r * 6, 1, 5, ramp[0]); }
  s.slab(x - 3, y, w + 6, 7, R.stone, { r: 2, light: 0.7 }); s.rect(x + 3, y + 1, w - 6, 3, INK);
}
export function ac(s, x, y) { s.block(x, y, 26, 19, R.steel, { top: 5, r: 2 }); s.ball(x + 9, y + 12, 5.6, 5, R.iron, { shine: false }); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) s.line(x + 9, y + 12, x + 9 + a, y + 12 + b, R.steel[4]); for (let i = 0; i < 3; i += 1) s.rect(x + 17, y + 8 + i * 3, 6, 1, R.steel[1]); }
export function dish(s, cx, cy, r = 13) { s.limb(cx + 3, cy + 5, 2, cx + 5, cy + r + 8, 2.4, R.steel); s.ball(cx, cy, r, r * 0.86, R.white, { bias: 0.04 }); s.ball(cx + 1.4, cy + 1, r * 0.72, r * 0.58, R.steel, { bias: 0.24, shine: false }); s.limb(cx, cy, 1.2, cx - r * 0.5, cy - r * 0.8, 1.2, R.steel); s.ball(cx - r * 0.5, cy - r * 0.8, 2.6, 2.6, R.red); }
export function waterTank(s, cx, y) { for (const dx of [-12, 12]) s.limb(cx + dx, y + 30, 1.8, cx + dx * 1.15, y + 46, 1.8, R.iron); s.line(cx - 12, y + 34, cx + 12, y + 44, R.iron[3]).line(cx + 12, y + 34, cx - 12, y + 44, R.iron[3]); s.drum(cx, y + 9, 16, 27, R.wood, { ry: 4 }); for (let a = -12; a < 14; a += 6) s.line(cx + a, y + 17, cx + a, y + 33, R.wood[1]); for (const b of [20, 29]) s.path([[cx - 15, y + b - 2], [cx - 7, y + b], [cx + 7, y + b], [cx + 15, y + b - 2]], R.steel[4]); s.poly([[cx - 19, y + 13], [cx, y], [cx + 19, y + 13]], R.red, (a) => 0.92 - (a - cx + 19) / 58); }
export function mast(s, n, x, y, h, light = R.red) { s.limb(x, y, 1.2, x, y + h, 2, R.steel); for (let i = 0; i < 3; i += 1) s.limb(x - 7 + i * 2, y + 7 + i * 6, 0.9, x + 7 - i * 2, y + 7 + i * 6, 0.9, R.steel); s.ball(x, y, 3, 3, light); glow(n, light[3], 7, (g) => rect(g, light[4], x - 1, y - 1, 3, 3)); }
export function solar(s, x, y, w, h) {
  s.slab(x, y, w, h, R.steel, { r: 2, light: 0.74 }); const cell = 11;
  for (let b = y + 3; b + cell <= y + h - 1; b += cell + 1) for (let a = x + 3; a + cell <= x + w - 1; a += cell + 1) { const near = Math.abs(a - x - (b - y) * 1.5 - w * 0.3) < 16; s.slab(a, b, cell, cell, R.blue, { r: 1, light: near ? 0.62 : 0.34, fall: 0.3, out: R.blue[0] }); s.rect(a + 5, b + 1, 1, cell - 2, R.blue[near ? 2 : 1]).rect(a + 1, b + 5, cell - 2, 1, R.blue[near ? 2 : 1]); if (near) s.line(a + 2, b + 7, a + 7, b + 2, R.blue[5]); }
}
/** Bobina de Tesla com anéis e a esfera de energia no alto. */
export function coil(s, n, cx, y, h, { orb = R.gold, r = 12, rings = [18, 13], width = 7, base = true } = {}) {
  s.limb(cx, y + r, width - 2, cx, y + h, width, R.iron);
  for (let b = y + r + 8; b < y + h - 4; b += 5) s.limb(cx - width, b, 2.4, cx + width, b + 1, 2.4, R.copper);
  if (base) s.drum(cx, y + h - 9, width + 7, 13, R.steel, { ry: 4 });
  rings.forEach((rx, i) => { const b = y + r * 2 + i * 15 + 2; s.ball(cx, b, rx - i * 0, 6, R.steel, { power: 2.4 }); s.ball(cx, b + 2, rx - 5, 3, R.gold, { shine: false }); });
  s.ball(cx, y + r, r, r, orb); s.ball(cx - r * 0.3, y + r * 0.7, r * 0.42, r * 0.36, ["#ffffff"], { out: null });
  if (n) glow(n, orb[3], 15, (g) => sculpt(`coil-orb:${orb[3]}:${r}`, r * 2 + 4, r * 2 + 4, (o) => { o.ball(r + 2, r + 2, r, r, orb, { bias: 0.3 }); o.ball(r * 0.7 + 2, r * 0.7 + 2, r * 0.42, r * 0.36, ["#ffffff"], { out: null }); }).draw(g, cx - r - 2, y - 2));
}

// ------------------------------------------------------------------ letreiros (fonte 3×5)

const FONT = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100",
  G: "011100101101011", H: "101101111101101", I: "111010010010111", K: "101110100110101", L: "100100100100111", M: "101111111101101",
  N: "110101101101101", O: "010101101101010", P: "110101110100100", R: "110101110101101", S: "011100010001110",
  T: "111010010010010", U: "101101101101111", V: "101101101101010", X: "101101010101101", Y: "101101010010010", Z: "111001010100111",
  0: "111101101101111", 6: "011100111101111", 8: "111101111101111", 9: "111101111001110", 1: "010110010010111", 2: "110001010100111", 3: "110001010001110", 4: "101101111001001", 5: "111100110001110", 7: "111001010010010", " ": "000000000000000",
};
export const textWidth = (text, size) => text.length * 4 * size - size;
/** Percorre os quadradinhos de um texto: `dot(x, y, linha)`. */
export function eachDot(text, cx, y, size, dot) {
  let x = Math.round(cx - textWidth(text, size) / 2);
  for (const letter of text) { const glyph = FONT[letter] || FONT[" "]; for (let i = 0; i < 15; i += 1) if (glyph[i] === "1") dot(x + (i % 3) * size, y + Math.floor(i / 3) * size, Math.floor(i / 3)); x += 4 * size; }
}
/** Letreiro de fliperama: moldura, placa escura, letras com volume e lâmpadas na borda. */
export function sign(s, n, text, cx, y, { size = 2, ramp = R.cyan, frame = R.gold, plate = R.iron, bulbs = true } = {}) {
  const w = textWidth(text, size) + 8 * size + 4, h = 11 * size + 4, x = Math.round(cx - w / 2);
  s.slab(x, y, w, h, frame, { r: 4, light: 0.66 }); s.slab(x + 3, y + 3, w - 6, h - 6, plate, { r: 3, light: 0.14, edge: 0 });
  const ty = y + 2 + 3 * size;
  eachDot(text, cx, ty, size, (a, b) => s.rect(a + 1, b + 1, size, size, INK)); eachDot(text, cx, ty, size, (a, b, row) => { s.rect(a, b, size, size, ramp[row < 2 ? 4 : 3]); if (size > 1) s.rect(a, b, size, 1, ramp[row < 2 ? 5 : 4]); });
  if (bulbs) for (let a = x + 6; a < x + w - 5; a += 8) for (const b of [y + 1.5, y + h - 1.5]) s.ball(a, b, 1.6, 1.6, R.cream, { out: null, shine: false });
  glow(n, ramp[3], 7, (g) => eachDot(text, cx, ty, size, (a, b) => rect(g, ramp[4], a, b, size, size)));
  return { x, w, h };
}
export const BOLT = [[4, 0], [0, 5.4], [2.6, 5.4], [1, 10], [6.4, 3.8], [3.6, 3.8], [5.6, 0]];
export function boltMark(s, cx, cy, k, ramp = R.gold, options = {}) { return s.poly(BOLT.map(([a, b]) => [cx + (a - 3.2) * k, cy + (b - 5) * k]), ramp, (x, y) => 0.92 - (y - cy + 5 * k) / (k * 22), options); }
/** Medalhão dourado com o raio de Ampéria. */
export function medal(s, n, cx, cy, r) {
  s.ball(cx, cy, r, r, R.gold); s.ball(cx, cy, r - 4, r - 4, R.purple, { bias: -0.2, shine: false }); boltMark(s, cx, cy, r / 7.6);
  glow(n, R.gold[3], 12, (g) => { g.fillStyle = R.gold[4]; g.beginPath(); BOLT.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](cx + ((a - 3.2) * r) / 7.6, cy + ((b - 5) * r) / 7.6)); g.fill(); });
}
