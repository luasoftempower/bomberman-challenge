// Pisos e objetos esculpidos que as fases compartilham (client/sculpt.js), em casas de 40 px.
// Um objeto pode ser mais alto que a casa dele: a parte que sobra para cima vai também para a camada da frente
// (`front`), desenhada por cima dos personagens. É isso que faz quem está atrás de uma caixa ficar escondido por ela.
import { VOID } from "../shared/constants.js";
import { INK, R, Sculpt, clamp, fbm, hash, noise, rgb, sculpt } from "./sculpt.js";

const T = 40;
export const PIECE_W = 48, PIECE_H = 72;

/** Contextos da camada da frente, ligados à camada fixa que está sendo pintada. */
const fronts = new WeakMap();
export function pairLayers(context, front) { if (front) fronts.set(context, front); }

/** Tinge o cenário e, junto, as pontas da camada da frente (luz da noite, pôr do sol). */
export function tintLayers(context, width, height, color) {
  context.fillStyle = color; context.fillRect(0, 0, width, height);
  const front = fronts.get(context);
  if (!front) return;
  front.save(); front.globalCompositeOperation = "source-atop"; front.fillStyle = color; front.fillRect(0, 0, width, height); front.restore();
}

/** Peça de uma casa: 48×72, com o centro em x = 24 e o chão da casa terminando em y = 68. */
export const piece = (key, make) => sculpt(`piece:${key}`, PIECE_W, PIECE_H, make);
/** Põe a peça na casa; o que passa do topo da casa entra na frente dos personagens. */
export function place(context, image, left, top, { over = true, width = image.width, base = 4 } = {}) {
  const x = Math.round(left + T / 2 - width / 2), y = Math.round(top + T + base - image.height);
  image.draw(context, x, y);
  const front = over && fronts.get(context), canvas = front && image.canvas(), rise = top - y;
  if (front && canvas && rise > 0) front.drawImage(canvas, 0, 0, image.width, rise, x, y, image.width, rise);
  return { x, y };
}

// ------------------------------------------------------------------ acabamento das camadas

/**
 * Acabamento "à mão" de uma camada já pintada: arredonda as quinas dos contornos, acende a borda de cima/esquerda e
 * escurece a de baixo/direita de cada cor chapada e quebra as áreas lisas em manchas suaves. Não borra nada.
 */
export function polish(canvas, { seed = 7, grain = 1, corners = true } = {}) {
  const context = canvas.getContext("2d");
  if (!context?.getImageData || typeof ImageData === "undefined") return canvas;
  const { width: w, height: h } = canvas, image = context.getImageData(0, 0, w, h), src = image.data, out = new Uint8ClampedArray(src);
  const at = (x, y) => (y * w + x) * 4;
  const dark = (k) => src[k + 3] > 200 && src[k] + src[k + 1] + src[k + 2] < 110;
  const same = (a, b) => src[a] === src[b] && src[a + 1] === src[b + 1] && src[a + 2] === src[b + 2] && src[a + 3] === src[b + 3];
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) {
    const k = at(x, y);
    if (src[k + 3] < 200) continue;
    const u = k - w * 4, d = k + w * 4, l = k - 4, r = k + 4;
    if (dark(k)) {
      if (!corners) continue;
      // Quina de um contorno: some, e a peça deixa de ser um retângulo perfeito.
      for (const [a, b, c, e] of [[u, l, d, r], [u, r, d, l], [d, l, u, r], [d, r, u, l]]) {
        if (!dark(a) && !dark(b) && same(a, b) && dark(c) && dark(e)) { for (let i = 0; i < 4; i += 1) out[k + i] = src[a + i]; break; }
      }
      continue;
    }
    const max = Math.max(src[k], src[k + 1], src[k + 2]);
    if (max > 246) continue;
    let gain = 0;
    if (dark(u)) gain += 0.13; if (dark(l)) gain += 0.07; if (dark(d)) gain -= 0.14; if (dark(r)) gain -= 0.08;
    if (!gain && same(k, u) && same(k, d) && same(k, l) && same(k, r)) {
      const n = noise(x / 6.5, y / 4.2, seed) * 0.65 + noise(x / 2.4, y / 1.8, seed + 3) * 0.35;
      gain = (n > 0.66 ? 0.055 : n < 0.34 ? -0.06 : 0) * grain;
    }
    if (!gain) continue;
    // Luz puxa para o amarelo, sombra para o roxo.
    if (gain > 0) { out[k] = src[k] + (255 - src[k]) * gain; out[k + 1] = src[k + 1] + (240 - src[k + 1]) * gain; out[k + 2] = src[k + 2] + (200 - src[k + 2]) * gain; }
    else { const t = -gain; out[k] = src[k] + (26 - src[k]) * t; out[k + 1] = src[k + 1] + (8 - src[k + 1]) * t; out[k + 2] = src[k + 2] + (52 - src[k + 2]) * t; }
  }
  image.data.set(out);
  context.putImageData(image, 0, 0);
  return canvas;
}

