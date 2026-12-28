import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { createQuarryStage, QUARRY_GOLEMS, QUARRY_LAYOUT } from "../client/quarry-stage.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };

function setup(random = () => 0.5) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const events = { throws: 0, deaths: 0, pickups: [] };
  const stage = createQuarryStage(state, {
    random,
    onThrow: () => { events.throws += 1; },
    onDeath: () => { events.deaths += 1; },
    onPickup: (kind) => events.pickups.push(kind),
  });
  return { state, stage, events };
}

const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};

test("quarry layout keeps the player's corner open and has two reward spots", () => {
  assert.equal(QUARRY_LAYOUT.length, 11);
  assert.ok(QUARRY_LAYOUT.every((row) => row.length === 13));
  assert.equal(QUARRY_LAYOUT[1][1], ".");
  assert.equal(QUARRY_LAYOUT[1][2], ".");
  assert.equal(QUARRY_LAYOUT[2][1], ".");
  assert.equal(QUARRY_LAYOUT.join("").split("R").length - 1, 2);
  for (const golem of QUARRY_GOLEMS) assert.equal(QUARRY_LAYOUT[golem.y][golem.x], ".");
});

test("a golem that sees the player winds up and throws a pebble that can kill", () => {
  const { state, stage, events } = setup();
  // Deixa só um golem, na mesma linha do jogador e com o corredor livre.
  stage.golems.forEach((golem, index) => { if (index) golem.alive = false; });
  const player = state.players[0];
  const golem = stage.golems[0];
  golem.x = 5.5 * TILE_SIZE; golem.y = 1.5 * TILE_SIZE; golem.tile = { x: 5, y: 1 }; golem.target = null;
  const cells = state.grid.split("");
  for (let x = 2; x <= 5; x += 1) cells[13 + x] = ".";
  state.grid = cells.join("");
  golem.cooldown = 0;
  run(stage, 2.8); // "PRONTO?" (2s) + preparo do arremesso
  assert.ok(events.throws >= 1, "golem should throw");
  run(stage, 2);
  assert.ok(events.deaths >= 1, "pebble should hit the player standing still");
  assert.equal(stage.lives, 2);
  assert.ok(player.x > 0);
});

test("defeating every golem reveals the ship part and the fishing rod; collecting both wins", () => {
  const { state, stage, events } = setup();
  run(stage, 2.1);
  // Explosões em cima de todos os golens.
  for (const golem of stage.golems) {
    state.blasts.push({ x: Math.floor(golem.x / TILE_SIZE), y: Math.floor(golem.y / TILE_SIZE), ttl: BLAST_SECONDS, ownerIds: ["p1"] });
  }
  stage.tick(idle);
  assert.ok(stage.golems.every((golem) => !golem.alive));
  assert.deepEqual(stage.rewards.map((reward) => [reward.kind, reward.visible]), [["capacitor", true], ["rod", true]]);
  const player = state.players[0];
  let outcome = null;
  for (const reward of stage.rewards) {
    player.x = (reward.x + 0.5) * TILE_SIZE;
    player.y = (reward.y + 0.5) * TILE_SIZE;
    player.moveTarget = null;
    outcome = stage.tick(idle);
  }
  assert.deepEqual(events.pickups, ["capacitor", "rod"]);
  outcome = outcome || run(stage, 3);
  assert.equal(outcome, "win");
});
