import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { TILE_SIZE, VOID } from "../shared/constants.js";
import { createKrakenStage, KRAKEN_LAYOUT, KRAKEN_MAX_HP, KRAKEN_SPAWN, krakenRage, SHORE_ROW } from "../client/kraken-stage.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };

function setup(random = () => 0.5) {
  const state = createMatch(11, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const events = { deaths: 0, hits: [], slams: 0, pickups: [], defeated: 0 };
  const stage = createKrakenStage(state, {
    random,
    onDeath: () => { events.deaths += 1; },
    onHit: (hp) => events.hits.push(hp),
    onSlam: () => { events.slams += 1; },
    onPickup: (kind) => events.pickups.push(kind),
    onDefeat: () => { events.defeated += 1; },
  });
  return { state, stage, events };
}

const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};

const placePlayer = (state, x, y) => {
  const player = state.players[0];
  player.x = (x + 0.5) * TILE_SIZE;
  player.y = (y + 0.5) * TILE_SIZE;
  player.moveTarget = null;
};

test("kraken arena is half sea on top and half beach below, and the player starts on the sand", () => {
  const { state } = setup();
  assert.equal(KRAKEN_LAYOUT.length, 11);
  assert.ok(KRAKEN_LAYOUT.every((row) => row.length === 13));
  for (let y = 0; y < SHORE_ROW; y += 1) assert.ok([...state.grid.slice(y * 13, y * 13 + 13)].every((cell) => cell === VOID));
  assert.equal(state.grid[SHORE_ROW * 13 + 6], ".");
  const player = state.players[0];
  assert.equal(Math.floor(player.x / TILE_SIZE), KRAKEN_SPAWN.x);
  assert.equal(Math.floor(player.y / TILE_SIZE), KRAKEN_SPAWN.y);
});

test("rage grows as the kraken loses health", () => {
  assert.equal(krakenRage(KRAKEN_MAX_HP), 0);
  assert.equal(krakenRage(4), 1);
  assert.equal(krakenRage(1), 2);
});

test("a slam warns first, then kills a player standing on its column", () => {
  const { state, stage, events } = setup();
  run(stage, 2.5); // "PRONTO?"
  stage.tentacles.length = 0;
  placePlayer(state, 6, 7);
  stage.startAttack("slam");
  const tentacle = stage.tentacles[0];
  assert.equal(tentacle.state, "warn");
  assert.ok(tentacle.tiles.some((tile) => tile.x === 6 && tile.y === 7));
  run(stage, 0.5);
  assert.equal(events.deaths, 0, "warning does not hurt");
  run(stage, 1);
  assert.equal(events.slams, 1);
  assert.equal(events.deaths, 1);
  assert.equal(stage.lives, 2);
});

test("a slam stops at the boulders on the beach", () => {
  const { state, stage } = setup();
  run(stage, 2.5);
  stage.tentacles.length = 0;
  placePlayer(state, 3, 9);
  stage.startAttack("slam");
  const rows = stage.tentacles[0].tiles.map((tile) => tile.y);
  assert.deepEqual(rows, [5, 6]);
});

test("blasting a resting tentacle hurts the kraken once; warnings and the head cannot be hurt", () => {
  const { state, stage, events } = setup();
  run(stage, 2.5);
  stage.tentacles.length = 0;
  placePlayer(state, 1, 9);
  stage.startAttack("slam");
  placePlayer(state, 5, 9); // sai da coluna do golpe
  const tentacle = stage.tentacles[0];
  // Explosão durante o aviso: nada acontece.
  state.blasts.push({ x: tentacle.tiles[0].x, y: tentacle.tiles[0].y, ttl: 0.4, ownerIds: ["p1"] });
  stage.tick(idle);
  assert.equal(stage.hp, KRAKEN_MAX_HP);
  state.blasts.length = 0;
  run(stage, 1.4);
  assert.equal(tentacle.state, "rest");
  state.blasts.push({ x: tentacle.tiles[1].x, y: tentacle.tiles[1].y, ttl: 0.4, ownerIds: ["p1"] });
  stage.tick(idle);
  stage.tick(idle);
  assert.equal(stage.hp, KRAKEN_MAX_HP - 1);
  assert.deepEqual(events.hits, [KRAKEN_MAX_HP - 1]);
  assert.equal(tentacle.state, "hurt");
});

test("a sweep crosses the player's row from the side", () => {
  const { state, stage, events } = setup();
  run(stage, 2.5);
  stage.tentacles.length = 0;
  placePlayer(state, 10, 8);
  stage.startAttack("sweep");
  const tentacle = stage.tentacles[0];
  assert.equal(tentacle.kind, "sweep");
  assert.ok(tentacle.tiles.every((tile) => tile.y === 8));
  assert.equal(tentacle.tiles.length, 11);
  run(stage, 3);
  assert.equal(events.deaths, 1);
});

test("ink and the wave hit the marked tiles", () => {
  const { state, stage, events } = setup();
  run(stage, 2.5);
  stage.tentacles.length = 0;
  placePlayer(state, 6, 6);
  stage.startAttack("wave");
  run(stage, 2.2);
  assert.equal(events.deaths, 1, "the wave floods the two shore rows");
  run(stage, 2); // respawn
  placePlayer(state, 6, 8);
  state.players[0].invincibleUntilTick = 0;
  stage.tentacles.length = 0;
  stage.startAttack("ink");
  assert.ok(stage.inks.some((ink) => ink.x === 6 && ink.y === 8));
  run(stage, 1.3);
  assert.equal(events.deaths, 2);
});

test("defeating the kraken retracts the tentacles and the two ship parts surface; grabbing both wins", () => {
  const { state, stage, events } = setup();
  run(stage, 2.5);
  for (let hit = 0; hit < KRAKEN_MAX_HP; hit += 1) {
    stage.tentacles.length = 0;
    placePlayer(state, 1, 9);
    state.players[0].invincibleUntilTick = Infinity;
    stage.startAttack("slam");
    placePlayer(state, 5, 9);
    const tentacle = stage.tentacles[0];
    run(stage, 1.4);
    assert.equal(tentacle.state, "rest");
    state.blasts.push({ x: tentacle.tiles[0].x, y: tentacle.tiles[0].y, ttl: 0.4, ownerIds: ["p1"] });
    stage.tick(idle);
    state.blasts.length = 0;
  }
  assert.equal(stage.hp, 0);
  assert.equal(stage.phase, "defeated");
  assert.equal(events.defeated, 1);
  assert.ok(stage.tentacles.every((tentacle) => tentacle.state === "retract" || tentacle.state === "hurt"));
  run(stage, 3.5);
  assert.equal(stage.tentacles.length, 0, "tentacles went back to the sea");
  assert.ok(stage.rewards.every((reward) => reward.visible));
  let outcome = null;
  for (const reward of stage.rewards) {
    placePlayer(state, reward.x, reward.y);
    outcome = run(stage, 0.1) || outcome;
  }
  assert.deepEqual(events.pickups.sort(), ["helm", "propeller"]);
  outcome = outcome || run(stage, 3);
  assert.equal(outcome, "win");
});

test("losing every life ends the fight in defeat", () => {
  const { state, stage } = setup();
  run(stage, 2.5);
  let outcome = null;
  for (let life = 0; life < 3 && !outcome; life += 1) {
    stage.tentacles.length = 0;
    placePlayer(state, 6, 7);
    state.players[0].invincibleUntilTick = 0;
    stage.startAttack("slam");
    outcome = run(stage, 4);
  }
  assert.equal(outcome, "defeat");
});
