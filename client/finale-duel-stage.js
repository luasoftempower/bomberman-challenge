// Batalha final, parte 1: o duelo de bombas contra Ozzo Krant na cobertura da Torre Krant.
// Krant joga com as mesmas regras do jogador: anda pela arena, larga bombas, foge das explosões e se machuca com elas
// (até com as próprias). De tempos em tempos ele usa um golpe de magnata: a chuva de bombas de ouro, os cofres que
// caem do teto e a investida de bengala. Depois do golpe fica sem fôlego por alguns segundos: é a melhor hora.
// Só lógica (sem DOM); o desenho fica em finale-duel-art.js.
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, FUSE_SECONDS, TICK_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { centerOf, clamp, createArenaFight, tileOf } from "./finale-arena.js";

// "#" = parede de vidro, "D" = coluna de mármore ou escultura, "o" = vaso (quebrável), "." = piso.
export const DUEL_LAYOUT = Object.freeze([
  "#############",
  "#############",
  "#...........#",
  "#.#.#...#.#.#",
  "#...o...o...#",
  "#.#.......#.#",
  "#..o.....o..#",
  "#.#.#...#.#.#",
  "#...o...o...#",
  "#...........#",
  "#############",
]);
export const DUEL_SPAWN = Object.freeze({ x: 6, y: 9 });
export const KRANT_SPAWN = Object.freeze({ x: 6, y: 3 });
export const KRANT_HP = 6;
export const DUEL_ATTACKS = Object.freeze(["rain", "safes", "dash"]);
const POOLS = [["rain", "safes"], ["dash", "rain", "safes"], ["dash", "safes", "rain", "dash"]];
const WALK = [5.2, 4.4, 3.4], SPEED = [88, 98, 108], TIRED = [3.6, 3.2, 2.9], BOMBS = [1, 2, 2], RANGE = [2, 2, 3];
export const THROW_WIND = 0.8;
export const THROW_FLIGHT = 0.8;
export const SAFE_WARN = 1.1;
export const SAFE_LAND = 0.5;
export const DASH_WARN = 0.85;
const DASH_SPEED = 360;
const HURT_SECONDS = 0.7;
const LEAP_SECONDS = 0.75;
export const BEATEN_SECONDS = 3;
const T = TILE_SIZE;
const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];

export const krantRage = (hp) => (hp > 4 ? 0 : hp > 2 ? 1 : 2);

