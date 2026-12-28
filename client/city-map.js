// Ampéria, a cidade da energia no continente: dados do mapa e colisão.
// Tudo é medido em "tiles" de 32 unidades do mapa (mapa de 100×75 tiles).
// A arte fica em city-art.js; aqui só ficam os lugares, para que o desenho,
// a colisão e os testes usem exatamente os mesmos números.

export const TILE = 32;
export const CITY_COLUMNS = 100;
export const CITY_ROWS = 75;
export const CITY_WIDTH = CITY_COLUMNS * TILE;
export const CITY_HEIGHT = CITY_ROWS * TILE;
// Toda a arte da cidade usa 1 pixel por unidade do mapa (32 px por tile), a mesma
// densidade do personagem, para dar espaço a bastante detalhe.
export const GROUND_SCALE = 1;

// Terra firme onde o jogador pode andar: ao norte e a oeste fica a mata
// atrás da cerca de energia; ao sul e a leste, o mar.
export const CITY_LAND = Object.freeze({ x0: 4, y0: 6, x1: 84, y1: 68 });

// Cais que entra no mar a leste, onde o navio fica atracado.
export const CITY_PIER = Object.freeze({ x: 84, y: 37, w: 8, h: 6 });
// Navio atracado ao lado sul do cais, com a proa para o mar (arte em city-art.js, 1 px = 2 unidades).
// O mesmo navio da ilha (public/raivolt-repaired-ship.png, 1920×1280 com bastante margem
// transparente): a imagem inteira mede 720×480 aqui, e o navio em si fica no mar logo ao sul do cais.
// (afastado do cais e do muro do calçadão para a vela e a espuma não ficarem por cima deles).
export const CITY_SHIP = Object.freeze({ x: 2580, y: 1352, width: 720, height: 480 });
// Ponta do cais: chegando aqui aparece a opção de navegar de volta.
export const CITY_SHIP_APPROACH = Object.freeze({ x: 2880, y: 1316 });
export const CITY_SHIP_RADIUS = 70;
// O capitão espera no cais, ao lado do navio.
export const CITY_CAPTAIN = Object.freeze({ x: 2900, y: 1236 });
// Seu Tobias, o pescador, pesca na beira norte do cais (missão "A Rede do Pescador").
export const CITY_FISHER = Object.freeze({ x: 2784, y: 1214 });
export const CITY_FISHER_RADIUS = 40;
// Dona Celeste espera em frente à casa dela, nas casas do oeste (missão "O Gato Eletrizado").
export const CITY_CAT_LADY = Object.freeze({ x: 332, y: 944 });
export const CITY_CAT_LADY_RADIUS = 52;
// Téo Fusível, o técnico da usina, pede ajuda ao lado do portão (missão principal "Apagão na Usina").
export const CITY_TECHNICIAN = Object.freeze({ x: 452, y: 542, talk: Object.freeze({ x: 452, y: 564 }) });
export const CITY_TECHNICIAN_RADIUS = 48;
// A caixa de papelão do Corvo, encostada no armazém do porto (missão principal "Carga Clandestina", só à noite).
export const CITY_INFORMANT = Object.freeze({ x: 2506, y: 1588, talk: Object.freeze({ x: 2506, y: 1612 }) });
export const CITY_INFORMANT_RADIUS = 48;
// Guarda Bento, ao lado do portão norte do lago do parque (missão "Peixes Faiscantes").
export const CITY_GUARD = Object.freeze({ x: 1014, y: 1440, talk: Object.freeze({ x: 1014, y: 1474 }) });
export const CITY_GUARD_RADIUS = 54;
// Moradores no parque e na praça da Grande Bobina: `talk` é onde o jogador para para conversar.
export const CITY_VILLAGERS = Object.freeze([
  { id: "kid", x: 1204, y: 1472, talk: { x: 1204, y: 1500 } },
  { id: "elder", x: 928, y: 1506, talk: { x: 906, y: 1532 } },
  { id: "icecream", x: 836, y: 1590, talk: { x: 844, y: 1620 } },
  { id: "painter", x: 1258, y: 1608, talk: { x: 1252, y: 1640 } },
  { id: "student", x: 1372, y: 1322, talk: { x: 1372, y: 1354 } },
  { id: "tourist", x: 1588, y: 1302, talk: { x: 1588, y: 1334 } },
].map((villager) => Object.freeze({ ...villager, talk: Object.freeze(villager.talk) })));
export const CITY_VILLAGER_RADIUS = 46;
// A corredora dá voltas no caminho em volta do lago (`speed` em radianos por segundo).
export const CITY_JOGGER = Object.freeze({ x: 1056, y: 1568, rx: 150, ry: 95, speed: 0.5 });
export const joggerPoint = (angle) => ({ x: CITY_JOGGER.x + Math.cos(angle) * CITY_JOGGER.rx, y: CITY_JOGGER.y + Math.sin(angle) * CITY_JOGGER.ry });
// Onde o personagem aparece ao desembarcar.
export const CITY_ARRIVAL = Object.freeze({ x: 2800, y: 1324 });

