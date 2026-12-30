// Arte da missão "Entregas do Bairro": o céu das casas do sul passando da tarde para a noite, o Bipe, o entulho
// voador, as vespas, o Gavião e o painel do jogo. Mesmo pincel do resto do jogo (sculpt.js), 1 px = 1 unidade.
import { drawArcadeText } from "./arcade-art.js";
import { buildingCanvases, citySprite } from "./city-art.js";
import { DELIVERIES, DROP_Y, FIELD } from "./drone-stage.js";
import { bolt, disc, dizzy, glow, orb, smoke, sparks } from "./fx.js";
import { t } from "./i18n/index.js";
import { asphaltTexture, copyCanvas, grassTexture, makeCanvas, nightGrade, pavingTexture, rect, spread, tone } from "./land-art.js";
import { drawHeart, drawNpc, faceOf, questMark } from "./people.js";
import { speech } from "./plaza-art.js";
import { emblem } from "./props.js";
import { INK, R, castShadow, clamp, fbm, hash, noise, sculpt, solid } from "./sculpt.js";

const { w: W, h: H, ground: GROUND } = FIELD;
const LOOP = 768;
const smoothstep = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const withAlpha = (c, alpha, draw) => { if (alpha <= 0) return; const old = c.globalAlpha; c.globalAlpha = old * Math.min(1, alpha); draw(); c.globalAlpha = old; };

export const COURIER_FACE = faceOf("courier");
/** Drone com uma encomenda, para os ícones da missão. */
export const DRONE_ICON = Object.freeze({
  rows: [
    "sssss.....sssss", "..k.........k..", "..kk.kkkkk.kk..", "...kkYYYYYkk...", "..kYYYYYYYYYk..", "..kYkkkkkkkYk..", "..kYkCCkCCkYk..",
    "..kYkkkkkkkYk..", "...kOOOOOOOk...", "....kkkkkkk....", ".....k...k.....", "...kkkkkkkkk...", "...kwwwRwwwk...", "...kWWWRWWWk...", "...kkkkkkkkk...",
  ],
  colors: { k: INK, s: "#8f9ac0", Y: "#ffc636", O: "#dc9220", C: "#7cf6ff", w: "#d08d4e", W: "#ad673a", R: "#e34c48" },
});

// ------------------------------------------------------------------ céu e horizonte

const SKY = {
  day: ["#3a7cd0", "#4c96e0", "#66b0ea", "#88caf2", "#b0e0f4", "#d8f0ea", "#fbf2d0"],
  dusk: ["#2a1a6a", "#4a2a8c", "#7c3c9e", "#b8509e", "#ea7a90", "#ffaa80", "#ffdc94"],
  night: ["#080628", "#0e0b3c", "#171454", "#221d6c", "#33308c", "#4a46a8"],
};
export const skyPiece = (kind) => sculpt(`drone-sky:${kind}`, W, GROUND, (s) => {
  for (let y = 0; y < GROUND; y += 1) for (let x = 0; x < W; x += 1) s.px(x, y, tone(SKY[kind], (y / GROUND) * 0.94 + (fbm(x / 74, y / 10, 3) - 0.5) * 0.18 + ((x + y) % 2 ? 0.01 : -0.01)));
  if (kind === "dusk") s.ball(470, 226, 34, 34, ["#ffb060", "#ffc86e", "#ffdc82", "#fff0a8", "#fffbd8", "#ffffff"], { out: null, bias: 0.2 });
  if (kind === "day") s.ball(520, 70, 22, 22, ["#ffe08a", "#ffeaa0", "#fff2ba", "#fff8d4", "#fffdee", "#ffffff"], { out: null, bias: 0.3 });
  if (kind === "night") { s.ball(500, 74, 20, 20, R.cream, { out: null, bias: 0.22 }); for (const [x, y, r] of [[-7, -5, 4], [6, 6, 5], [8, -9, 2.6]]) s.ball(500 + x, 74 + y, r, r, R.cream, { out: null, shine: false, bias: -0.14 }); }
});
const CLOUDS = {
  day: ["#7ca4d4", "#9cc0e4", "#c0dcf0", "#def0f8", "#f4fafc", "#ffffff"],
  dusk: ["#6a3a98", "#9a50a8", "#cc6ca6", "#f090a0", "#ffc0a4", "#ffecd0"],
  night: ["#1a1858", "#26246e", "#343488", "#4a4ca4", "#6c72c4", "#9ea8e8"],
};
export const cloudPiece = (kind, variant) => sculpt(`drone-sky-cloud:${kind}:${variant}`, 150, 54, (s) => {
  for (let i = 0; i < 8; i += 1) { const x = 24 + i * 14, r = 8 + Math.sin((i / 7) * Math.PI) * 13 * (0.65 + hash(i, variant) * 0.6); s.ball(x, 42 - r * 0.6, r * 1.15, r, CLOUDS[kind], { out: null, shine: false, bias: 0.1 }); }
  for (let x = 0; x < 150; x += 1) for (let y = 41 + Math.round(noise(x / 6, 1, variant) * 4); y < 54; y += 1) s.erase(x, y);
});

const HAZE = {
  day: ["#5f8cc4", "#729fd0", "#86b2dc", "#9cc4e4", "#b4d6ec", "#d0e8f2"],
  dusk: ["#5a2f86", "#743c94", "#924c9e", "#b05ea4", "#cc74a8", "#e892aa"],
  night: ["#120f40", "#1a1750", "#232062", "#2e2b76", "#3d3a8c", "#5552a8"],
};
/** Centro de Ampéria ao longe, com a torre da bobina no meio. */
export const skylinePiece = (kind) => sculpt(`drone-skyline:${kind}`, W, 150, (s) => {
  const far = HAZE[kind], lit = kind === "day" ? far[5] : "#ffd98a";
  const tower = (x, w, h, light, seed) => {
    s.shape(x, 150 - h, x + w, 150, (a, b) => b > 150 - h + (Math.abs(a - x - w / 2) > w / 2 - 2 ? 2 : 0), (a) => light - ((a - x) / w) * 0.2, far, { out: null, grain: 0.03, seed });
    for (let y = 156 - h; y < 144; y += 7) for (let a = x + 4; a < x + w - 5; a += 6) if (hash(a, y, seed) > (kind === "day" ? 0.5 : 0.36)) s.rect(a, y, 2, 3, lit);
  };
  for (let i = 0; i < 26; i += 1) tower(i * 25 - 4, 26, 30 + hash(i, 4) * 46, 0.72, i);
  for (const [x, w, h] of [[30, 34, 86], [84, 26, 70], [150, 38, 98], [214, 28, 76], [392, 30, 92], [440, 40, 74], [510, 30, 104], [566, 36, 80]]) tower(x, w, h, 0.44, x);
  tower(290, 46, 112, 0.36, 9);
  s.shape(300, 22, 326, 40, (a, b) => Math.abs(a - 313) < 5 + (b - 22) * 0.3, () => 0.3, far, { out: null });
  for (const [y, r] of [[34, 14], [28, 10]]) s.ball(313, y, r, 3, far, { out: null, shine: false });
  s.ball(313, 18, 8, 8, kind === "day" ? far : R.cyan, { out: null, bias: 0.2 });
});

