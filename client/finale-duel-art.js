// Arte do duelo na cobertura da Torre Krant: piso de mármore negro com o tapete do K, paredes de vidro com a cidade
// acesa lá embaixo, colunas, bustos de ouro e o próprio Krant de smoking, cartola e bengala.
import { BOARD_WIDTH, CRATE, TILE_SIZE, WALL } from "../shared/constants.js";
import { arrow, burst, crackle, disc, dizzy, fallShadow, glow, impact, smoke, warnTile } from "./fx.js";
import { t } from "./i18n/index.js";
import { rect, tone } from "./land-art.js";
import { drawNpc } from "./people.js";
import { speech } from "./plaza-art.js";
import { floor, layer, piece, place } from "./props.js";
import { bigK, coinPiece, safePiece } from "./finale-art.js";
import { DASH_WARN, DUEL_LAYOUT, SAFE_LAND, SAFE_WARN, THROW_WIND } from "./finale-duel-stage.js";
import { INK, R, castShadow, clamp, fbm, hash, noise, sculpt } from "./sculpt.js";

const T = TILE_SIZE;
const NIGHT = ["#0a0730", "#151048", "#241a66", "#432682", "#7a3a92", "#c85e8e", "#ff9c86"];
const MARBLE = ["#0e0a26", "#1a1440", "#28205a", "#3a3076", "#564c98", "#8a82c4"];
const PALE = ["#3a2c6a", "#5a4a92", "#8274b4", "#aa9ed2", "#d2caec", "#f6f2ff"];

/** Ampéria à noite, vista da cobertura (serve também às cutscenes, com outra largura). */
export const cityView = (width, height) => sculpt(`krant-view:${width}:${height}`, width, height, (s) => {
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) s.px(x, y, tone(NIGHT, (y / height) * 0.96 + (fbm(x / 60, y / 9, 3) - 0.5) * 0.16));
  for (let i = 0; i < width / 9; i += 1) s.px(Math.floor(hash(i, 1) * width), Math.floor(hash(i, 2) * height * 0.5), i % 4 ? "#b4a8ee" : "#ffffff");
  s.ball(width * 0.8, height * 0.24, 13, 13, R.cream, { out: null, bias: 0.24 }); for (const [x, y, r] of [[-4, -3, 3], [4, 4, 3.6]]) s.ball(width * 0.8 + x, height * 0.24 + y, r, r, R.cream, { out: null, shine: false, bias: -0.14 });
  const tower = (x, w, h, ramp, light, seed) => {
    s.shape(x, height - h, x + w, height, () => true, (a) => light - ((a - x) / w) * 0.3, ramp, { out: null, grain: 0.03, seed });
    for (let y = height - h + 4; y < height - 1; y += 5) for (let a = x + 3; a < x + w - 3; a += 5) if (hash(a, y, seed) > 0.42) s.rect(a, y, 2, 3, hash(y, a, seed) > 0.8 ? "#7cf6ff" : "#ffd98a");
  };
  for (let i = 0; i * 21 < width + 20; i += 1) tower(i * 21 - 6, 22, height * (0.22 + hash(i, 4) * 0.34), ["#2c1c66", "#382478", "#48308c", "#5c3ea0", "#7450b2", "#9468c4"], 0.62, i);
  for (let i = 0; i * 57 < width; i += 1) tower(i * 57 + hash(i, 9) * 18, 24 + hash(i, 7) * 12, height * (0.34 + hash(i, 8) * 0.3), ["#130c3e", "#1c1350", "#281c66", "#36287c", "#4a3a94", "#6652ae"], 0.52, i + 50);
  // Torre Ampéria com a esfera da bobina.
  const tx = Math.round(width * 0.42); tower(tx, 30, height * 0.62, ["#130c3e", "#1c1350", "#281c66", "#36287c", "#4a3a94", "#6652ae"], 0.6, 90); s.shape(tx + 11, height * 0.2, tx + 19, height * 0.4, () => true, () => 0.6, R.gold, { out: null }); s.ball(tx + 15, height * 0.18, 6, 6, R.cyan, { out: null, bias: 0.16 });
});

