// Missão principal 5, "Fábrica de Drones": a linha de montagem secreta de Krant, no armazém do sul.
// A ideia da fase é virar o exército contra o dono: a explosão DERRUBA um drone, e quem encosta nele
// caído o reprograma com o conversor da Nina. O aliado segue o jogador, segura um golpe por ele e
// abre os escudos que bomba nenhuma atravessa.
// Ato 1, a linha: três máquinas com escudo. Com uma bomba ao lado, um aliado voa até a máquina e a abre
//   por alguns segundos. A esteira do meio traz drones novos e leva embora o que estiver em cima dela.
// Ato 2, as prensas: os Blindados não caem com bomba, só ficam zonzos. A prensa dispara quando o jogador
//   (ou uma bomba) pisa nela: é preciso atraí-los para baixo dela. São quatro.
// Ato 3, o hangar: a Rainha voa e nada a alcança. Com aliados suficientes, eles a derrubam sozinhos;
//   no chão, ela leva bomba como qualquer drone.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, EMPTY, MOVE_SPEED, TICK_RATE, TICK_SECONDS, TILE_SIZE, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

/** "#" coluna, "M" máquina, "P" chapa de prensa (dá para pisar), "o" caixa. */
export const FACTORY_ACTS = Object.freeze([
  {
    id: "line", nameKey: "campaign.factoryActLine", spawn: { x: 1, y: 9 },
    layout: [
      "#############",
      "#....o.o....#",
      "#.MMM.#.MMM.#",
      "#o.........o#",
      "#.#.#.o.#.#.#",
      "#...........#",
      "#.#.#.o.#.#.#",
      "#o...o.o...o#",
      "#.#.#MMM#.#.#",
      "#...........#",
      "#############",
    ],
    foes: [["scout", 9, 7], ["scout", 3, 1]],
  },
  {
    id: "press", nameKey: "campaign.factoryActPress", spawn: { x: 1, y: 5 },
    layout: [
      "#############",
      "#...........#",
      "#.#PP.o.PP#.#",
      "#..PP...PP..#",
      "#o#...#...#o#",
      "#....PPP....#",
      "#o#...#...#o#",
      "#..PP...PP..#",
      "#.#PP.o.PP#.#",
      "#...........#",
      "#############",
    ],
    foes: [["tank", 10, 1], ["tank", 10, 9], ["scout", 11, 5]],
  },
  {
    id: "hangar", nameKey: "campaign.factoryActHangar", spawn: { x: 6, y: 9 },
    layout: [
      "#############",
      "#...........#",
      "#.#.......#.#",
      "#...#...#...#",
      "#...........#",
      "#.#.......#.#",
      "#...........#",
      "#...#...#...#",
      "#.#.......#.#",
      "#...........#",
      "#############",
    ],
    foes: [],
  },
]);
export const MACHINE_WIDTH = 3;
/** As três máquinas da linha (o canto esquerdo de cada uma). */
export const MACHINES = Object.freeze([{ id: "stamp", x: 2, y: 2 }, { id: "weld", x: 8, y: 2 }, { id: "paint", x: 5, y: 8 }].map(Object.freeze));
/** Chapas das prensas, em casas. */
export const PRESSES = Object.freeze([
  { x: 3, y: 2, w: 2, h: 2 }, { x: 8, y: 2, w: 2, h: 2 }, { x: 5, y: 5, w: 3, h: 1 }, { x: 3, y: 7, w: 2, h: 2 }, { x: 8, y: 7, w: 2, h: 2 },
].map(Object.freeze));
/** A esteira do ato 1: uma linha só, da esquerda para a direita. A saída fica na ponta. */
export const BELT = Object.freeze({ y: 5, from: 1, to: 11 });
export const GATE = Object.freeze({ x: 11, y: 5 });

export const MACHINE_HP = 2;
export const TANKS_TOTAL = 4;
export const MAX_ALLIES = 3;
export const BOSS_HP = 4;
/** Um degrau por golpe já levado. `need` é quantos aliados derrubam a Rainha. */
export const BOSS_LEVELS = Object.freeze([
  { need: 1, rest: 2.2, attacks: ["rain"], volleys: 2, waves: 1, beam: 2.4 },
  { need: 2, rest: 2, attacks: ["squad", "rain"], volleys: 2, waves: 1, beam: 2.4 },
  { need: 2, rest: 1.8, attacks: ["beam", "squad"], volleys: 3, waves: 2, beam: 2.8 },
  { need: 3, rest: 1.6, attacks: ["rain", "beam", "squad"], volleys: 3, waves: 2, beam: 3.2 },
]);

const DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const ENTRY_SHIELD_SECONDS = 2.5;
export const RIDE_SECONDS = 5;
export const ARRIVE_SECONDS = 1.2;
export const AWAKEN_SECONDS = 5.4;
export const LIFT_AT = 1.1; // no escuro, o piso sobe até o hangar
export const QUEEN_AT = 2.4; // a Rainha começa a descer
export const FREED_SECONDS = 8;
const HINT_SECONDS = 11;
const COMBO_SECONDS = 5;
const HIT_COOLDOWN = 0.55; // maior que a duração da explosão: uma bomba só conta uma vez
const CONTACT_DISTANCE = 22;
const CATCH_DISTANCE = 27;
export const BELT_SPEED = 64;
const BELT_BOMB_SECONDS = TILE_SIZE / BELT_SPEED;
const SHELL_EVERY = 8;
const SMALL_LIMIT = [4, 2, 4];
const DROP_SECONDS = 1.3;
export const DOWN_SECONDS = 6.5; // quanto tempo um drone fica caído, esperando ser reprogramado
export const WAKE_SECONDS = 1; // recém-ligado, o drone ainda pisca e não machuca
const CHASE_CHANCE = 0.26;
const SCOUT_SPEED = 50;
const GUNNER_SPEED = 42;
const TANK_SPEED = 52;
export const TANK_STUN_SECONDS = 3.2;
const NEXT_TANK_SECONDS = 2.4;
export const AIM_SECONDS = 1;
const AIM_REST = 3.4;
const AIM_REACH = 7;
export const STRIKE_WARN_SECONDS = 1.05;
export const STRIKE_HIT_SECONDS = 0.32;
export const HACK_SECONDS = 0.55;
export const OPEN_SECONDS = 8.5;
const ALLY_SHIELD_SECONDS = 2.2;
export const PRESS_WARN_SECONDS = 1.2;
export const PRESS_SLAM_SECONDS = 0.3;
export const PRESS_COOL_SECONDS = 3;
const RAIN_GAP = 0.85;
const RAIN_TILES = 7;
const LANE_WARN_SECONDS = 1.35;
const LANE_SPEED = 330;
const LANE_GAP = 1.7;
const BEAM_WARN_SECONDS = 1.1;
const BEAM_SPEED = 72;
export const BEAM_RADIUS = 24;
const SPAWN_SECONDS = 1.2;
export const SWARM_SECONDS = 1.3;
export const QUEEN_DOWN_SECONDS = 5.4;
const HURT_SECONDS = 1.7;
const POINTS = { scout: 150, gunner: 250, tank: 800, ally: 200, machine: 500, wreck: 1200, boss: 1500 };

