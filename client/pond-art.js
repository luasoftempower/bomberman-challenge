// Arte da missão "Peixes Faiscantes": o lago do Parque de Ampéria numa manhã de sol, os peixes,
// a tina do Guarda Bento e o Bagrão. Tudo esculpido com o traço do jogo (client/sculpt.js).
import { CRATE, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { arrow, crackle, dizzy, fallShadow, glow, impact, orb, ripple, tube, warnTile } from "./fx.js";
import { drawGuard, drawVillager, pixelEllipse } from "./plaza-art.js";
import { cobbleFloor, drawWater, floor, grassFloor, piece, place, woodCrate } from "./props.js";
import { INK, R, castShadow, clamp, noise, sculpt, solid } from "./sculpt.js";

const T = TILE_SIZE;
const OUT = INK;
const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const lerp = (a, b, p) => a + (b - a) * p;

// ------------------------------------------------------------------ parque (camada fixa)

const PAVING = ["#5c4c5c", "#84706c", "#ac9880", "#cebc9a", "#e8dab8", "#fdf5dc"];
const RIM = ["#2c2a4c", "#474a70", "#6c7494", "#96a2b8", "#c4d0da", "#f0f6f4"];
const LAKE = ["#0c3a70", "#115490", "#1874ae", "#2896c8", "#58c2e0", "#d0f8ff"];
const pick = (ramp, light) => ramp[Math.floor(clamp(light, 0, 0.999) * 6)];
const PATH = cobbleFloor(PAVING, { grout: ["#24482e", "#2f5c38", "#3a7040", "#4a8648", "#5c9c50", "#74b45c"], weed: R.grass, size: 20, seed: 3, light: 0.62 });
const LAWN = grassFloor(R.grass, { seed: 4, flowers: 0.75 });
const FLOWERS = [R.pink, R.gold, R.white, R.red];
const flower = (s, x, y, ramp, r = 2) => { for (const [a, b] of [[-r, 0], [r, 0], [0, -r], [0, r]]) s.ball(x + a, y + b, r * 0.8, r * 0.8, ramp, { shine: false, out: ramp[1] }); s.ball(x, y, r * 0.6, r * 0.6, ramp === R.gold ? R.copper : R.gold, { shine: false, out: null }); };

/** Retângulos de água do mapa, um por tanque. */
function pools(grid, columns, rows) {
  const at = (x, y) => grid[y * columns + x] === VOID, found = [];
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) {
    if (!at(x, y) || at(x - 1, y) || at(x, y - 1)) continue;
    let w = 1, h = 1; while (at(x + w, y)) w += 1; while (at(x, y + h)) h += 1;
    found.push({ x, y, w, h });
  }
  return found;
}
/** Borda de pedras arredondada em volta de cada tanque, com a parede molhada e a sombra na água. */
const rim = (grid, columns, rows) => sculpt("pond-rim", columns * T, rows * T, (s) => {
  for (const pool of pools(grid, columns, rows)) {
    const l = pool.x * T, t = pool.y * T, r = l + pool.w * T, b = t + pool.h * T, round = 15;
    for (let y = t; y < b; y += 1) for (let x = l; x < r; x += 1) {
      const dx = Math.min(x - l, r - 1 - x), dy = Math.min(y - t, b - 1 - y), corner = dx < round && dy < round;
      const d = corner ? round - Math.hypot(round - dx, round - dy) : Math.min(dx, dy);
      if (d > 20) continue;
      if (d < 0) { s.px(x, y, PATH(x, y)); continue; }
      const flat = dy < dx, along = flat ? x : y, id = Math.floor(along / 13), wide = 6.4 + hash(id, flat ? t + (y - t < 20) : l + (x - l < 20)) * 2;
      if (d < 1) s.px(x, y, INK);
      else if (d < wide) s.px(x, y, along % 13 === 0 ? RIM[0] : pick(RIM, 0.5 + hash(id, l + t) * 0.18 + (d < 2.6 ? 0.24 : d > wide - 1.8 ? -0.26 : 0) + (noise(x / 3, y / 3, 4) - 0.5) * 0.2 - (y > t + 20 && flat ? 0 : 0.04)));
      else if (d < wide + 1) s.px(x, y, INK);
      else if (y - t < 19 && flat) s.px(x, y, y - t < 13 ? "rgba(16,24,66,.72)" : "rgba(10,34,84,.42)");
      else if (x - l < 14) s.px(x, y, "rgba(10,34,84,.36)");
    }
    // Musgo e florzinhas escapando entre as pedras.
    for (let i = 0; i < pool.w * 2; i += 1) if (hash(i, l + 3) > 0.45) s.foliage(l + 14 + i * 20, b - 4, 4, 2.6, R.moss, { seed: i, clump: 2.2, out: R.moss[0] });
    for (const [x, y] of [[l + 6, t + 24], [r - 7, b - 26]]) { s.foliage(x, y, 4, 4, R.moss, { seed: x, clump: 2.4, out: R.moss[0] }); }
  }
});

/** Cerca viva em volta da praça, com abertura em frente à tina. */
const hedges = (width, height) => sculpt("pond-hedge", width, height, (s) => {
  const bush = (x, y, rx, ry, i) => { s.foliage(x, y, rx, ry, i % 3 ? R.leaf : R.pine, { seed: i + 3, clump: 4 }); if (hash(i, 6) > 0.5) flower(s, x + (hash(i, 2) - 0.5) * 8, y - 2, FLOWERS[i % 4], 1.6); };
  for (let x = 34, i = 0; x < width - 26; x += 15, i += 1) bush(x, 30, 11, 9, i);
  for (let y = 46, i = 60; y < height - 40; y += 14, i += 1) { bush(31, y, 7, 9, i); bush(width - 31, y, 7, 9, i + 40); }
  for (let x = 34, i = 140; x < width - 26; x += 14, i += 1) if (x < 196 || x > 326) bush(x, height - 32, 10, 8, i);
});

