// Arte procedural do Porto da Centelha (fase 1 da campanha).
// Cais de madeira, contêineres coloridos, caixas de carga e os três robôs do porto,
// tudo desenhado em blocos de pixel para combinar com o resto da arena.
import { CRATE, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { BACKPACK_PIXELS } from "./components/pixel-icons.js";
import { iconPiece } from "./fx.js";
import { barrel, emblem, floor, miniContainer, place, plankFloor, waterFrame, woodCrate } from "./props.js";
import { INK, R, castShadow, sculpt } from "./sculpt.js";

const T = TILE_SIZE;
const OUTLINE = INK;

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 41.3) * 43758.5453;
  return value - Math.floor(value);
}

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  return [canvas, context];
}

// Cores dos contêineres.
const CONTAINERS = [R.red, R.teal, R.gold, R.blue, R.leaf];
const DECK = plankFloor(R.darkwood, { board: 13, seed: 4, light: 0.6, wear: 0.12 });

// Marca de pouso amarela e desbotada nos cantos onde os lutadores começam.
function drawSpawnMarking(context, left, top, x, y, columns, rows) {
  const corners = [[1, 1], [columns - 2, 1], [1, rows - 2], [columns - 2, rows - 2]];
  if (!corners.some(([cx, cy]) => cx === x && cy === y)) return;
  const paint = "rgba(240,196,74,.55)";
  const l = left + 4, t = top + 4, s = 32, w = 3, arm = 9;
  px(context, paint, l, t, arm, w); px(context, paint, l, t, w, arm);
  px(context, paint, l + s - arm, t, arm, w); px(context, paint, l + s - w, t, w, arm);
  px(context, paint, l, t + s - w, arm, w); px(context, paint, l, t + s - arm, w, arm);
  px(context, paint, l + s - arm, t + s - w, arm, w); px(context, paint, l + s - w, t + s - arm, w, arm);
}

/** Meio-fio de pedra em volta da poça: tampo claro, face molhada e faixas amarelas. */
function drawQuayCurb(context, grid, columns, rows, left, top, x, y) {
  const water = (cx, cy) => cx >= 0 && cy >= 0 && cx < columns && cy < rows && grid[cy * columns + cx] === VOID;
  const curb = (key, w, h, make) => sculpt(`curb:${key}`, w, h, make);
  if (water(x, y + 1)) curb("s", T, 13, (s) => { s.slab(0, 0, T, 7, R.stone, { light: 0.74, r: 1 }); s.slab(0, 7, T, 6, R.stone, { light: 0.3, r: 1 }); s.rect(13, 1, 1, 6, R.stone[1]).rect(27, 1, 1, 6, R.stone[1]); s.rect(4, 2, 7, 3, R.gold[3]).rect(4, 2, 7, 1, R.gold[4]).rect(30, 2, 7, 3, R.gold[3]).rect(30, 2, 7, 1, R.gold[4]); }).draw(context, left, top + 32);
  if (water(x, y - 1)) curb("n", T, 7, (s) => { s.slab(0, 0, T, 7, R.stone, { light: 0.7, r: 1 }); s.rect(20, 1, 1, 5, R.stone[1]); }).draw(context, left, top - 1);
  const side = () => curb("v", 7, T, (s) => { s.slab(0, 0, 7, T, R.stone, { light: 0.7, r: 1 }); s.rect(1, 19, 5, 1, R.stone[1]); });
  if (water(x + 1, y)) side().draw(context, left + 34, top);
  if (water(x - 1, y)) side().draw(context, left - 1, top);
}

// ---------------------------------------------------------------- Contêineres

const pickRamp = (seed) => CONTAINERS[Math.floor(seed * CONTAINERS.length) % CONTAINERS.length];

