// Pincel "de volume" do jogo: todo cenário, objeto e NPC é esculpido aqui, com o mesmo traço do Íon e das cargas.
// - 1 pixel de arte = 1 pixel do jogo (a densidade do personagem principal);
// - contorno escuro quente em volta de cada peça, nunca um retângulo chapado;
// - luz de cima à esquerda, com 6 tons por cor: a sombra puxa para o roxo e a luz para o amarelo;
// - as faixas de luz têm a borda irregular (como pintadas à mão), e não degradês.
// Tudo é calculado uma vez só e guardado em canvas; o jogo só copia a imagem pronta a cada quadro.

export const INK = "#14081a";

// ------------------------------------------------------------------ cores

const rgbCache = new Map();
export function rgb(color) {
  let value = rgbCache.get(color);
  if (!value) {
    if (color[0] === "#") {
      const hex = color.length === 4 ? [...color.slice(1)].map((c) => c + c).join("") : color.slice(1);
      value = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
      value.push(255);
    } else {
      const parts = color.match(/[\d.]+/g).map(Number);
      value = [parts[0], parts[1], parts[2], Math.round((parts[3] ?? 1) * 255)];
    }
    rgbCache.set(color, value);
  }
  return value;
}
const toHex = (r, g, b) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
export function mix(a, b, t) {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
const toneCache = new Map();
/** Seis tons de uma cor (do escuro ao claro), com sombra arroxeada e luz quente, como na arte do Íon. */
export function tones(base, { warm = 1 } = {}) {
  const key = `${base}:${warm}`;
  if (!toneCache.has(key)) {
    const light = warm ? "#fff2c4" : "#e6fbff";
    toneCache.set(key, [
      mix(mix(base, "#1a0a38", 0.66), "#000000", 0.12), mix(base, "#24104a", 0.44), mix(base, "#2c1650", 0.2),
      base, mix(base, light, 0.26), mix(base, light, 0.58),
    ]);
  }
  return toneCache.get(key);
}

/** Cores do mundo, em rampas de 6 tons. */
export const R = {
  steel: ["#1d1f3a", "#2f3459", "#434b75", "#5f6a96", "#8f9ac0", "#dbe2f4"],
  iron: ["#14162a", "#20243f", "#2f3558", "#424a72", "#636d98", "#a3adce"],
  copper: ["#4a1a1c", "#7c2f22", "#ad4a28", "#dd7030", "#f79a4a", "#ffd48a"],
  wood: ["#3a1a20", "#5e2e28", "#86472f", "#ad673a", "#d08d4e", "#f0c07a"],
  darkwood: ["#24101c", "#3c1d26", "#58302c", "#764636", "#966246", "#c08c62"],
  bark: ["#2a1424", "#44242c", "#643a34", "#85543f", "#a87450", "#d3a470"],
  leaf: ["#0f3034", "#17503d", "#217244", "#38964a", "#68bd50", "#b4e26a"],
  pine: ["#0c2838", "#114445", "#1a6050", "#2a7f5a", "#4ea568", "#97d480"],
  grass: ["#1f5a3e", "#2b7446", "#3a8d4c", "#4ea552", "#74c05c", "#a9dc72"],
  moss: ["#123a30", "#1d5a38", "#2f7c3e", "#50a045", "#82c550", "#c4e878"],
  stone: ["#2a2442", "#443f60", "#625e80", "#84829f", "#abacc0", "#dcdde4"],
  slate: ["#17163a", "#252656", "#383c74", "#525a94", "#7a86ba", "#bccaea"],
  sand: ["#8a5a48", "#b07c54", "#cd9c64", "#e4bd7c", "#f4d99a", "#fff2c6"],
  brass: ["#542a1a", "#84481c", "#b87222", "#e6a62e", "#ffd35a", "#fff4b4"],
  gold: ["#6a3414", "#a85e18", "#dc9220", "#ffc636", "#ffe676", "#fffbd2"],
  red: ["#4c1030", "#7e1c38", "#b42e3e", "#e34c48", "#ff8264", "#ffc89c"],
  blue: ["#141c56", "#1c3484", "#2656b0", "#3a80d8", "#68b2f2", "#b8e6ff"],
  teal: ["#0d2f4a", "#125268", "#1a7a82", "#30a49a", "#66cdb2", "#bdf0cc"],
  cyan: ["#083c6c", "#0a6ca0", "#0fa4d4", "#22dcf6", "#7cf6ff", "#e8ffff"],
  pink: ["#5a0f4c", "#96206c", "#d23a88", "#ff62a4", "#ff9cc0", "#ffe0e6"],
  purple: ["#28104e", "#45207c", "#6a38ac", "#9258d6", "#bd8af0", "#e8c8ff"],
  cream: ["#6e5468", "#9c8088", "#c8ada2", "#ead6bc", "#fbeed6", "#fffdf2"],
  white: ["#4c4c78", "#7c80a8", "#acb4d0", "#d6deec", "#f0f5fa", "#ffffff"],
  water: ["#123a80", "#17559e", "#1f76bc", "#3098d4", "#5cc0e8", "#c4f2ff"],
  skin: ["#5a2424", "#96482e", "#cc7a48", "#f0a868", "#ffc88c", "#ffe8bc"],
};

// ------------------------------------------------------------------ ruído

export const hash = (x, y = 0, seed = 0) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
};
const ease = (t) => t * t * (3 - 2 * t);
/** Ruído suave (0 a 1), para manchas e bordas orgânicas. */
// Os quatro cantos de cada célula ficam guardados: pixels vizinhos usam quase sempre a mesma.
const CELLS = 16384, cellKeys = new Float64Array(CELLS * 3).fill(NaN), cellValues = new Float64Array(CELLS * 4);
export function noise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi);
  const slot = ((xi * 73856093) ^ (yi * 19349663) ^ (seed * 83492791)) & (CELLS - 1), k = slot * 3, at = slot * 4;
  if (cellKeys[k] !== xi || cellKeys[k + 1] !== yi || cellKeys[k + 2] !== seed) {
    cellKeys[k] = xi; cellKeys[k + 1] = yi; cellKeys[k + 2] = seed;
    cellValues[at] = hash(xi, yi, seed); cellValues[at + 1] = hash(xi + 1, yi, seed); cellValues[at + 2] = hash(xi, yi + 1, seed); cellValues[at + 3] = hash(xi + 1, yi + 1, seed);
  }
  const a = cellValues[at], b = cellValues[at + 1], c = cellValues[at + 2], d = cellValues[at + 3];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, y, seed = 0) => noise(x, y, seed) * 0.6 + noise(x * 2.1, y * 2.1, seed + 9) * 0.28 + noise(x * 4.3, y * 4.3, seed + 21) * 0.12;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Luz de cima à esquerda.
