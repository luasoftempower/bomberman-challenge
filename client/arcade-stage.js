// "VOLT BLASTER", o jogo da máquina do Fliperama Volt (missão secundária "Recorde Impossível").
// Um arcade de pontos à moda antiga, rodando dentro do gabinete: cada rodada é um
// labirinto de blocos de pixel com "glitches" (os bichinhos da máquina) andando.
// Derrubar blocos, glitches e pegar os chips dá pontos; explodir vários glitches na
// mesma explosão multiplica os pontos (×2, ×4, ×8…). Limpar a rodada dá bônus de
// tempo e começa a próxima, mais difícil. O jogo só acaba no GAME OVER, como num
// fliperama de verdade; o objetivo é passar do recorde do Pipo.
// Só lógica (sem DOM), para os testes rodarem no Node.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE, WALL } from "../shared/constants.js";

/** Vidas por ficha (regra da máquina; não gasta as vidas compradas na cidade). */
export const ARCADE_LIVES = 3;
/** Pontos para ganhar uma vida extra (uma vez só, como nos fliperamas). */
export const EXTRA_LIFE_SCORE = 10000;
export const ROUND_SECONDS = 90;
export const OVERTIME_SECONDS = 45;

export const POINTS = Object.freeze({ crate: 50, chip: 500, roundBase: 1000, timeBonus: 50 });

// Glitches: speed em px/s; turn = chance de virar num cruzamento; pursue = chance de ir na direção do jogador.
export const GLITCH_RULES = Object.freeze({
  blip: { speed: 46, turn: 0.35, pursue: 0, ghost: false, points: 200 },
  zapper: { speed: 62, turn: 0.3, pursue: 0.45, ghost: false, points: 400 },
  phantom: { speed: 40, turn: 0.5, pursue: 0.6, ghost: true, points: 800 },
});

/** Quais glitches aparecem em cada rodada (da 4ª em diante repete a última, mais rápida). */
export const ROUND_WAVES = Object.freeze([
  ["blip", "blip", "blip", "blip", "zapper"],
  ["blip", "blip", "blip", "zapper", "zapper", "phantom"],
  ["blip", "blip", "zapper", "zapper", "zapper", "phantom", "phantom"],
]);

const READY_SECONDS = 2.2;
const DEAD_SECONDS = 1.8;
const CLEAR_SECONDS = 3.2;
const OVER_SECONDS = 3.2;
const SHIELD_SECONDS = 2.6;
const DYING_SECONDS = 0.7;
const CHAIN_SECONDS = 0.45;
const CHIP_SECONDS = 9;
const CHIP_CHANCE = 0.12;
const POWER_CHANCE = 0.16;
const CONTACT_DISTANCE = 24;
const SPAWN = { x: 1, y: 1 };
const DIRS = [
  { name: "up", x: 0, y: -1 }, { name: "down", x: 0, y: 1 }, { name: "left", x: -1, y: 0 }, { name: "right", x: 1, y: 0 },
];
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };
// Pontos onde os glitches nascem, longe do canto do jogador.
const GLITCH_SPAWNS = [
  { x: 11, y: 9 }, { x: 11, y: 1 }, { x: 1, y: 9 }, { x: 7, y: 5 }, { x: 9, y: 7 }, { x: 5, y: 9 }, { x: 11, y: 5 }, { x: 7, y: 1 },
];

const center = (tile) => (tile + 0.5) * TILE_SIZE;
const key = (x, y) => `${x},${y}`;

/** Monta o labirinto de uma rodada: pilares fixos, blocos de pixel e espaço livre em volta de quem nasce. */
export function createArcadeGrid(round, random = Math.random) {
  const clear = new Set([key(1, 1), key(2, 1), key(1, 2), key(3, 1), key(1, 3)]);
  const wave = waveFor(round);
  wave.forEach((_, index) => {
    const spot = GLITCH_SPAWNS[index % GLITCH_SPAWNS.length];
    clear.add(key(spot.x, spot.y));
    for (const dir of DIRS) clear.add(key(spot.x + dir.x, spot.y + dir.y));
  });
  const chance = Math.min(0.72, 0.5 + round * 0.06);
  const cells = [];
  for (let y = 0; y < BOARD_HEIGHT; y += 1) {
    for (let x = 0; x < BOARD_WIDTH; x += 1) {
      const border = x === 0 || y === 0 || x === BOARD_WIDTH - 1 || y === BOARD_HEIGHT - 1;
      const pillar = x % 2 === 0 && y % 2 === 0;
      if (border || pillar) cells.push(WALL);
      else if (!clear.has(key(x, y)) && random() < chance) cells.push(CRATE);
      else cells.push(EMPTY);
    }
  }
  return cells.join("");
}