// ------------------------------------------------------------------ pisos

const pick = (ramp, v) => ramp[Math.max(0, Math.min(5, Math.floor(clamp(v, 0, 0.999) * 6)))];
/** Piso pintado pixel a pixel: `paint(x, y)` devolve a cor (ou null). Com `key`, o piso pronto é reaproveitado. */
export function floor(context, width, height, paint, key = null) {
  const make = (s) => {
    const d = s.data;
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
      const color = paint(x, y);
      if (!color) continue;
      const [r, g, b, a] = rgb(color), k = (y * width + x) * 4;
      d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = a;
    }
  };
  let s;
  if (key) s = sculpt(`floor:${key}:${width}x${height}`, width, height, make); else { s = new Sculpt(width, height); make(s); }
  s.draw(context, 0, 0);
  return s;
}
/** Desenha uma peça larga (borda, muro) e manda o que fica acima de `line` para a frente dos personagens. */
export function layer(context, image, x, y, line = y) {
  image.draw(context, x, y);
  const front = fronts.get(context), canvas = front && image.canvas(), rise = Math.round(line - y);
  if (front && canvas && rise > 0) front.drawImage(canvas, 0, 0, image.width, rise, x, y, image.width, rise);
}

/** Tábuas largas com veio, nós, emendas e pregos. `rows` = altura de cada tábua. */
export const plankFloor = (ramp, { board = 13, seed = 1, light = 0.52, wear = 0 } = {}) => (x, y) => {
  const row = Math.floor(y / board), v = y % board, shift = hash(row, 1, seed) * 120, length = 74 + hash(row, 2, seed) * 46;
  const col = Math.floor((x + shift) / length), u = (x + shift) % length, id = hash(row, col, seed + 5);
  if (v === board - 1) return ramp[0];
  if (u < 1) return ramp[0];
  let l = light + (id - 0.5) * 0.2 + (v === 0 ? 0.17 : v === board - 2 ? -0.13 : 0) + (u < 2 ? 0.1 : u > length - 2 ? -0.1 : 0);
  // Veio comprido, que desvia de um nó da madeira.
  const kx = length * (0.25 + id * 0.5), ky = board * 0.5, near = Math.hypot((u - kx) / 7, (v - ky) / 3.4);
  const grain = Math.sin((v + noise(u / 16, row * 3.1, seed) * 5 + (near < 2.2 ? (2.2 - near) * 2.4 : 0)) * 1.9);
  if (grain > 0.72) l -= 0.15; else if (grain < -0.9) l += 0.08;
  if (id > 0.72 && near < 0.75) l -= 0.26;
  if ((u > 3 && u < 6 || u > length - 6 && u < length - 3) && (Math.abs(v - 3) < 1 || Math.abs(v - board + 4) < 1)) return v % 2 ? ramp[0] : ramp[5];
  if (wear && fbm(x / 26, y / 18, seed + 40) > 0.68) l -= wear;
  return pick(ramp, l);
};

