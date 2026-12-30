// Efeitos vivos que as fases compartilham: discos, tubos (tentáculos e enguias), raios, faíscas, fumaça e avisos no chão.
// As formas saem de esculturas prontas (client/sculpt.js); por quadro o jogo só copia imagens pequenas.
import { INK, R, Sculpt, clamp, hash, rgb, sculpt } from "./sculpt.js";

const T = 40;
const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const rgba = (color, alpha) => { const [r, g, b] = rgb(color); return `rgba(${r},${g},${b},${alpha})`; };

/** Disco chapado de borda limpa, com o centro em (x, y). */
export function disc(context, x, y, r, color, ry = r) {
  r = Math.max(1, Math.round(r)); ry = Math.max(1, Math.round(ry));
  sculpt(`disc:${r}:${ry}:${color}`, r * 2 + 1, ry * 2 + 1, (s) => {
    for (let j = -ry; j <= ry; j += 1) for (let i = -r; i <= r; i += 1) if ((i / (r + 0.35)) ** 2 + (j / (ry + 0.35)) ** 2 <= 1) s.px(r + i, ry + j, color);
  }).draw(context, Math.round(x) - r, Math.round(y) - ry);
}
/** Esfera com volume (bolas, bolhas, projéteis). */
export function orb(context, x, y, r, ramp, ry = r) {
  r = Math.max(2, Math.round(r)); ry = Math.max(2, Math.round(ry));
  sculpt(`orb:${r}:${ry}:${ramp[3]}`, r * 2 + 4, ry * 2 + 4, (s) => s.ball(r + 2, ry + 2, r, ry, ramp)).draw(context, Math.round(x) - r - 2, Math.round(y) - ry - 2);
}

/** Tubo liso ao longo de `points`: contorno, sombra embaixo à direita e luz em cima à esquerda, sem emendas. */
export function tube(context, points, radius, ramp, { outline = INK, flash = false } = {}) {
  const passes = flash ? [[1, 0, "#ffffff"]] : [[1, 0, ramp[1]], [0.84, 0.13, ramp[2]], [0.64, 0.26, ramp[3]], [0.34, 0.44, ramp[4]], [0.13, 0.5, ramp[5]]];
  for (const [i, p] of points.entries()) disc(context, p.x, p.y, radius(i) + 1.6, outline);
  for (const [scale, shift, color] of passes) for (const [i, p] of points.entries()) {
    const r = radius(i);
    if (r * scale < 0.8) continue;
    disc(context, p.x - r * shift * 0.8, p.y - r * shift, r * scale, color);
  }
}

/** Raio em zigue-zague de pixels: halo, corpo colorido e miolo branco. */
export function bolt(context, x1, y1, x2, y2, seed, time, color = R.cyan[3]) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1, frame = Math.floor(time * 18), parts = Math.max(3, Math.round(length / 12)), points = [[x1, y1]];
  for (let i = 1; i < parts; i += 1) {
    const p = i / parts, jitter = (hash(seed * 3 + i, frame) - 0.5) * 17;
    points.push([x1 + (x2 - x1) * p - ((y2 - y1) / length) * jitter, y1 + (y2 - y1) * p + ((x2 - x1) / length) * jitter]);
  }
  points.push([x2, y2]);
  for (const [size, paint] of [[7, rgba(color, 0.22)], [3, color], [1, "#ffffff"]]) {
    context.fillStyle = paint;
    const step = size === 7 ? 4 : 1;
    for (let i = 1; i < points.length; i += 1) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], steps = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / step));
      for (let k = 0; k < steps; k += 1) context.fillRect(Math.round(ax + ((bx - ax) * k) / steps - size / 2), Math.round(ay + ((by - ay) * k) / steps - size / 2), size, size);
    }
  }
}

