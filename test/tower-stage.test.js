import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, FUSE_SECONDS, TILE_SIZE } from "../shared/constants.js";
import {
  ARRIVE_SECONDS, BOSS_HP, BOSS_LEVELS, ELEVATOR, GRENADE_SECONDS, HOSTAGES_TOTAL, LASER_GROUPS, LASER_OFF_SECONDS, LASER_ON_SECONDS, LASER_WARN_SECONDS,
  MEET_SECONDS, RIDE_SECONDS, SECURED_SECONDS, TOWER_FLOORS, createTowerStage, inLaser,
} from "../client/tower-stage.js";
import { PEOPLE_IDS, drawPerson } from "../client/plaza-art.js";
import { TOWER_ICON } from "../client/tower-art.js";
import { TOWER_QUEST, towerMode } from "../client/city-tower.js";
import { CITY_DOORMAN, CITY_BUILDINGS, buildingDoor, isCityWalkable, isOnRoad } from "../client/city-map.js";
import { PLAYABLE_QUESTS, questById } from "../client/city-guide-data.js";
import { completeCityQuest, getCampaignProgress, resetCampaignProgress } from "../client/campaign-progress.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
const indexOfFloor = (id) => TOWER_FLOORS.findIndex((floor) => floor.id === id);
function setup({ floor = "lobby", lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const stage = createTowerStage(state, { random, lives, startFloor: indexOfFloor(floor) });
  return { state, stage, player: state.players[0] };
}
const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};
const place = (thing, x, y) => { thing.x = (x + 0.5) * TILE_SIZE; thing.y = (y + 0.5) * TILE_SIZE; thing.moveTarget = null; thing.target = null; };
const at = ({ x, y }) => [Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE)];
const blast = (state, x, y) => state.blasts.push({ x, y, ttl: BLAST_SECONDS, ownerIds: ["p1"] });
const bomb = (state, id, x, y, fuse = FUSE_SECONDS) => state.bombs.push({ id, ownerId: "p1", x, y, fuse, range: 2, passThroughIds: [] });
const start = (game) => { run(game.stage, 2.1); assert.equal(game.stage.phase, "playing"); };
/** Tira todos os capangas do andar (e os reforços) de uma vez. */
const clearFloor = (game) => {
  for (let i = 0; i < 400 && !game.stage.cleared; i += 1) { game.stage.goons.length = 0; game.stage.tick(idle); }
  assert.ok(game.stage.cleared);
};
const toBoss = (options = {}) => {
  const game = setup({ floor: "office", ...options });
  run(game.stage, 2.1 + MEET_SECONDS);
  assert.ok(game.stage.boss.active);
  return game;
};

test("todo andar é alcançável a partir do elevador, com espaço para fugir da primeira bomba", () => {
  for (const { id, layout, spawn, goons, hostage } of TOWER_FLOORS) {
    const reach = (tiles) => {
      const seen = new Set([`${spawn.x},${spawn.y}`]), queue = [[spawn.x, spawn.y]];
      while (queue.length) {
        const [x, y] = queue.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const key = `${x + dx},${y + dy}`;
          if (seen.has(key) || !tiles.includes(layout[y + dy]?.[x + dx] || "#")) continue;
          seen.add(key); queue.push([x + dx, y + dy]);
        }
      }
      return seen;
    };
    const all = reach(".o"), open = reach(".");
    layout.forEach((row, y) => [...row].forEach((cell, x) => { if (".o".includes(cell)) assert.ok(all.has(`${x},${y}`), `${id} ${x},${y}`); }));
    // Alguma casa sem linha reta com a bomba, a até três passos.
    assert.ok([...open].some((key) => { const [x, y] = key.split(",").map(Number); return x !== spawn.x && y !== spawn.y && Math.abs(x - spawn.x) + Math.abs(y - spawn.y) <= 4; }), id);
    for (const [, x, y] of goons) { assert.equal(layout[y][x], ".", `${id} ${x},${y}`); assert.ok(Math.abs(x - spawn.x) + Math.abs(y - spawn.y) >= 5, `${id} ${x},${y}`); }
    if (hostage) assert.equal(layout[hostage.y][hostage.x], ".");
    assert.equal(layout[ELEVATOR.y][ELEVATOR.x], id === "lift" ? "x" : "E");
  }
  assert.equal(HOSTAGES_TOTAL, 4);
  assert.ok(!LASER_GROUPS.some((_, group) => inLaser(group, TOWER_FLOORS[indexOfFloor("servers")].spawn)), "ninguém chega em cima de um laser");
});