const lantern = () => piece("pond-lantern", (s) => {
  s.foliage(24, 58, 19, 11, R.leaf, { seed: 6, clump: 5 });
  s.block(18, 48, 12, 9, R.stone, { top: 4, r: 2 }); s.limb(24, 50, 2.6, 24, 24, 2.2, R.iron); s.ball(24, 38, 3.4, 2.2, R.iron);
  s.slab(14, 7, 20, 18, R.gold, { r: 4, light: 0.92, fall: 0.24 }); s.ball(24, 16, 4, 5.4, R.gold, { out: null, bias: 0.5 }); s.rect(23, 13, 2, 6, "#ffffff"); s.line(18, 8, 18, 24, R.iron[1]).line(29, 8, 29, 24, R.iron[1]);
  s.poly([[10, 8], [24, 0], [38, 8]], R.iron, (x) => 0.85 - (x - 10) / 50); s.slab(12, 23, 24, 5, R.iron, { r: 2, light: 0.7 }); s.ball(24, 1.6, 2.4, 2.2, R.gold);
  for (const [i, [x, y]] of [[11, 56], [35, 60], [38, 53], [17, 64], [29, 65]].entries()) flower(s, x, y, FLOWERS[i % 4], 2.2);
});
const planter = () => piece("pond-planter", (s) => {
  s.shape(7, 42, 41, 69, (x, y) => Math.abs(x - 24) < 16.6 - (y - 42) * 0.18 && y < 68 - ((x - 24) / 16) ** 2 * -0 , (x, y) => { const v = (x - 24) / 16; return (v < -0.72 ? 0.62 : v < -0.25 ? 0.86 : v < 0.3 ? 0.62 : v < 0.7 ? 0.42 : 0.24) - (y - 42) / 160; }, R.copper);
  s.shape(9, 52, 39, 58, (x, y) => Math.abs(y - 55 - Math.sin(x * 0.7) * 1.4) < 1, () => 0.95, R.copper, { out: null });
  s.drum(24, 38, 18, 8, R.copper, { ry: 6 }); s.foliage(24, 34, 19, 13, R.leaf, { seed: 9, clump: 5 });
  for (const [i, [x, y]] of [[12, 32], [22, 25], [34, 29], [18, 40], [30, 39], [40, 37], [27, 32]].entries()) flower(s, x, y, FLOWERS[i % 4], 2.8);
});
const feedCrate = () => piece("pond-feed", (s) => {
  s.put(woodCrate(0, R.wood), 0, 0);
  s.slab(12, 46, 24, 17, R.cream, { r: 2, light: 0.8 }); s.poly([[13, 50], [13, 59], [19, 54.5]], R.blue, 0.6); s.ball(24, 54.5, 7.4, 4.6, R.blue); s.px(28, 53, INK).px(29, 53, INK).px(28, 52, "#ffffff");
  for (const [x, y] of [[15, 34], [21, 32], [28, 34], [33, 33], [24, 36]]) s.ball(x, y, 2.4, 2, R.bark);
});

/** Camada fixa: gramado em volta, caminhos, cerca viva, vasos e lanternas (a água é animada). */
export function drawPondStatic(context, grid, columns, rows) {
  const width = columns * T, height = rows * T;
  floor(context, width, height, (x, y) => {
    const wob = (noise(x / 9, y / 9, 3) - 0.5) * 7, inner = Math.min(x - T, width - T - x, y - T, height - T - y) + wob;
    return inner > -3 || (x > 206 + wob && x < 314 + wob && y > height - 60) ? PATH(x, y) : LAWN(x, y);
  }, "pond");
  const each = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  each((tile, left, top) => { if (tile === WALL || tile === CRATE) castShadow(context, left + 24, top + 35, 21, 7, 0.34); });
  hedges(width, height).draw(context, 0, 0);
  each((tile, left, top, x, y) => {
    if (tile === WALL) place(context, lantern(), left, top);
    else if (tile === CRATE) place(context, hash(x * 5 + 2, y * 11 + 3) > 0.45 ? planter() : feedCrate(), left, top);
  });
}

// ------------------------------------------------------------------ peixes

