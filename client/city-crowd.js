// A gente de Ampéria: pedestres que voltam às ruas a cada missão principal concluída e os
// fregueses da feira depois de "Barracas em Curto". Só a lógica (sem DOM); a arte fica em crowd-art.js.
import {
  CITY_BUILDINGS, CITY_CAT_LADY, CITY_COLUMNS, CITY_COMMANDER, CITY_COURIER, CITY_DOORMAN, CITY_FISHER, CITY_GUARD, CITY_INFORMANT, CITY_MARKET_SQUARE, CITY_NINA, CITY_PIER, CITY_PLAZA,
  CITY_ROADS, CITY_ROWS, CITY_STALLS, CITY_TECHNICIAN, CITY_TRAFFIC_ROADS, CITY_VENDOR, CITY_VILLAGERS,
  TILE, buildingDoor, cityPlaza, isCityWalkable,
} from "./city-map.js";
import { PASSERBY_IDS } from "./people.js";

const CELL = 16;
const COLUMNS = (CITY_COLUMNS * TILE) / CELL;
const ROWS = (CITY_ROWS * TILE) / CELL;
const WANDER = 900; // até onde cada pessoa passeia a partir do seu canto
const ROUTES_PER_TICK = 2;
const FADE = 0.35;

const PASSERBY = [...PASSERBY_IDS, ...PASSERBY_IDS.map((id) => `${id}2`)];
const SHOPPERS = ["florist", "businessman", "granny", "skater", "nurse", "farmer", "schoolgirl", "grandpa", "artist", "teacher"];
export const CROWD_LOOKS = Object.freeze(PASSERBY);
/** Quem atende em cada barraca (na ordem de CITY_STALLS). */
export const STALL_SELLERS = Object.freeze(["grocer", "toymaker", "popcorn", "greengrocer", "candymaker", "juicer", "lanternmaker"]);

/**
 * Quem chega depois de cada missão principal, por canto da cidade (em tiles). O bairro que o
 * jogador acabou de ajudar é o que mais ganha gente; `n` é quantas pessoas.
 */
export const CROWD_WAVES = Object.freeze([
  // Chegada: cidade assustada, só uns poucos na rua.
  [{ x: 40, y: 37.5, n: 1 }, { x: 52, y: 37.5, n: 1 }, { x: 14, y: 37.5, n: 1 }, { x: 77, y: 37.5, n: 1 }],
  // 1. Usina religada: as casas do oeste e as lojas acendem.
  [{ x: 12, y: 17.5, n: 3 }, { x: 12, y: 29.5, n: 3 }, { x: 12, y: 42.5, n: 2 }, { x: 33, y: 37.5, n: 3 }, { x: 33, y: 45, n: 2 }],
  // 2. Armazém liberado: o porto volta a trabalhar.
  [{ x: 76, y: 50, n: 3 }, { x: 80, y: 42.5, n: 3 }, { x: 87, y: 40, n: 2 }, { x: 77, y: 37.5, n: 2 }, { x: 57, y: 37.5, n: 3 }],
  // 3. Torre retomada: o centro ao norte.
  [{ x: 57, y: 14, n: 4 }, { x: 34, y: 17.5, n: 4 }, { x: 76, y: 17.5, n: 3 }, { x: 57, y: 22, n: 2 }],
  // 4. Grande Bobina: a praça enche.
  [{ x: 46, y: 45, n: 6 }, { x: 33, y: 22, n: 3 }, { x: 33, y: 54, n: 3 }],
  // 5. Fábrica de drones: as casas do sul.
  [{ x: 33, y: 66.5, n: 5 }, { x: 57, y: 66.5, n: 4 }, { x: 12, y: 60, n: 3 }, { x: 76, y: 60, n: 2 }],
  // 6. Krant derrotado: festa na cidade toda.
  [{ x: 46, y: 36, n: 4 }, { x: 33, y: 45, n: 3 }, { x: 12, y: 50, n: 3 }, { x: 77, y: 42.5, n: 3 }, { x: 57, y: 14, n: 3 }],
].map((wave) => Object.freeze(wave)));

