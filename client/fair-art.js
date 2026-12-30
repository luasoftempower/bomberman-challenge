// Arte da missão "Barracas em Curto": a Feira da Praça ao anoitecer, as quatro barracas, os feirantes
// e o Gambiarrão. Tudo esculpido com o traço do jogo (client/sculpt.js).
import { CRATE, TILE_SIZE, WALL } from "../shared/constants.js";
import { awning } from "./build-art.js";
import { bolt, burst, crackle, disc, dizzy, fallShadow, glow, impact, orb, smoke, tube, warnTile } from "./fx.js";
import { CITY_FAIR, CITY_POLES, CITY_STALLS, TILE } from "./city-map.js";
import { FAIR_BOX, STALLS } from "./fair-stage.js";
import { drawNpc, prop, questMark } from "./people.js";
import { speech } from "./plaza-art.js";
import { cobbleFloor, emblem, floor, piece, place, tintLayers, woodCrate } from "./props.js";
import { INK, R, castShadow, clamp, hash, noise, sculpt, solid, tones } from "./sculpt.js";

const T = TILE_SIZE;
const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const mid = (tile) => (tile + 0.5) * T;
const lerp = (a, b, p) => a + (b - a) * p;
const RUBBER = ["#1c0c20", "#3a1428", "#6e2230", "#b03c34", "#e8683e", "#ffb070"];
const BULBS = [R.gold, R.pink, R.cyan, R.leaf, R.copper];
const MELON = ["#0c3428", "#14502e", "#1f7238", "#3a9a44", "#74c452", "#c0ec7c"];
const PAPER = [R.red, R.gold, R.pink, R.teal, R.purple];

/** Raio pintado: o símbolo da missão. */
export const FAIR_ICON = Object.freeze({
  rows: [
    "...kkkkkkkkk...", "..kRRWWRRWWRk..", ".kRRRWWWRRWWWk.", ".kRRkWWkRRkWWk.", "..kk.kk.kk.kk..", "..kw..yyk...k..",
    "..kw.yyk....k..", "..kwyyyyyk..k..", ".kkkkkyykkkkkk.", ".kOOOyykOOOook.", ".kOOOykOOOoook.", ".kkkkkkkkkkkkk.",
  ],
  colors: { k: INK, R: "#e34c48", W: "#fbeed6", w: "#d08d4e", y: "#ffe14d", O: "#ad673a", o: "#86472f" },
});

// ------------------------------------------------------------------ praça (camada fixa)

const STONES = ["#3c2050", "#643a5e", "#925c68", "#bc8474", "#dcae8a", "#f8dcb0"];
const PAVE = cobbleFloor(STONES, { grout: R.bark, size: 20, seed: 6, light: 0.6 });
const CURB = ["#33264e", "#574668", "#83708a", "#ad9cae", "#d6c8ca", "#fbf0e2"];
const pick = (ramp, v) => ramp[Math.floor(clamp(v, 0, 0.999) * 6)];

/** Montinho de frutas redondas, das de trás para as da frente. */
const pile = (s, x, y, columns, rows, ramp, { r = 3.6, gap = 6, leaf = false, seed = 1 } = {}) => {
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < columns; i += 1) {
    const a = x + i * gap + (j % 2 ? gap / 2 : 0), b = y + j * r * 1.1;
    s.ball(a, b, r, r * 0.94, ramp, { seed: seed + i });
    if (leaf && hash(i, j, seed) > 0.4) s.px(a, b - r, R.leaf[4]).px(a + 1, b - r - 1, R.leaf[3]);
  }
};
const fruitCrate = (kind) => piece(`fair-crate:${kind}`, (s) => {
  s.put(woodCrate(kind, kind % 2 ? R.wood : R.bark), 0, 0);
  s.slab(8, 30, 32, 10, R.darkwood, { r: 2, light: 0.24 });
  if (kind === 0) pile(s, 13, 29, 4, 3, R.red, { leaf: true, gap: 7 });
  else if (kind === 1) pile(s, 13, 29, 4, 3, R.copper, { gap: 7, seed: 4 });
  else if (kind === 2) { for (const [x, y] of [[14, 32], [24, 29], [34, 32], [19, 36], [30, 36]]) s.foliage(x, y, 6, 5, R.leaf, { seed: x, clump: 3 }); for (const [x, y] of [[15, 29], [27, 27], [34, 30], [22, 34]]) s.limb(x, y, 1.8, x + 2, y - 6, 1, R.copper); }
  else { for (const [x, lean] of [[13, -2], [19, 1], [25, -1], [31, 2], [36, 1]]) { s.limb(x, 36, 2.6, x + lean, 22, 2.2, R.gold, { bias: 0.04 }); s.foliage(x, 36, 3.6, 3, R.leaf, { seed: x, clump: 2 }); } }
});
const flourSack = () => piece("fair-sack", (s) => {
  for (const [x, y, k] of [[15, 56, 1], [34, 57, 2], [24, 42, 3]]) {
    s.ball(x, y, 12, 11, R.sand, { power: 2.5, shine: false, seed: k }); s.poly([[x - 5, y - 9], [x - 7, y - 16], [x, y - 13], [x + 7, y - 16], [x + 5, y - 9]], R.sand, 0.76);
    s.rect(x - 5, y - 10, 11, 2, R.red[2]).rect(x - 5, y - 10, 6, 1, R.red[4]); s.line(x - 6, y + 4, x - 2, y + 8, R.sand[1]).line(x + 5, y + 2, x + 8, y + 6, R.sand[1]);
  }
  emblem(s, "bolt", 24, 44, R.copper[2]);
});

const pot = (seed) => sculpt(`fair-pot:${seed}`, 40, 46, (s) => {
  s.drum(20, 26, 11, 18, seed % 2 ? R.copper : R.teal, { ry: 4 }); s.foliage(20, 19, 15, 12, R.leaf, { seed, clump: 5 });
  for (let i = 0; i < 6; i += 1) { const x = 9 + hash(i, seed) * 22, y = 10 + hash(seed, i) * 15, ramp = [R.pink, R.gold, R.red, R.white][(i + seed) % 4]; for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) s.ball(x + a, y + b, 1.6, 1.6, ramp, { shine: false, out: ramp[1] }); s.px(x, y, R.gold[5]); }
});
const basket = (kind) => sculpt(`fair-basket:${kind}`, 42, 36, (s) => {
  s.drum(21, 14, 16, 19, R.wood, { ry: 5, topRamp: R.darkwood, topLight: 0.3 });
  for (let y = 23; y < 34; y += 4) for (let x = 7; x < 36; x += 5) { s.line(x + (y % 8 ? 2 : 0), y, x + 2 + (y % 8 ? 2 : 0), y, R.wood[5]); s.px(x + 3, y + 1, R.wood[1]); }
  pile(s, 10, 11, 4, 3, [R.copper, R.purple, R.red, R.gold][kind % 4], { r: 4, gap: 7, leaf: kind !== 1, seed: kind });
});
/** Poste de madeira onde ficam presos os cordões de luz. */
const pole = () => sculpt("fair-pole", 26, 66, (s) => {
  s.block(4, 52, 18, 12, R.stone, { top: 5, r: 2 }); s.limb(13, 56, 3, 13, 10, 2.4, R.wood); for (const y of [22, 38]) s.rect(10, y, 6, 2, R.red[3]).rect(10, y + 2, 6, 1, R.red[1]);
  s.limb(5, 14, 1.4, 21, 14, 1.4, R.iron); s.ball(13, 7, 4.6, 4.6, R.gold); s.ball(11, 5, 1.6, 1.6, R.white, { out: null });
});
/** Postes dos cordões de luz: { x, y } é o pé, no chão da borda. */
const POLES = [[14, 62], [178, 46], [342, 46], [506, 62], [14, 432], [178, 438], [342, 438], [506, 432]].map(([x, y]) => ({ x, y }));

