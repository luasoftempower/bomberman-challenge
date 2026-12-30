// Arte da missão "Carga Clandestina": o Armazém do Porto à noite, os contêineres, as esteiras, os
// Olheiros, as empilhadeiras, o Capataz (o guindaste da Krant), a caixa de papelão e o informante.
// Tudo esculpido com o traço do jogo (client/sculpt.js).
import { CRATE, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { BELTS, BELT_BOTTOM, BELT_TOP, CONTAINERS, LIGHT_RADIUS } from "./cargo-stage.js";
import { arrow, boom, burst, crackle as drawSparks, disc, dizzy, fallShadow, glow, impact, orb, smoke, tube, warnTile as dangerTile } from "./fx.js";
import { drawPerson, pixelEllipse, questMark, speech } from "./plaza-art.js";
import { floor, piece, place } from "./props.js";
import { INK, R, castShadow, fbm, noise, sculpt, solid } from "./sculpt.js";
import { paintDarkness } from "./plant-art.js";

const T = TILE_SIZE;
const OUT = INK;
const STEEL = ["#17202c", "#25323f", "#384956", "#526776", "#7a919e", "#a9bdc6", "#dfeaec"];
const RED = ["#4a1020", "#7e1c2e", "#b82c3c", "#e8505a", "#ff9a8e"];
const YELLOW = ["#7a4e10", "#c08a1c", "#f0b830", "#ffe073", "#fff5c4"];
const GREEN = ["#0f4a3a", "#1c8a64", "#3fd694", "#a4ffd0"];
/** Cores dos contêineres: sombra, base, luz e brilho. */
const HULLS = [["#5c1626", "#a02a3c", "#cf4a54", "#ff8e88"], ["#0f4650", "#1d7a82", "#36aaa8", "#8ce6d6"], ["#6a4414", "#b07a22", "#dba63c", "#ffdc86"]];

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const HULL_RAMPS = [R.red, R.teal, R.brass];
const CARDBOARD = ["#4e2c34", "#7c4c3a", "#aa7446", "#d09a5c", "#eac084", "#fce6b0"];
const stripes = (s, x, y, w, h, step = 6) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) s.px(x + i, y + j, Math.floor((i + j) / step) % 2 ? R.iron[1] : j === 0 ? R.gold[4] : j === h - 1 ? R.gold[1] : R.gold[3]); };
/** "K" da Krant esculpido. */
const krantK = (s, x, y, ramp = R.red) => { s.rect(x, y, 3, 10, ramp[2]); s.poly([[x + 3, y + 5], [x + 7, y], [x + 11, y], [x + 6, y + 5], [x + 11, y + 10], [x + 7, y + 10]], ramp, 0.45, { out: null }); };

// ------------------------------------------------------------------ armazém (camada fixa)

const CONCRETE = ["#1a2444", "#263456", "#34466a", "#46597e", "#64789c", "#98aac4"];
/** Piso de cimento gasto: placas grandes, rachaduras, manchas de óleo e marcas de pneu. */
const cement = (x, y) => {
  const u = x % 80, v = y % 80, id = hash(Math.floor(x / 80), Math.floor(y / 80));
  if (u < 1 || v < 1) return CONCRETE[0];
  let light = 0.42 + (id - 0.5) * 0.12 + (fbm(x / 22, y / 22, 6) - 0.5) * 0.34 + (u < 2.5 || v < 2.5 ? 0.16 : 0);
  if (Math.abs(noise(x / 26, y / 26, 9) - 0.5) < 0.012 && noise(x / 60, y / 60, 2) > 0.5) light -= 0.24;
  if (noise(x / 30, y / 24, 14) > 0.74) light -= 0.18;
  const tyre = Math.abs(((x + Math.sin(y * 0.03) * 14) % 173) - 60); if (tyre < 5 && (x + y * 2) % 5 < 3 && noise(x / 50, y / 50, 8) > 0.46) light -= 0.13;
  return CONCRETE[Math.max(0, Math.min(5, Math.floor(light * 6 + (hash(x, y) - 0.5) * 0.34)))];
};

/** Leito da esteira: trilhos de aço, roletes e pontas amarelas. A lona correndo é animada. */
const beltBed = (height) => sculpt("cargo-belt", 48, height + 22, (s) => {
  for (const x of [4, 34]) s.slab(x, 4, 10, height + 12, R.steel, { r: 3, light: x < 20 ? 0.62 : 0.46 });
  s.rect(13, 8, 22, height + 4, "#10142e"); for (let y = 14; y < height; y += 20) for (const x of [9, 39]) s.ball(x, y, 1.8, 1.8, R.gold, { shine: false });
  for (const y of [2, height + 10]) { s.slab(3, y, 42, 9, R.gold, { r: 3, light: 0.7 }); for (let i = 0; i < 5; i += 1) s.poly([[6 + i * 8, y + 7], [10 + i * 8, y + 2], [13 + i * 8, y + 2], [9 + i * 8, y + 7]], R.iron, 0.2, { out: null }); }
});

/** Caixote de madeira da Krant, com lona em alguns. */
const krantBox = (tarp) => piece(`cargo-crate:${tarp}`, (s) => {
  s.block(4, 30, 40, 39, R.wood, { top: 13, r: 3, light: 0.46 });
  for (const x of [14, 24, 34]) s.line(x, 32, x, 41, R.wood[1]); for (const y of [52, 60]) s.line(9, y, 39, y, R.wood[1]);
  for (const x of [4, 37]) s.slab(x, 43, 7, 26, R.wood, { r: 1, light: x < 9 ? 0.76 : 0.52 }); for (const y of [43, 63]) s.slab(4, y, 40, 6, R.wood, { r: 1, light: 0.64 });
  for (const x of [7, 40]) for (const y of [46, 65]) s.px(x, y, R.steel[5]).px(x + 1, y + 1, R.wood[0]);
  if (tarp) {
    s.shape(2, 27, 46, 58, (x, y) => y < 50 + Math.sin(x * 0.62) * 4 && y > 29 - Math.sin((x - 2) / 44 * Math.PI) * 1.6 && x > 2 && x < 46, (x, y) => (y < 41 ? 0.78 : 0.5) - (x - 2) / 160 + Math.sin(x * 0.62) * 0.12, R.blue); s.limb(2, 44, 1, 46, 43, 1, R.sand);
  } else krantK(s, 19, 51);
});
/** Coluna de ferro com protetor listrado. */
const pillar = () => piece("cargo-pillar", (s) => {
  s.block(11, 6, 26, 56, R.steel, { top: 9, r: 3, light: 0.5 }); s.slab(20, 17, 8, 34, R.steel, { r: 1, light: 0.22, out: R.steel[0] }); for (const y of [20, 32, 44]) for (const x of [14, 33]) s.ball(x, y, 1.6, 1.6, R.gold, { shine: false });
  s.block(6, 47, 36, 22, R.gold, { top: 6, r: 3, light: 0.6 }); for (let i = 0; i < 5; i += 1) s.poly([[7 + i * 8, 67], [13 + i * 8, 54], [17 + i * 8, 54], [11 + i * 8, 67]], R.iron, 0.18, { out: null });
});

