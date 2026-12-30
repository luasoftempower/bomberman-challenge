// Missão secundária "O Gato Eletrizado", no alto da rede elétrica de Ampéria.
// Ato 1 — o Fiapo está preso em cima do transformador, dentro de um campo de estática.
//   Quatro cabos levam energia dele até quatro disjuntores: pulsos correm pelos cabos
//   (o cabo pisca antes) e os ratos-volt rondam a plataforma. Exploda os disjuntores.
// Ato 2 — sem energia, os ratos fogem e o gato, assustado e cheio de estática, pula de
//   isolador em isolador. Ele se arrepia (aviso amarelo), solta a descarga e fica cansado:
//   é a hora de chegar perto e fazer carinho. Cada descarga solta bolinhas de estática que quicam. Três carinhos e ele se acalma.
// Bombas não machucam o gato: o barulho só o assusta, e ele pula para outro lugar.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

// "#" = parede/isolador/transformador, "o" = caixa quebrável, "F" = disjuntor, "." = piso.
export const CAT_LAYOUT = [
  "#############",
  "#..Fo...oF..#",
  "#.#.#.o.#.#.#",
  "#.o.......o.#",
  "#.#o.###.o#.#",
  "#.o..###..o.#",
  "#.#o.###.o#.#",
  "#.o.......o.#",
  "#.#.#.o.#.#.#",
  "#..Fo...oF..#",
  "#############",
];

/** O transformador ocupa 3×3 no centro; o gato começa em cima dele. */
export const TRANSFORMER = Object.freeze({ x: 5, y: 4, size: 3 });

// Cada cabo sai do transformador (primeira casa) e termina no disjuntor.
export const CAT_LINES = Object.freeze([
  { nameKey: "campaign.catFuseA", path: [[6, 3], [5, 3], [4, 3], [3, 3], [3, 2]], fuse: [3, 1] },
  { nameKey: "campaign.catFuseB", path: [[8, 5], [8, 4], [8, 3], [9, 3], [9, 2]], fuse: [9, 1] },
  { nameKey: "campaign.catFuseC", path: [[6, 7], [7, 7], [8, 7], [9, 7], [9, 8]], fuse: [9, 9] },
  { nameKey: "campaign.catFuseD", path: [[4, 5], [4, 6], [4, 7], [3, 7], [3, 8]], fuse: [3, 9] },
].map((line) => Object.freeze({
  nameKey: line.nameKey,
  path: line.path.map(([x, y]) => ({ x, y })),
  fuse: { x: line.fuse[0], y: line.fuse[1] },
})));

// O rato comum passeia; o corredor dispara em linha reta quando vê o jogador.
export const CAT_RATS = Object.freeze([
  { type: "rat", x: 5, y: 9 },
  { type: "rat", x: 7, y: 1 },
  { type: "dasher", x: 11, y: 1 },
  { type: "dasher", x: 11, y: 9 },
]);

/** Isoladores (paredes baixas) onde o gato pode pousar no segundo ato. */
export const CAT_PERCHES = Object.freeze([
  [2, 2], [4, 2], [8, 2], [10, 2], [2, 4], [10, 4], [2, 6], [10, 6], [2, 8], [4, 8], [8, 8], [10, 8],
].map(([x, y]) => Object.freeze({ x, y })));

export const PETS_TOTAL = 3;

