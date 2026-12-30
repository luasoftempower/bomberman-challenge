// Texturas e natureza dos mapas abertos (Ampéria e a ilha): grama, mar, calçada, asfalto, árvores e a noite neon.
// Mesmo pincel dos personagens e das fases (sculpt.js). As texturas grandes são pintadas uma vez num ladrilho que
// emenda sem costura e repetidas; por cima vão manchas, tufos e flores sorteados, para nada parecer repetido.
import { INK, R, Sculpt, clamp, hash, rgb, sculpt } from "./sculpt.js";

export function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  return { canvas, context };
}
/** Cópia de uma tela já pintada. */
export function copyCanvas(source) {
  const copy = makeCanvas(source.width, source.height);
  copy.context.drawImage(source, 0, 0);
  return copy;
}
export const rect = (c, color, x, y, w, h) => {
  if (!c || w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
export const tone = (ramp, light) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(light * ramp.length)))];

// ------------------------------------------------------------------ noite neon

// De dia a arte aparece como foi pintada. À noite tudo fica azul-violeta e mais escuro; o que é luz (LED, janela
// acesa, letreiro) fica numa camada à parte e é desenhado por cima, aceso.
const NIGHT = [0.42, 0.47, 0.74];
const NIGHT_LIFT = [8, 3, 20];
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Aplica a noite numa tela já pintada, pixel a pixel. */
export function nightGrade(canvas, { strength = 1 } = {}) {
  const context = canvas.getContext("2d");
  const image = context.getImageData(0, 0, canvas.width, canvas.height), data = image.data;
  const mul = NIGHT.map((value) => 1 - (1 - value) * strength), lift = NIGHT_LIFT.map((value) => value * strength);
  // A conta depende só do canal e do brilho máximo do pixel: uma tabela resolve o mapa inteiro depressa.
  const press = Float32Array.from({ length: 256 }, (_, max) => 1 - 0.3 * smooth(120, 250, max) * strength);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2], k = press[Math.max(r, g, b)];
    data[i] = r * mul[0] * k + lift[0]; data[i + 1] = g * mul[1] * k + lift[1]; data[i + 2] = b * mul[2] * k + lift[2];
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** Poça de luz no chão em anéis de pixel (sem degradê borrado). */
export function lightPool(c, cx, cy, rx, ry, color, alpha = 0.07, rings = 4) {
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = alpha;
  c.fillStyle = color;
  for (let i = 0; i < rings; i += 1) {
    const k = 1 - i / rings, h = Math.round(ry * k);
    for (let y = -h; y < h; y += 1) { const half = Math.round(rx * k * Math.sqrt(1 - ((y + 0.5) / h) ** 2)); c.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1); }
  }
  c.restore();
}

/** Desenha na camada de luz com brilho em volta. */
export function glow(n, color, blur, draw) {
  if (!n) return;
  n.save();
  n.shadowColor = color;
  n.shadowBlur = blur;
  draw(n);
  n.restore();
}

/** Imagem de dia e de noite de um enfeite. `paint(c, n)`: `n` recebe só o que fica aceso à noite. */
export function spriteHrefs(width, height, paint, strength = 1) {
  const main = makeCanvas(width, height), lights = makeCanvas(width, height);
  paint(main.context, lights.context);
  const dayHref = main.canvas.toDataURL();
  nightGrade(main.canvas, { strength });
  main.context.setTransform(1, 0, 0, 1, 0, 0);
  main.context.drawImage(lights.canvas, 0, 0);
  return { dayHref, nightHref: main.canvas.toDataURL() };
}

// ------------------------------------------------------------------ texturas que emendam