/** Chapas de metal com bordas chanfradas, rebites e textura antiderrapante. */
export const plateFloor = (ramp, { size = T, seed = 1, light = 0.44, tread = true, vary = 0.1, rust = null } = {}) => (x, y) => {
  const cx = Math.floor(x / size), cy = Math.floor(y / size), u = x % size, v = y % size, id = hash(cx, cy, seed);
  if (u === size - 1 || v === size - 1) return ramp[0];
  const corner = Math.min(u, size - 2 - u) + Math.min(v, size - 2 - v);
  if (corner < 2) return ramp[0];
  let l = light + (id - 0.5) * vary * 2 + (noise(x / 9, y / 6, seed) - 0.5) * 0.12;
  if (v === 0 || (corner === 2 && v < 4)) l += 0.26; else if (u === 0) l += 0.16; else if (v === size - 2) l -= 0.18; else if (u === size - 2) l -= 0.12;
  const bu = Math.min(u, size - 2 - u), bv = Math.min(v, size - 2 - v);
  if (bu >= 3 && bu <= 5 && bv >= 3 && bv <= 5) return bu === 4 && bv === 4 ? ramp[4] : (u % 2 && v < size / 2 ? ramp[1] : ramp[Math.max(0, Math.floor(l * 6) - 1)]);
  if (tread && bu > 7 && bv > 7) {
    const tu = Math.floor((u - 8) / 6), tv = Math.floor((v - 8) / 6), a = (u - 8) % 6, b = (v - 8) % 6, flip = (tu + tv) % 2;
    const on = flip ? a === b && a < 4 : a === 3 - b && a < 4 && b < 4;
    if (on) return pick(ramp, l + 0.2);
    if (flip ? a === b - 1 && b < 5 : a === 4 - b && b > 0 && b < 5) return pick(ramp, l - 0.16);
  }
  if (rust && fbm(x / 22, y / 16, seed + 30) > 0.72) return pick(rust, l + 0.05);
  return pick(ramp, l);
};

/** Pedras de calçamento irregulares, com cantos gastos, rejunte e matinho. */
export const cobbleFloor = (ramp, { grout, weed = null, size = 20, seed = 1, light = 0.68, vary = 0.16 } = {}) => (x, y) => {
  const row = Math.floor(y / size), off = (row % 2) * size * 0.55 + hash(row, 3, seed) * 8, width = size * 1.35;
  const col = Math.floor((x + off) / width), u = (x + off) - col * width, v = y - row * size, id = hash(col, row, seed);
  const wob = noise(x / 5, y / 5, seed + 2) * 1.8, bu = Math.min(u, width - u) - wob * 0.6, bv = Math.min(v, size - v) - wob * 0.6;
  const inset = Math.min(bu, bv), round = bu < 5 && bv < 5 ? 5 - Math.hypot(5 - bu, 5 - bv) : inset;
  if (round < 1.1) return weed && noise(x / 7, y / 7, seed + 11) > 0.62 ? weed[2 + (hash(x, y, seed) > 0.6 ? 1 : 0)] : pick(grout || ramp, grout ? 0.3 + noise(x / 4, y / 4, seed) * 0.3 : 0.12);
  let l = light + (id - 0.5) * vary * 2 + (noise(x / 5, y / 3.4, seed + 5) - 0.5) * 0.16;
  if (round < 2.4) l += v < size / 2 && u < width * 0.8 ? 0.2 : v > size / 2 ? -0.2 : 0;
  if (id > 0.8) { const crack = Math.abs(u - width * 0.5 - (noise(v / 3, col, seed) - 0.5) * 9 - (v - size / 2) * 0.4); if (crack < 0.7 && v > 4 && v < size - 5) l -= 0.3; }
  return pick(ramp, l);
};

