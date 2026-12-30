// Mapa jogável de Ampéria: o personagem anda pela cidade, lê o nome dos prédios
// ao chegar nas portas e, na ponta do cais, pode navegar de volta para a ilha.
// Mesmo jeito de andar e de câmera do mapa da ilha (campaign-world.js).
import { characterFor, drawCyborg } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { drawCaptain } from "./forest-creatures.js";
import { t } from "./i18n/index.js";
import { playMeowSound, playPsstSound, playSlamSound, playWhistleSound } from "./audio.js";
import { mountSky } from "./day-night.js";
import { drawHeldRod } from "./campaign-world.js";
import { drawFisher } from "./pier-art.js";
import { drawCatLady, drawPoleCat } from "./cat-art.js";
import { catHeat, isCatLost, isCatQuestDone } from "./city-cat.js";
import { drawCityPond, drawGuard, drawTechnician, drawVillager } from "./plaza-art.js";
import { drawCityPlant } from "./plant-art.js";
import { drawCityWarehouse, drawInformant } from "./cargo-art.js";
import { CARGO_QUEST, informantMode } from "./city-smuggler.js";
import { isPlantQuestDone } from "./city-plant.js";
import { drawCitySiege, drawDoorman } from "./tower-art.js";
import { TOWER_QUEST, towerMode } from "./city-tower.js";
import { plazaMode } from "./city-core.js";
import { FACTORY_QUEST, factoryMode } from "./city-factory.js";
import { drawCityFactory, drawNina } from "./factory-art.js";
import { OVERLOAD_BOX, SAWHORSE_BOX, drawCityOverload, drawCommander, drawFireman, drawFiretruck, drawSawhorse } from "./brigade-art.js";
import { PORTAL_SIZE, drawPortal } from "./portal-art.js";
import { CITY_QUESTS, PLAYABLE_QUESTS, isQuestUnlocked } from "./city-guide-data.js";
import { isPondQuestDone } from "./city-pond.js";
import { isFairQuestDone } from "./city-fair.js";
import { drawCityFair, drawCityLights, drawCityPole, drawVendor } from "./fair-art.js";
import { createCrowd, crowdGrid, mainQuestsDone } from "./city-crowd.js";
import { CROWD_BOX, SELLER_BOX, drawPasserby, drawSeller, personPose, sellerPoint } from "./crowd-art.js";
import { isDroneQuestDone } from "./city-courier.js";
import { drawCourier } from "./drone-art.js";
import { getCampaignProgress, hasCityMap } from "./campaign-progress.js";
import { isFisherQuestDone } from "./city-fisher.js";
import { shipHref } from "./ship-art.js";
import { cityCarSprites, cityTallSprites, drawCityGround, drawProceduralBuilding } from "./city-art.js";
import {
  CITY_COMMANDER, CITY_COMMANDER_RADIUS, CITY_CORDON, CITY_FIREMAN, CITY_FIRETRUCK, CITY_MONUMENT, CITY_NINA, CITY_NINA_RADIUS, CITY_PLAZA, cityVillagers, setCityPlaza,
  CITY_ARRIVAL, CITY_BUILDINGS, CITY_CAT_LADY, CITY_CAT_LADY_RADIUS, CITY_CAT_POLES, CITY_CAT_POLE_RADIUS, CITY_DOORMAN, CITY_DOORMAN_RADIUS, CITY_GUARD, CITY_GUARD_RADIUS, CITY_INFORMANT, CITY_INFORMANT_RADIUS, CITY_JOGGER, CITY_POND, CITY_TECHNICIAN, CITY_TECHNICIAN_RADIUS, CITY_VILLAGERS, CITY_VILLAGER_RADIUS, CITY_FAIR, CITY_MARKET_SQUARE, CITY_VENDOR, CITY_VENDOR_RADIUS, CITY_COURIER, CITY_COURIER_RADIUS, CITY_FISHER, CITY_FISHER_RADIUS, CITY_HEIGHT, CITY_PLACES, CITY_ROADS, CITY_SHIP_APPROACH, CITY_SHIP_RADIUS,
  CITY_CAPTAIN, CITY_POLES, CITY_PORTALS, CITY_STALLS, CITY_TRAFFIC_ROADS, CITY_WIDTH, TILE, buildingDoor, buildingHeight, catPoleApproach, isCityWalkable, isOnRoad, joggerPoint,
} from "./city-map.js";

const WALK_SPEED = 170;
const VIEW_HEIGHT = 560;
const DOOR_RADIUS = 40;
const CAR_SPEED = [150, 210];
// Atropelamento: o personagem voa até a calçada mais perto e fica um tempinho piscando.
const KNOCK_TIME = 560;
const KNOCK_HOP = 46;
const SAFE_TIME = 1600;
const SVG_NS = "http://www.w3.org/2000/svg";

let activeCleanup = null;
let groundUrls = null;
// O Corvo puxa conversa sozinho só na primeira aproximação; depois, é pelo botão.
let informantGreeted = false;

export const canvasUrl = (canvas) => new Promise((resolve) => {
  canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : ""), "image/png");
});

/** O chão da cidade ({ day, night }), desenhado uma vez e reaproveitado nas próximas visitas. */
export function cityGroundUrls() {
  if (!groundUrls) {
    const ground = drawCityGround();
    groundUrls = Promise.all([canvasUrl(ground.day), canvasUrl(ground.night)]).then(([day, night]) => ({ day, night }));
  }
  return groundUrls;
}

export function svgImage(href, { x, y, width, height }, className) {
  const image = document.createElementNS(SVG_NS, "image");
  image.setAttribute("class", className);
  image.setAttribute("href", href);
  image.setAttribute("x", String(x));
  image.setAttribute("y", String(y));
  image.setAttribute("width", String(width));
  image.setAttribute("height", String(height));
  image.setAttribute("preserveAspectRatio", "none");
  return image;
}

// A mesma peça de dia e de noite, uma por cima da outra; o CSS mistura as duas pela hora.
export function dayNightNode(art, box, className) {
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("class", className);
  group.append(svgImage(art.dayHref, box, "city-day-art"), svgImage(art.nightHref, box, "city-night-art"));
  return group;
}

// Prédios feitos no código são desenhados uma vez só e reaproveitados.
const proceduralCache = new Map();
export function proceduralArt(building) {
  const key = `${building.kind}:${building.style || 0}:${building.w}:${building.h}:${building.seed || 0}`;
  if (!proceduralCache.has(key)) proceduralCache.set(key, drawProceduralBuilding(building));
  return proceduralCache.get(key);
}

/** Adianta a arte da cidade, um pedaço por vez, enquanto o jogador ainda está na tela do planeta. */
export const cityWarmup = () => [() => { setCityPlaza(plazaMode()); crowdGrid(); }, cityGroundUrls, cityTallSprites, cityCarSprites, ...CITY_BUILDINGS.map((building) => () => proceduralArt(building))];

// Um prédio vira um grupo com a arte (e a camada de neon), apoiado na sua linha de base.
export function buildingNode(building) {
  const width = building.w * TILE;
  const height = buildingHeight(building) * TILE;
  const box = { x: building.x * TILE, y: building.bottom * TILE - height, width, height };
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("class", `city-building city-building-${building.id}`);
  if (building.mirror) group.setAttribute("transform", `translate(${box.x * 2 + width} 0) scale(-1 1)`);
  const art = proceduralArt(building);
  group.append(dayNightNode(art, box, "city-building-art"));
  group.append(svgImage(art.neonHref, box, "city-neon"));
  return group;
}

