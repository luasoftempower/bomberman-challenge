// Batalha final, parte 3: o Titã Krant, o robô gigante, contra o jogador a pé na praia do Kraken.
// O robô fica no mar e bate na areia: os punhos descem e ficam presos (é aí que a bomba machuca), os olhos queimam
// colunas inteiras, os mísseis caem em alvos e as ondas de choque descem a praia com um só vão para passar.
// Sem vida, ele parece vencido... e religa com a couraça fechada: daí em diante nada o fere, e só resta aguentar até o
// canhão do peito carregar. O fim desta parte é sempre o mesmo, e quem resolve é o Kraken (na cena seguinte).
// Só lógica (sem DOM); o desenho fica em finale-titan-art.js.
import { BOARD_WIDTH, CRATE, EMPTY, TICK_SECONDS } from "../shared/constants.js";
import { centerOf, clamp, createArenaFight, tileOf } from "./finale-arena.js";
import { KRAKEN_LAYOUT, LAST_LAND_ROW, SHORE_ROW } from "./kraken-stage.js";

export const TITAN_LAYOUT = Object.freeze([...KRAKEN_LAYOUT]);
export const TITAN_SPAWN = Object.freeze({ x: 6, y: 9 });
export const TITAN_HP = 7;
export const TITAN_ATTACKS = Object.freeze(["fist", "eyes", "missiles", "quake", "twin"]);
const POOLS = [["fist", "eyes", "fist", "missiles"], ["fist", "quake", "twin", "eyes", "missiles"], ["twin", "eyes", "quake", "fist", "missiles"]];
const DOOM_POOL = ["eyes", "missiles", "quake", "twin"];
const GAP = [1.1, 0.8, 0.55], PACE = [1, 0.88, 0.76];
export const FIST_HOVER = 1.15;
export const FIST_LOCK = 0.4;
export const FIST_STUCK = 3.1;
const FIST_LIFT = 0.7;
export const EYES_WARN = 1.15;
export const EYES_FIRE = 0.55;
export const MISSILE_FALL = 1.15;
const QUAKE_WARN = 0.9, QUAKE_SPEED = 3.1;
export const BREAK_SECONDS = 4.4;
export const REBOOT_SECONDS = 2.6;
export const DOOM_SECONDS = 17;
export const CANNON_SECONDS = 5;
const COLUMNS = BOARD_WIDTH - 2;

export const titanRage = (hp) => (hp > 5 ? 0 : hp > 2 ? 1 : 2);

