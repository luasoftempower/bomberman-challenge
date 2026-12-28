// Pedreira Elétrica: área rochosa no norte da ilha, palco da fase 3 da campanha.
// 1 pixel da arte = 1 unidade do mapa e pedra na paleta de metal de Ampéria, com luz de
// cima à esquerda. O chão fica abaixo do personagem; cada rocha é um sprite próprio,
// ordenado pela base para o personagem poder passar atrás dela.

const SCALE = 1; // pixels de canvas por unidade do mapa
const CELL = 1; // unidades do mapa por bloco de pixel

// Retângulo do chão da pedreira, em unidades do mapa.
export const ROCK_FIELD_BOUNDS = { x: 410, y: 150, width: 460, height: 300 };

// Manchas que formam o chão de pedra (elipses unidas).
const GROUND_BLOBS = [
  { x: 640, y: 290, rx: 182, ry: 106 },
  { x: 535, y: 239, rx: 90, ry: 64 },
  { x: 733, y: 230, rx: 88, ry: 60 },
  { x: 523, y: 350, rx: 78, ry: 54 },
  { x: 763, y: 350, rx: 74, ry: 54 },
];

/**
 * Rochas da pedreira. (x, y) é o centro da base, onde a rocha toca o chão.
 * kind: "boulder" (pedra facetada) ou "spire" (pilar com cristal na ponta).
 * vein: cor dos veios elétricos.
 */
export const ROCK_FIELD_ROCKS = [
  { kind: "boulder", x: 497, y: 243, w: 68, h: 54, vein: "cyan", seed: 1 },
  { kind: "boulder", x: 572, y: 214, w: 46, h: 37, vein: "yellow", seed: 2 },
  { kind: "boulder", x: 672, y: 212, w: 38, h: 30, vein: "cyan", seed: 3 },
  { kind: "boulder", x: 752, y: 226, w: 76, h: 58, vein: "yellow", seed: 4 },
  { kind: "boulder", x: 794, y: 304, w: 50, h: 42, vein: "cyan", seed: 5 },
  { kind: "boulder", x: 752, y: 382, w: 62, h: 48, vein: "cyan", seed: 6 },
  { kind: "boulder", x: 508, y: 384, w: 58, h: 45, vein: "yellow", seed: 7 },
  { kind: "boulder", x: 490, y: 308, w: 38, h: 32, vein: "cyan", seed: 8 },
  { kind: "spire", x: 546, y: 322, w: 27, h: 78, vein: "cyan", seed: 9 },
  { kind: "spire", x: 584, y: 368, w: 22, h: 60, vein: "cyan", seed: 10 },
  { kind: "spire", x: 722, y: 300, w: 25, h: 70, vein: "yellow", seed: 11 },
];

// Pares de pilares ligados por um arco elétrico (índices em ROCK_FIELD_ROCKS).
export const ROCK_FIELD_ARCS = [[8, 9]];

// Áreas bloqueadas: a base de cada rocha, como elipse.
export const ROCK_FIELD_BLOCKERS = ROCK_FIELD_ROCKS.map((rock) => ({
  x: rock.x,
  y: rock.y - Math.min(rock.h * 0.16, 7),
  rx: rock.kind === "spire" ? rock.w * 0.55 + 4 : rock.w * 0.48 + 3,
  ry: rock.kind === "spire" ? 7 : Math.max(7, rock.h * 0.22),
}));

export function insideRockBlocker(x, y) {
  return ROCK_FIELD_BLOCKERS.some((block) => {
    const dx = (x - block.x) / block.rx;
    const dy = (y - block.y) / block.ry;
    return dx * dx + dy * dy <= 1;
  });
}

/** Ponto do cristal na ponta de um pilar, para os arcos e faíscas. */
export function rockTip(rock) {
  return { x: rock.x, y: rock.y - rock.h + 3 };
}

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 41.3) * 43758.5453;
  return value - Math.floor(value);
}

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  return [canvas, context];
}

// Desenha um bloco na grade (coluna/linha em blocos).
function block(context, color, column, row, columns = 1, rows = 1) {
  context.fillStyle = color;
  const size = CELL * SCALE;
  context.fillRect(column * size, row * size, columns * size, rows * size);
}

// Pedra cinza-azulada, do contorno ao brilho do topo (a mesma rampa do metal de Ampéria).
const STONE = ["#141829", "#232a44", "#2f3750", "#3d4763", "#53607f", "#6a7693", "#8f9bb6", "#bcc6da", "#e4eaf4"];
const PLATEAU = ["#58647f", "#64708c", "#707c98", "#7e8aa5", "#a3aec6"];
const CLIFF = ["#4a5672", "#3d4763", "#323b56", "#283048"];
const CLIFF_HEIGHT = 26; // altura do penhasco, em unidades do mapa
const VEINS = {
  cyan: { glow: "#1b8fb0", line: "#4ff3ff", core: "#e8ffff" },
  yellow: { glow: "#b0701b", line: "#ffe14d", core: "#fffbd6" },
};

