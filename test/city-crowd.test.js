import test from "node:test";
import assert from "node:assert/strict";
import { CITY_ROADS, CITY_STALLS, CITY_TRAFFIC_ROADS, TILE } from "../client/city-map.js";
import { CROWD_LOOKS, CROWD_SCENES, CROWD_WAVES, FAIR_SHOPPERS, STALL_SELLERS, STALL_SPOTS, createCrowd, crowdRoute, crowdSize, isCrowdWalkable, mainQuestsDone } from "../client/city-crowd.js";
import { LOOKS } from "../client/people.js";
import { dictionaries } from "../client/i18n/index.js";

/** Sorteio repetível. */
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const run = (crowd, seconds, each = () => {}, player = null) => { for (let i = 0; i < seconds * 30; i += 1) { crowd.update(1 / 30, player); each(crowd); } };
const inTraffic = ({ x, y }) => CITY_TRAFFIC_ROADS.some((index) => { const r = CITY_ROADS[index]; return x >= r.x * TILE && x < (r.x + r.w) * TILE && y >= r.y * TILE && y < (r.y + r.h) * TILE; });

test("cada missão principal traz mais gente para a rua; as secundárias não contam", () => {
  assert.equal(CROWD_WAVES.length, 7);
  for (let done = 1; done <= 6; done += 1) assert.ok(crowdSize(done) >= crowdSize(done - 1) + 10, `missão ${done}`);
  assert.ok(crowdSize(0) <= 5);
  assert.equal(mainQuestsDone({ questsDone: ["main-1", "side-2", "main-2"] }), 2);
  const walkers = (options) => createCrowd({ random: dice(), ...options }).people.filter((person) => !person.still);
  assert.equal(walkers({ mainDone: 2 }).length, crowdSize(2));
  assert.equal(walkers({ mainDone: 2, fairDone: true }).length, crowdSize(2) + FAIR_SHOPPERS);
});

test("todos têm aparência, e quem fica parado de pé está em lugar livre", () => {
  for (const look of [...CROWD_LOOKS, ...STALL_SELLERS, ...CROWD_SCENES.map((scene) => scene.look)]) assert.ok(LOOKS[look], look);
  assert.equal(STALL_SELLERS.length, CITY_STALLS.length);
  for (const scene of CROWD_SCENES) assert.ok(scene.sit || isCrowdWalkable(scene.x, scene.y), scene.look);
  for (const [i] of CITY_STALLS.entries()) {
    assert.ok(STALL_SPOTS.some((spot) => spot.stall === i));
    assert.ok(dictionaries.pt[`campaign.stallCall${i}`]);
  }
  for (const spot of STALL_SPOTS) assert.ok(isCrowdWalkable(spot.x, spot.y));
});

test("os pedestres andam pela cidade sem pisar na rua dos carros nem atravessar paredes", () => {
  const crowd = createCrowd({ mainDone: 6, fairDone: true, random: dice() });
  const start = crowd.people.map(({ x, y }) => ({ x, y }));
  run(crowd, 60, ({ people }) => {
    for (const person of people) {
      if (person.still) continue;
      assert.ok(!inTraffic(person), `${person.look} no asfalto`);
      assert.ok(isCrowdWalkable(person.x, person.y), `${person.look} em ${person.x},${person.y}`);
    }
  });
  const moved = crowd.people.filter((person, i) => !person.still && Math.hypot(person.x - start[i].x, person.y - start[i].y) > 20);
  assert.ok(moved.length > crowdSize(6) * 0.7);
  assert.equal(crowdRoute({ x: 40 * TILE, y: 37.5 * TILE }, { x: 0, y: 0 }), null);
});

test("depois da missão das barracas os fregueses compram, um em cada lugar, e saem com a sacola", () => {
  assert.ok(createCrowd({ mainDone: 6, random: dice() }).people.every((person) => !person.shopper));
  const crowd = createCrowd({ fairDone: true, random: dice() });
  const served = new Set();
  let bags = 0;
  run(crowd, 120, ({ people, customerOf }) => {
    const trading = people.filter((person) => person.state === "trade");
    assert.equal(new Set(trading.map(({ x, y }) => `${x},${y}`)).size, trading.length);
    CITY_STALLS.forEach((_, i) => { if (customerOf(i)) served.add(i); });
    bags = Math.max(bags, people.filter((person) => person.bag >= 0).length);
  });
  assert.equal(served.size, CITY_STALLS.length);
  assert.ok(bags >= 3);
});

test("quem cruza com o jogador cumprimenta e depois segue o caminho", () => {
  const crowd = createCrowd({ random: dice() });
  const [person] = crowd.people;
  crowd.update(1 / 30, { x: person.x + 20, y: person.y });
  assert.equal(person.state, "greet");
  assert.equal(person.dir, "right");
  run(crowd, 3);
  assert.notEqual(person.state, "greet");
});
