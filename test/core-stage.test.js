import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, FUSE_SECONDS, TILE_SIZE } from "../shared/constants.js";
import {
  ARRIVE_SECONDS, AWAKEN_SECONDS, BEAM_WARN_SECONDS, BOSS_HP, BOSS_LEVELS, CALM_SECONDS, CIRCUITS, CORE_ACTS, DISCHARGE_SECONDS, DISCHARGE_WARN_SECONDS, DIVE_SECONDS,
  HATCH, LEECHES, RODS, ROD_BURNT_SECONDS, SABOTAGE_SECONDS, beamLength, createCoreGrid, createCoreStage, turnMask, turnsLeft,
} from "../client/core-stage.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
function setup({ act = 0, lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const stage = createCoreStage(state, { random, lives, startAct: act });
  return { state, stage, player: state.players[0] };
}
const run = (stage, seconds, input = idle) => {
  let outcome = null;
  for (let i = 0; i < seconds * 40 && !outcome; i += 1) outcome = stage.tick(input);
  return outcome;
};
const place = (thing, x, y) => { thing.x = (x + 0.5) * TILE_SIZE; thing.y = (y + 0.5) * TILE_SIZE; thing.moveTarget = null; thing.target = null; };
const at = ({ x, y }) => [Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE)];
const blast = (state, x, y) => state.blasts.push({ x, y, ttl: BLAST_SECONDS, ownerIds: ["p1"] });
const bomb = (state, id, x, y, fuse = 0) => state.bombs.push({ id, ownerId: "p1", x, y, fuse, range: 2, passThroughIds: [] });
const start = (game) => { run(game.stage, 2.1); assert.equal(game.stage.phase, "playing"); game.stage.foes.length = 0; };
const immortal = ({ player }) => { player.invincibleUntilTick = 1e9; };
const toBoss = () => {
  const game = setup({ act: 2 });
  run(game.stage, 2.1 + AWAKEN_SECONDS);
  assert.ok(game.stage.boss.active);
  return game;
};
/** Fecha um circuito pondo bombas em cima das placas viradas. */
const solve = (game, index) => {
  const circuit = game.stage.circuits[index];
  for (const tile of circuit.tiles) while (turnsLeft(tile)) { game.stage.foes.length = 0; bomb(game.state, 100, tile.x, tile.y); game.stage.tick(idle); game.state.blasts = []; }
};

test("todas as casas são alcançáveis e dá para fugir da primeira bomba", () => {
  for (const { id, layout, spawn, foes } of CORE_ACTS) {
    const reach = (tiles) => {
      const seen = new Set([`${spawn.x},${spawn.y}`]), queue = [[spawn.x, spawn.y]];
      while (queue.length) {
        const [x, y] = queue.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const key = `${x + dx},${y + dy}`;
          if (seen.has(key) || !tiles.includes(layout[y + dy]?.[x + dx] || "#")) continue;
          seen.add(key); queue.push([x + dx, y + dy]);
        }
      }
      return seen;
    };
    const all = reach(".o"), open = reach(".");
    layout.forEach((row, y) => [...row].forEach((cell, x) => { if (".o".includes(cell)) assert.ok(all.has(`${x},${y}`), `${id} ${x},${y}`); }));
    assert.ok([...open].some((key) => { const [x, y] = key.split(",").map(Number); return x !== spawn.x && y !== spawn.y && Math.abs(x - spawn.x) + Math.abs(y - spawn.y) <= 4; }), id);
    for (const [, x, y] of foes) { assert.equal(layout[y][x], ".", `${id} ${x},${y}`); assert.ok(Math.abs(x - spawn.x) + Math.abs(y - spawn.y) >= 5, `${id} ${x},${y}`); }
  }
  for (const { x, y } of LEECHES) assert.equal(CORE_ACTS[1].layout[y][x], "L");
  for (const { x, y } of RODS) assert.equal(CORE_ACTS[1].layout[y][x], "T");
});

test("os circuitos vão da bobina ao para-raios, sem se cruzar, e cada um tem três placas viradas", () => {
  const { layout } = CORE_ACTS[0], used = new Set();
  for (const { tiles, rod, from } of CIRCUITS) {
    assert.equal(layout[from.y][from.x], "K");
    assert.equal(layout[rod.y][rod.x], "G");
    for (const { x, y } of tiles) { assert.ok(".o".includes(layout[y][x]), `${x},${y}`); assert.ok(!used.has(`${x},${y}`)); used.add(`${x},${y}`); }
    const plates = tiles.filter((tile) => tile.plate);
    assert.equal(plates.length, 3);
    for (const { goal, need, straight } of plates) {
      const mask = turnMask(goal, -need);
      assert.notEqual(mask, goal);
      assert.equal(turnsLeft({ mask, goal }), need);
      if (straight) assert.equal(need, 1);
    }
  }
  assert.equal(turnMask(1, 4), 1);
  assert.equal(turnMask(8), 1);
});