test("o elevador só abre com o andar limpo, e entrar nele leva ao próximo andar", () => {
  const game = setup();
  start(game);
  const { state, stage, player } = game;
  player.invincibleUntilTick = 1e9;
  const doorTile = () => state.grid[ELEVATOR.y * 13 + ELEVATOR.x];
  run(stage, 0.5, { ...idle, dy: -1 });
  assert.deepEqual(at(player), [6, 1], "porta fechada");
  stage.goons.length = 0;
  stage.tick(idle);
  assert.equal(stage.cleared, false);
  assert.equal(stage.remaining, 2, "o reforço sai do elevador");
  clearFloor(game);
  assert.equal(doorTile(), ".");
  place(player, 6, 1);
  run(stage, 0.6, { ...idle, dy: -1 });
  assert.equal(stage.phase, "ride");
  run(stage, RIDE_SECONDS + ARRIVE_SECONDS + 0.1);
  assert.equal(stage.floor, 1);
  assert.equal(stage.phase, "playing");
  assert.deepEqual(at(player), [6, 1]);
  assert.equal(doorTile(), "#");
});

test("o capanga avisa e corre em linha reta, mais devagar que o jogador", () => {
  const game = setup();
  start(game);
  const { stage, player } = game;
  const goon = stage.goons[0];
  stage.goons.splice(1);
  place(player, 11, 9); place(goon, 11, 5);
  stage.tick(idle);
  assert.equal(goon.state, "spot");
  assert.ok(player.alive);
  run(stage, 0.55);
  assert.equal(goon.state, "run");
  const from = goon.y;
  run(stage, 0.5);
  assert.ok(goon.y > from && (goon.y - from) / 0.5 < player.moveSpeed);
  run(stage, 1);
  assert.equal(player.alive, false);
});

test("a granada cai onde o jogador estava: parado ele leva o choque, andando não", () => {
  for (const moves of [false, true]) {
    const game = setup({ floor: "archive" });
    start(game);
    const { stage, player } = game;
    stage.goons.splice(0, stage.goons.length, stage.goons.find((goon) => goon.type === "bomber"));
    const [goon] = stage.goons;
    place(goon, 11, 1); goon.reload = 0;
    place(player, 6, 1);
    stage.tick(idle);
    assert.equal(goon.state, "aim");
    for (let i = 0; i < 40 && !stage.grenades.length; i += 1) stage.tick(idle);
    assert.deepEqual([stage.grenades[0].x, stage.grenades[0].y], [6, 1]);
    place(goon, 11, 9);
    run(stage, GRENADE_SECONDS + 0.1, moves ? { ...idle, dx: -1 } : idle);
    assert.equal(player.alive, moves);
  }
});

test("o escudo segura a explosão da frente; de lado, por trás ou zonzo, o Escudeiro cai", () => {
  const hit = (bx, by, dir) => {
    const game = setup({ floor: "canteen" });
    start(game);
    const { state, stage, player } = game;
    player.invincibleUntilTick = 1e9;
    place(player, 1, 1);
    const goon = stage.goons.find((entry) => entry.type === "shield");
    stage.goons.splice(0, stage.goons.length, goon);
    place(goon, 6, 3); goon.dir = dir;
    bomb(state, 5, bx, by, 0);
    stage.tick(idle);
    return { ...game, goon };
  };
  assert.equal(hit(8, 3, { x: -1, y: 0 }).goon.alive, false, "pelas costas");
  assert.equal(hit(6, 1, { x: 1, y: 0 }).goon.alive, false, "de lado");
  const front = hit(8, 3, { x: 1, y: 0 });
  assert.equal(front.goon.alive, true);
  assert.equal(front.goon.state, "stun");
  run(front.stage, 0.7);
  assert.ok(front.goon.alive, "a mesma explosão não conta duas vezes");
  front.state.blasts = [];
  blast(front.state, ...at(front.goon));
  front.stage.tick(idle);
  assert.equal(front.goon.alive, false);
});

test("soltar o funcionário dá um colete, que segura uma pancada", () => {
  const game = setup();
  start(game);
  const { state, stage, player } = game;
  stage.goons.splice(1);
  place(stage.goons[0], 11, 1);
  place(player, stage.hostage.x, stage.hostage.y);
  stage.tick(idle);
  assert.ok(stage.hostage.freed && stage.vest);
  assert.equal(stage.freed, 1);
  blast(state, ...at(player));
  stage.tick(idle);
  assert.ok(player.alive && !stage.vest);
  assert.equal(stage.lives, 3);
  run(stage, 2.4);
  place(stage.goons[0], 11, 1);
  blast(state, ...at(player));
  stage.tick(idle);
  assert.equal(player.alive, false);
  assert.equal(stage.lives, 2);
});

