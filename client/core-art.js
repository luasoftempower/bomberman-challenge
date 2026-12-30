// Arte da missão "O Coração de Ampéria": a praça da Grande Bobina em plena tempestade, o interior da bobina,
// as sanguessugas e o Sobrecarregador. Tudo esculpido com o traço do jogo (client/sculpt.js); a lógica e os
// tempos ficam em core-stage.js.
import { CRATE, TILE_SIZE } from "../shared/constants.js";
import { CORE_ACTS, DISCHARGE_WARN_SECONDS, DIVE_SECONDS, HATCH, LEECH_HP } from "./core-stage.js";
import { characterFor, drawCyborg } from "./identity.js";
import { arrow, bolt, boom, burst, crackle, disc, dizzy, fallShadow, glow, impact, orb, smoke, sparks, tube, warnTile } from "./fx.js";
import { floor, piece, place, plateFloor } from "./props.js";
import { INK, R, castShadow, clamp, hash, noise, sculpt, solid } from "./sculpt.js";
import { paintDarkness } from "./plant-art.js";

const T = TILE_SIZE, CX = 6.5 * T, CY = 5.5 * T;
const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const tone = (ramp, light) => ramp[Math.max(0, Math.min(5, Math.floor(light * 6)))];
const mid = (tile) => ({ x: (tile.x + 0.5) * T, y: (tile.y + 0.5) * T });
const PAVING = ["#3a3560", "#5a5684", "#7f7ea6", "#a5a8c4", "#cdd2e0", "#f2f6fa"], ROSE = ["#4a2550", "#743c5e", "#a05c6c", "#c48078", "#e2ac94", "#fadcc0"];
const DEEP = ["#0c1034", "#141c48", "#1d2b5c", "#2a4072", "#46669a", "#86a8cc"], SHELL = ["#3a0f1c", "#641e22", "#93381f", "#c25a28", "#ea8a40", "#ffcc80"];
const HEART_HOT = ["#5a0f2c", "#96203c", "#e0403c", "#ff7a48", "#ffc070", "#fff4d0"];

// ------------------------------------------------------------------ camada fixa: a praça

/** Calçamento em roda, com os anéis da praça de Ampéria em volta da bobina. */
const squareFloor = (x, y) => {
  const dx = x + 0.5 - CX, dy = y + 0.5 - CY, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
  if (Math.abs(d - 92) < 4) return Math.abs(d - 92) > 3 ? INK : tone(R.brass, 0.5 - (dx + dy) / 260);
  const size = 17, ring = Math.floor(d / size), v = d % size, count = Math.max(8, Math.round((Math.PI * 2 * (ring + 0.5) * size) / 27)), turn = (a + ring * 0.037) * count, u = turn % 1, w = (Math.PI * 2 * d) / count, id = hash(Math.floor(turn) % count, ring, 4);
  const ramp = Math.floor(a * 16 + (ring % 2) * 0.5) % 2 ? PAVING : ROSE;
  if (v < 1.2 || u * w < 1.2) return ramp[0];
  // Marcas de queimado dos raios que já caíram.
  const burn = noise(x / 24, y / 19, 12) > 0.74 ? -0.2 : 0;
  return tone(ramp, 0.5 + (id - 0.5) * 0.22 + (noise(x / 6, y / 4, 6) - 0.5) * 0.18 + (v < 2.6 || u * w < 2.6 ? 0.13 : v > size - 1.8 ? -0.12 : 0) + burn);
};
/** Muretas com cerca viva em volta da praça. */
const hedge = (width, height) => sculpt("core-hedge", width, height, (s) => {
  const inner = (x, y) => x >= T && y >= T && x < width - T && y < height - T;
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) if (!inner(x, y)) s.px(x, y, tone(PAVING, 0.3 + (noise(x / 5, y / 4, 3) - 0.5) * 0.2));
  const kerb = (x, y, w, h) => s.slab(x, y, w, h, PAVING, { r: 3, light: 0.66 });
  for (let x = 2; x < width - 4; x += 43) { kerb(x, 26, 42, 13); kerb(x, height - 39, 42, 12); }
  for (let y = T; y < height - T; y += 40) { kerb(27, y, 12, 40); kerb(width - 39, y, 12, 40); }
  for (let i = 0; i < 9; i += 1) { s.foliage(30 + i * 58, 14, 32, 14, R.pine, { seed: i + 1, clump: 7 }); s.foliage(30 + i * 58, height - 13, 32, 13, R.pine, { seed: i + 11, clump: 7 }); }
  for (let i = 0; i < 6; i += 1) { s.foliage(13, 58 + i * 66, 13, 36, R.pine, { seed: i + 21, clump: 7 }); s.foliage(width - 13, 58 + i * 66, 13, 36, R.pine, { seed: i + 31, clump: 7 }); }
  for (let i = 0; i < 34; i += 1) { const top = i % 2, x = 12 + hash(i, 1) * (width - 24), y = top ? 5 + hash(i, 2) * 17 : height - 20 + hash(i, 2) * 14; s.ball(x, y, 2.2, 2, [R.pink, R.gold, R.cream][i % 3], { shine: false }); }
  for (let y = T; y < height - T; y += 1) for (let x = T; x < width - T; x += 1) s.erase(x, y);
});
/** Vaso de pedra com um arbusto podado: a coluna da praça. */
const planter = (k) => piece(`core-planter:${k}`, (s) => {
  // Baixo o bastante para não esconder a placa da casa de trás.
  s.drum(24, 45, 18, 24, PAVING, { ry: 8 }); s.slab(6, 55, 36, 4, k % 2 ? R.gold : R.copper, { r: 2, light: 0.62 }); s.ball(24, 52, 14, 6, R.bark, { shine: false });
  s.foliage(24, 40, 17, 14, k % 3 ? R.leaf : R.pine, { seed: k + 3, clump: 7 });
  for (let i = 0; i < 6; i += 1) s.ball(12 + hash(i, k) * 24, 31 + hash(k, i) * 17, 2.4, 2.2, [R.pink, R.gold, R.white][k % 3], { shine: false });
});
/** Carretel de fio de cobre, a "caixa" da praça. */
const reel = (k) => piece(`core-reel:${k}`, (s) => {
  s.ball(24, 62, 17, 6, R.darkwood, { shine: false }); s.drum(24, 38, 14, 25, R.copper, { ry: 6 });
  for (let i = 0; i < 6; i += 1) for (let x = 11; x < 38; x += 1) { const y = 44 + i * 3 + Math.round(Math.sqrt(Math.max(0, 1 - ((x - 24) / 14) ** 2)) * 4); if (s.alpha(x, y)) s.px(x, y, R.copper[1]); }
  s.drum(24, 28, 19, 15, R.wood, { ry: 9 }); s.ball(24, 37, 6, 3, R.iron, { shine: false }); for (let i = 0; i < 6; i += 1) { const a = i * 1.047 + k; s.line(24 + Math.cos(a) * 8, 37 + Math.sin(a) * 4, 24 + Math.cos(a) * 17, 37 + Math.sin(a) * 7.6, R.wood[1]); }
  s.limb(39, 50, 1.6, 44, 65, 1.4, R.copper);
});
const rodPiece = (lit) => piece(`core-ground-rod:${lit}`, (s) => {
  s.block(7, 48, 34, 21, PAVING, { top: 9, r: 4 }); s.drum(24, 41, 9, 14, R.iron, { ry: 4 });
  s.limb(24, 46, 3, 24, 12, 2, R.copper); for (const y of [24, 31, 38]) s.ball(24, y, 6, 2.6, R.cream, { shine: false }); s.ball(24, 9, 6, 6, lit ? R.cyan : R.copper);
});

