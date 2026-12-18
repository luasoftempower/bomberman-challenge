// Arte procedural do Bosque dos Sussurros (fase 2 da campanha).
// Tudo é desenhado em blocos de pixel para combinar com o resto da arena.
import { EMPTY, TILE_SIZE, WALL } from "../shared/constants.js";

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

// Folhagem noturna: do contorno mais escuro até o brilho das folhas no topo.
const LEAVES = ["#06161a", "#0c2629", "#123634", "#18473d", "#1f5a46", "#2a6f4f", "#3b875a", "#5aa56a", "#8fd08a"];
const spriteCache = new Map();

/**
 * Gera uma copa/arbusto em blocos de 4px. `shape` devolve a luz (0..1) de cada
 * ponto ou -1 quando o ponto fica fora da folhagem.
 */
function foliageSprite(key, width, height, shape, seed = 0) {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const cell = 4;
  const columns = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const light = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      light.push(shape(column * cell + cell / 2, row * cell + cell / 2));
    }
  }
  const inside = (column, row) => column >= 0 && row >= 0 && column < columns && row < rows && light[row * columns + column] >= 0;
  const [canvas, context] = makeCanvas(width, height);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const value = light[row * columns + column];
      if (value < 0) continue;
      const edge = !inside(column - 1, row) || !inside(column + 1, row) || !inside(column, row - 1) || !inside(column, row + 1);
      const noise = hash(column + seed * 13, row - seed * 7);
      let index;
      if (edge) index = 0;
      else {
        index = Math.round(1 + Math.max(0, Math.min(1, value + (noise - 0.5) * 0.35)) * 6);
        // Sombras entre os tufos de folhas.
        if (!inside(column, row + 2) && noise < 0.5) index = Math.max(1, index - 2);
      }
      px(context, LEAVES[index], column * cell, row * cell, cell, cell);
      if (!edge && value > 0.55 && noise > 0.86) px(context, LEAVES[8], column * cell + 1, row * cell, 2, 2);
      if (!edge && noise < 0.035) px(context, "#7ff6e4", column * cell + 1, row * cell + 1, 2, 2);
    }
  }
  spriteCache.set(key, canvas);
  return canvas;
}

function blobShape(blobs) {
  return (x, y) => {
    let best = -1;
    for (const blob of blobs) {
      const dx = x - blob.x, dy = y - blob.y;
      if (dx * dx + dy * dy > blob.r * blob.r) continue;
      // Luz vindo de cima à esquerda, cada tufo com o seu próprio volume.
      const lx = x - (blob.x - blob.r * 0.4), ly = y - (blob.y - blob.r * 0.45);
      best = Math.max(best, 1 - Math.hypot(lx, ly) / (blob.r * 1.55));
    }
    return best;
  };
}

function canopySprite(seed) {
  const variant = Math.floor(seed * 4);
  return foliageSprite(`canopy-${variant}`, 64, 60, (() => {
    const j = (n) => (hash(variant * 3.1, n) - 0.5) * 5;
    return blobShape([
      { x: 32 + j(1), y: 34, r: 19 },
      { x: 19 + j(2), y: 27 + j(3), r: 13 },
      { x: 45 + j(4), y: 26 + j(5), r: 13 },
      { x: 32 + j(6), y: 15, r: 12 },
      { x: 17 + j(7), y: 41, r: 10 },
      { x: 47 + j(8), y: 41, r: 10 },
    ]);
  })(), variant);
}

function hedgeSprite(width, height, variant) {
  return foliageSprite(`hedge-${width}x${height}-${variant}`, width, height, (x, y) => {
    const bump = Math.sin((x + variant * 11) * 0.42) * 3 + Math.sin((x + variant * 5) * 0.17) * 2;
    const top = 5 + bump;
    if (y < top) return -1;
    return 0.75 - (y - top) / height;
  }, variant + 9);
}

// Células onde ficam as árvores (vazias no layout da fase, servem de esconderijo).
// Ficam nos corredores laterais, longe da clareira da jaula.
const CANOPY_CELLS = [[3, 3], [9, 3], [3, 7], [9, 7], [1, 5], [11, 5]];

