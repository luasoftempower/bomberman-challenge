// Gera public/raivolt-repaired-ship.png: o navio do capitão inteiro, em pixel art,
// no mesmo enquadramento (1920x1280, fundo transparente) da sprite do navio quebrado.
// Uso: node scripts/generate-repaired-ship.mjs
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 240, H = 160, SCALE = 8;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
const C = {
  waterEdge: hex("#1d78bf"), water: hex("#3aa9ec"), ripple: hex("#8ee6ff"), foam: hex("#e8fbff"),
  outline: hex("#08111f"), side: hex("#172c52"), sideDark: hex("#0f1f3d"), sideLight: hex("#22407a"),
  deck: hex("#2f5592"), deckDark: hex("#24467d"), seam: hex("#1c3562"), rim: hex("#5f8fd6"), rivet: hex("#7fa8e6"),
  light: hex("#3fd2ff"), lightCore: hex("#e6fbff"),
  wall: hex("#1e3a6a"), roof: hex("#3e68ab"), roofRim: hex("#79a3e6"), window: hex("#55dcff"), windowCore: hex("#d8f8ff"),
  brass: hex("#d9a441"), brassDark: hex("#8a5a1c"), brassLight: hex("#ffe08a"),
  core: hex("#ffe14d"), coreGlow: hex("#3fd2ff"),
  mast: hex("#5c6b85"), mastDark: hex("#2e3a52"), flag: hex("#ffe14d"), flagDark: hex("#c98d12"),
  spark: hex("#fff6b0"),
};

const px = new Array(W * H).fill(null); // cor de cada pixel
const group = new Uint8Array(W * H);    // 0 vazio, 1 água, 2 navio
const set = (x, y, color, g = 2) => {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  px[y * W + x] = color; group[y * W + x] = g;
};
const get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : px[y * W + x]);
const grp = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : group[y * W + x]);

// Eixo do casco: popa no alto à esquerda, proa embaixo à direita (como o navio quebrado).
const CX = 118, CY = 84;
const ang = (60 * Math.PI) / 180;
const A = [Math.cos(ang), Math.sin(ang)];
const B = [-Math.sin(ang), Math.cos(ang)];
const local = (x, y) => { const dx = x - CX, dy = y - CY; return [dx * A[0] + dy * A[1], dx * B[0] + dy * B[1]]; };
const screen = (u, v) => [CX + u * A[0] + v * B[0], CY + u * A[1] + v * B[1]];

const L = 46, HW = 24, HULL_H = 10;
function hullHalfWidth(u) {
  if (u < -L || u > L) return -1;
  const bowStart = L * 0.1;
  if (u > bowStart) { const t = (u - bowStart) / (L - bowStart); return HW * Math.pow(Math.max(0, 1 - t * t), 0.75); }
  const r = 7; // popa arredondada
  if (u < -L + r) { const t = (-L + r - u) / r; return HW - r + r * Math.sqrt(Math.max(0, 1 - t * t)); }
  return HW;
}
const inHull = (x, y, grow = 0) => { const [u, v] = local(x, y); const w = hullHalfWidth(Math.max(-L, Math.min(L, u + (u > 0 ? -grow : grow)))); return u >= -L - grow && u <= L + grow && Math.abs(v) <= w + grow; };