const ease = (t) => t * t * (3 - 2 * t);
/** Ruído que se repete a cada `size` pixels, com manchas de `cell` pixels. */
const loopCells = new Map();
function loop(x, y, cw, ch, size, seed) {
  const nx = Math.round(size / cw), ny = Math.round(size / ch), key = `${cw}:${ch}:${size}:${seed}`;
  let grid = loopCells.get(key);
  if (!grid) { grid = new Float64Array(nx * ny); for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) grid[j * nx + i] = hash(i, j, seed); loopCells.set(key, grid); }
  const fx = x / cw, fy = y / ch, xi = Math.floor(fx), yi = Math.floor(fy), u = ease(fx - xi), v = ease(fy - yi);
  const x0 = ((xi % nx) + nx) % nx, x1 = (x0 + 1) % nx, y0 = (((yi % ny) + ny) % ny) * nx, y1 = ((((yi + 1) % ny) + ny) % ny) * nx;
  const a = grid[y0 + x0], b = grid[y0 + x1], c = grid[y1 + x0], d = grid[y1 + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const textures = new Map();
/** Ladrilho de `size`×`size` pintado por `paint(x, y)`. */
export function texture(key, size, paint) {
  if (!textures.has(key)) {
    const { canvas, context } = makeCanvas(size, size), image = context.createImageData(size, size), data = image.data;
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) { const color = paint(x, y); if (!color) continue; const [r, g, b, a] = rgb(color), i = (y * size + x) * 4; data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a; }
    context.putImageData(image, 0, 0);
    textures.set(key, canvas);
  }
  return textures.get(key);
}
export function spread(c, canvas, x, y, w, h) { c.fillStyle = c.createPattern(canvas, "repeat"); c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

/** Gramado com touceiras de três lâminas; `shift` clareia ou escurece. */
export const grassTexture = (ramp = R.grass, shift = 0) => texture(`grass:${ramp[2]}:${shift}`, 384, (x, y) => {
  const patch = loop(x, y, 64, 48, 384, 3) * 0.65 + loop(x, y, 24, 16, 384, 5) * 0.35;
  let l = 0.55 + shift + (patch > 0.6 ? 0.1 : patch < 0.38 ? -0.11 : 0) + (loop(x, y, 4, 3, 384, 7) - 0.5) * 0.09;
  const gx = Math.floor(x / 12), gy = Math.floor(y / 8), id = hash(gx, gy, 9), u = x - gx * 12 - 2 - Math.floor(hash(gx, gy, 11) * 6), v = y - gy * 8 - 1 - Math.floor(hash(gx, gy, 13) * 3);
  if (id > 0.42 && v >= 0 && v < 4) {
    const blade = v === 3 ? u === 1 || u === 2 : v === 2 ? u === 0 || u === 1 || u === 3 : v === 1 ? u === 0 || u === 2 || u === 4 : u === 2 || u === 4 || u === -1;
    if (blade) l += v < 2 ? 0.17 : -0.19;
  }
  return tone(ramp, l);
});

/** Mancha de grama de outro tom, com a borda desfiada em folhinhas. */
function meadow(variant, ramp, shift) {
  const key = `meadow:${variant}:${ramp[2]}:${shift}`;
  if (!textures.has(key)) {
    const w = 96 + (variant % 3) * 26, h = 54 + (variant % 2) * 18, mask = new Sculpt(w, h);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const u = (x - w / 2) / (w / 2), v = (y - h / 2) / (h / 2), a = Math.atan2(v, u);
      const edge = 0.7 + 0.24 * Math.sin(a * 3 + variant * 2.1) * Math.cos(a * 2 - variant) + (hash(Math.floor(x / 2), Math.floor(y / 4), variant) - 0.5) * 0.22;
      if (u * u + v * v < edge * edge) mask.px(x, y, "#ffffff");
    }
    const { canvas, context } = copyCanvas(mask.canvas());
    context.globalCompositeOperation = "source-in";
    spread(context, grassTexture(ramp, shift), 0, 0, w, h);
    textures.set(key, canvas);
  }
  return textures.get(key);
}
const FLOWERS = [["#ffffff", "#ffc636"], ["#ff9cc0", "#fff4b4"], ["#ffe676", "#dd7030"], ["#bd8af0", "#fff4b4"], ["#ff8264", "#ffe676"]];
export const flower = (kind) => sculpt(`flower:${kind}`, 9, 9, (s) => {
  const [petal, heart] = FLOWERS[kind % FLOWERS.length];
  s.rect(4, 5, 1, 4, R.leaf[1]).px(5, 7, R.leaf[4]).px(3, 6, R.leaf[3]);
  for (const [x, y] of [[4, 1], [2, 3], [6, 3], [4, 5], [3, 2], [5, 2], [3, 4], [5, 4]]) s.px(x, y, petal);
  s.px(4, 3, heart);
});
const tuft = (kind) => sculpt(`tuft:${kind}`, 16, 13, (s) => {
  for (let i = 0; i < 6; i += 1) { const lean = i - 2.5; s.line(7 + lean * 0.6, 11, 7 + lean * 2.4, 3 + Math.abs(lean) + hash(i, kind) * 3, i % 2 ? R.grass[4] : R.grass[1]); }
  s.line(5, 11, 11, 11, R.grass[0]);
});
/** Um campo inteiro: textura, manchas e flores. `free(x, y)` diz onde podem ir os enfeites. */
export function paintMeadow(c, x, y, w, h, { ramp = R.grass, seed = 1, free = () => true } = {}) {
  spread(c, grassTexture(ramp), x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const area = w * h;
  for (let i = 0; i < area / 15000; i += 1) c.drawImage(meadow(i % 6, ramp, i % 5 < 2 ? 0.13 : -0.12), Math.round(x + hash(i, 1, seed) * w - 60), Math.round(y + hash(i, 2, seed) * h - 30));
  for (let i = 0; i < area / 2600; i += 1) {
    const fx = x + hash(i, 3, seed) * w, fy = y + hash(i, 4, seed) * h;
    if (!free(fx, fy)) continue;
    if (i % 3) { tuft(i % 4).draw(c, fx, fy); continue; }
    const kind = Math.floor(hash(i, 5, seed) * 5); // em buquês da mesma cor
    for (let k = 0; k < 2 + Math.floor(hash(i, 6, seed) ** 3 * 14); k += 1) flower(kind).draw(c, fx + (hash(i, k, seed + 1) - 0.5) * 34, fy + (hash(k, i, seed + 2) - 0.5) * 20);
  }
  c.restore();
}

/** Mar aberto, com reflexos ondulados. */
export const seaTexture = () => texture("sea", 384, (x, y) => {
  const n = loop(x, y, 16, 6, 384, 21) * 0.6 + loop(x, y, 8, 3, 384, 23) * 0.4, deep = loop(x, y, 48, 32, 384, 25);
  if (n > 0.86) return R.water[5];
  return tone(R.water, 0.38 + (deep - 0.5) * 0.12 + (n > 0.66 ? 0.17 : n < 0.34 ? -0.15 : 0) + (n > 0.77 ? 0.16 : 0));
});

const PAVING = ["#5c4f78", "#81759a", "#a79db4", "#c8c0c8", "#e2dcd6", "#fbf7ea"];
/** Calçada de lajotas de pedra, de larguras diferentes, com cantos gastos e matinho nas juntas. */
export const pavingTexture = (ramp = PAVING, key = "paving") => texture(key, 256, (x, y) => {
  const row = Math.floor(y / 16), cuts = [0, 26, 44, 76, 96, 128, 150, 176, 204, 222, 256], off = Math.floor(hash(row, 3) * 16) * 16, a = (x + off) % 256;
  let k = 0; while (cuts[k + 1] <= a) k += 1;
  const u = a - cuts[k], v = y % 16, w = cuts[k + 1] - cuts[k], id = hash(k, row, 5), corner = Math.min(u, w - 1 - u) + Math.min(v, 15 - v);
  if (u === w - 1 || v === 15 || corner < 1.5 + hash(k, row, 6) * 2) return loop(x, y, 32, 32, 256, 8) > 0.68 && hash(x, y) > 0.45 ? R.grass[2] : ramp[1];
  let l = 0.66 + (id - 0.5) * 0.22 + (loop(x, y, 8, 4, 256, 9) - 0.5) * 0.17 + (v === 0 || u === 0 ? 0.15 : v === 14 || u === w - 2 ? -0.16 : 0);
  if (id > 0.84 && Math.abs(u - w * 0.4 - (v - 8) * 0.7 - loop(x, y, 4, 4, 256, 12) * 4) < 0.8) l -= 0.3;
  return tone(ramp, l);
});
const TAR = ["#15132e", "#1d1c3d", "#27284e", "#32355f", "#434876", "#6a719c"];
export const asphaltTexture = () => texture("asphalt", 256, (x, y) => {
  const v = hash(x, y, 4), patch = loop(x, y, 64, 64, 256, 31), crack = Math.abs(loop(x, y, 32, 32, 256, 33) - 0.5);
  if (crack < 0.012 && patch > 0.52) return TAR[0];
  return tone(TAR, 0.5 + (patch > 0.64 ? -0.09 : patch < 0.33 ? 0.08 : 0) + (loop(x, y, 8, 8, 256, 35) - 0.5) * 0.14 + (v > 0.94 ? 0.17 : v < 0.05 ? -0.15 : 0));
});

// ------------------------------------------------------------------ plantas

const shade = (s, cx, cy, rx, ry, a = 0.36) => { for (let y = -ry; y < ry; y += 1) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5) / ry) ** 2))); for (let x = -half; x < half; x += 1) s.px(cx + x, cy + y, `rgba(20,8,48,${a})`); } };
/** Árvore frondosa: raízes, galhos e três massas de folhas. 88×104, pé em (44, 97). */
export const TREE = Object.freeze({ width: 88, height: 104, anchorX: 44, anchorY: 97 });
export const tree = (variant = 0, ramp = R.leaf, fruit = null) => sculpt(`land-tree:${variant}:${ramp[2]}:${fruit ? fruit[3] : ""}`, 88, 104, (s) => {
  shade(s, 48, 96, 28, 7);
  for (const [dx, r] of [[-9, 2.4], [8, 2.6], [1, 3]]) s.limb(44, 86, 4, 44 + dx, 97, r, R.bark);
  s.limb(44, 92, 5.6, 43 + (variant % 2) * 3, 60, 4.4, R.bark); s.limb(43, 72, 3, 28, 58, 2.4, R.bark); s.limb(46, 70, 3, 61, 57, 2.4, R.bark);
  s.line(42, 90, 41, 70, R.bark[1]).line(46, 88, 46, 76, R.bark[1]);
  const lean = [0, 5, -5, 2][variant % 4];
  s.foliage(26 + lean * 0.4, 47, 23, 19, ramp, { seed: 11 + variant * 7 }); s.foliage(63 + lean * 0.4, 45, 22, 19, ramp, { seed: 23 + variant * 5 }); s.foliage(44 + lean, 30, 29, 26, ramp, { seed: 5 + variant * 3 });
  if (fruit) for (let i = 0; i < 9; i += 1) { const x = 18 + hash(i, variant) * 52, y = 18 + hash(variant, i) * 38; if (s.alpha(x, y)) s.ball(x, y, 2.8, 2.8, fruit); }
});
/** Pinheiro de galhos caídos. 72×104, pé em (36, 97). */
export const PINE = Object.freeze({ width: 72, height: 104, anchorX: 36, anchorY: 97 });
export const pine = (variant = 0, ramp = R.pine) => sculpt(`land-pine:${variant}:${ramp[2]}`, 72, 104, (s) => {
  shade(s, 40, 96, 24, 6); s.limb(36, 78, 4.6, 36, 95, 5.4, R.bark); for (const dx of [-7, 7]) s.limb(36, 90, 3, 36 + dx, 97, 2, R.bark);
  for (let k = 0; k < 5; k += 1) {
    const y = 84 - k * 16, half = 31 - k * 5.4 + (hash(k, variant) - 0.5) * 3, top = y - 27;
    s.shape(36 - half, top, 36 + half, y + 8, (x, b) => { const t = (b - top) / (y - top), d = Math.abs(x - 36), w = half * Math.max(0, t) ** 0.8; return t > 0 && d < w && b < y + 1 + (1 - d / half) * 4 + Math.sin(x * 1.05 + k * 2 + variant) * 2.6; },
      (x, b) => { const t = (b - top) / (y - top); return 0.78 - (x - 36 + half) / (half * 2) * 0.42 - (t < 0.3 ? 0.2 : 0) + (Math.sin(x * 1.05 + k * 2 + variant) > 0.3 && t > 0.6 ? 0.1 : 0) - (t > 0.94 ? 0.2 : 0); }, ramp, { seed: k + variant, grain: 0.13 });
    for (let i = 0; i < 7; i += 1) { const x = 36 - half * 0.75 + hash(i, k, variant) * half * 1.2, b = y - 2 - hash(k, i, variant) * 9; if (s.alpha(x, b)) s.line(x, b, x - 2, b + 3, ramp[x < 40 ? 5 : 3]); }
  }
});
/** Coqueiro de tronco curvo. 116×124, pé em (38, 116). */
export const PALM = Object.freeze({ width: 116, height: 124, anchorX: 38, anchorY: 116 });
export const palm = () => sculpt("land-palm", 116, 124, (s) => {
  shade(s, 46, 115, 24, 6);
  const at = (t) => [38 + 22 * t * t, 114 - 70 * t];
  for (let i = 0; i < 12; i += 1) { const [x, y] = at(i / 12), [a, b] = at((i + 1) / 12); s.limb(x, y, 6.2 - i * 0.2, a, b, 5.4 - i * 0.2, R.bark, { out: INK }); }
  for (let i = 0; i < 13; i += 1) { const [x, y] = at(i / 13); s.line(x - 5, y + 1, x, y + 2, R.bark[0]).line(x, y + 2, x + 5, y, R.bark[0]).line(x - 4, y - 1, x, y, R.bark[5]); }
  const [tx, ty] = at(1);
  const fronds = [[-34, -14, 12], [38, -12, 12], [17, -29, 8], [-17, -29, 8], [-46, 14, 22], [46, 18, 22], [-27, 36, 19], [30, 38, 19], [2, 32, 5]];
  for (const [dx, dy, arch] of fronds) {
    const bright = dx < 8, spine = (t) => [tx + dx * t, ty + dy * t - Math.sin(t * Math.PI) * arch], leaf = new Sculpt(116, 124);
    for (let i = 0; i <= 60; i += 1) {
      const t = i / 60, [x, y] = spine(t), long = 11 * Math.sin(Math.min(1, t * 1.05 + 0.1) * Math.PI * 0.93) * (i % 6 < 4 ? 1 : 0.5);
      for (const side of [-1, 1]) for (let k = 0; k < long; k += 1) leaf.px(x - dx * 0.012 * k + side * k * 0.34, y + k * (side < 0 ? 0.86 : 0.7), R.leaf[clamp(Math.round((bright ? 4 : 3) - k / 4 - (side > 0 ? 0.6 : 0)), 0, 5)]);
    }
    for (let i = 0; i <= 60; i += 1) { const [x, y] = spine(i / 60); leaf.px(x, y, R.leaf[5]).px(x, y + 1, R.leaf[bright ? 4 : 3]); }
    leaf.outline(); s.put(leaf, 0, 0);
  }
  for (const [dx, dy] of [[-6, 6], [6, 7], [0, 11]]) s.ball(tx + dx, ty + dy, 5, 5, R.wood);
});
/** Moita florida. 48×40, pé em (24, 35). */
export const BUSH = Object.freeze({ width: 48, height: 40, anchorX: 24, anchorY: 35 });
export const bush = (variant = 0, ramp = R.leaf) => sculpt(`land-bush:${variant}:${ramp[2]}`, 48, 40, (s) => {
  shade(s, 26, 34, 20, 5); s.foliage(16, 24, 13, 10, ramp, { seed: 3 + variant }); s.foliage(33, 25, 12, 9, ramp, { seed: 9 + variant }); s.foliage(24, 17, 16, 13, ramp, { seed: 6 + variant });
  for (let i = 0; i < 6; i += 1) s.put(flower(variant + (i % 2) * 2), Math.round(6 + hash(i, variant) * 30), Math.round(6 + hash(variant, i) * 20));
});
/** Folha de vitória-régia (com ou sem flor). */
export const lily = (bloom) => sculpt(`lily:${bloom}`, 26, 18, (s) => {
  s.shape(2, 5, 24, 17, (x, y) => { const u = (x - 13) / 10.5, v = (y - 11) / 5.4; return u * u + v * v < 1 && !(u > 0.1 && Math.abs(v + 0.25) < u * 0.3); }, (x, y) => 0.74 - (x - 2) / 60 - (y - 5) / 40, R.leaf);
  if (bloom) { for (const dx of [-4, 4, 0]) s.ball(11 + dx, 6 - (dx ? 0 : 2), 2.8, 3.6, R.pink, { shine: false }); s.px(11, 5, R.gold[4]); }
});
export const reeds = (variant = 0) => sculpt(`reeds:${variant}`, 26, 36, (s) => {
  for (let i = 0; i < 7; i += 1) { const x = 5 + i * 2.6, lean = (hash(i, variant) - 0.5) * 8, top = 6 + hash(variant, i) * 11; s.line(x, 34, x + lean, top, i % 2 ? R.leaf[4] : R.leaf[1]).line(x + 1, 34, x + lean + 1, top + 3, R.leaf[2]); if (i % 3 === 0) s.limb(x + lean, top, 1.6, x + lean, top + 6, 1.6, R.wood); }
});