const spark = (size, color) => sculpt(`spark:${size}:${color}`, size * 2 + 1, size * 2 + 1, (s) => {
  for (let i = -size; i <= size; i += 1) { s.px(size + i, size, color).px(size, size + i, color); }
  if (size > 2) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) s.px(size + a, size + b, color);
  s.px(size, size, "#ffffff").px(size - 1, size, "#ffffff").px(size + 1, size, "#ffffff").px(size, size - 1, "#ffffff").px(size, size + 1, "#ffffff");
});
/** Estrelinhas de energia girando em volta de um ponto. */
export function sparks(context, cx, cy, time, { amount = 5, radius = 16, color = null } = {}) {
  for (let i = 0; i < amount; i += 1) {
    const a = time * 5 + i * ((Math.PI * 2) / amount), r = radius + Math.sin(time * 13 + i * 2) * 5, size = 2 + (Math.floor(time * 14 + i * 3) % 3);
    spark(size, color || (i % 2 ? R.gold[3] : R.cyan[3])).draw(context, cx + Math.cos(a) * r - size, cy + Math.sin(a) * r * 0.72 - size);
  }
}
/** Estrelas de quem ficou tonto. */
export function dizzy(context, x, y, time, r = 14) {
  const star = sculpt("dizzy-star", 11, 11, (s) => { s.poly([[5.5, 0.5], [7, 4], [10.5, 4.2], [7.8, 6.6], [8.8, 10.2], [5.5, 8.2], [2.2, 10.2], [3.2, 6.6], [0.5, 4.2], [4, 4]], R.gold, (a, b) => 0.95 - b / 26); });
  for (let i = 0; i < 3; i += 1) { const a = time * 5 + i * 2.1; star.draw(context, x + Math.cos(a) * r - 5, y + Math.sin(a) * 4 - 5); }
}
/** Bola de fumaça fofa. */
export function smoke(context, x, y, size, alpha = 0.6, ramp = R.white) {
  const r = Math.max(2, Math.round(size)), old = context.globalAlpha;
  context.globalAlpha = clamp(alpha);
  sculpt(`smoke:${r}:${ramp[3]}`, r * 3 + 4, r * 3 + 4, (s) => {
    const c = r * 1.5 + 2;
    for (const [dx, dy, k] of [[-0.5, 0.2, 0.72], [0.5, 0.25, 0.66], [0, -0.25, 0.86], [0.1, 0.4, 0.6]]) s.ball(c + dx * r, c + dy * r, r * k, r * k, ramp, { out: null, shine: false, bias: 0.12 });
  }).draw(context, x - r * 1.5 - 2, y - r * 1.5 - 2);
  context.globalAlpha = old;
}
/** Luz difusa redonda. */
export function glow(context, x, y, r, color, alpha = 0.4) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, r);
  gradient?.addColorStop?.(0, rgba(color, alpha)); gradient?.addColorStop?.(0.45, rgba(color, alpha * 0.4)); gradient?.addColorStop?.(1, rgba(color, 0));
  context.fillStyle = gradient;
  context.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Ondinha na água. */
export function ripple(context, x, y, r, alpha, color = "#c4f2ff") {
  const points = Math.max(16, Math.round(r * 3)), old = context.globalAlpha;
  context.globalAlpha = clamp(alpha);
  for (let i = 0; i < points; i += 1) { const a = (i / points) * Math.PI * 2; if (Math.sin(a * 3 + r) > -0.6) px(context, color, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5, 2, 1); }
  context.globalAlpha = old;
}

/**
 * Casa que vai ser atingida: tapete de luz que cresce, listras de perigo andando e quatro cantoneiras com contorno.
 * `warn` vai de 0 a 1 e `color` são os números "r,g,b".
 */