/** A bobina: base com escotilha, coluna enrolada em cobre e a rosca de cima. Baixa de propósito: a placa que fica atrás dela aparece. */
const COIL_H = 118;
const coilPiece = (open, calm) => sculpt(`core-coil:${open}:${calm}`, 132, COIL_H, (s) => {
  const cx = 66;
  s.block(6, 71, 120, 43, PAVING, { top: 17, r: 8 }); s.block(20, 56, 92, 34, R.steel, { top: 14, r: 9 });
  for (const x of [28, 104]) for (const y of [77, 85]) s.ball(x, y, 2, 2, R.gold, { shine: false });
  s.drum(cx, 34, 17, 32, R.iron, { ry: 6 }); for (let i = 0; i < 6; i += 1) s.limb(cx - 18, 41 + i * 4, 2.3, cx + 18, 43 + i * 4, 2.3, R.copper);
  s.ball(cx, 30, 37, 11, R.steel, { power: 2.4 }); s.ball(cx, 33, 27, 5, R.brass, { shine: false }); s.ball(cx, 23, 23, 7, R.steel, { power: 2.4 });
  s.ball(cx, 13, 13, 12, calm ? R.cyan : HEART_HOT);
  // Escotilha no meio da base: fechada, uma porta de cofre; aberta, a escada que desce.
  s.shape(cx - 19, 73, cx + 19, 115, (x, y) => y > 90 ? Math.abs(x - cx) < 18 : ((x - cx) / 18) ** 2 + ((y - 90) / 16) ** 2 < 1, (x, y) => 0.76 - (x - cx + 18) / 90 - (y - 74) / 120, R.brass);
  const hole = (x, y) => y > 91 ? Math.abs(x - cx) < 14 : ((x - cx) / 14) ** 2 + ((y - 91) / 13) ** 2 < 1;
  if (open) {
    s.shape(cx - 15, 77, cx + 15, 115, hole, (x, y) => 0.1 + clamp((y - 82) / 90) * 0.7, R.cyan);
    for (let i = 0; i < 4; i += 1) s.slab(cx - 13 + (3 - i) * 1.5, 94 + i * 5, 26 - (3 - i) * 3, 4, DEEP, { r: 1, light: 0.5 + i * 0.1, out: null });
  } else { s.shape(cx - 15, 77, cx + 15, 115, hole, (x, y) => 0.6 - (x - cx) / 70 - (y - 82) / 130, R.iron); s.ball(cx, 97, 8, 8, R.steel); s.ball(cx, 97, 4.6, 4.6, R.iron, { shine: false }); for (const [a, b] of [[0, 1], [1, 0]]) s.limb(cx - a * 9, 97 - b * 9, 1.4, cx + a * 9, 97 + b * 9, 1.4, R.red); }
});

// ------------------------------------------------------------------ camada fixa: dentro da bobina

const plates = plateFloor(DEEP, { seed: 17, light: 0.42 });
const heartFloor = (x, y) => {
  const dx = x + 0.5 - CX, dy = y + 0.5 - CY, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  // Veios de cobre que saem do coração e dois anéis em volta dele.
  if (Math.abs(d - 98) < 5) return Math.abs(d - 98) > 4 ? INK : tone(R.copper, 0.52 - (dx + dy) / 300);
  const spoke = Math.abs(Math.sin(a * 4)) * d;
  if (d > 102 && spoke < 9) return spoke > 7 ? INK : tone(R.copper, 0.42 + (noise(x / 7, y / 7, 5) - 0.5) * 0.2 - spoke / 60);
  return plates(x, y);
};
/** Paredes de fio de cobre enrolado, com cintas de aço. */
const windingWalls = (width, height) => sculpt("core-winding", width, height, (s) => {
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    if (x >= T && y >= T && x < width - T && y < height - T) continue;
    const v = (y + Math.sin(x / width * Math.PI) * 5) % 9, l = v < 1 ? 0 : v < 3 ? 0.86 : v < 5 ? 0.64 : v < 7 ? 0.44 : 0.24;
    s.px(x, y, v < 1 ? SHELL[0] : tone(SHELL, l + (noise(x / 13, Math.floor(y / 9), 3) - 0.5) * 0.24 - (y > height - T ? 0.08 : 0)));
  }
  for (let i = 0; i < 6; i += 1) { const x = 16 + i * 93; s.slab(x, -3, 18, 42, R.iron, { r: 2, light: 0.52 }); for (const y of [6, 28]) s.ball(x + 9, y, 3, 3, R.gold); s.slab(x, height - 39, 18, 44, R.iron, { r: 2, light: 0.52 }); s.ball(x + 9, height - 22, 3, 3, R.gold); }
  for (let i = 0; i < 4; i += 1) for (const x of [-3, width - 37]) { s.slab(x, 72 + i * 92, 40, 16, R.iron, { r: 2, light: 0.5 }); s.ball(x + (x < 0 ? 28 : 12), 80 + i * 92, 3, 3, R.gold); }
  s.slab(33, 33, width - 66, 7, R.brass, { r: 2, light: 0.64 }); s.slab(33, height - T, width - 66, 7, R.brass, { r: 2, light: 0.6 }); for (const x of [33, width - T]) s.slab(x, 33, 7, height - 66, R.brass, { r: 2, light: 0.58 });
  for (let y = T; y < height - T; y += 1) for (let x = T; x < width - T; x += 1) s.erase(x, y);
});
/** Pilha de isoladores de porcelana. */
const insulator = piece("core-insulator", (s) => {
  s.drum(24, 57, 19, 12, R.iron, { ry: 5 });
  for (let i = 0; i < 4; i += 1) { s.drum(24, 44 - i * 9, 10, 14, R.teal, { ry: 4 }); s.ball(24, 51 - i * 9, 18 - i, 6, R.teal); }
  s.drum(24, 8, 9, 12, R.brass, { ry: 4 });
});
const battery = piece("core-battery", (s) => {
  s.block(6, 30, 36, 39, R.iron, { top: 13, r: 4 }); for (const [x, ramp] of [[15, R.red], [32, R.gold]]) s.drum(x, 24, 5, 13, ramp, { ry: 2.4 });
  s.slab(11, 49, 26, 14, R.red, { r: 2, light: 0.56 }); s.rect(16, 51, 3, 10, R.cream[4]); s.poly([[19, 56], [24, 51], [29, 51], [24, 56], [29, 61], [24, 61]], R.cream, 0.8, { out: null }); s.rect(33, 52, 2, 8, R.moss[4]);
});
/** Suporte do para-raios do núcleo (a parte de cima é animada). */
const rodBase = piece("core-rod-base", (s) => {
  s.block(5, 46, 38, 23, R.iron, { top: 12, r: 5 }); s.slab(9, 60, 30, 5, R.gold, { r: 1, light: 0.6 }); s.drum(24, 38, 11, 17, R.brass, { ry: 4 });
  for (let i = 0; i < 3; i += 1) s.ball(24, 37 - i * 7, 11 - i, 4, R.cream, { shine: false });
});

export const coreActOf = (grid, columns) => (grid[2 * columns + 2] === "#" ? 1 : 0);

export function drawCoreStatic(context, grid, columns, rows) {
  const act = coreActOf(grid, columns), { layout } = CORE_ACTS[act], width = columns * T, height = rows * T;
  floor(context, width, height, act ? heartFloor : squareFloor, `core-${act}`);
  (act ? windingWalls : hedge)(width, height).draw(context, 0, 0);
  px(context, "rgba(20,8,50,.32)", T, T, width - T * 2, 6);
  for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) {
    const cell = grid[y * columns + x], kind = layout[y][x], left = x * T, top = y * T;
    if (cell === CRATE) { castShadow(context, left + 23, top + 38, 19, 5); place(context, act ? battery : reel((x + y) % 3), left, top); }
    else if (kind === "G") { castShadow(context, left + 23, top + 38, 18, 5); place(context, rodPiece(false), left, top); }
    else if (kind === "T") { castShadow(context, left + 23, top + 38, 20, 5); place(context, rodBase, left, top); }
    else if (kind === "#") { castShadow(context, left + 23, top + 38, 19, 5); place(context, act ? insulator : planter(x * 3 + y), left, top); }
  }
}

// ------------------------------------------------------------------ cabos e placas