/** Camada fixa: calçamento, medalhão, guia de pedra, vasos, cestos e caixotes. */
export function drawFairStatic(context, grid, columns, rows) {
  const width = columns * T, height = rows * T, cx = mid(FAIR_BOX.x), cy = mid(FAIR_BOX.y);
  floor(context, width, height, (x, y) => {
    const edge = Math.min(x, y, width - 1 - x, height - 1 - y), d = Math.hypot(x - cx, (y - cy) * 1.06);
    if (edge >= 30 && edge < 40) {
      const flat = Math.min(y, height - 1 - y) === edge, k = (flat ? x : y) % 27;
      return edge === 30 || edge === 39 || k < 1 ? CURB[0] : pick(CURB, 0.6 + (hash(Math.floor((flat ? x : y) / 27), flat ? 3 : 8) - 0.5) * 0.2 + (edge < 33 || k < 3 ? 0.16 : edge > 37 ? -0.2 : 0) + (noise(x / 5, y / 4, 4) - 0.5) * 0.16);
    }
    // Medalhão dourado em volta do quadro de luz.
    if (Math.abs(d - 74) < 3.4 || Math.abs(d - 55) < 1.7) return pick(R.gold, 0.48 + (noise(x / 5, y / 5, 9) - 0.5) * 0.4);
    if (d > 58 && d < 71 && Math.floor(((Math.atan2(y - cy, x - cx) + Math.PI) / Math.PI) * 14) % 2) return pick(R.red, 0.44 + (noise(x / 4, y / 4, 2) - 0.5) * 0.3);
    return PAVE(x, y);
  }, "fair");
  // Papel picado e folhas pelo chão da feira.
  for (let i = 0; i < 90; i += 1) { const x = 44 + hash(i, 1, 5) * 430, y = 44 + hash(i, 2, 5) * 350, ramp = [...BULBS, R.cream][i % 6]; px(context, ramp[1], x + 1, y + 1, 3, 2); px(context, ramp[4], x, y, 3, 2); }
  const each = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  each((tile, left, top) => { if (tile === CRATE) castShadow(context, left + 24, top + 35, 21, 7, 0.4); });
  // Em volta da praça: vasos e cestos.
  for (let x = 58, i = 0; x < width - 40; x += 41, i += 1) { if (i % 4 === 3) continue; (i % 3 === 1 ? basket(i) : pot(i)).draw(context, x - 20, i % 3 === 1 ? 0 : -9); }
  for (let y = 116, i = 0; y < height - 60; y += 47, i += 1) { if (i === 2) continue; (i % 2 ? basket(i) : pot(i + 9)).draw(context, -7, y - 34); (i % 2 ? pot(i + 14) : basket(i + 1)).draw(context, width - 34, y - 34); }
  for (const x of [58, 100, 138, 222, 300, 382, 424, 464]) (x % 4 ? pot(x) : basket(x / 2)).draw(context, x - 20, height - (x % 4 ? 48 : 38));
  for (const { x, y } of POLES) { castShadow(context, x + 3, y, 11, 4, 0.4); pole().draw(context, x - 13, y - 62); }
  each((tile, left, top, x, y) => {
    if (tile !== CRATE) return;
    const k = Math.floor(hash(x * 5 + 2, y * 11 + 3) * 5);
    place(context, k === 4 ? flourSack() : fruitCrate(k), left, top);
  });
  tintLayers(context, width, height, "rgba(52,20,96,.2)");
}

// ------------------------------------------------------------------ fios no chão

/** Curva suave que passa pelo meio das casas do fio, com umas voltinhas de extensão enrolada. */
const cableCurve = (() => {
  const cache = new Map();
  return (stall) => {
    if (!cache.has(stall.id)) {
      const inside = stall.cable[stall.cable.length - 1], end = { x: clamp(inside.x, stall.x, stall.x + stall.w - 1), y: clamp(inside.y, stall.y, stall.y + stall.h - 1) };
      const knots = [FAIR_BOX, ...stall.cable, end].map((tile) => ({ x: mid(tile.x), y: mid(tile.y) })), points = [];
      for (let i = 0; i < knots.length - 1; i += 1) for (let k = 0; k < 14; k += 1) {
        const p = k / 14, a = knots[Math.max(0, i - 1)], b = knots[i], c = knots[i + 1], d = knots[Math.min(knots.length - 1, i + 2)];
        const spline = (axis) => 0.5 * (2 * b[axis] + (c[axis] - a[axis]) * p + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * p * p + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * p ** 3);
        const wave = Math.sin((i + p) * 5.1) * 4.5, along = Math.abs(c.x - b.x) > Math.abs(c.y - b.y);
        // `at` é a posição no fio em casas, igual à do pulso na simulação.
        points.push({ x: spline("x") + (along ? 0 : wave), y: spline("y") + (along ? wave : 0) + 5, at: i + p - 0.5 });
      }
      cache.set(stall.id, points);
    }
    return cache.get(stall.id);
  };
})();
const CABLE_RAMPS = { fruit: RUBBER, popcorn: ["#201028", "#3c2408", "#8a5a10", "#d89a20", "#ffcc48", "#fff0a8"], toys: ["#180c2c", "#2c1a5a", "#4c3496", "#7a5ad0", "#a88cf0", "#e0d0ff"], lanterns: ["#0c1c30", "#0e4450", "#147474", "#28a898", "#6cd8b8", "#ccffe0"] };
const cableImage = (stall, dead) => sculpt(`fair-cable:${stall.id}:${dead}`, 520, 440, (s) => {
  const points = cableCurve(stall), ramp = dead ? R.iron : CABLE_RAMPS[stall.id];
  const dot = (p, r, color, dx = 0, dy = 0) => { for (let b = -r; b <= r; b += 1) for (let a = -r; a <= r; a += 1) if (a * a + b * b <= r * r + 1) s.px(p.x + a + dx, p.y + b + dy, color); };
  for (let i = 1; i < points.length; i += 1) for (let k = 0; k < 4; k += 1) { const p = { x: lerp(points[i - 1].x, points[i].x, k / 4), y: lerp(points[i - 1].y, points[i].y, k / 4) }; dot(p, 3, "rgba(20,8,38,.34)", 2, 3); }
  for (const [r, color, dx, dy] of [[4, INK, 0, 0], [3, ramp[2], 0, 0], [2, ramp[3], -0.4, -0.6], [0, ramp[5], -1, -2]]) for (let i = 1; i < points.length; i += 1) for (let k = 0; k < 4; k += 1) dot({ x: lerp(points[i - 1].x, points[i].x, k / 4), y: lerp(points[i - 1].y, points[i].y, k / 4) }, r, color, dx, dy);
  // Emendas de fita isolante: a prova de que é gambiarra.
  for (const at of [2.1, 4.6]) { const p = points.find((entry) => entry.at >= at); s.ball(p.x, p.y, 5.4, 4.6, at > 3 ? R.steel : R.iron); s.line(p.x - 2, p.y - 3, p.x - 1, p.y + 3, INK).line(p.x + 2, p.y - 3, p.x + 3, p.y + 3, INK); }
});

function drawCables(context, stage, time) {
  if (stage.gather >= 1) return;
  for (const stall of stage.stalls) {
    if (stage.gather > 0) {
      // Os fios correm para o quadro de luz, chicoteando.
      const points = cableCurve(stall), count = Math.max(2, Math.round(points.length * (1 - stage.gather)));
      tube(context, points.slice(0, count).filter((_, i) => i % 2 === 0).map((p, i) => ({ x: p.x + Math.sin(time * 26 + i * 0.9) * i * 0.3, y: p.y + Math.cos(time * 22 + i * 0.8) * i * 0.24 })), () => 3, CABLE_RAMPS[stall.id]);
      const tip = points[count - 1];
      crackle(context, tip.x, tip.y, time, 5, 8);
      continue;
    }
    cableImage(stall, stall.state === "fixed").draw(context, 0, 0);
    if (stall.state === "warn") {
      for (const tile of stall.cable) warnTile(context, tile, stall.warnRatio * 0.5, time, "255,204,61");
      for (const p of cableCurve(stall)) if (Math.floor(p.at * 3 - time * 14) % 3 === 0) px(context, "#fff4a8", p.x - 1, p.y - 2, 3, 2);
    } else if (stall.state === "pulse") {
      for (const [index, tile] of stall.cable.entries()) if (index >= stall.pulseAt - 0.6) warnTile(context, tile, 1, time, index - stall.pulseAt < 1 ? "255,96,80" : "255,204,61");
      let last = null;
      for (const p of cableCurve(stall)) {
        const gap = stall.pulseAt - p.at;
        if (gap < 0) break;
        if (gap < 1.6) { disc(context, p.x, p.y, 4 - gap * 1.6, gap < 0.5 ? "#ffffff" : "#8ff4ff"); }
        last = p;
      }
      if (last) { glow(context, last.x, last.y, 40, "#7cf6ff", 0.75); orb(context, last.x, last.y - 1, 9, R.cyan); disc(context, last.x - 1, last.y - 3, 4, "#ffffff"); crackle(context, last.x, last.y, time, 8, 13); }
    }
  }
}

// ------------------------------------------------------------------ quadro de luz

