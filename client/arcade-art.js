// Arte do "VOLT BLASTER", o jogo que roda dentro da máquina do Fliperama Volt.
// É um jogo dentro do jogo, então a cara é de fliperama dos anos 80: fundo preto,
// paleta curta e saturada, blocos de neon e sprites 8 bits em escala de 3 px.
// Também ficam aqui as telas da máquina (INSIRA FICHA, recordes, iniciais).
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, TILE_SIZE, WALL } from "../shared/constants.js";

// Paleta da máquina (poucas cores, como num hardware antigo).
export const ARCADE_COLORS = Object.freeze({
  black: "#05030f", night: "#0b0820", floor: "#100c2c", dot: "#2a2070",
  cyan: "#3ff6ff", cyanDark: "#0d7f9c", cyanDeep: "#0a3c5c",
  pink: "#ff4fa3", pinkDark: "#9c1f66", purple: "#8b5cff", purpleDark: "#3a1f8a",
  yellow: "#ffe14d", orange: "#ff8f3d", green: "#5dff8f", white: "#f4f1ff", grey: "#8f86bd", red: "#ff4d5e",
});
const C = ARCADE_COLORS;
const FONT = "Silkscreen, monospace";

const rect = (c, color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** Desenha um sprite de linhas ("." = vazio) na escala pedida, centrado em (x, y). */
function sprite(c, rows, colors, x, y, scale = 3, alpha = 1) {
  const w = rows[0].length * scale, h = rows.length * scale;
  const left = Math.round(x - w / 2), top = Math.round(y - h / 2);
  c.globalAlpha = alpha;
  rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx += 1) {
      const color = colors[row[rx]];
      if (color) rect(c, color, left + rx * scale, top + ry * scale, scale, scale);
    }
  });
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ labirinto

function drawFloorTile(c, left, top, x, y) {
  rect(c, C.floor, left, top, TILE_SIZE, TILE_SIZE);
  // Pontinhos da grade (cara de tela de vetor antiga).
  rect(c, C.dot, left, top, 2, 2);
  if ((x + y) % 2 === 0) rect(c, "#161040", left + 19, top + 19, 2, 2);
}

function drawPillar(c, left, top) {
  rect(c, C.black, left, top, TILE_SIZE, TILE_SIZE);
  rect(c, C.cyanDeep, left + 3, top + 3, 34, 34);
  rect(c, C.cyan, left + 3, top + 3, 34, 3);
  rect(c, C.cyan, left + 3, top + 3, 3, 34);
  rect(c, C.cyanDark, left + 3, top + 34, 34, 3);
  rect(c, C.cyanDark, left + 34, top + 6, 3, 31);
  rect(c, C.black, left + 12, top + 12, 16, 16);
  rect(c, C.cyanDark, left + 15, top + 15, 10, 10);
  rect(c, C.white, left + 6, top + 6, 3, 3);
}

function drawBorder(c, left, top, x, y) {
  rect(c, C.black, left, top, TILE_SIZE, TILE_SIZE);
  // Linha dupla de neon no contorno de dentro do labirinto.
  const inner = { top: y === 0, bottom: y === BOARD_HEIGHT - 1, left: x === 0, right: x === BOARD_WIDTH - 1 };
  if (inner.top && x > 0 && x < BOARD_WIDTH - 1) { rect(c, C.purple, left, top + 30, TILE_SIZE, 3); rect(c, C.pink, left, top + 36, TILE_SIZE, 2); }
  if (inner.bottom && x > 0 && x < BOARD_WIDTH - 1) { rect(c, C.pink, left, top + 2, TILE_SIZE, 2); rect(c, C.purple, left, top + 7, TILE_SIZE, 3); }
  if (inner.left && y > 0 && y < BOARD_HEIGHT - 1) { rect(c, C.purple, left + 30, top, 3, TILE_SIZE); rect(c, C.pink, left + 36, top, 2, TILE_SIZE); }
  if (inner.right && y > 0 && y < BOARD_HEIGHT - 1) { rect(c, C.pink, left + 2, top, 2, TILE_SIZE); rect(c, C.purple, left + 7, top, 3, TILE_SIZE); }
}

