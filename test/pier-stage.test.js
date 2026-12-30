import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, TILE_SIZE, VOID } from "../shared/constants.js";
import { createPierStage, NET_PIECES_TOTAL, PIER_EELS, PIER_LAYOUT, zapTiles } from "../client/pier-stage.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };

function setup({ random = () => 0.5, lives = 3 } = {}) {
  const state = createMatch(11, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const events = { zaps: 0, deaths: 0, hits: 0, pickups: 0, lifeLost: [] };
  const stage = createPierStage(state, {
    random,
    lives,
    onZap: () => { events.zaps += 1; },
    onDeath: () => { events.deaths += 1; },
    onHit: () => { events.hits += 1; },
    onPickup: () => { events.pickups += 1; },
    onLifeLost: (left) => events.lifeLost.push(left),
  });
  return { state, stage, events };
}

const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};

const blastAround = (state, tile) => {
  state.blasts.push({ x: tile.x + 1, y: tile.y, ttl: BLAST_SECONDS, ownerIds: ["p1"] });
};

test("pier layout fits the board, keeps the spawn open and has a ring of water around each eel's post", () => {
  assert.equal(PIER_LAYOUT.length, 11);
  assert.ok(PIER_LAYOUT.every((row) => row.length === 13));
  assert.equal(PIER_LAYOUT[1][1], ".");
  assert.equal(PIER_LAYOUT[1][2], ".");
  assert.equal(PIER_LAYOUT[2][1], ".");
  assert.equal(PIER_EELS.length, NET_PIECES_TOTAL);
  for (const eel of PIER_EELS) {
    assert.equal(PIER_LAYOUT[eel.pond.y][eel.pond.x], "#");
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      if (dx || dy) assert.equal(PIER_LAYOUT[eel.pond.y + dy][eel.pond.x + dx], "~");
    }
  }
});

test("water tiles are not walkable and the eel shock only reaches open planks", () => {
  const { state } = setup();
  assert.equal(state.grid[2 * 13 + 2], VOID);
  const tiles = zapTiles(state.grid, { x: 2, y: 2 });
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.equal(state.grid[tile.y * 13 + tile.x], ".");
});

test("an eel next to the player rises, shocks and costs a life", () => {
  const { state, stage, events } = setup();
  stage.eels.forEach((eel, index) => { if (index) eel.alive = false; });
  const player = state.players[0];
  // Jogador na tábua (1,2), ao lado do anel do primeiro poço.
  player.x = 1.5 * TILE_SIZE; player.y = 2.5 * TILE_SIZE;
  stage.eels[0].cooldown = 0;
  run(stage, 2 + 4);
  assert.ok(events.zaps >= 1, "eel should zap");
  assert.ok(events.deaths >= 1, "zap should hit the player standing still");
  assert.equal(stage.lives, 2);
  assert.deepEqual(events.lifeLost, [2]);
});

test("a submerged eel shrugs off blasts; a surfaced one is knocked out and drops its piece of net", () => {
  const { state, stage, events } = setup();
  run(stage, 2.1);
  const eel = stage.eels[0];
  eel.state = "swim";
  blastAround(state, eel.tile);
  stage.tick(idle);
  assert.ok(eel.alive, "underwater eels are safe");
  state.blasts.length = 0;
  eel.state = "rise";
  eel.stateTime = 0;
  blastAround(state, eel.tile);
  stage.tick(idle);
  assert.equal(eel.alive, false);
  assert.equal(events.hits, 1);
  const net = stage.nets[0];
  assert.ok(net.visible);
  assert.equal(state.grid[net.y * 13 + net.x], ".");
});

test("the queen eel takes two hits", () => {
  const { state, stage } = setup();
  run(stage, 2.1);
  const queen = stage.eels.find((eel) => eel.type === "queen");
  for (let i = 0; i < 2; i += 1) {
    queen.state = "zap";
    queen.hitFlash = 0;
    state.blasts.length = 0;
    blastAround(state, queen.tile);
    stage.tick(idle);
    if (i === 0) assert.ok(queen.alive && queen.hp === 1);
  }
  assert.equal(queen.alive, false);
});

test("a bomb at the edge of a pool lures the eel up to it", () => {
  const { state, stage } = setup();
  run(stage, 2.1);
  stage.eels.forEach((eel, index) => { if (index) eel.alive = false; });
  const eel = stage.eels[0];
  const player = state.players[0];
  player.x = 6.5 * TILE_SIZE; player.y = 5.5 * TILE_SIZE; // longe do poço
  eel.cooldown = 0;
  state.bombs.push({ id: "lure", x: 5, y: 3, owner: "p1", fuse: 99, range: 2 });
  let rose = false;
  for (let i = 0; i < 120 && !rose; i += 1) { stage.tick(idle); rose = eel.state === "rise"; }
  assert.ok(rose, "eel should surface next to the bomb");
  assert.ok(Math.abs(eel.tile.x - 5) <= 1 && Math.abs(eel.tile.y - 3) <= 1);
});

test("collecting every piece of the net wins the quest", () => {
  const { state, stage, events } = setup();
  run(stage, 2.1);
  for (const eel of stage.eels) {
    eel.state = "zap";
    eel.hitFlash = 0;
    eel.hp = 1;
  }
  for (const eel of stage.eels) blastAround(state, eel.tile);
  stage.tick(idle);
  assert.ok(stage.eels.every((eel) => !eel.alive));
  state.blasts.length = 0;
  run(stage, 1);
  const player = state.players[0];
  let outcome = null;
  for (const net of stage.nets) {
    player.x = (net.x + 0.5) * TILE_SIZE;
    player.y = (net.y + 0.5) * TILE_SIZE;
    outcome = stage.tick(idle) || outcome;
  }
  assert.equal(events.pickups, NET_PIECES_TOTAL);
  assert.equal(stage.phase, "freed");
  assert.equal(outcome || run(stage, 3), "win");
});

test("with no bought lives, the first fall ends the quest", () => {
  const { state, stage } = setup({ lives: 1 });
  run(stage, 2.1);
  state.players[0].alive = false;
  stage.tick(idle);
  assert.equal(run(stage, 2), "defeat");
});
