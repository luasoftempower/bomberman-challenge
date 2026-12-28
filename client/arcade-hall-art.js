// Fliperama Volt, por dentro: pixel art desenhada no código com a mesma paleta e as
// mesmas regras da cidade e do laboratório (1 px = 1 unidade, contorno azul-marinho,
// luz de cima à esquerda, visão 3/4). A sala mede 16×10 tiles de 32 unidades.
// Fileira de máquinas no fundo (com o VOLT BLASTER no meio), a máquina de garra,
// o pinball, a máquina de fichas, o Pipo e um garoto jogando.
import { CITY_PALETTE as P } from "./city-art.js";

export const HALL_WIDTH = 512;
export const HALL_HEIGHT = 320;
export const HALL_FLOOR_TOP = 112;
const OUT = "#141829";
const FONT = "Silkscreen, monospace";

/** Lugares da sala (pés / pontos de interação). */
export const HALL_DOOR = Object.freeze({ x: 256, y: 308 });
export const HALL_SPAWN = Object.freeze({ x: 256, y: 270 });
export const HALL_KID = Object.freeze({ x: 318, y: 204 });
export const HALL_PLAYER_KID = Object.freeze({ x: 102, y: 174 });
export const HALL_BLASTER = Object.freeze({ x: 228, w: 60, baseY: 166, height: 120 });
export const HALL_BLASTER_SPOT = Object.freeze({ x: HALL_BLASTER.x + HALL_BLASTER.w / 2, y: HALL_BLASTER.baseY + 20 });
export const HALL_TOKENS = Object.freeze({ x: 30, w: 44, baseY: 296 });
export const HALL_TOKENS_SPOT = Object.freeze({ x: HALL_TOKENS.x + HALL_TOKENS.w + 22, y: HALL_TOKENS.baseY - 14 });

const rect = (c, color, x, y, w, h) => {
  if (w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
function outlined(c, color, x, y, w, h) {
  rect(c, OUT, x - 1, y - 1, w + 2, h + 2);
  rect(c, color, x, y, w, h);
}
function bevel(c, ramp, x, y, w, h, i = 1) {
  outlined(c, ramp[i + 1], x, y, w, h);
  rect(c, ramp[i + 2], x, y, w, 1);
  rect(c, ramp[i + 2], x, y, 1, h);
  rect(c, ramp[i], x, y + h - 1, w, 1);
  rect(c, ramp[i], x + w - 1, y + 1, 1, h - 1);
}
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  return { canvas, context };
}
function shadow(c, x, y, w, h = 6, alpha = 0.45) {
  c.fillStyle = `rgba(5,3,15,${alpha})`;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), h);
}

// ------------------------------------------------------------------ parede e chão

function drawWall(c) {
  // Parede roxa-escura com painéis acústicos e uma faixa de neon no rodapé.
  rect(c, "#140c2c", 0, 0, HALL_WIDTH, HALL_FLOOR_TOP);
  for (let x = 16; x < HALL_WIDTH - 16; x += 40) {
    rect(c, "#1c1240", x, 4, 38, 92);
    rect(c, "#26195a", x, 4, 38, 1);
    rect(c, "#0e0820", x + 38, 4, 2, 92);
    for (let y = 10; y < 92; y += 8) for (let dx = 4; dx < 36; dx += 8) rect(c, "#170f36", x + dx + ((y / 8) % 2) * 4, y, 2, 2);
  }
  rect(c, "#0a0618", 0, 96, HALL_WIDTH, 16);
  rect(c, P.magenta[1], 0, 100, HALL_WIDTH, 2);
  // Pôsteres de jogos (os desenhos ficam simples: o neon chama mais atenção).
  const poster = (x, y, ramp, glyph) => {
    outlined(c, ramp[1], x, y, 30, 40);
    rect(c, ramp[2], x + 2, y + 2, 26, 26);
    rect(c, OUT, x + 2, y + 30, 26, 8);
    for (let i = 0; i < 3; i += 1) rect(c, ramp[3], x + 5 + i * 8, y + 32, 6, 2);
    glyph(x + 15, y + 15);
  };
  poster(184, 10, P.cyan, (cx, cy) => { rect(c, P.yellow[3], cx - 2, cy - 9, 4, 18); rect(c, P.yellow[3], cx - 8, cy - 2, 16, 4); });
  poster(298, 10, P.orange, (cx, cy) => { outlined(c, P.red[2], cx - 7, cy - 7, 14, 14); rect(c, P.white[4], cx - 3, cy - 3, 3, 3); });
  // Laterais escuras.
  rect(c, "#0a0618", 0, 0, 14, HALL_HEIGHT);
  rect(c, "#0a0618", HALL_WIDTH - 14, 0, 14, HALL_HEIGHT);
  rect(c, "#1c1240", 14, HALL_FLOOR_TOP, 2, HALL_HEIGHT);
  rect(c, "#1c1240", HALL_WIDTH - 16, HALL_FLOOR_TOP, 2, HALL_HEIGHT);
}

