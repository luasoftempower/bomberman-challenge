// Missão principal 3, "Cerco à Torre Ampéria": a prefeitura foi invadida e o jogador sobe andar por andar.
// Todo andar tem a mesma porta de elevador no alto. Derrotados os capangas do andar, ela abre: é só
//   entrar para subir. Capangas correm em linha reta quando veem o jogador, Granadeiros jogam bombas de
//   choque e os Escudeiros aparam a explosão que vem da frente (mas ficam sem guarda por um instante).
// Em cada andar há um funcionário preso: quem o solta ganha um colete, que segura uma pancada.
// No meio da subida o elevador trava e vira uma arena. No último andar, o Mão de Ferro, chefe dos
//   capangas: ele só se machuca tonto, depois de dar com a cara na parede ou tropeçar numa bomba.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, EMPTY, MOVE_SPEED, TICK_RATE, TICK_SECONDS, TILE_SIZE, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

export const ELEVATOR = Object.freeze({ x: 6, y: 0 });

/**
 * Os andares, de baixo para cima. "#" = coluna/parede, "D" = móvel do andar (sólido), "o" = caixa
 * (quebrável), "E" = elevador, "x" = vazio (o poço, na emboscada), "." = piso.
 * `goons` já estão no andar; `waves` chegam depois (`via`: pelo elevador ou caindo do alto).
 */
export const TOWER_FLOORS = Object.freeze([
  {
    id: "lobby", label: "T", nameKey: "campaign.towerFloorLobby", spawn: { x: 6, y: 1 },
    layout: [
      "######E######",
      "#.o.......o.#",
      "#.#.#...#.#.#",
      "#o...o.o...o#",
      "#.#..DDD..#.#",
      "#..o.....o..#",
      "#.#.#.o.#.#.#",
      "#...o...o...#",
      "#.#.#...#.#.#",
      "#.o...o...o.#",
      "#############",
    ],
    goons: [["thug", 1, 7], ["thug", 11, 7], ["thug", 6, 8]],
    waves: [{ via: "elevator", types: ["thug", "thug"] }],
    hostage: { x: 1, y: 9, who: "clerk" },
  },
  {
    id: "archive", label: "2", nameKey: "campaign.towerFloorArchive", spawn: { x: 6, y: 1 },
    layout: [
      "######E######",
      "#...........#",
      "#.DDD.o.DDD.#",
      "#..o.....o..#",
      "#.DD.DDD.DD.#",
      "#o.........o#",
      "#.DDD.o.DDD.#",
      "#....o.o....#",
      "#.DD.DDD.DD.#",
      "#..o.....o..#",
      "#############",
    ],
    goons: [["thug", 1, 7], ["thug", 11, 7], ["bomber", 3, 5], ["bomber", 9, 5]],
    waves: [],
    hostage: { x: 11, y: 9, who: "archivist" },
  },
  {
    id: "canteen", label: "3", nameKey: "campaign.towerFloorCanteen", spawn: { x: 6, y: 1 },
    layout: [
      "######E######",
      "#.o.......o.#",
      "#.DD.o.o.DD.#",
      "#...........#",
      "#o.DD.#.DD.o#",
      "#..o.....o..#",
      "#.DD.o.o.DD.#",
      "#...........#",
      "#.o.DDDDD.o.#",
      "#...........#",
      "#############",
    ],
    goons: [["shield", 6, 7], ["shield", 6, 9], ["thug", 1, 7], ["thug", 11, 7]],
    waves: [],
    hostage: { x: 1, y: 9, who: "cook" },
  },
  {
    id: "servers", label: "4", nameKey: "campaign.towerFloorServers", spawn: { x: 6, y: 1 },
    layout: [
      "######E######",
      "#...........#",
      "#.D.D.o.D.D.#",
      "#...........#",
      "#.DoD.#.DoD.#",
      "#.o.......o.#",
      "#.DoD.#.DoD.#",
      "#...........#",
      "#.D.D.o.D.D.#",
      "#...........#",
      "#############",
    ],
    goons: [["shield", 6, 7], ["bomber", 1, 7], ["bomber", 11, 7], ["thug", 3, 9], ["thug", 9, 9]],
    waves: [],
    hostage: { x: 11, y: 9, who: "analyst" },
    lasers: true,
  },
  {
    id: "lift", label: "!", nameKey: "campaign.towerFloorLift", spawn: { x: 6, y: 7 },
    layout: [
      "xxxxxxxxxxxxx",
      "xxxxxxxxxxxxx",
      "xxx.......xxx",
      "xxx.#...#.xxx",
      "xxx.......xxx",
      "xxx...#...xxx",
      "xxx.......xxx",
      "xxx.#...#.xxx",
      "xxx.......xxx",
      "xxxxxxxxxxxxx",
      "xxxxxxxxxxxxx",
    ],
    goons: [],
    waves: [{ via: "drop", types: ["thug", "thug"] }, { via: "drop", types: ["thug", "bomber"] }, { via: "drop", types: ["shield", "thug", "thug"] }],
    hostage: null,
  },
  {
    id: "office", label: "5", nameKey: "campaign.towerFloorOffice", spawn: { x: 6, y: 1 },
    layout: [
      "######E######",
      "#...........#",
      "#.#.......#.#",
      "#...........#",
      "#...#...#...#",
      "#...........#",
      "#...#...#...#",
      "#...........#",
      "#.#.......#.#",
      "#....DDD....#",
      "#############",
    ],
    goons: [], waves: [], hostage: null, boss: true,
  },
]);
export const HOSTAGES_TOTAL = TOWER_FLOORS.filter((floor) => floor.hostage).length;