export function warnTile(context, tile, warn, time, color = "255,204,61") {
  const left = Math.round(tile.x * T), top = Math.round(tile.y * T), blink = Math.floor(time * (6 + warn * 10)) % 2;
  context.fillStyle = `rgba(${color},${(0.16 + warn * 0.26 + (blink ? 0.1 : 0)).toFixed(2)})`;
  context.fillRect(left + 3, top + 2, 34, 36); context.fillRect(left + 2, top + 3, 36, 34);
  const push = Math.floor(time * 18) % 12;
  context.fillStyle = `rgba(${color},${(0.18 + warn * 0.2).toFixed(2)})`;
  for (let j = 4; j < 36; j += 2) for (let i = -12 + ((push + j) % 12); i < 36; i += 12) { const x0 = Math.max(4, i), x1 = Math.min(36, i + 5); if (x1 > x0) context.fillRect(left + x0, top + j, x1 - x0, 2); }
  const grow = blink ? 0 : 1, light = blink ? "#ffffff" : `rgb(${color})`;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const cx = sx > 0 ? left + 1 + grow : left + 38 - grow, cy = sy > 0 ? top + 1 + grow : top + 38 - grow;
    const bar = (w, h, paint, o) => px(context, paint, sx > 0 ? cx - o : cx - w + 1 + o, sy > 0 ? cy - o : cy - h + 1 + o, w, h);
    bar(12, 5, INK, 1); bar(5, 12, INK, 1); bar(10, 3, light, 0); bar(3, 10, light, 0);
  }
}

/** Trocas de ícone: duplica um mapa de letras suavizando as diagonais (Scale2x), para ícones com o dobro da definição. */
export function smoothRows(rows) {
  const at = (x, y) => rows[y]?.[x], out = [];
  for (let y = 0; y < rows.length; y += 1) {
    let a = "", b = "";
    for (let x = 0; x < rows[y].length; x += 1) {
      const p = at(x, y), u = at(x, y - 1), d = at(x, y + 1), l = at(x - 1, y), r = at(x + 1, y);
      a += l === u && l !== d && u !== r && u !== undefined ? u : p; a += u === r && u !== l && r !== d && r !== undefined ? r : p;
      b += d === l && d !== r && l !== u && l !== undefined ? l : p; b += r === d && r !== u && d !== l && d !== undefined ? d : p;
    }
    out.push(a, b);
  }
  return out;
}
/** Ícone de letras no traço do jogo: o dobro da definição, luz em cima e sombra embaixo de cada cor. */
export function iconPiece(key, { rows, colors }) {
  const big = smoothRows(rows), w = big[0].length, h = big.length;
  return sculpt(`icon:${key}`, w, h, (s) => {
    const isDark = (c) => { if (!c) return true; const [r, g, b] = rgb(c); return r + g + b < 150; };
    big.forEach((row, y) => [...row].forEach((cell, x) => {
      const color = colors[cell];
      if (!color) return;
      if (isDark(color)) { s.px(x, y, INK); return; }
      const up = colors[big[y - 1]?.[x]], left = colors[row[x - 1]], down = colors[big[y + 1]?.[x]], right = colors[row[x + 1]];
      const [r, g, b] = rgb(color), k = isDark(up) ? 0.28 : isDark(left) ? 0.16 : isDark(down) ? -0.26 : isDark(right) ? -0.16 : 0;
      s.px(x, y, k > 0 ? `rgb(${r + (255 - r) * k},${g + (244 - g) * k},${b + (210 - b) * k})` : `rgb(${r + (36 - r) * -k},${g + (12 - g) * -k},${b + (70 - b) * -k})`);
    }));
  });
}
export { Sculpt };

