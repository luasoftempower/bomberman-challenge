import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, TILE_SIZE } from "../shared/constants.js";
import {
  ALERT_SECONDS, AWAKEN_SECONDS, CHARGE_SECONDS, CLAMP_HP, DRAINER_HP, DRAINER_LEVELS, GENERATORS, PLANT_LAYOUT, PLANT_ROBOTS,
  RESTORED_SECONDS, SECTOR_WARN_SECONDS, SWEEP_WARN_SECONDS, createPlantStage, sectorOf, touchesGenerator,
} from "../client/plant-stage.js";
import { PLANT_ICON } from "../client/plant-art.js";
import { CITY_TECHNICIAN, isCityWalkable, isOnRoad } from "../client/city-map.js";
import { CITY_QUESTS, PLAYABLE_QUESTS, isQuestUnlocked, previousMainQuest } from "../client/city-guide-data.js";
import { completeCityQuest, getCampaignProgress, resetCampaignProgress } from "../client/campaign-progress.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
function setup({ lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const lost = [];
  const stage = createPlantStage(state, { random, lives, onLifeLost: (left) => lost.push(left) });
  return { state, stage, lost, player: state.players[0] };
}
const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};
const place = (thing, x, y) => { thing.x = (x + 0.5) * TILE_SIZE; thing.y = (y + 0.5) * TILE_SIZE; thing.moveTarget = null; thing.target = null; };
const blast = (state, x, y) => state.blasts.push({ x, y, ttl: BLAST_SECONDS, ownerIds: ["p1"] });
/** Duas explosões ao lado do gerador. */
const restore = ({ state, stage }, gen) => {
  for (let i = 0; i < CLAMP_HP; i += 1) { state.blasts = []; blast(state, gen.x, gen.y + (gen.y < 5 ? -1 : 1)); stage.tick(idle); state.blasts = []; run(stage, 0.7); }
};
const toBoss = (game) => {
  run(game.stage, 2.1);
  game.player.invincibleUntilTick = 1e9;
  for (const gen of game.stage.generators) restore(game, gen);
  assert.equal(game.stage.phase, "awaken");
  run(game.stage, AWAKEN_SECONDS);
  assert.equal(game.stage.act, 2);
  game.stage.robots.length = 0;
};
const reach = (open) => {
  const seen = new Set(["1,1"]), queue = [[1, 1]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || !open.includes(PLANT_LAYOUT[y + dy][x + dx])) continue;
      seen.add(key); queue.push([x + dx, y + dy]);
    }
  }
  return seen;
};

test("a sala é toda alcançável, e nenhum robô começa preso junto com o jogador", () => {
  const start = reach("."), all = reach(".o");
  PLANT_LAYOUT.forEach((row, y) => [...row].forEach((cell, x) => { if (".o".includes(cell)) assert.ok(all.has(`${x},${y}`), `${x},${y}`); }));
  assert.ok(start.has("1,2") && start.has("3,1"), "há espaço para fugir da própria bomba");
  for (const { x, y } of PLANT_ROBOTS) { assert.equal(PLANT_LAYOUT[y][x], ".", `${x},${y}`); assert.ok(!start.has(`${x},${y}`)); }
  for (const gen of GENERATORS) {
    assert.equal(PLANT_LAYOUT[gen.y].slice(gen.x, gen.x + 2), "GG");
    assert.equal(sectorOf(gen.x, gen.y), gen.id);
    assert.ok([...all].some((key) => { const [x, y] = key.split(",").map(Number); return touchesGenerator(gen, { x, y }); }));
  }
});

test("duas explosões ligam o gerador, e a luz atordoa os robôs do setor", () => {
  const { state, stage, player } = setup();
  run(stage, 2.1);
  player.invincibleUntilTick = 1e9;
  const gen = stage.generators[0], robot = stage.robots[0];
  place(robot, 3, 1);
  blast(state, 1, 2); // uma explosão só conta uma vez
  run(stage, 0.5);
  assert.equal(gen.hp, 1);
  assert.equal(gen.on, false);
  run(stage, 0.3);
  place(robot, 3, 1);
  state.blasts = [];
  blast(state, 1, 2);
  stage.tick(idle);
  assert.equal(gen.on, true);
  assert.equal(robot.state, "stun");
});

test("uma bomba de verdade ao lado do gerador também racha a garra", () => {
  const { state, stage, player } = setup();
  run(stage, 2.1);
  player.invincibleUntilTick = 1e9;
  place(player, 2, 1);
  stage.tick({ ...idle, drop: true });
  assert.equal(state.bombs.length, 1);
  run(stage, 2.2);
  assert.equal(stage.generators[0].hp, 1);
});

test("o Vigia avisa antes de avançar, e sair da frente salva o jogador", () => {
  const { stage, player } = setup();
  run(stage, 2.1);
  const robot = stage.robots[0];
  stage.robots.splice(1);
  const watch = () => { place(robot, 3, 1); robot.dir = { x: -1, y: 0 }; robot.state = "walk"; robot.time = 0; place(player, 1, 1); stage.tick(idle); assert.equal(robot.state, "alert"); };
  watch();
  run(stage, ALERT_SECONDS - 0.1);
  assert.ok(player.alive, "o alerta não machuca");
  place(player, 1, 3);
  run(stage, 1);
  assert.ok(player.alive);
  assert.equal(robot.state, "dizzy");
  watch();
  run(stage, 1.2);
  assert.equal(player.alive, false);
  assert.equal(stage.lives, 2);
});

