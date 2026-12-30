import test from "node:test";
import assert from "node:assert/strict";
import {
  BOSS_HP, DELIVERIES, DROP_Y, FIELD, HOUSE_STOP, ITEMS, LEGS, MAX_ENERGY, MAX_POWER, OBJECTS, STEP, createDroneStage, droneLoadout,
} from "../client/drone-stage.js";
import { CITY_ABILITIES, PLAYABLE_QUESTS } from "../client/city-guide-data.js";
import { CITY_BLOCKERS, CITY_COURIER, isCityWalkable } from "../client/city-map.js";
import { LOOKS } from "../client/people.js";
import { dictionaries } from "../client/i18n/index.js";

/** Sorteio repetível, para os testes darem sempre o mesmo resultado. */
const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const setup = (options = {}) => createDroneStage({ random: seeded(), ...options });
const seconds = (stage, time, input = {}) => {
  let outcome = null;
  for (let i = 0; i < time / STEP && !outcome; i += 1) outcome = stage.tick(typeof input === "function" ? input(stage.view()) : input);
  return outcome;
};

/** Piloto automático: alinha com o objeto mais perto, atira sem parar, foge das balas e pousa quando a casa abre. */
function pilot(view) {
  const { drone, objects, bullets, boss, phase, house, leg } = view;
  if (phase === "approach" && !house.locked) {
    const dx = house.x + DELIVERIES[leg].door - drone.x, dy = DROP_Y - drone.y;
    return { dx: Math.abs(dx) > 4 ? Math.sign(dx) : 0, dy: Math.abs(dy) > 4 ? Math.sign(dy) : 0, fire: true };
  }
  const laser = boss?.state === "laser" && boss.time > 0.9;
  const threat = [...bullets, ...objects].find((o) => Math.abs(o.x - drone.x) < 80 && Math.abs(o.y - drone.y) < 34);
  let goal = boss && boss.state !== "enter" ? boss.y : objects.filter((o) => o.x > drone.x + 30).sort((a, b) => a.x - b.x)[0]?.y ?? 170;
  if (threat) goal = drone.y + (threat.y > drone.y ? -90 : 90) * (drone.y < 70 ? -1 : drone.y > 265 ? -1 : 1);
  if (laser) goal = boss.beamY > 170 ? 60 : 280;
  const dy = goal - drone.y;
  return { dx: drone.x > 130 ? -1 : drone.x < 100 ? 1 : 0, dy: Math.abs(dy) > 6 ? Math.sign(dy) : 0, fire: true, pulse: drone.energy === 1 };
}

test("um piloto que atira e desvia entrega as cinco encomendas e vence o Gavião", () => {
  const events = [];
  const stage = setup({ lives: 3, onDeliver: (n) => events.push(n), onBoss: () => events.push("boss"), onBossDown: () => events.push("down") });
  let outcome = null, time = 0;
  while (!outcome && time < 400) { outcome = stage.tick(pilot(stage.view())); time += STEP; }
  assert.equal(outcome, "win", `parou em ${stage.view().phase}, trecho ${stage.view().leg}, aos ${time.toFixed(0)} s`);
  assert.deepEqual(events, [1, 2, 3, 4, "boss", "down", 5]);
  assert.ok(time > 90 && time < 300, `duração ${time.toFixed(0)} s`);
  assert.ok(stage.view().score > 10000);
});

test("ficar parado sem atirar perde a missão, e só com o fim das vidas", () => {
  const deaths = [];
  const stage = setup({ lives: 2, onDeath: () => deaths.push(stage.view().lives) });
  let outcome = null, time = 0;
  while (!outcome && time < 400) { outcome = stage.tick({}); time += STEP; }
  assert.equal(outcome, "defeat");
  assert.deepEqual(deaths, [1, 0]);
});

