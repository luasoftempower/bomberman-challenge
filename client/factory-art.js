// Arte da missão "Fábrica de Drones": a linha de montagem, a sala das prensas e o hangar da Rainha.
// Tudo esculpido com o traço do jogo (client/sculpt.js); a lógica e os tempos ficam em factory-stage.js.
import { CRATE, TILE_SIZE } from "../shared/constants.js";
import { AWAKEN_SECONDS, BEAM_RADIUS, BELT, BELT_SPEED, FACTORY_ACTS, GATE, LIFT_AT, MACHINES, MACHINE_HP, MACHINE_WIDTH, PRESSES, PRESS_COOL_SECONDS, QUEEN_AT, RIDE_SECONDS, STRIKE_HIT_SECONDS, SWARM_SECONDS } from "./factory-stage.js";
import { characterFor, drawCyborg } from "./identity.js";
import { arrow, bolt, boom, burst, crackle, disc, dizzy, fallShadow, glow, impact, smoke, sparks, warnTile } from "./fx.js";
import { emblem, floor, piece, place, plateFloor, steelCrate } from "./props.js";
import { INK, R, castShadow, clamp, hash, noise, sculpt, solid } from "./sculpt.js";
import { paintDarkness } from "./plant-art.js";
import { drawPerson, questMark, speech } from "./plaza-art.js";
import { prop } from "./people.js";

const T = TILE_SIZE;
const px = (context, color, x, y, width, height) => { context.fillStyle = color; context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height)); };
const tone = (ramp, light) => ramp[Math.max(0, Math.min(5, Math.floor(light * 6)))];
const mid = (tile) => ({ x: (tile.x + 0.5) * T, y: (tile.y + 0.5) * T });
const CONCRETE = ["#2a2a4c", "#40456a", "#5c658a", "#7c88a6", "#a2b0c4", "#d4e0e8"], WARM = ["#2c1c38", "#46304e", "#654862", "#866478", "#ac8a92", "#dcc0b8"], NIGHT = ["#101636", "#1a234c", "#273464", "#374a80", "#5870a4", "#9cb8d8"];
const HULL = { foe: R.iron, ally: R.white, off: R.stone }, TRIM = { foe: R.red, ally: R.blue, off: R.slate }, EYE = { foe: "#ff5a4a", ally: "#22dcf6", off: "#3a4270" };

// ------------------------------------------------------------------ pisos

const linePlates = plateFloor(CONCRETE, { seed: 5, light: 0.5 }), pressPlates = plateFloor(WARM, { seed: 9, light: 0.46, rust: R.copper }), hangarPlates = plateFloor(NIGHT, { seed: 13, light: 0.46, tread: false });
/** Tinta gasta por cima da chapa. */
const worn = (x, y, seed) => noise(x / 6, y / 5, seed) > 0.3;
const lineFloor = (x, y) => {
  // Corredor amarelo de segurança dos dois lados da esteira.
  if ((Math.abs(y - 194) < 3 || Math.abs(y - 246) < 3) && worn(x, y, 3)) return tone(R.gold, 0.56);
  return linePlates(x, y);
};
const hangarFloor = (x, y) => {
  // Pista de pouso: dois anéis e um grande K da Krant no meio.
  const dx = x + 0.5 - 260, dy = y + 0.5 - 220, d = Math.hypot(dx, dy);
  if ((Math.abs(d - 132) < 5 || Math.abs(d - 116) < 1.6) && worn(x, y, 4)) return tone(R.gold, 0.58 - (dx + dy) / 700);
  const k = dx > -44 && dx < -24 && Math.abs(dy) < 52 ? 1 : dx >= -24 && dx < 46 && Math.abs(Math.abs(dy) - (dx + 24) * 0.78) < 12 && Math.abs(dy) < 52 ? 1 : 0;
  if (k && worn(x, y, 8)) return tone(R.red, 0.44 + (noise(x / 9, y / 8, 2) - 0.5) * 0.2);
  return hangarPlates(x, y);
};

// ------------------------------------------------------------------ paredes

const hazard = (s, x, y, w, h) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) s.px(x + i, y + j, (i + j) % 16 < 8 ? R.gold[j < 2 ? 4 : 3] : INK); };
/** Drone apagado, encaixado no berço da parede. */
const sleeper = (s, cx, cy) => { s.slab(cx - 17, cy - 14, 34, 28, R.iron, { r: 5, light: 0.2 }); s.ball(cx, cy, 11, 9, R.steel); s.slab(cx - 7, cy - 3, 14, 6, R.iron, { r: 3, light: 0.14 }); for (const k of [-1, 1]) s.ball(cx + k * 12, cy - 7, 4, 2, R.slate, { shine: false }); };
const WALLS = { line: [CONCRETE, R.copper], press: [WARM, R.gold], hangar: [NIGHT, R.cyan] };
const walls = (id, width, height) => sculpt(`factory-walls:${id}`, width, height, (s) => {
  const [ramp, trim] = WALLS[id], inner = (x, y) => x >= T && y >= T && x < width - T && y < height - T;
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) if (!inner(x, y)) {
    const u = (x + (Math.floor(y / 20) % 2) * 17) % 34, v = y % 20;
    s.px(x, y, u < 1 || v < 1 ? ramp[0] : tone(ramp, 0.34 + (hash(Math.floor((x + (Math.floor(y / 20) % 2) * 17) / 34), Math.floor(y / 20), 3) - 0.5) * 0.14 + (v < 3 ? 0.12 : 0) + (noise(x / 7, y / 6, 5) - 0.5) * 0.12));
  }
  // Canos correndo pela parede de cima, com juntas.
  s.limb(-4, 5, 4, width + 4, 5, 4, trim); for (let i = 0; i < 8; i += 1) s.slab(18 + i * 70, 0, 8, 11, R.steel, { r: 2, light: 0.66 });
  if (id === "hangar") for (let i = 0; i < 11; i += 1) sleeper(s, 60 + i * T, 23);
  else for (let i = 0; i < 5; i += 1) {
    const x = 50 + i * 90;
    if (i % 2) { s.slab(x, 13, 60, 21, R.iron, { r: 3, light: 0.3 }); for (let k = 0; k < 5; k += 1) s.slab(x + 5 + k * 10, 17, 7, 13, id === "line" ? R.cyan : R.red, { r: 1, light: 0.34 + hash(i, k) * 0.36, out: null }); }
    else { s.slab(x, 12, 56, 23, id === "line" ? R.red : R.darkwood, { r: 2, light: 0.52 }); s.slab(x + 5, 16, 15, 15, R.cream, { r: 2, light: 0.72 }); emblem(s, "krant", x + 13, 23); for (let k = 0; k < 3; k += 1) s.rect(x + 25, 17 + k * 5, 24 - k * 6, 2, R.cream[4]); }
  }
  for (const x of [-3, width - 37]) for (let i = 0; i < 4; i += 1) {
    const y = 58 + i * 86; if (id === "line" && Math.abs(y + 14 - 220) < 40) continue;
    s.slab(x, y, 40, 30, R.steel, { r: 3, light: 0.46 }); for (let k = 0; k < 4; k += 1) s.rect(x + 8, y + 6 + k * 5, 24, 2, R.steel[0]);
  }
  for (let i = 0; i < 6; i += 1) { const x = 48 + i * 74; s.block(x, height - 33, 54, 34, i % 2 ? R.steel : ramp, { top: 12, r: 4, light: 0.42 }); if (i % 2) for (let k = 0; k < 4; k += 1) s.ball(x + 10 + k * 11, height - 12, 3, 3, [R.red, R.gold, R.moss, R.cyan][k], { shine: false }); else s.slab(x + 12, height - 17, 30, 9, trim, { r: 2, light: 0.6 }); }
  // Rodapé de perigo em volta do piso.
  s.slab(34, 34, width - 68, 6, trim, { r: 1, light: 0.6 }); s.slab(34, height - T, width - 68, 5, trim, { r: 1, light: 0.56 }); for (const x of [34, width - T]) s.slab(x, 34, 6, height - 68, trim, { r: 1, light: 0.56 });
  if (id === "line") for (const [x, flip] of [[0, false], [width - T, true]]) {
    // Boca de cada ponta da esteira.
    s.slab(x - 3, 186, 46, 68, R.steel, { r: 5, light: 0.58 }); hazard(s, x, 188, T, 7); hazard(s, x, 245, T, 7); s.rect(flip ? x : x + 6, 197, 34, 46, "#0c0e24");
  }
  for (let y = T; y < height - T; y += 1) for (let x = T; x < width - T; x += 1) s.erase(x, y);
});

