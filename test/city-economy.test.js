import test from "node:test";
import assert from "node:assert/strict";
import { POWERUP_TYPES } from "../shared/constants.js";
import { createPlayer } from "../shared/sim.js";
import { CITY_HEIGHT, CITY_WIDTH, TILE } from "../client/city-map.js";
import { ABILITY_SLOTS, CITY_ABILITIES, CITY_QUESTS, CITY_SHOPS, LIFE_PRICES, MAX_EXTRA_LIVES, SCIENTIST_STIPEND } from "../client/city-guide-data.js";

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
const progress = await import("../client/campaign-progress.js");

function freshCityProgress() {
  progress.resetCampaignProgress();
  progress.completeFirstPortChallenge(); // dá a mochila
}

test("o aviso de item novo some ao abrir a mochila e volta com outro item", () => {
  freshCityProgress();
  assert.equal(progress.hasNewItems(), true);
  progress.markItemsSeen();
  assert.equal(progress.hasNewItems(), false);
  progress.saveInventoryLayout(progress.inventoryLayout());
  assert.equal(progress.hasNewItems(), false);
  progress.meetScientist(); // entrega o mapa
  assert.equal(progress.hasNewItems(), true);
  progress.markItemsSeen();
  assert.equal(progress.hasNewItems(), false);
});

test("há 6 missões principais e 6 secundárias, e as principais pagam mais", () => {
  const main = CITY_QUESTS.filter((quest) => quest.type === "main");
  const side = CITY_QUESTS.filter((quest) => quest.type === "side");
  assert.equal(main.length, 6);
  assert.equal(side.length, 6);
  assert.ok(Math.min(...main.map((quest) => quest.reward)) > Math.max(...side.map((quest) => quest.reward)));
  for (const spot of [...CITY_QUESTS, ...CITY_SHOPS]) {
    assert.ok(spot.x * TILE > 0 && spot.x * TILE < CITY_WIDTH && spot.y * TILE > 0 && spot.y * TILE < CITY_HEIGHT, spot.id);
  }
});

test("as lojas vendem todas as habilidades do modo Overdrive", () => {
  assert.deepEqual(CITY_ABILITIES.map((ability) => ability.id).sort(), [...POWERUP_TYPES].sort());
  for (const ability of CITY_ABILITIES) assert.ok(CITY_SHOPS.some((shop) => shop.id === ability.shop && shop.sells === "abilities"), ability.id);
  assert.ok(CITY_SHOPS.some((shop) => shop.sells === "lives"));
});

test("a cientista entrega o mapa e as moedas só na primeira conversa", () => {
  freshCityProgress();
  assert.equal(progress.hasCityMap(), false);
  assert.equal(progress.meetScientist(), true);
  assert.equal(progress.meetScientist(), false);
  const saved = progress.getCampaignProgress();
  assert.equal(saved.coins, SCIENTIST_STIPEND);
  assert.equal(progress.hasCityMap(saved), true);
  assert.ok(progress.inventoryLayout(saved).includes("citymap"));
});

test("comprar habilidades gasta moedas, não deixa comprar duas vezes nem sem dinheiro", () => {
  freshCityProgress();
  progress.meetScientist();
  const cheap = CITY_ABILITIES.find((ability) => ability.price <= SCIENTIST_STIPEND);
  assert.equal(progress.buyAbility(cheap.id).ok, true);
  assert.equal(progress.getCampaignProgress().coins, SCIENTIST_STIPEND - cheap.price);
  assert.equal(progress.buyAbility(cheap.id).reason, "owned");
  const pricey = CITY_ABILITIES.find((ability) => ability.id !== cheap.id && ability.price > SCIENTIST_STIPEND - cheap.price);
  assert.equal(progress.buyAbility(pricey.id).reason, "coins");
  // A habilidade comprada vai para o depósito, não direto para as casas de equipar.
  const layout = progress.inventoryLayout();
  assert.ok(layout.indexOf(progress.abilityKind(cheap.id)) < progress.ABILITY_SLOT_START);
  assert.deepEqual(progress.equippedAbilities(), []);
});