const LX = -0.5, LY = -0.68, LZ = 0.54;
const litBy = (nx, ny) => 0.42 + 0.58 * (nx * LX + ny * LY + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * LZ);

// ------------------------------------------------------------------ escultura

export class Sculpt {
  constructor(width, height) {
    this.width = Math.max(1, Math.ceil(width));
    this.height = Math.max(1, Math.ceil(height));
    this.data = new Uint8ClampedArray(this.width * this.height * 4);
    this.ready = null;
  }

  px(x, y, color) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || !color) return this;
    const [r, g, b, a] = rgb(color), k = (y * this.width + x) * 4, d = this.data;
    if (a === 255 || !d[k + 3]) { d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = Math.max(a, d[k + 3]); } else {
      const t = a / 255;
      d[k] += (r - d[k]) * t; d[k + 1] += (g - d[k + 1]) * t; d[k + 2] += (b - d[k + 2]) * t;
    }
    return this;
  }
  alpha(x, y) { return x < 0 || y < 0 || x >= this.width || y >= this.height ? 0 : this.data[(y * this.width + x) * 4 + 3]; }
  erase(x, y) { if (this.alpha(x, y)) this.data[(y * this.width + x) * 4 + 3] = 0; }
  rect(x, y, w, h, color) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.px(x + i, y + j, color); return this; }
  /** Tinge só o que já está pintado (sombra projetada, musgo, brilho). */
  tint(x, y, w, h, color) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) if (this.alpha(Math.round(x + i), Math.round(y + j))) this.px(x + i, y + j, color); return this; }

  /**
   * Peça genérica: `inside(x, y)` diz a forma e `light(x, y)` a luz (0 a 1). O tom vem da rampa, com a divisa entre
   * um tom e outro irregular. `out` é o contorno por fora da peça (null = sem contorno).
   */
  shape(x0, y0, x1, y1, inside, light, ramp, { out = INK, grain = 0.07, seed = 1, only = false } = {}) {
    x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1);
    const w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return this;
    const mask = new Uint8Array(w * h), n = ramp.length;
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
      const x = x0 + i, y = y0 + j;
      if (!inside(x + 0.5, y + 0.5) || (only && !this.alpha(x, y))) continue;
      mask[j * w + i] = 1;
      const v = light(x + 0.5, y + 0.5) + (grain ? (noise(x / 2.6, y / 1.9, seed) - 0.5) * grain * 2 : 0);
      this.px(x, y, ramp[Math.max(0, Math.min(n - 1, Math.floor(v * n)))]);
    }
    if (out) for (let j = -1; j <= h; j += 1) for (let i = -1; i <= w; i += 1) {
      if (i >= 0 && j >= 0 && i < w && j < h && mask[j * w + i]) continue;
      const near = (a, b) => a >= 0 && b >= 0 && a < w && b < h && mask[b * w + a];
      if (near(i - 1, j) || near(i + 1, j) || near(i, j - 1) || near(i, j + 1)) this.px(x0 + i, y0 + j, out);
    }
    return this;
  }

  /** Esfera achatada com luz, sombra e um ponto de brilho. */
  ball(cx, cy, rx, ry, ramp, { shine = true, gain = 1, bias = 0, power = 2, ...rest } = {}) {
    this.shape(cx - rx, cy - ry, cx + rx, cy + ry,
      (x, y) => Math.abs((x - cx) / rx) ** power + Math.abs((y - cy) / ry) ** power <= 1,
      (x, y) => bias + gain * litBy(((x - cx) / rx) * 0.96, ((y - cy) / ry) * 0.96), ramp, rest);
    if (shine && rx > 3 && ry > 3) {
      const hx = Math.round(cx - rx * 0.42), hy = Math.round(cy - ry * 0.5), top = ramp[ramp.length - 1];
      this.px(hx, hy, top); this.px(hx + 1, hy, top);
      if (rx > 6) { this.px(hx, hy + 1, top); this.px(hx + 2, hy - 1, top); }
    }
    return this;
  }

  /** Bastão arredondado entre dois pontos (braço, galho, cano, perna). */
  limb(x0, y0, r0, x1, y1, r1, ramp, options = {}) {
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1e-6, r = Math.max(r0, r1);
    const at = (x, y) => clamp(((x - x0) * dx + (y - y0) * dy) / len2);
    return this.shape(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r,
      (x, y) => { const t = at(x, y); return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) <= r0 + (r1 - r0) * t; },
      (x, y) => { const t = at(x, y), rr = r0 + (r1 - r0) * t; return (options.bias || 0) + litBy((x - x0 - dx * t) / rr * 0.92, (y - y0 - dy * t) / rr * 0.92); },
      ramp, options);
  }

  /** Polígono com luz própria (`light` número ou função). */
  poly(points, ramp, light = 0.6, options = {}) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const inside = (x, y) => {
      let hit = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const [xi, yi] = points[i], [xj, yj] = points[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    };
    return this.shape(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), inside, typeof light === "function" ? light : () => light, ramp, options);
  }

  /** Placa com cantos arredondados, chanfro claro em cima/à esquerda e escuro embaixo/à direita. */
  slab(x, y, w, h, ramp, { light = 0.55, r = 2, edge = 1, fall = 0.12, ...rest } = {}) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const inside = (a, b) => {
      const dx = Math.max(x + r - a, a - (x + w - r), 0), dy = Math.max(y + r - b, b - (y + h - r), 0);
      return a > x && b > y && a < x + w && b < y + h && dx * dx + dy * dy <= r * r + 0.3;
    };
    return this.shape(x, y, x + w, y + h, inside, (a, b) => {
      let v = light - ((b - y) / h) * fall - ((a - x) / w) * fall * 0.5;
      if (edge) {
        if (b < y + edge || (a < x + edge && b < y + h - edge)) v += 0.26;
        else if (b > y + h - edge || a > x + w - edge) v -= 0.2;
      }
      return v;
    }, ramp, rest);
  }

  /** Bloco visto de cima em 3/4: tampo claro, quina iluminada e frente na sombra. `top` = altura do tampo. */
  block(x, y, w, h, ramp, { top = Math.round(h * 0.4), r = 3, topRamp = ramp, topLight = 0.72, light = 0.46, ...rest } = {}) {
    this.slab(x, y, w, h, ramp, { light, r, fall: 0.16, ...rest });
    this.slab(x, y, w, top, topRamp, { light: topLight, r, fall: 0.1, out: null, ...rest, ...(rest.out === null ? {} : { out: null }) });
    for (let i = r - 1; i < w - r + 1; i += 1) { this.px(x + i, y + top - 1, ramp[5]); this.px(x + i, y + top, ramp[1]); }
    for (let j = top + 1; j < h - 2; j += 1) this.px(x + 1, y + j, ramp[4]);
    return this;
  }

  /** Cilindro em pé: tampa oval e corpo com brilho vertical. */
  drum(cx, y, rx, h, ramp, { ry = Math.max(2, rx * 0.36), topRamp = ramp, bulge = 0, topLight = 0.72, ...rest } = {}) {
    const half = (yy) => rx + bulge * Math.sin(clamp((yy - y - ry) / Math.max(1, h - ry * 2)) * Math.PI);
    this.shape(cx - rx - bulge, y + ry, cx + rx + bulge, y + h,
      (a, b) => { const w = half(b), t = (a - cx) / w; return Math.abs(t) <= 1 && b <= y + h - ry + Math.sqrt(Math.max(0, 1 - t * t)) * ry; },
      (a, b) => { const t = (a - cx) / half(b); return (t < -0.72 ? 0.5 : t < -0.35 ? 0.82 : t < 0.1 ? 0.6 : t < 0.55 ? 0.42 : 0.24) - ((b - y) / h) * 0.1; }, ramp, rest);
    this.shape(cx - rx, y, cx + rx, y + ry * 2, (a, b) => ((a - cx) / rx) ** 2 + ((b - y - ry) / ry) ** 2 <= 1,
      (a, b) => topLight - ((a - cx) / rx) * 0.1 + (((a - cx) / rx) ** 2 + ((b - y - ry) / ry) ** 2 > 0.72 ? 0.16 : 0), topRamp, rest);
    return this;
  }

  /** Pedra lascada: facetas com luz própria, quinas claras e rachaduras. */
  rock(cx, cy, rx, ry, ramp, { seed = 1, facets = 7, out = INK, rough = 0.16 } = {}) {
    const cells = Array.from({ length: facets }, (_, i) => {
      const a = (i / facets) * Math.PI * 2 + hash(i, 1, seed) * 0.8, d = i ? 0.45 + hash(i, 2, seed) * 0.35 : 0.05;
      const nx = Math.cos(a) * d, ny = Math.sin(a) * d;
      return { x: cx + nx * rx, y: cy + ny * ry - ry * 0.08, v: litBy(nx * 1.05, ny * 1.05) + (hash(i, 3, seed) - 0.5) * 0.14 };
    });
    const edge = (x, y) => {
      const a = Math.atan2((y - cy) / ry, (x - cx) / rx);
      return 1 - rough * noise(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + 5, seed) * 1.6;
    };
    const near = (x, y) => {
      let a = Infinity, b = Infinity, cell = cells[0];
      for (const c of cells) { const d = Math.hypot((x - c.x) / rx, (y - c.y) / ry); if (d < a) { b = a; a = d; cell = c; } else if (d < b) b = d; }
      return { cell, gap: (b - a) * Math.min(rx, ry) };
    };
    this.shape(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry) <= edge(x, y),
      (x, y) => { const { cell, gap } = near(x, y); return cell.v + (gap < 0.9 ? (cell.v > 0.55 ? 0.2 : -0.12) : 0) - Math.max(0, (y - cy) / ry - 0.55) * 0.35; }, ramp, { out, grain: 0.05, seed });
    return this;
  }

  /** Copa de folhas: tufos em camadas, cada um com a sua luz, e folhinhas soltas na borda. */
  foliage(cx, cy, rx, ry, ramp, { seed = 1, clump = Math.max(4, Math.min(rx, ry) * 0.42), out = INK, density = 1 } = {}) {
    const list = [];
    const count = Math.round(((rx * ry) / (clump * clump)) * 3.4 * density) + 5;
    for (let i = 0; i < count; i += 1) {
      const a = i * 2.39996 + hash(i, 5, seed) * 0.7, d = Math.sqrt((i + 0.4) / count);
      const reach = 1 - (clump * 0.72) / Math.max(clump, Math.min(rx, ry));
      list.push({ x: cx + Math.cos(a) * rx * reach * d, y: cy + Math.sin(a) * ry * reach * d, r: clump * (0.78 + hash(i, 6, seed) * 0.44) });
    }
    list.sort((a, b) => a.y - b.y);
    const mask = new Sculpt(this.width, this.height);
    list.forEach((c, i) => {
      const inside = (x, y) => {
        const dx = (x - c.x) / c.r, dy = (y - c.y) / (c.r * 0.86), a = Math.atan2(dy, dx);
        return dx * dx + dy * dy <= (0.8 + 0.34 * noise(a * 2.4 + 9, i * 3.1, seed)) ** 2;
      };
      mask.shape(c.x - c.r * 1.2, c.y - c.r * 1.2, c.x + c.r * 1.2, c.y + c.r * 1.2, inside, (x, y) => {
        const own = litBy(((x - c.x) / c.r) * 0.9, ((y - c.y) / c.r) * 0.95);
        const whole = litBy(clamp((x - cx) / rx, -1, 1) * 0.8, clamp((y - cy) / ry, -1, 1) * 0.85);
        return own * 0.5 + whole * 0.52 - 0.04;
      }, ramp, { out: null, grain: 0.13, seed: seed + i });
      // Sombra do tufo sobre o de trás e folhinhas claras viradas para a luz.
      for (let k = 0; k < 5; k += 1) {
        const a = Math.PI * (0.15 + 0.7 * (k / 4)) + (hash(i, k, seed) - 0.5) * 0.3;
        const x = Math.round(c.x + Math.cos(a) * c.r * 0.86), y = Math.round(c.y + Math.sin(a) * c.r * 0.76);
        if (mask.alpha(x, y)) { mask.px(x, y, ramp[1]); if (k % 2) mask.px(x + 1, y, ramp[0]); }
      }
      if (c.y < cy + ry * 0.35) for (let k = 0; k < 3; k += 1) {
        const x = Math.round(c.x - c.r * (0.1 + hash(k, i, seed) * 0.5)), y = Math.round(c.y - c.r * (0.2 + hash(i, k + 7, seed) * 0.45));
        if (mask.alpha(x, y)) { mask.px(x, y, ramp[c.x < cx + rx * 0.3 ? 5 : 4]); mask.px(x + 1, y, ramp[4]); }
      }
    });
    if (out) mask.outline(out);
    return this.put(mask, 0, 0);
  }

  /** Contorno em volta de tudo o que já foi pintado. */
  outline(color = INK) {
    const add = [];
    for (let y = 0; y < this.height; y += 1) for (let x = 0; x < this.width; x += 1) {
      if (this.alpha(x, y)) continue;
      if (this.alpha(x - 1, y) || this.alpha(x + 1, y) || this.alpha(x, y - 1) || this.alpha(x, y + 1)) add.push([x, y]);
    }
    for (const [x, y] of add) this.px(x, y, color);
    return this;
  }

  /** Linha de pixels (rachadura, cabo, costura). */
  line(x0, y0, x1, y1, color) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i += 1) this.px(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, color);
    return this;
  }
  path(points, color) { for (let i = 1; i < points.length; i += 1) this.line(...points[i - 1], ...points[i], color); return this; }

  /** Desenho em texto: cada letra é uma cor. */
  text(rows, x, y, colors) { rows.forEach((row, j) => [...row].forEach((cell, i) => { if (colors[cell]) this.px(x + i, y + j, colors[cell]); })); return this; }

  /** Cola outra escultura (espelhada, se pedir). */
  put(other, x, y, { flip = false } = {}) {
    const d = other.data;
    for (let j = 0; j < other.height; j += 1) for (let i = 0; i < other.width; i += 1) {
      const k = (j * other.width + (flip ? other.width - 1 - i : i)) * 4;
      if (!d[k + 3]) continue;
      const tx = x + i, ty = y + j;
      if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) continue;
      const t = (ty * this.width + tx) * 4, o = this.data, a = d[k + 3] / 255;
      if (a === 1 || !o[t + 3]) { o[t] = d[k]; o[t + 1] = d[k + 1]; o[t + 2] = d[k + 2]; o[t + 3] = d[k + 3]; } else for (let c = 0; c < 3; c += 1) o[t + c] += (d[k + c] - o[t + c]) * a;
    }
    return this;
  }

  /** Imagem pronta para o jogo (null fora do navegador). */
  canvas() {
    if (this.ready || typeof document === "undefined") return this.ready;
    const canvas = document.createElement("canvas");
    canvas.width = this.width; canvas.height = this.height;
    const context = canvas.getContext("2d");
    context.putImageData(new ImageData(this.data, this.width, this.height), 0, 0);
    this.ready = canvas;
    return canvas;
  }
  /** Copia para a tela do jogo. Sem navegador (testes), pinta faixa por faixa. */
  draw(context, x, y, { flip = false } = {}) {
    x = Math.round(x); y = Math.round(y);
    const canvas = this.canvas();
    if (canvas) {
      if (!flip) { context.drawImage(canvas, x, y); return; }
      context.save(); context.translate(x + this.width, y); context.scale(-1, 1); context.drawImage(canvas, 0, 0); context.restore();
      return;
    }
    for (let j = 0; j < this.height; j += 1) for (let i = 0; i < this.width;) {
      const k = (j * this.width + i) * 4, d = this.data;
      let run = 1;
      while (i + run < this.width && d[k] === d[k + run * 4] && d[k + 1] === d[k + run * 4 + 1] && d[k + 2] === d[k + run * 4 + 2] && d[k + 3] === d[k + run * 4 + 3]) run += 1;
      if (d[k + 3]) { context.fillStyle = `rgba(${d[k]},${d[k + 1]},${d[k + 2]},${d[k + 3] / 255})`; context.fillRect(x + (flip ? this.width - i - run : i), y + j, run, 1); }
      i += run;
    }
  }
}