/** Trecho de cabo com as pontas de `mask`. Nas placas, um prato giratório de aço embaixo. */
const cablePiece = (mask, live, plate) => sculpt(`core-cable:${mask}:${live}:${plate}`, T, T, (s) => {
  if (plate) {
    s.ball(20, 20, 18.6, 18.6, R.brass, { shine: false }); s.ball(20, 20, 16, 16, R.steel, { shine: false, bias: -0.06, out: R.brass[0] });
    for (let i = 0; i < 4; i += 1) { const a = Math.PI / 4 + (i * Math.PI) / 2; s.ball(20 + Math.cos(a) * 12.6, 20 + Math.sin(a) * 12.6, 1.6, 1.6, R.iron, { shine: false }); }
  }
  const ends = [[20, -3], [43, 20], [20, 43], [-3, 20]].filter((_, i) => mask & (1 << i));
  for (const [x, y] of ends) s.limb(20, 20, 6.4, x, y, 6.4, R.iron, { grain: 0 });
  s.ball(20, 20, 7.4, 7.4, R.iron, { shine: false });
  for (const [x, y] of ends) s.limb(20, 20, 4, x, y, 4, live ? R.cyan : R.copper, { out: null, grain: 0 });
  s.ball(20, 20, 4.4, 4.4, live ? R.cyan : R.copper, { out: null, shine: false });
});
const PIP = sculpt("core-pip", 10, 10, (s) => s.ball(5, 5, 3.4, 3.4, R.gold));

function drawCircuits(context, stage, time) {
  for (const circuit of stage.circuits) {
    circuit.tiles.forEach((tile, i) => {
      if (tile.covered) return;
      const live = i < circuit.live, image = cablePiece(tile.mask, live, tile.plate), { x, y } = mid(tile);
      if (tile.plate && tile.turned < 0.22) {
        // A placa gira 90° até encaixar.
        context.save(); context.translate(x, y); context.rotate((-Math.PI / 2) * (1 - tile.turned / 0.22)); image.draw(context, -20, -20); context.restore();
      } else image.draw(context, x - 20, y - 20);
    });
    // Pulsos de energia correndo pelo trecho ligado.
    const chain = [circuit.from, ...circuit.tiles].slice(0, circuit.live + 1).map(mid);
    for (let k = 0; k < chain.length - 1; k += 1) {
      const p = (time * 1.6 + k * 0.35) % 1, a = chain[k], b = chain[k + 1];
      if (!circuit.tiles[k].covered) disc(context, a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 2, "#ffffff");
    }
    if (circuit.state === "open") {
      const next = circuit.tiles.find((tile) => tile.plate && tile.left);
      for (const tile of circuit.tiles) if (tile.plate && tile.left && !tile.covered) {
        const { x, y } = mid(tile), lift = tile === next && Math.floor(time * 3) % 2 ? 1 : 0;
        const half = tile.left * 4.5 + 2;
        px(context, INK, x - half, y + 8 - lift, half * 2, 12); px(context, INK, x - half - 1, y + 9 - lift, half * 2 + 2, 10);
        for (let i = 0; i < tile.left; i += 1) PIP.draw(context, x - 5 + (i - (tile.left - 1) / 2) * 9, y + 9 - lift);
      }
    } else if (circuit.state === "warn") for (const tile of circuit.tiles) warnTile(context, tile, circuit.time / DISCHARGE_WARN_SECONDS, time, "34,220,246");
  }
}
function drawDischarges(context, stage, time) {
  for (const circuit of stage.circuits) if (circuit.state === "fire") {
    const chain = [circuit.from, ...circuit.tiles, circuit.rod].map(mid), rod = chain[chain.length - 1];
    chain[chain.length - 1] = { x: rod.x, y: rod.y - 38 };
    for (let i = 1; i < chain.length; i += 1) { glow(context, chain[i].x, chain[i].y, 34, "#22dcf6", 0.5); bolt(context, chain[i - 1].x, chain[i - 1].y, chain[i].x, chain[i].y, i, time); bolt(context, chain[i - 1].x, chain[i - 1].y, chain[i].x, chain[i].y, i + 40, time, R.gold[3]); }
    crackle(context, rod.x, rod.y - 38, time, 7, 20);
  }
}

// ------------------------------------------------------------------ chão animado

function drawBeams(context, stage, time) {
  for (const beam of stage.beams) {
    const c = Math.cos(beam.angle), s = Math.sin(beam.angle);
    if (!beam.on) {
      // Fio tracejado: mostra de onde ele vai começar.
      for (let r = stage.beamStart; r < beam.length; r += 9) disc(context, CX + c * r, CY + s * r, 2, Math.floor(time * 10 + r / 9) % 2 ? "#ff8264" : "#fffbd2");
      continue;
    }
    const wave = Math.sin(time * 30) * 1.4;
    for (const [size, color] of [[15, "rgba(255,90,60,.2)"], [10 + wave, "#e34c48"], [6 + wave, "#ffc070"], [3, "#ffffff"]]) for (let r = stage.beamStart; r < beam.length; r += size > 9 ? 6 : 3) disc(context, CX + c * r, CY + s * r, size, color);
    const ex = CX + c * beam.length, ey = CY + s * beam.length;
    glow(context, ex, ey, 36, "#ff8264", 0.7); sparks(context, ex, ey, time, { amount: 6, radius: 12, color: R.gold[4] });
  }
}

export function drawCoreFloor(context, stage, time, { reducedMotion = false } = {}) {
  if (stage.phase === "dive") return;
  const still = reducedMotion ? 0 : time;
  if (stage.act === 0) {
    drawCircuits(context, stage, still);
    if (stage.hatch) { warnTile(context, { x: HATCH.x, y: HATCH.y + 1 }, 0.5, still, "124,240,192"); }
  } else {
    // O anel de cobre do chão pulsa com o coração.
    const beat = 0.5 + Math.sin(still * 4) * 0.5, calm = stage.phase === "calm" && stage.phaseTime > 2.6;
    glow(context, CX, CY, 150, calm ? "#22dcf6" : "#ff5a3c", 0.18 + beat * 0.12);
    if (stage.act === 1) for (const leech of stage.leeches) if (leech.hp > 0) drawHose(context, leech, still);
  }
  for (const strike of stage.strikes) if (!strike.hit) for (const tile of strike.tiles) warnTile(context, tile, strike.warn, time, "255,96,74");
  for (const foe of stage.foes) if (foe.state === "drop") fallShadow(context, foe.x, foe.y + 14, foe.warn);
}
/** Mangueira que leva a energia do coração até a sanguessuga. */
function drawHose(context, leech, time) {
  const { x, y } = mid(leech), dx = CX - x, dy = CY - y, n = 16;
  const points = Array.from({ length: n }, (_, i) => { const p = i / (n - 1), sway = Math.sin(p * Math.PI * 2 + leech.x) * 9 * Math.sin(p * Math.PI); return { x: x + dx * p * 0.74 + (dy ? sway : 0), y: y + 6 + dy * p * 0.74 + (dx ? sway : 0) }; });
  tube(context, points, (i) => 4 + (Math.floor(i + time * 9) % 6 === 0 ? 2 : 0), R.purple);
}

// ------------------------------------------------------------------ a bobina e o coração