/** Contêiner deitado: teto ondulado, frente com nervuras, portas com travas e cantoneiras de aço. */
const longContainer = (w, h, ramp) => sculpt(`container-h:${w}:${ramp[3]}`, w, h, (s) => {
  const roof = 15;
  s.block(1, 1, w - 2, h - 2, ramp, { top: roof, r: 3, light: 0.46, topLight: 0.62 });
  for (let x = 7; x < w - 6; x += 6) { s.rect(x, 4, 2, roof - 5, ramp[5]).rect(x + 2, 4, 1, roof - 5, ramp[2]); s.rect(x, roof + 5, 2, h - roof - 11, ramp[4]).rect(x + 2, roof + 5, 2, h - roof - 11, ramp[1]); }
  s.slab(1, roof - 1, w - 2, 5, ramp, { light: 0.72, r: 1 }).slab(1, h - 7, w - 2, 6, ramp, { light: 0.34, r: 2 });
  s.slab(w - 27, roof + 4, 22, h - roof - 10, ramp, { light: 0.52, r: 1, out: ramp[0] });
  for (const x of [w - 22, w - 12]) { s.rect(x, roof + 5, 2, h - roof - 12, R.steel[4]).rect(x + 1, roof + 5, 1, h - roof - 12, R.steel[1]); s.slab(x - 1, roof + 10, 5, 3, R.iron, { r: 1, out: null }); }
  if (w > 70) { s.slab(10, roof + 6, 20, 11, R.cream, { r: 2, light: 0.72 }); for (const y of [9, 12]) s.rect(13, roof + y, y === 9 ? 14 : 9, 1, ramp[1]); emblem(s, "bolt", 42, roof + 11, R.cream[4]); }
  for (const x of [0, w - 7]) for (const y of [0, roof - 2, h - 8]) { s.slab(x, y, 7, 8, R.steel, { r: 2, light: x ? 0.56 : 0.76 }); s.rect(x + 2, y + 3, 3, 2, INK); }
});
/** Contêiner em pé nas laterais: teto comprido e a porta curta na ponta. */
const tallContainer = (h, ramp) => sculpt(`container-v:${h}:${ramp[3]}`, T, h, (s) => {
  s.block(1, 1, T - 2, h - 2, ramp, { top: h - 16, r: 3, light: 0.4, topLight: 0.58 });
  for (let y = 8; y < h - 20; y += 6) { s.rect(6, y, T - 12, 2, ramp[4]).rect(6, y + 2, T - 12, 1, ramp[1]); }
  s.rect(5, 5, 1, h - 24, ramp[5]).rect(T - 6, 5, 1, h - 24, ramp[1]);
  s.slab(12, h / 2 - 16, 16, 16, ramp, { r: 3, light: 0.68, out: ramp[0] }); emblem(s, "bolt", 20, h / 2 - 8, R.cream[4]);
  for (const x of [13, 25]) s.rect(x, h - 13, 2, 8, R.steel[4]).rect(x + 1, h - 13, 1, 8, R.steel[1]);
  for (const x of [0, T - 7]) for (const y of [0, h - 18, h - 8]) { s.slab(x, y, 7, 8, R.steel, { r: 2, light: x ? 0.56 : 0.76 }); s.rect(x + 2, y + 3, 3, 2, INK); }
});
function drawContainerPillar(context, left, top, x, y) {
  place(context, miniContainer(pickRamp(hash(x * 3, y * 5)), pickRamp(hash(x * 7 + 1, y * 2 + 9)), ["bolt", "fish", "skull"][(x + y) % 3]), left, top);
}

// ---------------------------------------------------------------- Bordas

const lampBase = () => sculpt("harbor-lamp", T, T, (s) => {
  s.slab(0, 0, T, T, R.stone, { light: 0.42, r: 3 }); s.slab(4, 4, 32, 26, R.stone, { light: 0.52, r: 3, out: R.stone[1] });
  for (let i = 0; i < 6; i += 1) s.poly([[4 + i * 6, 38], [8 + i * 6, 32], [11 + i * 6, 32], [7 + i * 6, 38]], R.gold, 0.7, { out: null });
  s.drum(20, 14, 6, 17, R.steel); s.ball(20, 11, 9, 7, R.gold, { bias: 0.3 }); s.shape(13, 4, 27, 12, (x, y) => ((x - 20) / 7) ** 2 + ((y - 8) / 3.4) ** 2 <= 1, () => 0.9, R.gold, { out: R.copper[1] });
  s.rect(15, 6, 5, 1, "#ffffff").rect(14, 7, 3, 1, "#ffffff");
});
const quayEdge = (x) => sculpt(`quay-edge:${x}`, T, T, (s) => {
  // Beira do cais: pedra, faixa de perigo e a face molhada até o mar.
  s.put(waterFrame(T, 14, x % 4, { seed: 3 }), 0, 28);
  s.slab(0, 0, T, 24, R.stone, { light: 0.56, r: 0, out: null, edge: 0 });
  s.rect(0, 24, T, 1, R.stone[5]).rect(0, 25, T, 5, R.stone[1]).rect(0, 30, T, 1, INK);
  for (let i = -1; i < 5; i += 1) s.poly([[i * 10 + (x % 2) * 5, 6], [i * 10 + (x % 2) * 5 + 4, 0], [i * 10 + (x % 2) * 5 + 9, 0], [i * 10 + (x % 2) * 5 + 5, 6]], R.gold, 0.62, { out: null });
  s.rect(0, 6, T, 1, INK); s.line(12 + (x % 3) * 6, 12, 17 + (x % 3) * 6, 20, R.stone[1]).line(39, 7, 39, 24, R.stone[1]);
  if (x % 3 === 1) { s.ball(22, 21, 10, 3, R.iron, { bias: -0.4, shine: false, out: null }); s.drum(20, 8, 6, 13, R.iron, { ry: 2 }); s.ball(20, 9, 9, 4.6, R.steel); }
  else if (x % 3 === 2) { s.limb(20, 12, 1.2, 20, 23, 1.2, R.sand); s.ball(20, 28, 9, 8, R.iron); s.ball(20, 28, 4, 3.4, R.water, { bias: -0.2, shine: false }); }
});