export function createDuelStage(state, { random = Math.random, lives = 1, onExplosion, onDeath, onHit = () => {}, onThrow = () => {}, onSlam = () => {}, onWind = () => {}, onRage = () => {}, onBeaten = () => {} } = {}) {
  const boss = { x: centerOf(KRANT_SPAWN.x), y: centerOf(KRANT_SPAWN.y), hp: KRANT_HP, state: "walk", time: 0, guard: 1, target: null, dir: { x: 0, y: 1 }, walked: 0, from: null, to: null, bombWait: 1.2, turn: 0, warn: [] };
  const safes = [];
  let time = 0, beaten = false;

  const tileAt = (x, y) => (x < 0 || y < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT ? undefined : state.grid[y * BOARD_WIDTH + x]);
  const bombAt = (x, y) => state.bombs.find((bomb) => bomb.x === x && bomb.y === y);
  const free = (x, y) => tileAt(x, y) === EMPTY && !bombAt(x, y);
  const bossTile = () => ({ x: tileOf(boss.x), y: tileOf(boss.y) });
  const rage = () => krantRage(boss.hp);
  const go = (name) => { boss.state = name; boss.time = 0; };

  const dropBomb = (x, y, extra = {}) => state.bombs.push({
    id: state.nextBombId++, ownerId: "krant", x, y, fuse: FUSE_SECONDS, range: RANGE[rage()], remote: false, placedTick: state.tick, passThroughIds: [], ...extra,
  });

  /** Casas que alguma bomba (ou chama) ameaça. `extra` = uma bomba que ele está pensando em largar. */
  const dangerMap = (extra = null) => {
    const danger = new Set(state.blasts.map(({ x, y }) => `${x},${y}`));
    for (const bomb of extra ? [...state.bombs, extra] : state.bombs) {
      danger.add(`${bomb.x},${bomb.y}`);
      for (const { x, y } of DIRS) for (let i = 1; i <= bomb.range; i += 1) {
        const tile = tileAt(bomb.x + x * i, bomb.y + y * i);
        if (tile !== EMPTY && tile !== CRATE) break;
        danger.add(`${bomb.x + x * i},${bomb.y + y * i}`);
        if (tile === CRATE) break;
      }
    }
    for (const safe of safes) if (safe.time < SAFE_WARN + SAFE_LAND) danger.add(`${safe.x},${safe.y}`);
    return danger;
  };

  /** Busca em largura: o primeiro passo até a casa mais perto que agrada (`goal`), e a distância dela. */
  const route = (goal, blocked = null) => {
    const start = bossTile(), seen = new Map([[`${start.x},${start.y}`, null]]), queue = [{ ...start, far: 0, first: null }];
    while (queue.length) {
      const here = queue.shift();
      if (goal(here.x, here.y, here.far)) return here;
      for (const dir of DIRS) {
        const x = here.x + dir.x, y = here.y + dir.y, key = `${x},${y}`;
        if (seen.has(key) || !free(x, y) || blocked?.has(key)) continue;
        seen.set(key, true);
        queue.push({ x, y, far: here.far + 1, first: here.first || dir });
      }
    }
    return null;
  };

  const freeTiles = () => { const list = []; for (let y = 2; y < BOARD_HEIGHT - 1; y += 1) for (let x = 1; x < BOARD_WIDTH - 1; x += 1) if (free(x, y)) list.push({ x, y }); return list; };
  /** Salta para uma casa livre e segura que atenda a `wish` (ou para a mais longe do jogador). */
  const leap = (wish = null) => {
    const hero = fight.heroTile(), danger = dangerMap(), safe = freeTiles().filter(({ x, y }) => !danger.has(`${x},${y}`) && (x !== hero.x || y !== hero.y));
    const list = wish ? safe.filter(wish) : [];
    const far = [...safe].sort((a, b) => Math.hypot(b.x - hero.x, b.y - hero.y) - Math.hypot(a.x - hero.x, a.y - hero.y)).slice(0, 6);
    const options = list.length ? list : far;
    const to = options[Math.floor(random() * options.length)] || bossTile();
    boss.from = { x: boss.x, y: boss.y };
    boss.to = { x: centerOf(to.x), y: centerOf(to.y) };
    boss.target = null;
    go("leap");
    return list.length > 0;
  };

  // ---------------------------------------------------------------- andar e largar bombas

  const think = () => {
    const here = bossTile(), hero = fight.heroTile(), danger = dangerMap(), key = `${here.x},${here.y}`;
    if (danger.has(key)) { const way = route((x, y) => !danger.has(`${x},${y}`)); return way?.first || null; }
    const away = Math.abs(hero.x - here.x) + Math.abs(hero.y - here.y);
    const mine = state.bombs.filter((bomb) => bomb.ownerId === "krant").length;
    if (boss.bombWait <= 0 && mine < BOMBS[rage()] && away <= 4 && !bombAt(here.x, here.y)) {
      const next = dangerMap({ ...here, range: RANGE[rage()] });
      if (route((x, y) => !next.has(`${x},${y}`))) { dropBomb(here.x, here.y); boss.bombWait = 2.2 - rage() * 0.45; return route((x, y) => !next.has(`${x},${y}`))?.first || null; }
    }
    if (away <= 2 && random() < 0.6) { const way = route((x, y) => Math.abs(x - hero.x) + Math.abs(y - hero.y) >= 4, danger); if (way?.first) return way.first; }
    return route((x, y) => Math.abs(x - hero.x) + Math.abs(y - hero.y) <= 2, danger)?.first || null;
  };
  const walk = () => {
    boss.bombWait -= TICK_SECONDS;
    let left = SPEED[rage()] * TICK_SECONDS;
    for (let i = 0; i < 2 && left > 0; i += 1) {
      if (!boss.target) {
        const dir = think();
        if (!dir) return;
        const here = bossTile();
        boss.dir = dir;
        boss.target = { x: centerOf(here.x + dir.x), y: centerOf(here.y + dir.y) };
      }
      const dx = boss.target.x - boss.x, dy = boss.target.y - boss.y, far = Math.abs(dx) + Math.abs(dy), move = Math.min(left, far);
      boss.x += Math.sign(dx) * move; boss.y += Math.sign(dy) * (dx ? 0 : move);
      boss.walked += move; left -= move;
      if (move >= far - 0.001) { boss.x = boss.target.x; boss.y = boss.target.y; boss.target = null; } else break;
    }
  };

  // ---------------------------------------------------------------- golpes

  const lineTo = (dir) => { const list = [], here = bossTile(); for (let i = 1; i < BOARD_WIDTH; i += 1) { const x = here.x + dir.x * i, y = here.y + dir.y * i, tile = tileAt(x, y); if (tile !== EMPTY && tile !== CRATE) break; list.push({ x, y }); } return list; };
  const attack = (kind) => {
    boss.target = null;
    const hero = fight.heroTile();
    if (kind === "rain") { go("wind"); onWind(); return; }
    if (kind === "safes") {
      const count = 5 + rage() * 2, spots = [{ ...hero }], open = freeTiles().filter(({ x, y }) => Math.abs(x - hero.x) + Math.abs(y - hero.y) > 0 && Math.hypot(x - tileOf(boss.x), y - tileOf(boss.y)) > 1.2);
      while (spots.length < count && open.length) spots.push(...open.splice(Math.floor(random() * open.length), 1));
      spots.forEach(({ x, y }, i) => safes.push({ x, y, time: -0.35 - i * 0.24, landed: false, chase: i % 3 === 0 }));
      go("call"); onWind(); return;
    }
    // Investida: precisa de linha reta. Se não tem, salta para a linha do jogador antes.
    boss.dashing = true;
    const here = bossTile();
    if (here.x !== hero.x && here.y !== hero.y) { if (leap(({ x, y }) => (x === hero.x) !== (y === hero.y) && Math.abs(x - hero.x) + Math.abs(y - hero.y) >= 3)) return; }
    aimDash();
  };
  const aimDash = () => {
    const hero = fight.heroTile(), here = bossTile();
    const dir = [...DIRS].sort((a, b) => ((hero.x - here.x) * b.x + (hero.y - here.y) * b.y) - ((hero.x - here.x) * a.x + (hero.y - here.y) * a.y))[0];
    boss.dir = dir;
    boss.warn = lineTo(dir);
    boss.dashing = false;
    if (!boss.warn.length) { go("tired"); return; }
    go("aim");
    onWind();
  };
  const throwGold = () => {
    const hero = fight.heroTile(), count = 3 + rage(), here = bossTile();
    const near = freeTiles().filter(({ x, y }) => (x !== here.x || y !== here.y) && Math.abs(x - hero.x) + Math.abs(y - hero.y) <= 4).sort((a, b) => (Math.abs(a.x - hero.x) + Math.abs(a.y - hero.y)) - (Math.abs(b.x - hero.x) + Math.abs(b.y - hero.y)));
    const spots = near.splice(0, 1);
    while (spots.length < count && near.length) spots.push(...near.splice(Math.floor(random() * near.length), 1));
    spots.forEach(({ x, y }, i) => dropBomb(x, y, { fuse: THROW_FLIGHT + 1.15 + i * 0.22, throwFromX: here.x, throwFromY: here.y, airborneTtl: THROW_FLIGHT, throwDuration: THROW_FLIGHT }));
    onThrow();
  };
  const dash = () => {
    const move = DASH_SPEED * TICK_SECONDS;
    boss.x += boss.dir.x * move; boss.y += boss.dir.y * move; boss.walked += move;
    const here = bossTile();
    if (tileAt(here.x, here.y) === CRATE) breakCrate(here.x, here.y);
    const bomb = bombAt(here.x, here.y);
    // Bomba no caminho: ele tropeça nela e ela estoura na hora.
    if (bomb && !bomb.airborneTtl) { bomb.fuse = 0; boss.x = centerOf(here.x); boss.y = centerOf(here.y); boss.guard = 0; go("tired"); return; }
    if (Math.hypot(fight.player.x - boss.x, fight.player.y - boss.y) < 27 && !fight.heroSafe()) fight.player.alive = false;
    const next = tileAt(here.x + boss.dir.x, here.y + boss.dir.y), past = (boss.x - centerOf(here.x)) * boss.dir.x + (boss.y - centerOf(here.y)) * boss.dir.y;
    if (next !== EMPTY && next !== CRATE && past >= 0) { boss.x = centerOf(here.x); boss.y = centerOf(here.y); onSlam(); go("tired"); }
  };
  const breakCrate = (x, y) => { const at = y * BOARD_WIDTH + x; state.grid = `${state.grid.slice(0, at)}${EMPTY}${state.grid.slice(at + 1)}`; };

  const updateSafes = () => {
    for (const safe of safes) {
      const before = safe.time;
      safe.time += TICK_SECONDS;
      // Um em cada três cofres mira onde o jogador está agora.
      if (before < 0 && safe.time >= 0 && safe.chase) { const hero = fight.heroTile(); if (free(hero.x, hero.y)) Object.assign(safe, hero); }
      if (safe.time < SAFE_WARN || safe.landed) continue;
      safe.landed = true;
      onSlam();
      if (tileAt(safe.x, safe.y) === CRATE) breakCrate(safe.x, safe.y);
      const bomb = bombAt(safe.x, safe.y);
      if (bomb) bomb.fuse = 0;
      fight.strike(new Set([`${safe.x},${safe.y}`]));
    }
    for (let i = safes.length - 1; i >= 0; i -= 1) if (safes[i].time > SAFE_WARN + SAFE_LAND) safes.splice(i, 1);
  };

  const hurt = () => {
    const before = rage();
    boss.hp -= 1;
    boss.guard = 2.2;
    boss.warn = [];
    boss.dashing = false;
    boss.target = null;
    fight.addScore(1000);
    fight.popup(boss.x, boss.y - 42, "campaign.duelHit", null, "#ffe676");
    onHit(boss.hp);
    if (boss.hp <= 0) {
      beaten = true;
      state.bombs = [];
      safes.length = 0;
      fight.addScore(5000);
      fight.shield(BEATEN_SECONDS + 2);
      go("beaten");
      fight.showBanner("campaign.duelBannerBeaten", { sub: "campaign.duelBannerBeatenSub", last: 2.8 });
      onBeaten();
      return;
    }
    go("hurt");
    if (rage() > before) { fight.showBanner(rage() === 2 ? "campaign.duelBannerFury" : "campaign.duelBannerAngry", { last: 1.6, danger: true }); onRage(rage()); }
  };

  const update = () => {
    boss.time += TICK_SECONDS;
    boss.guard = Math.max(0, boss.guard - TICK_SECONDS);
    if (beaten) return boss.time >= BEATEN_SECONDS ? "win" : null;
    updateSafes();
    if (boss.state === "walk") {
      walk();
      if (boss.time > WALK[rage()] && !boss.target) { const pool = POOLS[rage()]; attack(pool[boss.turn % pool.length]); boss.turn += 1; }
    } else if (boss.state === "wind") { if (boss.time >= THROW_WIND) { throwGold(); go("tired"); } }
    else if (boss.state === "call") { if (boss.time >= 1.1) go("tired"); }
    else if (boss.state === "aim") { if (boss.time >= DASH_WARN) { boss.warn = []; go("dash"); onThrow(); } }
    else if (boss.state === "dash") dash();
    else if (boss.state === "tired") { if (boss.time >= TIRED[rage()]) go("walk"); }
    else if (boss.state === "hurt") { if (boss.time >= HURT_SECONDS) leap(); }
    else if (boss.state === "leap") {
      const p = clamp(boss.time / LEAP_SECONDS, 0, 1);
      boss.x = boss.from.x + (boss.to.x - boss.from.x) * p; boss.y = boss.from.y + (boss.to.y - boss.from.y) * p;
      if (p >= 1) { if (boss.dashing) aimDash(); else go("walk"); }
    }
    if (boss.guard <= 0 && !["leap", "hurt", "dash"].includes(boss.state)) { const { x, y } = bossTile(); if (state.blasts.some((blast) => blast.x === x && blast.y === y)) hurt(); }
    return null;
  };

  const fight = createArenaFight(state, {
    layout: DUEL_LAYOUT, spawn: DUEL_SPAWN, lives, nameKey: "campaign.krantName", readyKey: "campaign.duelBannerReady", readySub: "campaign.duelBannerReadySub", onExplosion, onDeath, update,
    animate: () => { time += TICK_SECONDS; },
    calm: () => { safes.length = 0; boss.warn = []; boss.dashing = false; boss.target = null; boss.guard = 1; if (boss.state === "leap") Object.assign(boss, boss.to); boss.x = centerOf(tileOf(boss.x)); boss.y = centerOf(tileOf(boss.y)); go("walk"); },
  });

  return {
    tick: fight.tick,
    view: () => ({ time, boss: { ...boss, rage: rage() }, safes, bombs: state.bombs.filter((bomb) => bomb.ownerId === "krant"), hp: boss.hp, beaten, phase: fight.phase }),
    drawOverlay: (context, width, height) => fight.drawOverlay(context, width, height, { hp: boss.hp, maxHp: KRANT_HP, marks: [2 / 6, 4 / 6], veil: 0.6 }),
    attack, hurt, fight, boss,
    get status() { return { hp: boss.hp, max: KRANT_HP, state: boss.state }; },
  };
}
