// Nébula-7, a ilha da campanha: lugares e colisão, sem nenhum desenho.
// A arte fica em island-art.js; o desenho, a colisão e os testes usam estes mesmos números.
// Medidas em unidades do mapa (32 por tile), como em Ampéria (city-map.js).
import { ROCK_FIELD_STAIRS, insideRockBlocker, onCliff, onPlateau } from "./rocks-art.js";
import { TILE } from "./city-map.js";

export const ISLAND_WIDTH = 62 * TILE;
export const ISLAND_HEIGHT = 44 * TILE;

const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
/** Ruído suave (0 a 1) com manchas de `size` unidades. */
export function smoothNoise(x, y, size) {
  const gx = x / size, gy = y / size;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  const ease = (t) => t * t * (3 - 2 * t);
  const fx = ease(gx - ix), fy = ease(gy - iy);
  const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
  const bottom = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}

function segmentDistance(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - x1 - dx * t, y - y1 - dy * t);
}

// Terra firme: cápsulas [x1, y1, x2, y2, raio] fundidas umas nas outras.
const LAND = [
  [560, 335, 800, 325, 235], // norte: a pedreira
  [1130, 430, 1330, 490, 200], // nordeste: o porto
  [800, 330, 1130, 430, 165], // entre a pedreira e o porto
  [700, 650, 1180, 660, 290], // meio
  [810, 950, 1100, 980, 290], // sul: o bosque
];
// Ilhotas soltas (só enfeite: não dá para chegar nelas).
const ISLETS = [[1610, 1180, 1660, 1190, 54], [170, 1080, 196, 1088, 40], [1250, 118, 1290, 122, 30]];
const MELT = 90;

/** Distância até o litoral: negativa em terra, positiva no mar. */
export function shoreDistance(x, y) {
  let land = Infinity;
  for (const [x1, y1, x2, y2, r] of LAND) {
    const d = segmentDistance(x, y, x1, y1, x2, y2) - r;
    const h = Math.max(0, MELT - Math.abs(land - d)) / MELT;
    land = Number.isFinite(land) ? Math.min(land, d) - (h * h * MELT) / 4 : d;
  }
  for (const [x1, y1, x2, y2, r] of ISLETS) land = Math.min(land, segmentDistance(x, y, x1, y1, x2, y2) - r);
  return land + (smoothNoise(x, y, 110) - 0.5) * 46 + (smoothNoise(x + 900, y, 34) - 0.5) * 14;
}

/** Largura da faixa de areia em cada ponto da praia. */
export const sandWidth = (x, y) => 40 + smoothNoise(x, y + 500, 150) * 34;

// Lagoa de energia no meio do campo.
export const ISLAND_LAGOON = Object.freeze({ x: 790, y: 770, rx: 88, ry: 46 });

// Calçadão do porto (tiles) e o cais de metal, iguais aos de Ampéria.
export const PORT_PLAZA = Object.freeze({ x: 36, y: 14, w: 11, h: 5 });
export const PORT_PIER = Object.freeze({ x: 47, y: 13, w: 8, h: 6 });
// Trapiche de madeira no oeste, de frente para as bolhas do Kraken.
export const FISHING_DOCK = Object.freeze({ x: 292, y: 718, w: 176, h: 52 });
export const KRAKEN_BUBBLES = Object.freeze({ x: 216, y: 742 });

// Navios ao sul do cais: a imagem inteira tem bastante margem transparente.
export const ISLAND_SHIP = Object.freeze({ x: 1404, y: 584, width: 720, height: 480 });
export const ISLAND_WRECK = Object.freeze({ x: 1440, y: 606, width: 540, height: 360 });

// Marcador de cada fase, onde o jogador para (`point`) e a distância que vale.
export const ISLAND_STAGES = Object.freeze({
  port: { marker: { x: 1408, y: 500 }, point: { x: 1408, y: 540 }, radius: 62 },
  forest: { marker: { x: 960, y: 1060 }, point: { x: 960, y: 1090 }, radius: 60 },
  quarry: { marker: { x: 640, y: 262 }, point: { x: 640, y: 292 }, radius: 50 },
  kraken: { marker: KRAKEN_BUBBLES, point: { x: 318, y: 742 }, radius: 48 },
});
export const ISLAND_CAPTAIN = Object.freeze({ x: 1474, y: 520 });
export const ISLAND_SPAWN = Object.freeze({ x: 960, y: 600 });
/** Quem chega de navio desembarca no cais. */
export const ISLAND_ARRIVAL = Object.freeze({ x: 1560, y: 560 });