/** Lagoa com margem de pedras roladas, água ondulada, vitórias-régias e juncos. */
export function paintPond(c, cx, cy, rx, ry, { seed = 1, bank = R.stone } = {}) {
  const w = Math.ceil(rx * 2 + 60), h = Math.ceil(ry * 2 + 56), s = new Sculpt(w, h), mx = w / 2, my = h / 2;
  const sea = seaTexture().getContext("2d").getImageData(0, 0, 384, 384).data;
  s.shape(0, 0, w, h, (x, y) => ((x - mx) / (rx + 13)) ** 2 + ((y - my) / (ry + 11)) ** 2 < 1 + Math.sin(Math.atan2(y - my, x - mx) * 7) * 0.05, () => 0.42, R.grass, { out: null, grain: 0.2 });
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const d = Math.sqrt(((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2);
    if (d > 1.02) continue;
    const i = ((y + 90) % 384 * 384 + (x + 40) % 384) * 4, k = d > 0.9 ? 1.16 : d < 0.55 ? 0.9 : 1, top = y < my && ((y - my + 9) / ry) ** 2 + ((x - mx) / rx) ** 2 > 0.98 ? 0.6 : 1;
    s.px(x, y, `rgb(${Math.min(255, sea[i] * k * top) | 0},${Math.min(255, sea[i + 1] * k * top) | 0},${Math.min(255, sea[i + 2] * k * top) | 0})`);
  }
  const count = Math.round((rx + ry) * 0.38), stones = Array.from({ length: count }, (_, i) => { const a = (i / count) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.06; return { x: mx + Math.cos(a) * (rx + 4), y: my + Math.sin(a) * (ry + 4), r: 6 + hash(seed, i) * 3.4, i }; });
  for (const { x, y, r, i } of stones.sort((a, b) => a.y - b.y)) s.rock(x, y, r, r * 0.8, bank, { seed: i + seed, facets: 5 });
  s.draw(c, cx - mx, cy - my);
  for (let i = 0; i < 7; i += 1) { const a = i * 2.4 + seed, d = 0.36 + hash(i, seed + 3) * 0.4; lily(i % 3 === 0).draw(c, cx + Math.cos(a) * rx * d - 13, cy + Math.sin(a) * ry * d - 9); }
  for (const [a, k] of [[2.7, 0], [3.3, 1], [0.2, 2], [5.9, 3], [1.9, 1]]) reeds(k).draw(c, cx + Math.cos(a) * (rx + 2) - 13, cy + Math.sin(a) * (ry + 2) - 30);
}

/** Muro de pedra na beira d'água (um bloco de 32×30 que se repete em variações). */
export const seaWall = (variant) => sculpt(`sea-wall:${variant}`, 32, 34, (s) => {
  s.rect(0, 0, 32, 34, INK); const cut = 12 + variant * 3;
  for (const [x, y, w, h] of [[-3, 0, 38, 7], [-4, 8, cut + 4, 11], [cut, 8, 40 - cut, 11], [-4, 20, cut - 2, 9], [cut - 6, 20, 46 - cut, 9]]) s.slab(x, y, w, h, y ? R.stone : PAVING, { r: 2, light: y ? 0.52 - y / 90 : 0.78 });
  for (let x = 0; x < 32; x += 1) { const m = 25 + noiseEdge(x, variant); for (let y = m; y < 30; y += 1) s.px(x, y, R.moss[y === Math.floor(m) ? 3 : 1]); }
  s.rect(0, 30, 32, 1, R.water[5]).rect(3, 31, 12, 1, R.water[4]).rect(20, 32, 9, 1, R.water[5]);
});
const noiseEdge = (x, k) => 2 + Math.sin(x * 0.4 + k * 2) * 1.6 + Math.sin(x * 0.9) * 0.8;
export { PAVING };