function drawBorder(context, grid, columns, rows) {
  // Cantos com postes de luz.
  for (const [x, y] of [[0, 0], [columns - 1, 0], [0, rows - 1], [columns - 1, rows - 1]]) lampBase().draw(context, x * T, y * T);
  // Linha de cima: fileira de contêineres de comprimentos variados.
  for (let x = 1, index = 0; x < columns - 1; index += 1) {
    const remaining = columns - 1 - x, length = remaining <= 3 ? remaining : (index % 3 === 1 ? 3 : 2);
    longContainer(length * T, T, CONTAINERS[(index * 2 + 1) % CONTAINERS.length]).draw(context, x * T, 0);
    x += length;
  }
  // Laterais: contêineres em pé.
  for (const column of [0, columns - 1]) for (let y = 1, index = column ? 2 : 0; y < rows - 1; index += 1) {
    const remaining = rows - 1 - y, length = remaining <= 3 ? remaining : (index % 2 ? 3 : 2);
    tallContainer(length * T, CONTAINERS[(index * 3 + 2) % CONTAINERS.length]).draw(context, column * T, y * T);
    y += length;
  }
  // Linha de baixo: beira do cais.
  for (let bx = 1; bx < columns - 1; bx += 1) quayEdge(bx).draw(context, bx * T, (rows - 1) * T);
}

// ---------------------------------------------------------------- Caixas

function drawCargo(context, left, top, x, y) {
  const variant = Math.floor(hash(x * 13 + 5, y * 11 + 3) * 6);
  if (variant === 5) place(context, barrel("harbor", R.wood, { mark: "bolt" }), left, top);
  else if (variant === 4) place(context, barrel("harbor-blue", R.blue, { hoop: R.gold }), left, top);
  else place(context, woodCrate(variant, R.wood, variant === 2 ? "bolt" : null), left, top);
}

// ---------------------------------------------------------------- Camada estática

export function drawHarborStatic(context, grid, columns, rows) {
  const border = (x, y) => x === 0 || y === 0 || x === columns - 1 || y === rows - 1;
  // 1) Tábuas por todo o pátio interno.
  floor(context, columns * T, rows * T, DECK, "harbor");
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < columns - 1; x += 1) {
      if (grid[y * columns + x] === VOID) continue;
      drawSpawnMarking(context, x * T, y * T, x, y, columns, rows);
      drawQuayCurb(context, grid, columns, rows, x * T, y * T, x, y);
    }
  }
  // 2) Sombras projetadas para baixo e para a direita.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const tile = grid[y * columns + x];
      if (tile !== WALL && tile !== CRATE) continue;
      const strong = tile === WALL;
      const below = y + 1 < rows ? grid[(y + 1) * columns + x] : WALL;
      const right = x + 1 < columns ? grid[y * columns + x + 1] : WALL;
      if (below !== WALL && below !== VOID) px(context, `rgba(8,6,10,${strong ? 0.34 : 0.22})`, x * T + 4, (y + 1) * T, T - 2, strong ? 7 : 4);
      if (right !== WALL && right !== VOID && !border(x, y)) px(context, "rgba(8,6,10,.2)", (x + 1) * T, y * T + 7, 4, T - 4);
    }
  }
  // 3) Pilares, caixas e bordas.
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < columns - 1; x += 1) {
      const tile = grid[y * columns + x];
      if (tile === WALL) drawContainerPillar(context, x * T, y * T, x, y);
      else if (tile === CRATE) drawCargo(context, x * T, y * T, x, y);
    }
  }
  drawBorder(context, grid, columns, rows);
}

// ---------------------------------------------------------------- Água viva

export function drawHarborWaterDetails(context, grid, columns, rows, time) {
  const isWater = (x, y) => x >= 0 && y >= 0 && x < columns && y < rows && grid[y * columns + x] === VOID;
  let sumX = 0, sumY = 0, count = 0;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      if (!isWater(x, y)) continue;
      sumX += x; sumY += y; count += 1;
      const left = x * T, top = y * T;
      // Sombra do cais sobre a água.
      if (!isWater(x, y - 1)) {
        px(context, "rgba(2,20,40,.5)", left, top, T, 4);
        px(context, "rgba(2,20,40,.25)", left, top + 4, T, 4);
      }
      if (!isWater(x - 1, y)) px(context, "rgba(2,20,40,.3)", left, top, 4, T);
      // Espuma batendo nas bordas.
      const foam = (edge, horizontal) => {
        for (let k = 0; k < 4; k += 1) {
          const along = (time * 9 + k * 11 + x * 7 + y * 5) % T;
          const wobble = Math.round(Math.sin(time * 3 + k + x) * 1.5);
          const alpha = 0.45 + Math.sin(time * 2 + k * 2) * 0.25;
          context.fillStyle = `rgba(225,248,255,${alpha.toFixed(2)})`;
          if (horizontal) context.fillRect(Math.round(left + along), Math.round(edge + wobble), 4, 1);
          else context.fillRect(Math.round(edge + wobble), Math.round(top + along), 1, 4);
        }
      };
      if (!isWater(x, y - 1)) foam(top + 9, true);
      if (!isWater(x, y + 1)) foam(top + T - 3, true);
      if (!isWater(x - 1, y)) foam(left + 6, false);
      if (!isWater(x + 1, y)) foam(left + T - 3, false);
    }
  }
  if (!count) return;
  // Boia no meio da poça, balançando com a maré.
  const cx = (sumX / count + 0.5) * T;
  const cy = (sumY / count + 0.5) * T + Math.sin(time * 1.8) * 2;
  const tilt = Math.round(Math.sin(time * 1.3) * 1.5);
  context.fillStyle = "rgba(2,20,40,.35)";
  context.beginPath(); context.ellipse(cx + 2, cy + 9, 11, 4, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = "rgba(200,240,255,.5)";
  context.beginPath(); context.ellipse(cx, cy + 6, 12 + Math.sin(time * 2) * 2, 3, 0, 0, Math.PI * 2); context.fill();
  sculpt("harbor-buoy", 30, 36, (s) => {
    s.ball(15, 26, 11, 8, R.red); s.shape(4, 24, 26, 30, (x, y) => ((x - 15) / 11) ** 2 + ((y - 26) / 8) ** 2 <= 1, (x) => 0.95 - (x - 4) / 40, R.white, { out: null });
    s.poly([[10, 20], [20, 20], [17, 9], [13, 9]], R.steel, (x) => 0.85 - (x - 10) / 22); s.ball(15, 7, 3.6, 3.6, R.gold);
  }).draw(context, cx - 15 + tilt, cy - 24);
  const blink = Math.sin(time * 4) > 0.2;
  if (blink) {
    context.save();
    context.globalCompositeOperation = "lighter";
    context.drawImage(warmGlow(), cx - 24 + tilt, cy - 39, 48, 48);
    context.restore();
  }
}