export function createTitanStage(state, { random = Math.random, lives = 1, onExplosion, onDeath, onHit = () => {}, onSlam = () => {}, onLaser = () => {}, onMissile = () => {}, onBreak = () => {}, onReboot = () => {}, onCannon = () => {}, onClang = () => {} } = {}) {
  let hp = TITAN_HP, act = "fight", actTime = 0, time = 0, wait = 0.8, turn = 0, hurtTime = 0, nextId = 1;
  const fists = [], missiles = [];
  let eyes = null, quake = null, lean = 0;

  const cell = (x, y) => state.grid[y * BOARD_WIDTH + x];
  const setCell = (x, y, value) => { const at = y * BOARD_WIDTH + x; state.grid = `${state.grid.slice(0, at)}${value}${state.grid.slice(at + 1)}`; };
  const isSand = (x, y) => TITAN_LAYOUT[y]?.[x] === ".";
  const rage = () => (act === "doom" ? 2 : titanRage(hp));
  const pace = () => PACE[rage()];
  const setAct = (name) => { act = name; actTime = 0; };

  // ---------------------------------------------------------------- punhos

  /** O punho cobre 3×2 casas; `x`, `y` é a casa do meio em cima. */
  const fistTiles = (fist) => { const list = []; for (let dy = 0; dy < 2; dy += 1) for (let dx = -1; dx < 2; dx += 1) if (isSand(fist.x + dx, fist.y + dy)) list.push({ x: fist.x + dx, y: fist.y + dy }); return list; };
  const addFist = (side, x, y, delay = 0) => fists.push({ id: nextId++, side, x: clamp(x, 2, BOARD_WIDTH - 3), y: clamp(y, SHORE_ROW, LAST_LAND_ROW - 1), state: "hover", time: -delay, tiles: [], hit: false, track: true });
  const liftFist = (fist, hit = false) => { for (const { x, y } of fist.tiles) if (cell(x, y) === CRATE) setCell(x, y, EMPTY); fist.tiles = []; fist.state = "lift"; fist.time = 0; fist.hit = hit; };
  const slam = (fist) => {
    fist.state = "stuck"; fist.time = 0;
    fist.tiles = fistTiles(fist);
    onSlam();
    const keys = new Set(fist.tiles.map(({ x, y }) => `${x},${y}`));
    fight.strike(keys);
    // Bomba debaixo do punho estoura na hora (e conta como acerto).
    const under = state.bombs.filter((bomb) => keys.has(`${bomb.x},${bomb.y}`));
    for (const bomb of under) bomb.fuse = 0;
    // Preso na areia, o punho vira obstáculo; quem escapou protegido debaixo dele não pode ficar travado.
    const hero = fight.heroTile();
    for (const { x, y } of fist.tiles) if ((x !== hero.x || y !== hero.y) && !under.some((bomb) => bomb.x === x && bomb.y === y)) setCell(x, y, CRATE);
  };
  const updateFists = () => {
    const flames = new Set(state.blasts.map(({ x, y }) => `${x},${y}`));
    for (let i = fists.length - 1; i >= 0; i -= 1) {
      const fist = fists[i];
      fist.time += TICK_SECONDS;
      if (fist.state === "hover") {
        const hover = FIST_HOVER * pace(), hero = fight.heroTile();
        // Segue o jogador e trava um instante antes de cair: dá tempo de sair.
        if (fist.track && fist.time >= 0 && fist.time < hover) { fist.x = clamp(hero.x, 2, BOARD_WIDTH - 3); fist.y = clamp(hero.y, SHORE_ROW, LAST_LAND_ROW - 1); }
        if (fist.time >= hover + FIST_LOCK) slam(fist);
      } else if (fist.state === "stuck") {
        const struck = fist.tiles.find(({ x, y }) => flames.has(`${x},${y}`));
        if (struck) {
          if (act === "fight") { liftFist(fist, true); hurt(struck); } else if (!fist.clang) { fist.clang = true; onClang(); fight.popup(centerOf(fist.x), centerOf(fist.y) - 30, "campaign.titanNoEffect", null, "#dbe2f4"); }
        }
        if (fist.state === "stuck" && fist.time >= (act === "doom" ? 1.6 : FIST_STUCK)) liftFist(fist);
      } else if (fist.time >= FIST_LIFT) fists.splice(i, 1);
    }
  };

  // ---------------------------------------------------------------- os outros golpes

  const attack = (kind) => {
    const hero = fight.heroTile();
    if (kind === "fist") addFist(hero.x < BOARD_WIDTH / 2 ? -1 : 1, hero.x, hero.y);
    else if (kind === "twin") { addFist(hero.x < BOARD_WIDTH / 2 ? -1 : 1, hero.x, hero.y); addFist(hero.x < BOARD_WIDTH / 2 ? 1 : -1, hero.x, hero.y, 1.1); }
    else if (kind === "eyes") {
      // Duas rajadas: primeiro as colunas do lado do jogador (pares ou ímpares), depois as outras.
      const odd = hero.x % 2, list = (rest) => Array.from({ length: COLUMNS }, (_, i) => i + 1).filter((x) => x % 2 === rest);
      eyes = { time: 0, volley: 0, volleys: [list(odd), list(1 - odd), ...(rage() === 2 ? [list(odd)] : [])] };
    } else if (kind === "missiles") {
      const count = 6 + rage() * 3;
      for (let i = 0; i < count; i += 1) missiles.push({ id: nextId++, x: 0, y: 0, time: -i * (0.3 - rage() * 0.05), aim: i % 2 === 0, set: false });
    } else if (kind === "quake") {
      const waves = 2 + rage();
      quake = { time: 0, waves: Array.from({ length: waves }, (_, i) => ({ start: QUAKE_WARN + i * 1.25, gap: 2 + Math.floor(random() * (COLUMNS - 2)) })) };
      // Vãos de ondas seguidas nunca ficam a mais de 4 casas: sempre dá para chegar.
      for (let i = 1; i < waves; i += 1) quake.waves[i].gap = clamp(quake.waves[i].gap, Math.max(2, quake.waves[i - 1].gap - 4), Math.min(COLUMNS - 1, quake.waves[i - 1].gap + 4));
    }
  };
  /** Fileira em que a onda está agora (−1 = ainda não saiu do mar). */
  const quakeRow = (wave) => (quake && quake.time >= wave.start ? SHORE_ROW + (quake.time - wave.start) * QUAKE_SPEED * (2 - pace()) : -1);
  const inGap = (wave, x) => Math.abs(x - wave.gap) <= 1;

  const updateOthers = () => {
    if (eyes) {
      const before = eyes.time, warn = EYES_WARN * pace(); eyes.time += TICK_SECONDS;
      if (before < warn && eyes.time >= warn) onLaser();
      if (eyes.time >= warn && eyes.time < warn + EYES_FIRE) fight.strike(new Set(eyes.volleys[eyes.volley].flatMap((x) => Array.from({ length: LAST_LAND_ROW - SHORE_ROW + 1 }, (_, i) => `${x},${SHORE_ROW + i}`))));
      if (eyes.time >= warn + EYES_FIRE + 0.15) { eyes.volley += 1; eyes.time = 0; if (eyes.volley >= eyes.volleys.length) eyes = null; }
    }
    if (quake) {
      quake.time += TICK_SECONDS;
      for (const wave of quake.waves) { const row = Math.floor(quakeRow(wave)); if (row >= SHORE_ROW && row <= LAST_LAND_ROW) { if (!wave.heard) { wave.heard = true; onSlam(); } fight.strike(new Set(Array.from({ length: COLUMNS }, (_, i) => i + 1).filter((x) => !inGap(wave, x)).map((x) => `${x},${row}`))); } }
      if (quakeRow(quake.waves.at(-1)) > LAST_LAND_ROW + 1.4) quake = null;
    }
    for (let i = missiles.length - 1; i >= 0; i -= 1) {
      const missile = missiles[i];
      missile.time += TICK_SECONDS;
      if (missile.time >= 0 && !missile.set) {
        const hero = fight.heroTile();
        missile.set = true;
        missile.x = missile.aim ? hero.x : 1 + Math.floor(random() * COLUMNS); missile.y = missile.aim ? hero.y : SHORE_ROW + Math.floor(random() * 5);
        if (!isSand(missile.x, missile.y)) Object.assign(missile, { x: clamp(hero.x + 1, 1, COLUMNS), y: SHORE_ROW + 1 });
      }
      if (missile.time >= MISSILE_FALL && !missile.landed) { missile.landed = true; onMissile(); fight.strike(new Set([`${missile.x},${missile.y}`])); }
      if (missile.time > MISSILE_FALL + 0.5) missiles.splice(i, 1);
    }
  };
  const busy = () => fists.length > 0 || missiles.length > 0 || Boolean(eyes) || Boolean(quake);
  const clearAll = () => { for (const fist of fists) if (fist.state !== "lift") liftFist(fist); missiles.length = 0; eyes = null; quake = null; };

  const hurt = ({ x, y }) => {
    const before = titanRage(hp);
    hp -= 1;
    hurtTime = 0.7;
    fight.addScore(1500);
    fight.popup(centerOf(x), centerOf(y) - 14, "campaign.titanHit", null, "#ffe676");
    onHit(hp);
    if (hp <= 0) {
      clearAll();
      state.bombs = [];
      fight.shield(BREAK_SECONDS + REBOOT_SECONDS + 1);
      setAct("break");
      fight.showBanner("campaign.titanBannerDown", { sub: "campaign.titanBannerDownSub", last: 2.6 });
      onBreak();
    } else if (titanRage(hp) > before) fight.showBanner(titanRage(hp) === 2 ? "campaign.titanBannerFury" : "campaign.titanBannerAngry", { last: 1.5, danger: true });
  };

  const update = () => {
    actTime += TICK_SECONDS;
    updateFists();
    updateOthers();
    if (act === "break") {
      if (actTime >= BREAK_SECONDS) { setAct("reboot"); fight.showBanner("campaign.titanBannerReboot", { sub: "campaign.titanBannerRebootSub", last: REBOOT_SECONDS, danger: true }); onReboot(); }
      return null;
    }
    if (act === "reboot") { if (actTime >= REBOOT_SECONDS) { setAct("doom"); wait = 0.3; } return null; }
    if (act === "doom" && actTime >= DOOM_SECONDS && !busy()) { setAct("cannon"); fight.showBanner("campaign.titanBannerCannon", { sub: "campaign.titanBannerCannonSub", last: 3.4, danger: true }); onCannon(); return null; }
    if (act === "cannon") return actTime >= CANNON_SECONDS ? "win" : null;
    if (act === "doom" && actTime >= DOOM_SECONDS) return null;
    if (busy()) return null;
    wait -= TICK_SECONDS;
    if (wait > 0) return null;
    const pool = act === "doom" ? DOOM_POOL : POOLS[rage()];
    attack(pool[turn % pool.length]);
    turn += 1;
    wait = act === "doom" ? 0.35 : GAP[rage()];
    return null;
  };

  const fight = createArenaFight(state, {
    layout: TITAN_LAYOUT, spawn: TITAN_SPAWN, lives, nameKey: "campaign.titanName", readyKey: "campaign.titanBannerReady", readySub: "campaign.titanBannerReadySub", onExplosion, onDeath, update,
    immortal: () => act !== "fight",
    calm: () => { clearAll(); wait = 1.6; },
    animate: () => {
      time += TICK_SECONDS;
      hurtTime = Math.max(0, hurtTime - TICK_SECONDS);
      const goal = clamp((fight.player.x - centerOf(6)) / 260, -1, 1);
      lean += (goal - lean) * 0.03;
    },
  });

  /** A barra: cai com os acertos, enche de novo na religada e fica travada até o fim. */
  const bar = () => (act === "fight" ? hp : act === "break" ? 0 : act === "reboot" ? TITAN_HP * clamp(actTime / (REBOOT_SECONDS * 0.7), 0, 1) : TITAN_HP);

  return {
    tick: fight.tick,
    view: () => ({ time, act, actTime, hp, rage: rage(), hurt: hurtTime, lean, fists, missiles, eyes: eyes ? { ...eyes, warn: EYES_WARN * pace(), columns: eyes.volleys[eyes.volley] } : null, quake: quake ? { time: quake.time, waves: quake.waves.map((wave) => ({ ...wave, row: quakeRow(wave) })) } : null, phase: fight.phase, hero: { x: fight.player.x, y: fight.player.y } }),
    drawOverlay: (context, width, height) => fight.drawOverlay(context, width, height, {
      hp: bar(), maxHp: TITAN_HP, marks: act === "fight" ? [2 / 7, 5 / 7] : [], frozen: act === "doom" || act === "cannon",
      ramp: act === "fight" || act === "break" ? undefined : ["#3a0a50", "#c44cc0", "#ffd4f4"],
    }),
    attack, fight,
    get status() { return { hp, max: TITAN_HP, act }; },
    get busy() { return busy(); },
  };
}
export { tileOf };