/** Estática: faíscas que pulam de lugar em volta de um ponto. */
export function crackle(context, cx, cy, time, amount, radius, colors = [R.cyan[3], R.gold[3]]) {
  const frame = Math.floor(time * 12);
  for (let i = 0; i < amount; i += 1) {
    const a = hash(i, frame >> 1) * Math.PI * 2, r = radius + hash(i + 9, frame) * 8, size = 2 + (Math.floor(hash(i + 4, frame) * 3)), color = colors[i % colors.length];
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.85;
    if (hash(i + 2, frame) > 0.45) spark(size, color).draw(context, x - size, y - size);
    else { let sx = x, sy = y; for (let s = 0; s < 4; s += 1) { const nx = sx + (hash(i + s, frame) > 0.5 ? 3 : -3), ny = sy + 3; px(context, color, Math.min(sx, nx), sy, 4, 2); px(context, "#ffffff", nx, ny - 1, 1, 2); sx = nx; sy = ny; } }
  }
}
const chunk = (ramp, v) => sculpt(`chunk:${ramp[3]}:${v}`, 13, 13, (s) => s.poly([[[2, 4], [8, 1], [11, 6], [6, 11]], [[1, 2], [10, 3], [8, 9], [3, 10]], [[4, 1], [11, 8], [5, 11], [2, 7]]][v], ramp, (x, y) => 0.95 - (x + y) / 26));
/** Pedaços voando de algo que quebrou. `p` vai de 0 a 1. */
export function burst(context, x, y, p, ramps, { seed = 0, count = 9, from = 6, spread = 28, rise = 18 } = {}) {
  if (p < 0 || p >= 1) return;
  const old = context.globalAlpha;
  context.globalAlpha = old * clamp((1 - p) * 1.8);
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + seed, r = from + p * spread * (0.6 + hash(i, seed) * 0.7), lift = Math.sin(p * Math.PI) * rise * (0.5 + hash(i, seed + 3));
    chunk(ramps[i % ramps.length], (i + Math.floor(p * 9)) % 3).draw(context, x + Math.cos(a) * r - 6, y + Math.sin(a) * r * 0.7 - lift - 6);
  }
  context.globalAlpha = old;
}
const FIRE = ["#7e1c38", "#b42e3e", "#f0582c", "#ffa030", "#ffe066", "#fffbd2"];
/** Bola de fogo que cresce e vira fumaça. */
export function boom(context, x, y, p, size = 24) {
  if (p < 0 || p >= 1) return;
  const old = context.globalAlpha;
  if (p > 0.35) smoke(context, x, y - p * 14, size * (0.4 + p * 0.5), 0.7 * (1 - p), R.slate);
  context.globalAlpha = old * clamp((1 - p) * 2);
  for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + size, r = size * 0.5 * p + 3; orb(context, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, size * (0.34 + 0.16 * Math.sin(i * 2)) * (1.15 - p * 0.5), FIRE); }
  if (p < 0.6) disc(context, x, y, size * 0.42 * (1 - p), "#ffffff");
  context.globalAlpha = old;
}
/** Anel de estrelas de um golpe certeiro. */
export function impact(context, x, y, p, reach = 80) {
  if (p < 0 || p >= 1) return;
  for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2, r = 20 + p * reach, size = Math.max(1, Math.round(6 - p * 4)); spark(size, i % 2 ? R.gold[3] : R.cyan[4]).draw(context, x + Math.cos(a) * r - size, y + Math.sin(a) * r * 0.7 - size); }
}
/** Sombra que cresce onde alguma coisa vai cair. */
export const fallShadow = (context, x, y, p) => disc(context, x, y, 4 + p * 13, "rgba(10,6,34,.55)", 2 + p * 7);
/** Seta larga no traço do jogo, apontando para `dir`. */
export function arrow(context, x, y, dir, ramp) {
  const v = dir.x ? "h" : "v";
  sculpt(`arrow:${v}:${dir.x || dir.y}:${ramp[3]}`, 26, 26, (s) => {
    const sign = dir.x || dir.y, pts = [[13, 23], [2, 12], [8, 12], [8, 2], [18, 2], [18, 12], [24, 12]].map(([a, b]) => [a, sign > 0 ? b : 25 - b]);
    s.poly(v === "v" ? pts : pts.map(([a, b]) => [b, a]), ramp, (a, b) => 0.95 - (a + b) / 70);
  }).draw(context, x - 13, y - 13);
}