/** Grades de laser da sala dos servidores: as duas se alternam. */
export const LASER_GROUPS = Object.freeze([
  Object.freeze([{ row: 3 }, { row: 7 }]),
  Object.freeze([{ col: 5 }, { col: 7 }]),
]);
export const LASER_OFF_SECONDS = 2.4;
export const LASER_WARN_SECONDS = 1.1;
export const LASER_ON_SECONDS = 1.2;
const LASER_CYCLE = LASER_OFF_SECONDS + LASER_WARN_SECONDS + LASER_ON_SECONDS;
export const inLaser = (group, { x, y }) => LASER_GROUPS[group].some((beam) => beam.row === y || beam.col === x);

export const BOSS_HP = 4;
/** Um degrau por golpe já levado. */
export const BOSS_LEVELS = Object.freeze([
  { speed: 54, aim: 1, charge: 280, dizzy: 4, cross: false, backup: null },
  { speed: 60, aim: 0.9, charge: 300, dizzy: 3.8, cross: false, backup: ["thug", "thug"] },
  { speed: 66, aim: 0.8, charge: 320, dizzy: 3.6, cross: true, backup: null },
  { speed: 72, aim: 0.72, charge: 340, dizzy: 3.5, cross: true, backup: ["thug", "bomber"] },
]);

const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const DIAGONALS = [{ x: 1, y: 1 }, { x: -1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: -1 }];
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const ENTRY_SHIELD_SECONDS = 2.5;
export const RIDE_SECONDS = 3.6;
export const ARRIVE_SECONDS = 1.3;
export const MEET_SECONDS = 3;
export const SECURED_SECONDS = 6;
const LIFT_LEAVE_SECONDS = 1.8;
const HINT_SECONDS = 9;
const COMBO_SECONDS = 5;
const CONTACT_DISTANCE = 22;
const BOSS_CONTACT = 28;
const HIT_COOLDOWN = 0.55; // maior que a duração da explosão: uma bomba só conta uma vez
const VEST_SHIELD_SECONDS = 2.2;
const WALK_SPEED = { thug: 52, bomber: 46, shield: 44 };
const RUN_SPEED = 104;
const SPOT_SECONDS = 0.5;
const RUN_SECONDS = 2.2;
const PANT_SECONDS = 0.9;
export const SHIELD_STUN_SECONDS = 2.2;
const LASER_STUN_SECONDS = 1.6;
const DROP_SECONDS = 1.3;
const EXIT_SECONDS = 1.2;
const EXIT_GAP = 0.9;
const AIM_SECONDS = 0.6;
const RELOAD_SECONDS = 3;
export const GRENADE_SECONDS = 1.25;
export const GRENADE_HIT_SECONDS = 0.35;
const SLAM_WARN_SECONDS = 1.05;
const SLAM_HIT_SECONDS = 0.35;
const CALL_SECONDS = 1.1;
const HURT_SECONDS = 1.8;
const STALK_LIMIT = 4.5;
const SLAM_AFTER = 1;
const POINTS = { thug: 200, bomber: 300, shield: 400, block: 50, hostage: 500, floor: 500, boss: 1500 };

export function createTowerGrid(index = 0) {
  const { layout } = TOWER_FLOORS[index];
  if (layout.length !== BOARD_HEIGHT || layout.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Tower layout does not match the board size");
  }
  return layout.join("").replace(/[DE]/g, WALL);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const same = (a, b) => a.x === b.x && a.y === b.y;
const tileOf = ({ x, y }) => ({ x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) });