const boxPiece = () => piece("fair-box", (s) => {
  s.block(4, 22, 40, 46, R.steel, { top: 12, r: 4, topRamp: R.steel }); s.slab(9, 38, 30, 24, R.iron, { r: 2, light: 0.3 });
  for (let i = 0; i < 4; i += 1) { s.slab(12 + i * 7, 42, 5, 9, R.cream, { r: 1, light: 0.7 }); s.rect(13 + i * 7, i % 2 ? 43 : 47, 3, 3, i % 2 ? R.red[3] : R.leaf[4]); }
  s.poly([[24, 52], [18, 58], [23, 58], [21, 63], [30, 56], [25, 56], [28, 52]], R.gold, 0.7);
  // Benjamins empilhados em cima do quadro.
  s.block(9, 12, 13, 14, R.cream, { top: 4, r: 2 }); s.block(23, 8, 15, 18, R.red, { top: 5, r: 2 }); s.block(27, 1, 9, 10, R.cream, { top: 3, r: 2 }); emblem(s, "krant", 31, 19, R.cream[4]);
  for (const [x, y, ramp] of [[10, 18, RUBBER], [22, 16, R.cyan], [37, 15, R.purple]]) s.limb(x, y, 2, x + (x > 24 ? 6 : -5), 36, 2, ramp);
});
function drawBox(context, stage, time) {
  if (stage.boss.visible) return;
  const x = FAIR_BOX.x * T, y = FAIR_BOX.y * T, wild = stage.gather, shake = wild ? Math.sin(time * 50) * wild * 4 : 0;
  castShadow(context, x + 23, y + 36, 24, 7, 0.42);
  boxPiece().draw(context, x - 4 + shake, y - 28);
  const busy = stage.stalls.some((stall) => ["warn", "pulse"].includes(stall.state));
  if (busy || wild) { glow(context, x + 20, y + 8, 44 + wild * 40, wild ? "#ff7a4a" : "#7cf6ff", 0.5); crackle(context, x + 20, y + 4, time, 4 + Math.round(wild * 12), 20 + wild * 16); }
  if (wild) for (let i = 0; i < 3; i += 1) smoke(context, x + 8 + i * 12, y - 14 - ((time * 40 + i * 13) % 34), 6 + i, 0.5, R.slate);
}

// ------------------------------------------------------------------ barracas

const SW = 140, SH = 134, OX = 10, OY = 46; // a base de 120×80 fica em (OX, OY) dentro da imagem
const CANOPY = { fruit: [R.leaf, R.cream], popcorn: [R.red, R.white], toys: [tones("#7a5ad0"), R.gold], lanterns: [R.teal, R.pink] };
const stallBack = (id) => sculpt(`fair-stall-back:${id}`, SW, SH, (s) => {
  const cloth = CANOPY[id][0];
  s.slab(OX + 6, OY - 8, 108, 52, cloth, { r: 2, light: 0.24, fall: 0.2 }); for (let x = OX + 14; x < OX + 110; x += 13) s.line(x, OY, x, OY + 40, cloth[0]);
  for (const x of [OX + 7, OX + 113]) s.limb(x, OY - 14, 3, x, OY + 74, 3, R.wood);
  s.slab(OX + 12, OY + 10, 96, 5, R.wood, { r: 1, light: 0.5 });
  if (id === "fruit") for (let i = 0; i < 4; i += 1) s.ball(OX + 22 + i * 26, OY + 6, 5, 5, [R.gold, R.copper, R.red, R.purple][i]);
  if (id === "popcorn") for (let i = 0; i < 5; i += 1) popcornCup(s, OX + 22 + i * 20, OY + 11);
  if (id === "toys") { bear(s, OX + 26, OY + 6, R.wood); s.ball(OX + 96, OY + 4, 6, 6, R.red); s.shape(OX + 90, OY + 2, OX + 102, OY + 6, (x, y) => (x - OX - 96) ** 2 + (y - OY - 4) ** 2 < 34, () => 0.9, R.gold, { out: null }); }
  if (id === "lanterns") for (let i = 0; i < 3; i += 1) paperLamp(s, OX + 26 + i * 34, OY + 3, 6, PAPER[(i + 2) % 5]);
});
function popcornCup(s, x, bottom, k = 1) {
  s.poly([[x - 6 * k, bottom - 11 * k], [x + 6 * k, bottom - 11 * k], [x + 4.4 * k, bottom], [x - 4.4 * k, bottom]], R.red, (a) => 0.86 - (a - x + 6 * k) / (20 * k)); for (const dx of [-3, 1.4]) s.poly([[x + dx * k, bottom - 11 * k], [x + (dx + 2) * k, bottom - 11 * k], [x + (dx + 1.6) * k, bottom], [x + (dx + 0.2) * k, bottom]], R.white, 0.84, { out: null });
  for (const [a, b] of [[-4, -12], [0, -14], [4, -12], [-2, -16], [2, -16]]) s.ball(x + a * k, bottom + b * k, 2.7 * k, 2.5 * k, R.cream, { out: R.gold[1], shine: false });
}
function bear(s, x, y, ramp) {
  for (const side of [-1, 1]) s.ball(x + side * 5, y - 8, 2.6, 2.6, ramp); s.ball(x, y + 4, 6, 6, ramp); s.ball(x, y - 4, 6.4, 5.6, ramp); s.ball(x, y - 2, 3, 2.2, R.cream, { out: null, shine: false }); s.px(x - 3, y - 5, INK).px(x + 2, y - 5, INK).px(x, y - 3, INK).px(x - 1, y - 3, INK);
}
/** Luminária de papel redonda, com as varetas e a franja. */
function paperLamp(s, x, y, r, ramp, lit = false) {
  s.line(x, y - r - 5, x, y - r, INK); s.ball(x, y, r, r * 0.94, ramp, { bias: lit ? 0.24 : -0.04, power: 2.2 });
  for (const k of [-0.5, 0, 0.5]) s.shape(x - r, y - r, x + r, y + r, (a, b) => Math.abs((a - x) / r - k * Math.sqrt(Math.max(0, 1 - ((b - y) / r) ** 2)) * 1.3) < 0.09 && ((a - x) ** 2 + (b - y) ** 2) < r * r * 0.86, () => (lit ? 0.5 : 0.3), ramp, { out: null });
  s.rect(x - r * 0.4, y - r - 1, r * 0.8 + 1, 2, R.gold[2]); s.rect(x - r * 0.4, y + r * 0.86, r * 0.8 + 1, 2, R.gold[2]); s.line(x, y + r + 1, x, y + r + 5, R.red[3]);
}
/** Balcão, mercadorias e toldo; `lit` acende as lâmpadas e as cores. */
const stallFront = (id, lit) => sculpt(`fair-stall:${id}:${lit}`, SW, SH, (s) => {
  const [a, b] = CANOPY[id], left = OX + 2, top = OY + 34;
  s.block(left, top, 116, 46, R.wood, { top: 15, r: 3, topLight: 0.66 }); for (let x = left + 10; x < left + 112; x += 12) s.line(x, top + 18, x, top + 42, R.wood[1]).line(x + 1, top + 18, x + 1, top + 42, R.wood[4]);
  s.slab(left + 1, top + 38, 114, 7, R.wood, { r: 2, light: 0.4 });
  // Saia de bandeirinhas na frente do balcão.
  for (let i = 0; i < 9; i += 1) s.poly([[left + 4 + i * 12, top + 16], [left + 16 + i * 12, top + 16], [left + 10 + i * 12, top + 26]], BULBS[(i + (id === "toys" ? 2 : 0)) % 5], (x) => 0.82 - (x - left - 4 - i * 12) / 40);
  if (id === "fruit") {
    for (const [i, [ramp, r]] of [[R.red, 3.6], [R.copper, 4], [R.purple, 2.8], [R.gold, 3.8]].entries()) { s.slab(left + 4 + i * 20, top + 1, 18, 12, R.darkwood, { r: 1, light: 0.36 }); pile(s, left + 8 + i * 20, top - 1, 3, 3, ramp, { r, gap: 5.6, leaf: i < 2, seed: i * 3 }); }
    melonBall(s, left + 98, top - 1, 12, 0); s.poly([[left + 86, top + 13], [left + 104, top + 13], [left + 95, top + 4]], R.red, 0.62); s.line(left + 86, top + 14, left + 104, top + 14, R.leaf[4]); for (const x of [92, 96, 99]) s.px(left + x, top + 10, INK);
  } else if (id === "popcorn") {
    // Pipoqueira de vidro com teto vermelho.
    s.slab(left + 34, top - 24, 48, 34, R.cyan, { r: 2, light: 0.34, fall: 0.3 }); s.shape(left + 36, top - 12, left + 80, top + 8, (x, y) => y > top - 5 + Math.sin(x * 0.4) * 2 - Math.abs(x - left - 58) * -0.12, () => 0.6, R.cream, { out: null });
    for (let i = 0; i < 26; i += 1) s.ball(left + 38 + hash(i, 1) * 40, top - 3 + hash(i, 2) * 9, 2.8, 2.5, R.cream, { out: i % 3 ? null : R.gold[1], shine: false }); s.ball(left + 58, top - 15, 6, 4, R.steel); s.limb(left + 58, top - 24, 1, left + 58, top - 18, 1, R.steel);
    for (const x of [34, 80]) s.limb(left + x + 1, top - 24, 1.6, left + x + 1, top + 9, 1.6, R.gold); s.slab(left + 30, top - 30, 56, 8, R.red, { r: 3, light: 0.66 }); s.slab(left + 32, top + 7, 52, 6, R.red, { r: 2, light: 0.5 });
    s.line(left + 40, top - 19, left + 46, top - 12, "#ffffff").line(left + 42, top - 20, left + 50, top - 11, R.cyan[5]); popcornCup(s, left + 14, top + 12, 1.2); popcornCup(s, left + 100, top + 12, 1.2);
  } else if (id === "toys") {
    bear(s, left + 16, top + 2, R.copper); toyChick(s, left + 40, top + 3); s.block(left + 54, top - 7, 15, 17, R.steel, { top: 5, r: 2 }); s.rect(left + 57, top, 3, 3, R.cyan[4]).rect(left + 63, top, 3, 3, R.cyan[4]).rect(left + 58, top + 5, 7, 2, R.red[3]); s.limb(left + 61, top - 7, 1, left + 61, top - 13, 1, R.iron); s.ball(left + 61, top - 13, 2.4, 2.4, R.red);
    for (const [x, y, ramp] of [[80, 3, R.red], [92, 3, R.blue], [86, -8, R.gold]]) { s.block(left + x, top + y - 1, 12, 12, ramp, { top: 4, r: 1 }); s.rect(left + x + 4, top + y + 5, 4, 3, R.cream[4]); }
    s.ball(left + 107, top + 4, 5.4, 5.4, R.pink);
  } else {
    for (const [i, x] of [14, 36, 58, 80, 102].entries()) { s.block(left + x - 7, top + 5, 14, 8, R.darkwood, { top: 3, r: 1 }); if (i % 2) { s.slab(left + x - 6, top - 9, 12, 16, PAPER[i], { r: 3, light: lit ? 0.86 : 0.42 }); s.rect(left + x - 1, top - 6, 2, 9, PAPER[i][lit ? 5 : 1]); } else paperLamp(s, left + x, top - 3, 8, PAPER[i], lit); }
  }
  awning(s, OX - 1, OY - 32, 122, 26, a, b, { stripe: 15, flare: 7 });
  for (const x of [OX, OX + 120]) s.ball(x, OY - 34, 4, 4, R.gold);
  // Placa redonda com o produto da barraca.
  s.ball(OX + 60, OY - 25, 15, 13, R.gold, { shine: false }); s.ball(OX + 60, OY - 25, 12, 10.4, R.cream, { shine: false, out: R.gold[1] });
  if (id === "fruit") { s.shape(OX + 50, OY - 27, OX + 70, OY - 17, (x, y) => (x - OX - 60) ** 2 + (y - OY + 27) ** 2 < 76 && y > OY - 27, () => 0.62, R.red); for (const x of [-4, 0, 4]) s.px(OX + 60 + x, OY - 23, INK); s.line(OX + 51, OY - 28, OX + 69, OY - 28, R.red[4]); } else if (id === "popcorn") popcornCup(s, OX + 60, OY - 16, 0.92); else if (id === "toys") bear(s, OX + 60, OY - 24, R.wood); else paperLamp(s, OX + 60, OY - 25, 6.4, R.red, true);
  // Lampadinhas na beira do toldo.
  for (let i = 0; i < 8; i += 1) { const x = OX + 6 + i * 15.4; s.ball(x, OY + 2, 2.6, 3, lit ? BULBS[i % 5] : R.iron, { bias: lit ? 0.3 : 0 }); if (lit) s.px(x - 1, OY + 1, "#ffffff"); }
  // Caixa do disjuntor, no canto do balcão.
  s.slab(left + 96, top + 19, 15, 18, R.steel, { r: 2, light: 0.6 }); s.slab(left + 99, top + 22, 9, 12, R.iron, { r: 1, light: 0.24 }); s.rect(left + 102, top + (lit ? 23 : 28), 3, 5, lit ? R.leaf[4] : R.red[3]);
});
function melonBall(s, x, y, r, turn) {
  s.ball(x, y, r, r * 0.92, MELON);
  for (let i = -2; i <= 3; i += 1) { const k = i * 0.44 + turn; if (Math.abs(k) > 1) continue; s.shape(x - r, y - r, x + r, y + r, (a, b) => { const v = (b - y) / (r * 0.92), w = Math.sqrt(Math.max(0, 1 - v * v)); return ((a - x) / r) ** 2 + v * v < 0.9 && Math.abs((a - x) / r - k * w + Math.sin(b * 1.4) * 0.05) < 0.11; }, () => 0.14, MELON, { out: null }); }
  s.px(x - r * 0.4, y - r * 0.5, "#ffffff").px(x - r * 0.4 + 1, y - r * 0.5, "#ffffff");
}
function toyChick(s, x, y) { s.ball(x, y, 7, 6.6, R.gold); s.ball(x + 1, y - 7, 5.4, 5, R.gold); s.poly([[x + 5, y - 8], [x + 10, y - 6], [x + 5, y - 4]], R.copper, 0.7); s.rect(x + 2, y - 9, 2, 3, INK); s.ball(x - 2, y + 1, 3.4, 2.4, R.copper, { shine: false }); }

