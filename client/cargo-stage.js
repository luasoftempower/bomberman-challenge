// Missão principal 2, "Carga Clandestina", dentro do Armazém do Porto (só à noite).
// Ato 1 — infiltração: três provas estão escondidas em seis contêineres lacrados (os outros guardam
//   vespas-drone ou um colete). Uma explosão ao lado abre o contêiner. Os Olheiros voam com holofotes:
//   quem fica na luz dispara o alarme. Parado, o jogador se esconde numa caixa de papelão e engana todo
//   mundo. As esteiras levam o jogador, as bombas e a caixa.
// Ato 2 — com as provas na mão, o Capataz (o guindaste da Krant) entra pela doca. Ele joga tambores,
//   inspeciona o pátio com um holofote (só a caixa salva) e liga uma esteira para puxar carga: uma
//   bomba na esteira verde vai parar nas garras dele e explode.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, MOVE_SPEED, TICK_RATE, TICK_SECONDS, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

// "#" = parede/coluna, "C" = contêiner, "o" = caixote (quebrável), "." = piso (as esteiras ficam por cima).
export const CARGO_LAYOUT = [
  "#############",
  "#...........#",
  "#..oCC.CCo..#",
  "#....o.o....#",
  "#o.CCo.oCC.o#",
  "#...........#",
  "#o.o#...#o.o#",
  "#..CC...CC..#",
  "#....o.o....#",
  "#...........#",
  "#############",
];

/** Contêineres (2 casas de largura). O conteúdo é sorteado a cada tentativa. */
export const CONTAINERS = Object.freeze([
  { id: "a1", x: 4, y: 2, color: 0 }, { id: "a2", x: 7, y: 2, color: 1 },
  { id: "b1", x: 3, y: 4, color: 2 }, { id: "b2", x: 8, y: 4, color: 0 },
  { id: "c1", x: 3, y: 7, color: 1 }, { id: "c2", x: 8, y: 7, color: 2 },
]);
export const CONTAINER_CONTENTS = Object.freeze(["proof", "proof", "proof", "wasps", "wasps", "vest"]);
/** As três provas, na ordem em que aparecem. */
export const PROOFS = Object.freeze([
  { id: "core", nameKey: "campaign.proofCore" },
  { id: "plan", nameKey: "campaign.proofPlan" },
  { id: "list", nameKey: "campaign.proofList" },
]);

/** Esteiras verticais, das linhas 2 a 8. `dir` é o sentido no ato 1 (−1 sobe, 1 desce). */
export const BELTS = Object.freeze([{ x: 2, dir: -1 }, { x: 6, dir: 1 }, { x: 10, dir: -1 }]);
export const BELT_TOP = 2;
export const BELT_BOTTOM = 8;
export const isBelt = (x, y) => y >= BELT_TOP && y <= BELT_BOTTOM && BELTS.some((belt) => belt.x === x);

export const CARGO_SPAWN = Object.freeze({ x: 1, y: 9 });
export const FORKLIFTS = Object.freeze([
  { x: 9, y: 1, dir: { x: -1, y: 0 } },
  { x: 9, y: 5, dir: { x: 1, y: 0 } },
  { x: 8, y: 9, dir: { x: 1, y: 0 } },
]);
/** Rotas dos holofotes, em casas. A terceira só entra depois da segunda prova. */
export const WATCHER_ROUTES = Object.freeze([
  [[5, 2.6], [5.4, 8.4], [1.4, 6.4], [1.4, 2]],
  [[10.8, 7.6], [7, 8.6], [7, 2.4], [10.8, 2.2]],
  [[11, 5], [1, 5]],
]);

export const CRANE_HP = 4;
/** Um degrau por golpe já levado. `load` é quanto tempo a esteira fica puxando carga. */
export const CRANE_LEVELS = Object.freeze([
  { rest: 1.4, attacks: 1, volleys: 2, barrels: 2, load: 11, parcels: 1, every: 2.4, wasps: 0, reverse: false },
  { rest: 1.2, attacks: 2, volleys: 2, barrels: 3, load: 11, parcels: 1, every: 2.1, wasps: 1, reverse: false },
  { rest: 1, attacks: 2, volleys: 3, barrels: 3, load: 12, parcels: 2, every: 2, wasps: 1, reverse: true },
  { rest: 0.8, attacks: 3, volleys: 3, barrels: 4, load: 12, parcels: 2, every: 1.8, wasps: 2, reverse: true },
]);

const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
export const ARRIVAL_SECONDS = 5.4;
export const CRANE_LANDS_AT = 3.2;
export const SECURED_SECONDS = 5;
const HINT_SECONDS = 10;
const COMBO_SECONDS = 5;
export const HIDE_SECONDS = 0.45; // parado este tempo, a caixa cobre o jogador
export const SPOT_SECONDS = 0.75; // tempo na luz até o alarme (sempre maior que o de se esconder)
export const LIGHT_RADIUS = 50;
export const ALARM_SECONDS = 9;
const MAX_REINFORCEMENTS = 3;
const FOUND_DISTANCE = 2 * TILE_SIZE;
const CONTACT_DISTANCE = 22;
const FORKLIFT_SPEED = 50;
const FORKLIFT_ALARM_SPEED = 80;
const WASP_SPEED = 66;
const WATCHER_SPEED = 58;
const WATCHER_ALARM_SPEED = 76;
const WATCHER_OFF_SECONDS = 7;
const STUN_SECONDS = 1.6;
const HIT_COOLDOWN = 0.6;
const DROP_SECONDS = 1.3;
const VEST_SECONDS = 7;
const BELT_WALK = 84; // quanto a esteira anda (px/s) com o jogador parado em cima
export const BELT_BOMB_SECONDS = 0.25; // tempo de cada casa para uma bomba na esteira
export const BARREL_WARN_SECONDS = 1;
const BARREL_SPEED = 250;
const VOLLEY_SECONDS = 1.25;
export const INSPECT_WARN_SECONDS = 2;
export const INSPECT_SECONDS = 2.2;
const INSPECT_HALF = 1.1; // meia largura do facho, em casas
const PARCEL_WARN_SECONDS = 1.1;
const PARCEL_HIT_SECONDS = 0.3;
const CRANE_SPEED = 230;
export const BELT_UP_SECONDS = 2.8;
export const BELT_DOWN_SECONDS = 1.4;
export const GRAB_SECONDS = 0.8;
const HURT_SECONDS = 2.4;
const POINTS = { forklift: 300, cargo: 100, wasp: 200, watcher: 250, container: 150, proof: 500, crane: 1500, barrel: 50, vest: 400 };