function drawBlock(c, left, top, x, y) {
  // Bloco de pixel quebrável: tijolinho magenta com brilho em cima.
  const tone = (x * 7 + y * 3) % 3;
  const face = [C.pinkDark, "#8a1f74", "#7a2290"][tone];
  rect(c, C.black, left + 2, top + 2, 36, 36);
  rect(c, face, left + 4, top + 4, 32, 32);
  rect(c, C.pink, left + 4, top + 4, 32, 3);
  rect(c, C.pink, left + 4, top + 4, 3, 32);
  rect(c, "#4a0c3c", left + 4, top + 33, 32, 3);
  rect(c, C.black, left + 4, top + 19, 32, 2);
  rect(c, C.black, left + 19, top + 7, 2, 12);
  rect(c, C.black, left + 11, top + 21, 2, 12);
  rect(c, C.black, left + 27, top + 21, 2, 12);
  rect(c, "#ffc2e4", left + 8, top + 9, 4, 2);
}

/** Labirinto fixo da rodada (refeito quando a grade muda). */
export function drawArcadeStatic(c, grid, columns, rows) {
  rect(c, C.black, 0, 0, columns * TILE_SIZE, rows * TILE_SIZE);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const tile = grid[y * columns + x];
      const left = x * TILE_SIZE, top = y * TILE_SIZE;
      const border = x === 0 || y === 0 || x === columns - 1 || y === rows - 1;
      if (border) { drawBorder(c, left, top, x, y); continue; }
      drawFloorTile(c, left, top, x, y);
      if (tile === WALL) drawPillar(c, left, top);
      else if (tile === CRATE) drawBlock(c, left, top, x, y);
    }
  }
}

// ------------------------------------------------------------------ glitches, chips e faíscas

const GLITCH_SPRITES = {
  blip: [
    ["...kkkk...", "..kPPPPk..", ".kPPWWPPk.", ".kPWkkWPk.", "kPPWkkWPPk", "kPPPWWPPPk", "kPPPPPPPPk", ".kPpPPpPk.", ".kPk..kPk.", "..k....k.."],
    ["...kkkk...", "..kPPPPk..", ".kPPWWPPk.", ".kPWkkWPk.", "kPPWkkWPPk", "kPPPWWPPPk", "kPPPPPPPPk", ".kPpPPpPk.", "..kPkkPk..", ".k......k."],
  ],
  zapper: [
    ["....kk....", "...kYYk...", "k.kYYYYk.k", "kYkYkkYkYk", ".kYYWkYYk.", "..kYYYYk..", ".kYOYYOYk.", "kYk.kk.kYk", "kk......kk", ".........."],
    ["..k.kk.k..", ".kYkYYkYk.", "..kYYYYk..", ".kYYkkYYk.", "kYYYWkYYYk", ".kkYYYYkk.", "..kYOOYk..", ".kYk..kYk.", ".kk....kk.", ".........."],
  ],
  phantom: [
    ["...kkkk...", "..kVVVVk..", ".kVVVVVVk.", "kVWWVVWWVk", "kVWkVVWkVk", "kVVVVVVVVk", "kVVvVVvVVk", "kVVVVVVVVk", "kVkVkkVkVk", "k.k.kk.k.k"],
    ["...kkkk...", "..kVVVVk..", ".kVVVVVVk.", "kVWWVVWWVk", "kVkWVVkWVk", "kVVVVVVVVk", "kVvVVVVvVk", "kVVVVVVVVk", "kkVkVVkVkk", ".k.k..k.k."],
  ],
};
const GLITCH_COLORS = {
  k: C.black, P: C.pink, p: C.pinkDark, W: C.white, Y: C.yellow, O: C.orange, V: C.purple, v: C.purpleDark,
};

export function drawGlitch(c, glitch, time) {
  const frames = GLITCH_SPRITES[glitch.type] || GLITCH_SPRITES.blip;
  const frame = frames[Math.floor((time + glitch.phase) * 5) % 2];
  const bob = Math.round(Math.sin((time + glitch.phase) * 7) * 1.5);
  if (glitch.dying) {
    // Some em quadradinhos, como um sprite sendo apagado da memória de vídeo.
    const progress = Math.min(1, glitch.dying / 0.7);
    sprite(c, frame, { ...GLITCH_COLORS, P: C.white, Y: C.white, V: C.white }, glitch.x, glitch.y - 2, 3 + progress * 2, 1 - progress);
    return;
  }
  rect(c, "rgba(0,0,0,.45)", glitch.x - 12, glitch.y + 13, 24, 4);
  const ghost = glitch.type === "phantom";
  sprite(c, frame, GLITCH_COLORS, glitch.x, glitch.y - 3 + bob, 3, ghost ? (Math.floor(time * 12) % 5 ? 0.82 : 0.5) : 1);
  if (ghost && Math.floor(time * 10 + glitch.id) % 7 === 0) {
    // Defeito de imagem: uma faixa do fantasma escorrega para o lado.
    rect(c, C.purple, glitch.x - 14 + 4, glitch.y - 4, 22, 3);
  }
}

