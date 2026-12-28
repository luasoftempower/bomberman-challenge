// Laboratório da Dra. Íris Volta, por dentro: pixel art desenhada no código com a
// mesma paleta e as mesmas regras da cidade (city-art.js): 1 pixel da arte = 1
// unidade, contorno azul-marinho, luz vindo de cima à esquerda, visão 3/4.
// A sala mede 16×10 tiles de 32 unidades; tudo aqui usa essas coordenadas.
import { CITY_PALETTE as P } from "./city-art.js";

export const LAB_WIDTH = 512;
export const LAB_HEIGHT = 320;
export const LAB_FLOOR_TOP = 116;
const OUT = "#141829";

/** Onde a cientista fica (pés) e por onde se entra/sai. */
export const LAB_SCIENTIST = Object.freeze({ x: 256, y: 204 });
export const LAB_SPAWN = Object.freeze({ x: 256, y: 268 });
export const LAB_DOOR = Object.freeze({ x: 256, y: 308 });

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

// ------------------------------------------------------------------ parede e chão

function drawFlask(c, x, y, liquid, tall = false) {
  const h = tall ? 14 : 10;
  outlined(c, P.white[3], x + 2, y - h - 4, 3, 5);
  outlined(c, P.white[2], x, y - h, 7, h);
  rect(c, liquid[2], x, y - h + 4, 7, h - 4);
  rect(c, liquid[3], x, y - h + 4, 7, 1);
  rect(c, P.white[4], x + 1, y - h + 1, 1, h - 3);
}

function drawWall(c) {
  // Parede de painéis de grafite, com faixa de LED no rodapé.
  rect(c, P.graphite[2], 0, 0, LAB_WIDTH, LAB_FLOOR_TOP);
  for (let x = 16; x < LAB_WIDTH - 16; x += 64) {
    rect(c, P.graphite[3], x, 6, 62, 92);
    rect(c, P.graphite[4], x, 6, 62, 1);
    rect(c, P.graphite[1], x + 62, 6, 2, 92);
    for (const ry of [24, 60]) { rect(c, P.metal[1], x + 4, ry, 2, 2); rect(c, P.metal[1], x + 56, ry, 2, 2); }
  }
  rect(c, P.metal[1], 0, 98, LAB_WIDTH, 14);
  rect(c, P.metal[2], 0, 98, LAB_WIDTH, 2);
  rect(c, P.cyan[1], 0, 104, LAB_WIDTH, 2);
  rect(c, P.graphite[0], 0, 112, LAB_WIDTH, 4);

  // Prateleiras com frascos e livros (em cima da bancada da esquerda).
  for (const sy of [34, 66]) {
    bevel(c, P.wood, 26, sy, 140, 5, 1);
    rect(c, P.graphite[1], 27, sy + 6, 138, 2);
  }
  const liquids = [P.magenta, P.lime, P.cyan, P.yellow, P.orange];
  for (let i = 0; i < 6; i += 1) drawFlask(c, 34 + i * 21, 34, liquids[i % liquids.length], i % 2 === 0);
  const books = [P.red, P.cyan, P.yellow, P.lime, P.magenta, P.orange, P.glass];
  for (let i = 0, bx = 32; i < 11; i += 1) {
    const ramp = books[i % books.length];
    const w = 6 + Math.floor(hash(i, 3) * 4), h = 16 + Math.floor(hash(i, 7) * 8);
    outlined(c, ramp[2], bx, 66 - h, w, h);
    rect(c, ramp[3], bx, 66 - h, 1, h);
    rect(c, ramp[4], bx + 1, 66 - h + 4, w - 2, 1);
    bx += w + 2;
  }

  // Telão central (o desenho que pisca é feito a cada quadro).
  bevel(c, P.metal, 196, 10, 124, 80, 0);
  rect(c, P.glass[0], 202, 16, 112, 68);

  // Janela com o céu noturno de Ampéria e as torres ao longe.
  bevel(c, P.metal, 338, 16, 76, 64, 1);
  rect(c, P.glass[0], 342, 20, 68, 56);
  rect(c, P.glass[1], 342, 52, 68, 24);
  for (let i = 0; i < 14; i += 1) rect(c, P.white[4], 344 + hash(i, 1) * 64, 22 + hash(i, 2) * 26, 1, 1);
  const towers = [[346, 30, 10], [358, 18, 12], [372, 36, 9], [383, 24, 14], [399, 32, 9]];
  for (const [tx, th, tw] of towers) {
    rect(c, P.graphite[1], tx, 76 - th, tw, th);
    for (let wy = 76 - th + 3; wy < 74; wy += 5) for (let wx = tx + 2; wx < tx + tw - 2; wx += 4) if (hash(wx, wy) > 0.45) rect(c, P.lit[3], wx, wy, 2, 2);
  }
  rect(c, P.metal[3], 375, 20, 2, 56);
  rect(c, P.metal[3], 342, 47, 68, 2);
  rect(c, "rgba(255,255,255,.12)", 344, 22, 10, 20);

  // Laterais mais escuras.
  rect(c, P.graphite[0], 0, 0, 14, LAB_HEIGHT);
  rect(c, P.graphite[0], LAB_WIDTH - 14, 0, 14, LAB_HEIGHT);
  rect(c, P.graphite[1], 14, LAB_FLOOR_TOP, 2, LAB_HEIGHT);
  rect(c, P.graphite[1], LAB_WIDTH - 16, LAB_FLOOR_TOP, 2, LAB_HEIGHT);
}