test("os lasers piscam antes de ligar, alternam e desligam com o andar limpo", () => {
  const game = setup({ floor: "servers" });
  start(game);
  const { stage, player } = game;
  stage.goons.splice(1);
  stage.hostage.freed = true;
  const keep = () => { place(stage.goons[0], 1, 9); stage.goons[0].state = "stun"; stage.goons[0].stun = 99; stage.goons[0].time = 0; };
  const groups = new Set();
  let warned = 0;
  player.invincibleUntilTick = 1e9;
  for (let i = 0; i < (LASER_OFF_SECONDS + LASER_WARN_SECONDS + LASER_ON_SECONDS) * 2 * 40; i += 1) {
    keep(); stage.tick(idle);
    const { laser } = stage.view();
    if (laser.on) { groups.add(laser.group); assert.ok(warned > LASER_WARN_SECONDS * 40 - 3); } else warned = laser.warn ? warned + 1 : 0;
  }
  assert.equal(groups.size, 2);
  player.invincibleUntilTick = 0;
  for (let i = 0; i < 400 && player.alive; i += 1) { keep(); place(player, 6, 3); stage.tick(idle); }
  assert.equal(player.alive, false);
  run(stage, 2);
  clearFloor(game);
  assert.equal(stage.view().laser, null);
});

test("na emboscada os capangas caem longe do jogador, em ondas, e o elevador volta a subir", () => {
  const game = setup({ floor: "lift", random: Math.random });
  start(game);
  const { stage, player } = game;
  player.invincibleUntilTick = 1e9;
  const { waves } = TOWER_FLOORS[indexOfFloor("lift")];
  for (const [index, wave] of waves.entries()) {
    // A primeira onda já caiu quando a luta começou.
    if (index) { stage.goons.length = 0; stage.tick(idle); }
    assert.deepEqual(stage.goons.map((goon) => goon.type), wave.types);
    for (const goon of stage.goons) { const [x, y] = at(goon), [px, py] = at(player); assert.ok(Math.abs(x - px) + Math.abs(y - py) >= 4); }
  }
  clearFloor(game);
  run(stage, 2);
  assert.equal(stage.phase, "ride");
  run(stage, RIDE_SECONDS + MEET_SECONDS + 0.2);
  assert.ok(stage.boss.active);
});

test("o Mão de Ferro bate na parede ou tropeça na bomba, e só tonto se machuca", () => {
  const game = toBoss();
  const { state, stage, player } = game;
  player.invincibleUntilTick = 1e9;
  const { boss } = stage;
  place(player, 11, 9); place(boss, 5, 5);
  blast(state, 5, 5);
  stage.tick(idle);
  assert.equal(boss.hp, BOSS_HP, "a manopla apara");
  state.blasts = [];
  run(stage, 0.7);
  for (let hit = 1; hit <= BOSS_HP; hit += 1) {
    stage.goons.length = 0;
    state.bombs = []; state.blasts = [];
    player.invincibleUntilTick = 1e9;
    place(player, 9, 5); place(boss, 3, 5);
    Object.assign(boss, { state: "stalk", time: 0, plan: "charge", backup: false, cool: 0 });
    stage.tick(idle);
    assert.equal(boss.state, "aim");
    const trip = hit === 2;
    if (trip) bomb(state, 70, 8, 5, 3);
    place(player, 9, 7);
    for (let i = 0; i < 160 && boss.state !== "dizzy"; i += 1) stage.tick(idle);
    assert.deepEqual(at(boss), trip ? [7, 5] : [11, 5]);
    if (!trip) { bomb(state, 80 + hit, 10, 5); }
    for (let i = 0; i < 160 && boss.state === "dizzy"; i += 1) stage.tick(idle);
    assert.equal(boss.hp, BOSS_HP - hit);
  }
  assert.equal(stage.phase, "secured");
  assert.equal(run(stage, SECURED_SECONDS + 0.2), "win");
  for (const { dizzy } of BOSS_LEVELS) assert.ok(dizzy > FUSE_SECONDS + 1.4, "dá tempo de chegar e pôr a bomba");
});