function mountDepthSprites(root, extra = []) {
  const back = root.querySelector("#city-back");
  const front = root.querySelector("#city-front");
  if (!back || !front) return () => {};
  return mountDepthItems(back, front, [
    ...CITY_BUILDINGS.map((building) => ({ node: buildingNode(building), baseY: building.bottom * TILE })),
    ...cityTallSprites().map((sprite) => ({ node: dayNightNode(sprite, sprite, `city-prop city-prop-${sprite.kind}`), baseY: sprite.baseY })),
    ...extra,
  ]);
}

/** Ordena peças por profundidade em duas camadas: atrás e na frente do personagem. */
export function mountDepthItems(back, front, unsorted) {
  const items = [...unsorted].sort((a, b) => a.baseY - b.baseY);
  for (const item of items) { item.inFront = false; back.append(item.node); }
  // O que tem a base abaixo dos pés do personagem fica na frente dele (mantendo a ordem de profundidade).
  let lastSplit = -1;
  // Quem anda (a corredora) troca de lugar na fila: só o nó dela é movido.
  const settle = (item, walkerY) => {
    const from = items.indexOf(item);
    items.splice(from, 1);
    let to = items.findIndex((other) => other.baseY > item.baseY);
    if (to < 0) to = items.length;
    items.splice(to, 0, item);
    const layer = item.baseY > walkerY ? front : back;
    if (from === to && item.node.parentNode === layer) return;
    const next = items[to + 1];
    layer.insertBefore(item.node, next?.node.parentNode === layer ? next.node : null);
    lastSplit = items.filter((other) => other.baseY <= walkerY).length;
  };
  return (walkerY) => {
    const split = items.findIndex((item) => item.baseY > walkerY);
    const at = split < 0 ? items.length : split;
    if (at !== lastSplit) {
      lastSplit = at;
      items.forEach((item, index) => (index < at ? back : front).append(item.node));
    }
    for (const item of items.filter((other) => other.moving)) settle(item, walkerY);
  };
}

/** Personagem desenhado num canvas próprio, com os pés em (x, y) do mapa. */
function npcCanvas(x, y, { width, height, footX, footY, label }) {
  const node = document.createElementNS(SVG_NS, "foreignObject");
  node.setAttribute("class", "city-npc");
  node.setAttribute("x", String(x - footX));
  node.setAttribute("y", String(y - footY));
  node.setAttribute("width", String(width));
  node.setAttribute("height", String(height));
  node.setAttribute("aria-label", t(label));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  node.append(canvas);
  const context = canvas.getContext("2d", { alpha: true });
  context.imageSmoothingEnabled = false;
  return { node, context };
}