// Trilhas de terra que ligam as fases.
export const ISLAND_TRAILS = Object.freeze([
  [[1160, 508], [1060, 548], [960, 600]],
  [[960, 600], [820, 566], [700, 520], [640, 424]],
  [[960, 600], [820, 640], [640, 690], [460, 744]],
  [[960, 600], [990, 740], [940, 880], [960, 1070]],
  [[975, 690], [1120, 740], [1330, 812]],
]);
export const TRAIL_WIDTH = 21;
export function trailDistance(x, y) {
  let best = Infinity;
  for (const trail of ISLAND_TRAILS) {
    for (let i = 1; i < trail.length; i += 1) best = Math.min(best, segmentDistance(x, y, ...trail[i - 1], ...trail[i]));
  }
  // A clareira do bosque, em volta do marcador.
  const clearing = Math.hypot((x - 960) / 1.35, y - 1072) - 44;
  return Math.min(best - TRAIL_WIDTH, clearing) + (smoothNoise(x, y, 26) - 0.5) * 13;
}

export const ISLAND_BUILDINGS = Object.freeze([
  { id: "warehouse", kind: "warehouse", x: 37, w: 9.4, h: 4.9, bottom: 13.9, depth: 2.6, seed: 1 },
]);

const lagoonValue = (x, y, grow = 0) => ((x - ISLAND_LAGOON.x) / (ISLAND_LAGOON.rx + grow)) ** 2 + ((y - ISLAND_LAGOON.y) / (ISLAND_LAGOON.ry + grow)) ** 2;
const inRect = (x, y, r, grow = 0) => x >= r.x - grow && x < r.x + r.w + grow && y >= r.y - grow && y < r.y + r.h + grow;
const fromTiles = ({ x, y, w, h }) => ({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE });
const PLAZA_BOX = fromTiles(PORT_PLAZA);
const PIER_BOX = fromTiles(PORT_PIER);

// Bosque: árvores numa malha embaralhada, sem fechar a trilha nem a clareira.
function growForest() {
  const trees = [];
  for (let row = 0; row < 9; row += 1) {
    for (let column = 0; column < 11; column += 1) {
      const x = Math.round(590 + column * 72 + (row % 2) * 36 + (hash(column, row) - 0.5) * 26);
      const y = Math.round(872 + row * 46 + (hash(row, column + 40) - 0.5) * 18);
      if (shoreDistance(x, y) > -66 || trailDistance(x, y) < 34) continue;
      // Uma copa logo abaixo da clareira taparia o marcador.
      if (Math.abs(x - 960) < 74 && y > 1072 && y < 1180) continue;
      const pick = hash(x, y);
      trees.push({ kind: pick < 0.44 ? "pine" : pick < 0.8 ? "oak" : "tree", x, y });
    }
  }
  return trees;
}

// Enfeites altos: `x`, `y` é o pé.
export const ISLAND_PROPS = Object.freeze([
  ...growForest(),
  // Árvores soltas no campo.
  ...[[430, 560], [505, 610], [560, 560], [1090, 640], [1180, 660], [1262, 676], [690, 850], [600, 800], [1230, 900], [1120, 830], [930, 470], [1010, 420], [905, 380]]
    .map(([x, y], index) => ({ kind: index % 3 === 1 ? "pine" : "tree", x, y })),
  // Coqueiros na praia.
  ...[[426, 660], [536, 862], [562, 934], [1440, 706], [1396, 856], [610, 1128], [980, 240], [1636, 1186], [182, 1084], [1326, 1010], [388, 488]].map(([x, y], index) => ({ kind: index % 2 ? "palmLeft" : "palm", x, y })),
  // Arbustos.
  ...[[900, 560], [1040, 630], [740, 610], [560, 760], [690, 718], [890, 806], [1070, 900], [1240, 770], [1100, 500], [480, 480], [870, 470], [1150, 690], [700, 480], [1010, 800]].map(([x, y]) => ({ kind: "bush", x, y })),
  // Postes do porto e das trilhas.
  ...[[1176, 470], [1290, 470], [1532, 440], [1660, 440], [1180, 624], [1330, 624], [890, 556], [604, 446], [480, 700], [1016, 930], [1260, 770]].map(([x, y]) => ({ kind: "lamp", x, y })),
  // Carga: contêineres no calçadão e no cais.
  { kind: "crate", x: 1200, y: 597, color: 1 }, { kind: "crate", x: 1296, y: 597, color: 0 }, { kind: "crate", x: 1652, y: 498, color: 2 },
  { kind: "crane", x: 1712, y: 590 },
  { kind: "lighthouse", x: 1360, y: 800 },
]);