test("dá para fugir da bomba posta em qualquer placa, ao lado de cada sanguessuga e de cada para-raios", () => {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const check = (grid, x, y, label) => {
    const at = (a, b) => grid[b * 13 + a], hot = new Set([`${x},${y}`]);
    for (const [dx, dy] of dirs) for (let r = 1; r <= 2 && at(x + dx * r, y + dy * r) === "."; r += 1) hot.add(`${x + dx * r},${y + dy * r}`);
    let queue = [[x, y]]; const seen = new Set([`${x},${y}`]);
    // 1,95 s de pavio a 2,8 casas por segundo: até 4 casas com folga.
    for (let step = 0; step < 4; step += 1) queue = queue.flatMap(([a, b]) => dirs.map(([dx, dy]) => [a + dx, b + dy]).filter(([c, d]) => at(c, d) === "." && !seen.has(`${c},${d}`) && seen.add(`${c},${d}`)));
    assert.ok([...seen].some((key) => !hot.has(key)), label);
  };
  /** Dá para chegar ali sem quebrar nada? (Quebrada uma caixa, abre-se junto a rota de fuga.) */
  const reachable = (grid, { x, y }) => {
    const seen = new Set([`${x},${y}`]), queue = [[x, y]];
    while (queue.length) { const [a, b] = queue.pop(); for (const [dx, dy] of dirs) { const key = `${a + dx},${b + dy}`; if (grid[(b + dy) * 13 + a + dx] === "." && !seen.has(key)) { seen.add(key); queue.push([a + dx, b + dy]); } } }
    return seen;
  };
  const square = createCoreGrid(0), heart = createCoreGrid(1), open = heart.replaceAll("o", ".");
  for (const { tiles } of CIRCUITS) for (const tile of tiles) if (tile.plate) { assert.equal(square[tile.y * 13 + tile.x], ".", "placa nunca fica debaixo de caixa"); check(square, tile.x, tile.y, `placa ${tile.x},${tile.y}`); }
  for (const [grid, spots] of [[heart, LEECHES], [open, RODS]]) for (const { x, y } of spots) for (const [dx, dy] of dirs) if (reachable(grid, CORE_ACTS[1].spawn).has(`${x + dx},${y + dy}`)) check(grid, x + dx, y + dy, `${x + dx},${y + dy}`);
});

test("só a bomba em cima da placa gira; circuito fechado descarrega, dá choque e alivia a carga", () => {
  const game = setup();
  start(game);
  immortal(game);
  const { state, stage, player } = game, [circuit] = stage.circuits, plate = circuit.tiles.find((tile) => tile.plate), { mask } = plate;
  bomb(state, 5, plate.x - 1, plate.y);
  stage.tick(idle);
  assert.equal(plate.mask, mask, "a explosão do lado não gira");
  state.blasts = [];
  bomb(state, 6, plate.x, plate.y);
  stage.tick(idle);
  assert.equal(plate.mask, turnMask(mask));
  solve(game, 0);
  assert.equal(circuit.state, "warn");
  stage.charge = 0.6;
  run(stage, DISCHARGE_WARN_SECONDS + 0.1);
  assert.equal(circuit.state, "fire");
  player.invincibleUntilTick = 0;
  place(player, 7, 3);
  assert.ok(stage.suit);
  stage.tick(idle);
  assert.ok(player.alive && !stage.suit, "o traje segura o choque");
  run(stage, DISCHARGE_SECONDS + 0.1);
  assert.equal(circuit.state, "done");
  assert.ok(stage.charge < 0.3);
});