// Ruas (asfalto). As calçadas são 1 tile em volta de cada rua.
export const CITY_ROADS = Object.freeze([
  { x: 4, y: 38, w: 80, h: 4 },  // Avenida da Corrente (leste–oeste, até o cais)
  { x: 44, y: 6, w: 4, h: 62 },  // Avenida do Raio (norte–sul)
  { x: 4, y: 18, w: 80, h: 3 },  // Rua Norte
  { x: 4, y: 56, w: 80, h: 3 },  // Rua Sul
  { x: 20, y: 18, w: 3, h: 41 }, // Rua Oeste
  { x: 66, y: 18, w: 3, h: 41 }, // Rua Leste
]);
// Ruas por onde passam os carros flutuantes (as avenidas cruzam a praça).
export const CITY_TRAFFIC_ROADS = Object.freeze([2, 3, 4, 5]);

// Praça central com o monumento da bobina de Tesla.
export const CITY_PLAZA = Object.freeze({ x: 46, y: 40, r: 5.5 });
export const CITY_MONUMENT = Object.freeze({ x: 46, y: 40, r: 1.6 });
// Pátio da Torre Ampéria, com fontes de energia.
export const CITY_HQ_COURT = Object.freeze({ x: 49, y: 7, w: 16, h: 10 });

// Praça da feira, calçada de tijolinhos embaixo das barracas.
export const CITY_MARKET_SQUARE = Object.freeze({ x: 49, y: 43, w: 16, h: 12 });

// Parque com lago de energia (quarteirão sudoeste do centro).
export const CITY_PARK = Object.freeze({ x: 24, y: 43, w: 19, h: 12 });
export const CITY_POND = Object.freeze({ x: 33, y: 49, rx: 4, ry: 2.4 });

/**
 * Prédios, em tiles. Toda a arte é pixel art desenhada em city-art.js (`kind`,
 * com a variação `style`), com largura `w` e altura `h`, apoiada na linha
 * `bottom`; só a faixa de baixo (`depth`) é sólida, então o personagem passa
 * atrás da parte de cima (telhados e andares altos).
 */