/** Rua lá embaixo, vista de cima, nas bordas da cobertura. */
const abyss = (x, y) => { const on = hash(x >> 1, y >> 1, 3) > 0.94 && (Math.floor(x / 9) + Math.floor(y / 9)) % 3; return on ? (hash(x >> 1, y >> 1, 5) > 0.5 ? "#ffd98a" : "#ff8ab4") : tone(NIGHT, 0.06 + noise(x / 12, y / 12, 4) * 0.16 + (x % 27 < 2 || y % 23 < 2 ? 0.14 : 0)); };

const marbleColumn = piece("krant-column", (s) => {
  s.block(6, 52, 36, 16, MARBLE, { top: 6, r: 3, light: 0.7, topLight: 0.95 }); s.drum(24, 6, 11, 50, PALE, { ry: 4 });
  for (const x of [18, 22, 27, 31]) s.rect(x, 14, 1, 38, "rgba(60,40,120,.28)"); for (const y of [5, 50]) s.drum(24, y, 14, 6, R.gold, { ry: 4 });
});
const bust = piece("krant-bust", (s) => {
  s.block(8, 42, 32, 26, MARBLE, { top: 8, r: 3, light: 0.7, topLight: 0.95 }); s.slab(16, 56, 16, 7, R.gold, { r: 1, light: 0.7 });
  s.ball(24, 40, 12, 8, R.gold); s.limb(24, 34, 4, 24, 36, 4, R.gold); s.ball(24, 26, 8, 9, R.gold); s.drum(24, 6, 6.4, 13, R.gold, { ry: 2.4 }); s.ball(24, 19, 11, 2.4, R.gold);
  s.rect(20, 25, 2, 2, R.gold[0]).rect(26, 25, 3, 2, R.gold[0]).rect(20, 29, 9, 2, R.gold[1]);
});
const vase = piece("krant-vase", (s) => {
  for (const [x, y, tx, ty] of [[24, 38, 6, 26], [24, 38, 42, 24], [24, 36, 12, 12], [24, 36, 37, 11], [24, 34, 24, 5]]) { s.limb(x, y, 1.6, (x + tx) / 2, Math.min(y, ty) + 3, 3.4, R.leaf); s.limb((x + tx) / 2, Math.min(y, ty) + 3, 3.4, tx, ty + 5, 1, R.leaf); }
  s.shape(9, 38, 39, 68, (x, y) => Math.abs(x - 24) < 14 - ((y - 50) / 9) ** 2 * 1.5 - Math.max(0, y - 58) * 0.2, (x, y) => 0.92 - (x - 10) / 42 - (y - 38) / 200, R.blue); s.ball(24, 40, 12, 3.4, R.gold); s.ball(24, 40, 9, 2, R.darkwood, { out: null, shine: false }); s.slab(14, 64, 20, 5, R.gold, { r: 1 }); s.slab(11, 50, 26, 3, R.gold, { r: 1, light: 0.76 });
});
const chest = piece("krant-chest", (s) => {
  s.block(5, 38, 38, 30, R.darkwood, { top: 10, r: 4, light: 0.6 }); for (const x of [9, 34]) s.slab(x, 38, 5, 30, R.gold, { r: 1, light: 0.7 });
  for (const [x, y] of [[13, 40], [20, 37], [28, 39], [35, 41], [17, 43], [25, 43], [31, 44]]) s.ball(x, y, 4, 3, R.gold); s.slab(20, 52, 9, 10, R.gold, { r: 2, light: 0.8 }); s.rect(24, 55, 2, 4, INK);
});

/** Moldura dourada das paredes de vidro. */
const frame = sculpt("krant-frame", 520, 96, (s) => {
  s.slab(-4, 76, 528, 14, R.gold, { r: 2, light: 0.72 }); s.slab(-4, 80, 528, 5, R.purple, { r: 1, light: 0.5 }); s.rect(0, 90, 520, 1, INK);
  for (let x = 0; x <= 520; x += 104) { s.slab(x - 5, -4, 10, 84, R.gold, { r: 2, light: 0.66 }); s.rect(x - 2, 0, 2, 76, R.gold[5]); }
  for (let i = 0; i < 5; i += 1) for (const [dx, w, a] of [[20, 10, 0.13], [38, 4, 0.18], [70, 14, 0.09]]) for (let y = 0; y < 76; y += 1) for (let k = 0; k < w; k += 1) s.px(i * 104 + dx + k + Math.round((76 - y) * 0.36), y, `rgba(223,244,255,${a})`);
});