const CHIP_ROWS = [
  ".k.k.k.k.",
  "kkkkkkkkk",
  "kGGGGGGGk",
  "kGgkkkgGk",
  "kGkWWWkGk",
  "kGgkkkgGk",
  "kGGGGGGGk",
  "kkkkkkkkk",
  ".k.k.k.k.",
];
export function drawChip(c, chip, time) {
  const x = (chip.x + 0.5) * TILE_SIZE, y = (chip.y + 0.5) * TILE_SIZE + Math.round(Math.sin(time * 6 + chip.id) * 2);
  // Pisca nos últimos segundos antes de sumir.
  if (chip.age > 6.5 && Math.floor(time * 10) % 2) return;
  rect(c, "rgba(93,255,143,.18)", x - 15, y - 15, 30, 30);
  sprite(c, CHIP_ROWS, { k: C.black, G: C.green, g: "#1f8a4a", W: Math.floor(time * 4) % 2 ? C.white : C.yellow }, x, y, 3);
}

export function drawArcadeEntities(c, stage, time) {
  for (const chip of stage.chips) drawChip(c, chip, time);
  for (const glitch of stage.glitches) drawGlitch(c, glitch, time);
  for (const spark of stage.sparks) {
    c.globalAlpha = Math.max(0, 1 - spark.age / 0.5);
    rect(c, spark.color, spark.x - 2, spark.y - 2, 4, 4);
  }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ placar e avisos

const pad = (value, size = 6) => String(Math.max(0, Math.floor(value))).padStart(size, "0");

function shadowText(c, label, x, y, color, shadow = C.black) {
  c.fillStyle = shadow;
  c.fillText(label, x + 2, y + 2);
  c.fillStyle = color;
  c.fillText(label, x, y);
}

function heart(c, x, y, full) {
  const rows = [".kk.kk.", "kRRkRRk", "kRRRRRk", ".kRRRk.", "..kRk..", "...k..."];
  sprite(c, rows, { k: C.black, R: full ? C.red : "#3a2050" }, x, y, 2);
}

/**
 * Placar na borda de cima (1UP, HI, tempo) e de baixo (rodada, vidas), avisos no meio
 * e pontos flutuantes. `labels` traz os textos já traduzidos.
 */
export function drawArcadeHud(c, width, height, view, time, labels) {
  c.save();
  c.textBaseline = "middle";
  c.font = `700 12px ${FONT}`;
  // Faixa de cima.
  rect(c, C.black, 0, 0, width, 26);
  c.textAlign = "left";
  const blink = Math.floor(time * 3) % 2;
  shadowText(c, "1UP", 14, 13, blink ? C.red : C.white);
  shadowText(c, pad(view.score), 52, 13, C.white);
  c.textAlign = "center";
  const hi = Math.max(view.record, view.score);
  shadowText(c, "HI", width / 2 - 34, 13, view.recordBroken ? C.green : C.red);
  shadowText(c, pad(hi), width / 2 + 22, 13, view.recordBroken ? C.green : C.yellow);
  c.textAlign = "right";
  const low = view.timeLeft <= 15;
  shadowText(c, `${labels.time} ${String(Math.ceil(view.timeLeft)).padStart(2, "0")}`, width - 14, 13, low && blink ? C.red : C.cyan);

  // Faixa de baixo.
  rect(c, C.black, 0, height - 22, width, 22);
  c.font = `700 10px ${FONT}`;
  c.textAlign = "left";
  shadowText(c, `${labels.round} ${view.round}`, 14, height - 11, C.purple);
  const shown = Math.min(view.lives, 5);
  for (let i = 0; i < shown; i += 1) heart(c, 120 + i * 18, height - 11, true);
  if (view.lives > 5) shadowText(c, `×${view.lives}`, 214, height - 11, C.red);
  c.textAlign = "right";
  shadowText(c, labels.recordTarget, width - 14, height - 11, view.recordBroken ? C.green : C.grey);

  // Pontos flutuantes.
  c.font = `700 10px ${FONT}`;
  c.textAlign = "center";
  for (const popup of view.popups) {
    c.globalAlpha = Math.max(0, 1 - popup.age / 1.1);
    shadowText(c, popup.label, popup.x, popup.y - popup.age * 28, popup.color);
  }
  c.globalAlpha = 1;
  if (view.chain > 1) {
    c.font = `700 14px ${FONT}`;
    shadowText(c, labels.chain.replace("{n}", 2 ** (view.chain - 1)), width / 2, 46, blink ? C.pink : C.yellow);
  }
  drawArcadeBanner(c, width, height, view, time, labels);
  c.restore();
}

const BANNER_SECONDS = { ready: 2.2, go: 0.9, miss: 1.8, timeUp: 1.8, over: 3.2, clear: 3.2, hurry: 1.6, record: 2.4 };

function drawArcadeBanner(c, width, height, view, time, labels) {
  const { banner } = view;
  const duration = BANNER_SECONDS[banner.key] || 1;
  if (banner.time > duration) return;
  const mid = height / 2;
  const enter = Math.min(1, banner.time / 0.15);
  const blink = Math.floor(time * 6) % 2;
  c.textAlign = "center";
  if (banner.key === "ready") {
    rect(c, "rgba(5,3,15,.82)", 0, mid - 42, width, 84);
    c.font = `700 11px ${FONT}`;
    shadowText(c, `${labels.round} ${view.round}`, width / 2, mid - 20, C.cyan);
    c.font = `700 26px ${FONT}`;
    shadowText(c, labels.ready, width / 2, mid + 10, blink ? C.yellow : C.white);
    return;
  }
  if (banner.key === "clear") {
    rect(c, "rgba(5,3,15,.86)", 0, mid - 70, width, 140);
    c.font = `700 24px ${FONT}`;
    shadowText(c, labels.clear, width / 2, mid - 40, blink ? C.green : C.white);
    c.font = `700 11px ${FONT}`;
    // As linhas do bônus aparecem uma de cada vez, como numa contagem de fliperama.
    if (banner.time > 0.6) shadowText(c, `${labels.timeBonus}  ${pad(view.clearBonus.time, 5)}`, width / 2, mid - 4, C.cyan);
    if (banner.time > 1.2) shadowText(c, `${labels.roundBonus}  ${pad(view.clearBonus.round, 5)}`, width / 2, mid + 18, C.purple);
    if (banner.time > 1.8) shadowText(c, labels.nextRound, width / 2, mid + 46, blink ? C.yellow : C.orange);
    return;
  }
  if (banner.key === "record") {
    const flash = [C.yellow, C.pink, C.cyan, C.green][Math.floor(time * 10) % 4];
    rect(c, "rgba(5,3,15,.78)", 0, mid - 34, width, 68);
    rect(c, flash, 0, mid - 34, width, 3);
    rect(c, flash, 0, mid + 31, width, 3);
    c.font = `700 22px ${FONT}`;
    c.save();
    c.translate(width / 2, mid - 4);
    c.scale(0.6 + enter * 0.4, 0.6 + enter * 0.4);
    shadowText(c, labels.newRecord, 0, 0, flash);
    c.restore();
    c.font = `700 9px ${FONT}`;
    shadowText(c, labels.recordSub, width / 2, mid + 20, C.white);
    return;
  }
  const text = labels[banner.key] || "";
  const color = banner.key === "miss" || banner.key === "over" || banner.key === "timeUp" ? (blink ? C.red : C.white)
    : banner.key === "hurry" ? (blink ? C.orange : C.yellow) : C.cyan;
  rect(c, "rgba(5,3,15,.78)", 0, mid - 26, width, 52);
  c.font = `700 ${banner.key === "over" ? 28 : 22}px ${FONT}`;
  c.save();
  c.translate(width / 2, mid);
  c.scale(0.6 + enter * 0.4, 0.6 + enter * 0.4);
  shadowText(c, text, 0, 0, color);
  c.restore();
}

// ------------------------------------------------------------------ telas da máquina (fora do jogo)

const LOGO_ROWS = {
  // Raio do logotipo do VOLT BLASTER.
  bolt: ["....kkkk", "...kYYk.", "..kYYk..", ".kYYYkkk", "kYYYYYYk", "kkkYYYk.", "..kYYk..", ".kYk....", "kYk.....", "kk......"],
};

/** Título piscante com o raio e as letras em degradê de neon. */
export function drawArcadeLogo(c, width, y, time, title = "VOLT BLASTER") {
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 34px ${FONT}`;
  const words = title.split(" ");
  const colors = [C.cyan, C.pink];
  words.forEach((word, index) => {
    const wy = y + index * 38;
    for (let i = 4; i >= 1; i -= 1) {
      c.fillStyle = i % 2 ? C.purpleDark : C.black;
      c.fillText(word, width / 2 + i, wy + i);
    }
    c.fillStyle = colors[index % colors.length];
    c.fillText(word, width / 2, wy);
    // Brilho correndo pelas letras.
    const sweep = ((time * 160) % (width + 200)) - 100;
    c.save();
    c.beginPath();
    c.rect(sweep - 10, wy - 20, 20, 40);
    c.clip();
    c.fillStyle = C.white;
    c.fillText(word, width / 2, wy);
    c.restore();
  });
  const hop = Math.floor(time * 4) % 2 ? -2 : 0;
  sprite(c, LOGO_ROWS.bolt, { k: C.black, Y: C.yellow }, width / 2 - 140, y + 18 + hop, 4);
  sprite(c, LOGO_ROWS.bolt, { k: C.black, Y: C.yellow }, width / 2 + 140, y + 18 - hop, 4);
  c.restore();
}

/** Fundo estrelado que corre para baixo, comum às telas da máquina. */
export function drawArcadeStarfield(c, width, height, time) {
  rect(c, C.black, 0, 0, width, height);
  for (let i = 0; i < 70; i += 1) {
    const seed = Math.sin(i * 91.7) * 43758.5453;
    const fx = seed - Math.floor(seed);
    const speed = 20 + (i % 5) * 18;
    const y = (fx * 997 + time * speed) % height;
    const size = i % 7 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
    rect(c, i % 9 === 0 ? C.pink : i % 4 === 0 ? C.cyan : "#6c64a8", fx * width, y, size, size);
  }
  // Grade em perspectiva no chão (horizonte de neon).
  const horizon = height * 0.72;
  c.strokeStyle = "rgba(255,79,163,.45)";
  c.lineWidth = 1;
  for (let i = 0; i < 8; i += 1) {
    const gy = horizon + ((i + (time * 1.5) % 1) ** 2) * 2.4;
    if (gy > height) continue;
    c.beginPath(); c.moveTo(0, Math.round(gy) + 0.5); c.lineTo(width, Math.round(gy) + 0.5); c.stroke();
  }
  for (let i = -8; i <= 8; i += 1) {
    c.beginPath(); c.moveTo(width / 2 + i * 16, horizon); c.lineTo(width / 2 + i * 90, height); c.stroke();
  }
  rect(c, "rgba(255,79,163,.7)", 0, horizon, width, 2);
}

/** Tabela de recordes (as 5 melhores pontuações). `highlight` marca a linha nova do jogador. */
export function drawHighScores(c, width, top, entries, time, { title, highlight = -1 } = {}) {
  c.save();
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.font = `700 14px ${FONT}`;
  shadowText(c, title, width / 2, top, C.yellow);
  c.font = `700 12px ${FONT}`;
  const colors = [C.red, C.orange, C.yellow, C.green, C.cyan];
  entries.slice(0, 5).forEach((entry, index) => {
    const y = top + 34 + index * 26;
    const mine = index === highlight;
    if (mine && Math.floor(time * 4) % 2) return;
    const color = mine ? C.white : colors[index];
    c.textAlign = "left";
    shadowText(c, ["1ST", "2ND", "3RD", "4TH", "5TH"][index], width / 2 - 150, y, color);
    c.textAlign = "right";
    shadowText(c, pad(entry.score), width / 2 + 40, y, color);
    c.textAlign = "left";
    shadowText(c, entry.name, width / 2 + 80, y, color);
  });
  c.restore();
}

/** Texto centrado com sombra (as telas da máquina usam muito). */
export function drawArcadeText(c, label, x, y, { size = 12, color = C.white, align = "center" } = {}) {
  c.save();
  c.textBaseline = "middle";
  c.textAlign = align;
  c.font = `700 ${size}px ${FONT}`;
  shadowText(c, label, x, y, color);
  c.restore();
}

/** Ficha do Fliperama Volt (moeda com o raio), para a tela de INSIRA FICHA. */
export const TOKEN_ROWS = [
  "...kkkkkk...",
  ".kkYYYYYYkk.",
  ".kYYOOOOYYk.",
  "kYYOYYkYOYYk",
  "kYOYYkkYYOYk",
  "kYOYkkkkYOYk",
  "kYOYYYkkYOYk",
  "kYOYYkkYYOYk",
  "kYYOYkYYOYYk",
  ".kYYOOOOYYk.",
  ".kkYYYYYYkk.",
  "...kkkkkk...",
];
export function drawToken(c, x, y, time, scale = 4) {
  // Gira achatando na horizontal.
  const squash = Math.abs(Math.cos(time * 3));
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(Math.max(0.15, squash), 1);
  sprite(c, TOKEN_ROWS, { k: C.black, Y: C.yellow, O: C.orange }, 0, 0, scale);
  c.restore();
}

export { sprite as drawArcadeSprite };
