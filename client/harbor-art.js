// Arte procedural do Porto da Centelha (fase 1 da campanha).
// Cais de madeira, contêineres coloridos, caixas de carga e os três robôs do porto,
// tudo desenhado em blocos de pixel para combinar com o resto da arena.
import { CRATE, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { BACKPACK_PIXELS } from "./components/pixel-icons.js";

const T = TILE_SIZE;
const OUTLINE = "#0a1219";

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

// Contêineres: base, luz do teto e sombra da face frontal.
const CONTAINERS = [
  { base: "#a84a3b", light: "#d06a52", dark: "#6c2b24", rib: "#8c3c30" },
  { base: "#2f7f87", light: "#55a9aa", dark: "#1b4c55", rib: "#256870" },
  { base: "#c29238", light: "#e6b95a", dark: "#7c5a20", rib: "#a67b2d" },
  { base: "#3d5f91", light: "#6488bb", dark: "#223a5e", rib: "#324f7a" },
  { base: "#557f45", light: "#7ba765", dark: "#304d29", rib: "#46693a" },
];

// ---------------------------------------------------------------- Piso do cais

const PLANKS = ["#6c4930", "#775137", "#82593b", "#714c34", "#7d5639"];

function drawDeckTile(context, left, top, x, y) {
  const boardHeight = 8;
  const boardLength = 80;
  for (let i = 0; i < 5; i += 1) {
    const row = y * 5 + i;
    const by = top + i * boardHeight;
    const offset = Math.floor(hash(row, 3) * boardLength);
    let start = left - ((left + offset) % boardLength);
    while (start < left + T) {
      const end = start + boardLength;
      const segX = Math.max(start, left);
      const segW = Math.min(end, left + T) - segX;
      const boardId = Math.floor((start + offset) / boardLength);
      const toneSeed = hash(boardId, row);
      px(context, PLANKS[Math.floor(toneSeed * PLANKS.length)], segX, by, segW, boardHeight - 1);
      px(context, "rgba(255,222,170,.12)", segX, by, segW, 1);
      px(context, "rgba(30,16,8,.22)", segX, by + boardHeight - 2, segW, 1);
      px(context, "#24170f", segX, by + boardHeight - 1, segW, 1);
      if (start >= left) {
        // Emenda entre tábuas com pregos dos dois lados.
        px(context, "#24170f", start, by, 1, boardHeight - 1);
        px(context, "#c6a273", start + 2, by + 2, 1, 1);
        px(context, "#c6a273", start + 2, by + 5, 1, 1);
        if (start - 3 >= left) {
          px(context, "#c6a273", start - 3, by + 2, 1, 1);
          px(context, "#c6a273", start - 3, by + 5, 1, 1);
        }
      }
      start = end;
    }
    // Veios da madeira.
    const grain = hash(x * 5 + i, y + 17);
    px(context, "rgba(38,20,10,.38)", left + 3 + grain * 26, by + 2 + Math.floor(grain * 4), 5 + grain * 6, 1);
    if (grain > 0.55) px(context, "rgba(255,226,180,.10)", left + 30 - grain * 20, by + 4, 6, 1);
  }
  // Manchas de água e óleo para quebrar a repetição.
  const wear = hash(x + 31, y * 7);
  if (wear > 0.78) {
    px(context, "rgba(14,38,52,.28)", left + 8, top + 18, 14, 6);
    px(context, "rgba(14,38,52,.22)", left + 12, top + 15, 10, 12);
    px(context, "rgba(150,220,235,.14)", left + 11, top + 17, 3, 1);
  } else if (wear < 0.08) {
    px(context, "rgba(8,8,10,.30)", left + 22, top + 24, 9, 5);
    px(context, "rgba(120,70,160,.18)", left + 24, top + 25, 3, 1);
  }
}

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

// Meio-fio de concreto no cais quando a tábua encosta na poça central.
function drawQuayCurb(context, grid, columns, rows, left, top, x, y) {
  const isWater = (cx, cy) => cx >= 0 && cy >= 0 && cx < columns && cy < rows && grid[cy * columns + cx] === VOID;
  if (isWater(x, y + 1)) {
    px(context, "#59636a", left, top + 33, T, 7);
    px(context, "#8e989b", left, top + 33, T, 2);
    px(context, "#3a4247", left, top + 39, T, 1);
    px(context, "#e1b64a", left + 4, top + 35, 6, 2);
    px(context, "#e1b64a", left + 22, top + 35, 6, 2);
  }
  if (isWater(x, y - 1)) {
    px(context, "#59636a", left, top, T, 5);
    px(context, "#8e989b", left, top + 3, T, 2);
  }
  if (isWater(x + 1, y)) {
    px(context, "#59636a", left + 34, top, 6, T);
    px(context, "#8e989b", left + 34, top, 2, T);
  }
  if (isWater(x - 1, y)) {
    px(context, "#59636a", left, top, 6, T);
    px(context, "#8e989b", left + 4, top, 2, T);
  }
}

// ---------------------------------------------------------------- Contêineres

function containerColor(seed) {
  return CONTAINERS[Math.floor(seed * CONTAINERS.length) % CONTAINERS.length];
}

function drawStencil(context, left, top, color) {
  // Pequeno raio estampado: a marca da Centelha.
  px(context, color, left + 3, top, 3, 2);
  px(context, color, left + 2, top + 2, 3, 2);
  px(context, color, left + 1, top + 4, 5, 1);
  px(context, color, left + 3, top + 5, 2, 2);
  px(context, color, left + 2, top + 7, 2, 2);
}

// Contêiner deitado na horizontal, visto em 3/4: teto + face frontal com nervuras.
function drawContainerH(context, left, top, width, height, palette) {
  const roof = Math.round(height * 0.3);
  px(context, OUTLINE, left, top, width, height);
  px(context, palette.light, left + 1, top + 1, width - 2, roof);
  px(context, "rgba(255,255,255,.16)", left + 1, top + 1, width - 2, 1);
  for (let rx = left + 4; rx < left + width - 4; rx += 6) px(context, palette.base, rx, top + 3, 2, roof - 3);
  px(context, palette.base, left + 1, top + roof + 1, width - 2, height - roof - 2);
  for (let rx = left + 3; rx < left + width - 3; rx += 4) {
    px(context, palette.rib, rx, top + roof + 2, 2, height - roof - 5);
    px(context, palette.light, rx, top + roof + 2, 1, height - roof - 5);
  }
  px(context, palette.dark, left + 1, top + height - 4, width - 2, 3);
  px(context, "rgba(0,0,0,.28)", left + 1, top + roof + 1, width - 2, 2);
  // Portas com as travas verticais na ponta direita.
  const door = left + width - 14;
  px(context, palette.dark, door, top + roof + 2, 1, height - roof - 5);
  px(context, "#c9cfd0", door + 4, top + roof + 3, 1, height - roof - 7);
  px(context, "#c9cfd0", door + 9, top + roof + 3, 1, height - roof - 7);
  px(context, "#3a4247", door + 3, top + roof + 9, 3, 2);
  px(context, "#3a4247", door + 8, top + roof + 9, 3, 2);
  if (width >= 60) {
    px(context, "rgba(244,236,214,.75)", left + 8, top + roof + 6, 16, 5);
    px(context, palette.dark, left + 10, top + roof + 8, 12, 1);
    drawStencil(context, left + 28, top + roof + 4, "rgba(244,236,214,.65)");
  }
}

// Contêiner na vertical (laterais da arena): teto comprido e face frontal curta.
function drawContainerV(context, left, top, width, height, palette) {
  const front = 11;
  px(context, OUTLINE, left, top, width, height);
  px(context, palette.light, left + 1, top + 1, width - 2, height - front - 1);
  for (let ry = top + 4; ry < top + height - front - 2; ry += 5) {
    px(context, palette.base, left + 3, ry, width - 6, 2);
  }
  px(context, "rgba(255,255,255,.16)", left + 1, top + 1, 1, height - front - 1);
  px(context, palette.base, left + 1, top + height - front, width - 2, front - 1);
  px(context, palette.dark, left + 1, top + height - 3, width - 2, 2);
  px(context, "#c9cfd0", left + 12, top + height - front + 2, 1, front - 5);
  px(context, "#c9cfd0", left + width - 13, top + height - front + 2, 1, front - 5);
  drawStencil(context, left + width / 2 - 4, top + 8, "rgba(244,236,214,.45)");
}

// Pilar interno: um contêiner curto empilhado sobre outro, numerado.
function drawContainerPillar(context, left, top, x, y) {
  const lower = containerColor(hash(x * 3, y * 5));
  const upper = containerColor(hash(x * 7 + 1, y * 2 + 9));
  px(context, OUTLINE, left + 1, top + 1, 38, 38);
  // Bloco de baixo (face frontal grande).
  px(context, lower.base, left + 2, top + 19, 36, 18);
  for (let rx = left + 4; rx < left + 37; rx += 4) {
    px(context, lower.rib, rx, top + 20, 2, 14);
    px(context, lower.light, rx, top + 20, 1, 14);
  }
  px(context, lower.dark, left + 2, top + 34, 36, 3);
  // Bloco de cima: teto + faixa frontal.
  px(context, upper.light, left + 2, top + 2, 36, 9);
  px(context, "rgba(255,255,255,.18)", left + 2, top + 2, 36, 1);
  for (let rx = left + 5; rx < left + 36; rx += 6) px(context, upper.base, rx, top + 4, 2, 6);
  px(context, upper.base, left + 2, top + 11, 36, 7);
  px(context, upper.dark, left + 2, top + 16, 36, 2);
  px(context, "rgba(0,0,0,.35)", left + 2, top + 18, 36, 2);
  // Cantoneiras de aço e um número estampado.
  for (const [cx, cy] of [[2, 2], [34, 2], [2, 33], [34, 33]]) px(context, "#9aa4a8", left + cx, top + cy, 4, 4);
  const number = (x * 7 + y * 3) % 10;
  px(context, "rgba(244,236,214,.8)", left + 15, top + 23, 10, 8);
  px(context, lower.dark, left + 17 + (number % 3), top + 25, 2, 4);
  px(context, lower.dark, left + 20, top + 25 + (number % 2), 3, 2);
}

// ---------------------------------------------------------------- Bordas

function drawLampBase(context, left, top) {
  px(context, "#2c343a", left, top, T, T);
  px(context, "#4a545b", left + 2, top + 2, 36, 36);
  for (let i = 0; i < 6; i += 1) {
    px(context, i % 2 ? "#1a1d20" : "#e1b64a", left + 2 + i * 6, top + 34, 6, 4);
  }
  context.fillStyle = "rgba(0,0,0,.4)";
  context.beginPath(); context.ellipse(left + 22, top + 24, 11, 5, 0, 0, Math.PI * 2); context.fill();
  px(context, OUTLINE, left + 14, top + 6, 12, 20);
  px(context, "#6c777d", left + 16, top + 8, 8, 16);
  px(context, "#9aa4a8", left + 16, top + 8, 2, 16);
  px(context, OUTLINE, left + 11, top + 3, 18, 8);
  px(context, "#ffe9a6", left + 13, top + 5, 14, 4);
  px(context, "#fff8dc", left + 15, top + 5, 6, 2);
}

function drawQuayEdge(context, left, top, x) {
  // Borda de baixo: concreto do cais, faixa de perigo, cabeços e água do mar.
  px(context, "#3d464c", left, top, T, 28);
  px(context, "#59636a", left, top + 1, T, 24);
  px(context, "#6c767c", left, top + 1, T, 2);
  if ((x * 5) % 3 === 0) px(context, "#4c565c", left + 10 + (x % 3) * 6, top + 10, 12, 1);
  for (let i = 0; i < 4; i += 1) px(context, i % 2 === x % 2 ? "#1a1d20" : "#e1b64a", left + i * 10, top, 10, 3);
  px(context, "#20292e", left, top + 25, T, 3);
  px(context, "#0a3e63", left, top + 28, T, 12);
  px(context, "#11598a", left, top + 29, T, 3);
  px(context, "#3fa6d6", left + (x * 11) % 30, top + 31, 7, 1);
  px(context, "#3fa6d6", left + (x * 17 + 15) % 32, top + 36, 5, 1);
  if (x % 3 === 1) {
    // Cabeço de amarração.
    context.fillStyle = "rgba(0,0,0,.35)";
    context.beginPath(); context.ellipse(left + 21, top + 19, 9, 4, 0, 0, Math.PI * 2); context.fill();
    px(context, OUTLINE, left + 13, top + 7, 14, 13);
    px(context, "#2d3439", left + 14, top + 8, 12, 11);
    px(context, "#56626a", left + 14, top + 8, 12, 3);
    px(context, "#7d8a91", left + 16, top + 8, 4, 1);
  } else if (x % 3 === 2) {
    // Pneu de defensa pendurado na beira.
    px(context, OUTLINE, left + 12, top + 22, 16, 12);
    px(context, "#22272b", left + 13, top + 23, 14, 10);
    px(context, "#3a4247", left + 13, top + 23, 14, 2);
    px(context, "#0d1114", left + 17, top + 26, 6, 4);
    px(context, "#b49a6a", left + 19, top + 15, 2, 8);
  }
}

function drawBorder(context, grid, columns, rows) {
  // Cantos com postes de luz.
  for (const [x, y] of [[0, 0], [columns - 1, 0], [0, rows - 1], [columns - 1, rows - 1]]) drawLampBase(context, x * T, y * T);

  // Linha de cima: fileira de contêineres de comprimentos variados.
  let x = 1;
  let index = 0;
  while (x < columns - 1) {
    const remaining = columns - 1 - x;
    const length = remaining <= 3 ? remaining : (index % 3 === 1 ? 3 : 2);
    drawContainerH(context, x * T, 0, length * T, T, CONTAINERS[(index * 2 + 1) % CONTAINERS.length]);
    x += length;
    index += 1;
  }

  // Laterais: contêineres em pé.
  for (const column of [0, columns - 1]) {
    let y = 1;
    let sideIndex = column ? 2 : 0;
    while (y < rows - 1) {
      const remaining = rows - 1 - y;
      const length = remaining <= 3 ? remaining : (sideIndex % 2 ? 3 : 2);
      drawContainerV(context, column * T, y * T, T, length * T, CONTAINERS[(sideIndex * 3 + 2) % CONTAINERS.length]);
      y += length;
      sideIndex += 1;
    }
  }

  // Linha de baixo: beira do cais.
  for (let bx = 1; bx < columns - 1; bx += 1) drawQuayEdge(context, bx * T, (rows - 1) * T, bx);
}

// ---------------------------------------------------------------- Caixas

function drawWoodCrate(context, left, top, variant) {
  const l = left + 4, t = top + 4;
  context.fillStyle = "rgba(0,0,0,.35)";
  context.fillRect(l + 3, t + 31, 32, 4);
  px(context, OUTLINE, l, t, 32, 32);
  // Tampa.
  px(context, "#b88550", l + 1, t + 1, 30, 9);
  px(context, "#d6a467", l + 1, t + 1, 30, 1);
  px(context, "#8e6037", l + 1, t + 5, 30, 1);
  // Face frontal com moldura escura.
  px(context, "#5a3b23", l + 1, t + 10, 30, 21);
  px(context, "#946238", l + 4, t + 12, 24, 17);
  for (let py = t + 16; py < t + 29; py += 5) px(context, "#6e4729", l + 4, py, 24, 1);
  if (variant === 0) {
    // Travessa em X.
    for (let i = 0; i < 17; i += 1) {
      const sx = Math.round(l + 4 + i * 24 / 17);
      px(context, "#5a3b23", sx, t + 12 + i, 3, 1);
      px(context, "#5a3b23", l + 25 - (sx - l - 4), t + 12 + i, 3, 1);
    }
  } else {
    // Estampa ciano da Centelha e cordas de amarração.
    drawStencil(context, l + 12, t + 15, "rgba(120,232,236,.75)");
    px(context, "#cbb184", l + 8, t + 1, 2, 30);
    px(context, "#cbb184", l + 22, t + 1, 2, 30);
    px(context, "#8c7550", l + 8, t + 10, 2, 1);
    px(context, "#8c7550", l + 22, t + 10, 2, 1);
  }
  // Cantos de metal.
  for (const [cx, cy] of [[1, 10], [28, 10], [1, 28], [28, 28]]) px(context, "#8fa0a6", l + cx, t + cy, 3, 3);
}

function drawBarrels(context, left, top) {
  context.fillStyle = "rgba(0,0,0,.35)";
  context.fillRect(left + 6, top + 34, 30, 4);
  for (const [bx, color, light, dark] of [[5, "#8e5f36", "#b88550", "#5a3b23"], [20, "#7d5232", "#a8763f", "#4e331f"]]) {
    const l = left + bx, t = top + 7;
    px(context, OUTLINE, l, t, 16, 29);
    px(context, color, l + 1, t + 4, 14, 24);
    px(context, light, l + 2, t + 4, 3, 24);
    px(context, dark, l + 12, t + 4, 3, 24);
    px(context, "#20292e", l + 1, t + 11, 14, 2);
    px(context, "#20292e", l + 1, t + 20, 14, 2);
    // Tampa oval.
    px(context, dark, l + 1, t + 1, 14, 4);
    px(context, light, l + 2, t + 1, 12, 2);
    px(context, "#20292e", l + 9, t + 2, 3, 1);
  }
  drawStencil(context, left + 8, top + 21, "rgba(244,236,214,.6)");
}

function drawCargo(context, left, top, x, y) {
  const variant = Math.floor(hash(x * 13 + 5, y * 11 + 3) * 5);
  if (variant === 4) drawBarrels(context, left, top);
  else drawWoodCrate(context, left, top, variant % 2);
}

// ---------------------------------------------------------------- Camada estática

export function drawHarborStatic(context, grid, columns, rows) {
  const border = (x, y) => x === 0 || y === 0 || x === columns - 1 || y === rows - 1;
  // 1) Tábuas por todo o pátio interno.
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < columns - 1; x += 1) {
      if (grid[y * columns + x] === VOID) continue;
      drawDeckTile(context, x * T, y * T, x, y);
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
  px(context, OUTLINE, cx - 8, cy - 4, 16, 11);
  px(context, "#e0473a", cx - 7, cy - 3, 14, 9);
  px(context, "#f4f0e4", cx - 3, cy - 3, 6, 9);
  px(context, "#ff7a62", cx - 7, cy - 3, 14, 2);
  px(context, OUTLINE, cx - 1 + tilt, cy - 14, 2, 11);
  const blink = Math.sin(time * 4) > 0.2;
  px(context, blink ? "#fff3a0" : "#6a5a2a", cx - 2 + tilt, cy - 17, 4, 4);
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

function kit(context, bob) {
  const r = (color, left, top, width, height) => px(context, color, left, top + bob, width, height);
  const round = (fill, left, top, width, height, radius, outline = OUTLINE) => {
    context.beginPath();
    context.roundRect(Math.round(left) - 0.5, Math.round(top + bob) - 0.5, width + 1, height + 1, radius);
    context.fillStyle = outline; context.fill();
    context.beginPath();
    context.roundRect(Math.round(left) + 0.5, Math.round(top + bob) + 0.5, width - 1, height - 1, Math.max(0, radius - 1));
    context.fillStyle = fill; context.fill();
  };
  return { r, round };
}

function facing(motion) {
  const dir = motion.direction || "down";
  return { dir, fx: dir === "left" ? -1 : dir === "right" ? 1 : 0, fy: dir === "up" ? -1 : dir === "down" ? 1 : 0 };
}

function groundShadow(context, x, y, width) {
  context.fillStyle = "rgba(0,0,0,.4)";
  context.beginPath(); context.ellipse(x, y + 15, width, 4, 0, 0, Math.PI * 2); context.fill();
}

// VIGIA-01: sentinela branca com um grande olho-holofote que varre o cais.
function drawWatchBot(context, x, y, motion, time) {
  const { dir, fx, fy } = facing(motion);
  const step = motion.moving ? Math.sin(motion.frame * Math.PI / 3) : 0;
  const bob = motion.moving ? (Math.abs(step) > 0.5 ? -1 : 0) : Math.round(Math.sin(time * 2.4) * 1);
  const { r, round } = kit(context, bob);
  groundShadow(context, x, y, 11);

  // Cone do holofote no chão, varrendo para os lados.
  const sweep = Math.sin(time * 1.7) * 0.35;
  const angle = Math.atan2(fy || (fx ? 0 : 1), fx) + sweep;
  const ox = x + fx * 3, oy = y - 22 + bob;
  context.save();
  context.globalCompositeOperation = "lighter";
  const beam = context.createRadialGradient(ox, oy, 3, ox, oy, 74);
  beam.addColorStop(0, "rgba(140,250,255,.30)");
  beam.addColorStop(1, "rgba(140,250,255,0)");
  context.fillStyle = beam;
  context.beginPath(); context.moveTo(ox, oy); context.arc(ox, oy, 74, angle - 0.3, angle + 0.3); context.closePath(); context.fill();
  context.restore();

  // Pernas curtas que se alternam.
  for (const [side, lift] of [[-1, Math.max(0, step) * 2], [1, Math.max(0, -step) * 2]]) {
    const lx = x + (side < 0 ? -7 : 2);
    px(context, OUTLINE, lx, y + 2 - lift, 6, 11);
    px(context, "#8fa2a6", lx + 1, y + 3 - lift, 4, 7);
    px(context, OUTLINE, lx - 1, y + 10 - lift, 8, 5);
    px(context, "#2f8c95", lx, y + 11 - lift, 6, 3);
    px(context, "#7ff6ff", lx + 1, y + 11 - lift, 2, 1);
  }
  // Braços.
  const swing = motion.moving ? Math.round(step * 2) : 0;
  round("#b9c8c6", x - 13, y - 10 + swing, 5, 11, 2);
  round("#b9c8c6", x + 8, y - 10 - swing, 5, 11, 2);
  r("#2f8c95", x - 12, y - 1 + swing, 3, 2); r("#2f8c95", x + 9, y - 1 - swing, 3, 2);
  // Tronco.
  round("#dde7e3", x - 9, y - 12, 18, 16, 5);
  r("#f6fbf8", x - 6, y - 11, 10, 2);
  r("#2f8c95", x - 8, y - 3, 16, 3);
  r("#1d5f68", x - 8, y, 16, 1);
  const core = 0.5 + Math.sin(time * 5) * 0.5;
  r(core > 0.5 ? "#a8fbff" : "#4fd8e2", x - 2, y - 9, 4, 4);
  r("#b9c8c6", x - 7, y + 1, 14, 2);
  // Pescoço e cabeça em domo.
  r(OUTLINE, x - 3, y - 15, 6, 4); r("#6c7d82", x - 2, y - 15, 4, 3);
  const hx = x, hy = y - 24 + bob;
  context.fillStyle = OUTLINE; context.beginPath(); context.arc(hx, hy, 11, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#e6eeea"; context.beginPath(); context.arc(hx, hy, 10, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#c3d1ce"; context.beginPath(); context.arc(hx, hy + 2, 9, 0.1, Math.PI - 0.1); context.fill();
  px(context, "#ffffff", hx - 6, hy - 7, 4, 2);
  px(context, "#2f8c95", hx - 10, hy + 3, 20, 3);
  if (dir === "up") {
    // De costas: grade de ventilação.
    for (let i = 0; i < 3; i += 1) px(context, "#7f9194", hx - 5, hy - 3 + i * 3, 10, 1);
  } else {
    const ex = hx + fx * 4;
    context.fillStyle = OUTLINE; context.beginPath(); context.arc(ex, hy - 1, 6, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#123a46"; context.beginPath(); context.arc(ex, hy - 1, 5, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#5ff0fa"; context.beginPath(); context.arc(ex + fx, hy - 1 + Math.max(0, fy), 3, 0, Math.PI * 2); context.fill();
    px(context, "#e9ffff", ex + fx - 2, hy - 4, 2, 2);
  }
  // Antena com sinalizador vermelho piscando.
  r(OUTLINE, x + 4, y - 38, 2, 6);
  const beacon = Math.sin(time * 6) > 0;
  r(beacon ? "#ff5566" : "#6a1d27", x + 3, y - 40, 4, 3);
  if (beacon) r("#ffd0d6", x + 4, y - 40, 1, 1);
}

// CARGUEIRO-02: robô largo de esteiras, com uma caixa nas costas e fumaça no escape.
function drawCargoBot(context, x, y, motion, time) {
  const { dir, fx } = facing(motion);
  const bob = motion.moving ? (Math.floor(motion.frame) % 2 ? -1 : 0) : 0;
  const { r, round } = kit(context, bob);
  groundShadow(context, x, y, 15);

  // Fumaça saindo do escapamento.
  const pipeX = x + (fx < 0 ? 8 : -11);
  for (let i = 0; i < 3; i += 1) {
    const phase = (time * (motion.moving ? 1.6 : 0.8) + i / 3) % 1;
    const size = 2 + Math.round(phase * 4);
    context.fillStyle = `rgba(190,198,204,${(0.55 * (1 - phase)).toFixed(2)})`;
    context.fillRect(Math.round(pipeX + phase * 5 * (fx || 1) - size / 2 + 1), Math.round(y - 20 - phase * 16 + bob), size, size);
  }

  // Esteiras com as garras correndo.
  round("#353b40", x - 14, y + 3, 28, 12, 4);
  const offset = motion.moving ? Math.floor(motion.frame) % 4 : 0;
  for (let i = 0; i < 7; i += 1) px(context, "#646d73", x - 13 + ((i * 4 + offset) % 26), y + 4, 2, 2);
  for (let i = 0; i < 7; i += 1) px(context, "#22272b", x - 13 + ((i * 4 + 26 - offset) % 26), y + 12, 2, 2);
  for (const wx of [-8, 0, 8]) {
    px(context, "#20262a", x + wx - 3, y + 6, 6, 6);
    px(context, "#9aa4a8", x + wx - 2, y + 7, 4, 4);
    px(context, "#3a4247", x + wx - 1, y + 8, 2, 2);
  }

  // Corpo de caixa com faixa de perigo.
  round("#e1a53b", x - 12, y - 12, 24, 17, 3);
  r("#ffd77a", x - 11, y - 11, 22, 2);
  r("#b47a24", x - 11, y + 0, 22, 1);
  for (let k = 0; k < 22; k += 6) {
    r("#1c1c1c", x - 11 + k, y + 1, 3, 3);
    r("#f2c64a", x - 8 + k, y + 1, 3, 3);
  }
  // Escapamento.
  r(OUTLINE, pipeX - 1, y - 19, 5, 9); r("#5b646a", pipeX, y - 18, 3, 8); r("#2a3034", pipeX, y - 18, 3, 1);
  // Caixa de carga presa nas costas.
  const boxX = x - 6 - fx * 3;
  round("#8a5a32", boxX, y - 21, 13, 10, 1);
  r("#c08a52", boxX + 1, y - 20, 11, 2);
  r("#cbb184", boxX + 5, y - 20, 2, 9);
  r("#5c3b22", boxX + 1, y - 15, 11, 1);
  // Giroflex âmbar no ombro.
  const flash = Math.floor(time * 5) % 2 === 0;
  r(OUTLINE, x + (fx < 0 ? -12 : 8), y - 15, 5, 4);
  r(flash ? "#ffe16a" : "#8a6a1e", x + (fx < 0 ? -11 : 9), y - 14, 3, 2);
  // Visor com dois olhos quadrados que piscam.
  if (dir === "up") {
    for (let i = 0; i < 3; i += 1) r("#9c6c22", x - 7, y - 8 + i * 3, 14, 1);
  } else {
    const vx = x - 8 + fx * 2;
    r(OUTLINE, vx, y - 8, 16, 7);
    r("#142630", vx + 1, y - 7, 14, 5);
    const blink = Math.sin(time * 1.3) > 0.96;
    const eyeH = blink ? 1 : 3;
    const eyeY = blink ? y - 5 : y - 6;
    r("#ffe16a", vx + 3 + fx, eyeY, 3, eyeH);
    r("#ffe16a", vx + 10 + fx, eyeY, 3, eyeH);
    if (!blink) { r("#fff8d0", vx + 3 + fx, eyeY, 1, 1); r("#fff8d0", vx + 10 + fx, eyeY, 1, 1); }
  }
  // Garfos de empilhadeira na frente quando olha para baixo.
  if (dir === "down") {
    r("#9aa4a8", x - 7, y + 4, 3, 4);
    r("#9aa4a8", x + 4, y + 4, 3, 4);
  }
}

// GUINDASTE-03: robô alto e vermelho, com um braço de guindaste e o gancho balançando.
function drawCraneBot(context, x, y, motion, time) {
  const { dir, fx } = facing(motion);
  const step = motion.moving ? Math.sin(motion.frame * Math.PI / 3) : 0;
  const bob = motion.moving ? (Math.abs(step) > 0.5 ? -1 : 0) : Math.round(Math.sin(time * 2 + 1) * 1);
  const { r, round } = kit(context, bob);
  const side = fx < 0 ? -1 : 1;
  groundShadow(context, x, y, 12);

  // Pernas hidráulicas.
  for (const [lx, lift] of [[x - 8, Math.max(0, step) * 2], [x + 3, Math.max(0, -step) * 2]]) {
    px(context, OUTLINE, lx, y - 1 - lift, 6, 14);
    px(context, "#6e7a80", lx + 1, y - lift, 4, 7);
    px(context, "#cdd5d8", lx + 2, y + 5 - lift, 2, 6);
    px(context, OUTLINE, lx - 1, y + 10 - lift, 8, 5);
    px(context, "#c4553f", lx, y + 11 - lift, 6, 3);
    px(context, "#f0c03a", lx + 1, y + 11 - lift, 4, 1);
  }
  // Mastro do guindaste nas costas.
  const mx = x + side * 10;
  const jibEnd = x - side * 9;
  r(OUTLINE, mx - 2, y - 36, 5, 26);
  r("#f0c03a", mx - 1, y - 35, 3, 24);
  for (let dy = -33; dy < -12; dy += 5) r("#1c1c1c", mx - 1, y + dy, 3, 2);
  const jibLeft = Math.min(mx, jibEnd) - 1;
  const jibWidth = Math.abs(mx - jibEnd) + 3;
  r(OUTLINE, jibLeft, y - 38, jibWidth, 5);
  r("#f0c03a", jibLeft + 1, y - 37, jibWidth - 2, 3);
  for (let k = 2; k < jibWidth - 2; k += 4) r("#a77d1e", jibLeft + k, y - 36, 2, 1);
  r("#3a4247", mx + side * 2 - (side < 0 ? 4 : 0), y - 39, 5, 7);
  // Cabo e gancho balançando.
  const swingAngle = Math.sin(time * 2.4) * 0.35 + (motion.moving ? -fx * 0.3 : 0);
  const cable = 11;
  const hookX = jibEnd + Math.sin(swingAngle) * cable;
  const hookY = y - 34 + bob + Math.cos(swingAngle) * cable;
  context.strokeStyle = "#20282c";
  context.lineWidth = 1;
  context.beginPath(); context.moveTo(jibEnd + 0.5, y - 34 + bob); context.lineTo(hookX + 0.5, hookY); context.stroke();
  px(context, OUTLINE, hookX - 2, hookY, 5, 5);
  px(context, "#cdd5d8", hookX - 1, hookY + 1, 3, 2);
  px(context, "#cdd5d8", hookX + 1, hookY + 3, 1, 3);
  px(context, "#cdd5d8", hookX - 1, hookY + 5, 3, 1);

  // Braços.
  const swing = motion.moving ? Math.round(step * 2) : 0;
  round("#8a3a2e", x - 14, y - 11 + swing, 5, 12, 2);
  round("#8a3a2e", x + 9, y - 11 - swing, 5, 12, 2);
  r("#cdd5d8", x - 13, y + swing, 3, 2); r("#cdd5d8", x + 10, y - swing, 3, 2);
  // Tronco com faixa de perigo e rebites.
  round("#c4553f", x - 10, y - 14, 20, 16, 3);
  r("#e8775f", x - 9, y - 13, 18, 2);
  for (let k = 0; k < 18; k += 4) { r("#1c1c1c", x - 9 + k, y - 5, 2, 3); r("#f0c03a", x - 7 + k, y - 5, 2, 3); }
  for (const rx of [-8, 7]) { r("#f2a08a", x + rx, y - 10, 1, 1); r("#f2a08a", x + rx, y - 1, 1, 1); }
  r("#8a3a2e", x - 9, y, 18, 1);
  // Cabeça quadrada com visor que faz varredura.
  round("#d9654c", x - 7, y - 25, 14, 11, 2);
  r("#f08a70", x - 6, y - 24, 12, 1);
  if (dir === "up") {
    r("#8a3a2e", x - 5, y - 21, 10, 1); r("#8a3a2e", x - 5, y - 18, 10, 1);
  } else {
    r(OUTLINE, x - 6 + fx, y - 22, 12, 5);
    r("#21402a", x - 5 + fx, y - 21, 10, 3);
    const scan = Math.round((Math.sin(time * 3.2) + 1) / 2 * 7);
    r("#9eff9b", x - 5 + fx + scan, y - 21, 3, 3);
    r("#eaffea", x - 4 + fx + scan, y - 21, 1, 1);
  }
}

const ROBOT_DRAWERS = [drawWatchBot, drawCargoBot, drawCraneBot];

export function drawHarborRobot(context, x, y, slot, motion, time) {
  ROBOT_DRAWERS[(slot - 1 + 3) % 3](context, x, y, motion, time);
}

// Sucata do robô derrotado: peças espalhadas, faíscas e uma fumacinha.
export function drawHarborRobotWreck(context, player, time) {
  const palettes = [
    ["#c3d1ce", "#2f8c95", "#7ff6ff"],
    ["#e1a53b", "#353b40", "#ffe16a"],
    ["#c4553f", "#f0c03a", "#9eff9b"],
  ];
  const [shell, trim, light] = palettes[(player.slot - 1 + 3) % 3];
  const x = Math.round(player.x), y = Math.round(player.y) + 5;
  context.save();
  context.fillStyle = "rgba(10,8,8,.45)";
  context.beginPath(); context.ellipse(x, y + 6, 15, 5, 0, 0, Math.PI * 2); context.fill();
  context.translate(x, y);
  context.rotate(-0.4);
  context.globalAlpha = 0.85;
  px(context, OUTLINE, -11, -6, 20, 12);
  px(context, shell, -10, -5, 18, 10);
  px(context, trim, -10, 0, 18, 2);
  px(context, "#3a3a3a", -6, -3, 6, 3);
  context.restore();
  // Cabeça solta e parafusos.
  px(context, OUTLINE, x + 7, y - 6, 9, 8);
  px(context, shell, x + 8, y - 5, 7, 6);
  px(context, "#20262a", x + 9, y - 3, 5, 2);
  px(context, "#9aa4a8", x - 14, y + 4, 2, 2);
  px(context, "#9aa4a8", x + 15, y + 6, 2, 2);
  px(context, trim, x - 4, y + 9, 4, 2);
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

const { rows: BACKPACK_SPRITE, colors: BACKPACK_COLORS } = BACKPACK_PIXELS;
let backpackCanvas = null;
export function backpackSprite() {
  if (backpackCanvas) return backpackCanvas;
  const [canvas, context] = makeCanvas(16, BACKPACK_SPRITE.length);
  BACKPACK_SPRITE.forEach((row, y) => [...row].forEach((key, x) => {
    if (BACKPACK_COLORS[key]) px(context, BACKPACK_COLORS[key], x, y, 1, 1);
  }));
  backpackCanvas = canvas;
  return canvas;
}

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
  const scale = 3;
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