/** Paredes do armazém: chapa ondulada, prateleiras cheias, janela quebrada e os três portões. */
const warehouse = (width, height, rows, open) => sculpt(`cargo-walls:${open}`, width, height, (s) => {
  const TIN = ["#121a3a", "#1c2a4e", "#293c64", "#3a5078", "#54709a", "#88a6c4"];
  for (let y = 0; y < T; y += 1) for (let x = 0; x < width; x += 1) { const v = Math.sin(x * 0.52); s.px(x, y, TIN[v > 0.6 ? 3 : v > -0.3 ? 2 : 1]); }
  for (const { x } of BELTS) {
    const left = x * T - 26;
    s.slab(left - 6, -4, 104, 46, R.gold, { r: 3, light: 0.6 }); stripes(s, left - 5, 0, 7, 40, 5); stripes(s, left + 90, 0, 7, 40, 5);
    if (open) {
      s.rect(left + 4, 0, 84, 36, "#141f52"); for (let i = 0; i < 40; i += 1) s.px(left + 5 + hash(i, x) * 82, hash(i, x + 2) * 16, hash(i, 1) > 0.5 ? "#ffffff" : "#8fa8e8");
      for (let y = 20; y < 36; y += 1) for (let a = 0; a < 84; a += 1) s.px(left + 4 + a, y, noise(a / 6, y / 1.4, x) > 0.62 ? "#6cc0e8" : noise(a / 6, y / 1.4, x) > 0.45 ? "#1f5a9c" : "#143c78");
      s.ball(left + 66, 9, 5, 5, R.gold, { out: null }); for (let i = 0; i < 6; i += 1) s.rect(left + 62 + hash(i, 3) * 8, 21 + i * 2, 5, 1, "#ffe98a"); s.slab(left + 4, -3, 84, 9, R.steel, { r: 1, light: 0.6 });
    } else {
      for (let y = 0; y < 36; y += 6) s.slab(left + 4, y, 84, 6, R.steel, { r: 0, light: 0.56, out: R.steel[1] }); s.slab(left + 36, 6, 20, 22, R.cream, { r: 2, light: 0.8 }); krantK(s, left + 41, 12);
    }
    s.rect(left + 4, 36, 84, 4, INK);
  }
  for (const right of [false, true]) {
    const x0 = right ? width - T : 0; s.rect(x0, T, T, height - T * 2, "#0e1230");
    for (let y = 1; y < rows - 1; y += 1) {
      const left = x0 + (right ? 7 : 0), top = y * T, kind = Math.floor(hash(y * 3, right ? 9 : 4) * 4);
      if (kind === 0) { s.block(left + 3, top + 9, 27, 27, CARDBOARD, { top: 9, r: 1 }); s.rect(left + 14, top + 9, 5, 27, CARDBOARD[5]).rect(left + 18, top + 9, 1, 27, CARDBOARD[2]); }
      else if (kind === 1) for (const [dx, ramp] of [[10, R.teal], [24, R.gold]]) { s.drum(left + dx, top + 11, 7, 25, ramp, { ry: 2.6 }); s.slab(left + dx - 5, top + 20, 10, 9, R.cream, { r: 1, light: 0.8 }); }
      else if (kind === 2) { s.ball(left + 17, top + 22, 14, 14, R.wood, { shine: false }); for (let r = 11; r > 3; r -= 3) for (let a = 0; a < 60; a += 1) s.px(left + 17 + Math.cos(a / 9.5) * r, top + 22 + Math.sin(a / 9.5) * r, R.wood[a % 4 ? 1 : 5]); s.ball(left + 17, top + 22, 3.4, 3.4, R.iron); }
      else { s.block(left + 3, top + 7, 28, 29, R.red, { top: 9, r: 2 }); krantK(s, left + 11, top + 21, R.white); }
      s.slab(left, top + 35, 34, 5, R.steel, { r: 0, light: 0.6 });
    }
    s.slab(right ? x0 : x0 + 34, T, 7, height - T * 2, R.steel, { r: 0, light: 0.56 });
  }
  const top = height - T, BRICK = ["#2a1838", "#442448", "#643450", "#884a58", "#ae6c68", "#dca088"];
  for (let y = top; y < height; y += 1) for (let x = 0; x < width; x += 1) { const row = Math.floor((y - top) / 9), u = (x + (row % 2) * 11) % 22, v = (y - top) % 9; s.px(x, y, u < 1 || v < 1 ? BRICK[0] : BRICK[Math.min(4, 1 + Math.floor(hash(Math.floor((x + (row % 2) * 11) / 22), row) * 2) + (v < 2 ? 1 : 0))]); }
  s.slab(-2, top - 2, width + 4, 11, R.stone, { r: 1, light: 0.62 });
  s.slab(28, top - 4, 66, T + 8, R.wood, { r: 2, light: 0.6 }); s.rect(34, top + 2, 54, 40, "#16285e"); for (let i = 0; i < 12; i += 1) s.px(36 + hash(i, 2) * 50, top + 4 + hash(i, 5) * 30, "#c8d8ff");
  for (const p of [[[34, top + 2], [48, top + 2], [39, top + 14], [34, top + 20]], [[88, top + 2], [88, top + 22], [80, top + 12], [74, top + 2]], [[34, top + 40], [34, top + 28], [44, top + 40]], [[88, top + 40], [88, top + 30], [72, top + 40]]]) s.poly(p, R.cyan, (x, y) => 0.95 - ((x + y) % 14) / 30);
  // O miolo fica vazado: ali aparece o piso.
  for (let y = T; y < top - 2; y += 1) for (let x = T + 1; x < width - T; x += 1) s.erase(x, y);
});

/** Fosso do trilho do guindaste, na primeira linha, quando o Capataz chega. */
const craneRail = (width) => sculpt("cargo-rail", width, T, (s) => {
  s.rect(0, 0, width, T, "#0c0e28"); for (let x = 4; x < width; x += 18) s.slab(x, 4, 9, 30, R.darkwood, { r: 1, light: 0.4 });
  for (const y of [8, 26]) s.limb(-4, y, 3, width + 4, y, 3, R.steel); stripes(s, 0, 34, width, 6); s.rect(0, 33, width, 1, INK);
});

/** Camada fixa: piso, paredes, esteiras paradas, caixotes e colunas. Os contêineres são animados. */
export function drawCargoStatic(context, grid, columns, rows) {
  const open = grid[columns + 1] === VOID, width = columns * T, height = rows * T;
  floor(context, width, height, cement, "cargo");
  const inside = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) paint(grid[y * columns + x], x * T, y * T, x, y); };
  // Faixas pintadas: vagas dos contêineres e o corredor do meio, com a tinta gasta.
  const worn = (x, y, w, h, color) => { context.fillStyle = color; for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 2) if (noise((x + i) / 6, (y + j) / 6, 5) > 0.34) context.fillRect(x + i, y + j, 2, 1); };
  for (const { x, y } of CONTAINERS) for (const [dx, dy, w, h] of [[-4, -4, 88, 3], [-4, 41, 88, 3], [-4, -4, 3, 48], [81, -4, 3, 48]]) worn(x * T + dx, y * T + dy, w, h, "rgba(255,198,54,.62)");
  for (let x = T + 6; x < width - T; x += 24) { worn(x, 5 * T + 2, 14, 3, "rgba(232,240,250,.36)"); worn(x, 6 * T - 5, 14, 3, "rgba(232,240,250,.36)"); }
  const run = (BELT_BOTTOM - BELT_TOP + 1) * T;
  for (const belt of BELTS) { context.fillStyle = "rgba(8,4,36,.4)"; context.fillRect(belt.x * T + 6, BELT_TOP * T + 4, 38, run + 4); beltBed(run).draw(context, belt.x * T - 4, BELT_TOP * T - 10); }
  if (open) craneRail(width - T * 2).draw(context, T, T);
  else { context.fillStyle = "rgba(8,4,36,.45)"; context.fillRect(T, T, width - T * 2, 8); }
  const containerAt = (x, y) => CONTAINERS.some((entry) => entry.y === y && (entry.x === x || entry.x + 1 === x));
  inside((tile, left, top, x, y) => { if (tile === CRATE || (tile === WALL && !containerAt(x, y))) castShadow(context, left + 24, top + 35, 21, 7, 0.44); });
  warehouse(width, height, rows, open).draw(context, 0, 0);
  inside((tile, left, top, x, y) => {
    if (tile === WALL && !containerAt(x, y)) place(context, pillar(), left, top);
    else if (tile === CRATE) place(context, krantBox(hash(x * 5 + 3, y * 11 + 7) > 0.55), left, top);
  });
}

// ------------------------------------------------------------------ piso animado

function drawBeltMotion(context, belt, stage, time) {
  const left = belt.x * T, top = BELT_TOP * T, height = (BELT_BOTTOM - BELT_TOP + 1) * T;
  const loading = stage.boss.active && belt.dir, speed = loading ? 160 : 84;
  const roll = (((time * speed * belt.dir) % 20) + 20) % 20;
  context.save();
  context.beginPath(); context.rect(left + 9, top, 22, height); context.clip();
  px(context, "#1c2140", left + 9, top, 22, height); px(context, "#2c3358", left + 10, top, 3, height); px(context, "#10122a", left + 28, top, 3, height);
  for (let y = -20; y < height + 20; y += 10) { px(context, "#3a4270", left + 9, top + y + roll, 22, 1); px(context, "#0e1028", left + 9, top + y + roll + 1, 22, 2); }
  if (belt.dir) {
    // Setas correndo no sentido da esteira: verdes subindo, vermelhas descendo.
    const up = belt.dir < 0, flash = belt.blink && Math.floor(time * 14) % 2;
    const color = flash ? "#ffffff" : loading ? (up ? GREEN[2] : RED[3]) : up ? "#5aa8b4" : "#c88a4a";
    const slide = (((time * speed * belt.dir) % 40) + 40) % 40;
    for (let y = -40; y < height + 40; y += 40) for (let i = 0; i < 4; i += 1) for (const side of [-1, 1]) px(context, OUT, left + 17 + side * i * 2, top + y + slide + (up ? i * 2 : 8 - i * 2) - 1, 5, 6);
    for (let y = -40; y < height + 40; y += 40) for (let i = 0; i < 4; i += 1) {
      const ay = top + y + slide + (up ? i * 2 : 8 - i * 2);
      for (const side of [-1, 1]) px(context, color, left + 18 + side * i * 2, ay, 3, 4);
    }
  }
  context.restore();
  if (loading) for (let y = 0; y < height; y += 40) { const on = Math.floor(time * 8 - (y / 40) * belt.dir) % 3 === 0; for (const dx of [3, 34]) px(context, belt.dir < 0 ? (on ? GREEN[3] : GREEN[1]) : on ? RED[4] : RED[1], left + dx, top + y + 18, 3, 5); }
}

