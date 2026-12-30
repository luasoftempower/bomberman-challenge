import test from "node:test";
import assert from "node:assert/strict";
import {
  FISHING_DOCK, ISLAND_ARRIVAL, ISLAND_BOULDERS, ISLAND_HEIGHT, ISLAND_PROPS, ISLAND_SPAWN, ISLAND_STAGES, ISLAND_WIDTH, KRAKEN_BUBBLES,
  inLagoon, isIslandWalkable, onPortStone, shoreDistance,
} from "../client/island-map.js";
import { ROCK_FIELD_STAIRS, onPlateau } from "../client/rocks-art.js";

const STEP = 8;
function reachableFrom(start, allowed = () => true) {
  const seen = new Set([`${start.x},${start.y}`]);
  const queue = [[start.x, start.y]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || !allowed(x + dx, y + dy) || !isIslandWalkable(x + dx, y + dy)) continue;
      seen.add(key);
      queue.push([x + dx, y + dy]);
    }
  }
  return [...seen].map((key) => key.split(",").map(Number));
}
const near = (cells, { x, y }) => cells.some(([cx, cy]) => Math.hypot(cx - x, cy - y) <= STEP);

test("every stage of the island, and the pier where ships arrive, can be reached on foot", () => {
  const cells = reachableFrom(ISLAND_SPAWN);
  for (const [id, { point }] of Object.entries(ISLAND_STAGES)) {
    assert.ok(isIslandWalkable(point.x, point.y), `${id} point is blocked`);
    assert.ok(near(cells, point), `${id} is unreachable`);
  }
  assert.ok(near(cells, ISLAND_ARRIVAL));
});

test("the player never walks on the sea or in the lagoon", () => {
  for (const [x, y] of reachableFrom(ISLAND_SPAWN)) {
    assert.ok(x > 0 && y > 0 && x < ISLAND_WIDTH && y < ISLAND_HEIGHT);
    const onDock = x >= FISHING_DOCK.x && x <= FISHING_DOCK.x + FISHING_DOCK.w && y >= FISHING_DOCK.y && y <= FISHING_DOCK.y + FISHING_DOCK.h;
    assert.ok(shoreDistance(x, y) < 0 || onPortStone(x, y) || onDock, `${x},${y} is in the sea`);
    assert.ok(!inLagoon(x, y));
  }
  assert.ok(shoreDistance(KRAKEN_BUBBLES.x, KRAKEN_BUBBLES.y) > 40);
});

test("the quarry plateau is only reached by its stairs", () => {
  const offStairs = (x) => x < ROCK_FIELD_STAIRS.x || x > ROCK_FIELD_STAIRS.x + ROCK_FIELD_STAIRS.width;
  const cells = reachableFrom(ISLAND_SPAWN, offStairs);
  assert.ok(!cells.some(([x, y]) => onPlateau(x, y)));
});

test("trees, lamps and boulders stand on dry ground", () => {
  for (const { kind, x, y } of [...ISLAND_PROPS, ...ISLAND_BOULDERS]) {
    assert.ok(shoreDistance(x, y) < -12 || onPortStone(x, y), `${kind} at ${x},${y} is in the water`);
  }
});
