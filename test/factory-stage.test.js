import test from "node:test";
import assert from "node:assert/strict";
import { createMatch } from "../shared/sim.js";
import { BLAST_SECONDS, TILE_SIZE } from "../shared/constants.js";
import {
  AIM_SECONDS, ARRIVE_SECONDS, AWAKEN_SECONDS, BELT, BOSS_HP, BOSS_LEVELS, DOWN_SECONDS, FACTORY_ACTS, FREED_SECONDS, GATE, HACK_SECONDS, MACHINES, MAX_ALLIES, OPEN_SECONDS,
  PRESSES, PRESS_WARN_SECONDS, QUEEN_DOWN_SECONDS, RIDE_SECONDS, SWARM_SECONDS, TANKS_TOTAL, TANK_STUN_SECONDS, besideMachine, createFactoryGrid, createFactoryStage, inPress,
} from "../client/factory-stage.js";

const idle = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function setup({ act = 0, lives = 3, random = () => 0.5 } = {}) {
  const state = createMatch(7, [{ id: "p1", slot: 0, name: "P1", kind: "human" }]);
  const stage = createFactoryStage(state, { random, lives, startAct: act });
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
const foe = (type, x, y, extra = {}) => ({ id: 900 + x * 20 + y, type, x: (x + 0.5) * TILE_SIZE, y: (y + 0.5) * TILE_SIZE, dir: { x: 0, y: 1 }, target: null, alive: true, state: "walk", time: 0, cool: 0, rest: 9, calm: 0, crushed: false, ...extra });
const ally = (n) => ({ id: 700 + n, type: "scout", x: 100, y: 100, state: "follow", time: 0, machine: null, from: null });
const toBoss = () => {
  const game = setup({ act: 2 });
  run(game.stage, 2.1 + AWAKEN_SECONDS);
  assert.ok(game.stage.boss.active);
  return game;
};
/** Abre e quebra uma máquina, sem depender de o jogador chegar lá. */
const breakMachine = (game, index) => {
  const { stage, state } = game, machine = stage.machines[index];
  if (!stage.allyCount) stage.allies.push(ally(index));
  machine.open = 5;
  while (machine.hp > 0) { blast(state, machine.x + 1, machine.y === 8 ? 9 : 1); stage.tick(idle); state.blasts = []; run(stage, 0.6); stage.foes.length = 0; }
};

test("todas as casas são alcançáveis e dá para fugir da primeira bomba", () => {
  for (const { id, layout, spawn, foes } of FACTORY_ACTS) {
    const reach = (tiles) => {
      const seen = new Set([`${spawn.x},${spawn.y}`]), queue = [[spawn.x, spawn.y]];
      while (queue.length) {
        const [x, y] = queue.pop();
        for (const [dx, dy] of dirs) {
          const key = `${x + dx},${y + dy}`;
          if (seen.has(key) || !tiles.includes(layout[y + dy]?.[x + dx] || "#")) continue;
          seen.add(key); queue.push([x + dx, y + dy]);
        }
      }
      return seen;
    };
    const all = reach(".Po"), open = reach(".P");
    layout.forEach((row, y) => [...row].forEach((cell, x) => { if (".oP".includes(cell)) assert.ok(all.has(`${x},${y}`), `${id} ${x},${y}`); }));
    assert.ok([...open].some((key) => { const [x, y] = key.split(",").map(Number); return x !== spawn.x && y !== spawn.y && Math.abs(x - spawn.x) + Math.abs(y - spawn.y) <= 4; }), id);
    for (const [, x, y] of foes) { assert.equal(layout[y][x], ".", `${id} ${x},${y}`); assert.ok(Math.abs(x - spawn.x) + Math.abs(y - spawn.y) >= 5, `${id} ${x},${y}`); }
  }
  for (const { x, y } of MACHINES) for (let i = 0; i < 3; i += 1) assert.equal(FACTORY_ACTS[0].layout[y][x + i], "M");
  for (let x = BELT.from; x <= BELT.to; x += 1) assert.equal(FACTORY_ACTS[0].layout[BELT.y][x], ".");
  const plates = FACTORY_ACTS[1].layout.join("").split("P").length - 1;
  assert.equal(PRESSES.reduce((sum, press) => sum + press.w * press.h, 0), plates);
  for (const press of PRESSES) for (let x = press.x; x < press.x + press.w; x += 1) for (let y = press.y; y < press.y + press.h; y += 1) assert.equal(FACTORY_ACTS[1].layout[y][x], "P");
});

test("dá para fugir da bomba posta ao lado de cada máquina, em cada chapa e em qualquer casa do hangar", () => {
  const check = (grid, x, y, label) => {
    const cell = (a, b) => grid[b * 13 + a], hot = new Set([`${x},${y}`]);
    for (const [dx, dy] of dirs) for (let r = 1; r <= 2 && cell(x + dx * r, y + dy * r) === "."; r += 1) hot.add(`${x + dx * r},${y + dy * r}`);
    let queue = [[x, y]]; const seen = new Set([`${x},${y}`]);
    for (let step = 0; step < 4; step += 1) queue = queue.flatMap(([a, b]) => dirs.map(([dx, dy]) => [a + dx, b + dy]).filter(([c, d]) => cell(c, d) === "." && !seen.has(`${c},${d}`) && seen.add(`${c},${d}`)));
    assert.ok([...seen].some((key) => !hot.has(key)), label);
  };
  const reachable = (grid, { x, y }) => {
    const seen = new Set([`${x},${y}`]), queue = [[x, y]];
    while (queue.length) { const [a, b] = queue.pop(); for (const [dx, dy] of dirs) { const key = `${a + dx},${b + dy}`; if (grid[(b + dy) * 13 + a + dx] === "." && !seen.has(key)) { seen.add(key); queue.push([a + dx, b + dy]); } } }
    return [...seen].map((key) => key.split(",").map(Number));
  };
  FACTORY_ACTS.forEach(({ id, spawn }, index) => {
    for (const grid of [createFactoryGrid(index), createFactoryGrid(index).replaceAll("o", ".")]) for (const [x, y] of reachable(grid, spawn)) {
      if (index === 0 && !MACHINES.some((machine) => besideMachine(machine, { x, y }))) continue;
      check(grid, x, y, `${id} ${x},${y}`);
    }
  });
  // Cada máquina tem uma casa ao lado que dá para alcançar sem quebrar nada.
  const free = reachable(createFactoryGrid(0), FACTORY_ACTS[0].spawn);
  for (const machine of MACHINES) assert.ok(free.some(([x, y]) => besideMachine(machine, { x, y })), machine.id);
});

test("a esteira leva o jogador parado e a bomba, e traz drones que só ligam na ponta", () => {
  const game = setup();
  start(game);
  immortal(game);
  const { state, stage, player } = game;
  place(player, 2, BELT.y);
  bomb(state, 50, 5, BELT.y, 99);
  run(stage, 1);
  assert.ok(player.x > 2.5 * TILE_SIZE + 40, "o jogador foi levado");
  assert.ok(state.bombs[0].x > 5, "a bomba foi levada");
  state.bombs = [];
  place(player, 1, 9);
  stage.foes.length = 0;
  stage.foes.push(foe("scout", 1, BELT.y, { state: "belt" }));
  run(stage, 2);
  assert.equal(stage.foes[0].state, "belt");
  run(stage, 5);
  assert.notEqual(stage.foes[0].state, "belt");
});

test("a bomba derruba o drone; encostar nele caído o traz para o lado do jogador", () => {
  const game = setup();
  start(game);
  const { state, stage, player } = game;
  immortal(game);
  const target = foe("scout", 9, 9);
  stage.foes.push(target);
  blast(state, 9, 9);
  stage.tick(idle);
  assert.equal(target.state, "down");
  state.blasts = [];
  const before = stage.allyCount;
  place(player, 9, 9);
  run(stage, 0.6);
  assert.equal(stage.allyCount, before + 1);
  assert.ok(!stage.foes.includes(target));
  // Sem ninguém por perto, ele acorda de novo.
  place(player, 1, 9);
  const other = foe("scout", 9, 9, { state: "down" });
  stage.foes.push(other);
  run(stage, DOWN_SECONDS + 0.2);
  assert.equal(other.state, "walk");
  // Recém-acordado, ele ainda não machuca.
  stage.allies.length = 0;
  game.player.invincibleUntilTick = 0;
  Object.assign(player, { x: other.x, y: other.y, moveTarget: null });
  stage.tick(idle);
  assert.equal(stage.phase, "playing");
  other.calm = 0;
  Object.assign(player, { x: other.x, y: other.y, moveTarget: null });
  stage.tick(idle);
  assert.equal(stage.phase, "dead");
});

test("a esquadrilha não passa do limite", () => {
  const game = setup();
  start(game);
  immortal(game);
  for (let i = 0; i < 5; i += 1) { place(game.player, 9, 9); game.stage.foes.push(foe("scout", 9, 9, { state: "down", time: 1 })); game.stage.tick(idle); }
  assert.equal(game.stage.allyCount, MAX_ALLIES);
});

test("o aliado segura um golpe pelo jogador; sem aliado, ele perde uma vida", () => {
  const game = setup();
  start(game);
  const { state, stage, player } = game;
  assert.equal(stage.allyCount, 1);
  blast(state, ...at(player));
  stage.tick(idle);
  assert.equal(stage.phase, "playing");
  assert.equal(stage.allyCount, 0);
  assert.equal(stage.lives, 3);
  state.blasts = [];
  player.invincibleUntilTick = 0;
  blast(state, ...at(player));
  stage.tick(idle);
  assert.equal(stage.phase, "dead");
  assert.equal(stage.lives, 2);
  run(stage, 1.7);
  assert.equal(stage.phase, "playing");
  assert.equal(stage.allyCount, 1, "volta com um aliado");
});

test("o escudo da máquina só abre com um aliado, e a bomba a quebra em dois golpes", () => {
  const game = setup();
  start(game);
  immortal(game);
  const { state, stage } = game, [machine] = stage.machines;
  stage.allies.length = 0;
  blast(state, 3, 1);
  stage.tick(idle);
  assert.equal(machine.hp, 2, "fechada, a bomba não faz nada");
  state.blasts = [];
  stage.allies.push(ally(1));
  bomb(state, 60, 3, 1, 1.95);
  run(stage, HACK_SECONDS + 0.1);
  assert.ok(machine.open > 0);
  assert.equal(stage.allyCount, 0, "o aliado está ligado na máquina");
  run(stage, 1.6);
  assert.equal(machine.hp, 1, "a mesma bomba já acerta");
  run(stage, OPEN_SECONDS);
  assert.equal(machine.open, 0);
  assert.equal(machine.hp, 1, "fechar não conserta");
  assert.equal(stage.allies.length, 0, "o aliado queimou");
});

test("três máquinas quebradas param a linha, e a ponta da esteira leva para as prensas", () => {
  const game = setup();
  start(game);
  immortal(game);
  const { stage, player } = game;
  place(player, 1, 9);
  for (let i = 0; i < 3; i += 1) { assert.equal(stage.gate, false); breakMachine(game, i); }
  assert.equal(stage.gate, true);
  place(player, GATE.x, GATE.y);
  stage.tick(idle);
  assert.equal(stage.phase, "ride");
  run(stage, RIDE_SECONDS + ARRIVE_SECONDS + 0.2);
  assert.equal(stage.act, 1);
  assert.equal(stage.phase, "playing");
  assert.ok(stage.allyCount >= 1);
});

test("bomba só deixa o Blindado zonzo; a prensa, chamada por quem pisa, é que o esmaga", () => {
  const game = setup({ act: 1 });
  start(game);
  immortal(game);
  const { state, stage, player } = game, press = PRESSES[0];
  const tank = foe("tank", 3, 2);
  stage.foes.push(tank);
  blast(state, 3, 2);
  stage.tick(idle);
  state.blasts = [];
  assert.equal(tank.state, "stun");
  assert.ok(tank.alive);
  assert.ok(PRESS_WARN_SECONDS < TANK_STUN_SECONDS);
  assert.equal(stage.presses[0].state, "idle", "drone não liga a prensa");
  place(player, press.x + 1, press.y + 1);
  stage.tick(idle);
  assert.equal(stage.presses[0].state, "warn");
  place(player, 1, 5);
  run(stage, PRESS_WARN_SECONDS + 0.1);
  assert.equal(tank.alive, false);
  assert.equal(stage.tanksLeft, TANKS_TOTAL - 1);
});

test("a prensa também pega o jogador que fica embaixo, mas dá tempo de sair", () => {
  const game = setup({ act: 1 });
  start(game);
  const { stage, player } = game;
  stage.allies.length = 0;
  place(player, 3, 2);
  run(stage, PRESS_WARN_SECONDS - 0.1);
  assert.equal(stage.phase, "playing");
  run(stage, 0.2);
  assert.equal(stage.phase, "dead");
  // Da casa mais funda da chapa até fora dela: no máximo 2 casas.
  for (const press of PRESSES) for (let x = press.x; x < press.x + press.w; x += 1) for (let y = press.y; y < press.y + press.h; y += 1) {
    const grid = createFactoryGrid(1), out = dirs.some(([dx, dy]) => [1, 2].some((r) => !inPress(press, { x: x + dx * r, y: y + dy * r }) && grid[(y + dy * r) * 13 + x + dx * r] === "."));
    assert.ok(out, `${x},${y}`);
  }
  assert.ok((2 * TILE_SIZE) / 112 < PRESS_WARN_SECONDS);
});

test("os quatro Blindados esmagados acordam a Rainha", () => {
  const game = setup({ act: 1 });
  start(game);
  immortal(game);
  const { stage, player } = game;
  for (let i = 0; i < 400 && stage.tanksLeft; i += 1) {
    place(player, 3, 2);
    for (const tank of stage.foes) if (tank.type === "tank" && tank.state !== "drop") { place(tank, 4, 3); tank.state = "stun"; tank.time = 0; }
    run(stage, 0.2);
  }
  assert.equal(stage.tanksLeft, 0);
  assert.equal(stage.phase, "awaken");
  run(stage, AWAKEN_SECONDS + 0.2);
  assert.equal(stage.act, 2);
  assert.ok(stage.boss.active);
});

test("o Atirador avisa a linha de tiro antes de disparar", () => {
  const game = setup({ act: 2 });
  run(game.stage, 2.1 + AWAKEN_SECONDS);
  const { stage, player } = game;
  immortal(game);
  stage.boss.state = "hover"; stage.boss.time = -99;
  stage.foes.length = 0;
  place(player, 5, 9);
  stage.foes.push(foe("gunner", 9, 9, { rest: 0 }));
  stage.tick(idle);
  const shot = stage.strikes.find((strike) => strike.kind === "shot");
  assert.ok(shot && shot.tiles.some((tile) => tile.x === 5 && tile.y === 9));
  assert.equal(shot.hit, false);
  run(stage, AIM_SECONDS + 0.05);
  assert.equal(shot.hit, true);
});

test("a Rainha no ar não leva bomba; com aliados suficientes ela cai, e no chão perde vida", () => {
  const game = toBoss();
  immortal(game);
  const { state, stage, player } = game, { boss } = stage;
  place(player, 1, 9);
  for (let x = 1; x < 12; x += 1) for (let y = 1; y < 10; y += 1) blast(state, x, y);
  stage.tick(idle);
  assert.equal(boss.hp, BOSS_HP);
  state.blasts = [];
  for (let hit = 0; hit < BOSS_HP; hit += 1) {
    stage.foes.length = 0;
    const { need } = BOSS_LEVELS[hit];
    stage.allies.length = 0;
    for (let i = 0; i < need - 1; i += 1) stage.allies.push(ally(i));
    Object.assign(boss, { state: "hover", time: 0.6, attacked: 1 });
    stage.tick(idle);
    assert.notEqual(boss.state, "swarm", "faltando um aliado, nada feito");
    stage.allies.push(ally(9));
    Object.assign(boss, { state: "hover", time: 0.6, attacked: 1 });
    stage.tick(idle);
    assert.equal(boss.state, "swarm");
    run(stage, SWARM_SECONDS + 0.05);
    assert.equal(boss.state, "down");
    assert.equal(state.grid[boss.spot.y * 13 + boss.spot.x], ".");
    blast(state, boss.spot.x, boss.spot.y + 1);
    stage.tick(idle);
    state.blasts = [];
    assert.equal(boss.hp, BOSS_HP - hit - 1);
  }
  assert.equal(stage.phase, "freed");
  assert.equal(run(stage, FREED_SECONDS + 0.2), "win");
});

test("sem bomba a tempo ela volta a voar, e o hangar sempre repõe drones suficientes", () => {
  const game = toBoss();
  immortal(game);
  const { stage } = game, { boss } = stage;
  boss.hp = 1;
  Object.assign(boss, { state: "down", time: 0, spot: { x: 6, y: 4 } });
  run(stage, QUEEN_DOWN_SECONDS + 0.1);
  assert.notEqual(boss.state, "down");
  stage.foes.length = 0;
  stage.allies.length = 0;
  let most = 0;
  for (let i = 0; i < 60 * 40; i += 1) { stage.tick(idle); most = Math.max(most, stage.foes.length); }
  assert.ok(most >= BOSS_LEVELS[3].need, String(most));
});

test("a queda recomeça o ato sem perder o que já foi feito; sem vidas, a missão acaba", () => {
  const game = setup({ lives: 2 });
  start(game);
  const { state, stage, player } = game;
  stage.machines[1].hp = 1;
  const fall = () => { stage.allies.length = 0; player.invincibleUntilTick = 0; blast(state, ...at(player)); stage.tick(idle); state.blasts = []; };
  fall();
  assert.equal(stage.lives, 1);
  run(stage, 1.8);
  assert.equal(stage.machines[1].hp, 1);
  fall();
  assert.equal(run(stage, 3), "defeat");
});

test("partidas longas com ações ao acaso não quebram nenhum ato", () => {
  let seed = 11;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const act of [0, 1, 2]) for (let round = 0; round < 3; round += 1) {
    const game = setup({ act, lives: 60, random });
    let input = idle;
    for (let i = 0; i < 150 * 40; i += 1) {
      if (i % 9 === 0) { const [dx, dy] = dirs[Math.floor(random() * 4)]; input = { ...idle, dx, dy, drop: random() < 0.12 }; }
      const outcome = game.stage.tick(input);
      game.stage.view();
      assert.ok(Number.isFinite(game.player.x) && Number.isFinite(game.stage.boss.x));
      for (const thing of game.stage.foes) { const [x, y] = at(thing); assert.notEqual(game.state.grid[y * 13 + x], "#", `${thing.type} dentro da parede`); }
      if (outcome) break;
    }
  }
});