/** Leva o voo até a primeira casa, com o drone sempre inteiro. */
const reachHouse = (options) => {
  const stage = setup(options);
  for (let i = 0; i < 60 / STEP && stage.view().phase !== "approach"; i += 1) { stage.view().drone.guard = 1; stage.tick({}); }
  for (let i = 0; i < 8 / STEP; i += 1) { stage.view().drone.guard = 1; stage.tick({}); }
  assert.equal(stage.view().phase, "approach");
  return stage;
};

test("a casa para na tela, e a encomenda só pode ser entregue depois de destruir a trava", () => {
  const stage = reachHouse();
  const { house, drone } = stage.view();
  assert.ok(Math.abs(house.x - HOUSE_STOP) < 1.5, `casa em ${house.x}`);
  assert.ok(house.locked);
  const door = () => { drone.guard = 1; drone.x = house.x + DELIVERIES[0].door; drone.y = DROP_Y; return {}; };
  seconds(stage, 2, door);
  assert.equal(stage.view().delivered, 0);
  const lock = stage.view().objects.find((object) => object.type === "lock");
  lock.hp = 1;
  drone.x = 200;
  for (let i = 0; i < 6 / STEP && house.locked; i += 1) stage.tick({ fire: true, dy: Math.sign(lock.y - drone.y) });
  assert.equal(house.locked, false);
  drone.energy = 1;
  seconds(stage, 1.2, door);
  assert.equal(stage.view().delivered, 1);
  assert.equal(drone.energy, 3, "a entrega recarrega a bateria");
  seconds(stage, 3);
  assert.equal(stage.view().leg, 1);
});

test("a mina leva os vizinhos junto, a sucata se parte em duas e o caixote solta o item", () => {
  const stage = setup();
  seconds(stage, 2.6);
  const { drone } = stage.view();
  const put = (type, x, y, extra) => { const base = stage.view().objects[0]; stage.view().objects.push({ ...base, id: 900 + x + y, type, x, y, y0: y, vx: 0, vy: 0, r: OBJECTS[type].r, hp: OBJECTS[type].hp, maxHp: OBJECTS[type].hp, age: 0, seed: 0, item: null, ...extra }); };
  while (!stage.view().objects.length) stage.tick({});
  stage.view().objects.splice(1);
  stage.view().objects[0].x = 600;
  Object.assign(drone, { x: 100, y: 240, guard: 0 });
  put("mine", 250, 242, { hp: 1 });
  put("bit", 285, 200);
  put("scrap", 420, 242, { hp: 1 });
  put("crate", 470, 90, { hp: 1, item: "power" });
  seconds(stage, 0.6, { fire: true });
  assert.ok(!stage.view().objects.some((object) => object.type === "mine" || object.x === 285));
  seconds(stage, 0.8, { fire: true });
  assert.ok(!stage.view().objects.some((object) => object.type === "scrap" && object.maxHp === 5));
  drone.y = 90;
  seconds(stage, 1.2, { fire: true });
  assert.equal(stage.view().items[0]?.type, "power");
  const { power } = drone;
  drone.x = stage.view().items[0].x;
  seconds(stage, 0.3);
  assert.equal(drone.power, power + 1);
});

test("o pulso limpa as balas, gasta uma carga e só sai uma vez por aperto", () => {
  const stage = setup();
  seconds(stage, 3);
  const { drone } = stage.view();
  for (let i = 0; i < 6; i += 1) stage.view().bullets.push({ id: i, x: 300 + i * 20, y: 60, vx: 0, vy: 0, r: 5, kind: "bolt", age: 0 });
  seconds(stage, 1.5, { pulse: true });
  assert.equal(stage.view().bullets.length, 0);
  assert.equal(drone.pulses, 1);
});