/** Garras do sobrecarregador que ainda prendem a bobina: uma se solta a cada circuito. */
const clampPiece = (claws) => sculpt(`core-clamp:${claws}`, 128, 78, (s) => {
  [[-1, 14, 60], [1, 14, 60], [-1, 44, 72], [1, 44, 72]].slice(4 - claws).forEach(([k, elbow, foot]) => {
    const ex = 64 + k * 44, ey = elbow; s.limb(64 + k * 14, 36, 5, ex, ey, 4, R.iron, { bias: k > 0 ? -0.1 : 0.04 }); s.limb(ex, ey, 4, 64 + k * 24, foot, 2.4, R.steel, { bias: k > 0 ? -0.1 : 0 }); s.ball(ex, ey, 5, 5, R.red);
  });
  s.slab(42, 18, 44, 36, R.red, { r: 11, light: 0.58 }); s.slab(47, 21, 34, 9, R.red, { r: 4, light: 0.82, out: null }); s.ball(64, 38, 13, 12, R.iron); s.ball(64, 38, 9, 8, R.gold);
  for (const x of [47, 81]) for (const y of [25, 48]) s.ball(x, y, 1.8, 1.8, R.steel, { shine: false });
});
function drawCoil(context, stage, time) {
  const top = 7 * T + 4 - COIL_H, shake = stage.surge ? Math.round(Math.sin(time * 60) * 2) : 0, x = CX - 66 + shake, orbY = top + 13;
  const done = stage.circuits.filter((circuit) => circuit.state === "done").length, since = Math.min(...stage.circuits.map((circuit) => (circuit.state === "done" ? circuit.time : 99)));
  castShadow(context, CX + 6, 7 * T - 1, 66, 9);
  coilPiece(stage.hatch, stage.hatch).draw(context, x, top);
  const color = stage.hatch ? "#22dcf6" : stage.charge > 0.7 || stage.surge ? "#ff3a2c" : "#ff8a3c", power = stage.surge ? 0.95 : 0.35 + stage.charge * 0.4;
  glow(context, CX, orbY, 46 + stage.charge * 34, color, power * (0.8 + Math.sin(time * (5 + stage.charge * 14)) * 0.2));
  if (stage.surge || Math.floor(time * 3) % 3 === 0) crackle(context, CX, orbY, time, stage.surge ? 9 : 4, 18, stage.hatch ? undefined : [R.red[4], R.gold[3]]);
  if (stage.hatch) {
    glow(context, CX, 7 * T - 22, 46, "#7cf6ff", 0.6 + Math.sin(time * 4) * 0.15);
    // A máquina solta a última garra e foge para dentro.
    if (since < 0.9) { const p = since / 0.9; clampPiece(0).draw(context, x + 2, top + 15 + p * p * 40); for (let i = 0; i < 5; i += 1) smoke(context, CX - 30 + i * 15, 7 * T - 40, 12 * (1 - p) + 3, 0.7 * (1 - p)); }
    arrow(context, CX, 8 * T + 6 - Math.abs(Math.sin(time * 4)) * 5, { x: 0, y: -1 }, R.cyan);
    return;
  }
  clampPiece(4 - done).draw(context, x + 2, top + 15);
  disc(context, CX + shake, top + 53, 3 + Math.sin(time * 8) * 1.5 + stage.charge * 3, Math.floor(time * 8) % 2 ? "#fffbd2" : "#ff5a3c"); glow(context, CX, top + 53, 26, "#ff4a3c", 0.6);
  // A garra que acabou de se soltar voa para longe.
  if (done && since < 0.8) burst(context, CX, top + 46, since / 0.8, [R.red, R.steel, R.iron], { seed: done, count: 9, spread: 60, rise: 40 });
}

const crystal = (hot) => sculpt(`core-crystal:${hot}`, 92, 100, (s) => {
  const ramp = hot ? HEART_HOT : R.cyan, cx = 46;
  // Coração facetado: cada face com a sua luz.
  const top = [[cx, 26], [24, 10], [8, 30], [16, 58], [cx, 92], [76, 58], [84, 30], [68, 10]], inner = [[cx, 38], [30, 28], [24, 42], [32, 58], [cx, 74], [60, 58], [68, 42], [62, 28]], light = [0.82, 0.98, 0.74, 0.5, 0.22, 0.28, 0.44, 0.66];
  for (let i = 0; i < 8; i += 1) { const j = (i + 1) % 8; s.poly([top[i], top[j], inner[j], inner[i]], ramp, light[i], { out: null, grain: 0.05 }); }
  s.poly(inner, ramp, (x, y) => 0.92 - (x + y - 60) / 150, { out: null, grain: 0.05 });
  for (let i = 0; i < 8; i += 1) { s.line(...inner[i], ...inner[(i + 1) % 8], ramp[5]); s.line(...top[i], ...inner[i], ramp[4]); }
  s.outline(); s.ball(30, 24, 5, 4, ["#ffffff"], { out: null });
});
const cage = (front) => sculpt(`core-cage:${front}`, 132, 142, (s) => {
  const cx = 66;
  if (!front) { s.block(8, 92, 116, 46, R.iron, { top: 20, r: 12 }); s.ball(cx, 104, 48, 11, R.brass, { shine: false }); s.ball(cx, 104, 40, 8, R.iron, { shine: false, bias: -0.2 }); for (const k of [-1, 1]) s.path([[cx + k * 30, 100], [cx + k * 46, 64], [cx + k * 30, 22]], R.brass[1]); return; }
  for (const k of [-1, 1]) for (const [a, b, r] of [[50, 60, 3.4], [22, 34, 2.8]]) for (let i = 0; i < 12; i += 1) { const p = i / 12, q = (i + 1) / 12, at = (t) => [cx + k * (a + Math.sin(t * Math.PI) * (b - a)), 14 + t * 92]; s.limb(...at(p), r, ...at(q), r, R.gold, { out: null, bias: k > 0 ? -0.12 : 0.04 }); }
  s.slab(cx - 52, 8, 104, 10, R.gold, { r: 4, light: 0.66, out: null }); s.outline(); s.drum(cx, -4, 22, 16, R.iron, { ry: 5 });
  s.slab(12, 114, 108, 8, R.gold, { r: 3, light: 0.62 }); for (let i = 0; i < 5; i += 1) s.ball(22 + i * 22, 129, 3, 3, i % 2 ? R.cyan : R.red);
});
function drawHeartCore(context, stage, time) {
  const top = 7 * T - 139, healed = stage.phase === "calm" ? clamp((stage.phaseTime - 1.9) / 1) : 0, beat = Math.max(0, Math.sin(time * (healed ? 3 : 6))) ** 6;
  castShadow(context, CX + 6, 7 * T - 2, 64, 9);
  cage(false).draw(context, CX - 66, top);
  glow(context, CX, top + 58, 74, healed > 0.5 ? "#22dcf6" : "#ff5a3c", 0.55 + beat * 0.35);
  crystal(healed < 0.5).draw(context, CX - 46, top + 9 - Math.round(beat * 3));
  if (healed > 0 && healed < 1) { context.globalAlpha = Math.sin(healed * Math.PI); solid(crystal(true)).draw(context, CX - 46, top + 9); context.globalAlpha = 1; }
  if (!healed) crackle(context, CX, top + 56, time, 5, 38, [R.red[4], R.gold[3]]);
  cage(true).draw(context, CX - 66, top);
}

// ------------------------------------------------------------------ inimigos

const wispPiece = (hot, wag) => sculpt(`core-wisp:${hot}:${wag}`, 44, 48, (s) => {
  const ramp = hot ? HEART_HOT : R.cyan;
  // Gota de energia com três pontas de chama e uma carinha brava.
  s.poly([[8, 26], [6 + wag, 9], [16, 17], [22 - wag, 2], [28, 17], [38 + wag, 9], [36, 26]], ramp, (x, y) => 0.95 - y / 60); s.ball(22, 28, 15, 14, ramp); s.ball(22, 32, 9, 7, [ramp[4], ramp[5], "#ffffff"], { out: null, shine: false });
  for (const k of [-1, 1]) { s.ball(22 + k * 6, 26, 3.4, 4, R.white, { shine: false }); s.rect(21 + k * 5, 25, 2, 4, INK); s.line(22 + k * 3, 22, 22 + k * 10, 19, INK); }
  s.path([[17, 35], [19, 33], [21, 35], [23, 33], [25, 35], [27, 33]], INK);
});
function drawWisp(context, foe, time) {
  if (!foe.alive) { const p = foe.time / 0.9; boom(context, foe.x, foe.y - 8, p, 16); sparks(context, foe.x, foe.y - 8, time, { amount: 6, radius: 10 + p * 24 }); return; }
  const bob = Math.sin(time * 5 + foe.id) * 3, x = foe.x, y = foe.y - 14 + bob;
  castShadow(context, x, foe.y + 14, 11, 3.6, 0.3); glow(context, x, y, foe.hot ? 38 : 26, foe.hot ? "#ff7a48" : "#22dcf6", foe.hot ? 0.75 : 0.5);
  wispPiece(Boolean(foe.hot), Math.floor(time * 8 + foe.id) % 3 - 1).draw(context, x - 22, y - 28);
  if (foe.hot) crackle(context, x, y - 2, time + foe.id, 4, 17, [R.red[4], R.gold[4]]);
}