function drawContainer(context, hull, stage, time) {
  const lift = Math.max(0, hull.lift);
  if (lift > 1.4) return;
  const left = hull.x * T, top = Math.round(hull.y * T - lift ** 2 * 260 + (lift ? Math.sin(time * 20) * 2 : 0));
  castShadow(context, left + 44, hull.y * T + 37, 44, 7, 0.5 / (1 + lift * 2));
  if (lift) for (const dx of [12, 68]) { px(context, OUT, left + dx - 1, 0, 4, Math.max(0, top - 14)); px(context, STEEL[4], left + dx, 0, 2, Math.max(0, top - 14)); }
  if (!hull.open) {
    container(hull.color).draw(context, left - 3, top - 26);
    const blink = Math.floor(time * 3 + hull.x) % 2; // cadeado eletrônico piscando
    orb(context, left + 59, top + 17, 4, blink ? R.red : R.iron);
    return;
  }
  // Aberto: porta dupla escancarada e o interior à vista.
  containerOpen(hull.color, hull.content === "wasps").draw(context, left - 3, top - 26);
  const gap = Math.round(27 * Math.min(1, hull.time / 0.3)), ramp = HULL_RAMPS[hull.color];
  for (const side of [-1, 1]) if (gap < 27) sculpt(`cargo-door:${hull.color}`, 34, 38, (s) => { s.slab(2, 1, 28, 36, ramp, { r: 1, light: 0.56 }); for (let i = 0; i < 5; i += 1) s.rect(5 + i * 5, 4, 2, 30, ramp[1]).rect(7 + i * 5, 4, 1, 30, ramp[5]); }).draw(context, left + (side < 0 ? 8 - gap : 38 + gap), top + 2);
  if (hull.time < 0.5) {
    // Fumaça da explosão e o cadeado voando.
    for (let i = 0; i < 9; i += 1) { const a = (i / 9) * Math.PI * 2, r = 12 + hull.time * 70; smoke(context, left + 40 + Math.cos(a) * r, top + 16 + Math.sin(a) * r * 0.6, 8, 0.85 * (1 - hull.time * 2), i % 2 ? R.white : R.gold); }
    burst(context, left + 58, top + 16, hull.time * 2, [R.steel, R.red, R.gold], { count: 6 });
  }
}

/** Contêiner de duas casas (86×70), com a origem do tile em (3, 26). */
const hullShell = (s, ramp) => {
  s.block(3, 9, 80, 57, ramp, { top: 21, r: 3, light: 0.46, topLight: 0.72 });
  for (let i = 0; i < 9; i += 1) s.rect(9 + i * 8, 13, 3, 14, ramp[2]).rect(12 + i * 8, 13, 1, 14, ramp[5]);
  for (let i = 0; i < 12; i += 1) s.rect(8 + i * 6, 33, 2, 28, ramp[1]).rect(10 + i * 6, 33, 1, 28, ramp[4]);
  s.slab(3, 60, 80, 6, ramp, { r: 1, light: 0.4 }); s.slab(3, 28, 80, 5, ramp, { r: 1, light: 0.72 });
  for (const x of [3, 75]) for (const y of [9, 27, 58]) { s.slab(x, y, 8, 8, R.steel, { r: 1, light: 0.62 }); s.rect(x + 3, y + 3, 2, 2, INK); }
};
const container = (color) => sculpt(`cargo-container:${color}`, 88, 72, (s) => {
  hullShell(s, HULL_RAMPS[color]);
  s.slab(13, 35, 21, 21, R.cream, { r: 2, light: 0.82 }); krantK(s, 19, 41); s.line(42, 33, 42, 60, INK); for (const x of [38, 47]) { s.limb(x, 34, 1, x, 59, 1, R.steel); }
  s.slab(53, 34, 19, 23, R.iron, { r: 3, light: 0.4 }); s.rect(58, 50, 9, 3, "#0c0e24"); s.rect(59, 51, 3, 1, R.gold[3]);
});
const containerOpen = (color, wasps) => sculpt(`cargo-container-open:${color}:${wasps}`, 88, 72, (s) => {
  const ramp = HULL_RAMPS[color]; hullShell(s, ramp); s.rect(12, 32, 62, 31, INK).rect(13, 33, 60, 29, "#10122c");
  if (wasps) for (let i = 0; i < 8; i += 1) { const x = 23 + (i % 4) * 13, y = 41 + Math.floor(i / 4) * 13; s.ball(x, y, 6.4, 6, R.gold); s.ball(x, y + 1, 3.4, 3, R.iron, { bias: -0.4, shine: false }); }
  else { s.block(18, 45, 22, 17, R.wood, { top: 6, r: 1 }); s.block(43, 48, 24, 14, CARDBOARD, { top: 5, r: 1 }); s.rect(53, 48, 4, 14, CARDBOARD[5]); s.block(46, 38, 15, 10, R.blue, { top: 4, r: 1 }); }
  for (const x of [4, 73]) { s.slab(x, 31, 10, 34, ramp, { r: 1, light: 0.74 }); s.limb(x + 5, 34, 1, x + 5, 61, 1, R.steel); }
});

/** Provas (núcleo, planta, lista) e o colete, girando num pedestal de luz. */
function drawItem(context, item, stage, time) {
  const x = (item.x + 0.5) * T, base = (item.y + 0.5) * T + 8, pop = Math.min(1, item.age / 0.4);
  const y = base - 14 - Math.sin(pop * Math.PI) * 26 - Math.round(Math.sin(time * 4) * 2);
  glow(context, x, y, 30, item.kind === "vest" ? "#3fd694" : "#22dcf6", 0.55 + Math.sin(time * 6) * 0.15);
  castShadow(context, x, base, 11, 4, 0.5);
  if (item.kind === "vest") {
    sculpt("cargo-vest", 30, 30, (s) => { s.poly([[4, 6], [10, 2], [15, 8], [20, 2], [26, 6], [24, 27], [6, 27]], R.copper, (a) => 0.86 - a / 60); s.rect(7, 17, 17, 4, R.gold[4]).rect(7, 21, 17, 1, R.gold[2]); s.line(15, 9, 15, 26, INK); s.rect(9, 5, 3, 12, R.gold[4]).rect(19, 5, 3, 12, R.gold[4]); }).draw(context, x - 15, y - 15);
  } else drawProofIcon(context, stage.proofs, x, y, time);
  drawSparks(context, x, y, time * 0.5, 2, 15, [R.gold[4], R.white[5]]);
}
const proofPiece = (index) => sculpt(`cargo-proof:${index}`, 34, 34, (s) => {
  if (index <= 0) { for (let i = 0; i < 6; i += 1) { const a = i * 1.05; s.limb(17, 17, 2, 17 + Math.cos(a) * 14, 17 + Math.sin(a) * 14, 2, R.steel); } s.ball(17, 17, 12, 12, R.steel); s.ball(17, 17, 7, 7, R.red); }
  else if (index === 1) { s.slab(3, 6, 28, 22, R.blue, { r: 1, light: 0.5 }); for (const x of [3, 28]) s.drum(x + 1, 3, 3, 27, R.cream, { ry: 1.6 }); s.poly([[14, 25], [14, 12], [17, 7], [20, 12], [20, 25]], R.cyan, 0.9, { out: null }); s.rect(16, 13, 2, 11, R.blue[1]); s.line(8, 25, 26, 25, R.cyan[4]); s.ball(24, 11, 2.4, 2.4, R.red); for (let i = 0; i < 4; i += 1) s.rect(8, 11 + i * 3, 4 - (i % 2), 1, R.cyan[4]); }
  else { s.slab(5, 4, 24, 28, R.wood, { r: 3, light: 0.56 }); s.slab(8, 8, 18, 21, R.cream, { r: 1, light: 0.86 }); s.slab(12, 2, 10, 7, R.steel, { r: 2, light: 0.7 }); for (let i = 0; i < 4; i += 1) { s.rect(14, 13 + i * 4, 9 - (i % 2) * 2, 1, R.slate[2]); s.path([[10, 13 + i * 4], [11, 14 + i * 4], [12, 12 + i * 4]], i === 1 ? R.red[3] : R.leaf[3]); } }
});
function drawProofIcon(context, index, x, y, time = 0) {
  proofPiece(Math.min(2, Math.max(0, index))).draw(context, x - 17, y - 17);
  if (index <= 0 && Math.floor(time * 4) % 2) disc(context, x, y, 3, "#ffd8c0");
}