test("vidas compradas são permanentes, vão até 3 e a última é mais cara", () => {
  freshCityProgress();
  assert.equal(progress.missionLives(), 1);
  assert.equal(progress.buyLife().reason, "coins");
  for (const id of ["main-1", "main-2", "main-3"]) progress.completeCityQuest(id);
  const coins = progress.getCampaignProgress().coins;
  const [second, last] = LIFE_PRICES;
  assert.ok(last > second);
  assert.equal(progress.nextLifePrice(), second);
  assert.equal(progress.buyLife().lives, 2);
  assert.equal(progress.getCampaignProgress().coins, coins - second);
  assert.equal(progress.nextLifePrice(), last);
  assert.equal(progress.buyLife().lives, 3);
  assert.equal(progress.getCampaignProgress().coins, coins - second - last);
  assert.equal(progress.nextLifePrice(), null);
  assert.equal(progress.buyLife().reason, "full");
  assert.equal(progress.missionLives(), 3);
  assert.equal(progress.getCampaignProgress().coins, coins - second - last);
});

test("recomeçar em Ampéria deixa a ilha pronta e a cidade zerada", () => {
  freshCityProgress();
  progress.meetScientist();
  progress.completeCityQuest("main-1");
  progress.buyLife();
  progress.restartFromCityArrival();
  const saved = progress.getCampaignProgress();
  assert.equal(saved.location, "city");
  assert.equal(saved.shipRepaired && saved.krakenCleared, true);
  assert.deepEqual([saved.coins, saved.extraLives, saved.metScientist, saved.questsDone, saved.abilities], [0, 0, false, [], []]);
  assert.deepEqual(progress.ownedItemKinds(saved), ["diary", "hologram", "rod"]);
});

test("missões pagam só uma vez", () => {
  freshCityProgress();
  const reward = CITY_QUESTS.find((quest) => quest.id === "side-1").reward;
  assert.equal(progress.completeCityQuest("side-1"), reward);
  assert.equal(progress.completeCityQuest("side-1"), 0);
  assert.equal(progress.getCampaignProgress().coins, reward);
});

test("as casas de habilidade só guardam habilidades e valem na partida mesmo depois de perder", () => {
  freshCityProgress();
  for (const id of ["main-1", "main-2"]) progress.completeCityQuest(id);
  for (const id of ["fire", "kick", "bomb"]) assert.equal(progress.buyAbility(id).ok, true);
  const layout = progress.inventoryLayout();
  assert.equal(layout.length, progress.LAYOUT_SIZE);
  assert.equal(progress.LAYOUT_SIZE - progress.ABILITY_SLOT_START, ABILITY_SLOTS);
  // Move fogo e chute para as casas de equipar e tenta pôr o diário numa delas.
  const move = (kind, to) => { layout[layout.indexOf(kind)] = ""; layout[to] = kind; };
  move("power-fire", progress.ABILITY_SLOT_START);
  move("power-kick", progress.ABILITY_SLOT_START + 1);
  move("diary", progress.ABILITY_SLOT_START + 2);
  progress.saveInventoryLayout(layout);
  const after = progress.inventoryLayout();
  assert.deepEqual(progress.equippedAbilities(), ["fire", "kick"]);
  assert.notEqual(after[progress.ABILITY_SLOT_START + 2], "diary");
  assert.ok(after.slice(0, progress.ABILITY_SLOT_START).includes("diary"));

  // Aplicar numa partida e "perder": as habilidades continuam equipadas.
  const player = createPlayer({ id: "p", slot: 0, name: "P" });
  const applied = [];
  progress.applyEquippedAbilities(player, { applyPower: (_, power) => applied.push(power) });
  assert.deepEqual(applied, ["fire", "kick"]);
  assert.deepEqual(progress.equippedAbilities(), ["fire", "kick"]);
});

test("progresso antigo (sem moedas e sem casas de habilidade) continua abrindo", () => {
  store.set("raivolt-campaign-progress-v1", JSON.stringify({ portCleared: true, inventory: ["captains-backpack"], layout: ["diary"], coins: -5, extraLives: 99, abilities: ["nada", "fire"] }));
  const saved = progress.getCampaignProgress();
  assert.equal(saved.coins, 0);
  assert.equal(saved.extraLives, MAX_EXTRA_LIVES);
  assert.deepEqual(saved.abilities, ["fire"]);
  assert.equal(progress.inventoryLayout(saved)[0], "diary");
});