// ------------------------------------------------------------------ bairro

const buildCache = {};
const once = (key, make) => (buildCache[key] ||= make());
/** A casa da entrega: a mesma arte da cidade, de dia e de noite. */
const houseArt = (style) => once(`house${style}`, () => buildingCanvases({ kind: "house", style, w: 6.4, h: 5.6 }));
/** Pinta um pedaço do cenário e a versão dele à noite. `paint(c, n)`: em `n`, só o que fica aceso. */
const dayNight = (width, height, paint, strength = 1) => {
  const day = makeCanvas(width, height), lights = makeCanvas(width, height);
  paint(day.context, lights.context);
  const night = copyCanvas(day.canvas);
  nightGrade(night.canvas, { strength });
  night.context.drawImage(lights.canvas, 0, 0);
  return { day: day.canvas, night: night.canvas };
};

/** Fileira de casas de trás, menor e com a bruma da distância. */
const farRow = () => once("far", () => dayNight(LOOP, 124, (c, n) => {
  const small = (canvas, target, x, k) => { target.imageSmoothingEnabled = true; target.imageSmoothingQuality = "high"; target.drawImage(canvas, x, 112 - canvas.height * k, canvas.width * k, canvas.height * k); target.imageSmoothingEnabled = false; };
  for (let i = 0; i < 16; i += 1) { const tree = makeCanvas(88, 104); citySprite(`tree${i % 4}`).paint(tree.context, null); small(tree.canvas, c, i * 48 - 8 + hash(i, 3) * 14, 0.6); }
  for (let i = 0; i < 6; i += 1) { const art = houseArt((i * 2 + 1) % 5); small(art.day, c, 10 + i * 128, 0.52); small(art.neon, n, 10 + i * 128, 0.52); }
  c.save(); c.globalCompositeOperation = "source-atop"; c.globalAlpha = 0.44; c.fillStyle = "#a8cdea"; c.fillRect(0, 0, LOOP, 124); c.restore();
  // Cerca viva que fecha a fileira.
  sculpt("drone-hedge", LOOP, 40, (s) => { for (let x = 0; x < LOOP; x += 13) s.foliage(x + 6, 22 + hash(x, 2) * 4, 12, 11, ["#2f6a66", "#3c8070", "#4f9878", "#68b080", "#88c890", "#b4e0a4"], { seed: x, clump: 5, out: null }); }).draw(c, 0, 90);
}));

/** Rua da frente: gramado, calçada e asfalto. A textura emenda a cada LOOP pixels. */
const streetArt = () => once("street", () => dayNight(LOOP, H - 304, (c, n) => {
  spread(c, grassTexture(), 0, 0, LOOP, 16);
  spread(c, pavingTexture(), 0, 15, LOOP, 21);
  spread(c, asphaltTexture(), 0, 36, LOOP, 20);
  rect(c, INK, 0, 14, LOOP, 1); rect(c, R.stone[5], 0, 15, LOOP, 1); rect(c, R.stone[4], 0, 34, LOOP, 2); rect(c, R.stone[1], 0, 36, LOOP, 2); rect(c, "rgba(20,8,48,.3)", 0, 38, LOOP, 3);
  for (let x = 8; x < LOOP; x += 48) rect(c, R.gold[4], x, 47, 26, 3);
  for (const x of [150, 534]) { n.save(); n.globalAlpha = 0.16; for (let i = 0; i < 4; i += 1) rect(n, R.gold[4], x - 46 + i * 11, 15, 92 - i * 22, 21); n.restore(); }
}));
/** Árvores, arbustos e postes da rua da frente. */
const streetProps = () => once("props", () => dayNight(LOOP, 130, (c, n) => {
  const place = (kind, x) => { const sprite = citySprite(kind), one = makeCanvas(sprite.width, sprite.height), light = makeCanvas(sprite.width, sprite.height); sprite.paint(one.context, light.context); c.drawImage(one.canvas, x - sprite.anchorX, 122 - sprite.anchorY); n.drawImage(light.canvas, x - sprite.anchorX, 122 - sprite.anchorY); };
  for (const [kind, x] of [["bush1", 40], ["tree0", 92], ["bush0", 196], ["bush2", 226], ["tree2", 330], ["bush1", 386], ["tree1", 452], ["bush0", 620], ["tree3", 690], ["bush2", 736], ["lamp", 150], ["lamp", 534]]) place(kind, x);
}));

/** Desenha uma camada que se repete para sempre, misturando o dia com a noite. */
function strip(c, art, travel, y, night) {
  const width = art.day.width, from = -Math.round(((travel % width) + width) % width);
  for (let x = from; x < W; x += width) { c.drawImage(art.day, x, y); withAlpha(c, night, () => c.drawImage(art.night, x, y)); }
}

/** Prepara as imagens pesadas antes do voo começar. */
export function warmDroneArt() { for (const kind of ["day", "dusk", "night"]) { skyPiece(kind).canvas(); skylinePiece(kind).canvas(); } farRow(); streetArt(); streetProps(); DELIVERIES.forEach(({ style }) => houseArt(style)); }

function drawScenery(c, stage, time) {
  const { distance } = stage, dusk = smoothstep(0.24, 0.56, stage.dusk), night = smoothstep(0.62, 0.9, stage.dusk), dark = Math.max(dusk * 0.34, night);
  const each = (draw) => { if (dusk < 1) draw("day"); if (night < 1) withAlpha(c, dusk, () => draw("dusk")); withAlpha(c, night, () => draw("night")); };
  each((kind) => skyPiece(kind).draw(c, 0, 0));
  if (night > 0.1) for (let i = 0; i < 70; i += 1) withAlpha(c, night, () => rect(c, Math.sin(time * 3 + i * 2) > 0.3 ? "#ffffff" : "#9a90e0", hash(i, 1) * W, hash(i, 2) * 200, i % 9 ? 1 : 2, i % 9 ? 1 : 2));
  for (let i = 0; i < 6; i += 1) { const span = W + 320, x = (((i * 167 - distance * (0.07 + (i % 3) * 0.03)) % span) + span) % span - 160; each((kind) => cloudPiece(kind, i % 4).draw(c, x, 40 + ((i * 53) % 90), { flip: i % 2 === 1 })); }
  const far = Math.round((distance * 0.14) % W);
  each((kind) => { for (const x of [-far, W - far]) skylinePiece(kind).draw(c, x, 148); });
  strip(c, farRow(), distance * 0.42, 192, dark);
  strip(c, streetArt(), distance, 304, dark);
  strip(c, streetProps(), distance, 196, dark);
  if (stage.house) drawHouse(c, stage, time, dark);
}

