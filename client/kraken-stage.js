// Chefe da ilha: o Kraken Voltaico.
// A metade de cima da arena é mar (onde fica a cabeça do Kraken) e a de baixo é
// praia. O Kraken ataca com os tentáculos: avisa onde vai bater, golpeia e deixa
// o tentáculo caído na areia por alguns segundos antes de puxá-lo de volta.
// Só nesse intervalo uma explosão do jogador fere o Kraken. Ele também cospe
// tinta e levanta ondas, que não podem ser atingidas. Ao perder toda a vida,
// os tentáculos voltam para o mar e as duas últimas peças do navio sobem à praia.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

// "~" = mar, "#" = rocha/borda, "." = areia.
export const KRAKEN_LAYOUT = [
  "~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~",
  "#...........#",
  "#...........#",
  "#..#.....#..#",
  "#...........#",
  "#...........#",
  "#############",
];
export const SHORE_ROW = 5;
export const LAST_LAND_ROW = 9;
export const KRAKEN_MAX_HP = 8;
export const KRAKEN_SPAWN = Object.freeze({ x: 6, y: 9 });
export const KRAKEN_ATTACKS = Object.freeze(["slam", "doubleSlam", "sweep", "ink", "wave", "rain"]);
// Ataques de cada fase da luta (vida alta, média e baixa).
const ATTACK_POOLS = [
  ["slam", "sweep", "ink", "slam"],
  ["slam", "doubleSlam", "sweep", "ink", "wave"],
  ["doubleSlam", "sweep", "rain", "wave", "ink"],
];
const ATTACK_GAP = [1.5, 1.15, 0.85];
const PACE = [1, 0.86, 0.72];

const SLAM_WARN = 1.15;
const SWEEP_WARN = 1.25;
const RAIN_WARN = 0.85;
const STRIKE_SECONDS = 0.14;
const SWEEP_TILES_PER_SECOND = 11;
const SLAM_REST = 2.7;
const SWEEP_REST = 2.4;
const RETRACT_SECONDS = 0.55;
const HURT_SECONDS = 0.5;
const INK_FLIGHT = 1.05;
const INK_PUDDLE_SECONDS = 1.6;
const WAVE_WARN = 1.35;
const WAVE_HIT = 0.6;
const START_LIVES = 3;
const READY_SECONDS = 2.4;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const SINK_SECONDS = 2.6;
const PART_RISE_SECONDS = 0.9;
const FREED_SECONDS = 2.4;
const HIT_POINTS = 1000;
const DEFEAT_POINTS = 5000;
const PART_POINTS = 500;
const T = TILE_SIZE;

export function createKrakenGrid() {
  if (KRAKEN_LAYOUT.length !== BOARD_HEIGHT || KRAKEN_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Kraken layout does not match the board size");
  }
  return KRAKEN_LAYOUT.join("").replaceAll("~", VOID);
}

const center = (tile) => (tile + 0.5) * T;
const tileOf = (pixel) => Math.floor(pixel / T);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Fase da luta pela vida restante: 0 (calmo), 1 (bravo) e 2 (furioso). */
export function krakenRage(hp) {
  if (hp > 5) return 0;
  if (hp > 2) return 1;
  return 2;
}