export const CITY_BUILDINGS = Object.freeze([
  // Norte: usina, edifícios e a Torre Ampéria.
  { id: "plant", kind: "plant", x: 5.5, w: 12, h: 8, bottom: 16.6, depth: 4 },
  { id: "tower", kind: "tower", style: 0, x: 24.4, w: 4.2, h: 11, bottom: 16.6, depth: 2.4 },
  { id: "tower", kind: "tower", style: 1, x: 30, w: 4.4, h: 12.5, bottom: 16.6, depth: 2.4 },
  { id: "tower", kind: "tower", style: 2, x: 36.4, w: 5.6, h: 10, bottom: 16.6, depth: 2.4 },
  { id: "hq", kind: "hq", x: 53.6, w: 4.8, h: 15.4, bottom: 16.6, depth: 2.6 },
  { id: "tower", kind: "tower", style: 1, x: 70.4, w: 5.6, h: 13, bottom: 16.6, depth: 2.4 },
  { id: "tower", kind: "tower", style: 0, x: 77.6, w: 4.4, h: 11.5, bottom: 16.6, depth: 2.4 },
  // Centro: casas, serviços e lojas.
  { id: "house", kind: "house", style: 4, x: 5.2, w: 6.4, h: 5.6, bottom: 28.6, depth: 2.6 },
  { id: "house", kind: "house", style: 0, x: 12.2, w: 6.4, h: 5.6, bottom: 28.6, depth: 2.6 },
  { id: "house", kind: "house", style: 1, x: 5.2, w: 6.4, h: 5.6, bottom: 36.6, depth: 2.6 },
  { id: "house", kind: "house", style: 2, x: 12.2, w: 6.4, h: 5.6, bottom: 36.6, depth: 2.6 },
  { id: "recharge", kind: "recharge", x: 24.2, w: 9.6, h: 7.4, bottom: 36.6, depth: 4 },
  { id: "battery", kind: "battery", x: 34.6, w: 7.8, h: 7, bottom: 36.6, depth: 3.6 },
  { id: "arcade", kind: "arcade", x: 49.2, w: 8, h: 8, bottom: 36.6, depth: 3.6 },
  { id: "market", kind: "market", x: 57.6, w: 7.2, h: 6.6, bottom: 36.6, depth: 3.4 },
  { id: "lab", kind: "lab", x: 70.4, w: 12.4, h: 7.6, bottom: 36.6, depth: 4.2 },
  // Sul: casas e armazéns do porto.
  { id: "house", kind: "house", style: 3, x: 5.2, w: 6.2, h: 5.6, bottom: 47.8, depth: 2.6 },
  { id: "house", kind: "house", style: 4, x: 12.2, w: 6.2, h: 5.6, bottom: 47.8, depth: 2.6, mirror: true },
  { id: "house", kind: "house", style: 0, x: 5.2, w: 6.2, h: 5.6, bottom: 54.6, depth: 2.6, mirror: true },
  { id: "house", kind: "house", style: 1, x: 12.2, w: 6.2, h: 5.6, bottom: 54.6, depth: 2.6, mirror: true },
  { id: "warehouse", kind: "warehouse", x: 70.6, w: 12, h: 5.2, bottom: 48.8, depth: 3.4 },
  { id: "house", kind: "house", style: 2, x: 5.4, w: 6, h: 5.6, bottom: 65.6, depth: 2.6 },
  { id: "house", kind: "house", style: 3, x: 12.2, w: 6, h: 5.6, bottom: 65.6, depth: 2.6 },
  { id: "house", kind: "house", style: 4, x: 24.4, w: 6, h: 5.6, bottom: 65.6, depth: 2.6 },
  { id: "house", kind: "house", style: 1, x: 30.6, w: 6, h: 5.6, bottom: 65.6, depth: 2.6 },
  { id: "house", kind: "house", style: 0, x: 36.8, w: 6, h: 5.6, bottom: 65.6, depth: 2.6, mirror: true },
  { id: "house", kind: "house", style: 2, x: 49.4, w: 6, h: 5.6, bottom: 65.6, depth: 2.6, mirror: true },
  { id: "house", kind: "house", style: 3, x: 55.8, w: 6, h: 5.6, bottom: 65.6, depth: 2.6, mirror: true },
  { id: "warehouse", kind: "warehouse", x: 70.6, w: 11, h: 5, bottom: 65.6, depth: 3.4, seed: 2 },
]);

/** O ponto (em unidades do mapa) fica no asfalto de alguma rua? */
export function isOnRoad(x, y) {
  return CITY_ROADS.some((road) => inRect(x, y, tileRect(road)));
}

/** Altura da arte de um prédio, em tiles. */
export function buildingHeight(building) {
  return building.h;
}

// Barracas da feira (tiles).
export const CITY_STALLS = Object.freeze([
  { x: 50, y: 45, color: 0 }, { x: 54, y: 45, color: 1 }, { x: 58, y: 45, color: 2 }, { x: 62, y: 45, color: 0 },
  { x: 50, y: 50, color: 2 }, { x: 54, y: 50, color: 0 }, { x: 58, y: 50, color: 1 },
]);