function canopyVisible(grid, columns, rows, x, y) {
  return x >= 0 && y >= 0 && x < columns && y < rows && grid[y * columns + x] === EMPTY;
}

/**
 * Copas por cima dos personagens. Quando alguém (ou uma carga) passa por baixo,
 * a copa fica translúcida para a ação continuar legível.
 */
export function drawForestCanopies(context, grid, columns, rows, time = 0, occupants = []) {
  for (const [x, y] of CANOPY_CELLS) {
    if (!canopyVisible(grid, columns, rows, x, y)) continue;
    const seed = hash(x, y);
    const centerX = x * TILE_SIZE + 20, centerY = y * TILE_SIZE + 12;
    const covered = occupants.some((item) => Math.abs(item.x - centerX) < 34 && item.y - centerY > -30 && item.y - centerY < 40);
    // Balanço leve de vento, em passos de pixel.
    const sway = Math.round(Math.sin(time * 0.9 + seed * 6) * 1.2);
    context.globalAlpha = covered ? 0.38 : 1;
    context.drawImage(canopySprite(seed), centerX - 32 + sway, centerY - 36);
  }
  context.globalAlpha = 1;
}

// Trilha de terra: corta o bosque de lado a lado e abre a clareira da jaula.
const PATH_CELLS = new Set([
  ...Array.from({ length: 11 }, (_, index) => `${index + 1},5`),
  "5,4", "6,4", "7,4", "5,6", "6,6", "7,6", "6,3", "6,7",
]);
const isPath = (x, y) => PATH_CELLS.has(`${x},${y}`);

function drawPath(context, x, y) {
  const left = x * TILE_SIZE, top = y * TILE_SIZE;
  const cell = 4;
  for (let row = 0; row < 10; row += 1) {
    for (let column = 0; column < 10; column += 1) {
      const noise = hash(x * 10 + column, y * 10 + row);
      const nearLeft = column < 2 && !isPath(x - 1, y), nearRight = column > 7 && !isPath(x + 1, y);
      const nearTop = row < 2 && !isPath(x, y - 1), nearBottom = row > 7 && !isPath(x, y + 1);
      const edge = nearLeft || nearRight || nearTop || nearBottom;
      if (edge && noise < 0.55) continue;
      const color = edge ? "#25302b" : noise < 0.18 ? "#2b3530" : noise > 0.9 ? "#4a4a3d" : "#353d35";
      px(context, color, left + column * cell, top + row * cell, cell, cell);
      if (!edge && noise > 0.965) px(context, "#6e7268", left + column * cell + 1, top + row * cell + 1, 2, 2);
    }
  }
}

function drawGlowMushrooms(context, left, top, seed) {
  const spots = [[10, 26], [17, 30], [28, 24]].slice(0, 2 + Math.floor(seed * 2));
  for (const [dx, dy] of spots) {
    const glow = context.createRadialGradient(left + dx, top + dy - 2, 0, left + dx, top + dy - 2, 9);
    glow.addColorStop(0, "rgba(96,240,255,.32)");
    glow.addColorStop(1, "rgba(96,240,255,0)");
    context.fillStyle = glow;
    context.fillRect(left + dx - 9, top + dy - 11, 18, 18);
    px(context, "#c9d6c4", left + dx - 1, top + dy - 1, 2, 4);
    px(context, "#1d8fa4", left + dx - 4, top + dy - 4, 8, 3);
    px(context, "#5fe9f2", left + dx - 3, top + dy - 5, 6, 2);
    px(context, "#d4ffff", left + dx - 2, top + dy - 5, 2, 1);
  }
}

function drawFlowers(context, left, top, seed) {
  const colors = seed < 0.5 ? ["#b48bff", "#efe1ff"] : ["#ffd86c", "#fff6c8"];
  for (const [dx, dy] of [[9, 12], [26, 9], [18, 27], [31, 30]].slice(0, 3)) {
    px(context, "#245b3f", left + dx, top + dy + 2, 1, 4);
    px(context, colors[0], left + dx - 1, top + dy, 3, 3);
    px(context, colors[1], left + dx, top + dy + 1, 1, 1);
  }
}