/** Choque azulado escorrendo por uma barraca com defeito. */
function stallTrouble(context, stall, x, y, time) {
  const busy = stall.state !== "idle", frame = Math.floor(time * 9 + stall.x);
  if (stall.state === "hot") {
    const beat = 0.5 + Math.sin(time * 14) * 0.5;
    glow(context, x + 60, y + 34, 96, "#ff5a30", 0.34 + beat * 0.22);
    for (let i = 0; i < 5; i += 1) { const rise = (time * 34 + i * 17) % 62; smoke(context, x + 14 + i * 23 + Math.sin(time * 3 + i) * 5, y - 20 - rise, 5 + rise * 0.14, 0.62 * (1 - rise / 62), i % 2 ? R.slate : R.white); }
    crackle(context, x + 60, y + 44, time, 5, 46, [R.gold[3], R.copper[4]]);
  } else if (frame % (busy ? 2 : 5) === 0) {
    const a = x + 8 + hash(frame, 3) * 104, b = y - 26 + hash(3, frame) * 30, c = x + 8 + hash(frame, 7) * 104;
    bolt(context, a, b, c, y + 26 + hash(frame, 9) * 40, frame, time);
  }
  if (stall.state === "idle") crackle(context, x + 104, y + 62, time, 2, 6);
}

function drawStall(context, stall, stage, time) {
  const left = stall.x * T, top = stall.y * T, fixed = stall.state === "fixed", hot = stall.state === "hot", cheer = stage.cheer || stage.phase === "party";
  const shake = stall.flash > 0 ? Math.round(Math.sin(time * 70) * 3) : hot ? Math.round(Math.sin(time * 34)) : 0;
  const x = left + shake;
  castShadow(context, left + 64, top + 76, 64, 9, 0.44);
  stallBack(stall.id).draw(context, x - OX, top - OY);
  if (fixed) {
    glow(context, left + 60, top + 22, 74, "#ffd35a", 0.5);
    drawNpc(context, stall.vendor, left + (stall.id === "popcorn" ? 28 : 60), top + 49, time, { cheer, shadow: 0, raised: cheer ? "both" : Math.floor(time / 2 + stall.x) % 3 ? "" : "left" });
  } else px(context, "rgba(10,4,34,.42)", left + 8, top - 2, 104, 38);
  const front = stallFront(stall.id, fixed);
  (stall.flash > 0 && Math.floor(time * 20) % 2 ? solid(front) : front).draw(context, x - OX, top - OY);
  if (fixed) {
    // Lâmpadas do toldo com brilho que passeia.
    for (let i = 0; i < 8; i += 1) if (Math.floor(time * 4 + i) % 4 === 0) glow(context, left + 6 + i * 15.4, top + 2, 12, BULBS[i % 5][3], 0.7);
    if (stall.id === "popcorn") for (let i = 0; i < 4; i += 1) { const p = (time * 1.6 + i * 0.27) % 1; px(context, "#fff8e0", left + 46 + i * 9, top + 20 - Math.sin(p * Math.PI) * 12, 3, 3); }
    if (stall.id === "lanterns") for (const [i, a] of [16, 60, 104].entries()) glow(context, left + a, top + 31, 22, PAPER[i * 2][3], 0.45 + Math.sin(time * 3 + i) * 0.1);
    return;
  }
  stallTrouble(context, stall, left, top, time);
  // Lâmpada do disjuntor: vermelha e fechada, ou aberta e pedindo bomba.
  px(context, hot ? (Math.floor(time * 8) % 2 ? "#ffffff" : "#ffe066") : Math.floor(time * 2) % 2 ? "#ff6b5a" : "#7e1c38", left + 104, top + 62, 3, 5);
  if (stall.blocked > 0) { context.globalAlpha = stall.blocked * 1.6; for (let i = 0; i < 44; i += 1) { const a = (i / 44) * Math.PI * 2; px(context, i % 3 ? "#7cf6ff" : "#ffffff", left + 60 + Math.cos(a) * 74, top + 26 + Math.sin(a) * 60, 4, 3); } context.globalAlpha = 1; }
  // Barra do superaquecimento e os consertos que faltam.
  if (hot) {
    const y = top - 46; px(context, INK, left + 27, y, 66, 9); px(context, "#40284c", left + 29, y + 2, 62, 5); px(context, stall.hotRatio < 0.3 ? "#ff6b5a" : "#ffb03a", left + 29, y + 2, 62 * stall.hotRatio, 5); px(context, "#fff0a8", left + 29, y + 2, 62 * stall.hotRatio, 1);
    TARGET.draw(context, left + 60, y - 2 - Math.round(Math.abs(Math.sin(time * 7)) * 4));
  }
}
/** Bombinha que aparece em cima da barraca aberta: "é agora!". */
const TARGET = prop("fair-target", 24, 26, (s) => { s.ball(12, 15, 8, 8, R.purple); s.rect(10, 5, 5, 3, R.steel[3]); s.limb(13, 5, 1, 17, 2, 1, R.gold); s.poly([[13, 10], [8, 16], [12, 16], [11, 21], [17, 14], [13, 14]], R.gold, 0.8, { out: null }); });