// Postes de luz, semáforos, árvores, bancos, contêineres e torres de energia (tiles).
export const CITY_PROPS = Object.freeze([
  // Postes ao longo da avenida principal e da avenida do raio.
  ...[11.9, 18.9, 26, 33.9, 57, 65, 71, 82.5].map((x) => ({ kind: "lamp", x, y: 37.2 })),
  ...[8, 16, 26, 34, 58, 64, 74, 82].map((x) => ({ kind: "lamp", x, y: 42.6 })),
  ...[10, 24, 30, 36, 60].map((y) => ({ kind: "lamp", x: 43.2, y })),
  ...[10, 24, 30, 52, 64].map((y) => ({ kind: "lamp", x: 48.6, y })),
  // Semáforos nos cruzamentos.
  ...[[19.4, 17.6], [23.6, 21.6], [65.4, 17.6], [69.6, 21.6], [19.4, 55.6], [23.6, 59.6], [65.4, 55.6], [69.6, 59.6]].map(([x, y]) => ({ kind: "signal", x, y })),
  // Parque.
  ...[[25, 44], [28, 44.5], [38, 44], [41, 45], [25, 52], [27, 54], [40, 53], [42, 50], [30, 53.5], [36, 54]].map(([x, y]) => ({ kind: "tree", x, y })),
  { kind: "bench", x: 29, y: 47 }, { kind: "bench", x: 35, y: 47 }, { kind: "bench", x: 31, y: 52.5 },
  // Árvores soltas pela cidade.
  ...[[6, 30.6], [17.6, 30.6], [6, 50], [17.6, 50], [60, 55.2], [52, 55.2], [19.2, 63], [43.5, 64.6], [62.6, 64.6], [48.2, 14], [64.4, 14]].map(([x, y]) => ({ kind: "tree", x, y })),
  // Bosquinhos atrás das lojas (o personagem pode passear entre as árvores).
  ...[[25, 25], [29.5, 24.4], [34, 25.6], [38.5, 24.6], [42, 25.4], [51, 25], [56, 24.4], [61, 25.6], [64.4, 24.2], [72, 25], [76.4, 24.4], [81, 25.6]].map(([x, y]) => ({ kind: "tree", x, y })),
  // Arbustos nos cantos dos quarteirões e ao lado das portas.
  ...[[23.8, 22.8], [43, 22.8], [49.8, 22.8], [65, 22.8], [70.6, 22.8], [83, 22.8], [27.6, 27.8], [36.4, 27.6], [53.6, 27.8], [59, 27.4], [74, 27.8], [79, 27.6],
    [19.6, 26], [19.6, 34], [19.6, 46], [19.6, 53], [69.4, 58.6], [83, 58.6], [69.6, 46.4], [83, 46.4]].map(([x, y]) => ({ kind: "bush", x, y })),
  // Torres de energia ao lado da usina.
  { kind: "pylon", x: 19.4, y: 9.5 }, { kind: "pylon", x: 19.4, y: 15 },
  // Contêineres no porto.
  { kind: "crate", x: 72, y: 52.6, color: 0 }, { kind: "crate", x: 75, y: 52.6, color: 1 }, { kind: "crate", x: 78, y: 52.6, color: 2 },
  { kind: "crate", x: 73.5, y: 54.6, color: 1 }, { kind: "crate", x: 77, y: 54.6, color: 0 },
  // Postes no cais.
  { kind: "lamp", x: 85, y: 37.4 }, { kind: "lamp", x: 89, y: 37.4 },
]);

/** Postes de luz onde o gato Fiapo pode estar preso: longe da casa da dona e fora do cais. */
export const CITY_CAT_POLES = Object.freeze(CITY_PROPS
  .filter((prop) => prop.kind === "lamp" && prop.x < CITY_LAND.x1
    && Math.hypot(prop.x * TILE - CITY_CAT_LADY.x, prop.y * TILE - CITY_CAT_LADY.y) > 16 * TILE)
  .map(({ x, y }) => Object.freeze({ x: x * TILE, y: y * TILE })));
/** Pés do personagem ao lado do poste (onde ele volta depois de cair na missão). */
export const catPoleApproach = (pole) => ({ x: pole.x, y: pole.y + 26 });
export const CITY_CAT_POLE_RADIUS = 48;

// Área sólida de cada tipo de enfeite, em unidades do mapa, a partir do ponto (pé).
const PROP_BLOCKERS = {
  lamp: { x: -8, y: -8, w: 16, h: 12 },
  signal: { x: -8, y: -8, w: 16, h: 12 },
  tree: { x: -16, y: -12, w: 32, h: 16 },
  bush: { x: -12, y: -10, w: 24, h: 12 },
  bench: { x: -28, y: -16, w: 56, h: 20 },
  pylon: { x: -20, y: -16, w: 40, h: 20 },
  crate: { x: -4, y: -44, w: 88, h: 52 },
};