// Carros flutuantes que andam pelas ruas, de um portal até o outro.
const CAR_MARGIN = 36;
function mountTraffic(root) {
  const layer = root.querySelector("#city-traffic");
  if (!layer) return { move: () => {}, hit: () => null, pulse: () => 0 };
  const sprites = cityCarSprites();
  const cars = [];
  CITY_TRAFFIC_ROADS.forEach((roadIndex, roadNumber) => {
    const road = CITY_ROADS[roadIndex];
    const horizontal = road.w > road.h;
    const [from, to] = CITY_PORTALS.filter((portal) => portal.road === roadIndex).map((portal) => (horizontal ? portal.x : portal.y));
    const center = (horizontal ? road.y + road.h / 2 : road.x + road.w / 2) * TILE;
    // O carro só aparece entre os dois portais: ao passar por um deles, some aos poucos.
    const clip = document.createElementNS(SVG_NS, "clipPath");
    clip.id = `city-road-clip-${roadIndex}`;
    const area = document.createElementNS(SVG_NS, "rect");
    const box = horizontal ? { x: from, y: center - 80, width: to - from, height: 160 } : { x: center - 80, y: from, width: 160, height: to - from };
    for (const [name, value] of Object.entries(box)) area.setAttribute(name, String(value));
    clip.append(area);
    const lanes = document.createElementNS(SVG_NS, "g");
    lanes.setAttribute("clip-path", `url(#${clip.id})`);
    layer.append(clip, lanes);
    // Começa e termina com o carro inteiro escondido atrás do portal.
    const start = from - CAR_MARGIN, length = to - from + CAR_MARGIN * 2;
    for (const lane of [-1, 1]) {
      for (let i = 0; i < 2; i += 1) {
        const color = (roadNumber * 2 + i + (lane > 0 ? 1 : 0)) % sprites.length;
        const sprite = horizontal ? sprites[color].horizontal : sprites[color].vertical;
        const image = dayNightNode(sprite, { x: -sprite.width / 2, y: -sprite.height / 2, width: sprite.width, height: sprite.height }, "city-car");
        lanes.append(image);
        cars.push({
          image, horizontal, start, length, lane, from, to, road: roadIndex,
          offset: center + lane * TILE * 0.62,
          along: ((i + 0.5 + roadNumber * 0.3) / 2) * length,
          speed: CAR_SPEED[0] + ((roadNumber + i) % 3) * ((CAR_SPEED[1] - CAR_SPEED[0]) / 2),
          // Cada carro balança no seu ritmo, sem depender de onde está (senão ele treme ao andar).
          phase: cars.length * 1.7,
        });
      }
    }
  });
  // Na faixa de baixo (ou da direita) os carros vão para a direita (ou para baixo).
  const move = (delta, time) => {
    for (const car of cars) {
      car.along = (car.along + car.speed * delta * car.lane + car.length) % car.length;
      const along = car.start + car.along;
      const bob = Math.sin(time / 420 + car.phase) * 1.5;
      const x = car.horizontal ? along : car.offset;
      const y = car.horizontal ? car.offset + bob : along;
      const flip = car.lane < 0 ? (car.horizontal ? "scale(-1 1)" : "scale(1 -1)") : "";
      car.x = x;
      car.y = y;
      car.image.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) ${flip}`);
    }
  };
  // Algum carro encosta no corpo do personagem (pés em x, y)? Quem já entrou no portal não conta.
  const hit = (x, y) => cars.find((car) => {
    if (car.x === undefined) return false;
    const at = car.horizontal ? car.x : car.y;
    if (at < car.from || at > car.to) return false;
    const halfW = car.horizontal ? 28 : 12, halfH = car.horizontal ? 10 : 24;
    return x + 10 > car.x - halfW && x - 10 < car.x + halfW && y + 4 > car.y - halfH && y - 30 < car.y + halfH;
  }) || null;
  /** Clarão do portal (0 a 1): acende enquanto um carro atravessa. */
  const pulse = (portal) => {
    let light = 0;
    for (const car of cars) {
      if (car.road !== portal.road || car.x === undefined) continue;
      const distance = car.horizontal ? Math.abs(car.x - portal.x) : Math.abs(car.y - portal.y);
      light = Math.max(light, 1 - distance / 90);
    }
    return light;
  };
  return { move, hit, pulse };
}

/** O ponto livre mais perto que fica fora do asfalto (de preferência para o lado de fora da rua do carro). */
function nearestSidewalk(x, y, car) {
  const ok = (px, py) => isCityWalkable(px, py) && ![[0, 0], [-16, 0], [16, 0], [0, -30], [0, 10]].some(([dx, dy]) => isOnRoad(px + dx, py + dy));
  // Primeiro tenta empurrar para o lado da rua (de lado em relação ao carro).
  const away = car ? (car.horizontal ? Math.sign(y - car.y) || 1 : Math.sign(x - car.x) || 1) : 1;
  for (let d = 16; d <= 260; d += 8) {
    for (const side of [away, -away]) {
      const px = car && !car.horizontal ? x + side * d : x;
      const py = car && car.horizontal ? y + side * d : y;
      if (ok(px, py)) return { x: px, y: py };
    }
  }
  for (let r = 16; r <= 400; r += 8) {
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (ok(px, py)) return { x: px, y: py };
    }
  }
  return { x, y };
}

/** Estrelinha de "pancada" no ponto da batida, que some sozinha. */
function hitBurst(layer, x, y) {
  if (!layer) return;
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("class", "city-hit-burst");
  group.setAttribute("transform", `translate(${x.toFixed(0)} ${y.toFixed(0)})`);
  const points = Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 9 : 22, a = (i / 16) * Math.PI * 2;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
  const star = document.createElementNS(SVG_NS, "polygon");
  star.setAttribute("points", points);
  group.append(star);
  layer.append(group);
  setTimeout(() => group.remove(), 620);
}

export function unmountCityWorld() {
  activeCleanup?.();
  activeCleanup = null;
}

// Prédios com porta de entrar: o laboratório e as lojas.
const PLACE_BUTTONS = { fisher: "campaign.talkFisher", lab: "campaign.enterLab", krant: "campaign.enterKrant", arcade: "campaign.enterArcade", battery: "campaign.enterShop", market: "campaign.enterShop", recharge: "campaign.enterShop" };

/** A missão principal que acontece neste prédio (a que fica perto da porta dele), se houver. */
function mainQuestAt(building) {
  const door = buildingDoor(building);
  return CITY_QUESTS.find((quest) => quest.type === "main" && Math.hypot(quest.x * TILE - door.x, quest.y * TILE - door.y) < 3 * TILE) || null;
}

/**
 * `onPlace(id)` entra no laboratório ou numa loja; `onOpenMap(position)` abre o mapa de Ampéria;
 * `isPaused()` trava o personagem enquanto uma janela (loja, mapa, mochila) está aberta;
 * `spawnAt` faz o personagem aparecer na porta de um prédio (ao sair do laboratório ou de uma loja)
 * ao lado do Guarda Bento ("guard", ao voltar do lago), do Zé Caqui ("vendor", ao voltar da feira), da Lila ("courier", ao voltar das entregas), do técnico ("technician", ao sair da usina),
 * da caixa do Corvo ("informant", ao sair do armazém), do porteiro ("doorman", ao sair da torre), da Comandante Brasa ("commander", ao voltar da bobina), da Nina ("nina", ao sair da fábrica)
 * ou ao lado do pescador ("fisher", ao voltar da missão do cais), da Dona Celeste ("catlady")
 * ou do poste onde está o gato ("catpole").
 */
export function mountCityWorld(root, { heldItem = () => "", onHotbarKey = () => {}, onSail = () => {}, onPlace = () => {}, onOpenMap = null, isPaused = () => false, spawnAt = null } = {}) {
  unmountCityWorld();
  const map = root.querySelector(".atlas-map");
  const walker = root.querySelector("#campaign-walker");
  const canvas = root.querySelector("#campaign-walker-canvas");
  const ground = root.querySelector("#city-ground");
  const groundNight = root.querySelector("#city-ground-night");
  const atlas = root.querySelector(".stage-atlas");
  const arrivalNotice = root.querySelector("#world-arrival");
  const arrivalLabel = root.querySelector("#world-arrival-title");
  const walkHelp = root.querySelector("#world-walk-help");
  const notice = root.querySelector(".world-notice");
  const playPrompt = root.querySelector("#stage-play-prompt");
  const actionButton = root.querySelector("#enter-port-stage");
  const captainCanvas = root.querySelector("#city-captain-canvas");
  const context = canvas?.getContext("2d", { alpha: true });
  const captainContext = captainCanvas?.getContext("2d", { alpha: true });
  const fisherCanvas = root.querySelector("#city-fisher-canvas");
  const fisherContext = fisherCanvas?.getContext("2d", { alpha: true });
  if (fisherContext) fisherContext.imageSmoothingEnabled = false;
  const fisherDone = isFisherQuestDone();
  if (!map || !walker || !canvas || !context || !ground) return;
  context.imageSmoothingEnabled = false;

  cityGroundUrls().then(({ day, night }) => {
    if (!ground.isConnected) return;
    if (day) ground.setAttribute("href", day);
    if (night) groundNight?.setAttribute("href", night);
  });
  root.querySelector("#city-ship")?.setAttribute("href", shipHref());
  const updateSky = mountSky(root);
  // Dona Celeste na porta de casa e, com a missão aceita, o Fiapo no alto de um poste.
  // Os dois entram na ordem de profundidade, junto com os prédios e os postes.
  const progress = getCampaignProgress();
  // Entre as missões principais 3 e 4 o centro fica interditado: muda por onde todos podem andar.
  const plaza = plazaMode(progress);
  setCityPlaza(plaza);
  const catDone = isCatQuestDone(progress);
  const catPole = isCatLost(progress) ? CITY_CAT_POLES[progress.catPole] : null;
  const lady = npcCanvas(CITY_CAT_LADY.x, CITY_CAT_LADY.y, { width: 112, height: 96, footX: 36, footY: 88, label: "campaign.catLadyAlt" });
  // As patas ficam sobre a lâmpada do poste (80 unidades acima do pé).
  const lostCat = catPole && npcCanvas(catPole.x + 13, catPole.y - 79, { width: 112, height: 100, footX: 56, footY: 86, label: "campaign.catPoleAlt" });
  const tracker = root.querySelector("#cat-tracker");
  let nextMeow = 0;
  let meowUntil = 0;
  // Parque: o lago (interditado até a missão ser feita), o Guarda Bento e os moradores.
  const pondDone = isPondQuestDone(progress);
  const pondCenter = { x: CITY_POND.x * TILE, y: CITY_POND.y * TILE };
  const pond = npcCanvas(pondCenter.x, pondCenter.y, { width: 320, height: 230, footX: 160, footY: 130, label: "campaign.pondAlt" });
  const guard = npcCanvas(CITY_GUARD.x, CITY_GUARD.y, { width: 112, height: 100, footX: 56, footY: 92, label: "campaign.guardAlt" });
  const villagers = [...cityVillagers(), { id: "jogger", ...joggerPoint(0) }].map((spec) => ({
    ...spec, ...npcCanvas(spec.x, spec.y, { width: 144, height: 104, footX: 60, footY: 96, label: `campaign.villager.${spec.id}.Name` }),
  }));
  const jogger = villagers[villagers.length - 1];
  const joggerItem = { node: jogger.node, baseY: jogger.y, moving: true };
  const joggerTalk = { x: jogger.x, y: jogger.y };
  // Feira: barracas em curto até a missão ser feita, os cordões de luz e o Zé Caqui pedindo socorro.
  const fairDone = isFairQuestDone(progress);
  const fairCenter = { x: (CITY_MARKET_SQUARE.x + CITY_MARKET_SQUARE.w / 2) * TILE, y: (CITY_MARKET_SQUARE.y + CITY_MARKET_SQUARE.h / 2) * TILE };
  const fairSize = { width: CITY_FAIR.w * TILE, height: CITY_FAIR.h * TILE, footX: 0, footY: 0, label: "campaign.fairAlt" };
  const fairSparks = npcCanvas(CITY_FAIR.x * TILE, CITY_FAIR.y * TILE, fairSize);
  const fairLights = npcCanvas(CITY_FAIR.x * TILE, CITY_FAIR.y * TILE, fairSize);
  const fairPoles = CITY_POLES.map((pole) => {
    const image = npcCanvas(pole.x, pole.y, { width: 40, height: 76, footX: 18, footY: 68, label: "campaign.fairAlt" });
    drawCityPole(image.context, 18, 68);
    return { node: image.node, baseY: pole.y };
  });
  const vendor = npcCanvas(CITY_VENDOR.x, CITY_VENDOR.y, { width: 144, height: 108, footX: 60, footY: 98, label: "campaign.vendorAlt" });
  // Pedestres: mais gente nas ruas a cada missão principal. Na feira recuperada, feirantes e fregueses.
  const mainDone = mainQuestsDone(progress);
  const crowd = createCrowd({ mainDone, fairDone });
  const crowdNodes = crowd.people.map((person) => {
    const image = npcCanvas(person.x, person.y, { ...CROWD_BOX, label: "campaign.crowdAlt" });
    image.node.style.display = "none";
    return { ...image, person, pose: "", item: { node: image.node, baseY: person.y, moving: false } };
  });
  const greetingOf = ({ line }) => {
    const pool = [...[0, 1, 2, 3, 4].map((i) => `campaign.crowdHi${i}`), ...(mainDone ? [] : [0, 1, 2, 0, 1, 2].map((i) => `campaign.crowdEarly${i}`)), ...(closed ? [0, 1, 2, 3].map((i) => `campaign.crowdFear${i}`) : mainDone >= 3 ? [0, 1, 2, 3].map((i) => `campaign.crowdHero${i}`) : [])];
    return t(pool[line % pool.length]);
  };
  const sellers = fairDone ? CITY_STALLS.map((stall, index) => {
    const at = sellerPoint(index);
    return { ...npcCanvas(at.x, at.y, { ...SELLER_BOX, label: "campaign.sellerAlt" }), baseY: (stall.y + 2) * TILE };
  }) : [];
  // Casas do sul: Lila Correia, com as encomendas paradas até a missão das entregas.
  const parcelsDone = isDroneQuestDone(progress);
  const courier = npcCanvas(CITY_COURIER.x, CITY_COURIER.y, { width: 168, height: 118, footX: 84, footY: 108, label: "campaign.courierAlt" });
  // Usina: no apagão até a missão principal 1 ser feita; o técnico pede socorro do lado de fora.
  const plantDone = isPlantQuestDone(progress);
  const plant = CITY_BUILDINGS.find((building) => building.id === "plant");
  const facade = npcCanvas(plant.x * TILE, plant.bottom * TILE, { width: 384, height: 300, footX: 0, footY: 300, label: plantDone ? "campaign.plantAltOn" : "campaign.plantAltOff" });
  const technician = npcCanvas(CITY_TECHNICIAN.x, CITY_TECHNICIAN.y, { width: 144, height: 108, footX: 60, footY: 98, label: "campaign.techAlt" });
  if (!plantDone) root.querySelector(".city-building-plant")?.classList.add("is-blackout");
  // Armazém do porto: de dia, uma caixa de papelão; à noite, o Corvo sai dela e chama o jogador.
  const warehouse = CITY_BUILDINGS.find((building) => building.id === "warehouse" && mainQuestAt(building)?.id === CARGO_QUEST);
  const depot = npcCanvas(warehouse.x * TILE, warehouse.bottom * TILE, { width: 384, height: 256, footX: 0, footY: 230, label: "campaign.cityPlace.warehouse" });
  const informant = npcCanvas(CITY_INFORMANT.x, CITY_INFORMANT.y, { width: 144, height: 140, footX: 72, footY: 130, label: "campaign.boxAlt" });
  // Torre Ampéria: sitiada pelos capangas entre a missão principal 2 e a 3; o porteiro fica ao lado da porta.
  const hqMode = towerMode(progress);
  const hq = CITY_BUILDINGS.find((building) => building.id === "hq");
  const siege = hqMode === "siege" && npcCanvas(hq.x * TILE, (hq.bottom - buildingHeight(hq)) * TILE, { width: 160, height: 500, footX: 0, footY: 0, label: "campaign.towerPlaceSiege" });
  const doorman = npcCanvas(CITY_DOORMAN.x, CITY_DOORMAN.y, { width: 144, height: 108, footX: 72, footY: 98, label: "campaign.doorAlt" });
  // Armazém do sul: a fábrica de drones a todo vapor até a missão principal 5; a Nina espera ao lado do portão.
  const worksMode = factoryMode(progress);
  const works = CITY_BUILDINGS.find((building) => building.id === "warehouse" && mainQuestAt(building)?.id === FACTORY_QUEST);
  const worksFront = worksMode !== "locked" && npcCanvas(works.x * TILE + (works.w * TILE - 384) / 2, works.bottom * TILE, { width: 384, height: 256, footX: 0, footY: 230, label: worksMode === "calm" ? "campaign.factoryAltCalm" : "campaign.factoryAlt" });
  const nina = npcCanvas(CITY_NINA.x, CITY_NINA.y, { width: 176, height: 112, footX: 76, footY: 100, label: "campaign.ninaAlt" });
  // Praça da Grande Bobina: cavaletes, bombeiros e o sobrecarregador; com ela salva, só a comandante e o caminhão ficam.
  const plazaCenter = { x: CITY_PLAZA.x * TILE, y: CITY_PLAZA.y * TILE };
  const closed = plaza === "closed";
  const brigade = plaza !== "open" && {
    commander: npcCanvas(CITY_COMMANDER.x, CITY_COMMANDER.y, { width: 176, height: 112, footX: 88, footY: 100, label: "campaign.commanderAlt" }),
    truck: npcCanvas(CITY_FIRETRUCK.x, CITY_FIRETRUCK.y, { width: 136, height: 110, footX: 68, footY: 98, label: "campaign.firetruckAlt" }),
  };
  const overload = closed && npcCanvas(CITY_MONUMENT.x * TILE, CITY_MONUMENT.y * TILE + 28, { ...OVERLOAD_BOX, label: "campaign.overloadAlt" });
  const fireman = closed && npcCanvas(CITY_FIREMAN.x, CITY_FIREMAN.y, { width: 176, height: 112, footX: 88, footY: 100, label: "campaign.firemanAlt" });
  const cordon = closed ? Array.from({ length: 16 }, (_, i) => {
    const angle = ((i + 0.5) / 16) * Math.PI * 2, x = plazaCenter.x + Math.cos(angle) * (CITY_CORDON - 6), y = plazaCenter.y + Math.sin(angle) * (CITY_CORDON - 6);
    return { ...npcCanvas(x, y, { ...SAWHORSE_BOX, label: "campaign.cordonAlt" }), angle, baseY: y, lit: null };
  }) : [];
  // Portais por onde os carros entram e saem da cidade.
  const stillPortals = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const portals = CITY_PORTALS.map((spec) => ({ ...spec, ...npcCanvas(spec.x, spec.y, { ...PORTAL_SIZE[spec.kind], label: "campaign.portalAlt" }) }));
  let crowMode = "";
  let crowRise = 0;
  let nextPsst = 0;
  let psstUntil = 0;
  let joggerAngle = 0;
  let nextWhistle = 0;
  let whistleUntil = 0;
  const sortSprites = mountDepthSprites(root, [
    { node: pond.node, baseY: pondCenter.y },
    { node: guard.node, baseY: CITY_GUARD.y },
    // O capitão e o pescador já estão na página: só entram na ordem de profundidade.
    ...[[captainCanvas, CITY_CAPTAIN], [fisherCanvas, CITY_FISHER]].filter(([image]) => image?.parentNode).map(([image, { y }]) => ({ node: image.parentNode, baseY: y })),
    { node: vendor.node, baseY: CITY_VENDOR.y },
    { node: courier.node, baseY: CITY_COURIER.y },
    ...fairPoles,
    ...sellers.map(({ node, baseY }) => ({ node, baseY })),
    ...crowdNodes.map(({ item }) => item),
    // As faíscas ficam por cima das barracas; os cordões, por cima de quem passeia na feira.
    { node: fairSparks.node, baseY: 52 * TILE + 1 },
    { node: fairLights.node, baseY: (CITY_FAIR.y + CITY_FAIR.h) * TILE },
    { node: facade.node, baseY: plant.bottom * TILE + 0.5 },
    { node: technician.node, baseY: CITY_TECHNICIAN.y },
    ...(siege ? [{ node: siege.node, baseY: hq.bottom * TILE + 0.5 }] : []),
    { node: doorman.node, baseY: CITY_DOORMAN.y },
    ...(worksFront ? [{ node: worksFront.node, baseY: works.bottom * TILE + 0.5 }] : []),
    { node: nina.node, baseY: CITY_NINA.y },
    ...(brigade ? [{ node: brigade.commander.node, baseY: CITY_COMMANDER.y }, { node: brigade.truck.node, baseY: CITY_FIRETRUCK.y }] : []),
    ...(closed ? [{ node: overload.node, baseY: CITY_MONUMENT.y * TILE + 28.5 }, { node: fireman.node, baseY: CITY_FIREMAN.y }] : []),
    ...cordon.map(({ node, baseY }) => ({ node, baseY })),
    ...portals.map((portal) => ({ node: portal.node, baseY: portal.kind === "side" ? portal.y + 54 : portal.y })),
    { node: depot.node, baseY: warehouse.bottom * TILE + 0.5 },
    { node: informant.node, baseY: CITY_INFORMANT.y },
    ...villagers.filter((villager) => villager !== jogger).map((villager) => ({ node: villager.node, baseY: villager.y + 1 })),
    joggerItem,
    { node: lady.node, baseY: CITY_CAT_LADY.y },
    ...(lostCat ? [{ node: lostCat.node, baseY: catPole.y + 0.5 }] : []),
  ]);
  const traffic = mountTraffic(root);
  const fxLayer = root.querySelector(".city-fx");

  const spawnBuilding = spawnAt && CITY_PLACES.find((building) => building.id === spawnAt);
  const position = spawnBuilding ? { ...buildingDoor(spawnBuilding) } : spawnAt === "fisher" ? { x: CITY_FISHER.x, y: CITY_FISHER.y + 60 }
    : spawnAt === "doorman" ? { ...CITY_DOORMAN.talk } : spawnAt === "commander" ? { ...CITY_COMMANDER.talk } : spawnAt === "nina" ? { ...CITY_NINA.talk } : spawnAt === "technician" ? { ...CITY_TECHNICIAN.talk } : spawnAt === "informant" ? { ...CITY_INFORMANT.talk } : spawnAt === "guard" ? { ...CITY_GUARD.talk } : spawnAt === "vendor" ? { ...CITY_VENDOR.talk } : spawnAt === "courier" ? { ...CITY_COURIER.talk } : spawnAt === "catlady" ? { x: CITY_CAT_LADY.x, y: CITY_CAT_LADY.y + 50 }
      : spawnAt === "catpole" && catPole ? catPoleApproach(catPole) : { ...CITY_ARRIVAL };
  if (spawnBuilding) position.y += 14;
  // Se o lugar ficou dentro da área interditada, aparece na calçada mais perto.
  if (!isCityWalkable(position.x, position.y)) Object.assign(position, nearestSidewalk(position.x, position.y, null));
  const pressedKeys = new Set();
  const heldPointers = new Map();
  const controller = new AbortController();
  let camera = null;
  let lastTime = 0;
  let frame = 0;
  let direction = spawnBuilding ? "down" : ["fisher", "catlady", "catpole", "guard", "vendor", "courier", "technician", "informant", "doorman", "commander", "nina"].includes(spawnAt) ? "up" : "left";
  let animationId = 0;
  let selected = null;
  let sailRequested = false;
  // A dica de como andar some depois que o jogador dá os primeiros passos.
  let walkedSoFar = 0;
  // Atropelamento em andamento ({ from, to, start }) e até quando o personagem fica protegido.
  let knock = null;
  let safeUntil = 0;
  const directions = new Map([
    ["ArrowUp", "up"], ["KeyW", "up"], ["ArrowDown", "down"], ["KeyS", "down"],
    ["ArrowLeft", "left"], ["KeyA", "left"], ["ArrowRight", "right"], ["KeyD", "right"],
  ]);

  const spots = [
    { id: "ship", point: CITY_SHIP_APPROACH, radius: CITY_SHIP_RADIUS, label: "campaign.citySailLabel", button: "campaign.sailToIsland" },
    { id: "fisher", point: { x: CITY_FISHER.x, y: CITY_FISHER.y + 54 }, radius: CITY_FISHER_RADIUS, label: fisherDone ? "campaign.fisherPlaceDone" : "campaign.fisherPlace", button: "campaign.talkFisher" },
    { id: "catlady", point: { x: CITY_CAT_LADY.x, y: CITY_CAT_LADY.y + 44 }, radius: CITY_CAT_LADY_RADIUS, label: catDone && !catPole ? "campaign.catLadyPlaceDone" : "campaign.catLadyPlace", button: "campaign.talkCatLady" },
    ...(catPole ? [{ id: "catpole", point: { x: catPole.x, y: catPole.y + 12 }, radius: CITY_CAT_POLE_RADIUS, label: "campaign.catPolePlace", button: "campaign.climbPole" }] : []),
    { id: "technician", point: { x: CITY_TECHNICIAN.x, y: CITY_TECHNICIAN.y + 14 }, radius: CITY_TECHNICIAN_RADIUS, label: plantDone ? "campaign.techPlaceDone" : "campaign.techPlace", button: "campaign.talkTech" },
    { id: "doorman", point: { x: CITY_DOORMAN.x, y: CITY_DOORMAN.y + 14 }, radius: CITY_DOORMAN_RADIUS, label: hqMode === "siege" ? "campaign.doorPlaceSiege" : "campaign.doorPlace", button: "campaign.talkDoor" },
    ...(brigade ? [{ id: "commander", point: { x: CITY_COMMANDER.x, y: CITY_COMMANDER.y + 16 }, radius: CITY_COMMANDER_RADIUS, label: closed ? "campaign.plazaPlaceClosed" : "campaign.plazaPlaceDone", button: "campaign.talkCommander" }] : []),
    { id: "nina", point: { x: CITY_NINA.x, y: CITY_NINA.y + 14 }, radius: CITY_NINA_RADIUS, label: worksMode === "running" ? "campaign.ninaPlaceRunning" : "campaign.ninaPlace", button: "campaign.talkNina" },
    { id: "informant", point: { x: CITY_INFORMANT.x, y: CITY_INFORMANT.y + 14 }, radius: CITY_INFORMANT_RADIUS, label: "campaign.boxPlace", button: "campaign.talkBox" },
    { id: "guard", point: { x: CITY_GUARD.x, y: CITY_GUARD.y + 14 }, radius: CITY_GUARD_RADIUS, label: pondDone ? "campaign.guardPlaceDone" : "campaign.guardPlace", button: "campaign.talkGuard" },
    { id: "vendor", point: { x: CITY_VENDOR.x, y: CITY_VENDOR.y + 14 }, radius: CITY_VENDOR_RADIUS, label: fairDone ? "campaign.vendorPlaceDone" : "campaign.vendorPlace", button: "campaign.talkVendor" },
    { id: "courier", point: { x: CITY_COURIER.x, y: CITY_COURIER.y + 14 }, radius: CITY_COURIER_RADIUS, label: parcelsDone ? "campaign.courierPlaceDone" : "campaign.courierPlace", button: "campaign.talkCourier" },
    ...cityVillagers().map(({ id, x, y, talk }) => ({ id: `villager:${id}`, point: id === "elder" ? talk : { x: id === "icecream" ? x + 14 : x, y: y + 14 }, radius: CITY_VILLAGER_RADIUS, label: `campaign.villager.${id}.Name`, button: "campaign.talkVillager" })),
    { id: "villager:jogger", point: joggerTalk, radius: 46, label: "campaign.villager.jogger.Name", button: "campaign.talkVillager" },
    ...CITY_PLACES.map((building) => {
      const place = { id: building.id, point: buildingDoor(building), radius: DOOR_RADIUS, label: `campaign.cityPlace.${building.id}`, button: PLACE_BUTTONS[building.id] || null };
      if (building.id === "plant") return { ...place, label: plantDone ? "campaign.plantPlaceDone" : "campaign.plantPlace" };
      // As missões principais são em ordem: o prédio avisa qual falta fazer antes.
      const quest = mainQuestAt(building);
      if (quest && !isQuestUnlocked(quest.id, progress)) return { ...place, button: null, label: "campaign.placeLocked", params: { n: quest.order - 1 } };
      if (building.id === "krant") return { ...place, label: progress.questsDone.includes("main-6") ? "campaign.krantPlaceDone" : "campaign.krantPlace" };
      if (quest?.id === TOWER_QUEST) return { ...place, label: hqMode === "done" ? "campaign.towerPlaceDone" : "campaign.towerPlaceSiege" };
      if (quest?.id === FACTORY_QUEST) return { ...place, label: worksMode === "calm" ? "campaign.factoryPlaceDone" : "campaign.factoryPlace" };
      return quest && !PLAYABLE_QUESTS.includes(quest.id) ? { ...place, label: "campaign.placeSoon", params: { n: quest.order } } : place;
    }),
  ];

  const crowSpot = spots.find((spot) => spot.id === "informant");
  const depotSpot = spots.find((spot) => spot.point.x === buildingDoor(warehouse).x && spot.point.y === buildingDoor(warehouse).y);
  /** Troca os avisos do armazém quando anoitece ou amanhece. */
  const updateCrowMode = () => {
    const mode = informantMode(progress);
    if (mode === crowMode) return;
    crowMode = mode;
    const awake = mode === "night" || mode === "done";
    crowSpot.label = awake ? "campaign.crowPlace" : "campaign.boxPlace";
    crowSpot.button = awake ? "campaign.talkCrow" : "campaign.talkBox";
    informant.node.setAttribute("aria-label", t(awake ? "campaign.crowAlt" : "campaign.boxAlt"));
    if (mode !== "locked") depotSpot.label = progress.questsDone.includes(CARGO_QUEST) ? "campaign.cargoPlaceDone" : awake ? "campaign.cargoPlaceNight" : "campaign.cargoPlaceDay";
    selected = null;
  };

  const getMovement = () => {
    const held = new Set([...pressedKeys, ...heldPointers.values()]);
    let dx = Number(held.has("right")) - Number(held.has("left"));
    let dy = Number(held.has("down")) - Number(held.has("up"));
    if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
    if (dx < 0) direction = "left";
    else if (dx > 0) direction = "right";
    else if (dy < 0) direction = "up";
    else if (dy > 0) direction = "down";
    return { dx, dy, moving: Boolean(dx || dy) };
  };

  const drawWalker = (moving, time, { hop = 0, hurt = false } = {}) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    const holdingRod = heldItem() === "rod" && !hurt;
    if (holdingRod && direction === "up") drawHeldRod(context, direction, time);
    drawCyborg(context, 20, 34, characterFor(0), { direction, frame: moving ? frame : Math.floor(time / 240), moving, mood: hurt ? "crying" : "idle" });
    if (holdingRod && direction !== "up") drawHeldRod(context, direction, time);
    walker.setAttribute("x", String(position.x - 20));
    walker.setAttribute("y", String(position.y - 54 - hop));
  };

  const updateSelection = () => {
    const found = spots.find(({ id, point, radius }) => {
      const reach = selected?.id === id ? radius + 12 : radius;
      return Math.hypot(position.x - point.x, position.y - point.y) <= reach;
    }) || null;
    const helpDone = walkedSoFar > 120;
    if (walkHelp) walkHelp.hidden = Boolean(found) || helpDone;
    if (notice) notice.hidden = !found && helpDone;
    if (found === selected) return;
    selected = found;
    if (arrivalLabel && found) arrivalLabel.textContent = t(found.label, found.params);
    if (actionButton && found?.button) actionButton.textContent = t(found.button);
    if (arrivalNotice) arrivalNotice.hidden = !found;
    if (playPrompt) playPrompt.hidden = !found?.button;
  };

  // O botão de navegar fica logo abaixo da ponta do cais, acompanhando a câmera.
  const positionPrompt = () => {
    if (!playPrompt || !atlas || !selected?.button) return;
    const ctm = map.getScreenCTM();
    if (!ctm) return;
    const atlasRect = atlas.getBoundingClientRect();
    playPrompt.style.left = `${(ctm.a * selected.point.x + ctm.e - atlasRect.left).toFixed(1)}px`;
    playPrompt.style.top = `${(ctm.d * (selected.point.y + 30) + ctm.f - atlasRect.top).toFixed(1)}px`;
  };

  const sail = () => {
    if (!selected?.button || sailRequested || isPaused()) return;
    if (selected.id !== "ship") {
      pressedKeys.clear();
      heldPointers.clear();
      onPlace(selected.id);
      return;
    }
    sailRequested = true;
    onSail();
  };
  const openMap = () => {
    // O mapa só existe depois que a Dra. Íris o entrega no laboratório.
    if (!onOpenMap || isPaused() || !hasCityMap()) return;
    pressedKeys.clear();
    heldPointers.clear();
    onOpenMap({ x: position.x, y: position.y });
  };

  const tick = (time) => {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    updateSky();
    if (isPaused()) { pressedKeys.clear(); heldPointers.clear(); }
    const movement = knock ? { dx: 0, dy: 0, moving: false } : getMovement();
    let walked = 0;
    let hop = 0;
    if (knock) {
      const t = Math.min(1, (time - knock.start) / KNOCK_TIME);
      const ease = 1 - (1 - t) ** 3;
      position.x = knock.from.x + (knock.to.x - knock.from.x) * ease;
      position.y = knock.from.y + (knock.to.y - knock.from.y) * ease;
      hop = Math.sin(t * Math.PI) * KNOCK_HOP;
      if (t >= 1) { knock = null; safeUntil = time + SAFE_TIME; }
    } else if (movement.moving) {
      const speed = WALK_SPEED * delta;
      const startX = position.x, startY = position.y;
      const nextX = position.x + movement.dx * speed;
      const nextY = position.y + movement.dy * speed;
      if (isCityWalkable(nextX, position.y)) position.x = nextX;
      if (isCityWalkable(position.x, nextY)) position.y = nextY;
      walked = Math.hypot(position.x - startX, position.y - startY);
      walkedSoFar += walked;
      frame += (walked / STEP_LENGTH) * 4;
    }
    traffic.move(delta, time);
    if (!knock && time > safeUntil) {
      const car = traffic.hit(position.x, position.y);
      if (car) {
        knock = { from: { ...position }, to: nearestSidewalk(position.x, position.y, car), start: time };
        safeUntil = time + KNOCK_TIME + SAFE_TIME;
        pressedKeys.clear();
        heldPointers.clear();
        playSlamSound();
        hitBurst(fxLayer, position.x, position.y - 24);
        atlas?.classList.remove("is-city-hit");
        void atlas?.offsetWidth;
        atlas?.classList.add("is-city-hit");
      }
    }
    drawWalker(movement.moving && walked > 0, time, { hop, hurt: Boolean(knock) || time < safeUntil - SAFE_TIME + 900 });
    walker.style.opacity = !knock && time < safeUntil && Math.floor(time / 90) % 2 ? "0.35" : "";
    // A corredora só para quando o jogador chega perto para conversar.
    const chatting = selected?.id === "villager:jogger";
    if (!chatting && !isPaused()) joggerAngle += CITY_JOGGER.speed * delta;
    const jog = joggerPoint(joggerAngle);
    Object.assign(joggerTalk, jog);
    joggerItem.baseY = jog.y;
    jogger.node.setAttribute("x", (jog.x - 60).toFixed(1));
    jogger.node.setAttribute("y", (jog.y - 96).toFixed(1));
    // Pedestres: todos andam, mas só quem está perto da tela é desenhado (e só quando muda de pose).
    crowd.update(isPaused() ? 0 : delta, knock ? null : position);
    for (const entry of crowdNodes) {
      const { person, node, item } = entry;
      const visible = person.alpha > 0 && Math.abs(position.x - person.x) < 1100 && Math.abs(position.y - person.y) < 640;
      if (visible !== item.moving) { item.moving = visible; node.style.display = visible ? "" : "none"; }
      if (!visible) continue;
      item.baseY = person.y;
      node.setAttribute("x", (person.x - CROWD_BOX.footX).toFixed(1));
      node.setAttribute("y", (person.y - CROWD_BOX.footY).toFixed(1));
      if (entry.alpha !== person.alpha) { entry.alpha = person.alpha; node.style.opacity = person.alpha < 1 ? String(person.alpha) : ""; }
      const pose = personPose(person, time / 1000);
      if (pose === entry.pose) continue;
      entry.pose = pose;
      entry.context.clearRect(0, 0, CROWD_BOX.width, CROWD_BOX.height);
      drawPasserby(entry.context, person, CROWD_BOX.footX, CROWD_BOX.footY, time / 1000, person.state === "greet" ? greetingOf(person) : "");
    }
    sortSprites(position.y);
    // A usina também só é desenhada quando está perto da tela.
    if (Math.hypot(position.x - CITY_TECHNICIAN.x, position.y - CITY_TECHNICIAN.y) < 1100) {
      const seconds = time / 1000, near = selected?.id === "technician";
      facade.context.clearRect(0, 0, 384, 300);
      drawCityPlant(facade.context, seconds, { restored: plantDone });
      technician.context.clearRect(0, 0, 144, 108);
      drawTechnician(technician.context, 60, 98, seconds, { toolbox: true, attention: !plantDone && !near, calling: !plantDone && !near && seconds % 5 < 2.4, callText: t("campaign.techCall"), talking: near && isPaused(), cheer: plantDone && near && !isPaused() });
    }
    for (const portal of portals) {
      if (Math.abs(position.x - portal.x) < 1100 && Math.abs(position.y - portal.y) < 700) drawPortal(portal.context, portal.kind, stillPortals ? 0 : time / 1000, traffic.pulse(portal));
    }
    // A torre sitiada e o porteiro.
    if (Math.hypot(position.x - CITY_NINA.x, position.y - CITY_NINA.y) < 1100) {
      const seconds = time / 1000, near = selected?.id === "nina", talking = near && isPaused(), running = worksMode === "running";
      if (worksFront) { worksFront.context.clearRect(0, 0, 384, 256); drawCityFactory(worksFront.context, seconds, { calm: worksMode === "calm" }); }
      nina.context.clearRect(0, 0, 176, 112);
      drawNina(nina.context, 76, 100, seconds, { attention: running && !near, calling: running && !near && seconds % 5 < 2.4, callText: t("campaign.ninaCall"), talking, salute: worksMode === "calm" && near && !talking });
    }
    if (Math.hypot(position.x - CITY_DOORMAN.x, position.y - CITY_DOORMAN.y) < 1100) {
      const seconds = time / 1000, near = selected?.id === "doorman", talking = near && isPaused();
      if (siege) { siege.context.clearRect(0, 0, 160, 500); drawCitySiege(siege.context, seconds); }
      doorman.context.clearRect(0, 0, 144, 108);
      drawDoorman(doorman.context, 72, 98, seconds, { attention: hqMode === "siege" && !near, calling: hqMode === "siege" && !near && seconds % 5 < 2.4, callText: t("campaign.doorCall"), talking, salute: hqMode !== "siege" && near && !talking });
    }
    // A praça interditada, os bombeiros e a bobina.
    if (brigade && Math.hypot(position.x - plazaCenter.x, position.y - plazaCenter.y) < 1100) {
      const seconds = time / 1000, near = selected?.id === "commander", talking = near && isPaused();
      const { commander, truck } = brigade;
      truck.context.clearRect(0, 0, 136, 110);
      drawFiretruck(truck.context, 68, 98, stillPortals ? 0 : seconds, { alarm: closed && !stillPortals });
      commander.context.clearRect(0, 0, 176, 112);
      drawCommander(commander.context, 88, 100, seconds, { attention: closed && !near, calling: closed && !near && seconds % 5 < 2.4, callText: t("campaign.commanderCall"), talking, salute: !closed && near && !talking });
      if (closed) {
        overload.context.clearRect(0, 0, OVERLOAD_BOX.width, OVERLOAD_BOX.height);
        drawCityOverload(overload.context, seconds, { still: stillPortals });
        fireman.context.clearRect(0, 0, 176, 112);
        const guarding = Math.hypot(position.x - CITY_FIREMAN.x, position.y - CITY_FIREMAN.y) < 120 || seconds % 6 < 2.6;
        drawFireman(fireman.context, 88, 100, seconds, { message: guarding ? t("campaign.firemanCall") : "" });
        for (const [i, horse] of cordon.entries()) {
          // O giroflex corre em volta do cordão; cada cavalete só é refeito quando acende ou apaga.
          const lit = !stillPortals && (Math.floor(seconds * 8) - i + 1600) % 8 < 2;
          if (lit === horse.lit) continue;
          horse.lit = lit;
          horse.context.clearRect(0, 0, SAWHORSE_BOX.width, SAWHORSE_BOX.height);
          drawSawhorse(horse.context, horse.angle, lit);
        }
      }
    }
    // O armazém também: o Corvo sobe da caixa quando o jogador chega perto, à noite.
    updateCrowMode();
    const crowDistance = Math.hypot(position.x - CITY_INFORMANT.x, position.y - CITY_INFORMANT.y);
    if (crowDistance < 1100) {
      const seconds = time / 1000, awake = crowMode === "night" || crowMode === "done", near = selected?.id === "informant";
      const talking = near && isPaused();
      crowRise = Math.max(0, Math.min(1, crowRise + (awake && (crowDistance < 260 || talking) ? 1 : -1) * delta * 2.6));
      if (crowMode === "night" && crowDistance < 300 && !near && !isPaused() && time >= nextPsst) {
        playPsstSound();
        nextPsst = time + 4200;
        psstUntil = time + 1900;
      }
      depot.context.clearRect(0, 0, 384, 256);
      if (crowMode === "night") drawCityWarehouse(depot.context, seconds);
      informant.context.clearRect(0, 0, 144, 140);
      drawInformant(informant.context, 72, 130, seconds, { rise: crowRise, asleep: crowMode === "locked", psst: time < psstUntil && !near, psstText: t("campaign.crowPsst"), attention: crowMode === "night" && !near, talking });
      if (crowMode === "night" && near && !informantGreeted && !isPaused() && crowRise >= 1) {
        // Primeira aproximação da noite: é ele quem puxa a conversa.
        informantGreeted = true;
        sail();
      }
    }
    // A feira também.
    if (Math.hypot(position.x - fairCenter.x, position.y - fairCenter.y) < 1100) {
      const seconds = time / 1000, still = stillPortals ? 0 : seconds, near = selected?.id === "vendor", talking = near && isPaused();
      for (const { context: layer } of [fairSparks, fairLights]) layer.clearRect(0, 0, fairSize.width, fairSize.height);
      drawCityFair(fairSparks.context, still, { restored: fairDone });
      drawCityLights(fairLights.context, still, { restored: fairDone });
      sellers.forEach((seller, index) => {
        const customer = crowd.customerOf(index);
        // Sem freguês, cada um grita o seu pregão de vez em quando.
        const calling = !customer && Math.floor(seconds / 2.5) % 7 === (index * 3) % 7;
        seller.context.clearRect(0, 0, SELLER_BOX.width, SELLER_BOX.height);
        drawSeller(seller.context, index, SELLER_BOX.footX, SELLER_BOX.footY, seconds, { customer, call: calling ? t(`campaign.stallCall${index}`) : "", thanks: t("campaign.crowdThanks") });
      });
      vendor.context.clearRect(0, 0, 144, 108);
      drawVendor(vendor.context, 60, 98, seconds, { basket: true, attention: !fairDone && !near, calling: !fairDone && !near && seconds % 5 < 2.4, callText: t("campaign.vendorCall"), talking, cheer: fairDone && near && !talking });
    }
    // A carteira também.
    if (Math.hypot(position.x - CITY_COURIER.x, position.y - CITY_COURIER.y) < 1100) {
      const seconds = time / 1000, near = selected?.id === "courier", talking = near && isPaused();
      courier.context.clearRect(0, 0, 168, 118);
      drawCourier(courier.context, 84, 108, seconds, { done: parcelsDone, attention: !parcelsDone && !near, calling: !parcelsDone && !near && seconds % 5 < 2.4, callText: t("campaign.courierCall"), talking, cheer: parcelsDone && near && !talking });
    }
    // O parque só é desenhado quando está perto da tela.
    if (Math.hypot(position.x - pondCenter.x, position.y - pondCenter.y) < 1100) {
      const seconds = time / 1000;
      const talkingTo = isPaused() ? selected?.id : "";
      if (!pondDone && time >= nextWhistle && !isPaused()) {
        // De tempos em tempos o guarda apita para afastar os curiosos.
        if (nextWhistle && Math.hypot(position.x - CITY_GUARD.x, position.y - CITY_GUARD.y) < 460) playWhistleSound();
        nextWhistle = time + 7000;
        whistleUntil = time + 1300;
      }
      pond.context.clearRect(0, 0, 320, 230);
      drawCityPond(pond.context, seconds, { calm: pondDone });
      guard.context.clearRect(0, 0, 112, 100);
      drawGuard(guard.context, 56, 92, seconds, { attention: !pondDone && selected?.id !== "guard", whistle: !pondDone && time < whistleUntil && talkingTo !== "guard", whistleText: t("campaign.guardWhistle"), salute: pondDone && selected?.id === "guard", talking: talkingTo === "guard" });
      for (const villager of villagers) {
        villager.context.clearRect(0, 0, 144, 104);
        const run = villager === jogger && !chatting ? (Math.sin(joggerAngle) > 0 ? -1 : 1) : 0;
        drawVillager(villager.context, villager.id, 60, 96, seconds, { talking: talkingTo === `villager:${villager.id}`, scared: !pondDone && ["kid", "elder", "icecream"].includes(villager.id), run });
      }
    }
    if (captainContext) {
      captainContext.clearRect(0, 0, captainCanvas.width, captainCanvas.height);
      drawCaptain(captainContext, 32, 70, time / 1000, { waving: selected?.id === "ship" });
    }
    if (fisherContext) {
      fisherContext.clearRect(0, 0, fisherCanvas.width, fisherCanvas.height);
      drawFisher(fisherContext, 44, 66, time / 1000, { attention: !fisherDone && selected?.id !== "fisher", happy: fisherDone, talking: isPaused() && selected?.id === "fisher" });
    }
    lady.context.clearRect(0, 0, 112, 96);
    drawCatLady(lady.context, 36, 88, time / 1000, { attention: !catDone && !catPole && selected?.id !== "catlady", worried: Boolean(catPole) || !catDone, withCat: catDone && !catPole, talking: isPaused() && selected?.id === "catlady" });
    if (lostCat) {
      const distance = Math.hypot(position.x - catPole.x, position.y - catPole.y);
      const heat = catHeat(distance);
      if (tracker && tracker.dataset.heat !== String(heat)) {
        tracker.dataset.heat = String(heat);
        tracker.querySelector("#cat-tracker-label").textContent = t(`campaign.catHeat${heat}`);
      }
      // Quanto mais perto, mais vezes (e mais alto) ele mia.
      if (time >= nextMeow && !isPaused()) {
        if (nextMeow && heat) playMeowSound(heat / 4);
        nextMeow = time + 7600 - heat * 1300;
        meowUntil = time + 1500;
      }
      lostCat.context.clearRect(0, 0, 112, 100);
      drawPoleCat(lostCat.context, 56, 86, time / 1000, { meow: time < meowUntil, meowText: t("campaign.catMeow") });
    }
    const mapRect = map.getBoundingClientRect();
    const viewWidth = Math.min(CITY_WIDTH, VIEW_HEIGHT * (mapRect.width / Math.max(mapRect.height, 1)));
    const targetX = Math.max(0, Math.min(CITY_WIDTH - viewWidth, position.x - viewWidth / 2));
    const targetY = Math.max(0, Math.min(CITY_HEIGHT - VIEW_HEIGHT, position.y - VIEW_HEIGHT / 2));
    if (!camera) camera = { x: targetX, y: targetY };
    else {
      const follow = 1 - Math.exp(-delta * 6);
      camera.x += (targetX - camera.x) * follow;
      camera.y += (targetY - camera.y) * follow;
    }
    map.setAttribute("viewBox", `${camera.x.toFixed(2)} ${camera.y.toFixed(2)} ${viewWidth.toFixed(2)} ${VIEW_HEIGHT}`);
    updateSelection();
    // Durante a conversa com o pescador (ou com loja/mapa abertos) o botão some.
    if (playPrompt && selected?.button) playPrompt.hidden = isPaused();
    positionPrompt();
    animationId = requestAnimationFrame(tick);
  };

  const typing = (event) => event.target.closest?.("input,textarea,select,[contenteditable='true']");
  window.addEventListener("keydown", (event) => {
    const digit = /^Digit([1-9])$/.exec(event.code);
    if (typing(event) || isPaused()) return;
    if (digit) { onHotbarKey(Number(digit[1]) - 1); return; }
    if (event.code === "KeyM" && onOpenMap) { event.preventDefault(); openMap(); return; }
    if (event.code === "Enter" && selected?.button) { event.preventDefault(); sail(); return; }
    const move = directions.get(event.code);
    if (!move || typing(event)) return;
    event.preventDefault();
    pressedKeys.add(move);
  }, { signal: controller.signal });
  window.addEventListener("keyup", (event) => { const move = directions.get(event.code); if (move) pressedKeys.delete(move); }, { signal: controller.signal });
  const clearMovement = () => { pressedKeys.clear(); heldPointers.clear(); };
  window.addEventListener("blur", clearMovement, { signal: controller.signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearMovement(); }, { signal: controller.signal });
  actionButton?.addEventListener("click", sail, { signal: controller.signal });
  root.querySelector("#city-map-toggle")?.addEventListener("click", openMap, { signal: controller.signal });
  root.querySelectorAll("[data-world-direction]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      heldPointers.set(event.pointerId, button.dataset.worldDirection);
      button.setPointerCapture?.(event.pointerId);
    }, { signal: controller.signal });
    const release = (event) => heldPointers.delete(event.pointerId);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, release, { signal: controller.signal });
    button.addEventListener("contextmenu", (event) => event.preventDefault(), { signal: controller.signal });
  });

  animationId = requestAnimationFrame(tick);
  activeCleanup = () => {
    cancelAnimationFrame(animationId);
    controller.abort();
  };
}

