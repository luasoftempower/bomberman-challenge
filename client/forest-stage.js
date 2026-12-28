// Fase 2 (Bosque dos Sussurros) no estilo arcade.
// Os insetos não soltam bombas: andam pelos corredores e matam o jogador por contato.
// Eles não se ferem entre si; só as explosões do jogador os derrubam.
// No centro há uma jaula com o capitão: protegida por um escudo até o último inseto
// cair, depois ela aguenta algumas explosões até quebrar e soltar o capitão.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { insectIconCanvas } from "./forest-creatures.js";

// "#" = borda/pilar de pedra, "o" = toco destrutível, "C" = jaula do capitão.
// Grade de pilares clássica com uma clareira em volta da jaula.
export const FOREST_LAYOUT = [
  "#############",
  "#...o.o.o...#",
  "#.#o#.#.#o#.#",
  "#.o..o.o..o.#",
  "#o#.#...#.#o#",
  "#..o..C..o..#",
  "#o#.#...#.#o#",
  "#.o..o.o..o.#",
  "#.#o#.#.#o#.#",
  "#...o.o.o...#",
  "#############",
];

export const FOREST_INSECTS = Object.freeze([
  { type: "beetle", variant: 0, nameKey: "campaign.bugOne", x: 11, y: 1 },
  { type: "moth", variant: 0, nameKey: "campaign.bugTwo", x: 6, y: 3 },
  { type: "mantis", variant: 0, nameKey: "campaign.bugThree", x: 11, y: 9 },
  { type: "beetle", variant: 1, nameKey: "campaign.bugFour", x: 1, y: 9 },
  { type: "moth", variant: 1, nameKey: "campaign.bugFive", x: 6, y: 7 },
]);

const INSECT_RULES = {
  // speed em px/s (o jogador anda a 112).
  beetle: { speed: 50, points: 100, turnChance: 0.35 },
  moth: { speed: 44, points: 200, turnChance: 0.5, overCrates: true, pursueChance: 0.3 },
  mantis: { speed: 58, chaseSpeed: 78, points: 400, turnChance: 0.3, chaseRange: 7 },
};
const CAGE_POINTS = 1000;
const CAGE_HP = 3;
const START_LIVES = 3;
const CONTACT_DISTANCE = 23;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const FREED_SECONDS = 3;
const DYING_SECONDS = 0.7;

const DIRS = [
  { x: 0, y: -1, name: "up" },
  { x: 1, y: 0, name: "right" },
  { x: 0, y: 1, name: "down" },
  { x: -1, y: 0, name: "left" },
];
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

export function createForestGrid() {
  if (FOREST_LAYOUT.length !== BOARD_HEIGHT || FOREST_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Forest layout does not match the board size");
  }
  return FOREST_LAYOUT.join("").replace("C", CRATE);
}