// ---------------------------------------------------------------- Ambiente

let warmGlowCanvas = null;
function warmGlow() {
  if (warmGlowCanvas) return warmGlowCanvas;
  const [canvas, context] = makeCanvas(64, 64);
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,220,140,.55)");
  gradient.addColorStop(0.35, "rgba(255,190,100,.2)");
  gradient.addColorStop(1, "rgba(255,170,80,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  warmGlowCanvas = canvas;
  return canvas;
}

const vignettes = new Map();
function harborVignette(width, height) {
  const key = `${width}x${height}`;
  if (vignettes.has(key)) return vignettes.get(key);
  const [canvas, context] = makeCanvas(width, height);
  const gradient = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.4, width / 2, height / 2, Math.max(width, height) * 0.75);
  gradient.addColorStop(0, "rgba(4,14,28,0)");
  gradient.addColorStop(1, "rgba(4,14,28,.5)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  // Luz quente do pôr do sol vinda de cima.
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "rgba(255,150,90,.10)");
  sky.addColorStop(0.5, "rgba(255,150,90,0)");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  vignettes.set(key, canvas);
  return canvas;
}

const GULLS = [
  { speed: 46, phase: 0, y: 0.3, amp: 14, flap: 7 },
  { speed: 38, phase: 260, y: 0.62, amp: 10, flap: 6 },
];

function drawGull(context, x, y, wingsUp) {
  px(context, "#20262b", x - 1, y, 3, 2);
  px(context, "#f4f6f2", x, y, 2, 2);
  if (wingsUp) {
    px(context, "#f4f6f2", x - 4, y - 2, 4, 1); px(context, "#f4f6f2", x - 6, y - 3, 2, 1);
    px(context, "#f4f6f2", x + 2, y - 2, 4, 1); px(context, "#f4f6f2", x + 6, y - 3, 2, 1);
    px(context, "#2a3036", x - 7, y - 4, 2, 1); px(context, "#2a3036", x + 7, y - 4, 2, 1);
  } else {
    px(context, "#f4f6f2", x - 5, y + 1, 5, 1); px(context, "#f4f6f2", x + 2, y + 1, 5, 1);
    px(context, "#2a3036", x - 7, y + 2, 2, 1); px(context, "#2a3036", x + 7, y + 2, 2, 1);
  }
  px(context, "#f2a33a", x + 2, y + 1, 1, 1);
}

export function drawHarborAmbience(context, width, height, time, { reducedMotion = false } = {}) {
  const t = reducedMotion ? 0 : time;
  context.save();
  // Postes de luz nos cantos, com leve cintilar.
  context.globalCompositeOperation = "lighter";
  const glow = warmGlow();
  for (const [lx, ly] of [[20, 10], [width - 20, 10], [20, height - 30], [width - 20, height - 30]]) {
    const flicker = 0.75 + Math.sin(t * 7 + lx) * 0.06 + (Math.sin(t * 23 + ly) > 0.96 ? -0.25 : 0);
    context.globalAlpha = flicker;
    context.drawImage(glow, lx - 70, ly - 50, 140, 120);
  }
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  // Gaivotas cruzando o porto, com a sombra no chão.
  if (!reducedMotion) {
    for (const gull of GULLS) {
      const travel = (t * gull.speed + gull.phase) % (width + 240) - 120;
      const gy = gull.y * height + Math.sin(t * 0.9 + gull.phase) * gull.amp;
      const wingsUp = Math.floor(t * gull.flap + gull.phase) % 2 === 0;
      px(context, "rgba(4,10,16,.28)", travel + 16, gy + 34, 10, 2);
      drawGull(context, travel, gy, wingsUp);
    }
  }
  context.drawImage(harborVignette(width, height), 0, 0);
  context.restore();
}

// ---------------------------------------------------------------- Robôs

