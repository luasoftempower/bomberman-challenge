// A batalha final contra Krant: o duelo na cobertura, a perseguição de drones e o Titã na praia.
import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, TICK_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { BEATEN_SECONDS, DUEL_ATTACKS, DUEL_LAYOUT, DUEL_SPAWN, KRANT_HP, KRANT_SPAWN, createDuelStage, krantRage } from "../client/finale-duel-stage.js";
import { ESCORT, FIELD, FOES, MIDAS_HP, STEP, createChaseStage, midasRage } from "../client/finale-chase-stage.js";
import { BREAK_SECONDS, CANNON_SECONDS, DOOM_SECONDS, REBOOT_SECONDS, TITAN_ATTACKS, TITAN_HP, TITAN_LAYOUT, createTitanStage } from "../client/finale-titan-stage.js";
import { ITEMS } from "../client/drone-stage.js";

/** Sorteio repetível, para os testes darem sempre o mesmo resultado. */
const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const arena = (create, options = {}) => {
  const state = createMatch(1, [{ id: "hero", slot: 0, name: "Volt", kind: "human" }]);
  return { state, hero: state.players[0], stage: create(state, { random: seeded(), ...options }) };
};
const run = ({ stage }, seconds, input = {}) => {
  let outcome = null;
  for (let time = 0; time < seconds && !outcome; time += TICK_SECONDS) outcome = stage.tick(typeof input === "function" ? input() : input);
  return outcome;
};
const ready = (setup) => { run(setup, 2.5); assert.equal(setup.stage.fight.phase, "playing"); return setup; };
const at = ({ hero }, x, y) => Object.assign(hero, { x: (x + 0.5) * TILE_SIZE, y: (y + 0.5) * TILE_SIZE, moveTarget: null });
const immortal = ({ state, hero }) => { hero.invincibleUntilTick = state.tick + 100; };

test("as duas arenas têm o tamanho do tabuleiro e nascimentos livres", () => {
  for (const layout of [DUEL_LAYOUT, TITAN_LAYOUT]) { assert.equal(layout.length, BOARD_HEIGHT); for (const row of layout) assert.equal(row.length, BOARD_WIDTH); }
  for (const { x, y } of [DUEL_SPAWN, KRANT_SPAWN]) assert.equal(DUEL_LAYOUT[y][x], ".");
  assert.deepEqual([6, 4, 2].map(krantRage), [0, 1, 2]);
  assert.deepEqual([MIDAS_HP, MIDAS_HP / 2, 10].map(midasRage), [0, 1, 2]);
});

test("Krant duela de verdade: larga bombas, foge das próprias e usa todos os golpes", () => {
  const setup = ready(arena(createDuelStage)), { state, stage, hero } = setup, seen = new Set();
  let dropped = 0, last = 0;
  for (let time = 0; time < 120; time += TICK_SECONDS) {
    immortal(setup);
    if (Math.floor(time) % 6 === 0 && Math.abs(time % 1) < TICK_SECONDS) at(setup, [1, 6, 11, 6][Math.floor(time / 6) % 4], 9);
    assert.equal(stage.tick({}), null);
    if (state.nextBombId !== last) { dropped += 1; last = state.nextBombId; }
    seen.add(stage.boss.state);
    if (time > 60 && stage.boss.hp > 4) stage.boss.hp = 4; // na fúria aparece a investida
    const x = Math.floor(stage.boss.x / TILE_SIZE), y = Math.floor(stage.boss.y / TILE_SIZE);
    if (stage.boss.state !== "leap") assert.notEqual(state.grid[y * BOARD_WIDTH + x], "#", `parede em ${x},${y}`);
  }
  for (const name of ["walk", "wind", "call", "aim", "dash", "tired", "leap"]) assert.ok(seen.has(name), name);
  assert.ok(dropped > 15, `largou ${dropped} bombas`);
  assert.ok(stage.boss.hp >= 2, `sozinho ele só perdeu até ${stage.boss.hp}`);
  assert.ok(hero.alive);
});