// ------------------------------------------------------------------ o que as barracas soltam

const melonPiece = (frame) => sculpt(`fair-melon:${frame}`, 40, 40, (s) => melonBall(s, 20, 20, 16, (frame / 6) * 0.44));
function drawMelon(context, melon, time) {
  const hop = melon.rolling ? Math.abs(Math.sin(time * 11)) * 3 : Math.abs(Math.sin(time * 18)) * 2, frame = melon.rolling ? Math.floor(time * 20) % 6 : 0;
  castShadow(context, melon.x, melon.y + 14, 16, 5, 0.44);
  context.save();
  context.translate(Math.round(melon.x), Math.round(melon.y - hop - 2));
  if (melon.dir.y) context.rotate(Math.PI / 2);
  if (melon.dir.x < 0 || melon.dir.y < 0) context.scale(-1, 1);
  melonPiece(frame).draw(context, -20, -20);
  context.restore();
  // Carinha brava.
  const y = melon.y - hop - 3;
  for (const side of [-1, 1]) { px(context, "#ffffff", melon.x + side * 6 - 3, y - 3, 6, 6); px(context, INK, melon.x + side * 6 - 1 + melon.dir.x, y - 1, 3, 3); for (let i = 0; i < 6; i += 1) px(context, INK, melon.x + side * (3 + i), y - 5 - i * 0.6 + 0, 1, 2); }
  px(context, INK, melon.x - 5, y + 6, 10, 3); for (let i = 0; i < 3; i += 1) px(context, "#ffffff", melon.x - 4 + i * 3, y + 6, 2, 1);
  crackle(context, melon.x, melon.y - hop, time, 4, 17);
}
const corn = (k) => sculpt(`fair-corn:${k}`, 30, 28, (s) => { for (const [x, y, r] of [[9, 11, 7], [20, 10, 7.4], [15, 18, 7.6], [22, 18, 5], [14, 7, 5]]) s.ball(k ? 30 - x : x, y, r, r * 0.92, R.cream, { shine: false, out: null, bias: 0.08 }); s.outline(); s.ball(k ? 15 : 14, 14, 3, 2.4, R.gold, { out: null }); });
const bulbPiece = (k) => sculpt(`fair-bulb:${k}`, 22, 32, (s) => { const ramp = BULBS[k]; s.slab(7, 2, 8, 8, R.steel, { r: 1 }); for (const y of [4, 7]) s.line(7, y, 14, y, R.steel[1]); s.ball(11, 19, 9, 10, ramp, { bias: 0.16 }); s.path([[8, 16], [11, 20], [14, 16]], ramp[0]); s.px(6, 14, "#ffffff").px(6, 15, "#ffffff").px(7, 13, "#ffffff"); });
function drawDrop(context, drop, time) {
  const p = drop.warn, tx = mid(drop.x), ty = mid(drop.y), x = lerp(drop.fromX, tx, p), y = lerp(drop.fromY - 30, ty, p) - Math.sin(p * Math.PI) * 120;
  if (drop.kind === "popcorn") { corn(drop.tint % 2).draw(context, x - 15, y - 14); crackle(context, x, y, time + drop.x, 2, 13); }
  else {
    const image = bulbPiece(drop.tint);
    glow(context, x, y, 26, BULBS[drop.tint][3], 0.6);
    context.save(); context.translate(Math.round(x), Math.round(y)); context.rotate(time * 7 + drop.tint); image.draw(context, -11, -16); context.restore();
  }
}

/** Pintinho de corda: anda gingando, com a chave girando nas costas. */
const chickPiece = (step) => sculpt(`fair-chick:${step}`, 40, 42, (s) => {
  const lean = [0, 1, 0, -1][step];
  for (const [side, up] of [[-1, step === 1 ? 2 : 0], [1, step === 3 ? 2 : 0]]) { s.limb(18 + side * 5, 32, 1.4, 18 + side * 5, 36 - up, 1.4, R.copper); s.ball(19 + side * 5, 38 - up, 4, 2, R.copper, { shine: false }); }
  s.ball(18 + lean, 26, 12, 10.4, R.gold); s.ball(19 + lean, 14, 10, 9, R.gold); s.poly([[16 + lean, 6], [13 + lean, 1], [19 + lean, 3], [22 + lean, 0], [21 + lean, 6]], R.gold, 0.8);
  s.ball(12 + lean, 27, 5, 4.6, R.copper, { shine: false }); s.line(7 + lean, 23, 28 + lean, 23, R.gold[1]); for (const x of [9, 26]) s.px(x + lean, 21, R.gold[0]).px(x + lean, 26, R.gold[0]);
  // Olho de lâmpada e bico.
  s.ball(24 + lean, 13, 4, 4, R.red, { bias: 0.1 }); s.ball(24 + lean, 13, 1.6, 1.6, R.white, { out: null }); s.line(20 + lean, 8, 28 + lean, 10, INK).line(20 + lean, 9, 28 + lean, 11, INK); s.poly([[27 + lean, 15], [35 + lean, 18], [27 + lean, 21]], R.copper, 0.74); s.line(27 + lean, 18, 33 + lean, 18, INK);
});
function drawToy(context, toy, time) {
  const born = toy.birth < 1, hop = born ? Math.sin(toy.birth * Math.PI) * 30 : Math.abs(Math.sin(time * 9 + toy.id)) * 3, flip = toy.dir.x < 0;
  castShadow(context, toy.x, toy.y + 14, 14, 5, 0.42);
  chickPiece(born ? 0 : Math.floor(time * 9 + toy.id) % 4).draw(context, toy.x - (flip ? 22 : 18), toy.y - 26 - hop, { flip });
  // Chave de corda girando.
  const kx = toy.x + (flip ? 14 : -14), w = Math.abs(Math.sin(time * 10 + toy.id)) * 6;
  px(context, INK, kx - w - 1, toy.y - 9 - hop, w * 2 + 3, 8); px(context, R.steel[4], kx - w, toy.y - 8 - hop, w * 2 + 1, 6); px(context, R.steel[2], kx - 1, toy.y - 6 - hop, 3, 2); px(context, "#ffffff", kx - w, toy.y - 8 - hop, w, 1);
  if (Math.floor(time * 6 + toy.id) % 3 === 0) crackle(context, toy.x, toy.y - 10 - hop, time + toy.id, 3, 15);
}

function drawBeam(context, beam, time) {
  const x = mid(beam.x), y = mid(beam.y);
  if (!beam.hit) {
    // Luminária flutuando em cima do alvo, cada vez mais acesa.
    const lamp = sculpt(`fair-lamp:${(beam.x + beam.y) % 5}`, 36, 46, (s) => paperLamp(s, 18, 20, 13, PAPER[(beam.x + beam.y) % 5], true)), height = 54 - beam.warn * 8 + Math.sin(time * 4 + beam.x) * 3;
    fallShadow(context, x, y + 4, beam.warn); glow(context, x, y - height, 26 + beam.warn * 22, "#ffd35a", 0.3 + beam.warn * 0.4); lamp.draw(context, x - 18 + (beam.warn > 0.7 ? Math.sin(time * 60) * 2 : 0), y - height - 20);
    return;
  }
  const fade = 1 - beam.strike;
  glow(context, x, y, 70, "#fff0a0", 0.8 * fade);
  for (const [k, tile] of beam.tiles.entries()) { px(context, `rgba(255,240,170,${(0.5 * fade).toFixed(2)})`, tile.x * T + 2, tile.y * T + 2, T - 4, T - 4); if (k) bolt(context, x, y, mid(tile.x) + (tile.x - beam.x) * 14, mid(tile.y) + (tile.y - beam.y) * 14, k, time, R.gold[3]); }
  bolt(context, x + 8, y - 130, x, y, 9, time, R.gold[3]);
}

// ------------------------------------------------------------------ Gambiarrão

const WIRES = [RUBBER, CABLE_RAMPS.toys, CABLE_RAMPS.popcorn, RUBBER, CABLE_RAMPS.lanterns, CABLE_RAMPS.toys, R.iron];
const SPINS = 12;
/**
 * A bola de fios: laços de extensão enrolados numa esfera de verdade, girados `spin` doze avos de volta em torno do
 * eixo horizontal ("y", rola para cima e para baixo) ou vertical ("x", rola para os lados).
 */