const FISH_RAMPS = { koi: [R.copper, R.red, R.gold], tetra: [R.blue], puffer: [R.purple] };
/** Peixe nadando para a direita, em 46×34. */
const fishPiece = (type, variant) => sculpt(`pond-fish:${type}:${variant}`, 46, 34, (s) => {
  const ramp = FISH_RAMPS[type][variant], cx = 24, cy = 17;
  if (type === "puffer") {
    for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); if (c > 0.9) continue; s.poly([[cx + c * 11 - d * 2.4, cy + d * 10 + c * 2.4], [cx + c * 11 + d * 2.4, cy + d * 10 - c * 2.4], [cx + c * 17, cy + d * 15]], ramp, 0.8); }
    s.poly([[cx - 11, cy], [cx - 21, cy - 7], [cx - 18, cy], [cx - 21, cy + 7]], R.pink, 0.6);
    s.ball(cx, cy, 13, 12, ramp); s.shape(cx - 12, cy + 2, cx + 13, cy + 13, (x, y) => ((x - cx - 1) / 11.4) ** 2 + ((y - cy) / 11) ** 2 <= 1 && y > cy + 3 + Math.sin(x * 0.4), (x, y) => 0.86 - (y - cy) / 26, R.cream, { out: null });
    for (const [x, y] of [[-6, -6], [0, -9], [-9, 0], [-2, -3], [4, -7]]) s.ball(cx + x, cy + y, 1.6, 1.4, ramp, { bias: -0.4, shine: false, out: null });
    s.ball(cx + 7, cy - 3, 4, 4.2, R.white, { shine: false }); s.rect(cx + 8, cy - 4, 2, 4, INK); s.ball(cx + 12, cy + 4, 2.4, 2.2, R.pink); s.poly([[cx - 3, cy + 3], [cx - 8, cy + 8], [cx + 1, cy + 7]], R.pink, 0.7); s.line(cx + 3, cy - 8, cx + 11, cy - 6, INK);
    return;
  }
  const long = type === "tetra", h = long ? 6.4 : 8;
  s.poly([[cx - 9, cy], [cx - 21, cy - 9], [cx - 17, cy], [cx - 21, cy + 9]], long ? R.red : ramp, (x, y) => 0.8 - (y - cy + 9) / 40);
  s.poly([[cx - 6, cy - h + 2], [cx - 2, cy - h - 6], [cx + 6, cy - h + 1]], long ? R.red : ramp, 0.74); s.poly([[cx - 5, cy + h - 2], [cx - 7, cy + h + 4], [cx + 1, cy + h - 1]], long ? R.red : ramp, 0.5);
  s.shape(cx - 13, cy - 10, cx + 18, cy + 10, (x, y) => { const v = (x - cx + 13) / 30; return v >= 0 && v <= 1 && Math.abs(y - cy) <= h * Math.sin(Math.min(1, v * 1.06 + 0.05) * Math.PI) ** 0.62; }, (x, y) => 0.72 - (y - cy) / (h * 2.6), ramp);
  const patch = (a, b, r, k, light) => s.shape(cx + a - r, cy + b - r, cx + a + r, cy + b + r, (x, y) => ((x - cx - a) / r) ** 2 + ((y - cy - b) / (r * 0.8)) ** 2 <= 1 + Math.sin(x * 1.3) * 0.16 && Math.abs(y - cy) < h * Math.sin(clamp((x - cx + 13) / 30) * Math.PI) ** 0.62 - 0.8, light, k, { out: null });
  if (long) { s.shape(cx - 11, cy - 4, cx + 12, cy + 1, (x, y) => Math.abs(y - cy + 1.6 - Math.sin((x - cx) * 0.12)) < 1.4, () => 0.8, R.cyan, { out: null }); patch(-3, 5, 7, R.red, () => 0.6); }
  else { patch(-2, -2, 5.6, R.white, (x, y) => 0.86 - (y - cy + 6) / 24); patch(-10, 1, 4, R.white, () => 0.72); patch(9, 5, 5.4, R.white, () => 0.7); }
  for (let i = 0; i < 4; i += 1) s.px(cx - 5 + i * 3, cy + 2, ramp[1]).px(cx - 4 + i * 3, cy + 3, ramp[1]);
  s.poly([[cx + 3, cy + 2], [cx - 2, cy + 7], [cx + 5, cy + 6]], long ? R.cyan : ramp, 0.9); s.line(cx + 6, cy - 4, cx + 5, cy + 4, ramp[1]);
  s.ball(cx + 11, cy - 2, 2.8, 2.8, R.white, { shine: false }); s.rect(cx + 11, cy - 3, 2, 2, INK); s.px(cx + 16, cy + 2, INK).px(cx + 15, cy + 3, INK);
});

export const drawSparks = crackle;
const fishImage = (entry) => fishPiece(entry.type, entry.type === "koi" ? (entry.id - 1) % 3 : 0);

function paintFish(context, entry, x, y, { angle = 0, scale = 1, alpha = 1, white = false } = {}) {
  const image = fishImage(entry);
  context.save();
  context.globalAlpha = alpha;
  context.translate(Math.round(x), Math.round(y));
  context.rotate(angle);
  context.scale(entry.flip * scale, scale);
  (white ? solid(image) : image).draw(context, -image.width / 2, -image.height / 2);
  context.restore();
}

/** Ícone do peixe para a lista lateral. */
export const fishIconCanvas = (index, type) => fishImage({ id: index + 1, type }).canvas();

const drawRing = (context, x, y, r, alpha) => ripple(context, x, y, r, alpha, "#e2faff");

// ------------------------------------------------------------------ água, avisos e correntes (por baixo do jogador)

export const dangerTile = warnTile;

