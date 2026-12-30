// Missão principal 4, "O Coração de Ampéria": prenderam um sobrecarregador na Grande Bobina.
// Ato 1, a praça: quatro circuitos ligam a bobina aos para-raios, mas as placas foram viradas. A bomba
//   posta EM CIMA de uma placa gira essa placa 90°. Circuito fechado, a energia desce para o chão e uma
//   garra do sobrecarregador se solta. Os Sabotadores de Krant desviram placas; as Faíscas só atrapalham.
//   Enquanto isso a carga sobe: em 100% vem um surto de raios.
// Ato 2, dentro da bobina: o coração solta dois raios que giram como ponteiros de relógio. Colunas (e
//   caixas) param o raio. Quatro sanguessugas chupam a energia: cada uma aguenta duas bombas.
// Ato 3, o Sobrecarregador: a blindagem só cai se ele disparar com um para-raios armado (uma bomba ao
//   lado arma): o raio volta para ele, e em curto ele se machuca. O para-raios usado queima por um tempo.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, MOVE_SPEED, TICK_RATE, TICK_SECONDS, TILE_SIZE, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

/** "#" coluna, "K" bobina/coração, "G" para-raios da praça, "T" para-raios do núcleo, "L" sanguessuga, "o" caixa. */
export const CORE_ACTS = Object.freeze([
  {
    id: "square", nameKey: "campaign.coreActSquare", spawn: { x: 6, y: 9 },
    layout: [
      "#############",
      "#G..o..o...G#",
      "#..#.#.#..#.#",
      "#..o#.....#.#",
      "#..#.KKK.#.o#",
      "#o...KKK...o#",
      "#o.#.KKK.#..#",
      "#.#.....#o..#",
      "#.#..#.#.#..#",
      "#G...o..o..G#",
      "#############",
    ],
    foes: [["wisp", 2, 1], ["wisp", 11, 6], ["saboteur", 10, 5]],
  },
  {
    id: "heart", nameKey: "campaign.coreActHeart", spawn: { x: 3, y: 9 },
    layout: [
      "#############",
      "#...o.L.o...#",
      "#.T.......T.#",
      "#o..#.o.#..o#",
      "#.o..KKK....#",
      "#L...KKK...L#",
      "#....KKK..o.#",
      "#o..#.o.#..o#",
      "#.T.......T.#",
      "#...o.L.o...#",
      "#############",
    ],
    foes: [["wisp", 10, 1], ["wisp", 11, 8]],
  },
]);
export const HATCH = Object.freeze({ x: 6, y: 6 });
export const LEECHES = Object.freeze([{ x: 6, y: 1 }, { x: 11, y: 5 }, { x: 6, y: 9 }, { x: 1, y: 5 }].map(Object.freeze));
export const RODS = Object.freeze([{ x: 2, y: 2 }, { x: 10, y: 2 }, { x: 10, y: 8 }, { x: 2, y: 8 }].map(Object.freeze));

const DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]; // N, L, S, O (bits 1, 2, 4, 8)
const same = (a, b) => a.x === b.x && a.y === b.y;
const bitTo = (from, to) => 1 << DIRS.findIndex((dir) => from.x + dir.x === to.x && from.y + dir.y === to.y);
/** Gira as pontas de uma placa 90° no sentido do relógio, `times` vezes. */
export const turnMask = (mask, times = 1) => { let out = mask; for (let i = 0; i < ((times % 4) + 4) % 4; i += 1) out = ((out << 1) | (out >> 3)) & 15; return out; };

/** Os circuitos: de onde saem na bobina, as casas do cabo, o para-raios e as placas viradas (`need` = bombas que faltam). */
export const CIRCUITS = Object.freeze([
  { id: "ne", from: { x: 6, y: 4 }, path: [[6, 3], [7, 3], [8, 3], [8, 2], [8, 1], [9, 1], [10, 1]], rod: { x: 11, y: 1 }, plates: { "6,3": 1, "8,3": 2, "9,1": 1 } },
  { id: "se", from: { x: 7, y: 5 }, path: [[8, 5], [9, 5], [10, 5], [10, 6], [10, 7], [11, 7], [11, 8]], rod: { x: 11, y: 9 }, plates: { "9,5": 1, "10,5": 2, "11,7": 1 } },
  { id: "sw", from: { x: 6, y: 6 }, path: [[6, 7], [5, 7], [4, 7], [4, 8], [4, 9], [3, 9], [2, 9]], rod: { x: 1, y: 9 }, plates: { "6,7": 1, "4,7": 1, "4,9": 2 } },
  { id: "nw", from: { x: 5, y: 5 }, path: [[4, 5], [3, 5], [2, 5], [2, 4], [2, 3], [1, 3], [1, 2]], rod: { x: 1, y: 1 }, plates: { "3,5": 1, "2,5": 1, "2,3": 2 } },
].map((circuit) => {
  const spots = circuit.path.map(([x, y]) => ({ x, y })), chain = [circuit.from, ...spots, circuit.rod];
  return Object.freeze({
    ...circuit,
    tiles: Object.freeze(spots.map((spot, i) => {
      const goal = bitTo(spot, chain[i]) | bitTo(spot, chain[i + 2]);
      return Object.freeze({ ...spot, goal, straight: goal === 5 || goal === 10, plate: `${spot.x},${spot.y}` in circuit.plates, need: circuit.plates[`${spot.x},${spot.y}`] || 0 });
    })),
  });
}));
/** Quantas bombas ainda faltam para a placa ficar certa. */
export const turnsLeft = (tile) => { for (let i = 0; i < 4; i += 1) if (turnMask(tile.mask, i) === tile.goal) return i; return 0; };

