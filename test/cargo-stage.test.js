import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, FUSE_SECONDS, TILE_SIZE } from "../shared/constants.js";
import {
  ALARM_SECONDS, ARRIVAL_SECONDS, BELTS, BELT_BOMB_SECONDS, BELT_BOTTOM, BELT_TOP, BELT_UP_SECONDS, CARGO_LAYOUT, CARGO_SPAWN, CONTAINERS,
  CONTAINER_CONTENTS, CRANE_HP, CRANE_LEVELS, FORKLIFTS, GRAB_SECONDS, HIDE_SECONDS, INSPECT_SECONDS, INSPECT_WARN_SECONDS, LIGHT_RADIUS, PROOFS,
  SECURED_SECONDS, SPOT_SECONDS, WATCHER_ROUTES, createCargoStage, isBelt, touchesContainer,
} from "../client/cargo-stage.js";
import { CARGO_ICON } from "../client/cargo-art.js";
import { BOX_FACE, CARGO_QUEST, informantMode } from "../client/city-smuggler.js";
import { CITY_INFORMANT, isCityWalkable, isOnRoad } from "../client/city-map.js";
import { PLAYABLE_QUESTS, questById } from "../client/city-guide-data.js";
import { completeCityQuest, getCampaignProgress, resetCampaignProgress } from "../client/campaign-progress.js";
import { DAY_MS, skyAt } from "../client/day-clock.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
function setup({ lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const stage = createCargoStage(state, { random, lives });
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
const quiet = (game) => { run(game.stage, 2.1); game.stage.robots.length = 0; game.stage.watchers.length = 0; };
const open = (game, box) => {
  game.state.blasts = [];
  const spot = [[box.x, box.y - 1], [box.x, box.y + 1]].find(([x, y]) => CARGO_LAYOUT[y][x] === "." && CONTAINERS.filter((other) => touchesContainer(other, { x, y })).length === 1);
  blast(game.state, ...spot);
  game.stage.tick(idle);
  game.state.blasts = [];
};
const collectAll = (game) => {
  for (const box of game.stage.containers.filter((entry) => entry.content === "proof")) {
    place(game.player, 1, 9);
    open(game, box);
    run(game.stage, 0.6);
    const item = game.stage.items[0];
    place(game.player, item.x, item.y);
    game.stage.tick(idle);
  }
};
const toBoss = (game) => {
  quiet(game);
  game.player.invincibleUntilTick = 1e9;
  collectAll(game);
  assert.equal(game.stage.phase, "arrival");
  run(game.stage, ARRIVAL_SECONDS);
  assert.equal(game.stage.act, 2);
  game.stage.robots.length = 0;
};

test("o armazém é todo alcançável, com espaço para fugir da primeira bomba", () => {
  const reach = (tiles) => {
    const seen = new Set([`${CARGO_SPAWN.x},${CARGO_SPAWN.y}`]), queue = [[CARGO_SPAWN.x, CARGO_SPAWN.y]];
    while (queue.length) {
      const [x, y] = queue.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${x + dx},${y + dy}`;
        if (seen.has(key) || !tiles.includes(CARGO_LAYOUT[y + dy][x + dx])) continue;
        seen.add(key); queue.push([x + dx, y + dy]);
      }
    }
    return seen;
  };
  const all = reach(".o");
  CARGO_LAYOUT.forEach((row, y) => [...row].forEach((cell, x) => {
    if (".o".includes(cell)) assert.ok(all.has(`${x},${y}`), `${x},${y}`);
    if (isBelt(x, y)) assert.equal(cell, ".", `esteira livre em ${x},${y}`);
  }));
  for (const box of CONTAINERS) assert.equal(CARGO_LAYOUT[box.y].slice(box.x, box.x + 2), "CC");
  for (const { x, y } of FORKLIFTS) { assert.equal(CARGO_LAYOUT[y][x], "."); assert.ok(Math.abs(x - CARGO_SPAWN.x) + Math.abs(y - CARGO_SPAWN.y) >= 6); }
  for (const [[x, y]] of WATCHER_ROUTES) assert.ok(Math.hypot(x - CARGO_SPAWN.x, y - CARGO_SPAWN.y) * TILE_SIZE > LIGHT_RADIUS * 2);
  assert.equal(CONTAINER_CONTENTS.length, CONTAINERS.length);
  assert.equal(CONTAINER_CONTENTS.filter((content) => content === "proof").length, PROOFS.length);
});

test("parado, a caixa cobre o jogador a tempo de enganar o holofote; andando na luz, o alarme toca", () => {
  assert.ok(HIDE_SECONDS + 0.2 < SPOT_SECONDS);
  const { stage, player } = setup();
  run(stage, 2.1);
  stage.robots.length = 0;
  stage.watchers.splice(1);
  const lamp = stage.watchers[0];
  const shine = () => { lamp.x = player.x; lamp.y = player.y; };
  place(player, 5, 5);
  for (let i = 0; i < 80; i += 1) { shine(); stage.tick(idle); }
  assert.equal(stage.hidden, true);
  assert.equal(stage.alarm, 0);
  for (let i = 0; i < SPOT_SECONDS * 40 + 2; i += 1) { place(player, 5, 5); shine(); stage.tick({ ...idle, dx: 1 }); }
  assert.equal(stage.hidden, false);
  assert.ok(stage.alarm > 0);
  assert.equal(stage.robots.length, 1, "o alarme chama uma empilhadeira");
  place(player, 1, 9);
  lamp.x = 400; lamp.y = 80;
  stage.robots.length = 0;
  run(stage, ALARM_SECONDS / 2);
  assert.equal(stage.alarm, 0, "na caixa, eles desistem antes do tempo");
});

test("a empilhadeira perde a carga na primeira explosão e quebra na segunda, e empurra bombas", () => {
  const { state, stage, player } = setup();
  run(stage, 2.1);
  player.invincibleUntilTick = 1e9;
  stage.watchers.length = 0;
  const lift = stage.robots[0];
  stage.robots.splice(1);
  place(lift, 4, 5); lift.dir = { x: 1, y: 0 };
  state.bombs.push({ id: 9, ownerId: "p1", x: 5, y: 5, fuse: 9, range: 1, passThroughIds: [] });
  stage.tick(idle);
  assert.equal(state.bombs[0].x, 6);
  state.bombs = [];
  blast(state, ...at(lift));
  stage.tick(idle);
  assert.equal(lift.cargo, false);
  assert.ok(lift.alive);
  run(stage, 0.7);
  blast(state, ...at(lift));
  stage.tick(idle);
  assert.equal(lift.alive, false);
});

test("a caixa esconde das empilhadeiras; com o alarme tocando, quem está perto não cai nessa", () => {
  const { stage, player } = setup();
  run(stage, 2.1);
  stage.watchers.length = 0;
  const lift = stage.robots[0];
  stage.robots.splice(1);
  place(player, 11, 9); place(lift, 1, 1);
  run(stage, 1);
  assert.ok(stage.hidden);
  place(lift, 11, 9);
  stage.tick(idle);
  assert.ok(player.alive);
  place(lift, 1, 1);
  stage.tick({ ...idle, dx: 1 });
  place(lift, 11, 9);
  stage.tick({ ...idle, dx: 1 });
  assert.equal(player.alive, false);
});

test("a esteira leva o jogador parado até a ponta, e a bomba chega lá antes de explodir", () => {
  const game = setup();
  quiet(game);
  const { state, stage, player } = game;
  place(player, 2, 7);
  run(stage, 5);
  assert.deepEqual(at(player), [2, BELT_TOP]);
  assert.ok(stage.hidden, "dá para ir dentro da caixa");
  place(player, 1, 9);
  state.bombs.push({ id: 5, ownerId: "p1", x: 2, y: BELT_BOTTOM, fuse: FUSE_SECONDS, range: 1, passThroughIds: [] });
  run(stage, (BELT_BOTTOM - BELT_TOP) * BELT_BOMB_SECONDS + 0.2);
  assert.equal(state.bombs[0].y, BELT_TOP);
  assert.ok(state.bombs[0].fuse > 0.2);
  assert.ok(BELT_UP_SECONDS > (BELT_BOTTOM - BELT_TOP) * BELT_BOMB_SECONDS + 0.5, "dá tempo mesmo com a esteira invertendo");
});

test("cada contêiner solta o que tem dentro numa casa livre, e a terceira prova chama o Capataz", () => {
  const game = setup();
  quiet(game);
  const { stage, player } = game;
  player.invincibleUntilTick = 1e9;
  open(game, stage.containers.find((box) => box.content === "wasps"));
  assert.equal(stage.robots.filter((robot) => robot.type === "wasp").length, 2);
  stage.robots.length = 0;
  const first = stage.containers.find((box) => box.content === "proof");
  open(game, first);
  const [item] = stage.items;
  assert.ok(touchesContainer(first, item) && !isBelt(item.x, item.y));
  stage.items.length = 0;
  first.open = false;
  collectAll(game);
  assert.equal(stage.proofs, PROOFS.length);
  // Na linha da doca quando o guindaste chega: o jogador sai de lá sozinho.
  place(player, 5, 1);
  run(stage, ARRIVAL_SECONDS);
  assert.ok(stage.boss.active && player.alive && at(player)[1] >= 2);
  assert.ok(!game.state.grid.includes("o"));
});

test("na inspeção, só quem fica parado na caixa escapa", () => {
  const game = setup();
  toBoss(game);
  const { stage, player } = game;
  const inspect = (input) => {
    Object.assign(player, { alive: true, invincibleUntilTick: 0 });
    Object.assign(stage.boss, { state: "inspect", time: 0, struck: false, beam: null, beamDir: 1, attacks: 1 });
    for (let i = 0; i < (INSPECT_WARN_SECONDS + INSPECT_SECONDS) * 40 - 2 && player.alive; i += 1) { place(player, 5, 5); stage.tick(input); }
    return player.alive;
  };
  assert.equal(inspect(idle), true);
  assert.equal(inspect({ ...idle, dx: 1 }), false);
});

test("os tambores sempre deixam uma coluna vizinha livre", () => {
  const game = setup({ random: Math.random });
  toBoss(game);
  const { stage, player } = game;
  for (let round = 0; round < 60; round += 1) {
    const col = 1 + (round % 11);
    place(player, col, 5);
    stage.barrels.length = 0;
    Object.assign(stage.boss, { state: "barrels", time: 0, volley: 0, hp: 1 });
    stage.tick(idle);
    const cols = stage.barrels.map((barrel) => barrel.col);
    assert.ok(cols.includes(col));
    assert.ok([col - 1, col + 1].some((x) => x >= 1 && x <= 11 && !cols.includes(x)), cols.join());
  }
});

test("bombas na esteira ligada derrubam o Capataz em quatro golpes", () => {
  const game = setup();
  toBoss(game);
  const { state, stage, player } = game;
  for (let hit = 1; hit <= CRANE_HP; hit += 1) {
    state.bombs = [];
    place(player, 1, 9);
    Object.assign(stage.boss, { state: "rest", time: 9, attacks: 9 });
    stage.tick(idle);
    assert.equal(stage.boss.state, "load");
    const other = BELTS.find((belt) => belt.x !== stage.boss.belt).x;
    run(stage, 0.5);
    state.bombs.push({ id: 50 + hit, ownerId: "p1", x: other, y: 5, fuse: 9, range: 1, passThroughIds: [] });
    run(stage, 0.8);
    assert.equal(stage.boss.state, "load", "bomba na esteira parada não adianta");
    state.bombs = [{ id: 90 + hit, ownerId: "p1", x: stage.boss.belt, y: 7, fuse: FUSE_SECONDS, range: 1, passThroughIds: [] }];
    // Espera a esteira subir de novo, se ela estiver no sentido contrário.
    for (let i = 0; i < 160 && stage.boss.state === "load"; i += 1) {
      if (stage.belts.find((belt) => belt.x === stage.boss.belt).dir > 0 && state.bombs[0]) state.bombs[0].fuse = FUSE_SECONDS;
      stage.tick(idle);
    }
    assert.equal(stage.boss.state, "grab");
    run(stage, GRAB_SECONDS + 0.1);
    assert.equal(stage.boss.hp, CRANE_HP - hit);
  }
  assert.equal(stage.phase, "secured");
  assert.equal(run(stage, SECURED_SECONDS + 0.2), "win");
  for (const { load } of CRANE_LEVELS) assert.ok(load > 8);
});

test("sem vidas compradas a primeira queda encerra a missão; com elas, as provas ficam", () => {
  const one = setup({ lives: 1 });
  quiet(one);
  one.player.alive = false;
  one.stage.tick(idle);
  assert.equal(run(one.stage, 2), "defeat");
  const more = setup({ lives: 2 });
  quiet(more);
  const box = more.stage.containers.find((entry) => entry.content === "proof");
  open(more, box);
  run(more.stage, 0.6);
  place(more.player, more.stage.items[0].x, more.stage.items[0].y);
  more.stage.tick(idle);
  more.player.alive = false;
  more.stage.tick(idle);
  run(more.stage, 1.8);
  assert.equal(more.stage.proofs, 1);
  assert.deepEqual(at(more.player), [CARGO_SPAWN.x, CARGO_SPAWN.y]);
});

test("partidas longas com ações ao acaso não quebram a fase", () => {
  let seed = 23;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let match = 0; match < 8; match += 1) {
    const game = setup({ random, lives: 99 });
    if (match % 2) toBoss(game);
    let input = idle;
    for (let i = 0; i < 40 * 60; i += 1) {
      if (i % 12 === 0) { const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]][Math.floor(random() * 5)]; input = { ...idle, dx, dy, drop: random() < 0.2 }; }
      if (game.stage.tick(input)) break;
      const [px, py] = at(game.player);
      assert.equal(game.state.grid[py * 13 + px], ".");
      for (const robot of game.stage.view().robots) {
        const [x, y] = at(robot);
        assert.ok(Number.isFinite(robot.x) && (robot.type === "wasp" ? ".o" : ".").includes(game.state.grid[y * 13 + x]), `${robot.type} ${x},${y}`);
      }
      assert.equal(new Set(game.state.bombs.map((bomb) => `${bomb.x},${bomb.y}`)).size, game.state.bombs.length);
    }
  }
});

test("o Corvo só aparece à noite e depois da usina; de dia é só uma caixa", () => {
  resetCampaignProgress();
  const day = skyAt(1000), night = skyAt(DAY_MS + 1000);
  assert.equal(informantMode(getCampaignProgress(), night), "locked");
  completeCityQuest("main-1");
  assert.equal(informantMode(getCampaignProgress(), day), "day");
  assert.equal(informantMode(getCampaignProgress(), night), "night");
  assert.equal(completeCityQuest(CARGO_QUEST), questById(CARGO_QUEST).reward);
  assert.equal(informantMode(getCampaignProgress(), night), "done");
  assert.equal(informantMode(getCampaignProgress(), day), "day");
  resetCampaignProgress();
  const { x, y } = CITY_INFORMANT.talk;
  assert.ok(isCityWalkable(x, y) && !isOnRoad(x, y));
  assert.ok(!isCityWalkable(CITY_INFORMANT.x, CITY_INFORMANT.y));
  assert.ok(PLAYABLE_QUESTS.includes(CARGO_QUEST));
  for (const { rows } of [CARGO_ICON, BOX_FACE]) assert.equal(new Set(rows.map((row) => row.length)).size, 1);
});
