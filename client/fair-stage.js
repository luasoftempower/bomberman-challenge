// Missão secundária "Barracas em Curto", na Feira da Praça de Ampéria, ao anoitecer.
// Ato 1 — quatro barracas em curto, ligadas por extensões ao quadro de luz do meio. Um pulso corre
//   pelo fio (dá choque em quem estiver em cima e detona as bombas no caminho) e, quando chega à
//   barraca, ela ataca do jeito dela: melancias rolando, chuva de pipoca, brinquedos de corda ou
//   raios de luminária. Logo depois ela superaquece e fica aberta: é a hora de explodir ao lado.
//   Consertada, a barraca acende, o dono volta para o balcão e dá um presente.
// Ato 2 — os fios soltos se embolam no Gambiarrão, uma bola gigante que rola pelas ruas da feira.
//   Por fora os fios seguram qualquer explosão: deixe uma bomba no caminho, ela gruda e estoura
//   lá dentro. A cada estouro a bola perde uma camada, fica menor e mais rápida.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_RATE, TICK_SECONDS, TILE_SIZE, WALL } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

// "#" = borda, "S" = barraca, "B" = quadro de luz, "o" = caixote (quebrável), "." = chão.
export const FAIR_LAYOUT = [
  "#############",
  "#...o.....o.#",
  "#.SSSo.oSSSo#",
  "#.SSS...SSS.#",
  "#.......oo.o#",
  "#..o..B..o..#",
  "#o.oo.......#",
  "#.SSS...SSS.#",
  "#oSSSo.oSSS.#",
  "#.o.....o...#",
  "#############",
];

const path = (...tiles) => Object.freeze(tiles.map(([x, y]) => Object.freeze({ x, y })));
/** As barracas e o fio de cada uma, do quadro de luz até ela. `gift` é o presente de quem foi salvo. */
export const STALLS = Object.freeze([
  { id: "fruit", x: 2, y: 2, vendor: "vendor", gift: "speed", cable: path([5, 5], [5, 4], [4, 4], [3, 4], [2, 4], [1, 4], [1, 3]) },
  { id: "popcorn", x: 8, y: 2, vendor: "popcorn", gift: "fire", cable: path([6, 4], [6, 3], [6, 2], [6, 1], [7, 1], [8, 1], [9, 1]) },
  { id: "toys", x: 2, y: 7, vendor: "toymaker", gift: "bomb", cable: path([6, 6], [6, 7], [6, 8], [6, 9], [5, 9], [4, 9], [3, 9]) },
  { id: "lanterns", x: 8, y: 7, vendor: "lanternmaker", gift: "fire", cable: path([7, 5], [7, 6], [8, 6], [9, 6], [10, 6], [11, 6], [11, 7]) },
].map((stall) => Object.freeze({ ...stall, w: 3, h: 2, nameKey: `campaign.fairStall.${stall.id}` })));
export const FAIR_BOX = Object.freeze({ x: 6, y: 5 });
export const STALL_HP = 2;
export const TANGLE_HP = 4;

/** Um degrau por camada perdida: bola menor, mais rápida, com mais voltas e mais lâmpadas. */
export const TANGLE_LEVELS = Object.freeze([
  { radius: 34, rest: 1.5, bulbs: 4, aim: 1.15, speed: 5, rolls: 1 },
  { radius: 30, rest: 1.3, bulbs: 4, aim: 1.05, speed: 5.8, rolls: 2 },
  { radius: 26, rest: 1.1, bulbs: 5, aim: 0.95, speed: 6.6, rolls: 2 },
  { radius: 22, rest: 0.9, bulbs: 6, aim: 0.85, speed: 7.4, rolls: 3 },
]);

const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const START_LIVES = 3;
const READY_SECONDS = 2;
const RESPAWN_SECONDS = 1.6;
const RESPAWN_SHIELD_SECONDS = 3;
const TANGLE_SECONDS = 4.6;
const TANGLE_BURST_AT = 1.7; // o quadro estoura e os caixotes voam
const PARTY_SECONDS = 5.5;
const HINT_SECONDS = 9;
export const CABLE_WARN_SECONDS = 1;
export const PULSE_SPEED = 4.6; // casas por segundo
export const HOT_SECONDS = 5;
const PULSE_GAP_SECONDS = 5;
const MAX_LIVE_STALLS = 2;
const HIT_COOLDOWN_SECONDS = 0.6;
const MELON_WARN_SECONDS = 1.2;
const MELON_SPEED = 5.2;
const DROP_WARN_SECONDS = 1.45;
const DROP_SHOCK_SECONDS = 0.4;
const BEAM_WARN_SECONDS = 1.45;
const BEAM_STRIKE_SECONDS = 0.45;
const TOY_BIRTH_SECONDS = 0.9;
const TOY_SPEED = 1.25;
const MAX_TOYS = 3;
const STUCK_FUSE_SECONDS = 1.5;
const HURT_SECONDS = 2.2;
const BUMP_SECONDS = 0.75;
const THROW_SECONDS = 1.1;
const FIX_POINTS = 1000;
const TANGLE_POINTS = 1500;