const lily = (lotus) => sculpt(`pond-lily:${lotus}`, 40, 34, (s) => {
  s.shape(3, 11, 34, 31, (x, y) => ((x - 18) / 15) ** 2 + ((y - 21) / 9) ** 2 <= 1 && !(x > 18 && Math.abs(y - 20 + (x - 18) * 0.2) < (x - 18) * 0.2), (x, y) => 0.7 - (x - 4) / 70 - (y - 12) / 50, R.leaf);
  for (const [a, b] of [[6, 18], [8, 26], [17, 29], [27, 27], [19, 13]]) s.line(18, 21, a, b, R.leaf[2]);
  if (!lotus) { s.ball(24, 16, 2.6, 2.2, R.moss); return; }
  for (const [a, w] of [[-9, 4], [9, 4], [-5, 5], [5, 5], [0, 5]]) s.poly([[17 + a * 0.3 - w * 0.6, 21], [17 + a, 10 - (9 - Math.abs(a)) * 0.6], [17 + a * 0.3 + w * 0.6, 21]], R.pink, (x, y) => 0.95 - (y - 6) / 30);
  s.ball(17, 19, 4, 2.6, R.gold);
});
function drawLilies(context, stage, time) {
  const pads = [[2.4, 2.4, 0], [10.6, 3.5, 1], [2.5, 8.5, 1], [10.4, 7.5, 0]];
  if (stage.act === 1) pads.push([4.6, 6.4, 1], [8.4, 4.6, 0], [6.5, 6.5, 0]);
  for (const [tx, ty, lotus] of pads) {
    const x = tx * T + Math.round(Math.sin(time + tx) * 2), y = ty * T + Math.round(Math.cos(time * 0.8 + ty) * 1.5);
    pixelEllipse(context, x + 1, y + 4, 15, 8, "rgba(8,30,80,.4)");
    lily(lotus).draw(context, x - 18, y - 21);
  }
}

/** Sombra do Bagrão nadando no lago. */
function drawCatfishShadow(context, x, y, angle, alpha, time) {
  context.save();
  context.translate(Math.round(x), Math.round(y));
  if (Math.cos(angle) < 0) context.scale(-1, 1);
  context.globalAlpha = alpha;
  const wag = Math.round(Math.sin(time * 5) * 5);
  pixelEllipse(context, 0, 0, 42, 19, "#0b3450");
  pixelEllipse(context, 26, 0, 24, 17, "#0b3450");
  pixelEllipse(context, -44, wag / 2, 16, 8, "#0b3450");
  pixelEllipse(context, -58, wag - 8, 9, 7, "#0b3450"); pixelEllipse(context, -58, wag + 8, 9, 7, "#0b3450");
  // A bateria brilhando na barriga.
  const glow = 0.5 + Math.sin(time * 6) * 0.3;
  pixelEllipse(context, 0, 0, 13, 9, `rgba(255,225,77,${glow.toFixed(2)})`);
  context.restore();
}

function drawCurrent(context, boss, time) {
  const { lane } = boss, inhaling = boss.state === "inhale";
  for (const tile of lane.tiles) {
    const left = tile.x * T, top = tile.y * T;
    if (!inhaling) dangerTile(context, tile, boss.warnRatio, time, "79,200,255");
    else px(context, "rgba(98,190,240,.32)", left, top, T, T);
    // Risquinhos correndo para a boca.
    const speed = inhaling ? 90 : 34;
    for (let i = 0; i < 4; i += 1) {
      const travel = T - ((time * speed + i * 11 + tile.x * 7 + tile.y * 13) % T), side = 6 + i * 9;
      if (lane.dir.x) px(context, i % 2 ? "#ffffff" : "#c2ecff", lane.dir.x > 0 ? left + travel : left + T - travel, top + side, inhaling ? 12 : 6, 2);
      else px(context, i % 2 ? "#ffffff" : "#c2ecff", left + side, lane.dir.y > 0 ? top + travel : top + T - travel, 2, inhaling ? 12 : 6);
    }
  }
  if (inhaling) {
    const first = lane.tiles[0];
    dangerTile(context, first, 0.9, time, "255,80,90");
  }
}