const tileRect = ({ x, y, w, h }) => ({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE });
const inRect = (px, py, r) => px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;

/** Parte sólida de um prédio (a base), em unidades do mapa. */
export function buildingFootprint(building) {
  // A arte tem uma pequena margem dos lados (beiral e sombra); a base sólida é mais estreita.
  const inset = 0.3;
  return tileRect({ x: building.x + inset, y: building.bottom - building.depth, w: building.w - inset * 2, h: building.depth });
}

export const CITY_BLOCKERS = Object.freeze([
  ...CITY_BUILDINGS.map(buildingFootprint),
  ...CITY_STALLS.map(({ x, y }) => tileRect({ x, y, w: 3, h: 2 })),
  ...CITY_PROPS.map((prop) => {
    const box = PROP_BLOCKERS[prop.kind];
    return { x: prop.x * TILE + box.x, y: prop.y * TILE + box.y, w: box.w, h: box.h };
  }),
  // O capitão no cais.
  { x: CITY_CAPTAIN.x - 12, y: CITY_CAPTAIN.y - 10, w: 24, h: 12 },
  // O pescador e o balde dele.
  // (vai até um pouco abaixo dos pés, para o personagem não ficar por cima dele).
  { x: CITY_FISHER.x - 30, y: CITY_FISHER.y - 12, w: 46, h: 50 },
  // Dona Celeste e o lugar do gato (também até abaixo dos pés, como o pescador).
  { x: CITY_CAT_LADY.x - 14, y: CITY_CAT_LADY.y - 10, w: 58, h: 44 },
  // O técnico da usina e a caixa de ferramentas dele.
  { x: CITY_TECHNICIAN.x - 14, y: CITY_TECHNICIAN.y - 10, w: 56, h: 18 },
  // A caixa do Corvo (de dia também: é só uma caixa… ou não).
  { x: CITY_INFORMANT.x - 24, y: CITY_INFORMANT.y - 16, w: 48, h: 18 },
  // Guarda Bento e os moradores (a corredora não bloqueia o caminho).
  { x: CITY_GUARD.x - 14, y: CITY_GUARD.y - 10, w: 28, h: 26 },
  ...CITY_VILLAGERS.filter(({ id }) => id !== "elder").map(({ id, x, y }) => ({
    x: x - (id === "painter" ? 50 : 13), y: y - 10, w: id === "icecream" ? 76 : id === "painter" ? 63 : 26, h: 22,
  })),
]);

/** Onde fica a porta de um prédio (no chão, logo em frente à fachada). */
export function buildingDoor(building) {
  return { x: (building.x + building.w / 2) * TILE, y: building.bottom * TILE + 18 };
}

/** Prédios que têm nome e mostram um aviso quando o personagem chega à porta. */
export const CITY_PLACES = Object.freeze(CITY_BUILDINGS.filter((building) => !["house", "tower"].includes(building.id)));

/** Um ponto do mapa está em terra firme (ou no cais) e livre de obstáculos? */
export function cityPointFree(x, y) {
  const land = tileRect({ x: CITY_LAND.x0, y: CITY_LAND.y0, w: CITY_LAND.x1 - CITY_LAND.x0, h: CITY_LAND.y1 - CITY_LAND.y0 });
  if (!inRect(x, y, land) && !inRect(x, y, tileRect(CITY_PIER))) return false;
  if (Math.hypot(x / TILE - CITY_MONUMENT.x, y / TILE - CITY_MONUMENT.y) < CITY_MONUMENT.r) return false;
  const pond = CITY_POND;
  if (((x / TILE - pond.x) / pond.rx) ** 2 + ((y / TILE - pond.y) / pond.ry) ** 2 < 1) return false;
  return !CITY_BLOCKERS.some((box) => inRect(x, y, box));
}

const FOOT_SAMPLES = [[0, 0], [-10, 0], [10, 0], [-7, 6], [7, 6], [0, 8]];

/** O personagem (pés em x, y) cabe neste lugar? */
export function isCityWalkable(x, y) {
  return FOOT_SAMPLES.every(([dx, dy]) => cityPointFree(x + dx, y + dy));
}