const ringPiece = (ready, frame) => sculpt(`drone-ring:${ready}:${frame}`, 72, 26, (s) => {
  const ramp = ready ? R.moss : R.red;
  for (let k = 0; k < 2; k += 1) for (let a = 0; a < 90; a += 1) { const angle = (a / 90) * Math.PI * 2, r = 30 - k * 9; if ((a + frame * 3) % 15 < 10) s.rect(36 + Math.cos(angle) * r, 12 + Math.sin(angle) * r * 0.32, 2, 2, ramp[k ? 5 : 4]); }
});
function drawHouse(c, stage, time, dark) {
  const { house, phase, phaseTime, dock, drone } = stage, { who, style, door } = DELIVERIES[house.index], art = houseArt(style);
  const left = Math.round(house.x - art.day.width / 2), top = GROUND + 3 - art.day.height, x = house.x + door, happy = house.delivered;
  c.drawImage(art.day, left, top);
  withAlpha(c, happy ? Math.max(dark, 0.4) : dark, () => c.drawImage(art.night, left, top));
  if (happy) c.drawImage(art.neon, left, top);
  // O morador espera na calçada, do lado da porta.
  const side = x - 52, bottom = GROUND + 8;
  const { cx, top: head } = drawNpc(c, who, side, bottom, time, { cheer: happy, raised: !happy && !house.locked && Math.floor(time * 3) % 2 ? "left" : "", scared: house.locked });
  if (happy) {
    drawHeart(c, cx - 6 + Math.sin(time * 4) * 3, head - 4 - (phaseTime * 10) % 14);
    // A encomenda desce de paraquedas até o tapete.
    const fall = house === stage.house && phase === "party" ? Math.min(1, phaseTime / 0.7) : 1;
    drawParcel(c, x, DROP_Y + 24 + (GROUND - DROP_Y - 18) * fall, house.index, fall < 1);
    if (phase === "party" && phaseTime > 0.6) speech(c, clamp(side, 90, W - 90), head - 12, t(`campaign.droneThanks.${who}`), "#2a6a4a");
    return;
  }
  if (phase !== "approach") return;
  // Ponto de entrega: facho de luz com o anel que enche enquanto o drone paira.
  const ready = !house.locked, color = ready ? R.moss[4] : R.red[3];
  c.save();
  c.globalAlpha = ready ? 0.2 + Math.sin(time * 6) * 0.06 : 0.1;
  for (let y = DROP_Y - 26; y < GROUND + 6; y += 2) { const half = 20 + (y - DROP_Y + 26) * 0.12; rect(c, color, x - half, y, half * 2, 2); }
  c.restore();
  ringPiece(ready, Math.floor(time * 12) % 5).draw(c, x - 36, GROUND - 6);
  if (!ready) return;
  const bounce = Math.round(Math.abs(Math.sin(time * 5)) * 5);
  if (Math.hypot(drone.x - x, drone.y - DROP_Y) > 40) sculpt("drone-arrow", 26, 22, (s) => s.poly([[8, 2], [18, 2], [18, 9], [24, 9], [13, 20], [2, 9], [8, 9]], R.moss, (a, b) => 0.9 - b / 40)).draw(c, x - 13, DROP_Y - 34 - bounce);
  if (dock > 0) { rect(c, INK, x - 27, DROP_Y - 34, 54, 8); rect(c, R.moss[1], x - 25, DROP_Y - 32, 50, 4); rect(c, R.moss[4], x - 25, DROP_Y - 32, 50 * dock, 4); rect(c, R.moss[5], x - 25, DROP_Y - 32, 50 * dock, 1); }
}

// ------------------------------------------------------------------ o Bipe e as encomendas

const WRAPS = [[R.copper, R.cream], [R.purple, R.gold], [R.blue, R.cream], [R.teal, R.pink], [R.pink, R.gold]];
const parcelPiece = (kind) => sculpt(`drone-parcel:${kind}`, 28, 28, (s) => {
  const [box, band] = WRAPS[kind];
  s.block(4, 7, 20, 18, box, { top: 7, r: 2, light: 0.5, topLight: 0.72 });
  s.rect(12, 7, 4, 18, band[3]).rect(12, 7, 1, 17, band[5]).rect(15, 14, 1, 11, band[1]).rect(5, 17, 18, 2, band[2]);
  s.ball(10.5, 5, 3.6, 2.6, band); s.ball(17.5, 5, 3.6, 2.6, band); s.ball(14, 6, 2, 2, band);
});
function drawParcel(c, x, y, kind, falling = false) {
  if (falling) {
    sculpt("drone-chute", 44, 26, (s) => { s.shape(2, 2, 42, 22, (a, b) => ((a - 22) / 19) ** 2 + ((b - 20) / 17) ** 2 <= 1 && b < 19 + Math.sin(a * 0.8) * 1.6, (a, b) => 0.9 - (a - 2) / 60 - b / 70 - (Math.floor((a - 2) / 8) % 2 ? 0.26 : 0), R.gold); }).draw(c, x - 22, y - 52);
    for (const k of [-1, 1]) for (let i = 0; i < 14; i += 1) rect(c, INK, x + k * (16 - i), y - 32 + i, 1, 1);
  }
  parcelPiece(kind).draw(c, x - 14, y - 20);
}

/** Corpo do Bipe, virado para a direita. `tilt` (−1, 0, 1) inclina quando ele sobe ou desce. */
const bipePiece = (tilt, mood) => sculpt(`drone-bipe:${tilt}:${mood}`, 66, 48, (s) => {
  const lean = (x) => tilt * (x - 32) * 0.12, cx = 32, cy = 26;
  for (const [x, back] of [[13, 0.1], [50, 0]]) { s.limb(x < cx ? 23 : 42, cy - 6 + lean(x), 2.4, x, cy - 13 + lean(x), 2, R.steel, { bias: -back }); s.drum(x, cy - 19 + lean(x), 4.4, 9, R.blue, { ry: 1.8 }); }
  // Canhão de raio embaixo do bico.
  s.limb(39, cy + 8 + lean(42), 3, 52, cy + 8 + lean(52), 2.6, R.steel); s.ball(53, cy + 8 + lean(53), 3.2, 3.4, R.cyan);
  s.ball(cx, cy + lean(cx), 16, 13, R.gold, { power: 2.3 });
  s.shape(cx - 16, cy + 3, cx + 16, cy + 13, (x, y) => ((x - cx) / 14.4) ** 2 + ((y - cy) / 11.6) ** 2 <= 1 && y > cy + 5 + lean(x), (x, y) => 0.8 - (x - cx + 16) / 56 - (y - cy) / 60, R.cream, { out: null });
  // Faixa azul dos correios com o envelope.
  s.shape(cx - 15, cy - 12, cx - 7, cy + 12, (x, y) => ((x - cx) / 15) ** 2 + ((y - cy) / 12) ** 2 <= 1 && x > cx - 13, (x, y) => 0.66 - (y - cy + 12) / 60, R.blue, { out: null });
  s.slab(cx - 13, cy - 3, 7, 5, R.white, { r: 1, light: 0.8 });
  // Visor com os olhos.
  s.slab(cx - 3, cy - 8 + lean(40), 19, 11, R.iron, { r: 4, light: 0.16 });
  const ey = Math.round(cy - 5 + lean(40));
  if (mood === "hurt") for (const x of [cx + 2, cx + 10]) { s.line(x - 1, ey, x + 2, ey + 4, R.red[4]).line(x + 2, ey, x - 1, ey + 4, R.red[4]); }
  else if (mood === "happy") for (const x of [cx + 2, cx + 10]) s.path([[x - 2, ey + 3], [x, ey + 1], [x + 1, ey + 1], [x + 3, ey + 3]], R.cyan[4]);
  else for (const x of [cx + 1, cx + 9]) { s.slab(x, ey, 4, 5, R.cyan, { r: 1, light: 0.8, out: null }); s.px(x + 1, ey + 1, "#fff"); }
  s.limb(cx - 6, cy - 12 + lean(26), 1, cx - 10, cy - 20 + lean(22), 1, R.steel); s.ball(cx - 10, cy - 21 + lean(22), 2.2, 2.2, R.red);
});
const rotorPiece = (wide) => sculpt(`drone-rotor:${wide}`, 40, 8, (s) => s.shape(0, 0, 40, 8, (x, y) => ((x - 20) / (wide ? 17 : 10)) ** 2 + ((y - 4) / 2.2) ** 2 <= 1, () => 0.8, ["#7ca4d8b0", "#a4d0f4b0", "#c4ecffc0", "#e4faffd0", "#ffffffe0"], { out: "#3a5a9a80" }));
export const rotor = (c, x, y, time, seed = 0) => { rotorPiece(Math.floor(time * 30 + seed) % 2).draw(c, x - 20, y - 4); };