export function drawPondFloor(context, grid, columns, rows, stage, time, { reducedMotion = false } = {}) {
  const now = reducedMotion ? 0 : time;
  const shaking = stage.phase === "rumble";
  drawWater(context, grid, columns, rows, now, { ramp: LAKE, seed: 12, light: 0.46 });
  if (stage.act === 2 || shaking) {
    // Água escura e carregada no lago grande.
    px(context, `rgba(14,20,70,${shaking ? Math.min(0.4, stage.phaseTime * 0.15).toFixed(2) : "0.4"})`, 4 * T + 6, 4 * T + 10, 5 * T - 12, 3 * T - 16);
    if (Math.floor(time * 5) % 3 === 0) drawSparks(context, (4.8 + hash(Math.floor(time * 5), 2) * 3.4) * T, (4.6 + hash(3, Math.floor(time * 5)) * 1.8) * T, time, 2, 6);
  }
  rim(grid, columns, rows).draw(context, 0, 0);
  drawLilies(context, stage, now);
  for (const entry of stage.fish) {
    if (!["swim", "warn"].includes(entry.state)) continue;
    const warn = entry.state === "warn";
    pixelEllipse(context, entry.x + 3, entry.y + 9, 13, 5, "rgba(8,40,70,.35)");
    paintFish(context, entry, entry.x + (warn ? Math.sin(time * 44) * 1.5 : 0), entry.y + Math.sin(time * 3 + entry.id) * 2, { scale: 0.82, alpha: warn ? 1 : 0.86 });
    if (warn) { drawRing(context, entry.x, entry.y, 14 + ((time * 26) % 12), 0.8); drawSparks(context, entry.x, entry.y, time, 3 + Math.round(entry.warnRatio * 4), 14); }
    else if (Math.floor(time * 3 + entry.id * 1.7) % 5 === 0) drawSparks(context, entry.x, entry.y, time, 2, 10);
  }
  for (const entry of stage.fish) if (entry.state === "warn") for (const tile of entry.leap.tiles) dangerTile(context, tile, entry.warnRatio, time);
  if (stage.boss.visible && stage.boss.state === "lurk") {
    const { angle } = stage.boss;
    const grow = shaking ? Math.min(1, stage.phaseTime / 2) : 1;
    drawCatfishShadow(context, 260 + Math.cos(angle) * 46, 220 + Math.sin(angle) * 22, angle + Math.PI / 2, 0.75 * grow, time);
  }
  if (["warn", "inhale"].includes(stage.boss.state) && stage.boss.active) drawCurrent(context, stage.boss, time);
  for (const line of stage.whisks) if (!line.hit) for (const tile of line.tiles) dangerTile(context, tile, line.warn, time);
  for (const drop of stage.drops) {
    dangerTile(context, drop, drop.warn, time);
    fallShadow(context, (drop.x + 0.5) * T, (drop.y + 0.5) * T, drop.warn);
  }
  for (const shock of stage.shocks) {
    const fade = Math.min(1, (shock.life - shock.age) / 0.2), cx = (shock.x + 0.5) * T, cy = (shock.y + 0.5) * T;
    context.globalAlpha = Math.max(0.15, fade);
    pixelEllipse(context, cx, cy + 3, 18, 13, "rgba(47,136,214,.75)"); pixelEllipse(context, cx - 1, cy + 2, 14, 9, "#62d4f4"); pixelEllipse(context, cx - 3, cy, 7, 3, "#e2ffff");
    drawSparks(context, cx, cy, time + shock.x, 5, 7);
    context.globalAlpha = 1;
  }
  // Onda da virada: uma faixa de espuma que cresce do lago para fora.
  if (stage.waveRatio > 0 && stage.waveRatio < 1) {
    const r = 60 + stage.waveRatio * 260, points = Math.round(r * 3.2), old = context.globalAlpha;
    context.globalAlpha = 1 - stage.waveRatio;
    for (const [shift, color, size] of [[-12, "rgba(40,150,200,.7)", 14], [0, "rgba(88,194,224,.9)", 10], [9, "#ffffff", 5]]) for (let i = 0; i < points; i += 1) { const a = (i / points) * Math.PI * 2, q = r + shift + Math.sin(a * 22 + time * 8) * 4; px(context, color, 260 + Math.cos(a) * q - size / 2, 220 + Math.sin(a) * q * 0.8 - size / 2, size, size); }
    context.globalAlpha = old;
  }
  // Plateia e tina por baixo do jogador, para nunca escondê-lo.
  drawTub(context, stage, time);
  drawAudience(context, stage, time);
}

// ------------------------------------------------------------------ tina, plateia e guarda

function drawTub(context, stage, time) {
  const x = 260, y = 432;
  const saved = stage.fish.filter((entry) => entry.state === "saved");
  const waiting = stage.fish.some((entry) => entry.state === "carried");
  castShadow(context, x + 3, y + 1, 36, 7, 0.36);
  sculpt("pond-tub", 76, 50, (s) => {
    s.drum(38, 9, 33, 37, R.wood, { ry: 9 }); for (let i = 0; i < 9; i += 1) { const a = -0.92 + i * 0.23, tx = 38 + a * 33; s.line(tx, 20 + Math.sqrt(1 - a * a) * 7, tx, 34 + Math.sqrt(1 - a * a) * 9, R.wood[1]); }
    for (const by of [24, 34]) s.shape(4, by - 4, 72, by + 12, (a, b) => { const v = (a - 38) / 33.4; return Math.abs(v) <= 1 && Math.abs(b - by - Math.sqrt(1 - v * v) * 8) < 2; }, (a) => 0.9 - Math.abs(a - 26) / 60, R.steel);
    s.shape(9, 10, 67, 26, (a, b) => ((a - 38) / 28) ** 2 + ((b - 18) / 6.6) ** 2 <= 1, (a, b) => 0.4 + noise(a / 6, b / 2, 3) * 0.4, LAKE); s.line(22, 15, 34, 14, LAKE[5]).line(44, 21, 52, 20, LAKE[5]);
  }).draw(context, x - 38, y - 40);
  saved.forEach((entry, index) => {
    const fx = x - 21 + index * 10.5, bob = Math.sin(time * 2.4 + index) * 2;
    context.save();
    context.beginPath(); context.rect(x - 32, y - 60, 64, 39); context.clip();
    paintFish(context, { ...entry, flip: index % 2 ? -1 : 1 }, fx, y - 25 + bob, { scale: 0.6, angle: (index % 2 ? 1 : -1) * 0.5 });
    context.restore();
  });
  if (waiting) {
    // Seta mostrando onde entregar.
    const ay = 374 + Math.round(Math.abs(Math.sin(time * 5)) * 6), ax = 260;
    dangerTile(context, stage.tub, 0.3, time, "125,255,207");
    arrow(context, ax, ay, { x: 0, y: 1 }, R.teal);
  }
}

function drawAudience(context, stage, time) {
  const scared = stage.phase === "rumble" || (stage.act === 2 && !stage.cheer);
  for (const [id, x, y] of [["kid", 14, 176], ["elder", 14, 318], ["student", 506, 176], ["jogger", 506, 318]]) drawVillager(context, id, x, y, time, { scared, cheer: stage.cheer });
  const blowing = stage.phase === "playing" && stage.phaseTime < 1.2;
  drawGuard(context, 200, 438, time, { whistle: blowing || stage.phase === "rumble", cheer: stage.cheer, salute: stage.phase === "freed" });
}

