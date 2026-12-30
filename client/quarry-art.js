// Fase 3 (Pedreira Elétrica): arte da arena, golens, pedrinhas e itens da recompensa.
// Tudo em pixel art procedural, na mesma paleta azul-arroxeada da pedreira da ilha.
import { CRATE, TILE_SIZE, WALL } from "../shared/constants.js";
import { iconPiece } from "./fx.js";
import { questMark } from "./people.js";
import { boulder, crystalShard, floor, piece, place } from "./props.js";
import { INK, R, castShadow, clamp, fbm, noise, hash as rand, sculpt, solid } from "./sculpt.js";
import { PIXEL_ICONS } from "./components/pixel-icons.js";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 41.3) * 43758.5453;
  return value - Math.floor(value);
}

const CLIFF = ["#0d0c26", "#1a1a40", "#2a2c5a", "#3e4678", "#5e6a9e", "#92a2ce"];
const ROCK = ["#151338", "#262754", "#3a4078", "#5a669e", "#8c9cca", "#d4e0f8"];
const PALE = ["#2c2048", "#4a3a6c", "#6e5c92", "#9886b4", "#c4b4d6", "#f2e8f4"];

// --- Chão, pilares, borda e pedras quebráveis ---

/** Chão da pedreira: lajes rachadas de tamanhos diferentes, com veios elétricos e cascalho. */
const GROUND = (x, y) => {
  // Placas irregulares (as duas sementes mais próximas dão a placa e a junta).
  let a = 1e9, b = 1e9, cell = 0;
  const gx = Math.floor(x / 34), gy = Math.floor(y / 28);
  for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) {
    const cx = (gx + i + 0.15 + rand(gx + i, gy + j, 3) * 0.7) * 34, cy = (gy + j + 0.15 + rand(gx + i, gy + j, 4) * 0.7) * 28, d = Math.hypot(x - cx, (y - cy) * 1.2);
    if (d < a) { b = a; a = d; cell = rand(gx + i, gy + j, 5); } else if (d < b) b = d;
  }
  const gap = b - a + (noise(x / 4, y / 4, 8) - 0.5) * 2.4;
  if (gap < 1.7) { const vein = fbm(x / 60, y / 48, 21); return vein > 0.62 ? (gap < 0.7 ? "#8ef8ff" : "#1c8cc4") : ROCK[0]; }
  let l = 0.27 + (cell - 0.5) * 0.17 + (fbm(x / 30, y / 22, 6) - 0.5) * 0.16 + (noise(x / 2.6, y / 2, 7) - 0.5) * 0.08;
  if (gap < 3.6) l += 0.13;
  const px0 = Math.floor(x / 19), py0 = Math.floor(y / 17), id = rand(px0, py0, 11), u = x - px0 * 19 - 8, v = y - py0 * 17 - 7;
  if (id > 0.82 && Math.abs(u) + Math.abs(v) * 1.5 < 4) return ROCK[v < 0 ? 4 : v === 0 ? 3 : 0];
  return ROCK[Math.floor(clamp(l, 0, 0.999) * 6)];
};

/** Pilar indestrutível: rocha facetada com um buquê de cristais elétricos no topo. */
const pillar = (variant) => boulder(`quarry:${variant}`, ROCK, { seed: 21 + variant * 3, crystal: variant === 1 ? R.gold : R.cyan });
/** Rocha quebrável: mais clara e baixa que os pilares, com a rachadura acesa. */
const rubble = (variant) => piece(`quarry-rubble:${variant}`, (s) => {
  s.rock(24, 50, 18, 17, PALE, { seed: 41 + variant * 7, facets: 7, rough: 0.12 });
  s.rock(10, 63, 6, 5, PALE, { seed: 3 + variant, facets: 4 }).rock(38, 64, 5, 4, PALE, { seed: 9 + variant, facets: 4 });
  const glow = variant === 0 ? R.gold : variant === 1 ? R.cyan : R.pink, crack = [[20, 36], [24, 42], [21, 47], [27, 53], [25, 60]];
  s.path(crack.map(([x, y]) => [x + 1, y]), INK).path(crack, glow[3]).path([[21, 47], [15, 51]], glow[3]).path([[27, 53], [33, 50]], glow[4]); s.px(24, 42, glow[5]).px(27, 53, glow[5]);
  if (variant === 2) crystalShard(s, 33, 47, 12, 3, R.pink, 3);
});