function drawGrassTuft(context, left, top, seed) {
  const baseX = left + 10 + Math.floor(seed * 16), baseY = top + 30;
  for (const [dx, height, color] of [[0, 9, "#2f7a5a"], [3, 13, "#4aa173"], [6, 8, "#2f7a5a"], [8, 11, "#6cc58e"], [-3, 6, "#24614a"]]) {
    px(context, color, baseX + dx, baseY - height, 2, height);
  }
}

function drawPebbles(context, left, top) {
  for (const [dx, dy, w] of [[8, 28, 5], [15, 31, 4], [27, 12, 6]]) {
    px(context, "#26343a", left + dx, top + dy + 1, w, 3);
    px(context, "#5d6f76", left + dx, top + dy, w, 2);
    px(context, "#93a8ad", left + dx + 1, top + dy, 2, 1);
  }
}

/** Detalhes fixos do chão: trilha, sombras das copas, flores, cogumelos e pedrinhas. */
export function drawForestGroundDetails(context, grid, columns, rows) {
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < columns - 1; x += 1) {
      if (isPath(x, y) && grid[y * columns + x] !== WALL) drawPath(context, x, y);
    }
  }
  // Sombra projetada pelas árvores.
  context.save();
  context.fillStyle = "rgba(2,10,14,.34)";
  for (const [x, y] of CANOPY_CELLS) {
    if (!canopyVisible(grid, columns, rows, x, y)) continue;
    context.beginPath();
    context.ellipse(x * TILE_SIZE + 26, y * TILE_SIZE + 28, 26, 18, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < columns - 1; x += 1) {
      if (grid[y * columns + x] !== EMPTY || isPath(x, y)) continue;
      const left = x * TILE_SIZE, top = y * TILE_SIZE;
      const roll = hash(x * 3.1, y * 1.7);
      const seed = hash(y, x);
      if (roll < 0.16) drawGlowMushrooms(context, left, top, seed);
      else if (roll < 0.38) drawFlowers(context, left, top, seed);
      else if (roll < 0.68) drawGrassTuft(context, left, top, seed);
      else if (roll < 0.8) drawPebbles(context, left, top);
    }
  }
  // Escurece a grama junto à cerca para dar profundidade.
  const width = columns * TILE_SIZE, height = rows * TILE_SIZE;
  const shade = context.createLinearGradient(0, TILE_SIZE, 0, TILE_SIZE * 1.6);
  shade.addColorStop(0, "rgba(0,8,10,.45)");
  shade.addColorStop(1, "rgba(0,8,10,0)");
  context.fillStyle = shade;
  context.fillRect(TILE_SIZE, TILE_SIZE, width - TILE_SIZE * 2, TILE_SIZE * 0.6);
}