// ------------------------------------------------------------------ Bagrão fora d'água

const CATFISH = {
  wild: ["#16163e", "#252a5c", "#3a4680", "#5668a4", "#869ccc", "#cadcf4"],
  calm: ["#17305e", "#24507e", "#3c78a0", "#62a2be", "#98ccd8", "#dcf6f4"],
};
/** Corpo do Bagrão: cabeçorra larga, barbatana espinhuda e barriga clara. Origem em (65, 20). */
const catfishBody = (calm) => sculpt(`catfish:${calm}`, 130, 110, (s) => {
  const ramp = calm ? CATFISH.calm : CATFISH.wild, cx = 65, top = 20;
  s.poly([[cx - 20, top + 8], [cx - 15, top - 12], [cx - 6, top - 5], [cx + 1, top - 18], [cx + 8, top - 6], [cx + 17, top - 12], [cx + 22, top + 8]], R.pink, (x, y) => 0.85 - (x - cx + 20) / 80); for (const x of [-11, 1, 13]) s.line(cx + x, top - 8, cx + x, top + 4, R.pink[1]);
  for (const side of [-1, 1]) s.poly([[cx + side * 40, top + 46], [cx + side * 62, top + 40], [cx + side * 60, top + 54], [cx + side * 63, top + 66], [cx + side * 40, top + 66]], R.pink, side < 0 ? 0.7 : 0.46);
  s.ball(cx, top + 40, 48, 39, ramp, { power: 2.3 });
  s.ball(cx, top + 66, 40, 20, R.cream, { shine: false, out: ramp[1] });
  for (const [x, y, r] of [[-34, 30, 4], [-22, 10, 4.6], [28, 12, 3.6], [18, 5, 3], [40, 34, 4], [2, 12, 3], [-40, 42, 2.8], [-10, 22, 2.4], [12, 25, 2.6]]) s.ball(cx + x, top + y, r, r * 0.8, ramp, { bias: -0.36, shine: false, out: null });
  for (const side of [-1, 1]) for (let i = 0; i < 3; i += 1) s.path([[cx + side * (43 - i * 4), top + 36], [cx + side * (39 - i * 4), top + 43], [cx + side * (41 - i * 4), top + 50]], ramp[1]);
  s.px(cx - 6, top + 36, INK).px(cx - 5, top + 36, INK).px(cx + 5, top + 36, INK).px(cx + 6, top + 36, INK);
});