const poseOf = (motion) => (motion.moving ? Math.floor(motion.frame / 1.5) % 4 : 0);
/** Quadro esculpido de um robô, com os pés no centro da base (48×64). */
const robotPiece = (kind, dir, pose, make) => sculpt(`harbor-bot:${kind}:${dir}:${pose}`, 56, 66, (s) => {
  const lift = [[0, 0], [2.4, 0], [0, 0], [0, 2.4]][pose], bob = pose % 2 ? -1 : 0;
  make(s, { cx: 28, foot: 63, lift, bob, fx: dir === "side" ? 1 : 0, back: dir === "up" });
});
const viewOf = (motion) => { const dir = motion.direction || "down"; return { view: dir === "left" || dir === "right" ? "side" : dir, flip: dir === "left", fx: dir === "left" ? -1 : dir === "right" ? 1 : 0, fy: dir === "up" ? -1 : dir === "down" ? 1 : 0 }; };
function drawBot(context, kind, x, y, motion, width, make) {
  const { view, flip } = viewOf(motion);
  castShadow(context, x, y + 15, width, 4, 0.4);
  robotPiece(kind, view, poseOf(motion), make).draw(context, x - 28, y - 49, { flip });
}

// VIGIA-01: sentinela branca com um grande olho-holofote que varre o cais.
function drawWatchBot(context, x, y, motion, time) {
  const { fx, fy } = viewOf(motion);
  // Cone do holofote no chão, varrendo para os lados.
  const angle = Math.atan2(fy || (fx ? 0 : 1), fx) + Math.sin(time * 1.7) * 0.35, ox = x + fx * 3, oy = y - 22;
  context.save();
  context.globalCompositeOperation = "lighter";
  const beam = context.createRadialGradient(ox, oy, 3, ox, oy, 74);
  beam.addColorStop(0, "rgba(140,250,255,.34)");
  beam.addColorStop(1, "rgba(140,250,255,0)");
  context.fillStyle = beam;
  context.beginPath(); context.moveTo(ox, oy); context.arc(ox, oy, 74, angle - 0.3, angle + 0.3); context.closePath(); context.fill();
  context.restore();
  drawBot(context, "watch", x, y, motion, 13, (s, { cx, foot, lift, bob, fx: side, back }) => {
    for (const [i, dx] of [[0, -5], [1, 5]]) { s.limb(cx + dx, foot - 12, 2.6, cx + dx, foot - 5 - lift[i], 2.4, R.steel); s.ball(cx + dx + side * 2, foot - 2.4 - lift[i], 4.8, 3, R.teal); }
    s.limb(cx + 10, foot - 23 + bob, 3, cx + 12 - side * 4, foot - 13 - lift[0], 3, R.white, { bias: -0.12 });
    s.ball(cx, foot - 17 + bob, 10, 9.6, R.white, { power: 2.5 });
    s.shape(cx - 9, foot - 14 + bob, cx + 9, foot - 10 + bob, (a, b) => ((a - cx) / 10) ** 2 + ((b - foot + 17 - bob) / 9.6) ** 2 <= 1, (a) => 0.85 - (a - cx + 9) / 26, R.teal, { out: null });
    if (!back) { s.ball(cx + side * 3, foot - 19 + bob, 3.4, 3.4, R.cyan); }
    s.limb(cx - 10, foot - 23 + bob, 3, cx - 12 + side * 6, foot - 13 - lift[1], 3, R.white);
    s.limb(cx + 5, foot - 44 + bob, 1, cx + 7, foot - 53 + bob, 1, R.steel); s.ball(cx + 7, foot - 54 + bob, 2.6, 2.6, R.red);
    s.ball(cx, foot - 35 + bob, 13, 12, R.white);
    s.shape(cx - 13, foot - 31 + bob, cx + 13, foot - 27 + bob, (a, b) => ((a - cx) / 13) ** 2 + ((b - foot + 35 - bob) / 12) ** 2 <= 1, (a) => 0.85 - (a - cx + 13) / 36, R.teal, { out: null });
    if (back) for (let i = 0; i < 3; i += 1) s.rect(cx - 6, foot - 41 + bob + i * 3, 12, 1, R.white[1]);
    else { const ex = cx + side * 5; s.ball(ex, foot - 36 + bob, 7.4, 7.2, R.iron, { shine: false }); s.ball(ex, foot - 36 + bob, 5, 5, R.cyan); s.ball(ex + side, foot - 35 + bob, 1.8, 2, R.iron, { out: null, shine: false }); }
  });
  if (Math.sin(time * 6) > 0) { const bx = x + (fx < 0 ? -7 : 7); px(context, "#ffb0a8", bx - 1, y - 41, 2, 2); }
}