// Escada no penhasco sul: o único jeito de subir no platô.
export const ROCK_FIELD_STAIRS = { x: 612, width: 56 };

function plateauValue(x, y) {
  let best = -1;
  for (const blob of GROUND_BLOBS) {
    const dx = (x - blob.x) / blob.rx;
    const dy = (y - blob.y) / blob.ry;
    best = Math.max(best, 1 - Math.sqrt(dx * dx + dy * dy));
  }
  // Borda ondulada, em curvas suaves.
  return best + (Math.sin(x / 17) + Math.sin(y / 13 + x / 29) + Math.sin(x / 7 + 2) * 0.4) * 0.016;
}

/** Ponto em cima do platô? */
export function onPlateau(x, y) {
  return plateauValue(x, y) > 0;
}

/** Ponto na face do penhasco (fora do platô, logo abaixo da borda). */
export function onCliff(x, y) {
  if (onPlateau(x, y)) return false;
  for (let lift = 2; lift <= CLIFF_HEIGHT; lift += 2) if (onPlateau(x, y - lift)) return true;
  return false;
}

export function inStairs(x) {
  return x >= ROCK_FIELD_STAIRS.x && x <= ROCK_FIELD_STAIRS.x + ROCK_FIELD_STAIRS.width;
}

/** Chão da pedreira: platô de pedra com penhasco ao sul e rachaduras que brilham. */
export function drawRockGround() {
  const { x: originX, y: originY, width, height } = ROCK_FIELD_BOUNDS;
  const [canvas, context] = makeCanvas(width, height);
  const columns = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const values = new Float32Array(columns * rows);
  const worldX = (column) => originX + column * CELL + CELL / 2;
  const worldY = (row) => originY + row * CELL + CELL / 2;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      values[row * columns + column] = plateauValue(worldX(column), worldY(row));
    }
  }
  const at = (column, row) => (column < 0 || row < 0 || column >= columns || row >= rows ? -1 : values[row * columns + column]);
  const up = (column, row) => at(column, row) > 0;
  const cliffCells = Math.round(CLIFF_HEIGHT / CELL);

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const noise = hash(column, row);
      if (!up(column, row)) {
        // Face do penhasco: quantos blocos abaixo da borda estamos.
        let depth = 0;
        for (let k = 1; k <= cliffCells; k += 1) if (up(column, row - k)) { depth = k; break; }
        if (!depth) continue;
        const stairs = inStairs(worldX(column));
        if (stairs) {
          // Degraus: faixas claras e escuras alternadas.
          const part = (depth - 1) % 5;
          const color = part === 0 ? STONE[8] : part < 3 ? STONE[7] : part === 3 ? STONE[5] : STONE[3];
          block(context, color, column, row);
          const side = Math.min(worldX(column) - ROCK_FIELD_STAIRS.x, ROCK_FIELD_STAIRS.x + ROCK_FIELD_STAIRS.width - worldX(column));
          if (side < 1 || depth === cliffCells) block(context, STONE[0], column, row);
          else if (side < 4) block(context, side < 2 ? STONE[7] : STONE[4], column, row);
          continue;
        }
        const bottom = depth === cliffCells || !up(column, row - depth + 1) && depth > 1 && at(column, row + 1) > 0;
        if (depth === cliffCells) { block(context, STONE[0], column, row); continue; }
        // Estrias verticais na pedra do penhasco.
        const stripe = hash(Math.floor(column / 5), 7) > 0.55 ? 1 : 0;
        block(context, CLIFF[Math.min(3, Math.floor((depth / cliffCells) * 3) + stripe)], column, row);
        if (depth === 1) block(context, STONE[0], column, row);
        else if (depth < 4) block(context, STONE[5], column, row);
        // Juntas entre os blocos de pedra e veios de energia em alguns deles.
        else if (column % 23 === Math.floor(depth / 9) * 8 || depth % 9 === 0) block(context, CLIFF[3], column, row);
        else if (!bottom && hash(Math.floor(column / 4), 3) > 0.94 && depth > 8) block(context, depth % 3 ? "#25c4ea" : "#7cf0ff", column, row);
        continue;
      }
      const edge = !up(column - 1, row) || !up(column + 1, row) || !up(column, row - 1) || !up(column, row + 1);
      if (edge) { block(context, STONE[0], column, row); continue; }
      // Borda de cima iluminada.
      if (!up(column, row - 2) || !up(column - 2, row)) { block(context, PLATEAU[4], column, row); continue; }
      const patch = Math.sin(column / 31 + Math.sin(row / 17) * 1.4) + Math.sin(row / 23 + column / 47);
      const shade = patch > 0.9 ? 3 : patch > -0.5 ? 2 : 1;
      block(context, PLATEAU[shade], column, row);
      // Lajes rachadas e cascalho com sombra.
      if (noise > 0.996) { block(context, STONE[7], column, row, 3, 1); block(context, STONE[4], column, row + 1, 3, 1); block(context, STONE[2], column, row + 2, 3, 1); }
      else if (noise < 0.004) block(context, PLATEAU[0], column, row, 6, 1);
      else if (noise < 0.007) block(context, PLATEAU[4], column, row, 4, 1);
    }
  }

  // Rachaduras elétricas partindo do centro da pedreira.
  const cracks = [
    [[640, 296], [613, 287], [589, 293], [565, 281]],
    [[640, 296], [667, 275], [694, 278], [709, 260]],
    [[640, 296], [628, 323], [643, 341], [637, 362]],
    [[640, 296], [679, 317], [706, 320], [727, 338]],
  ];
  const toCell = ([x, y]) => [Math.round((x - originX) / CELL), Math.round((y - originY) / CELL)];
  // Primeiro o sulco escuro de todas, depois a luz lá no fundo.
  for (const lit of [false, true]) for (const crack of cracks) {
    for (let i = 0; i < crack.length - 1; i += 1) {
      const [x0, y0] = toCell(crack[i]);
      const [x1, y1] = toCell(crack[i + 1]);
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let step = 0; step <= steps; step += 1) {
        const column = Math.round(x0 + ((x1 - x0) * step) / steps);
        const row = Math.round(y0 + ((y1 - y0) * step) / steps);
        if (at(column, row) < 0.08) continue;
        if (!lit) block(context, "#1a2036", column - 1, row - 1, 4, 5);
        else block(context, i === 2 ? "#0f86b0" : i === 0 ? "#7cf0ff" : "#25c4ea", column, row, 1, 2);
      }
    }
  }
  return canvas;
}

