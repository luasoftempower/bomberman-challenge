// Missão secundária "Peixes Faiscantes", no lago do Parque de Ampéria.
// Ato 1 — cinco peixes carregados de eletricidade pulam de um tanque para o outro, por cima dos
//   caminhos. O caminho brilha antes do salto e a água que respinga dá choque. A explosão não
//   machuca os peixes: ela descarrega o que está no ar, que cai atordoado no caminho. É só pegá-lo
//   e levá-lo à tina do Guarda Bento antes que o fôlego acabe. Bombas perto da água assustam os
//   peixes daquele tanque, que pulam na hora.
// Ato 2 — o culpado aparece: o Bagrão engoliu uma bateria da Krant. Ele chicoteia os bigodes,
//   cospe gotas elétricas e abre o bocão num dos quatro lados, sugando tudo que está na frente.
//   Deixe uma bomba na corrente: ele a engole e a explosão solta a bateria aos poucos.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, BOMB_SLIDE_SECONDS, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE, VOID } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

// "#" = cerca/poste de jardim, "o" = vaso ou caixote (quebrável), "~" = água, "." = caminho.
export const POND_LAYOUT = [
  "#############",
  "#...o...o...#",
  "#.~~.#.#.~~.#",
  "#.~~.....~~.#",
  "#o..~~~~~..o#",
  "#..o~~~~~o..#",
  "#o..~~~~~..o#",
  "#.~~.....~~.#",
  "#.~~.#.#.~~.#",
  "#...o...o...#",
  "#############",
];

/** Os tanques: quatro nos cantos e o lago grande no meio. */
export const PONDS = Object.freeze({
  nw: { x: 2, y: 2, w: 2, h: 2 }, ne: { x: 9, y: 2, w: 2, h: 2 },
  sw: { x: 2, y: 7, w: 2, h: 2 }, se: { x: 9, y: 7, w: 2, h: 2 },
  lake: { x: 4, y: 4, w: 5, h: 3 },
});

const route = (a, b, from, to, tiles) => Object.freeze({ a, b, from: { x: from[0], y: from[1] }, to: { x: to[0], y: to[1] }, tiles: tiles.map(([x, y]) => ({ x, y })) });
/** Saltos possíveis (valem nos dois sentidos): de uma casa de água a outra, por cima do caminho. */
export const LEAPS = Object.freeze([
  route("nw", "ne", [3, 3], [9, 3], [[4, 3], [5, 3], [6, 3], [7, 3], [8, 3]]),
  route("sw", "se", [3, 7], [9, 7], [[4, 7], [5, 7], [6, 7], [7, 7], [8, 7]]),
  ...[["nw", "sw", 2], ["nw", "sw", 3], ["ne", "se", 9], ["ne", "se", 10]].map(([a, b, x]) => route(a, b, [x, 3], [x, 7], [[x, 4], [x, 5], [x, 6]])),
  route("nw", "lake", [3, 2], [5, 4], [[4, 3]]),
  route("ne", "lake", [9, 2], [7, 4], [[8, 3]]),
  route("sw", "lake", [3, 8], [5, 6], [[4, 7]]),
  route("se", "lake", [9, 8], [7, 6], [[8, 7]]),
]);

export const POND_FISH = Object.freeze([
  { type: "koi", nameKey: "campaign.fishOne", pond: "ne" },
  { type: "koi", nameKey: "campaign.fishTwo", pond: "sw" },
  { type: "koi", nameKey: "campaign.fishThree", pond: "se" },
  { type: "tetra", nameKey: "campaign.fishTetra", pond: "lake" },
  { type: "puffer", nameKey: "campaign.fishPuffer", pond: "nw" },
]);
const FISH_RULES = {
  // speed = casas por segundo no ar; trail = quanto dura a água eletrizada que respinga.
  koi: { hp: 1, warn: 2.1, speed: 2.8, trail: 0.35, hops: 1, points: 300 },
  tetra: { hp: 1, warn: 1.7, speed: 3.7, trail: 0.3, hops: 2, points: 500 },
  puffer: { hp: 2, warn: 2.2, speed: 2.3, trail: 1.3, hops: 1, points: 600 },
};

/** Onde o jogador entrega os peixes: em frente à tina do Guarda Bento. */
export const TUB_TILE = Object.freeze({ x: 6, y: 9 });
export const CATFISH_HP = 4;