// ------------------------------------------------------------------ objetos fixos

const girder = piece("factory-girder", (s) => {
  s.block(5, 52, 38, 17, R.steel, { top: 7, r: 3 }); s.drum(24, 19, 12, 42, R.copper, { ry: 5 });
  for (let y = 36; y < 48; y += 1) for (let x = 10; x < 38; x += 1) if (s.alpha(x, y) && (x + y) % 12 < 6) s.px(x, y, INK); s.block(8, 12, 32, 14, R.steel, { top: 8, r: 3 }); s.ball(24, 16, 4, 3, R.gold);
});
/** Braço de montagem parado sobre um pedestal: a coluna da sala das prensas. */
const armPost = (k) => piece(`factory-arm:${k}`, (s) => {
  s.block(5, 48, 38, 21, R.iron, { top: 9, r: 4 }); s.slab(9, 61, 30, 5, R.gold, { r: 1, light: 0.6 }); s.drum(24, 37, 11, 18, R.gold, { ry: 4 });
  const d = k ? 1 : -1; s.limb(24, 40, 5, 24 + d * 9, 23, 4, R.gold); s.limb(24 + d * 9, 23, 4, 24 - d * 6, 12, 3, R.gold); s.ball(24 + d * 9, 23, 5, 5, R.iron); s.ball(24 - d * 6, 13, 4, 4, R.iron); for (const q of [-1, 1]) s.limb(24 - d * 6 + q * 3, 15, 1.4, 24 - d * 8 + q * 4, 22, 1.2, R.steel);
});
/** Tanque de combustível do hangar. */
const tank = piece("factory-fuel", (s) => { s.drum(24, 27, 17, 41, R.teal, { ry: 6, bulge: 2 }); s.slab(6, 45, 36, 5, R.gold, { r: 1, light: 0.62 }); s.ball(24, 32, 6, 3, R.iron, { shine: false }); s.limb(24, 30, 2, 24, 21, 2, R.steel); s.ball(24, 20, 5, 3, R.red); emblem(s, "bolt", 24, 57, "#e8ffff"); });
/** Caixa aberta com peças de drone. */
const partsBox = (k) => piece(`factory-parts:${k}`, (s) => {
  s.block(5, 34, 38, 35, k ? R.blue : R.copper, { top: 14, r: 4 }); s.slab(9, 36, 30, 10, R.iron, { r: 3, light: 0.14 });
  s.ball(17, 38, 7, 6, R.steel); s.slab(12, 37, 10, 4, R.iron, { r: 2, light: 0.2 }); s.ball(30, 40, 5, 5, R.gold); s.ball(30, 40, 2, 2, R.iron, { shine: false }); s.limb(24, 42, 1.6, 36, 31, 1.4, R.red);
  s.slab(13, 53, 22, 11, R.cream, { r: 2, light: 0.7 }); emblem(s, "krant", 24, 58);
});

export const factoryActOf = (grid, columns) => (grid[2 * columns + 3] === "#" ? 0 : grid[3 * columns + 4] === "#" ? 2 : 1);

export function drawFactoryStatic(context, grid, columns, rows) {
  const act = factoryActOf(grid, columns), { id, layout } = FACTORY_ACTS[act], width = columns * T, height = rows * T;
  floor(context, width, height, [lineFloor, pressPlates, hangarFloor][act], `factory-${id}`);
  walls(id, width, height).draw(context, 0, 0);
  px(context, "rgba(16,8,44,.34)", T, T, width - T * 2, 6);
  if (act === 0) for (const { x, y } of MACHINES) castShadow(context, (x + 1.5) * T + 4, y * T + 37, 64, 8, 0.4);
  if (act === 1) for (const press of PRESSES) pressPlate(press.w, press.h).draw(context, press.x * T, press.y * T);
  for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) {
    const cell = grid[y * columns + x], left = x * T, top = y * T;
    if (cell === CRATE) { castShadow(context, left + 23, top + 38, 20, 5); place(context, (x + y) % 3 ? partsBox((x + y) % 2) : steelCrate("factory", R.steel, { trim: R.copper, lightRamp: R.red, vent: true }), left, top); }
    else if (layout[y][x] === "#") { castShadow(context, left + 23, top + 38, 20, 5); place(context, act === 0 ? girder : act === 1 ? armPost(x > 6 ? 1 : 0) : tank, left, top); }
  }
}

// ------------------------------------------------------------------ esteira

const beltBed = sculpt("factory-belt", 440, 48, (s) => {
  s.slab(-4, 1, 448, 46, R.iron, { r: 2, light: 0.36 }); s.slab(-4, 0, 448, 7, R.steel, { r: 2, light: 0.72 }); s.slab(-4, 41, 448, 7, R.steel, { r: 2, light: 0.52 });
  for (let i = 0; i < 22; i += 1) { s.ball(10 + i * 20, 3, 1.6, 1.6, R.gold, { shine: false }); s.ball(10 + i * 20, 44, 1.6, 1.6, R.gold, { shine: false }); }
});
const chevron = sculpt("factory-chevron", 16, 22, (s) => s.poly([[2, 1], [7, 1], [14, 11], [7, 21], [2, 21], [8, 11]], R.gold, 0.62));
function drawBelt(context, stage, time) {
  const left = BELT.from * T, top = BELT.y * T, width = (BELT.to - BELT.from + 1) * T, roll = stage.gate ? 0 : (time * BELT_SPEED) % T;
  beltBed.draw(context, left, top - 4);
  context.save(); context.beginPath(); context.rect(left, top + 3, width, 34); context.clip();
  for (let x = -T; x < width + T; x += 10) { px(context, R.iron[4], left + x + (roll % 10), top + 3, 1, 34); px(context, R.iron[0], left + x + (roll % 10) + 1, top + 3, 2, 34); }
  for (let x = -T; x < width; x += T) chevron.draw(context, left + x + roll + 12, top + 9);
  context.restore();
}

// ------------------------------------------------------------------ máquinas

