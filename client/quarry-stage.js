// Fase 3 (Pedreira Elétrica) no estilo arcade.
// Pequenos golens andam pelos corredores e, quando enxergam o jogador, param,
// erguem uma pedrinha e a arremessam na direção dele. Pedrinha ou contato matam.
// Só as explosões do jogador derrubam os golens. Quando o último cai, surgem no
// centro a peça do navio e a vara de pescar; pegar as duas conclui a fase.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { golemIconCanvas } from "./quarry-art.js";
import { drawHeart } from "./forest-stage.js";

// "#" = borda/pilar de pedra, "o" = rocha quebrável, "R" = onde surgem os itens (chão livre).
export const QUARRY_LAYOUT = [
  "#############",
  "#...o...o...#",
  "#.#o#.#.#o#.#",
  "#.o.o...o.o.#",
  "#o#.#.#.#.#o#",
  "#..o.R.R.o..#",
  "#o#.#.#.#.#o#",
  "#.o.o...o.o.#",
  "#.#o#.#.#o#.#",
  "#...o...o...#",
  "#############",
];

export const QUARRY_GOLEMS = Object.freeze([
  { type: "golem", nameKey: "campaign.golemOne", x: 11, y: 1 },
  { type: "golem", nameKey: "campaign.golemTwo", x: 6, y: 3 },
  { type: "crystal", nameKey: "campaign.golemThree", x: 11, y: 9 },
  { type: "golem", nameKey: "campaign.golemFour", x: 1, y: 9 },
  { type: "crystal", nameKey: "campaign.golemFive", x: 6, y: 7 },
]);

const GOLEM_RULES = {
  // speed em px/s (o jogador anda a 112). cooldown em segundos entre arremessos.
  golem: { speed: 38, points: 200, turnChance: 0.35, range: 6, cooldown: [2.2, 3.6], windup: 0.6, spread: [0] },
  crystal: { speed: 32, points: 400, turnChance: 0.3, range: 7, cooldown: [3.2, 4.6], windup: 0.75, spread: [-0.26, 0, 0.26] },
};
const PEBBLE_SPEED = 128;
const PEBBLE_LIFE = 2.6;
const PEBBLE_HIT_DISTANCE = 14;
const START_LIVES = 3;
const CONTACT_DISTANCE = 23;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const FIRST_THROW_DELAY = 1.4;
const FREED_SECONDS = 2.4;
const DYING_SECONDS = 0.7;
const REWARD_POINTS = 500;

const DIRS = [
  { x: 0, y: -1, name: "up" },
  { x: 1, y: 0, name: "right" },
  { x: 0, y: 1, name: "down" },
  { x: -1, y: 0, name: "left" },
];
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

export function createQuarryGrid() {
  if (QUARRY_LAYOUT.length !== BOARD_HEIGHT || QUARRY_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Quarry layout does not match the board size");
  }
  return QUARRY_LAYOUT.join("").replaceAll("R", EMPTY);
}