function drawFloor(c) {
  // Piso de placas metálicas escuras com rejunte e um trilho de energia até o gerador.
  for (let y = LAB_FLOOR_TOP; y < LAB_HEIGHT; y += 32) {
    for (let x = 16; x < LAB_WIDTH - 16; x += 32) {
      const dark = ((x - 16) / 32 + (y - LAB_FLOOR_TOP) / 32) % 2;
      rect(c, dark ? P.graphite[3] : P.graphite[4], x, y, 32, 32);
      rect(c, P.metal[0], x, y, 32, 1);
      rect(c, P.metal[0], x, y, 1, 32);
      if (hash(x, y) > 0.6) rect(c, P.metal[1], x + 6 + hash(y, x) * 18, y + 8 + hash(x + 1, y) * 16, 2, 2);
    }
  }
  // Sombra da parede no chão.
  c.fillStyle = "rgba(10,14,40,.35)";
  c.fillRect(16, LAB_FLOOR_TOP, LAB_WIDTH - 32, 8);
  // Trilho de energia do centro da sala até o gerador.
  rect(c, P.cyan[0], 300, 236, 156, 4);
  rect(c, P.cyan[0], 452, 194, 4, 46);
  // Tapete de saída com faixas de perigo.
  outlined(c, P.graphite[1], 216, 298, 80, 22);
  for (let x = 218; x < 294; x += 8) rect(c, P.yellow[2], x, 300, 4, 18);
}

// ------------------------------------------------------------------ móveis (cada um com a sua base para a profundidade)

function furnitureCanvas(draw) {
  const { canvas, context } = makeCanvas(LAB_WIDTH, LAB_HEIGHT);
  draw(context);
  return canvas;
}

function drawBench(c) {
  // Bancada da esquerda com microscópio, béqueres e um caderno.
  c.fillStyle = "rgba(10,14,40,.4)";
  c.fillRect(26, 172, 152, 6);
  bevel(c, P.white, 24, 124, 152, 18, 1);
  bevel(c, P.metal, 24, 142, 152, 30, 1);
  for (let x = 30; x < 170; x += 48) {
    outlined(c, P.metal[2], x, 148, 42, 18);
    rect(c, P.metal[4], x + 16, 155, 10, 2);
  }
  // Microscópio.
  outlined(c, P.graphite[3], 40, 118, 16, 4);
  outlined(c, P.graphite[4], 46, 102, 5, 16);
  outlined(c, P.metal[4], 44, 98, 9, 5);
  rect(c, P.cyan[3], 47, 112, 3, 2);
  // Béqueres coloridos.
  drawFlask(c, 74, 122, P.lime, true);
  drawFlask(c, 88, 122, P.magenta);
  drawFlask(c, 100, 122, P.cyan, true);
  // Caderno aberto.
  outlined(c, P.white[4], 124, 114, 34, 8);
  rect(c, P.white[2], 140, 114, 2, 8);
  for (let y = 116; y < 121; y += 2) { rect(c, P.glass[3], 127, y, 10, 1); rect(c, P.glass[3], 145, y, 10, 1); }
}