const machinePiece = (id, wrecked) => sculpt(`factory-machine:${id}:${wrecked}`, 132, 72, (s) => {
  const ramp = wrecked ? R.stone : { stamp: R.copper, weld: R.blue, paint: R.purple }[id];
  s.block(5, 14, 122, 55, ramp, { top: 19, r: 8, light: 0.5 }); s.slab(1, 60, 130, 10, R.iron, { r: 3, light: 0.46 });
  for (const x of [12, 120]) for (const y of [38, 54]) s.ball(x, y, 2, 2, R.steel, { shine: false });
  // Janela da câmara de trabalho, no meio da frente.
  s.slab(38, 35, 56, 23, R.steel, { r: 5, light: 0.66 }); s.slab(42, 38, 48, 17, wrecked ? R.iron : { stamp: R.gold, weld: R.cyan, paint: R.pink }[id], { r: 3, light: wrecked ? 0.16 : 0.5 });
  if (wrecked) { s.path([[14, 22], [30, 30], [26, 40], [40, 52]], INK); s.path([[118, 20], [100, 29], [108, 44], [96, 58]], INK); s.poly([[48, 18], [60, 12], [72, 20], [82, 13], [78, 27], [54, 28]], R.iron, 0.2); for (const [x, y] of [[50, 42], [70, 47], [82, 41]]) s.line(x, y, x + 5, y + 8, INK); return; }
  if (id === "stamp") { for (const x of [34, 98]) s.drum(x, 4, 7, 22, R.steel, { ry: 3 }); s.slab(26, 2, 80, 9, R.gold, { r: 3, light: 0.7 }); s.slab(55, 38, 22, 8, R.steel, { r: 2, light: 0.7 }); }
  else if (id === "weld") { for (const k of [-1, 1]) { s.limb(66 + k * 38, 24, 5, 66 + k * 28, 9, 4, R.gold); s.limb(66 + k * 28, 9, 4, 66 + k * 9, 17, 2.4, R.steel); s.ball(66 + k * 28, 9, 5, 5, R.iron); } }
  else for (const [x, paint] of [[30, R.red], [54, R.gold], [78, R.moss], [102, R.cyan]]) { s.drum(x, 3, 9, 25, paint, { ry: 4 }); s.ball(x, 8, 5, 2.4, R.iron, { shine: false }); }
  s.ball(22, 46, 7, 7, R.cream, { shine: false }); s.line(22, 46, 26, 42, R.red[2]); s.slab(103, 40, 13, 12, R.iron, { r: 2, light: 0.3 }); s.ball(106, 45, 2, 2, R.red, { shine: false }); s.ball(112, 45, 2, 2, R.moss, { shine: false });
});
function drawMachine(context, machine, stage, time) {
  const left = machine.x * T - 6, foot = (machine.y + 1) * T, cx = (machine.x + MACHINE_WIDTH / 2) * T, dead = machine.hp <= 0, shake = machine.hurt < 0.5 ? Math.round(Math.sin(time * 60) * 3) : dead || stage.gate ? 0 : Math.round(Math.sin(time * 26) * 0.6);
  const image = machinePiece(machine.id, dead), flash = machine.hurt < 0.35 && Math.floor(time * 18) % 2 === 0;
  (flash ? solid(image) : image).draw(context, left + shake, foot - 69);
  if (dead) {
    if (machine.time < 1) { boom(context, cx, foot - 30, machine.time, 40); burst(context, cx, foot - 30, machine.time, [R.copper, R.steel, R.iron, R.gold], { count: 16, spread: 70, rise: 50 }); }
    for (let i = 0; i < 3; i += 1) { const p = (time * 0.5 + i / 3) % 1; smoke(context, cx - 18 + i * 18, foot - 52 - p * 26, 5 + p * 6, 0.5 * (1 - p), R.slate); }
    return;
  }
  // Trabalho dentro da janela.
  if (Math.floor(time * 5) % 2) sparks(context, cx, foot - 22, time, { amount: 3, radius: 12, color: R.gold[4] });
  for (let i = 0; i < MACHINE_HP; i += 1) disc(context, cx - 7 + i * 14, foot - 5, 3, i < machine.hp ? "#ffe14d" : "#3a1c30");
  if (machine.hp < MACHINE_HP) smoke(context, cx + 36, foot - 58 - ((time * 18) % 18), 6, 0.45, R.slate);
  if (machine.open) {
    // Aberta: campo quebrado e a barra do tempo que falta.
    crackle(context, cx, foot - 34, time, 5, 46);
    px(context, INK, cx - 32, foot - 82, 64, 8); px(context, "#24304c", cx - 30, foot - 80, 60, 4); px(context, machine.left < 0.3 && Math.floor(time * 8) % 2 ? "#ff8264" : "#7cf6ff", cx - 30, foot - 80, 60 * machine.left, 4);
  } else {
    // Escudo: cúpula de hexágonos que ondula.
    const pulse = 0.34 + Math.sin(time * 4 + machine.x) * 0.08;
    context.globalAlpha = pulse; shieldPiece.draw(context, cx - 76, foot - 82); context.globalAlpha = 1;
  }
}
const shieldPiece = sculpt("factory-shield", 152, 90, (s) => {
  const inside = (x, y) => Math.abs((x - 76) / 73) ** 3 + Math.abs((y - 45) / 42) ** 3 <= 1;
  for (let y = 0; y < 90; y += 1) for (let x = 0; x < 152; x += 1) {
    if (!inside(x, y)) continue;
    const row = Math.floor(y / 12), u = (x + (row % 2) * 8) % 16, v = y % 12, rim = !inside(x + (x - 76) * 0.05, y + (y - 45) * 0.08);
    s.px(x, y, rim ? "#ffd0c8" : u < 1 || (v < 1 && u > 3 && u < 13) ? "#ff9c88" : (x + y) % 2 ? "#e34c48" : "#b42e3e");
  }
});

// ------------------------------------------------------------------ prensas

const pressPlate = (w, h) => sculpt(`factory-press-plate:${w}:${h}`, w * T, h * T, (s) => {
  const W = w * T, H = h * T; s.slab(1, 1, W - 2, H - 2, R.gold, { r: 5, light: 0.6 });
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (s.alpha(x, y) && (x + y) % 16 < 8 && x > 2 && y > 2 && x < W - 3 && y < H - 3) s.px(x, y, INK);
  s.slab(8, 8, W - 16, H - 16, R.steel, { r: 4, light: 0.44 }); for (let y = 14; y < H - 14; y += 8) for (let x = 14; x < W - 12; x += 8) s.ball(x, y, 1.6, 1.4, R.steel, { out: null, shine: false, bias: 0.2 });
  for (const x of [12, W - 12]) for (const y of [12, H - 12]) s.ball(x, y, 2, 2, R.iron, { shine: false });
});
const pressHead = (w, h) => sculpt(`factory-press-head:${w}:${h}`, w * T + 6, h * T + 40, (s) => {
  const W = w * T, H = h * T; s.block(3, 6, W, H + 28, R.copper, { top: H - 2, r: 6, light: 0.44, topLight: 0.62 }); hazard(s, 5, H + 26, W - 4, 7);
  s.slab(12, 14, W - 18, H - 18, R.copper, { r: 4, light: 0.46 }); s.drum(W / 2 + 3, H / 2 - 12, 15, 22, R.steel, { ry: 7 }); emblem(s, "krant", W / 2 + 3, H + 14, "#ffe676"); s.outline();
});
function drawPressFloor(context, press, time) {
  if (press.state !== "warn") return;
  for (let y = 0; y < press.h; y += 1) for (let x = 0; x < press.w; x += 1) warnTile(context, { x: press.x + x, y: press.y + y }, press.warn, time, "255,96,74");
  const w = press.w * T, h = press.h * T, k = 0.35 + press.warn * 0.65; px(context, `rgba(10,6,34,${0.2 + press.warn * 0.3})`, press.x * T + (w * (1 - k)) / 2, press.y * T + (h * (1 - k)) / 2, w * k, h * k);
}
/** A cabeça da prensa: desce de uma vez e sobe devagar. */
function drawPressHead(context, press, time) {
  const { state } = press; if (state === "idle" || (state === "warn" && press.warn < 0.8)) return;
  const lift = state === "warn" ? 1 - ((press.warn - 0.8) / 0.2) ** 3 : state === "slam" ? 0 : clamp((press.time - 0.35) / 0.9);
  if (lift >= 1) return;
  const image = pressHead(press.w, press.h), x = press.x * T - 3, y = (press.y + press.h) * T - image.height + 2 - lift * 420, cx = (press.x + press.w / 2) * T, foot = (press.y + press.h) * T;
  px(context, INK, cx - 9, 0, 18, Math.max(0, y + 12)); px(context, R.steel[3], cx - 7, 0, 14, Math.max(0, y + 12)); px(context, R.steel[5], cx - 5, 0, 3, Math.max(0, y + 12));
  image.draw(context, x, y);
  if (state === "slam") { const p = clamp(press.time / 0.3); for (let i = 0; i < 8; i += 1) smoke(context, cx + (i - 3.5) * (press.w * 6 + p * 9), foot + 2 + (i % 2) * 5, 9 * (1 - p) + 3, 0.8 * (1 - p)); impact(context, cx, foot - 6, p, 50); }
  else if (state === "cool" && press.time < PRESS_COOL_SECONDS && Math.floor(time * 6) % 2) smoke(context, cx + press.w * 14, y + 12, 6, 0.35);
}

// ------------------------------------------------------------------ drones

const rotorPiece = (wide, ramp = "a") => sculpt(`factory-rotor:${wide}:${ramp}`, 26, 7, (s) => s.shape(0, 0, 26, 7, (x, y) => ((x - 13) / (wide ? 12 : 7)) ** 2 + ((y - 3.5) / 2) ** 2 <= 1, () => 0.8, ["#8ab0dcb0", "#a4d0f4b0", "#c4ecffc0", "#e4faffd0", "#ffffffe0"], { out: "#3a5a9a80" }));
export const rotor = (context, x, y, time, seed) => rotorPiece(Math.floor(time * 30 + seed) % 2).draw(context, x - 13, y - 3);