/** Corrente de cada lado do lago, da boca do Bagrão para fora. */
export const LANES = Object.freeze({
  left: { dir: { x: -1, y: 0 }, tiles: [[3, 5], [2, 5], [1, 5]].map(([x, y]) => ({ x, y })) },
  right: { dir: { x: 1, y: 0 }, tiles: [[9, 5], [10, 5], [11, 5]].map(([x, y]) => ({ x, y })) },
  up: { dir: { x: 0, y: -1 }, tiles: [[6, 3], [6, 2], [6, 1]].map(([x, y]) => ({ x, y })) },
  down: { dir: { x: 0, y: 1 }, tiles: [[6, 7], [6, 8], [6, 9]].map(([x, y]) => ({ x, y })) },
});

/** Um degrau por golpe já levado: menos descanso, mais ataques e gotas durante a sucção. */
export const CATFISH_LEVELS = Object.freeze([
  { lurk: 1.5, attacks: 1, warn: 1.4, hold: 3.8, drops: 3, rain: 0 },
  { lurk: 1.2, attacks: 2, warn: 1.3, hold: 3.5, drops: 4, rain: 0 },
  { lurk: 1, attacks: 2, warn: 1.2, hold: 3.3, drops: 5, rain: 1.5 },
  { lurk: 0.8, attacks: 3, warn: 1.1, hold: 3.1, drops: 6, rain: 1.2 },
]);

const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const RUMBLE_SECONDS = 4;
const RUMBLE_WAVE_AT = 1.4; // a onda que leva os vasos embora
const FREED_SECONDS = 4;
const HINT_SECONDS = 8;
const COMBO_SECONDS = 6;
const CONTACT_DISTANCE = 22;
const MAX_LEAPERS = 2;
const SCARE_WARN_SECONDS = 1;
export const BREATH_SECONDS = 14;
const CARRY_SPEED = 0.88;
const CURRENT_SPEED = 0.62; // andando contra a corrente
const PULL_BOMB_SECONDS = 0.22;
const PULL_PLAYER_SECONDS = 0.45;
const BITE_GRACE_SECONDS = 0.4;
const GULP_SECONDS = 0.8;
const HURT_SECONDS = 2.2;
const CLOSE_SECONDS = 0.6;
const DROP_WARN_SECONDS = 1.2;
const DROP_SHOCK_SECONDS = 0.7;
const WHISK_WARN_SECONDS = 1.25;
const WHISK_STRIKE_SECONDS = 0.45;
const DELIVER_POINTS = 400;
const CATFISH_POINTS = 1000;

