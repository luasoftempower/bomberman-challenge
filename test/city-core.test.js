import test from "node:test";
import assert from "node:assert/strict";
import {
  CITY_CAPTAIN, CITY_COMMANDER, CITY_CORDON, CITY_COURIER, CITY_DOORMAN, CITY_GUARD, CITY_INFORMANT, CITY_PLACES, CITY_PLAZA, CITY_TECHNICIAN, CITY_VENDOR, TILE,
  buildingDoor, cityPlaza, cityVillagers, isCityWalkable, setCityPlaza,
} from "../client/city-map.js";
import { CORDON_SCENES, createCrowd, isCrowdWalkable } from "../client/city-crowd.js";
import { PLAYABLE_QUESTS, isQuestUnlocked, questById } from "../client/city-guide-data.js";
import { plazaMode } from "../client/city-core.js";
import pt from "../client/i18n/pt.js";
import en from "../client/i18n/en.js";

const center = { x: CITY_PLAZA.x * TILE, y: CITY_PLAZA.y * TILE };
const inPlaza = ({ x, y }) => Math.hypot(x - center.x, y - center.y) < CITY_CORDON;
/** Todos os pontos (de 8 em 8) aonde o jogador chega andando a partir do cais. */
const reach = () => {
  const start = [2800, 1328], seen = new Set([start.join()]), queue = [start];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || !isCityWalkable(x + dx, y + dy)) continue;
      seen.add(key); queue.push([x + dx, y + dy]);
    }
  }
  return seen;
};
const near = (seen, { x, y }) => [-16, -8, 0, 8, 16].some((dx) => [-8, 0, 8, 16].some((dy) => seen.has(`${Math.round(x / 8) * 8 + dx},${Math.round(y / 8) * 8 + dy}`)));

test("a praça fecha depois da missão principal 3 e reabre depois da 4", () => {
  const progress = (...questsDone) => ({ questsDone });
  assert.equal(plazaMode(progress("main-1", "main-2")), "open");
  assert.equal(plazaMode(progress("main-1", "main-2", "main-3")), "closed");
  assert.equal(plazaMode(progress("main-1", "main-2", "main-3", "main-4")), "calm");
  assert.ok(PLAYABLE_QUESTS.includes("main-4"));
  assert.ok(!isQuestUnlocked("main-4", progress("main-1", "main-2")));
  const quest = questById("main-4");
  assert.ok(Math.hypot(quest.x * TILE - CITY_COMMANDER.x, quest.y * TILE - CITY_COMMANDER.y) < 40);
});

test("interditada, ninguém entra no centro, mas dá para chegar a todo o resto da cidade", (t) => {
  t.after(() => setCityPlaza("open"));
  for (const mode of ["open", "closed", "calm"]) {
    setCityPlaza(mode);
    assert.equal(cityPlaza(), mode);
    const seen = reach();
    const inside = [...seen].filter((key) => { const [x, y] = key.split(",").map(Number); return inPlaza({ x, y }); });
    if (mode === "closed") assert.equal(inside.length, 0); else assert.ok(inside.length > 100);
    for (const building of CITY_PLACES) assert.ok(near(seen, buildingDoor(building)), `${mode} ${building.id}`);
    for (const npc of [CITY_DOORMAN, CITY_TECHNICIAN, CITY_GUARD, CITY_VENDOR, CITY_COURIER, CITY_INFORMANT, ...cityVillagers(), ...(mode === "open" ? [] : [CITY_COMMANDER])]) assert.ok(near(seen, npc.talk), `${mode} ${npc.id || `${npc.x},${npc.y}`}`);
    assert.ok(CITY_CAPTAIN);
  }
  // Contornando a praça: os quatro lados dela ficam ligados entre si por perto.
  setCityPlaza("closed");
  const around = reach();
  for (const [x, y] of [[1312, 1280], [1632, 1280], [1472, 1096], [1472, 1440]]) assert.ok(near(around, { x, y }), `${x},${y}`);
});

test("moradores e pedestres ficam do lado de fora dos cavaletes", (t) => {
  t.after(() => setCityPlaza("open"));
  setCityPlaza("closed");
  assert.ok(cityVillagers().every((villager) => !inPlaza(villager)));
  assert.equal(cityVillagers().filter((villager) => villager.evacuated).length, 2);
  for (const scene of CORDON_SCENES) assert.ok(!inPlaza(scene) && isCityWalkable(scene.x, scene.y), scene.look);
  let seed = 9;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const crowd = createCrowd({ mainDone: 3, random });
  assert.ok(CORDON_SCENES.every(({ look }) => crowd.people.some((person) => person.still && person.look === look)));
  for (let i = 0; i < 20 * 120; i += 1) {
    crowd.update(0.05);
    for (const person of crowd.people) if (person.path || !person.still) assert.ok(!inPlaza(person), `${person.look} ${person.x},${person.y}`);
  }
  // Salva a bobina, a praça volta a encher.
  setCityPlaza("calm");
  assert.ok(isCrowdWalkable(center.x + 78, center.y));
  assert.ok(createCrowd({ mainDone: 4, random }).people.every((person) => !CORDON_SCENES.includes(person)));
});

test("todos os textos da missão existem nos dois idiomas", async () => {
  const { readFileSync } = await import("node:fs");
  const used = new Set(["core-stage.js", "city-core.js", "city-world.js", "city-pond.js", "campaign-battle.js"].flatMap((file) => readFileSync(new URL(`../client/${file}`, import.meta.url), "utf8").match(/campaign\.(core|commander|plaza|fireman|firetruck|overload|cordon)\w+/g) || []));
  assert.ok(used.size > 60, String(used.size));
  for (const key of [...used, "campaign.villager.student.Away1", "campaign.villager.tourist.Away2"]) { assert.ok(pt[key], `pt ${key}`); assert.ok(en[key], `en ${key}`); }
});