export const smallPiece = (type, side, mood) => sculpt(`factory-drone:${type}:${side}:${mood}`, 56, 46, (s) => {
  const cx = 28, hull = HULL[side], trim = TRIM[side];
  for (const k of [-1, 1]) { s.limb(cx + k * 9, 17, 2.6, cx + k * 19, 10, 2, R.steel); s.drum(cx + k * 19, 5, 3.4, 8, trim, { ry: 1.6 }); s.limb(cx + k * 6, 30, 2, cx + k * 10, 38, 1.6, R.steel); s.limb(cx + k * 10, 38, 1.6, cx + k * 5, 42, 1.4, R.steel); }
  if (type === "gunner") { s.ball(cx, 23, 16, 13, hull); s.slab(cx - 15, 17, 30, 5, trim, { r: 2, light: 0.6 }); s.limb(cx, 32, 4.4, cx, 40, 3.8, R.iron); s.ball(cx, 40, 3, 2, side === "ally" ? R.cyan : R.gold, { shine: false }); for (const k of [-1, 1]) s.poly([[cx + k * 9, 13], [cx + k * 13, 4], [cx + k * 14, 16]], trim, 0.66); }
  else { s.ball(cx, 22, 14, 12, hull); s.ball(cx, 13, 9, 4, trim, { shine: false }); s.limb(cx, 10, 1.2, cx + 2, 4, 1, R.steel); s.ball(cx + 2, 3, 2, 2, trim); }
  s.slab(cx - 11, 20, 22, 10, R.iron, { r: 5, light: 0.12 });
  if (mood === "off") { for (const k of [-1, 1]) s.rect(cx + k * 5 - 2, 25, 5, 1, "#7a86ba"); return; }
  if (mood === "happy") { for (const k of [-1, 1]) s.path([[cx + k * 5 - 2, 27], [cx + k * 5, 24], [cx + k * 5 + 2, 27]], EYE[side]).path([[cx + k * 5 - 2, 26], [cx + k * 5, 23], [cx + k * 5 + 2, 26]], EYE[side]); return; }
  if (mood === "dizzy") { for (const k of [-1, 1]) s.line(cx + k * 5 - 2, 23, cx + k * 5 + 2, 27, "#ffe676").line(cx + k * 5 + 2, 23, cx + k * 5 - 2, 27, "#ffe676"); return; }
  for (const k of [-1, 1]) { s.rect(cx + k * 5 - 2, 22, 5, 5, EYE[side]); s.px(cx + k * 5 - 1, 23, "#ffffff"); if (side === "foe") s.line(cx + k * 2, 23, cx + k * 8, 20, INK); }
});
function drawSmall(context, foe, time) {
  if (!foe.alive) { boom(context, foe.x, foe.y - 8, foe.time / 0.9, 18); burst(context, foe.x, foe.y - 8, foe.time / 0.9, [R.iron, R.red, R.steel], { seed: foe.id }); return; }
  const x = foe.x, { state } = foe;
  if (state === "belt") { castShadow(context, x, foe.y + 13, 14, 4, 0.4); smallPiece(foe.type, "off", "off").draw(context, x - 28, foe.y - 28); return; }
  if (state === "down") {
    // Caído: quem encostar o reprograma. O anel azul mostra quanto tempo falta.
    castShadow(context, x, foe.y + 13, 15, 4, 0.4); glow(context, x, foe.y, 30, "#22dcf6", 0.36 + Math.sin(time * 6) * 0.14);
    const waking = foe.left < 0.25, shake = waking ? Math.round(Math.sin(time * 50) * 2) : 0;
    context.save(); context.translate(x + shake, foe.y + 2); context.rotate(0.24); smallPiece(foe.type, "off", "dizzy").draw(context, -28, -26); context.restore();
    for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2 - Math.PI / 2; if (i / 14 < foe.left) disc(context, x + Math.cos(a) * 21, foe.y + 3 + Math.sin(a) * 15, 2, waking && Math.floor(time * 8) % 2 ? "#ff8264" : "#7cf6ff"); }
    arrow(context, x, foe.y - 38 - Math.abs(Math.sin(time * 5)) * 5, { x: 0, y: 1 }, R.cyan);
    return;
  }
  const y = foe.y - 14 + Math.sin(time * 5 + foe.id) * 2, aim = state === "aim";
  castShadow(context, x, foe.y + 13, 12, 3.6, 0.32);
  const waking = foe.calm > 0 && Math.floor(time * 12) % 2 === 0; // ligando: pisca e ainda não machuca
  smallPiece(foe.type, waking ? "off" : "foe", waking ? "off" : "").draw(context, x - 28 + (aim ? Math.sin(time * 60) : 0), y - 23); for (const k of [-1, 1]) rotor(context, x + k * 19, y - 19, time, k + foe.id);
  glow(context, x, y + 1, aim ? 32 : 18, "#ff5a4a", aim ? 0.7 : 0.35);
}
export function drawAlly(context, ally, time, { happy = false } = {}) {
  const { x, y, state } = ally;
  if (state === "pop") { const p = ally.time / 0.8; boom(context, x, y, p, 15); burst(context, x, y, p, [R.white, R.blue, R.cyan], { seed: ally.id, count: 8 }); return; }
  if (state === "swarm") for (let i = 1; i < 4; i += 1) disc(context, x - Math.cos(time * 9 + ally.id) * i * 5, y + i * 4, 4 - i, "#7cf6ff");
  if (state === "plug" || state === "hack") glow(context, x, y, 30, "#22dcf6", 0.6);
  if (ally.type === "tank") { tankPiece("ally", "").draw(context, x - 36, y - 40); return; }
  smallPiece(ally.type, "ally", happy ? "happy" : "").draw(context, x - 28, y - 23); for (const k of [-1, 1]) rotor(context, x + k * 19, y - 19, time, k + ally.id);
  if (state === "plug") { crackle(context, x, y + 4, time + ally.id, 4, 16); bolt(context, x, y + 14, x, y + 34, ally.id, time); }
  if (state === "follow" && ally.time < 0.6) impact(context, x, y, ally.time / 0.6, 26);
}

const tankPiece = (side, mood) => sculpt(`factory-tank:${side}:${mood}`, 72, 66, (s) => {
  const cx = 36, hull = side === "ally" ? R.white : R.copper, trim = TRIM[side];
  for (const k of [-1, 1]) { s.slab(cx + k * 20 - 9, 40, 18, 22, R.iron, { r: 6, light: 0.44 }); for (let i = 0; i < 4; i += 1) s.rect(cx + k * 20 - 7, 43 + i * 5, 14, 2, R.iron[0]); }
  s.ball(cx, 34, 27, 22, hull, { power: 2.5 }); s.slab(cx - 25, 38, 50, 6, R.steel, { r: 2, light: 0.66 });
  for (const k of [-1, 1]) { s.ball(cx + k * 23, 27, 9, 10, trim); s.ball(cx + k * 23, 22, 4, 4, R.gold); s.poly([[cx + k * 10, 14], [cx + k * 15, 1], [cx + k * 18, 17]], R.gold, 0.68); }
  for (const x of [-12, 0, 12]) s.ball(cx + x, 41, 1.8, 1.8, R.gold, { shine: false });
  s.slab(cx - 15, 23, 30, 13, R.iron, { r: 5, light: 0.14 });
  if (mood === "dizzy") for (const k of [-1, 1]) s.line(cx + k * 7 - 3, 26, cx + k * 7 + 3, 32, "#ffe676").line(cx + k * 7 + 3, 26, cx + k * 7 - 3, 32, "#ffe676");
  else for (const k of [-1, 1]) { s.rect(cx + k * 7 - 3, 27, 6, 5, EYE[side]); s.px(cx + k * 7 - 2, 28, "#ffffff"); if (side === "foe") s.line(cx + k * 2, 28, cx + k * 11, 24, INK); }
});
const flatTank = sculpt("factory-tank-flat", 80, 26, (s) => { s.ball(40, 15, 36, 9, R.copper, { shine: false }); s.ball(40, 13, 22, 5, R.iron, { shine: false }); for (const k of [-1, 1]) { s.ball(40 + k * 26, 13, 7, 4, R.red, { shine: false }); s.line(40 + k * 9 - 3, 11, 40 + k * 9 + 3, 15, "#ffe676").line(40 + k * 9 + 3, 11, 40 + k * 9 - 3, 15, "#ffe676"); } s.path([[12, 14], [24, 18], [34, 15], [48, 19], [62, 14]], INK); });
function drawTank(context, foe, time) {
  if (!foe.alive) { castShadow(context, foe.x, foe.y + 14, 34, 6); context.globalAlpha = clamp((0.9 - foe.time) * 3); flatTank.draw(context, foe.x - 40, foe.y - 6); context.globalAlpha = 1; burst(context, foe.x, foe.y, foe.time / 0.9, [R.copper, R.gold, R.iron], { count: 13, spread: 56, rise: 34 }); return; }
  const stun = foe.state === "stun", x = Math.round(foe.x), y = Math.round(foe.y + 17), bump = foe.target && !stun ? Math.floor(time * 10) % 2 : 0;
  castShadow(context, x + 1, y, 27, 6, 0.42);
  tankPiece("foe", stun ? "dizzy" : "").draw(context, x - 36, y - 62 - bump);
  if (!stun) { glow(context, x, y - 34, 26, "#ff5a4a", 0.4); if (Math.floor(time * 5) % 2) smoke(context, x + 20, y - 58, 4, 0.4, R.slate); return; }
  dizzy(context, x, y - 66, time, 18); crackle(context, x, y - 30, time, 3, 24);
  px(context, INK, x - 20, y - 80, 40, 6); px(context, "#ffe676", x - 18, y - 78, 36 * foe.left, 2);
}
function drawFoe(context, foe, time) {
  const body = foe.type === "tank" ? drawTank : drawSmall;
  if (foe.alive && foe.state === "drop") { if (foe.warn > 0.5) body(context, { ...foe, state: "walk", target: null, y: foe.y - (1 - foe.warn ** 4) * 280 }, time); return; }
  body(context, foe, time);
}