function rockShape(rock) {
  const halfWidth = rock.w / 2;
  if (rock.kind === "spire") {
    // Pilar que afina para cima, com base larga.
    return (x, y) => {
      const t = y / rock.h; // 0 no topo, 1 na base
      if (t < 0 || t > 1) return false;
      const width = halfWidth * (0.45 + 0.55 * Math.pow(t, 0.7)) + (t > 0.86 ? (t - 0.86) * 30 : 0);
      return Math.abs(x) <= width;
    };
  }
  // Pedra: contorno polar irregular, com a base achatada no chão.
  const centerY = rock.h * 0.56;
  const radiusY = rock.h * 0.56;
  return (x, y) => {
    if (y > rock.h - 1) return false;
    const nx = x / halfWidth;
    const ny = (y - centerY) / radiusY;
    const angle = Math.atan2(ny, nx);
    const lobe = 0.84 + 0.1 * Math.sin(angle * 3 + rock.seed * 1.7) + 0.05 * Math.sin(angle * 5 - rock.seed);
    return Math.hypot(nx, ny) <= lobe;
  };
}

// Luz da pedra em facetas: cada fatia do contorno tem um plano com luz própria.
function boulderLight(rock, x, y) {
  const nx = x / (rock.w / 2);
  const ny = (y - rock.h * 0.56) / (rock.h * 0.56);
  const facets = 7;
  const angle = Math.atan2(ny, nx);
  const facet = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * facets + rock.seed * 0.37) % facets;
  const facetAngle = ((facet + 0.5) / facets) * Math.PI * 2 - Math.PI;
  const radial = Math.min(1, Math.hypot(nx, ny));
  // Luz vem de cima à esquerda; o miolo da pedra fica num plano médio.
  const lit = -(Math.cos(facetAngle) * 0.55 + Math.sin(facetAngle) * 0.85) * radial + (1 - radial) * 0.35;
  return { lit, facet };
}