/** Toco destrutível com raízes, casca, anéis e musgo. */
export function drawForestStump(context, left, top, x, y) {
  const variant = Math.floor(hash(x * 2.3, y * 4.1) * 3);
  context.fillStyle = "rgba(0,0,0,.45)";
  context.beginPath(); context.ellipse(left + 21, top + 33, 17, 5, 0, 0, Math.PI * 2); context.fill();
  // Raízes.
  px(context, "#2b1d16", left + 3, top + 28, 8, 4); px(context, "#5a3b26", left + 4, top + 28, 6, 2);
  px(context, "#2b1d16", left + 29, top + 29, 9, 4); px(context, "#5a3b26", left + 30, top + 29, 6, 2);
  px(context, "#2b1d16", left + 15, top + 32, 6, 4); px(context, "#5a3b26", left + 16, top + 32, 4, 2);
  // Casca lateral.
  px(context, "#24170f", left + 6, top + 16, 28, 17);
  px(context, "#4a3020", left + 7, top + 17, 26, 15);
  for (const dx of [9, 14, 20, 26, 30]) px(context, hash(dx, x + y) > 0.5 ? "#3a251a" : "#644129", left + dx, top + 19, 2, 12);
  px(context, "#7c5434", left + 8, top + 18, 2, 12);
  // Topo cortado com anéis.
  context.fillStyle = "#2a1b12"; context.beginPath(); context.ellipse(left + 20, top + 16, 15, 9, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#8a5f35"; context.beginPath(); context.ellipse(left + 20, top + 15, 14, 8, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#c79a57"; context.beginPath(); context.ellipse(left + 20, top + 15, 11, 6, 0, 0, Math.PI * 2); context.fill();
  context.strokeStyle = "#9a6d3c"; context.lineWidth = 1;
  context.beginPath(); context.ellipse(left + 20, top + 15, 7.5, 4, 0, 0, Math.PI * 2); context.stroke();
  context.beginPath(); context.ellipse(left + 20, top + 15, 4, 2, 0, 0, Math.PI * 2); context.stroke();
  px(context, "#e5c07a", left + 12, top + 11, 5, 1);
  if (variant === 1) px(context, "#5a3a22", left + 20, top + 10, 1, 6); // rachadura
  // Musgo em um dos lados.
  const mossX = variant === 2 ? left + 23 : left + 6;
  px(context, "#2e6b45", mossX, top + 10, 11, 4); px(context, "#56a865", mossX + 1, top + 9, 8, 2);
  px(context, "#8fd08a", mossX + 3, top + 9, 2, 1); px(context, "#2e6b45", mossX + 2, top + 14, 3, 5);
  if (variant === 0) {
    px(context, "#c9d6c4", left + 32, top + 24, 2, 4);
    px(context, "#5fe9f2", left + 30, top + 22, 6, 2);
    px(context, "#d4ffff", left + 31, top + 22, 2, 1);
  }
}

/** Pedra antiga com musgo e um cristal de carga: o pilar indestrutível do bosque. */
export function drawForestPillar(context, left, top, x, y) {
  const variant = Math.floor(hash(x * 1.9, y * 3.7) * 3);
  context.fillStyle = "rgba(0,0,0,.5)";
  context.beginPath(); context.ellipse(left + 21, top + 34, 19, 6, 0, 0, Math.PI * 2); context.fill();
  // Contorno e massa da pedra.
  px(context, "#0d1418", left + 3, top + 6, 34, 30);
  px(context, "#0d1418", left + 6, top + 3, 28, 36);
  px(context, "#3c4a4f", left + 5, top + 7, 30, 28);
  px(context, "#3c4a4f", left + 7, top + 5, 26, 32);
  // Face iluminada e sombra.
  px(context, "#5f7277", left + 7, top + 6, 24, 12);
  px(context, "#7f949a", left + 9, top + 7, 14, 4);
  px(context, "#2a3539", left + 6, top + 28, 28, 7);
  px(context, "#2a3539", left + 30, top + 10, 4, 22);
  // Rachaduras.
  px(context, "#1a2226", left + 16, top + 18, 2, 8);
  px(context, "#1a2226", left + 18, top + 25, 6, 2);
  if (variant === 1) px(context, "#1a2226", left + 25, top + 12, 2, 7);
  // Musgo escorrendo do topo.
  px(context, "#2e6b45", left + 7, top + 4, 15, 4);
  px(context, "#56a865", left + 8, top + 3, 11, 2);
  px(context, "#2e6b45", left + 9, top + 8, 3, 6);
  px(context, "#2e6b45", left + 18, top + 8, 2, 4);
  px(context, "#8fd08a", left + 11, top + 3, 3, 1);
  // Cristal de carga embutido.
  const crystalX = variant === 2 ? left + 10 : left + 24;
  px(context, "#0d1418", crystalX - 1, top + 16, 8, 12);
  px(context, "#1d8fa4", crystalX, top + 17, 6, 10);
  px(context, "#5fe9f2", crystalX + 1, top + 18, 3, 7);
  px(context, "#d4ffff", crystalX + 1, top + 18, 1, 3);
}

/** Folhagem da cerca do bosque (topo e laterais). */
export function drawForestHedge(context, left, top, width, height, x, y) {
  context.drawImage(hedgeSprite(width, height, (x * 7 + y * 3) % 4), left, top);
}

// --- Camada animada: feixes de luz, vagalumes, folhas e vinheta ---

let glowDot = null;
function fireflyGlow() {
  if (glowDot) return glowDot;
  const [canvas, context] = makeCanvas(24, 24);
  const gradient = context.createRadialGradient(12, 12, 0, 12, 12, 12);
  gradient.addColorStop(0, "rgba(214,255,140,.95)");
  gradient.addColorStop(0.3, "rgba(170,255,120,.4)");
  gradient.addColorStop(1, "rgba(120,255,160,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 24, 24);
  glowDot = canvas;
  return canvas;
}

const vignettes = new Map();
function vignette(width, height) {
  const key = `${width}x${height}`;
  if (vignettes.has(key)) return vignettes.get(key);
  const [canvas, context] = makeCanvas(width, height);
  const gradient = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.38, width / 2, height / 2, Math.max(width, height) * 0.72);
  gradient.addColorStop(0, "rgba(2,8,14,0)");
  gradient.addColorStop(1, "rgba(2,8,14,.55)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  vignettes.set(key, canvas);
  return canvas;
}

const FIREFLIES = Array.from({ length: 16 }, (_, index) => ({
  x: 0.1 + hash(index, 1) * 0.8, y: 0.12 + hash(index, 2) * 0.76,
  rx: 18 + hash(index, 3) * 40, ry: 12 + hash(index, 4) * 28,
  speed: 0.25 + hash(index, 5) * 0.4, phase: hash(index, 6) * 10, blink: 1.2 + hash(index, 7) * 1.8,
}));
const LEAVES_FALLING = Array.from({ length: 9 }, (_, index) => ({
  x: hash(index, 11), speed: 18 + hash(index, 12) * 16, phase: hash(index, 13) * 40,
  drift: 10 + hash(index, 14) * 18, color: ["#3b875a", "#5aa56a", "#b6a64a", "#8fd08a"][index % 4],
}));

export function drawForestAmbience(context, width, height, time, { reducedMotion = false } = {}) {
  const t = reducedMotion ? 0 : time;
  context.save();
  // Feixes de luz da lua passando entre as copas.
  context.globalCompositeOperation = "lighter";
  for (let beam = 0; beam < 3; beam += 1) {
    const baseX = width * (0.2 + beam * 0.3) + Math.sin(t * 0.25 + beam * 2) * 18;
    const alpha = 0.05 + Math.sin(t * 0.5 + beam) * 0.02;
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `rgba(150,235,255,${alpha + 0.03})`);
    gradient.addColorStop(1, "rgba(150,235,255,0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(baseX, 0);
    context.lineTo(baseX + 46, 0);
    context.lineTo(baseX - 40, height);
    context.lineTo(baseX - 120, height);
    context.closePath();
    context.fill();
  }
  // Vagalumes.
  const glow = fireflyGlow();
  for (const fly of FIREFLIES) {
    const brightness = Math.max(0, Math.sin(t * fly.blink + fly.phase));
    if (brightness < 0.08) continue;
    const fx = fly.x * width + Math.sin(t * fly.speed + fly.phase) * fly.rx;
    const fy = fly.y * height + Math.sin(t * fly.speed * 1.7 + fly.phase * 2) * fly.ry;
    context.globalAlpha = brightness;
    context.drawImage(glow, Math.round(fx - 12), Math.round(fy - 12));
    px(context, "#f4ffc8", fx - 1, fy - 1, 2, 2);
  }
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  // Folhas caindo.
  if (!reducedMotion) {
    for (const leaf of LEAVES_FALLING) {
      const travel = (t * leaf.speed + leaf.phase * leaf.speed) % (height + 40);
      const lx = leaf.x * width + Math.sin((t + leaf.phase) * 1.3) * leaf.drift;
      const ly = travel - 20;
      const flip = Math.floor((t * 3 + leaf.phase) % 3);
      context.globalAlpha = 0.85;
      if (flip === 0) { px(context, leaf.color, lx, ly, 5, 3); px(context, "#1f5a46", lx + 1, ly + 3, 3, 1); }
      else if (flip === 1) { px(context, leaf.color, lx, ly, 3, 3); px(context, leaf.color, lx + 1, ly + 3, 3, 2); }
      else { px(context, leaf.color, lx, ly, 2, 5); }
    }
    context.globalAlpha = 1;
  }
  context.drawImage(vignette(width, height), 0, 0);
  context.restore();
}