test("o Sabotador desvira uma placa certa, e uma bomba acaba com ele", () => {
  const game = setup();
  start(game);
  immortal(game);
  const { state, stage, player } = game, tile = stage.circuits[1].tiles.find((entry) => entry.plate);
  bomb(state, 5, tile.x, tile.y);
  stage.tick(idle);
  state.blasts = [];
  assert.equal(turnsLeft(tile), 0);
  place(player, 1, 4);
  stage.foes.push({ id: 90, type: "saboteur", x: 0, y: 0, dir: { x: 0, y: 1 }, target: null, alive: true, state: "walk", time: 0, clock: 0, rest: 0 });
  const [foe] = stage.foes;
  place(foe, 8, 5);
  run(stage, 1.2);
  assert.equal(foe.state, "work");
  run(stage, SABOTAGE_SECONDS);
  assert.equal(turnsLeft(tile), 1);
  blast(state, ...at(foe));
  stage.tick(idle);
  assert.equal(foe.alive, false);
});

test("com a carga cheia vem o surto: parado leva o raio, andando não, e a carga cai", () => {
  for (const moves of [false, true]) {
    const game = setup();
    start(game);
    const { stage, player } = game;
    place(player, 6, 7);
    stage.charge = 0.9999;
    stage.tick(idle); stage.tick(idle);
    assert.ok(stage.surging);
    for (let i = 0; i < 80 && !stage.strikes.length; i += 1) stage.tick(idle);
    stage.strikes[0].tiles = stage.strikes[0].tiles.slice(0, 1);
    assert.deepEqual(at(stage.strikes[0].tiles.map(({ x, y }) => ({ x: x * 40, y: y * 40 }))[0]), [6, 7]);
    run(stage, 1.05, moves ? { ...idle, dx: -1 } : idle);
    assert.equal(stage.suit, moves);
    immortal(game);
    run(stage, 6);
    assert.ok(!stage.surging && stage.charge < 0.6);
  }
});

test("quatro circuitos abrem a escotilha, e entrar nela leva para dentro da bobina", () => {
  const game = setup();
  start(game);
  immortal(game);
  const { state, stage, player } = game;
  for (let i = 0; i < 4; i += 1) { assert.ok(!stage.hatch); solve(game, i); run(stage, DISCHARGE_WARN_SECONDS + DISCHARGE_SECONDS + 0.2); }
  assert.ok(stage.hatch);
  assert.equal(state.grid[HATCH.y * 13 + HATCH.x], ".");
  place(player, 6, 7);
  run(stage, 0.6, { ...idle, dy: -1 });
  assert.equal(stage.phase, "dive");
  run(stage, DIVE_SECONDS + ARRIVE_SECONDS + 0.1);
  assert.equal(stage.act, 1);
  assert.equal(stage.phase, "playing");
  assert.deepEqual(at(player), [3, 9]);
});

test("o raio do coração para nas colunas e nas caixas, avisa antes de ligar e machuca", () => {
  const grid = createCoreGrid(1);
  assert.ok(beamLength(grid, Math.PI * 1.25) < 110, "a coluna segura o raio");
  assert.ok(beamLength(grid, 0) > 180, "sem nada no caminho, ele vai até a parede");
  assert.ok(beamLength(grid, -Math.PI / 2) < 110, "a caixa também");
  assert.ok(beamLength(grid.replaceAll("o", "."), -Math.PI / 2) > 125, "sem a caixa ele passa");
  const game = setup({ act: 1 });
  start(game);
  const { stage, player } = game;
  assert.ok(stage.view().beams.every((beam) => !beam.on));
  immortal(game);
  run(stage, BEAM_WARN_SECONDS + 0.1);
  assert.ok(stage.view().beams.every((beam) => beam.on));
  player.invincibleUntilTick = 0;
  let caught = false;
  for (let i = 0; i < 40 * 22 && !caught; i += 1) { stage.foes.length = 0; stage.strikes.length = 0; stage.charge = 0; place(player, 9, 4); stage.tick(idle); caught = !stage.suit; }
  assert.ok(caught, "parado no aberto, o ponteiro alcança");
});

test("as sanguessugas caem com duas bombas cada; a última acorda o Sobrecarregador", () => {
  const game = setup({ act: 1 });
  start(game);
  immortal(game);
  const { state, stage } = game;
  stage.leeches.forEach((leech, index) => {
    const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [leech.x + dx, leech.y + dy]).find(([x, y]) => state.grid[y * 13 + x] === ".");
    const { dir } = stage.beams;
    for (let hit = 1; hit <= 2; hit += 1) {
      assert.equal(leech.hp, 3 - hit);
      blast(state, ...side);
      run(stage, 0.45);
      state.blasts = [];
      if (hit === 1) { assert.equal(leech.hp, 1, "a mesma explosão não conta duas vezes"); run(stage, 0.4); }
    }
    assert.equal(leech.hp, 0);
    if (index < 3) { assert.equal(stage.beams.dir, -dir); assert.equal(state.grid[leech.y * 13 + leech.x], "."); }
  });
  assert.equal(stage.phase, "awaken");
  run(stage, AWAKEN_SECONDS);
  assert.ok(stage.boss.active);
  assert.ok(!state.grid.includes("o"));
});