const cache = new Map();
/** Escultura guardada pelo nome: `make` só roda na primeira vez. */
export function sculpt(key, width, height, make) {
  if (!cache.has(key)) {
    const piece = new Sculpt(width, height);
    make(piece);
    cache.set(key, piece);
  }
  return cache.get(key);
}

/** A mesma escultura toda de uma cor (clarão de dano). */
export function solid(piece, color = "#ffffff") {
  piece.solids ??= new Map();
  if (!piece.solids.has(color)) {
    const copy = new Sculpt(piece.width, piece.height), [r, g, b] = rgb(color);
    for (let k = 0; k < piece.data.length; k += 4) if (piece.data[k + 3]) { copy.data[k] = r; copy.data[k + 1] = g; copy.data[k + 2] = b; copy.data[k + 3] = piece.data[k + 3]; }
    piece.solids.set(color, copy);
  }
  return piece.solids.get(color);
}

/** Sombra oval no chão, com a borda em degraus de pixel. */
export function castShadow(context, cx, cy, rx, ry, alpha = 0.34) {
  context.fillStyle = `rgba(20,8,38,${alpha})`;
  for (let j = -Math.ceil(ry); j < ry; j += 1) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((j + 0.5) / ry) ** 2)));
    if (half > 0) context.fillRect(Math.round(cx) - half, Math.round(cy) + j, half * 2, 1);
  }
}