test("sem fôlego, uma bomba do lado machuca Krant; na sexta ele cai e a fase acaba", () => {
  let beaten = 0;
  const setup = ready(arena(createDuelStage, { onBeaten: () => { beaten += 1; } })), { state, stage } = setup;
  let outcome = null;
  for (let hit = 1; hit <= KRANT_HP; hit += 1) {
    immortal(setup);
    Object.assign(stage.boss, { x: 6.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, state: "tired", time: 0, guard: 0, target: null });
    state.bombs = [{ id: 900 + hit, ownerId: "hero", x: 7, y: 5, fuse: 0.02, range: 2, remote: false, placedTick: 0, passThroughIds: [] }];
    outcome = run(setup, 0.1);
    assert.equal(stage.boss.hp, KRANT_HP - hit);
    if (hit < KRANT_HP) for (let i = 0; i < 100; i += 1) { immortal(setup); stage.tick({}); }
    if (hit < KRANT_HP) stage.boss.hp = KRANT_HP - hit;
  }
  assert.equal(outcome, null);
  assert.equal(beaten, 1);
  assert.equal(run(setup, BEATEN_SECONDS + 0.2), "win");
});

test("cair no duelo custa vidas, e a última encerra a tentativa", () => {
  const setup = ready(arena(createDuelStage, { lives: 2 })), { stage, hero } = setup;
  hero.alive = false;
  stage.tick({});
  assert.equal(stage.fight.lives, 1);
  assert.equal(run(setup, 1.8), null);
  assert.ok(hero.alive);
  hero.alive = false;
  stage.tick({});
  assert.equal(run(setup, 2), "defeat");
});

test("todo golpe do duelo termina e devolve a vez", () => {
  for (const kind of DUEL_ATTACKS) {
    const setup = ready(arena(createDuelStage)), { stage } = setup;
    stage.attack(kind);
    let back = false;
    for (let i = 0; i < 400 && !back; i += 1) { immortal(setup); stage.tick({}); back = stage.boss.state === "walk"; }
    assert.ok(back, kind);
  }
});

test("o punho preso na areia é o ponto fraco do Titã, e bloqueia a passagem enquanto está lá", () => {
  const setup = ready(arena(createTitanStage)), { state, stage } = setup;
  at(setup, 5, 6);
  stage.attack("fist");
  immortal(setup);
  while (stage.view().fists[0].state === "hover") { immortal(setup); stage.tick({}); }
  const fist = stage.view().fists[0];
  assert.ok(fist.tiles.length >= 4);
  assert.ok([...state.grid].filter((tile) => tile === "o").length >= fist.tiles.length - 1);
  state.blasts.push({ x: fist.tiles[0].x, y: fist.tiles[0].y, ttl: 0.3, ownerIds: ["hero"] });
  stage.tick({});
  assert.equal(stage.status.hp, TITAN_HP - 1);
  assert.ok(!state.grid.includes("o"), "o punho saiu e a areia ficou livre");
});

test("o Titã não pode ser vencido: ele religa, ignora as bombas e o canhão encerra a luta", () => {
  const events = [];
  const setup = ready(arena(createTitanStage, { onBreak: () => events.push("break"), onReboot: () => events.push("reboot"), onCannon: () => events.push("cannon"), onClang: () => events.push("clang") })), { state, stage, hero } = setup;
  for (let hit = 0; hit < TITAN_HP; hit += 1) {
    at(setup, 6, 7);
    if (!stage.view().fists.length) stage.attack("fist");
    for (let i = 0; i < 400 && stage.view().fists.at(-1)?.state !== "stuck"; i += 1) { immortal(setup); stage.tick({}); if (!stage.view().fists.length) stage.attack("fist"); }
    const { tiles } = stage.view().fists.find((fist) => fist.state === "stuck");
    state.blasts.push({ ...tiles[0], ttl: 0.3, ownerIds: ["hero"] });
    immortal(setup);
    stage.tick({});
    state.blasts = [];
  }
  assert.equal(stage.status.act, "break");
  let outcome = null, time = 0, falls = 0;
  while (!outcome && time < 60) {
    outcome = stage.tick({}); time += TICK_SECONDS;
    const stuck = stage.view().fists.find((fist) => fist.state === "stuck");
    if (stuck && !stuck.clang) state.blasts.push({ ...stuck.tiles[0], ttl: 0.3, ownerIds: ["hero"] });
    if (Math.floor(time * 4) % 9 === 0) { hero.invincibleUntilTick = 0; hero.alive = false; falls += 1; }
  }
  assert.equal(outcome, "win");
  assert.ok(falls > 3 && stage.fight.lives === 1, "na resistência as quedas não custam vida");
  assert.ok(time > BREAK_SECONDS + REBOOT_SECONDS + DOOM_SECONDS + CANNON_SECONDS - 1, `durou ${time.toFixed(1)} s`);
  assert.deepEqual([...new Set(events)], ["break", "reboot", "clang", "cannon"]);
});