/** O Bipe com o centro em (x, y), levando a encomenda `parcel` (ou nada). */
export function drawBipe(c, x, y, time, { tilt = 0, mood = "", parcel = null, swing = 0, flash = false } = {}) {
  const top = Math.round(y + Math.sin(time * 5) * 1.4), left = Math.round(x);
  if (parcel !== null) {
    const px = left + Math.round(clamp(-swing * 7, -7, 7)), py = top + 34;
    for (let i = 0; i < 12; i += 1) rect(c, INK, left + ((px - left) * i) / 12, top + 10 + i, 1, 1);
    parcelPiece(parcel).draw(c, px - 14, py - 14);
  }
  const image = bipePiece(tilt, mood);
  (flash ? solid(image) : image).draw(c, left - 32, top - 26);
  for (const [dx, k] of [[-19, 0], [18, 1]]) rotor(c, left + dx, top - 20 + tilt * dx * 0.12, time, k);
}

function drawPlayer(c, stage, time) {
  const { drone, phase, leg, delivered } = stage;
  if (!drone.alive) return;
  if (drone.guard > 0 && phase !== "party" && Math.floor(time * 16) % 2 && drone.guard < 2.4) return;
  const tilt = drone.vy < -60 ? -1 : drone.vy > 60 ? 1 : 0;
  drawBipe(c, drone.x, drone.y, time, { tilt, mood: phase === "party" || phase === "bossdown" ? "happy" : drone.guard > 0.7 && drone.guard < 1.4 ? "hurt" : "", parcel: delivered > leg ? null : leg, swing: drone.vx / 200 });
  if (drone.guard > 2.4) { c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 40; i += 1) { const a = (i / 40) * 6.283 + time * 2; rect(c, i % 4 ? R.cyan[4] : "#ffffff", drone.x + Math.cos(a) * 36, drone.y + 4 + Math.sin(a) * 32, 2, 2); } c.restore(); }
  if (drone.energy === 1 && Math.floor(time * 7) % 3 === 0) smoke(c, drone.x - 14, drone.y - 12 - ((time * 20) % 10), 4, 0.6, R.iron);
}

// ------------------------------------------------------------------ objetos do céu