test("caixas e bombas cobrem o farol do Vigia", () => {
  const { state, stage } = setup();
  const robot = stage.robots[0];
  place(robot, 3, 1);
  robot.dir = { x: 1, y: 0 };
  assert.equal(stage.sightOf(robot).length, 0, "a caixa em (4,1) tapa a luz");
  robot.dir = { x: -1, y: 0 };
  assert.equal(stage.sightOf(robot).length, 2);
  state.bombs.push({ id: 9, ownerId: "p1", x: 1, y: 1, fuse: 9, range: 1, passThroughIds: [] });
  assert.equal(stage.sightOf(robot).length, 1);
});

test("a Bobina carrega antes do choque em cruz", () => {
  const { stage, player } = setup();
  run(stage, 2.1);
  const coil = stage.robots.find((robot) => robot.type === "coil");
  stage.robots.splice(0, stage.robots.length, coil);
  place(coil, 1, 2); place(player, 1, 1);
  Object.assign(coil, { state: "charge", time: 0 });
  run(stage, CHARGE_SECONDS - 0.1);
  assert.ok(player.alive);
  run(stage, 0.3);
  assert.equal(player.alive, false);
});

test("com dois geradores chega o reforço, e com quatro o Mega Dreno cai e espalha as caixas", () => {
  const game = setup();
  run(game.stage, 2.1);
  game.player.invincibleUntilTick = 1e9;
  game.stage.robots.length = 0;
  restore(game, game.stage.generators[0]);
  assert.equal(game.stage.robots.length, 0);
  restore(game, game.stage.generators[1]);
  assert.equal(game.stage.robots.length, 2);
  restore(game, game.stage.generators[2]);
  restore(game, game.stage.generators[3]);
  assert.equal(game.stage.phase, "awaken");
  run(game.stage, AWAKEN_SECONDS);
  assert.ok(game.stage.boss.active);
  assert.ok(!game.state.grid.includes("o"));
  assert.ok(game.player.alive);
});

test("a cerca elétrica poupa quem está na passagem e pega quem está fora dela", () => {
  const game = setup();
  toBoss(game);
  const { stage, player } = game;
  const sweep = (y) => {
    player.alive = true; player.invincibleUntilTick = 0; place(player, 6, y);
    Object.assign(stage.boss, { state: "sweep", time: 0, struck: false, sweep: { dir: 1, gaps: [3, 7], column: null } });
    run(stage, SWEEP_WARN_SECONDS);
    assert.ok(player.alive, "o aviso não machuca");
    run(stage, 3);
  };
  sweep(3);
  assert.ok(player.alive);
  sweep(2);
  assert.equal(player.alive, false);
});

test("de qualquer casa dá tempo de chegar a uma passagem da cerca, com meio segundo para reagir", () => {
  const open = (x, y) => ".o".includes(PLANT_LAYOUT[y][x]);
  const walk = 1 / 2.8, reaction = 0.5;
  for (const dir of [1, -1]) for (const top of [1, 3]) for (const bottom of [7, 9]) for (let sy = 1; sy < 10; sy += 1) for (let sx = 1; sx < 12; sx += 1) {
    if (!open(sx, sy)) continue;
    // Quando a cerca (com a folga dela) encosta na coluna x.
    const arrives = (x) => SWEEP_WARN_SECONDS + ((dir > 0 ? x - 0.5 : 11.5 - x) - 0.42) / 3.6;
    const queue = [[sx, sy, reaction]], seen = new Set([`${sx},${sy}`]);
    let safe = false;
    while (queue.length && !safe) {
      const [x, y, time] = queue.shift();
      if (y === top || y === bottom) { safe = true; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
        if (seen.has(key) || !open(nx, ny) || time + walk > Math.min(arrives(x), arrives(nx))) continue;
        seen.add(key); queue.push([nx, ny, time + walk]);
      }
    }
    assert.ok(safe, `sem saída de ${sx},${sy} com a cerca indo para ${dir} e passagens ${top}/${bottom}`);
  }
});

test("o choque de setor nunca pega dois setores vizinhos nem o corredor central", () => {
  const game = setup({ random: Math.random, lives: 9 });
  toBoss(game);
  const { stage, player } = game;
  for (let round = 0; round < 20; round += 1) {
    player.alive = true; player.invincibleUntilTick = 0; place(player, 1, 1);
    Object.assign(stage.boss, { state: "rest", time: 9, attacks: 0, kind: 1, hp: 1 + (round % DRAINER_HP), sweep: null });
    stage.tick(idle);
    assert.equal(stage.boss.state, "sector");
    assert.equal(stage.boss.sectors[0], "nw");
    assert.ok(!stage.boss.sectors.includes("ne") && !stage.boss.sectors.includes("sw"));
  }
  run(stage, SECTOR_WARN_SECONDS - 0.2);
  assert.ok(player.alive);
  place(player, 6, 1);
  run(stage, 0.8);
  assert.ok(player.alive, "o corredor central é seguro");
});