function drawDesk(c) {
  // Escrivaninha da cientista, encostada no telão, com o computador e papéis.
  c.fillStyle = "rgba(10,14,40,.4)";
  c.fillRect(198, 160, 124, 6);
  bevel(c, P.wood, 196, 116, 124, 14, 1);
  bevel(c, P.wood, 196, 130, 124, 30, 0);
  outlined(c, P.wood[1], 204, 136, 44, 18);
  outlined(c, P.wood[1], 268, 136, 44, 18);
  rect(c, P.yellow[2], 224, 144, 4, 2);
  rect(c, P.yellow[2], 288, 144, 4, 2);
  // Teclado e papéis.
  outlined(c, P.graphite[3], 236, 118, 44, 6);
  for (let x = 238; x < 278; x += 4) rect(c, P.metal[3], x, 120, 2, 2);
  outlined(c, P.white[4], 206, 116, 20, 10);
  rect(c, P.red[2], 209, 119, 10, 2);
  outlined(c, P.white[3], 292, 117, 18, 9);
  // Caneca de café.
  outlined(c, P.red[2], 298, 108, 7, 8);
  rect(c, P.red[3], 298, 108, 7, 1);
}

function drawGenerator(c) {
  // Gerador de Tesla num tubo de vidro (os raios lá dentro piscam a cada quadro).
  c.fillStyle = "rgba(10,14,40,.45)";
  c.beginPath();
  c.ellipse(456, 190, 40, 8, 0, 0, Math.PI * 2);
  c.fill();
  bevel(c, P.metal, 420, 158, 72, 32, 0);
  rect(c, P.yellow[2], 424, 178, 64, 3);
  for (let x = 426; x < 488; x += 8) rect(c, P.graphite[1], x, 178, 4, 3);
  outlined(c, P.metal[2], 428, 150, 56, 8);
  // Vidro.
  outlined(c, P.glass[1], 432, 46, 48, 104);
  c.fillStyle = "rgba(124,240,255,.18)";
  c.fillRect(432, 46, 48, 104);
  rect(c, P.white[4], 436, 50, 3, 90);
  rect(c, P.cyan[1], 476, 50, 2, 96);
  // Bobina dentro do tubo.
  for (let y = 70; y < 146; y += 6) { rect(c, P.orange[2], 448, y, 16, 3); rect(c, P.orange[3], 448, y, 16, 1); }
  outlined(c, P.metal[4], 450, 60, 12, 10);
  // Tampa com a esfera.
  bevel(c, P.metal, 424, 34, 64, 12, 1);
  outlined(c, P.cyan[3], 449, 20, 14, 14);
  rect(c, P.cyan[4], 451, 22, 4, 4);
}

function drawHoloTable(c) {
  // Mesa holográfica com a maquete de Ampéria girando em cima.
  c.fillStyle = "rgba(10,14,40,.4)";
  c.beginPath();
  c.ellipse(128, 250, 30, 6, 0, 0, Math.PI * 2);
  c.fill();
  bevel(c, P.metal, 104, 230, 48, 18, 1);
  rect(c, P.cyan[2], 108, 230, 40, 3);
  rect(c, P.cyan[3], 108, 230, 40, 1);
  outlined(c, P.graphite[2], 112, 248, 32, 2);
}

function drawPlant(c) {
  c.fillStyle = "rgba(10,14,40,.4)";
  c.fillRect(30, 300, 28, 5);
  bevel(c, P.orange, 32, 284, 24, 18, 0);
  const leaves = [[34, 258, 10, 26], [44, 248, 10, 36], [26, 266, 10, 20], [52, 262, 10, 22]];
  for (const [x, y, w, h] of leaves) {
    outlined(c, P.leaf[2], x, y, w, h);
    rect(c, P.leaf[4], x + 1, y + 1, 2, h - 4);
  }
}

function drawCrates(c) {
  c.fillStyle = "rgba(10,14,40,.4)";
  c.fillRect(428, 300, 66, 5);
  const crate = (x, y, w, h, ramp) => {
    bevel(c, ramp, x, y, w, h, 1);
    rect(c, ramp[1], x + 3, y + 3, w - 6, 1);
    rect(c, ramp[1], x + 3, y + h - 4, w - 6, 1);
    rect(c, P.yellow[2], x + w / 2 - 6, y + h / 2 - 2, 12, 4);
  };
  crate(430, 268, 30, 32, P.wood);
  crate(462, 272, 28, 28, P.metal);
  crate(440, 240, 26, 26, P.wood);
}