export function drawCargoFloor(context, stage, time, { reducedMotion = false } = {}) {
  const now = reducedMotion ? 0 : time;
  for (const belt of stage.belts) drawBeltMotion(context, belt, stage, now);
  // Luz da lua entrando pelas claraboias.
  for (const [x, y] of [[96, 200], [262, 196], [420, 204], [180, 372], [350, 372]]) for (let i = 0; i < 48; i += 1) { if (Math.abs((i % 24) - 12) < 1) continue; context.globalAlpha = 0.09; px(context, "#a8d8ff", x - 24 + i * 0.5, y - 24 + i, 21, 1); px(context, "#a8d8ff", x - 1 + i * 0.5, y - 24 + i, 21, 1); }
  context.globalAlpha = 1;
  const { boss } = stage;
  if (boss.active && boss.state === "load") dangerTile(context, { x: boss.belt, y: BELT_TOP }, 0.9, time, "255,90,80");
  for (const barrel of stage.barrels) if (barrel.alive && barrel.warn < 1) {
    // Coluna marcada antes de o tambor descer.
    const end = barrel.end + 18, left = barrel.col * T;
    px(context, `rgba(232,80,90,${(0.14 + barrel.warn * 0.22).toFixed(2)})`, left + 4, 80, 32, end - 80);
    for (let y = 84 + ((time * 90) % 24); y < end - 8; y += 24) arrow(context, left + 20, y, { x: 0, y: 1 }, barrel.warn > 0.6 ? R.pink : R.red);
  }
  for (const parcel of stage.parcels) if (!parcel.hit) { dangerTile(context, parcel, parcel.warn, time); fallShadow(context, (parcel.x + 0.5) * T, (parcel.y + 0.5) * T, parcel.warn); }
  for (const robot of stage.robots) if (robot.state === "drop") { dangerTile(context, { x: Math.floor(robot.x / T), y: Math.floor(robot.y / T) }, robot.warn, time, "255,90,80"); fallShadow(context, robot.x, robot.y + 8, robot.warn); }
}

// ------------------------------------------------------------------ inimigos

const liftPiece = (view, cargo, mode, roll) => sculpt(`cargo-lift:${view}:${cargo}:${mode}:${roll}`, 84, 76, (s) => {
  const cx = 38, top = 24, off = mode === "off", angry = mode === "angry", eye = off ? R.iron : angry ? R.red : R.cyan;
  const load = (x, y) => { if (cargo) { s.block(x, y - 14, 21, 21, R.wood, { top: 7, r: 2 }); s.slab(x + 6, y - 5, 9, 9, R.cream, { r: 1, light: 0.8 }); s.ball(x + 10, y - 1, 2.6, 2.6, R.red, { shine: false }); } s.slab(x - 1, y + 6, 23, 4, R.steel, { r: 1, light: 0.8 }); };
  const wheel = (x, y, rx) => { s.ball(x, y, rx, 6.4, R.iron); s.ball(x, y, rx * 0.44, 2.8, R.steel); s.px(x + (roll ? 1 : -1), y - 4, R.iron[5]).px(x - (roll ? 1 : -1), y + 4, R.iron[5]); };
  if (view === "back") { load(cx - 10, top + 2); }
  if (view === "side") { wheel(cx - 11, top + 32, 6.4); wheel(cx + 8, top + 32, 6.4); } else for (const x of [-14, 14]) wheel(cx + x, top + 31, 5);
  // Contrapeso e capô.
  s.block(cx - 17, top + 12, 34, 20, R.gold, { top: 6, r: 5, light: 0.54 }); for (let i = 0; i < 4; i += 1) s.poly([[cx - 14 + i * 8, top + 31], [cx - 10 + i * 8, top + 25], [cx - 7 + i * 8, top + 25], [cx - 11 + i * 8, top + 31]], R.iron, 0.2, { out: null });
  // Cabine com o rosto do robô e o teto.
  s.slab(cx - 14, top - 4, 28, 21, R.iron, { r: 3, light: 0.18 });
  if (view === "back") for (let i = 0; i < 4; i += 1) s.rect(cx - 9 + i * 5, top + 2, 2, 10, R.iron[4]);
  else for (const side of [-1, 1]) {
    const ex = cx + side * 5 + (view === "side" ? 4 : 0), ey = top + 7;
    if (off) { s.line(ex - 2, ey - 2, ex + 2, ey + 2, R.gold[3]).line(ex + 2, ey - 2, ex - 2, ey + 2, R.gold[3]); continue; }
    s.ball(ex, ey, 3.4, 4, eye, { bias: 0.2 }); s.px(ex - 1, ey - 2, "#ffffff"); if (angry) s.line(ex - side * 4, ey - 1, ex + side * 4, ey - 5, INK).line(ex - side * 4, ey - 2, ex + side * 4, ey - 6, INK);
  }
  s.block(cx - 17, top - 10, 34, 8, R.gold, { top: 5, r: 3, light: 0.6 }); for (const x of [-14, 12]) s.limb(cx + x + 1, top - 2, 1.4, cx + x + 1, top + 13, 1.4, R.gold);
  s.slab(cx - 4, top - 17, 8, 8, angry ? R.red : R.copper, { r: 3, light: roll ? 0.95 : 0.45 });
  if (view === "side") { s.slab(cx + 17, top - 8, 5, 45, R.steel, { r: 1, light: 0.6 }); load(cx + 22, top + 24); }
  if (view === "front") { for (const x of [-10, 7]) s.slab(cx + x, top + 8, 4, 28, R.steel, { r: 1, light: 0.6 }); load(cx - 10, top + 28); }
});
/** Empilhadeira com o caixote no garfo. */
export function drawForklift(context, x, y, time, { dir = { x: 1, y: 0 }, cargo = true, state = "walk", angry = false } = {}) {
  const off = state === "stun", cx = Math.round(x + (off ? Math.sin(time * 40) : 0)), top = Math.round(y) - 24 - (off ? 0 : Math.floor(time * 10) % 2);
  castShadow(context, cx + 2 + dir.x * 6, y + 14, 21 + Math.abs(dir.x) * 8, 6, 0.46);
  const image = liftPiece(dir.x ? "side" : dir.y < 0 ? "back" : "front", Boolean(cargo), off ? "off" : angry ? "angry" : "walk", off ? 0 : Math.floor(time * 8) % 2);
  image.draw(context, dir.x < 0 ? cx - 46 : cx - 38, top - 24, { flip: dir.x < 0 });
  if (angry && !off && Math.floor(time * 8) % 2) glow(context, cx, top - 13, 14, "#ff5a5a", 0.8);
  if (off) dizzy(context, cx, top - 16, time);
}

/** Vespa: drone pequeno de corpo listrado, tirado dos contêineres da Krant. */
export function drawWasp(context, x, y, time) {
  const cx = Math.round(x), cy = Math.round(y - 10 + Math.sin(time * 9) * 3);
  castShadow(context, cx, y + 12, 12, 4, 0.4);
  const wide = Math.floor(time * 30) % 2;
  sculpt(`cargo-wasp:${wide}:${Math.floor(time * 6) % 2}`, 54, 48, (s) => {
    const mx = 27, my = 24;
    for (const side of [-1, 1]) { s.shape(mx + side * 11 - 15, my - 16, mx + side * 11 + 15, my - 8, (a, b) => ((a - mx - side * 12) / (wide ? 14 : 9)) ** 2 + ((b - my + 12) / (wide ? 2.6 : 3.6)) ** 2 <= 1, () => 0.8, ["#5a7cb4b0", "#7ca4d8b0", "#a4d0f4b0", "#c4ecffb0", "#e4faffc0", "#ffffffd0"], { out: "#3a5a9a90" }); s.limb(mx + side * 7, my - 6, 1.6, mx + side * 12, my - 12, 1.4, R.steel); }
    s.poly([[mx - 4, my + 8], [mx + 4, my + 8], [mx, my + 19]], R.cyan, 0.8);
    s.ball(mx, my, 14, 11, R.gold); for (const dx of [-8, 0, 8]) s.shape(mx + dx - 2, my - 11, mx + dx + 2, my + 11, (a, b) => ((a - mx) / 13) ** 2 + ((b - my) / 10) ** 2 <= 1 && Math.abs(a - mx - dx) < 1.8, (a, b) => 0.36 - (b - my) / 60, R.iron, { out: null });
    s.slab(mx - 10, my - 4, 20, 9, R.iron, { r: 4, light: 0.14 }); for (const side of [-1, 1]) { s.ball(mx + side * 5, my + 0.6, 3.4, 3, Math.floor(time * 6) % 2 ? R.red : R.pink, { shine: false }); s.px(mx + side * 5 - 1, my - 1, "#ffffff"); s.line(mx + side * 2, my - 2, mx + side * 9, my - 5, INK); }
  }).draw(context, cx - 27, cy - 24);
}