const KITES = [R.red, R.teal, R.gold, R.purple];
const kitePiece = (k) => sculpt(`drone-kite:${k}`, 40, 44, (s) => {
  const ramp = KITES[k], other = KITES[(k + 1) % 4];
  s.poly([[20, 2], [36, 19], [20, 41]], ramp, 0.52); s.poly([[20, 2], [4, 19], [20, 41]], other, 0.7);
  s.poly([[20, 2], [20, 19], [4, 19]], ramp, 0.82, { out: null }); s.poly([[20, 2], [20, 19], [36, 19]], other, 0.6, { out: null });
  s.line(20, 3, 20, 40, INK).line(5, 19, 35, 19, INK);
});
const balloonCrate = (item) => sculpt(`drone-crate:${item}`, 50, 74, (s) => {
  for (const [x, y, ramp] of [[15, 13, R.red], [34, 11, R.cyan], [25, 17, R.gold]]) { s.line(x, y + 10, 25, 42, INK); s.ball(x, y, 9, 10, ramp); }
  s.block(8, 40, 34, 30, R.wood, { top: 9, r: 3 }); s.slab(8, 48, 34, 5, R.wood, { r: 1, light: 0.66 }); s.slab(8, 64, 34, 6, R.wood, { r: 1, light: 0.5 });
  const [mark, ramp] = { power: ["bolt", R.gold], energy: ["cell", R.moss], pulse: ["wave", R.cyan] }[item] || ["bolt", R.gold];
  s.slab(17, 51, 16, 14, ramp, { r: 3, light: 0.68 }); itemMark(s, mark, 25, 58);
});
function itemMark(s, mark, cx, cy) {
  if (mark === "bolt") emblem(s, "bolt", cx, cy, "#7a1838");
  else if (mark === "cell") s.rect(cx - 1, cy - 4, 3, 9, "#0f3034").rect(cx - 4, cy - 1, 9, 3, "#0f3034");
  else { for (const r of [2, 5]) for (let a = 0; a < 24; a += 1) s.px(cx + Math.cos(a * 0.262) * r, cy + Math.sin(a * 0.262) * r, "#083c6c"); }
}
const scrapPiece = (turn) => sculpt(`drone-scrap:${turn}`, 60, 60, (s) => {
  s.rock(30, 30, 24, 22, R.steel, { seed: 3 + turn, facets: 9, rough: 0.24 });
  const a = turn * 0.785;
  s.limb(30 + Math.cos(a) * 14, 30 + Math.sin(a) * 14, 3, 30 + Math.cos(a) * 27, 30 + Math.sin(a) * 25, 2.4, R.copper);
  s.limb(30 - Math.cos(a + 0.8) * 14, 30 - Math.sin(a + 0.8) * 12, 2.4, 30 - Math.cos(a + 0.8) * 26, 30 - Math.sin(a + 0.8) * 25, 2, R.iron);
  const gx = 30 + Math.cos(a + 2) * 9, gy = 30 + Math.sin(a + 2) * 8;
  for (let i = 0; i < 6; i += 1) s.ball(gx + Math.cos(a + i * 1.047) * 7, gy + Math.sin(a + i * 1.047) * 7, 2.2, 2.2, R.gold, { shine: false }); s.ball(gx, gy, 6.4, 6.4, R.gold); s.ball(gx, gy, 2.4, 2.4, R.iron, { shine: false });
  for (let i = 0; i < 9; i += 1) { const px = 30 + Math.cos(i * 1.9) * 16, py = 30 + Math.sin(i * 2.3) * 14; if (s.alpha(Math.round(px), Math.round(py))) s.rect(px, py, 3, 2, R.copper[i % 2 ? 2 : 3]); }
});
const bitPiece = (turn) => sculpt(`drone-bit:${turn}`, 28, 28, (s) => { s.rock(14, 14, 10, 9, R.steel, { seed: 5 + turn, facets: 5, rough: 0.26 }); const a = turn * 0.785; s.limb(14, 14, 2, 14 + Math.cos(a) * 11, 14 + Math.sin(a) * 11, 1.6, R.copper); });
/** Vespa da Krant de lado, voando para a esquerda. */
const waspPiece = (blink) => sculpt(`drone-wasp:${blink}`, 58, 44, (s) => {
  s.poly([[43, 20], [55, 24], [43, 29]], R.cyan, 0.8);
  s.ball(35, 24, 13, 9, R.gold); for (const x of [30, 37, 44]) s.shape(x - 2, 14, x + 2, 34, (a, b) => ((a - 35) / 12) ** 2 + ((b - 24) / 8) ** 2 <= 1, (a, b) => 0.4 - (b - 24) / 40, R.iron, { out: null });
  s.limb(24, 31, 2, 14, 36, 1.8, R.steel); s.ball(13, 36, 3, 3, R.red);
  s.ball(18, 23, 11, 10, R.iron); s.ball(14, 23, 6, 6, blink ? R.pink : R.red); s.rect(11, 20, 2, 2, "#fff"); s.line(8, 15, 20, 19, INK).line(8, 16, 20, 20, INK);
  s.limb(16, 13, 1, 9, 6, 1, R.steel); s.ball(9, 6, 2, 2, R.red); s.limb(30, 15, 1.8, 31, 9, 1.6, R.steel);
});
export const minePiece = (blink) => sculpt(`drone-mine:${blink}`, 42, 58, (s) => {
  s.ball(21, 14, 11, 12, R.red); s.poly([[18, 26], [24, 26], [21, 23]], R.red, 0.4); s.line(21, 26, 21, 32, INK);
  for (let i = 0; i < 8; i += 1) { const a = i * 0.785; s.limb(21 + Math.cos(a) * 9, 43 + Math.sin(a) * 9, 2.2, 21 + Math.cos(a) * 13.4, 43 + Math.sin(a) * 13, 1.4, R.steel); }
  s.ball(21, 43, 11, 11, R.iron); s.ball(21, 43, 4.4, 4.4, blink ? R.gold : R.red); s.px(19, 41, "#fff");
});
const stormPiece = (angry) => sculpt(`drone-storm:${angry}`, 84, 56, (s) => {
  const ramp = angry ? ["#1c1440", "#34265e", "#50407e", "#6e5ca0", "#9482c4", "#d0c0f0"] : ["#2c2a54", "#474676", "#666898", "#8c90b8", "#b4bad6", "#e4e8f4"];
  for (const [x, y, r] of [[18, 32, 12], [66, 32, 12], [30, 22, 15], [54, 21, 16], [42, 18, 15], [42, 34, 17]]) s.ball(x, y, r * 1.1, r, ramp, { out: null, shine: false, bias: 0.06 });
  s.outline();
  for (const k of [-1, 1]) { s.ball(42 + k * 10, 27, 4, 4.6, angry ? R.gold : R.white, { shine: false }); s.rect(41 + k * 9, 27, 3, 3, INK); s.line(42 + k * 16, 18, 42 + k * 5, 22, INK).line(42 + k * 16, 19, 42 + k * 5, 23, INK); }
  s.path(angry ? [[36, 38], [39, 36], [42, 38], [45, 36], [48, 38]] : [[38, 38], [42, 36], [46, 38]], INK);
});
/** Trava da Krant: um cadeado voador que tranca o quintal. */
const lockPiece = (blink) => sculpt(`drone-lock:${blink}`, 64, 66, (s) => {
  for (const k of [-1, 1]) { s.limb(32 + k * 15, 36, 2.4, 32 + k * 23, 28, 2, R.steel); s.drum(32 + k * 24, 20, 4, 11, R.red, { ry: 1.8 }); }
  s.shape(15, 4, 49, 34, (x, y) => { const d = Math.hypot((x - 32) / 15, (Math.min(y, 19) - 19) / 14); return d <= 1 && d >= 0.58; }, (x) => 0.86 - (x - 16) / 44, R.steel);
  s.block(13, 28, 38, 32, R.purple, { top: 7, r: 5, light: 0.42 }); s.slab(13, 34, 38, 4, R.gold, { r: 1, light: 0.7 });
  s.ball(32, 46, 9, 9, R.iron, { shine: false }); s.ball(32, 46, 6.4, 6.4, blink ? R.pink : R.red); s.rect(29, 43, 3, 3, "#fff"); s.line(22, 38, 42, 38, INK);
  for (const [x, y] of [[18, 42], [46, 42], [18, 55], [46, 55]]) s.ball(x, y, 1.6, 1.6, R.gold, { shine: false });
});

function drawObject(c, object, time) {
  const { type, x, y, age, seed } = object, put = (image, dx, dy) => (object.flash > 0 ? solid(image) : image).draw(c, x - dx, y - dy), blink = Math.floor(time * 6) % 2;
  if (type === "kite") {
    // Rabiola que acompanha o balanço.
    for (let i = 0; i < 6; i += 1) { const kx = x + 6 + i * 9, ky = y + 20 + i * 2 + Math.sin(age * 6 - i * 0.9) * 5, ramp = KITES[(object.id + i) % 4]; rect(c, INK, kx - 4, ky - 1, 9, 2); rect(c, INK, kx - 3, ky - 4, 7, 7); rect(c, ramp[4], kx - 2, ky - 3, 2, 5); rect(c, ramp[3], kx + 1, ky - 3, 2, 5); }
    put(kitePiece(object.id % 4), 20, 20);
  } else if (type === "crate") put(balloonCrate(object.item), 25, 48);
  else if (type === "scrap") put(scrapPiece(Math.floor(age * 5 + seed) % 8), 30, 30);
  else if (type === "bit") put(bitPiece(Math.floor(age * 10 + seed) % 8), 14, 14);
  else if (type === "wasp") {
    put(waspPiece(object.shootAt < 0.35 ? blink : 0), 28, 23); rotor(c, x + 3, y - 15, time, object.id);
    if (object.shootAt < 0.35 && age < 6.2) glow(c, x - 16, y + 13, 14, R.pink[3], 0.8);
  } else if (type === "mine") { put(minePiece(blink), 21, 40); if (blink) glow(c, x, y + 3, 20, R.gold[3], 0.4); }
  else if (type === "cloud") {
    const angry = object.warn > 0 || object.zap;
    if (object.warn > 0) { c.save(); c.globalAlpha = 0.14 + object.warn * 0.2; rect(c, blink ? "#ffffff" : R.gold[4], x - 18, y + 16, 36, GROUND - y - 10); c.restore(); for (let yy = y + 20; yy < GROUND; yy += 14) for (const k of [-1, 1]) rect(c, R.gold[3], x + k * 18 - 1, yy + (time * 40) % 14, 2, 6); }
    if (object.zap) { glow(c, x, GROUND, 40, R.gold[4], 0.8); for (const dx of [-7, 0, 8]) bolt(c, x + dx * 0.6, y + 14, x + dx, GROUND + 6, object.id + dx, time, dx ? R.gold[3] : R.cyan[3]); }
    put(stormPiece(angry), 42, 28);
  } else if (type === "lock") {
    put(lockPiece(object.shootAt < 0.5 ? blink : 0), 32, 38);
    for (const k of [-1, 1]) rotor(c, x + k * 24, y - 20, time, k);
    const ratio = object.hp / object.maxHp;
    rect(c, INK, x - 21, y + 27, 42, 6); rect(c, R.red[1], x - 20, y + 28, 40, 4); rect(c, R.red[3], x - 20, y + 28, 40 * ratio, 4); rect(c, R.red[5], x - 20, y + 28, 40 * ratio, 1);
  }
}