test("machucado, o chefe chama reforço pelo elevador", () => {
  const game = toBoss();
  const { stage, player } = game;
  player.invincibleUntilTick = 1e9;
  Object.assign(stage.boss, { hp: 3, state: "stalk", time: 0, backup: true });
  run(stage, 1.6);
  assert.equal(stage.goons.length, 2);
  run(stage, 4);
  assert.ok(stage.goons.every((goon) => goon.state !== "exit"));
  assert.equal(stage.view().door, 0, "a porta fecha depois deles");
});

test("a queda volta para a porta do mesmo andar; sem vidas, a missão acaba", () => {
  const game = setup({ floor: "canteen", lives: 2 });
  start(game);
  game.stage.goons.splice(1);
  place(game.player, 11, 9);
  game.player.alive = false;
  game.stage.tick(idle);
  run(game.stage, 1.8);
  assert.equal(game.stage.floor, indexOfFloor("canteen"));
  assert.deepEqual(at(game.player), [6, 1]);
  assert.equal(game.stage.remaining, 1, "quem já caiu não volta");
  game.player.alive = false;
  game.stage.tick(idle);
  assert.equal(run(game.stage, 2), "defeat");
});

test("partidas longas com ações ao acaso não quebram nenhum andar", () => {
  let seed = 31;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const { id } of TOWER_FLOORS) for (let match = 0; match < 3; match += 1) {
    const game = setup({ floor: id, random, lives: 999 });
    let input = idle;
    for (let i = 0; i < 40 * 60; i += 1) {
      if (i % 12 === 0) { const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]][Math.floor(random() * 5)]; input = { ...idle, dx, dy, drop: random() < 0.25 }; }
      if (game.stage.tick(input)) break;
      if (game.stage.phase === "secured") continue;
      const [px, py] = at(game.player);
      assert.equal(game.state.grid[py * 13 + px], ".", `${id} jogador ${px},${py}`);
      for (const thing of [...game.stage.goons, ...(game.stage.boss.active ? [game.stage.boss] : [])]) {
        const [x, y] = at(thing);
        assert.ok(Number.isFinite(thing.x) && game.state.grid[y * 13 + x] === ".", `${id} ${thing.type || "chefe"} ${x},${y}`);
      }
      game.stage.view();
    }
  }
});

test("o porteiro só pede ajuda depois da missão 2 e fica num lugar alcançável, ao lado da porta", () => {
  resetCampaignProgress();
  assert.equal(towerMode(getCampaignProgress()), "locked");
  completeCityQuest("main-1"); completeCityQuest("main-2");
  assert.equal(towerMode(getCampaignProgress()), "siege");
  assert.equal(completeCityQuest(TOWER_QUEST), questById(TOWER_QUEST).reward);
  assert.equal(towerMode(getCampaignProgress()), "done");
  resetCampaignProgress();
  const { x, y } = CITY_DOORMAN.talk, door = buildingDoor(CITY_BUILDINGS.find((building) => building.id === "hq"));
  assert.ok(isCityWalkable(x, y) && !isOnRoad(x, y));
  assert.ok(!isCityWalkable(CITY_DOORMAN.x, CITY_DOORMAN.y));
  assert.ok(isCityWalkable(door.x, door.y + 8), "a porta continua livre");
  assert.ok(Math.hypot(x - door.x, y - door.y) < 3 * 32);
  assert.ok(PLAYABLE_QUESTS.includes(TOWER_QUEST));
  assert.equal(new Set(TOWER_ICON.rows.map((row) => row.length)).size, 1);
});

/** Contexto falso que guarda os pixels pintados, para comparar as poses. */
function recorder() {
  const spots = new Set();
  const context = new Proxy({ fillRect: (x, y, w, h) => { for (let i = 0; i < w; i += 1) for (let j = 0; j < h; j += 1) spots.add(`${Math.round(x) + i},${Math.round(y) + j}`); } }, { get: (target, key) => target[key] ?? (() => {}), set: () => true });
  return { context, spots };
}

test("braço erguido muda o desenho inteiro da pessoa, sem deixar o braço antigo no lugar", () => {
  for (const id of PEOPLE_IDS) {
    const pose = (raised) => { const { context, spots } = recorder(); drawPerson(context, id, 100, 100, 0, { raised }); return spots; };
    const rest = pose(""), both = pose("both"), right = pose("right");
    const top = (spots) => Math.min(...[...spots].map((spot) => Number(spot.split(",")[1])));
    assert.ok(rest.size > 300, `${id} aparece`);
    for (const raised of [both, right]) assert.ok([...rest].some((spot) => !raised.has(spot)), `${id} tira o braço de baixo`);
    assert.ok(top(both) <= top(rest) + 4, `${id} ergue os braços`);
  }
});
