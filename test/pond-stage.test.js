import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, FUSE_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { BREATH_SECONDS, CATFISH_HP, LANES, LEAPS, PONDS, POND_FISH, POND_LAYOUT, TUB_TILE, createPondStage, whiskerLines } from "../client/pond-stage.js";
import { PEOPLE_IDS, personFace, FISH_ICON } from "../client/plaza-art.js";
import { CITY_GUARD, CITY_JOGGER, CITY_VILLAGERS, isCityWalkable, joggerPoint } from "../client/city-map.js";
import { PLAYABLE_QUESTS } from "../client/city-guide-data.js";
import { dictionaries } from "../client/i18n/index.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
function setup({ lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const lost = [];
  const stage = createPondStage(state, { random, lives, onLifeLost: (left) => lost.push(left) });
  return { state, stage, lost, player: state.players[0] };
}
const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};
const place = (player, x, y) => { player.x = (x + 0.5) * TILE_SIZE; player.y = (y + 0.5) * TILE_SIZE; player.moveTarget = null; };
const blast = (state, x, y) => state.blasts.push({ x, y, ttl: BLAST_SECONDS, ownerIds: ["p1"] });
const quiet = (stage, except) => stage.fish.forEach((entry) => { if (entry !== except) { entry.state = "swim"; entry.wait = 9999; entry.time = 0; } });
const toActTwo = (game) => {
  run(game.stage, 2.1);
  game.stage.fish.slice(1).forEach((entry) => { entry.state = "saved"; });
  Object.assign(game.stage.fish[0], { state: "carried", breath: 5 });
  place(game.player, TUB_TILE.x, TUB_TILE.y);
  run(game.stage, 0.1);
  assert.equal(game.stage.phase, "rumble");
  run(game.stage, 4.1);
  assert.equal(game.stage.act, 2);
};
const reach = (open) => {
  const seen = new Set(["1,1"]), queue = [[1, 1]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || !open.includes(POND_LAYOUT[y + dy][x + dx])) continue;
      seen.add(key); queue.push([x + dx, y + dy]);
    }
  }
  return seen;
};

test("os saltos vão de água a água, por cima do caminho, e o canto inicial é seguro", () => {
  const start = reach(".");
  for (const { a, b, from, to, tiles } of LEAPS) {
    for (const [id, tile] of [[a, from], [b, to]]) {
      const pond = PONDS[id];
      assert.equal(POND_LAYOUT[tile.y][tile.x], "~");
      assert.ok(tile.x >= pond.x && tile.x < pond.x + pond.w && tile.y >= pond.y && tile.y < pond.y + pond.h);
    }
    for (const { x, y } of tiles) { assert.ok(".o".includes(POND_LAYOUT[y][x])); assert.ok(!start.has(`${x},${y}`)); }
  }
  assert.ok(start.has("3,1") && start.has("1,2"), "há espaço para fugir da própria bomba");
});

test("quebrando os vasos dá para chegar a todo o caminho, à tina e às correntes", () => {
  const seen = reach(".o");
  POND_LAYOUT.forEach((row, y) => [...row].forEach((cell, x) => { if (".o".includes(cell)) assert.ok(seen.has(`${x},${y}`), `${x},${y}`); }));
  assert.ok(seen.has(`${TUB_TILE.x},${TUB_TILE.y}`));
  for (const { tiles } of Object.values(LANES)) for (const { x, y } of tiles) assert.ok(seen.has(`${x},${y}`));
});

test("o peixe avisa antes de pular, e o respingo derruba quem ficou no caminho", () => {
  const { stage, player, lost } = setup();
  run(stage, 2.1);
  const fish = stage.fish[0];
  quiet(stage, fish);
  fish.time = 99;
  stage.tick(idle);
  assert.equal(fish.state, "warn");
  const { x, y } = fish.leap.tiles[0];
  place(player, x, y);
  run(stage, 1);
  assert.ok(player.alive, "o aviso não machuca");
  run(stage, 2.4);
  assert.equal(stage.lives, 2);
  assert.deepEqual(lost, [2]);
});

test("a explosão descarrega o peixe no ar; levá-lo à tina o salva", () => {
  const { state, stage, player } = setup();
  run(stage, 2.1);
  const fish = stage.fish[0];
  quiet(stage, fish);
  state.bombs.push({ id: 50, ownerId: "p1", x: 8, y: 3, fuse: 0.01, range: 1, passThroughIds: [] });
  stage.tick(idle);
  assert.equal(fish.state, "warn", "a bomba perto do tanque assusta o peixe");
  while (fish.state === "warn") stage.tick(idle);
  const tile = fish.leap.tiles[0];
  for (let i = 0; i < 80 && fish.state === "leap"; i += 1) { state.blasts = []; blast(state, tile.x, tile.y); stage.tick(idle); }
  assert.equal(fish.state, "flop");
  state.blasts = [];
  place(player, Math.floor(fish.x / TILE_SIZE), Math.floor(fish.y / TILE_SIZE));
  stage.tick(idle);
  assert.equal(fish.state, "carried");
  assert.ok(player.alive);
  place(player, TUB_TILE.x, TUB_TILE.y);
  run(stage, 0.1);
  assert.equal(fish.state, "saved");
});