const watcherPiece = (mode) => sculpt(`cargo-watcher:${mode}`, 64, 54, (s) => {
  const cx = 32, cy = 27, off = mode === "off", iris = mode === "angry" ? R.red : R.gold;
  for (const side of [-1, 1]) { s.limb(cx + side * 12, cy - 2, 2.4, cx + side * 21, cy - 5, 2, R.steel); s.drum(cx + side * 22, cy - 12, 4, 12, R.red, { ry: 1.8 }); }
  s.limb(cx, cy - 13, 1.2, cx + 3, cy - 21, 1, R.steel); s.ball(cx + 3, cy - 22, 2.6, 2.6, off ? R.iron : R.red);
  s.ball(cx, cy, 17, 16, R.steel); for (const [a, b] of [[-12, -6], [12, -6], [-10, 9], [10, 9]]) s.ball(cx + a, cy + b, 1.5, 1.5, R.gold, { shine: false });
  s.ball(cx, cy + 2, 12, 11, R.iron, { shine: false, bias: -0.3 });
  if (off) { for (const d of [-1, 0, 1]) s.line(cx - 6, cy - 4 + d, cx + 6, cy + 8 + d, R.gold[3]).line(cx + 6, cy - 4 + d, cx - 6, cy + 8 + d, R.gold[3]); return; }
  s.ball(cx, cy + 2, 9.4, 8.6, iris); s.ball(cx, cy + 3, 4.4, 4.4, R.iron, { bias: -0.4, shine: false }); s.rect(cx - 4, cy - 2, 3, 3, "#ffffff");
  s.shape(cx - 12, cy - 9, cx + 12, cy, (x, y) => ((x - cx) / 11.6) ** 2 + ((y - cy - 2) / 10.6) ** 2 <= 1 && y < cy - 3 + (mode === "angry" ? Math.abs(x - cx) * -0.4 + 3 : 0), () => 0.4, R.steel);
});
/** Olheiro: um olho voador que segura o holofote. */
export function drawWatcher(context, x, y, time, { off = false, angry = false } = {}) {
  const cx = Math.round(x), cy = Math.round(y + (off ? 0 : Math.sin(time * 3) * 3));
  watcherPiece(off ? "off" : angry ? "angry" : "on").draw(context, cx - 32, cy - 27);
  if (!off) for (const side of [-1, 1]) { const w = Math.floor(time * 28) % 2 ? 15 : 9; disc(context, cx + side * 22, cy - 15, w, "rgba(200,244,255,.6)", 2); px(context, "#ffffff", cx + side * 22 - w * 0.6, cy - 16, w, 1); }
}

/** Desenho parado, para a lista lateral. */
export function cargoIconCanvas(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 64; canvas.height = 64;
  const context = canvas.getContext("2d");
  if (type === "forklift") drawForklift(context, 24, 46, 0.3); else if (type === "container") { context.imageSmoothingEnabled = false; context.scale(0.7, 0.7); drawContainer(context, { x: 0.06, y: 0.9, color: 0, open: false, lift: 0 }, null, 0.4); } else if (type === "watcher") drawWatcher(context, 32, 34, 0.4); else drawWasp(context, 32, 42, 0.2);
  return canvas;
}
export function proofIconCanvas(index) {
  const canvas = document.createElement("canvas");
  canvas.width = 34; canvas.height = 34;
  drawProofIcon(canvas.getContext("2d"), index, 17, 17, 0.1);
  return canvas;
}

function drawWreck(context, robot) {
  const p = robot.time / 0.7;
  boom(context, robot.x, robot.y - 6, p, 26);
  burst(context, robot.x, robot.y - 4, p, [R.gold, R.steel, R.red], { seed: robot.id });
}

function drawRobot(context, robot, stage, time) {
  if (!robot.alive) { drawWreck(context, robot); return; }
  if (robot.state === "drop" && robot.warn < 0.5) return;
  const y = robot.state === "drop" ? robot.y - (1 - robot.warn ** 3) * 300 : robot.y;
  if (robot.type === "wasp") drawWasp(context, robot.x, y, time + robot.id);
  else drawForklift(context, robot.x, y, time + robot.id * 0.3, { dir: robot.dir, cargo: robot.cargo, state: robot.state, angry: stage.alarm > 0 });
}

// ------------------------------------------------------------------ caixa de papelão e o informante

/** Caixa de papelão com o fundo em `base`. `eyes` (0 a 1) abre os olhinhos na fresta. */
export function drawCardboardBox(context, x, base, time, { w = 36, h = 30, eyes = 1, open = false } = {}) {
  const left = Math.round(x - w / 2), top = Math.round(base - h), slit = top + 14;
  castShadow(context, x + 2, base - 1, w / 2 + 3, 5, 0.42);
  sculpt(`cardboard:${w}:${h}:${open}`, w + 24, h + 6, (s) => {
    const l = 12, t = 3;
    if (open) for (const side of [-1, 1]) s.poly(side < 0 ? [[l + 1, t + 1], [l - 10, t + 4], [l - 8, t + 11], [l + 1, t + 8]] : [[l + w - 1, t + 1], [l + w + 10, t + 4], [l + w + 8, t + 11], [l + w - 1, t + 8]], CARDBOARD, side < 0 ? 0.9 : 0.6);
    s.block(l, t, w, h, CARDBOARD, { top: 9, r: 1, light: 0.5 }); s.rect(l + w / 2 - 3, t + 1, 6, 15, CARDBOARD[5]).rect(l + w / 2 + 3, t + 1, 1, 15, CARDBOARD[2]);
    for (const dx of [6, 13]) { s.poly([[l + dx - 1, t + h - 9], [l + dx + 1.5, t + h - 13], [l + dx + 4, t + h - 9]], R.red, 0.4, { out: null }); s.rect(l + dx + 1, t + h - 9, 2, 5, R.red[2]); }
    for (let i = 0; i < 3; i += 1) s.rect(l + w - 13, t + h - 12 + i * 3, 8 - i * 2, 1, CARDBOARD[1]); s.slab(l + 6, slit - top + t, w - 12, 7, R.iron, { r: 3, light: 0.1 });
  }).draw(context, left - 12, top - 3);
  if (eyes > 0 && Math.floor(time * 1.3) % 5) for (const side of [-1, 1]) { const look = Math.round(Math.sin(time * 1.7) * 2); px(context, "#ffffff", x + side * 6 - 2 + look, slit + 1, 5, 5); px(context, OUT, x + side * 6 - 1 + look + Math.sign(look), slit + 2, 2, 3); }
}

/**
 * O Corvo, o informante, dentro da caixa de papelão com os "pés" em (x, y).
 * `rise` (0 a 1) é quanto ele saiu da caixa: 0 é só uma caixa muito suspeita.
 */
export function drawInformant(context, x, y, time, { rise = 0, psst = false, psstText = "", attention = false, talking = false, cheer = false, asleep = false } = {}) {
  if (rise <= 0) {
    drawCardboardBox(context, x, y, time, { w: 46, h: 36, eyes: asleep ? 0 : 1 });
    if (asleep) for (let i = 0; i < 2; i += 1) { const p = (time * 0.4 + i * 0.5) % 1; context.globalAlpha = 1 - p; const zx = x + 18 + p * 12, zy = y - 40 - p * 22; px(context, "#ffffff", zx, zy, 7, 2); px(context, "#ffffff", zx + 3, zy + 2, 2, 2); px(context, "#ffffff", zx, zy + 4, 7, 2); context.globalAlpha = 1; }
    return;
  }
  // Fundo da caixa, o Corvo cortado na borda dela e a frente por cima.
  px(context, OUT, x - 23, y - 37, 46, 12); px(context, CARDBOARD[1], x - 21, y - 35, 42, 8); px(context, CARDBOARD[0], x - 21, y - 31, 42, 6);
  castShadow(context, x + 2, y, 27, 6, 0.4);
  context.save();
  context.beginPath(); context.rect(x - 60, y - 130, 120, 102); context.clip();
  const peek = Math.round((1 - rise) * 46), look = Math.floor(time * 0.7) % 4 === 0 ? 1 : Math.floor(time * 0.7) % 4 === 2 ? -1 : 0;
  drawPerson(context, "informant", x + look, y - 16 + peek, time, { cheer });
  if (talking) px(context, Math.floor(time * 8) % 2 ? "#a02a4c" : "#7e1c3e", x + look - 5, y - 16 + peek - 31, 10, 3);
  context.restore();
  const front = y - 28;
  sculpt("informant-box", 80, 36, (s) => {
    s.slab(17, 4, 46, 29, CARDBOARD, { r: 1, light: 0.56 }); s.rect(18, 5, 44, 2, CARDBOARD[5]);
    for (const side of [-1, 1]) s.poly(side < 0 ? [[19, 4], [4, 1], [6, 10], [19, 11]] : [[61, 4], [76, 1], [74, 10], [61, 11]], CARDBOARD, side < 0 ? 0.9 : 0.62);
    s.slab(25, 13, 30, 7, R.iron, { r: 3, light: 0.1 }); for (const dx of [23, 30]) { s.poly([[dx, 26], [dx + 2.5, 22], [dx + 5, 26]], R.red, 0.4, { out: null }); s.rect(dx + 2, 26, 2, 4, R.red[2]); } for (let i = 0; i < 3; i += 1) s.rect(48, 23 + i * 3, 10 - i * 3, 1, CARDBOARD[1]);
  }).draw(context, x - 40, front - 4);
  const head = y - 72 + peek;
  if (psst && psstText) speech(context, x, head - 4, psstText, "#5a3a8a");
  else if (attention) questMark(context, x, head - 4, time);
}

// ------------------------------------------------------------------ o Capataz