const saboteurPiece = (step, mode) => sculpt(`core-saboteur:${step}:${mode}`, 52, 58, (s) => {
  const cx = 26, cy = 27;
  for (const k of [-1, 1]) { const lift = step === k ? 4 : 0; s.limb(cx + k * 7, 38, 3.4, cx + k * 8, 47 - lift, 3, R.iron); s.ball(cx + k * 9, 51 - lift, 6, 3.6, R.iron, { shine: false }); }
  // Corpo de lata em forma de sino, com faixas de perigo.
  s.shape(cx - 17, cy - 19, cx + 17, cy + 16, (x, y) => { const v = (y - cy + 18) / 33, half = v < 0.5 ? 15 * Math.sqrt(Math.max(0, 1 - ((0.5 - v) / 0.5) ** 2)) : 15 + (v - 0.5) * 3; return v >= 0 && v <= 1 && Math.abs(x - cx) <= half; }, (x, y) => 0.84 - (x - cx + 16) / 60 - (y - cy + 18) / 110, R.brass);
  for (let y = 34; y < 42; y += 1) for (let x = 0; x < 52; x += 1) if (s.alpha(x, y) && ((x + y) % 10) < 5) s.tint(x, y, 1, 1, R.iron[1]);
  s.slab(cx - 11, 17, 22, 12, R.iron, { r: 5, light: 0.2 });
  if (mode === "work") s.line(cx - 7, 23, cx - 2, 25, R.red[4]).line(cx + 2, 25, cx + 7, 23, R.red[4]); else for (const k of [-1, 1]) { s.ball(cx + k * 5, 23, 2.6, 2.8, R.red, { out: null }); s.px(cx + k * 5, 22, "#ffffff"); }
  s.limb(cx, 9, 1.4, cx + 3, 3, 1.2, R.steel); s.ball(cx + 3, 3, 2.8, 2.8, R.red);
});
const WRENCH = sculpt("core-wrench", 18, 30, (s) => { s.limb(9, 27, 2.4, 9, 11, 2, R.steel); s.ball(9, 7, 6, 5.6, R.steel); for (let y = 0; y < 7; y += 1) for (let x = 7; x < 12; x += 1) s.erase(x, y); s.line(6, 7, 12, 7, INK); });
function drawSaboteur(context, foe, time) {
  if (!foe.alive) { boom(context, foe.x, foe.y - 10, foe.time / 0.9, 18); burst(context, foe.x, foe.y - 10, foe.time / 0.9, [R.brass, R.iron, R.red], { seed: foe.id }); return; }
  const work = foe.state === "work", step = foe.target ? (Math.floor(time * 8) % 2 ? 1 : -1) : 0, x = Math.round(foe.x), y = Math.round(foe.y + 16), swing = work ? Math.sin(time * 14) * 0.7 : 0.2;
  castShadow(context, x, y, 16, 4.4);
  saboteurPiece(step, work ? "work" : "walk").draw(context, x - 26, y - 54);
  context.save(); context.translate(x + 17, y - 16); context.rotate(swing); WRENCH.draw(context, -9, -26); context.restore();
  if (work) { px(context, INK, x - 17, y - 66, 34, 7); px(context, "#3a1c30", x - 15, y - 64, 30, 3); px(context, "#ff8264", x - 15, y - 64, 30 * foe.work, 3); if (Math.floor(time * 7) % 2) sparks(context, x, y - 2, time, { amount: 3, radius: 14, color: R.gold[4] }); }
}
function drawFoe(context, foe, time) {
  if (foe.state === "drop") { if (foe.warn > 0.55) (foe.type === "wisp" ? drawWisp : drawSaboteur)(context, { ...foe, y: foe.y - (1 - foe.warn ** 4) * 260 }, time); return; }
  (foe.type === "wisp" ? drawWisp : drawSaboteur)(context, foe, time);
}

/** Sanguessuga: um saco de borracha roxo com anéis de aço e uma boca de ventosa. */
const leechPiece = (swell, hurt) => sculpt(`core-leech:${swell}:${hurt}`, 60, 66, (s) => {
  const cx = 30, w = 17 + swell;
  for (const k of [-1, 1]) for (const y of [52, 60]) s.limb(cx + k * 12, y - 8, 3, cx + k * 23, y, 2, R.iron, { bias: k > 0 ? -0.1 : 0 });
  s.shape(cx - w - 2, 8, cx + w + 2, 62, (x, y) => { const v = (y - 9) / 52, half = w * Math.sqrt(Math.max(0, 1 - ((v - 0.56) / 0.58) ** 2)) * (1 - 0.1 * Math.cos(v * 21)); return v >= 0 && v <= 1 && Math.abs(x - cx) < half; }, (x, y) => 0.86 - (x - cx + w) / 62 - (y - 8) / 130 + Math.cos(((y - 9) / 52) * 21) * 0.08, R.purple);
  for (const [y, half] of [[27, w * 0.92], [46, w * 0.98]]) s.slab(cx - half, y, half * 2, 5, R.steel, { r: 2, light: 0.62 });
  s.ball(cx, 37, 7, 6.4, hurt ? R.red : R.gold); s.rect(cx - 1, 33, 2, 8, INK); s.ball(cx, 11, 8, 5, R.pink); s.ball(cx, 10, 4.6, 2.6, R.iron, { shine: false });
  if (hurt) { s.path([[cx - 12, 20], [cx - 7, 25], [cx - 10, 31]], INK); s.path([[cx + 13, 50], [cx + 8, 54], [cx + 11, 58]], INK); s.slab(cx + 5, 17, 9, 5, R.cream, { r: 1, light: 0.8 }); }
});
function drawLeech(context, leech, time) {
  const { x, y } = mid(leech);
  if (leech.hp <= 0) { if (leech.time < 0.9) { boom(context, x, y - 6, leech.time / 0.9, 26); burst(context, x, y - 8, leech.time / 0.9, [R.purple, R.steel, R.gold], { count: 13, spread: 42, rise: 30 }); } return; }
  const flash = leech.hurt < 0.4 && Math.floor(time * 18) % 2 === 0, shake = leech.hurt < 0.5 ? Math.round(Math.sin(time * 60) * 3) : 0, image = leechPiece(Math.floor(time * 3 + leech.x) % 3, leech.hp < LEECH_HP);
  castShadow(context, x + 2, y + 17, 22, 6);
  (flash ? solid(image) : image).draw(context, x - 30 + shake, y - 45);
  glow(context, x, y - 8, 24, leech.hp < LEECH_HP ? "#ff4a3c" : "#ffc636", 0.4 + Math.sin(time * 6) * 0.15);
  if (leech.hp < LEECH_HP) { crackle(context, x, y - 10, time, 3, 20, [R.gold[4]]); smoke(context, x + 8, y - 46 - ((time * 18) % 16), 5, 0.4, R.slate); }
}