export function createFairGrid() {
  if (FAIR_LAYOUT.length !== BOARD_HEIGHT || FAIR_LAYOUT.some((row) => row.length !== BOARD_WIDTH)) throw new Error("Fair layout does not match the board size");
  return FAIR_LAYOUT.join("").replace(/[SB]/g, WALL);
}

const tileAt = (grid, x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : grid[y * BOARD_WIDTH + x]);
const center = (tile) => (tile + 0.5) * TILE_SIZE;
const same = (a, b) => a.x === b.x && a.y === b.y;
const steps = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
/** A casa encosta (de lado, sem diagonal) na barraca? */
export const touchesStall = (stall, { x, y }) => {
  const dx = Math.max(stall.x - x, x - (stall.x + stall.w - 1), 0), dy = Math.max(stall.y - y, y - (stall.y + stall.h - 1), 0);
  return dx + dy === 1;
};
/** Ruas largas por onde o Gambiarrão cabe: a cruz do meio. A volta de fora é estreita demais para ele. */
export const inTangleZone = ({ x, y }) => (y >= 4 && y <= 6) || (x >= 5 && x <= 7);

const lineFrom = (grid, start, dir, allowed = () => true) => {
  const tiles = [];
  for (let tile = { ...start }; tileAt(grid, tile.x, tile.y) === EMPTY && allowed(tile); tile = { x: tile.x + dir.x, y: tile.y + dir.y }) tiles.push(tile);
  return tiles;
};
/** Por onde uma melancia pode rolar: as quatro ruas em volta da barraca, nos dois sentidos. */
export function melonLanes(grid, stall) {
  const right = stall.x + stall.w - 1, bottom = stall.y + stall.h - 1, lanes = [];
  for (const y of [stall.y - 1, bottom + 1]) for (const [x, dx] of [[stall.x, 1], [right, -1]]) lanes.push({ dir: { x: dx, y: 0 }, tiles: lineFrom(grid, { x, y }, { x: dx, y: 0 }) });
  for (const x of [stall.x - 1, right + 1]) for (const [y, dy] of [[stall.y, 1], [bottom, -1]]) lanes.push({ dir: { x: 0, y: dy }, tiles: lineFrom(grid, { x, y }, { x: 0, y: dy }) });
  return lanes.filter((lane) => lane.tiles.length >= 3);
}

/**
 * `lives` vem da campanha (1 vida base + compradas); `onLifeLost(livesLeft)` é chamado a cada
 * queda que ainda deixa o jogador continuar.
 */