// ------------------------------------------------------------------ Gavião

const HAWK = ["#1a1440", "#2a2260", "#403684", "#5c50a8", "#8a7ed0", "#c8c0f4"];
const hawkPiece = (pose) => sculpt(`drone-hawk:${pose}`, 188, 134, (s) => {
  const cx = 94, cy = 70, up = pose === "up" ? -1 : 1, open = pose === "fire", feather = (x, y, tx, ty, w, ramp, light) => s.poly([[x - w, y], [tx, ty], [x + w, y + 3]], ramp, light);
  // Cauda, asa de trás, turbina.
  for (const [ty, l] of [[-16, 0.6], [-2, 0.5], [12, 0.38]]) s.poly([[cx + 34, cy - 8], [cx + 82, cy + ty - 6], [cx + 74, cy + ty + 8], [cx + 34, cy + 12]], HAWK, l);
  for (let i = 0; i < 5; i += 1) feather(cx + 14 + i * 8, cy - 14, cx + 34 + i * 12, cy - 14 - up * -1 * -(44 - i * 7), 8, HAWK, 0.34);
  s.drum(cx + 44, cy - 8, 12, 24, R.steel, { ry: 5 }); s.ball(cx + 56, cy + 5, 5, 9, R.copper, { bias: 0.1 });
  // Garras com o saco de encomendas roubadas.
  s.ball(cx + 4, cy + 44, 22, 15, R.wood); s.limb(cx - 6, cy + 30, 3, cx + 12, cy + 30, 3, R.red); for (const [x, k] of [[-10, 0], [6, 2], [17, 4]]) s.put(parcelPiece(k), cx + x - 12, cy + 16 + (k % 4));
  for (const x of [-14, 18]) { s.limb(cx + x, cy + 16, 4, cx + x * 0.9, cy + 32, 3.4, R.steel); for (const k of [-1, 0, 1]) s.limb(cx + x * 0.9, cy + 32, 2.4, cx + x * 0.9 + k * 8, cy + 42, 1.2, R.gold); }
  // Corpo blindado.
  s.ball(cx + 4, cy, 46, 24, HAWK, { power: 2.4 }); s.shape(cx - 40, cy + 6, cx + 46, cy + 24, (x, y) => ((x - cx - 4) / 44) ** 2 + ((y - cy) / 22) ** 2 <= 1 && y > cy + 9, (x, y) => 0.6 - (x - cx) / 160 - (y - cy) / 70, R.steel, { out: null });
  for (const x of [-8, 10, 28]) s.path([[cx + x, cy + 9], [cx + x + 3, cy + 15], [cx + x + 1, cy + 22]], R.steel[0]);
  s.slab(cx + 12, cy - 8, 20, 15, R.red, { r: 3, light: 0.56 }); emblem(s, "krant", cx + 22, cy, R.gold[5]);
  // Cabeça, bico e olho.
  for (const [dx, dy] of [[-22, -34], [-12, -38], [-2, -32]]) s.poly([[cx - 36, cy - 14], [cx + dx, cy + dy], [cx - 16, cy - 12]], R.red, 0.7 + dx * 0.006);
  s.ball(cx - 42, cy - 6, 23, 20, HAWK);
  if (open) { s.poly([[cx - 58, cy + 4], [cx - 84, cy + 20], [cx - 52, cy + 16]], R.gold, 0.4); s.ball(cx - 62, cy + 6, 8, 7, R.pink, { bias: 0.3 }); s.poly([[cx - 52, cy - 14], [cx - 88, cy - 6], [cx - 84, cy + 3], [cx - 56, cy]], R.gold, (x, y) => 0.86 - (y - cy + 14) / 40); }
  else { s.poly([[cx - 56, cy + 2], [cx - 80, cy + 12], [cx - 54, cy + 12]], R.gold, 0.42); s.poly([[cx - 52, cy - 13], [cx - 78, cy - 4], [cx - 87, cy + 14], [cx - 74, cy + 6], [cx - 54, cy + 5]], R.gold, (x, y) => 0.86 - (y - cy + 14) / 46); }
  s.ball(cx - 44, cy - 9, 8, 7, R.iron, { shine: false }); s.ball(cx - 45, cy - 9, 5.4, 5, pose === "hurt" ? R.gold : R.red); s.rect(cx - 48, cy - 12, 3, 2, "#fff");
  s.poly([[cx - 60, cy - 13], [cx - 32, cy - 21], [cx - 30, cy - 15], [cx - 56, cy - 9]], HAWK, 0.7);
  // Asa da frente, com penas de metal.
  for (let i = 0; i < 6; i += 1) feather(cx - 14 + i * 9, cy - 4, cx + 2 + i * 13, cy - 4 + up * (up < 0 ? 58 - i * 6 : 40 - i * 4), 9, i % 2 ? HAWK : R.red, 0.64 - i * 0.05);
  s.limb(cx - 18, cy - 4, 7, cx + 38, cy - 2, 5, HAWK, { bias: 0.1 }); for (let i = 0; i < 4; i += 1) s.ball(cx - 12 + i * 15, cy - 5, 2, 2, R.gold, { shine: false });
});