function findCage() {
  const index = FOREST_LAYOUT.join("").indexOf("C");
  return { x: index % BOARD_WIDTH, y: Math.floor(index / BOARD_WIDTH) };
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;

export function createForestStage(state, { random = Math.random, onExplosion = () => {}, onDeath = () => {}, onCageHit = () => {} } = {}) {
  const cageTile = findCage();
  state.grid = createForestGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const spawn = { x: player.x, y: player.y };

  const cage = { ...cageTile, hp: CAGE_HP, maxHp: CAGE_HP, locked: true, hitFlash: 0, broken: false, brokenFor: 0 };
  const enemies = FOREST_INSECTS.map((spec, index) => ({
    id: index + 1,
    type: spec.type,
    variant: spec.variant,
    nameKey: spec.nameKey,
    tile: { x: spec.x, y: spec.y },
    from: null,
    target: null,
    x: center(spec.x),
    y: center(spec.y),
    dir: "down",
    alive: true,
    dying: 0,
    chasing: false,
  }));

  let phase = "ready";
  let phaseTime = 0;
  let lives = START_LIVES;
  let score = 0;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.bannerStage" };
  const popups = [];

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });

  const passable = (x, y, enemy) => {
    if (x === cage.x && y === cage.y) return false;
    const tile = tileAt(state.grid, x, y);
    if (tile === EMPTY) {
      // Bombas bloqueiam todos os insetos.
    } else if (!(tile === CRATE && INSECT_RULES[enemy.type].overCrates)) return false;
    return !state.bombs.some((bomb) => bomb.x === x && bomb.y === y);
  };

  const playerTile = () => ({ x: Math.floor(player.x / TILE_SIZE), y: Math.floor(player.y / TILE_SIZE) });

  // Distância a pé até o jogador (para o louva-deus caçar pelos corredores).
  let chaseMap = null, chaseMapTick = -1;
  const distancesToPlayer = (enemy) => {
    if (chaseMapTick === state.tick && chaseMap) return chaseMap;
    const start = playerTile();
    const distance = new Map([[`${start.x},${start.y}`, 0]]);
    const queue = [start];
    while (queue.length) {
      const current = queue.shift();
      const base = distance.get(`${current.x},${current.y}`);
      for (const dir of DIRS) {
        const nx = current.x + dir.x, ny = current.y + dir.y, key = `${nx},${ny}`;
        if (distance.has(key) || !passable(nx, ny, enemy)) continue;
        distance.set(key, base + 1);
        queue.push({ x: nx, y: ny });
      }
    }
    chaseMap = distance;
    chaseMapTick = state.tick;
    return distance;
  };

  const chooseDirection = (enemy) => {
    const rules = INSECT_RULES[enemy.type];
    const options = DIRS.filter((dir) => passable(enemy.tile.x + dir.x, enemy.tile.y + dir.y, enemy));
    if (!options.length) return null;
    const forward = options.filter((dir) => dir.name !== OPPOSITE[enemy.dir]);
    const pool = forward.length ? forward : options;
    enemy.chasing = false;

    if (enemy.type === "mantis" && player.alive) {
      const map = distancesToPlayer(enemy);
      const here = map.get(`${enemy.tile.x},${enemy.tile.y}`);
      if (here !== undefined && here <= rules.chaseRange) {
        enemy.chasing = true;
        let best = Infinity, picks = [];
        for (const dir of options) {
          const value = map.get(`${enemy.tile.x + dir.x},${enemy.tile.y + dir.y}`) ?? Infinity;
          if (value < best) { best = value; picks = [dir]; } else if (value === best) picks.push(dir);
        }
        if (picks.length) return picks[Math.floor(random() * picks.length)];
      }
    }
    if (rules.pursueChance && player.alive && random() < rules.pursueChance) {
      const target = playerTile();
      const sorted = [...pool].sort((a, b) =>
        (Math.abs(enemy.tile.x + a.x - target.x) + Math.abs(enemy.tile.y + a.y - target.y))
        - (Math.abs(enemy.tile.x + b.x - target.x) + Math.abs(enemy.tile.y + b.y - target.y)));
      return sorted[0];
    }
    const keepGoing = pool.find((dir) => dir.name === enemy.dir);
    if (keepGoing && (pool.length === 1 || random() > rules.turnChance)) return keepGoing;
    return pool[Math.floor(random() * pool.length)];
  };

  const moveEnemy = (enemy) => {
    const rules = INSECT_RULES[enemy.type];
    if (!enemy.target) {
      const dir = chooseDirection(enemy);
      if (!dir) return;
      enemy.dir = dir.name;
      enemy.from = { ...enemy.tile };
      enemy.target = { x: enemy.tile.x + dir.x, y: enemy.tile.y + dir.y };
    } else if (!passable(enemy.target.x, enemy.target.y, enemy)) {
      // Uma bomba apareceu no caminho: dá meia-volta (ou espera, se cercado).
      if (!enemy.from || !passable(enemy.from.x, enemy.from.y, enemy)) return;
      const back = enemy.from;
      enemy.from = enemy.target;
      enemy.target = back;
      enemy.dir = OPPOSITE[enemy.dir];
    }
    let remaining = ((enemy.chasing && rules.chaseSpeed) || rules.speed) * TICK_SECONDS;
    const goalX = center(enemy.target.x), goalY = center(enemy.target.y);
    const dx = goalX - enemy.x, dy = goalY - enemy.y;
    const distance = Math.abs(dx) + Math.abs(dy);
    if (remaining >= distance) {
      enemy.x = goalX;
      enemy.y = goalY;
      enemy.tile = { ...enemy.target };
      enemy.target = null;
    } else {
      if (dx) enemy.x += Math.sign(dx) * remaining;
      else enemy.y += Math.sign(dy) * remaining;
    }
    // Enquanto anda, a célula "ocupada" é a mais próxima do centro do corpo.
    if (enemy.target) enemy.tile = { x: Math.floor(enemy.x / TILE_SIZE), y: Math.floor(enemy.y / TILE_SIZE) };
    if (enemy.target && enemy.tile.x === enemy.target.x && enemy.tile.y === enemy.target.y) enemy.from = null;
  };

  const killEnemies = () => {
    if (!state.blasts.length) return;
    const lethal = new Set(state.blasts.map((blast) => `${blast.x},${blast.y}`));
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const key = `${Math.floor(enemy.x / TILE_SIZE)},${Math.floor(enemy.y / TILE_SIZE)}`;
      if (!lethal.has(key)) continue;
      enemy.alive = false;
      enemy.dying = 0.0001;
      enemy.chasing = false;
      const points = INSECT_RULES[enemy.type].points;
      score += points;
      addPopup(enemy.x, enemy.y - 10, String(points));
    }
    if (cage.locked && enemies.every((enemy) => !enemy.alive)) {
      cage.locked = false;
      showBanner("campaign.bannerUnlocked", "campaign.bannerUnlockedSub");
    }
  };

  const checkCage = () => {
    if (cage.broken || tileAt(state.grid, cage.x, cage.y) === CRATE) return;
    // Uma explosão atingiu a jaula (a simulação a tratou como toco).
    const restore = () => {
      const cells = state.grid.split("");
      cells[cage.y * BOARD_WIDTH + cage.x] = CRATE;
      state.grid = cells.join("");
    };
    cage.hitFlash = 0.5;
    if (cage.locked) {
      restore();
      addPopup(center(cage.x), cage.y * TILE_SIZE - 20, t("campaign.bannerImmune"), "#8ff0ff");
      onCageHit(false);
      return;
    }
    cage.hp -= 1;
    onCageHit(true);
    if (cage.hp > 0) {
      restore();
      return;
    }
    cage.broken = true;
    score += CAGE_POINTS;
    addPopup(center(cage.x), cage.y * TILE_SIZE - 26, String(CAGE_POINTS));
    showBanner("campaign.bannerFreed");
    phase = "freed";
    phaseTime = 0;
  };

  const touchesPlayer = () => {
    if (!player.alive || player.invincibleUntilTick > state.tick) return false;
    return enemies.some((enemy) => enemy.alive && Math.hypot(enemy.x - player.x, enemy.y - player.y) < CONTACT_DISTANCE);
  };

  const respawn = () => {
    player.alive = true;
    player.x = spawn.x;
    player.y = spawn.y;
    player.moveTarget = null;
    player.queuedDirection = null;
    player.invincibleUntilTick = state.tick + Math.round(RESPAWN_SHIELD_SECONDS * TICK_RATE);
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    cage.hitFlash = Math.max(0, cage.hitFlash - TICK_SECONDS);
    if (cage.broken) cage.brokenFor += TICK_SECONDS;
    for (const enemy of enemies) if (enemy.dying) enemy.dying += TICK_SECONDS;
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
    if (phase === "freed") return phaseTime >= FREED_SECONDS ? "win" : null;

    const blastCount = state.blasts.length;
    step(state, { [player.id]: input });
    if (state.blasts.length > blastCount) onExplosion();
    checkCage();
    killEnemies();
    if (phase !== "playing") return null;
    for (const enemy of enemies) if (enemy.alive) moveEnemy(enemy);
    if (touchesPlayer()) player.alive = false;
    if (!player.alive) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
    }
    return null;
  };

  const view = () => ({
    cage,
    enemies: enemies.filter((enemy) => enemy.alive || enemy.dying < DYING_SECONDS),
  });

  /** Placar arcade na faixa de cima da arena, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height, time) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    // Faixa do placar sobre a cerca superior.
    context.fillStyle = "rgba(4,10,8,.82)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#8da978";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#f4ffd0";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    // Vidas.
    for (let i = 0; i < START_LIVES; i += 1) drawHeart(context, 128 + i * 16, 12, i < lives);
    // Insetos restantes e estado da jaula.
    const remaining = enemies.filter((enemy) => enemy.alive).length;
    const icon = insectIconCanvas("beetle");
    context.drawImage(icon, 0, 0, icon.width, icon.height, 214, 9, 18, 18);
    context.fillStyle = remaining ? "#c6f28b" : "#6b7f66";
    context.fillText(`×${remaining}`, 236, 18);
    context.textAlign = "right";
    context.fillStyle = cage.broken ? "#ffd24d" : cage.locked ? "#8ff0ff" : "#ff9b76";
    const cageText = cage.broken ? t("campaign.cageFree")
      : cage.locked ? t("campaign.cageShielded")
        : t("campaign.cageOpen", { hp: cage.hp, max: cage.maxHp });
    context.fillText(cageText, width - 14, 18);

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

    drawBanner(context, width, height, time);
    context.restore();
  };

  const drawBanner = (context, width, height) => {
    const duration = banner.key === "campaign.bannerReady" ? READY_SECONDS
      : banner.key === "campaign.bannerFreed" ? FREED_SECONDS
        : banner.key === "campaign.bannerGameOver" ? RESPAWN_SECONDS + 1
          : banner.key === "campaign.bannerUnlocked" ? 2.6 : 1.1;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    const alpha = Math.min(enter, leave);
    const midY = height / 2 - 10;
    context.globalAlpha = alpha;
    const bandHeight = banner.sub ? 62 : 44;
    context.fillStyle = "rgba(4,10,8,.78)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    context.fillStyle = "#c6f28b";
    context.fillRect(0, midY - bandHeight / 2, width, 2);
    context.fillRect(0, midY + bandHeight / 2 - 2, width, 2);
    context.textAlign = "center";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#8ff0d2";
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
      : (blink ? "#fff6a8" : "#ffd24d");
    context.fillText(t(banner.key), 0, 0);
    context.restore();
    context.globalAlpha = 1;
  };

  return {
    tick,
    view,
    drawOverlay,
    enemies,
    cage,
    get lives() { return lives; },
    get score() { return score; },
  };
}

export function drawHeart(context, x, y, filled) {
  const rows = [".kk.kk.", "kRRkRRk", "kRWRRRk", "kRRRRRk", ".kRRRk.", "..kRk..", "...k..."];
  const palette = filled ? { k: "#05070d", R: "#ff4d6d", W: "#ffd0da" } : { k: "#05070d", R: "#2b2f3a", W: "#3a3f4c" };
  rows.forEach((row, ry) => [...row].forEach((cell, rx) => {
    if (cell === ".") return;
    context.fillStyle = palette[cell];
    context.fillRect(x + rx * 2, y + ry * 2, 2, 2);
  }));
}