export function createFactoryGrid(index = 0) {
  const { layout } = FACTORY_ACTS[index];
  if (layout.length !== BOARD_HEIGHT || layout.some((row) => row.length !== BOARD_WIDTH)) throw new Error("Factory layout does not match the board size");
  return layout.join("").replaceAll("M", WALL).replaceAll("P", EMPTY);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const tileOf = ({ x, y }) => ({ x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) });
const same = (a, b) => a.x === b.x && a.y === b.y;
const steps = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const onBelt = ({ x, y }) => y === BELT.y && x >= BELT.from && x <= BELT.to;
/** A casa encosta (de lado, em cima ou embaixo) na máquina? */
export const besideMachine = (machine, { x, y }) => (y === machine.y && (x === machine.x - 1 || x === machine.x + MACHINE_WIDTH))
  || (Math.abs(y - machine.y) === 1 && x >= machine.x && x < machine.x + MACHINE_WIDTH);
export const inPress = (press, { x, y }) => x >= press.x && x < press.x + press.w && y >= press.y && y < press.y + press.h;

export function createFactoryStage(state, {
  random = Math.random, lives: startLives = START_LIVES, startAct = 0,
  onExplosion = () => {}, onDeath = () => {}, onDown = () => {}, onAlly = () => {}, onHack = () => {}, onOpen = () => {}, onBlock = () => {},
  onDamage = () => {}, onWreck = () => {}, onGate = () => {}, onRide = () => {}, onLand = () => {}, onAim = () => {}, onStrike = () => {}, onKill = () => {},
  onPress = () => {}, onSlam = () => {}, onStun = () => {}, onRoar = () => {}, onRain = () => {}, onSquad = () => {}, onBeam = () => {}, onSwarm = () => {},
  onHit = () => {}, onSave = () => {}, onFreed = () => {}, onLifeLost = () => {},
} = {}) {
  state.manualFinish = true;
  const player = state.players[0];
  player.moveSpeed ||= MOVE_SPEED;
  const baseSpeed = player.moveSpeed;
  const maxLives = Math.max(1, startLives);

  const foes = []; // scout e gunner (pequenos) e tank (Blindado)
  const allies = []; // follow → hack/swarm → (volta a follow) ou pop
  const strikes = []; // { tiles, age, warn, hit, kind, owner }
  const lanes = []; // esquadrilha: { axis, index, dir, age, at }
  const popups = [];
  const machines = MACHINES.map((spec) => ({ ...spec, hp: MACHINE_HP, open: 0, ally: null, cool: 0, hurt: 9, time: 0 }));
  const presses = PRESSES.map((spec) => ({ ...spec, state: "idle", time: 0 }));
  const boss = { hp: BOSS_HP, active: false, x: center(6), y: center(3), goal: null, state: "hover", time: 0, cool: 0, next: 0, attacked: 0, fired: 0, spot: null };

  let actIndex = Math.min(startAct, 1);
  let phase = "ready"; // ready → playing → (dead) → ride → arrive → playing → awaken → playing → freed
  let phaseTime = 0;
  let actTime = 0;
  let gate = false;
  let shellTimer = 3;
  let tanksLeft = TANKS_TOTAL;
  let tankTimer = 0;
  let clock = 0;
  let lives = maxLives;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let cheer = 0;
  let drifting = false;
  let nextId = 1;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.factoryBannerStage" };

  const act = () => FACTORY_ACTS[actIndex];
  const level = () => BOSS_LEVELS[Math.min(BOSS_HP - boss.hp, BOSS_LEVELS.length - 1)];
  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const bombOn = (x, y) => state.bombs.find((bomb) => bomb.x === x && bomb.y === y);
  const canEnter = (x, y) => tileAt(state.grid, x, y) === EMPTY && !bombOn(x, y);
  const setState = (thing, next) => { thing.state = next; thing.time = 0; };
  const blastOn = ({ x, y }) => state.blasts.some((blast) => blast.x === x && blast.y === y);
  const near = (thing, limit) => Math.hypot(thing.x - player.x, thing.y - player.y) < limit;
  const shielded = () => player.invincibleUntilTick > state.tick;
  const shieldPlayer = (seconds) => { player.invincibleUntilTick = Math.max(player.invincibleUntilTick || 0, state.tick + Math.round(seconds * TICK_RATE)); };
  const followers = () => allies.filter((ally) => ally.state === "follow");
  const small = () => foes.filter((foe) => foe.alive && foe.type !== "tank");
  const openTiles = () => {
    const tiles = [];
    for (let y = 1; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) if (tileAt(state.grid, x, y) === EMPTY) tiles.push({ x, y });
    return tiles;
  };
  const shuffled = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
    return copy;
  };
  const placePlayer = () => {
    const { x, y } = act().spawn;
    Object.assign(player, { x: center(x), y: center(y), alive: true, moveTarget: null, queuedDirection: null, facing: "down", moveSpeed: baseSpeed });
    drifting = false;
  };
  const addPoints = (points, x, y) => {
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = COMBO_SECONDS;
    score += points * combo;
    addPopup(x, y, combo > 1 ? `${points * combo} ×${combo}` : String(points));
  };
  const addStrike = (tiles, { delay = 0, warn = STRIKE_WARN_SECONDS, kind = "rain", owner = null } = {}) => { if (tiles.length) strikes.push({ tiles, age: -delay, warn, hit: false, kind, owner }); };

  // ---------------------------------------------------------------- aliados

  const addAlly = (x, y, type = "scout") => {
    if (followers().length >= MAX_ALLIES) return null;
    const ally = { id: nextId++, type, x, y, state: "follow", time: 0, machine: null, from: null };
    allies.push(ally);
    return ally;
  };
  /** Todo começo (e recomeço) de ato vem com pelo menos um aliado. */
  const ensureAlly = () => { if (!followers().length) addAlly(player.x, player.y - 30); };
  const burnOut = (ally) => { ally.machine = null; setState(ally, "pop"); };

  const updateAllies = () => {
    const line = followers();
    for (const ally of allies) {
      ally.time += TICK_SECONDS;
      if (ally.state === "follow") {
        // Voam em roda por cima da cabeça do jogador.
        const angle = clock * 1.7 + (line.indexOf(ally) / Math.max(1, line.length)) * Math.PI * 2, pull = Math.min(1, TICK_SECONDS * 7);
        ally.x += (player.x + Math.cos(angle) * 27 - ally.x) * pull;
        ally.y += (player.y - 24 + Math.sin(angle) * 10 - ally.y) * pull;
      } else if (ally.state === "hack") {
        const goal = { x: center(ally.machine.x + 1), y: center(ally.machine.y) - 22 }, p = Math.min(1, ally.time / HACK_SECONDS);
        ally.x = ally.from.x + (goal.x - ally.from.x) * p;
        ally.y = ally.from.y + (goal.y - ally.from.y) * p - Math.sin(p * Math.PI) * 26;
        if (p >= 1 && !ally.machine.open) {
          ally.machine.open = OPEN_SECONDS;
          addPopup(goal.x, goal.y - 24, t("campaign.factoryOpen"), "#7cf0ff");
          onOpen();
          setState(ally, "plug");
        }
      } else if (ally.state === "swarm") {
        const p = Math.min(1, ally.time / SWARM_SECONDS), spin = p * 9 + ally.id * 2.1, reach = 58 * (1 - p);
        ally.x = ally.from.x + (boss.x + Math.cos(spin) * reach - ally.from.x) * Math.min(1, p * 1.8);
        ally.y = ally.from.y + (boss.y - 46 + Math.sin(spin) * reach * 0.6 - ally.from.y) * Math.min(1, p * 1.8);
      }
    }
    for (let i = allies.length - 1; i >= 0; i -= 1) if (allies[i].state === "pop" && allies[i].time > 0.8) allies.splice(i, 1);
  };

  // ---------------------------------------------------------------- inimigos

  const addFoe = (type, x, y, how = "walk") => {
    const foe = { id: nextId++, type, x: center(x), y: center(y), dir: { x: 0, y: 1 }, target: null, alive: true, state: how, time: 0, cool: 0, rest: 1.5 + random() * 2, calm: 0, crushed: false };
    foes.push(foe);
    return foe;
  };
  const dropFoe = (type, away = 5) => {
    const from = tileOf(player), spots = openTiles().filter((spot) => steps(spot, from) >= away && !bombOn(spot.x, spot.y) && !(actIndex === 0 && onBelt(spot)) && !(actIndex === 1 && presses.some((press) => inPress(press, spot))));
    if (spots.length) { const spot = spots[Math.floor(random() * spots.length)]; addFoe(type, spot.x, spot.y, "drop"); }
  };
  const destroy = (foe, { points = true, crushed = false } = {}) => {
    Object.assign(foe, { alive: false, time: 0, target: null, crushed });
    for (let i = strikes.length - 1; i >= 0; i -= 1) if (strikes[i].owner === foe.id && !strikes[i].hit) strikes.splice(i, 1);
    if (points) addPoints(POINTS[foe.type], foe.x, foe.y - 30);
  };
  const silenceFoes = () => { for (const foe of foes) if (foe.alive) destroy(foe, { points: false }); };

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
    const dx = thing.target.x - thing.x, dy = thing.target.y - thing.y, distance = Math.abs(dx) + Math.abs(dy), move = Math.min(distance, speed * TICK_SECONDS);
    // Primeiro acerta um eixo, depois o outro: nunca corta a quina de uma coluna.
    const across = Math.min(Math.abs(dx), move);
    thing.x += Math.sign(dx) * across;
    thing.y += Math.sign(dy) * Math.min(Math.abs(dy), move - across);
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
  /** Casas da linha de tiro, da frente do drone até a primeira parede. */
  const fireLine = (at, dir) => {
    const tiles = [];
    for (let i = 1; i <= AIM_REACH && tileAt(state.grid, at.x + dir.x * i, at.y + dir.y * i) === EMPTY; i += 1) tiles.push({ x: at.x + dir.x * i, y: at.y + dir.y * i });
    return tiles;
  };

  const wake = (foe) => { foe.calm = WAKE_SECONDS; setState(foe, "walk"); };
  const updateSmall = (foe) => {
    if (foe.state === "belt" || (foe.state === "down" && actIndex === 0 && onBelt(tileOf(foe)))) {
      // Na linha: a esteira leva o drone até a ponta, onde ele liga.
      foe.x = Math.min(center(BELT.to), foe.x + BELT_SPEED * TICK_SECONDS);
      if (foe.state === "belt") { if (foe.x >= center(BELT.to)) wake(foe); return; }
    }
    if (foe.state === "down") {
      if (player.alive && foe.time > 0.4 && near(foe, CATCH_DISTANCE)) { convert(foe); return; }
      if (foe.time >= DOWN_SECONDS) { wake(foe); foe.target = { x: center(tileOf(foe).x), y: center(tileOf(foe).y) }; }
      return;
    }
    if (foe.state === "aim") { if (foe.time >= AIM_SECONDS + STRIKE_HIT_SECONDS) { foe.rest = AIM_REST; setState(foe, "walk"); } return; }
    foe.rest = Math.max(0, foe.rest - TICK_SECONDS);
    if (!walk(foe, foe.type === "gunner" ? GUNNER_SPEED : SCOUT_SPEED)) return;
    if (foe.type === "gunner" && !foe.rest && player.alive) {
      const at = tileOf(foe), here = tileOf(player);
      const dir = DIRS.find((entry) => fireLine(at, entry).some((tile) => same(tile, here)));
      if (dir) {
        foe.dir = { ...dir };
        setState(foe, "aim");
        addStrike(fireLine(at, dir), { warn: AIM_SECONDS, kind: "shot", owner: foe.id });
        onAim();
        return;
      }
    }
    const chase = player.alive && !shielded() && random() < CHASE_CHANCE ? pathStep(foe, tileOf(player)) : null;
    if (chase) go(foe, chase); else wander(foe);
  };
  /** O jogador encostou num drone caído: ele troca de lado (ou vira pontos, se a esquadrilha estiver cheia). */
  const convert = (foe) => {
    const ally = addAlly(foe.x, foe.y - 10, foe.type);
    foes.splice(foes.indexOf(foe), 1);
    score += POINTS.ally;
    cheer = 0.7;
    addPopup(foe.x, foe.y - 34, ally ? t("campaign.factoryAlly") : String(POINTS.ally), "#7cf0ff");
    onAlly();
  };
  const updateTank = (foe) => {
    if (foe.state === "stun") { if (foe.time >= TANK_STUN_SECONDS) setState(foe, "walk"); return; }
    if (!walk(foe, TANK_SPEED)) return;
    const chase = player.alive ? pathStep(foe, tileOf(player)) : null;
    if (chase) go(foe, chase); else wander(foe);
  };

  const updateFoes = () => {
    for (const foe of [...foes]) {
      foe.time += TICK_SECONDS;
      foe.cool = Math.max(0, foe.cool - TICK_SECONDS);
      foe.calm = Math.max(0, foe.calm - TICK_SECONDS);
      if (!foe.alive) continue;
      if (foe.state === "drop") { if (foe.time >= DROP_SECONDS) { wake(foe); onLand(); } continue; }
      if (!foe.cool && foe.state !== "down" && blastOn(tileOf(foe))) {
        foe.cool = HIT_COOLDOWN;
        for (let i = strikes.length - 1; i >= 0; i -= 1) if (strikes[i].owner === foe.id && !strikes[i].hit) strikes.splice(i, 1);
        if (foe.type === "tank") {
          addPopup(foe.x, foe.y - 44, t("campaign.factoryDizzy"), "#ffe073");
          setState(foe, "stun");
          onStun();
        } else {
          foe.target = null;
          setState(foe, "down");
          addPoints(POINTS[foe.type], foe.x, foe.y - 30);
          onDown();
        }
        continue;
      }
      if (foe.type === "tank") updateTank(foe); else updateSmall(foe);
    }
    for (let i = foes.length - 1; i >= 0; i -= 1) if (!foes[i].alive && foes[i].time > 0.9) foes.splice(i, 1);
  };

  // ---------------------------------------------------------------- ato 1: a linha de montagem

  /** A esteira empurra o jogador parado e muda o passo de quem anda nela. */
  const steer = (input) => {
    player.moveSpeed = baseSpeed;
    const at = tileOf(player), moving = actIndex === 0 && onBelt(at) && at.x < BELT.to, wants = Boolean(input.dx || input.dy);
    if (wants) drifting = false;
    if (!moving) {
      // Ao chegar na ponta, termina a casa no ritmo da esteira.
      if (drifting && player.moveTarget) player.moveSpeed = BELT_SPEED; else drifting = false;
      return input;
    }
    if (!wants) {
      const starting = !player.moveTarget;
      if (starting) drifting = canEnter(at.x + 1, at.y);
      if (!drifting) return input;
      player.moveSpeed = BELT_SPEED;
      return starting ? { ...input, dx: 1, dy: 0 } : input;
    }
    const heading = player.moveTarget ? Math.sign(player.moveTarget.x - player.x) : Math.sign(input.dx || 0);
    if (heading > 0) player.moveSpeed = baseSpeed + BELT_SPEED * 0.7; else if (heading < 0) player.moveSpeed = baseSpeed * 0.64;
    return input;
  };
  const updateBelt = () => {
    for (const bomb of state.bombs) {
      if (bomb.slideDirection) bomb.slideDuration = undefined; // chutada, ela volta ao ritmo normal
      if (!onBelt(bomb) || bomb.x >= BELT.to || bomb.slideDirection || bomb.airborneTtl > 0) { bomb.beltTime = BELT_BOMB_SECONDS * 0.7; continue; }
      bomb.beltTime = (bomb.beltTime ?? BELT_BOMB_SECONDS * 0.7) + TICK_SECONDS;
      if (bomb.beltTime < BELT_BOMB_SECONDS || !canEnter(bomb.x + 1, bomb.y)) continue;
      bomb.beltTime = 0;
      Object.assign(bomb, { slideFromX: bomb.x, slideFromY: bomb.y, x: bomb.x + 1, slideVisualTtl: BELT_BOMB_SECONDS, slideDuration: BELT_BOMB_SECONDS });
      bomb.passThroughIds = same(tileOf(player), bomb) ? [player.id] : [];
    }
    if (gate) return;
    shellTimer -= TICK_SECONDS;
    if (shellTimer > 0) return;
    shellTimer = SHELL_EVERY;
    if (small().length >= SMALL_LIMIT[0]) return;
    // Depois da primeira máquina quebrada, a linha passa a mandar também Atiradores.
    const wrecked = machines.filter((machine) => machine.hp <= 0).length;
    addFoe(wrecked && random() < 0.5 ? "gunner" : "scout", BELT.from, BELT.y, "belt");
  };

  const updateMachines = () => {
    for (const machine of machines) {
      machine.time += TICK_SECONDS;
      machine.hurt += TICK_SECONDS;
      machine.cool = Math.max(0, machine.cool - TICK_SECONDS);
      if (machine.hp <= 0) continue;
      if (machine.open) {
        machine.open = Math.max(0, machine.open - TICK_SECONDS);
        if (!machine.open) { burnOut(machine.ally); machine.ally = null; addPopup(center(machine.x + 1), center(machine.y) - 40, t("campaign.factoryShut"), "#ffb0a0"); onBlock(); }
      } else if (!machine.ally) {
        // Bomba ao lado do escudo: o aliado mais perto vai abrir o caminho.
        const bomb = state.bombs.find((entry) => besideMachine(machine, entry));
        const [ally] = bomb ? followers().sort((a, b) => Math.hypot(a.x - center(machine.x + 1), a.y - center(machine.y)) - Math.hypot(b.x - center(machine.x + 1), b.y - center(machine.y))) : [];
        if (ally) { Object.assign(ally, { machine, from: { x: ally.x, y: ally.y } }); setState(ally, "hack"); machine.ally = ally; onHack(); }
        else if (bomb && !bomb.warned) { bomb.warned = true; addPopup(center(machine.x + 1), center(machine.y) - 40, t("campaign.factoryNeedAlly"), "#ffb0a0"); }
      }
      if (machine.cool || !state.blasts.some((blast) => besideMachine(machine, blast))) continue;
      machine.cool = HIT_COOLDOWN;
      if (!machine.open) { onBlock(); continue; }
      machine.hp -= 1;
      machine.hurt = 0;
      if (machine.hp > 0) { score += POINTS.machine; addPopup(center(machine.x + 1), center(machine.y) - 40, t("campaign.factoryOneMore"), "#ffe14d"); onDamage(); continue; }
      wreck(machine);
    }
  };
  const wreck = (machine) => {
    machine.time = 0;
    machine.open = 0;
    // Trabalho feito, o aliado volta para o jogador.
    if (machine.ally) { machine.ally.machine = null; setState(machine.ally, followers().length < MAX_ALLIES ? "follow" : "pop"); machine.ally = null; }
    cheer = 2;
    addPoints(POINTS.wreck, center(machine.x + 1), center(machine.y) - 24);
    onWreck();
    const left = machines.filter((entry) => entry.hp > 0).length;
    if (left) { showBanner("campaign.factoryBannerWreck", left === 1 ? "campaign.factoryBannerWreckLast" : "campaign.factoryBannerWreckSub"); return; }
    gate = true;
    strikes.length = 0;
    silenceFoes();
    onGate();
    showBanner("campaign.factoryBannerGate", "campaign.factoryBannerGateSub");
  };

  // ---------------------------------------------------------------- ato 2: as prensas e os Blindados

  const updatePresses = () => {
    for (const press of presses) {
      press.time += TICK_SECONDS;
      if (press.state === "idle") {
        if (!(player.alive && inPress(press, tileOf(player))) && !state.bombs.some((bomb) => inPress(press, bomb))) continue;
        setState(press, "warn");
        onPress();
      } else if (press.state === "warn" && press.time >= PRESS_WARN_SECONDS) {
        setState(press, "slam");
        onSlam();
        for (const bomb of state.bombs) if (inPress(press, bomb)) bomb.fuse = 0;
        for (const foe of foes) if (foe.alive && foe.state !== "drop" && inPress(press, tileOf(foe))) crush(foe);
      } else if (press.state === "slam" && press.time >= PRESS_SLAM_SECONDS) setState(press, "cool");
      else if (press.state === "cool" && press.time >= PRESS_COOL_SECONDS) setState(press, "idle");
    }
  };
  const crush = (foe) => {
    destroy(foe, { crushed: true });
    onKill();
    if (foe.type !== "tank") return;
    tanksLeft -= 1;
    cheer = 1.4;
    tankTimer = NEXT_TANK_SECONDS;
    if (tanksLeft) showBanner("campaign.factoryBannerCrush", "campaign.factoryBannerCrushSub");
  };
  const updateSpawns = () => {
    if (actIndex !== 1) return;
    if (!tanksLeft) { awaken(); return; }
    const tanks = foes.filter((foe) => foe.alive && foe.type === "tank").length;
    tankTimer = Math.max(0, tankTimer - TICK_SECONDS);
    if (!tankTimer && tanks < Math.min(2, tanksLeft)) { dropFoe("tank", 6); tankTimer = NEXT_TANK_SECONDS; }
    shellTimer -= TICK_SECONDS;
    if (shellTimer > 0) return;
    shellTimer = SHELL_EVERY * 1.3;
    if (small().length < SMALL_LIMIT[1]) dropFoe(random() < 0.5 ? "gunner" : "scout");
  };

  // ---------------------------------------------------------------- ato 3: a Rainha

  const awaken = () => {
    phase = "awaken";
    phaseTime = 0;
    strikes.length = 0;
    state.bombs = [];
    state.blasts = [];
    silenceFoes();
    onRoar();
    showBanner("campaign.factoryBannerLift", "campaign.factoryBannerLiftSub");
  };

  /** Quantos drones faltam no hangar para o jogador conseguir juntar os aliados de que precisa. */
  const missing = () => Math.max(0, Math.min(3, level().need + 1 - small().length - followers().length));
  const roam = () => { boss.goal = { x: center(3 + Math.floor(random() * 7)), y: center(2 + Math.floor(random() * 5)) }; };
  const glide = (goal, speed) => {
    const dx = goal.x - boss.x, dy = goal.y - boss.y, distance = Math.hypot(dx, dy), move = Math.min(distance, speed * TICK_SECONDS);
    if (distance > 0.01) { boss.x += (dx / distance) * move; boss.y += (dy / distance) * move; }
    return distance - move < 1;
  };
  const addLanes = (axis, delay = 0) => {
    // Passam na linha do jogador e em mais algumas, mas nunca nas vizinhas dele: sempre há para onde ir.
    const here = tileOf(player)[axis === "row" ? "y" : "x"], last = axis === "row" ? BOARD_HEIGHT - 2 : BOARD_WIDTH - 2;
    const others = shuffled(Array.from({ length: last }, (_, i) => i + 1).filter((index) => Math.abs(index - here) > 1)).slice(0, axis === "row" ? 3 : 4);
    const dir = random() < 0.5 ? 1 : -1;
    for (const index of [here, ...others]) lanes.push({ axis, index, dir, age: -delay, warn: LANE_WARN_SECONDS, at: 0, flying: false });
  };
  const updateLanes = () => {
    for (let i = lanes.length - 1; i >= 0; i -= 1) {
      const lane = lanes[i], span = (lane.axis === "row" ? BOARD_WIDTH : BOARD_HEIGHT) * TILE_SIZE;
      lane.age += TICK_SECONDS;
      if (lane.age < lane.warn) continue;
      if (!lane.flying) { lane.flying = true; if (i === 0 || !lanes.slice(0, i).some((other) => other.flying)) onStrike(); }
      const run = (lane.age - lane.warn) * LANE_SPEED - 40;
      lane.at = lane.dir > 0 ? run : span - run;
      if (run > span + 40) lanes.splice(i, 1);
    }
  };
  const laneHits = () => lanes.some((lane) => {
    if (!lane.flying) return false;
    const [along, across] = lane.axis === "row" ? [player.x, player.y] : [player.y, player.x];
    return Math.abs(across - center(lane.index)) < 17 && Math.abs(along - lane.at) < 21;
  });

  const startAttack = () => {
    const { attacks } = level(), kind = attacks[boss.next % attacks.length];
    // Depois de todos os ataques, ela abre a barriga e solta mais drones.
    if (boss.next > 0 && boss.next % attacks.length === 0 && boss.state !== "spawn" && missing() && !boss.fed) { boss.fed = true; setState(boss, "spawn"); return; }
    boss.fed = false;
    boss.next += 1;
    boss.fired = 0;
    setState(boss, kind);
    if (kind === "beam") onBeam(); else if (kind === "squad") onSquad(); else onRain();
  };
  const rest = () => { boss.attacked += 1; roam(); setState(boss, "hover"); };
  /** A casa livre mais perto de onde ela está, para cair em cima do piso. */
  const landing = () => openTiles().sort((a, b) => Math.hypot(center(a.x) - boss.x, center(a.y) - boss.y) - Math.hypot(center(b.x) - boss.x, center(b.y) - boss.y))[0];

  const updateBoss = () => {
    boss.time += TICK_SECONDS;
    boss.cool = Math.max(0, boss.cool - TICK_SECONDS);
    const { need, rest: pause, volleys, waves, beam } = level();
    if (boss.state === "hover") {
      if (!boss.goal || glide(boss.goal, 70)) roam();
      if (boss.attacked && boss.time > 0.5 && followers().length >= need && player.alive) {
        followers().slice(0, need).forEach((ally) => { ally.from = { x: ally.x, y: ally.y }; setState(ally, "swarm"); });
        boss.spot = landing();
        setState(boss, "swarm");
        showBanner("campaign.factoryBannerSwarm", "campaign.factoryBannerSwarmSub");
        onSwarm();
      } else if (boss.time >= pause) startAttack();
    } else if (boss.state === "rain") {
      if (boss.fired < volleys && boss.time >= boss.fired * RAIN_GAP) {
        boss.fired += 1;
        const here = tileOf(player), pool = shuffled(openTiles().filter((spot) => !same(spot, here)));
        addStrike([here, ...pool.slice(0, RAIN_TILES)]);
      }
      if (boss.time >= volleys * RAIN_GAP + STRIKE_WARN_SECONDS) rest();
    } else if (boss.state === "squad") {
      if (!boss.fired) { boss.fired = 1; addLanes("row"); if (waves > 1) boss.fired = 2; }
      if (boss.fired === 2 && boss.time >= LANE_GAP) { boss.fired = 3; addLanes("col"); }
      if (boss.time >= LANE_WARN_SECONDS + 1.7 + (waves - 1) * LANE_GAP) rest();
    } else if (boss.state === "beam") {
      if (boss.time >= BEAM_WARN_SECONDS && player.alive) glide(player, BEAM_SPEED);
      if (boss.time >= BEAM_WARN_SECONDS + beam) rest();
    } else if (boss.state === "spawn") {
      if (boss.time >= SPAWN_SECONDS * 0.5 && boss.time - TICK_SECONDS < SPAWN_SECONDS * 0.5) for (let i = missing(); i > 0; i -= 1) dropFoe(random() < 0.4 ? "gunner" : "scout", 4);
      if (boss.time >= SPAWN_SECONDS) { roam(); setState(boss, "hover"); }
    } else if (boss.state === "swarm") {
      if (boss.time < SWARM_SECONDS) return;
      Object.assign(boss, { x: center(boss.spot.x), y: center(boss.spot.y), cool: 0 });
      // O primeiro aliado sobrevive ao ataque e volta para o jogador; os outros se gastam.
      allies.filter((ally) => ally.state === "swarm").forEach((ally, i) => { if (i) burnOut(ally); else setState(ally, "follow"); });
      setState(boss, "down");
      addPopup(boss.x, boss.y - 64, t("campaign.factoryQueenDown"), "#7cf0ff");
      onLand();
    } else if (boss.state === "down") {
      const at = boss.spot;
      if (!boss.cool && state.blasts.some((blast) => Math.abs(blast.x - at.x) <= 1 && Math.abs(blast.y - at.y) <= 1)) {
        boss.cool = HIT_COOLDOWN;
        boss.hp -= 1;
        score += POINTS.boss;
        cheer = 2;
        addPopup(boss.x, boss.y - 60, String(POINTS.boss), "#ffe14d");
        Object.assign(boss, { next: 0, attacked: 0, fed: false });
        setState(boss, "hurt");
        onHit();
        if (boss.hp <= 0) freeAll();
      } else if (boss.time >= QUEEN_DOWN_SECONDS) { Object.assign(boss, { attacked: 0 }); roam(); setState(boss, "hover"); }
    } else if (boss.time >= HURT_SECONDS) {
      // Ela sobe de novo e logo repõe a guarda.
      roam();
      setState(boss, missing() ? "spawn" : "hover");
    }
  };

  /** Sem a Rainha, o exército inteiro acorda azul. */
  const freeAll = () => {
    phase = "freed";
    phaseTime = 0;
    strikes.length = 0;
    lanes.length = 0;
    state.bombs = [];
    state.blasts = [];
    for (const foe of foes) if (foe.alive && foe.state !== "drop") allies.push({ id: foe.id, type: foe.type, x: foe.x, y: foe.y - 10, state: "follow", time: 0, machine: null, from: null });
    foes.length = 0;
    onRoar();
    showBanner("campaign.factoryBannerDone", "campaign.factoryBannerDoneSub");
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
  const harmless = ["drop", "down", "stun", "belt"];
  const playerHit = () => {
    if (!player.alive || shielded()) return false;
    const at = tileOf(player);
    if (foes.some((foe) => foe.alive && !foe.calm && !harmless.includes(foe.state) && near(foe, CONTACT_DISTANCE))) return true;
    if (strikes.some((strike) => strike.hit && strike.tiles.some((tile) => same(tile, at)))) return true;
    if (actIndex === 1 && presses.some((press) => press.state === "slam" && inPress(press, at))) return true;
    if (!boss.active) return false;
    return laneHits() || (boss.state === "beam" && boss.time >= BEAM_WARN_SECONDS && near(boss, BEAM_RADIUS));
  };
  /** Um aliado se joga na frente e segura o golpe (até o da própria bomba). */
  const saveByAlly = () => {
    const ally = followers().pop();
    if (!ally) return false;
    burnOut(ally);
    player.alive = true;
    shieldPlayer(ALLY_SHIELD_SECONDS);
    addPopup(player.x, player.y - 40, t("campaign.factorySavedYou"), "#ffb0a0");
    onSave();
    return true;
  };

  // ---------------------------------------------------------------- andamento

  const loadAct = (index) => {
    actIndex = index;
    state.grid = createFactoryGrid(index);
    state.bombs = [];
    state.blasts = [];
    foes.length = 0;
    strikes.length = 0;
    lanes.length = 0;
    act().foes.forEach(([type, x, y]) => addFoe(type, x, y));
    shellTimer = index ? SHELL_EVERY : 3;
    actTime = 0;
    placePlayer();
    for (const ally of [...allies]) if (ally.state === "follow") Object.assign(ally, { x: player.x, y: player.y - 30 }); else allies.splice(allies.indexOf(ally), 1);
    ensureAlly();
  };
  loadAct(actIndex);

  const respawn = () => {
    placePlayer();
    strikes.length = 0;
    lanes.length = 0;
    ensureAlly();
    for (let i = foes.length - 1; i >= 0; i -= 1) {
      if (steps(tileOf(foes[i]), act().spawn) >= 4) continue;
      // O Blindado não some: ele volta a cair longe dali.
      foes.splice(i, 1);
    }
    for (const press of presses) if (press.state === "warn") setState(press, "idle");
    if (boss.active && boss.state !== "down") { Object.assign(boss, { x: center(6), y: center(3) }); roam(); setState(boss, "hover"); }
    shieldPlayer(RESPAWN_SHIELD_SECONDS);
  };

  const advanceTimers = () => {
    clock += TICK_SECONDS;
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    comboTime = Math.max(0, comboTime - TICK_SECONDS);
    cheer = Math.max(0, cheer - TICK_SECONDS);
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.4) popups.shift();
  };
  const passed = (seconds) => phaseTime >= seconds && phaseTime - TICK_SECONDS < seconds;
  const play = () => { phase = "playing"; phaseTime = 0; };

  /** Avança um tick da fase. Devolve "win" ou "defeat" quando ela acaba. */
  const tick = (input) => {
    advanceTimers();
    if (phase === "ready") {
      updateAllies();
      if (phaseTime < READY_SECONDS) return null;
      if (startAct >= 2) { tanksLeft = 0; awaken(); return null; }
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
    if (phase === "ride") {
      if (phaseTime < RIDE_SECONDS) return null;
      loadAct(1);
      phase = "arrive";
      phaseTime = 0;
      showBanner("campaign.factoryActPress", "campaign.factoryBannerPressSub");
      return null;
    }
    if (phase === "arrive") {
      updateAllies();
      if (phaseTime < ARRIVE_SECONDS) return null;
      play();
      shieldPlayer(ENTRY_SHIELD_SECONDS);
      return null;
    }
    if (phase === "awaken") {
      if (passed(LIFT_AT)) { loadAct(2); onRide(); }
      updateAllies();
      if (passed(QUEEN_AT + 0.6)) { onRoar(); showBanner("campaign.factoryBossName", "campaign.factoryBossSub"); }
      if (phaseTime < AWAKEN_SECONDS) return null;
      Object.assign(boss, { active: true, x: center(6), y: center(3) });
      roam();
      setState(boss, "hover");
      actTime = 0;
      play();
      shieldPlayer(ENTRY_SHIELD_SECONDS);
      return null;
    }
    if (phase === "freed") {
      shieldPlayer(1);
      cheer = 1;
      boss.time += TICK_SECONDS;
      updateAllies();
      if (passed(1.7)) onLand();
      if (passed(2.8)) onFreed();
      step(state, { [player.id]: { ...input, drop: false, detonate: false, special: false } });
      return phaseTime >= FREED_SECONDS ? "win" : null;
    }

    actTime += TICK_SECONDS;
    const before = [...state.bombs];
    step(state, { [player.id]: steer(input) });
    if (before.some((bomb) => !state.bombs.includes(bomb))) onExplosion();
    updateAllies();
    updateStrikes();
    if (actIndex === 0) { updateBelt(); updateMachines(); }
    if (actIndex === 1) updatePresses();
    updateFoes();
    updateSpawns();
    if (boss.active) { updateLanes(); updateBoss(); }
    if (phase !== "playing") { player.alive = true; return null; }
    if (playerHit()) player.alive = false;
    if (!player.alive && !saveByAlly()) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      if (lives > 0) onLifeLost(lives);
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
      return null;
    }
    // Com a linha parada, a ponta da esteira leva para a sala das prensas.
    if (gate && actIndex === 0 && same(tileOf(player), GATE)) {
      phase = "ride";
      phaseTime = 0;
      player.moveSpeed = baseSpeed;
      state.bombs = [];
      state.blasts = [];
      onRide();
    }
    return null;
  };

  const queenVisible = () => boss.active || phase === "freed" || (phase === "awaken" && phaseTime > QUEEN_AT);
  const view = () => ({
    act: actIndex, actId: act().id, phase, phaseTime, actTime, gate, cheer: cheer > 0, clock,
    machines: machines.map(({ ally, ...machine }) => ({ ...machine, busy: Boolean(ally), left: machine.open / OPEN_SECONDS })),
    presses: presses.map((press) => ({ ...press, warn: press.state === "warn" ? Math.min(1, press.time / PRESS_WARN_SECONDS) : 0 })),
    foes: foes.map((foe) => ({ ...foe, warn: foe.state === "drop" ? Math.min(1, foe.time / DROP_SECONDS) : 0, left: foe.state === "down" ? 1 - foe.time / DOWN_SECONDS : foe.state === "stun" ? 1 - foe.time / TANK_STUN_SECONDS : 0 })),
    allies: allies.map(({ machine, from, ...ally }) => ({ ...ally })),
    strikes: strikes.filter((strike) => strike.age >= 0).map((strike) => ({ ...strike, warn: Math.min(1, strike.age / strike.warn), after: strike.age - strike.warn })),
    lanes: lanes.filter((lane) => lane.age >= 0).map((lane) => ({ ...lane, warn: Math.min(1, lane.age / lane.warn) })),
    boss: {
      ...boss, maxHp: BOSS_HP, visible: queenVisible(), need: level().need,
      beam: boss.state === "beam" ? Math.min(1, boss.time / BEAM_WARN_SECONDS) : 0, firing: boss.state === "beam" && boss.time >= BEAM_WARN_SECONDS,
      left: boss.state === "down" ? 1 - boss.time / QUEEN_DOWN_SECONDS : 0,
    },
    bombs: state.bombs, blasts: state.blasts,
    player: { x: player.x, y: player.y, alive: player.alive },
  });

  // ---------------------------------------------------------------- placar, dica e faixas

  const hintKey = () => {
    if (actIndex === 2) return "campaign.factoryHintQueen";
    if (actIndex === 1) return actTime < HINT_SECONDS ? "campaign.factoryHintPress" : "campaign.factoryHintTank";
    if (gate) return "campaign.factoryHintGate";
    return !followers().length ? "campaign.factoryHintAlly" : actTime < HINT_SECONDS ? "campaign.factoryHintMachine" : "campaign.factoryHintAlly";
  };
  const hintAlpha = () => (gate && actIndex === 0 ? 1 : Math.min(1, ((actIndex === 2 ? HINT_SECONDS * 1.4 : HINT_SECONDS * 2) - actTime) * 2));

  /** Placar arcade na faixa de baixo: pontos, vidas, aliados e o que falta no ato. */
  const drawOverlay = (context, width, height) => {
    if (phase === "ride") return;
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(18,10,36,.92)";
    context.fillRect(6, height - 30, width - 12, 24);
    context.fillStyle = "#ffc636";
    context.fillRect(6, height - 31, width - 12, 1);
    const y = height - 18;
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, y);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, y);
    for (let i = 0; i < maxLives; i += 1) drawHeart(context, 108 + i * 16, y - 6, i < lives);
    // Vagas da esquadrilha: acesas para cada aliado; no hangar, um traço marca de quantos a Rainha precisa.
    const count = followers().length, label = t("campaign.factoryHudAllies");
    context.fillStyle = "#7cf0ff";
    context.fillText(label, 170, y);
    const from = 176 + context.measureText(label).width;
    for (let i = 0; i < MAX_ALLIES; i += 1) {
      context.fillStyle = "#05070d";
      context.fillRect(from + i * 14, y - 6, 12, 12);
      context.fillStyle = i < count ? "#22dcf6" : "#33283f";
      context.fillRect(from + i * 14 + 2, y - 4, 8, 8);
      if (i < count) { context.fillStyle = "#e8ffff"; context.fillRect(from + i * 14 + 3, y - 3, 3, 3); }
      if (boss.active && i < level().need) { context.fillStyle = "#ffc636"; context.fillRect(from + i * 14, y + 7, 12, 2); }
    }
    const [total, left, key] = actIndex === 0 ? [MACHINES.length, machines.filter((machine) => machine.hp > 0).length, "campaign.factoryMachines"]
      : actIndex === 1 ? [TANKS_TOTAL, tanksLeft, "campaign.factoryTanks"] : [BOSS_HP, boss.hp, "campaign.factoryBossShort"];
    const barWidth = 92, bar = width - 14 - barWidth;
    context.textAlign = "right";
    context.fillStyle = actIndex === 2 ? "#ffb0a0" : "#ffe073";
    context.fillText(t(key), bar - 8, y);
    context.fillStyle = "#05070d";
    context.fillRect(bar - 2, y - 7, barWidth + 4, 14);
    for (let i = 0; i < total; i += 1) {
      context.fillStyle = i < left ? (actIndex === 2 && left === 1 ? "#ff6b8b" : "#ffc23d") : "#33283f";
      context.fillRect(bar + i * (barWidth / total), y - 5, barWidth / total - 2, 10);
    }

    if (phase === "playing" && banner.time > 1.5 && hintAlpha() > 0) {
      context.globalAlpha = hintAlpha();
      context.fillStyle = "rgba(18,10,36,.92)";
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

  const BANNER_SECONDS = { "campaign.bannerReady": READY_SECONDS, "campaign.factoryBannerGate": 2.6, "campaign.factoryBannerLift": 2.2, "campaign.factoryBossName": 2.4, "campaign.factoryBannerDone": 3.4, "campaign.bannerGameOver": RESPAWN_SECONDS + 1 };
  const BAD_BANNERS = ["campaign.bannerGameOver", "campaign.bannerOuch", "campaign.factoryBannerLift", "campaign.factoryBossName"];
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
      context.fillStyle = "#a85e18";
      context.fillRect(0, y, width, 4);
      context.fillStyle = "#ffe676";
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
    context.fillStyle = BAD_BANNERS.includes(banner.key) ? (blink ? "#ff6b6b" : "#ffd0c8") : (blink ? "#fff6a8" : "#ffc636");
    context.fillText(t(banner.key), 0, 0);
  };

  return {
    tick, view, drawOverlay, foes, allies, strikes, lanes, machines, presses, boss,
    get act() { return actIndex; },
    get gate() { return gate; },
    get tanksLeft() { return tanksLeft; },
    get allyCount() { return followers().length; },
    get known() { return queenVisible(); },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
  };
}