let roomCache = null;

/** Fundo (parede e chão) e móveis da sala, desenhados uma vez só. */
export function labRoomArt() {
  if (roomCache) return roomCache;
  const { canvas: background, context } = makeCanvas(LAB_WIDTH, LAB_HEIGHT);
  drawWall(context);
  drawFloor(context);
  const furniture = [
    { id: "bench", baseY: 172, canvas: furnitureCanvas(drawBench), blocker: { x: 24, y: 128, w: 152, h: 46 } },
    { id: "desk", baseY: 160, canvas: furnitureCanvas(drawDesk), blocker: { x: 196, y: 116, w: 124, h: 46 } },
    { id: "generator", baseY: 190, canvas: furnitureCanvas(drawGenerator), blocker: { x: 420, y: 150, w: 72, h: 42 } },
    { id: "holo", baseY: 250, canvas: furnitureCanvas(drawHoloTable), blocker: { x: 104, y: 232, w: 48, h: 18 } },
    { id: "plant", baseY: 302, canvas: furnitureCanvas(drawPlant), blocker: { x: 28, y: 284, w: 30, h: 20 } },
    { id: "crates", baseY: 300, canvas: furnitureCanvas(drawCrates), blocker: { x: 428, y: 252, w: 64, h: 50 } },
  ];
  roomCache = { background, furniture };
  return roomCache;
}

/** Brilhos animados: telão com o alerta da Grande Bobina, raios do gerador e o holograma. */
export function drawLabEffects(c, time, layer) {
  const blink = Math.floor(time * 2) % 2 === 0;
  if (layer === "wall") {
    // Telão: esquema da Grande Bobina, barra de energia subindo e alerta vermelho.
    rect(c, P.glass[0], 202, 16, 112, 68);
    for (let y = 18; y < 84; y += 4) rect(c, "rgba(124,240,255,.06)", 202, y, 112, 1);
    rect(c, P.cyan[2], 252, 30, 12, 40);
    for (let y = 34; y < 68; y += 6) rect(c, P.cyan[3], 248, y, 20, 2);
    rect(c, P.yellow[3], 254, 22, 8, 8);
    const level = 0.62 + 0.3 * Math.abs(Math.sin(time * 0.9));
    outlined(c, P.graphite[1], 214, 28, 10, 44);
    rect(c, level > 0.85 ? P.red[2] : P.yellow[2], 214, 28 + 44 * (1 - level), 10, 44 * level);
    for (let i = 0; i < 4; i += 1) rect(c, P.lime[2], 278, 30 + i * 9, 24 - ((i * 7 + Math.floor(time * 3)) % 14), 3);
    if (blink) {
      rect(c, P.red[2], 206, 74, 104, 8);
      for (let x = 210; x < 306; x += 10) rect(c, P.red[4], x, 77, 5, 2);
    }
    // LED do rodapé pulsando.
    c.fillStyle = `rgba(124,240,255,${0.35 + 0.25 * Math.sin(time * 3)})`;
    c.fillRect(0, 104, LAB_WIDTH, 2);
    return;
  }
  if (layer === "generator") {
    // Raios dentro do tubo.
    c.strokeStyle = blink ? P.cyan[4] : P.cyan[3];
    c.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      c.beginPath();
      let x = 456, y = 34;
      c.moveTo(x, y);
      for (let step = 0; step < 6; step += 1) {
        y += 18;
        x = 456 + Math.round((hash(i * 9 + step, Math.floor(time * 12)) - 0.5) * 36);
        c.lineTo(Math.max(436, Math.min(476, x)), Math.min(146, y));
      }
      c.stroke();
    }
    return;
  }
  if (layer === "holo") {
    // Maquete holográfica da cidade girando sobre a mesa.
    const turn = Math.sin(time * 1.4);
    c.fillStyle = "rgba(124,240,255,.16)";
    c.beginPath();
    c.moveTo(110, 230); c.lineTo(146, 230); c.lineTo(138, 186); c.lineTo(118, 186); c.closePath();
    c.fill();
    const towers = [[-12, 20], [-4, 34], [4, 26], [12, 16]];
    for (const [dx, h] of towers) {
      const x = 128 + dx * turn;
      rect(c, "rgba(124,240,255,.55)", x - 3, 226 - h, 6, h);
      rect(c, "rgba(226,255,255,.8)", x - 3, 226 - h, 6, 1);
    }
    if (blink) rect(c, "rgba(255,138,126,.85)", 127, 188, 3, 3);
  }
}

