import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { CAT_LAYOUT, CAT_LINES, CAT_PERCHES, CAT_RATS, PETS_TOTAL, createCatStage, dischargeTiles } from "../client/cat-stage.js";
import { CITY_CAT_LADY, CITY_CAT_POLES, catPoleApproach, isCityWalkable } from "../client/city-map.js";

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
const progress = await import("../client/campaign-progress.js");
const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };

function setup({ lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const lost = [];
  const stage = createCatStage(state, { random, lives, onLifeLost: (left) => lost.push(left) });
  return { state, stage, lost, player: state.players[0] };
}
const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};
const place = (player, x, y) => { player.x = (x + 0.5) * TILE_SIZE; player.y = (y + 0.5) * TILE_SIZE; player.moveTarget = null; };
const breakFuse = (state, { fuse }) => {
  const cells = [...state.grid];
  cells[fuse.y * 13 + fuse.x] = ".";
  state.grid = cells.join("");
};
const toActTwo = ({ state, stage }) => { run(stage, 2.1); stage.lines.forEach((line) => breakFuse(state, line)); run(stage, 2.6); };

test("os cabos são contínuos, livres e terminam num disjuntor", () => {
  assert.ok(CAT_LAYOUT.every((row) => row.length === 13));
  for (const { path, fuse } of CAT_LINES) {
    assert.equal(CAT_LAYOUT[fuse.y][fuse.x], "F");
    [...path, fuse].reduce((a, b) => { assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1); return b; });
    for (const { x, y } of path) assert.equal(CAT_LAYOUT[y][x], ".");
  }
  for (const rat of CAT_RATS) assert.equal(CAT_LAYOUT[rat.y][rat.x], ".");
  for (const perch of CAT_PERCHES) assert.equal(CAT_LAYOUT[perch.y][perch.x], "#");
});

test("nenhum rato alcança o canto do jogador antes de ele abrir caminho", () => {
  const seen = new Set(["1,1"]), queue = [[1, 1]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || CAT_LAYOUT[y + dy][x + dx] !== ".") continue;
      seen.add(key); queue.push([x + dx, y + dy]);
    }
  }
  assert.ok(CAT_RATS.every((rat) => !seen.has(`${rat.x},${rat.y}`)));
  assert.ok(seen.has("1,3"), "há espaço para fugir da própria bomba");
});