function drawCarpet(c) {
  // Carpete de fliperama: azul-noite com confete de neon (raios, triângulos e rabiscos).
  rect(c, "#120e34", 16, HALL_FLOOR_TOP, HALL_WIDTH - 32, HALL_HEIGHT - HALL_FLOOR_TOP);
  for (let y = HALL_FLOOR_TOP; y < HALL_HEIGHT; y += 16) {
    for (let x = 16; x < HALL_WIDTH - 16; x += 16) {
      const h = hash(x, y);
      const ox = x + Math.floor(hash(y, x) * 10), oy = y + Math.floor(hash(x + 3, y) * 10);
      if (h < 0.18) { rect(c, P.magenta[2], ox, oy, 4, 1); rect(c, P.magenta[2], ox + 2, oy + 1, 4, 1); rect(c, P.magenta[2], ox + 4, oy + 2, 3, 1); }
      else if (h < 0.34) { rect(c, P.cyan[1], ox, oy + 2, 5, 1); rect(c, P.cyan[1], ox + 1, oy + 1, 3, 1); rect(c, P.cyan[1], ox + 2, oy, 1, 1); }
      else if (h < 0.44) { rect(c, P.yellow[1], ox, oy, 2, 2); rect(c, P.yellow[1], ox + 2, oy + 2, 2, 2); }
      else if (h < 0.5) { rect(c, P.lime[1], ox, oy, 1, 3); rect(c, P.lime[1], ox - 1, oy + 1, 3, 1); }
    }
  }
  // Sombra da parede e faixa da passarela até a porta.
  c.fillStyle = "rgba(5,3,15,.5)";
  c.fillRect(16, HALL_FLOOR_TOP, HALL_WIDTH - 32, 8);
  rect(c, "#0c0a26", 228, 214, 56, HALL_HEIGHT - 214);
  for (let y = 218; y < HALL_HEIGHT; y += 10) { rect(c, P.magenta[0], 232, y, 2, 4); rect(c, P.magenta[0], 278, y, 2, 4); }
  // Tapete da porta.
  outlined(c, "#1c1240", 220, 300, 72, 20);
  for (let x = 222; x < 290; x += 8) rect(c, P.magenta[1], x, 302, 4, 16);
}

// ------------------------------------------------------------------ máquinas

/**
 * Gabinete de fliperama visto de frente (com a lateral direita aparecendo, visão 3/4).
 * Devolve o retângulo da tela, onde o jogo "roda" a cada quadro.
 */
function drawCabinet(c, { x, w, baseY, height = 100, body, trim, big = false }) {
  const top = baseY - height;
  const side = big ? 8 : 6;
  shadow(c, x - 2, baseY - 3, w + side + 6, 7, 0.55);
  // Lateral (recuada) com a faixa da arte lateral.
  outlined(c, body[0], x + w, top + 6, side, height - 6);
  rect(c, trim[1], x + w + 2, top + 24, 2, height - 40);
  // Frente.
  bevel(c, body, x, top, w, height, 1);
  // Letreiro (marquise) iluminado.
  outlined(c, OUT, x + 3, top + 3, w - 6, big ? 18 : 14);
  rect(c, trim[2], x + 4, top + 4, w - 8, big ? 16 : 12);
  rect(c, trim[3], x + 4, top + 4, w - 8, 2);
  // Moldura da tela (bisel inclinado: mais escuro embaixo).
  const screenTop = top + (big ? 26 : 21);
  const screenH = big ? 44 : 36;
  outlined(c, "#07051a", x + 4, screenTop, w - 8, screenH);
  rect(c, "#1b1338", x + 4, screenTop, w - 8, 2);
  const screen = { x: x + 7, y: screenTop + 3, w: w - 14, h: screenH - 6 };
  rect(c, "#05030f", screen.x, screen.y, screen.w, screen.h);
  // Painel de controle saliente.
  const panelY = screenTop + screenH + 2;
  outlined(c, body[3], x - 2, panelY, w + 4, 8);
  rect(c, body[4], x - 2, panelY, w + 4, 2);
  rect(c, body[1], x - 2, panelY + 8, w + 4, 2);
  // Joystick (bolinha vermelha) e botões.
  rect(c, OUT, x + 9, panelY - 6, 2, 7);
  outlined(c, P.red[2], x + 7, panelY - 9, 6, 5);
  rect(c, P.red[4], x + 8, panelY - 9, 2, 2);
  const buttons = big ? [P.yellow, P.cyan, P.magenta] : [P.yellow, P.cyan];
  buttons.forEach((ramp, index) => {
    outlined(c, ramp[2], x + w - 10 - index * 8, panelY + 2, 5, 3);
    rect(c, ramp[4], x + w - 10 - index * 8, panelY + 2, 5, 1);
  });
  // Portinha das fichas com as duas entradas acesas.
  const doorY = panelY + 16;
  outlined(c, body[1], x + w / 2 - 9, doorY, 18, Math.min(22, baseY - doorY - 6));
  rect(c, P.orange[3], x + w / 2 - 6, doorY + 4, 3, 5);
  rect(c, P.orange[3], x + w / 2 + 3, doorY + 4, 3, 5);
  rect(c, OUT, x + w / 2 - 5, doorY + 5, 1, 3);
  rect(c, OUT, x + w / 2 + 4, doorY + 5, 1, 3);
  // Rodapé de metal.
  rect(c, OUT, x, baseY - 4, w, 4);
  return { screen, marquee: { x: x + 4, y: top + 4, w: w - 8, h: big ? 16 : 12 } };
}