/** Rodinhas de conversa e gente nos bancos: `from` é quantas missões principais precisam estar feitas. */
export const CROWD_SCENES = Object.freeze([
  { look: "granny", x: 1120, y: 1506, from: 1, sit: true },
  { look: "businessman", x: 1308, y: 1182, from: 1, dir: "right", chat: 0 }, { look: "baker", x: 1342, y: 1182, from: 1, dir: "left", chat: 1 },
  { look: "schoolgirl", x: 440, y: 1004, from: 1, dir: "right", chat: 0 }, { look: "boy", x: 472, y: 1004, from: 1, dir: "left", chat: 1 },
  { look: "sailor", x: 2250, y: 1590, from: 2, dir: "right", chat: 1 }, { look: "engineer", x: 2284, y: 1590, from: 2, dir: "left", chat: 0 },
  { look: "reader", x: 992, y: 1682, from: 2, sit: true },
  { look: "teacher", x: 1912, y: 514, from: 3, dir: "right", chat: 0 }, { look: "waiter", x: 1946, y: 514, from: 3, dir: "left", chat: 1 },
  { look: "rocker", x: 1330, y: 1362, from: 4, dir: "right", chat: 1 }, { look: "dancer", x: 1364, y: 1362, from: 4, dir: "left", chat: 0 },
].map((scene) => Object.freeze(scene)));

/** Curiosos atrás dos cavaletes enquanto a praça está interditada (missão principal 4). */
export const CORDON_SCENES = Object.freeze([
  { look: "businessman2", x: 1302, y: 1262, dir: "right", chat: 0 }, { look: "florist", x: 1306, y: 1312, dir: "right" },
  { look: "granny2", x: 1636, y: 1238, dir: "left" }, { look: "skater2", x: 1642, y: 1290, dir: "left", chat: 1 },
  { look: "teacher2", x: 1386, y: 1424, dir: "up" },
].map((scene) => Object.freeze(scene)));

export const FAIR_SHOPPERS = 10;
/** Lugares dos fregueses: dois na frente de cada barraca, um de cada lado do vendedor. */
export const STALL_SPOTS = Object.freeze(CITY_STALLS.flatMap((stall, index) => [16, 80].map((dx) => Object.freeze({ stall: index, x: stall.x * TILE + dx, y: (stall.y + 2) * TILE + 12 })))
  .filter(({ x, y }) => Math.hypot(x - CITY_VENDOR.x, y - CITY_VENDOR.y) > 34)); // o Zé Caqui já ocupa um deles
/** Tempos da compra, em segundos: escolher, pagar, receber e comemorar. */
export const TRADE = Object.freeze({ choose: 1.8, pay: 2.6, deliver: 3.4, end: 4.6 });

export const mainQuestsDone = (progress) => progress.questsDone.filter((id) => id.startsWith("main-")).length;
export const crowdSize = (mainDone) => CROWD_WAVES.slice(0, mainDone + 1).flat().reduce((sum, { n }) => sum + n, 0);

// ------------------------------------------------------------------ calçadas

const inTiles = (x, y, r, grow = 0) => x >= (r.x - grow) * TILE && x < (r.x + r.w + grow) * TILE && y >= (r.y - grow) * TILE && y < (r.y + r.h + grow) * TILE;
const TRAFFIC = CITY_TRAFFIC_ROADS.map((index) => CITY_ROADS[index]);
/** Os pedestres nunca pisam nas ruas por onde passam os carros. */
export const isCrowdWalkable = (x, y) => isCityWalkable(x, y) && !TRAFFIC.some((road) => inTiles(x, y, road));

function groundCost(x, y) {
  if (Math.hypot(x / TILE - CITY_PLAZA.x, y / TILE - CITY_PLAZA.y) < CITY_PLAZA.r) return 1.2;
  if (CITY_ROADS.some((road) => inTiles(x, y, road))) {
    // Nas avenidas (sem carros), só vale atravessar: de preferência pela faixa ao lado do cruzamento.
    return CITY_ROADS.some((road) => !inTiles(x, y, road) && inTiles(x, y, road, 1)) ? 1.6 : 6;
  }
  return CITY_ROADS.some((road) => inTiles(x, y, road, 1)) || inTiles(x, y, CITY_MARKET_SQUARE) || inTiles(x, y, CITY_PIER) ? 1 : 2.4;
}

const center = (index) => ({ x: (index % COLUMNS) * CELL + CELL / 2, y: Math.floor(index / COLUMNS) * CELL + CELL / 2 });
const indexAt = (x, y) => Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL);
const NEIGHBORS = [1, -1, COLUMNS, -COLUMNS];
const grids = new Map();

/** Livre com uma folga de 1 unidade: ao andar, a posição nunca cai exatamente no meio da casa. */
const isRoomy = (x, y) => [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].every(([dx, dy]) => isCrowdWalkable(x + dx, y + dy));
/** Dá para passar direto de uma casa para a vizinha, sem raspar num poste no meio do caminho? */
const openBetween = (a, b) => { const p = center(a), q = center(b); return [0.25, 0.5, 0.75].every((k) => isRoomy(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k)); };