test("a blindagem só cai se ele disparar com um para-raios armado, e o para-raios usado queima", () => {
  const game = toBoss();
  immortal(game);
  const { state, stage, player } = game, { boss, rods } = stage;
  blast(state, ...at(boss));
  stage.tick(idle);
  assert.equal(boss.hp, BOSS_HP);
  for (let hit = 1; hit <= BOSS_HP; hit += 1) {
    immortal(game);
    stage.foes.length = 0; state.blasts = []; state.bombs = [];
    run(stage, 0.7);
    const rod = rods[hit - 1];
    place(player, 6, 8);
    blast(state, rod.x, rod.y + 1);
    stage.tick(idle);
    state.blasts = [];
    assert.equal(rod.state, "armed");
    for (let i = 0; i < 400 && boss.state !== "short"; i += 1) stage.tick(idle);
    assert.equal(boss.state, "short");
    assert.equal(rod.state, "burnt");
    blast(state, rod.x, rod.y + 1);
    stage.tick(idle);
    assert.equal(rod.state, "burnt", "queimado não arma");
    state.blasts = [];
    blast(state, ...at(boss));
    stage.tick(idle);
    assert.equal(boss.hp, BOSS_HP - hit);
  }
  assert.equal(stage.phase, "calm");
  assert.equal(run(stage, CALM_SECONDS + 0.2), "win");
  for (const { short } of BOSS_LEVELS) assert.ok(short > FUSE_SECONDS + 2, "dá tempo de chegar e pôr a bomba");
  assert.ok(ROD_BURNT_SECONDS > 5);
});

test("sem para-raios o disparo cai em cruz onde o jogador está, com aviso", () => {
  const game = toBoss();
  const { stage, player } = game;
  immortal(game);
  for (let i = 0; i < 400 && stage.boss.state !== "fire"; i += 1) { place(player, 1, 9); stage.tick(idle); }
  const [strike] = stage.strikes;
  assert.ok(strike && !strike.hit);
  assert.ok(strike.tiles.every(({ x, y }) => x === 1 || y === 9));
  // Um passo para fora da linha e da coluna basta.
  assert.ok(!strike.tiles.some(({ x, y }) => x === 3 && y === 8));
});

test("a queda recomeça o mesmo ato com o traje de volta; sem vidas, a missão acaba", () => {
  const game = setup({ lives: 2 });
  start(game);
  const { stage, player } = game;
  solve(game, 0);
  const fall = () => { for (let i = 0; i < 2; i += 1) { player.invincibleUntilTick = 0; player.alive = false; stage.tick(idle); } };
  fall();
  assert.equal(stage.phase, "dead");
  run(stage, 1.8);
  assert.equal(stage.phase, "playing");
  assert.ok(stage.suit);
  assert.notEqual(stage.circuits[0].state, "open", "o que já foi feito fica feito");
  assert.deepEqual(at(player), [6, 9]);
  fall();
  assert.equal(run(stage, 2), "defeat");
});

test("partidas longas com ações ao acaso não quebram nenhum ato", () => {
  let seed = 31;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const act of [0, 1, 2]) for (let match = 0; match < 4; match += 1) {
    const game = setup({ act, random, lives: 999 });
    let input = idle;
    for (let i = 0; i < 40 * 90; i += 1) {
      if (i % 12 === 0) { const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]][Math.floor(random() * 5)]; input = { ...idle, dx, dy, drop: random() < 0.25 }; }
      if (game.stage.tick(input)) break;
      const [px, py] = at(game.player);
      assert.equal(game.state.grid[py * 13 + px], ".", `ato ${act} jogador ${px},${py} ${game.stage.phase}`);
      for (const thing of [...game.stage.foes, ...(game.stage.boss.active ? [game.stage.boss] : [])]) {
        const [x, y] = at(thing);
        assert.ok(Number.isFinite(thing.x) && game.state.grid[y * 13 + x] === ".", `ato ${act} ${thing.type || "chefe"} ${x},${y}`);
      }
      game.stage.view();
    }
  }
});
