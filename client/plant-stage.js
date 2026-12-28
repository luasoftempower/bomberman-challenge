// Missão principal 1, "Apagão na Usina", dentro da Usina Raivolt.
// Ato 1 — a usina está no escuro: os robôs de Krant prenderam garras de dreno nos quatro geradores.
//   Duas explosões ao lado de um gerador arrancam a garra: ele liga, a luz do setor volta e os robôs
//   dali ficam atordoados. Os Vigias avançam em linha reta quando o farol deles pega o jogador; as
//   Bobinas param, carregam e soltam um choque em cruz.
// Ato 2 — com os quatro geradores ligados o reator acorda, e o Mega Dreno cai do teto em cima dele.
//   Ele varre a sala com uma cerca elétrica (que sempre tem duas passagens), eletrifica setores
//   inteiros (a luz pisca antes) e se liga a um gerador para sugar energia. Uma explosão ao lado
//   do gerador ligado a ele manda a sobrecarga de volta pelo cabo.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

// "#" = parede/transformador, "G" = gerador, "x" = reator, "o" = caixa da Krant (quebrável), "." = piso.
export const PLANT_LAYOUT = [
  "#############",
  "#...o.o.o...#",
  "#.GG.o.o.GG.#",
  "#..o.....o..#",
  "#o#.oxxxo.#o#",
  "#...oxxxo...#",
  "#o#.oxxxo.#o#",
  "#..o.....o..#",
  "#.GG.o.o.GG.#",
  "#...o.o.o...#",
  "#############",
];

/** Geradores (2 casas de largura): cada um acende o seu setor da sala. */
export const GENERATORS = Object.freeze([
  { id: "nw", x: 2, y: 2, nameKey: "campaign.genOne" },
  { id: "ne", x: 9, y: 2, nameKey: "campaign.genTwo" },
  { id: "sw", x: 2, y: 8, nameKey: "campaign.genThree" },
  { id: "se", x: 9, y: 8, nameKey: "campaign.genFour" },
]);
const OPPOSITE = { nw: "se", se: "nw", ne: "sw", sw: "ne" };
/** Setor de uma casa. O corredor central (coluna 6 e linha 5) não é de nenhum: ali o choque não chega. */
export const sectorOf = (x, y) => (x === 6 || y === 5 ? null : `${y < 5 ? "n" : "s"}${x < 6 ? "w" : "e"}`);

export const PLANT_ROBOTS = Object.freeze([
  { type: "sentry", x: 11, y: 1, dir: { x: 0, y: 1 } },
  { type: "sentry", x: 1, y: 9, dir: { x: 1, y: 0 } },
  { type: "sentry", x: 6, y: 3, dir: { x: 1, y: 0 } },
  { type: "coil", x: 10, y: 5, dir: { x: 1, y: 0 } },
  { type: "coil", x: 11, y: 9, dir: { x: -1, y: 0 } },
]);

export const CLAMP_HP = 2;
export const DRAINER_HP = 4;
/** Um degrau por golpe já levado. `plug` é quanto tempo ele fica ligado a um gerador. */
export const DRAINER_LEVELS = Object.freeze([
  { rest: 1.5, attacks: 1, plug: 9, debris: 2.4, pieces: 1, robots: 0 },
  { rest: 1.2, attacks: 2, plug: 8.5, debris: 2.1, pieces: 2, robots: 0 },
  { rest: 1, attacks: 2, plug: 8, debris: 1.9, pieces: 2, robots: 1 },
  { rest: 0.8, attacks: 3, plug: 7.5, debris: 1.7, pieces: 3, robots: 1 },
]);