export const BOSS_HP = 4;
/** Um degrau por golpe já levado. `volleys` são as rajadas de cada disparo. */
export const BOSS_LEVELS = Object.freeze([
  { speed: 46, stalk: 3.2, charge: 2, short: 4.8, volleys: ["cross"], beams: 0, wisps: 0 },
  { speed: 50, stalk: 3, charge: 1.9, short: 4.6, volleys: ["cross", "self"], beams: 0, wisps: 2 },
  { speed: 54, stalk: 2.8, charge: 1.8, short: 4.4, volleys: ["checker"], beams: 1, wisps: 0 },
  { speed: 58, stalk: 2.6, charge: 1.7, short: 4.3, volleys: ["checker", "odd"], beams: 1, wisps: 2 },
]);

const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const ENTRY_SHIELD_SECONDS = 2.5;
export const DIVE_SECONDS = 4.4;
export const ARRIVE_SECONDS = 1.4;
export const AWAKEN_SECONDS = 4;
export const CALM_SECONDS = 8;
const HINT_SECONDS = 11;
const COMBO_SECONDS = 5;
const HIT_COOLDOWN = 0.55; // maior que a duração da explosão: uma bomba só conta uma vez
export const DISCHARGE_WARN_SECONDS = 1.2;
export const DISCHARGE_SECONDS = 1.1;
/** A carga da bobina enche em pouco mais de um minuto. */
export const CHARGE_SECONDS = 78;
const CHARGE_RELIEF = 0.4;
const CHARGE_AFTER_SURGE = 0.45;
const SURGE_VOLLEYS = 4;
const SURGE_GAP = 1.15;
const SURGE_TILES = 8;
export const STRIKE_WARN_SECONDS = 1;
export const STRIKE_HIT_SECONDS = 0.35;
const BOLT_WARN_SECONDS = 1.15;
const VOLLEY_GAP = 1;
const WISP_SPEED = 48;
const WISP_HOT_SPEED = 84;
const WISP_CALM_SECONDS = 3.4;
const WISP_HOT_SECONDS = 1.5;
const SABOTEUR_SPEED = 50;
export const SABOTAGE_SECONDS = 2.8;
const DROP_SECONDS = 1.3;
const FOE_LIMIT = 3;
const FOE_EVERY = 9;
const CONTACT_DISTANCE = 22;
const BOSS_CONTACT = 30;
const SUIT_SHIELD_SECONDS = 2.2;
export const BEAM_WARN_SECONDS = 1.6;
const BEAM_SPEED = 0.34;
const BEAM_STEP = 0.05;
const BEAM_START = 66; // o raio nasce na borda do coração
const BEAM_HALF = 13;
export const LEECH_HP = 2;
export const ROD_ARMED_SECONDS = 9;
export const ROD_BURNT_SECONDS = 10;
const HURT_SECONDS = 1.7;
const POINTS = { wisp: 150, saboteur: 300, plate: 100, circuit: 1000, leech: 800, rod: 100, boss: 1500 };

export function createCoreGrid(index = 0) {
  const { layout } = CORE_ACTS[index];
  if (layout.length !== BOARD_HEIGHT || layout.some((row) => row.length !== BOARD_WIDTH)) throw new Error("Core layout does not match the board size");
  return layout.join("").replace(/[KGTL]/g, WALL);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const tileOf = ({ x, y }) => ({ x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) });
const steps = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const CENTER = { x: center(6), y: center(5) };

/** Até onde vai um raio que sai do centro da sala no ângulo `angle`: para na primeira coluna, caixa ou parede. */
export function beamLength(grid, angle) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  for (let r = 40; r < 400; r += 3) {
    const x = Math.floor((CENTER.x + dx * r) / TILE_SIZE), y = Math.floor((CENTER.y + dy * r) / TILE_SIZE);
    if (x >= 5 && x <= 7 && y >= 4 && y <= 6) continue;
    if (tileAt(grid, x, y) !== EMPTY) return r;
  }
  return 400;
}