// ------------------------------------------------------------------ a Rainha

const queenPiece = (mood) => sculpt(`factory-queen:${mood}`, 144, 118, (s) => {
  const cx = 72, good = mood === "good", hull = good ? R.white : R.purple, trim = good ? R.blue : R.gold;
  // Braços dos quatro rotores.
  for (const k of [-1, 1]) { s.limb(cx + k * 24, 40, 5, cx + k * 54, 24, 3.4, R.steel); s.limb(cx + k * 24, 56, 5, cx + k * 58, 58, 3.4, R.steel); for (const [x, y] of [[54, 14], [58, 48]]) s.drum(cx + k * x, y, 6, 13, trim, { ry: 2.6 }); }
  // Abdome de colmeia: gomos com favos acesos.
  s.ball(cx, 82, 26, 31, hull, { power: 2.2 });
  for (const [x, y] of [[-13, 72], [0, 72], [13, 72], [-7, 83], [7, 83], [-13, 94], [0, 94], [13, 94]]) { s.poly([[cx + x - 5, y - 3], [cx + x, y - 6], [cx + x + 5, y - 3], [cx + x + 5, y + 3], [cx + x, y + 6], [cx + x - 5, y + 3]], mood === "down" ? R.slate : good ? R.cyan : R.gold, 0.7 - (x + y - 70) / 120); }
  s.poly([[cx - 5, 109], [cx + 5, 109], [cx, 117]], R.steel, 0.6); s.slab(cx - 24, 60, 48, 6, trim, { r: 3, light: 0.64 });
  // Tórax, cabeça e coroa.
  s.ball(cx, 44, 33, 23, hull, { power: 2.4 }); for (const k of [-1, 1]) { s.ball(cx + k * 28, 45, 9, 12, trim); s.limb(cx + k * 18, 62, 3, cx + k * 30, 78, 2.4, R.steel); s.limb(cx + k * 30, 78, 2.4, cx + k * 22, 90, 1.6, R.steel); }
  s.slab(cx - 23, 36, 46, 19, R.iron, { r: 8, light: 0.12 });
  if (mood !== "down" || good) { s.poly([[cx - 22, 26], [cx - 26, 6], [cx - 13, 16], [cx, 1], [cx + 13, 16], [cx + 26, 6], [cx + 22, 26]], trim, (x, y) => 0.94 - y / 50); for (const x of [-13, 0, 13]) s.ball(cx + x, 21, 2.6, 2.6, good ? R.cyan : R.red); }
  else s.poly([[cx - 22, 26], [cx - 28, 12], [cx - 12, 17], [cx - 4, 8], [cx + 8, 20], [cx + 22, 26]], R.brass, 0.5);
  for (const k of [-1, 1]) {
    const x = cx + k * 11;
    if (good) s.path([[x - 5, 48], [x - 2, 43], [x + 2, 43], [x + 5, 48]], "#22dcf6").path([[x - 5, 47], [x - 2, 42], [x + 2, 42], [x + 5, 47]], "#7cf6ff");
    else if (mood === "down") for (const d of [0, 1]) s.line(x - 4 + d, 41, x + 4 + d, 50, "#ffe676").line(x + 4 + d, 41, x - 4 + d, 50, "#ffe676");
    else { s.ball(x, 46, 6, 5.4, mood === "beam" ? R.gold : R.red, { out: null }); s.rect(x - 1, 43, 3, 5, INK); s.px(x - 3, 43, "#ffffff"); s.line(cx + k * 3, 42, cx + k * 20, 37, INK).line(cx + k * 3, 41, cx + k * 20, 36, INK); }
  }
});
const HOVER = 62;
function drawQueen(context, boss, time, { good = false } = {}) {
  const grounded = ["down"].includes(boss.state) || boss.fallen, hurt = boss.state === "hurt", rise = hurt ? clamp(boss.time / 1.5) : 1, swarm = boss.state === "swarm" ? clamp((boss.time - SWARM_SECONDS * 0.7) / (SWARM_SECONDS * 0.3)) : 0;
  const lift = grounded ? 0 : HOVER * rise * (1 - swarm ** 2) + Math.sin(time * 2.6) * 3, shake = (hurt && boss.time < 0.6) || boss.state === "swarm" ? Math.sin(time * 60) * 3 : 0, x = Math.round(boss.x + shake), y = Math.round(boss.y + 20 - lift);
  castShadow(context, boss.x, boss.y + 14, 42 - lift * 0.2, 11, 0.4);
  const mood = good ? "good" : grounded || hurt || boss.state === "swarm" ? "down" : boss.state === "beam" ? "beam" : "rage", image = queenPiece(mood), flash = hurt && boss.time < 0.6 && Math.floor(time * 18) % 2 === 0;
  if (!grounded) glow(context, x, y - 66, 62, good ? "#22dcf6" : "#bd8af0", 0.4);
  (flash ? solid(image) : image).draw(context, x - 72, y - 108);
  if (!grounded || good) for (const [dx, dy, k] of [[-54, -95, 0], [54, -95, 1], [-58, -61, 2], [58, -61, 3]]) { rotorPiece(Math.floor(time * 30 + k) % 2).draw(context, x + dx - 13, y + dy - 3); rotorPiece(Math.floor(time * 30 + k + 1) % 2).draw(context, x + dx - 13, y + dy - 5); }
  if (boss.state === "spawn") { glow(context, x, y - 26, 50, "#ffc636", 0.8); sparks(context, x, y - 24, time, { amount: 7, radius: 30, color: R.gold[4] }); }
  if (boss.state === "down") {
    crackle(context, x, y - 58, time, 7, 44); dizzy(context, x, y - 112, time, 26);
    px(context, INK, x - 32, y - 130, 64, 8); px(context, "#24304c", x - 30, y - 128, 60, 4); px(context, "#7cf6ff", x - 30, y - 128, 60 * boss.left, 4);
  }
  if (hurt) impact(context, x, y - 50, boss.time / 0.6, 76);
}
/** Quantos aliados derrubam a Rainha: lampadinhas em cima dela. */
function drawNeed(context, stage, time) {
  const { boss, allies } = stage; if (!["hover", "rain", "squad", "beam", "spawn"].includes(boss.state) || !boss.active) return;
  const have = allies.filter((ally) => ally.state === "follow").length, y = Math.max(8, boss.y - HOVER - 100);
  for (let i = 0; i < boss.need; i += 1) { const x = boss.x + (i - (boss.need - 1) / 2) * 16; disc(context, x, y, 6, INK); disc(context, x, y, 4, i < have ? (Math.floor(time * 6) % 2 ? "#e8ffff" : "#22dcf6") : "#45207c"); }
}