const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
export const AWAKEN_SECONDS = 5;
export const LANDING_AT = 3.2; // quando o Mega Dreno bate no reator
export const RESTORED_SECONDS = 5;
const HINT_SECONDS = 9;
const COMBO_SECONDS = 5;
const CONTACT_DISTANCE = 22;
const HIT_COOLDOWN = 0.6;
const SIGHT_TILES = 4;
const SENTRY_SPEED = 48;
const DASH_SPEED = 168;
const COIL_SPEED = 56;
export const ALERT_SECONDS = 0.6;
const DIZZY_SECONDS = 1.3;
const STUN_SECONDS = 3.5;
const DROP_SECONDS = 1.3;
export const CHARGE_SECONDS = 1.1;
const DISCHARGE_SECONDS = 0.45;
export const SWEEP_WARN_SECONDS = 2.4;
const SWEEP_SPEED = 3.6; // casas por segundo
export const SECTOR_WARN_SECONDS = 2.8;
const SECTOR_STRIKE_SECONDS = 0.6;
const DEBRIS_WARN_SECONDS = 1.2;
const DEBRIS_HIT_SECONDS = 0.3;
const OVERLOAD_SECONDS = 0.8;
const HURT_SECONDS = 2.2;
const POINTS = { sentry: 200, coil: 300, clamp: 150, generator: 500, drainer: 1500 };

export function createPlantGrid() {
  if (PLANT_LAYOUT.length !== BOARD_HEIGHT || PLANT_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Plant layout does not match the board size");
  }
  return PLANT_LAYOUT.join("").replaceAll("G", WALL);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const same = (a, b) => a.x === b.x && a.y === b.y;
const tileOf = ({ x, y }) => ({ x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) });
/** A casa encosta (de lado, em cima ou embaixo) num gerador? */
export const touchesGenerator = (gen, { x, y }) => (y === gen.y && (x === gen.x - 1 || x === gen.x + 2))
  || (Math.abs(y - gen.y) === 1 && (x === gen.x || x === gen.x + 1));