// CARGUEIRO-02: robô largo de esteiras, com uma caixa nas costas e fumaça no escape.
function drawCargoBot(context, x, y, motion, time) {
  const { fx } = viewOf(motion), pipeX = x + (fx < 0 ? 12 : -12);
  drawBot(context, "cargo", x, y, motion, 17, (s, { cx, foot, bob, fx: side, back }) => {
    s.limb(cx - 12, foot - 26 + bob, 2, cx - 12, foot - 36 + bob, 2, R.steel); s.ball(cx - 12, foot - 37 + bob, 3, 1.6, R.iron, { shine: false });
    s.slab(cx - 16, foot - 12, 32, 12, R.iron, { r: 5, light: 0.42 });
    for (let i = 0; i < 6; i += 1) s.rect(cx - 13 + i * 5, foot - 12, 2, 2, R.steel[3]).rect(cx - 11 + i * 5, foot - 2, 2, 2, R.steel[1]);
    for (const dx of [-9, 0, 9]) s.ball(cx + dx, foot - 6, 3.8, 3.8, R.steel);
    if (!back) s.block(cx - 8 - side * 6, foot - 41 + bob, 16, 15, R.wood, { top: 5, r: 2 });
    s.block(cx - 14, foot - 30 + bob, 28, 20, R.gold, { top: 6, r: 4 });
    for (let i = 0; i < 5; i += 1) s.poly([[cx - 13 + i * 6, foot - 11 + bob], [cx - 10 + i * 6, foot - 15 + bob], [cx - 7 + i * 6, foot - 15 + bob], [cx - 10 + i * 6, foot - 11 + bob]], R.iron, 0.2, { out: null });
    if (back) { s.block(cx - 9, foot - 40 + bob, 18, 20, R.wood, { top: 6, r: 2 }); s.rect(cx - 1, foot - 40 + bob, 3, 20, R.cream[3]); return; }
    s.slab(cx - 10 + side * 3, foot - 25 + bob, 20, 9, R.iron, { r: 3, light: 0.24 });
    for (const dx of [-5, 4]) { s.slab(cx + dx - 1 + side * 3, foot - 23 + bob, 4, 5, R.gold, { r: 1, light: 0.8, out: null }); s.px(cx + dx + side * 3, foot - 22 + bob, "#fff"); }
    s.ball(cx + 11, foot - 32 + bob, 2.6, 2.6, R.copper);
    if (!side) for (const dx of [-7, 5]) s.slab(cx + dx, foot - 9, 3, 8, R.steel, { r: 1, light: 0.7 });
  });
  // Fumaça saindo do escapamento.
  for (let i = 0; i < 3; i += 1) {
    const phase = (time * (motion.moving ? 1.6 : 0.8) + i / 3) % 1, size = 2 + Math.round(phase * 3);
    sculpt(`puff:${size}`, 14, 14, (s) => s.ball(7, 7, size, size, R.white, { shine: false, out: R.white[0] })).draw(context, pipeX + phase * 5 * (fx || 1) - 7, y - 26 - phase * 18);
  }
}

// GUINDASTE-03: robô alto e vermelho, com um braço de guindaste e o gancho balançando.
function drawCraneBot(context, x, y, motion, time) {
  const { fx } = viewOf(motion), side = fx < 0 ? -1 : 1;
  drawBot(context, "crane", x, y, motion, 14, (s, { cx, foot, lift, bob, fx: turn, back }) => {
    s.limb(cx + 11, foot - 14 + bob, 2.4, cx + 11, foot - 52 + bob, 2, R.gold);
    for (let i = 0; i < 6; i += 1) s.line(cx + 9, foot - 18 - i * 6 + bob, cx + 13, foot - 21 - i * 6 + bob, R.iron[1]);
    s.limb(cx + 14, foot - 53 + bob, 2.4, cx - 10, foot - 53 + bob, 1.8, R.gold); for (let i = 0; i < 5; i += 1) s.px(cx - 6 + i * 4, foot - 53 + bob, R.gold[1]);
    s.slab(cx + 11, foot - 57 + bob, 7, 8, R.iron, { r: 2 });
    for (const [i, dx] of [[0, -5], [1, 5]]) { s.limb(cx + dx, foot - 13, 2.8, cx + dx, foot - 5 - lift[i], 2.2, R.steel); s.ball(cx + dx + turn * 2, foot - 2.4 - lift[i], 5, 3, R.gold); }
    s.limb(cx + 11, foot - 25 + bob, 3, cx + 12, foot - 14 - lift[0], 3, R.red, { bias: -0.1 });
    s.slab(cx - 11, foot - 29 + bob, 22, 18, R.red, { r: 5, light: 0.62, fall: 0.3 });
    for (let i = 0; i < 4; i += 1) s.poly([[cx - 10 + i * 6, foot - 15 + bob], [cx - 7 + i * 6, foot - 19 + bob], [cx - 4 + i * 6, foot - 19 + bob], [cx - 7 + i * 6, foot - 15 + bob]], R.gold, 0.7, { out: null });
    for (const dx of [-8, 7]) s.px(cx + dx, foot - 25 + bob, R.red[5]);
    s.limb(cx - 11, foot - 25 + bob, 3, cx - 12, foot - 14 - lift[1], 3, R.red);
    s.ball(cx + turn * 2, foot - 36 + bob, 10, 8, R.red, { power: 3 });
    if (back) { for (let i = 0; i < 2; i += 1) s.rect(cx - 6, foot - 38 + i * 4 + bob, 12, 1, R.red[1]); return; }
    s.slab(cx - 8 + turn * 4, foot - 39 + bob, 16, 7, R.iron, { r: 3, light: 0.24 }); s.rect(cx - 5 + turn * 4, foot - 37 + bob, 4, 3, R.moss[5]).rect(cx + 2 + turn * 4, foot - 37 + bob, 4, 3, R.moss[5]);
  });
  // Cabo e gancho balançando.
  const jib = x - side * 10, angle = Math.sin(time * 2.4) * 0.35 + (motion.moving ? -fx * 0.3 : 0), hookX = jib + Math.sin(angle) * 12, hookY = y - 37 + Math.cos(angle) * 12;
  for (let i = 0; i < 12; i += 1) px(context, OUTLINE, jib + ((hookX - jib) * i) / 12, y - 37 + ((hookY - y + 37) * i) / 12, 1, 1);
  sculpt("crane-hook", 12, 14, (s) => { s.ball(6, 3, 2.6, 2.4, R.gold); s.limb(6, 5, 1, 6, 8, 1, R.steel); s.limb(6, 8, 1, 4, 11, 1, R.steel); s.limb(4, 11, 1, 2, 9, 0.8, R.steel); }).draw(context, hookX - 6, hookY - 2);
}