// Pedras soltas (as da pedreira ficam em rocks-art.js).
export const ISLAND_BOULDERS = Object.freeze([
  [430, 420, 40, 30], [412, 566, 30, 24], [590, 1020, 38, 30], [1420, 760, 44, 34], [1300, 920, 34, 26], [1210, 1120, 42, 32],
  [1090, 300, 36, 28], [840, 1200, 40, 30], [1068, 816, 28, 22], [540, 690, 26, 20], [900, 690, 26, 20], [1590, 1190, 34, 28],
].map(([x, y, w, h], index) => Object.freeze({ kind: "boulder", plain: true, x, y, w, h, seed: index + 20 })));

// Área sólida de cada enfeite, a partir do pé.
const SOLID = {
  tree: [-16, -12, 32, 16], oak: [-16, -12, 32, 16], pine: [-13, -11, 26, 14], palm: [-9, -9, 18, 12], palmLeft: [-9, -9, 18, 12],
  bush: [-12, -10, 24, 12], lamp: [-8, -8, 16, 12], crate: [-4, -44, 88, 52], crane: [-44, -26, 88, 30], lighthouse: [-38, -34, 76, 40],
};
export const ISLAND_BLOCKERS = Object.freeze([
  ...ISLAND_PROPS.map(({ kind, x, y }) => { const [dx, dy, w, h] = SOLID[kind]; return { x: x + dx, y: y + dy, w, h }; }),
  ...ISLAND_BOULDERS.map(({ x, y, w, h }) => ({ x: x - w / 2, y: y - h * 0.4, w, h: h * 0.45 })),
  ...ISLAND_BUILDINGS.map((b) => fromTiles({ x: b.x + 0.3, y: b.bottom - b.depth, w: b.w - 0.6, h: b.depth })),
  { x: ISLAND_CAPTAIN.x - 12, y: ISLAND_CAPTAIN.y - 10, w: 24, h: 12 },
]);

export const onPortStone = (x, y, grow = 0) => inRect(x, y, PLAZA_BOX, grow) || inRect(x, y, PIER_BOX, grow);
/** Em cima de um cais ou do calçadão, contando a borda e as estacas (a espuma não passa por cima). */
export const onDeck = (x, y) => onPortStone(x, y, 1) || inRect(x, y, { ...FISHING_DOCK, h: FISHING_DOCK.h + 4 }, 1);
export const inLagoon = (x, y, grow = 0) => lagoonValue(x, y, grow) < 1;

/** Um ponto do mapa está em terra firme (ou num cais) e livre de obstáculos? */
export function islandPointFree(x, y) {
  const deck = onPortStone(x, y) || inRect(x, y, FISHING_DOCK);
  if (!deck && shoreDistance(x, y) > -9) return false;
  if (inLagoon(x, y, 8) || insideRockBlocker(x, y)) return false;
  return !ISLAND_BLOCKERS.some((box) => inRect(x, y, box));
}

const FOOT_SAMPLES = [[0, 0], [-10, 0], [10, 0], [-7, 6], [7, 6], [0, 8]];

// Na Pedreira Elétrica só se sobe ou desce o penhasco pela escada.
function crossesCliff(x, y) {
  const { x: left, width } = ROCK_FIELD_STAIRS;
  if (x >= left + 5 && x <= left + width - 5) return false;
  let up = 0;
  for (const [dx, dy] of FOOT_SAMPLES) {
    if (onCliff(x + dx, y + dy)) return true;
    if (onPlateau(x + dx, y + dy)) up += 1;
  }
  return up > 0 && up < FOOT_SAMPLES.length;
}

/** O personagem (pés em x, y) cabe neste lugar? */
export function isIslandWalkable(x, y) {
  return !crossesCliff(x, y) && FOOT_SAMPLES.every(([dx, dy]) => islandPointFree(x + dx, y + dy));
}