// ------------------------------------------------------------------ ataques

const missile = sculpt("factory-missile", 18, 34, (s) => { for (const k of [-1, 1]) s.poly([[9 + k * 3, 2], [9 + k * 8, 1], [9 + k * 4, 12]], R.gold, 0.6); s.limb(9, 6, 4.6, 9, 24, 4.6, R.red); s.poly([[4, 24], [14, 24], [9, 33]], R.steel, 0.7); s.slab(4, 12, 10, 4, R.cream, { r: 1, light: 0.8, out: null }); });
function drawStrikes(context, stage, time) {
  for (const strike of stage.strikes) {
    if (strike.kind === "rain") for (const tile of strike.tiles) {
      const { x, y } = mid(tile);
      if (!strike.hit) { if (strike.warn > 0.62) { const p = (strike.warn - 0.62) / 0.38, top = y - (1 - p) * 330; missile.draw(context, x - 9, top - 30); disc(context, x, top - 32, 4, Math.floor(time * 20) % 2 ? "#ffe066" : "#ffa030"); } }
      else boom(context, x, y, strike.after / (STRIKE_HIT_SECONDS + 0.1), 24);
    } else if (strike.hit) {
      const ends = [strike.tiles[0], strike.tiles[strike.tiles.length - 1]].map(mid), across = ends[0].y === ends[1].y;
      for (const [size, color] of [[12, "rgba(255,90,60,.35)"], [7, "#ff5a4a"], [3, "#ffffff"]]) if (across) px(context, color, Math.min(ends[0].x, ends[1].x) - 18, ends[0].y - 6 - size / 2, Math.abs(ends[0].x - ends[1].x) + 36, size); else px(context, color, ends[0].x - size / 2, Math.min(ends[0].y, ends[1].y) - 18, size, Math.abs(ends[0].y - ends[1].y) + 36);
      sparks(context, ends[1].x, ends[1].y - 6, time, { amount: 5, radius: 10, color: R.gold[4] });
    }
  }
}
function drawLanes(context, stage, time) {
  for (const lane of stage.lanes) if (lane.flying) {
    const c = (lane.index + 0.5) * T, [x, y] = lane.axis === "row" ? [lane.at, c] : [c, lane.at];
    castShadow(context, x, y + 14, 14, 4, 0.34);
    for (let i = 1; i < 6; i += 1) { const [dx, dy] = lane.axis === "row" ? [-lane.dir * i * 9, 0] : [0, -lane.dir * i * 9]; disc(context, x + dx, y - 6 + dy, 6 - i, i % 2 ? "#ffa030" : "#ff5a4a"); }
    smallPiece("scout", "foe", "").draw(context, x - 28, y - 29); for (const k of [-1, 1]) rotor(context, x + k * 19, y - 25, time, k);
  }
}
function drawBeam(context, boss, time) {
  if (boss.state !== "beam") return;
  const { x, y } = boss, top = y - 34;
  if (!boss.firing) { for (let r = 0; r < 20; r += 1) { const a = (r / 20) * Math.PI * 2 + time * 3; disc(context, x + Math.cos(a) * BEAM_RADIUS, y + Math.sin(a) * BEAM_RADIUS * 0.8, 2, Math.floor(time * 10 + r) % 2 ? "#ff8264" : "#fffbd2"); } glow(context, x, top, 20 + boss.beam * 24, "#ffc636", boss.beam); return; }
  const wave = Math.sin(time * 30) * 2;
  for (const [half, color] of [[BEAM_RADIUS - 2 + wave, "rgba(255,150,60,.35)"], [15 + wave, "#ffa030"], [9, "#ffe066"], [4, "#ffffff"]]) { px(context, color, x - half, top, half * 2, y - top); disc(context, x, y, half, color, half * 0.6); }
  glow(context, x, y, 54, "#ff8a3c", 0.8); sparks(context, x, y, time, { amount: 8, radius: 24, color: R.gold[4] });
}

// ------------------------------------------------------------------ chão animado

export function drawFactoryFloor(context, stage, time, { reducedMotion = false } = {}) {
  if (stage.phase === "ride") return;
  const still = reducedMotion ? 0 : time;
  if (stage.act === 0) { drawBelt(context, stage, still); if (stage.gate) { warnTile(context, GATE, 0.5, still, "124,240,192"); arrow(context, GATE.x * T + 20 + Math.sin(still * 6) * 3, GATE.y * T - 14, { x: 0, y: 1 }, R.moss); } }
  if (stage.act === 1) for (const press of stage.presses) drawPressFloor(context, press, time);
  if (stage.act === 2) { const good = stage.phase === "freed" && stage.phaseTime > 2.8; for (let i = 0; i < 24; i += 1) { const a = (i / 24) * Math.PI * 2; disc(context, 260 + Math.cos(a) * 124, 220 + Math.sin(a) * 124, 2, Math.floor(still * 6 + i) % 4 ? (good ? "#0a6ca0" : "#7e1c38") : good ? "#7cf6ff" : "#ff8264"); } }
  for (const strike of stage.strikes) if (!strike.hit) for (const tile of strike.tiles) warnTile(context, tile, strike.warn, time, "255,96,74");
  for (const lane of stage.lanes) if (!lane.flying) {
    const across = lane.axis === "row"; for (let i = 1; i < (across ? 12 : 10); i += 1) warnTile(context, across ? { x: i, y: lane.index } : { x: lane.index, y: i }, lane.warn, time, "255,150,60");
    const c = (lane.index + 0.5) * T, from = lane.dir > 0 ? 24 : (across ? 520 : 440) - 24; arrow(context, across ? from + Math.sin(time * 9) * 4 * lane.dir : c, across ? c : from + Math.sin(time * 9) * 4 * lane.dir, across ? { x: lane.dir, y: 0 } : { x: 0, y: lane.dir }, R.red);
  }
  for (const foe of stage.foes) if (foe.state === "drop") fallShadow(context, foe.x, foe.y + 14, foe.warn);
}

// ------------------------------------------------------------------ fila de profundidade

export function drawFactoryEntities(context, stage, time, { drawHero = () => {}, drawFront = () => {} } = {}) {
  if (stage.phase === "ride") return;
  const { boss, phase, phaseTime } = stage, cast = [{ y: stage.player.y, draw: drawHero }], good = phase === "freed" && phaseTime > 2.8;
  if (stage.act === 0) for (const machine of stage.machines) cast.push({ y: (machine.y + 0.9) * T, draw: () => drawMachine(context, machine, stage, time) });
  const air = [];
  for (const foe of stage.foes) (foe.alive && foe.state === "drop" ? air : cast).push({ y: foe.y, draw: () => drawFoe(context, foe, time) });
  const grounded = boss.visible && (boss.state === "down" || phase === "freed");
  if (grounded) cast.push({ y: boss.y + 2, draw: () => {
    if (phase !== "freed") { drawQueen(context, boss, time); return; }
    const up = clamp((phaseTime - 3.4) / 1.4);
    drawQueen(context, { ...boss, state: up ? "calm" : "down", fallen: !up, left: 0, y: boss.y - up * 6 }, up || phaseTime < 1.7 ? time : 0, { good });
    if (phaseTime > 1.7 && phaseTime < 2.7) { boom(context, boss.x, boss.y - 78, phaseTime - 1.7, 30); burst(context, boss.x, boss.y - 84, phaseTime - 1.7, [R.gold, R.red, R.purple], { count: 14, spread: 70, rise: 60 }); }
  } });
  for (const actor of cast.sort((a, b) => a.y - b.y)) actor.draw();
  drawFront();
  if (stage.act === 1) for (const press of stage.presses) drawPressHead(context, press, time);
  for (const actor of air) actor.draw();
  for (const ally of stage.allies) drawAlly(context, ally, time, { happy: stage.cheer || good });
  drawLanes(context, stage, time);
  if (boss.visible && !grounded) {
    const drop = phase === "awaken" ? clamp((phaseTime - QUEEN_AT) / 1.1) : 1; drawBeam(context, boss, time);
    drawQueen(context, { ...boss, y: boss.y - (1 - drop) ** 2 * 300 }, time); drawNeed(context, stage, time);
  }
  drawStrikes(context, stage, time);
}