/** Custo de cada casa (0 = parede) e a que pedaço ligado da cidade ela pertence. Feito uma vez para cada
 * estado da praça central (aberta, interditada ou com os bombeiros de folga). */
export function crowdGrid() {
  const known = grids.get(cityPlaza());
  if (known) return known;
  const cost = new Float32Array(COLUMNS * ROWS), zone = new Int16Array(COLUMNS * ROWS);
  for (let i = 0; i < cost.length; i += 1) { const { x, y } = center(i); if (isRoomy(x, y)) cost[i] = groundCost(x, y); }
  // Passagens abertas para cada lado, na ordem de NEIGHBORS (um bit por vizinha).
  const exits = new Uint8Array(cost.length);
  for (let i = 0; i < cost.length; i += 1) [0, 2].forEach((side) => {
    const next = i + NEIGHBORS[side];
    if (cost[i] && cost[next] && openBetween(i, next)) { exits[i] |= 1 << side; exits[next] |= 1 << (side + 1); }
  });
  let zones = 0;
  for (let i = 0; i < cost.length; i += 1) {
    if (!cost[i] || zone[i]) continue;
    zones += 1;
    const queue = [i];
    zone[i] = zones;
    while (queue.length) {
      const at = queue.pop();
      NEIGHBORS.forEach((step, side) => { if (exits[at] & (1 << side) && !zone[at + step]) { zone[at + step] = zones; queue.push(at + step); } });
    }
  }
  const grid = { cost, zone, exits };
  grids.set(cityPlaza(), grid);
  return grid;
}

/** A casa livre mais perto de um ponto (−1 se não houver nenhuma por perto). */
function nearestCell(x, y, zone = 0, reach = 160) {
  const { cost, zone: zones } = crowdGrid();
  let best = -1, bestDistance = reach;
  for (let dy = -reach; dy <= reach; dy += CELL) for (let dx = -reach; dx <= reach; dx += CELL) {
    const i = indexAt(x + dx, y + dy);
    if (!cost[i] || (zone && zones[i] !== zone)) continue;
    const at = center(i), distance = Math.hypot(at.x - x, at.y - y);
    if (distance < bestDistance) { best = i; bestDistance = distance; }
  }
  return best;
}

/** Fila de prioridade mínima (heap). */
class Heap {
  items = [];
  push(key, value) {
    const list = this.items;
    let i = list.push([key, value]) - 1;
    while (i && list[(i - 1) >> 1][0] > list[i][0]) { const up = (i - 1) >> 1; [list[i], list[up]] = [list[up], list[i]]; i = up; }
  }
  pop() {
    const list = this.items, top = list[0], last = list.pop();
    if (list.length) {
      list[0] = last;
      for (let i = 0; ;) {
        let low = i * 2 + 1;
        if (low >= list.length) break;
        if (low + 1 < list.length && list[low + 1][0] < list[low][0]) low += 1;
        if (list[low][0] >= list[i][0]) break;
        [list[i], list[low]] = [list[low], list[i]];
        i = low;
      }
    }
    return top[1];
  }
}

/** Caminho pelas calçadas entre dois pontos (A*, com preferência por linhas retas), ou null. */
export function crowdRoute(from, to, avoid = null) {
  const { cost, zone, exits } = crowdGrid();
  const start = nearestCell(from.x, from.y, 0, 48), goal = start < 0 ? -1 : nearestCell(to.x, to.y, zone[start], 48);
  if (goal < 0) return null;
  const end = center(goal), best = new Map([[start, 0]]), came = new Map(), closed = new Set(), open = new Heap();
  open.push(0, start);
  while (open.items.length) {
    const at = open.pop();
    if (at === goal) break;
    if (closed.has(at)) continue;
    closed.add(at);
    for (const [side, step] of NEIGHBORS.entries()) {
      const next = at + step;
      if (!(exits[at] & (1 << side)) || closed.has(next)) continue;
      const turn = came.has(at) && at - came.get(at) !== step ? 0.8 : 0;
      const total = best.get(at) + cost[next] + turn + (avoid?.has(next) ? 25 : 0);
      if (total >= (best.get(next) ?? Infinity)) continue;
      best.set(next, total);
      came.set(next, at);
      const p = center(next);
      open.push(total + (Math.abs(p.x - end.x) + Math.abs(p.y - end.y)) / CELL, next);
    }
  }
  if (goal !== start && !came.has(goal)) return null;
  const cells = [goal];
  while (cells[0] !== start) cells.unshift(came.get(cells[0]));
  // Só as esquinas interessam para quem anda.
  return cells.filter((cell, i) => i === 0 || i === cells.length - 1 || cell - cells[i - 1] !== cells[i + 1] - cell).map(center);
}

