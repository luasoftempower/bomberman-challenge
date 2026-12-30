import test from "node:test";
import assert from "node:assert/strict";
import {
  CITY_ARRIVAL, CITY_BOLLARDS, CITY_CAPTAIN, CITY_CAT_LADY, CITY_CAT_POLES, CITY_COMMANDER, CITY_COURIER, CITY_DOORMAN, CITY_FISHER, CITY_FLOWER_BEDS, CITY_FOUNTAINS, CITY_GUARD, CITY_HEDGES, CITY_INFORMANT, CITY_NINA,
  CITY_LAND, CITY_MAILBOXES, CITY_PLACES, CITY_PLANTERS, CITY_PLAZA, CITY_POLES, CITY_POOL_RADIUS, CITY_PROPS, CITY_SHIP_APPROACH, CITY_TECHNICIAN, CITY_VENDOR, CITY_VILLAGERS, TILE,
  buildingDoor, catPoleApproach, isCityWalkable, setCityPlaza,
} from "../client/city-map.js";

test("nada que tem corpo no chão da cidade pode ser atravessado", () => {
  const solid = (name, x, y) => assert.ok(!isCityWalkable(x, y), `${name} em ${Math.round(x)},${Math.round(y)}`);
  for (const { x, y } of CITY_FOUNTAINS) for (const [dx, dy] of [[0, 0], [-44, 0], [44, 0], [0, -24], [0, 24]]) solid("chafariz", x + dx, y + dy);
  for (const { x, y, w, h } of CITY_HEDGES) for (const at of [0.02, 0.25, 0.5, 0.75, 0.98]) solid("cerca viva", x + w * (w > h ? at : 0.5), y + h * (w > h ? 0.5 : at));
  for (const { x, y } of CITY_PLANTERS) for (const dx of [-18, 0, 18]) solid("canteiro da praça", x + dx, y);
  for (const { x, y } of CITY_FLOWER_BEDS) for (const dx of [-28, 0, 28]) solid("canteiro do parque", x + dx, y);
  for (const { x, y } of CITY_MAILBOXES) for (const dy of [2, 14, 27]) solid("caixa de correio", x + 9, y + dy);
  for (const { x, y } of [...CITY_BOLLARDS, ...CITY_POLES, ...CITY_PROPS.map((prop) => ({ x: prop.x * TILE, y: prop.y * TILE }))]) solid("enfeite", x, y);
  solid("espelho d'água", CITY_PLAZA.x * TILE + CITY_POOL_RADIUS - 2, CITY_PLAZA.y * TILE);
  for (let x = CITY_LAND.x0 * TILE + 20; x < CITY_LAND.x1 * TILE - 20; x += 40) solid("corrente do calçadão", x, CITY_LAND.y1 * TILE - 20);
});

test("todos os lugares de conversa, portas e paradas continuam alcançáveis a pé", () => {
  setCityPlaza("open");
  const STEP = 8, key = (x, y) => `${x},${y}`;
  const start = [CITY_ARRIVAL.x, CITY_ARRIVAL.y].map((v) => Math.round(v / STEP) * STEP);
  const seen = new Set([key(...start)]), queue = [start];
  for (let i = 0; i < queue.length; i += 1) for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
    const x = queue[i][0] + dx, y = queue[i][1] + dy;
    if (seen.has(key(x, y)) || !isCityWalkable(x, y)) continue;
    seen.add(key(x, y));
    queue.push([x, y]);
  }
  const targets = {
    arrival: CITY_ARRIVAL, ship: CITY_SHIP_APPROACH, captain: { x: CITY_CAPTAIN.x, y: CITY_CAPTAIN.y + 24 }, fisher: { x: CITY_FISHER.x, y: CITY_FISHER.y + 60 }, catlady: { x: CITY_CAT_LADY.x, y: CITY_CAT_LADY.y + 50 },
    ...Object.fromEntries(Object.entries({ technician: CITY_TECHNICIAN, doorman: CITY_DOORMAN, informant: CITY_INFORMANT, CITY_NINA, guard: CITY_GUARD, vendor: CITY_VENDOR, courier: CITY_COURIER, commander: CITY_COMMANDER, nina: CITY_NINA }).map(([id, { talk }]) => [id, talk])),
    ...Object.fromEntries(CITY_VILLAGERS.map(({ id, talk }) => [id, talk])),
    ...Object.fromEntries(CITY_PLACES.map((building, i) => [`${building.id}${i}`, buildingDoor(building)])),
    ...Object.fromEntries(CITY_CAT_POLES.map((pole, i) => [`pole${i}`, catPoleApproach(pole)])),
  };
  for (const [id, { x, y }] of Object.entries(targets)) {
    assert.ok(isCityWalkable(x, y), `${id} bloqueado`);
    assert.ok(queue.some(([a, b]) => Math.hypot(a - x, b - y) <= STEP), `${id} sem caminho`);
  }
});