function drawCatfish(context, stage, time) {
  const { boss } = stage;
  const freed = stage.phase === "freed", emerging = stage.phase === "rumble" && stage.phaseTime > 2.2;
  if (!emerging && !freed && (!boss.active || boss.state === "lurk")) return;
  const dir = freed || emerging || ["spit", "whisk"].includes(boss.state) ? { x: 0, y: 0 } : boss.lane.dir;
  const intro = emerging ? Math.min(1, (stage.phaseTime - 2.2) / 0.5) : Math.min(1, boss.time / 0.3);
  const leaving = boss.state === "close" ? Math.min(1, boss.time / 0.6) : ["spit", "whisk"].includes(boss.state) ? Math.max(0, (boss.time - 1.1) / 0.4) : boss.state === "hurt" && !freed ? Math.max(0, (boss.time - 1.8) / 0.4) : 0;
  const rise = Math.max(0, boss.state === "warn" ? intro * 0.55 : ["inhale", "gulp", "hurt"].includes(boss.state) ? 1 - leaving : intro - leaving);
  const shake = boss.state === "hurt" && boss.time < 0.7 && !freed ? Math.sin(time * 60) * 4 : 0;
  const cx = Math.round(260 + dir.x * 62 + shake), water = Math.round(238 + dir.y * 30);
  const open = boss.state === "inhale" ? 1 : boss.state === "warn" ? 0.25 + Math.sin(time * 14) * 0.1 : boss.state === "spit" && boss.time < 0.6 ? 0.6 : emerging ? 0.8 : 0;
  const puffed = boss.state === "gulp" ? 1 + Math.sin(time * 26) * 0.05 + boss.time * 0.18 : 1;
  const dizzyNow = boss.state === "hurt" && !freed;
  const flash = dizzyNow && boss.time < 0.4 && Math.floor(time * 16) % 2 === 0;
  // Só aparece o que está acima da linha da água.
  context.save();
  context.beginPath(); context.rect(cx - 110, water - 130, 220, 130); context.clip();
  const top = water - Math.round(66 * rise);
  const w = 48 * puffed;
  const body = catfishBody(freed), whiskerRamp = freed ? CATFISH.calm : CATFISH.wild;
  for (const side of [-1, 1]) for (const [k, len] of [[0, 50], [1, 34]]) {
    const points = Array.from({ length: Math.round(len / 3) }, (_, i) => ({ x: cx + side * (w - 14 + i * 3), y: top + 42 + k * 9 + Math.sin(time * 4 + i * 0.45 + k) * i * 0.5 - i * 0.6 })), tip = points[points.length - 1];
    tube(context, points, (i) => 4 - (i / points.length) * 2.2, whiskerRamp, { flash });
    if (!freed) { orb(context, tip.x, tip.y, 3, R.gold); drawSparks(context, tip.x, tip.y, time + k, 2, 3); }
  }
  context.save();
  context.translate(cx, top + 40); context.scale(puffed, puffed);
  (flash ? solid(body) : body).draw(context, -65, -60);
  context.restore();
  // Boca enorme.
  const mw = 26 + open * 10, mh = 3 + open * 21, my = top + 46;
  if (open > 0) {
    orb(context, cx, my, mw + 5, R.pink, mh + 5); pixelEllipse(context, cx, my, mw + 1, mh + 1, OUT); pixelEllipse(context, cx, my, mw, mh, "#5a0f34"); pixelEllipse(context, cx, my + 2, mw * 0.72, mh * 0.68, "#240820");
    for (let i = -3; i <= 3; i += 1) if (mh > 8) { const tx = cx + i * mw * 0.24, ty = my - mh * Math.sqrt(1 - (i * 0.24) ** 2); px(context, "#fffdf2", tx - 2, ty, 4, 3); px(context, "#fffdf2", tx - 1, ty + 3, 2, 2); }
    if (boss.state === "inhale") for (let i = 0; i < 3; i += 1) { const r = 1 - ((time * 1.8 + i / 3) % 1); for (let k = 0; k < 26; k += 1) { const a = time * 3 + k * 0.17; px(context, `rgba(194,236,255,${(0.9 * r).toFixed(2)})`, cx + Math.cos(a) * mw * r, my + Math.sin(a) * mh * r, 2, 2); } }
    glow(context, cx, my + mh * 0.4, 14, "#ffe14d", 0.8); px(context, "#ffe676", cx - 5, my + mh * 0.25, 10, 4); px(context, "#ffffff", cx - 4, my + mh * 0.25, 4, 1); // o brilho da bateria lá no fundo
  } else {
    const bend = freed ? 5 : -5;
    for (let i = -27; i <= 27; i += 1) { const y = my + (1 - (i / 27) ** 2) * bend; px(context, OUT, cx + i, y, 1, 3); px(context, "rgba(255,255,255,.35)", cx + i, y + 3, 1, 1); }
  }
  if (freed) for (const side of [-1, 1]) pixelEllipse(context, cx + side * 33, top + 42, 6, 3, "rgba(255,120,150,.65)");
  // Olhos separados.
  for (const side of [-1, 1]) {
    const ex = cx + side * 30, ey = top + 22;
    if (freed) { orb(context, ex, ey, 9, CATFISH.calm); for (let i = -5; i <= 5; i += 1) px(context, OUT, ex + i, ey + 1 - (1 - (i / 5) ** 2) * 4, 1, 2); continue; }
    orb(context, ex, ey, 9, dizzyNow ? R.white : R.gold);
    if (dizzyNow) { const a = time * 9 * side; for (let k = 0; k < 14; k += 1) px(context, OUT, ex + Math.cos(a + k * 0.5) * k * 0.45 - 1, ey + Math.sin(a + k * 0.5) * k * 0.45 - 1, 2, 2); }
    else { px(context, OUT, ex - 1, ey - 5, 3, 11); px(context, "#ffffff", ex - 4, ey - 4, 3, 3); for (let i = 0; i < 18; i += 1) { const fall = (side < 0 ? i : 17 - i) * 0.4; px(context, CATFISH.wild[2], ex - 9 + i, ey - 11, 1, 4 + fall); px(context, OUT, ex - 9 + i, ey - 7 + fall, 1, 2); } }
  }
  context.restore();
  // Espuma em volta de onde ele sai da água.
  for (let i = -62; i <= 62; i += 2) { const lift = Math.sin(time * 5 + i * 0.22) * 2 - (1 - (i / 62) ** 2) * 4; px(context, "#58c2e0", cx + i, water - lift, 2, 4); px(context, "#ffffff", cx + i, water - lift - 3, 2, 4); if (hash(i + 70, Math.floor(time * 6)) > 0.82) px(context, "#ffffff", cx + i, water - lift - 7, 2, 2); }
  if (boss.state === "gulp") drawSparks(context, cx, top + 42, time, 12, 56 + boss.time * 12);
  if (dizzyNow) { impact(context, cx, top + 40, boss.time / 0.45, 60); dizzy(context, cx, top - 6, time, 32); }
  if (freed) drawFreedBattery(context, stage.phaseTime, time);
}

/** A bateria da Krant cuspida: sobe, gira e apaga do lado do guarda. */
function drawFreedBattery(context, elapsed, time) {
  const p = Math.min(1, elapsed / 1.3);
  const x = lerp(260, 322, p), y = lerp(200, 380, p) - Math.sin(p * Math.PI) * 120;
  context.save();
  context.translate(Math.round(x), Math.round(y));
  if (p < 1) context.rotate(p * Math.PI * 4);
  sculpt("krant-battery", 40, 56, (s) => {
    s.drum(12, 3, 5, 9, R.steel, { ry: 2 }); s.drum(28, 3, 5, 9, R.gold, { ry: 2 }); s.block(4, 9, 32, 44, R.red, { top: 9, r: 4 });
    s.slab(9, 25, 22, 19, R.cream, { r: 2, light: 0.8 }); s.rect(14, 28, 3, 13, R.red[2]); s.poly([[18, 34], [23, 28], [27, 28], [21, 34.5], [27, 41], [23, 41]], R.red, 0.45, { out: null }); s.rect(7, 12, 5, 2, R.red[5]);
  }).draw(context, -20, -30);
  context.restore();
  if (p < 1) drawSparks(context, x, y, time, 6, 20);
}