// ------------------------------------------------------------------ pessoas

const HOMES = CITY_BUILDINGS.filter(({ id }) => ["house", "tower", "krant", "battery", "market", "recharge", "arcade"].includes(id)).map(buildingDoor);
const TALK_SPOTS = [CITY_DOORMAN, CITY_TECHNICIAN, CITY_GUARD, CITY_VENDOR, CITY_COURIER, CITY_INFORMANT, CITY_COMMANDER, CITY_NINA, ...CITY_VILLAGERS].map(({ talk }) => talk)
  .concat({ x: CITY_FISHER.x, y: CITY_FISHER.y + 54 }, { x: CITY_CAT_LADY.x, y: CITY_CAT_LADY.y + 44 });
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

/**
 * A multidão. `update(delta, player)` anda com todo mundo; cada pessoa em `people` traz posição,
 * direção e o que está fazendo (`state`), que é tudo o que o desenho precisa.
 */
export function createCrowd({ mainDone = 0, fairDone = false, random = Math.random } = {}) {
  const { cost, zone } = crowdGrid();
  const pick = (list) => list[Math.floor(random() * list.length)];
  const between = (a, b) => a + (b - a) * random();
  const scenes = [...CROWD_SCENES.filter(({ from }) => from <= mainDone), ...(cityPlaza() === "closed" ? CORDON_SCENES : [])];
  // Quem está andando desvia de quem está parado conversando e não para na frente de quem dá missão.
  const avoid = new Set([...scenes, ...TALK_SPOTS].flatMap(({ x, y }) => [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => indexAt(x + dx * CELL, y + dy * CELL)))));
  const spots = STALL_SPOTS.map((spot) => ({ ...spot, taken: null }));
  const people = [];
  let greetAfter = 0;
  let clock = 0;

  const base = (look, x, y) => ({ id: people.length, look, x, y, dir: "down", state: "idle", timer: 0, walked: 0, alpha: 1, path: null, bag: -1, line: 0, greetAfter: 0 });
  const spawn = (look, anchor, extra = {}) => {
    const near = nearestCell(anchor.x, anchor.y);
    const homeZone = zone[near];
    // Começa num ponto qualquer da calçada perto do seu canto.
    let cell = near;
    for (let i = 0; i < 40; i += 1) {
      const x = anchor.x + between(-260, 260), y = anchor.y + between(-160, 160), at = indexAt(x, y);
      if (cost[at] && cost[at] < 2 && zone[at] === homeZone && !avoid.has(at)) { cell = at; break; }
    }
    const at = center(cell);
    people.push({ ...base(look, at.x, at.y), dir: pick(["down", "left", "right"]), timer: between(0, 4), speed: between(46, 74), home: anchor, zone: homeZone, ...extra });
  };

  CROWD_WAVES.slice(0, mainDone + 1).flat().forEach(({ x, y, n }) => {
    for (let i = 0; i < n; i += 1) spawn(PASSERBY[(people.length * 27) % PASSERBY.length], { x: x * TILE, y: y * TILE });
  });
  for (const scene of scenes) people.push({ ...base(scene.look, scene.x, scene.y), still: true, dir: scene.dir || "down", sit: Boolean(scene.sit), chat: scene.chat ?? -1 });
  if (fairDone) {
    const square = { x: (CITY_MARKET_SQUARE.x + CITY_MARKET_SQUARE.w / 2) * TILE, y: (CITY_MARKET_SQUARE.y + 5.2) * TILE };
    for (let i = 0; i < FAIR_SHOPPERS; i += 1) spawn(SHOPPERS[i % SHOPPERS.length], square, { shopper: true, bought: 0 });
  }

  const doorsOf = (person) => HOMES.filter((door) => Math.hypot(door.x - person.home.x, door.y - person.home.y) < WANDER);
  /** Escolhe para onde ir: a porta de uma casa, uma barraca ou um pedaço de calçada. */
  const choose = (person) => {
    if (person.shopper && person.bought < 2) {
      const free = spots.filter((spot) => !spot.taken && spot.stall !== person.lastStall);
      if (free.length && random() < 0.85) return { ...pick(free), kind: "stall" };
    }
    const doors = doorsOf(person);
    if (doors.length && (person.shopper ? person.bought >= 2 : random() < 0.4)) return { ...pick(doors), kind: "door" };
    for (let i = 0; i < 30; i += 1) {
      const reach = person.shopper ? 230 : WANDER * 0.7;
      const x = person.home.x + between(-reach, reach), y = person.home.y + between(-reach, reach), cell = indexAt(x, y);
      if (cost[cell] && cost[cell] < 2 && zone[cell] === person.zone && !avoid.has(cell) && !CITY_ROADS.some((road) => inTiles(x, y, road))) return { ...center(cell), kind: "stroll" };
    }
    return null;
  };

  const depart = (person) => {
    const goal = choose(person);
    const path = goal && crowdRoute(person, goal, avoid);
    if (!path) { person.timer = between(1, 3); return; }
    if (goal.kind === "stall") {
      // A última perna vai até o lugar certo na frente da barraca.
      path.push({ x: goal.x, y: path[path.length - 1].y }, { x: goal.x, y: goal.y });
      const spot = spots.find((other) => other.x === goal.x && other.y === goal.y);
      spot.taken = person;
      person.spot = spot;
    }
    Object.assign(person, { path, goal, state: "walk" });
  };

  const arrive = (person) => {
    const { kind } = person.goal;
    person.path = null;
    if (kind === "stall") Object.assign(person, { state: "trade", timer: 0, dir: "up" });
    else if (kind === "door") Object.assign(person, { state: "enter", timer: FADE, dir: "up" });
    else Object.assign(person, { state: "idle", timer: between(1.5, 5), dir: random() < 0.6 ? "down" : person.dir });
  };

  const walk = (person, delta) => {
    let left = person.speed * delta;
    while (left > 0 && person.path.length) {
      const next = person.path[0], dx = next.x - person.x, dy = next.y - person.y;
      const across = Math.abs(dx) > 0.01, gap = across ? Math.abs(dx) : Math.abs(dy);
      if (gap <= 0.01) { person.path.shift(); continue; }
      const step = Math.min(left, gap);
      if (across) { person.x += Math.sign(dx) * step; person.dir = dx < 0 ? "left" : "right"; } else { person.y += Math.sign(dy) * step; person.dir = dy < 0 ? "up" : "down"; }
      person.walked += step;
      left -= step;
    }
    if (!person.path.length) arrive(person);
  };

  const update = (delta, player = null) => {
    clock += delta;
    let routes = ROUTES_PER_TICK;
    for (const person of people) {
      if (person.still) continue;
      // Quem cruza com o jogador para, vira para ele e cumprimenta.
      if (player && clock > greetAfter && clock > person.greetAfter && (person.state === "walk" || person.state === "idle") && Math.hypot(player.x - person.x, player.y - person.y) < 42) {
        const dx = player.x - person.x, dy = player.y - person.y;
        person.resume = { state: person.state, dir: person.dir, timer: person.timer };
        person.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
        Object.assign(person, { state: "greet", timer: 2.4, line: Math.floor(random() * 1000), greetAfter: clock + 30 });
        greetAfter = clock + 5;
        continue;
      }
      if (person.state === "walk") { walk(person, delta); continue; }
      if (person.state === "trade") {
        person.timer += delta;
        if (person.timer < TRADE.end) continue;
        person.bought += 1;
        person.lastStall = person.spot.stall;
        person.spot.taken = null;
        person.spot = null;
        Object.assign(person, { state: "idle", timer: 0.2, dir: "down" });
        continue;
      }
      person.timer -= delta;
      if (person.state === "enter") person.alpha = Math.max(0, person.timer / FADE);
      if (person.state === "leave") person.alpha = Math.min(1, 1 - person.timer / FADE);
      if (person.timer > 0) continue;
      if (person.state === "greet") { Object.assign(person, person.resume); person.resume = null; }
      else if (person.state === "enter") Object.assign(person, { state: "inside", timer: between(3, 9), alpha: 0 });
      else if (person.state === "inside") {
        // Sai de casa de novo; o freguês volta sem a sacola, pronto para outras compras.
        Object.assign(person, { state: "leave", timer: FADE, dir: OPPOSITE[person.dir], bag: -1 });
        if (person.shopper) { person.bought = 0; person.lastStall = -1; }
      } else if (routes > 0) { person.alpha = 1; routes -= 1; person.state = "idle"; depart(person); }
    }
    for (const person of people) if (person.state === "trade" && person.timer >= TRADE.deliver) person.bag = CITY_STALLS[person.spot.stall].color;
  };

  /** O freguês que a barraca está atendendo agora (o mais adiantado). */
  const customerOf = (stall) => spots.filter((spot) => spot.stall === stall && spot.taken?.state === "trade").map((spot) => spot.taken).sort((a, b) => b.timer - a.timer)[0] || null;
  return { people, update, customerOf, fairOpen: fairDone };
}