const tangleBall = (radius, axis, spin) => sculpt(`fair-tangle:${radius}:${axis}:${spin}`, radius * 2 + 16, radius * 2 + 16, (s) => {
  const c = radius + 8, turn = (spin / SPINS) * Math.PI * 2, cos = Math.cos(turn), sin = Math.sin(turn);
  s.ball(c, c, radius, radius, R.iron, { shine: false, bias: -0.3 });
  const spots = [];
  const project = (x, y, z) => (axis === "x" ? [x * cos + z * sin, y, z * cos - x * sin] : [x, y * cos + z * sin, z * cos - y * sin]);
  for (let w = 0; w < 22; w += 1) {
    const a = hash(w, 1, 8) * Math.PI, b = hash(w, 2, 8) * Math.PI * 2, tilt = (hash(w, 3, 8) - 0.5) * 1.5, ring = Math.sqrt(1 - tilt * tilt);
    const nx = Math.sin(a) * Math.cos(b), ny = Math.sin(a) * Math.sin(b), nz = Math.cos(a), ux = -Math.sin(b), uy = Math.cos(b), vx = ny * 0 - nz * uy, vy = nz * ux, vz = nx * uy - ny * ux;
    const count = Math.round(radius * 5.4);
    for (let i = 0; i < count; i += 1) {
      const q = (i / count) * Math.PI * 2, wob = Math.sin(q * 3 + w) * 0.05, cq = Math.cos(q) * ring, sq = Math.sin(q) * ring;
      const [x, y, z] = project(ux * cq + vx * sq + nx * (tilt + wob), uy * cq + vy * sq + ny * (tilt + wob), vz * sq + nz * (tilt + wob));
      if (z > -0.1) spots.push({ x, y, z: z + (w % 3) * 0.04, w });
    }
  }
  spots.sort((p, q) => p.z - q.z || p.w - q.w);
  // Cada fio: contorno, corpo sombreado pela esfera e um risco de luz.
  for (const layer of [0, 1, 2]) for (let k = layer; k < 3; k += 3) {
    const [from, to] = [[-1, 0.42], [0.42, 0.74], [0.74, 2]][k], band = spots.filter((p) => p.z >= from && p.z < to);
    for (const [r, tone] of [[4, -1], [3, 0], [0, 2]]) for (const p of band) {
      const light = clamp(0.62 - p.x * 0.3 - p.y * 0.34 + (p.z - 0.6) * 0.3), ramp = WIRES[p.w % WIRES.length], color = tone < 0 ? INK : ramp[Math.min(5, Math.floor(light * 5) + tone)], shift = tone === 2 ? -1.4 : 0;
      for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) if (i * i + j * j <= r * r + 0.5) s.px(c + p.x * radius + i + shift, c + p.y * radius + j + shift, color);
    }
  }
  // Lâmpadas coloridas, tomadas e coisas da feira presas no meio dos fios.
  const loot = Array.from({ length: 16 }, (_, i) => { const y = 1 - ((i + 0.5) / 16) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return { i, p: project(Math.cos(a) * r, y, Math.sin(a) * r) }; }).filter(({ p }) => p[2] > 0.05).sort((a, b) => a.p[2] - b.p[2]);
  for (const { i, p: [x, y, z] } of loot) {
    const lx = c + x * (radius + 1), ly = c + y * (radius + 1), k = 0.6 + z * 0.4;
    if (i % 4 === 3) { s.slab(lx - 5 * k, ly - 4 * k, 10 * k, 8 * k, R.cream, { r: 2, light: 0.74 }); s.px(lx - 2, ly, INK).px(lx + 1, ly, INK); }
    else if (i === 6) melonBall(s, lx, ly, 6 * k, 0.1); else if (i === 9) popcornCup(s, lx, ly + 7, 0.8 * k);
    else { s.ball(lx, ly, 4 * k, 4.4 * k, BULBS[i % 5], { bias: 0.16 }); s.px(lx - 1, ly - 2, "#ffffff"); }
  }
});
const plugPiece = (flip) => sculpt(`fair-plug:${flip}`, 26, 24, (s) => { for (const y of [7, 15]) s.slab(flip ? 1 : 17, y, 8, 3, R.gold, { r: 1, light: 0.8 }); s.block(7, 3, 12, 18, R.cream, { top: 6, r: 3 }); s.rect(10, 13, 6, 1, R.cream[1]).rect(10, 16, 6, 1, R.cream[1]); });

function drawTangle(context, stage, time) {
  const { boss } = stage;
  if (!boss.visible) return;
  if (stage.phase === "party") { drawAdapter(context, stage, time); return; }
  const form = boss.form, dizzyNow = boss.state === "hurt", rolling = boss.state === "roll";
  const radius = boss.radius, size = form < 1 ? 0.3 + 0.7 * form : 1;
  const flash = dizzyNow && boss.time < 0.4 && Math.floor(time * 18) % 2 === 0;
  const tremble = boss.stuck ? Math.sin(time * 60) * 3 : boss.state === "aim" ? Math.sin(time * 40) * (1 + boss.warnRatio * 2) : form < 1 ? Math.sin(time * 44) * 3 : 0;
  const hop = rolling ? Math.abs(Math.sin(boss.travel / 20)) * 4 : boss.state === "bump" ? Math.max(0, Math.sin((boss.time / 0.4) * Math.PI)) * 12 * (boss.time < 0.4 ? 1 : 0) : Math.sin(time * 4) * 1.5 + 1.5;
  const x = boss.x + tremble, ground = boss.y + 16, y = ground - radius * size - hop;
  castShadow(context, boss.x, ground - 1, radius * size * 0.96, radius * 0.3, 0.5);
  if (rolling) for (let i = 1; i < 5; i += 1) smoke(context, boss.x - boss.dir.x * i * 17, ground - 6 - boss.dir.y * i * 17, 9 - i, 0.5 - i * 0.09, R.sand);
  glow(context, x, y, radius * 1.9, boss.stuck ? "#ff5a30" : "#7cf6ff", boss.stuck ? 0.6 : 0.3);
  // Braços de extensão com plugues na ponta (recolhidos quando ele rola).
  if (!rolling && form >= 1) for (const side of [-1, 1]) {
    const throwing = boss.state === "throw", swing = throwing ? Math.sin(boss.time * 9 + side) * 16 - 22 : dizzyNow ? 16 : Math.sin(time * 4 + side) * 7;
    const points = Array.from({ length: 13 }, (_, i) => { const p = i / 12; return { x: x + side * (radius * 0.8 + p * 24), y: y + 4 + Math.sin(p * Math.PI) * 9 + swing * p }; }), tip = points[12];
    tube(context, points, () => 3, side < 0 ? RUBBER : CABLE_RAMPS.popcorn);
    plugPiece(side < 0).draw(context, tip.x - 13 + side * 6, tip.y - 12);
    if (!dizzyNow) crackle(context, tip.x + side * 16, tip.y, time + side, 3, 4);
  }
  const axis = boss.dir.x ? "x" : "y", sign = boss.dir.x || boss.dir.y;
  const spin = rolling ? Math.floor((boss.travel / (radius * Math.PI * 2)) * SPINS * 1.2) * sign : form < 1 ? Math.floor(time * 16) : 0;
  const image = tangleBall(radius, axis, ((spin % SPINS) + SPINS) % SPINS);
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.scale(size, size);
  (flash ? solid(image) : image).draw(context, -radius - 8, -radius - 8);
  context.restore();
  if (form >= 1) drawTangleFace(context, boss, x, y, radius, time, { rolling, dizzyNow });
  // Pontas soltas chispando em volta.
  crackle(context, x, y, time, boss.stuck ? 14 : 5, radius + 4, boss.stuck ? [R.gold[3], R.red[3]] : undefined);
  if (boss.stuck) {
    const blink = Math.floor(time * (6 + (1.5 - boss.stuck.fuse) * 10)) % 2;
    disc(context, x, y + radius * 0.1, 10 + blink * 2, blink ? "#ffffff" : "#ff5a30"); TARGET.draw(context, x, y - radius - 8);
    for (let i = 0; i < 40; i += 1) { const a = (i / 40) * Math.PI * 2, r = 48 + blink * 4; px(context, blink ? "#ffe066" : "#ff6b5a", boss.x + Math.cos(a) * r, boss.y + Math.sin(a) * r * 0.86, 3, 3); }
  }
  if (dizzyNow) { impact(context, x, y, boss.time / 0.5, 70); dizzy(context, x, y - radius - 6, time, radius * 0.8); }
}
function drawTangleFace(context, boss, x, y, radius, time, { rolling, dizzyNow }) {
  const k = radius / 34, look = rolling || boss.state === "aim" ? boss.dir : { x: Math.sin(time * 0.9) * 0.7, y: 0.2 }, fx = x + look.x * 7 * k, fy = y + look.y * 5 * k - 2;
  // Vão escuro entre os fios, de onde os olhos acendem.
  disc(context, fx, fy, 25 * k, INK, 14 * k); disc(context, fx, fy, 23 * k, "#241038", 12 * k);
  for (const side of [-1, 1]) {
    const ex = fx + side * 10 * k, ey = fy - 1, r = Math.max(5, 7.4 * k);
    if (dizzyNow) { orb(context, ex, ey, r, R.white); const a = time * 9 * side; for (let i = 0; i < 12; i += 1) px(context, INK, ex + Math.cos(a + i * 0.55) * i * 0.4 * k - 1, ey + Math.sin(a + i * 0.55) * i * 0.4 * k - 1, 2, 2); continue; }
    glow(context, ex, ey, r * 2.4, "#ffc636", 0.6); orb(context, ex, ey, r, boss.stuck ? R.red : R.gold); px(context, INK, ex - 1 + look.x * 3, ey - 2 + look.y * 2, 3, 5); px(context, "#ffffff", ex - r * 0.5, ey - r * 0.55, 2, 2);
    for (let i = 0; i < r * 2 + 2; i += 1) { const fall = (side < 0 ? i : r * 2 + 1 - i) * 0.42; px(context, "#241038", ex - r - 1 + i, ey - r - 2, 1, 2 + fall); px(context, INK, ex - r - 1 + i, ey - r + fall, 1, 2); }
  }
  // Boca de zíper: uma régua de tomadas.
  const mw = 13 * k, my = fy + 14 * k;
  px(context, INK, fx - mw - 2, my - 2, mw * 2 + 4, 9); px(context, "#ead6bc", fx - mw, my, mw * 2, 5); px(context, "#fffdf2", fx - mw, my, mw * 2, 1);
  for (let i = 0; i < 4; i += 1) { const a = fx - mw + 2 + i * (mw / 2); px(context, INK, a, my + 2, 1, 2); px(context, INK, a + 2, my + 2, 1, 2); }
}