const drawArm = (context, ax, ay, bx, by, w, flash) => tube(context, Array.from({ length: 13 }, (_, i) => ({ x: ax + ((bx - ax) * i) / 12, y: ay + ((by - ay) * i) / 12 })), () => w / 2, R.gold, { flash });
const claw = (open) => sculpt(`foreman-claw:${open}`, 40, 34, (s) => {
  for (const side of [-1, 1]) { const k = open ? 14 : 9; s.limb(20 + side * 5, 7, 3, 20 + side * k, 17, 2.8, R.steel); s.poly([[20 + side * (k - 3), 17], [20 + side * (k + 3), 17], [20 + side * (k - 6), 30]], R.white, side < 0 ? 0.9 : 0.62); s.ball(20 + side * k, 17, 3, 3, R.red); }
  s.slab(10, 2, 20, 9, R.steel, { r: 3, light: 0.62 });
});
function drawClaw(context, x, y, open, holding) {
  if (holding) { orb(context, x, y + 12, 10, holding > 0.5 ? R.white : R.iron); disc(context, x - 3, y + 8, 2, "#ffffff"); }
  claw(Boolean(open)).draw(context, x - 20, y - 8);
}
/** O Capataz: motor vermelho, cabeça de aço, capacete de obra e bigode de escova. Origem em (60, 52). */
const foremanBody = () => sculpt("foreman-body", 120, 96, (s) => {
  const cx = 60, cy = 52;
  for (const side of [-1, 1]) { s.drum(cx + side * 40, cy - 27, 6.4, 22, R.iron, { ry: 2.6 }); s.shape(cx + side * 40 - 7, cy - 20, cx + side * 40 + 7, cy - 15, (x) => Math.abs(x - cx - side * 40) < 6.6, () => 0.7, R.gold); }
  s.block(cx - 49, cy - 9, 98, 38, R.red, { top: 9, r: 8, light: 0.5 }); for (const side of [-1, 1]) { s.slab(cx + side * 37 - 7, cy + 1, 14, 18, R.iron, { r: 3, light: 0.2 }); s.ball(cx + side * 25, cy + 4, 1.8, 1.8, R.gold, { shine: false }); }
  stripes(s, cx - 44, cy + 20, 88, 6, 6); s.rect(cx - 44, cy + 19, 88, 1, INK).rect(cx - 44, cy + 26, 88, 1, INK);
  s.ball(cx, cy - 4, 31, 22, R.steel, { power: 3 }); for (const side of [-1, 1]) s.ball(cx + side * 30, cy - 2, 4, 6, R.steel);
  s.shape(cx - 35, cy - 45, cx + 35, cy - 13, (x, y) => ((x - cx) / 33) ** 2 + ((y - cy + 14) / 26) ** 2 <= 1 && y < cy - 13, (x, y) => 0.92 - (x - cx + 33) / 100 - (y - cy + 40) / 90, R.gold);
  for (const dx of [-14, 14]) s.path([[cx + dx, cy - 36], [cx + dx * 1.3, cy - 25], [cx + dx * 1.4, cy - 16]], R.gold[1]); s.slab(cx - 41, cy - 18, 82, 7, R.gold, { r: 3, light: 0.74 });
  s.slab(cx - 9, cy - 37, 18, 17, R.cream, { r: 3, light: 0.84 }); krantK(s, cx - 5, cy - 34);
  s.slab(cx - 15, cy + 8, 30, 11, R.iron, { r: 4, light: 0.12 });
});
const moustache = () => sculpt("foreman-moustache", 52, 22, (s) => { for (const side of [-1, 1]) { s.poly([[26, 5], [26 + side * 12, 2], [26 + side * 23, 10], [26 + side * 24, 18], [26 + side * 14, 15], [26, 14]], R.bark, (x, y) => 0.86 - (y - 2) / 26 - (side > 0 ? 0.12 : 0)); for (let i = 0; i < 4; i += 1) s.line(26 + side * (3 + i * 5), 6 + i, 26 + side * (4 + i * 5), 13 + i, R.bark[1]); } s.ball(26, 6, 3.4, 3, R.red); });

function drawForeman(context, stage, time) {
  const { boss } = stage;
  if (!boss.visible) return;
  const gone = stage.phase === "secured";
  const drop = gone ? Math.min(1, Math.max(0, stage.phaseTime - 1.2) / 0.8) : 0;
  const hurt = boss.state === "hurt", flash = hurt && boss.time < 0.5 && Math.floor(time * 18) % 2 === 0;
  const shake = hurt && boss.time < 0.8 ? Math.sin(time * 60) * 4 : boss.state === "grab" ? Math.sin(time * 44) * 2 : 0;
  const cx = Math.round(boss.x + shake), cy = Math.round(62 - boss.enter * 130 + (boss.enter || hurt ? 0 : Math.sin(time * 3) * 2) + drop * 10);
  // Carrinho no trilho.
  if (!boss.enter) for (const dx of [-40, -14, 14, 40]) { orb(context, cx + dx, 76, 7, R.steel); disc(context, cx + dx, 76, 2, OUT); }
  // Braços: erguidos para jogar, abertos sobre a esteira para pegar carga.
  const loading = boss.state === "load", grabbing = boss.state === "grab", throwing = boss.state === "barrels" || (loading && boss.throwTime < 0.35 && boss.time > 1);
  for (const side of [-1, 1]) {
    const shoulder = { x: cx + side * 42, y: cy + 6 };
    const hand = grabbing ? { x: cx + side * 8, y: cy + 22 } : loading && !throwing ? { x: cx + side * 9, y: 88 + Math.sin(time * 6 + side) * 3 } : throwing ? { x: cx + side * 58, y: cy - 16 + Math.sin(time * 12 + side) * 6 } : hurt ? { x: cx + side * 52, y: cy + 34 } : { x: cx + side * 56, y: cy + 24 + Math.sin(time * 2 + side) * 3 };
    const elbow = { x: (shoulder.x + hand.x) / 2 + side * 14, y: (shoulder.y + hand.y) / 2 + 4 };
    drawArm(context, shoulder.x, shoulder.y, elbow.x, elbow.y, 12, flash); drawArm(context, elbow.x, elbow.y, hand.x, hand.y, 10, flash);
    orb(context, elbow.x, elbow.y, 7, R.red);
    if (!grabbing) drawClaw(context, hand.x, hand.y + 3, loading || throwing, 0);
  }
  // Corpo: motor vermelho com grade e a plaquinha da Krant.
  const image = foremanBody();
  (flash ? solid(image) : image).draw(context, cx - 60, cy - 52);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i += 1) px(context, side * Math.sin(time * 6 + i) > 0 ? "#ffb347" : "#7a3a1c", cx + side * 37 - 5, cy + 4 + i * 4, 10, 2);
  // Olhos-faróis.
  const angry = ["barrels", "inspect"].includes(boss.state);
  for (const side of [-1, 1]) {
    const ex = cx + side * 13, ey = cy - 4;
    if (hurt) { disc(context, ex, ey, 9, OUT, 8); for (let i = -5; i <= 5; i += 1) { px(context, YELLOW[3], ex + i - 1, ey + i * 0.8 - 1, 3, 3); px(context, YELLOW[3], ex - i - 1, ey + i * 0.8 - 1, 3, 3); } continue; }
    orb(context, ex, ey, 9, grabbing ? R.white : angry ? R.red : R.gold, 7);
    const look = grabbing ? { x: -side * 4, y: 4 } : { x: Math.max(-4, Math.min(4, (stage.player.x - cx) / 30)), y: 1 };
    disc(context, ex + look.x, ey + look.y, 2, OUT, grabbing ? 2 : 4); px(context, "#ffffff", ex + look.x - 2, ey + look.y - 3, 2, 2);
    if (!grabbing) for (let i = 0; i < 20; i += 1) { const fall = (side < 0 ? i : 19 - i) * (angry ? 0.42 : 0.16); px(context, R.steel[2], ex - 10 + i, ey - 9, 1, 2 + fall); px(context, OUT, ex - 10 + i, ey - 7 + fall, 1, 2); }
  }
  // Bigode de escova de aço.
  const twitch = Math.round(Math.sin(time * (angry ? 18 : 4)));
  moustache().draw(context, cx - 26, cy + 1 + twitch);
  if (grabbing) { drawClaw(context, cx, cy + 18, false, Math.floor(time * 16) % 2 ? 1 : 0.3); drawSparks(context, cx, cy + 30, time, 5, 10); }
  // Fumaça das chaminés.
  for (const side of [-1, 1]) for (let i = 0; i < 3; i += 1) { const p = (time * 0.9 + i / 3 + (side > 0 ? 0.2 : 0)) % 1; smoke(context, cx + side * 40 + p * side * 10, cy - 30 - p * 24, 3 + p * 6, 0.55 * (1 - p), hurt ? R.iron : R.slate); }
  if (hurt) { impact(context, cx, cy, boss.time / 0.5, 74); drawSparks(context, cx, cy, time, 6, 34); if (!gone) dizzy(context, cx, cy - 46, time, 32); }
  if (gone) for (let i = 0; i < 5; i += 1) boom(context, cx + (hash(i, 3) - 0.5) * 100, cy + (hash(i, 8) - 0.5) * 60, (stage.phaseTime - i * 0.32) / 0.45, 30);
}

