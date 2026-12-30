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
// Seu Anselmo, o porteiro da Torre Ampéria, ao lado da porta (missão principal "Cerco à Torre Ampéria").
export const CITY_DOORMAN = Object.freeze({ x: 1734, y: 542, talk: Object.freeze({ x: 1734, y: 564 }) });
export const CITY_DOORMAN_RADIUS = 46;
// A caixa de papelão do Corvo, encostada no armazém do porto (missão principal "Carga Clandestina", só à noite).
export const CITY_INFORMANT = Object.freeze({ x: 2506, y: 1588, talk: Object.freeze({ x: 2506, y: 1612 }) });
export const CITY_INFORMANT_RADIUS = 48;
// Guarda Bento, ao lado do portão norte do lago do parque (missão "Peixes Faiscantes").
export const CITY_GUARD = Object.freeze({ x: 1014, y: 1440, talk: Object.freeze({ x: 1014, y: 1474 }) });
export const CITY_GUARD_RADIUS = 54;
// Zé Caqui, o feirante, no corredor de baixo da feira (missão "Barracas em Curto").
export const CITY_VENDOR = Object.freeze({ x: 1824, y: 1696, talk: Object.freeze({ x: 1824, y: 1734 }) });
export const CITY_VENDOR_RADIUS = 52;
// Lila Correia, a carteira do bairro, na calçada das casas do sul (missão "Entregas do Bairro").
export const CITY_COURIER = Object.freeze({ x: 1168, y: 2124, talk: Object.freeze({ x: 1168, y: 2140 }) });
export const CITY_COURIER_RADIUS = 48;
// Pedaço do mapa coberto pelos efeitos da feira (curtos, fumaça e cordões de luz), em tiles.
export const CITY_FAIR = Object.freeze({ x: 48, y: 41, w: 19, h: 14 });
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
// Comandante Brasa, dos bombeiros, ao sul da praça (missão principal "O Coração de Ampéria"), e o caminhão dela.
export const CITY_COMMANDER = Object.freeze({ x: 1440, y: 1440, talk: Object.freeze({ x: 1440, y: 1468 }) });
export const CITY_COMMANDER_RADIUS = 72;
// Nina Rebite, ao lado do portão do armazém do sul (missão principal "Fábrica de Drones").
export const CITY_NINA = Object.freeze({ x: 2340, y: 2106, talk: Object.freeze({ x: 2318, y: 2132 }) });
export const CITY_NINA_RADIUS = 50;
export const CITY_FIRETRUCK = Object.freeze({ x: 1532, y: 1466 });
// Um bombeiro na entrada norte manda dar a volta.
export const CITY_FIREMAN = Object.freeze({ x: 1472, y: 1132 });
// Raio do cordão de cavaletes em volta da Grande Bobina: dali para dentro ninguém passa.
export const CITY_CORDON = 126;
// Com a praça interditada, quem costuma ficar perto da bobina espera do lado de fora.
const EVACUATED = Object.freeze({
  student: { x: 1262, y: 1366, talk: { x: 1262, y: 1396 } },
  tourist: { x: 1664, y: 1366, talk: { x: 1664, y: 1396 } },
});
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
  { x: 20, y: 18, w: 3, h: 44 }, // Rua Oeste (passa um pouco da Rua Sul, até o portal)
  { x: 66, y: 18, w: 3, h: 44 }, // Rua Leste (idem)
]);
// Ruas por onde passam os carros flutuantes (as avenidas cruzam a praça).
export const CITY_TRAFFIC_ROADS = Object.freeze([2, 3, 4, 5]);
/**
 * Portais nas duas pontas de cada rua com carros: eles entram por um e saem pelo outro. (x, y) é o meio
 * da rua, no chão; "front" fica de frente (ruas verticais) e "side", de lado (ruas horizontais).
 */