export function paintStatic(context, grid, columns, rows) {
  const width = columns * T, height = rows * T;
  cityView(width, 80).draw(context, 0, 0);
  floor(context, width, height, (x, y) => {
    if (y < 80) return null;
    if (x < 30 || x >= width - 30 || y >= height - 26) return abyss(x, y);
    if (x < 40 || x >= width - 40 || y >= height - 40) { const d = x < 40 ? 40 - x : x >= width - 40 ? x - width + 41 : y - height + 41; return tone(R.gold, d < 2 ? 0.96 : d > 8 ? 0.16 : 0.68 - d * 0.03); }
    // Mármore em xadrez, com veios claros e fio de ouro nas juntas.
    const cx = Math.floor(x / T), cy = Math.floor(y / T), u = x % T, v = y % T, light = (cx + cy) % 2;
    if (u === 0 || v === 0) return R.gold[1];
    const vein = Math.abs(noise(x / 13 + y / 21, y / 11, 5 + cx * 3 + cy) - 0.5) < 0.025;
    // Tapete vermelho com o K no centro.
    const rx = Math.abs(x + 0.5 - width / 2), ry = Math.abs(y + 0.5 - 240);
    if (rx < 58 && ry < 78 && !(rx > 52 && ry > 72)) { const edge = Math.min(58 - rx, 78 - ry); return edge < 2 ? R.gold[2] : edge < 5 ? R.gold[4] : edge < 7 ? R.red[0] : tone(R.red, 0.36 + (noise(x / 2, y / 2, 3) - 0.5) * 0.18 + ((x + y) % 4 ? 0 : 0.06)); }
    return tone(light ? MARBLE : PALE, (light ? 0.44 : 0.2) + (fbm(x / 22, y / 17, 6) - 0.5) * 0.2 + (vein ? 0.17 : 0) + (u < 2 || v < 2 ? 0.12 : 0) - (u > 37 || v > 37 ? 0.1 : 0));
  }, "krant-penthouse");
  sculpt("krant-rug-k", 60, 60, (s) => bigK(s, 0, 0, 10, R.gold[3], R.gold[1])).draw(context, width / 2 - 30, 210);
  layer(context, frame, 0, 0, 0);
  // Sombra da parede no piso.
  rect(context, "rgba(10,4,40,.34)", 40, 91, width - 80, 6);
  for (let y = 2; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) {
    const tile = grid[y * columns + x];
    if (tile === WALL) place(context, DUEL_LAYOUT[y][x] === "#" && (x + y) % 4 === 1 ? bust : marbleColumn, x * T, y * T);
    else if (tile === CRATE) place(context, (x + y) % 3 ? vase : chest, x * T, y * T);
  }
}

// ------------------------------------------------------------------ o que muda a cada quadro

const crackPiece = (seed) => sculpt(`krant-crack:${seed}`, 96, 76, (s) => {
  const cx = 48, cy = 38; for (let i = 0; i < 9; i += 1) { const a = i * 0.7 + seed, points = [[cx, cy]]; for (let k = 1; k < 5; k += 1) points.push([cx + Math.cos(a + (hash(i, k, seed) - 0.5) * 0.7) * k * 11, cy + Math.sin(a + (hash(k, i, seed) - 0.5) * 0.7) * k * 9]); s.path(points, "#e8fbff"); }
  for (const r of [9, 20]) for (let i = 0; i < 9; i += 1) if (hash(i, r, seed) > 0.3) s.line(cx + Math.cos(i * 0.7 + seed) * r, cy + Math.sin(i * 0.7 + seed) * r * 0.82, cx + Math.cos(i * 0.7 + 0.7 + seed) * r, cy + Math.sin(i * 0.7 + 0.7 + seed) * r * 0.82, "#bfeaff");
});