export function createFairStage(state, {
  random = Math.random, lives: startLives = START_LIVES,
  onExplosion = () => {}, onDeath = () => {}, onPulse = () => {}, onAttack = () => {}, onPop = () => {}, onBlock = () => {}, onKill = () => {},
  onDamage = () => {}, onFix = () => {}, onRoar = () => {}, onRoll = () => {}, onBump = () => {}, onStick = () => {}, onHit = () => {}, onParty = () => {}, onLifeLost = () => {},
} = {}) {
  state.grid = createFairGrid();
  state.manualFinish = true;
  const player = state.players[0];
  const spawn = { x: player.x, y: player.y };
  const maxLives = Math.max(1, startLives);

  const stalls = STALLS.map((spec) => ({
    ...spec, hp: STALL_HP,
    state: "idle", // idle → warn (o fio acende) → pulse (a carga corre) → hot (ataca e superaquece) → idle; no fim, fixed
    time: 0, flash: 0, cooldown: 0, gift: spec.gift, giftIn: 0, blocked: 0,
  }));
  const melons = []; // { tiles, dir, age, pos, x, y }
  const drops = []; // pipocas e lâmpadas caindo: { kind, x, y, fromX, fromY, age, warnFor }
  const beams = []; // raios em cruz: { x, y, tiles, age, hit }
  const toys = []; // { id, x, y, from, to, age, move, dir }
  const shocks = []; // casas com choque: { x, y, age, life }
  const fx = []; // enfeites que somem sozinhos: { kind, x, y, age, life }
  const popups = [];
  const boss = {
    hp: TANGLE_HP, active: false, x: center(FAIR_BOX.x), y: center(FAIR_BOX.y),
    state: "lurk", // lurk → throw → aim → roll → bump → … ; com bomba grudada, hurt
    time: 0, dir: { x: 0, y: 1 }, lane: [], rolls: 0, travel: 0, stuck: null, grace: 0, hinted: 0,
  };

  let phase = "ready";
  let phaseTime = 0;
  let act = 1;
  let actTime = 0;
  let lives = maxLives;
  let score = 0;
  let cheer = 0;
  let nextPulse = 0.4;
  let lastStall = null;
  let toyId = 0;
  let banner = { key: "campaign.bannerReady", time: 0, sub: "campaign.fairBannerStage" };

  const showBanner = (key, sub = null) => { banner = { key, sub, time: 0 }; };
  const addPopup = (x, y, message, color = "#fff6a8") => popups.push({ x, y, text: message, color, age: 0 });
  const addFx = (kind, x, y, life = 0.6) => fx.push({ kind, x, y, age: 0, life });
  const playerTile = () => ({ x: Math.floor(player.x / TILE_SIZE), y: Math.floor(player.y / TILE_SIZE) });
  const isFree = (x, y) => tileAt(state.grid, x, y) === EMPTY;
  const bombOn = (x, y) => state.bombs.some((bomb) => bomb.x === x && bomb.y === y);
  const burning = (tile) => state.blasts.some((blast) => same(blast, tile));
  const level = () => TANGLE_LEVELS[Math.min(TANGLE_HP - boss.hp, TANGLE_LEVELS.length - 1)];
  const setStall = (stall, next) => { stall.state = next; stall.time = 0; };
  const setBoss = (next) => { boss.state = next; boss.time = 0; };
  const stallCenter = (stall) => ({ x: (stall.x + stall.w / 2) * TILE_SIZE, y: (stall.y + stall.h / 2) * TILE_SIZE });

  // ---------------------------------------------------------------- ataques das barracas

  /** Coisas caindo em volta do jogador; sempre sobra ao menos uma casa vizinha para escapar. */
  const rain = (kind, amount, from) => {
    const tile = playerTile(), pool = [];
    for (let y = tile.y - 3; y <= tile.y + 3; y += 1) for (let x = tile.x - 3; x <= tile.x + 3; x += 1) if (isFree(x, y) && !same({ x, y }, tile)) pool.push({ x, y });
    const exits = DIRS.map((dir) => ({ x: tile.x + dir.x, y: tile.y + dir.y })).filter((spot) => isFree(spot.x, spot.y) && !bombOn(spot.x, spot.y));
    const keep = exits[Math.floor(random() * exits.length)];
    const options = pool.filter((spot) => !keep || !same(spot, keep));
    const chosen = [tile];
    while (chosen.length < amount && options.length) chosen.push(options.splice(Math.floor(random() * options.length), 1)[0]);
    chosen.forEach((spot, index) => {
      if (!drops.some((drop) => same(drop, spot))) drops.push({ kind, ...spot, fromX: from.x, fromY: from.y, age: 0, warnFor: DROP_WARN_SECONDS + index * 0.09, tint: index % 5 });
    });
  };

  const rollMelons = (stall) => {
    const tile = playerTile(), lanes = melonLanes(state.grid, stall);
    const distance = (lane) => Math.min(...lane.tiles.map((entry) => steps(entry, tile)));
    lanes.sort((a, b) => distance(a) - distance(b) || b.tiles.length - a.tiles.length);
    const chosen = [];
    for (const lane of lanes) {
      if (chosen.length >= (stall.hp < STALL_HP ? 2 : 1)) break;
      // A segunda melancia vai por outra rua, para não vir uma de cada lado.
      if (chosen.some((other) => other.tiles.some((a) => lane.tiles.some((b) => same(a, b))))) continue;
      chosen.push(lane);
    }
    for (const lane of chosen) melons.push({ tiles: lane.tiles, dir: lane.dir, age: 0, pos: 0, x: center(lane.tiles[0].x), y: center(lane.tiles[0].y) });
  };

  const releaseToys = (stall) => {
    const spots = [];
    for (let y = stall.y - 1; y <= stall.y + stall.h; y += 1) for (let x = stall.x - 1; x <= stall.x + stall.w; x += 1) {
      if (touchesStall(stall, { x, y }) && isFree(x, y) && !bombOn(x, y) && steps({ x, y }, playerTile()) > 2 && !toys.some((toy) => same(toy.to, { x, y }))) spots.push({ x, y });
    }
    for (let i = 0; i < 2 && toys.length < MAX_TOYS && spots.length; i += 1) {
      const [spot] = spots.splice(Math.floor(random() * spots.length), 1);
      toys.push({ id: (toyId += 1), x: center(spot.x), y: center(spot.y), from: spot, to: spot, age: 0, move: 1, dir: { x: 0, y: 1 } });
    }
  };

  const strikeBeams = (stall) => {
    const tile = playerTile(), spots = [tile], pool = [];
    for (let y = 1; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) if (isFree(x, y) && steps({ x, y }, tile) >= 4) pool.push({ x, y });
    while (spots.length < (stall.hp < STALL_HP ? 4 : 3) && pool.length) {
      const [spot] = pool.splice(Math.floor(random() * pool.length), 1);
      if (spots.every((other) => steps(other, spot) >= 3)) spots.push(spot);
    }
    for (const spot of spots) beams.push({ ...spot, tiles: [spot, ...DIRS.map((dir) => ({ x: spot.x + dir.x, y: spot.y + dir.y })).filter((entry) => isFree(entry.x, entry.y))], age: 0, hit: false });
  };

  const attack = (stall) => {
    onAttack(stall.id);
    if (stall.id === "fruit") rollMelons(stall);
    else if (stall.id === "popcorn") rain("popcorn", stall.hp < STALL_HP ? 6 : 5, stallCenter(stall));
    else if (stall.id === "toys") releaseToys(stall);
    else strikeBeams(stall);
  };

  // ---------------------------------------------------------------- barracas

  const fixStall = (stall) => {
    setStall(stall, "fixed");
    stall.giftIn = 0.7;
    cheer = 2;
    score += FIX_POINTS;
    const at = stallCenter(stall), done = stalls.filter((entry) => entry.state === "fixed").length;
    addPopup(at.x, at.y - 40, t("campaign.fairFixedPopup", { count: done, total: stalls.length }), "#7dffb0");
    addFx("fixed", at.x, at.y, 1.2);
    onFix();
    // Sem a barraca, o que ela soltou perde a força.
    if (stall.id === "fruit") { for (const melon of melons) addFx("melon", melon.x, melon.y); melons.length = 0; }
    if (stall.id === "popcorn") drops.length = 0;
    if (stall.id === "toys") { for (const toy of toys) addFx("toy", toy.x, toy.y); toys.length = 0; }
    if (stall.id === "lanterns") beams.length = 0;
    if (done < stalls.length) { nextPulse = Math.max(nextPulse, 1.6); return; }
    phase = "tangle";
    phaseTime = 0;
    state.bombs = [];
    for (const list of [melons, drops, beams, toys, shocks]) list.length = 0;
    onRoar();
    showBanner("campaign.fairBannerTangle", "campaign.fairBannerTangleSub");
  };

  const updateStall = (stall, fresh) => {
    stall.time += TICK_SECONDS;
    stall.flash = Math.max(0, stall.flash - TICK_SECONDS);
    stall.cooldown = Math.max(0, stall.cooldown - TICK_SECONDS);
    stall.blocked = Math.max(0, stall.blocked - TICK_SECONDS);
    if (stall.giftIn > 0) {
      stall.giftIn -= TICK_SECONDS;
      if (stall.giftIn <= 0) {
        // O presente aparece na casa livre em volta da barraca que estiver mais perto do jogador.
        const tile = playerTile(), spots = [];
        for (let y = stall.y - 1; y <= stall.y + stall.h; y += 1) for (let x = stall.x - 1; x <= stall.x + stall.w; x += 1) if (touchesStall(stall, { x, y }) && isFree(x, y) && !bombOn(x, y) && !same(tile, { x, y })) spots.push({ x, y });
        spots.sort((a, b) => steps(a, tile) - steps(b, tile));
        if (spots.length) { state.powerups.push({ id: state.nextPowerupId++, type: stall.gift, ...spots[0] }); addPopup(center(spots[0].x), center(spots[0].y) - 26, t("campaign.fairGift"), "#ffd35a"); }
      }
    }
    if (stall.state === "fixed") return;
    if (stall.state === "warn" && stall.time >= CABLE_WARN_SECONDS) { setStall(stall, "pulse"); onPulse(); }
    else if (stall.state === "pulse") {
      const at = stall.time * PULSE_SPEED;
      // Bomba em cima do fio: a carga detona na hora.
      stall.cable.forEach((tile, index) => { if (Math.abs(at - index - 0.5) < 0.5) for (const bomb of state.bombs) if (same(bomb, tile)) bomb.fuse = 0; });
      if (at >= stall.cable.length) { setStall(stall, "hot"); attack(stall); }
    } else if (stall.state === "hot" && stall.time >= HOT_SECONDS) setStall(stall, "idle");
    if (stall.cooldown || !fresh.some((blast) => touchesStall(stall, blast))) return;
    stall.cooldown = HIT_COOLDOWN_SECONDS;
    const at = stallCenter(stall);
    if (stall.state !== "hot") {
      stall.blocked = 0.5;
      onBlock();
      addPopup(at.x, at.y - 40, t("campaign.fairBlocked"), "#8ff0ff");
      return;
    }
    stall.hp -= 1;
    stall.flash = 0.5;
    onDamage();
    if (stall.hp <= 0) { fixStall(stall); return; }
    score += 400;
    addPopup(at.x, at.y - 40, t("campaign.fairOneMore"), "#ffb35a");
  };

  const schedulePulse = () => {
    nextPulse -= TICK_SECONDS;
    if (nextPulse > 0) return;
    const live = stalls.filter((stall) => stall.state !== "fixed"), idleOnes = live.filter((stall) => stall.state === "idle");
    if (live.length - idleOnes.length >= MAX_LIVE_STALLS) return;
    const options = idleOnes.filter((stall) => stall !== lastStall || idleOnes.length === 1 && live.length === 1);
    if (!options.length) return;
    lastStall = options[Math.floor(random() * options.length)];
    setStall(lastStall, "warn");
    nextPulse = PULSE_GAP_SECONDS;
  };

  // ---------------------------------------------------------------- perigos soltos

  const updateHazards = () => {
    for (let i = melons.length - 1; i >= 0; i -= 1) {
      const melon = melons[i];
      melon.age += TICK_SECONDS;
      if (melon.age < MELON_WARN_SECONDS) continue;
      melon.pos += MELON_SPEED * TICK_SECONDS;
      const [first] = melon.tiles;
      melon.x = center(first.x) + melon.dir.x * melon.pos * TILE_SIZE;
      melon.y = center(first.y) + melon.dir.y * melon.pos * TILE_SIZE;
      const tile = { x: Math.floor(melon.x / TILE_SIZE), y: Math.floor(melon.y / TILE_SIZE) }, bombed = burning(tile);
      if (!bombed && !bombOn(tile.x, tile.y) && melon.pos < melon.tiles.length - 1) continue;
      if (bombed) { score += 150; addPopup(melon.x, melon.y - 20, "150"); }
      addFx("melon", melon.x, melon.y);
      onPop();
      melons.splice(i, 1);
    }
    for (let i = drops.length - 1; i >= 0; i -= 1) {
      const drop = drops[i];
      drop.age += TICK_SECONDS;
      if (drop.age < drop.warnFor) continue;
      shocks.push({ x: drop.x, y: drop.y, age: 0, life: DROP_SHOCK_SECONDS });
      addFx(drop.kind, center(drop.x), center(drop.y));
      onPop();
      drops.splice(i, 1);
    }
    for (let i = beams.length - 1; i >= 0; i -= 1) {
      const beam = beams[i];
      beam.age += TICK_SECONDS;
      if (!beam.hit && beam.age >= BEAM_WARN_SECONDS) { beam.hit = true; onPulse(); }
      if (beam.age >= BEAM_WARN_SECONDS + BEAM_STRIKE_SECONDS) beams.splice(i, 1);
    }
    for (let i = toys.length - 1; i >= 0; i -= 1) {
      const toy = toys[i];
      toy.age += TICK_SECONDS;
      if (burning({ x: Math.floor(toy.x / TILE_SIZE), y: Math.floor(toy.y / TILE_SIZE) })) {
        toys.splice(i, 1);
        score += 250;
        addPopup(toy.x, toy.y - 22, "250");
        addFx("toy", toy.x, toy.y);
        onKill();
        continue;
      }
      if (toy.age < TOY_BIRTH_SECONDS) continue;
      if (toy.move >= 1) {
        const tile = playerTile();
        const ways = DIRS.map((dir) => ({ dir, x: toy.to.x + dir.x, y: toy.to.y + dir.y }))
          .filter((way) => isFree(way.x, way.y) && !bombOn(way.x, way.y) && !toys.some((other) => other !== toy && same(other.to, way)));
        if (!ways.length) continue;
        const ahead = ways.filter((way) => way.dir.x !== -toy.dir.x || way.dir.y !== -toy.dir.y);
        const list = ahead.length ? ahead : ways;
        const next = random() < 0.4 ? [...list].sort((a, b) => steps(a, tile) - steps(b, tile))[0] : list[Math.floor(random() * list.length)];
        Object.assign(toy, { from: toy.to, to: { x: next.x, y: next.y }, dir: next.dir, move: 0 });
      }
      toy.move = Math.min(1, toy.move + TOY_SPEED * TICK_SECONDS);
      toy.x = center(toy.from.x + (toy.to.x - toy.from.x) * toy.move);
      toy.y = center(toy.from.y + (toy.to.y - toy.from.y) * toy.move);
    }
  };

  // ---------------------------------------------------------------- Gambiarrão

  const bossTile = () => ({ x: Math.floor(boss.x / TILE_SIZE), y: Math.floor(boss.y / TILE_SIZE) });

  const aimRoll = () => {
    const tile = bossTile(), target = playerTile();
    const lanes = DIRS.map((dir) => ({ dir, tiles: lineFrom(state.grid, { x: tile.x + dir.x, y: tile.y + dir.y }, dir, inTangleZone) })).filter((lane) => lane.tiles.length);
    const distance = (lane) => Math.min(...lane.tiles.map((entry) => steps(entry, target))) - Math.min(lane.tiles.length, 4) * 0.1;
    lanes.sort((a, b) => distance(a) - distance(b));
    boss.dir = lanes[0].dir;
    boss.lane = lanes[0].tiles;
    boss.travel = 0;
    setBoss("aim");
  };

  const burstTangle = () => {
    const bombs = boss.stuck.count;
    boss.stuck = null;
    boss.hp -= 1;
    const points = TANGLE_POINTS * bombs, tile = bossTile();
    score += points;
    cheer = 1.6;
    onExplosion();
    onHit();
    addPopup(boss.x, boss.y - 44, String(points), "#ffe14d");
    addFx("tangle", boss.x, boss.y, 0.9);
    drops.length = 0;
    // Pedaços de fio com faísca caem em volta: é bom já ter corrido.
    for (let y = tile.y - 1; y <= tile.y + 1; y += 1) for (let x = tile.x - 1; x <= tile.x + 1; x += 1) if (isFree(x, y)) shocks.push({ x, y, age: 0, life: 0.4 });
    setBoss("hurt");
    boss.lane = [];
    if (boss.hp > 0) return;
    phase = "party";
    phaseTime = 0;
    state.bombs = [];
    shocks.length = 0;
    onParty();
    showBanner("campaign.fairBannerDone", "campaign.fairBannerDoneSub");
  };

  const updateBoss = (fresh) => {
    boss.time += TICK_SECONDS;
    boss.grace = Math.max(0, boss.grace - TICK_SECONDS);
    boss.hinted = Math.max(0, boss.hinted - TICK_SECONDS);
    if (boss.state === "roll") {
      const goal = boss.lane.length * TILE_SIZE, move = Math.min(level().speed * TILE_SIZE * TICK_SECONDS, goal - boss.travel);
      boss.travel += move;
      boss.x += boss.dir.x * move;
      boss.y += boss.dir.y * move;
      if (boss.travel >= goal - 0.01) {
        const end = boss.lane[boss.lane.length - 1];
        boss.x = center(end.x); boss.y = center(end.y);
        boss.rolls -= 1;
        boss.lane = [];
        setBoss("bump");
        onBump();
      }
    }
    // Bomba encostada (rolada por cima, chutada ou arremessada nele): gruda nos fios.
    if (boss.state !== "hurt") {
      const caught = state.bombs.filter((bomb) => !bomb.airborneTtl && Math.hypot(center(bomb.x) - boss.x, center(bomb.y) - boss.y) < 26);
      if (caught.length) {
        state.bombs = state.bombs.filter((bomb) => !caught.includes(bomb));
        const fuse = Math.max(0.5, Math.min(STUCK_FUSE_SECONDS, ...caught.map((bomb) => bomb.fuse)));
        boss.stuck = { count: (boss.stuck?.count || 0) + caught.length, fuse: Math.min(boss.stuck?.fuse ?? Infinity, fuse) };
        addPopup(boss.x, boss.y - 44, t("campaign.fairStuck"), "#ffb35a");
        onStick();
      }
      if (boss.stuck) { boss.stuck.fuse -= TICK_SECONDS; if (boss.stuck.fuse <= 0) { burstTangle(); return; } }
      else if (!boss.hinted && fresh.some((blast) => same(blast, bossTile()))) {
        boss.hinted = 1.5;
        onBlock();
        addPopup(boss.x, boss.y - 44, t("campaign.fairInsideOnly"), "#8ff0ff");
      }
    }
    if (boss.state === "lurk" && boss.time >= level().rest) {
      rain("bulb", level().bulbs, { x: boss.x, y: boss.y });
      boss.rolls = level().rolls;
      setBoss("throw");
      onAttack("tangle");
    } else if (boss.state === "throw" && boss.time >= THROW_SECONDS) aimRoll();
    else if (boss.state === "aim" && boss.time >= level().aim) { setBoss("roll"); onRoll(); }
    else if (boss.state === "bump" && boss.time >= BUMP_SECONDS) { if (boss.rolls > 0) aimRoll(); else setBoss("lurk"); }
    else if (boss.state === "hurt" && boss.time >= HURT_SECONDS) setBoss("lurk");
  };

  // ---------------------------------------------------------------- perigo para o jogador

  const playerHit = () => {
    if (!player.alive || player.invincibleUntilTick > state.tick) return false;
    const tile = playerTile(), near = (thing, reach) => Math.hypot(thing.x - player.x, thing.y - player.y) < reach;
    return shocks.some((shock) => same(shock, tile))
      || stalls.some((stall) => stall.state === "pulse" && stall.cable.some((entry, index) => same(entry, tile) && Math.abs(stall.time * PULSE_SPEED - index - 0.5) < 0.55))
      || beams.some((beam) => beam.hit && beam.tiles.some((entry) => same(entry, tile)))
      || melons.some((melon) => melon.age >= MELON_WARN_SECONDS && near(melon, 24))
      || toys.some((toy) => toy.age >= TOY_BIRTH_SECONDS && near(toy, 22))
      || (boss.active && !boss.grace && boss.state !== "hurt" && near(boss, 10 + level().radius * 0.55));
  };

  const shieldPlayer = (seconds) => {
    player.invincibleUntilTick = Math.max(player.invincibleUntilTick || 0, state.tick + Math.round(seconds * TICK_RATE));
  };

  const respawn = () => {
    Object.assign(player, { alive: true, x: spawn.x, y: spawn.y, moveTarget: null, queuedDirection: null });
    for (const list of [melons, drops, beams, shocks]) list.length = 0;
    if (boss.active && boss.state !== "hurt") {
      // Para no meio da casa em que estava, para a próxima mira sair certa.
      const tile = bossTile();
      Object.assign(boss, { x: center(tile.x), y: center(tile.y), lane: [], rolls: 0 });
      setBoss("lurk");
    }
    shieldPlayer(RESPAWN_SHIELD_SECONDS);
  };

  const advanceTimers = () => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    cheer = Math.max(0, cheer - TICK_SECONDS);
    for (const list of [shocks, fx]) for (let i = list.length - 1; i >= 0; i -= 1) { list[i].age += TICK_SECONDS; if (list[i].age >= list[i].life) list.splice(i, 1); }
    for (const popup of popups) popup.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.2) popups.shift();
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
    if (phase === "tangle") {
      // Os fios soltos correm para o quadro de luz, ele estoura e a bola se forma.
      shieldPlayer(1.5);
      if (phaseTime >= TANGLE_BURST_AT && !boss.active) {
        boss.active = true;
        setBoss("lurk");
        [...state.grid].forEach((cell, index) => { if (cell === CRATE) addFx("crate", center(index % BOARD_WIDTH), center(Math.floor(index / BOARD_WIDTH)), 0.8); });
        const cells = [...state.grid.replaceAll(CRATE, EMPTY)];
        cells[FAIR_BOX.y * BOARD_WIDTH + FAIR_BOX.x] = EMPTY;
        state.grid = cells.join("");
        addFx("tangle", boss.x, boss.y, 0.9);
        onExplosion();
      }
      for (const stall of stalls) updateStall(stall, []);
      step(state, { [player.id]: calmInput });
      if (phaseTime >= TANGLE_SECONDS) {
        phase = "playing";
        phaseTime = 0;
        act = 2;
        actTime = 0;
        boss.grace = 1.4;
        setBoss("lurk");
        onRoar();
        showBanner("campaign.fairBannerAct2", "campaign.fairBannerAct2Sub");
      }
      return null;
    }
    if (phase === "party") {
      shieldPlayer(1);
      cheer = 1;
      boss.time += TICK_SECONDS;
      step(state, { [player.id]: calmInput });
      return phaseTime >= PARTY_SECONDS ? "win" : null;
    }

    actTime += TICK_SECONDS;
    const before = new Map(state.blasts.map((blast) => [`${blast.x},${blast.y}`, blast.ttl]));
    step(state, { [player.id]: input });
    const fresh = state.blasts.filter((blast) => !(before.get(`${blast.x},${blast.y}`) > blast.ttl));
    if (fresh.length) onExplosion();
    if (act === 1) {
      schedulePulse();
      for (const stall of stalls) { updateStall(stall, fresh); if (phase !== "playing") return null; }
    } else updateBoss(fresh);
    updateHazards();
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
    act, phase, phaseTime, cheer: cheer > 0,
    fixed: stalls.filter((stall) => stall.state === "fixed").length,
    stalls: stalls.map((stall) => ({
      ...stall,
      warnRatio: stall.state === "warn" ? stall.time / CABLE_WARN_SECONDS : 0,
      pulseAt: stall.state === "pulse" ? stall.time * PULSE_SPEED : -1,
      hotRatio: stall.state === "hot" ? 1 - stall.time / HOT_SECONDS : 0,
    })),
    melons: melons.map((melon) => ({ ...melon, warn: Math.min(1, melon.age / MELON_WARN_SECONDS), rolling: melon.age >= MELON_WARN_SECONDS })),
    drops: drops.map((drop) => ({ ...drop, warn: Math.min(1, drop.age / drop.warnFor) })),
    beams: beams.map((beam) => ({ ...beam, warn: Math.min(1, beam.age / BEAM_WARN_SECONDS), strike: beam.hit ? (beam.age - BEAM_WARN_SECONDS) / BEAM_STRIKE_SECONDS : 0 })),
    toys: toys.map((toy) => ({ ...toy, birth: Math.min(1, toy.age / TOY_BIRTH_SECONDS) })),
    shocks, fx,
    // Na dança dos fios: 0 = extensões no chão, 1 = todas recolhidas para o meio.
    gather: phase === "tangle" ? Math.min(1, phaseTime / TANGLE_BURST_AT) : act === 2 ? 1 : 0,
    boss: { ...boss, radius: level().radius, maxHp: TANGLE_HP, visible: boss.active, form: phase === "tangle" ? Math.max(0, Math.min(1, (phaseTime - TANGLE_BURST_AT) / 1.6)) : 1, warnRatio: boss.state === "aim" ? boss.time / level().aim : 0 },
    player: { x: player.x, y: player.y, alive: player.alive },
  });

  /** Placar arcade na faixa de cima, dica, banners e pontos flutuantes. */
  const drawOverlay = (context, width, height) => {
    context.save();
    context.textBaseline = "middle";
    context.font = "700 10px Silkscreen, monospace";
    context.fillStyle = "rgba(32,12,40,.9)";
    context.fillRect(6, 6, width - 12, 24);
    context.fillStyle = "#ffb35a";
    context.fillRect(6, 29, width - 12, 1);
    context.textAlign = "left";
    context.fillStyle = "#ff7a9a";
    context.fillText("1P", 14, 18);
    context.fillStyle = "#fff2e2";
    context.fillText(String(score).padStart(6, "0"), 36, 18);
    if (maxLives <= 4) for (let i = 0; i < maxLives; i += 1) drawHeart(context, 112 + i * 16, 12, i < lives);
    else {
      drawHeart(context, 112, 12, lives > 0);
      context.fillStyle = "#ffd0da";
      context.fillText(`×${lives}`, 130, 18);
    }
    context.textAlign = "right";
    if (act === 1) {
      const done = stalls.filter((stall) => stall.state === "fixed").length;
      context.fillStyle = done === stalls.length ? "#7dffb0" : "#ffe08a";
      context.fillText(t("campaign.fairHudStalls", { count: done, total: stalls.length }), width - 14, 18);
    } else {
      const barWidth = 92, left = width - 14 - barWidth;
      context.fillStyle = "#ffcf8a";
      context.fillText(t("campaign.fairBossName"), left - 8, 18);
      context.fillStyle = "#0d0512";
      context.fillRect(left - 2, 11, barWidth + 4, 14);
      for (let i = 0; i < TANGLE_HP; i += 1) {
        context.fillStyle = i < boss.hp ? (boss.hp === 1 ? "#ff6b8b" : "#ffb03a") : "#40284c";
        context.fillRect(left + i * (barWidth / TANGLE_HP), 13, barWidth / TANGLE_HP - 2, 10);
      }
    }

    if (phase === "playing" && actTime < HINT_SECONDS && banner.time > 1) {
      context.globalAlpha = Math.min(1, (HINT_SECONDS - actTime) * 2);
      context.fillStyle = "rgba(32,12,40,.9)";
      context.fillRect(6, height - 28, width - 12, 20);
      context.textAlign = "center";
      context.font = "700 8px Silkscreen, monospace";
      context.fillStyle = "#fff6d0";
      context.fillText(t(act === 1 ? (actTime < HINT_SECONDS / 2 ? "campaign.fairHint1" : "campaign.fairHint2") : "campaign.fairHint3"), width / 2, height - 18);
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
      context.fillStyle = "#0d0512";
      for (const [dx, dy] of [[1, 1], [-1, 0], [1, 0], [0, -1]]) context.fillText(popup.text, x + dx, y + dy);
      context.fillStyle = popup.color;
      context.fillText(popup.text, x, y);
    }
    context.globalAlpha = 1;
    drawBanner(context, width, height);
    context.restore();
  };

  const BANNER_SECONDS = {
    "campaign.bannerReady": READY_SECONDS,
    "campaign.fairBannerTangle": 2.4,
    "campaign.fairBannerAct2": 1.6,
    "campaign.fairBannerDone": PARTY_SECONDS,
    "campaign.bannerGameOver": RESPAWN_SECONDS + 1,
  };
  const drawBanner = (context, width, height) => {
    const duration = BANNER_SECONDS[banner.key] || 1.1;
    if (banner.time > duration) return;
    const enter = Math.min(1, banner.time / 0.18);
    const leave = Math.min(1, Math.max(0, (duration - banner.time) / 0.25));
    // Quando o Gambiarrão aparece e na festa, a faixa sobe para não cobrir o meio da feira.
    const high = ["campaign.fairBannerTangle", "campaign.fairBannerAct2", "campaign.fairBannerDone"].includes(banner.key);
    const midY = high ? 66 : height / 2 - 10;
    const bandHeight = banner.sub ? 62 : 44;
    context.globalAlpha = Math.min(enter, leave);
    context.fillStyle = "rgba(32,12,40,.88)";
    context.fillRect(0, midY - bandHeight / 2, width, bandHeight);
    context.fillStyle = "#ffb35a";
    context.fillRect(0, midY - bandHeight / 2, width, 2);
    context.fillRect(0, midY + bandHeight / 2 - 2, width, 2);
    context.textAlign = "center";
    if (banner.sub) {
      context.font = "700 9px Silkscreen, monospace";
      context.fillStyle = "#ffd9a0";
      context.fillText(t(banner.sub), width / 2, midY - 16);
    }
    context.font = "700 20px Silkscreen, monospace";
    const blink = Math.floor(banner.time * 6) % 2 === 0;
    const bad = ["campaign.bannerGameOver", "campaign.bannerOuch"].includes(banner.key);
    const scale = 0.6 + enter * 0.4;
    context.translate(width / 2, midY + (banner.sub ? 6 : 0));
    context.scale(scale, scale);
    context.fillStyle = "#0d0512";
    context.fillText(t(banner.key), 2, 2);
    context.fillStyle = bad ? (blink ? "#ff6b8b" : "#ffd0da") : (blink ? "#fff6a8" : "#ffb35a");
    context.fillText(t(banner.key), 0, 0);
  };

  return {
    tick, view, drawOverlay, stalls, boss, melons, drops, beams, toys, shocks,
    get act() { return act; },
    get lives() { return lives; },
    get score() { return score; },
    get phase() { return phase; },
  };
}