const CABINETS = [
  { id: "astro", x: 30, w: 44, baseY: 160, body: P.glass, trim: P.cyan, game: "astro" },
  { id: "turbo", x: 82, w: 44, baseY: 160, body: P.red, trim: P.yellow, game: "turbo" },
  { id: "blaster", x: HALL_BLASTER.x, w: HALL_BLASTER.w, baseY: HALL_BLASTER.baseY, height: HALL_BLASTER.height, body: P.graphite, trim: P.yellow, game: "blaster", big: true },
  { id: "kraken", x: 350, w: 44, baseY: 160, body: P.lime, trim: P.lime, game: "kraken" },
  { id: "galaxy", x: 404, w: 44, baseY: 160, body: P.magenta, trim: P.magenta, game: "galaxy" },
];

function drawClaw(c) {
  // Máquina de garra: caixa de vidro com bichinhos de pelúcia (a garra se mexe a cada quadro).
  const x = 140, w = 60, baseY = 164, top = baseY - 104;
  shadow(c, x - 2, baseY - 3, w + 8, 7, 0.55);
  outlined(c, P.orange[0], x + w, top + 6, 6, 98);
  bevel(c, P.orange, x, top, w, 104, 1);
  outlined(c, P.yellow[2], x + 3, top + 3, w - 6, 12);
  rect(c, P.yellow[4], x + 3, top + 3, w - 6, 2);
  // Vidro.
  outlined(c, "#0d1c3a", x + 4, top + 18, w - 8, 56);
  c.fillStyle = "rgba(124,240,255,.12)";
  c.fillRect(x + 4, top + 18, w - 8, 56);
  // Pilha de pelúcias no fundo do vidro.
  const plush = [[x + 10, P.magenta], [x + 20, P.cyan], [x + 30, P.yellow], [x + 40, P.lime], [x + 15, P.orange], [x + 34, P.red]];
  plush.forEach(([px, ramp], index) => {
    const py = top + 62 - (index > 3 ? 8 : 0);
    outlined(c, ramp[2], px, py, 9, 9);
    rect(c, ramp[4], px + 1, py + 1, 3, 2);
    rect(c, OUT, px + 2, py + 4, 1, 1);
    rect(c, OUT, px + 6, py + 4, 1, 1);
  });
  rect(c, P.white[4], x + 7, top + 21, 2, 48);
  // Painel e saída do prêmio.
  outlined(c, P.orange[3], x - 2, top + 76, w + 4, 8);
  outlined(c, P.red[2], x + 10, top + 72, 6, 5);
  outlined(c, "#05030f", x + w - 22, top + 88, 16, 10);
  rect(c, OUT, x, baseY - 4, w, 4);
}

function drawPinball(c) {
  // Pinball (o "fliperama" de verdade): mesa inclinada vista de cima, com o encosto iluminado no fundo.
  const x = 392, y = 222, w = 92, h = 52;
  shadow(c, x + 2, y + h + 10, w, 6, 0.55);
  // Pés.
  for (const [lx, ly] of [[x + 4, y + h], [x + w - 8, y + h], [x + 4, y + 6], [x + w - 8, y + 6]]) outlined(c, P.metal[1], lx, ly, 4, 14);
  // Encosto (backbox) em pé, do lado esquerdo da mesa (a mesa fica de lado na sala).
  outlined(c, P.magenta[0], x - 4, y - 30, 22, h + 30);
  rect(c, P.magenta[1], x - 3, y - 29, 20, 2);
  outlined(c, "#05030f", x - 1, y - 24, 16, 30);
  // Corpo da mesa.
  bevel(c, P.magenta, x + 18, y, w - 18, h, 0);
  // Tampo de vidro com o campo de jogo.
  outlined(c, "#0b1d4a", x + 22, y + 4, w - 26, h - 10);
  // Bumpers.
  for (const [bx, by, ramp] of [[x + 44, y + 14, P.yellow], [x + 58, y + 26, P.cyan], [x + 44, y + 34, P.lime]]) {
    outlined(c, ramp[2], bx - 4, by - 4, 9, 9);
    rect(c, ramp[4], bx - 2, by - 3, 3, 2);
  }
  // Rampas e trilhos.
  rect(c, P.metal[3], x + 26, y + 8, 2, h - 18);
  rect(c, P.metal[3], x + 70, y + 8, 12, 2);
  // Flippers (à direita, perto de quem joga).
  outlined(c, P.white[3], x + w - 16, y + 12, 3, 10);
  outlined(c, P.white[3], x + w - 16, y + h - 22, 3, 10);
  // Frente com os botões.
  rect(c, P.magenta[3], x + w - 1, y + 4, 3, h - 8);
  rect(c, P.yellow[3], x + w + 1, y + 14, 2, 4);
  rect(c, P.yellow[3], x + w + 1, y + h - 18, 2, 4);
}