export function createPondGrid() {
  if (POND_LAYOUT.length !== BOARD_HEIGHT || POND_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Pond layout does not match the board size");
  }
  return POND_LAYOUT.join("").replaceAll("~", VOID);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const chebyshev = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const same = (a, b) => a.x === b.x && a.y === b.y;
/** Distância (em casas) de um ponto até a borda de um tanque; 0 = dentro dele. */
const pondDistance = (pond, { x, y }) => Math.max(pond.x - x, x - (pond.x + pond.w - 1), pond.y - y, y - (pond.y + pond.h - 1), 0);

/** Linhas que os bigodes podem chicotear: do lago até a primeira parede. */
export function whiskerLines(grid) {
  const lines = [];
  const add = (side, x, y, dir) => {
    const tiles = [];
    for (let i = 0; i < 3; i += 1) {
      const tile = { x: x + dir.x * i, y: y + dir.y * i };
      if (tileAt(grid, tile.x, tile.y) !== EMPTY) break;
      tiles.push(tile);
    }
    if (tiles.length) lines.push({ side, lane: dir.x ? y : x, tiles });
  };
  for (let y = 4; y <= 6; y += 1) { add("left", 3, y, LANES.left.dir); add("right", 9, y, LANES.right.dir); }
  for (let x = 4; x <= 8; x += 1) { add("up", x, 3, LANES.up.dir); add("down", x, 7, LANES.down.dir); }
  return lines;
}

/**
 * `lives` vem da campanha (1 vida base + compradas); `onLifeLost(livesLeft)` é chamado a cada
 * queda que ainda deixa o jogador continuar.
 */
export function createPondStage(state, {
  random = Math.random, lives: startLives = START_LIVES,
  onExplosion = () => {}, onDeath = () => {}, onSplash = () => {}, onZap = () => {}, onStun = () => {}, onPickup = () => {},
  onDeliver = () => {}, onWhistle = () => {}, onRoar = () => {}, onSuction = () => {}, onGulp = () => {}, onHit = () => {}, onLifeLost = () => {},
} = {}) {
  state.grid = createPondGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const spawn = { x: player.x, y: player.y };
  const baseSpeed = player.moveSpeed;
  const maxLives = Math.max(1, startLives);

  const pickInPond = (id) => {
    const pond = PONDS[id];
    return { x: (pond.x + 0.35 + random() * (pond.w - 0.7)) * TILE_SIZE, y: (pond.y + 0.4 + random() * (pond.h - 0.8)) * TILE_SIZE };
  };
  const fish = POND_FISH.map((spec, index) => ({
    id: index + 1, type: spec.type, nameKey: spec.nameKey, pond: spec.pond,
    ...pickInPond(spec.pond), goal: pickInPond(spec.pond), flip: index % 2 ? -1 : 1,
    hp: FISH_RULES[spec.type].hp,
    state: "swim", // swim → warn → leap → swim …; atingido no ar: flop → carried → saved (ou slip → swim)
    time: 0, wait: 0.8 + index * 1.1, warnFor: FISH_RULES[spec.type].warn, hops: 0,
    leap: null, height: 0, passed: 0, hitBy: false, breath: 0, slip: null, flash: 0,
  }));
  const shocks = []; // casas com água eletrizada: { x, y, age, life, fishId }
  const drops = []; // gotas cuspidas pelo Bagrão: { x, y, age }
  const whisks = []; // chicotadas: { tiles, side, age }
  const popups = [];
  const boss = {
    hp: CATFISH_HP, active: false, side: "down",
    state: "lurk", // lurk → spit/whisk … → warn → inhale → gulp → hurt (ou close) → lurk
    time: 0, attacks: 0, kind: 0, swallowed: 0, pullBomb: 0, pullPlayer: 0, rain: 0, angle: 0,
  };

  let phase = "ready";
  let phaseTime = 0;
  let act = 1;
  let actTime = 0;
  let lives = maxLives;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let cheer = 0;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.pondBannerStage" };

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const playerTile = () => ({ x: Math.floor(player.x / TILE_SIZE), y: Math.floor(player.y / TILE_SIZE) });
  const bombOn = (x, y) => state.bombs.some((bomb) => bomb.x === x && bomb.y === y);
  const carried = () => fish.find((entry) => entry.state === "carried") || null;
  const level = () => CATFISH_LEVELS[Math.min(CATFISH_HP - boss.hp, CATFISH_LEVELS.length - 1)];
  const setFish = (entry, next) => { entry.state = next; entry.time = 0; };
  const setBoss = (next) => { boss.state = next; boss.time = 0; };

  // ---------------------------------------------------------------- peixes

  const leapsFrom = (pond) => LEAPS.flatMap((entry) => (entry.a === pond ? [{ ...entry, route: entry }]
    : entry.b === pond ? [{ a: entry.b, b: entry.a, from: entry.to, to: entry.from, tiles: [...entry.tiles].reverse(), route: entry }] : []));

  const startWarn = (entry, warnFor) => {
    const busy = fish.filter((other) => other !== entry && ["warn", "leap"].includes(other.state)).map((other) => other.leap.route);
    const options = leapsFrom(entry.pond).filter((leap) => !busy.includes(leap.route));
    if (!options.length) return false;
    entry.leap = options[Math.floor(random() * options.length)];
    entry.warnFor = warnFor;
    entry.hitBy = false;
    entry.passed = 0;
    setFish(entry, "warn");
    return true;
  };

  const moveTowards = (entry, goal, speed) => {
    const dx = goal.x - entry.x, dy = goal.y - entry.y, distance = Math.hypot(dx, dy);
    const move = Math.min(distance, speed * TICK_SECONDS);
    if (distance > 0.5) { entry.x += (dx / distance) * move; entry.y += (dy / distance) * move; }
    if (Math.abs(dx) > 2) entry.flip = Math.sign(dx);
    return distance - move < 1;
  };

  const land = (entry) => {
    entry.pond = entry.leap.b;
    entry.height = 0;
    entry.goal = pickInPond(entry.pond);
    entry.hops += 1;
    onSplash();
    const rules = FISH_RULES[entry.type];
    if (entry.hops < rules.hops && startWarn(entry, 1.25)) return;
    entry.hops = 0;
    // Com menos peixes soltos, os que sobraram pulam mais.
    const loose = fish.filter((other) => !["saved", "carried"].includes(other.state)).length;
    entry.wait = 0.7 + loose * 0.3 + random() * 0.9;
    entry.leap = null;
    setFish(entry, "swim");
  };

  /** Peixe descarregado no ar: cai na casa livre do caminho mais perto dele. */
  const stun = (entry) => {
    entry.hitBy = true;
    entry.hp -= 1;
    entry.flash = 0.4;
    onStun();
    if (entry.hp > 0) {
      addPopup(entry.x, entry.y - 40, t("campaign.pondDeflated"), "#ffe07a");
      return;
    }
    const near = { x: entry.x / TILE_SIZE - 0.5, y: entry.y / TILE_SIZE - 0.5 };
    const spots = entry.leap.tiles.filter((tile) => tileAt(state.grid, tile.x, tile.y) === EMPTY)
      .sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y));
    if (!spots.length) { entry.hp = 1; return; }
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = COMBO_SECONDS;
    const points = FISH_RULES[entry.type].points * combo;
    score += points;
    addPopup(entry.x, entry.y - 40, combo > 1 ? `${points} ×${combo}` : String(points));
    entry.x = center(spots[0].x);
    entry.y = center(spots[0].y);
    entry.height = 0;
    entry.leap = null;
    entry.breath = BREATH_SECONDS;
    for (let i = shocks.length - 1; i >= 0; i -= 1) if (shocks[i].fishId === entry.id) shocks.splice(i, 1);
    setFish(entry, "flop");
  };

  /** Sem fôlego (ou com o jogador caído), o peixe volta de um pulo para o tanque mais perto. */
  const slipAway = (entry, message = true) => {
    const tile = { x: Math.floor(entry.x / TILE_SIZE), y: Math.floor(entry.y / TILE_SIZE) };
    const [pond] = Object.entries(PONDS).sort(([, a], [, b]) => pondDistance(a, tile) - pondDistance(b, tile))[0];
    if (message) addPopup(entry.x, entry.y - 24, t("campaign.pondSlipped"), "#8fdcff");
    entry.pond = pond;
    entry.hp = 1;
    entry.hops = 0;
    entry.slip = { from: { x: entry.x, y: entry.y }, to: pickInPond(pond) };
    setFish(entry, "slip");
  };

  const updateFish = (entry) => {
    const rules = FISH_RULES[entry.type];
    entry.time += TICK_SECONDS;
    entry.flash = Math.max(0, entry.flash - TICK_SECONDS);
    if (entry.state === "swim") {
      if (moveTowards(entry, entry.goal, 34)) entry.goal = pickInPond(entry.pond);
      const leapers = fish.filter((other) => ["warn", "leap"].includes(other.state)).length;
      if (entry.time >= entry.wait && leapers < MAX_LEAPERS && !startWarn(entry, rules.warn)) entry.time = 0;
    } else if (entry.state === "warn") {
      moveTowards(entry, { x: center(entry.leap.from.x), y: center(entry.leap.from.y) }, 130);
      if (entry.time >= entry.warnFor) { setFish(entry, "leap"); onSplash(); onZap(); }
    } else if (entry.state === "leap") {
      const { from, to, tiles } = entry.leap;
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const p = Math.min(1, (entry.time * rules.speed) / length);
      entry.x = center(from.x + (to.x - from.x) * p);
      entry.y = center(from.y + (to.y - from.y) * p);
      entry.height = Math.sin(p * Math.PI) * (26 + length * 4);
      if (to.x !== from.x) entry.flip = Math.sign(to.x - from.x);
      // Respinga na casa por onde está passando.
      const reached = Math.min(tiles.length, Math.floor(p * (tiles.length + 1) + 0.35));
      for (; entry.passed < reached; entry.passed += 1) {
        const tile = tiles[entry.passed];
        if (tileAt(state.grid, tile.x, tile.y) === EMPTY) shocks.push({ ...tile, age: 0, life: rules.trail, fishId: entry.id });
      }
      const at = { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p };
      if (!entry.hitBy && p < 0.97 && state.blasts.some((blast) => tiles.some((tile) => same(tile, blast)) && chebyshev(blast, at) <= 1.2)) {
        stun(entry);
        if (entry.state !== "leap") return;
      }
      if (p >= 1) land(entry);
    } else if (entry.state === "flop" || entry.state === "carried") {
      entry.breath -= TICK_SECONDS;
      if (entry.state === "carried") {
        entry.x = player.x;
        entry.y = player.y;
        if (same(playerTile(), TUB_TILE)) { deliver(entry); return; }
      } else if (player.alive && !carried() && same(playerTile(), { x: Math.floor(entry.x / TILE_SIZE), y: Math.floor(entry.y / TILE_SIZE) })) {
        setFish(entry, "carried");
        onPickup();
      }
      if (entry.breath <= 0) slipAway(entry);
    } else if (entry.state === "slip") {
      const p = Math.min(1, entry.time / 0.6);
      entry.x = entry.slip.from.x + (entry.slip.to.x - entry.slip.from.x) * p;
      entry.y = entry.slip.from.y + (entry.slip.to.y - entry.slip.from.y) * p;
      entry.height = Math.sin(p * Math.PI) * 34;
      if (p >= 1) { entry.height = 0; entry.slip = null; entry.goal = pickInPond(entry.pond); entry.wait = 2; setFish(entry, "swim"); onSplash(); }
    }
  };

  const deliver = (entry) => {
    setFish(entry, "saved");
    const saved = fish.filter((other) => other.state === "saved").length;
    const points = DELIVER_POINTS + Math.round(Math.max(0, entry.breath)) * 20;
    score += points;
    cheer = 1.8;
    onDeliver();
    addPopup(center(TUB_TILE.x), center(TUB_TILE.y) - 14, t("campaign.pondSavedPopup", { count: saved, total: fish.length }), "#7dffcf");
    if (saved === fish.length) {
      phase = "rumble";
      phaseTime = 0;
      state.bombs = [];
      shocks.length = 0;
      onRoar();
      showBanner("campaign.pondBannerRumble", "campaign.pondBannerRumbleSub");
    }
  };

  /** A explosão perto da água assusta os peixes daquele tanque: eles pulam na hora. */
  const scareFish = (blasts) => {
    for (const entry of fish) {
      if (entry.state !== "swim" || !blasts.some((blast) => pondDistance(PONDS[entry.pond], blast) <= 1)) continue;
      if (startWarn(entry, SCARE_WARN_SECONDS)) addPopup(entry.x, entry.y - 14, t("campaign.pondScared"), "#8ff0ff");
    }
  };

  // ---------------------------------------------------------------- Bagrão

  const sideOfPlayer = () => {
    const tile = playerTile();
    const distance = (side) => Math.min(...LANES[side].tiles.map((entry) => Math.abs(entry.x - tile.x) + Math.abs(entry.y - tile.y)));
    return Object.keys(LANES).sort((a, b) => distance(a) - distance(b))[0];
  };

  const addDrop = (tile) => { if (!drops.some((drop) => same(drop, tile))) drops.push({ ...tile, age: 0 }); };
  const spit = () => {
    const tile = playerTile();
    addDrop(tile);
    const near = [];
    for (let y = tile.y - 3; y <= tile.y + 3; y += 1) for (let x = tile.x - 3; x <= tile.x + 3; x += 1) {
      if (tileAt(state.grid, x, y) === EMPTY && !same({ x, y }, tile)) near.push({ x, y });
    }
    // Sempre sobra ao menos uma casa vizinha livre para escapar.
    const exits = DIRS.map((dir) => ({ x: tile.x + dir.x, y: tile.y + dir.y })).filter((spot) => tileAt(state.grid, spot.x, spot.y) === EMPTY && !bombOn(spot.x, spot.y));
    const keep = exits[Math.floor(random() * exits.length)];
    const pool = near.filter((spot) => !keep || !same(spot, keep));
    for (let i = 1; i < level().drops && pool.length; i += 1) addDrop(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  };

  const whisk = () => {
    const tile = playerTile();
    const lines = whiskerLines(state.grid);
    const mine = lines.find((line) => line.tiles.some((entry) => same(entry, tile)));
    const chosen = mine ? [mine] : [];
    // As outras chicotadas nunca caem coladas na primeira: há sempre um vão para fugir.
    const free = () => lines.filter((line) => chosen.every((other) => other.side !== line.side || Math.abs(other.lane - line.lane) >= 2));
    const total = 2 + (CATFISH_HP - boss.hp);
    while (chosen.length < total) {
      const options = free();
      if (!options.length) break;
      chosen.push(options[Math.floor(random() * options.length)]);
    }
    for (const line of chosen) whisks.push({ tiles: line.tiles, side: line.side, age: 0, hit: false });
  };

  const pullBombs = (lane) => {
    lane.tiles.forEach((tile, index) => {
      const bomb = state.bombs.find((entry) => same(entry, tile) && !entry.airborneTtl);
      if (!bomb) return;
      if (index === 0) {
        state.bombs = state.bombs.filter((entry) => entry !== bomb);
        boss.swallowed += 1;
        return;
      }
      const next = lane.tiles[index - 1];
      if (bombOn(next.x, next.y) || (player.alive && same(playerTile(), next))) return;
      Object.assign(bomb, { slideFromX: bomb.x, slideFromY: bomb.y, x: next.x, y: next.y, slideVisualTtl: BOMB_SLIDE_SECONDS, slideDirection: null, passThroughIds: [] });
    });
  };

  const inLane = () => LANES[boss.side].tiles.findIndex((tile) => same(tile, playerTile()));

  const updateBoss = (input) => {
    boss.time += TICK_SECONDS;
    boss.angle += TICK_SECONDS * (boss.state === "lurk" ? 1.5 : 0.5);
    if (boss.state === "lurk") {
      if (boss.time < level().lurk) return;
      if (boss.attacks < level().attacks) {
        boss.attacks += 1;
        boss.kind += 1;
        if (boss.kind % 2) { spit(); setBoss("spit"); } else { whisk(); setBoss("whisk"); }
        onZap();
        return;
      }
      boss.attacks = 0;
      boss.side = sideOfPlayer();
      setBoss("warn");
      return;
    }
    if (boss.state === "spit" || boss.state === "whisk") {
      if (boss.time >= 1.5) setBoss("lurk");
      return;
    }
    if (boss.state === "warn") {
      if (boss.time >= level().warn) {
        Object.assign(boss, { swallowed: 0, pullBomb: 0, pullPlayer: 0, rain: 0 });
        setBoss("inhale");
        onSuction();
      }
      return;
    }
    if (boss.state === "inhale") {
      const lane = LANES[boss.side];
      boss.pullBomb += TICK_SECONDS;
      if (boss.pullBomb >= PULL_BOMB_SECONDS) { boss.pullBomb = 0; pullBombs(lane); }
      // Uma explosão bem na frente do bocão aberto também vale.
      if (state.blasts.some((blast) => same(blast, lane.tiles[0]))) boss.swallowed += 1;
      if (boss.swallowed) { setBoss("gulp"); onGulp(); return; }
      // Quem fica parado na corrente é arrastado para a boca.
      const index = inLane();
      if (index > 0 && player.alive && !player.moveTarget && !input.dx && !input.dy) {
        boss.pullPlayer += TICK_SECONDS;
        const next = lane.tiles[index - 1];
        if (boss.pullPlayer >= PULL_PLAYER_SECONDS && !bombOn(next.x, next.y)) {
          boss.pullPlayer = 0;
          player.moveTarget = { tileX: next.x, tileY: next.y, x: center(next.x), y: center(next.y) };
        }
      } else boss.pullPlayer = 0;
      if (level().rain) {
        boss.rain += TICK_SECONDS;
        if (boss.rain >= level().rain) { boss.rain = 0; addDrop(playerTile()); }
      }
      if (boss.time >= level().hold) setBoss("close");
      return;
    }
    if (boss.state === "gulp") {
      if (boss.time < GULP_SECONDS) return;
      boss.hp -= 1;
      const points = CATFISH_POINTS * boss.swallowed;
      score += points;
      cheer = 1.6;
      onExplosion();
      onHit();
      const mouth = LANES[boss.side].tiles[0];
      addPopup(center(mouth.x - LANES[boss.side].dir.x), center(mouth.y - LANES[boss.side].dir.y) - 34, String(points), "#ffe14d");
      drops.length = 0;
      whisks.length = 0;
      if (boss.hp <= 0) {
        phase = "freed";
        phaseTime = 0;
        state.bombs = [];
        shocks.length = 0;
        showBanner("campaign.pondBannerDone", "campaign.pondBannerDoneSub");
      }
      setBoss("hurt");
      return;
    }
    if (boss.time >= (boss.state === "hurt" ? HURT_SECONDS : CLOSE_SECONDS)) setBoss("lurk");
  };

  const updateHazards = () => {
    for (let i = drops.length - 1; i >= 0; i -= 1) {
      drops[i].age += TICK_SECONDS;
      if (drops[i].age < DROP_WARN_SECONDS) continue;
      shocks.push({ x: drops[i].x, y: drops[i].y, age: 0, life: DROP_SHOCK_SECONDS, fishId: 0 });
      drops.splice(i, 1);
      onSplash();
    }
    for (let i = whisks.length - 1; i >= 0; i -= 1) {
      whisks[i].age += TICK_SECONDS;
      if (!whisks[i].hit && whisks[i].age >= WHISK_WARN_SECONDS) { whisks[i].hit = true; onZap(); }
      if (whisks[i].age >= WHISK_WARN_SECONDS + WHISK_STRIKE_SECONDS) whisks.splice(i, 1);
    }
  };

  // ---------------------------------------------------------------- perigo para o jogador

  const playerHit = () => {
    if (!player.alive || player.invincibleUntilTick > state.tick) return false;
    const tile = playerTile();
    return shocks.some((shock) => same(shock, tile))
      || whisks.some((line) => line.hit && line.tiles.some((entry) => same(entry, tile)))
      || fish.some((entry) => entry.state === "leap" && Math.hypot(entry.x - player.x, entry.y - player.y) < CONTACT_DISTANCE)
      || (boss.active && boss.state === "inhale" && boss.time > BITE_GRACE_SECONDS && inLane() === 0);
  };

  const shieldPlayer = (seconds) => {
    player.invincibleUntilTick = Math.max(player.invincibleUntilTick || 0, state.tick + Math.round(seconds * TICK_RATE));
  };

  const respawn = () => {
    player.alive = true;
    player.x = spawn.x;
    player.y = spawn.y;
    player.moveTarget = null;
    player.queuedDirection = null;
    shocks.length = 0;
    drops.length = 0;
    whisks.length = 0;
    if (boss.active) { boss.attacks = 0; setBoss("lurk"); }
    shieldPlayer(RESPAWN_SHIELD_SECONDS);
  };

  /** Mãos ocupadas ou andando contra a corrente: mais devagar. */
  const updateSpeed = (input) => {
    let factor = carried() ? CARRY_SPEED : 1;
    if (boss.active && boss.state === "inhale" && inLane() >= 0) {
      const { dir } = LANES[boss.side];
      if ((dir.x && input.dx === dir.x) || (dir.y && input.dy === dir.y)) factor *= CURRENT_SPEED;
    }
    player.moveSpeed = baseSpeed * factor;
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    comboTime = Math.max(0, comboTime - TICK_SECONDS);
    cheer = Math.max(0, cheer - TICK_SECONDS);
    for (let i = shocks.length - 1; i >= 0; i -= 1) { shocks[i].age += TICK_SECONDS; if (shocks[i].age >= shocks[i].life) shocks.splice(i, 1); }
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.2) popups.shift();
  };

  /** Avança um tick da fase. Devolve "win" ou "defeat" quando ela acaba. */
  const tick = (input) => {
    advanceTimers();
    const calmInput = { ...input, drop: false, detonate: false, special: false };
    if (phase === "ready") {
      if (phaseTime >= READY_SECONDS) {
        phase = "playing";
        phaseTime = 0;
        onWhistle();
        showBanner("campaign.bannerGo");
      }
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
    if (phase === "rumble") {
      // O lago treme, a onda leva os vasos embora e o Bagrão mostra a cara.
      shieldPlayer(1.5);
      player.moveSpeed = baseSpeed;
      if (phaseTime >= RUMBLE_WAVE_AT && state.grid.includes(CRATE)) { state.grid = state.grid.replaceAll(CRATE, EMPTY); onSplash(); }
      step(state, { [player.id]: calmInput });
      if (phaseTime >= RUMBLE_SECONDS) {
        phase = "playing";
        phaseTime = 0;
        act = 2;
        actTime = 0;
        boss.active = true;
        setBoss("lurk");
        onRoar();
        showBanner("campaign.pondBannerAct2", "campaign.pondBannerAct2Sub");
      }
      return null;
    }
    if (phase === "freed") {
      shieldPlayer(1);
      cheer = 1;
      player.moveSpeed = baseSpeed;
      step(state, { [player.id]: calmInput });
      return phaseTime >= FREED_SECONDS ? "win" : null;
    }

    actTime += TICK_SECONDS;
    updateSpeed(input);
    const before = new Set(state.blasts.map((blast) => `${blast.x},${blast.y}`));
    step(state, { [player.id]: input });
    const fresh = state.blasts.filter((blast) => !before.has(`${blast.x},${blast.y}`));
    if (fresh.length) onExplosion();
    if (act === 1) {
      if (fresh.length) scareFish(fresh);
      for (const entry of fish) updateFish(entry);
    } else {
      updateHazards();
      updateBoss(input);
    }
    if (phase !== "playing") return null;
    if (playerHit()) player.alive = false;
    if (!player.alive) {
      const held = carried();
      if (held) slipAway(held, false);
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
    act, phase, phaseTime, cheer: cheer > 0, tub: TUB_TILE,
    fish: fish.map((entry) => ({ ...entry, warnRatio: entry.state === "warn" ? Math.min(1, entry.time / entry.warnFor) : 0, breathRatio: Math.max(0, entry.breath / BREATH_SECONDS) })),
    shocks,
    drops: drops.map((drop) => ({ ...drop, warn: drop.age / DROP_WARN_SECONDS })),
    whisks: whisks.map((line) => ({ ...line, warn: Math.min(1, line.age / WHISK_WARN_SECONDS), strike: line.hit ? (line.age - WHISK_WARN_SECONDS) / WHISK_STRIKE_SECONDS : 0 })),
    boss: { ...boss, visible: boss.active || phase === "rumble", lane: LANES[boss.side], maxHp: CATFISH_HP, warnRatio: boss.state === "warn" ? boss.time / level().warn : 0 },
    player: { x: player.x, y: player.y, alive: player.alive },
    waveRatio: phase === "rumble" ? Math.max(0, Math.min(1, (phaseTime - RUMBLE_WAVE_AT + 0.5) / 1.1)) : 0,
  });

  /** Placar arcade na faixa de cima, dica, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(6,18,34,.88)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#7dffcf";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    if (maxLives <= 4) for (let i = 0; i < maxLives; i += 1) drawHeart(context, 112 + i * 16, 12, i < lives);
    else {
      drawHeart(context, 112, 12, lives > 0);
      context.fillStyle = "#ffd0da";
      context.fillText(`×${lives}`, 130, 18);
    }
    context.textAlign = "right";
    if (act === 1) {
      const saved = fish.filter((entry) => entry.state === "saved").length;
      context.fillStyle = saved === fish.length ? "#7dffcf" : "#8ff0ff";
      context.fillText(t("campaign.pondHudFish", { count: saved, total: fish.length }), width - 14, 18);
    } else {
      const barWidth = 92, left = width - 14 - barWidth;
      context.fillStyle = "#ffd27a";
      context.fillText(t("campaign.pondBossName"), left - 8, 18);
      context.fillStyle = "#05070d";
      context.fillRect(left - 2, 11, barWidth + 4, 14);
      for (let i = 0; i < CATFISH_HP; i += 1) {
        context.fillStyle = i < boss.hp ? (boss.hp === 1 ? "#ff6b8b" : "#ffe14d") : "#26384c";
        context.fillRect(left + i * (barWidth / CATFISH_HP), 13, barWidth / CATFISH_HP - 2, 10);
      }
    }

    if (phase === "playing" && actTime < HINT_SECONDS && banner.time > 1) {
      context.globalAlpha = Math.min(1, (HINT_SECONDS - actTime) * 2);
      context.fillStyle = "rgba(6,18,34,.88)";
      context.fillRect(6, height - 28, width - 12, 20);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t(act === 1 ? "campaign.pondHint1" : "campaign.pondHint2"), width / 2, height - 18);
      context.globalAlpha = 1;
      context.font = "700 10px Silkscreen, monospace";
    }

    context.textAlign = "center";
    for (const popup of popups) {
      // O texto não sai pelos lados da arena.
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
    "campaign.pondBannerRumble": 2.2,
    "campaign.pondBannerAct2": 1.6,
    "campaign.pondBannerDone": FREED_SECONDS,
    "campaign.bannerGameOver": RESPAWN_SECONDS + 1,
  };
  const drawBanner = (context, width, height) => {
    const duration = BANNER_SECONDS[banner.key] || 1.1;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    // No tremor e no fim, a faixa sobe para não cobrir o Bagrão.
    const high = ["campaign.pondBannerRumble", "campaign.pondBannerAct2", "campaign.pondBannerDone"].includes(banner.key);
    const midY = high ? 84 : height / 2 - 10;
    const bandHeight = banner.sub ? 62 : 44;
    context.globalAlpha = Math.min(enter, leave);
    context.fillStyle = "rgba(6,18,34,.86)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    context.fillStyle = "#7dffcf";
    context.fillRect(0, midY - bandHeight / 2, width, 2);
    context.fillRect(0, midY + bandHeight / 2 - 2, width, 2);
    context.textAlign = "center";
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#8ff0ff";
      context.fillText(t(banner.sub), width / 2, midY - 16);
    }
    context.font = "700 20px Silkscreen, monospace";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    const bad = ["campaign.bannerGameOver", "campaign.bannerOuch"].includes(banner.key);
    const scale = 0.6 + enter * 0.4;
    context.translate(width / 2, midY + (banner.sub ? 6 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#05070d";
    context.fillText(t(banner.key), 2, 2);
    context.fillStyle = bad ? (blink ? "#ff6b8b" : "#ffd0da") : (blink ? "#fff6a8" : "#7dffcf");
    context.fillText(t(banner.key), 0, 0);
  };

  return {
    tick, view, drawOverlay, fish, boss, shocks, drops, whisks,
    get act() { return act; },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
  };
}