/** Fim da festa: sobra só o benjamim "de brinde" da Krant, no meio dos fios desenrolados. */
function drawAdapter(context, stage, time) {
  const { x, y } = stage.boss, p = clamp(stage.phaseTime / 1), hop = Math.abs(Math.sin(p * Math.PI * 2.5)) * 34 * (1 - p);
  if (p < 1) for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2, r = p * 190;
    context.globalAlpha = 1 - p;
    tube(context, Array.from({ length: 10 }, (_, k) => ({ x: x + Math.cos(a + k * 0.13) * (r + k * 5), y: y + Math.sin(a + k * 0.13) * (r + k * 5) * 0.8 - Math.sin(p * Math.PI) * 30 })), () => 3, WIRES[i % WIRES.length]);
    context.globalAlpha = 1;
  }
  castShadow(context, x, y + 14, 15, 5, 0.4);
  sculpt("fair-adapter", 38, 40, (s) => { for (const a of [12, 22]) s.slab(a, 29, 4, 9, R.gold, { r: 1, light: 0.8 }); s.block(5, 5, 28, 26, R.red, { top: 9, r: 5 }); s.slab(9, 16, 20, 12, R.cream, { r: 2, light: 0.8 }); emblem(s, "krant", 19, 22); for (const a of [11, 21]) s.rect(a, 8, 2, 3, INK).rect(a + 4, 8, 2, 3, INK); }).draw(context, x - 19, y - 24 - hop);
  if (Math.floor(time * 3) % 3 === 0) smoke(context, x + 6, y - 28 - ((time * 20) % 14), 5, 0.4, R.slate);
}

// ------------------------------------------------------------------ montagem do quadro

/** Tudo que fica no chão, por baixo dos personagens. */
export function drawFairFloor(context, stage, time) {
  drawCables(context, stage, time);
  if (stage.gather >= 1 && stage.phase !== "party") {
    // Marca de queimado onde ficava o quadro de luz.
    disc(context, mid(6), mid(5) + 4, 26, "rgba(20,8,30,.45)", 16); disc(context, mid(6), mid(5) + 4, 16, "rgba(20,8,30,.45)", 10);
  }
  for (const stall of stage.stalls) if (stall.state === "fixed" || stage.phase === "party") { const x = (stall.x + 1.5) * T, y = (stall.y + 1) * T; glow(context, x, y + 26, 112, "#ffc05a", 0.42); }
  for (const melon of stage.melons) if (!melon.rolling) for (const [i, tile] of melon.tiles.entries()) { warnTile(context, tile, melon.warn, time, "255,96,80"); chevron(context, tile, melon.dir, time, i, "#ffe0a0"); }
  for (const beam of stage.beams) if (!beam.hit) for (const tile of beam.tiles) warnTile(context, tile, beam.warn, time, "255,226,90");
  if (stage.boss.state === "aim") for (const [i, tile] of stage.boss.lane.entries()) { warnTile(context, tile, stage.boss.warnRatio, time, "255,96,80"); chevron(context, tile, stage.boss.dir, time, i, "#ffffff"); }
  for (const drop of stage.drops) { warnTile(context, drop, drop.warn, time, drop.kind === "bulb" ? "255,130,200" : "255,214,110"); fallShadow(context, mid(drop.x), mid(drop.y), drop.warn); }
  for (const shock of stage.shocks) {
    const fade = clamp((shock.life - shock.age) / 0.25), x = mid(shock.x), y = mid(shock.y);
    context.globalAlpha = Math.max(0.15, fade); glow(context, x, y, 30, "#7cf6ff", 0.8); disc(context, x, y + 2, 16, "rgba(34,220,246,.5)", 11); disc(context, x, y + 1, 9, "#e8ffff", 5); crackle(context, x, y, time + shock.x, 5, 9); context.globalAlpha = 1;
  }
}
/** Setinhas correndo no sentido em que a coisa vai rolar. */
function chevron(context, tile, dir, time, index, color) {
  if (Math.floor(time * 9 - index) % 3) return;
  const x = mid(tile.x), y = mid(tile.y);
  for (let k = 0; k < 9; k += 1) for (const side of [-1, 1]) { const a = 5 - k, b = side * k; px(context, INK, x + (dir.x ? dir.x * a : b) - 2, y + (dir.x ? b : dir.y * a) - 2, 5, 5); }
  for (let k = 0; k < 9; k += 1) for (const side of [-1, 1]) { const a = 5 - k, b = side * k; px(context, color, x + (dir.x ? dir.x * a : b) - 1, y + (dir.x ? b : dir.y * a) - 1, 3, 3); }
}

const FX_RAMPS = { melon: [R.red, MELON, R.red], popcorn: [R.cream, R.gold], bulb: [R.pink, R.gold, R.cyan], toy: [R.gold, R.copper, R.steel], crate: [R.wood, R.darkwood, R.red], tangle: [...WIRES], fixed: BULBS };
function drawFx(context, entry) {
  const p = entry.age / entry.life, big = entry.kind === "tangle" || entry.kind === "fixed";
  burst(context, entry.x, entry.y - 6, p, FX_RAMPS[entry.kind], { seed: Math.round(entry.x + entry.y), count: big ? 20 : 10, spread: big ? 96 : 30, rise: big ? 60 : 20 });
  if (big) impact(context, entry.x, entry.y - 10, p, 90);
}

/** Feirantes escondidos na beira da praça, até a barraca de cada um ser consertada. */
const HIDING = { popcorn: [506, 214], toymaker: [14, 262], lanternmaker: [506, 300] };
function drawCrowd(context, stage, time) {
  for (const stall of stage.stalls) {
    if (stall.state === "fixed" || !HIDING[stall.vendor]) continue;
    const [x, y] = HIDING[stall.vendor];
    drawNpc(context, stall.vendor, x, y, time, { scared: !stage.cheer, cheer: stage.cheer });
  }
  // O Zé Caqui torce ao lado da barraca dele até ela acender.
  if (stage.stalls[0].state !== "fixed") drawVendor(context, 14, 176, time, { cheer: stage.cheer, scared: !stage.cheer });
}

/** Personagens, barracas e perigos, de trás para a frente. */
export function drawFairEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  const cast = [
    { y: heroY, draw: drawHero }, { y: mid(FAIR_BOX.y) + 6, draw: () => drawBox(context, stage, time) },
    ...stage.stalls.map((stall) => ({ y: (stall.y + stall.h) * T - 14, draw: () => drawStall(context, stall, stage, time) })),
    ...stage.toys.map((toy) => ({ y: toy.y, draw: () => drawToy(context, toy, time) })),
    ...stage.melons.map((melon) => ({ y: melon.y, draw: () => drawMelon(context, melon, time) })),
    { y: stage.boss.y, draw: () => drawTangle(context, stage, time) },
  ];
  cast.sort((a, b) => a.y - b.y).forEach((entry) => entry.draw());
  drawFront();
  drawCrowd(context, stage, time);
  for (const beam of stage.beams) drawBeam(context, beam, time);
  for (const entry of stage.fx) drawFx(context, entry);
  for (const drop of stage.drops) drawDrop(context, drop, time);
}

// ------------------------------------------------------------------ luzes da festa