test("o Gavião tem todos os golpes, a vida dele cai com tiros e a última casa não tem trava", () => {
  const seen = new Set();
  const stage = setup({ lives: 1 });
  for (let i = 0; i < 400 / STEP; i += 1) {
    const view = stage.view();
    view.drone.guard = 1;
    view.drone.alive = true;
    const { boss, phase, house, drone } = view;
    if (boss) { seen.add(boss.state); assert.ok(boss.hp <= BOSS_HP && boss.x > 60); }
    if (phase === "approach" && view.leg < 4) { const lock = view.objects.find((object) => object.type === "lock"); if (lock) lock.hp = Math.min(lock.hp, 1); }
    if (phase === "approach" && !house.locked) { drone.x = house.x + DELIVERIES[view.leg].door; drone.y = DROP_Y; }
    if (phase === "approach" && view.leg === 4) { assert.equal(house.locked, false); break; }
    // Atira devagar no chefe, para dar tempo de ver todos os golpes.
    const target = boss || view.objects.find((object) => object.type === "lock");
    stage.tick({ fire: Boolean(target) && (!boss || i % 40 === 0), dx: drone.x > 120 ? -1 : 0, dy: target ? Math.sign(Math.round((target.y - drone.y) / 8)) : 0 });
  }
  for (const state of ["enter", "rest", "fan", "laser", "suck", "dive", "down"]) assert.ok(seen.has(state), state);
});

test("as habilidades da mochila melhoram o drone, e nenhuma compra fica sem efeito", () => {
  const plain = JSON.stringify(droneLoadout());
  for (const { id } of CITY_ABILITIES) assert.notEqual(JSON.stringify(droneLoadout([id])), plain, id);
  assert.equal(droneLoadout().energy, MAX_ENERGY);
  assert.ok(droneLoadout(CITY_ABILITIES.map(({ id }) => id)).power <= MAX_POWER);
});

test("o roteiro só usa objetos e itens que existem, dentro da tela", () => {
  assert.equal(LEGS.length, DELIVERIES.length);
  for (const [at, type, y, { item } = {}] of LEGS.flat()) {
    assert.ok(OBJECTS[type] && at >= 0 && y > 40 && y < FIELD.ground, type);
    if (item) assert.ok(ITEMS.includes(item));
    assert.equal(Boolean(item), type === "crate", "todo caixote traz um item");
  }
  for (const { who } of DELIVERIES) assert.ok(LOOKS[who]);
});

test("dá para chegar até a Lila, e a missão tem todos os textos nas duas línguas", () => {
  assert.ok(isCityWalkable(CITY_COURIER.talk.x, CITY_COURIER.talk.y));
  assert.ok(CITY_BLOCKERS.some((box) => CITY_COURIER.x > box.x && CITY_COURIER.x < box.x + box.w && CITY_COURIER.y > box.y && CITY_COURIER.y < box.y + box.h));
  for (let x = CITY_COURIER.talk.x; x < 44 * 32; x += 8) assert.ok(isCityWalkable(x, CITY_COURIER.talk.y), `calçada livre em ${x}`);
  assert.ok(PLAYABLE_QUESTS.includes("side-6"));
  for (const words of [dictionaries.pt, dictionaries.en]) {
    for (const key of ["stage", "leg", "lock", "last", "boss", "bossdown", "delivered", "won", "lost"]) assert.ok(words[`campaign.droneBanner.${key}`] && words[`campaign.droneBannerSub.${key}`], key);
    for (const { who } of DELIVERIES) assert.ok(words[`campaign.droneThanks.${who}`] && words[`campaign.villager.${who}.Name`], who);
    for (const item of ITEMS) assert.ok(words[`campaign.droneItem.${item}`], item);
  }
});

test("não existe canto seguro na frente da trava: parado em qualquer altura, o drone apanha", () => {
  for (const y of [40, 100, 170, 230, 290]) {
    const stage = setup({ lives: 3 });
    for (let i = 0; i < 60 * 60 && stage.view().phase !== "approach"; i += 1) { stage.view().drone.guard = 1; stage.tick({}); }
    let hits = 0;
    for (let i = 0; i < 60 * 14; i += 1) { const { drone } = stage.view(); drone.y = y; const before = drone.energy; stage.tick({}); if (stage.view().drone.energy < before) hits += 1; }
    assert.ok(hits > 0, `altura ${y} é segura`);
  }
});