export function createKrakenStage(state, { random = Math.random, onExplosion = () => {}, onDeath = () => {}, onHit = () => {}, onSlam = () => {}, onPickup = () => {}, onDefeat = () => {} } = {}) {
  state.grid = createKrakenGrid();
  state.manualFinish = true;
  const player = state.players[0];
  player.x = center(KRAKEN_SPAWN.x);
  player.y = center(KRAKEN_SPAWN.y);
  player.facing = "up";
  const spawn = { x: player.x, y: player.y };
  const pick = (list) => list[Math.floor(random() * list.length) % list.length];
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : state.grid[y * BOARD_WIDTH + x]);
  const isLand = (x, y) => tileAt(x, y) === EMPTY;

  let hp = KRAKEN_MAX_HP;
  let lives = START_LIVES;
  let score = 0;
  let phase = "ready";
  let phaseTime = 0;
  let nextAttack = 1.2;
  let lastAttack = "";
  let tentacleId = 0;
  const head = { x: center(6), targetX: center(6), y: 2.1 * T, hurt: 0, attack: 0, sink: 0, rise: 0 };
  const tentacles = [];
  const inks = [];
  const puddles = [];
  let wave = null;
  const rewards = [
    { kind: "propeller", x: 4, y: SHORE_ROW + 1, visible: false, collected: false, age: 0 },
    { kind: "helm", x: 8, y: SHORE_ROW + 1, visible: false, collected: false, age: 0 },
  ];
  let banner = { key: "campaign.krakenBannerReady", sub: "campaign.krakenBannerStage", time: 0 };
  const popups = [];

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const rage = () => krakenRage(hp);
  const pace = () => PACE[rage()];
  const playerTile = () => ({ x: tileOf(player.x), y: tileOf(player.y) });

  // ---------------------------------------------------------------- Tentáculos

  // Golpe de cima: o tentáculo sai do mar na coluna e cai sobre a praia até bater numa rocha.
  const addSlam = (column, { warn = SLAM_WARN * pace(), delay = 0 } = {}) => {
    const tiles = [];
    for (let y = SHORE_ROW; y <= LAST_LAND_ROW && isLand(column, y); y += 1) tiles.push({ x: column, y });
    if (!tiles.length) return;
    const anchor = { x: center(column), y: (SHORE_ROW - 0.35) * T };
    tentacles.push({
      id: ++tentacleId, kind: "slam", state: delay > 0 ? "wait" : "warn", time: 0,
      duration: delay > 0 ? delay : warn, warn, rest: SLAM_REST, tiles, anchor,
      path: [anchor, ...tiles.map((tile) => ({ x: center(tile.x), y: center(tile.y) }))],
      side: column < BOARD_WIDTH / 2 ? -1 : 1, hit: false,
    });
  };

  // Varredura: o tentáculo sai do mar pela lateral e arrasta a fileira inteira.
  const addSweep = (row, fromLeft) => {
    const columns = [];
    for (let x = 1; x < BOARD_WIDTH - 1; x += 1) columns.push(x);
    if (!fromLeft) columns.reverse();
    const tiles = columns.map((x) => ({ x, y: row }));
    const edgeX = fromLeft ? 0.45 * T : (BOARD_WIDTH - 0.45) * T;
    const anchor = { x: edgeX, y: (SHORE_ROW - 0.35) * T };
    const warn = SWEEP_WARN * pace();
    tentacles.push({
      id: ++tentacleId, kind: "sweep", state: "warn", time: 0, duration: warn, warn, rest: SWEEP_REST, tiles, anchor,
      path: [anchor, { x: edgeX, y: center(row) }, ...tiles.map((tile) => ({ x: center(tile.x), y: center(tile.y) }))],
      side: fromLeft ? -1 : 1, hit: false,
    });
  };

  const nearbyColumn = (column, minDistance) => {
    const options = [];
    for (let x = 1; x < BOARD_WIDTH - 1; x += 1) if (Math.abs(x - column) >= minDistance) options.push(x);
    return pick(options);
  };

  const startAttack = (kind) => {
    const { x: px, y: py } = playerTile();
    const column = clamp(px, 1, BOARD_WIDTH - 2);
    const row = clamp(py, SHORE_ROW, LAST_LAND_ROW);
    lastAttack = kind;
    head.attack = 0.8;
    if (kind === "slam") {
      addSlam(column);
      head.targetX = center(column);
    } else if (kind === "doubleSlam") {
      addSlam(column);
      addSlam(nearbyColumn(column, 3));
      head.targetX = center(column);
    } else if (kind === "rain") {
      const columns = [column, clamp(column + (random() < 0.5 ? -2 : 2), 1, BOARD_WIDTH - 2), nearbyColumn(column, 4)];
      columns.forEach((x, index) => addSlam(x, { warn: RAIN_WARN, delay: index * 0.55 }));
      head.targetX = center(column);
    } else if (kind === "sweep") {
      addSweep(row, player.x < (BOARD_WIDTH * T) / 2 ? random() < 0.7 : random() < 0.3);
    } else if (kind === "ink") {
      const count = 3 + rage();
      const targets = [{ x: px, y: row }];
      for (let i = 1; i < count; i += 1) {
        const x = clamp(px + Math.round((random() - 0.5) * 5), 1, BOARD_WIDTH - 2);
        const y = clamp(row + Math.round((random() - 0.5) * 3), SHORE_ROW, LAST_LAND_ROW);
        if (isLand(x, y)) targets.push({ x, y });
      }
      targets.forEach((target, index) => inks.push({ ...target, fromX: head.x, fromY: head.y + 6, time: -index * 0.2, flight: INK_FLIGHT * pace() }));
      head.targetX = center(column);
    } else if (kind === "wave") {
      wave = { time: 0, rows: [SHORE_ROW, SHORE_ROW + 1], warn: WAVE_WARN * pace() };
    }
  };

  const chooseAttack = () => {
    const pool = ATTACK_POOLS[rage()].filter((kind) => kind !== lastAttack);
    return pick(pool);
  };

  const busy = () => tentacles.length > 0 || inks.length > 0 || wave !== null;

  const lethalTiles = () => {
    const lethal = new Set();
    for (const tentacle of tentacles) {
      if (tentacle.state !== "strike") continue;
      const reach = tentacle.kind === "sweep"
        ? Math.ceil((tentacle.time / tentacle.duration) * tentacle.tiles.length)
        : tentacle.tiles.length;
      tentacle.tiles.slice(0, Math.max(1, reach)).forEach((tile) => lethal.add(`${tile.x},${tile.y}`));
    }
    if (wave && wave.time >= wave.warn && wave.time < wave.warn + WAVE_HIT) {
      for (const y of wave.rows) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) lethal.add(`${x},${y}`);
    }
    return lethal;
  };

  const setState = (tentacle, next, duration) => {
    tentacle.state = next;
    tentacle.time = 0;
    tentacle.duration = duration;
  };

  const updateTentacles = () => {
    for (let i = tentacles.length - 1; i >= 0; i -= 1) {
      const tentacle = tentacles[i];
      tentacle.time += TICK_SECONDS;
      if (tentacle.time < tentacle.duration) continue;
      if (tentacle.state === "wait") setState(tentacle, "warn", tentacle.warn);
      else if (tentacle.state === "warn") {
        const strike = tentacle.kind === "sweep" ? tentacle.tiles.length / SWEEP_TILES_PER_SECOND : STRIKE_SECONDS;
        setState(tentacle, "strike", strike);
        onSlam(tentacle.kind);
      } else if (tentacle.state === "strike") setState(tentacle, "rest", tentacle.rest);
      else if (tentacle.state === "rest") setState(tentacle, "retract", RETRACT_SECONDS);
      else tentacles.splice(i, 1);
    }
  };

  const updateInks = () => {
    for (let i = inks.length - 1; i >= 0; i -= 1) {
      const ink = inks[i];
      ink.time += TICK_SECONDS;
      if (ink.time < ink.flight) continue;
      inks.splice(i, 1);
      puddles.push({ x: ink.x, y: ink.y, age: 0 });
      const tile = playerTile();
      if (player.alive && player.invincibleUntilTick <= state.tick && tile.x === ink.x && tile.y === ink.y) player.alive = false;
    }
    for (let i = puddles.length - 1; i >= 0; i -= 1) {
      puddles[i].age += TICK_SECONDS;
      if (puddles[i].age > INK_PUDDLE_SECONDS) puddles.splice(i, 1);
    }
  };

  const updateWave = () => {
    if (!wave) return;
    wave.time += TICK_SECONDS;
    if (wave.time >= wave.warn + WAVE_HIT + 0.4) wave = null;
  };

  // Uma explosão sobre um tentáculo caído fere o Kraken; o tentáculo volta ferido.
  const applyBlasts = () => {
    if (!state.blasts.length) return;
    const blasts = new Set(state.blasts.map((blast) => `${blast.x},${blast.y}`));
    for (const tentacle of tentacles) {
      if (tentacle.state !== "rest" || tentacle.hit) continue;
      const struck = tentacle.tiles.find((tile) => blasts.has(`${tile.x},${tile.y}`));
      if (!struck) continue;
      tentacle.hit = true;
      setState(tentacle, "hurt", HURT_SECONDS);
      const before = rage();
      hp = Math.max(0, hp - 1);
      score += HIT_POINTS;
      head.hurt = 0.6;
      addPopup(center(struck.x), center(struck.y) - 12, `-1 · ${HIT_POINTS}`, "#ff9ad8");
      onHit(hp);
      if (hp <= 0) { defeat(); return; }
      if (rage() > before) showBanner(rage() === 2 ? "campaign.krakenBannerFury" : "campaign.krakenBannerAngry");
    }
  };

  const defeat = () => {
    phase = "defeated";
    phaseTime = 0;
    score += DEFEAT_POINTS;
    for (const tentacle of tentacles) if (tentacle.state !== "hurt") setState(tentacle, "retract", RETRACT_SECONDS * 1.6);
    inks.length = 0;
    wave = null;
    showBanner("campaign.krakenBannerDefeated", "campaign.krakenBannerDefeatedSub");
    onDefeat();
  };

  const revealParts = () => {
    for (const reward of rewards) reward.visible = true;
  };

  const collectParts = () => {
    const tile = playerTile();
    for (const reward of rewards) {
      if (!reward.visible || reward.collected || reward.age < PART_RISE_SECONDS || reward.x !== tile.x || reward.y !== tile.y) continue;
      reward.collected = true;
      score += PART_POINTS;
      addPopup(center(reward.x), reward.y * T - 6, t("campaign.krakenPartShort"), "#ffe14d");
      onPickup(reward.kind);
    }
    if (rewards.every((reward) => reward.collected)) {
      phase = "freed";
      phaseTime = 0;
      showBanner("campaign.krakenBannerDone");
    }
  };

  const calmDown = () => {
    for (const tentacle of tentacles) if (tentacle.state !== "hurt" && tentacle.state !== "retract") setState(tentacle, "retract", RETRACT_SECONDS);
    for (let i = tentacles.length - 1; i >= 0; i -= 1) if (tentacles[i].state === "wait") tentacles.splice(i, 1);
    inks.length = 0;
    wave = null;
    nextAttack = 2;
  };

  const respawn = () => {
    player.alive = true;
    player.x = spawn.x;
    player.y = spawn.y;
    player.moveTarget = null;
    player.queuedDirection = null;
    player.invincibleUntilTick = state.tick + Math.round(RESPAWN_SHIELD_SECONDS * TICK_RATE);
  };

  const updateHead = () => {
    head.hurt = Math.max(0, head.hurt - TICK_SECONDS);
    head.attack = Math.max(0, head.attack - TICK_SECONDS);
    head.rise = Math.min(1, head.rise + TICK_SECONDS / 1.2);
    // A cabeça nada devagar para perto de onde vai atacar, sempre no mar.
    const target = clamp(head.targetX, center(2), center(BOARD_WIDTH - 3));
    head.x += clamp(target - head.x, -55 * TICK_SECONDS, 55 * TICK_SECONDS);
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    for (const reward of rewards) if (reward.visible) reward.age += TICK_SECONDS;
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.2) popups.shift();
    updateHead();
  };

  /** Avança um tick da luta. Devolve "win" ou "defeat" quando ela acaba. */
  const tick = (input) => {
    advanceTimers();
    if (phase === "ready") {
      if (phaseTime >= READY_SECONDS) {
        phase = "playing";
        phaseTime = 0;
        showBanner("campaign.bannerGo");
      }
      return null;
    }
    if (phase === "dead") {
      updateTentacles();
      if (phaseTime < RESPAWN_SECONDS) return null;
      if (lives <= 0) return "defeat";
      respawn();
      phase = "playing";
      phaseTime = 0;
      return null;
    }
    if (phase === "defeated" || phase === "freed") {
      updateTentacles();
      head.sink = Math.min(1, phaseTime / SINK_SECONDS);
      if (phase === "defeated" && phaseTime >= SINK_SECONDS * 0.8 && !rewards[0].visible) revealParts();
      const blastCount = state.blasts.length;
      step(state, { [player.id]: phase === "freed" ? { ...input, drop: false, detonate: false, special: false } : input });
      if (state.blasts.length > blastCount) onExplosion();
      if (phase === "freed") return phaseTime >= FREED_SECONDS ? "win" : null;
      if (player.alive) collectParts();
      else respawn();
      return null;
    }

    const blastCount = state.blasts.length;
    step(state, { [player.id]: input });
    if (state.blasts.length > blastCount) onExplosion();
    updateTentacles();
    applyBlasts();
    if (phase !== "playing") return null;
    updateInks();
    updateWave();
    if (!busy()) {
      nextAttack -= TICK_SECONDS;
      if (nextAttack <= 0) {
        startAttack(chooseAttack());
        nextAttack = ATTACK_GAP[rage()];
      }
    }
    if (player.alive && player.invincibleUntilTick <= state.tick) {
      const tile = playerTile();
      if (lethalTiles().has(`${tile.x},${tile.y}`)) player.alive = false;
    }
    if (!player.alive) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      calmDown();
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
    }
    return null;
  };

  const view = () => ({
    head: { ...head },
    tentacles,
    inks,
    puddles,
    wave,
    rewards: rewards.filter((reward) => reward.visible && !reward.collected),
    hp,
    maxHp: KRAKEN_MAX_HP,
    rage: rage(),
    defeated: phase === "defeated" || phase === "freed",
  });

  /** Placar arcade com corações, pontos e a barra de vida do Kraken. */
  const drawOverlay = (context, width, height) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(5,3,15,.82)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#ff4fa3";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    for (let i = 0; i < START_LIVES; i += 1) drawHeart(context, 128 + i * 16, 12, i < lives);
    // Barra de vida do chefe, em blocos.
    const barX = 206, barY = 12, block = 15, gap = 3;
    context.fillStyle = "#c9a6ff";
    context.font = "700 8px Silkscreen, monospace";
    context.fillText("KRAKEN", barX, 18);
    const blocksX = barX + 50;
    for (let i = 0; i < KRAKEN_MAX_HP; i += 1) {
      const x = blocksX + i * (block + gap);
      context.fillStyle = "#05030f";
      context.fillRect(x - 1, barY - 1, block + 2, 14);
      const full = i < hp;
      context.fillStyle = full ? (rage() === 2 ? "#ff4f6d" : rage() === 1 ? "#ff8a3d" : "#b05cff") : "#2a1f4c";
      context.fillRect(x, barY, block, 12);
      if (full) {
        context.fillStyle = "rgba(255,255,255,.35)";
        context.fillRect(x, barY, block, 3);
      }
    }

    for (const popup of popups) {
      const rise = popup.age * 26;
      context.globalAlpha = Math.max(0, 1 - popup.age / 1.2);
      context.textAlign = "center";
      context.font = "700 10px Silkscreen, monospace";
      context.fillStyle = "#05070d";
      context.fillText(popup.text, popup.x + 1, popup.y - rise + 1);
      context.fillStyle = popup.color;
      context.fillText(popup.text, popup.x, popup.y - rise);
    }
    context.globalAlpha = 1;
    drawBanner(context, width, height);
    context.restore();
  };

  const bannerDuration = () => {
    if (banner.key === "campaign.krakenBannerReady") return READY_SECONDS;
    if (banner.key === "campaign.krakenBannerDone") return FREED_SECONDS;
    if (banner.key === "campaign.bannerGameOver") return RESPAWN_SECONDS + 1;
    if (banner.key === "campaign.krakenBannerDefeated") return 2.8;
    if (banner.key === "campaign.krakenBannerAngry" || banner.key === "campaign.krakenBannerFury") return 1.6;
    return 1.1;
  };

  const drawBanner = (context, width, height) => {
    const duration = bannerDuration();
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    const midY = height / 2 + 20;
    context.globalAlpha = Math.min(enter, leave);
    const bandHeight = banner.sub ? 62 : 44;
    context.fillStyle = "rgba(5,3,15,.8)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    context.fillStyle = "#ff4fa3";
    context.fillRect(0, midY - bandHeight / 2, width, 2);
    context.fillRect(0, midY + bandHeight / 2 - 2, width, 2);
    context.textAlign = "center";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#c9a6ff";
      context.fillText(t(banner.sub), width / 2, midY - 16);
    }
    context.font = "700 20px Silkscreen, monospace";
    const scale = 0.6 + enter * 0.4;
    context.save();
    context.translate(width / 2, midY + (banner.sub ? 6 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#05070d";
    context.fillText(t(banner.key), 2, 2);
    const danger = ["campaign.bannerGameOver", "campaign.bannerOuch", "campaign.krakenBannerAngry", "campaign.krakenBannerFury"].includes(banner.key);
    context.fillStyle = danger ? (blink ? "#ff6b8b" : "#ffd0da") : (blink ? "#fff6a8" : "#ffe14d");
    context.fillText(t(banner.key), 0, 0);
    context.restore();
    context.globalAlpha = 1;
  };

  return {
    tick,
    view,
    drawOverlay,
    tentacles,
    inks,
    rewards,
    startAttack,
    get hp() { return hp; },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
    get wave() { return wave; },
  };
}