// ------------------------------------------------------------------ Dra. Íris Volta

const mirror = (rows) => rows.map((row) => row + [...row].reverse().join(""));
const SCIENTIST_ROWS = mirror([
  "......kk",
  ".....kHH",
  "....kkkH",
  "...kHHHH",
  "..kHhHHH",
  "..kGGkkk",
  "..kGgkHH",
  "..kHssss",
  "..kHsess",
  "..kHssss",
  "...ksssm",
  "....kkss",
  "..kkWWcc",
  ".kWWWWcB",
  ".kWWWWWk",
  "kWwWWWWk",
  "kWwWWWWk",
  "ksWWWWWk",
  "kskWWWWk",
  ".kWWWWWk",
  ".kwwwwwk",
  "..kPPPPk",
  "...kPPk.",
  "...kPPk.",
  "...kDDk.",
  "...kkkk.",
]);
const SCIENTIST_COLORS = {
  k: OUT, H: "#d8d2f0", h: "#ffffff", G: "#7cf0ff", g: "#25c4ea", s: "#e8b48a", e: OUT, m: "#a84a50",
  W: "#e8eef6", w: "#b3bed2", c: "#25c4ea", B: "#ffe073", P: "#3b4566", D: "#232a44",
};
/** Rosto da cientista em pixel art, para o retrato da caixa de diálogo. */
export const SCIENTIST_FACE = Object.freeze({ rows: SCIENTIST_ROWS.slice(0, 13), colors: SCIENTIST_COLORS });

let scientistSprite = null;
function scientistCanvas() {
  if (scientistSprite) return scientistSprite;
  const scale = 2;
  const { canvas, context } = makeCanvas(SCIENTIST_ROWS[0].length * scale, SCIENTIST_ROWS.length * scale);
  SCIENTIST_ROWS.forEach((row, y) => [...row].forEach((cell, x) => {
    if (SCIENTIST_COLORS[cell]) rect(context, SCIENTIST_COLORS[cell], x * scale, y * scale, scale, scale);
  }));
  scientistSprite = canvas;
  return canvas;
}

/** Desenha a cientista com os pés em (x, y). Falando, ela mexe a boca e gesticula. */
export function drawScientist(c, x, y, time, { talking = false, attention = false } = {}) {
  const sprite = scientistCanvas();
  const bob = Math.floor(time * 1.6) % 2;
  const left = Math.round(x - sprite.width / 2), top = Math.round(y - sprite.height - bob);
  c.fillStyle = "rgba(10,14,40,.4)";
  c.beginPath();
  c.ellipse(x, y, 14, 4, 0, 0, Math.PI * 2);
  c.fill();
  c.drawImage(sprite, left, top);
  if (talking && Math.floor(time * 8) % 2) rect(c, "#e8b48a", left + 14, top + 20, 4, 2);
  if (talking) {
    // Mão levantada explicando.
    const lift = Math.floor(time * 3) % 2 ? 2 : 0;
    rect(c, OUT, left + 29, top + 23 - lift, 5, 12);
    rect(c, "#e8eef6", left + 30, top + 27 - lift, 3, 7);
    rect(c, "#e8b48a", left + 30, top + 24 - lift, 3, 3);
  }
  if (attention) {
    // Balão de "!" chamando o jogador antes da primeira conversa.
    const hop = Math.floor(time * 4) % 2 ? -2 : 0;
    const bx = x - 7, by = top - 22 + hop;
    outlined(c, "#fff5c4", bx, by, 14, 16);
    rect(c, "#fff5c4", bx + 5, by + 16, 4, 3);
    rect(c, "#e04a50", bx + 6, by + 3, 2, 7);
    rect(c, "#e04a50", bx + 6, by + 12, 2, 2);
  }
}