const drumRolling = (frame) => sculpt(`cargo-drum:${frame}`, 44, 32, (s) => {
  s.shape(3, 3, 41, 29, (x, y) => Math.abs(y - 16) < 12.4 && Math.abs(x - 22) < 18.4 - Math.max(0, Math.abs(y - 16) - 9) * 0.6, (x, y) => { const v = (y - 16) / 12; return v < -0.8 ? 0.6 : v < -0.4 ? 0.92 : v < 0.1 ? 0.64 : v < 0.55 ? 0.42 : 0.2; }, R.teal);
  for (const x of [8, 34]) s.rect(x, 4, 3, 25, R.teal[1]).rect(x, 7, 3, 3, R.teal[5]);
  const y = 5 + frame * 4; if (y < 26) { s.slab(15, y, 14, Math.min(9, 28 - y), R.gold, { r: 1, light: 0.76 - frame * 0.08 }); s.rect(21, y + 2, 2, Math.max(1, Math.min(5, 24 - y)), INK); }
});
function drawBarrel(context, barrel, time) {
  const x = (barrel.col + 0.5) * T, y = barrel.y;
  if (!barrel.alive) {
    const p = barrel.age / 0.35;
    boom(context, x, y, p, 18); burst(context, x, y, p, [R.teal, R.steel, R.gold], { seed: barrel.col });
    return;
  }
  if (barrel.warn < 1) return;
  castShadow(context, x + 2, y + 13, 20, 5, 0.46);
  drumRolling(Math.floor(time * 12) % 6).draw(context, x - 22, y - 16);
}

function drawParcel(context, parcel, time) {
  const x = (parcel.x + 0.5) * T, ground = (parcel.y + 0.5) * T;
  if (parcel.hit) {
    const p = (parcel.age - 1.1) / 0.3;
    smoke(context, x, ground, 8 + p * 12, 0.7 * (1 - p), R.sand); burst(context, x, ground, p, [R.wood, CARDBOARD, R.wood], { spread: 24 });
    return;
  }
  if (parcel.warn < 0.4) return;
  const y = ground - (1 - ((parcel.warn - 0.4) / 0.6) ** 2) * 240, tilt = Math.round(Math.sin(time * 14) * 3);
  krantBox(false).draw(context, x - 24 + tilt, y - 50);
}

/** Facho de luz de um holofote voador: um cone em degraus até o chão. */
function drawBeam(context, watcher, color, alpha) {
  context.save();
  context.globalCompositeOperation = "lighter";
  context.globalAlpha = alpha;
  for (let i = 0; i < 12; i += 1) { const p = i / 11, half = 6 + p * (LIGHT_RADIUS - 6); px(context, color, watcher.x - half, watcher.y - 54 + i * 5, half * 2, 5); }
  context.restore();
}

export function drawCargoEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  // O Corvo espia pela janela quebrada (e comemora a cada prova).
  drawInformant(context, 60, 446, time, { rise: stage.cheer ? 1 : 0.55, cheer: stage.cheer });
  const { player } = stage;
  const hero = () => {
    drawHero();
    if (!player.alive || !(stage.hidden || stage.hiding)) return;
    // A caixa cai por cima do jogador.
    const fall = stage.hidden ? 0 : (1 - stage.hiding) * 34;
    context.globalAlpha = stage.hidden ? 1 : 0.35 + stage.hiding * 0.65;
    drawCardboardBox(context, player.x, player.y + 18 - fall, time, { w: 38, h: 46, eyes: stage.hidden ? 1 : 0 });
    context.globalAlpha = 1;
  };
  // Fila de profundidade: contêineres, provas, robôs, tambores e jogador, de trás para a frente.
  const airborne = (robot) => robot.alive && robot.state === "drop";
  const cast = [
    ...stage.containers.filter((entry) => !entry.lift).map((entry) => ({ y: (entry.y + 0.5) * T, draw: () => drawContainer(context, entry, stage, time) })),
    ...stage.items.map((item) => ({ y: (item.y + 0.5) * T + 1, draw: () => drawItem(context, item, stage, time) })),
    ...stage.robots.filter((robot) => !airborne(robot)).map((robot) => ({ y: robot.y, draw: () => drawRobot(context, robot, stage, time) })),
    ...stage.barrels.map((barrel) => ({ y: barrel.y, draw: () => drawBarrel(context, barrel, time) })),
    { y: heroY, draw: hero },
  ];
  cast.sort((a, b) => a.y - b.y).forEach((entry) => entry.draw());
  drawFront();
  for (const entry of stage.containers) if (entry.lift) drawContainer(context, entry, stage, time);
  for (const robot of stage.robots) if (airborne(robot)) drawRobot(context, robot, stage, time);
  drawForeman(context, stage, time);
  for (const parcel of stage.parcels) drawParcel(context, parcel, time);
}

// ------------------------------------------------------------------ iluminação

const LAMPS = [[180, 60], [340, 60], [60, 220], [460, 220], [260, 220], [120, 400], [400, 400]];

function roomLights(stage, time, still) {
  const lights = [], { boss, player } = stage;
  if (player.alive) lights.push({ x: player.x, y: player.y - 4, r: stage.hidden ? 70 : 104, p: 1 });
  const bright = stage.phase === "secured" ? Math.min(1.6, stage.phaseTime) : 0;
  LAMPS.forEach(([x, y], i) => lights.push({ x, y, r: 128, p: (stage.act === 2 ? 0.75 : 0.52) + (still || i !== 3 ? 0 : Math.floor(time * 9) % 7 ? 0 : -0.35) }));
  lights.push({ x: 60, y: 430, r: 90, p: 0.8 });
  if (bright) lights.push({ x: 260, y: 220, r: 700, p: bright });
  for (const watcher of stage.watchers) if (watcher.state !== "off") lights.push({ x: watcher.x, y: watcher.y, r: LIGHT_RADIUS + 26, p: 1.2 });
  for (const entry of stage.containers) if (!entry.lift) lights.push({ x: (entry.x + 1) * T, y: entry.y * T + 16, r: 54, p: 0.4 });
  for (const item of stage.items) lights.push({ x: (item.x + 0.5) * T, y: (item.y + 0.5) * T, r: 72, p: 0.9 });
  for (const robot of stage.robots) if (robot.alive && robot.state !== "drop") { lights.push({ x: robot.x, y: robot.y - 6, r: 46, p: 0.55 }); if (robot.type === "forklift") for (let i = 1; i < 4; i += 1) lights.push({ x: robot.x + robot.dir.x * i * 26, y: robot.y + robot.dir.y * i * 26, r: 26 + i * 8, p: 0.3 }); }
  for (const bomb of stage.bombs) lights.push({ x: (bomb.x + 0.5) * T, y: (bomb.y + 0.5) * T, r: 66, p: still ? 0.6 : 0.55 + Math.sin(time * 12) * 0.12 });
  for (const blast of stage.blasts) lights.push({ x: (blast.x + 0.5) * T, y: (blast.y + 0.5) * T, r: 80, p: 1 });
  if (boss.visible) lights.push({ x: boss.x, y: 70, r: 150, p: 1 });
  if (boss.active) for (const belt of stage.belts) if (belt.dir) for (let y = BELT_TOP; y <= BELT_BOTTOM; y += 2) lights.push({ x: (belt.x + 0.5) * T, y: (y + 0.5) * T, r: 52, p: 0.6 });
  if (stage.landed) for (const { x } of BELTS) lights.push({ x: (x + 0.5) * T, y: 20, r: 90, p: 0.6 });
  if (boss.beam !== null) for (let y = 80; y < 420; y += 40) lights.push({ x: (boss.beam + 0.5) * T, y, r: 70, p: 1 });
  return lights;
}

/** Marca em cima do jogador: "?" enchendo na luz e "!" com o alarme. */
function drawExposure(context, stage, time) {
  const { player, exposure, alarm } = stage;
  if (!player.alive || (!exposure && !alarm) || (alarm && stage.hidden)) return;
  const x = Math.round(player.x), y = Math.round(player.y) - 58 - (alarm ? Math.round(Math.abs(Math.sin(time * 12)) * 3) : 0);
  // Balão com a exclamação do jogo ou a interrogação, enchendo de cor conforme a luz.
  const fill = alarm ? 1 : exposure;
  sculpt("cargo-notice", 24, 32, (s) => { s.slab(2, 2, 20, 23, R.cream, { r: 6, light: 0.86 }); s.poly([[8, 23], [16, 23], [12, 30]], R.cream, 0.6, { out: null }); s.outline(); }).draw(context, x - 12, y - 14);
  const rise = Math.round(19 * fill); px(context, alarm ? RED[3] : YELLOW[2], x - 8, y + 9 - rise, 16, rise);
  if (alarm) { px(context, "#ffffff", x - 2, y - 8, 4, 10); px(context, "#ffffff", x - 2, y + 4, 4, 4); }
  else for (const [a, b, w, h] of [[-4, -7, 8, 3], [-5, -5, 3, 3], [2, -5, 3, 5], [-1, -1, 4, 3], [-1, 1, 3, 2], [-1, 5, 3, 3]]) px(context, OUT, x + a, y + b, w, h);
}