export function waveFor(round) {
  return ROUND_WAVES[Math.min(round, ROUND_WAVES.length) - 1];
}

/**
 * Cria o jogo da máquina sobre uma partida da simulação (1 jogador).
 * `record` é o recorde a bater. Os callbacks tocam sons e avisam a tela do gabinete.
 */
export function createArcadeStage(state, {
  random = Math.random, record = 0,
  onExplosion = () => {}, onDeath = () => {}, onKill = () => {}, onPickup = () => {}, onRecord = () => {}, onExtraLife = () => {}, onRoundClear = () => {},
} = {}) {
  state.manualFinish = true;
  const player = state.players[0];

  let round = 1;
  let phase = "ready"; // ready → playing → (dead | clear) → … → over
  let phaseTime = 0;
  let lives = ARCADE_LIVES;
  let score = 0;
  let timeLeft = ROUND_SECONDS;
  let recordBroken = false;
  let extraLifeGiven = false;
  let chain = 0;
  let chainTime = 0;
  let clearBonus = { time: 0, round: 0 };
  let hurry = false;
  let glitches = [];
  const chips = [];
  const popups = [];
  const sparks = [];
  let nextId = 1;
  let banner = { key: "ready", time: 0 };

  const showBanner = (name) => { banner = { key: name, time: 0 }; };
  const addPopup = (x, y, label, color = "#fff6a8") => popups.push({ x, y, label, color, age: 0 });
  const tileOf = (entity) => ({ x: Math.floor(entity.x / TILE_SIZE), y: Math.floor(entity.y / TILE_SIZE) });
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? WALL : state.grid[y * BOARD_WIDTH + x]);

  const addScore = (points) => {
    score += points;
    if (!extraLifeGiven && score >= EXTRA_LIFE_SCORE) {
      extraLifeGiven = true;
      lives += 1;
      addPopup(player.x, player.y - 30, "1UP!", "#7dffcf");
      onExtraLife();
    }
    if (!recordBroken && record > 0 && score > record) {
      recordBroken = true;
      showBanner("record");
      onRecord(score);
    }
  };

  const placePlayer = () => {
    player.alive = true;
    player.x = center(SPAWN.x);
    player.y = center(SPAWN.y);
    player.moveTarget = null;
    player.queuedDirection = null;
    player.direction = "down";
    player.invincibleUntilTick = state.tick + Math.round(SHIELD_SECONDS * TICK_RATE);
  };

  const spawnGlitches = () => {
    const speedUp = 1 + Math.max(0, round - ROUND_WAVES.length) * 0.12;
    glitches = waveFor(round).map((type, index) => {
      const spot = GLITCH_SPAWNS[index % GLITCH_SPAWNS.length];
      return {
        id: nextId++, type, home: { ...spot }, tile: { ...spot }, from: null, target: null,
        x: center(spot.x), y: center(spot.y), dir: DIRS[index % 4].name, alive: true, dying: 0,
        speed: GLITCH_RULES[type].speed * speedUp, phase: random() * 6,
      };
    });
  };

  const startRound = () => {
    state.grid = createArcadeGrid(round, random);
    state.bombs = [];
    state.blasts = [];
    state.powerups = [];
    chips.length = 0;
    timeLeft = ROUND_SECONDS;
    hurry = false;
    placePlayer();
    spawnGlitches();
    phase = "ready";
    phaseTime = 0;
    showBanner("ready");
  };

  const passable = (x, y, glitch) => {
    const tile = tileAt(x, y);
    if (tile === WALL) return false;
    if (tile === CRATE && !GLITCH_RULES[glitch.type].ghost) return false;
    // Fantasmas não ficam presos fora do labirinto: nada de parar dentro do bloco da borda.
    return !state.bombs.some((bomb) => bomb.x === x && bomb.y === y);
  };

  const chooseDirection = (glitch) => {
    const rules = GLITCH_RULES[glitch.type];
    const options = DIRS.filter((dir) => passable(glitch.tile.x + dir.x, glitch.tile.y + dir.y, glitch));
    if (!options.length) return null;
    const forward = options.filter((dir) => dir.name !== OPPOSITE[glitch.dir]);
    const pool = forward.length ? forward : options;
    if (rules.pursue && player.alive && random() < rules.pursue) {
      const target = tileOf(player);
      return [...pool].sort((a, b) =>
        (Math.abs(glitch.tile.x + a.x - target.x) + Math.abs(glitch.tile.y + a.y - target.y))
        - (Math.abs(glitch.tile.x + b.x - target.x) + Math.abs(glitch.tile.y + b.y - target.y)))[0];
    }
    const keep = pool.find((dir) => dir.name === glitch.dir);
    if (keep && (pool.length === 1 || random() > rules.turn)) return keep;
    return pool[Math.floor(random() * pool.length)];
  };

  const moveGlitch = (glitch) => {
    glitch.phase += TICK_SECONDS;
    if (!glitch.target) {
      const dir = chooseDirection(glitch);
      if (!dir) return;
      glitch.dir = dir.name;
      glitch.from = { ...glitch.tile };
      glitch.target = { x: glitch.tile.x + dir.x, y: glitch.tile.y + dir.y };
    } else if (!passable(glitch.target.x, glitch.target.y, glitch)) {
      // Uma bomba no caminho: meia-volta.
      if (!glitch.from || !passable(glitch.from.x, glitch.from.y, glitch)) return;
      const back = glitch.from;
      glitch.from = glitch.target;
      glitch.target = back;
      glitch.dir = OPPOSITE[glitch.dir];
    }
    const remaining = glitch.speed * TICK_SECONDS;
    const goalX = center(glitch.target.x), goalY = center(glitch.target.y);
    const dx = goalX - glitch.x, dy = goalY - glitch.y;
    if (remaining >= Math.abs(dx) + Math.abs(dy)) {
      glitch.x = goalX;
      glitch.y = goalY;
      glitch.tile = { ...glitch.target };
      glitch.target = null;
      return;
    }
    if (dx) glitch.x += Math.sign(dx) * remaining;
    else glitch.y += Math.sign(dy) * remaining;
    glitch.tile = tileOf(glitch);
    if (glitch.tile.x === glitch.target.x && glitch.tile.y === glitch.target.y) glitch.from = null;
  };

  const blastHits = () => {
    if (!state.blasts.length) return;
    const lethal = new Set(state.blasts.map((blast) => key(blast.x, blast.y)));
    for (const glitch of glitches) {
      if (!glitch.alive || !lethal.has(key(glitch.tile.x, glitch.tile.y))) continue;
      glitch.alive = false;
      glitch.dying = 0.0001;
      // Vários glitches na mesma explosão: 200, 400, 800… (dobra a cada um).
      chain = chainTime > 0 ? chain + 1 : 1;
      chainTime = CHAIN_SECONDS;
      const points = GLITCH_RULES[glitch.type].points * 2 ** (chain - 1);
      addPopup(glitch.x, glitch.y - 12, chain > 1 ? `${points} ×${2 ** (chain - 1)}` : String(points), chain > 1 ? "#ff86d6" : "#fff6a8");
      for (let i = 0; i < 8; i += 1) sparks.push({ x: glitch.x, y: glitch.y, vx: Math.cos(i * Math.PI / 4) * 70, vy: Math.sin(i * Math.PI / 4) * 70, age: 0, color: glitchColor(glitch.type) });
      addScore(points);
      onKill(chain);
    }
    for (let i = chips.length - 1; i >= 0; i -= 1) {
      // O chip que cai na explosão queima (só se ele já estava no chão antes dela).
      if (chips[i].age > 0.6 && lethal.has(key(chips[i].x, chips[i].y))) chips.splice(i, 1);
    }
  };

  // Blocos que sumiram neste tick: pontos e, às vezes, um item.
  const scoreCrates = (before) => {
    for (let i = 0; i < before.length; i += 1) {
      if (before[i] !== CRATE || state.grid[i] !== EMPTY) continue;
      const x = i % BOARD_WIDTH, y = Math.floor(i / BOARD_WIDTH);
      addScore(POINTS.crate);
      const roll = random();
      if (roll < POWER_CHANCE) {
        const types = ["fire", "bomb", "speed"];
        state.powerups.push({ id: state.nextPowerupId++, type: types[Math.floor(random() * types.length)], x, y });
      } else if (roll < POWER_CHANCE + CHIP_CHANCE) {
        chips.push({ id: nextId++, x, y, age: 0 });
      }
    }
  };

  const collectChips = () => {
    const tile = tileOf(player);
    for (let i = chips.length - 1; i >= 0; i -= 1) {
      const chip = chips[i];
      if (chip.x !== tile.x || chip.y !== tile.y) continue;
      chips.splice(i, 1);
      addPopup(center(chip.x), chip.y * TILE_SIZE, String(POINTS.chip), "#7cf0ff");
      addScore(POINTS.chip);
      onPickup("chip");
    }
  };

  const touchesGlitch = () => player.alive && player.invincibleUntilTick <= state.tick
    && glitches.some((glitch) => glitch.alive && Math.hypot(glitch.x - player.x, glitch.y - player.y) < CONTACT_DISTANCE);

  const loseLife = () => {
    player.alive = false;
    lives -= 1;
    phase = "dead";
    phaseTime = 0;
    onDeath();
    showBanner(lives > 0 ? "miss" : "over");
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    if (chainTime > 0) chainTime = Math.max(0, chainTime - TICK_SECONDS);
    for (const glitch of glitches) if (glitch.dying) glitch.dying += TICK_SECONDS;
    for (const chip of chips) chip.age += TICK_SECONDS;
    for (let i = chips.length - 1; i >= 0; i -= 1) if (chips[i].age > CHIP_SECONDS) chips.splice(i, 1);
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.1) popups.shift();
    for (const spark of sparks) { spark.age += TICK_SECONDS; spark.x += spark.vx * TICK_SECONDS; spark.y += spark.vy * TICK_SECONDS; }
    while (sparks.length && sparks[0].age > 0.5) sparks.shift();
  };

  /** Avança um tick. Devolve "over" quando o GAME OVER termina. */
  const tick = (input) => {
    advanceTimers();
    if (phase === "ready") {
      // Na tela de "PRONTO?" o jogador já pode andar, mas ainda não solta bombas.
      step(state, { [player.id]: { ...input, drop: false, detonate: false, special: false } });
      if (phaseTime >= READY_SECONDS) { phase = "playing"; phaseTime = 0; showBanner("go"); }
      return null;
    }
    if (phase === "dead") {
      step(state, { [player.id]: {} });
      if (phaseTime < DEAD_SECONDS) return null;
      if (lives <= 0) { phase = "over"; phaseTime = 0; return null; }
      placePlayer();
      state.bombs = [];
      // Quem estava perto do canto do jogador volta para casa.
      for (const glitch of glitches) {
        if (!glitch.alive || Math.abs(glitch.tile.x - SPAWN.x) + Math.abs(glitch.tile.y - SPAWN.y) > 4) continue;
        Object.assign(glitch, { tile: { ...glitch.home }, x: center(glitch.home.x), y: center(glitch.home.y), target: null, from: null });
      }
      if (timeLeft <= 0) timeLeft = OVERTIME_SECONDS;
      phase = "playing";
      phaseTime = 0;
      showBanner("go");
      return null;
    }
    if (phase === "clear") {
      step(state, { [player.id]: { ...input, drop: false, detonate: false, special: false } });
      if (phaseTime < CLEAR_SECONDS) return null;
      round += 1;
      startRound();
      return null;
    }
    if (phase === "over") return phaseTime >= OVER_SECONDS ? "over" : null;

    timeLeft = Math.max(0, timeLeft - TICK_SECONDS);
    if (!hurry && timeLeft <= 15) { hurry = true; showBanner("hurry"); }
    const before = state.grid;
    const blastCount = state.blasts.length;
    step(state, { [player.id]: input });
    if (state.blasts.length > blastCount) onExplosion();
    scoreCrates(before);
    blastHits();
    for (const glitch of glitches) if (glitch.alive) moveGlitch(glitch);
    blastHits();
    if (player.alive) collectChips();
    if (touchesGlitch()) player.alive = false;
    if (!player.alive) { loseLife(); return null; }
    if (timeLeft <= 0) {
      showBanner("timeUp");
      loseLife();
      banner = { key: lives > 0 ? "timeUp" : "over", time: 0 };
      return null;
    }
    if (glitches.every((glitch) => !glitch.alive)) {
      clearBonus = { time: Math.ceil(timeLeft) * POINTS.timeBonus, round: POINTS.roundBase * round };
      addScore(clearBonus.time + clearBonus.round);
      phase = "clear";
      phaseTime = 0;
      state.bombs = [];
      showBanner("clear");
      onRoundClear(round);
    }
    return null;
  };

  const view = () => ({
    glitches: glitches.filter((glitch) => glitch.alive || glitch.dying < DYING_SECONDS),
    chips,
    sparks,
    popups,
    round,
    phase,
    phaseTime,
    banner,
    score,
    record,
    lives,
    timeLeft,
    chain: chainTime > 0 ? chain : 0,
    clearBonus,
    recordBroken,
    shielded: player.alive && player.invincibleUntilTick > state.tick,
  });

  startRound();

  return {
    tick,
    view,
    get glitches() { return glitches; },
    chips,
    get round() { return round; },
    get phase() { return phase; },
    get score() { return score; },
    get lives() { return lives; },
    get timeLeft() { return timeLeft; },
    get recordBroken() { return recordBroken; },
    set timeLeft(value) { timeLeft = value; },
  };
}

export function glitchColor(type) {
  return type === "phantom" ? "#c38bff" : type === "zapper" ? "#ffe14d" : "#ff5a8a";
}