function rewardTiles() {
  const tiles = [];
  QUARRY_LAYOUT.forEach((row, y) => [...row].forEach((cell, x) => { if (cell === "R") tiles.push({ x, y }); }));
  return tiles;
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;

export function createQuarryStage(state, { random = Math.random, onExplosion = () => {}, onDeath = () => {}, onThrow = () => {}, onPickup = () => {} } = {}) {
  state.grid = createQuarryGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const spawn = { x: player.x, y: player.y };
  const between = ([min, max]) => min + random() * (max - min);

  const golems = QUARRY_GOLEMS.map((spec, index) => ({
    id: index + 1,
    type: spec.type,
    nameKey: spec.nameKey,
    tile: { x: spec.x, y: spec.y },
    from: null,
    target: null,
    x: center(spec.x),
    y: center(spec.y),
    dir: "down",
    alive: true,
    dying: 0,
    cooldown: FIRST_THROW_DELAY + random() * 1.6,
    windup: 0,
    windupTotal: 1,
  }));
  const pebbles = [];
  const [partTile, rodTile] = rewardTiles();
  const rewards = [
    { kind: "capacitor", ...partTile, visible: false, collected: false, age: 0 },
    { kind: "rod", ...rodTile, visible: false, collected: false, age: 0 },
  ];

  let phase = "ready";
  let phaseTime = 0;
  let lives = START_LIVES;
  let score = 0;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.quarryBannerStage" };
  const popups = [];

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });

  const passable = (x, y) => tileAt(state.grid, x, y) === EMPTY && !state.bombs.some((bomb) => bomb.x === x && bomb.y === y);
  const solidAt = (px, py) => {
    const tx = Math.floor(px / TILE_SIZE), ty = Math.floor(py / TILE_SIZE);
    const tile = tileAt(state.grid, tx, ty);
    return tile === undefined || tile === WALL || tile === CRATE || state.bombs.some((bomb) => bomb.x === tx && bomb.y === ty);
  };

  // O golem só arremessa se nada sólido estiver entre ele e o jogador.
  const canSee = (golem) => {
    const dx = player.x - golem.x, dy = player.y - golem.y;
    const distance = Math.hypot(dx, dy);
    if (distance > GOLEM_RULES[golem.type].range * TILE_SIZE) return false;
    const steps = Math.ceil(distance / 8);
    for (let i = 1; i < steps; i += 1) {
      if (solidAt(golem.x + (dx * i) / steps, golem.y + (dy * i) / steps)) return false;
    }
    return true;
  };

  const chooseDirection = (golem) => {
    const options = DIRS.filter((dir) => passable(golem.tile.x + dir.x, golem.tile.y + dir.y));
    if (!options.length) return null;
    const forward = options.filter((dir) => dir.name !== OPPOSITE[golem.dir]);
    const pool = forward.length ? forward : options;
    // De vez em quando o golem vai na direção do jogador, para não ficar só vagando.
    if (player.alive && random() < 0.3) {
      const tx = Math.floor(player.x / TILE_SIZE), ty = Math.floor(player.y / TILE_SIZE);
      return [...pool].sort((a, b) =>
        (Math.abs(golem.tile.x + a.x - tx) + Math.abs(golem.tile.y + a.y - ty))
        - (Math.abs(golem.tile.x + b.x - tx) + Math.abs(golem.tile.y + b.y - ty)))[0];
    }
    const keepGoing = pool.find((dir) => dir.name === golem.dir);
    if (keepGoing && (pool.length === 1 || random() > GOLEM_RULES[golem.type].turnChance)) return keepGoing;
    return pool[Math.floor(random() * pool.length)];
  };

  const faceToward = (golem, x, y) => {
    const dx = x - golem.x, dy = y - golem.y;
    golem.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  };

  const moveGolem = (golem) => {
    const rules = GOLEM_RULES[golem.type];
    if (!golem.target) {
      const dir = chooseDirection(golem);
      if (!dir) return;
      golem.dir = dir.name;
      golem.from = { ...golem.tile };
      golem.target = { x: golem.tile.x + dir.x, y: golem.tile.y + dir.y };
    } else if (!passable(golem.target.x, golem.target.y)) {
      if (!golem.from || !passable(golem.from.x, golem.from.y)) return;
      const back = golem.from;
      golem.from = golem.target;
      golem.target = back;
      golem.dir = OPPOSITE[golem.dir];
    }
    const remaining = rules.speed * TICK_SECONDS;
    const goalX = center(golem.target.x), goalY = center(golem.target.y);
    const dx = goalX - golem.x, dy = goalY - golem.y;
    if (remaining >= Math.abs(dx) + Math.abs(dy)) {
      golem.x = goalX;
      golem.y = goalY;
      golem.tile = { ...golem.target };
      golem.target = null;
    } else if (dx) golem.x += Math.sign(dx) * remaining;
    else golem.y += Math.sign(dy) * remaining;
    if (golem.target) golem.tile = { x: Math.floor(golem.x / TILE_SIZE), y: Math.floor(golem.y / TILE_SIZE) };
    if (golem.target && golem.tile.x === golem.target.x && golem.tile.y === golem.target.y) golem.from = null;
  };

  const throwPebbles = (golem) => {
    const rules = GOLEM_RULES[golem.type];
    const angle = Math.atan2(player.y - golem.y, player.x - golem.x);
    for (const offset of rules.spread) {
      pebbles.push({
        type: golem.type,
        x: golem.x,
        y: golem.y - 6,
        vx: Math.cos(angle + offset) * PEBBLE_SPEED,
        vy: Math.sin(angle + offset) * PEBBLE_SPEED,
        age: 0,
      });
    }
    onThrow();
  };

  const updateGolem = (golem) => {
    const rules = GOLEM_RULES[golem.type];
    if (golem.windup > 0) {
      faceToward(golem, player.x, player.y);
      golem.windup -= TICK_SECONDS;
      if (golem.windup <= 0) {
        golem.windup = 0;
        if (player.alive) throwPebbles(golem);
        golem.cooldown = between(rules.cooldown);
      }
      return;
    }
    golem.cooldown -= TICK_SECONDS;
    // Para no meio da casa para arremessar, para não "deslizar" durante o golpe.
    if (golem.cooldown <= 0 && !golem.target && player.alive && canSee(golem)) {
      golem.windup = rules.windup;
      golem.windupTotal = rules.windup;
      faceToward(golem, player.x, player.y);
      return;
    }
    moveGolem(golem);
  };

  const updatePebbles = () => {
    for (let i = pebbles.length - 1; i >= 0; i -= 1) {
      const pebble = pebbles[i];
      pebble.age += TICK_SECONDS;
      pebble.x += pebble.vx * TICK_SECONDS;
      pebble.y += pebble.vy * TICK_SECONDS;
      if (pebble.age > PEBBLE_LIFE || solidAt(pebble.x, pebble.y)) {
        pebbles.splice(i, 1);
        continue;
      }
      if (player.alive && player.invincibleUntilTick <= state.tick
        && Math.hypot(pebble.x - player.x, pebble.y - player.y) < PEBBLE_HIT_DISTANCE) {
        pebbles.splice(i, 1);
        player.alive = false;
      }
    }
  };

  const applyBlasts = () => {
    if (!state.blasts.length) return;
    const lethal = new Set(state.blasts.map((blast) => `${blast.x},${blast.y}`));
    const tileKey = (x, y) => `${Math.floor(x / TILE_SIZE)},${Math.floor(y / TILE_SIZE)}`;
    // A explosão também pulveriza as pedrinhas no ar.
    for (let i = pebbles.length - 1; i >= 0; i -= 1) if (lethal.has(tileKey(pebbles[i].x, pebbles[i].y))) pebbles.splice(i, 1);
    for (const golem of golems) {
      if (!golem.alive || !lethal.has(tileKey(golem.x, golem.y))) continue;
      golem.alive = false;
      golem.dying = 0.0001;
      golem.windup = 0;
      const points = GOLEM_RULES[golem.type].points;
      score += points;
      addPopup(golem.x, golem.y - 10, String(points));
    }
    if (golems.every((golem) => !golem.alive) && !rewards[0].visible) revealRewards();
  };

  const revealRewards = () => {
    // Limpa o caminho até os itens, caso alguma bomba ou pedra esteja em cima.
    for (const reward of rewards) reward.visible = true;
    pebbles.length = 0;
    showBanner("campaign.quarryBannerClear", "campaign.quarryBannerClearSub");
  };

  const collectRewards = () => {
    const tx = Math.floor(player.x / TILE_SIZE), ty = Math.floor(player.y / TILE_SIZE);
    for (const reward of rewards) {
      if (!reward.visible || reward.collected || reward.x !== tx || reward.y !== ty) continue;
      reward.collected = true;
      score += REWARD_POINTS;
      addPopup(center(reward.x), reward.y * TILE_SIZE - 6, t(reward.kind === "rod" ? "campaign.rodShort" : "campaign.capacitorShort"), "#ffe14d");
      onPickup(reward.kind);
    }
    if (rewards.every((reward) => reward.collected)) {
      showBanner("campaign.quarryBannerDone");
      phase = "freed";
      phaseTime = 0;
    }
  };

  const touchesPlayer = () => {
    if (!player.alive || player.invincibleUntilTick > state.tick) return false;
    return golems.some((golem) => golem.alive && Math.hypot(golem.x - player.x, golem.y - player.y) < CONTACT_DISTANCE);
  };

  const respawn = () => {
    player.alive = true;
    player.x = spawn.x;
    player.y = spawn.y;
    player.moveTarget = null;
    player.queuedDirection = null;
    player.invincibleUntilTick = state.tick + Math.round(RESPAWN_SHIELD_SECONDS * TICK_RATE);
    pebbles.length = 0;
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    for (const golem of golems) if (golem.dying) golem.dying += TICK_SECONDS;
    for (const reward of rewards) if (reward.visible) reward.age += TICK_SECONDS;
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.2) popups.shift();
  };

  /** Avança um tick da fase. Devolve "win" ou "defeat" quando ela acaba. */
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
      if (phaseTime < RESPAWN_SECONDS) return null;
      if (lives <= 0) return "defeat";
      respawn();
      phase = "playing";
      phaseTime = 0;
      return null;
    }
    if (phase === "freed") {
      // O jogador ainda anda pela arena enquanto a vitória é anunciada.
      step(state, { [player.id]: { ...input, drop: false, detonate: false, special: false } });
      return phaseTime >= FREED_SECONDS ? "win" : null;
    }

    const blastCount = state.blasts.length;
    step(state, { [player.id]: input });
    if (state.blasts.length > blastCount) onExplosion();
    applyBlasts();
    for (const golem of golems) if (golem.alive) updateGolem(golem);
    updatePebbles();
    if (touchesPlayer()) player.alive = false;
    if (!player.alive) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
      return null;
    }
    collectRewards();
    return null;
  };

  const view = () => ({
    golems: golems.filter((golem) => golem.alive || golem.dying < DYING_SECONDS),
    pebbles,
    rewards: rewards.filter((reward) => reward.visible),
  });

  /** Placar arcade na faixa de cima da arena, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(5,3,15,.82)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#4ff3ff";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    for (let i = 0; i < START_LIVES; i += 1) drawHeart(context, 128 + i * 16, 12, i < lives);
    const remaining = golems.filter((golem) => golem.alive).length;
    const icon = golemIconCanvas("golem");
    context.drawImage(icon, 0, 0, icon.width, icon.height, 214, 8, 19, 20);
    context.fillStyle = remaining ? "#8fdcff" : "#5d6bb0";
    context.fillText(`×${remaining}`, 238, 18);
    context.textAlign = "right";
    const found = rewards.filter((reward) => reward.collected).length;
    context.fillStyle = remaining ? "#8592d6" : "#ffe14d";
    context.fillText(remaining ? t("campaign.quarryHudGolems") : t("campaign.quarryHudItems", { found, total: rewards.length }), width - 14, 18);

    for (const popup of popups) {
      const rise = popup.age * 26;
      context.globalAlpha = Math.max(0, 1 - popup.age / 1.2);
      context.textAlign = "center";
      context.fillStyle = "#05070d";
      context.fillText(popup.text, popup.x + 1, popup.y - rise + 1);
      context.fillStyle = popup.color;
      context.fillText(popup.text, popup.x, popup.y - rise);
    }
    context.globalAlpha = 1;
    drawBanner(context, width, height);
    context.restore();
  };

  const drawBanner = (context, width, height) => {
    const duration = banner.key === "campaign.bannerReady" ? READY_SECONDS
      : banner.key === "campaign.quarryBannerDone" ? FREED_SECONDS
        : banner.key === "campaign.bannerGameOver" ? RESPAWN_SECONDS + 1
          : banner.key === "campaign.quarryBannerClear" ? 2.6 : 1.1;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    const midY = height / 2 - 10;
    context.globalAlpha = Math.min(enter, leave);
    const bandHeight = banner.sub ? 62 : 44;
    context.fillStyle = "rgba(5,3,15,.8)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    context.fillStyle = "#4ff3ff";
    context.fillRect(0, midY - bandHeight / 2, width, 2);
    context.fillRect(0, midY + bandHeight / 2 - 2, width, 2);
    context.textAlign = "center";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#8fdcff";
      context.fillText(t(banner.sub), width / 2, midY - 16);
    }
    context.font = "700 20px Silkscreen, monospace";
    const scale = 0.6 + enter * 0.4;
    context.save();
    context.translate(width / 2, midY + (banner.sub ? 6 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#05070d";
    context.fillText(t(banner.key), 2, 2);
    context.fillStyle = banner.key === "campaign.bannerGameOver" || banner.key === "campaign.bannerOuch"
      ? (blink ? "#ff6b8b" : "#ffd0da")
      : (blink ? "#fff6a8" : "#ffe14d");
    context.fillText(t(banner.key), 0, 0);
    context.restore();
    context.globalAlpha = 1;
  };

  return {
    tick,
    view,
    drawOverlay,
    golems,
    pebbles,
    rewards,
    get lives() { return lives; },
    get score() { return score; },
  };
}