function drawTokenMachine(c) {
  // Máquina de fichas: troca moedas por fichas. O letreiro e as fichas brilham a cada quadro.
  const { x, w, baseY } = HALL_TOKENS;
  const top = baseY - 74;
  shadow(c, x - 2, baseY - 3, w + 8, 7, 0.55);
  outlined(c, P.metal[0], x + w, top + 6, 6, 68);
  bevel(c, P.metal, x, top, w, 74, 1);
  outlined(c, OUT, x + 4, top + 4, w - 8, 14);
  rect(c, "#3a0d2c", x + 5, top + 5, w - 10, 12);
  // Visor do preço.
  outlined(c, "#06120c", x + 8, top + 24, w - 16, 10);
  // Entrada das moedas e botão.
  outlined(c, P.graphite[1], x + 8, top + 40, 10, 12);
  rect(c, OUT, x + 12, top + 42, 2, 8);
  outlined(c, P.lime[2], x + w - 18, top + 42, 9, 9);
  rect(c, P.lime[4], x + w - 17, top + 43, 3, 2);
  // Bandeja das fichas.
  outlined(c, P.graphite[2], x + 6, top + 58, w - 12, 10);
  rect(c, OUT, x + 8, top + 60, w - 16, 6);
  rect(c, OUT, x, baseY - 4, w, 4);
}

function drawStool(c, x, y) {
  shadow(c, x - 8, y + 2, 18, 4);
  outlined(c, P.metal[2], x - 1, y - 12, 3, 14);
  outlined(c, P.red[2], x - 7, y - 16, 15, 5);
  rect(c, P.red[4], x - 6, y - 16, 12, 1);
}

function drawPlant(c) {
  shadow(c, 470, 300, 26, 5);
  bevel(c, P.graphite, 472, 284, 22, 18, 1);
  rect(c, P.cyan[2], 472, 286, 22, 2);
  const leaves = [[474, 258, 8, 26], [482, 250, 8, 34], [466, 266, 8, 20], [490, 262, 8, 22]];
  for (const [x, y, w, h] of leaves) {
    outlined(c, P.leaf[2], x, y, w, h);
    rect(c, P.leaf[4], x + 1, y + 1, 2, h - 4);
  }
}

function drawBench(c) {
  // Sofá baixo na lateral, onde a criançada espera a vez.
  shadow(c, 26, 214, 78, 6);
  bevel(c, P.magenta, 26, 192, 76, 12, 0);
  bevel(c, P.magenta, 24, 204, 80, 10, 1);
  for (let x = 32; x < 100; x += 18) rect(c, P.magenta[0], x, 196, 1, 8);
}

function furnitureCanvas(draw) {
  const { canvas, context } = makeCanvas(HALL_WIDTH, HALL_HEIGHT);
  const result = draw(context);
  return { canvas, result };
}

let roomCache = null;

/** Fundo (parede e carpete) e móveis da sala, desenhados uma vez só. */
export function hallRoomArt() {
  if (roomCache) return roomCache;
  const { canvas: background, context } = makeCanvas(HALL_WIDTH, HALL_HEIGHT);
  drawWall(context);
  drawCarpet(context);
  const furniture = [];
  const screens = {};
  for (const cab of CABINETS) {
    const { canvas, result } = furnitureCanvas((c) => drawCabinet(c, cab));
    screens[cab.id] = { ...result, game: cab.game };
    const width = cab.w + (cab.big ? 8 : 6);
    furniture.push({ id: cab.id, baseY: cab.baseY, canvas, blocker: { x: cab.x - 2, y: cab.baseY - 22, w: width + 4, h: 22 } });
  }
  furniture.push(
    { id: "claw", baseY: 164, canvas: furnitureCanvas(drawClaw).canvas, blocker: { x: 138, y: 142, w: 70, h: 22 } },
    { id: "pinball", baseY: 290, canvas: furnitureCanvas(drawPinball).canvas, blocker: { x: 386, y: 216, w: 104, h: 76 } },
    { id: "tokens", baseY: HALL_TOKENS.baseY, canvas: furnitureCanvas(drawTokenMachine).canvas, blocker: { x: HALL_TOKENS.x - 2, y: HALL_TOKENS.baseY - 26, w: HALL_TOKENS.w + 10, h: 26 } },
    { id: "stool", baseY: 178, canvas: furnitureCanvas((c) => drawStool(c, HALL_PLAYER_KID.x + 2, 178)).canvas, blocker: { x: HALL_PLAYER_KID.x - 12, y: 166, w: 26, h: 14 } },
    { id: "bench", baseY: 214, canvas: furnitureCanvas(drawBench).canvas, blocker: { x: 24, y: 196, w: 80, h: 20 } },
    { id: "plant", baseY: 302, canvas: furnitureCanvas(drawPlant).canvas, blocker: { x: 466, y: 286, w: 30, h: 18 } },
  );
  roomCache = { background, furniture, screens };
  return roomCache;
}

