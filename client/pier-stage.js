// Missão secundária "A Rede do Pescador", debaixo do cais de Ampéria, no estilo arcade.
// O chão são tábuas sobre a água; nos quatro poços entre as tábuas nadam enguias
// elétricas, cada uma com um pedaço da rede do Seu Tobias.
// Debaixo d'água as enguias são intocáveis. Elas sobem para dar choque quando o
// jogador fica na beirada, e o zumbido das bombas as atrai: uma bomba solta na
// beira do poço faz a enguia subir para "farejar" e a explosão a acerta.
// Cada enguia derrubada solta um pedaço da rede; juntar os quatro conclui a fase.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

// "#" = viga/estaca, "o" = caixote de pesca (quebrável), "~" = água, "." = tábua.
export const PIER_LAYOUT = [
  "#############",
  "#...o...o...#",
  "#.~~~.o.~~~.#",
  "#.~#~...~#~.#",
  "#.~~~.o.~~~.#",
  "#o..o...o..o#",
  "#.~~~.o.~~~.#",
  "#.~#~...~#~.#",
  "#.~~~.o.~~~.#",
  "#...o...o...#",
  "#############",
];

// Os quatro poços (centro = estaca no meio da água). A última é a Enguia-Rainha.
export const PIER_EELS = Object.freeze([
  { type: "eel", nameKey: "campaign.eelOne", pond: { x: 3, y: 3 }, start: 2 },
  { type: "eel", nameKey: "campaign.eelTwo", pond: { x: 9, y: 3 }, start: 6 },
  { type: "eel", nameKey: "campaign.eelThree", pond: { x: 3, y: 7 }, start: 0 },
  { type: "queen", nameKey: "campaign.eelQueen", pond: { x: 9, y: 7 }, start: 4 },
]);

export const NET_PIECES_TOTAL = PIER_EELS.length;

const EEL_RULES = {
  // speed em casas por segundo; rise = aviso antes do choque; zap = duração do choque.
  eel: { hp: 1, speed: 1.5, lured: 2.6, rise: 0.85, zap: 0.75, dive: 0.5, cooldown: [1.6, 2.6], points: 300 },
  queen: { hp: 2, speed: 1.9, lured: 3, rise: 0.7, zap: 0.85, dive: 0.45, cooldown: [1.1, 1.9], points: 800 },
};
// Ordem dos 8 tiles de água em volta da estaca (sentido horário).
const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const HIT_FLASH_SECONDS = 0.5;
const DYING_SECONDS = 1.1;
const NET_FLIGHT_SECONDS = 0.7;
const FREED_SECONDS = 2.6;
const COMBO_SECONDS = 4;
const NET_POINTS = 250;
const HINT_SECONDS = 7;
// Sem ninguém por perto, de vez em quando a enguia sobe sozinha (para o jogador ver onde ela está).
const IDLE_SURFACE_SECONDS = 5.5;

export function createPierGrid() {
  if (PIER_LAYOUT.length !== BOARD_HEIGHT || PIER_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) {
    throw new Error("Pier layout does not match the board size");
  }
  return PIER_LAYOUT.join("").replaceAll("~", VOID);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const wrap = (value) => ((value % RING.length) + RING.length) % RING.length;
const ringTile = (pond, index) => {
  const [dx, dy] = RING[wrap(Math.round(index))];
  return { x: pond.x + dx, y: pond.y + dy };
};
/** Casas de tábua em volta de um tile de água (as que o choque atinge). */
export function zapTiles(grid, tile) {
  const tiles = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const kind = tileAt(grid, tile.x + dx, tile.y + dy);
      if (kind === EMPTY || kind === CRATE) tiles.push({ x: tile.x + dx, y: tile.y + dy, open: kind === EMPTY });
    }
  }
  return tiles.filter((entry) => entry.open);
}

/**
 * `lives` vem da campanha (1 vida base + vidas compradas). `onLifeLost(livesLeft)` é chamado a cada
 * queda que ainda deixa o jogador continuar.
 */