const RAT_RULES = {
  rat: { speed: 1.3, turnChance: 0.25, points: 200 },
  dasher: { speed: 1.2, turnChance: 0.2, points: 350, sight: 5, alert: 0.55, dash: 4.8, rest: 1.4 },
};
// Um degrau por carinho já feito: menos tempo cansado e descargas maiores.
export const CAT_LEVELS = Object.freeze([
  { charge: 1.3, tired: 3.2, waves: 1, cross: 2, orbs: 1 },
  { charge: 1.2, tired: 2.8, waves: 1, cross: 3, orbs: 2 },
  { charge: 1.1, tired: 2.5, waves: 2, cross: 3, orbs: 2 },
]);
const DIRS = [
  { name: "right", x: 1, y: 0 }, { name: "left", x: -1, y: 0 },
  { name: "down", x: 0, y: 1 }, { name: "up", x: 0, y: -1 },
];
const OPPOSITE = { right: "left", left: "right", down: "up", up: "down" };
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const BLACKOUT_SECONDS = 2.4;
const FREED_SECONDS = 3.2;
const HINT_SECONDS = 7;
const COMBO_SECONDS = 4;
const CONTACT_DISTANCE = 24;
const DYING_SECONDS = 0.9;
const LINE_WARN_SECONDS = 1;
const PULSE_SPEED = 6; // casas por segundo
const PULSE_LENGTH = 2;
const ORB_SECONDS = 5.5;
const ORB_GRACE_SECONDS = 0.7; // nascendo: ainda não dá choque
const ORB_SPEED = 2.1; // casas por segundo
const MAX_ORBS = 4;
const HOP_SECONDS = 0.6;
const ZAP_SECONDS = 0.5;
const PET_SECONDS = 0.7;
const FUSE_POINTS = 500;
const PET_POINTS = 700;