export function drawFloor(context, stage, time, { reducedMotion = false } = {}) {
  const { boss, safes, bombs } = stage, still = reducedMotion ? 0 : time;
  // A cidade viva atrás do vidro: holofotes e o farol da bobina.
  context.save(); context.beginPath(); context.rect(0, 0, 520, 76); context.clip();
  for (const [x, k] of [[90, 1], [330, -1]]) { const a = Math.sin(still * 0.5 + k) * 0.5; context.globalAlpha = 0.09; context.fillStyle = "#fff6c8"; context.beginPath(); context.moveTo(x, 76); context.lineTo(x + a * 130 - 14, -4); context.lineTo(x + a * 130 + 14, -4); context.fill(); }
  context.globalAlpha = 1; glow(context, 233, 14, 26, R.cyan[3], 0.4 + Math.sin(still * 5) * 0.12);
  context.restore();
  for (let i = 0; i < boss.rage * 2 + (boss.hp <= 0 ? 1 : 0); i += 1) crackPiece(i + 1).draw(context, [212, 4, 420, 108, 316][i], 0);
  for (const bomb of bombs) {
    const x = (bomb.x + 0.5) * T, y = (bomb.y + 0.5) * T;
    if (bomb.airborneTtl > 0) warnTile(context, bomb, clamp(1 - bomb.airborneTtl / 0.8), time, "255,198,54");
    else for (let i = 0; i < 18; i += 1) { const a = (i / 18) * 6.283 + still * 2; rect(context, i % 3 ? R.gold[3] : R.gold[5], x + Math.cos(a) * 17 - 1, y + 5 + Math.sin(a) * 13 - 1, 3, 3); }
  }
  for (const safe of safes) if (safe.time >= 0 && !safe.landed) { warnTile(context, safe, clamp(safe.time / SAFE_WARN), time, "255,96,74"); fallShadow(context, (safe.x + 0.5) * T, (safe.y + 0.5) * T + 8, clamp(safe.time / SAFE_WARN)); }
  if (boss.state === "aim") {
    for (const tile of boss.warn) warnTile(context, tile, clamp(boss.time / DASH_WARN), time, "255,96,74");
    boss.warn.forEach((tile, i) => { if ((i + Math.floor(time * 10)) % 3 === 0) arrow(context, (tile.x + 0.5) * T, (tile.y + 0.5) * T, boss.dir, R.red); });
  }
}

const cane = (c, x, y, angle) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(angle); sculpt("krant-cane", 46, 12, (s) => { s.limb(8, 6, 1.6, 42, 6, 1.4, R.iron); s.ball(6, 6, 4.4, 4.4, R.gold); s.ball(43, 6, 2, 2, R.gold, { shine: false }); }).draw(c, -8, -6); c.restore(); };
const TAUNT = { wind: "campaign.duelTauntRain", call: "campaign.duelTauntSafes", aim: "campaign.duelTauntDash", tired: "campaign.duelTauntTired" };