export const CITY_PORTALS = Object.freeze(CITY_TRAFFIC_ROADS.flatMap((road) => {
  const { x, y, w, h } = CITY_ROADS[road];
  return (w > h
    ? [{ x: x * TILE + 28, y: (y + h / 2) * TILE }, { x: (x + w) * TILE - 28, y: (y + h / 2) * TILE }]
    : [{ x: (x + w / 2) * TILE, y: y * TILE - 2 }, { x: (x + w / 2) * TILE, y: (y + h) * TILE - 2 }]
  ).map((point) => Object.freeze({ ...point, road, kind: w > h ? "side" : "front" }));
}));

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

// ------------------------------------------------------------------ enfeites sólidos do chão
// Em unidades do mapa. A arte (city-art.js) e a colisão leem daqui, para uma nunca ficar sem a outra.

const COURT = { x: CITY_HQ_COURT.x * TILE, y: CITY_HQ_COURT.y * TILE, w: CITY_HQ_COURT.w * TILE, h: CITY_HQ_COURT.h * TILE };
const PARK = { x: CITY_PARK.x * TILE, y: CITY_PARK.y * TILE, w: CITY_PARK.w * TILE, h: CITY_PARK.h * TILE };
const POND_X = CITY_POND.x * TILE;
const freezeAll = (list) => Object.freeze(list.map((item) => Object.freeze(item)));

/** Chafarizes do pátio da torre: (x, y) é o centro da bacia. */
export const CITY_FOUNTAINS = freezeAll([0.2, 0.8].map((at) => ({ x: Math.round(COURT.x + COURT.w * at), y: COURT.y + COURT.h * 0.7 + 4 })));
/** Cercas vivas do pátio da torre e do parque. */
export const CITY_HEDGES = freezeAll([
  ...[COURT.x + 10, COURT.x + COURT.w - 32].map((x) => ({ x, y: COURT.y + COURT.h * 0.3, w: 22, h: Math.round(COURT.h * 0.64) })),
  ...[PARK.y + 6, PARK.y + PARK.h - 18].flatMap((y) => [
    { x: PARK.x + 4, y, w: POND_X - 30 - PARK.x, h: 12 },
    { x: POND_X + 26, y, w: PARK.x + PARK.w - POND_X - 32, h: 12 },
  ]),
]);
/** Canteiros de flores do parque, com borda de pedra: (x, y) é o centro. */
export const CITY_FLOWER_BEDS = freezeAll([
  { x: PARK.x + 80, y: PARK.y + 54 }, { x: PARK.x + PARK.w - 56, y: PARK.y + 54 },
  { x: PARK.x + 84, y: PARK.y + PARK.h - 50 }, { x: PARK.x + PARK.w - 64, y: PARK.y + PARK.h - 58 },
]);
/** Espelho d'água da Grande Bobina e os oito canteiros redondos em volta dele. */
export const CITY_POOL_RADIUS = CITY_MONUMENT.r * TILE + 12;
export const CITY_PLANTERS = freezeAll(Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4 + Math.PI / 8;
  return { x: CITY_PLAZA.x * TILE + Math.cos(angle) * 95, y: CITY_PLAZA.y * TILE + Math.sin(angle) * 95 };
}));
/** Cabeços de amarração do cais. */
export const CITY_BOLLARDS = freezeAll([[14, CITY_PIER.h * TILE - 14], [CITY_PIER.w * TILE - 16, CITY_PIER.h * TILE - 14], [CITY_PIER.w * TILE - 16, 14]]
  .map(([dx, dy]) => ({ x: CITY_PIER.x * TILE + dx, y: CITY_PIER.y * TILE + dy })));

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
  { id: "krant", kind: "tower", style: 1, x: 70.4, w: 5.6, h: 13, bottom: 16.6, depth: 2.4 },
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

/** Caixas de correio, à direita da porta de cada casa: (x, y) é o canto de cima à esquerda da arte (20×30). */
export const CITY_MAILBOXES = freezeAll(CITY_BUILDINGS.filter(({ kind }) => kind === "house")
  .map((house) => ({ x: (house.x + house.w / 2) * TILE + 26, y: house.bottom * TILE - 4 })));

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