const mini = (k, lit) => sculpt(`fair-mini:${k}:${lit}`, 9, 11, (s) => { s.rect(3, 0, 3, 3, R.iron[2]); s.ball(4.5, 6, 3, 3.6, lit ? BULBS[k] : R.iron, { bias: lit ? 0.26 : 0 }); if (lit) s.px(3, 4, "#ffffff"); });
/** Cordão de lampadinhas entre dois pontos; `lit` (0 a 1) diz quantas estão acesas. */
export function lightString(context, a, b, time, { lit = 1, sag = 20, seed = 0, glows = true } = {}) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)), at = (p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) + Math.sin(p * Math.PI) * (sag + Math.sin(time * 1.3 + seed) * 2) });
  for (let i = 0; i <= steps; i += 2) { const p = at(i / steps); px(context, INK, p.x, p.y, 2, 2); }
  const count = Math.max(2, Math.round(steps / 23));
  for (let i = 1; i < count; i += 1) {
    const p = at(i / count), on = hash(i, seed) < lit && (lit >= 1 || hash(i, Math.floor(time * 7) + seed) > 0.16), k = (i + seed) % 5;
    if (on && glows) glow(context, p.x, p.y + 6, 13, BULBS[k][3], 0.5 + Math.sin(time * 3 + i) * 0.14);
    mini(k, on).draw(context, p.x - 4, p.y);
  }
}
const STRINGS = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7]];
/** Na festa, mais dois cordões cruzam a praça de lado a lado, presos no alto das barracas. */
const PARTY_STRINGS = [[[0, 172], [260, 166]], [[260, 166], [520, 172]], [[0, 372], [260, 366]], [[260, 366], [520, 372]]];

/** Anoitecer na feira: escurece com o curto, clareia a cada barraca acesa e termina em festa. */
export function drawFairAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const party = stage.phase === "party", lit = party ? 1 : stage.act === 2 || stage.gather > 0 ? 0.35 : stage.fixed / 4;
  const sky = context.createLinearGradient(0, 0, 0, height), dark = party ? 0.05 : stage.act === 2 || stage.gather > 0 ? 0.26 : 0.24 - stage.fixed * 0.05;
  sky.addColorStop(0, `rgba(40,16,110,${dark.toFixed(3)})`); sky.addColorStop(1, `rgba(255,110,60,${(0.07 + stage.fixed * 0.012).toFixed(3)})`);
  context.fillStyle = sky; context.fillRect(0, 0, width, height);
  const top = (pole) => ({ x: pole.x, y: pole.y - 50 }), now = reducedMotion ? 0 : time;
  for (const [i, [a, b]] of STRINGS.entries()) lightString(context, top(POLES[a]), top(POLES[b]), now, { lit, seed: i * 3, sag: 14 });
  if (party) for (const [i, [a, b]] of PARTY_STRINGS.entries()) lightString(context, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }, now, { lit: clamp(stage.phaseTime / 1.4), seed: 30 + i, sag: 22 });
  if (reducedMotion) return;
  if (party) {
    // Fogos e papel picado.
    for (let i = 0; i < 4; i += 1) {
      const clock = stage.phaseTime * 0.8 + i * 0.27, p = clock % 1, round = Math.floor(clock), x = 70 + hash(i, round) * 380, y = 130 + hash(round, i) * 130, ramp = BULBS[(i + round) % 5];
      for (let k = 0; k < 22; k += 1) { const a = (k / 22) * Math.PI * 2, r = (1 - (1 - p) ** 3) * (k % 2 ? 58 : 38); context.globalAlpha = 1 - p; px(context, k % 3 ? ramp[4] : "#ffffff", x + Math.cos(a) * r, y + Math.sin(a) * r + p * p * 24, 4 - p * 2, 4 - p * 2); }
      context.globalAlpha = 1;
    }
    for (let i = 0; i < 60; i += 1) px(context, BULBS[i % 5][3], (hash(i, 5) * width + Math.sin(time * 2 + i) * 14 + width) % width, (time * (40 + hash(i, 2) * 50) + hash(i, 8) * height) % height, 2 + Math.abs(Math.sin(time * 6 + i)) * 3, 3);
    return;
  }
  // Vaga-lumes e poeirinha quente das luzes.
  for (let i = 0; i < 12; i += 1) { const x = (hash(i, 5) * width + Math.sin(time * 0.6 + i * 2) * 26 + width) % width, y = 60 + ((hash(i, 7) * height - time * (5 + hash(i, 3) * 8)) % (height - 80) + height - 80) % (height - 80), shine = Math.max(0, Math.sin(time * 2 + i * 1.9)); px(context, `rgba(255,220,130,${(shine * 0.8).toFixed(2)})`, x, y, 2, 2); }
}

/** Ícones da lista lateral. */
export const stallIconCanvas = (id) => sculpt(`fair-icon:${id}`, 32, 32, (s) => {
  if (id === "fruit") melonBall(s, 16, 16, 13, 0.1); else if (id === "popcorn") popcornCup(s, 16, 30, 1.6); else if (id === "toys") { toyChick(s, 15, 21); } else paperLamp(s, 16, 15, 10, R.red, true);
}).canvas();

// ------------------------------------------------------------------ Zé Caqui e a feira vista da cidade

const CAQUI = prop("fair-caqui", 34, 28, (s) => { s.drum(17, 11, 14, 15, R.wood, { ry: 4, topRamp: R.darkwood, topLight: 0.3 }); for (let x = 6; x < 30; x += 5) s.px(x, 20, R.wood[5]).px(x + 2, 23, R.wood[1]); pile(s, 8, 8, 4, 2, R.copper, { r: 4, gap: 6, leaf: true, seed: 7 }); });
/** Zé Caqui, o feirante. `calling` acena com os braços e grita por socorro. */
export function drawVendor(context, x, y, time, { attention = false, calling = false, callText = "", talking = false, cheer = false, scared = false, basket: withBasket = false } = {}) {
  const wave = calling && Math.floor(time * 6) % 2;
  if (withBasket) { castShadow(context, x + 30, y + 1, 15, 3.4); CAQUI.draw(context, x + 30, y + 3); }
  const { cx, top } = drawNpc(context, "vendor", x, y, time, { talking, cheer, scared, raised: cheer || (calling && !wave) ? "both" : calling ? "left" : "" });
  if (calling) {
    for (let i = 0; i < 2; i += 1) { const fall = (time * 22 + i * 8) % 14; px(context, "#2a8ad0", cx + (i ? 17 : -19), top + 11 + fall, 2, 4); px(context, "#c2f6ff", cx + (i ? 17 : -19), top + 11 + fall, 1, 2); }
    if (callText) speech(context, cx, top - 12, callText);
  } else if (attention) questMark(context, x, top - 12, time);
}

export const FAIR_VIEW = Object.freeze({ width: CITY_FAIR.w * TILE, height: CITY_FAIR.h * TILE, footX: 0, footY: 0 });
const cityAt = (stall) => ({ x: (stall.x - CITY_FAIR.x) * TILE, y: (stall.y - CITY_FAIR.y) * TILE });
/** Em cima das barracas da cidade: curto-circuito e fumaça antes da missão; vapor e luzinhas depois. */
export function drawCityFair(context, time, { restored = false } = {}) {
  for (const [i, stall] of CITY_STALLS.entries()) {
    const { x, y } = cityAt(stall), frame = Math.floor(time * 8 + i * 3);
    if (restored) {
      for (let k = 0; k < 6; k += 1) if (Math.floor(time * 3 + k + i) % 3 === 0) glow(context, x + 8 + k * 16, y + 22, 9, BULBS[(k + i) % 5][3], 0.6);
      continue;
    }
    if (Math.floor(time * 0.7 + i * 0.37) % 3 !== 0) {
      px(context, "rgba(16,6,40,.3)", x + 4, y + 20, 88, 12);
      if (frame % 4 === 0) bolt(context, x + 6 + hash(frame, i) * 84, y - 2 + hash(i, frame) * 12, x + 6 + hash(frame, i + 5) * 84, y + 30 + hash(i, frame + 2) * 20, frame, time);
      crackle(context, x + 48, y + 30, time + i, 3, 34);
    }
    if (i % 2 === 0) for (let k = 0; k < 3; k += 1) { const rise = (time * 24 + k * 15 + i * 7) % 44; smoke(context, x + 30 + k * 16 + Math.sin(time * 2 + k) * 4, y - 4 - rise, 4 + rise * 0.12, 0.55 * (1 - rise / 44), R.slate); }
  }
}
/** Cordões de luz por cima da feira da cidade: apagados e falhando, ou acesos. */
export function drawCityLights(context, time, { restored = false } = {}) {
  const posts = CITY_POLES.map((pole) => [pole.x - CITY_FAIR.x * TILE, pole.y - CITY_FAIR.y * TILE]);
  for (const [i, [a, b]] of [[0, 1], [1, 2], [3, 4], [4, 5]].entries()) lightString(context, { x: posts[a][0], y: posts[a][1] - 56 }, { x: posts[b][0], y: posts[b][1] - 56 }, time, { lit: restored ? 1 : 0.18, sag: 24, seed: i * 4 });
}
/** Poste dos cordões na cidade, com o pé em (x, y). */
export function drawCityPole(context, x, y) { castShadow(context, x + 3, y, 9, 3, 0.36); pole().draw(context, x - 13, y - 62); }