export function createCargoGrid() {
  if (CARGO_LAYOUT.length !== BOARD_HEIGHT || CARGO_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Cargo layout does not match the board size");
  }
  return CARGO_LAYOUT.join("").replaceAll("C", WALL);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const same = (a, b) => a.x === b.x && a.y === b.y;
const tileOf = ({ x, y }) => ({ x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) });
/** A casa encosta (de lado, em cima ou embaixo) no contêiner? */
export const touchesContainer = (box, { x, y }) => (y === box.y && (x === box.x - 1 || x === box.x + 2))
  || (Math.abs(y - box.y) === 1 && (x === box.x || x === box.x + 1));

export function createCargoStage(state, {
  random = Math.random, lives: startLives = START_LIVES,
  onExplosion = () => {}, onDeath = () => {}, onHide = () => {}, onSpotted = () => {}, onAlarm = () => {}, onOpen = () => {},
  onProof = () => {}, onPickup = () => {}, onKill = () => {}, onLand = () => {}, onRoar = () => {}, onBelt = () => {}, onThrow = () => {},
  onGrab = () => {}, onHit = () => {}, onLifeLost = () => {},
} = {}) {
  state.grid = createCargoGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const baseSpeed = player.moveSpeed || MOVE_SPEED;
  const spawn = { x: center(CARGO_SPAWN.x), y: center(CARGO_SPAWN.y) };
  Object.assign(player, { ...spawn, moveTarget: null });
  const maxLives = Math.max(1, startLives);

  const contents = [...CONTAINER_CONTENTS];
  for (let i = contents.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [contents[i], contents[j]] = [contents[j], contents[i]];
  }
  const containers = CONTAINERS.map((spec, index) => ({ ...spec, content: contents[index], open: false, time: 0 }));
  const items = []; // provas e colete no chão: { kind, proof, x, y, age }
  const robots = []; // empilhadeiras e vespas
  const watchers = [];
  const parcels = []; // pacotes jogados pelo Capataz: { x, y, age, hit }
  const barrels = []; // tambores: { col, y, end, age, alive }
  const popups = [];
  const belts = BELTS.map((belt) => ({ ...belt, blink: 0 }));
  const boss = {
    hp: CRANE_HP, active: false, x: center(6),
    state: "rest", // rest → barrels/inspect … → load → grab → hurt (ou rest) → rest
    time: 0, attacks: 0, kind: 0, volley: 0, belt: null, lastBelt: null, throwTime: 0, beam: null, beamDir: 1, struck: false,
  };

  let phase = "ready"; // ready → playing → (dead) → arrival → playing → secured
  let phaseTime = 0;
  let act = 1;
  let actTime = 0;
  let lives = maxLives;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let cheer = 0;
  let landed = false;
  let proofs = 0;
  let still = 0;
  let hidden = false;
  let drifting = false;
  let exposure = 0;
  let alarm = 0;
  let alarms = 0;
  let nextRobotId = 1;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.cargoBannerStage" };

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const bombOn = (x, y) => state.bombs.find((bomb) => bomb.x === x && bomb.y === y);
  const free = (x, y) => tileAt(state.grid, x, y) === EMPTY && !bombOn(x, y);
  const level = () => CRANE_LEVELS[Math.min(CRANE_HP - boss.hp, CRANE_LEVELS.length - 1)];
  const setState = (thing, next) => { thing.state = next; thing.time = 0; };
  const shielded = () => player.invincibleUntilTick > state.tick;
  const shieldPlayer = (seconds) => {
    player.invincibleUntilTick = Math.max(player.invincibleUntilTick || 0, state.tick + Math.round(seconds * TICK_RATE));
  };
  const beltAt = ({ x, y }) => (y >= BELT_TOP && y <= BELT_BOTTOM ? belts.find((belt) => belt.x === x) : undefined);
  const shuffled = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
    return copy;
  };

  // ---------------------------------------------------------------- esteiras e a caixa de papelão

  /** Aplica a esteira e o disfarce ao comando do jogador, e devolve o comando que vai para a simulação. */
  const steer = (input) => {
    const wants = Boolean(input.dx || input.dy);
    const belt = beltAt(tileOf(player));
    const push = belt?.dir || 0;
    const calm = !wants && !input.drop && !input.detonate;
    if (wants) drifting = false;
    // A caixa só cobre quem está mesmo parado (deslizar na esteira conta como parado).
    still = calm && (drifting || !player.moveTarget) ? still + TICK_SECONDS : 0;
    const wasHidden = hidden;
    hidden = player.alive && still >= HIDE_SECONDS;
    if (hidden && !wasHidden) onHide();

    player.moveSpeed = baseSpeed;
    if (!push) { if (!player.moveTarget) drifting = false; return input; }
    const at = tileOf(player);
    if (!wants) {
      const starting = !player.moveTarget;
      if (starting) drifting = isBelt(at.x, at.y + push) && free(at.x, at.y + push);
      if (!drifting) return input;
      player.moveSpeed = BELT_WALK;
      // Só começa a próxima casa quando termina esta, para parar certinho na ponta da esteira.
      return starting ? { ...input, dx: 0, dy: push } : input;
    }
    const heading = player.moveTarget ? Math.sign(player.moveTarget.y - player.y) : Math.sign(input.dx ? 0 : input.dy);
    if (heading === push) player.moveSpeed = baseSpeed + BELT_WALK * 0.7;
    else if (heading === -push) player.moveSpeed = baseSpeed * 0.6;
    return input;
  };

  const moveBomb = (bomb, x, y, seconds) => {
    Object.assign(bomb, { slideFromX: bomb.x, slideFromY: bomb.y, x, y, slideVisualTtl: seconds, slideDuration: seconds });
    // Se ela passar por baixo do jogador, ele ainda pode sair andando.
    bomb.passThroughIds = same(tileOf(player), bomb) ? [player.id] : [];
  };
  const updateBelts = () => {
    for (const bomb of state.bombs) {
      const belt = beltAt(bomb);
      if (bomb.slideDirection) bomb.slideDuration = undefined; // chutada, ela volta ao ritmo normal
      if (!belt?.dir || bomb.slideDirection || bomb.airborneTtl > 0) { bomb.beltTime = BELT_BOMB_SECONDS * 0.7; continue; }
      bomb.beltTime = (bomb.beltTime ?? BELT_BOMB_SECONDS * 0.7) + TICK_SECONDS;
      if (bomb.beltTime < BELT_BOMB_SECONDS) continue;
      const y = bomb.y + belt.dir;
      if (!isBelt(bomb.x, y) || !free(bomb.x, y)) continue;
      bomb.beltTime = 0;
      moveBomb(bomb, bomb.x, y, BELT_BOMB_SECONDS);
    }
  };

  // ---------------------------------------------------------------- empilhadeiras e vespas

  const addRobot = ({ type, x, y, dir = DIRS[0] }, { dropping = false } = {}) => {
    robots.push({
      id: nextRobotId++, type, x: center(x), y: center(y), dir: { ...dir }, target: null, alive: true, cargo: type === "forklift",
      state: dropping ? "drop" : "walk", time: 0, cool: 0,
    });
  };
  FORKLIFTS.forEach((spec) => addRobot({ type: "forklift", ...spec }));

  /** Reforço: cai numa casa livre longe do jogador. */
  const dropRobot = (type) => {
    const from = tileOf(player), spots = [];
    for (let y = 1; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) {
      if (free(x, y) && !isBelt(x, y) && Math.abs(x - from.x) + Math.abs(y - from.y) >= 5) spots.push({ x, y });
    }
    if (spots.length) addRobot({ type, ...spots[Math.floor(random() * spots.length)], dir: DIRS[Math.floor(random() * 4)] }, { dropping: true });
  };

  /** A caixa engana quem está longe; com o alarme tocando, quem está pertinho não cai nessa. */
  const fooled = (robot) => hidden && !(alarm > 0 && Math.hypot(robot.x - player.x, robot.y - player.y) < FOUND_DISTANCE);
  const canEnter = (robot, x, y) => {
    const tile = tileAt(state.grid, x, y);
    // As vespas voam por cima dos caixotes.
    if (tile !== EMPTY && !(robot.type === "wasp" && tile === CRATE)) return false;
    if (robot.type !== "wasp" && bombOn(x, y)) return false;
    return !(fooled(robot) && same({ x, y }, tileOf(player)));
  };

  /** Primeiro passo do caminho mais curto até o jogador (null se não houver). */
  const pathStep = (robot) => {
    const from = tileOf(robot), goal = tileOf(player), seen = new Set([`${from.x},${from.y}`]);
    let queue = [{ ...from, first: null }];
    while (queue.length) {
      const next = [];
      for (const spot of queue) for (const dir of DIRS) {
        const x = spot.x + dir.x, y = spot.y + dir.y, key = `${x},${y}`;
        if (seen.has(key) || !canEnter(robot, x, y)) continue;
        const first = spot.first || dir;
        if (x === goal.x && y === goal.y) return first;
        seen.add(key);
        next.push({ x, y, first });
      }
      queue = next;
    }
    return null;
  };

  const chooseTarget = (robot) => {
    const at = tileOf(robot);
    const go = (dir) => {
      robot.dir = { ...dir };
      robot.target = { x: center(at.x + dir.x), y: center(at.y + dir.y) };
    };
    // A empilhadeira empurra a bomba que estiver na frente dela.
    const ahead = { x: at.x + robot.dir.x, y: at.y + robot.dir.y }, bomb = bombOn(ahead.x, ahead.y);
    if (robot.type === "forklift" && bomb && !bomb.slideDirection && !(bomb.slideVisualTtl > 0)
      && free(ahead.x + robot.dir.x, ahead.y + robot.dir.y) && !same({ x: ahead.x + robot.dir.x, y: ahead.y + robot.dir.y }, tileOf(player))) {
      moveBomb(bomb, ahead.x + robot.dir.x, ahead.y + robot.dir.y, 0.5);
      go(robot.dir);
      return;
    }
    const hunting = !fooled(robot) && !shielded() && (robot.type === "wasp" ? random() < 0.5 : alarm > 0);
    const chase = hunting ? pathStep(robot) : null;
    if (chase) { go(chase); return; }
    const open = DIRS.filter((dir) => canEnter(robot, at.x + dir.x, at.y + dir.y));
    if (!open.length) return;
    const straight = open.find((dir) => same(dir, robot.dir));
    const turns = open.filter((dir) => !same(dir, robot.dir) && !same(dir, { x: -robot.dir.x, y: -robot.dir.y }));
    go(straight && (!turns.length || random() < 0.68) ? straight : turns.length ? turns[Math.floor(random() * turns.length)] : open[0]);
  };

  const updateRobot = (robot) => {
    robot.time += TICK_SECONDS;
    robot.cool = Math.max(0, robot.cool - TICK_SECONDS);
    if (!robot.alive) return;
    if (robot.state === "drop") { if (robot.time >= DROP_SECONDS) { setState(robot, "walk"); onLand(); } return; }
    if (robot.state === "stun") { if (robot.time >= STUN_SECONDS) setState(robot, "walk"); return; }
    if (robot.target) {
      const next = tileOf(robot.target), at = tileOf(robot);
      // Alguém pôs uma bomba (ou uma caixa muito suspeita) na frente: volta para o centro da casa.
      if (!same(next, at) && !canEnter(robot, next.x, next.y)) robot.target = { x: center(at.x), y: center(at.y) };
      const speed = robot.type === "wasp" ? WASP_SPEED : alarm > 0 ? FORKLIFT_ALARM_SPEED : FORKLIFT_SPEED;
      const dx = robot.target.x - robot.x, dy = robot.target.y - robot.y, distance = Math.abs(dx) + Math.abs(dy);
      const move = Math.min(distance, speed * TICK_SECONDS);
      robot.x += Math.sign(dx) * Math.min(Math.abs(dx), move);
      robot.y += Math.sign(dy) * Math.min(Math.abs(dy), move);
      if (distance - move > 0.01) return;
      robot.target = null;
    }
    chooseTarget(robot);
  };

  const addPoints = (points, x, y) => {
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = COMBO_SECONDS;
    score += points * combo;
    addPopup(x, y, combo > 1 ? `${points * combo} ×${combo}` : String(points));
  };
  const destroyRobot = (robot, scored = true) => {
    robot.alive = false;
    robot.time = 0;
    if (scored) addPoints(POINTS[robot.type], robot.x, robot.y - 24);
    onKill();
  };

  const updateRobots = () => {
    for (const robot of robots) {
      updateRobot(robot);
      if (!robot.alive || robot.state === "drop" || robot.cool > 0 || !state.blasts.some((blast) => same(blast, tileOf(robot)))) continue;
      if (robot.cargo) {
        // A carga na frente segura a primeira explosão.
        robot.cargo = false;
        robot.cool = HIT_COOLDOWN;
        robot.target = { x: center(tileOf(robot).x), y: center(tileOf(robot).y) };
        setState(robot, "stun");
        score += POINTS.cargo;
        addPopup(robot.x, robot.y - 24, t("campaign.cargoLoadLost"), "#ffb0a0");
        onKill();
      } else destroyRobot(robot);
    }
    for (let i = robots.length - 1; i >= 0; i -= 1) if (!robots[i].alive && robots[i].time > 0.7) robots.splice(i, 1);
  };

  // ---------------------------------------------------------------- olheiros e o alarme

  const addWatcher = (index) => {
    const route = WATCHER_ROUTES[index].map(([x, y]) => ({ x: center(x), y: center(y) }));
    watchers.push({ id: index, route, next: 1, ...route[0], state: "fly", time: 0, seeing: false });
  };
  addWatcher(0);
  addWatcher(1);

  const soundAlarm = () => {
    alarm = ALARM_SECONDS;
    alarms += 1;
    exposure = 0;
    showBanner("campaign.cargoBannerAlarm", "campaign.cargoBannerAlarmSub");
    onAlarm();
    if (alarms <= MAX_REINFORCEMENTS) dropRobot("forklift");
  };

  const updateWatchers = () => {
    let lit = false;
    for (const watcher of watchers) {
      watcher.time += TICK_SECONDS;
      watcher.seeing = false;
      if (watcher.state === "off") {
        if (watcher.time >= WATCHER_OFF_SECONDS) setState(watcher, "fly");
        continue;
      }
      if (state.blasts.some((blast) => Math.hypot(center(blast.x) - watcher.x, center(blast.y) - watcher.y) < TILE_SIZE * 0.7)) {
        setState(watcher, "off");
        addPoints(POINTS.watcher, watcher.x, watcher.y - 40);
        onKill();
        continue;
      }
      const hunting = alarm > 0 && !hidden;
      const goal = hunting ? player : watcher.route[watcher.next];
      const dx = goal.x - watcher.x, dy = goal.y - watcher.y, distance = Math.hypot(dx, dy);
      const move = Math.min(distance, (hunting ? WATCHER_ALARM_SPEED : WATCHER_SPEED) * TICK_SECONDS);
      if (distance > 0.01) { watcher.x += (dx / distance) * move; watcher.y += (dy / distance) * move; }
      if (!hunting && distance - move < 1) watcher.next = (watcher.next + 1) % watcher.route.length;
      if (player.alive && !hidden && !shielded() && Math.hypot(player.x - watcher.x, player.y - watcher.y) < LIGHT_RADIUS) { watcher.seeing = true; lit = true; }
    }
    if (alarm > 0) {
      // Fora de vista e dentro da caixa, eles desistem bem mais rápido.
      alarm = lit ? ALARM_SECONDS : Math.max(0, alarm - TICK_SECONDS * (hidden ? 2.5 : 1));
      if (!alarm) addPopup(player.x, player.y - 40, t("campaign.cargoAlarmOff"), "#7cf0c0");
      return;
    }
    if (lit) {
      if (!exposure) onSpotted();
      exposure += TICK_SECONDS / SPOT_SECONDS;
      if (exposure >= 1) soundAlarm();
    } else exposure = Math.max(0, exposure - TICK_SECONDS * 1.6);
  };

  // ---------------------------------------------------------------- contêineres e provas

  const dropSpot = (box) => {
    const around = [];
    for (let y = box.y - 1; y <= box.y + 1; y += 1) for (let x = box.x - 1; x <= box.x + 2; x += 1) {
      if (touchesContainer(box, { x, y }) && tileAt(state.grid, x, y) === EMPTY && !isBelt(x, y) && !items.some((item) => same(item, { x, y }))) around.push({ x, y });
    }
    const from = tileOf(player);
    const distance = (spot) => Math.abs(spot.x - from.x) + Math.abs(spot.y - from.y);
    return around.sort((a, b) => distance(a) - distance(b))[0];
  };

  const updateContainers = () => {
    for (const box of containers) {
      if (box.open) { box.time += TICK_SECONDS; continue; }
      if (act !== 1 || !state.blasts.some((blast) => touchesContainer(box, blast))) continue;
      const spot = dropSpot(box);
      if (!spot) continue;
      box.open = true;
      score += POINTS.container;
      onOpen();
      const x = (box.x + 1) * TILE_SIZE, y = center(box.y) - 30;
      if (box.content === "wasps") {
        addPopup(x, y, t("campaign.cargoTrap"), "#ff9a8e");
        addRobot({ type: "wasp", ...spot }, { dropping: true });
        addRobot({ type: "wasp", ...spot, dir: DIRS[1] }, { dropping: true });
        continue;
      }
      items.push({ kind: box.content, ...spot, age: 0 });
      addPopup(x, y, t(box.content === "proof" ? "campaign.cargoFoundProof" : "campaign.cargoFoundVest"), "#7cf0ff");
    }
  };

  const updateItems = () => {
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const item = items[i];
      item.age += TICK_SECONDS;
      if (item.age < 0.5 || !player.alive || !same(item, tileOf(player))) continue;
      items.splice(i, 1);
      if (item.kind === "vest") {
        score += POINTS.vest;
        shieldPlayer(VEST_SECONDS);
        addPopup(player.x, player.y - 40, t("campaign.cargoVest"), "#7cf0ff");
        onPickup();
        continue;
      }
      const proof = PROOFS[proofs];
      proofs += 1;
      cheer = 2;
      score += POINTS.proof;
      addPopup(player.x, player.y - 40, t(proof.nameKey), "#7cf0ff");
      onProof();
      if (proofs === PROOFS.length) { startArrival(); return; }
      if (proofs === PROOFS.length - 1 && watchers.length < WATCHER_ROUTES.length) {
        addWatcher(2);
        showBanner("campaign.cargoBannerWatch");
      }
    }
  };

  const startArrival = () => {
    phase = "arrival";
    phaseTime = 0;
    landed = false;
    alarm = 0;
    exposure = 0;
    state.bombs = [];
    items.length = 0;
    watchers.length = 0;
    for (const robot of robots) if (robot.alive) destroyRobot(robot, false);
    for (const belt of belts) belt.dir = 0;
    showBanner("campaign.cargoBannerProofs", "campaign.cargoBannerProofsSub");
    onRoar();
  };

  /** O jogador sai sozinho da linha da doca antes de o guindaste ocupar o lugar. */
  const leaveDock = () => {
    const start = tileOf(player);
    if (start.y > 1) return { dx: 0, dy: 0 };
    const seen = new Set([`${start.x},${start.y}`]);
    let queue = [{ ...start, first: null }];
    while (queue.length) {
      const next = [];
      for (const spot of queue) for (const dir of DIRS) {
        const x = spot.x + dir.x, y = spot.y + dir.y, key = `${x},${y}`;
        if (seen.has(key) || tileAt(state.grid, x, y) !== EMPTY) continue;
        const first = spot.first || dir;
        if (y > 1) return { dx: first.x, dy: first.y };
        seen.add(key);
        next.push({ x, y, first });
      }
      queue = next;
    }
    return { dx: 0, dy: 0 };
  };

  const landCrane = () => {
    landed = true;
    // Os contêineres são içados, os caixotes voam longe e a primeira linha vira o trilho do guindaste.
    state.grid = [...state.grid].map((tile, index) => {
      const x = index % BOARD_WIDTH, y = Math.floor(index / BOARD_WIDTH);
      if (y === 1 && x > 0 && x < BOARD_WIDTH - 1) return VOID;
      return tile === CRATE || CARGO_LAYOUT[y][x] === "C" ? EMPTY : tile;
    }).join("");
    if (tileOf(player).y < 2 || (player.moveTarget && player.moveTarget.tileY < 2)) {
      Object.assign(player, { x: center(tileOf(player).x), y: center(2), moveTarget: null, queuedDirection: null });
    }
    onLand();
    onRoar();
  };

  // ---------------------------------------------------------------- o Capataz

  const setBelts = (column, dir) => {
    for (const belt of belts) { belt.dir = belt.x === column ? dir : 0; belt.blink = 0; }
  };

  const throwBarrels = () => {
    const at = tileOf(player).x;
    // Sempre sobra pelo menos uma coluna vizinha livre para o jogador fugir.
    const sides = [at - 1, at + 1].filter((x) => x >= 1 && x <= 11);
    const keep = sides[Math.floor(random() * sides.length)];
    const others = shuffled(Array.from({ length: 11 }, (_, i) => i + 1).filter((x) => x !== at && x !== keep));
    for (const col of [at, ...others.slice(0, level().barrels - 1)]) {
      let end = 2;
      while (tileAt(state.grid, col, end + 1) === EMPTY) end += 1;
      barrels.push({ col, y: center(1), end: center(end), age: 0, alive: true });
    }
    onThrow();
  };

  const startAttack = () => {
    boss.attacks += 1;
    boss.kind += 1;
    boss.struck = false;
    if (boss.kind % 2) { boss.volley = 0; setState(boss, "barrels"); return; }
    boss.beam = null;
    boss.beamDir = random() < 0.5 ? 1 : -1;
    setState(boss, "inspect");
    showBanner("campaign.cargoBannerInspect", "campaign.cargoBannerInspectSub");
    onAlarm();
  };

  const startLoad = () => {
    const options = BELTS.map((belt) => belt.x).filter((x) => x !== boss.lastBelt);
    boss.belt = options[Math.floor(random() * options.length)];
    boss.lastBelt = boss.belt;
    boss.attacks = 0;
    boss.throwTime = 0;
    setState(boss, "load");
    setBelts(boss.belt, -1);
    onBelt();
    for (let i = robots.filter((robot) => robot.alive).length; i < level().wasps; i += 1) dropRobot("wasp");
  };

  const throwParcels = () => {
    const at = tileOf(player), spots = [];
    for (let y = 2; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) if (tileAt(state.grid, x, y) === EMPTY) spots.push({ x, y });
    // Dentro da caixa, ele não sabe onde o jogador está e joga em qualquer lugar.
    const near = spots.filter((spot) => Math.abs(spot.x - at.x) + Math.abs(spot.y - at.y) === 2);
    const picks = hidden ? shuffled(spots.filter((spot) => !same(spot, at))).slice(0, level().parcels) : [at, ...shuffled(near).slice(0, level().parcels - 1)];
    for (const spot of picks) if (!parcels.some((parcel) => same(parcel, spot))) parcels.push({ ...spot, age: 0, hit: false });
    onThrow();
  };

  const updateBoss = () => {
    boss.time += TICK_SECONDS;
    const goal = boss.belt !== null ? center(boss.belt) : ["barrels", "inspect"].includes(boss.state) ? Math.max(100, Math.min(420, player.x)) : center(6);
    if (boss.state !== "hurt") boss.x += Math.sign(goal - boss.x) * Math.min(Math.abs(goal - boss.x), CRANE_SPEED * TICK_SECONDS);

    if (boss.state === "rest") {
      if (boss.time < level().rest) return;
      if (boss.attacks < level().attacks) startAttack(); else startLoad();
    } else if (boss.state === "barrels") {
      if (boss.volley < level().volleys && boss.time >= boss.volley * VOLLEY_SECONDS) { boss.volley += 1; throwBarrels(); }
      if (boss.volley >= level().volleys && !barrels.length) setState(boss, "rest");
    } else if (boss.state === "inspect") {
      const passed = boss.time - INSPECT_WARN_SECONDS;
      if (passed < 0) return;
      if (!boss.struck) { boss.struck = true; onBelt(); }
      const p = passed / INSPECT_SECONDS;
      boss.beam = boss.beamDir > 0 ? -1.5 + p * (BOARD_WIDTH + 2) : BOARD_WIDTH + 0.5 - p * (BOARD_WIDTH + 2);
      if (p >= 1) { boss.beam = null; setState(boss, "rest"); }
    } else if (boss.state === "load") {
      const belt = belts.find((entry) => entry.x === boss.belt);
      if (level().reverse) {
        const at = boss.time % (BELT_UP_SECONDS + BELT_DOWN_SECONDS), dir = at < BELT_UP_SECONDS ? -1 : 1;
        if (dir !== belt.dir) onBelt();
        belt.dir = dir;
        belt.blink = dir < 0 && at > BELT_UP_SECONDS - 0.6 ? 1 : 0;
      }
      const bomb = state.bombs.find((entry) => entry.x === boss.belt && entry.y === BELT_TOP && !(entry.slideVisualTtl > 0) && !(entry.airborneTtl > 0));
      if (bomb && Math.abs(boss.x - center(boss.belt)) < 4) {
        // Ele pegou a carga errada.
        state.bombs = state.bombs.filter((entry) => entry !== bomb);
        cheer = 2;
        addPopup(boss.x, 104, t("campaign.cargoGrabbed"), "#7cf0ff");
        setBelts(null, 0);
        setState(boss, "grab");
        onGrab();
        return;
      }
      boss.throwTime += TICK_SECONDS;
      if (boss.throwTime >= level().every) { boss.throwTime = 0; throwParcels(); }
      if (boss.time >= level().load) { setBelts(null, 0); boss.belt = null; setState(boss, "rest"); }
    } else if (boss.state === "grab") {
      if (boss.time < GRAB_SECONDS) return;
      boss.belt = null;
      boss.hp -= 1;
      score += POINTS.crane;
      addPopup(boss.x, 100, String(POINTS.crane), "#ffe14d");
      parcels.length = 0;
      barrels.length = 0;
      setState(boss, "hurt");
      onExplosion();
      onHit();
      if (boss.hp <= 0) {
        phase = "secured";
        phaseTime = 0;
        state.bombs = [];
        for (const robot of robots) if (robot.alive) destroyRobot(robot, false);
        onRoar();
        showBanner("campaign.cargoBannerDone", "campaign.cargoBannerDoneSub");
      }
    } else if (boss.time >= HURT_SECONDS) setState(boss, "rest");
  };

  const updateThrown = () => {
    for (let i = parcels.length - 1; i >= 0; i -= 1) {
      const parcel = parcels[i];
      parcel.age += TICK_SECONDS;
      if (!parcel.hit && parcel.age >= PARCEL_WARN_SECONDS) { parcel.hit = true; onLand(); }
      if (parcel.age >= PARCEL_WARN_SECONDS + PARCEL_HIT_SECONDS) parcels.splice(i, 1);
    }
    for (let i = barrels.length - 1; i >= 0; i -= 1) {
      const barrel = barrels[i];
      barrel.age += TICK_SECONDS;
      if (!barrel.alive) { if (barrel.age > 0.35) barrels.splice(i, 1); continue; }
      if (barrel.age < BARREL_WARN_SECONDS) continue;
      barrel.y = Math.min(barrel.end, barrel.y + BARREL_SPEED * TICK_SECONDS);
      const blown = state.blasts.some((blast) => same(blast, tileOf({ x: center(barrel.col), y: barrel.y })));
      if (blown) { score += POINTS.barrel; addPopup(center(barrel.col), barrel.y - 20, String(POINTS.barrel)); }
      if (blown || barrel.y >= barrel.end) { barrel.alive = false; barrel.age = 0; }
    }
  };

  // ---------------------------------------------------------------- perigo para o jogador

  const playerHit = () => {
    if (!player.alive || shielded()) return false;
    const at = tileOf(player);
    if (robots.some((robot) => robot.alive && !["drop", "stun"].includes(robot.state) && !fooled(robot) && Math.hypot(robot.x - player.x, robot.y - player.y) < CONTACT_DISTANCE)) return true;
    if (parcels.some((parcel) => parcel.hit && same(parcel, at))) return true;
    if (barrels.some((barrel) => barrel.alive && barrel.age >= BARREL_WARN_SECONDS && Math.abs(center(barrel.col) - player.x) < 24 && Math.abs(barrel.y - player.y) < 24)) return true;
    if (!boss.active) return false;
    if (boss.state === "inspect" && boss.beam !== null) return !hidden && Math.abs(boss.beam - (player.x / TILE_SIZE - 0.5)) < INSPECT_HALF;
    // As garras ficam abertas em cima da ponta da esteira.
    return boss.state === "load" && at.x === boss.belt && at.y === BELT_TOP && Math.abs(boss.x - center(boss.belt)) < 4;
  };

  const respawn = () => {
    Object.assign(player, { ...spawn, alive: true, moveTarget: null, queuedDirection: null });
    parcels.length = 0;
    barrels.length = 0;
    alarm = 0;
    exposure = 0;
    still = 0;
    hidden = false;
    drifting = false;
    // Ninguém fica esperando na janela por onde o jogador entra.
    for (const robot of robots) if (robot.alive && robot.state !== "drop" && Math.hypot(robot.x - spawn.x, robot.y - spawn.y) < 4 * TILE_SIZE) {
      const at = tileOf(robot);
      robot.target = { x: center(at.x), y: center(at.y) };
      setState(robot, "stun");
    }
    for (const watcher of watchers) Object.assign(watcher, { ...watcher.route[0], next: 1 });
    if (boss.active) { setBelts(null, 0); Object.assign(boss, { state: "rest", time: 0, attacks: 0, belt: null, beam: null }); }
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

  /** Avança um tick da fase. Devolve "win" ou "defeat" quando ela acaba. */
  const tick = (input) => {
    advanceTimers();
    const calmInput = { ...input, drop: false, detonate: false, special: false };
    if (phase === "ready") {
      if (phaseTime >= READY_SECONDS) { phase = "playing"; phaseTime = 0; showBanner("campaign.bannerGo"); }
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
    if (phase === "arrival") {
      // A doca treme, os portões sobem e o Capataz entra pelo trilho.
      shieldPlayer(1.5);
      hidden = false;
      still = 0;
      player.moveSpeed = baseSpeed;
      step(state, { [player.id]: landed ? calmInput : { ...calmInput, ...leaveDock() } });
      updateRobots();
      if (!landed && phaseTime >= CRANE_LANDS_AT) landCrane();
      if (phaseTime >= ARRIVAL_SECONDS) {
        phase = "playing";
        phaseTime = 0;
        act = 2;
        actTime = 0;
        boss.active = true;
        setState(boss, "rest");
        showBanner("campaign.cargoBossName", "campaign.cargoBannerAct2Sub");
      }
      return null;
    }
    if (phase === "secured") {
      const before = Math.floor((phaseTime - TICK_SECONDS) / 0.35);
      if (phaseTime < 1.8 && Math.floor(phaseTime / 0.35) > before) onExplosion();
      shieldPlayer(1);
      cheer = 1;
      hidden = false;
      boss.time += TICK_SECONDS;
      player.moveSpeed = baseSpeed;
      step(state, { [player.id]: calmInput });
      updateRobots();
      return phaseTime >= SECURED_SECONDS ? "win" : null;
    }

    actTime += TICK_SECONDS;
    const before = new Set(state.blasts.map((blast) => `${blast.x},${blast.y}`));
    step(state, { [player.id]: steer(input) });
    if (state.blasts.some((blast) => !before.has(`${blast.x},${blast.y}`))) onExplosion();
    updateBelts();
    updateRobots();
    updateContainers();
    if (act === 1) { updateWatchers(); updateItems(); } else { updateThrown(); updateBoss(); }
    if (phase !== "playing") { player.alive = true; return null; }
    if (playerHit()) player.alive = false;
    if (!player.alive) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      hidden = false;
      onDeath();
      if (lives > 0) onLifeLost(lives);
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
    }
    return null;
  };

  const view = () => ({
    act, phase, phaseTime, cheer: cheer > 0, proofs, landed, hidden, exposure, alarm,
    hiding: still > 0.12 && !hidden ? Math.min(1, still / HIDE_SECONDS) : 0,
    containers: containers.map((box) => ({ ...box, lift: landed ? (phase === "arrival" ? phaseTime - CRANE_LANDS_AT : 9) : 0 })),
    items: items.map((item) => ({ ...item })),
    belts: belts.map((belt) => ({ ...belt })),
    robots: robots.map((robot) => ({ ...robot, warn: robot.state === "drop" ? robot.time / DROP_SECONDS : 0 })),
    watchers: watchers.map((watcher) => ({ ...watcher })),
    parcels: parcels.map((parcel) => ({ ...parcel, warn: Math.min(1, parcel.age / PARCEL_WARN_SECONDS) })),
    barrels: barrels.map((barrel) => ({ ...barrel, warn: barrel.alive ? Math.min(1, barrel.age / BARREL_WARN_SECONDS) : 0 })),
    boss: {
      ...boss, maxHp: CRANE_HP, visible: boss.active || phase === "secured" || (phase === "arrival" && phaseTime > CRANE_LANDS_AT - 1.2),
      enter: phase === "arrival" ? Math.max(0, Math.min(1, (CRANE_LANDS_AT - phaseTime) / 1.2)) : 0,
      warnRatio: boss.state === "inspect" ? Math.min(1, boss.time / INSPECT_WARN_SECONDS) : 0,
    },
    bombs: state.bombs, blasts: state.blasts,
    player: { x: player.x, y: player.y, alive: player.alive },
  });

  /** Placar arcade na faixa de cima, dica, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(8,14,26,.9)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = alarm > 0 && Math.floor(alarm * 5) % 2 ? "#ff4a5a" : "#4fd6c0";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    for (let i = 0; i < maxLives; i += 1) drawHeart(context, 112 + i * 16, 12, i < lives);
    if (alarm > 0) {
      context.fillStyle = Math.floor(alarm * 5) % 2 ? "#ff4a5a" : "#ffd0c8";
      context.fillText(`${t("campaign.cargoHudAlarm")} ${Math.ceil(alarm)}`, 184, 18);
    } else if (hidden) {
      context.fillStyle = "#7cf0c0";
      context.fillText(t("campaign.cargoHudHidden"), 184, 18);
    }
    context.textAlign = "right";
    if (act === 1) {
      context.fillStyle = proofs === PROOFS.length ? "#7cf0ff" : "#ffe073";
      context.fillText(t("campaign.cargoHudProofs", { count: proofs, total: PROOFS.length }), width - 14, 18);
    } else {
      const barWidth = 92, left = width - 14 - barWidth;
      context.fillStyle = "#ffb0a0";
      context.fillText(t("campaign.cargoBossName"), left - 8, 18);
      context.fillStyle = "#05070d";
      context.fillRect(left - 2, 11, barWidth + 4, 14);
      for (let i = 0; i < CRANE_HP; i += 1) {
        context.fillStyle = i < boss.hp ? (boss.hp === 1 ? "#ff6b8b" : "#ffc23d") : "#24303f";
        context.fillRect(left + i * (barWidth / CRANE_HP), 13, barWidth / CRANE_HP - 2, 10);
      }
    }

    if (phase === "playing" && actTime < HINT_SECONDS && banner.time > 1) {
      context.globalAlpha = Math.min(1, (HINT_SECONDS - actTime) * 2);
      context.fillStyle = "rgba(8,14,26,.9)";
      context.fillRect(6, height - 28, width - 12, 20);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t(act === 2 ? "campaign.cargoHint3" : actTime < HINT_SECONDS / 2 ? "campaign.cargoHint1" : "campaign.cargoHint2"), width / 2, height - 18);
      context.globalAlpha = 1;
      context.font = "700 10px Silkscreen, monospace";
    }

    context.textAlign = "center";
    for (const popup of popups) {
      const half = context.measureText(popup.text).width / 2 + 6;
      const x = Math.max(half, Math.min(width - half, popup.x));
      const y = Math.max(42, popup.y - popup.age * 24);
      context.globalAlpha = Math.max(0, 1 - popup.age / 1.4);
      context.fillStyle = "#05070d";
      context.fillText(popup.text, x + 1, y + 1);
      context.fillStyle = popup.color;
      context.fillText(popup.text, x, y);
    }
    context.globalAlpha = 1;
    drawBanner(context, width, height);
    context.restore();
  };

  const BANNER_SECONDS = {
    "campaign.bannerReady": READY_SECONDS,
    "campaign.cargoBannerProofs": 2.6,
    "campaign.cargoBossName": 1.8,
    "campaign.cargoBannerInspect": INSPECT_WARN_SECONDS - 0.2,
    "campaign.cargoBannerDone": SECURED_SECONDS,
    "campaign.bannerGameOver": RESPAWN_SECONDS + 1,
  };
  const BAD_BANNERS = ["campaign.bannerGameOver", "campaign.bannerOuch", "campaign.cargoBannerAlarm", "campaign.cargoBannerWatch", "campaign.cargoBannerInspect", "campaign.cargoBossName"];
  const drawBanner = (context, width, height) => {
    const duration = BANNER_SECONDS[banner.key] || 1.3;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    const bandHeight = banner.sub ? 62 : 44;
    // Avisos no meio da ação ficam embaixo, para não tapar o jogador nem o guindaste.
    const midY = ["campaign.bannerReady", "campaign.bannerGo", "campaign.bannerOuch", "campaign.bannerGameOver"].includes(banner.key) ? height / 2 - 10 : height - 70;
    context.globalAlpha = Math.min(enter, leave) * (midY > height / 2 ? 0.92 : 1);
    context.fillStyle = "rgba(8,14,26,.9)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    // Bordas de fita adesiva "FRÁGIL".
    for (const y of [midY - bandHeight / 2, midY + bandHeight / 2 - 4]) for (let x = 0; x < width; x += 16) {
      context.fillStyle = (x / 16) % 2 ? "#d9a566" : "#c0313f";
      context.fillRect(x, y, 16, 4);
    }
    context.textAlign = "center";
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#7cf0e0";
      context.fillText(t(banner.sub), width / 2, midY - 14);
    }
    context.font = "700 20px Silkscreen, monospace";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    const scale = 0.6 + enter * 0.4;
    context.translate(width / 2, midY + (banner.sub ? 8 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#05070d";
    context.fillText(t(banner.key), 2, 2);
    context.fillStyle = BAD_BANNERS.includes(banner.key) ? (blink ? "#ff6b6b" : "#ffd0c8") : (blink ? "#fff6a8" : "#7cf0e0");
    context.fillText(t(banner.key), 0, 0);
  };

  return {
    tick, view, drawOverlay, containers, items, robots, watchers, parcels, barrels, belts, boss,
    get act() { return act; },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
    get proofs() { return proofs; },
    get hidden() { return hidden; },
    get landed() { return landed; },
    get alarm() { return alarm; },
  };
}
