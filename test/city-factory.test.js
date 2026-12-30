import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CITY_BUILDINGS, CITY_NINA, buildingDoor, isCityWalkable } from "../client/city-map.js";
import { CITY_QUESTS, PLAYABLE_QUESTS, isQuestUnlocked, questById } from "../client/city-guide-data.js";
import { FACTORY_QUEST, factoryMode } from "../client/city-factory.js";
import pt from "../client/i18n/pt.js";
import en from "../client/i18n/en.js";

const progress = (questsDone) => ({ questsDone });

test("a fábrica só abre depois da missão principal 4 e se acalma depois da 5", () => {
  assert.ok(PLAYABLE_QUESTS.includes(FACTORY_QUEST));
  assert.equal(factoryMode(progress(["main-1", "main-2", "main-3"])), "locked");
  assert.equal(factoryMode(progress(["main-1", "main-2", "main-3", "main-4"])), "running");
  assert.equal(factoryMode(progress(["main-1", "main-2", "main-3", "main-4", "main-5"])), "calm");
  assert.equal(isQuestUnlocked("main-6", progress(["main-1", "main-2", "main-3", "main-4"])), false);
  assert.equal(isQuestUnlocked("main-6", progress(["main-1", "main-2", "main-3", "main-4", "main-5"])), true);
  assert.equal(CITY_QUESTS.filter((quest) => quest.type === "main").length, 6);
});

test("a Nina fica ao lado do armazém da missão, sem tapar o portão", () => {
  const { x } = questById(FACTORY_QUEST), works = CITY_BUILDINGS.filter(({ id }) => id === "warehouse").sort((a, b) => b.bottom - a.bottom)[0], door = buildingDoor(works);
  assert.ok(Math.abs(x * 32 - door.x) < 40);
  assert.ok(isCityWalkable(CITY_NINA.talk.x, CITY_NINA.talk.y));
  assert.ok(isCityWalkable(door.x, door.y));
  assert.ok(!isCityWalkable(CITY_NINA.x, CITY_NINA.y));
  assert.ok(Math.hypot(CITY_NINA.x - door.x, CITY_NINA.y - door.y) < 160);
  for (let step = CITY_NINA.x - 60; step <= door.x; step += 4) assert.ok(isCityWalkable(step, CITY_NINA.talk.y), String(step));
});

test("todos os textos da missão existem nos dois idiomas", () => {
  const used = new Set(["factory-stage.js", "city-factory.js", "city-world.js", "campaign-battle.js"].flatMap((file) => readFileSync(new URL(`../client/${file}`, import.meta.url), "utf8").match(/campaign\.(factory|nina|talkNina)\w*/g) || []));
  assert.ok(used.size > 70, String(used.size));
  for (const key of used) { assert.ok(pt[key], `pt ${key}`); assert.ok(en[key], `en ${key}`); }
  const added = (texts) => Object.keys(texts).filter((key) => /^campaign\.(factory|nina)/.test(key)).sort();
  assert.deepEqual(added(pt), added(en));
});