/** Gramado com touceiras, tons em mancha e flores. */
export const grassFloor = (ramp = R.grass, { seed = 1, flowers = 0.5, light = 0.56 } = {}) => {
  const colors = [["#ffffff", "#ffd35a"], ["#ff9cc0", "#fff4b4"], ["#ffe676", "#dd7030"], ["#bd8af0", "#fff4b4"]];
  return (x, y) => {
    const patch = fbm(x / 58, y / 42, seed);
    let l = light + (patch > 0.6 ? 0.1 : patch < 0.4 ? -0.13 : 0) + (noise(x / 3.4, y / 2.4, seed + 1) - 0.5) * 0.06;
    // Touceiras: três lâminas em leque, claras na ponta.
    const gx = Math.floor(x / 11), gy = Math.floor(y / 9), id = hash(gx, gy, seed + 2), ox = 2 + Math.floor(hash(gx, gy, seed + 3) * 5), oy = 2 + Math.floor(hash(gx, gy, seed + 4) * 3);
    const u = x - gx * 11 - ox, v = y - gy * 9 - oy;
    if (id > 0.44 && v >= 0 && v < 4) {
      const blade = v === 3 ? u === 1 || u === 2 : v === 2 ? u === 0 || u === 1 || u === 3 : v === 1 ? u === 0 || u === 2 || u === 4 : u === 2 || u === 4 || u === -1;
      if (blade) l += v < 2 ? 0.17 : -0.2;
    }
    const fx = Math.floor(x / 37), fy = Math.floor(y / 31), f = hash(fx, fy, seed + 6);
    if (f > 1 - flowers * 0.3) {
      const a = x - fx * 37 - 4 - Math.floor(hash(fx, fy, seed + 7) * 26), b = y - fy * 31 - 4 - Math.floor(hash(fx, fy, seed + 8) * 20), c = colors[Math.floor(hash(fx, fy, seed + 9) * 4)];
      if (a === 0 && b === 0) return c[1];
      if (Math.abs(a) + Math.abs(b) === 1) return c[0];
      if (a === 0 && (b === 2 || b === 3)) return ramp[1];
      if (a === 1 && b === 2) return ramp[4];
    }
    return pick(ramp, l);
  };
};

/** Terra batida ou areia, com ondulações, pedrinhas e pegadas do vento. */
export const dirtFloor = (ramp, { seed = 1, light = 0.6, pebbles = 0.5, ripple = 0 } = {}) => (x, y) => {
  let l = light + (fbm(x / 46, y / 34, seed) - 0.5) * 0.34 + (noise(x / 2.8, y / 2.1, seed + 1) - 0.5) * 0.1;
  if (ripple) { const wave = Math.sin(y * 0.42 + noise(x / 22, y / 30, seed + 4) * 9); if (wave > 0.86) l += ripple; else if (wave < -0.9) l -= ripple; }
  const gx = Math.floor(x / 23), gy = Math.floor(y / 19), id = hash(gx, gy, seed + 2);
  if (id > 1 - pebbles * 0.5) {
    const u = x - gx * 23 - 5 - Math.floor(hash(gx, gy, seed + 3) * 12), v = y - gy * 19 - 4 - Math.floor(hash(gx, gy, seed + 5) * 10), r = id > 0.93 ? 3 : 2;
    if (Math.abs(u) < r && Math.abs(v) < r - 0.5 && Math.abs(u) + Math.abs(v) < r + 1) return v < 0 ? ramp[5] : v === 0 ? ramp[4] : ramp[1];
    if (Math.abs(u) <= r && v === r) return ramp[0];
  }
  return pick(ramp, l);
};

/** Água em movimento, um quadro por vez: reflexos ondulados em três tons. */
export function waterFrame(width, height, frame, { ramp = R.water, seed = 1, light = 0.4, scale = 1, foam = 0.86 } = {}) {
  return sculpt(`water:${ramp[2]}:${width}:${height}:${frame}:${seed}:${light}`, width, height, (s) => {
    const a = (frame / 8) * Math.PI * 2;
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
      const wx = x / scale, wy = y / scale;
      const n = noise(wx / 13 + Math.cos(a) * 0.32, wy / 4.6 + Math.sin(a) * 0.32, seed) * 0.6 + noise(wx / 6 - Math.sin(a) * 0.3, wy / 2.8 + Math.cos(a) * 0.3, seed + 3) * 0.4;
      const l = light + (n > 0.66 ? 0.17 : n < 0.34 ? -0.15 : 0) + (n > foam - 0.1 ? 0.2 : 0);
      s.px(x, y, n > foam ? ramp[5] : pick(ramp, l));
    }
  });
}