test("quatro sobrecargas pelo gerador ligado derrubam o Mega Dreno", () => {
  const game = setup();
  toBoss(game);
  const { stage, state } = game;
  for (let hit = 1; hit <= DRAINER_HP; hit += 1) {
    state.blasts = [];
    Object.assign(stage.boss, { state: "rest", time: 9, attacks: 9, sweep: null, sectors: [] });
    stage.tick(idle);
    assert.equal(stage.boss.state, "plug");
    const plugged = stage.generators.find((gen) => gen.id === stage.boss.plug);
    const other = stage.generators.find((gen) => gen.id !== stage.boss.plug);
    blast(state, other.x, other.y + (other.y < 5 ? -1 : 1));
    run(stage, 0.5);
    assert.equal(stage.boss.state, "plug", "explodir outro gerador não adianta");
    blast(state, plugged.x, plugged.y + (plugged.y < 5 ? -1 : 1));
    run(stage, 1);
    assert.equal(stage.boss.hp, DRAINER_HP - hit);
  }
  assert.equal(stage.phase, "restored");
  assert.equal(run(stage, RESTORED_SECONDS + 0.2), "win");
});

test("dá tempo de chegar ao gerador, e sem vidas compradas a primeira queda encerra a missão", () => {
  // Pior caso: 8 casas + 1,95 s de pavio, na velocidade base (2,8 casas por segundo).
  for (const { plug } of DRAINER_LEVELS) assert.ok(plug > 8 / 2.8 + 1.95 + 1);
  const { stage, player, lost } = setup({ lives: 1 });
  run(stage, 2.1);
  player.alive = false;
  stage.tick(idle);
  assert.equal(run(stage, 2), "defeat");
  assert.deepEqual(lost, []);
});

test("partidas longas com ações ao acaso não quebram a fase", () => {
  let seed = 11;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let match = 0; match < 6; match += 1) {
    const game = setup({ random, lives: 99 });
    if (match % 2) toBoss(game);
    let input = idle;
    for (let i = 0; i < 40 * 60; i += 1) {
      if (i % 12 === 0) { const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]][Math.floor(random() * 5)]; input = { ...idle, dx, dy, drop: random() < 0.2 }; }
      if (game.stage.tick(input)) break;
      const view = game.stage.view();
      for (const robot of view.robots) assert.ok(Number.isFinite(robot.x) && game.state.grid[Math.floor(robot.y / TILE_SIZE) * 13 + Math.floor(robot.x / TILE_SIZE)] === ".");
    }
  }
});

test("as missões principais só abrem em ordem; as secundárias estão sempre abertas", () => {
  resetCampaignProgress();
  const mains = CITY_QUESTS.filter((quest) => quest.type === "main");
  assert.equal(previousMainQuest("main-1"), null);
  mains.forEach((quest, index) => {
    const progress = getCampaignProgress();
    mains.forEach((other, i) => assert.equal(isQuestUnlocked(other.id, progress), i <= index, `${other.id} com ${index} feitas`));
    if (mains[index + 1]) assert.equal(completeCityQuest(mains[index + 1].id), 0, "pular uma missão não paga");
    assert.equal(completeCityQuest(quest.id), quest.reward);
  });
  for (const quest of CITY_QUESTS.filter(({ type }) => type === "side")) assert.ok(isQuestUnlocked(quest.id, { questsDone: [] }));
  assert.equal(isQuestUnlocked("nada", { questsDone: [] }), false);
  resetCampaignProgress();
});

test("o mapa mostra o cadeado nas missões principais que ainda não abriram", async () => {
  // O mapa puxa módulos de som e imagem, que só existem no navegador.
  globalThis.Audio ??= class { play() { return Promise.resolve(); } pause() {} };
  globalThis.Image ??= class { decode() { return Promise.resolve(); } addEventListener() {} };
  const { cityGuideSpots } = await import("../client/city-guide.js");
  const locked = (questsDone) => cityGuideSpots({ ...getCampaignProgress(), questsDone }).filter((spot) => spot.locked).map((spot) => spot.id);
  assert.deepEqual(locked([]), ["main-2", "main-3", "main-4", "main-5", "main-6"]);
  assert.deepEqual(locked(["main-1"]), ["main-3", "main-4", "main-5", "main-6"]);
});

test("o técnico espera na calçada da usina, e a missão está jogável", () => {
  const { x, y } = CITY_TECHNICIAN.talk;
  assert.ok(isCityWalkable(x, y));
  assert.ok(!isOnRoad(x, y + 10));
  assert.ok(!isCityWalkable(CITY_TECHNICIAN.x, CITY_TECHNICIAN.y));
  assert.ok(PLAYABLE_QUESTS.includes("main-1"));
  assert.equal(new Set(PLANT_ICON.rows.map((row) => row.length)).size, 1);
});
