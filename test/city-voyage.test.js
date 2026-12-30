import test from "node:test";
import assert from "node:assert/strict";
import {
  CITY_ARRIVAL, CITY_BUILDINGS, CITY_HEIGHT, CITY_LAND, CITY_PLACES, CITY_SHIP_APPROACH, CITY_WIDTH, TILE,
  buildingDoor, buildingFootprint, buildingHeight, isCityWalkable,
} from "../client/city-map.js";

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
const progress = await import("../client/campaign-progress.js");

// Pontos alcançáveis a pé a partir do desembarque (grade de 8 unidades).
function reachable() {
  const key = (x, y) => `${x},${y}`;
  const start = [Math.round(CITY_ARRIVAL.x / 8) * 8, Math.round(CITY_ARRIVAL.y / 8) * 8];
  const seen = new Set([key(...start)]);
  const queue = [start];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) {
      const nx = x + dx, ny = y + dy;
      if (seen.has(key(nx, ny)) || !isCityWalkable(nx, ny)) continue;
      seen.add(key(nx, ny));
      queue.push([nx, ny]);
    }
  }
  return [...seen].map((entry) => entry.split(",").map(Number));
}
const cells = reachable();
const near = (point, distance = 24) => cells.some(([x, y]) => Math.hypot(x - point.x, y - point.y) <= distance);

test("só dá para viajar com o navio consertado, e a viagem fica salva", () => {
  progress.resetCampaignProgress();
  assert.equal(progress.travelTo("city"), false);
  assert.equal(progress.getCampaignProgress().location, "island");
  progress.completeFirstPortChallenge();
  progress.completeForestChallenge();
  progress.completeQuarryChallenge();
  progress.completeKrakenChallenge();
  progress.repairShip();
  assert.equal(progress.travelTo("moon"), false);
  assert.equal(progress.travelTo("city"), true);
  assert.equal(progress.getCampaignProgress().location, "city");
  assert.equal(progress.travelTo("island"), true);
  assert.equal(progress.getCampaignProgress().location, "island");
});

test("um save antigo no continente sem navio consertado volta para a ilha", () => {
  localStorage.setItem("raivolt-campaign-progress-v1", JSON.stringify({ location: "city", shipRepaired: false }));
  assert.equal(progress.getCampaignProgress().location, "island");
});

test("o personagem desembarca no cais e alcança o navio e as portas dos prédios", () => {
  assert.ok(isCityWalkable(CITY_ARRIVAL.x, CITY_ARRIVAL.y));
  assert.ok(near(CITY_SHIP_APPROACH));
  for (const building of CITY_PLACES) assert.ok(near(buildingDoor(building)), building.id);
  assert.ok(cells.length > 5000, "a cidade precisa ter bastante espaço para andar");
});

test("o jogador não sai da cidade nem entra nos prédios", () => {
  const minX = CITY_LAND.x0 * TILE, minY = CITY_LAND.y0 * TILE, maxY = CITY_LAND.y1 * TILE;
  for (const [x, y] of cells) {
    assert.ok(x >= minX && y >= minY && y <= maxY && x < CITY_WIDTH && y < CITY_HEIGHT, `${x},${y} fora do limite`);
    for (const b of CITY_BUILDINGS) {
      const base = buildingFootprint(b);
      const inside = x > base.x && x < base.x + base.w && y > base.y && y < base.y + base.h;
      assert.ok(!inside, `${x},${y} dentro de ${b.id}`);
    }
  }
  // Água ao lado do cais e mar ao sul.
  assert.equal(isCityWalkable(2950, 1800), false);
  assert.equal(isCityWalkable(1200, 2300), false);
});

test("o personagem passa atrás dos prédios altos", () => {
  const behind = CITY_BUILDINGS.filter((b) => cells.some(([x, y]) => {
    const top = (b.bottom - buildingHeight(b)) * TILE;
    return x > b.x * TILE && x < (b.x + b.w) * TILE && y > top && y < buildingFootprint(b).y;
  }));
  assert.ok(behind.length >= 10, `só ${behind.length} prédios têm espaço atrás`);
});
