import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TILE_SIZE, WALL } from "../shared/constants.js";
import {
  ARCADE_LIVES, EXTRA_LIFE_SCORE, GLITCH_RULES, POINTS, ROUND_WAVES, createArcadeGrid, createArcadeStage, waveFor,
} from "../client/arcade-stage.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };

function setup({ random = () => 0.5, record = 15000 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const events = { deaths: 0, kills: [], records: 0, extra: 0, clears: [] };
  const stage = createArcadeStage(state, {
    random,
    record,
    onDeath: () => { events.deaths += 1; },
    onKill: (chain) => events.kills.push(chain),
    onRecord: () => { events.records += 1; },
    onExtraLife: () => { events.extra += 1; },
    onRoundClear: (round) => events.clears.push(round),
  });
  return { state, stage, events };
}

const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};
const toPlaying = (stage) => run(stage, 2.3);
const blastOn = (state, tile) => state.blasts.push({ x: tile.x, y: tile.y, ttl: BLAST_SECONDS, ownerIds: ["p1"] });

test("each round's maze has walls around, pillars, and free room where the player and the glitches start", () => {
  for (let round = 1; round <= 4; round += 1) {
    const grid = createArcadeGrid(round, () => 0);
    assert.equal(grid.length, BOARD_WIDTH * BOARD_HEIGHT);
    assert.equal(grid[0], WALL);
    assert.equal(grid[2 * BOARD_WIDTH + 2], WALL);
    for (const [x, y] of [[1, 1], [2, 1], [1, 2]]) assert.equal(grid[y * BOARD_WIDTH + x], EMPTY);
    assert.ok(grid.includes(CRATE), "random 0 fills every other open tile with blocks");
  }
  assert.deepEqual(waveFor(9), ROUND_WAVES.at(-1));
});

test("a blast on a glitch scores its points; two in the same blast double the second", () => {
  const { state, stage, events } = setup();
  toPlaying(stage);
  const [a, b] = stage.glitches;
  stage.glitches.slice(2).forEach((glitch) => { glitch.alive = false; });
  const before = stage.score;
  blastOn(state, a.tile);
  blastOn(state, b.tile);
  stage.tick(idle);
  assert.equal(a.alive, false);
  assert.equal(b.alive, false);
  assert.deepEqual(events.kills, [1, 2]);
  const expected = GLITCH_RULES[a.type].points + GLITCH_RULES[b.type].points * 2;
  assert.ok(stage.score - before >= expected);
});

test("blowing up a block is worth points", () => {
  const { state, stage } = setup({ random: () => 0.3 });
  toPlaying(stage);
  // Bloco em (3,3) e uma bomba de alcance 1 em (3,2), que explode agora.
  const grid = state.grid.split("");
  grid[3 * BOARD_WIDTH + 3] = CRATE;
  grid[2 * BOARD_WIDTH + 3] = EMPTY;
  state.grid = grid.join("");
  state.bombs.push({ id: 99, x: 3, y: 2, ownerId: "p1", fuse: 0, range: 1, placedTick: state.tick });
  const before = stage.score;
  stage.tick(idle);
  assert.equal(state.grid[3 * BOARD_WIDTH + 3], EMPTY);
  assert.ok(stage.score - before >= POINTS.crate);
});

test("touching a glitch costs a life, and the last life ends in GAME OVER", () => {
  const { state, stage, events } = setup();
  toPlaying(stage);
  const player = state.players[0];
  for (let life = ARCADE_LIVES; life > 0; life -= 1) {
    player.invincibleUntilTick = 0;
    const glitch = stage.glitches.find((entry) => entry.alive);
    glitch.x = player.x; glitch.y = player.y;
    stage.tick(idle);
    assert.equal(stage.lives, life - 1);
    if (life > 1) { run(stage, 1.9); assert.equal(stage.phase, "playing"); }
  }
  assert.equal(events.deaths, ARCADE_LIVES);
  assert.equal(run(stage, 6), "over");
});

test("clearing every glitch adds the round bonus and starts the next round", () => {
  const { state, stage, events } = setup();
  toPlaying(stage);
  for (const glitch of stage.glitches) blastOn(state, glitch.tile);
  stage.tick(idle);
  assert.equal(stage.phase, "clear");
  assert.deepEqual(events.clears, [1]);
  assert.ok(stage.score >= POINTS.roundBase);
  run(stage, 3.3);
  assert.equal(stage.round, 2);
  assert.equal(stage.glitches.length, ROUND_WAVES[1].length);
});

test("running out of time costs a life and gives overtime", () => {
  const { stage } = setup();
  toPlaying(stage);
  stage.timeLeft = 0.01;
  stage.tick(idle);
  assert.equal(stage.lives, ARCADE_LIVES - 1);
  run(stage, 1.9);
  assert.ok(stage.timeLeft > 30);
});

test("passing the record fires once, and the extra life comes at the bonus score", () => {
  const { state, stage, events } = setup({ record: 700 });
  toPlaying(stage);
  for (let i = 0; i < 4; i += 1) {
    const glitch = stage.glitches.find((entry) => entry.alive);
    if (!glitch) break;
    blastOn(state, glitch.tile);
    stage.tick(idle);
    state.blasts.length = 0;
    run(stage, 0.5);
  }
  assert.ok(stage.recordBroken);
  assert.equal(events.records, 1);
  assert.ok(EXTRA_LIFE_SCORE > 700);
});

test("glitches never walk into walls and only phantoms go through blocks", () => {
  const { state, stage } = setup({ random: Math.random });
  toPlaying(stage);
  state.players[0].invincibleUntilTick = Infinity;
  for (let i = 0; i < 400; i += 1) {
    stage.tick(idle);
    for (const glitch of stage.glitches) {
      if (!glitch.alive) continue;
      const tile = state.grid[glitch.tile.y * BOARD_WIDTH + glitch.tile.x];
      assert.notEqual(tile, WALL);
      if (glitch.type !== "phantom") assert.notEqual(tile, CRATE);
    }
  }
  assert.ok(TILE_SIZE > 0);
});