/** Ponta dos para-raios do núcleo: apagada, armada (com o tempo que falta) ou queimada. */
const rodTip = (state) => sculpt(`core-rod-tip:${state}`, 26, 44, (s) => {
  const burnt = state === "burnt"; s.limb(13, 42, 3, 13, 14, 2, burnt ? R.iron : R.copper); for (const k of [-1, 1]) s.limb(13, 20, 1.8, 13 + k * 8, 9, 1.4, burnt ? R.iron : R.copper); s.ball(13, 8, 6, 6, burnt ? R.iron : state === "armed" ? R.cyan : R.brass);
});
function drawRod(context, rod, time) {
  const { x, y } = mid(rod), top = y - 62;
  rodTip(rod.state).draw(context, x - 13, top);
  if (rod.state === "armed") {
    glow(context, x, top + 8, 36, "#22dcf6", 0.75 + Math.sin(time * 9) * 0.15); crackle(context, x, top + 8, time, 5, 12);
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; if (i / 12 < rod.left) disc(context, x + Math.cos(a) * 21, top + 9 + Math.sin(a) * 15, 2, rod.left < 0.3 && Math.floor(time * 8) % 2 ? "#ff8264" : "#e8ffff"); }
  } else if (rod.state === "burnt") for (let i = 0; i < 3; i += 1) { const p = (time * 0.6 + i / 3) % 1; smoke(context, x + Math.sin(i * 3 + p * 4) * 4, top + 4 - p * 26, 4 + p * 5, 0.5 * (1 - p), R.slate); }
}

// ------------------------------------------------------------------ o Sobrecarregador

const bossShell = (mode) => sculpt(`overloader:${mode}`, 92, 74, (s) => {
  const cx = 46;
  // Casco de caranguejo vermelho, com a caldeira de ferro embaixo e chaminés de raio em cima.
  for (const k of [-1, 1]) { s.limb(cx + k * 20, 20, 5, cx + k * 27, 6, 3.4, R.copper); for (let i = 0; i < 3; i += 1) s.ball(cx + k * (22 + i * 2.2), 17 - i * 4, 5.4 - i * 0.6, 2.4, R.cream, { shine: false }); s.ball(cx + k * 28, 4, 4, 4, mode === "short" ? R.iron : R.gold); }
  s.ball(cx, 50, 32, 19, R.iron, { power: 2.4 });
  s.shape(cx - 39, 12, cx + 39, 54, (x, y) => ((x - cx) / 38) ** 2 + ((y - 44) / 31) ** 2 <= 1 && y < 50 + Math.sin((x - cx) / 6) * 2.4, (x, y) => 0.92 - (x - cx + 36) / 110 - (y - 12) / 82, mode === "short" ? ["#3a1a34", "#5a2a42", "#7e3e50", "#a45a60", "#c88478", "#ecc0a4"] : R.red);
  s.path([[cx - 30, 32], [cx - 18, 22], [cx, 18], [cx + 18, 22], [cx + 30, 32]], R.red[1]); for (const [x, y] of [[-32, 42], [-20, 24], [20, 24], [32, 42]]) s.ball(cx + x, y, 2.2, 2.2, R.steel, { shine: false });
  s.ball(cx, 45, 17, 15, R.iron); s.ball(cx, 45, 13, 11.6, mode === "short" ? R.slate : mode === "charge" ? HEART_HOT : R.gold);
  if (mode === "short") { for (const d of [0, 1]) s.line(cx - 6 + d, 40, cx + 5 + d, 50, INK).line(cx + 5 + d, 40, cx - 6 + d, 50, INK); } else { s.ball(cx, 46, 5, 6.4, R.iron, { shine: false }); s.rect(cx - 4, 39, 3, 3, "#ffffff"); s.slab(cx - 14, 32, 28, 6, R.iron, { r: 2, light: 0.4 }); }
  s.rect(cx - 5, 21, 3, 8, R.cream[4]); s.poly([[cx - 2, 25], [cx + 2, 21], [cx + 6, 21], [cx + 1, 25], [cx + 6, 29], [cx + 2, 29]], R.cream, 0.8, { out: null });
});
function drawBoss(context, boss, time) {
  const { state } = boss, down = state === "short" || state === "gone", flash = state === "hurt" && boss.time < 0.6 && Math.floor(time * 18) % 2 === 0;
  const shake = state === "hurt" && boss.time < 0.8 ? Math.sin(time * 60) * 4 : state === "charge" ? Math.sin(time * 50) * (1 + boss.warn * 2) : 0;
  const lift = down ? 20 : 38 + (state === "charge" ? boss.warn * 7 : 0) + Math.sin(time * 3) * 1.5, x = Math.round(boss.x + shake), y = Math.round(boss.y + 14), body = y - lift;
  castShadow(context, x + 2, y + 1, 38, 10, 0.44);
  // Seis pernas articuladas; as de trás primeiro. Ao andar, elas se alternam.
  const legs = [[-1, -9], [1, -9], [-1, 0], [1, 0], [-1, 8], [1, 8]];
  const drawLeg = ([k, dy], i) => {
    const stride = boss.target && !down ? Math.sin(time * 11 + i * 2.1) : 0, foot = { x: x + k * ((down ? 48 : 39) + (dy ? 0 : 7)) + stride * 5 * (boss.dir?.x || 0.4), y: y + dy - Math.max(0, stride) * 8 }, hip = { x: x + k * 24, y: body + 4 + dy * 0.4 }, knee = { x: x + k * (down ? 40 : 45), y: body - (down ? 2 : 13) + dy * 0.7 };
    const run = (a, b, n) => Array.from({ length: n }, (_, j) => ({ x: a.x + ((b.x - a.x) * j) / (n - 1), y: a.y + ((b.y - a.y) * j) / (n - 1) }));
    tube(context, run(hip, knee, 10), () => 4.6, R.iron, { flash }); tube(context, run(knee, foot, 20), (j) => 4 - j * 0.1, R.steel, { flash }); orb(context, knee.x, knee.y, 5, R.red);
  };
  legs.slice(0, 2).forEach(drawLeg);
  const image = bossShell(down || state === "hurt" ? "short" : state === "charge" ? "charge" : "walk");
  (flash ? solid(image) : image).draw(context, x - 46, body - 44);
  legs.slice(2).forEach((leg, i) => drawLeg(leg, i + 2));
  if (state === "charge") {
    // Suga energia do ar: riscos convergem para o olho, cada vez mais forte.
    glow(context, x, body, 34 + boss.warn * 40, "#ff5a3c", 0.5 + boss.warn * 0.4);
    for (let i = 0; i < 10; i += 1) { const a = i * 0.63 + time, p = (time * 1.8 + i * 0.37) % 1, r = (1 - p) * 70 + 10; disc(context, x + Math.cos(a) * r, body + Math.sin(a) * r * 0.8, 2 + p * 2, i % 2 ? "#ffc070" : "#ffffff"); }
    disc(context, x, body + 2, 4 + boss.warn * 9, "#fff4d0");
  } else if (state === "stalk") { glow(context, x, body + 1, 28, "#ffc636", 0.45); if (Math.floor(time * 2) % 3 === 0) bolt(context, x - 28, body - 40, x + 28, body - 40, 3, time, R.gold[3]); }
  if (state === "short") {
    if (boss.bolt && boss.time < 0.7) { bolt(context, boss.bolt.x, boss.bolt.y, x, body, 5, time); bolt(context, boss.bolt.x, boss.bolt.y, x, body, 17, time, R.gold[3]); glow(context, x, body, 70, "#7cf6ff", 0.9 - boss.time); }
    crackle(context, x, body - 4, time, 8, 36); dizzy(context, x, body - 52, time, 22);
    px(context, INK, x - 24, body - 70, 48, 8); px(context, "#24304c", x - 22, body - 68, 44, 4); px(context, "#7cf0c0", x - 22, body - 68, 44 * boss.left, 4); px(context, "#e0fff0", x - 22, body - 68, 44 * boss.left, 1);
  }
  if (state === "hurt") impact(context, x, body, boss.time / 0.6, 66);
}
/** Fim da luta: o Sobrecarregador treme, solta fumaça e explode aos poucos. */
function drawCollapse(context, stage, time) {
  const { boss, phaseTime: p } = stage;
  if (p < 1.6) { drawBoss(context, { ...boss, state: "gone", x: boss.x + Math.sin(time * 50) * 3, time: p }, time); for (let i = 0; i < 4; i += 1) boom(context, boss.x - 34 + hash(i, 1) * 68, boss.y - 40 + hash(i, 2) * 50, (p * 1.6 + i * 0.25) % 1, 18); return; }
  if (p < 2.8) { boom(context, boss.x, boss.y - 16, (p - 1.6) / 1.2, 52); burst(context, boss.x, boss.y - 16, (p - 1.6) / 1.2, [R.red, R.iron, R.gold, R.steel], { count: 22, spread: 110, rise: 80 }); }
  // Sobra só o olho apagado e um pouco de fumaça.
  castShadow(context, boss.x, boss.y + 12, 16, 5); orb(context, boss.x, boss.y + 2, 11, R.iron); orb(context, boss.x, boss.y + 2, 7, R.slate);
  if (p < 5) smoke(context, boss.x + 4, boss.y - 14 - ((time * 16) % 20), 6, 0.45, R.slate);
}