/** Água das casas vazias da grade, com o desenho contínuo de uma casa para a outra. */
export function drawWater(context, grid, columns, rows, time, options = {}) {
  let x0 = columns, y0 = rows, x1 = -1, y1 = -1;
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) if (grid[y * columns + x] === VOID) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (x1 < 0) return;
  const image = waterFrame((x1 - x0 + 1) * T, (y1 - y0 + 1) * T, Math.floor(time * 7) % 8, options), canvas = image.canvas();
  for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
    if (grid[y * columns + x] !== VOID) continue;
    if (canvas) context.drawImage(canvas, (x - x0) * T, (y - y0) * T, T, T, x * T, y * T, T, T);
    else { context.fillStyle = (options.ramp || R.water)[2]; context.fillRect(x * T, y * T, T, T); }
  }
}

// ------------------------------------------------------------------ caixas, tambores e colunas

/** Caixote de madeira com moldura, tábuas, travessa e cantoneiras de metal. */
export const woodCrate = (variant = 0, ramp = R.wood, mark = null) => piece(`wood-crate:${variant}:${ramp[3]}:${mark}`, (s) => {
  const x = 5, y = 28, w = 38, h = 40;
  s.block(x, y, w, h, ramp, { top: 14, r: 3, light: 0.4, topLight: 0.62 });
  // Tábuas do tampo e da frente.
  for (let i = 1; i < 4; i += 1) { const bx = x + 2 + i * 9; s.line(bx, y + 3, bx, y + 11, ramp[1]).line(bx + 1, y + 3, bx + 1, y + 11, ramp[4]); s.line(bx, y + 18, bx, y + h - 5, ramp[0]).line(bx + 1, y + 18, bx + 1, y + h - 5, ramp[3]); }
  for (let i = 0; i < 9; i += 1) { const gx = x + 4 + Math.floor(hash(i, variant, 3) * 30), gy = y + 18 + Math.floor(hash(i, variant, 4) * 16); s.line(gx, gy, gx, gy + 3, ramp[1]); }
  // Moldura da frente, com luz na quina.
  s.slab(x, y + 14, w, 6, ramp, { light: 0.66, r: 1 }).slab(x, y + h - 7, w, 7, ramp, { light: 0.5, r: 2 });
  s.slab(x, y + 14, 6, 26, ramp, { light: 0.62, r: 1 }).slab(x + w - 6, y + 14, 6, 26, ramp, { light: 0.4, r: 1 });
  if (variant % 3 === 0) { s.limb(x + 8, y + 32, 2, x + 30, y + 21, 2, ramp, { bias: 0.1 }); }
  else if (variant % 3 === 1) { s.limb(x + 8, y + 32, 1.8, x + 30, y + 21, 1.8, ramp, { bias: 0.1 }); s.limb(x + 8, y + 21, 1.8, x + 30, y + 32, 1.8, ramp, { bias: 0.04 }); }
  for (const cx of [x, x + w - 8]) for (const cy of [y, y + h - 9]) { s.slab(cx, cy, 8, 9, R.copper, { light: cx === x ? 0.74 : 0.5, r: 2 }); s.px(cx + 3, cy + 3, R.copper[5]).px(cx + 4, cy + 4, R.copper[1]); }
  if (mark) { s.slab(x + 11, y + 19, 16, 13, R.cream, { light: 0.72, r: 2 }); emblem(s, mark, x + 19, y + 25); }
});