export function drawPondEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  // Fila de profundidade: o Bagrão e os peixes no chão passam atrás ou na frente do jogador.
  const flops = stage.fish.filter((entry) => entry.state === "flop").map((entry) => ({ y: entry.y, draw: () => drawFlop(context, entry, time) }));
  [{ y: 246, draw: () => drawCatfish(context, stage, time) }, { y: heroY, draw: drawHero }, ...flops].sort((a, b) => a.y - b.y).forEach((entry) => entry.draw());
  drawFront();
  for (const line of stage.whisks) {
    if (!line.hit) continue;
    // Bigode estalando pelo caminho, do lago para fora.
    const reach = Math.min(1, line.strike * 3), first = line.tiles[0], last = line.tiles[line.tiles.length - 1];
    const dx = Math.sign(last.x - first.x) || (line.side === "left" ? -1 : line.side === "right" ? 1 : 0), dy = dx ? 0 : line.side === "up" ? -1 : 1;
    const length = line.tiles.length * T * reach, sx = (first.x + 0.5) * T - dx * 24, sy = (first.y + 0.5) * T - dy * 24;
    for (const tile of line.tiles) px(context, "rgba(255,240,140,.35)", tile.x * T, tile.y * T, T, T);
    const lash = Array.from({ length: Math.ceil(length / 4) + 1 }, (_, i) => { const wave = Math.sin(i * 0.48 + time * 30) * 6; return { x: sx + dx * i * 4 + (dy ? wave : 0), y: sy + dy * i * 4 + (dx ? wave : 0) }; });
    tube(context, lash, (i) => 5.4 - (i / lash.length) * 2.4, CATFISH.wild);
    const end = lash[lash.length - 1]; orb(context, end.x, end.y, 5, R.gold);
    drawSparks(context, sx + dx * length, sy + dy * length, time, 7, 8);
  }
  for (const drop of stage.drops) {
    const p = drop.warn, x = lerp(260, (drop.x + 0.5) * T, p), y = lerp(200, (drop.y + 0.5) * T, p) - Math.sin(p * Math.PI) * 110;
    orb(context, x, y, 8, R.blue, 9); drawSparks(context, x, y, time + drop.x, 3, 8);
  }
  for (const entry of stage.fish) {
    const bubble = entry.type === "puffer" && entry.hp > 1 ? 1.3 : 1;
    if (entry.state === "leap") {
      pixelEllipse(context, entry.x, entry.y + 8, 13, 5, "rgba(10,20,50,.4)");
      const y = entry.y - entry.height - 4;
      if (entry.hitBy === false || entry.hp > 0) drawSparks(context, entry.x, y, time, 7, 15);
      paintFish(context, entry, entry.x, y, { angle: Math.sin(time * 16) * 0.25, scale: bubble * 1.1, white: entry.flash > 0 && Math.floor(time * 20) % 2 === 0 });
    } else if (entry.state === "slip") paintFish(context, entry, entry.x, entry.y - entry.height, { angle: time * 9 });
    else if (entry.state === "carried" && stage.player.alive) {
      // No colo, acima da cabeça.
      // (na fileira de cima ele desce um pouco, para não sumir atrás do placar).
      const y = Math.max(52, stage.player.y - 40);
      paintFish(context, entry, stage.player.x, y + Math.sin(time * 12) * 2, { angle: Math.sin(time * 10) * 0.16 });
      drawBreath(context, stage.player.x, y - 18, entry.breathRatio, time);
    }
  }
}

function drawFlop(context, entry, time) {
  const hop = Math.abs(Math.sin(time * 9 + entry.id)) * 7;
  castShadow(context, entry.x, entry.y + 9, 16, 5, 0.36);
  paintFish(context, entry, entry.x, entry.y - hop, { angle: Math.sin(time * 9) * 0.4 });
  drawBreath(context, entry.x, entry.y - 34, entry.breathRatio, time);
  dizzy(context, entry.x, entry.y - 18, time);
}

function drawBreath(context, x, y, ratio, time) {
  const low = ratio < 0.35;
  px(context, OUT, x - 19, y, 38, 8); px(context, "#12304a", x - 17, y + 2, 34, 4);
  px(context, low && Math.floor(time * 8) % 2 ? "#ffffff" : low ? "#ff6b8b" : "#4fd4f4", x - 17, y + 2, 34 * ratio, 4);
}

/** Luz da manhã, pétalas ao vento e o céu que fecha quando o Bagrão aparece. */
export function drawPondAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const dark = stage.phase === "rumble" ? Math.min(1, stage.phaseTime / 2) : stage.phase === "freed" ? Math.max(0, 1 - stage.phaseTime / 1.5) : stage.act - 1;
  const sun = context.createLinearGradient(0, 0, width * 0.7, height);
  sun.addColorStop(0, `rgba(255,240,170,${(0.2 * (1 - dark)).toFixed(3)})`);
  sun.addColorStop(1, `rgba(20,60,110,${(0.08 + dark * 0.1).toFixed(3)})`);
  context.fillStyle = sun;
  context.fillRect(0, 0, width, height);
  if (dark) px(context, `rgba(24,16,70,${(dark * 0.2).toFixed(3)})`, 0, 0, width, height);
  if (reducedMotion) return;
  for (let i = 0; i < 10; i += 1) {
    const x = (time * (14 + hash(i, 2) * 16) + hash(i, 5) * 700) % (width + 40) - 20;
    const y = (time * (9 + hash(i, 4) * 10) + hash(i, 7) * 600) % (height + 40) - 20;
    px(context, i % 2 ? "rgba(255,158,222,.8)" : "rgba(255,244,226,.8)", x + Math.sin(time * 2 + i) * 8, y, 4, 2);
  }
}