// ------------------------------------------------------------------ fila de profundidade

/** Traje isolante por cima da roupa: colete prateado com listras de luz. */
const suitPiece = sculpt("core-suit", 24, 20, (s) => { s.poly([[2, 3], [8, 1], [12, 4], [16, 1], [22, 3], [21, 18], [3, 18]], R.white, (x) => 0.9 - x / 48); s.rect(4, 9, 17, 3, R.cyan[3]).rect(4, 9, 17, 1, R.cyan[5]); s.line(12, 4, 12, 17, R.white[1]); s.rect(4, 14, 17, 2, R.gold[3]); });

function drawStrikes(context, stage, time) {
  for (const strike of stage.strikes) if (strike.hit) strike.tiles.forEach((tile, i) => {
    const { x, y } = mid(tile);
    glow(context, x, y, 32, "#ff8a4a", 0.7); bolt(context, x + (hash(i, tile.x) - 0.5) * 30, y - 84, x, y + 4, i + tile.x * 7, time, i % 2 ? R.red[3] : R.gold[3]);
    disc(context, x, y + 5, 12, "#ffc070", 6); disc(context, x, y + 5, 7, "#ffffff", 3);
  });
}

export function drawCoreEntities(context, stage, time, { drawHero = () => {}, drawFront = () => {} } = {}) {
  if (stage.phase === "dive") return;
  const { boss } = stage, cast = [], airborne = [];
  cast.push({ y: 7 * T - 2, draw: () => (stage.act === 0 ? drawCoil : drawHeartCore)(context, stage, time) });
  cast.push({ y: stage.player.y, draw: () => {
    const fall = stage.phase === "arrive" ? Math.max(0, 1 - stage.phaseTime / 0.5) : 0;
    if (fall) { fallShadow(context, stage.player.x, stage.player.y + 14, 1 - fall); context.save(); context.translate(0, -Math.round(fall * fall * 280)); }
    drawHero();
    if (stage.suit && stage.player.alive) suitPiece.draw(context, Math.round(stage.player.x) - 12, Math.round(stage.player.y) - 7);
    if (fall) context.restore();
  } });
  if (stage.act === 1) for (const leech of stage.leeches) cast.push({ y: (leech.y + 0.9) * T, draw: () => drawLeech(context, leech, time) });
  if (stage.act > 0) for (const rod of stage.rods) cast.push({ y: (rod.y + 0.9) * T, draw: () => drawRod(context, stage.rodsUp ? rod : { ...rod, state: "idle" }, time) });
  for (const foe of stage.foes) (foe.alive && foe.state === "drop" ? airborne : cast).push({ y: foe.y, draw: () => drawFoe(context, foe, time) });
  if (boss.visible) {
    const drop = stage.phase === "awaken" ? clamp((stage.phaseTime - 1.9) / 0.5) : 1;
    if (stage.phase === "calm") cast.push({ y: boss.y, draw: () => drawCollapse(context, stage, time) });
    else if (drop < 1) airborne.push({ y: boss.y, draw: () => { fallShadow(context, boss.x, boss.y + 14, drop); drawBoss(context, { ...boss, y: boss.y - (1 - drop ** 3) * 360, state: "stalk", target: null }, time); } });
    else cast.push({ y: boss.y, draw: () => drawBoss(context, boss, time) });
  }
  for (const actor of cast.sort((a, b) => a.y - b.y)) actor.draw();
  drawFront();
  // As pontas acesas ficam por cima da camada da frente.
  if (stage.act === 0) for (const circuit of stage.circuits) if (circuit.state !== "open") { const { x, y } = mid(circuit.rod); glow(context, x, y - 38, circuit.state === "fire" ? 60 : 30, "#22dcf6", 0.7); orb(context, x, y - 39, 6, R.cyan); }
  for (const actor of airborne) actor.draw();
  if (stage.act > 0) drawBeams(context, stage, time);
  drawDischarges(context, stage, time);
  drawStrikes(context, stage, time);
}

// ------------------------------------------------------------------ descida para dentro da bobina

function drawDive(context, width, height, time, stage) {
  const p = stage.phaseTime / DIVE_SECONDS, fall = stage.phaseTime * 520 + p * p * 700, x0 = 116, w = width - x0 * 2;
  const wall = sculpt("core-shaft-wall", 126, 108, (s) => {
    for (let y = 0; y < 108; y += 1) for (let x = 0; x < 126; x += 1) { const v = (y + x * 0.06) % 12; s.px(x, y, v < 1.4 ? SHELL[0] : tone(SHELL, (v < 4 ? 0.84 : v < 7 ? 0.62 : v < 10 ? 0.42 : 0.24) - x / 300)); }
    s.slab(-3, 42, 134, 20, R.iron, { r: 2, light: 0.5 }); for (let i = 0; i < 5; i += 1) s.ball(12 + i * 26, 52, 4, 4, R.gold); s.slab(114, -3, 12, 116, R.brass, { r: 2, light: 0.6 });
  });
  const shaft = sculpt("core-shaft", w, 108, (s) => { for (let y = 0; y < 108; y += 1) for (let x = 0; x < w; x += 1) { const k = Math.abs(x - w / 2) / (w / 2), v = y % 54; s.px(x, y, v < 2 ? DEEP[0] : tone(DEEP, 0.62 - k * 0.52 + (v < 5 ? 0.14 : 0) + (noise(x / 9, y / 9, 3) - 0.5) * 0.1)); } });
  for (let y = -(fall * 0.5 % 108); y < height; y += 108) shaft.draw(context, x0, Math.round(y));
  // Anéis de cobre passam depressa.
  for (let i = 0; i < 4; i += 1) { const y = height + 40 - ((fall + i * 150) % 600); sculpt("core-shaft-ring", w + 10, 46, (s) => { s.shape(2, 2, w + 8, 44, (x, y1) => { const d = ((x - w / 2 - 5) / (w / 2 + 2)) ** 2 + ((y1 - 23) / 20) ** 2; return d <= 1 && ((x - w / 2 - 5) / (w / 2 - 12)) ** 2 + ((y1 - 23) / 12) ** 2 >= 1; }, (x, y1) => 0.84 - y1 / 70 - x / 900, R.copper); }).draw(context, x0 - 5, Math.round(y)); }
  for (let y = -(fall % 108); y < height; y += 108) { wall.draw(context, x0 - 126, Math.round(y)); wall.draw(context, width - x0, Math.round(y), { flip: true }); }
  for (let i = 0; i < 18; i += 1) { const x = x0 + 14 + hash(i, 1) * (w - 28), y = height - ((fall * 1.5 + hash(i, 2) * 900) % (height + 90)); px(context, i % 3 ? "rgba(124,246,255,.55)" : "rgba(255,255,255,.8)", x, y, 2, 22 + hash(i, 3) * 34); }
  // Luz vermelha crescendo lá embaixo: o coração está quente.
  glow(context, CX, height + 30, 150 + p * 190, "#ff5a3c", 0.35 + p * 0.5);
  const sway = Math.sin(time * 2.6) * 26, y = 60 + Math.min(1, p * 2.4) * 130 + Math.sin(time * 3.4) * 9;
  glow(context, CX + sway, y + 10, 62, "#7cf6ff", 0.5);
  context.save(); context.translate(CX + sway, y); context.rotate(Math.sin(time * 2.6) * 0.16); drawCyborg(context, 0, 0, characterFor(0), { direction: "down", frame: Math.floor(time * 10), moving: true, mood: "idle" }); suitPiece.draw(context, -12, -7); context.restore();
  for (const side of [0, 1]) if (Math.floor(time * 3 + side) % 3 === 0) bolt(context, side ? width - x0 : x0, y + 40, CX + sway + (side ? 60 : -60), y + 90, side, time);
  const dark = Math.max(1 - stage.phaseTime / 0.45, (stage.phaseTime - DIVE_SECONDS + 0.45) / 0.45);
  if (dark > 0) { context.globalAlpha = Math.min(1, dark); px(context, "#0a0618", 0, 0, width, height); context.globalAlpha = 1; }
}