test("com os disjuntores abertos, dá para chegar perto de todos os isoladores", () => {
  const seen = new Set(["1,1"]), queue = [[1, 1]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || !".F".includes(CAT_LAYOUT[y + dy][x + dx])) continue;
      seen.add(key); queue.push([x + dx, y + dy]);
    }
  }
  for (const { x, y } of CAT_PERCHES) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${x + dx},${y + dy}`)), `${x},${y}`);
});

test("o cabo avisa antes e o pulso derruba quem está em cima dele", () => {
  const { stage, player, lost } = setup();
  run(stage, 2.1);
  stage.rats.forEach((rat) => { rat.alive = false; });
  place(player, 4, 3);
  let warned = false;
  for (let i = 0; i < 200 && player.alive; i += 1) { stage.tick(idle); warned ||= stage.view().lines[0].warn > 0; }
  assert.ok(warned);
  assert.equal(player.alive, false);
  assert.deepEqual(lost, [2]);
});

test("quebrar os quatro disjuntores causa o apagão, espanta os ratos e solta o gato", () => {
  const game = setup();
  run(game.stage, 2.1);
  assert.equal(game.stage.cat.state, "trapped");
  game.stage.lines.slice(0, 3).forEach((line) => breakFuse(game.state, line));
  run(game.stage, 0.1);
  assert.equal(game.stage.phase, "playing");
  breakFuse(game.state, game.stage.lines[3]);
  run(game.stage, 0.1);
  assert.equal(game.stage.phase, "blackout");
  assert.ok(game.stage.rats.every((rat) => rat.fled));
  run(game.stage, 2.5);
  assert.equal(game.stage.act, 2);
  assert.equal(game.stage.cat.state, "hop");
});

test("a descarga pega quem fica perto do gato arrepiado, e bombas só o assustam", () => {
  const game = setup();
  toActTwo(game);
  const { cat } = game.stage;
  Object.assign(cat, { state: "charge", time: 0, perch: { x: 2, y: 2 }, wave: 0 });
  game.player.invincibleUntilTick = 0;
  place(game.player, 1, 2);
  assert.ok(dischargeTiles(game.state.grid, cat.perch).some((tile) => tile.x === 1 && tile.y === 2));
  run(game.stage, 1.6);
  assert.equal(game.player.alive, false);

  const other = setup();
  toActTwo(other);
  Object.assign(other.stage.cat, { state: "tired", time: 0, perch: { x: 10, y: 8 } });
  other.state.blasts.push({ x: 9, y: 8, ttl: BLAST_SECONDS, ownerIds: ["p1"] });
  other.stage.tick(idle);
  assert.equal(other.stage.cat.state, "hop");
  assert.equal(other.stage.cat.pets, 0);
});

test("três carinhos com o gato cansado concluem a missão", () => {
  const game = setup();
  toActTwo(game);
  let outcome = null;
  for (let i = 0; i < PETS_TOTAL; i += 1) {
    Object.assign(game.stage.cat, { state: "tired", time: 0, petting: 0, perch: { x: 2, y: 2 } });
    place(game.player, 1, 2);
    outcome = run(game.stage, 0.8);
    assert.equal(game.stage.cat.pets, i + 1);
  }
  assert.equal(game.stage.phase, "freed");
  assert.equal(outcome || run(game.stage, 4), "win");
});

test("a descarga solta bolinhas de estática que nascem inofensivas e depois dão choque", () => {
  const game = setup();
  toActTwo(game);
  place(game.player, 11, 9);
  Object.assign(game.stage.cat, { state: "charge", time: 0, perch: { x: 2, y: 2 }, wave: 0 });
  for (let i = 0; i < 120 && !game.stage.orbs.length; i += 1) game.stage.tick(idle);
  assert.equal(game.stage.orbs.length, 1);
  const orb = game.stage.orbs[0];
  game.player.invincibleUntilTick = 0;
  Object.assign(game.player, { x: orb.x, y: orb.y, moveTarget: null });
  game.stage.tick(idle);
  assert.ok(game.player.alive);
  orb.age = 1;
  game.stage.tick(idle);
  assert.equal(game.player.alive, false);
});

test("sem vidas compradas, a primeira queda encerra a missão", () => {
  const { stage, player, lost } = setup({ lives: 1 });
  run(stage, 2.1);
  player.alive = false;
  stage.tick(idle);
  assert.equal(run(stage, 2), "defeat");
  assert.deepEqual(lost, []);
});

test("dá para chegar à Dona Celeste e ao pé de todos os postes do gato", () => {
  assert.ok(CITY_CAT_POLES.length >= 12);
  assert.ok(isCityWalkable(CITY_CAT_LADY.x, CITY_CAT_LADY.y + 50));
  for (const pole of CITY_CAT_POLES) {
    const spot = catPoleApproach(pole);
    assert.ok(isCityWalkable(spot.x, spot.y), JSON.stringify(pole));
  }
});

test("aceitar sorteia um poste, que fica salvo até o resgate; a recompensa é paga uma vez", () => {
  progress.resetCampaignProgress();
  assert.equal(progress.getCampaignProgress().catPole, -1);
  assert.equal(progress.acceptCatQuest(() => 0.999), CITY_CAT_POLES.length - 1);
  assert.equal(progress.acceptCatQuest(() => 0), CITY_CAT_POLES.length - 1);
  assert.equal(progress.completeCatQuest(), 120);
  assert.equal(progress.getCampaignProgress().catPole, -1);
  assert.equal(progress.acceptCatQuest(() => 0), 0);
  assert.equal(progress.completeCatQuest(), 0);
  assert.equal(progress.getCampaignProgress().coins, 120);
});