function drawBoss(c, stage, time) {
  const { boss, phase, drone } = stage;
  if (!boss) return;
  const { state } = boss, x = boss.x, y = boss.y + Math.sin(time * 4) * 2, blink = Math.floor(time * 12) % 2;
  if (state === "laser" && !boss.fired) {
    const p = Math.min(1, boss.time / 1.4);
    c.save(); c.globalAlpha = 0.2 + p * 0.3; rect(c, R.pink[blink ? 4 : 2], 0, boss.beamY - 15 * p, x - 60, 30 * p + 1); c.restore();
    for (let i = 0; i < x - 80; i += 16) rect(c, blink ? "#ffffff" : R.pink[4], i - ((time * 90) % 16), boss.beamY, 9, 1);
    glow(c, x - 66, boss.beamY, 16 + p * 22, R.pink[3], 0.9);
  }
  if (state === "dive" && boss.time < 0.9) for (let i = 0; i < 5; i += 1) sculpt("drone-chevron", 20, 30, (s) => s.poly([[14, 1], [18, 5], [8, 15], [18, 25], [14, 29], [1, 15]], R.red, 0.72)).draw(c, 60 + i * 74 - ((time * 160) % 74), y - 15);
  if (state === "suck") {
    for (let i = 0; i < 26; i += 1) { const p = (time * 1.1 + hash(i, 5)) % 1, sx = p * (x - 90), spreadY = (1 - p) * (hash(i, 6) - 0.5) * 300; c.globalAlpha = 0.25 + p * 0.5; rect(c, i % 3 ? "#e4faff" : R.cyan[4], sx, y + 6 + spreadY, 10 + p * 24, i % 4 ? 1 : 2); }
    c.globalAlpha = 1;
  }
  const pose = state === "down" ? "hurt" : (state === "laser" && boss.time > 0.5 && boss.time < 2.3) || state === "suck" || (state === "fan" && boss.next > 0.5) ? "fire" : Math.floor(time * (state === "dive" ? 12 : 5)) % 2 ? "up" : "down";
  // Fogo da turbina.
  if (state !== "down") for (let i = 3; i >= 0; i -= 1) disc(c, x + 62 + i * 8 + Math.sin(time * 40 + i) * 2, y + 5, 8 - i * 1.6, [R.white[5], R.gold[4], R.copper[4], R.red[3]][i], 6 - i);
  const image = hawkPiece(pose);
  image.draw(c, x - 94, y - 70); if (boss.flash > 0 && phase === "boss") withAlpha(c, 0.3, () => solid(image).draw(c, x - 94, y - 70)); // clarão leve: com o tiro segurado, branco puro piscaria sem parar
  if (state === "laser" && boss.fired && boss.time < 2.2) {
    const wide = 15 + Math.sin(time * 50) * 2, end = x - 62;
    for (const [k, color] of [[1.35, "rgba(255,98,164,.35)"], [1, R.pink[2]], [0.78, R.pink[3]], [0.5, R.pink[5]], [0.24, "#ffffff"]]) rect(c, color, 0, boss.beamY - wide * k, end, wide * k * 2);
    for (let i = 0; i < 16; i += 1) rect(c, "#ffffff", ((i * 61 - time * 900) % end + end) % end, boss.beamY + (hash(i, 4) - 0.5) * wide * 1.8, 18, 1);
    glow(c, end, boss.beamY, 34, R.pink[4], 0.9);
  }
  if (state === "down") { sparks(c, x, y, time, { amount: 7, radius: 46 }); dizzy(c, x - 44, y - 34, time, 18); for (let i = 0; i < 4; i += 1) smoke(c, x + 10 + i * 9, y - 20 - ((time * 40 + i * 14) % 56), 8 + i * 2, 0.6, R.iron); }
  if (drone.alive && state === "enter" && blink) glow(c, x - 45, y - 9, 26, R.red[3], 0.7);
}

// ------------------------------------------------------------------ tiros, itens e explosões

export const boltShot = (power) => sculpt(`drone-shot:${power}`, 26, 12, (s) => { const h = power > 1 ? 4 : 2.6; s.ball(13, 6, 11, h, power > 1 ? R.gold : R.cyan, { bias: 0.22, shine: false }); s.rect(8, 5, 12, power > 1 ? 2 : 1, "#ffffff"); });
export const itemPiece = (type) => sculpt(`drone-item:${type}`, 32, 32, (s) => {
  const [mark, ramp] = { power: ["bolt", R.gold], energy: ["cell", R.moss], pulse: ["wave", R.cyan] }[type];
  s.ball(16, 16, 13, 13, R.white); s.ball(16, 16, 10.6, 10.6, ramp, { bias: 0.1 }); itemMark(s, mark, 16, 16);
});

export function drawBoom(c, { x, y, size, age, id }) {
  const p = age / 0.6, r = size * (0.5 + p * 0.8);
  if (p < 0.16) { disc(c, x, y, r, "#ffffff"); return; }
  if (p < 0.6) for (const [k, color] of [[1, R.red[2]], [0.84, R.copper[3]], [0.62, R.gold[3]], [0.36, R.gold[5]]]) for (let i = 0; i < 5; i += 1) { const a = i * 1.257 + id, d = r * 0.42 * p * 1.4; disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.62 * k * (1.1 - p * 0.7), color); }
  else for (let i = 0; i < 5; i += 1) { const a = i * 1.257 + id; smoke(c, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.6 - p * 8, size * 0.34 * (1.3 - p), (1 - p) * 1.6, R.slate); }
  for (let i = 0; i < 9; i += 1) { const a = i * 0.698 + id * 2, d = size * (0.5 + p * 1.9) * (0.7 + hash(i, id) * 0.5), k = p < 0.6 ? 3 : 2; rect(c, INK, x + Math.cos(a) * d - 1, y + Math.sin(a) * d + p * p * 14 - 1, k + 2, k + 2); rect(c, i % 2 ? R.gold[4] : R.steel[4], x + Math.cos(a) * d, y + Math.sin(a) * d + p * p * 14, k, k); }
}

// ------------------------------------------------------------------ painel

export const cell = (on) => sculpt(`drone-cell:${on}`, 13, 17, (s) => { s.slab(4, 1, 5, 4, R.steel, { r: 1 }); s.slab(1, 3, 11, 13, on ? R.moss : R.iron, { r: 2, light: on ? 0.7 : 0.2 }); });
export const badge = (kind) => sculpt(`drone-badge:${kind}`, 18, 18, (s) => { s.ball(9, 9, 7.4, 7.4, kind === "bolt" ? R.gold : R.cyan); itemMark(s, kind, 9, 9); });
export const plate = (c, x, y, w, h) => { c.save(); c.globalAlpha = 0.72; rect(c, INK, x + 2, y, w - 4, h); rect(c, INK, x, y + 2, w, h - 4); c.restore(); };

function drawHud(c, stage, time) {
  const { drone, lives, score, boss, delivered } = stage;
  plate(c, 6, 6, 196, 28);
  sculpt("drone-life", 26, 22, (s) => { const image = bipePiece(0, ""); for (let y = 0; y < 22; y += 1) for (let x = 0; x < 26; x += 1) { const k = ((y * 2 + 6) * image.width + x * 2 + 6) * 4; if (image.data[k + 3] > 100) s.px(x, y, `rgb(${image.data[k]},${image.data[k + 1]},${image.data[k + 2]})`); } }).draw(c, 10, 8);
  drawArcadeText(c, `×${lives}`, 38, 21, { size: 11, align: "left", color: "#ffffff" });
  for (let i = 0; i < drone.maxEnergy; i += 1) if (i < drone.energy && drone.energy === 1 && Math.floor(time * 5) % 2) cell(false).draw(c, 66 + i * 13, 11); else cell(i < drone.energy).draw(c, 66 + i * 13, 11);
  badge("bolt").draw(c, 134, 11); drawArcadeText(c, String(drone.power), 154, 21, { size: 11, align: "left", color: "#ffd35a" });
  badge("wave").draw(c, 168, 11); drawArcadeText(c, String(drone.pulses), 188, 21, { size: 11, align: "left", color: drone.pulses ? "#7cf6ff" : "#8f9ac0" });
  plate(c, W - 246, 6, 240, 28);
  DELIVERIES.forEach((_, i) => withAlpha(c, i < delivered ? 0.3 : 1, () => parcelPiece(i).draw(c, W - 244 + i * 24, 5)));
  for (let i = 0; i < delivered; i += 1) { const x = W - 236 + i * 24; for (const [dx, dy] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 0]]) { rect(c, INK, x + dx * 1.6 - 1, 15 + dy * 1.6 - 1, 5, 5); } for (const [dx, dy] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 0]]) rect(c, R.moss[4], x + dx * 1.6, 15 + dy * 1.6, 3, 3); }
  drawArcadeText(c, String(score).padStart(6, "0"), W - 12, 21, { size: 14, align: "right", color: "#ffffff" });
  if (boss && boss.state !== "enter") {
    const x = 170, y = H - 18, w = 300, fill = Math.round(w * (boss.hp / boss.maxHp));
    drawArcadeText(c, t("campaign.droneBossName"), W / 2, y - 9, { size: 10, color: "#ff9cc0" });
    rect(c, INK, x - 3, y - 2, w + 6, 14); rect(c, R.gold[2], x - 2, y - 1, w + 4, 12); rect(c, R.red[0], x, y + 1, w, 8); rect(c, R.red[3], x, y + 1, fill, 8); rect(c, R.red[4], x, y + 1, fill, 3); rect(c, R.red[5], x, y + 1, fill, 1);
    for (const k of [1 / 3, 2 / 3]) rect(c, INK, x + w * k, y + 1, 2, 8);
  }
}