// ------------------------------------------------------------------ luz e clima

function lights(stage, time, still) {
  const list = [{ x: stage.player.x, y: stage.player.y - 6, r: 118, p: 1 }], pulse = still ? 0.8 : 0.8 + Math.sin(time * 7) * 0.12;
  const add = (tile, r, p) => { const { x, y } = mid(tile); list.push({ x, y, r, p }); };
  for (const foe of stage.foes) if (foe.alive && foe.state !== "drop") list.push({ x: foe.x, y: foe.y - 8, r: 70, p: 0.9 });
  for (const bomb of stage.bombs) add(bomb, 70, pulse);
  for (const blast of stage.blasts) add(blast, 90, 1);
  for (const strike of stage.strikes) for (const tile of strike.tiles) add(tile, strike.hit ? 90 : 46, strike.hit ? 1 : 0.8);
  if (stage.act === 0) {
    list.push({ x: CX, y: 170, r: 190, p: stage.surge ? 1.2 : pulse });
    for (const circuit of stage.circuits) { add(circuit.rod, circuit.state === "open" ? 64 : 120, 0.85); circuit.tiles.forEach((tile, i) => { if (i < circuit.live) add(tile, 52, 0.7); else if (tile.plate) add(tile, 48, 0.75); }); }
  } else {
    list.push({ x: CX, y: 210, r: stage.phase === "calm" && stage.phaseTime > 2.2 ? 700 : 210, p: stage.phase === "calm" ? 1.3 : pulse });
    if (stage.act === 1) for (const leech of stage.leeches) if (leech.hp > 0) add(leech, 74, 0.9);
    for (const rod of stage.rods) add(rod, rod.state === "armed" ? 110 : 60, rod.state === "armed" ? 1 : 0.6);
    for (const beam of stage.beams) if (beam.on) for (let r = 80; r < beam.length; r += 40) list.push({ x: CX + Math.cos(beam.angle) * r, y: CY + Math.sin(beam.angle) * r, r: 66, p: 0.9 });
    if (stage.boss.visible) list.push({ x: stage.boss.x, y: stage.boss.y - 14, r: 110, p: 1 });
  }
  return list;
}

export function drawCoreAmbience(context, width, height, time, stage, { reducedMotion = false } = {}) {
  const { phase, phaseTime, boss } = stage;
  if (phase === "dive") { drawDive(context, width, height, reducedMotion ? 0 : time, stage); return; }
  paintDarkness(context, width, height, lights(stage, time, reducedMotion), stage.act === 0 ? { maxDark: 0.46, tint: [24, 10, 52] } : { maxDark: 0.52, tint: [26, 6, 36] });
  // Quanto mais cheia a carga, mais vermelha a borda da tela.
  const danger = stage.surge ? 1 : clamp((stage.charge - 0.6) / 0.4);
  if (danger > 0) { const a = danger * (reducedMotion ? 0.2 : 0.18 + Math.sin(time * 8) * 0.07); for (let i = 0; i < 5; i += 1) { context.globalAlpha = a; px(context, "#ff2a3c", 0, i * 6, width, 6 * (i ? 0.6 : 1)); px(context, "#ff2a3c", 0, height - 6 - i * 6, width, 6 * (i ? 0.6 : 1)); px(context, "#ff2a3c", i * 6, 0, 6 * (i ? 0.6 : 1), height); px(context, "#ff2a3c", width - 6 - i * 6, 0, 6 * (i ? 0.6 : 1), height); } context.globalAlpha = 1; }
  if (phase === "arrive" && phaseTime < 0.4) { context.globalAlpha = 1 - phaseTime / 0.4; px(context, "#0a0618", 0, 0, width, height); context.globalAlpha = 1; }
  if (reducedMotion) return;
  if (stage.act === 0 && !stage.hatch) {
    // Chuva fina e inclinada, com um relâmpago fraco de vez em quando.
    for (let i = 0; i < 46; i += 1) { const y = (hash(i, 7) * 900 + time * (420 + hash(i, 8) * 160)) % (height + 40) - 20, x = (hash(i, 9) * 900 - y * 0.26 + 900) % width; px(context, "rgba(190,220,255,.34)", x, y, 1, 5); px(context, "rgba(190,220,255,.34)", x - 1, y + 5, 1, 5); }
    const flash = time % 7.3;
    if (flash < 0.16) { context.globalAlpha = 0.12; px(context, "#e8f0ff", 0, 0, width, height); context.globalAlpha = 1; }
  } else for (let i = 0; i < 20; i += 1) {
    // Fagulhas subindo do piso.
    const y = height - ((time * (16 + hash(i, 4) * 22) + hash(i, 7) * 700) % height), x = (hash(i, 5) * width + Math.sin(time + i) * 12 + width) % width;
    px(context, phase === "calm" || stage.act === 0 ? "rgba(124,246,255,.7)" : i % 2 ? "rgba(255,192,112,.7)" : "rgba(255,110,80,.6)", x, y, 2, 2);
  }
  if (phase === "calm" && phaseTime > 2.6) {
    // Ondas de luz azul lavando a sala.
    for (let i = 0; i < 3; i += 1) { const p = (phaseTime - 2.6 - i * 0.5) / 1.8; if (p > 0 && p < 1) for (let k = 0; k < 90; k += 1) { const a = (k / 90) * Math.PI * 2; disc(context, CX + Math.cos(a) * p * 330, CY + Math.sin(a) * p * 280, 4 * (1 - p) + 1, k % 2 ? "#7cf6ff" : "#ffffff"); } }
    const flash = clamp(1 - (phaseTime - 2.6) / 0.5);
    if (flash) { context.globalAlpha = flash * 0.6; px(context, "#e8ffff", 0, 0, width, height); context.globalAlpha = 1; }
  }
  // Tremores: surto, queda do chefe, golpe e explosão final.
  const since = phase === "awaken" ? (phaseTime < 1.4 ? 0.25 : phaseTime - 2.4) : phase === "arrive" ? phaseTime - 0.5 : phase === "calm" ? phaseTime - 1.6 : boss.active && ["hurt", "short"].includes(boss.state) ? boss.time : stage.surge ? 0.36 : -1;
  const force = since >= 0 && since < 0.5 ? (0.5 - since) * 11 : 0;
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

export function coreIconCanvas(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 56; canvas.height = 64;
  const context = canvas.getContext("2d");
  if (type === "suit") { const image = suitPiece.canvas(); context.imageSmoothingEnabled = false; if (image) context.drawImage(image, 4, 12, 48, 40); }
  else if (type === "boss") { context.save(); context.translate(28, 38); context.scale(0.56, 0.56); drawBoss(context, { x: 0, y: 12, state: "stalk", time: 0, target: null, warn: 0 }, 0.6); context.restore(); }
  else drawFoe(context, { id: 0, type, x: 28, y: type === "wisp" ? 48 : 46, alive: true, state: "walk", time: 0 }, 0.3);
  return canvas;
}