// Postes dos cordões de luz da feira.
export const CITY_POLES = freezeAll([[49.5, 45.4], [57.5, 45.4], [65.4, 45.4], [49.5, 50.4], [57.5, 50.4], [65.4, 50.4]].map(([x, y]) => ({ x: x * TILE, y: y * TILE })));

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
export function catPoleApproach(pole) {
  // Na frente do poste; se ali houver uma cerca viva, ao lado dele.
  const spots = [[0, 26], [-26, 0], [26, 0]].map(([dx, dy]) => ({ x: pole.x + dx, y: pole.y + dy }));
  return spots.find(({ x, y }) => isCityWalkable(x, y)) || spots[0];
}
export const CITY_CAT_POLE_RADIUS = 48;

// Área sólida de cada tipo de enfeite, em unidades do mapa, a partir do ponto (pé).
const PROP_BLOCKERS = {
  lamp: { x: -8, y: -8, w: 16, h: 12 },
  signal: { x: -8, y: -8, w: 16, h: 12 },
  tree: { x: -16, y: -12, w: 32, h: 16 },
  bush: { x: -17, y: -14, w: 34, h: 18 },
  bench: { x: -29, y: -30, w: 59, h: 34 },
  pylon: { x: -33, y: -16, w: 66, h: 20 },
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
  // Cercas vivas, caixas de correio, cabeços do cais e postes da feira.
  ...CITY_HEDGES.map(({ x, y, w, h }) => ({ x: x - 1, y: y - 5, w: w + 2, h: h + 8 })),
  ...CITY_MAILBOXES.map(({ x, y }) => ({ x: x + 1, y, w: 17, h: 29 })),
  ...CITY_BOLLARDS.map(({ x, y }) => ({ x: x - 10, y: y - 17, w: 20, h: 23 })),
  ...CITY_POLES.map(({ x, y }) => ({ x: x - 7, y: y - 8, w: 14, h: 11 })),
  // A corrente do calçadão, na beira do mar ao sul.
  { x: CITY_LAND.x0 * TILE, y: CITY_LAND.y1 * TILE - 24, w: (CITY_LAND.x1 - CITY_LAND.x0) * TILE, h: 24 },
  // O capitão no cais.
  { x: CITY_CAPTAIN.x - 12, y: CITY_CAPTAIN.y - 10, w: 24, h: 12 },
  // O pescador e o balde dele.
  // (vai até um pouco abaixo dos pés, para o personagem não ficar por cima dele).
  { x: CITY_FISHER.x - 30, y: CITY_FISHER.y - 12, w: 46, h: 50 },
  // Dona Celeste e o lugar do gato (também até abaixo dos pés, como o pescador).
  { x: CITY_CAT_LADY.x - 14, y: CITY_CAT_LADY.y - 10, w: 58, h: 44 },
  // O técnico da usina e a caixa de ferramentas dele.
  { x: CITY_TECHNICIAN.x - 14, y: CITY_TECHNICIAN.y - 10, w: 56, h: 18 },
  // O porteiro da Torre Ampéria.
  { x: CITY_DOORMAN.x - 14, y: CITY_DOORMAN.y - 10, w: 28, h: 18 },
  // A engenheira do armazém do sul.
  { x: CITY_NINA.x - 14, y: CITY_NINA.y - 10, w: 28, h: 16 },
  // O feirante e o cesto de caquis dele.
  { x: CITY_VENDOR.x - 14, y: CITY_VENDOR.y - 10, w: 58, h: 46 },
  // A carteira, as encomendas e o drone dela.
  { x: CITY_COURIER.x - 42, y: CITY_COURIER.y - 10, w: 90, h: 18 },
  // Os pés dos portais (o meio fica livre).
  ...CITY_PORTALS.flatMap(({ x, y, kind }) => (kind === "front"
    ? [{ x: x - 62, y: y - 8, w: 20, h: 12 }, { x: x + 42, y: y - 8, w: 20, h: 12 }]
    : [{ x: x - 14, y: y - 56, w: 28, h: 10 }, { x: x - 16, y: y + 46, w: 32, h: 12 }])),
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

// Enfeites redondos: centro e raios da parte sólida.
const ROUND_BLOCKERS = Object.freeze([
  { x: POND_X, y: CITY_POND.y * TILE + 2, rx: CITY_POND.rx * TILE + 14, ry: CITY_POND.ry * TILE + 11 }, // com as pedras da margem
  { x: CITY_PLAZA.x * TILE, y: CITY_PLAZA.y * TILE, rx: CITY_POOL_RADIUS, ry: CITY_POOL_RADIUS },
  ...CITY_FOUNTAINS.map(({ x, y }) => ({ x, y, rx: 48, ry: 28 })),
  ...CITY_PLANTERS.map(({ x, y }) => ({ x, y: y - 3, rx: 22, ry: 18 })),
  ...CITY_FLOWER_BEDS.map(({ x, y }) => ({ x, y, rx: 33, ry: 17 })),
].map((round) => Object.freeze(round)));

// Obstáculos separados por tile, para cada consulta olhar só os que estão por perto.
const BLOCKERS_BY_TILE = new Map();
for (const box of CITY_BLOCKERS) {
  for (let y = Math.floor(box.y / TILE); y <= Math.floor((box.y + box.h) / TILE); y += 1) for (let x = Math.floor(box.x / TILE); x <= Math.floor((box.x + box.w) / TILE); x += 1) {
    const key = y * CITY_COLUMNS + x;
    if (!BLOCKERS_BY_TILE.has(key)) BLOCKERS_BY_TILE.set(key, []);
    BLOCKERS_BY_TILE.get(key).push(box);
  }
}

// ------------------------------------------------------------------ a praça da Grande Bobina

const boxAt = ({ x, y }, left, right, up = 10, down = 8) => ({ x: x - left, y: y - up, w: left + right, h: up + down });
const BRIGADE_BOXES = [boxAt(CITY_COMMANDER, 14, 14), boxAt(CITY_FIRETRUCK, 50, 50, 18, 8)];
const PLAZA_BOXES = {
  open: [],
  closed: [...BRIGADE_BOXES, boxAt(CITY_FIREMAN, 13, 13), ...Object.values(EVACUATED).map((spot) => boxAt(spot, 13, 13, 10, 12))],
  calm: BRIGADE_BOXES,
};
let plaza = "open";
/** "open" (como sempre foi), "closed" (interditada na missão principal 4) ou "calm" (bobina salva, bombeiros de folga). */
export const cityPlaza = () => plaza;
export function setCityPlaza(mode) { plaza = PLAZA_BOXES[mode] ? mode : "open"; }
/** Os moradores, nos lugares em que estão agora. */
export const cityVillagers = () => CITY_VILLAGERS.map((villager) => (plaza === "closed" && EVACUATED[villager.id] ? { ...villager, ...EVACUATED[villager.id], evacuated: true } : villager));

/** Um ponto do mapa está em terra firme (ou no cais) e livre de obstáculos? */
export function cityPointFree(x, y) {
  const land = tileRect({ x: CITY_LAND.x0, y: CITY_LAND.y0, w: CITY_LAND.x1 - CITY_LAND.x0, h: CITY_LAND.y1 - CITY_LAND.y0 });
  if (!inRect(x, y, land) && !inRect(x, y, tileRect(CITY_PIER))) return false;
  if (ROUND_BLOCKERS.some((round) => ((x - round.x) / round.rx) ** 2 + ((y - round.y) / round.ry) ** 2 < 1)) return false;
  if (plaza === "closed" && Math.hypot(x - CITY_PLAZA.x * TILE, y - CITY_PLAZA.y * TILE) < CITY_CORDON) return false;
  if (PLAZA_BOXES[plaza].some((box) => inRect(x, y, box))) return false;
  return !BLOCKERS_BY_TILE.get(Math.floor(y / TILE) * CITY_COLUMNS + Math.floor(x / TILE))?.some((box) => inRect(x, y, box));
}

const FOOT_SAMPLES = [[0, 0], [-10, 0], [10, 0], [-7, 6], [7, 6], [0, 8]];

/** O personagem (pés em x, y) cabe neste lugar? */
export function isCityWalkable(x, y) {
  return FOOT_SAMPLES.every(([dx, dy]) => cityPointFree(x + dx, y + dy));
}