test("todo golpe do Titã deixa uma saída", () => {
  for (const kind of TITAN_ATTACKS) {
    const setup = ready(arena(createTitanStage)), { stage } = setup;
    stage.attack(kind);
    for (let i = 0; i < 500 && stage.busy; i += 1) {
      immortal(setup);
      const { eyes, quake } = stage.view();
      if (eyes) assert.ok(eyes.columns.length < BOARD_WIDTH - 2);
      if (quake) for (let k = 1; k < quake.waves.length; k += 1) assert.ok(Math.abs(quake.waves[k].gap - quake.waves[k - 1].gap) <= 4);
      stage.tick({});
    }
    assert.ok(!stage.busy || stage.view().fists.length < 3, kind);
  }
});

/** Piloto automático: alinha com o alvo, atira sem parar e foge do que está perto. */
function pilot({ drone, foes, bullets, boss, phase }) {
  const threat = [...bullets, ...foes].filter((o) => o.x > drone.x - 16 && Math.abs(o.x - drone.x) < 78 && Math.abs(o.y - drone.y) < 32).sort((a, b) => Math.abs(a.x - drone.x) - Math.abs(b.x - drone.x))[0];
  let goal = phase === "boss" ? boss.y : foes.filter((o) => o.x > drone.x + 30).sort((a, b) => a.x - b.x)[0]?.y ?? 170;
  if (threat) goal = drone.y + (threat.y > drone.y ? -90 : 90) * (drone.y < 80 || drone.y > 262 ? -1 : 1);
  if (boss.state === "beam" && boss.time > 0.9) goal = boss.beamY > 170 ? 62 : 286;
  if (boss.state === "ram" && boss.time > 0.7) goal = boss.y > 170 ? 60 : 286;
  const dy = goal - drone.y;
  return { dx: drone.x > 130 ? -1 : drone.x < 100 ? 1 : 0, dy: Math.abs(dy) > 6 ? Math.sign(dy) : 0, fire: true, pulse: drone.energy === 1 };
}

test("um piloto que atira e desvia passa pela escolta e derruba o Midas", () => {
  const events = [], stage = createChaseStage({ random: seeded(), lives: 3, onBoss: () => events.push("boss"), onRage: () => events.push("rage"), onBossDown: () => events.push("down") });
  let outcome = null, time = 0;
  while (!outcome && time < 300) { outcome = stage.tick(pilot(stage.view())); time += STEP; }
  assert.equal(outcome, "win", `parou em ${stage.view().phase} com ${stage.view().boss.hp} aos ${time.toFixed(0)} s`);
  assert.deepEqual(events, ["boss", "rage", "rage", "down"]);
  assert.ok(time > 45 && time < 200, `duração ${time.toFixed(0)} s`);
});

test("parado, o drone perde; e o Midas mostra todos os golpes", () => {
  const still = createChaseStage({ random: seeded(), lives: 1 });
  let outcome = null, time = 0;
  while (!outcome && time < 300) { outcome = still.tick({}); time += STEP; }
  assert.equal(outcome, "defeat");
  const stage = createChaseStage({ random: seeded(3) }), seen = new Set();
  for (time = 0; time < 170; time += STEP) {
    const { drone, boss, phase } = stage.view();
    drone.guard = 1; seen.add(boss.state);
    if (phase === "boss" && time > 60 && boss.hp > MIDAS_HP * 0.6) stage.damageBoss(boss.hp - MIDAS_HP * 0.6);
    if (phase === "boss" && time > 110 && boss.hp > MIDAS_HP * 0.3) stage.damageBoss(boss.hp - MIDAS_HP * 0.3);
    stage.tick({ fire: false });
    assert.ok(boss.x > 40 && boss.y > 40 && boss.y < FIELD.h);
  }
  for (const name of ["flee", "enter", "rest", "coins", "rockets", "beam", "bags", "ram"]) assert.ok(seen.has(name), name);
});

test("a escolta só usa inimigos e itens que existem", () => {
  for (const [at, type, y, { item } = {}] of ESCORT) { assert.ok(FOES[type] && at >= 0 && y > 40 && y < 300, type); if (item) assert.ok(ITEMS.includes(item)); }
});