const ROBOT_DRAWERS = [drawWatchBot, drawCargoBot, drawCraneBot];

export function drawHarborRobot(context, x, y, slot, motion, time) {
  ROBOT_DRAWERS[(slot - 1 + 3) % 3](context, x, y, motion, time);
}

// Sucata do robô derrotado: peças espalhadas, faíscas e uma fumacinha.
export function drawHarborRobotWreck(context, player, time) {
  const kind = (player.slot - 1 + 3) % 3, light = ["#7ff6ff", "#ffe16a", "#9eff9b"][kind];
  const x = Math.round(player.x), y = Math.round(player.y) + 5;
  castShadow(context, x, y + 6, 18, 5, 0.42);
  sculpt(`harbor-wreck:${kind}`, 48, 34, (s) => {
    const [shell, trim] = [[R.white, R.teal], [R.gold, R.iron], [R.red, R.gold]][kind];
    s.limb(9, 27, 2.4, 3, 30, 2, R.steel); s.poly([[8, 14], [24, 8], [30, 22], [12, 29]], shell, (a, b) => 0.8 - (a - 8) / 40 - (b - 8) / 60); s.line(11, 21, 28, 15, trim[2]).line(11, 22, 28, 16, trim[3]);
    s.path([[15, 13], [18, 17], [16, 20], [20, 24]], INK); s.ball(36, 22, 9, 8, shell); s.slab(31, 20, 10, 5, R.iron, { r: 2, light: 0.2 }); s.line(32, 21, 35, 23, trim[4]).line(35, 21, 32, 23, trim[4]);
    s.ball(20, 31, 2, 1.8, R.steel); s.ball(44, 31, 2, 1.8, R.steel);
  }).draw(context, x - 24, y - 24);
  if (Math.sin(time * 9 + player.slot * 3) > 0.6) {
    px(context, light, x - 2, y - 9, 2, 2);
    px(context, "#ffffff", x - 1, y - 11, 1, 1);
    px(context, light, x + 1, y - 7, 2, 1);
  }
  for (let i = 0; i < 2; i += 1) {
    const phase = (time * 0.6 + i / 2 + player.slot * 0.17) % 1;
    const size = 3 + Math.round(phase * 5);
    context.fillStyle = `rgba(80,86,92,${(0.45 * (1 - phase)).toFixed(2)})`;
    context.fillRect(Math.round(x - 2 + Math.sin(phase * 6 + i) * 3 - size / 2), Math.round(y - 8 - phase * 22), size, size);
  }
}

// ---------------------------------------------------------------- Mochila saindo da água

/** Mochila do capitão em alta definição (32×34). */
export function backpackSprite() { return iconPiece("backpack", BACKPACK_PIXELS).canvas(); }

function poolCenter(grid, columns, rows) {
  let sumX = 0, sumY = 0, count = 0;
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) {
    if (grid[y * columns + x] === VOID) { sumX += x; sumY += y; count += 1; }
  }
  return count ? { x: (sumX / count + 0.5) * T, y: (sumY / count + 0.5) * T } : { x: columns * T / 2, y: rows * T / 2 };
}

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeOutBack = (p) => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);

/** Duração total da subida; depois disso a mochila só flutua. */
export const BACKPACK_REVEAL_SECONDS = 3.6;

/**
 * Cutscene desenhada por cima da arena depois da vitória: a poça borbulha,
 * espirra água e a mochila do capitão sobe e fica flutuando com brilho.
 */