export function createTowerStage(state, {
  random = Math.random, lives: startLives = START_LIVES, startFloor = 0,
  onExplosion = () => {}, onDeath = () => {}, onDing = () => {}, onRide = () => {}, onJolt = () => {}, onSpot = () => {},
  onThrow = () => {}, onShock = () => {}, onBlock = () => {}, onKill = () => {}, onFree = () => {}, onVest = () => {}, onLand = () => {},
  onLaser = () => {}, onRoar = () => {}, onHit = () => {}, onLifeLost = () => {},
} = {}) {
  state.manualFinish = true;
  const player = state.players[0];
  player.moveSpeed ||= MOVE_SPEED;
  const maxLives = Math.max(1, startLives);

  const goons = [];
  const grenades = []; // { x, y, from, age, hit }
  const shocks = []; // pancadas do chefe no chão: { tiles, age, hit }
  const popups = [];
  const recent = []; // bombas que acabaram de explodir: { x, y, age }
  const boss = {
    hp: BOSS_HP, active: false, x: center(6), y: center(7), dir: { x: 0, y: -1 }, target: null,
    state: "stalk", time: 0, plan: "charge", cool: 0, lane: [], second: false, backup: false,
  };
  const door = { open: 0, wanted: false };

  let floorIndex = startFloor;
  let phase = "ready"; // ready → playing → (dead) → ride → arrive/meet → playing … → secured
  let phaseTime = 0;
  let floorTime = 0;
  let wave = 0;
  let cleared = false;
  let clearTime = 0;
  let lives = maxLives;
  let vest = false;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let cheer = 0;
  let freed = 0;
  let hostage = null;
  let laserTime = 0;
  let nextGoonId = 1;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.towerBannerStage" };

  const floor = () => TOWER_FLOORS[floorIndex];
  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const bombOn = (x, y) => state.bombs.find((bomb) => bomb.x === x && bomb.y === y);
  const free = (x, y) => tileAt(state.grid, x, y) === EMPTY && !bombOn(x, y);
  const setState = (thing, next) => { thing.state = next; thing.time = 0; };
  const setTile = (x, y, value) => { const i = y * BOARD_WIDTH + x; state.grid = state.grid.slice(0, i) + value + state.grid.slice(i + 1); };
  const shielded = () => player.invincibleUntilTick > state.tick;
  const shieldPlayer = (seconds) => {
    player.invincibleUntilTick = Math.max(player.invincibleUntilTick || 0, state.tick + Math.round(seconds * TICK_RATE));
  };
  const placePlayer = () => {
    const { x, y } = floor().spawn;
    Object.assign(player, { x: center(x), y: center(y), alive: true, moveTarget: null, queuedDirection: null, facing: "down" });
  };
  const alive = () => goons.filter((goon) => goon.alive).length;
  const level = () => BOSS_LEVELS[Math.min(BOSS_HP - boss.hp, BOSS_LEVELS.length - 1)];

  // ---------------------------------------------------------------- andares e elevador

  const addGoon = (type, x, y, how = "walk", delay = 0) => {
    const [dx, dy] = [Math.sign(6 - x), 0];
    goons.push({
      id: nextGoonId++, type, x: center(x), y: center(y), dir: { x: dx, y: dx ? dy : 1 }, target: null, alive: true,
      state: how, time: -delay, cool: 0, tired: 0, reload: 1.4 + random() * 1.4,
    });
  };

  const loadFloor = (index) => {
    floorIndex = index;
    const spec = floor();
    state.grid = createTowerGrid(index);
    state.bombs = [];
    state.blasts = [];
    for (const list of [goons, grenades, shocks, recent]) list.length = 0;
    spec.goons.forEach(([type, x, y]) => addGoon(type, x, y));
    hostage = spec.hostage ? { ...spec.hostage, freed: false, time: 0 } : null;
    Object.assign(door, { open: 0, wanted: false });
    wave = 0;
    cleared = false;
    clearTime = 0;
    floorTime = 0;
    laserTime = 0;
    placePlayer();
  };
  loadFloor(startFloor);

  /** Reforço: sai do elevador, um de cada vez, ou cai do alto longe do jogador. */
  const sendWave = ({ via, types }) => {
    if (via === "elevator") {
      door.wanted = true;
      types.forEach((type, i) => addGoon(type, ELEVATOR.x, 1, "exit", i * EXIT_GAP));
      onDing();
      return;
    }
    const from = tileOf(player), spots = [];
    for (let y = 1; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) {
      if (free(x, y) && Math.abs(x - from.x) + Math.abs(y - from.y) >= 4) spots.push({ x, y });
    }
    for (const type of types) {
      if (!spots.length) break;
      const [spot] = spots.splice(Math.floor(random() * spots.length), 1);
      addGoon(type, spot.x, spot.y, "drop");
    }
  };

  const updateFloor = () => {
    const target = door.wanted ? 1 : 0;
    door.open += Math.sign(target - door.open) * Math.min(Math.abs(target - door.open), TICK_SECONDS * 2.4);
    if (cleared) {
      clearTime += TICK_SECONDS;
      if (floor().id === "lift") { if (clearTime >= LIFT_LEAVE_SECONDS) startRide(); return; }
      if (tileOf(player).y === ELEVATOR.y && !player.moveTarget) startRide();
      return;
    }
    // Depois que o último reforço sai, a porta fecha de novo.
    if (door.wanted && !goons.some((goon) => goon.state === "exit")) door.wanted = false;
    if (floor().boss || alive()) return;
    const next = floor().waves[wave];
    if (next) {
      wave += 1;
      sendWave(next);
      showBanner(next.via === "elevator" ? "campaign.towerBannerBackup" : wave === 1 ? "campaign.towerBannerAmbush" : "campaign.towerBannerWave", next.via === "elevator" ? "campaign.towerBannerBackupSub" : null);
      if (next.via === "drop") onSpot();
      return;
    }
    cleared = true;
    score += POINTS.floor;
    cheer = 2;
    grenades.length = 0;
    if (floor().id !== "lift") {
      door.wanted = true;
      setTile(ELEVATOR.x, ELEVATOR.y, EMPTY);
    }
    onDing();
    showBanner("campaign.towerBannerClear", floor().id === "lift" ? "campaign.towerBannerLiftSub" : "campaign.towerBannerClearSub");
  };

  const startRide = () => {
    phase = "ride";
    phaseTime = 0;
    state.bombs = [];
    state.blasts = [];
    onRide();
  };

  const finishRide = () => {
    loadFloor(floorIndex + 1);
    phase = floor().boss ? "meet" : "arrive";
    phaseTime = 0;
    showBanner(floor().nameKey, floor().id === "lift" ? "campaign.towerBannerStuck" : floor().boss ? "campaign.towerBannerTop" : "campaign.towerBannerFloor");
    if (floor().id === "lift") { onJolt(); return; }
    // A porta fecha atrás do jogador.
    door.open = 1;
    onDing();
  };

  // ---------------------------------------------------------------- reféns, colete e laser

  const updateHostage = () => {
    if (!hostage) return;
    hostage.time += TICK_SECONDS;
    if (hostage.freed || !player.alive) return;
    const at = tileOf(player);
    if (Math.abs(at.x - hostage.x) + Math.abs(at.y - hostage.y) > 1) return;
    // Uma caixa entre os dois não atrapalha: basta chegar perto.
    hostage.freed = true;
    hostage.time = 0;
    freed += 1;
    vest = true;
    cheer = 2;
    score += POINTS.hostage;
    addPopup(center(hostage.x), center(hostage.y) - 46, t("campaign.towerThanks"), "#7cf0c0");
    addPopup(player.x, player.y - 34, t("campaign.towerVest"), "#7cf0ff");
    onFree();
  };

  /** { group, warn (0 a 1), on } da grade de laser da vez, ou null. */
  const laser = () => {
    if (!floor().lasers || cleared) return null;
    const at = laserTime % LASER_CYCLE, group = Math.floor(laserTime / LASER_CYCLE) % LASER_GROUPS.length;
    if (at < LASER_OFF_SECONDS) return { group, warn: 0, on: false };
    const warn = Math.min(1, (at - LASER_OFF_SECONDS) / LASER_WARN_SECONDS);
    return { group, warn, on: warn >= 1 };
  };
  const updateLasers = () => {
    if (!floor().lasers || cleared) return;
    const before = laser();
    laserTime += TICK_SECONDS;
    if (laser().on && !before.on) onLaser();
  };

  // ---------------------------------------------------------------- capangas

  const canEnter = (x, y) => y > 0 && free(x, y);
  /** Casas livres em linha reta entre dois pontos? */
  const clearLine = (from, to) => {
    if (from.x !== to.x && from.y !== to.y) return false;
    const dx = Math.sign(to.x - from.x), dy = Math.sign(to.y - from.y);
    for (let x = from.x + dx, y = from.y + dy; x !== to.x || y !== to.y; x += dx, y += dy) if (!canEnter(x, y)) return false;
    return true;
  };
  const headingTo = (from, to) => ({ x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) });

  /** Primeiro passo do caminho mais curto até o jogador (null se não houver). */
  const pathStep = (thing) => {
    const from = tileOf(thing), goal = tileOf(player), seen = new Set([`${from.x},${from.y}`]);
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
    // Alguém pôs uma bomba na frente: volta para o centro da casa.
    if (!same(next, at) && !canEnter(next.x, next.y)) thing.target = { x: center(at.x), y: center(at.y) };
    const dx = thing.target.x - thing.x, dy = thing.target.y - thing.y, distance = Math.abs(dx) + Math.abs(dy);
    const move = Math.min(distance, speed * TICK_SECONDS);
    thing.x += Math.sign(dx) * Math.min(Math.abs(dx), move);
    thing.y += Math.sign(dy) * Math.min(Math.abs(dy), move);
    if (distance - move > 0.01) return false;
    Object.assign(thing, { x: thing.target.x, y: thing.target.y, target: null });
    return true;
  };
  const go = (thing, dir) => {
    const at = tileOf(thing);
    thing.dir = { ...dir };
    thing.target = { x: center(at.x + dir.x), y: center(at.y + dir.y) };
  };
  const recenter = (thing) => { const at = tileOf(thing); thing.target = { x: center(at.x), y: center(at.y) }; };

  const wander = (goon) => {
    const at = tileOf(goon);
    const open = DIRS.filter((dir) => canEnter(at.x + dir.x, at.y + dir.y));
    if (!open.length) return;
    const straight = open.find((dir) => same(dir, goon.dir));
    const turns = open.filter((dir) => !same(dir, goon.dir) && !same(dir, { x: -goon.dir.x, y: -goon.dir.y }));
    go(goon, straight && (!turns.length || random() < 0.64) ? straight : turns.length ? turns[Math.floor(random() * turns.length)] : open[0]);
  };

  const updateGoon = (goon) => {
    goon.time += TICK_SECONDS;
    goon.cool = Math.max(0, goon.cool - TICK_SECONDS);
    goon.tired = Math.max(0, goon.tired - TICK_SECONDS);
    if (!goon.alive) return;
    if (goon.state === "drop") { if (goon.time >= DROP_SECONDS) { setState(goon, "walk"); onLand(); } return; }
    if (goon.state === "exit") { if (goon.time >= EXIT_SECONDS) setState(goon, "walk"); return; }
    if (goon.state === "stun") { walk(goon, 90); if (goon.time >= goon.stun) setState(goon, "walk"); return; }
    if (goon.state === "pant") { if (goon.time >= PANT_SECONDS) { setState(goon, "walk"); goon.tired = 0.6; } return; }
    if (goon.state === "spot") { if (goon.time >= SPOT_SECONDS) setState(goon, "run"); return; }
    const from = tileOf(goon), to = tileOf(player), visible = player.alive && !shielded();
    if (goon.state === "aim") {
      if (goon.time < AIM_SECONDS) return;
      grenades.push({ ...to, from: { x: goon.x, y: goon.y - 30 }, age: 0, hit: false });
      goon.reload = RELOAD_SECONDS + random();
      setState(goon, "walk");
      onThrow();
      return;
    }
    goon.reload = Math.max(0, goon.reload - TICK_SECONDS);
    if (!walk(goon, goon.state === "run" ? RUN_SPEED : WALK_SPEED[goon.type])) return;
    if (goon.state === "run") {
      const x = from.x + goon.dir.x, y = from.y + goon.dir.y;
      if (goon.time < RUN_SECONDS && canEnter(x, y)) go(goon, goon.dir); else setState(goon, "pant");
      return;
    }
    const distance = Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
    if (goon.type === "thug" && visible && !goon.tired && distance > 0 && distance <= 6 && clearLine(from, to)) {
      goon.dir = headingTo(from, to);
      setState(goon, "spot");
      onSpot();
      return;
    }
    if (goon.type === "bomber" && visible && !goon.reload && distance <= 6) {
      if (to.x !== from.x || to.y !== from.y) goon.dir = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y) ? { x: Math.sign(to.x - from.x), y: 0 } : { x: 0, y: Math.sign(to.y - from.y) };
      setState(goon, "aim");
      return;
    }
    if (goon.type === "shield" && visible && distance <= 7) {
      const chase = pathStep(goon);
      if (chase) { go(goon, chase); return; }
    }
    wander(goon);
  };

  const addPoints = (points, x, y) => {
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = COMBO_SECONDS;
    score += points * combo;
    addPopup(x, y, combo > 1 ? `${points * combo} ×${combo}` : String(points));
  };
  const knockOut = (goon, scored = true) => {
    goon.alive = false;
    goon.time = 0;
    if (scored) addPoints(POINTS[goon.type], goon.x, goon.y - 34);
    onKill();
  };

  /** A bomba que acertou estava na frente do escudo? */
  const guarded = (goon) => {
    if (goon.type !== "shield" || goon.state !== "walk") return false;
    const at = tileOf(goon);
    const source = recent.filter((bomb) => bomb.x === at.x || bomb.y === at.y)
      .sort((a, b) => Math.abs(a.x - at.x) + Math.abs(a.y - at.y) - Math.abs(b.x - at.x) - Math.abs(b.y - at.y))[0];
    if (!source || same(source, at)) return false;
    return same(headingTo(at, source), goon.dir);
  };

  const updateGoons = () => {
    const beams = laser();
    for (const goon of goons) {
      if (!goon.alive || ["drop", "exit"].includes(goon.state)) { updateGoon(goon); continue; }
      // Primeiro a pancada, com o corpo ainda virado para onde estava; depois ele se mexe.
      const at = tileOf(goon);
      if (!goon.cool && state.blasts.some((blast) => same(blast, at))) {
        if (!guarded(goon)) { knockOut(goon); continue; }
        // O escudo segura a primeira, mas a guarda dele abre.
        Object.assign(goon, { cool: HIT_COOLDOWN, stun: SHIELD_STUN_SECONDS });
        recenter(goon);
        setState(goon, "stun");
        score += POINTS.block;
        addPopup(goon.x, goon.y - 34, t("campaign.towerBlocked"), "#ffb0a0");
        onBlock();
      } else if (beams?.on && goon.state !== "stun" && inLaser(beams.group, at)) {
        goon.stun = LASER_STUN_SECONDS;
        recenter(goon);
        setState(goon, "stun");
      }
      updateGoon(goon);
    }
    for (let i = goons.length - 1; i >= 0; i -= 1) if (!goons[i].alive && goons[i].time > 1.1) goons.splice(i, 1);
  };

  const updateThrown = () => {
    for (let i = grenades.length - 1; i >= 0; i -= 1) {
      const grenade = grenades[i];
      grenade.age += TICK_SECONDS;
      if (!grenade.hit && grenade.age >= GRENADE_SECONDS) { grenade.hit = true; onShock(); }
      if (grenade.age >= GRENADE_SECONDS + GRENADE_HIT_SECONDS) grenades.splice(i, 1);
    }
    for (let i = shocks.length - 1; i >= 0; i -= 1) {
      const shock = shocks[i];
      shock.age += TICK_SECONDS;
      if (!shock.hit && shock.age >= SLAM_WARN_SECONDS) { shock.hit = true; onLand(); }
      if (shock.age >= SLAM_WARN_SECONDS + SLAM_HIT_SECONDS) shocks.splice(i, 1);
    }
  };
  /** A granada pega a casa em que cai e as quatro vizinhas livres. */
  const grenadeHits = (grenade, at) => Math.abs(grenade.x - at.x) + Math.abs(grenade.y - at.y) <= 1;

  // ---------------------------------------------------------------- o Mão de Ferro

  /** Casas livres a partir do chefe, até a primeira parede. */
  const lane = (from, dir) => {
    const tiles = [];
    for (let x = from.x + dir.x, y = from.y + dir.y; tileAt(state.grid, x, y) === EMPTY; x += dir.x, y += dir.y) tiles.push({ x, y });
    return tiles;
  };
  const startSlam = (dirs) => {
    const at = tileOf(boss);
    setState(boss, "slam");
    shocks.push({ tiles: [at, ...dirs.flatMap((dir) => lane(at, dir))], age: 0, hit: false });
  };
  const stalkAgain = () => {
    boss.plan = boss.plan === "charge" ? "slam" : "charge";
    boss.second = false;
    setState(boss, "stalk");
  };

  const updateBoss = () => {
    boss.time += TICK_SECONDS;
    boss.cool = Math.max(0, boss.cool - TICK_SECONDS);
    const at = tileOf(boss), to = tileOf(player);

    if (state.blasts.some((blast) => same(blast, at)) && !boss.cool && boss.state !== "hurt") {
      boss.cool = HIT_COOLDOWN;
      if (boss.state !== "dizzy") {
        // Fora da tontura, a manopla apara tudo.
        addPopup(boss.x, boss.y - 60, t("campaign.towerBlocked"), "#ffb0a0");
        onBlock();
      } else {
        boss.hp -= 1;
        boss.target = null;
        boss.backup = Boolean(level().backup) && boss.hp > 0;
        score += POINTS.boss;
        cheer = 2;
        addPopup(boss.x, boss.y - 60, String(POINTS.boss), "#ffe14d");
        setState(boss, "hurt");
        onHit();
        if (boss.hp <= 0) { secure(); return; }
      }
    }

    if (boss.state === "stalk") {
      if (!walk(boss, level().speed)) return;
      if (boss.backup) {
        boss.backup = false;
        boss.dir = { x: 0, y: -1 };
        setState(boss, "call");
        showBanner("campaign.towerBannerCall", "campaign.towerBannerBackupSub");
        onRoar();
        return;
      }
      if (boss.plan === "slam" ? boss.time >= SLAM_AFTER : boss.time >= STALK_LIMIT) { startSlam(DIRS); return; }
      if (boss.plan === "charge" && player.alive && !same(at, to) && (at.x === to.x || at.y === to.y)) {
        const dir = headingTo(at, to), path = lane(at, dir);
        if (path.some((tile) => same(tile, to))) {
          Object.assign(boss, { dir, lane: path });
          setState(boss, "aim");
          onSpot();
          return;
        }
      }
      const chase = pathStep(boss);
      if (chase) go(boss, chase);
    } else if (boss.state === "aim") {
      if (boss.time < level().aim) return;
      setState(boss, "charge");
      onRoar();
    } else if (boss.state === "charge") {
      if (!walk(boss, level().charge)) return;
      const spot = tileOf(boss), x = spot.x + boss.dir.x, y = spot.y + boss.dir.y;
      if (canEnter(x, y)) { go(boss, boss.dir); return; }
      const tripped = Boolean(bombOn(x, y));
      boss.lane = [];
      boss.tripped = tripped;
      setState(boss, "dizzy");
      addPopup(boss.x, boss.y - 60, t(tripped ? "campaign.towerTripped" : "campaign.towerCrashed"), "#7cf0ff");
      onLand();
    } else if (boss.state === "slam") {
      if (boss.time < SLAM_WARN_SECONDS + SLAM_HIT_SECONDS) return;
      if (level().cross && !boss.second) { boss.second = true; startSlam(DIAGONALS); return; }
      stalkAgain();
    } else if (boss.state === "call") {
      if (boss.time < CALL_SECONDS) return;
      sendWave({ via: "elevator", types: level().backup });
      stalkAgain();
    } else if (boss.state === "dizzy") {
      if (boss.time >= level().dizzy) stalkAgain();
    } else if (boss.time >= HURT_SECONDS) stalkAgain();
  };

  const secure = () => {
    phase = "secured";
    phaseTime = 0;
    state.bombs = [];
    grenades.length = 0;
    shocks.length = 0;
    boss.from = { x: boss.x, y: boss.y };
    for (const goon of goons) if (goon.alive) knockOut(goon, false);
    door.wanted = true;
    onRoar();
    showBanner("campaign.towerBannerDone", "campaign.towerBannerDoneSub");
  };

  // ---------------------------------------------------------------- perigo para o jogador

  const playerHit = () => {
    if (!player.alive || shielded()) return false;
    const at = tileOf(player);
    const near = (thing, limit) => Math.hypot(thing.x - player.x, thing.y - player.y) < limit;
    if (goons.some((goon) => goon.alive && !["drop", "exit", "stun"].includes(goon.state) && near(goon, CONTACT_DISTANCE))) return true;
    if (grenades.some((grenade) => grenade.hit && grenadeHits(grenade, at))) return true;
    if (shocks.some((shock) => shock.hit && shock.tiles.some((tile) => same(tile, at)))) return true;
    const beams = laser();
    if (beams?.on && inLaser(beams.group, at)) return true;
    return boss.active && !["dizzy", "hurt", "call"].includes(boss.state) && near(boss, BOSS_CONTACT);
  };
  /** O colete segura uma pancada (até a da própria bomba) e se desmancha. */
  const saveByVest = () => {
    if (!vest) return false;
    vest = false;
    player.alive = true;
    shieldPlayer(VEST_SHIELD_SECONDS);
    addPopup(player.x, player.y - 40, t("campaign.towerVestLost"), "#ffb0a0");
    onVest();
    return true;
  };

  const respawn = () => {
    placePlayer();
    grenades.length = 0;
    shocks.length = 0;
    // Ninguém fica esperando na porta do elevador.
    for (const goon of goons) if (goon.alive && !["drop", "exit"].includes(goon.state) && Math.hypot(goon.x - player.x, goon.y - player.y) < 4 * TILE_SIZE) {
      recenter(goon);
      goon.stun = 2;
      setState(goon, "stun");
    }
    if (boss.active) Object.assign(boss, { x: center(6), y: center(7), target: null, state: "stalk", time: 0, plan: "charge", lane: [], second: false });
    laserTime = 0;
    shieldPlayer(RESPAWN_SHIELD_SECONDS);
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    comboTime = Math.max(0, comboTime - TICK_SECONDS);
    cheer = Math.max(0, cheer - TICK_SECONDS);
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.4) popups.shift();
    for (const bomb of recent) bomb.age += TICK_SECONDS;
    while (recent.length && recent[0].age > 0.45) recent.shift();
  };

  /** Avança um tick da fase. Devolve "win" ou "defeat" quando ela acaba. */
  const tick = (input) => {
    advanceTimers();
    const calmInput = { ...input, drop: false, detonate: false, special: false };
    if (phase === "ready") {
      if (phaseTime < READY_SECONDS) return null;
      if (floor().boss) { phase = "meet"; phaseTime = 0; return null; }
      phase = "playing";
      phaseTime = 0;
      showBanner("campaign.bannerGo");
      return null;
    }
    if (phase === "dead") {
      if (phaseTime < RESPAWN_SECONDS) return null;
      if (lives <= 0) return "defeat";
      respawn();
      phase = "playing";
      phaseTime = 0;
      return null;
    }
    if (phase === "ride") {
      if (phaseTime >= RIDE_SECONDS) finishRide();
      return null;
    }
    if (phase === "arrive" || phase === "meet") {
      door.open = Math.max(0, door.open - TICK_SECONDS * 1.6);
      if (phase === "meet" && phaseTime >= 1.2 && phaseTime - TICK_SECONDS < 1.2) onRoar();
      if (phaseTime < (phase === "meet" ? MEET_SECONDS : ARRIVE_SECONDS)) return null;
      if (phase === "meet") {
        boss.active = true;
        setState(boss, "stalk");
        showBanner("campaign.towerBossName", "campaign.towerBossSub");
      }
      phase = "playing";
      phaseTime = 0;
      shieldPlayer(ENTRY_SHIELD_SECONDS);
      return null;
    }
    if (phase === "secured") {
      shieldPlayer(1);
      cheer = 1;
      // O Mão de Ferro cambaleia até o elevador, que desce com ele.
      if (phaseTime >= 3 && door.wanted) { door.wanted = false; onDing(); }
      door.open += (door.wanted ? 1 : -1) * TICK_SECONDS * 2;
      door.open = Math.max(0, Math.min(1, door.open));
      if (phaseTime >= 4 && phaseTime - TICK_SECONDS < 4) onRide();
      const p = Math.min(1, Math.max(0, (phaseTime - 0.9) / 1.9));
      boss.time += TICK_SECONDS;
      boss.x = boss.from.x + (center(ELEVATOR.x) - boss.from.x) * p;
      boss.y = boss.from.y + (center(ELEVATOR.y) + 10 - boss.from.y) * p;
      step(state, { [player.id]: calmInput });
      updateGoons();
      return phaseTime >= SECURED_SECONDS ? "win" : null;
    }

    floorTime += TICK_SECONDS;
    const before = [...state.bombs];
    step(state, { [player.id]: input });
    const exploded = before.filter((bomb) => !state.bombs.includes(bomb));
    for (const { x, y } of exploded) recent.push({ x, y, age: 0 });
    if (exploded.length) onExplosion();
    updateLasers();
    updateGoons();
    updateThrown();
    updateHostage();
    if (boss.active) updateBoss();
    if (phase !== "playing") { player.alive = true; return null; }
    if (playerHit()) player.alive = false;
    if (!player.alive && !saveByVest()) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      if (lives > 0) onLifeLost(lives);
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
      return null;
    }
    updateFloor();
    return null;
  };

  const view = () => ({
    floor: floorIndex, floorId: floor().id, phase, phaseTime, floorTime, cleared, cheer: cheer > 0, vest, freed,
    door: door.open, laser: laser(),
    goons: goons.map((goon) => ({ ...goon, warn: goon.state === "drop" ? Math.max(0, goon.time / DROP_SECONDS) : 0 })),
    grenades: grenades.map((grenade) => ({ ...grenade, warn: Math.min(1, grenade.age / GRENADE_SECONDS) })),
    shocks: shocks.map((shock) => ({ ...shock, warn: Math.min(1, shock.age / SLAM_WARN_SECONDS) })),
    hostage: hostage && { ...hostage },
    boss: { ...boss, maxHp: BOSS_HP, visible: Boolean(floor().boss) && !(phase === "secured" && door.open <= 0 && phaseTime > 3), warn: boss.state === "aim" ? Math.min(1, boss.time / level().aim) : 0 },
    bombs: state.bombs, blasts: state.blasts,
    player: { x: player.x, y: player.y, alive: player.alive },
  });

  /** Placar arcade na faixa de baixo, dica, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(16,12,30,.9)";
    context.fillRect(6, height - 30, width - 12, 24);
    context.fillStyle = "#f0c238";
    context.fillRect(6, height - 31, width - 12, 1);
    const y = height - 18;
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, y);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, y);
    for (let i = 0; i < maxLives; i += 1) drawHeart(context, 112 + i * 16, y - 6, i < lives);
    if (vest) {
      context.fillStyle = "#7cf0ff";
      context.fillText(t("campaign.towerHudVest"), 172, y);
    }
    context.textAlign = "right";
    if (boss.active) {
      const barWidth = 92, left = width - 14 - barWidth;
      context.fillStyle = "#ffb0a0";
      context.fillText(t("campaign.towerBossName"), left - 8, y);
      context.fillStyle = "#05070d";
      context.fillRect(left - 2, y - 7, barWidth + 4, 14);
      for (let i = 0; i < BOSS_HP; i += 1) {
        context.fillStyle = i < boss.hp ? (boss.hp === 1 ? "#ff6b8b" : "#ffc23d") : "#33283f";
        context.fillRect(left + i * (barWidth / BOSS_HP), y - 5, barWidth / BOSS_HP - 2, 10);
      }
    } else {
      context.fillStyle = cleared ? "#7cf0c0" : "#ffe073";
      context.fillText(cleared ? t("campaign.towerHudClear") : t("campaign.towerHudGoons", { floor: floor().label, count: alive() }), width - 14, y);
    }

    const hintKey = cleared && floor().id !== "lift" ? "campaign.towerHintUp" : { lobby: "campaign.towerHintThug", archive: "campaign.towerHintBomber", canteen: "campaign.towerHintShield", servers: "campaign.towerHintLaser", lift: "campaign.towerHintLift", office: "campaign.towerHintBoss" }[floor().id];
    if (phase === "playing" && banner.time > 1.3 && (cleared ? clearTime > 1.6 : floorTime < HINT_SECONDS)) {
      context.globalAlpha = cleared ? 1 : Math.min(1, (HINT_SECONDS - floorTime) * 2);
      context.fillStyle = "rgba(16,12,30,.9)";
      context.fillRect(6, height - 54, width - 12, 20);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t(hintKey), width / 2, height - 44);
      context.globalAlpha = 1;
      context.font = "700 10px Silkscreen, monospace";
    }

    context.textAlign = "center";
    if (phase !== "ride") for (const popup of popups) {
      const half = context.measureText(popup.text).width / 2 + 6;
      const x = Math.max(half, Math.min(width - half, popup.x));
      const py = Math.max(16, popup.y - popup.age * 24);
      context.globalAlpha = Math.max(0, 1 - popup.age / 1.4);
      context.fillStyle = "#05070d";
      context.fillText(popup.text, x + 1, py + 1);
      context.fillStyle = popup.color;
      context.fillText(popup.text, x, py);
    }
    context.globalAlpha = 1;
    if (phase !== "ride") drawBanner(context, width, height);
    context.restore();
  };

  const BANNER_SECONDS = {
    "campaign.bannerReady": READY_SECONDS,
    "campaign.towerBannerClear": 2,
    "campaign.towerFloorOffice": MEET_SECONDS - 0.4,
    "campaign.towerBossName": 1.8,
    "campaign.towerBannerDone": 2.6,
    "campaign.bannerGameOver": RESPAWN_SECONDS + 1,
  };
  const BAD_BANNERS = ["campaign.bannerGameOver", "campaign.bannerOuch", "campaign.towerBannerBackup", "campaign.towerBannerAmbush", "campaign.towerBannerWave", "campaign.towerBannerCall", "campaign.towerBossName"];
  const drawBanner = (context, width, height) => {
    const duration = BANNER_SECONDS[banner.key] || 1.5;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    const bandHeight = banner.sub ? 62 : 44;
    // Avisos no meio da ação ficam embaixo, para não tapar o jogador nem o elevador.
    const midY = ["campaign.bannerReady", "campaign.bannerGo", "campaign.bannerOuch", "campaign.bannerGameOver"].includes(banner.key) ? height / 2 - 10 : height - 90;
    context.globalAlpha = Math.min(enter, leave) * (midY > height / 2 ? 0.92 : 1);
    context.fillStyle = "rgba(16,12,30,.92)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    // Bordas douradas, como o friso da prefeitura.
    for (const y of [midY - bandHeight / 2, midY + bandHeight / 2 - 4]) {
      context.fillStyle = "#c08a1c";
      context.fillRect(0, y, width, 4);
      context.fillStyle = "#ffe073";
      for (let x = 0; x < width; x += 20) context.fillRect(x, y + 1, 10, 2);
    }
    context.textAlign = "center";
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#7cf0ff";
      context.fillText(t(banner.sub, { floor: floor().label }), width / 2, midY - 14);
    }
    context.font = "700 20px Silkscreen, monospace";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    const scale = 0.6 + enter * 0.4;
    context.translate(width / 2, midY + (banner.sub ? 8 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#05070d";
    context.fillText(t(banner.key), 2, 2);
    context.fillStyle = BAD_BANNERS.includes(banner.key) ? (blink ? "#ff6b6b" : "#ffd0c8") : (blink ? "#fff6a8" : "#7cf0ff");
    context.fillText(t(banner.key), 0, 0);
  };

  return {
    tick, view, drawOverlay, goons, grenades, shocks, boss,
    get floor() { return floorIndex; },
    get cleared() { return cleared; },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
    get vest() { return vest; },
    get freed() { return freed; },
    get hostage() { return hostage; },
    get remaining() { return alive(); },
  };
}