/** Borda da arena: paredão do penhasco, com lascas, veios e cristais. */
const cliff = (width, height) => sculpt(`quarry-cliff:${width}x${height}`, width, height, (s) => {
  s.rect(0, 0, width, height, CLIFF[0]);
  const stones = [], inside = (x, y) => x > 42 && y > 42 && x < width - 42 && y < height - 42;
  for (let y = -4, r = 0; y < height + 16; y += 17, r += 1) for (let x = -8 + (r % 2) * 13; x < width + 16; x += 26) {
    const cx = x + (rand(x, y, 2) - 0.5) * 7, cy = y + (rand(x, y, 3) - 0.5) * 5, rx = 13 + rand(x, y, 4) * 5, ry = 10 + rand(x, y, 5) * 4;
    if (!inside(cx, cy)) stones.push([cx, cy, rx, ry]);
  }
  for (const [cx, cy, rx, ry] of stones) s.rock(cx, cy, rx + 1, ry + 1, CLIFF, { seed: Math.floor(cx * 3 + cy), facets: 6 });
  // O miolo da arena fica vazio.
  for (let y = 40; y < height - 40; y += 1) for (let x = 40; x < width - 40; x += 1) s.erase(x, y);
  // Beirada: contorno escuro onde o paredão encontra o chão.
  s.rect(39, 39, width - 78, 1, INK).rect(39, 39, 1, height - 78, INK).rect(39, height - 40, width - 78, 1, INK).rect(width - 40, 39, 1, height - 78, INK);
  for (let i = 0; i < 15; i += 1) {
    const t = rand(i, 1, 31), side = i % 4, x = side < 2 ? 30 + t * (width - 60) : side === 2 ? 15 : width - 15, y = side === 0 ? 34 : side === 1 ? height - 8 : 40 + t * (height - 70), ramp = [R.cyan, R.gold, R.pink][i % 3];
    crystalShard(s, x - 5, y, 11, -3, ramp, 3); crystalShard(s, x + 5, y + 1, 9, 3, ramp, 3); crystalShard(s, x, y + 2, 17, 0, ramp, 4);
  }
});

/** Camada fixa da pedreira. */
export function drawQuarryStatic(context, grid, columns, rows) {
  const width = columns * TILE_SIZE, height = rows * TILE_SIZE;
  floor(context, width, height, GROUND, "quarry");
  const each = (paint) => { for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) if ([WALL, CRATE].includes(grid[y * columns + x])) paint(grid[y * columns + x] === WALL, x * TILE_SIZE, y * TILE_SIZE, x, y); };
  context.fillStyle = "rgba(8,4,30,.42)"; context.fillRect(TILE_SIZE, TILE_SIZE, width - TILE_SIZE * 2, 8); context.fillRect(TILE_SIZE, TILE_SIZE, 5, height - TILE_SIZE * 2);
  each((solidRock, left, top) => castShadow(context, left + 23, top + 35, solidRock ? 23 : 20, 7, 0.48));
  cliff(width, height).draw(context, 0, 0);
  each((solidRock, left, top, x, y) => place(context, (solidRock ? pillar : rubble)(Math.floor(hash(x * 1.9, y * 3.7) * 3)), left, top));
}

// --- Golens ---

export const GOLEM_PALETTES = {
  golem: { body: ROCK, glow: R.cyan, eye: R.gold },
  crystal: { body: ["#2a1450", "#46267a", "#6a42a6", "#9468cc", "#c29aec", "#f0d8ff"], glow: R.pink, eye: R.cyan },
};
const golemPiece = (type, view, frame) => {
  const { body, glow, eye } = GOLEM_PALETTES[type] || GOLEM_PALETTES.golem;
  return sculpt(`golem:${type}:${view}:${frame}`, 60, 62, (s) => {
    const cx = 30, turn = view === "side" ? 1 : 0, back = view === "up", lift = [[0, 0], [3, 0], [0, 3]][frame];
    for (const [i, dx] of [[0, -7], [1, 7]]) s.rock(cx + dx + turn * 2, 54 - lift[i], 6.5, 6, body, { seed: 3 + i, facets: 5 });
    s.rock(cx + 18 - turn * 6, 40 - lift[0], 7.5, 9.5, body, { seed: 8, facets: 6 });
    crystalShard(s, cx - 10, 24, 11, -4, glow, 3); crystalShard(s, cx + 11, 24, 10, 4, glow, 3);
    s.rock(cx, 36, 16, 15, body, { seed: 12, facets: 8, rough: 0.12 });
    s.path([[cx - 5, 42], [cx - 1, 45], [cx - 3, 49]], glow[3]).path([[cx + 6, 40], [cx + 8, 45]], glow[3]).px(cx - 1, 45, glow[5]);
    s.rock(cx + turn * 5, 22, 11.5, 10, body, { seed: 17, facets: 6, rough: 0.1 });
    crystalShard(s, cx + turn * 3, 14, 13, 1, glow, 4);
    if (!back) {
      const fx = cx + turn * 8;
      s.slab(fx - 9 + turn * 2, 19, 18 - turn * 4, 7, R.iron, { r: 3, light: 0.14, out: body[0] });
      for (const side of turn ? [-0.2, 1] : [-1, 1]) { s.ball(fx + side * 4.4, 22.4, 2.8, 2.4, eye, { shine: false, out: null, bias: 0.2 }); s.px(fx + side * 4.4 - 1, 21, "#ffffff"); }
      s.line(fx - 9 + turn * 2, 18, fx - 2, 20, body[0]).line(fx + 8, 18, fx + 2, 20, body[0]);
    }
    s.rock(cx - 18 + turn * 14, 41 - lift[1], 7.5, 9.5, body, { seed: 27, facets: 6 });
    if (view === "down" || turn) s.px(cx - 20 + turn * 14, 45 - lift[1], glow[4]).px(cx - 16 + turn * 14, 46 - lift[1], glow[4]);
  });
};