export function drawBackpackReveal(context, grid, columns, rows, t) {
  const width = columns * T, height = rows * T;
  const { x: cx, y: cy } = poolCenter(grid, columns, rows);
  const waterline = cy + 18;
  context.save();

  // Escurece a arena para focar a poça.
  px(context, `rgba(2,8,18,${(clamp01(t / 0.8) * 0.5).toFixed(3)})`, 0, 0, width, height);
  context.globalCompositeOperation = "lighter";
  const focus = clamp01((t - 0.4) / 1.2);
  const spot = context.createRadialGradient(cx, cy, 6, cx, cy, 110);
  spot.addColorStop(0, `rgba(90,200,255,${(0.35 * focus).toFixed(3)})`);
  spot.addColorStop(1, "rgba(90,200,255,0)");
  context.fillStyle = spot;
  context.fillRect(cx - 110, cy - 110, 220, 220);
  context.globalCompositeOperation = "source-over";

  // Bolhas subindo pela água.
  if (t > 0.5 && t < 2.4) {
    for (let i = 0; i < 16; i += 1) {
      const phase = (t * 1.3 + hash(i, 1)) % 1;
      const bx = cx + (hash(i, 2) - 0.5) * 84 + Math.sin(t * 6 + i) * 2;
      const by = cy + 52 - phase * 64;
      const size = 2 + Math.floor(hash(i, 3) * 3);
      px(context, OUTLINE, bx - 1, by - 1, size + 2, size + 2);
      px(context, phase > 0.7 ? "#ffffff" : "#bdf4ff", bx, by, size, size);
    }
  }
  // Ondas concêntricas.
  context.lineWidth = 2;
  for (let k = 0; k < 4; k += 1) {
    const rt = t - 0.9 - k * 0.4;
    if (rt <= 0 || rt > 1.3) continue;
    context.strokeStyle = `rgba(220,250,255,${(1 - rt / 1.3).toFixed(3)})`;
    context.beginPath(); context.ellipse(cx, waterline - 4, 8 + rt * 46, (8 + rt * 46) * 0.42, 0, 0, Math.PI * 2); context.stroke();
  }

  // Raios dourados atrás da mochila.
  const rise = clamp01((t - 2) / 1.4);
  let by = cy + 70 + (cy - 52 - (cy + 70)) * easeOutBack(rise);
  if (t > BACKPACK_REVEAL_SECONDS) by += Math.sin((t - BACKPACK_REVEAL_SECONDS) * 2.4) * 3;
  const scale = 1.5;
  const sprite = backpackSprite();
  const sw = sprite.width * scale, sh = sprite.height * scale;
  const glowAlpha = clamp01((t - 3) / 0.8);
  if (glowAlpha > 0) {
    context.save();
    context.globalCompositeOperation = "lighter";
    context.translate(cx, by + sh / 2);
    context.rotate(t * 0.5);
    for (let ray = 0; ray < 10; ray += 1) {
      context.rotate(Math.PI / 5);
      context.fillStyle = `rgba(255,226,130,${(0.16 * glowAlpha).toFixed(3)})`;
      context.beginPath(); context.moveTo(0, 0); context.lineTo(-9, -96); context.lineTo(9, -96); context.closePath(); context.fill();
    }
    const halo = context.createRadialGradient(0, 0, 4, 0, 0, 52);
    halo.addColorStop(0, `rgba(255,240,170,${(0.55 * glowAlpha).toFixed(3)})`);
    halo.addColorStop(1, "rgba(255,240,170,0)");
    context.fillStyle = halo;
    context.fillRect(-52, -52, 104, 104);
    context.restore();
    // Reflexo na água abaixo.
    context.fillStyle = `rgba(160,240,255,${(0.35 * glowAlpha).toFixed(3)})`;
    context.beginPath(); context.ellipse(cx, waterline + 2, 24 + Math.sin(t * 3) * 3, 5, 0, 0, Math.PI * 2); context.fill();
  }

  // A mochila, recortada na linha d'água enquanto ainda está submersa.
  if (t > 1.9) {
    context.save();
    if (by + sh > waterline) { context.beginPath(); context.rect(0, 0, width, waterline); context.clip(); }
    context.imageSmoothingEnabled = false;
    context.drawImage(sprite, Math.round(cx - sw / 2), Math.round(by), sw, sh);
    context.restore();
  }

  // Coluna d'água e gotas do espirro.
  const splashT = t - 2.05;
  if (splashT > 0 && splashT < 0.6) {
    const h = Math.sin(splashT / 0.6 * Math.PI) * 46;
    px(context, "rgba(190,240,255,.75)", cx - 22, waterline - h, 6, h);
    px(context, "rgba(190,240,255,.75)", cx + 16, waterline - h * 0.8, 6, h * 0.8);
    px(context, "rgba(255,255,255,.85)", cx - 21, waterline - h, 2, h * 0.6);
  }
  if (splashT > 0 && splashT < 1.4) {
    for (let i = 0; i < 22; i += 1) {
      const angle = -Math.PI * (0.1 + hash(i, 7) * 0.8);
      const speed = 70 + hash(i, 8) * 90;
      const dx = Math.cos(angle) * speed * splashT;
      const dy = Math.sin(angle) * speed * splashT + 0.5 * 260 * splashT * splashT;
      if (dy > 6) continue;
      const size = 2 + Math.floor(hash(i, 9) * 2);
      px(context, i % 3 ? "#bdf4ff" : "#ffffff", cx + dx, waterline + dy, size, size);
    }
  }
  // Gotas pingando da mochila já no ar.
  if (t > 3 && t < 6.5) {
    for (let i = 0; i < 4; i += 1) {
      const phase = ((t - 3) * 1.1 + i / 4) % 1;
      const dx = cx - 16 + i * 10;
      px(context, "#9eeeff", dx, by + sh - 2 + phase * (waterline - by - sh + 2), 2, 3);
    }
  }
  // Estrelinhas piscando em volta.
  if (t > 3.3) {
    for (let i = 0; i < 5; i += 1) {
      const angle = t * 0.9 + i * (Math.PI * 2 / 5);
      const sx = cx + Math.cos(angle) * 38, sy = by + sh / 2 + Math.sin(angle) * 30;
      if (Math.sin(t * 5 + i * 2) < -0.2) continue;
      px(context, "#fff7c0", sx - 1, sy - 3, 2, 6);
      px(context, "#fff7c0", sx - 3, sy - 1, 6, 2);
      px(context, "#ffffff", sx - 1, sy - 1, 2, 2);
    }
  }
  context.restore();
}