/** Sprite de uma rocha; devolve o canvas e onde ele fica no mapa. */
export function drawRockSprite(rock) {
  const pad = 9;
  const width = rock.w + pad * 2;
  const height = rock.h + pad * 2;
  const [canvas, context] = makeCanvas(width, height);
  const columns = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const shape = rockShape(rock);
  const inside = (column, row) => {
    const x = column * CELL + CELL / 2 - pad - rock.w / 2;
    const y = row * CELL + CELL / 2 - pad;
    return shape(x, y);
  };
  const vein = VEINS[rock.vein];

  // Sombra oval no chão, puxada para a direita (luz vem da esquerda).
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * CELL + CELL / 2 - pad - rock.w / 2 - 2;
      const y = row * CELL + CELL / 2 - pad - rock.h + 1;
      const d = (x / (rock.w * 0.56)) ** 2 + (y / 3.2) ** 2;
      if (d <= 1) block(context, "rgba(10,14,40,.32)", column, row);
    }
  }

  const topRow = rows;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      if (!inside(column, row)) continue;
      const edge = !inside(column - 1, row) || !inside(column + 1, row) || !inside(column, row - 1) || !inside(column, row + 1);
      if (edge) { block(context, STONE[0], column, row); continue; }
      const x = column * CELL + CELL / 2 - pad - rock.w / 2;
      const y = row * CELL + CELL / 2 - pad;
      const noise = hash(column + rock.seed * 17, row - rock.seed * 5);
      let index;
      if (rock.kind === "spire") {
        // Luz pela esquerda, faixa clara de aresta e lado direito na sombra.
        const side = x / (rock.w / 2);
        index = side < -0.35 ? 6 : side < 0.1 ? 5 : side < 0.5 ? 3 : 2;
      } else {
        const { lit } = boulderLight(rock, x, y);
        index = Math.max(2, Math.min(7, Math.round(4 + lit * 3.2)));
        if (!inside(column, row - 1)) index = Math.min(8, index + 2);
        if (y > rock.h * 0.86) index = Math.max(1, index - 2);
      }
      if (noise > 0.97) index = Math.max(1, index - 1);
      block(context, STONE[index], column, row);
    }
  }

  // Pedra comum (praia e campo): sem veios nem cristais, com um pouco de musgo.
  if (rock.plain) {
    for (let i = 0; i < rock.w * 0.8; i += 1) {
      const column = Math.round(columns * (0.15 + 0.7 * hash(i, rock.seed)));
      const row = Math.round(pad + rock.h * (0.78 + 0.18 * hash(rock.seed, i)));
      if (inside(column, row) && inside(column + 2, row + 1)) block(context, i % 3 ? "#32804d" : "#5db46a", column, row, 2, 1);
    }
    return { canvas, x: rock.x - rock.w / 2 - pad, y: rock.y - rock.h - pad, width, height };
  }

  // Veios elétricos: zigue-zague descendo pela face da rocha.
  const veinCount = rock.kind === "spire" ? 1 : rock.w > 40 ? 2 : 1;
  const veinSpacing = Math.round(rock.w / CELL / 4);
  for (let v = 0; v < veinCount; v += 1) {
    let column = Math.round(columns / 2 + (v - (veinCount - 1) / 2) * veinSpacing + (hash(rock.seed, v) - 0.5) * 3);
    let row = Math.round((rock.kind === "spire" ? 6 : rock.h * 0.35) / CELL + pad / CELL);
    let guard = 0;
    while (guard++ < 60 && inside(column, row + 1)) {
      if (inside(column, row)) {
        block(context, vein.glow, column + 1, row, 2, 1);
        block(context, guard % 6 === 1 ? vein.core : vein.line, column, row, 2, 1);
      }
      row += 1;
      if (hash(column * 3 + v, row + rock.seed) > 0.55) column += hash(row, column + v) > 0.5 ? 1 : -1;
    }
  }

  // Cristais no topo.
  const crystal = (column, row, tall) => {
    for (let k = 0; k < tall; k += 1) {
      const half = k > tall - 3 ? tall - k : 3;
      block(context, STONE[0], column - half - 1, row - k, half * 2 + 2, 1);
      block(context, vein.line, column - half, row - k, half * 2, 1);
      block(context, vein.core, column - half + (half > 1 ? 1 : 0), row - k, 1, 1);
      block(context, vein.glow, column + half - 1, row - k, 1, 1);
    }
    block(context, STONE[0], column - 1, row - tall, 2, 1);
  };
  if (rock.kind === "spire") {
    crystal(Math.round(columns / 2), pad + 10, 13);
  } else {
    let firstRow = topRow;
    const middle = Math.round(columns / 2);
    for (let row = 0; row < rows; row += 1) if (inside(middle, row)) { firstRow = row; break; }
    crystal(middle - 6, firstRow + 5, 9 + (rock.seed % 2) * 2);
    if (rock.w > 40) crystal(middle + 5, firstRow + 6, 7);
  }

  return {
    canvas,
    x: rock.x - rock.w / 2 - pad,
    y: rock.y - rock.h - pad,
    width,
    height,
  };
}
