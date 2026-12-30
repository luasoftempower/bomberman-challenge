// A missão principal 6 na cidade: a Torre Krant, a ordem das missões e os textos da batalha final.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CITY_PLACES, buildingDoor } from "../client/city-map.js";
import { CITY_QUESTS, PLAYABLE_QUESTS, isQuestUnlocked, questById } from "../client/city-guide-data.js";
import { LOOKS } from "../client/people.js";
import pt from "../client/i18n/pt.js";
import en from "../client/i18n/en.js";

const TILE = 32;

test("a Torre Krant é um lugar da cidade, com a missão 6 na porta", () => {
  const tower = CITY_PLACES.find(({ id }) => id === "krant"), quest = questById("main-6");
  assert.ok(tower);
  const door = buildingDoor(tower);
  assert.ok(Math.hypot(quest.x * TILE - door.x, quest.y * TILE - door.y) < 3 * TILE);
});

test("a missão final só abre depois das cinco principais, e agora todas têm fase", () => {
  const progress = (questsDone) => ({ questsDone });
  assert.equal(isQuestUnlocked("main-6", progress(["main-1", "main-2", "main-3", "main-4"])), false);
  assert.equal(isQuestUnlocked("main-6", progress(["main-1", "main-2", "main-3", "main-4", "main-5"])), true);
  assert.deepEqual(CITY_QUESTS.map(({ id }) => id).filter((id) => !PLAYABLE_QUESTS.includes(id)), []);
});

test("todo texto usado na batalha final existe nos dois idiomas", () => {
  const files = readdirSync(new URL("../client/", import.meta.url)).filter((name) => name.startsWith("finale-") || name === "krant-lobby.js");
  assert.ok(files.length >= 9);
  const keys = new Set(files.flatMap((name) => [...readFileSync(new URL(`../client/${name}`, import.meta.url), "utf8").matchAll(/"(campaign\.[\w.-]+)"/g)].map((match) => match[1])));
  for (const key of ["stage", "escort", "boss", "angry", "fury", "bossdown", "lost"]) { keys.add(`campaign.chaseBanner.${key}`); keys.add(`campaign.chaseBannerSub.${key}`); }
  for (const key of keys) for (const [name, words] of [["pt", pt], ["en", en]]) assert.ok(words[key], `${key} em ${name}`);
  assert.ok(LOOKS.tycoon && LOOKS.ruined);
});
