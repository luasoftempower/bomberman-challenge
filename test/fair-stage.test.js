import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, EMPTY, FUSE_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { CABLE_WARN_SECONDS, FAIR_BOX, FAIR_LAYOUT, PULSE_SPEED, STALLS, STALL_HP, TANGLE_HP, createFairGrid, createFairStage, inTangleZone, melonLanes, touchesStall } from "../client/fair-stage.js";
import { FAIR_ICON } from "../client/fair-art.js";
import { CITY_BLOCKERS, CITY_VENDOR, isCityWalkable } from "../client/city-map.js";
import { PLAYABLE_QUESTS } from "../client/city-guide-data.js";
import { dictionaries } from "../client/i18n/index.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
function setup({ lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const lost = [];
  const stage = createFairStage(state, { random, lives, onLifeLost: (left) => lost.push(left) });
  return { state, stage, lost, player: state.players[0] };
}
const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};
const place = (player, x, y) => { player.x = (x + 0.5) * TILE_SIZE; player.y = (y + 0.5) * TILE_SIZE; player.moveTarget = null; };
const blast = (state, x, y) => state.blasts.push({ x, y, ttl: BLAST_SECONDS, ownerIds: ["p1"] });
const bombAt = (state, { x, y }) => state.bombs.push({ id: 900, ownerId: "p1", x, y, fuse: 0.01, range: 1, passThroughIds: [] });
const stallAt = (stage, id) => stage.view().stalls.find((stall) => stall.id === id);
const actOne = (options) => { const game = setup(options); run(game.stage, 2.1); assert.equal(game.stage.view().phase, "playing"); return game; };
/** Explode ao lado de uma barraca, esperando o intervalo entre dois estouros. */
const hitStall = ({ state, stage }, stall) => {
  state.blasts = [];
  bombAt(state, stall.cable.at(-1));
  stage.tick(idle);
  state.blasts = [];
};
const toActTwo = (game) => {
  const { stage, player } = game;
  for (const stall of game.stage.stalls) {
    for (let i = 0; i < STALL_HP; i += 1) { player.invincibleUntilTick = 1e9; stall.cooldown = 0; stall.state = "hot"; stall.time = 0; hitStall(game, stall); }
    assert.equal(stall.state, "fixed", stall.id);
  }
  assert.equal(stage.view().phase, "tangle");
  run(stage, 4.8);
  assert.equal(stage.view().act, 2);
  player.invincibleUntilTick = 0;
};