test("o baiacu aguenta o primeiro choque, e sem fôlego o peixe volta para a água", () => {
  const { state, stage } = setup();
  run(stage, 2.1);
  const puffer = stage.fish.find((entry) => entry.type === "puffer");
  quiet(stage, puffer);
  const shoot = () => {
    puffer.state = "swim"; puffer.time = 99; puffer.wait = 0;
    stage.tick(idle);
    while (puffer.state === "warn") stage.tick(idle);
    const tile = puffer.leap.tiles[0];
    for (let i = 0; i < 160 && puffer.state === "leap"; i += 1) { state.blasts = []; blast(state, tile.x, tile.y); stage.tick(idle); }
    state.blasts = [];
  };
  shoot();
  assert.equal(puffer.hp, 1);
  assert.equal(puffer.state, "swim");
  shoot();
  assert.equal(puffer.state, "flop");
  run(stage, BREATH_SECONDS + 1);
  assert.equal(puffer.state, "swim");
});

test("salvos os cinco peixes, a onda leva os vasos e o Bagrão aparece", () => {
  const game = setup();
  toActTwo(game);
  assert.ok(!game.state.grid.includes("o"));
  assert.ok(game.stage.boss.active);
  assert.ok(game.player.alive);
});

test("a corrente arrasta a bomba para o bocão, e quatro delas soltam a bateria", () => {
  const game = setup({ lives: 9 });
  toActTwo(game);
  const { stage, state, player } = game;
  let outcome = null;
  for (let hit = 1; hit <= CATFISH_HP; hit += 1) {
    stage.drops.length = 0; stage.whisks.length = 0;
    place(player, 1, 1);
    Object.assign(stage.boss, { state: "inhale", side: "left", time: 0, swallowed: 0, pullBomb: 0 });
    state.bombs = [{ id: 100 + hit, ownerId: "p1", x: 1, y: 5, fuse: FUSE_SECONDS, range: 2, passThroughIds: [] }];
    outcome = run(stage, 1.6);
    assert.equal(stage.boss.hp, CATFISH_HP - hit);
    assert.equal(state.bombs.length, 0);
  }
  assert.equal(stage.phase, "freed");
  assert.equal(outcome || run(stage, 5), "win");
});

test("parado na corrente o jogador é puxado e mordido; andando para o lado ele escapa", () => {
  const game = setup();
  toActTwo(game);
  const { stage, player } = game;
  const inhale = () => { Object.assign(stage.boss, { state: "inhale", side: "left", time: 0, swallowed: 0 }); player.invincibleUntilTick = 0; place(player, 1, 5); };
  inhale();
  run(stage, 0.6, { ...idle, dy: -1 });
  assert.ok(player.alive);
  inhale();
  run(stage, 2.2);
  assert.equal(player.alive, false);
});

test("bigodes: a chicotada sempre deixa um vão ao lado e nunca pega durante o aviso", () => {
  const game = setup({ random: Math.random });
  toActTwo(game);
  const { stage, player, state } = game;
  assert.equal(whiskerLines(state.grid).length, 16);
  for (let round = 0; round < 30; round += 1) {
    stage.whisks.length = 0; stage.drops.length = 0;
    place(player, 2, 5);
    player.invincibleUntilTick = 0;
    Object.assign(stage.boss, { state: "lurk", time: 9, attacks: 0, kind: 1, hp: 1 + (round % 4) });
    stage.tick(idle);
    const danger = new Set(stage.whisks.flatMap((line) => line.tiles.map(({ x, y }) => `${x},${y}`)));
    assert.ok(danger.has("2,5"));
    assert.ok(!danger.has("2,4") && !danger.has("2,6"));
    run(stage, 0.9);
    assert.ok(player.alive);
  }
});

test("sem vidas compradas, a primeira queda encerra a missão", () => {
  const { stage, player, lost } = setup({ lives: 1 });
  run(stage, 2.1);
  player.alive = false;
  stage.tick(idle);
  assert.equal(run(stage, 2), "defeat");
  assert.deepEqual(lost, []);
});

test("os moradores estão bem desenhados, com falas nas duas línguas, e dá para chegar a todos", () => {
  for (const id of PEOPLE_IDS) assert.equal(new Set(personFace(id).rows.map((row) => row.length)).size, 1, id);
  assert.equal(new Set(FISH_ICON.rows.map((row) => row.length)).size, 1);
  for (const { id, talk } of CITY_VILLAGERS) {
    assert.ok(isCityWalkable(talk.x, talk.y), id);
    for (const dictionary of Object.values(dictionaries)) for (const part of ["Name", "Line1", "Line2", "Done1", "Done2"]) assert.ok(dictionary[`campaign.villager.${id}.${part}`], `${id} ${part}`);
  }
  assert.ok(isCityWalkable(CITY_GUARD.talk.x, CITY_GUARD.talk.y));
  for (let a = 0; a < 6.3; a += 0.05) { const point = joggerPoint(a); assert.ok(Math.hypot((point.x - 1056) / 134, (point.y - 1568) / 83) > 1, "o corredor não pisa na água"); }
  assert.ok(CITY_JOGGER.speed > 0);
  assert.ok(PLAYABLE_QUESTS.includes("side-1"));
  assert.equal(POND_FISH.length, 5);
});