/** Marcas pintadas nos objetos. */
export function emblem(s, kind, cx, cy, color = null) {
  const art = {
    bolt: ["...##", "..##.", ".##..", "#####", "..##.", ".##..", "##..."],
    krant: ["##..##", "##.##.", "####..", "####..", "##.##.", "##..##"],
    fish: [".###.#", "######", "######", ".###.#"],
    skull: [".####.", "######", "#.##.#", "######", ".#..#.", ".#..#."],
  }[kind];
  const paint = color || { bolt: "#2a86c8", krant: "#b42e3e", fish: "#2656b0", skull: "#2a2442" }[kind];
  art.forEach((row, j) => [...row].forEach((cell, i) => { if (cell === "#") s.px(Math.round(cx - row.length / 2) + i, Math.round(cy - art.length / 2) + j, paint); }));
}

/** Caixa de metal com cantoneiras redondas (a parente do bloco de aço da arena). */
export const steelCrate = (key, ramp = R.steel, { lightRamp = R.cyan, trim = ramp, vent = false, mark = null } = {}) => piece(`steel-crate:${key}`, (s) => {
  const x = 4, y = 26, w = 40, h = 42;
  s.block(x, y, w, h, ramp, { top: 16, r: 4, light: 0.36, topLight: 0.52 });
  s.slab(x + 7, y + 3, w - 14, 10, ramp, { light: 0.46, r: 3, out: ramp[0] });
  s.slab(x + 7, y + 20, w - 14, 16, ramp, { light: 0.3, r: 3, out: ramp[0] });
  if (vent) for (let i = 0; i < 4; i += 1) { s.rect(x + 11, y + 23 + i * 3, w - 22, 1, ramp[0]).rect(x + 11, y + 24 + i * 3, w - 22, 1, ramp[3]); }
  else if (mark) emblem(s, mark, x + 20, y + 28, lightRamp[4]);
  else if (lightRamp) { s.slab(x + 11, y + 26, w - 22, 4, lightRamp, { light: 0.62, r: 1 }); s.px(x + 13, y + 27, "#fff").px(x + 14, y + 27, "#fff"); }
  for (const [cx, cy, ch] of [[x - 1, y - 1, 8], [x + w - 8, y - 1, 8], [x - 1, y + 11, 12], [x + w - 8, y + 11, 12], [x - 1, y + h - 9, 10], [x + w - 8, y + h - 9, 10]]) {
    s.slab(cx, cy, 9, ch, trim, { light: cx < 20 ? 0.74 : 0.56, r: 3 }); s.px(cx + 3, cy + 3, trim[5]).px(cx + 2, cy + 3, trim[5]).px(cx + 3, cy + 2, trim[5]);
  }
});

/** Contêiner corrugado de uma casa, com tampo de outra cor. */
export const miniContainer = (ramp, topRamp = ramp, mark = "bolt") => piece(`container:${ramp[3]}:${topRamp[3]}:${mark}`, (s) => {
  const x = 3, y = 22, w = 42, h = 46;
  s.block(x, y, w, h, ramp, { top: 18, r: 3, topRamp, light: 0.44, topLight: 0.6 });
  for (let i = 0; i < 6; i += 1) { const bx = x + 5 + i * 6; s.rect(bx, y + 3, 2, 12, topRamp[4]).rect(bx + 2, y + 3, 1, 12, topRamp[1]); s.rect(bx, y + 22, 2, h - 28, ramp[4]).rect(bx + 2, y + 22, 2, h - 28, ramp[1]); }
  s.slab(x, y + 16, w, 5, ramp, { light: 0.7, r: 1 }).slab(x, y + h - 6, w, 6, ramp, { light: 0.36, r: 2 });
  for (const cx of [x - 1, x + w - 6]) for (const cy of [y - 1, y + 14, y + h - 7]) { s.slab(cx, cy, 7, 8, R.steel, { light: cx < 10 ? 0.76 : 0.55, r: 2 }); s.rect(cx + 2, cy + 3, 2, 2, INK); }
  if (mark) { s.slab(x + 13, y + 25, 16, 13, R.cream, { light: 0.74, r: 2 }); emblem(s, mark, x + 21, y + 31); }
});