test("a feira: fios ligados do quadro às barracas, tudo alcançável e canto inicial seguro", () => {
  assert.ok(FAIR_LAYOUT.every((row) => row.length === 13) && FAIR_LAYOUT.length === 11);
  const reach = (open) => {
    const seen = new Set(["1,1"]), queue = [[1, 1]];
    while (queue.length) {
      const [x, y] = queue.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${x + dx},${y + dy}`;
        if (seen.has(key) || !open.includes(FAIR_LAYOUT[y + dy][x + dx])) continue;
        seen.add(key); queue.push([x + dx, y + dy]);
      }
    }
    return seen;
  };
  const all = reach(".o");
  FAIR_LAYOUT.forEach((row, y) => [...row].forEach((cell, x) => { if (".o".includes(cell)) assert.ok(all.has(`${x},${y}`), `${x},${y}`); }));
  assert.ok(reach(".").size >= 4, "há espaço para fugir da própria bomba");
  for (const stall of STALLS) {
    let last = FAIR_BOX;
    for (const tile of stall.cable) {
      assert.equal(FAIR_LAYOUT[tile.y][tile.x], ".", `${stall.id} ${tile.x},${tile.y}`);
      assert.ok(Math.abs(tile.x - last.x) + Math.abs(tile.y - last.y) <= 2);
      last = tile;
    }
    assert.ok(touchesStall(stall, last), stall.id);
  }
  assert.ok(melonLanes(createFairGrid(), STALLS[0]).length, "a melancia tem por onde rolar");
});

test("a carga avisa antes, dá choque em quem está no fio e detona a bomba no caminho", () => {
  const { state, stage, player } = actOne();
  const [stall] = stage.stalls;
  stage.stalls.forEach((other) => { if (other !== stall) other.state = "fixed"; });
  const target = stall.cable[3];
  stall.state = "warn"; stall.time = 0;
  place(player, target.x, target.y);
  run(stage, CABLE_WARN_SECONDS - 0.1);
  assert.ok(player.alive, "o aviso não machuca");
  run(stage, 0.1 + 4 / PULSE_SPEED + 0.2);
  assert.equal(stage.view().phase, "dead");
  run(stage, 2);
  stall.state = "warn"; stall.time = 0;
  place(player, 6, 9);
  player.invincibleUntilTick = 1e9;
  state.bombs = [{ id: 90, ownerId: "p1", x: target.x, y: target.y, fuse: 9, range: 1, passThroughIds: [] }];
  run(stage, CABLE_WARN_SECONDS + 4 / PULSE_SPEED + 0.2);
  assert.equal(state.bombs.length, 0);
});

test("a barraca só abre depois do ataque, e dois estouros a acendem com um presente", () => {
  const game = actOne(), { state, stage, player } = game, [stall] = stage.stalls;
  player.invincibleUntilTick = 1e9;
  hitStall(game, stall);
  assert.equal(stall.hp, STALL_HP, "fechada, ela aguenta");
  for (let i = 0; i < STALL_HP; i += 1) { stall.cooldown = 0; stall.state = "hot"; stall.time = 0; hitStall(game, stall); }
  assert.equal(stall.state, "fixed");
  run(stage, 1);
  assert.ok(state.powerups.some((powerup) => powerup.type === stall.gift));
});

test("cada barraca ataca do seu jeito e logo depois fica aberta", () => {
  for (const { id } of STALLS) {
    const { stage, player } = actOne();
    const stall = stage.stalls.find((entry) => entry.id === id);
    stage.stalls.forEach((other) => { if (other !== stall) other.state = "fixed"; });
    player.invincibleUntilTick = 1e9;
    stall.state = "warn"; stall.time = 0;
    run(stage, CABLE_WARN_SECONDS + stall.cable.length / PULSE_SPEED + 0.1);
    assert.equal(stallAt(stage, id).state, "hot");
    const view = stage.view(), what = { fruit: view.melons, popcorn: view.drops, toys: view.toys, lanterns: view.beams }[id];
    assert.ok(what.length, id);
  }
});

test("acesas as quatro barracas, os fios viram o Gambiarrão, que só anda pelas ruas largas", () => {
  const game = setup({ random: Math.random });
  run(game.stage, 2.1);
  toActTwo(game);
  assert.ok(!game.state.grid.includes("o"));
  assert.equal(game.state.grid[FAIR_BOX.y * 13 + FAIR_BOX.x], EMPTY);
  for (let i = 0; i < 40 * 40; i += 1) {
    game.player.invincibleUntilTick = 1e9;
    game.stage.tick(idle);
    const { boss } = game.stage.view();
    assert.ok(inTangleZone({ x: Math.floor(boss.x / TILE_SIZE), y: Math.floor(boss.y / TILE_SIZE) }));
  }
});

test("explosão por fora não machuca o Gambiarrão; quatro bombas grudadas acabam com ele", () => {
  const game = actOne({ lives: 9 });
  toActTwo(game);
  const { stage, state, player } = game;
  const tile = () => { const { boss } = stage.view(); return { x: Math.floor(boss.x / TILE_SIZE), y: Math.floor(boss.y / TILE_SIZE) }; };
  blast(state, tile().x, tile().y);
  stage.tick(idle);
  assert.equal(stage.view().boss.hp, TANGLE_HP);
  let outcome = null;
  for (let hit = 1; hit <= TANGLE_HP; hit += 1) {
    player.invincibleUntilTick = 1e9;
    run(stage, 3);
    state.blasts = [];
    for (let i = 0; i < 400 && stage.view().boss.state === "hurt"; i += 1) stage.tick(idle);
    state.bombs = [{ id: 100 + hit, ownerId: "p1", ...tile(), fuse: FUSE_SECONDS, range: 2, passThroughIds: [] }];
    stage.tick(idle);
    assert.ok(stage.view().boss.stuck, "a bomba gruda");
    assert.equal(state.bombs.length, 0);
    for (let i = 0; i < 120 && !outcome && stage.view().boss.hp === TANGLE_HP - hit + 1; i += 1) outcome = stage.tick(idle);
    assert.equal(stage.view().boss.hp, TANGLE_HP - hit);
  }
  assert.equal(stage.view().phase, "party");
  assert.equal(outcome || run(stage, 7), "win");
});

test("sem vidas compradas, a primeira queda encerra a missão", () => {
  const { stage, player, lost } = actOne({ lives: 1 });
  player.alive = false;
  stage.tick(idle);
  assert.equal(run(stage, 2), "defeat");
  assert.deepEqual(lost, []);
});

test("dá para chegar ao Zé Caqui, e a missão tem todos os textos nas duas línguas", () => {
  assert.ok(isCityWalkable(CITY_VENDOR.talk.x, CITY_VENDOR.talk.y));
  assert.ok(CITY_BLOCKERS.some((box) => CITY_VENDOR.x > box.x && CITY_VENDOR.x < box.x + box.w && CITY_VENDOR.y > box.y && CITY_VENDOR.y < box.y + box.h));
  for (let x = CITY_VENDOR.talk.x; x < 65.6 * 32; x += 8) assert.ok(isCityWalkable(x, 1736), `corredor livre em ${x}`);
  assert.ok(PLAYABLE_QUESTS.includes("side-2"));
  assert.equal(new Set(FAIR_ICON.rows.map((row) => row.length)).size, 1);
  const [pt, en] = [dictionaries["pt-BR"] || dictionaries.pt, dictionaries.en];
  const params = (value) => (value.match(/\{\w+\}/g) || []).sort().join();
  const keys = Object.keys(pt).filter((key) => /^campaign\.(fair|vendor|stall)/.test(key));
  assert.ok(keys.length > 50);
  for (const key of keys) assert.equal(params(pt[key]), params(en[key] || ""), key);
  for (const { id } of STALLS) assert.ok(pt[`campaign.fairStall.${id}`]);
});