/** Ícone do golem para a barra lateral e o placar. */
export function golemIconCanvas(type = "golem") {
  return golemPiece(type, "down", 0).canvas();
}

/**
 * Desenha um golem. Enquanto prepara o arremesso ele treme, pisca e ergue
 * uma pedrinha sobre a cabeça.
 */
export function drawGolem(context, golem, time) {
  const { body, glow } = GOLEM_PALETTES[golem.type] || GOLEM_PALETTES.golem;
  const x = Math.round(golem.x), y = Math.round(golem.y);
  if (golem.dying) {
    // Morte arcade: pisca branco e desmorona em pedaços que se espalham.
    const progress = Math.min(1, golem.dying / 0.7);
    if (progress < 0.35) { solid(golemPiece(golem.type, "down", 0)).draw(context, x - 30, y - 43); return; }
    const spread = (progress - 0.35) * 44;
    context.globalAlpha = 1 - progress;
    for (let i = 0; i < 9; i += 1) {
      const angle = (i / 9) * Math.PI * 2 + golem.id;
      sculpt(`golem-chip:${golem.type}:${i % 3}`, 18, 18, (s) => { if (i % 3) s.rock(9, 9, 6, 5, body, { seed: i, facets: 4 }); else crystalShard(s, 9, 14, 10, 2, glow, 3); }).draw(context, x + Math.cos(angle) * spread - 9, y + Math.sin(angle) * spread * 0.6 + spread * 0.3 - 9);
    }
    context.globalAlpha = 1;
    return;
  }
  castShadow(context, x + 1, y + 15, 19, 5, 0.45);
  // Aura elétrica do cristal.
  const charging = golem.windup > 0;
  const pulse = charging ? 0.42 : 0.18 + Math.sin(time * 4 + golem.id * 2) * 0.06;
  const aura = context.createRadialGradient(x, y - 10, 0, x, y - 10, 32), auraColor = golem.type === "crystal" ? "255,122,217" : "79,243,255";
  aura.addColorStop(0, `rgba(${auraColor},${pulse})`);
  aura.addColorStop(1, `rgba(${auraColor},0)`);
  context.fillStyle = aura;
  context.fillRect(x - 32, y - 42, 64, 64);

  const moving = Boolean(golem.target), step = moving ? Math.floor(time * 7 + golem.id) % 4 : 0;
  const image = golemPiece(golem.type, golem.dir === "up" ? "up" : golem.dir === "left" || golem.dir === "right" ? "side" : "down", [0, 1, 0, 2][step]);
  const shake = charging ? (Math.floor(time * 30) % 2 ? 1 : -1) : 0;
  (charging && Math.floor(time * 14) % 2 === 0 ? solid(image, "#dffcff") : image).draw(context, x - 30 + shake, y - 43 - (step % 2), { flip: golem.dir === "left" });
  if (charging) {
    // Pedrinha erguida, pronta para o arremesso.
    const lift = 6 + Math.round((1 - golem.windup / golem.windupTotal) * 6);
    drawPebbleSprite(context, x, y - 42 - lift, golem.type);
    questMark(context, x, y - 50 - lift, time);
  }
}

function drawPebbleSprite(context, x, y, type) {
  sculpt(`pebble:${type}`, 20, 18, (s) => { const { body, glow } = GOLEM_PALETTES[type] || GOLEM_PALETTES.golem; s.rock(10, 9, 7, 6, body, { seed: 4, facets: 5 }); s.path([[8, 6], [11, 9], [10, 12]], glow[3]).px(11, 9, glow[5]); }).draw(context, x - 10, y - 9);
}