export function createCoreStage(state, {
  random = Math.random, lives: startLives = START_LIVES, startAct = 0,
  onExplosion = () => {}, onDeath = () => {}, onTurn = () => {}, onSabotage = () => {}, onCircuit = () => {}, onDischarge = () => {},
  onSurge = () => {}, onStrike = () => {}, onHatch = () => {}, onDive = () => {}, onLand = () => {}, onBeam = () => {}, onKill = () => {},
  onLeech = () => {}, onArm = () => {}, onCharge = () => {}, onBackfire = () => {}, onBlock = () => {}, onRoar = () => {}, onHit = () => {},
  onSuit = () => {}, onCalm = () => {}, onLifeLost = () => {},
} = {}) {
  state.manualFinish = true;
  const player = state.players[0];
  player.moveSpeed ||= MOVE_SPEED;
  const maxLives = Math.max(1, startLives);

  const foes = [];
  const strikes = []; // raios que vão cair: { tiles, age (negativa = ainda esperando), warn, hit }
  const popups = [];
  const circuits = CIRCUITS.map((circuit) => ({
    id: circuit.id, from: circuit.from, rod: circuit.rod, state: "open", time: 0,
    tiles: circuit.tiles.map((tile) => ({ ...tile, mask: turnMask(tile.goal, -tile.need), turned: 9 })),
  }));
  const leeches = LEECHES.map((spot) => ({ ...spot, hp: LEECH_HP, cool: 0, hurt: 9, time: 0 }));
  const rods = RODS.map((spot) => ({ ...spot, state: "idle", time: 0 }));
  const beams = { active: false, count: 2, angle: 0, dir: 1, speed: BEAM_SPEED, wait: BEAM_WARN_SECONDS };
  const boss = { hp: BOSS_HP, active: false, x: center(6), y: center(2), dir: { x: 0, y: 1 }, target: null, state: "stalk", time: 0, cool: 0, call: false, bolt: null };

  let actIndex = Math.min(startAct, 1);
  let phase = "ready"; // ready → playing → (dead) → dive → arrive → playing → awaken → playing → calm
  let phaseTime = 0;
  let actTime = 0;
  let hatch = false;
  let charge = 0;
  let surge = null; // { left, wait }
  let foeTimer = FOE_EVERY;
  let lives = maxLives;
  let suit = true;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let cheer = 0;
  let nextFoeId = 1;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.coreBannerStage" };

  const act = () => CORE_ACTS[actIndex];
  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const bombOn = (x, y) => state.bombs.find((bomb) => bomb.x === x && bomb.y === y);
  const canEnter = (x, y) => tileAt(state.grid, x, y) === EMPTY && !bombOn(x, y) && !(hatch && same({ x, y }, HATCH));
  const setState = (thing, next) => { thing.state = next; thing.time = 0; };
  const setTile = (x, y, value) => { const i = y * BOARD_WIDTH + x; state.grid = state.grid.slice(0, i) + value + state.grid.slice(i + 1); };
  const blastOn = ({ x, y }) => state.blasts.some((blast) => blast.x === x && blast.y === y);
  const blastBeside = ({ x, y }) => DIRS.some((dir) => blastOn({ x: x + dir.x, y: y + dir.y }));
  const shielded = () => player.invincibleUntilTick > state.tick;
  const shieldPlayer = (seconds) => { player.invincibleUntilTick = Math.max(player.invincibleUntilTick || 0, state.tick + Math.round(seconds * TICK_RATE)); };
  const placePlayer = () => {
    const { x, y } = act().spawn;
    Object.assign(player, { x: center(x), y: center(y), alive: true, moveTarget: null, queuedDirection: null, facing: "down" });
  };
  const level = () => BOSS_LEVELS[Math.min(BOSS_HP - boss.hp, BOSS_LEVELS.length - 1)];
  const openTiles = () => {
    const tiles = [];
    for (let y = 1; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) if (tileAt(state.grid, x, y) === EMPTY && !(hatch && same({ x, y }, HATCH))) tiles.push({ x, y });
    return tiles;
  };
  const addPoints = (points, x, y) => {
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = COMBO_SECONDS;
    score += points * combo;
    addPopup(x, y, combo > 1 ? `${points * combo} ×${combo}` : String(points));
  };
  const giveSuit = () => {
    if (suit) return;
    suit = true;
    addPopup(player.x, player.y - 34, t("campaign.coreSuit"), "#7cf0ff");
    onSuit();
  };
  const addStrike = (tiles, { delay = 0, warn = STRIKE_WARN_SECONDS } = {}) => { if (tiles.length) strikes.push({ tiles, age: -delay, warn, hit: false }); };

  // ---------------------------------------------------------------- inimigos

  const addFoe = (type, x, y, how = "walk") => foes.push({
    id: nextFoeId++, type, x: center(x), y: center(y), dir: { x: 0, y: 1 }, target: null, alive: true, state: how, time: 0, clock: random() * WISP_CALM_SECONDS, job: null, rest: 1.5,
  });
  const dropFoe = (type) => {
    const from = tileOf(player), spots = openTiles().filter((spot) => steps(spot, from) >= 5 && !bombOn(spot.x, spot.y));
    if (!spots.length) return;
    const spot = spots[Math.floor(random() * spots.length)];
    addFoe(type, spot.x, spot.y, "drop");
  };

  const loadAct = (index) => {
    actIndex = index;
    state.grid = createCoreGrid(index);
    state.bombs = [];
    state.blasts = [];
    foes.length = 0;
    strikes.length = 0;
    act().foes.forEach(([type, x, y]) => addFoe(type, x, y));
    Object.assign(beams, { active: index === 1, count: 2, angle: 0.5, dir: 1, speed: BEAM_SPEED, wait: BEAM_WARN_SECONDS });
    hatch = false;
    surge = null;
    foeTimer = FOE_EVERY;
    actTime = 0;
    if (index) charge = 0;
    placePlayer();
  };
  loadAct(actIndex);

  /** Primeiro passo do caminho mais curto até `goal` (null se não houver). */
  const pathStep = (thing, goal) => {
    const from = tileOf(thing), seen = new Set([`${from.x},${from.y}`]);
    let queue = [{ ...from, first: null }];
    while (queue.length) {
      const next = [];
      for (const spot of queue) for (const dir of DIRS) {
        const x = spot.x + dir.x, y = spot.y + dir.y, key = `${x},${y}`;
        if (seen.has(key) || !canEnter(x, y)) continue;
        const first = spot.first || dir;
        if (x === goal.x && y === goal.y) return first;
        seen.add(key);
        next.push({ x, y, first });
      }
      queue = next;
    }
    return null;
  };
  /** Anda até o alvo; devolve true quando está parado no centro de uma casa. */
  const walk = (thing, speed) => {
    if (!thing.target) return true;
    const next = tileOf(thing.target), at = tileOf(thing);
    if (!same(next, at) && !canEnter(next.x, next.y)) thing.target = { x: center(at.x), y: center(at.y) };
    const dx = thing.target.x - thing.x, dy = thing.target.y - thing.y, distance = Math.abs(dx) + Math.abs(dy);
    const move = Math.min(distance, speed * TICK_SECONDS);
    thing.x += Math.sign(dx) * Math.min(Math.abs(dx), move);
    thing.y += Math.sign(dy) * Math.min(Math.abs(dy), move);
    if (distance - move > 0.01) return false;
    Object.assign(thing, { x: thing.target.x, y: thing.target.y, target: null });
    return true;
  };
  const go = (thing, dir) => { const at = tileOf(thing); thing.dir = { ...dir }; thing.target = { x: center(at.x + dir.x), y: center(at.y + dir.y) }; };
  const wander = (foe) => {
    const at = tileOf(foe), open = DIRS.filter((dir) => canEnter(at.x + dir.x, at.y + dir.y));
    if (!open.length) return;
    const straight = open.find((dir) => same(dir, foe.dir));
    const turns = open.filter((dir) => !same(dir, foe.dir) && !same(dir, { x: -foe.dir.x, y: -foe.dir.y }));
    go(foe, straight && (!turns.length || random() < 0.62) ? straight : turns.length ? turns[Math.floor(random() * turns.length)] : open[0]);
  };

  /** Placas já certas de circuitos abertos: é nelas que o Sabotador mexe. */
  const targets = () => circuits.filter((circuit) => circuit.state === "open").flatMap((circuit) => circuit.tiles.filter((tile) => tile.plate && tile.mask === tile.goal && tileAt(state.grid, tile.x, tile.y) === EMPTY));

  const updateSaboteur = (foe) => {
    const at = tileOf(foe);
    if (foe.state === "work") {
      const tile = targets().find((entry) => same(entry, at));
      if (!tile) { setState(foe, "walk"); return; }
      if (foe.time < SABOTAGE_SECONDS) return;
      turnPlate(tile);
      addPopup(foe.x, foe.y - 30, t("campaign.coreSabotaged"), "#ffb0a0");
      onSabotage();
      foe.rest = 4;
      setState(foe, "walk");
      return;
    }
    foe.rest = Math.max(0, foe.rest - TICK_SECONDS);
    if (!walk(foe, SABOTEUR_SPEED)) return;
    if (!foe.rest) {
      const jobs = targets().sort((a, b) => steps(a, at) - steps(b, at));
      if (jobs.length && same(jobs[0], at)) { setState(foe, "work"); return; }
      for (const job of jobs) { const dir = pathStep(foe, job); if (dir) { go(foe, dir); return; } }
    }
    wander(foe);
  };

  const updateFoes = () => {
    for (const foe of foes) {
      foe.time += TICK_SECONDS;
      if (!foe.alive) continue;
      if (foe.state === "drop") { if (foe.time >= DROP_SECONDS) { setState(foe, "walk"); onStrike(); } continue; }
      if (blastOn(tileOf(foe)) || discharging(tileOf(foe))) {
        foe.alive = false;
        foe.time = 0;
        addPoints(POINTS[foe.type], foe.x, foe.y - 30);
        onKill();
        continue;
      }
      if (foe.type === "saboteur") { updateSaboteur(foe); continue; }
      foe.clock = (foe.clock + TICK_SECONDS) % (WISP_CALM_SECONDS + WISP_HOT_SECONDS);
      foe.hot = foe.clock > WISP_CALM_SECONDS;
      if (walk(foe, foe.hot ? WISP_HOT_SPEED : WISP_SPEED)) wander(foe);
    }
    for (let i = foes.length - 1; i >= 0; i -= 1) if (!foes[i].alive && foes[i].time > 0.9) foes.splice(i, 1);
  };
  const updateSpawns = () => {
    if (boss.active || hatch) return;
    foeTimer -= TICK_SECONDS;
    if (foeTimer > 0) return;
    foeTimer = FOE_EVERY;
    if (foes.filter((foe) => foe.alive).length >= FOE_LIMIT) return;
    dropFoe(actIndex === 0 && targets().length && !foes.some((foe) => foe.alive && foe.type === "saboteur") ? "saboteur" : "wisp");
  };

  // ---------------------------------------------------------------- ato 1: circuitos e carga

  const turnPlate = (tile) => { tile.mask = turnMask(tile.mask); tile.turned = 0; };
  const closed = (circuit) => circuit.tiles.every((tile) => tile.mask === tile.goal);
  const discharging = (at) => circuits.some((circuit) => circuit.state === "fire" && circuit.tiles.some((tile) => same(tile, at)));
  const relieve = () => { charge = Math.max(0, charge - CHARGE_RELIEF); };

  /** Quantas casas do cabo já recebem energia (até a primeira placa virada). */
  const liveTiles = (circuit) => {
    if (circuit.state !== "open") return circuit.tiles.length;
    const cut = circuit.tiles.findIndex((tile) => tile.mask !== tile.goal);
    return cut < 0 ? circuit.tiles.length : cut;
  };

  const updateCircuits = (exploded) => {
    for (const circuit of circuits) {
      circuit.time += TICK_SECONDS;
      for (const tile of circuit.tiles) tile.turned += TICK_SECONDS;
      if (circuit.state === "open") {
        for (const bomb of exploded) {
          const tile = circuit.tiles.find((entry) => entry.plate && same(entry, bomb));
          if (!tile) continue;
          turnPlate(tile);
          if (tile.mask === tile.goal) { score += POINTS.plate; addPopup(center(tile.x), center(tile.y) - 20, t("campaign.corePlateOk"), "#7cf0c0"); }
          onTurn(tile.mask === tile.goal);
        }
        if (closed(circuit)) {
          circuit.state = "warn";
          circuit.time = 0;
          showBanner("campaign.coreBannerClosed", "campaign.coreBannerClosedSub");
          onCircuit();
        }
      } else if (circuit.state === "warn" && circuit.time >= DISCHARGE_WARN_SECONDS) {
        circuit.state = "fire";
        circuit.time = 0;
        onDischarge();
      } else if (circuit.state === "fire" && circuit.time >= DISCHARGE_SECONDS) {
        circuit.state = "done";
        circuit.time = 0;
        cheer = 2;
        relieve();
        score += POINTS.circuit;
        addPopup(center(circuit.rod.x), center(circuit.rod.y) - 20, String(POINTS.circuit), "#ffe14d");
        const done = circuits.filter((entry) => entry.state === "done").length;
        if (done === 2) giveSuit();
        if (done < circuits.length) continue;
        // Praça aterrada: a escotilha da bobina abre.
        hatch = true;
        surge = null;
        strikes.length = 0;
        charge = 0;
        for (const foe of foes) if (foe.alive) { foe.alive = false; foe.time = 0; }
        setTile(HATCH.x, HATCH.y, EMPTY);
        onHatch();
        showBanner("campaign.coreBannerHatch", "campaign.coreBannerHatchSub");
      }
    }
  };

  /** A carga sobe sem parar; cheia, vêm algumas rajadas de raios e ela cai pela metade. */
  const updateCharge = () => {
    if (hatch || boss.active) return;
    if (surge) {
      surge.wait -= TICK_SECONDS;
      if (surge.wait > 0) return;
      if (!surge.left) { surge = null; charge = CHARGE_AFTER_SURGE; return; }
      surge.left -= 1;
      surge.wait = SURGE_GAP;
      // Um raio sempre mira o jogador; os outros caem ao acaso.
      const here = tileOf(player), pool = openTiles().filter((spot) => !same(spot, here)), tiles = [here];
      while (pool.length && tiles.length < SURGE_TILES) tiles.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
      addStrike(tiles);
      return;
    }
    charge = Math.min(1, charge + TICK_SECONDS / CHARGE_SECONDS);
    if (charge < 1) return;
    surge = { left: SURGE_VOLLEYS, wait: 1 };
    onSurge();
    showBanner("campaign.coreBannerSurge", "campaign.coreBannerSurgeSub");
  };

  // ---------------------------------------------------------------- ato 2: raios do coração e sanguessugas

  const beamList = () => (beams.active ? Array.from({ length: beams.count }, (_, i) => {
    const angle = beams.angle + (i * Math.PI * 2) / beams.count;
    return { angle, length: beamLength(state.grid, angle), warn: Math.max(0, beams.wait / BEAM_WARN_SECONDS), on: beams.wait <= 0 };
  }) : []);
  const updateBeams = () => {
    if (!beams.active) return;
    if (beams.wait > 0) { beams.wait -= TICK_SECONDS; if (beams.wait <= 0) onBeam(); return; }
    beams.angle = (beams.angle + beams.dir * beams.speed * TICK_SECONDS + Math.PI * 2) % (Math.PI * 2);
  };
  const beamHits = () => {
    const dx = player.x - CENTER.x, dy = player.y - CENTER.y;
    return beamList().some((beam) => {
      if (!beam.on) return false;
      const along = dx * Math.cos(beam.angle) + dy * Math.sin(beam.angle), across = Math.abs(dy * Math.cos(beam.angle) - dx * Math.sin(beam.angle));
      return along > BEAM_START - 14 && along < beam.length + 4 && across < BEAM_HALF;
    });
  };

  const updateLeeches = () => {
    for (const leech of leeches) {
      leech.time += TICK_SECONDS;
      leech.hurt += TICK_SECONDS;
      leech.cool = Math.max(0, leech.cool - TICK_SECONDS);
      if (leech.hp <= 0 || leech.cool || !blastBeside(leech)) continue;
      leech.hp -= 1;
      leech.cool = HIT_COOLDOWN;
      leech.hurt = 0;
      onLeech(leech.hp);
      if (leech.hp > 0) {
        // Ferida, ela solta um choque em volta.
        addStrike([-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: leech.x + dx, y: leech.y + dy }))).filter(({ x, y }) => tileAt(state.grid, x, y) === EMPTY), { delay: 0.3 });
        continue;
      }
      setTile(leech.x, leech.y, EMPTY);
      leech.time = 0;
      cheer = 2;
      relieve();
      addPoints(POINTS.leech, center(leech.x), center(leech.y) - 24);
      const left = leeches.filter((entry) => entry.hp > 0).length;
      if (!left) { awaken(); return; }
      if (left === 2) giveSuit();
      // O coração se agita: os raios trocam de lado e giram um pouco mais depressa.
      Object.assign(beams, { dir: -beams.dir, speed: beams.speed + BEAM_STEP, wait: BEAM_WARN_SECONDS });
      showBanner("campaign.coreBannerFlip", "campaign.coreBannerFlipSub");
    }
  };

  // ---------------------------------------------------------------- ato 3: o Sobrecarregador

  const awaken = () => {
    phase = "awaken";
    phaseTime = 0;
    beams.active = false;
    surge = null;
    charge = 0;
    strikes.length = 0;
    state.bombs = [];
    state.blasts = [];
    for (const foe of foes) if (foe.alive) { foe.alive = false; foe.time = 0; }
    onRoar();
    showBanner("campaign.coreBannerAwaken", "campaign.coreBannerAwakenSub");
  };
  /** O tremor desfaz as caixas e a sala fica livre para a luta. */
  const clearRoom = () => { state.grid = state.grid.replaceAll(CRATE, EMPTY); };

  const updateRods = () => {
    for (const rod of rods) {
      rod.time += TICK_SECONDS;
      if (rod.state === "armed" && rod.time >= ROD_ARMED_SECONDS) setState(rod, "idle");
      if (rod.state === "burnt" && rod.time >= ROD_BURNT_SECONDS) setState(rod, "idle");
      if (rod.state === "burnt" || !blastBeside(rod) || (rod.state === "armed" && rod.time < HIT_COOLDOWN)) continue;
      if (rod.state === "idle") { score += POINTS.rod; addPopup(center(rod.x), center(rod.y) - 40, t("campaign.coreRodArmed"), "#7cf0ff"); onArm(); }
      setState(rod, "armed");
    }
  };

  const VOLLEYS = {
    cross: () => { const at = tileOf(player); return openTiles().filter((tile) => tile.x === at.x || tile.y === at.y); },
    self: () => { const at = tileOf(boss); return openTiles().filter((tile) => tile.x === at.x || tile.y === at.y); },
    checker: () => { const at = tileOf(player); return openTiles().filter((tile) => (tile.x + tile.y) % 2 === (at.x + at.y) % 2); },
    odd: () => { const at = tileOf(player); return openTiles().filter((tile) => (tile.x + tile.y) % 2 !== (at.x + at.y) % 2); },
  };

  /** Fim da carga: com um para-raios armado, o tiro volta para ele; sem nenhum, a sala inteira paga. */
  const fire = () => {
    const armed = rods.filter((rod) => rod.state === "armed").sort((a, b) => steps(a, tileOf(boss)) - steps(b, tileOf(boss)))[0];
    if (armed) {
      setState(armed, "burnt");
      boss.bolt = { x: center(armed.x), y: center(armed.y) - 50 };
      boss.cool = 0;
      setState(boss, "short");
      addPopup(boss.x, boss.y - 64, t("campaign.coreShorted"), "#7cf0ff");
      onBackfire();
      return;
    }
    level().volleys.forEach((name, i) => addStrike(VOLLEYS[name](), { delay: i * VOLLEY_GAP, warn: BOLT_WARN_SECONDS }));
    setState(boss, "fire");
  };

  const updateBoss = () => {
    boss.time += TICK_SECONDS;
    boss.cool = Math.max(0, boss.cool - TICK_SECONDS);
    if (blastOn(tileOf(boss)) && !boss.cool && boss.state !== "hurt") {
      boss.cool = HIT_COOLDOWN;
      if (boss.state !== "short") {
        addPopup(boss.x, boss.y - 60, t("campaign.towerBlocked"), "#ffb0a0");
        onBlock();
      } else {
        boss.hp -= 1;
        boss.call = level().wisps > 0 && boss.hp > 0;
        score += POINTS.boss;
        cheer = 2;
        addPopup(boss.x, boss.y - 60, String(POINTS.boss), "#ffe14d");
        setState(boss, "hurt");
        onHit();
        if (boss.hp <= 0) { calm(); return; }
        if (boss.hp === 2) giveSuit();
        if (level().beams && !beams.active) {
          // Na metade da luta o coração volta a soltar um raio.
          Object.assign(beams, { active: true, count: level().beams, speed: BEAM_SPEED * 0.8, wait: BEAM_WARN_SECONDS * 1.6 });
          showBanner("campaign.coreBannerBeam", "campaign.coreBannerBeamSub");
        }
      }
    }
    if (boss.state === "stalk") {
      if (!walk(boss, level().speed)) return;
      if (boss.call) { boss.call = false; for (let i = 0; i < level().wisps; i += 1) dropFoe("wisp"); }
      if (boss.time >= level().stalk) { setState(boss, "charge"); onCharge(); return; }
      const chase = player.alive ? pathStep(boss, tileOf(player)) : null;
      if (chase) go(boss, chase);
    } else if (boss.state === "charge") {
      if (boss.time >= level().charge) fire();
    } else if (boss.state === "fire") {
      if (boss.time >= BOLT_WARN_SECONDS + STRIKE_HIT_SECONDS + (level().volleys.length - 1) * VOLLEY_GAP) setState(boss, "stalk");
    } else if (boss.state === "short") {
      if (boss.time >= level().short) setState(boss, "stalk");
    } else if (boss.time >= HURT_SECONDS) setState(boss, "stalk");
  };

  const calm = () => {
    phase = "calm";
    phaseTime = 0;
    beams.active = false;
    strikes.length = 0;
    state.bombs = [];
    state.blasts = [];
    boss.target = null;
    for (const foe of foes) if (foe.alive) { foe.alive = false; foe.time = 0; }
    onRoar();
    showBanner("campaign.coreBannerDone", "campaign.coreBannerDoneSub");
  };

  // ---------------------------------------------------------------- perigo para o jogador

  const updateStrikes = () => {
    for (let i = strikes.length - 1; i >= 0; i -= 1) {
      const strike = strikes[i];
      strike.age += TICK_SECONDS;
      if (!strike.hit && strike.age >= strike.warn) { strike.hit = true; onStrike(); }
      if (strike.age >= strike.warn + STRIKE_HIT_SECONDS) strikes.splice(i, 1);
    }
  };
  const playerHit = () => {
    if (!player.alive || shielded()) return false;
    const at = tileOf(player);
    const near = (thing, limit) => Math.hypot(thing.x - player.x, thing.y - player.y) < limit;
    if (foes.some((foe) => foe.alive && foe.state !== "drop" && near(foe, CONTACT_DISTANCE))) return true;
    if (strikes.some((strike) => strike.hit && strike.tiles.some((tile) => same(tile, at)))) return true;
    if (discharging(at) || beamHits()) return true;
    return boss.active && !["short", "hurt"].includes(boss.state) && near(boss, BOSS_CONTACT);
  };
  /** O traje isolante segura um choque (até o da própria bomba) e se gasta. */
  const saveBySuit = () => {
    if (!suit) return false;
    suit = false;
    player.alive = true;
    shieldPlayer(SUIT_SHIELD_SECONDS);
    addPopup(player.x, player.y - 40, t("campaign.coreSuitLost"), "#ffb0a0");
    onSuit();
    return true;
  };
  const respawn = () => {
    placePlayer();
    strikes.length = 0;
    surge = null;
    charge = Math.min(charge, CHARGE_AFTER_SURGE);
    suit = true;
    for (let i = foes.length - 1; i >= 0; i -= 1) if (steps(tileOf(foes[i]), act().spawn) < 4) foes.splice(i, 1);
    if (beams.active) beams.wait = BEAM_WARN_SECONDS;
    if (boss.active) Object.assign(boss, { x: center(6), y: center(2), target: null, state: "stalk", time: 0 });
    shieldPlayer(RESPAWN_SHIELD_SECONDS);
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    comboTime = Math.max(0, comboTime - TICK_SECONDS);
    cheer = Math.max(0, cheer - TICK_SECONDS);
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.4) popups.shift();
  };
  const fadeFoes = () => { for (let i = foes.length - 1; i >= 0; i -= 1) { foes[i].time += TICK_SECONDS; if (!foes[i].alive && foes[i].time > 0.9) foes.splice(i, 1); } };
  const passed = (seconds) => phaseTime >= seconds && phaseTime - TICK_SECONDS < seconds;
  const play = () => { phase = "playing"; phaseTime = 0; };

  /** Avança um tick da fase. Devolve "win" ou "defeat" quando ela acaba. */
  const tick = (input) => {
    advanceTimers();
    if (phase === "ready") {
      if (phaseTime < READY_SECONDS) return null;
      if (startAct >= 2) { clearRoom(); for (const { x, y } of LEECHES) setTile(x, y, EMPTY); for (const leech of leeches) leech.hp = 0; awaken(); return null; }
      play();
      showBanner("campaign.bannerGo");
      return null;
    }
    if (phase === "dead") {
      if (phaseTime < RESPAWN_SECONDS) return null;
      if (lives <= 0) return "defeat";
      respawn();
      play();
      return null;
    }
    if (phase === "dive") {
      if (phaseTime < DIVE_SECONDS) return null;
      loadAct(1);
      phase = "arrive";
      phaseTime = 0;
      suit = true;
      onLand();
      showBanner("campaign.coreActHeart", "campaign.coreBannerHeartSub");
      return null;
    }
    if (phase === "arrive") {
      if (phaseTime < ARRIVE_SECONDS) return null;
      play();
      shieldPlayer(ENTRY_SHIELD_SECONDS);
      return null;
    }
    if (phase === "awaken") {
      fadeFoes();
      if (passed(1)) clearRoom();
      if (passed(2.4)) onLand();
      if (passed(2.8)) { onRoar(); showBanner("campaign.coreBossName", "campaign.coreBossSub"); }
      if (phaseTime < AWAKEN_SECONDS) return null;
      boss.active = true;
      Object.assign(boss, { x: center(6), y: center(2) });
      setState(boss, "stalk");
      giveSuit();
      actTime = 0;
      play();
      shieldPlayer(ENTRY_SHIELD_SECONDS);
      return null;
    }
    if (phase === "calm") {
      shieldPlayer(1);
      cheer = 1;
      boss.time += TICK_SECONDS;
      fadeFoes();
      if (passed(1.6)) onLand();
      if (passed(2.6)) onCalm();
      step(state, { [player.id]: { ...input, drop: false, detonate: false, special: false } });
      return phaseTime >= CALM_SECONDS ? "win" : null;
    }

    actTime += TICK_SECONDS;
    const before = [...state.bombs];
    step(state, { [player.id]: input });
    const exploded = before.filter((bomb) => !state.bombs.includes(bomb));
    if (exploded.length) onExplosion();
    if (actIndex === 0) updateCircuits(exploded); else if (!boss.active) updateLeeches();
    if (phase !== "playing") { player.alive = true; return null; }
    updateBeams();
    updateCharge();
    updateStrikes();
    updateFoes();
    updateSpawns();
    if (boss.active) { updateRods(); updateBoss(); }
    if (phase !== "playing") { player.alive = true; return null; }
    if (playerHit()) player.alive = false;
    if (!player.alive && !saveBySuit()) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      if (lives > 0) onLifeLost(lives);
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
      return null;
    }
    // Pela escotilha aberta, o jogador desce para dentro da bobina.
    if (hatch && same(tileOf(player), HATCH)) {
      phase = "dive";
      phaseTime = 0;
      state.bombs = [];
      state.blasts = [];
      onDive();
    }
    return null;
  };

  const view = () => ({
    act: boss.active || phase === "calm" || phase === "awaken" ? 2 : actIndex, actId: act().id, phase, phaseTime, actTime, hatch, charge, surge: Boolean(surge), suit, cheer: cheer > 0,
    circuits: circuits.map((circuit) => ({ ...circuit, live: liveTiles(circuit), tiles: circuit.tiles.map((tile) => ({ ...tile, left: turnsLeft(tile), covered: tileAt(state.grid, tile.x, tile.y) !== EMPTY })) })),
    leeches: leeches.map((leech) => ({ ...leech })),
    rods: rods.map((rod) => ({ ...rod, left: rod.state === "armed" ? 1 - rod.time / ROD_ARMED_SECONDS : 0 })),
    rodsUp: actIndex === 1 && (boss.active || phase === "calm" || (phase === "awaken" && phaseTime > 1.2)),
    beams: beamList(), beamStart: BEAM_START,
    foes: foes.map((foe) => ({ ...foe, warn: foe.state === "drop" ? Math.min(1, foe.time / DROP_SECONDS) : 0, work: foe.state === "work" ? Math.min(1, foe.time / SABOTAGE_SECONDS) : 0 })),
    strikes: strikes.filter((strike) => strike.age >= 0).map((strike) => ({ ...strike, warn: Math.min(1, strike.age / strike.warn), after: strike.age - strike.warn })),
    boss: { ...boss, maxHp: BOSS_HP, visible: boss.active || phase === "calm" || (phase === "awaken" && phaseTime > 1.9), warn: boss.state === "charge" ? Math.min(1, boss.time / level().charge) : 0, left: boss.state === "short" ? 1 - boss.time / level().short : 0 },
    bombs: state.bombs, blasts: state.blasts,
    player: { x: player.x, y: player.y, alive: player.alive },
  });

  // ---------------------------------------------------------------- placar, dica e faixas

  const hintKey = () => {
    if (boss.active) return "campaign.coreHintBoss";
    if (actIndex === 1) return "campaign.coreHintBeam";
    return hatch ? "campaign.coreHintHatch" : actTime < HINT_SECONDS ? "campaign.coreHintPlate" : "campaign.coreHintSaboteur";
  };
  const hintAlpha = () => (hatch ? 1 : Math.min(1, ((actIndex === 0 ? HINT_SECONDS * 2 : HINT_SECONDS) - actTime) * 2));

  /** Placar arcade na faixa de baixo, com o medidor da carga da bobina. */
  const drawOverlay = (context, width, height) => {
    if (phase === "dive") return;
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(18,10,36,.92)";
    context.fillRect(6, height - 30, width - 12, 24);
    context.fillStyle = "#22dcf6";
    context.fillRect(6, height - 31, width - 12, 1);
    const y = height - 18;
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, y);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, y);
    for (let i = 0; i < maxLives; i += 1) drawHeart(context, 112 + i * 16, y - 6, i < lives);
    if (suit) { context.fillStyle = "#7cf0ff"; context.fillText(t("campaign.coreHudSuit"), 172, y); }
    context.textAlign = "right";
    const barWidth = 104, left = width - 14 - barWidth;
    context.fillStyle = boss.active ? "#ffb0a0" : "#ffe073";
    context.fillText(t(boss.active ? "campaign.coreBossShort" : "campaign.coreHudCharge"), left - 8, y);
    context.fillStyle = "#05070d";
    context.fillRect(left - 2, y - 7, barWidth + 4, 14);
    if (boss.active) for (let i = 0; i < BOSS_HP; i += 1) {
      context.fillStyle = i < boss.hp ? (boss.hp === 1 ? "#ff6b8b" : "#ffc23d") : "#33283f";
      context.fillRect(left + i * (barWidth / BOSS_HP), y - 5, barWidth / BOSS_HP - 2, 10);
    } else for (let i = 0; i < 13; i += 1) {
      const lit = surge ? Math.floor(banner.time * 10) % 2 === 0 : charge * 13 > i;
      context.fillStyle = !lit ? "#33283f" : i < 6 ? "#22dcf6" : i < 10 ? "#ffc636" : "#ff4a5e";
      context.fillRect(left + i * 8, y - 5, 7, 10);
    }

    if (phase === "playing" && banner.time > 1.5 && hintAlpha() > 0) {
      context.globalAlpha = hintAlpha();
      context.fillStyle = "rgba(18,10,36,.92)";
      // Em cima, sobre a mureta: embaixo ela taparia placas e o ponto de partida.
      context.fillRect(6, 4, width - 12, 20);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t(hintKey()), width / 2, 14);
      context.globalAlpha = 1;
    }

    context.font = "700 10px Silkscreen, monospace";
    context.textAlign = "center";
    for (const popup of popups) {
      const half = context.measureText(popup.text).width / 2 + 6;
      const x = Math.max(half, Math.min(width - half, popup.x)), py = Math.max(16, popup.y - popup.age * 24);
      context.globalAlpha = Math.max(0, 1 - popup.age / 1.4);
      context.fillStyle = "#05070d";
      context.fillText(popup.text, x + 1, py + 1);
      context.fillStyle = popup.color;
      context.fillText(popup.text, x, py);
    }
    context.globalAlpha = 1;
    drawBanner(context, width, height);
    context.restore();
  };

  const BANNER_SECONDS = { "campaign.bannerReady": READY_SECONDS, "campaign.coreBannerHatch": 2.4, "campaign.coreBannerAwaken": 2, "campaign.coreBossName": 2.2, "campaign.coreBannerDone": 3, "campaign.bannerGameOver": RESPAWN_SECONDS + 1 };
  const BAD_BANNERS = ["campaign.bannerGameOver", "campaign.bannerOuch", "campaign.coreBannerSurge", "campaign.coreBannerFlip", "campaign.coreBannerBeam", "campaign.coreBannerAwaken", "campaign.coreBossName"];
  const MIDDLE_BANNERS = ["campaign.bannerReady", "campaign.bannerGo", "campaign.bannerOuch", "campaign.bannerGameOver"];
  const drawBanner = (context, width, height) => {
    const duration = BANNER_SECONDS[banner.key] || 1.5;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18), leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25)), bandHeight = banner.sub ? 62 : 44;
    // Avisos no meio da ação ficam na metade da tela em que o jogador não está.
    const midY = MIDDLE_BANNERS.includes(banner.key) ? height / 2 - 10 : player.y > height / 2 ? 78 : height - 94;
    context.globalAlpha = Math.min(enter, leave) * (MIDDLE_BANNERS.includes(banner.key) ? 1 : 0.9);
    context.fillStyle = "rgba(18,10,36,.92)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    for (const y of [midY - bandHeight / 2, midY + bandHeight / 2 - 4]) {
      context.fillStyle = "#0a6ca0";
      context.fillRect(0, y, width, 4);
      context.fillStyle = "#7cf6ff";
      for (let x = (Math.floor(banner.time * 40) % 20) - 20; x < width; x += 20) context.fillRect(x, y + 1, 10, 2);
    }
    context.textAlign = "center";
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#7cf0ff";
      context.fillText(t(banner.sub), width / 2, midY - 14);
    }
    context.font = "700 20px Silkscreen, monospace";
    const blink = Math.floor(banner.time * 6) % 2 === 0, scale = 0.6 + enter * 0.4;
    context.translate(width / 2, midY + (banner.sub ? 8 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#05070d";
    context.fillText(t(banner.key), 2, 2);
    context.fillStyle = BAD_BANNERS.includes(banner.key) ? (blink ? "#ff6b6b" : "#ffd0c8") : (blink ? "#fff6a8" : "#7cf0ff");
    context.fillText(t(banner.key), 0, 0);
  };

  return {
    tick, view, drawOverlay, foes, strikes, circuits, leeches, rods, beams, boss,
    get act() { return boss.active || phase === "awaken" || phase === "calm" ? 2 : actIndex; },
    get hatch() { return hatch; },
    get charge() { return charge; },
    set charge(value) { charge = value; },
    get surging() { return Boolean(surge); },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
    get suit() { return suit; },
    get remaining() { return foes.filter((foe) => foe.alive).length; },
  };
}