export const barrel = (key, ramp = R.wood, { hoop = R.steel, topRamp = ramp, mark = null, content = null } = {}) => piece(`barrel:${key}`, (s) => {
  s.drum(24, 26, 15, 42, ramp, { bulge: 3, ry: 6, topRamp, topLight: 0.6 });
  for (let i = -2; i <= 2; i += 1) { const px = 24 + i * 7; for (let y = 39; y < 66; y += 1) { const bend = Math.sin(((y - 32) / 32) * Math.PI) * i * 0.7; if (s.alpha(Math.round(px + bend), y)) s.px(px + bend, y, ramp[0]); } }
  for (const [y, half] of [[38, 17], [57, 17.4]]) s.shape(6, y - 2, 42, y + 9, (a, b) => { const t = (a - 24) / half; return Math.abs(t) <= 1 && Math.abs(b - y - Math.sqrt(1 - t * t) * 5) < 2; }, (a) => 0.92 - Math.abs(a - 18) / 24, hoop);
  if (content) s.shape(12, 27, 36, 37, (a, b) => ((a - 24) / 11.5) ** 2 + ((b - 32) / 4) ** 2 <= 1, (a, b) => 0.4 + noise(a / 3, b / 2, 4) * 0.5, content);
  if (mark) { s.slab(17, 45, 14, 11, R.cream, { r: 2, light: 0.72 }); emblem(s, mark, 24, 50); }
});

/** Pedra grande, mais alta que a casa. */
export const boulder = (key, ramp, { seed = 1, moss = null, crystal = null, size = 1 } = {}) => piece(`boulder:${key}`, (s) => {
  const rx = 19 * size, ry = 19 * size, cy = 68 - ry;
  s.rock(24, cy, rx, ry, ramp, { seed, facets: 8 });
  if (moss) for (let i = 0; i < 5; i += 1) { const a = -2.5 + i * 0.42, mx = 24 + Math.cos(a) * rx * 0.74, my = cy + Math.sin(a) * ry * 0.78; s.foliage(mx, my, 5.5, 3.6, moss, { seed: seed + i, clump: 2.6, out: i % 2 ? moss[0] : null }); }
  if (crystal) for (const [dx, dy, h, lean] of [[-4, 4, 15, -3], [3, 6, 20, 2], [9, 8, 11, 4]]) crystalShard(s, 24 + dx, cy - ry * 0.3 + dy, h, lean, crystal);
});
/** Cristal de energia: face clara, face escura e ponta brilhante. */
export function crystalShard(s, x, base, h, lean, ramp, width = 4) {
  s.poly([[x - width, base], [x - width + lean * 0.7, base - h * 0.7], [x + lean, base - h], [x + lean * 0.8, base - h * 0.62], [x, base]], ramp, 0.84);
  s.poly([[x, base], [x + lean * 0.8, base - h * 0.62], [x + lean, base - h], [x + width + lean * 0.7, base - h * 0.66], [x + width, base]], ramp, 0.5, { out: null });
  s.line(x - width + 1 + lean * 0.3, base - h * 0.3, x - width + 1 + lean * 0.7, base - h * 0.66, "#ffffff");
  s.line(x + width + 1, base, x + width + 1 + lean * 0.7, base - h * 0.66, INK).line(x + width + 1 + lean * 0.7, base - h * 0.66, x + lean, base - h - 1, INK);
}

/** Coluna de pedra com base, fuste canelado e capitel. */
export const column = (key, ramp, { trim = R.gold, flutes = true } = {}) => piece(`column:${key}`, (s) => {
  s.block(6, 56, 36, 13, trim, { top: 5, r: 2 });
  s.drum(24, 16, 12, 44, ramp, { ry: 3 });
  if (flutes) for (const dx of [-7, -2, 4, 9]) { s.line(24 + dx, 24, 24 + dx, 55, ramp[1]).line(24 + dx + 1, 24, 24 + dx + 1, 55, ramp[4]); }
  s.slab(9, 13, 30, 6, trim, { r: 2, light: 0.7 });
  s.block(6, 4, 36, 12, trim, { top: 7, r: 2, topRamp: ramp });
});