/** Escuridão, holofotes, giroflex do alarme, inspeção do Capataz e o tremor das pancadas. */
export function drawCargoAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const { boss, phase, phaseTime, alarm } = stage;
  paintDarkness(context, width, height, roomLights(stage, time, reducedMotion), { maxDark: 0.74, tint: [6, 12, 34] });
  context.save();
  context.globalCompositeOperation = "lighter";
  const halo = (x, y, r, color, alpha) => glow(context, x, y, r * 1.5, color, alpha * 1.7);
  for (const [x, y] of LAMPS) halo(x, y, 42, "#7a4a18", 0.1);
  for (const entry of stage.containers) if (!entry.open && !entry.lift) halo(entry.x * T + 59, entry.y * T + 17, 11, "#b82c3c", 0.3);
  for (const robot of stage.robots) if (robot.alive && robot.type === "wasp" && robot.state !== "drop") halo(robot.x, robot.y - 8, 16, "#b82c3c", 0.3);
  // Poça de luz de cada holofote: contorno firme, para dar para ler a área perigosa.
  for (const watcher of stage.watchers) if (watcher.state !== "off") {
    const color = alarm ? "#c02838" : watcher.seeing ? "#c0801c" : "#8a8448";
    context.globalAlpha = 0.34; pixelEllipse(context, watcher.x, watcher.y, LIGHT_RADIUS, LIGHT_RADIUS, color); context.globalAlpha = 0.22; pixelEllipse(context, watcher.x, watcher.y, LIGHT_RADIUS - 12, LIGHT_RADIUS - 12, color);
  }
  context.restore();
  for (const watcher of stage.watchers) {
    const off = watcher.state === "off", lift = off ? Math.max(0, 54 - watcher.time * 180) : Math.min(54, 54);
    if (!off) {
      drawBeam(context, watcher, alarm ? "#c02838" : "#a89850", 0.13);
      for (let i = 0; i < 28; i += 1) { const a = (i / 28) * Math.PI * 2 + (reducedMotion ? 0 : time * 0.4); px(context, alarm ? RED[4] : watcher.seeing ? "#ffd75e" : "#fff5c4", watcher.x + Math.cos(a) * LIGHT_RADIUS - 1, watcher.y + Math.sin(a) * LIGHT_RADIUS - 1, 3, 3); }
    }
    drawWatcher(context, watcher.x, watcher.y - lift - (off ? 0 : 6), time + watcher.id, { off, angry: alarm > 0 });
  }
  if (boss.active && boss.state === "inspect") {
    if (boss.beam === null) {
      // Aviso: a tela escurece nas bordas e setas mostram de que lado vem a luz.
      const from = boss.beamDir > 0 ? T + 6 : width - T - 18, push = reducedMotion ? 0 : (time * 30) % 10;
      for (let y = 110; y < 400; y += 40) arrow(context, from + 6 + (boss.beamDir > 0 ? push : -push), y, { x: boss.beamDir > 0 ? 1 : -1, y: 0 }, R.gold);
    } else {
      const x = (boss.beam + 0.5) * T;
      context.save();
      context.globalCompositeOperation = "lighter";
      for (const [half, alpha] of [[44, 0.2], [32, 0.2], [16, 0.2]]) { context.globalAlpha = alpha; px(context, "#d8c860", x - half, 80, half * 2, height - 120); }
      context.restore();
      for (const side of [-1, 1]) for (let y = 80; y < height - 40; y += 10) px(context, "#fff5c4", x + side * 44 - 1, y, 3, 6);
    }
  }
  drawExposure(context, stage, time);
  if (phase === "secured" && phaseTime > 1.4 && phaseTime < 2.2 && !reducedMotion) { context.globalAlpha = 1 - (phaseTime - 1.4) / 0.8; px(context, "#fff5c4", 0, 0, width, height); context.globalAlpha = 1; }
  if (alarm > 0) {
    // Alarme: a sala inteira pulsa em vermelho.
    context.globalAlpha = reducedMotion ? 0.1 : 0.07 + Math.abs(Math.sin(time * 5)) * 0.12; px(context, "#ff2a3c", 0, 0, width, height); context.globalAlpha = 1;
  }
  if (reducedMotion) return;
  for (let i = 0; i < 14; i += 1) {
    const x = (hash(i, 5) * 700 + Math.sin(time * 0.6 + i) * 22 + time * 4) % width, y = height - ((time * (5 + hash(i, 4) * 7) + hash(i, 7) * 600) % height);
    px(context, "rgba(200,225,240,.3)", x, y, 2, 2);
  }
  // Pancadas sacodem a tela inteira.
  const since = phase === "arrival" ? phaseTime - 3.2 : boss.state === "hurt" ? boss.time : -1;
  const force = since >= 0 && since < 0.6 ? (0.6 - since) * 12 : phase === "arrival" && phaseTime > 1.6 && phaseTime < 3.2 ? 1.5 : 0;
  if (force) context.drawImage(context.canvas, Math.round(Math.sin(time * 70) * force), Math.round(Math.cos(time * 57) * force));
}

// ------------------------------------------------------------------ o armazém visto da cidade

/**
 * O armazém à noite em Ampéria, num canvas de 384×230 em que (0, 64) é o canto de cima da arte do
 * prédio: luz vazando por baixo dos portões, sombras passando, sirene da Krant e um Olheiro de ronda.
 */
export function drawCityWarehouse(context, time) {
  context.save();
  context.translate(0, 64);
  const base = 159;
  [92, 192, 292].forEach((cx, i) => {
    // Luz escapando por baixo do portão, com os pés dos robôs passando na fresta.
    const flicker = 0.75 + Math.sin(time * 5 + i * 2) * 0.12, walk = ((time * 22 + i * 40) % 120) - 20;
    context.globalAlpha = flicker; px(context, R.gold[4], cx - 32, base - 11, 64, 4); px(context, R.gold[5], cx - 32, base - 10, 64, 1);
    context.globalAlpha = flicker * 0.3; for (let s = 0; s < 14; s += 1) { context.globalAlpha = flicker * 0.34 * (1 - s / 14); px(context, R.gold[3], cx - 32 - s, base - 6 + s, 64 + s * 2, 1); }
    context.globalAlpha = 1;
    if (walk > 0 && walk < 52) { px(context, OUT, cx - 32 + walk, base - 11, 8, 4); px(context, OUT, cx - 19 + walk, base - 11, 5, 4); }
  });
  const beam = Math.sin(time * 4);
  for (const side of [-1, 1]) for (let i = 0; i < 18; i += 1) { context.globalAlpha = Math.max(0, 0.4 - i * 0.022) * Math.max(0, beam * side); px(context, R.red[4], 142 + side * (9 + i * 3) - (side < 0 ? 3 : 0), 79 - i * 0.6, 3, 3 + i * 1.2); }
  context.globalAlpha = 1;
  sculpt("depot-siren", 22, 18, (s) => { s.shape(3, 1, 19, 13, (x, y) => ((x - 11) / 7) ** 2 + ((y - 12) / 10) ** 2 < 1 && y < 12, (x, y) => 0.86 - (x - 4) / 24, R.red); s.slab(1, 11, 20, 6, R.steel, { r: 2, light: 0.7 }); }).draw(context, 131, 70);
  disc(context, 142 + beam * 4, 77, 2, "#ffffff");
  // Olheiro de ronda na frente do prédio.
  const x = 190 + Math.sin(time * 0.35) * 120, y = 26 + Math.sin(time * 0.9) * 6;
  for (let i = 0; i < 18; i += 1) { const p = i / 17, half = 6 + p * 24; context.globalAlpha = 0.17 * (1 - p * 0.5); px(context, "#ffe9a0", x - half, y + 14 + i * 6, half * 2, 6); }
  context.globalAlpha = 1;
  drawWatcher(context, x, y, time);
  context.restore();
}

/** Contêiner com um "?" para os ícones da missão. */
export const CARGO_ICON = Object.freeze({
  rows: [
    ".kkkkkkkkkkkkk.", "krrrrrrrrrrrrrk", "kRRRRRRRRRRRRRk", "kkkkkkkkkkkkkkk", "kRdRdkkkkkdRdRk", "kRdRkyyyyykdRdk", "kRdRkykkkykdRdk",
    "kRdRkkkyyykdRdk", "kRdRdkkyykkRdRk", "kRdRdRkkkkdRdRk", "kRdRdRkyykdRdRk", "kdddddkkkkddddk", "kkkkkkkkkkkkkkk",
  ],
  colors: { k: OUT, r: HULLS[0][3], R: HULLS[0][2], d: HULLS[0][1], y: YELLOW[3] },
});