/** Pedrinha voando, com rastro de faíscas. */
export function drawPebble(context, pebble, time) {
  const glow = pebble.type === "crystal" ? "rgba(255,122,217," : "rgba(79,243,255,";
  for (let k = 1; k <= 3; k += 1) {
    const tx = pebble.x - pebble.vx * 0.028 * k, ty = pebble.y - pebble.vy * 0.028 * k;
    context.fillStyle = `${glow}${0.5 - k * 0.13})`;
    context.fillRect(Math.round(tx) - 2, Math.round(ty) - 2, 4, 4);
  }
  // Sombra no chão um pouco abaixo (a pedra voa).
  castShadow(context, pebble.x, pebble.y + 12, 6, 2, 0.35);
  const spin = Math.floor(time * 16) % 2;
  drawPebbleSprite(context, Math.round(pebble.x), Math.round(pebble.y) - spin, pebble.type);
}

// --- Itens da recompensa ---

const REWARD_PIXELS = { capacitor: PIXEL_ICONS.capacitor, rod: PIXEL_ICONS.rod };

/** Item da recompensa parado no chão: sobe e desce, com brilho e estrelinhas. */
export function drawReward(context, reward, time) {
  if (reward.collected) return;
  const cx = (reward.x + 0.5) * TILE_SIZE, cy = (reward.y + 0.5) * TILE_SIZE;
  const appear = Math.min(1, reward.age / 0.6);
  const bob = Math.round(Math.sin(time * 4 + reward.x) * 3);
  // Raio de luz que "entrega" o item.
  if (reward.age < 0.8) {
    context.fillStyle = `rgba(255,241,160,${0.7 * (1 - reward.age / 0.8)})`;
    context.fillRect(cx - 6, 0, 12, cy);
  }
  const glow = context.createRadialGradient(cx, cy - 4, 0, cx, cy - 4, 26);
  glow.addColorStop(0, `rgba(255,225,77,${0.35 * appear})`);
  glow.addColorStop(1, "rgba(255,225,77,0)");
  context.fillStyle = glow;
  context.fillRect(cx - 26, cy - 30, 52, 52);
  castShadow(context, cx, cy + 14, 12, 4, 0.4);
  const { rows, colors } = REWARD_PIXELS[reward.kind];
  const image = iconPiece(`reward-${reward.kind}`, { rows, colors }), sprite = image.canvas(), size = Math.round(image.width * 1.25 * appear);
  if (sprite && size > 0) context.drawImage(sprite, Math.round(cx - size / 2), Math.round(cy - size / 2 - 4 + bob), size, size);
  // Estrelinhas girando em volta.
  for (let i = 0; i < 3; i += 1) {
    const angle = time * 2.4 + (i / 3) * Math.PI * 2;
    const sx = cx + Math.cos(angle) * 18, sy = cy - 4 + Math.sin(angle) * 10;
    if (Math.floor(time * 8 + i) % 3 === 0) continue;
    px(context, "#fff7b2", sx - 1, sy - 3, 2, 6);
    px(context, "#fff7b2", sx - 3, sy - 1, 6, 2);
  }
}

// --- Ambiente: faíscas no ar e um clarão de raio de vez em quando ---

const SPARKS = Array.from({ length: 14 }, (_, index) => ({
  x: hash(index, 21), y: hash(index, 22), speed: 10 + hash(index, 23) * 18, phase: hash(index, 24) * 20,
  color: index % 3 === 0 ? "#ffe14d" : "#4ff3ff",
}));

export function drawQuarryAmbience(context, width, height, time, { reducedMotion = false } = {}) {
  const t = reducedMotion ? 0 : time;
  for (const spark of SPARKS) {
    const y = (spark.y * height - ((t * spark.speed + spark.phase * 10) % height) + height) % height;
    const x = spark.x * width + Math.sin(t * 2 + spark.phase) * 6;
    if (!reducedMotion && Math.floor(t * 6 + spark.phase) % 4 === 0) continue;
    px(context, spark.color, x, y, 2, 2);
  }
  if (reducedMotion) return;
  // Clarão rápido a cada ~7s, como um raio caindo na pedreira.
  const cycle = time % 7;
  if (cycle < 0.08 || (cycle > 0.16 && cycle < 0.22)) {
    context.fillStyle = "rgba(200,240,255,.12)";
    context.fillRect(0, 0, width, height);
  }
}
