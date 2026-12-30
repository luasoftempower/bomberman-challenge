import test from "node:test";
import assert from "node:assert/strict";
import { CITY_PORTALS, CITY_ROADS, CITY_TRAFFIC_ROADS, TILE, isCityWalkable, isOnRoad } from "../client/city-map.js";

test("toda rua com carros tem um portal em cada ponta, sem fechar a passagem", () => {
  assert.equal(CITY_PORTALS.length, CITY_TRAFFIC_ROADS.length * 2);
  for (const index of CITY_TRAFFIC_ROADS) {
    const road = CITY_ROADS[index], pair = CITY_PORTALS.filter((portal) => portal.road === index);
    const long = Math.max(road.w, road.h) * TILE;
    const gap = Math.hypot(pair[1].x - pair[0].x, pair[1].y - pair[0].y);
    assert.ok(gap > long - 80 && gap <= long + 4);
    for (const { x, y, kind } of pair) {
      assert.ok(isCityWalkable(x, y), `${kind} ${x},${y}`);
      assert.ok(isOnRoad(x, y) || isOnRoad(x, y + 8));
    }
  }
});