function drawKrant(context, boss, time) {
  const { state, dir } = boss, x = boss.x, y = boss.y + 17, p = state === "leap" ? clamp(boss.time / 0.75) : 0, lift = Math.sin(p * Math.PI) * 62;
  if (state === "leap") castShadow(context, x, y, 13 - lift / 12, 4, 0.36);
  if (boss.guard > 0 && !["leap", "hurt", "beaten"].includes(state) && Math.floor(time * 14) % 3 === 0) return;
  if (state === "beaten") { drawNpc(context, "tycoon", x, y, time, { sit: true, scared: true }); dizzy(context, x, y - 46, time, 17); for (let i = 0; i < 3; i += 1) smoke(context, x - 12 + i * 12, y - 34 - ((time * 26 + i * 13) % 34), 6, 0.5, R.iron); return; }
  if (state === "dash") { for (let i = 1; i < 5; i += 1) { context.globalAlpha = 0.34 - i * 0.07; drawNpc(context, "tycoon", x - dir.x * i * 13, y - dir.y * i * 13, time, { run: dir.x || 0, back: dir.y < 0, shadow: 0 }); } context.globalAlpha = 1; glow(context, x, y - 20, 34, R.gold[3], 0.6); }
  const walking = state === "walk" && boss.target, step = Math.floor(boss.walked / 11);
  const options = state === "wind" ? { raised: "both" } : state === "call" ? { raised: "left" } : state === "hurt" ? { scared: true, raised: "both" } : state === "leap" ? { raised: "both", shadow: 0 }
    : state === "aim" ? { run: 0, back: dir.y < 0 } : state === "dash" || walking ? { run: dir.x, back: dir.y < 0, step: dir.x ? null : step } : {};
  const shake = state === "aim" ? Math.round(Math.sin(time * 60)) : 0;
  if (state !== "leap") { context.save(); context.globalAlpha = 0.5 + Math.sin(time * 5) * 0.2; for (let i = 0; i < 26; i += 1) { const a = (i / 26) * 6.283 - time; rect(context, i % 2 ? R.gold[4] : R.red[3], x + Math.cos(a) * 19 - 1, y + Math.sin(a) * 7 - 1, 3, 2); } context.restore(); }
  const { headY } = drawNpc(context, "tycoon", x + shake, y - lift, time, options);
  if (state === "hurt") { if (Math.floor(time * 16) % 2) { context.save(); context.globalCompositeOperation = "lighter"; glow(context, x, y - 24, 32, "#ffffff", 0.7); context.restore(); } crackle(context, x, y - 22, time, 6, 24); }
  if (state === "aim" || state === "dash") cane(context, x + dir.x * 10, y - 18 + dir.y * 8, Math.atan2(dir.y, dir.x)); else if (!options.raised && state !== "leap") cane(context, x + 13, y - 19, Math.PI / 2 - 0.1);
  if (state === "wind") for (let i = 0; i < 3 + boss.rage; i += 1) { const a = time * 5 + i * 1.6, r = 10 + clamp(boss.time / THROW_WIND) * 12; disc(context, x + Math.cos(a) * r, headY - 26 + Math.sin(a) * 5, 5, INK); disc(context, x + Math.cos(a) * r, headY - 26 + Math.sin(a) * 5, 4, R.gold[3]); disc(context, x + Math.cos(a) * r - 1, headY - 27 + Math.sin(a) * 5, 1, "#ffffff"); }
  if (state === "tired") { dizzy(context, x, headY - 10, time, 14); for (let i = 0; i < 2; i += 1) { const q = (time * 1.4 + i / 2) % 1; rect(context, "#bfeaff", x + (i ? 13 : -15), headY - 4 + q * 14, 2, 4); } }
  if (TAUNT[state] && boss.time < 1.15) speech(context, clamp(x, 110, 410), headY - 24, t(TAUNT[state]), state === "tired" ? "#2a5a8a" : "#a82a3c");
}

export function drawEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  const { boss, safes } = stage, cast = [{ y: heroY, draw: drawHero }], high = boss.state === "leap";
  if (!high) cast.push({ y: boss.y, draw: () => drawKrant(context, boss, time) });
  for (const safe of safes) if (safe.landed) cast.push({ y: (safe.y + 0.6) * T, draw: () => {
    const p = clamp((safe.time - SAFE_WARN) / SAFE_LAND), x = (safe.x + 0.5) * T, y = (safe.y + 1) * T;
    context.globalAlpha = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1; safePiece.draw(context, x - 22, y - 48); context.globalAlpha = 1; impact(context, x, y - 8, p, 34); burst(context, x, y - 16, p, [R.gold, R.gold, R.steel], { seed: safe.x + safe.y, count: 9, spread: 34 });
  } });
  for (const actor of cast.sort((a, b) => a.y - b.y)) actor.draw();
  drawFront();
  if (high) drawKrant(context, boss, time);
  for (const safe of safes) if (!safe.landed && safe.time > SAFE_WARN - 0.38) { const p = clamp((safe.time - SAFE_WARN + 0.38) / 0.38), y = (safe.y + 1) * T - (1 - p * p) * 320; safePiece.draw(context, (safe.x + 0.5) * T - 22, y - 48); for (let i = 0; i < 3; i += 1) rect(context, "#ffffff", (safe.x + 0.2 + i * 0.3) * T, y - 76 - i * 8, 2, 18); }
}

export function drawAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  if (reducedMotion) return;
  // Moedas voando na fúria e brilho do lustre.
  for (let i = 0; i < stage.boss.rage * 5; i += 1) { const p = (time * 0.22 + hash(i, 3)) % 1; context.globalAlpha = 0.7 * (1 - p); coinPiece(Math.floor(time * 8 + i) % 4).draw(context, 50 + hash(i, 4) * (width - 110) + Math.sin(time * 2 + i) * 10, height - 40 - p * 300); }
  context.globalAlpha = 1;
}
export const DUEL_ART = { paintStatic, drawFloor, drawEntities, drawAmbience };
export { BOARD_WIDTH };