export function createPierStage(state, {
  random = Math.random, lives: startLives = START_LIVES,
  onExplosion = () => {}, onDeath = () => {}, onZap = () => {}, onHit = () => {}, onPickup = () => {}, onLifeLost = () => {},
} = {}) {
  state.grid = createPierGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const spawn = { x: player.x, y: player.y };
  const between = ([min, max]) => min + random() * (max - min);
  const maxLives = Math.max(1, startLives);

  const eels = PIER_EELS.map((spec, index) => {
    const rules = EEL_RULES[spec.type];
    const eel = {
      id: index + 1,
      type: spec.type,
      nameKey: spec.nameKey,
      pond: { ...spec.pond },
      pos: spec.start,
      heading: index % 2 ? -1 : 1,
      state: "swim", // swim → rise → zap → dive → swim
      stateTime: 0,
      cooldown: 1.2 + random() * 1.4,
      idle: random() * 2,
      hp: rules.hp,
      maxHp: rules.hp,
      alive: true,
      dying: 0,
      hitFlash: 0,
      lure: null,
      x: 0,
      y: 0,
      tile: null,
      wiggle: random() * 10,
    };
    placeEel(eel);
    return eel;
  });

  function placeEel(eel) {
    // Posição contínua entre dois tiles do anel, para nadar suave.
    const base = Math.floor(wrap(eel.pos));
    const frac = wrap(eel.pos) - base;
    const a = ringTile(eel.pond, base), b = ringTile(eel.pond, base + 1);
    eel.x = center(a.x) + (center(b.x) - center(a.x)) * frac;
    eel.y = center(a.y) + (center(b.y) - center(a.y)) * frac;
    eel.tile = ringTile(eel.pond, eel.pos);
  }

  const nets = eels.map((eel) => ({ eelId: eel.id, x: 0, y: 0, fromX: 0, fromY: 0, visible: false, collected: false, flight: 0, age: 0 }));
  const zaps = []; // { eelId, from: {x,y}, tiles: [...], age, life }
  const ripples = []; // { x, y, age, big }
  const popups = [];

  let phase = "ready";
  let phaseTime = 0;
  let lives = maxLives;
  let score = 0;
  let combo = 0;
  let comboTime = 0;
  let playTime = 0;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.pierBannerStage" };

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, text, color = "#fff6a8") => popups.push({ x, y, text, color, age: 0 });
  const addRipple = (x, y, big = false) => ripples.push({ x, y, age: 0, big });
  const playerTile = () => ({ x: Math.floor(player.x / TILE_SIZE), y: Math.floor(player.y / TILE_SIZE) });
  const near = (a, b) => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

  // Índice do anel mais perto de um ponto (em casas).
  const closestRingIndex = (eel, tx, ty) => {
    let best = 0, bestDistance = Infinity;
    RING.forEach(([dx, dy], index) => {
      const distance = Math.hypot(eel.pond.x + dx - tx, eel.pond.y + dy - ty);
      if (distance < bestDistance) { bestDistance = distance; best = index; }
    });
    return { index: best, distance: bestDistance };
  };

  // Bomba encostada no poço: a enguia sente o zumbido e vai até ela.
  const findLure = (eel) => {
    let best = null;
    for (const bomb of state.bombs) {
      const spot = closestRingIndex(eel, bomb.x, bomb.y);
      if (spot.distance > 1.5) continue;
      if (!best || spot.distance < best.distance) best = { ...spot, bomb };
    }
    return best;
  };

  const swimToward = (eel, index, speed) => {
    const current = wrap(eel.pos);
    let diff = index - current;
    if (diff > RING.length / 2) diff -= RING.length;
    if (diff < -RING.length / 2) diff += RING.length;
    const move = speed * TICK_SECONDS;
    if (Math.abs(diff) <= move) { eel.pos = index; return true; }
    eel.heading = Math.sign(diff);
    eel.pos = wrap(current + Math.sign(diff) * move);
    return false;
  };

  const startRise = (eel) => {
    eel.pos = wrap(Math.round(eel.pos));
    placeEel(eel);
    eel.state = "rise";
    eel.stateTime = 0;
    addRipple(eel.x, eel.y, true);
  };

  const updateEel = (eel) => {
    const rules = EEL_RULES[eel.type];
    eel.stateTime += TICK_SECONDS;
    eel.wiggle += TICK_SECONDS;
    if (eel.hitFlash > 0) eel.hitFlash = Math.max(0, eel.hitFlash - TICK_SECONDS);
    if (eel.state === "rise") {
      // Isca: fica "farejando" a bomba até ela explodir (ou até o tempo do choque).
      if (eel.stateTime >= rules.rise && !(eel.lure && state.bombs.includes(eel.lure) && eel.stateTime < rules.rise + 1.6)) {
        eel.state = "zap";
        eel.stateTime = 0;
        const tiles = zapTiles(state.grid, eel.tile);
        zaps.push({ eelId: eel.id, from: { x: eel.x, y: eel.y }, tiles, age: 0, life: rules.zap });
        onZap();
      }
      return;
    }
    if (eel.state === "zap") {
      if (eel.stateTime >= rules.zap) { eel.state = "dive"; eel.stateTime = 0; }
      return;
    }
    if (eel.state === "dive") {
      if (eel.stateTime >= rules.dive) {
        eel.state = "swim";
        eel.stateTime = 0;
        eel.lure = null;
        eel.cooldown = between(rules.cooldown);
        eel.idle = 0;
        addRipple(eel.x, eel.y);
      }
      return;
    }
    // Nadando debaixo d'água.
    eel.cooldown -= TICK_SECONDS;
    eel.idle += TICK_SECONDS;
    const lure = findLure(eel);
    const tile = playerTile();
    // Só persegue quem está na beira do poço (as quinas, como o ponto de partida, ficam de fora).
    const chasing = player.alive && Math.hypot(tile.x - eel.pond.x, tile.y - eel.pond.y) < 2.5;
    if (lure) {
      const arrived = swimToward(eel, lure.index, rules.lured);
      placeEel(eel);
      if (arrived && eel.cooldown <= 0.6) { eel.lure = lure.bomb; startRise(eel); }
      return;
    }
    if (chasing) {
      const spot = closestRingIndex(eel, tile.x, tile.y);
      const arrived = swimToward(eel, spot.index, rules.speed);
      placeEel(eel);
      if (arrived && eel.cooldown <= 0 && near(eel.tile, tile)) startRise(eel);
      return;
    }
    // Patrulha: dá voltas na estaca e às vezes muda de sentido.
    if (random() < 0.004) eel.heading *= -1;
    eel.pos = wrap(eel.pos + eel.heading * rules.speed * 0.7 * TICK_SECONDS);
    placeEel(eel);
    if (eel.idle > IDLE_SURFACE_SECONDS && eel.cooldown <= 0 && !near(eel.tile, tile)) startRise(eel);
  };

  const dropNet = (eel) => {
    const net = nets.find((entry) => entry.eelId === eel.id);
    // O pedaço da rede voa até a tábua livre mais perto da enguia.
    let best = null, bestDistance = Infinity;
    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        if (tileAt(state.grid, x, y) !== EMPTY || state.bombs.some((bomb) => bomb.x === x && bomb.y === y)) continue;
        if (nets.some((other) => other.visible && !other.collected && other.x === x && other.y === y)) continue;
        const distance = Math.hypot(x - eel.tile.x, y - eel.tile.y) + (x === eel.pond.x || y === eel.pond.y ? 0 : 0.01);
        if (distance < bestDistance) { bestDistance = distance; best = { x, y }; }
      }
    }
    Object.assign(net, best || { x: 1, y: 1 }, { fromX: eel.x, fromY: eel.y, visible: true, flight: 0, age: 0 });
  };

  const hitEel = (eel) => {
    eel.hp -= 1;
    eel.hitFlash = HIT_FLASH_SECONDS;
    onHit();
    addRipple(eel.x, eel.y, true);
    // O choque some junto.
    for (let i = zaps.length - 1; i >= 0; i -= 1) if (zaps[i].eelId === eel.id) zaps.splice(i, 1);
    if (eel.hp > 0) {
      addPopup(eel.x, eel.y - 14, t("campaign.pierHitQueen"), "#ffb0f0");
      eel.state = "dive";
      eel.stateTime = 0;
      eel.lure = null;
      return;
    }
    eel.alive = false;
    eel.dying = 0.0001;
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = COMBO_SECONDS;
    const points = EEL_RULES[eel.type].points * combo;
    score += points;
    addPopup(eel.x, eel.y - 12, combo > 1 ? `${points} ×${combo}` : String(points));
    dropNet(eel);
    if (eels.every((entry) => !entry.alive)) showBanner("campaign.pierBannerClear", "campaign.pierBannerClearSub");
  };

  const applyBlasts = () => {
    if (!state.blasts.length) return;
    for (const eel of eels) {
      if (!eel.alive || eel.hitFlash > 0) continue;
      const touched = state.blasts.some((blast) => near(blast, eel.tile));
      if (!touched) continue;
      if (eel.state === "swim") {
        // Debaixo d'água a explosão não chega: só espirra.
        if (!eel.splashTold) { eel.splashTold = true; addPopup(eel.x, eel.y - 10, t("campaign.pierUnderwater"), "#8fdcff"); }
        continue;
      }
      hitEel(eel);
    }
  };

  const zapHitsPlayer = () => {
    if (!player.alive || player.invincibleUntilTick > state.tick) return false;
    const tile = playerTile();
    return zaps.some((zap) => zap.age > 0.05 && zap.tiles.some((entry) => entry.x === tile.x && entry.y === tile.y));
  };

  const collectNets = () => {
    const tile = playerTile();
    for (const net of nets) {
      if (!net.visible || net.collected || net.flight < NET_FLIGHT_SECONDS || net.x !== tile.x || net.y !== tile.y) continue;
      net.collected = true;
      score += NET_POINTS;
      const found = nets.filter((entry) => entry.collected).length;
      addPopup(center(net.x), net.y * TILE_SIZE - 4, t("campaign.pierNetPopup", { found, total: NET_PIECES_TOTAL }), "#ffe14d");
      onPickup("net");
    }
    if (nets.every((net) => net.collected)) {
      phase = "freed";
      phaseTime = 0;
      zaps.length = 0;
      showBanner("campaign.pierBannerDone", "campaign.pierBannerDoneSub");
    }
  };

  const respawn = () => {
    player.alive = true;
    player.x = spawn.x;
    player.y = spawn.y;
    player.moveTarget = null;
    player.queuedDirection = null;
    player.invincibleUntilTick = state.tick + Math.round(RESPAWN_SHIELD_SECONDS * TICK_RATE);
    zaps.length = 0;
    // As enguias voltam para o fundo, para o jogador não renascer no meio de um choque.
    for (const eel of eels) if (eel.alive && eel.state !== "swim") { eel.state = "swim"; eel.cooldown = 1.5; eel.lure = null; }
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    if (comboTime > 0) comboTime = Math.max(0, comboTime - TICK_SECONDS);
    for (const eel of eels) if (eel.dying) eel.dying += TICK_SECONDS;
    for (const net of nets) if (net.visible) { net.age += TICK_SECONDS; net.flight = Math.min(NET_FLIGHT_SECONDS, net.flight + TICK_SECONDS); }
    for (let i = zaps.length - 1; i >= 0; i -= 1) { zaps[i].age += TICK_SECONDS; if (zaps[i].age >= zaps[i].life) zaps.splice(i, 1); }
    for (let i = ripples.length - 1; i >= 0; i -= 1) { ripples[i].age += TICK_SECONDS; if (ripples[i].age > 1.2) ripples.splice(i, 1); }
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
      step(state, { [player.id]: { ...input, drop: false, detonate: false, special: false } });
      return phaseTime >= FREED_SECONDS ? "win" : null;
    }

    playTime += TICK_SECONDS;
    const blastCount = state.blasts.length;
    step(state, { [player.id]: input });
    if (state.blasts.length > blastCount) onExplosion();
    applyBlasts();
    for (const eel of eels) if (eel.alive) updateEel(eel);
    if (zapHitsPlayer()) player.alive = false;
    if (!player.alive) {
      lives -= 1;
      phase = "dead";
      phaseTime = 0;
      onDeath();
      if (lives > 0) onLifeLost(lives);
      showBanner(lives > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver");
      return null;
    }
    collectNets();
    return null;
  };

  // Casas em perigo: as de volta de cada enguia que está subindo (aviso) ou dando choque.
  const dangerTiles = () => {
    const tiles = [];
    for (const eel of eels) {
      if (!eel.alive || eel.state !== "rise") continue;
      const rules = EEL_RULES[eel.type];
      for (const tile of zapTiles(state.grid, eel.tile)) tiles.push({ ...tile, warn: Math.min(1, eel.stateTime / rules.rise) });
    }
    return tiles;
  };

  const view = () => ({
    eels: eels.filter((eel) => eel.alive || eel.dying < DYING_SECONDS),
    nets: nets.filter((net) => net.visible && !net.collected),
    zaps,
    ripples,
    danger: dangerTiles(),
    rules: EEL_RULES,
  });

  /** Placar arcade na faixa de cima, banners, dica e pontos flutuantes. */
  const drawOverlay = (context, width, height, time = 0) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(4,8,22,.84)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#4ff3ff";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff6b8b";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    // Até 4 corações; com mais vidas compradas, um coração e o número.
    if (maxLives <= 4) for (let i = 0; i < maxLives; i += 1) drawHeart(context, 112 + i * 16, 12, i < lives);
    else {
      drawHeart(context, 112, 12, lives > 0);
      context.fillStyle = "#ffd0da";
      context.fillText(`×${lives}`, 130, 18);
    }
    const remaining = eels.filter((eel) => eel.alive).length;
    drawEelBadge(context, 220, 18, time);
    context.fillStyle = remaining ? "#ffe14d" : "#6c6a8c";
    context.fillText(`×${remaining}`, 238, 18);
    context.textAlign = "right";
    const found = nets.filter((net) => net.collected).length;
    context.fillStyle = found === NET_PIECES_TOTAL ? "#7dffcf" : "#ffd27a";
    context.fillText(t("campaign.pierHudNet", { found, total: NET_PIECES_TOTAL }), width - 14, 18);
    if (combo > 1 && comboTime > 0) {
      context.textAlign = "center";
      context.fillStyle = Math.floor(time * 8) % 2 ? "#ff4fa3" : "#ffe14d";
      context.fillText(t("campaign.pierCombo", { combo }), width / 2, 42);
    }

    // Dica no rodapé nos primeiros segundos (letreiro correndo).
    if (phase === "playing" && playTime < HINT_SECONDS) {
      const alpha = Math.min(1, playTime * 2, (HINT_SECONDS - playTime) * 2);
      context.globalAlpha = alpha;
      context.fillStyle = "rgba(4,8,22,.84)";
      context.fillRect(6, height - 30, width - 12, 22);
      context.fillStyle = "#ffe14d";
      context.fillRect(6, height - 30, width - 12, 1);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t("campaign.pierHint"), width / 2, height - 19);
      context.globalAlpha = 1;
      context.font = "700 10px Silkscreen, monospace";
    }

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
      : banner.key === "campaign.pierBannerDone" ? FREED_SECONDS
        : banner.key === "campaign.bannerGameOver" ? RESPAWN_SECONDS + 1
          : banner.key === "campaign.pierBannerClear" ? 2.6 : 1.1;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    const midY = height / 2 - 10;
    context.globalAlpha = Math.min(enter, leave);
    const bandHeight = banner.sub ? 62 : 44;
    context.fillStyle = "rgba(4,8,22,.82)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    context.fillStyle = "#ffe14d";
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
      : (blink ? "#fff6a8" : "#4ff3ff");
    context.fillText(t(banner.key), 0, 0);
    context.restore();
    context.globalAlpha = 1;
  };

  return {
    tick,
    view,
    drawOverlay,
    eels,
    nets,
    zaps,
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
  };
}

/** Enguia pequenininha do placar. */
function drawEelBadge(context, x, y, time) {
  const wave = Math.floor(time * 6) % 2;
  const cells = [[-8, 1], [-6, 0 + wave], [-4, -1], [-2, -1 + wave], [0, 0], [2, 0]];
  for (const [cx, cy] of cells) { context.fillStyle = "#05070d"; context.fillRect(x + cx - 1, y + cy - 2, 4, 5); }
  for (const [cx, cy] of cells) { context.fillStyle = "#2f8f86"; context.fillRect(x + cx, y + cy - 1, 2, 3); }
  context.fillStyle = "#ffe14d";
  context.fillRect(x - 4, y - 2, 2, 1);
  context.fillRect(x, y - 1, 2, 1);
  context.fillStyle = "#05070d";
  context.fillRect(x + 4, y - 3, 5, 6);
  context.fillStyle = "#3fb0a2";
  context.fillRect(x + 4, y - 2, 4, 4);
  context.fillStyle = "#ffffff";
  context.fillRect(x + 6, y - 2, 1, 1);
}