export function createCatGrid() {
  if (CAT_LAYOUT.length !== BOARD_HEIGHT || CAT_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Cat stage layout does not match the board size");
  }
  // Para a simulação, um disjuntor é uma caixa: a explosão o quebra.
  return CAT_LAYOUT.join("").replaceAll("F", CRATE);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const chebyshev = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Casas do piso atingidas por uma descarga: em volta do gato, mais os braços da cruz. */
export function dischargeTiles(grid, perch, { cross = 1, ring = 1 } = {}) {
  const tiles = [];
  for (let y = perch.y - ring; y <= perch.y + ring; y += 1) {
    for (let x = perch.x - ring; x <= perch.x + ring; x += 1) {
      if (chebyshev({ x, y }, perch) === ring && tileAt(grid, x, y) === EMPTY) tiles.push({ x, y });
    }
  }
  if (ring > 1) return tiles;
  for (const dir of DIRS) {
    for (let i = 2; i <= cross; i += 1) {
      const x = perch.x + dir.x * i, y = perch.y + dir.y * i;
      if (tileAt(grid, x - dir.x, y - dir.y) !== EMPTY || tileAt(grid, x, y) !== EMPTY) break;
      tiles.push({ x, y });
    }
  }
  return tiles;
}

/**
 * `lives` vem da campanha (1 vida base + compradas); `onLifeLost(livesLeft)` é chamado a cada
 * queda que ainda deixa o jogador continuar.
 */
export function createCatStage(state, {
  random = Math.random, lives: startLives = START_LIVES,
  onExplosion = () => {}, onDeath = () => {}, onZap = () => {}, onHit = () => {}, onFuse = () => {},
  onMeow = () => {}, onPet = () => {}, onLifeLost = () => {},
} = {}) {
  state.grid = createCatGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const spawn = { x: player.x, y: player.y };
  const maxLives = Math.max(1, startLives);

  const lines = CAT_LINES.map((spec, index) => ({
    id: index, nameKey: spec.nameKey, path: spec.path, fuse: spec.fuse,
    alive: true, blownFor: 0,
    state: "idle", // idle → warn → pulse → idle
    time: 0,
    wait: 1.2 + index * 0.9,
    head: 0,
  }));
  const rats = CAT_RATS.map((spec, index) => ({
    id: index + 1, type: spec.type,
    tile: { x: spec.x, y: spec.y }, target: null, from: null,
    x: center(spec.x), y: center(spec.y), dir: index % 2 ? "left" : "right",
    mode: "walk", modeTime: 0, // walk → alert → dash → rest → walk
    alive: true, fled: false, dying: 0,
  }));
  const home = { x: TRANSFORMER.x + 1, y: TRANSFORMER.y + 1 };
  const cat = {
    state: "trapped", // trapped → hop → charge → zap → tired → hop … → calm
    time: 0, perch: { ...home }, from: { ...home }, to: { ...home },
    x: center(home.x), y: center(home.y), height: 0,
    pets: 0, petting: 0, wave: 0, scared: 0,
  };
  const zaps = []; // { tiles, age, life, from }
  const orbs = []; // bolinhas de estática: { tile, target, x, y, dir, age }
  const popups = [];

  let phase = "ready";
  let phaseTime = 0;
  let act = 1;
  let actTime = 0;
  let lives = maxLives;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.catBannerStage" };

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const playerTile = () => ({ x: Math.floor(player.x / TILE_SIZE), y: Math.floor(player.y / TILE_SIZE) });
  const bombOn = (x, y) => state.bombs.some((bomb) => bomb.x === x && bomb.y === y);
  const passable = (x, y) => tileAt(state.grid, x, y) === EMPTY && !bombOn(x, y);
  const level = () => CAT_LEVELS[Math.min(cat.pets, CAT_LEVELS.length - 1)];

  // ---------------------------------------------------------------- cabos

  const updateLine = (line) => {
    if (!line.alive) return;
    line.time += TICK_SECONDS;
    if (line.state === "idle") {
      if (line.time >= line.wait) { line.state = "warn"; line.time = 0; }
    } else if (line.state === "warn") {
      if (line.time >= LINE_WARN_SECONDS) { line.state = "pulse"; line.time = 0; line.head = 0; onZap(); }
    } else {
      line.head = line.time * PULSE_SPEED;
      if (line.head >= line.path.length + PULSE_LENGTH) {
        // Quanto menos cabos ligados, mais vezes a energia passa pelos que sobraram.
        const alive = lines.filter((entry) => entry.alive).length;
        line.state = "idle"; line.time = 0; line.wait = 1.1 + alive * 0.45 + random() * 0.8;
      }
    }
  };
  /** Casas do cabo com o pulso passando agora. */
  const pulseTiles = (line) => (line.alive && line.state === "pulse"
    ? line.path.filter((_, index) => index <= line.head && index > line.head - PULSE_LENGTH) : []);

  const checkFuses = () => {
    for (const line of lines) {
      if (!line.alive || tileAt(state.grid, line.fuse.x, line.fuse.y) === CRATE) continue;
      line.alive = false;
      line.state = "idle";
      score += FUSE_POINTS;
      onFuse();
      const left = lines.filter((entry) => entry.alive).length;
      addPopup(center(line.fuse.x), center(line.fuse.y) - 10, t("campaign.catFusePopup", { count: lines.length - left, total: lines.length }), "#8ff0ff");
      if (!left) startBlackout();
    }
  };

  const startBlackout = () => {
    phase = "blackout";
    phaseTime = 0;
    for (const rat of rats) if (rat.alive) rat.fled = true;
    showBanner("campaign.catBannerBlackout", "campaign.catBannerBlackoutSub");
  };

  // ---------------------------------------------------------------- ratos-volt

  const seesPlayer = (rat) => {
    const target = playerTile();
    const rules = RAT_RULES[rat.type];
    const dx = Math.sign(target.x - rat.tile.x), dy = Math.sign(target.y - rat.tile.y);
    if (!player.alive || (dx && dy) || (!dx && !dy)) return null;
    for (let i = 1; i <= rules.sight; i += 1) {
      const x = rat.tile.x + dx * i, y = rat.tile.y + dy * i;
      if (!passable(x, y)) return null;
      if (x === target.x && y === target.y) return DIRS.find((dir) => dir.x === dx && dir.y === dy);
    }
    return null;
  };

  const chooseDirection = (rat) => {
    const options = DIRS.filter((dir) => passable(rat.tile.x + dir.x, rat.tile.y + dir.y));
    if (rat.mode === "dash") return options.find((dir) => dir.name === rat.dir) || null;
    if (!options.length) return null;
    const forward = options.filter((dir) => dir.name !== OPPOSITE[rat.dir]);
    const pool = forward.length ? forward : options;
    const keep = pool.find((dir) => dir.name === rat.dir);
    if (keep && (pool.length === 1 || random() > RAT_RULES[rat.type].turnChance)) return keep;
    return pool[Math.floor(random() * pool.length)];
  };

  const setMode = (rat, mode) => { rat.mode = mode; rat.modeTime = 0; };

  const updateRat = (rat) => {
    const rules = RAT_RULES[rat.type];
    rat.modeTime += TICK_SECONDS;
    if (rat.mode === "alert") {
      if (rat.modeTime >= rules.alert) setMode(rat, "dash");
      return;
    }
    if (rat.mode === "rest") {
      if (rat.modeTime >= rules.rest) setMode(rat, "walk");
      return;
    }
    if (!rat.target) {
      if (rat.type === "dasher" && rat.mode === "walk") {
        const dir = seesPlayer(rat);
        if (dir) { rat.dir = dir.name; setMode(rat, "alert"); return; }
      }
      const dir = chooseDirection(rat);
      if (!dir) { if (rat.mode === "dash") setMode(rat, "rest"); return; }
      rat.dir = dir.name;
      rat.from = { ...rat.tile };
      rat.target = { x: rat.tile.x + dir.x, y: rat.tile.y + dir.y };
    } else if (!passable(rat.target.x, rat.target.y) && rat.from) {
      // Uma bomba apareceu no caminho: volta para a casa de onde veio.
      if (!passable(rat.from.x, rat.from.y)) return;
      [rat.from, rat.target] = [rat.target, rat.from];
      rat.dir = OPPOSITE[rat.dir];
      if (rat.mode === "dash") setMode(rat, "walk");
    }
    const move = (rat.mode === "dash" ? rules.dash : rules.speed) * TILE_SIZE * TICK_SECONDS;
    const dx = center(rat.target.x) - rat.x, dy = center(rat.target.y) - rat.y;
    if (Math.abs(dx) + Math.abs(dy) <= move) {
      rat.x = center(rat.target.x);
      rat.y = center(rat.target.y);
      rat.tile = { ...rat.target };
      rat.target = null;
      rat.from = null;
    } else {
      rat.x += Math.sign(dx) * Math.min(move, Math.abs(dx));
      rat.y += Math.sign(dy) * Math.min(move, Math.abs(dy));
      rat.tile = { x: Math.floor(rat.x / TILE_SIZE), y: Math.floor(rat.y / TILE_SIZE) };
    }
  };

  const killRats = () => {
    for (const rat of rats) {
      if (!rat.alive || rat.fled) continue;
      if (!state.blasts.some((blast) => blast.x === rat.tile.x && blast.y === rat.tile.y)) continue;
      rat.alive = false;
      rat.dying = 0.0001;
      combo = comboTime > 0 ? combo + 1 : 1;
      comboTime = COMBO_SECONDS;
      const points = RAT_RULES[rat.type].points * combo;
      score += points;
      onHit();
      addPopup(rat.x, rat.y - 12, combo > 1 ? `${points} ×${combo}` : String(points));
    }
  };

  // ---------------------------------------------------------------- gato

  const setCat = (next) => { cat.state = next; cat.time = 0; };

  /** Próximo isolador: nem em cima do jogador, nem do outro lado do mapa. */
  const choosePerch = () => {
    const tile = playerTile();
    const options = CAT_PERCHES.filter((perch) => perch.x !== cat.perch.x || perch.y !== cat.perch.y);
    const good = options.filter((perch) => {
      const distance = Math.abs(perch.x - tile.x) + Math.abs(perch.y - tile.y);
      return distance >= 4 && distance <= 9;
    });
    const pool = good.length ? good : options;
    return pool[Math.floor(random() * pool.length)];
  };

  const startHop = () => {
    cat.from = { ...cat.perch };
    cat.to = { ...choosePerch() };
    cat.petting = 0;
    cat.wave = 0;
    setCat("hop");
    onMeow();
  };

  const waveTiles = (wave) => dischargeTiles(state.grid, cat.perch, wave ? { ring: 2 } : { cross: level().cross });

  const updateCat = () => {
    cat.time += TICK_SECONDS;
    cat.scared = Math.max(0, cat.scared - TICK_SECONDS);
    if (cat.state === "hop") {
      const p = Math.min(1, cat.time / HOP_SECONDS);
      cat.x = center(cat.from.x) + (center(cat.to.x) - center(cat.from.x)) * p;
      cat.y = center(cat.from.y) + (center(cat.to.y) - center(cat.from.y)) * p;
      cat.height = Math.sin(p * Math.PI) * 44;
      if (p >= 1) { cat.perch = { ...cat.to }; cat.height = 0; setCat("charge"); }
      return;
    }
    // Uma explosão por perto assusta o gato (sem machucar).
    if (state.blasts.some((blast) => chebyshev(blast, cat.perch) <= 1)) {
      addPopup(cat.x, cat.y - 30, t("campaign.catScared"), "#ffb0c0");
      cat.scared = 1;
      startHop();
      return;
    }
    if (cat.state === "charge") {
      if (cat.time >= (cat.wave ? 0.75 : level().charge)) {
        zaps.push({ tiles: waveTiles(cat.wave), age: 0, life: ZAP_SECONDS, from: { ...cat.perch } });
        setCat("zap");
        onZap();
      }
    } else if (cat.state === "zap") {
      if (cat.time < ZAP_SECONDS) return;
      cat.wave += 1;
      if (cat.wave < level().waves) setCat("charge");
      else { cat.wave = 0; cat.petting = 0; spawnOrbs(); setCat("tired"); }
    } else if (cat.state === "tired") {
      if (player.alive && chebyshev(playerTile(), cat.perch) <= 1) {
        cat.petting += TICK_SECONDS;
        if (cat.petting >= PET_SECONDS) { petCat(); return; }
      } else cat.petting = Math.max(0, cat.petting - TICK_SECONDS);
      // No meio do carinho ele não vai embora.
      if (cat.time >= level().tired && cat.petting <= 0) startHop();
    }
  };

  /** Bolinhas de estática nascem nas casas livres em volta do gato, do lado oposto ao jogador. */
  const spawnOrbs = () => {
    const tile = playerTile();
    const spots = dischargeTiles(state.grid, cat.perch)
      .filter((spot) => chebyshev(spot, tile) > 1 && !bombOn(spot.x, spot.y))
      .sort((a, b) => Math.hypot(b.x - tile.x, b.y - tile.y) - Math.hypot(a.x - tile.x, a.y - tile.y));
    for (const spot of spots.slice(0, Math.min(level().orbs, MAX_ORBS - orbs.length))) {
      orbs.push({ tile: { ...spot }, target: null, x: center(spot.x), y: center(spot.y), dir: null, age: 0 });
    }
  };

  const updateOrb = (orb) => {
    orb.age += TICK_SECONDS;
    if (orb.age < ORB_GRACE_SECONDS) return;
    if (!orb.target) {
      const options = DIRS.filter((dir) => passable(orb.tile.x + dir.x, orb.tile.y + dir.y));
      if (!options.length) return;
      // Segue reto e quica quando bate.
      const dir = options.find((entry) => entry.name === orb.dir) || options[Math.floor(random() * options.length)];
      orb.dir = dir.name;
      orb.target = { x: orb.tile.x + dir.x, y: orb.tile.y + dir.y };
    }
    const move = ORB_SPEED * TILE_SIZE * TICK_SECONDS;
    const dx = center(orb.target.x) - orb.x, dy = center(orb.target.y) - orb.y;
    orb.x += Math.sign(dx) * Math.min(move, Math.abs(dx));
    orb.y += Math.sign(dy) * Math.min(move, Math.abs(dy));
    if (Math.abs(dx) + Math.abs(dy) <= move) { orb.tile = orb.target; orb.target = null; }
  };

  const petCat = () => {
    cat.pets += 1;
    score += PET_POINTS * cat.pets;
    addPopup(cat.x, cat.y - 30, t("campaign.catPetPopup", { count: cat.pets, total: PETS_TOTAL }), "#ff9ec4");
    onPet();
    if (cat.pets >= PETS_TOTAL) {
      setCat("calm");
      zaps.length = 0;
      orbs.length = 0;
      phase = "freed";
      phaseTime = 0;
      showBanner("campaign.catBannerDone", "campaign.catBannerDoneSub");
      return;
    }
    startHop();
  };

  // ---------------------------------------------------------------- perigo para o jogador

  const playerHit = () => {
    if (!player.alive || player.invincibleUntilTick > state.tick) return false;
    const tile = playerTile();
    const here = (entry) => entry.x === tile.x && entry.y === tile.y;
    return lines.some((line) => pulseTiles(line).some(here))
      || zaps.some((zap) => zap.tiles.some(here))
      || rats.some((rat) => rat.alive && !rat.fled && Math.hypot(rat.x - player.x, rat.y - player.y) < CONTACT_DISTANCE)
      || orbs.some((orb) => orb.age >= ORB_GRACE_SECONDS && Math.hypot(orb.x - player.x, orb.y - player.y) < CONTACT_DISTANCE);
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
    zaps.length = 0;
    orbs.length = 0;
    shieldPlayer(RESPAWN_SHIELD_SECONDS);
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    comboTime = Math.max(0, comboTime - TICK_SECONDS);
    for (const line of lines) if (!line.alive) line.blownFor += TICK_SECONDS;
    for (const rat of rats) if (rat.dying) rat.dying += TICK_SECONDS;
    for (let i = zaps.length - 1; i >= 0; i -= 1) { zaps[i].age += TICK_SECONDS; if (zaps[i].age >= zaps[i].life) zaps.splice(i, 1); }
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
        onMeow();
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
    if (phase === "blackout") {
      // Apagão: o jogador fica protegido enquanto o gato salta do transformador.
      shieldPlayer(1.2);
      step(state, { [player.id]: calmInput });
      if (phaseTime >= BLACKOUT_SECONDS) {
        phase = "playing";
        phaseTime = 0;
        act = 2;
        actTime = 0;
        startHop();
        showBanner("campaign.catBannerAct2", "campaign.catBannerAct2Sub");
      }
      return null;
    }
    if (phase === "freed") {
      shieldPlayer(1);
      step(state, { [player.id]: calmInput });
      return phaseTime >= FREED_SECONDS ? "win" : null;
    }

    actTime += TICK_SECONDS;
    const blastCount = state.blasts.length;
    step(state, { [player.id]: input });
    if (state.blasts.length > blastCount) onExplosion();
    if (act === 1) {
      killRats();
      for (const rat of rats) if (rat.alive) updateRat(rat);
      for (const line of lines) updateLine(line);
      if (player.alive) checkFuses();
    } else {
      updateCat();
      orbs.forEach(updateOrb);
      for (let i = orbs.length - 1; i >= 0; i -= 1) if (orbs[i].age >= ORB_SECONDS) orbs.splice(i, 1);
    }
    if (phase !== "playing") return null;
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
    act, phase, phaseTime, cat, zaps,
    orbs: orbs.map(({ x, y, age }) => ({ x, y, grow: Math.min(1, age / ORB_GRACE_SECONDS), fade: Math.min(1, (ORB_SECONDS - age) / 0.6) })),
    lines: lines.map((line) => ({ ...line, pulse: pulseTiles(line), warn: line.state === "warn" ? line.time / LINE_WARN_SECONDS : 0 })),
    rats: rats.filter((rat) => (rat.alive ? !rat.fled || (phase === "blackout" && phaseTime < 1.4) : rat.dying < DYING_SECONDS)),
    danger: act === 2 && cat.state === "charge"
      ? waveTiles(cat.wave).map((tile) => ({ ...tile, warn: Math.min(1, cat.time / (cat.wave ? 0.75 : level().charge)) })) : [],
    petRatio: cat.petting / PET_SECONDS,
    tiredRatio: cat.state === "tired" ? Math.max(0, 1 - cat.time / level().tired) : 0,
  });

  /** Placar arcade na faixa de cima, dica, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height, time = 0) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(8,6,26,.86)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#ffb347";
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
      const off = lines.filter((line) => !line.alive).length;
      context.fillStyle = off === lines.length ? "#7dffcf" : "#8ff0ff";
      context.fillText(t("campaign.catHudFuses", { count: off, total: lines.length }), width - 14, 18);
    } else {
      context.fillStyle = "#ff9ec4";
      context.fillText(t("campaign.catHudPets", { count: cat.pets, total: PETS_TOTAL }), width - 14, 18);
    }

    if (phase === "playing" && actTime < HINT_SECONDS && banner.time > 1) {
      context.globalAlpha = Math.min(1, (HINT_SECONDS - actTime) * 2);
      context.fillStyle = "rgba(8,6,26,.86)";
      context.fillRect(6, height - 30, width - 12, 22);
      context.fillStyle = "#ffb347";
      context.fillRect(6, height - 30, width - 12, 1);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t(act === 1 ? "campaign.catHint1" : "campaign.catHint2"), width / 2, height - 19);
      context.globalAlpha = 1;
      context.font = "700 10px Silkscreen, monospace";
    }

    context.textAlign = "center";
    for (const popup of popups) {
      const rise = popup.age * 26;
      // O texto não sai pelos lados da arena.
      const half = context.measureText(popup.text).width / 2 + 6;
      const x = Math.max(half, Math.min(width - half, popup.x));
      const y = Math.max(42, popup.y - rise);
      context.globalAlpha = Math.max(0, 1 - popup.age / 1.2);
      context.fillStyle = "#05070d";
      context.fillText(popup.text, x + 1, y + 1);
      context.fillStyle = popup.color;
      context.fillText(popup.text, x, y);
    }
    context.globalAlpha = 1;
    drawBanner(context, width, height, time);
    context.restore();
  };

  const BANNER_SECONDS = {
    "campaign.bannerReady": READY_SECONDS,
    "campaign.catBannerBlackout": BLACKOUT_SECONDS,
    "campaign.catBannerAct2": 1.5,
    "campaign.catBannerDone": FREED_SECONDS,
    "campaign.bannerGameOver": RESPAWN_SECONDS + 1,
  };
  const drawBanner = (context, width, height) => {
    const duration = BANNER_SECONDS[banner.key] || 1.1;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    // No fim, a faixa fica embaixo para não cobrir o gato.
    const midY = banner.key === "campaign.catBannerDone" ? height - 74 : height / 2 - 10;
    const bandHeight = banner.sub ? 62 : 44;
    context.globalAlpha = Math.min(enter, leave);
    context.fillStyle = "rgba(8,6,26,.84)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    context.fillStyle = "#ffb347";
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
    context.fillStyle = bad ? (blink ? "#ff6b8b" : "#ffd0da") : (blink ? "#fff6a8" : "#ffb347");
    context.fillText(t(banner.key), 0, 0);
    context.globalAlpha = 1;
  };

  return {
    tick, view, drawOverlay, lines, rats, cat, zaps, orbs,
    get act() { return act; },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
  };
}