// ------------------------------------------------------------------ viagem pela esteira

const tunnelWall = sculpt("factory-tunnel", 260, 300, (s) => {
  for (let y = 0; y < 300; y += 1) for (let x = 0; x < 260; x += 1) s.px(x, y, x % 65 < 1 || y % 50 < 1 ? NIGHT[0] : tone(NIGHT, 0.26 + (hash(Math.floor(x / 65), Math.floor(y / 50), 2) - 0.5) * 0.1 + (y % 50 < 3 ? 0.1 : 0)));
  // Vitrine com prateleiras de drones apagados: o exército já pronto.
  s.slab(22, 74, 216, 168, R.steel, { r: 9, light: 0.6 }); s.slab(30, 82, 200, 152, R.slate, { r: 6, light: 0.2 });
  for (let row = 0; row < 3; row += 1) { for (let i = 0; i < 5; i += 1) { s.ball(50 + i * 40, 110 + row * 48, 13, 11, R.iron); s.slab(41 + i * 40, 107 + row * 48, 18, 7, R.iron, { r: 3, light: 0.1 }); for (const k of [-1, 1]) { s.rect(49 + i * 40 + k * 5, 109 + row * 48, 3, 3, R.red[2]); s.ball(50 + i * 40 + k * 14, 101 + row * 48, 5, 2, R.slate, { shine: false }); } } s.slab(32, 122 + row * 48, 196, 6, R.copper, { r: 2, light: 0.56 }); }
  s.limb(-4, 30, 8, 264, 30, 8, R.copper); s.slab(120, 18, 14, 25, R.steel, { r: 3, light: 0.66 }); s.limb(-4, 52, 4, 264, 52, 4, R.teal);
});
function drawRide(context, width, height, time, stage) {
  const p = stage.phaseTime, run = p * 150;
  for (let x = -(run % 260); x < width; x += 260) tunnelWall.draw(context, x, 40);
  px(context, "#0c0e24", 0, 0, width, 40); px(context, "rgba(12,8,36,.5)", 0, 40, width, 26);
  // Trilho de cima, com drones pendurados que passam mais depressa.
  for (let i = 0; i < 6; i += 1) { const x = width + 60 - ((run * 1.7 + i * 130) % 780), y = 112 + Math.sin(time * 3 + i) * 3; px(context, INK, x - 2, 40, 5, y - 58); px(context, R.steel[4], x - 1, 40, 2, y - 58); smallPiece(i % 2 ? "gunner" : "scout", "off", "off").draw(context, x - 28, y - 23); }
  px(context, INK, 0, 40, width, 8); px(context, R.gold[3], 0, 42, width, 3);
  // A esteira onde o herói viaja.
  const top = 318; px(context, "#0c0e24", 0, top + 40, width, height - top - 40); for (let x = -((run * 1.0) % 440); x < width; x += 440) beltBed.draw(context, x, top); for (let x = -(run % T); x < width; x += T) chevron.draw(context, x + 12, top + 13);
  for (let i = 0; i < 8; i += 1) { const x = width + 40 - ((run * 1.3 + i * 84) % 672); context.save(); sculpt("factory-leg", 26, 90, (s) => { s.slab(6, -4, 14, 98, R.steel, { r: 2, light: 0.5 }); s.slab(1, 20, 24, 8, R.gold, { r: 2, light: 0.6 }); }).draw(context, x, top + 44); context.restore(); }
  const x = 150 + clamp(p / RIDE_SECONDS) * 210, y = top + 6; castShadow(context, x, y + 16, 14, 4, 0.5);
  drawCyborg(context, x, y, characterFor(0), { direction: p > 1.4 && p < 3 ? "up" : "right", frame: 0, moving: false, mood: "idle" });
  stage.allies.filter((ally) => ally.state === "follow").forEach((ally, i) => drawAlly(context, { ...ally, time: 9, x: x - 44 - i * 42, y: y - 34 + Math.sin(time * 4 + i * 2) * 5 }, time));
  // Portão da sala das prensas chegando.
  if (p > RIDE_SECONDS - 1.6) { const q = (p - RIDE_SECONDS + 1.6) / 1.6, gx = width + 20 - q * 150; sculpt("factory-door", 170, 400, (s) => { s.slab(0, 0, 176, 404, R.copper, { r: 8, light: 0.5 }); for (let j = 0; j < 400; j += 1) for (let i = 4; i < 20; i += 1) s.px(i, j, (i + j) % 24 < 12 ? R.gold[3] : INK); s.slab(50, 120, 80, 80, R.cream, { r: 9, light: 0.7 }); for (let j = 0; j < 48; j += 1) for (let i = 0; i < 48; i += 1) if (i < 14 || Math.abs(Math.abs(j - 24) - (i - 14) * 0.7) < 8) s.px(66 + i, 136 + j, R.red[2]); }).draw(context, gx, 40); }
  const dark = Math.max(1 - p / 0.45, (p - RIDE_SECONDS + 0.45) / 0.45); if (dark > 0) { context.globalAlpha = Math.min(1, dark); px(context, "#0a0618", 0, 0, width, height); context.globalAlpha = 1; }
}

// ------------------------------------------------------------------ luz e clima

function lights(stage, time, still) {
  const list = [{ x: stage.player.x, y: stage.player.y - 6, r: 126, p: 1 }], pulse = still ? 0.85 : 0.85 + Math.sin(time * 6) * 0.08, add = (tile, r, p) => { const { x, y } = mid(tile); list.push({ x, y, r, p }); };
  for (const foe of stage.foes) if (foe.alive) list.push({ x: foe.x, y: foe.y - 8, r: foe.type === "tank" ? 84 : 66, p: 0.9 });
  for (const ally of stage.allies) list.push({ x: ally.x, y: ally.y, r: 64, p: 0.9 });
  for (const bomb of stage.bombs) add(bomb, 70, pulse);
  for (const blast of stage.blasts) add(blast, 90, 1);
  for (const strike of stage.strikes) for (const tile of strike.tiles) add(tile, strike.hit ? 80 : 46, 0.9);
  if (stage.act === 0) { for (const machine of stage.machines) list.push({ x: (machine.x + 1.5) * T, y: machine.y * T + 14, r: machine.hp > 0 ? 116 : 60, p: machine.hp > 0 ? pulse : 0.5 }); for (let i = 0; i < 4; i += 1) list.push({ x: 90 + i * 115, y: 220, r: 84, p: stage.gate ? 0.5 : 0.75 }); if (stage.gate) add(GATE, 110, 1); }
  else if (stage.act === 1) for (const press of stage.presses) list.push({ x: (press.x + press.w / 2) * T, y: (press.y + press.h / 2) * T, r: press.state === "idle" ? 84 : 116, p: 0.85 });
  else { const good = stage.phase === "freed" && stage.phaseTime > 2.8; list.push({ x: 260, y: 220, r: good ? 700 : 200, p: good ? 1.3 : 0.8 }); if (stage.boss.visible) list.push({ x: stage.boss.x, y: stage.boss.y - 40, r: 140, p: 1 }); }
  return list;
}