export function createPlantStage(state, {
  random = Math.random, lives: startLives = START_LIVES,
  onExplosion = () => {}, onDeath = () => {}, onClamp = () => {}, onPower = () => {}, onAlert = () => {}, onZap = () => {},
  onKill = () => {}, onLand = () => {}, onRoar = () => {}, onHit = () => {}, onLifeLost = () => {},
} = {}) {
  state.grid = createPlantGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const spawn = { x: player.x, y: player.y };
  const maxLives = Math.max(1, startLives);

  const generators = GENERATORS.map((spec) => ({ ...spec, hp: CLAMP_HP, on: false, power: 0, cool: 0, flash: 0 }));
  const robots = [];
  const debris = []; // placas que caem do teto: { x, y, age, hit }
  const popups = [];
  const boss = {
    hp: DRAINER_HP, active: false,
    state: "rest", // rest → sweep/sector … → plug → overload → hurt (ou unplug) → rest
    time: 0, attacks: 0, kind: 0, sweep: null, sectors: [], struck: false, plug: null, lastPlug: null, debris: 0,
  };

  let phase = "ready"; // ready → playing → (dead) → awaken → playing → restored
  let phaseTime = 0;
  let act = 1;
  let actTime = 0;
  let lives = maxLives;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let cheer = 0;
  let reinforced = false;
  let landed = false;
  let nextRobotId = 1;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.plantBannerStage" };

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const bombOn = (x, y) => state.bombs.some((bomb) => bomb.x === x && bomb.y === y);
  const free = (x, y) => tileAt(state.grid, x, y) === EMPTY && !bombOn(x, y);
  const level = () => DRAINER_LEVELS[Math.min(DRAINER_HP - boss.hp, DRAINER_LEVELS.length - 1)];
  const setState = (thing, next) => { thing.state = next; thing.time = 0; };
  const shieldPlayer = (seconds) => {
    player.invincibleUntilTick = Math.max(player.invincibleUntilTick || 0, state.tick + Math.round(seconds * TICK_RATE));
  };

  // ---------------------------------------------------------------- robôs

  const addRobot = ({ type, x, y, dir = DIRS[0] }, dropping = false) => {
    robots.push({
      id: nextRobotId++, type, x: center(x), y: center(y), dir: { ...dir }, target: null, alive: true,
      state: dropping ? "drop" : "walk", time: 0, wait: 2 + random() * 1.4, dash: 0,
    });
  };
  PLANT_ROBOTS.forEach((spec) => addRobot(spec));

  /** Reforço de Krant: cai do teto numa casa livre longe do jogador. */
  const dropRobot = (type) => {
    const from = tileOf(player);
    const spots = [];
    for (let y = 1; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) {
      if (free(x, y) && Math.abs(x - from.x) + Math.abs(y - from.y) >= 6) spots.push({ x, y });
    }
    if (spots.length) addRobot({ type, ...spots[Math.floor(random() * spots.length)], dir: DIRS[Math.floor(random() * 4)] }, true);
  };

  /** Casas iluminadas pelo farol de um Vigia (o farol não atravessa caixas, paredes nem bombas). */
  const sightOf = (robot) => {
    const at = tileOf(robot), tiles = [];
    for (let i = 1; i <= SIGHT_TILES; i += 1) {
      const tile = { x: at.x + robot.dir.x * i, y: at.y + robot.dir.y * i };
      if (!free(tile.x, tile.y)) break;
      tiles.push(tile);
    }
    return tiles;
  };
  /** Casas do choque em cruz de uma Bobina. */
  const crossOf = (robot) => {
    const at = tileOf(robot);
    return [at, ...DIRS.map((dir) => ({ x: at.x + dir.x, y: at.y + dir.y })).filter(({ x, y }) => tileAt(state.grid, x, y) === EMPTY)];
  };

  const chooseTarget = (robot) => {
    const at = tileOf(robot);
    const open = DIRS.filter((dir) => free(at.x + dir.x, at.y + dir.y));
    if (!open.length) return false;
    const ahead = open.find((dir) => same(dir, robot.dir));
    const turns = open.filter((dir) => !same(dir, robot.dir) && !same(dir, { x: -robot.dir.x, y: -robot.dir.y }));
    const pick = ahead && (!turns.length || random() < 0.68) ? ahead : turns.length ? turns[Math.floor(random() * turns.length)] : open[0];
    robot.dir = { ...pick };
    robot.target = { x: center(at.x + pick.x), y: center(at.y + pick.y) };
    return true;
  };

  /** Anda até o alvo; devolve true quando chega ao centro da casa. */
  const advance = (robot, speed) => {
    const dx = robot.target.x - robot.x, dy = robot.target.y - robot.y, distance = Math.abs(dx) + Math.abs(dy);
    const move = Math.min(distance, speed * TICK_SECONDS);
    robot.x += Math.sign(dx) * Math.min(Math.abs(dx), move);
    robot.y += Math.sign(dy) * Math.min(Math.abs(dy), move);
    if (distance - move > 0.01) return false;
    robot.target = null;
    return true;
  };
  /** Alguém pôs uma bomba na frente: volta para o centro da casa onde está. */
  const recheck = (robot) => {
    if (!robot.target) return;
    const next = tileOf(robot.target), at = tileOf(robot);
    if (!same(next, at) && !free(next.x, next.y)) robot.target = { x: center(at.x), y: center(at.y) };
  };

  const updateRobot = (robot) => {
    robot.time += TICK_SECONDS;
    if (!robot.alive) return;
    if (robot.state === "drop") { if (robot.time >= DROP_SECONDS) { setState(robot, "walk"); onLand(); } return; }
    if (robot.state === "stun") { if (robot.time >= STUN_SECONDS) setState(robot, "walk"); return; }
    if (robot.state === "dizzy") {
      if (robot.time >= DIZZY_SECONDS) { robot.dir = { x: -robot.dir.x, y: -robot.dir.y }; setState(robot, "walk"); }
      return;
    }
    if (robot.state === "alert") {
      if (robot.time >= ALERT_SECONDS) { robot.dash = SIGHT_TILES + 1; setState(robot, "dash"); }
      return;
    }
    recheck(robot);
    if (robot.state === "dash") {
      if (robot.target && !advance(robot, DASH_SPEED)) return;
      const at = tileOf(robot);
      if (robot.dash > 0 && free(at.x + robot.dir.x, at.y + robot.dir.y)) {
        robot.dash -= 1;
        robot.target = { x: center(at.x + robot.dir.x), y: center(at.y + robot.dir.y) };
      } else setState(robot, "dizzy");
      return;
    }
    if (robot.state === "charge") {
      if (robot.time >= CHARGE_SECONDS) { setState(robot, "discharge"); onZap(); }
      return;
    }
    if (robot.state === "discharge") {
      if (robot.time >= DISCHARGE_SECONDS) { robot.wait = 2.2 + random() * 1.6; setState(robot, "walk"); }
      return;
    }
    // walk
    if (robot.type === "sentry" && player.alive && player.invincibleUntilTick <= state.tick && sightOf(robot).some((tile) => same(tile, tileOf(player)))) {
      setState(robot, "alert");
      onAlert();
      return;
    }
    if (robot.target && !advance(robot, robot.type === "sentry" ? SENTRY_SPEED : COIL_SPEED)) return;
    if (robot.type === "coil" && robot.time >= robot.wait) { setState(robot, "charge"); return; }
    chooseTarget(robot);
  };

  const destroyRobot = (robot, chained = true) => {
    robot.alive = false;
    robot.time = 0;
    if (chained) { combo = comboTime > 0 ? combo + 1 : 1; comboTime = COMBO_SECONDS; }
    const points = POINTS[robot.type] * (chained ? combo : 1);
    score += points;
    addPopup(robot.x, robot.y - 24, chained && combo > 1 ? `${points} ×${combo}` : String(points));
    onKill();
  };

  const updateRobots = () => {
    for (const robot of robots) {
      updateRobot(robot);
      if (robot.alive && robot.state !== "drop" && state.blasts.some((blast) => same(blast, tileOf(robot)))) destroyRobot(robot);
    }
    for (let i = robots.length - 1; i >= 0; i -= 1) if (!robots[i].alive && robots[i].time > 0.7) robots.splice(i, 1);
  };

  // ---------------------------------------------------------------- geradores

  const blastTouches = (gen) => state.blasts.some((blast) => touchesGenerator(gen, blast));
  const genCenter = (gen) => ({ x: (gen.x + 1) * TILE_SIZE, y: center(gen.y) });

  const updateGenerators = () => {
    for (const gen of generators) {
      gen.cool = Math.max(0, gen.cool - TICK_SECONDS);
      gen.flash = Math.max(0, gen.flash - TICK_SECONDS);
      if (act !== 1 || gen.on || gen.cool > 0 || !blastTouches(gen)) continue;
      const at = genCenter(gen);
      gen.hp -= 1;
      gen.cool = HIT_COOLDOWN;
      gen.flash = 0.35;
      if (gen.hp > 0) {
        score += POINTS.clamp;
        addPopup(at.x, at.y - 30, t("campaign.plantClampHit"), "#ffb0a0");
        onClamp();
        continue;
      }
      gen.on = true;
      cheer = 2;
      score += POINTS.generator;
      const count = generators.filter((other) => other.on).length;
      addPopup(at.x, at.y - 30, t("campaign.plantGenOn", { count, total: generators.length }), "#7cf0ff");
      onPower();
      for (const robot of robots) {
        const tile = tileOf(robot);
        if (!robot.alive || robot.state === "drop" || sectorOf(tile.x, tile.y) !== gen.id) continue;
        robot.target = { x: center(tile.x), y: center(tile.y) };
        setState(robot, "stun");
      }
      if (count === 2 && !reinforced) {
        reinforced = true;
        dropRobot("sentry");
        dropRobot("coil");
        showBanner("campaign.plantBannerBackup");
      }
      if (count === generators.length) startAwaken();
    }
  };

  const updatePower = () => {
    for (const gen of generators) if (gen.on) gen.power = Math.min(1, gen.power + TICK_SECONDS / 0.8);
  };

  const startAwaken = () => {
    phase = "awaken";
    phaseTime = 0;
    landed = false;
    state.bombs = [];
    for (const robot of robots) if (robot.alive) destroyRobot(robot, false);
    showBanner("campaign.plantBannerPower", "campaign.plantBannerPowerSub");
  };

  // ---------------------------------------------------------------- Mega Dreno

  const addDebris = (tile) => { if (!debris.some((piece) => same(piece, tile))) debris.push({ ...tile, age: 0, hit: false }); };
  const shakeCeiling = () => {
    const at = tileOf(player);
    addDebris(at);
    const near = [];
    for (let y = at.y - 2; y <= at.y + 2; y += 1) for (let x = at.x - 2; x <= at.x + 2; x += 1) {
      if (tileAt(state.grid, x, y) === EMPTY && !same({ x, y }, at)) near.push({ x, y });
    }
    // Sempre sobra ao menos uma casa vizinha livre para escapar.
    const exits = DIRS.map((dir) => ({ x: at.x + dir.x, y: at.y + dir.y })).filter((spot) => free(spot.x, spot.y));
    const keep = exits[Math.floor(random() * exits.length)];
    const pool = near.filter((spot) => !keep || !same(spot, keep));
    for (let i = 1; i < level().pieces && pool.length; i += 1) addDebris(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  };

  const startAttack = () => {
    boss.attacks += 1;
    boss.kind += 1;
    boss.struck = false;
    if (boss.kind % 2) {
      // Cerca elétrica: uma passagem na parte de cima da sala e outra na de baixo.
      boss.sweep = { dir: random() < 0.5 ? 1 : -1, gaps: [random() < 0.5 ? 1 : 3, random() < 0.5 ? 7 : 9], column: null };
      setState(boss, "sweep");
      return;
    }
    const at = tileOf(player);
    const first = sectorOf(at.x, at.y) || GENERATORS[Math.floor(random() * GENERATORS.length)].id;
    // Nunca dois setores vizinhos: há sempre um lado seguro para correr.
    boss.sectors = level().attacks > 1 ? [first, OPPOSITE[first]] : [first];
    setState(boss, "sector");
    onAlert();
  };

  const startPlug = () => {
    const at = tileOf(player);
    const distance = (gen) => Math.abs(gen.x + 0.5 - at.x) + Math.abs(gen.y - at.y);
    // Escolhe um dos dois mais próximos do jogador (sem repetir), para dar tempo de chegar.
    const near = generators.filter((gen) => gen.id !== boss.lastPlug).sort((a, b) => distance(a) - distance(b)).slice(0, 2);
    boss.plug = near[Math.floor(random() * near.length)].id;
    boss.lastPlug = boss.plug;
    boss.attacks = 0;
    boss.debris = 0;
    if (robots.filter((robot) => robot.alive).length < level().robots) dropRobot("coil");
    setState(boss, "plug");
    onRoar();
  };

  const updateBoss = () => {
    boss.time += TICK_SECONDS;
    if (boss.state === "rest") {
      if (boss.time < level().rest) return;
      if (boss.attacks < level().attacks) startAttack(); else startPlug();
    } else if (boss.state === "sweep") {
      const passed = (boss.time - SWEEP_WARN_SECONDS) * SWEEP_SPEED;
      if (passed < 0) return;
      if (!boss.struck) { boss.struck = true; onZap(); }
      boss.sweep.column = boss.sweep.dir > 0 ? passed + 0.5 : BOARD_WIDTH - 1.5 - passed;
      if (passed > BOARD_WIDTH - 1) { boss.sweep = null; setState(boss, "rest"); }
    } else if (boss.state === "sector") {
      if (!boss.struck && boss.time >= SECTOR_WARN_SECONDS) { boss.struck = true; onZap(); }
      if (boss.time >= SECTOR_WARN_SECONDS + SECTOR_STRIKE_SECONDS) { boss.sectors = []; setState(boss, "rest"); }
    } else if (boss.state === "plug") {
      const gen = generators.find((entry) => entry.id === boss.plug);
      if (blastTouches(gen)) {
        gen.flash = 0.35;
        cheer = 2;
        addPopup(genCenter(gen).x, genCenter(gen).y - 30, t("campaign.plantOverload"), "#7cf0ff");
        setState(boss, "overload");
        onPower();
        return;
      }
      boss.debris += TICK_SECONDS;
      if (boss.debris >= level().debris) { boss.debris = 0; shakeCeiling(); }
      if (boss.time >= level().plug) { boss.plug = null; setState(boss, "rest"); }
    } else if (boss.state === "overload") {
      if (boss.time < OVERLOAD_SECONDS) return;
      boss.plug = null;
      boss.hp -= 1;
      score += POINTS.drainer;
      addPopup(center(6), center(4) - 20, String(POINTS.drainer), "#ffe14d");
      debris.length = 0;
      onExplosion();
      onHit();
      setState(boss, "hurt");
      if (boss.hp <= 0) {
        phase = "restored";
        phaseTime = 0;
        state.bombs = [];
        for (const robot of robots) if (robot.alive) destroyRobot(robot, false);
        onRoar();
        showBanner("campaign.plantBannerDone", "campaign.plantBannerDoneSub");
      }
    } else if (boss.time >= HURT_SECONDS) setState(boss, "rest");
  };

  const updateDebris = () => {
    for (let i = debris.length - 1; i >= 0; i -= 1) {
      debris[i].age += TICK_SECONDS;
      if (!debris[i].hit && debris[i].age >= DEBRIS_WARN_SECONDS) { debris[i].hit = true; onLand(); }
      if (debris[i].age >= DEBRIS_WARN_SECONDS + DEBRIS_HIT_SECONDS) debris.splice(i, 1);
    }
  };

  // ---------------------------------------------------------------- perigo para o jogador

  const playerHit = () => {
    if (!player.alive || player.invincibleUntilTick > state.tick) return false;
    const at = tileOf(player);
    if (robots.some((robot) => robot.alive && !["drop", "stun", "dizzy"].includes(robot.state) && Math.hypot(robot.x - player.x, robot.y - player.y) < CONTACT_DISTANCE)) return true;
    if (robots.some((robot) => robot.alive && robot.state === "discharge" && crossOf(robot).some((tile) => same(tile, at)))) return true;
    if (debris.some((piece) => piece.hit && same(piece, at))) return true;
    if (!boss.active) return false;
    if (boss.state === "sweep" && boss.sweep.column !== null) return !boss.sweep.gaps.includes(at.y) && Math.abs(boss.sweep.column - (player.x / TILE_SIZE - 0.5)) < 0.42;
    return boss.state === "sector" && boss.struck && boss.sectors.includes(sectorOf(at.x, at.y));
  };

  const respawn = () => {
    player.alive = true;
    player.x = spawn.x;
    player.y = spawn.y;
    player.moveTarget = null;
    player.queuedDirection = null;
    debris.length = 0;
    // Nenhum robô fica esperando na porta de entrada.
    for (const robot of robots) if (robot.alive && Math.hypot(robot.x - spawn.x, robot.y - spawn.y) < 4 * TILE_SIZE && robot.state !== "drop") {
      const at = tileOf(robot);
      robot.target = { x: center(at.x), y: center(at.y) };
      setState(robot, "stun");
    }
    if (boss.active) Object.assign(boss, { state: "rest", time: 0, attacks: 0, sweep: null, sectors: [], plug: null });
    shieldPlayer(RESPAWN_SHIELD_SECONDS);
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    comboTime = Math.max(0, comboTime - TICK_SECONDS);
    cheer = Math.max(0, cheer - TICK_SECONDS);
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.2) popups.shift();
  };

  /** Avança um tick da fase. Devolve "win" ou "defeat" quando ela acaba. */
  const tick = (input) => {
    advanceTimers();
    updatePower();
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
    if (phase === "awaken") {
      // O reator liga, o teto treme e o Mega Dreno cai em cima dele, espalhando as caixas.
      shieldPlayer(1.5);
      step(state, { [player.id]: calmInput });
      updateRobots();
      if (!landed && phaseTime >= LANDING_AT) {
        landed = true;
        state.grid = state.grid.replaceAll(CRATE, EMPTY);
        onLand();
        onRoar();
      }
      if (phaseTime >= AWAKEN_SECONDS) {
        phase = "playing";
        phaseTime = 0;
        act = 2;
        actTime = 0;
        boss.active = true;
        setState(boss, "rest");
        showBanner("campaign.plantBossName", "campaign.plantBannerAct2Sub");
      }
      return null;
    }
    if (phase === "restored") {
      const before = Math.floor((phaseTime - TICK_SECONDS) / 0.35);
      if (phaseTime < 1.8 && Math.floor(phaseTime / 0.35) > before) onExplosion();
      shieldPlayer(1);
      cheer = 1;
      boss.time += TICK_SECONDS;
      step(state, { [player.id]: calmInput });
      updateRobots();
      return phaseTime >= RESTORED_SECONDS ? "win" : null;
    }

    actTime += TICK_SECONDS;
    const before = new Set(state.blasts.map((blast) => `${blast.x},${blast.y}`));
    step(state, { [player.id]: input });
    if (state.blasts.some((blast) => !before.has(`${blast.x},${blast.y}`))) onExplosion();
    updateRobots();
    updateGenerators();
    if (act === 2) { updateDebris(); updateBoss(); }
    if (phase !== "playing") { player.alive = true; return null; }
    if (playerHit()) player.alive = false;
    if (!player.alive) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      if (lives > 0) onLifeLost(lives);
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
    }
    return null;
  };

  const view = () => ({
    act, phase, phaseTime, cheer: cheer > 0,
    generators: generators.map((gen) => ({
      ...gen,
      plugged: boss.plug === gen.id,
      // Aviso do choque: a luz do setor pisca antes de tudo ficar eletrificado.
      warn: boss.state === "sector" && boss.sectors.includes(gen.id) ? Math.min(1, boss.time / SECTOR_WARN_SECONDS) : 0,
    })),
    robots: robots.map((robot) => ({
      ...robot,
      sight: robot.alive && robot.type === "sentry" && ["walk", "alert"].includes(robot.state) ? sightOf(robot) : [],
      cross: robot.alive && ["charge", "discharge"].includes(robot.state) ? crossOf(robot) : [],
      warn: robot.state === "charge" ? robot.time / CHARGE_SECONDS : robot.state === "drop" ? robot.time / DROP_SECONDS : 0,
    })),
    debris: debris.map((piece) => ({ ...piece, warn: Math.min(1, piece.age / DEBRIS_WARN_SECONDS) })),
    boss: {
      ...boss, maxHp: DRAINER_HP, visible: boss.active || (phase === "awaken" && phaseTime > LANDING_AT - 0.45),
      fall: phase === "awaken" ? Math.max(0, Math.min(1, (LANDING_AT - phaseTime) / 0.45)) : 0,
      warnRatio: boss.state === "sweep" ? Math.min(1, boss.time / SWEEP_WARN_SECONDS) : 0,
      overload: boss.state === "overload" ? boss.time / OVERLOAD_SECONDS : 0,
    },
    bombs: state.bombs, blasts: state.blasts,
    player: { x: player.x, y: player.y, alive: player.alive },
  });

  /** Placar arcade na faixa de cima, dica, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(10,10,28,.9)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#ffc23d";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    for (let i = 0; i < maxLives; i += 1) drawHeart(context, 112 + i * 16, 12, i < lives);
    context.textAlign = "right";
    if (act === 1) {
      const count = generators.filter((gen) => gen.on).length;
      context.fillStyle = count === generators.length ? "#7cf0ff" : "#ffe073";
      context.fillText(t("campaign.plantHudGens", { count, total: generators.length }), width - 14, 18);
    } else {
      const barWidth = 92, left = width - 14 - barWidth;
      context.fillStyle = "#ffb0a0";
      context.fillText(t("campaign.plantBossName"), left - 8, 18);
      context.fillStyle = "#05070d";
      context.fillRect(left - 2, 11, barWidth + 4, 14);
      for (let i = 0; i < DRAINER_HP; i += 1) {
        context.fillStyle = i < boss.hp ? (boss.hp === 1 ? "#ff6b8b" : "#ffc23d") : "#2a3048";
        context.fillRect(left + i * (barWidth / DRAINER_HP), 13, barWidth / DRAINER_HP - 2, 10);
      }
    }

    if (phase === "playing" && actTime < HINT_SECONDS && banner.time > 1) {
      context.globalAlpha = Math.min(1, (HINT_SECONDS - actTime) * 2);
      context.fillStyle = "rgba(10,10,28,.9)";
      context.fillRect(6, height - 28, width - 12, 20);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t(act === 1 ? "campaign.plantHint1" : "campaign.plantHint2"), width / 2, height - 18);
      context.globalAlpha = 1;
      context.font = "700 10px Silkscreen, monospace";
    }

    context.textAlign = "center";
    for (const popup of popups) {
      const half = context.measureText(popup.text).width / 2 + 6;
      const x = Math.max(half, Math.min(width - half, popup.x));
      const y = Math.max(42, popup.y - popup.age * 26);
      context.globalAlpha = Math.max(0, 1 - popup.age / 1.2);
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
    "campaign.plantBannerPower": 2.6,
    "campaign.plantBossName": 1.8,
    "campaign.plantBannerDone": RESTORED_SECONDS,
    "campaign.bannerGameOver": RESPAWN_SECONDS + 1,
  };
  const drawBanner = (context, width, height) => {
    const duration = BANNER_SECONDS[banner.key] || 1.2;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    // Quando a cena é no reator, a faixa sobe para não cobri-lo.
    const high = ["campaign.plantBannerPower", "campaign.plantBossName", "campaign.plantBannerDone"].includes(banner.key);
    const midY = high ? 76 : height / 2 - 10;
    const bandHeight = banner.sub ? 62 : 44;
    context.globalAlpha = Math.min(enter, leave);
    context.fillStyle = "rgba(10,10,28,.88)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    // Bordas em faixa de segurança, como na usina.
    for (const y of [midY - bandHeight / 2, midY + bandHeight / 2 - 4]) for (let x = 0; x < width; x += 12) {
      context.fillStyle = (x / 12) % 2 ? "#141829" : "#ffc23d";
      context.fillRect(x, y, 12, 4);
    }
    context.textAlign = "center";
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#7cf0ff";
      context.fillText(t(banner.sub), width / 2, midY - 14);
    }
    context.font = "700 20px Silkscreen, monospace";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    const bad = ["campaign.bannerGameOver", "campaign.bannerOuch", "campaign.plantBannerBackup", "campaign.plantBossName"].includes(banner.key);
    const scale = 0.6 + enter * 0.4;
    context.translate(width / 2, midY + (banner.sub ? 8 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#05070d";
    context.fillText(t(banner.key), 2, 2);
    context.fillStyle = bad ? (blink ? "#ff6b6b" : "#ffd0c8") : (blink ? "#fff6a8" : "#7cf0ff");
    context.fillText(t(banner.key), 0, 0);
  };

  return {
    tick, view, drawOverlay, generators, robots, debris, boss, sightOf, crossOf,
    get act() { return act; },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
  };
}