const BANNER_TONE = { stage: "#ffd35a", leg: "#ffffff", lock: "#ff9cc0", last: "#b8f078", boss: "#ff8264", bossdown: "#ffd35a", delivered: "#b8f078", won: "#ffd35a", lost: "#ff8264" };
function drawBanner(c, stage) {
  const { key, time: age } = stage.banner, last = key === "won" ? 4.4 : 2.3;
  if (age > last) return;
  const open = Math.min(1, age / 0.18) * Math.min(1, (last - age) / 0.18), h = Math.round(50 * open), y = 92;
  c.save(); c.globalAlpha = 0.78; rect(c, INK, 0, y - h / 2, W, h); c.restore();
  rect(c, BANNER_TONE[key], 0, y - h / 2, W, 2); rect(c, BANNER_TONE[key], 0, y + h / 2 - 2, W, 2);
  if (open < 0.95) return;
  const params = { n: stage.leg + 1, total: DELIVERIES.length, name: t(`campaign.villager.${DELIVERIES[stage.leg].who}.Name`), left: DELIVERIES.length - stage.delivered };
  drawArcadeText(c, t(`campaign.droneBanner.${key}`, params), W / 2, y - 7, { size: 20, color: BANNER_TONE[key] });
  drawArcadeText(c, t(`campaign.droneBannerSub.${key}`, params), W / 2, y + 14, { size: 10, color: "#ffffff" });
}

// ------------------------------------------------------------------ quadro

/** Desenha um quadro inteiro do voo. */
export function drawDroneFrame(c, stage, time, { reducedMotion = false } = {}) {
  c.imageSmoothingEnabled = false;
  c.save();
  if (stage.shake > 0 && !reducedMotion) c.translate(Math.round(Math.sin(time * 90) * stage.shake * 10), Math.round(Math.cos(time * 77) * stage.shake * 8));
  drawScenery(c, stage, time);
  if (stage.boss && stage.phase === "boss") withAlpha(c, 0.2, () => rect(c, "#1a0838", -8, -8, W + 16, H + 16));
  if (stage.phase === "won" || (stage.phase === "party" && stage.delivered === DELIVERIES.length)) drawFireworks(c, time);
  drawBanner(c, stage); // atrás do drone, dos tiros e dos inimigos: a faixa nunca esconde o perigo
  for (const item of stage.items) { glow(c, item.x, item.y, 24, item.type === "power" ? R.gold[3] : item.type === "energy" ? R.moss[4] : R.cyan[3], 0.5 + Math.sin(time * 8) * 0.15); itemPiece(item.type).draw(c, item.x - 16, item.y - 16); }
  for (const object of stage.objects) drawObject(c, object, time);
  drawBoss(c, stage, time);
  drawPlayer(c, stage, time);
  for (const shot of stage.shots) boltShot(shot.power).draw(c, shot.x - 13, shot.y - 6);
  for (const bullet of stage.bullets) { disc(c, bullet.x, bullet.y, bullet.r + 3, INK); orb(c, bullet.x, bullet.y, bullet.r + 1, bullet.kind === "ring" ? R.pink : R.red); disc(c, bullet.x, bullet.y, Math.floor(time * 14) % 2 ? 2 : 3, "#ffffff"); }
  for (const entry of stage.booms) drawBoom(c, entry);
  if (stage.wave) {
    const p = stage.wave.age / 0.6;
    withAlpha(c, (1 - p) * 0.5, () => rect(c, "#e8ffff", 0, 0, W, H));
    for (const [k, color] of [[1, R.cyan[3]], [0.93, "#ffffff"], [0.8, R.cyan[4]]]) for (let i = 0; i < 150; i += 1) { const a = (i / 150) * 6.283, r = p * 640 * k; withAlpha(c, 1 - p, () => rect(c, color, stage.wave.x + Math.cos(a) * r - 3, stage.wave.y + Math.sin(a) * r - 3, 7, 7)); }
  }
  for (const { x, y, key, color, age, params } of stage.popups) drawArcadeText(c, t(key, params || {}), clamp(x, 60, W - 60), y - age * 22, { size: 11, color });
  c.restore();
  drawHud(c, stage, time);
}

function drawFireworks(c, time) {
  for (let k = 0; k < 4; k += 1) {
    const beat = time * 0.8 + k * 0.27, p = beat % 1, seed = Math.floor(beat) * 4 + k, x = 70 + hash(seed, 1) * 500, y = 60 + hash(seed, 2) * 80, ramp = [R.gold, R.pink, R.cyan, R.moss][seed % 4];
    withAlpha(c, 1 - p, () => { for (let i = 0; i < 22; i += 1) for (const k2 of [1, 0.62]) { const a = (i / 22) * 6.283, r = 58 * k2 * (1 - (1 - p) ** 3); rect(c, ramp[k2 === 1 ? 4 : 5], x + Math.cos(a) * r, y + Math.sin(a) * r + p * p * 18, 3, 3); } });
  }
}

// ------------------------------------------------------------------ a Lila na cidade

/** Lila Correia na calçada, com a pilha de encomendas e o Bipe do lado. */
export function drawCourier(c, x, y, time, { attention = false, calling = false, callText = "", talking = false, cheer = false, done = false } = {}) {
  castShadow(c, x - 27, y + 1, 17, 3.4); castShadow(c, x + 31, y + 1, 14, 3);
  if (!done) { parcelPiece(1).draw(c, x - 44, y - 24); parcelPiece(3).draw(c, x - 27, y - 23); parcelPiece(0).draw(c, x - 35, y - 41); } else parcelPiece(2).draw(c, x - 41, y - 24);
  drawBipe(c, x + 33, y - 32 + Math.sin(time * 2.4) * 4, time, { mood: done ? "happy" : "" });
  const wave = calling && Math.floor(time * 6) % 2, { cx, top } = drawNpc(c, "courier", x, y, time, { talking, cheer, raised: cheer || (calling && !wave) ? "both" : calling ? "left" : "" });
  if (calling && callText) speech(c, cx, top - 10, callText);
  else if (attention) questMark(c, x, top - 10, time);
}