// ------------------------------------------------------------------ telas e luzes (a cada quadro)

const MARQUEE_TEXT = { astro: "ASTRO", turbo: "TURBO", blaster: "VOLT BLASTER", kraken: "KRAKEN", galaxy: "GALAXY" };

function drawScreenGame(c, game, s, time) {
  rect(c, "#05030f", s.x, s.y, s.w, s.h);
  const t = time;
  if (game === "astro") {
    // Naves descendo e a navinha atirando.
    for (let i = 0; i < 8; i += 1) rect(c, "#6c64a8", s.x + hash(i, 1) * s.w, s.y + ((hash(i, 2) * s.h + t * 20) % s.h), 1, 1);
    const sway = Math.round(Math.sin(t * 1.5) * 4);
    for (let row = 0; row < 2; row += 1) for (let col = 0; col < 4; col += 1) {
      rect(c, row ? P.lime[2] : P.magenta[3], s.x + 4 + col * 7 + sway, s.y + 4 + row * 6, 4, 3);
    }
    const shipX = s.x + s.w / 2 + Math.round(Math.sin(t * 2.2) * 10);
    rect(c, P.cyan[3], shipX - 3, s.y + s.h - 5, 7, 3);
    rect(c, P.cyan[3], shipX - 1, s.y + s.h - 7, 3, 2);
    rect(c, P.yellow[3], shipX, s.y + s.h - 8 - ((t * 60) % (s.h - 8)), 1, 3);
    return;
  }
  if (game === "turbo") {
    // Pista de corrida em perspectiva.
    rect(c, "#123a24", s.x, s.y + 8, s.w, s.h - 8);
    rect(c, "#1a4a8a", s.x, s.y, s.w, 8);
    for (let i = 0; i < s.h - 8; i += 2) {
      const half = 3 + i * 0.6;
      rect(c, "#3b4566", s.x + s.w / 2 - half, s.y + 8 + i, half * 2, 2);
      if (Math.floor(i / 4 + t * 10) % 2) rect(c, P.white[3], s.x + s.w / 2 - 0.5, s.y + 8 + i, 1, 2);
      rect(c, Math.floor(i / 3 + t * 12) % 2 ? P.red[2] : P.white[4], s.x + s.w / 2 - half - 1, s.y + 8 + i, 1, 2);
    }
    rect(c, P.red[3], s.x + s.w / 2 - 4 + Math.round(Math.sin(t * 3) * 5), s.y + s.h - 6, 8, 4);
    return;
  }
  if (game === "kraken") {
    // Mar com tentáculos subindo.
    rect(c, "#0d3a78", s.x, s.y, s.w, s.h);
    for (let i = 0; i < 3; i += 1) {
      const tx = s.x + 6 + i * 10, rise = Math.round((Math.sin(t * 2 + i * 2) + 1) * 6);
      rect(c, P.magenta[2], tx, s.y + s.h - 6 - rise, 3, rise + 6);
      rect(c, P.magenta[4], tx, s.y + s.h - 6 - rise, 3, 1);
    }
    rect(c, P.wood[3], s.x + s.w / 2 - 5, s.y + 6 + Math.round(Math.sin(t * 2) * 1), 10, 3);
    return;
  }
  if (game === "galaxy") {
    // Espiral de pontinhos girando.
    for (let i = 0; i < 18; i += 1) {
      const angle = t * 1.6 + i * 0.7, radius = i * 0.75;
      rect(c, i % 3 ? P.magenta[3] : P.yellow[3], s.x + s.w / 2 + Math.cos(angle) * radius, s.y + s.h / 2 + Math.sin(angle) * radius * 0.8, 2, 2);
    }
    return;
  }
  // VOLT BLASTER: modo de demonstração (logo, glitches marchando e "INSIRA FICHA").
  const cycle = t % 6;
  if (cycle < 3) {
    for (let y = s.y + s.h - 10; y < s.y + s.h; y += 3) rect(c, "rgba(255,79,163,.55)", s.x, y, s.w, 1);
    c.save();
    c.font = `700 8px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = P.cyan[3];
    c.fillText("VOLT", s.x + s.w / 2, s.y + 8);
    c.fillStyle = P.magenta[3];
    c.fillText("BLASTER", s.x + s.w / 2, s.y + 17);
    if (Math.floor(t * 2) % 2) { c.font = `700 5px ${FONT}`; c.fillStyle = P.yellow[3]; c.fillText("INSERT COIN", s.x + s.w / 2, s.y + s.h - 6); }
    c.restore();
    return;
  }
  // Glitches correndo pelo labirintinho.
  for (let gx = s.x + 3; gx < s.x + s.w - 3; gx += 8) for (let gy = s.y + 4; gy < s.y + s.h - 2; gy += 8) rect(c, "#0d7f9c", gx, gy, 3, 3);
  const colors = [P.magenta[3], P.yellow[3], "#c38bff"];
  for (let i = 0; i < 3; i += 1) {
    const gx = s.x + ((t * 18 + i * 14) % s.w), gy = s.y + 8 + i * 8;
    rect(c, colors[i], gx - 2, gy - 2, 5, 4);
  }
  rect(c, P.white[4], s.x + s.w - 10 - ((t * 10) % 20), s.y + s.h - 8, 3, 4);
}

function glow(c, x, y, r, color, alpha) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color.replace("ALPHA", alpha));
  gradient.addColorStop(1, color.replace("ALPHA", 0));
  c.fillStyle = gradient;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Neon da parede, piso iluminado pelas telas e placa do recorde (atrás dos móveis). */
export function drawHallWallEffects(c, time, { record = "", recordHolder = "" } = {}) {
  const flick = hash(Math.floor(time * 9), 3) > 0.94;
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const cab of CABINETS) glow(c, cab.x + cab.w / 2, cab.baseY + 10, cab.big ? 60 : 44, cab.big ? "rgba(255,225,77,ALPHA)" : "rgba(79,243,255,ALPHA)", cab.big ? 0.16 : 0.08);
  glow(c, 440, 250, 70, "rgba(255,79,163,ALPHA)", 0.1);
  glow(c, 52, 250, 50, "rgba(95,224,124,ALPHA)", 0.08);
  c.restore();
  // Letreiro principal "FLIPERAMA VOLT" (pisca de leve, como neon de verdade).
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 15px ${FONT}`;
  const neon = (label, x, y, color, glowColor) => {
    c.shadowColor = glowColor;
    c.shadowBlur = 8;
    c.fillStyle = color;
    c.fillText(label, x, y);
    c.shadowBlur = 0;
  };
  if (!flick) neon("FLIPERAMA", 100, 30, "#ffd2f0", "#ff4fa3");
  neon("VOLT", 90, 50, "#e2ffff", "#25c4ea");
  rect(c, P.yellow[3], 120, 42, 3, 7);
  rect(c, P.yellow[3], 117, 48, 7, 2);
  rect(c, P.yellow[3], 118, 50, 3, 6);
  // Placa do recorde em cima do VOLT BLASTER.
  const bx = HALL_BLASTER.x - 8, by = 10, bw = HALL_BLASTER.w + 22;
  outlined(c, "#05030f", bx, by, bw, 30);
  rect(c, P.yellow[2], bx, by, bw, 2);
  c.font = `700 6px ${FONT}`;
  c.fillStyle = Math.floor(time * 2) % 2 ? P.yellow[3] : P.orange[3];
  c.fillText("HI-SCORE", bx + bw / 2, by + 9);
  c.font = `700 8px ${FONT}`;
  c.fillStyle = "#e2ffff";
  c.fillText(`${recordHolder} ${record}`, bx + bw / 2, by + 21);
  // Neon "INSERT COIN" do lado direito.
  c.font = `700 11px ${FONT}`;
  if (Math.floor(time * 1.5) % 2) neon("INSERT COIN", 424, 22, "#fff5c4", "#f0c238");
  c.font = `700 8px ${FONT}`;
  neon("HIGH SCORE ZONE", 424, 42, "#ffd2f0", "#d548b2");
  c.restore();
  // LED do rodapé correndo.
  for (let x = 0; x < HALL_WIDTH; x += 12) {
    const on = Math.floor(x / 12 + time * 8) % 4 === 0;
    rect(c, on ? P.magenta[4] : P.magenta[1], x, 100, 6, 2);
  }
}

/** Telas e letreiros das máquinas (desenhados por cima do móvel de cada uma). */
export function drawHallFurnitureEffects(c, id, time, { tokens = 0 } = {}) {
  const room = hallRoomArt();
  const cab = room.screens[id];
  if (cab) {
    drawScreenGame(c, cab.game, cab.screen, time + id.length);
    // Brilho do vidro e linhas de varredura.
    for (let y = cab.screen.y; y < cab.screen.y + cab.screen.h; y += 2) rect(c, "rgba(5,3,15,.35)", cab.screen.x, y, cab.screen.w, 1);
    rect(c, "rgba(255,255,255,.12)", cab.screen.x + 1, cab.screen.y + 1, 4, cab.screen.h - 4);
    const m = cab.marquee;
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 ${id === "blaster" ? 7 : 6}px ${FONT}`;
    c.fillStyle = OUT;
    c.fillText(MARQUEE_TEXT[id], m.x + m.w / 2 + 1, m.y + m.h / 2 + 1);
    c.fillStyle = id === "blaster" ? (Math.floor(time * 3) % 2 ? "#ffffff" : P.yellow[4]) : "#ffffff";
    c.fillText(MARQUEE_TEXT[id], m.x + m.w / 2, m.y + m.h / 2);
    c.restore();
    if (id === "blaster") {
      // Lampadinhas correndo em volta do letreiro da máquina do recorde.
      const lights = 14;
      for (let i = 0; i < lights; i += 1) {
        const on = (i + Math.floor(time * 10)) % 3 === 0;
        const lx = m.x + (i / (lights - 1)) * (m.w - 2);
        rect(c, on ? P.yellow[4] : P.orange[1], lx, m.y - 2, 2, 2);
        rect(c, on ? P.yellow[4] : P.orange[1], lx, m.y + m.h, 2, 2);
      }
    }
    return;
  }
  if (id === "claw") {
    // A garra passeia de um lado para o outro e desce de vez em quando.
    const x = 140, top = 60;
    const cx = x + 14 + Math.round((Math.sin(time * 0.9) + 1) * 15);
    const drop = Math.max(0, Math.sin(time * 0.45)) ** 6 * 26;
    rect(c, P.metal[3], x + 6, top + 20, 48, 2);
    rect(c, P.metal[4], cx, top + 22, 1, 6 + drop);
    rect(c, P.metal[4], cx - 3, top + 28 + drop, 7, 2);
    rect(c, P.metal[4], cx - 4, top + 30 + drop, 2, 4);
    rect(c, P.metal[4], cx + 3, top + 30 + drop, 2, 4);
    c.save();
    c.font = `700 6px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = Math.floor(time * 2) % 2 ? "#05030f" : P.red[1];
    c.fillText("PRÊMIOS", x + 30, top + 9);
    c.restore();
    return;
  }
  if (id === "pinball") {
    // Bolinha quicando entre os bumpers e luzes do encosto.
    const x = 392, y = 222;
    const bx = x + 30 + Math.abs(((time * 46) % 104) - 52), by = y + 8 + Math.abs(((time * 31) % 64) - 32);
    rect(c, P.white[4], Math.min(x + 82, bx), Math.min(y + 36, by), 3, 3);
    for (let i = 0; i < 4; i += 1) rect(c, (i + Math.floor(time * 6)) % 4 === 0 ? P.yellow[4] : P.magenta[1], x + 1 + (i % 2) * 7, y - 20 + Math.floor(i / 2) * 12, 5, 8);
    return;
  }
  if (id === "tokens") {
    const { x, w, baseY } = HALL_TOKENS;
    const top = baseY - 74;
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 6px ${FONT}`;
    c.fillStyle = Math.floor(time * 2) % 2 ? "#ff86d6" : "#ffd2f0";
    c.fillText("FICHAS", x + w / 2, top + 11);
    c.font = `700 6px ${FONT}`;
    c.fillStyle = P.lime[3];
    c.fillText("10 ¢", x + w / 2, top + 29);
    c.restore();
    // Fichas na bandeja (uma para cada ficha que o jogador tem guardada, até 4).
    for (let i = 0; i < Math.min(4, tokens); i += 1) {
      rect(c, P.yellow[3], x + 10 + i * 7, top + 61, 5, 3);
      rect(c, P.yellow[4], x + 10 + i * 7, top + 61, 5, 1);
    }
    if (Math.floor(time * 3) % 2) rect(c, P.lime[4], x + w - 17, top + 43, 3, 2);
  }
}

// ------------------------------------------------------------------ Pipo, o garoto do fliperama

const KID_ROWS = [
  "...kkkkkk...",
  "..kOOOOOOk..",
  ".kOOyOOOOOk.",
  ".kOOOOOOOOk.",
  "kkkkkkkkkkk.",
  ".kHsssssssk.",
  ".kssEsssEsk.",
  ".ksfsssssfk.",
  ".kssssmsssk.",
  "..kssssssk..",
  "..kkGGGGkk..",
  ".kGGGWWGGGk.",
  "kGGGGWWGGGGk",
  "kGkGGGGGGkGk",
  "kskGGGGGGksk",
  ".kkGGGGGGkk.",
  "..kBBBBBBk..",
  "..kBBkkBBk..",
  "..kBk..kBk..",
  ".kWWk..kWWk.",
  ".kkkk..kkkk.",
];
const KID_COLORS = {
  k: OUT, O: "#ff8f3d", y: "#ffe073", H: "#6a3c28", s: "#f0b88a", E: OUT, f: "#c8744a", m: "#a84a50",
  G: "#2fa356", W: "#f8fbff", B: "#2d5a9a",
};
/** Rosto do Pipo para o retrato da caixa de diálogo. */
export const KID_FACE = Object.freeze({ rows: KID_ROWS.slice(0, 11), colors: KID_COLORS });

// Garoto jogando no TURBO, de costas para a sala (boné azul, moletom roxo).
const BACK_KID_ROWS = [
  "...kkkkkk...",
  "..kCCCCCCk..",
  ".kCCCCCCCCk.",
  ".kCCCCCCCCk.",
  ".kHHHHHHHHk.",
  ".kHHHHHHHHk.",
  "..kHHHHHHk..",
  "..kkVVVVkk..",
  ".kVVVVVVVVk.",
  "kVVVVVVVVVVk",
  "kVkVVVVVVkVk",
  "kVkVVVVVVkVk",
  ".kkVVVVVVkk.",
  "..kBBBBBBk..",
  "..kBBkkBBk..",
];
const BACK_KID_COLORS = { k: OUT, C: "#25c4ea", H: "#2e2235", V: "#7a3aa8", B: "#2d5a9a" };

const spriteCache = new Map();
function spriteCanvas(name, rows, colors) {
  if (spriteCache.has(name)) return spriteCache.get(name);
  const scale = 2;
  const { canvas, context } = makeCanvas(rows[0].length * scale, rows.length * scale);
  rows.forEach((row, y) => [...row].forEach((cell, x) => {
    if (colors[cell]) rect(context, colors[cell], x * scale, y * scale, scale, scale);
  }));
  spriteCache.set(name, canvas);
  return canvas;
}

/** Desenha o Pipo com os pés em (x, y): masca chiclete, fala gesticulando e chama atenção com um "!". */
export function drawKid(c, x, y, time, { talking = false, attention = false, cheering = false } = {}) {
  const sprite = spriteCanvas("kid", KID_ROWS, KID_COLORS);
  const hop = cheering ? (Math.floor(time * 6) % 2 ? 4 : 0) : Math.floor(time * 1.8) % 2;
  const left = Math.round(x - sprite.width / 2), top = Math.round(y - sprite.height - hop);
  c.fillStyle = "rgba(5,3,15,.45)";
  c.beginPath();
  c.ellipse(x, y, 11, 3, 0, 0, Math.PI * 2);
  c.fill();
  c.drawImage(sprite, left, top);
  if (talking && Math.floor(time * 8) % 2) rect(c, "#f0b88a", left + 12, top + 16, 2, 2);
  else if (!talking) {
    // Chiclete: a bola cresce e estoura.
    const cycle = time % 4;
    if (cycle < 1.6) {
      const r = 1 + Math.floor(cycle * 2.5);
      outlined(c, "#ff86d6", left + 13 - r, top + 16 - r, r * 2, r * 2);
      rect(c, "#ffd2f0", left + 13 - r + 1, top + 16 - r + 1, 1, 1);
    } else if (cycle < 1.75) {
      rect(c, "#ff86d6", left + 9, top + 15, 8, 2);
    }
  }
  if (talking || cheering) {
    // Braço levantado (contando vantagem ou comemorando).
    const lift = Math.floor(time * 4) % 2 ? 2 : 0;
    rect(c, OUT, left + 22, top + 16 - lift, 5, 12);
    rect(c, "#2fa356", left + 23, top + 20 - lift, 3, 7);
    rect(c, "#f0b88a", left + 23, top + 17 - lift, 3, 3);
  }
  if (attention) {
    const bounce = Math.floor(time * 4) % 2 ? -2 : 0;
    const bx = x - 7, by = top - 22 + bounce;
    outlined(c, "#fff5c4", bx, by, 14, 16);
    rect(c, "#fff5c4", bx + 5, by + 16, 4, 3);
    rect(c, "#e04a50", bx + 6, by + 3, 2, 7);
    rect(c, "#e04a50", bx + 6, by + 12, 2, 2);
  }
}

/** O garoto que joga no TURBO, de costas, se mexendo junto com o jogo. */
export function drawPlayingKid(c, x, y, time) {
  const sprite = spriteCanvas("back-kid", BACK_KID_ROWS, BACK_KID_COLORS);
  const lean = Math.round(Math.sin(time * 3) * 1.5);
  const left = Math.round(x - sprite.width / 2 + lean), top = Math.round(y - sprite.height - 16);
  c.drawImage(sprite, left, top);
  // Mãos no controle, sacudindo.
  const shake = Math.floor(time * 10) % 2;
  rect(c, "#f0b88a", left + 2, top + 18 - shake, 3, 3);
  rect(c, "#f0b88a", left + 19, top + 18 - (1 - shake), 3, 3);
}

/** Ficha do fliperama em pixel art (ícone do HUD e da caixa de compra). */
export const TOKEN_ICON = Object.freeze({
  rows: [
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
  ],
  colors: { k: "#0a0f1c", Y: "#ffd24d", O: "#ff8f3d" },
});