export function drawFactoryAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const { phase, phaseTime, boss } = stage;
  if (phase === "ride") { drawRide(context, width, height, reducedMotion ? 0 : time, stage); return; }
  paintDarkness(context, width, height, lights(stage, time, reducedMotion), [{ maxDark: 0.42, tint: [14, 12, 48] }, { maxDark: 0.46, tint: [34, 8, 34] }, { maxDark: 0.5, tint: [10, 10, 46] }][stage.act]);
  const good = phase === "freed" && phaseTime > 2.8;
  // Olhinhos dos drones encaixados na parede do hangar.
  if (stage.act === 2) for (let i = 0; i < 11; i += 1) if (good || Math.floor(time * 2 + hash(i, 4) * 9) % 4) for (const k of [-1, 1]) px(context, good ? "#7cf6ff" : "#ff5a4a", 59 + i * T + k * 4, 22, 3, 3);
  if (phase === "arrive" && phaseTime < 0.4) { context.globalAlpha = 1 - phaseTime / 0.4; px(context, "#0a0618", 0, 0, width, height); context.globalAlpha = 1; }
  if (phase === "awaken") {
    // Alarme, apagão e o piso subindo até o hangar.
    const dark = phaseTime < LIFT_AT ? clamp((phaseTime - LIFT_AT + 0.4) / 0.4) : clamp(1 - (phaseTime - LIFT_AT - 0.2) / 0.7);
    if (dark > 0) { context.globalAlpha = dark; px(context, "#0a0618", 0, 0, width, height); context.globalAlpha = 1; }
    if (phaseTime < AWAKEN_SECONDS - 1) { context.globalAlpha = reducedMotion ? 0.08 : 0.07 + Math.abs(Math.sin(time * 5)) * 0.1; px(context, "#ff2a3c", 0, 0, width, height); context.globalAlpha = 1; }
  }
  if (reducedMotion) return;
  if (stage.act === 1) for (let i = 0; i < 5; i += 1) { const p = (time * 0.3 + hash(i, 3)) % 1; smoke(context, 60 + hash(i, Math.floor(time * 0.3 + hash(i, 3))) * 400, height - 40 - p * 90, 7 + p * 8, 0.18 * (1 - p)); }
  for (let i = 0; i < 18; i += 1) { const y = height - ((time * (12 + hash(i, 4) * 20) + hash(i, 7) * 700) % height), x = (hash(i, 5) * width + Math.sin(time + i) * 12 + width) % width; px(context, good ? "rgba(124,246,255,.75)" : i % 2 ? "rgba(255,214,120,.6)" : "rgba(255,130,90,.5)", x, y, 2, 2); }
  if (good) {
    for (let i = 0; i < 3; i += 1) { const p = (phaseTime - 2.8 - i * 0.4) / 1.6; if (p > 0 && p < 1) for (let k = 0; k < 90; k += 1) { const a = (k / 90) * Math.PI * 2; disc(context, boss.x + Math.cos(a) * p * 420, boss.y - 30 + Math.sin(a) * p * 340, 4 * (1 - p) + 1, k % 2 ? "#7cf6ff" : "#ffffff"); } }
    const flash = clamp(1 - (phaseTime - 2.8) / 0.5); if (flash) { context.globalAlpha = flash * 0.6; px(context, "#e8ffff", 0, 0, width, height); context.globalAlpha = 1; }
  }
  // Tremores: prensa, máquina quebrada, piso subindo e a Rainha caindo.
  const slam = stage.act === 1 ? Math.min(...stage.presses.filter((press) => press.state === "slam").map((press) => press.time), 9) : 9, wreck = stage.act === 0 ? Math.min(...stage.machines.filter((machine) => machine.hp <= 0).map((machine) => machine.time), 9) : 9;
  const since = phase === "awaken" ? (phaseTime < LIFT_AT + 0.9 ? 0.3 : 9) : phase === "freed" ? phaseTime - 1.7 : boss.active && ["down", "hurt"].includes(boss.state) ? boss.time : Math.min(slam, wreck), force = since >= 0 && since < 0.45 ? (0.45 - since) * 12 : 0;
  if (force) shakeScreen(context, width, height, Math.round(Math.sin(time * 70) * force), Math.round(Math.cos(time * 57) * force));
}
// O tremor copia a cena para um canvas à parte antes de redesenhá-la deslocada.
let shakeCopy = null;
function shakeScreen(context, width, height, dx, dy) {
  shakeCopy ??= document.createElement("canvas");
  if (shakeCopy.width !== width || shakeCopy.height !== height) { shakeCopy.width = width; shakeCopy.height = height; }
  shakeCopy.getContext("2d").drawImage(context.canvas, 0, 0, width, height, 0, 0, width, height);
  context.drawImage(shakeCopy, dx, dy);
}

// ------------------------------------------------------------------ lista lateral

export function factoryIconCanvas(type) {
  const canvas = document.createElement("canvas"); canvas.width = 56; canvas.height = 64;
  const context = canvas.getContext("2d");
  if (type === "ally") drawAlly(context, { id: 0, type: "scout", x: 28, y: 34, state: "follow", time: 9 }, 0.3);
  else { const [image, scale] = type === "queen" ? [queenPiece("rage"), 0.38] : type === "tank" ? [tankPiece("foe", ""), 0.75] : [smallPiece(type, "foe", ""), 1]; context.translate(28, 34); context.scale(scale, scale); image.draw(context, -image.width / 2, -image.height / 2); }
  return canvas;
}

// ------------------------------------------------------------------ na cidade: Nina Rebite e o armazém

const TABLET = prop("nina-tablet", 20, 16, (s) => { s.slab(1, 1, 18, 13, R.iron, { r: 2, light: 0.4 }); s.slab(3, 3, 14, 9, R.cyan, { r: 1, light: 0.66, out: null }); s.path([[5, 9], [8, 6], [11, 8], [15, 4]], "#ffffff"); });
/** Nina Rebite, com o tablet do conversor e o Pino, o primeiro drone que ela montou. */
export function drawNina(context, x, y, time, { attention = false, calling = false, callText = "", talking = false, salute = false } = {}) {
  const { cx, top, headY } = drawPerson(context, "nina", x, y, time, { talking: talking || calling, cheer: salute, raised: calling ? "right" : "" });
  if (!salute) TABLET.draw(context, cx - 15, headY + 24);
  const px0 = cx + 30 + Math.sin(time * 1.4) * 4, py = headY - 8 + Math.sin(time * 2.6) * 4;
  drawAlly(context, { id: 3, type: "scout", x: px0, y: py, state: "follow", time: 9 }, time, { happy: salute });
  if (calling && callText) speech(context, cx, top - 10, callText); else if (attention) questMark(context, x, top - 8, time);
}

/** O armazém do sul, num canvas de 384×230 em que (0, 64) é o canto de cima do prédio (como o do cais). */
export function drawCityFactory(context, time, { calm = false } = {}) {
  context.save(); context.translate(0, 64);
  const base = 159, side = calm ? "ally" : "foe", glowColor = calm ? "#22dcf6" : "#ff5a4a", bar = calm ? R.cyan : R.red;
  [92, 192, 292].forEach((cx, i) => {
    const flicker = 0.7 + Math.sin(time * 6 + i * 2) * 0.15; context.globalAlpha = flicker; px(context, bar[4], cx - 32, base - 11, 64, 4); px(context, bar[5], cx - 32, base - 10, 64, 1);
    for (let s = 0; s < 12; s += 1) { context.globalAlpha = flicker * 0.3 * (1 - s / 12); px(context, bar[3], cx - 32 - s, base - 6 + s, 64 + s * 2, 1); } context.globalAlpha = 1;
  });
  if (!calm) for (const cx of [82, 302]) for (let i = 0; i < 3; i += 1) { const p = (time * 0.35 + i / 3 + cx) % 1; smoke(context, cx + Math.sin(p * 4 + i) * 6, 14 - p * 52, 7 + p * 10, 0.6 * (1 - p), R.slate); }
  for (let i = 0; i < 3; i += 1) {
    // Patrulha (ou, depois da missão, os drones de entrega) em volta do prédio.
    const a = time * (0.45 + i * 0.1) + i * 2.1, x = 192 + Math.cos(a) * (120 + i * 18), y = 26 + Math.sin(a * 1.6) * 16 + i * 8; glow(context, x, y, 22, glowColor, 0.4);
    if (calm) drawAlly(context, { id: i, type: "scout", x, y, state: "follow", time: 9 }, time, { happy: true }); else { smallPiece(i === 1 ? "gunner" : "scout", side, "").draw(context, x - 28, y - 23); for (const k of [-1, 1]) rotor(context, x + k * 19, y - 19, time, k + i); }
  }
  context.restore();
}

/** Drone de olho aceso, para os ícones da missão. */
export const FACTORY_ICON = Object.freeze({
  rows: ["rrr.......rrr", ".k.........k.", ".kk..kkk..kk.", "..kkkssskkk..", "...kssssssk..", "..kssssssssk.", "..kkkkkkkkkk.", "..kkeekkeekk.", "..kkeekkeekk.", "...kkkkkkkk..", "...k.kssk.k..", "..k...kk...k.", "..kk......kk."],
  colors: { k: INK, r: R.red[4], s: R.steel[4], e: "#22dcf6" },
});