// ---- Água calma em volta do casco + esteira atrás da popa ----
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const [u, v] = local(x, y - 6);
  const wob = Math.sin(u * 0.35) * 1.6 + Math.cos(v * 0.5) * 1.2;
  const w = hullHalfWidth(Math.max(-L, Math.min(L, u))) + 9 + wob;
  const inside = u > -L - 9 - wob && u < L + 11 + wob && Math.abs(v) < w;
  // Esteira: cone que abre atrás da popa.
  const wake = u < -L && u > -L - 22 && Math.abs(v) < 8 + (-L - u) * 0.3 + Math.sin(u * 0.6) * 1.5;
  if (inside || wake) set(x, y, C.water, 1);
}
// Ondinhas e espuma.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (grp(x, y) !== 1) continue;
  const [u, v] = local(x, y - 6);
  if (u < -L) { // esteira: listras de espuma
    if ((Math.round(u) % 6 === 0 && Math.abs(v) % 5 < 2) || (Math.abs(Math.abs(v) - (6 + (-L - u) * 0.3)) < 0.8 && Math.round(u) % 3 !== 0)) set(x, y, C.foam, 1);
    continue;
  }
  const ring = hullHalfWidth(Math.max(-L, Math.min(L, u))) + 4;
  if (Math.abs(Math.abs(v) - ring) < 0.6 && Math.round(u) % 7 < 4) set(x, y, C.ripple, 1);
  if (u > L + 2 && u < L + 7 && Math.abs(v) < 6 && (x + y) % 3 === 0) set(x, y, C.foam, 1); // espuma na proa
}

// ---- Casco: lateral (extrusão para baixo) e depois o convés ----
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (inHull(x, y)) continue;
  for (let d = 1; d <= HULL_H; d++) {
    if (!inHull(x, y - d)) continue;
    const [u] = local(x, y - d);
    let color = d >= HULL_H - 1 ? C.sideDark : d <= 1 ? C.sideLight : d === 2 ? C.core : C.side;
    // Faixa de luzes azuis acesas ao longo do casco.
    const slot = ((Math.round(u) % 13) + 13) % 13;
    if (d >= 4 && d <= 6 && slot <= 2 && u > -L + 3 && u < L - 4) color = d === 5 && slot === 1 ? C.lightCore : C.light;
    set(x, y, color);
    break;
  }
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!inHull(x, y)) continue;
  const [u, v] = local(x, y);
  let color = C.deck;
  const panelU = ((Math.round(u + 100) % 12) + 12) % 12;
  if (Math.abs(v) < HW - 4 && (panelU === 0 || Math.abs(Math.abs(v) - 9) < 0.5 || Math.abs(v) < 0.5)) color = C.seam;
  else if (Math.abs(v) < HW - 4 && panelU === 2 && Math.round(Math.abs(v)) % 9 === 4) color = C.rivet;
  else if ((Math.floor((u + 100) / 12) + (v > 0 ? 1 : 0)) % 2 === 0) color = C.deckDark;
  // Borda do convés: friso claro.
  const w = hullHalfWidth(u);
  if (w - Math.abs(v) < 2.2 || L - u < 2) color = C.rim;
  set(x, y, color);
}

// ---- Núcleo de energia (capacitor) brilhando no convés ----
{
  const [ex, ey] = screen(14, 0);
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const r = Math.hypot(dx, dy * 1.15);
    if (r <= 2.2) set(ex + dx, ey + dy, C.lightCore);
    else if (r <= 3.6) set(ex + dx, ey + dy, C.core);
    else if (r <= 5) set(ex + dx, ey + dy, C.coreGlow);
    else if (r <= 6) set(ex + dx, ey + dy, C.seam);
  }
}

// ---- Cabine de comando (ponte) com janelas acesas ----
const CAB = { u0: -L + 7, u1: -L + 27, v: 15, h: 8 };
const inCabin = (x, y) => { const [u, v] = local(x, y); return u >= CAB.u0 && u <= CAB.u1 && Math.abs(v) <= CAB.v - (u > CAB.u1 - 4 ? (u - (CAB.u1 - 4)) * 1.2 : 0); };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (inCabin(x, y + CAB.h)) { // teto
    const [u, v] = local(x, y + CAB.h);
    const edge = CAB.v - Math.abs(v) < 1.6 || u - CAB.u0 < 1.6 || CAB.u1 - u < 1.6;
    set(x, y, edge ? C.roofRim : C.roof);
    continue;
  }
  for (let k = CAB.h - 1; k >= 0; k--) {
    if (!inCabin(x, y + k)) continue;
    const [u] = local(x, y + k);
    const slot = ((Math.round(u) % 5) + 5) % 5;
    let color = C.wall;
    if (k >= 3 && k <= 5 && slot <= 2) color = k === 4 && slot === 1 ? C.windowCore : C.window;
    set(x, y, color);
    break;
  }
}

// ---- Timão de bronze no teto da cabine ----
{
  const [tx, ty] = screen(CAB.u1 - 6, 0);
  const cy = ty - CAB.h;
  for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; set(tx + Math.cos(t) * 4, cy + Math.sin(t) * 3, C.brass); }
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; set(tx + Math.cos(t) * 5.5, cy + Math.sin(t) * 4, C.brassLight); set(tx + Math.cos(t) * 2, cy + Math.sin(t) * 1.5, C.brassDark); }
  set(tx, cy, C.brassLight);
}

// ---- Mastro com antena e bandeira do raio ----
{
  const [mx, my] = screen(CAB.u0 + 6, 0);
  const top = my - CAB.h - 26;
  for (let y = top; y <= my - CAB.h; y++) { set(mx, y, C.mast); set(mx + 1, y, C.mastDark); }
  for (let dx = -5; dx <= 6; dx++) set(mx + dx, top + 7, C.mast); // verga
  set(mx - 5, top + 6, C.light); set(mx + 6, top + 6, C.light);   // luzes de navegação
  set(mx, top - 1, C.lightCore); set(mx + 1, top - 1, C.light);
  // Bandeira amarela com raio.
  for (let fy = 0; fy < 9; fy++) for (let fx = 0; fx < 14 - Math.abs(fy - 4); fx++) set(mx + 2 + fx, top + 1 + fy, fy >= 7 ? C.flagDark : C.flag);
  [[6, 2], [5, 3], [4, 4], [5, 4], [6, 4], [7, 4], [6, 5], [5, 6]].forEach(([fx, fy]) => set(mx + 2 + fx, top + 1 + fy, C.outline));
}

// ---- Contorno escuro do navio (estilo pixel art) ----
const outline = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (grp(x, y) !== 0) continue;
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grp(x + dx, y + dy) === 2);
  if (near) outline.push([x, y]);
}
for (const [x, y] of outline) set(x, y, C.outline, 3);
// Borda da água um tom mais escuro.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (grp(x, y) !== 1 || get(x, y) !== C.water) continue;
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grp(x + dx, y + dy) === 0)) set(x, y, C.waterEdge, 1);
}
// Contorno entre casco e água.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (grp(x, y) !== 1) continue;
  if (grp(x, y - 1) === 2 && get(x, y - 1) !== C.brass && get(x, y - 1) !== C.brassLight) set(x, y, C.outline, 1);
}

// ---- Brilhinhos de "consertado" ----
for (const [sx, sy] of [[70, 34], [186, 52], [176, 128], [60, 104], [150, 18]]) {
  set(sx, sy, C.spark, 3); set(sx - 1, sy, C.core, 3); set(sx + 1, sy, C.core, 3); set(sx, sy - 1, C.core, 3); set(sx, sy + 1, C.core, 3);
}

// ---- PNG RGBA ampliado SCALE vezes ----
const OW = W * SCALE, OH = H * SCALE;
const raw = Buffer.alloc((OW * 4 + 1) * OH);
for (let oy = 0; oy < OH; oy++) {
  const row = oy * (OW * 4 + 1);
  raw[row] = 0;
  for (let ox = 0; ox < OW; ox++) {
    const c = px[Math.floor(oy / SCALE) * W + Math.floor(ox / SCALE)];
    if (c) raw.set(c, row + 1 + ox * 4);
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
const out = process.argv[2] || "public/raivolt-repaired-ship.png";
writeFileSync(out, png);
console.log(`wrote ${out} (${OW}x${OH})`);
