// Batalha final, parte 2: a perseguição aérea. Krant foge em cima do Midas, o drone de ouro dele, e o jogador vai atrás
// montado num dos drones que libertou da fábrica. É um jogo de nave como as Entregas do Bairro (mesmos controles e a
// mesma vantagem das habilidades), mas tudo é batalha: primeiro a escolta, depois o próprio Midas, em três fúrias.
// Enquanto a luta anda, a cidade fica para trás e o mar aparece: é lá que ele vai cair.
// Só lógica (sem DOM); o desenho fica em finale-chase-art.js.
import { FIELD, MAX_POWER, MAX_PULSES, STEP, droneLoadout } from "./drone-stage.js";

export { FIELD, STEP };
export const MIDAS_HP = 200;
/** Limites do voo (a parte de baixo é dos telhados e do mar). */
export const SKY = Object.freeze({ top: 48, bottom: 292 });
export const FOES = Object.freeze({
  scout: { hp: 2, r: 16, points: 200 },
  gunner: { hp: 7, r: 20, points: 450 },
  rocket: { hp: 2, r: 11, points: 100 },
  bag: { hp: 3, r: 14, points: 120 },
  mine: { hp: 1, r: 13, points: 120 },
});
export const MIDAS_ATTACKS = Object.freeze(["coins", "rockets", "beam", "bags", "ram"]);
const POOLS = [["coins", "rockets"], ["beam", "coins", "bags", "rockets"], ["ram", "coins", "beam", "bags", "rockets"]];
/** A escolta: [segundo, tipo, altura, { n, gap, dy, item }]. */
export const ESCORT = Object.freeze([
  [0.6, "scout", 110, { n: 4, gap: 0.45, dy: 46 }], [3.8, "scout", 250, { n: 4, gap: 0.45, dy: -46, item: "power" }],
  [6.6, "gunner", 120], [7.2, "mine", 240, { n: 3, gap: 0.5, dy: -30 }], [9.6, "scout", 90, { n: 3, gap: 0.3, dy: 80, item: "energy" }],
  [12.4, "gunner", 100], [12.4, "gunner", 240, { item: "power" }], [15.2, "mine", 80, { n: 5, gap: 0.35, dy: 48 }], [17, "scout", 170, { n: 6, gap: 0.4, dy: 18, item: "pulse" }],
]);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const midasRage = (hp) => (hp > MIDAS_HP * 0.68 ? 0 : hp > MIDAS_HP * 0.34 ? 1 : 2);

/** Cada `tick(input)` avança 1/60 s e devolve "win", "defeat" ou null; `input` = { dx, dy, fire, pulse }. */
export function createChaseStage({
  random = Math.random, lives = 1, abilities = [],
  onShot = () => {}, onHit = () => {}, onBoom = () => {}, onHurt = () => {}, onDeath = () => {}, onItem = () => {}, onPulse = () => {}, onEnemyShot = () => {},
  onBoss = () => {}, onLaser = () => {}, onRam = () => {}, onRage = () => {}, onBossDown = () => {},
} = {}) {
  const kit = droneLoadout(abilities);
  const drone = { x: -50, y: 170, vx: 0, vy: 0, energy: kit.energy, maxEnergy: kit.energy, power: kit.power, pulses: kit.pulses, alive: true, guard: 3, cool: 0 };
  let time = 0, phase = "intro", phaseTime = 0, distance = 0, scroll = 260, score = 0, livesLeft = lives, respawn = 0, pulseHeld = false, nextId = 1, lastSpawn = 0, shake = 0, wave = null;
  let banner = { key: "stage", time: 0 };
  let foes = [], shots = [], bullets = [], items = [], booms = [], popups = [];
  const boss = { x: 700, y: 120, hp: MIDAS_HP, maxHp: MIDAS_HP, state: "flee", time: 0, age: 0, flash: 0, turn: 0, beamY: 160, fired: false, next: 0, left: 0, spin: 0 };
  const queue = ESCORT.flatMap(([at, type, y, { n = 1, gap = 0.4, dy = 0, item = null } = {}]) => Array.from({ length: n }, (_, i) => ({ at: at + i * gap, type, y: clamp(y + i * dy, SKY.top + 6, SKY.bottom - 6), item: i === n - 1 ? item : null }))).sort((a, b) => a.at - b.at);

  const setPhase = (name) => { phase = name; phaseTime = 0; };
  const showBanner = (key) => { banner = { key, time: 0 }; };
  const boom = (x, y, size = 20) => booms.push({ id: nextId++, x, y, size, age: 0 });
  const popup = (x, y, key, color = "#fff6a8") => popups.push({ x, y, key, color, age: 0 });
  const shoot = (x, y, vx, vy, kind = "bolt") => bullets.push({ id: nextId++, x, y, vx, vy, r: kind === "coin" ? 6 : 5, kind, age: 0 });
  const aim = (from, speed, spread = 0, kind = "bolt") => { const a = Math.atan2(drone.y - from.y, drone.x - from.x) + spread; shoot(from.x, from.y, Math.cos(a) * speed, Math.sin(a) * speed, kind); };
  const spawn = (type, x, y, extra = {}) => {
    const foe = { id: nextId++, type, x, y, y0: y, vx: 0, vy: 0, r: FOES[type].r, hp: FOES[type].hp, maxHp: FOES[type].hp, age: 0, flash: 0, item: null, stop: 420 + random() * 150, shootAt: 1 + random() * 0.7, ...extra };
    foes.push(foe);
    return foe;
  };

  const hurtDrone = () => {
    if (!drone.alive || drone.guard > 0 || ["bossdown", "won"].includes(phase)) return false;
    drone.energy -= 1;
    drone.guard = kit.guard;
    shake = 0.3;
    if (drone.energy > 0) { onHurt(); return true; }
    drone.alive = false;
    livesLeft -= 1;
    respawn = 1.6;
    bullets = [];
    boom(drone.x, drone.y, 40);
    onDeath();
    if (livesLeft <= 0) { setPhase("lost"); showBanner("lost"); }
    return true;
  };
  function damage(foe, amount) {
    if (foe.dead) return;
    foe.hp -= amount;
    foe.flash = 0.08;
    if (foe.hp > 0) { onHit(); return; }
    foe.dead = true;
    score += FOES[foe.type].points;
    boom(foe.x, foe.y, foe.r * (foe.type === "mine" ? 2.4 : 1.4));
    onBoom(foe.type);
    if (foe.item) items.push({ id: nextId++, type: foe.item, x: foe.x, y: foe.y, y0: foe.y, age: 0 });
    if (foe.type === "mine") for (const other of [...foes]) if (!other.dead && Math.hypot(other.x - foe.x, other.y - foe.y) < 62) damage(other, 4);
  }
  const damageBoss = (amount) => {
    if (phase !== "boss" || ["enter", "down"].includes(boss.state)) return false;
    const before = midasRage(boss.hp);
    boss.hp = Math.max(0, boss.hp - amount);
    boss.flash = 0.07;
    onHit();
    if (!boss.hp) {
      score += 8000;
      bullets = []; foes = [];
      boss.state = "down"; boss.time = 0;
      setPhase("bossdown");
      showBanner("bossdown");
      onBossDown();
      return true;
    }
    if (midasRage(boss.hp) > before) {
      // A cada fúria o casco solta peças, chega mais escolta e um dos drones aliados joga um item.
      showBanner(midasRage(boss.hp) === 2 ? "fury" : "angry");
      onRage();
      for (let i = 0; i < 4; i += 1) boom(boss.x + (random() - 0.5) * 90, boss.y + (random() - 0.5) * 50, 20);
      for (const y of [80, 250]) spawn("scout", FIELD.w + 30, y, { stop: 380 + random() * 60 });
      for (const [i, type] of ["energy", "power", "pulse"].entries()) items.push({ id: nextId++, type, x: FIELD.w + 20 + i * 46, y: 120 + i * 50, y0: 120 + i * 50, age: 0 });
    }
    return true;
  };
  const firePulse = () => {
    if (drone.pulses <= 0 || wave) return;
    drone.pulses -= 1;
    drone.guard = Math.max(drone.guard, 0.8);
    wave = { x: drone.x, y: drone.y, age: 0 };
    bullets = [];
    for (const foe of [...foes]) if (foe.x < FIELD.w + 10) damage(foe, 6);
    damageBoss(12);
    shake = 0.35;
    onPulse();
  };

  const moveDrone = (input) => {
    drone.guard = Math.max(0, drone.guard - STEP);
    drone.cool = Math.max(0, drone.cool - STEP);
    if (!drone.alive) {
      if (phase === "lost") return;
      respawn -= STEP;
      if (respawn <= 0) Object.assign(drone, { alive: true, x: -40, y: 170, vx: 0, vy: 0, energy: drone.maxEnergy, guard: 3, power: Math.max(kit.power, drone.power - 1), pulses: Math.max(drone.pulses, 1) });
      return;
    }
    if (drone.x < 70 && drone.guard > 1.8) { drone.x += 170 * STEP; return; }
    let dx = clamp(Number(input.dx) || 0, -1, 1), dy = clamp(Number(input.dy) || 0, -1, 1);
    const length = Math.hypot(dx, dy);
    if (length > 1) { dx /= length; dy /= length; }
    const ease = 1 - Math.exp(-STEP * 16);
    drone.vx += (dx * kit.speed - drone.vx) * ease; drone.vy += (dy * kit.speed - drone.vy) * ease;
    drone.x = clamp(drone.x + drone.vx * STEP, 30, FIELD.w - 34); drone.y = clamp(drone.y + drone.vy * STEP, SKY.top + 8, SKY.bottom);
    if (input.fire && drone.cool <= 0 && phase !== "intro" && phase !== "bossdown") {
      drone.cool = kit.rate;
      const add = (oy, vy, power = 1) => shots.push({ id: nextId++, x: drone.x + 30, y: drone.y + 10 + oy, vx: 540, vy, power });
      if (drone.power === 1) add(0, 0);
      else if (drone.power === 2) { add(-6, 0); add(6, 0); }
      else if (drone.power === 3) { add(0, 0); add(-5, -90); add(5, 90); }
      else { add(0, 0, 2); add(-7, -90); add(7, 90); }
      onShot();
    }
    if (input.pulse && !pulseHeld && phase !== "intro") firePulse();
    pulseHeld = Boolean(input.pulse);
  };

  const moveFoe = (foe) => {
    foe.age += STEP;
    foe.flash = Math.max(0, foe.flash - STEP);
    const { type, age } = foe;
    if (type === "scout" || type === "gunner") {
      if (age > (type === "scout" ? 6 : 9)) { foe.vx = Math.max(-280, foe.vx - 420 * STEP); foe.x += foe.vx * STEP; } else {
        foe.x += (foe.stop - foe.x) * (1 - Math.exp(-STEP * 2.2));
        foe.y = clamp(foe.y0 + Math.sin(age * 2.1 + foe.id) * (type === "scout" ? 32 : 18), SKY.top + 6, SKY.bottom);
        foe.shootAt -= STEP;
        if (foe.shootAt <= 0 && drone.alive) { foe.shootAt = type === "scout" ? 2 : 1.9; if (type === "scout") aim(foe, 170); else for (const spread of [-0.26, 0, 0.26]) aim(foe, 160, spread); onEnemyShot(); }
      }
    } else if (type === "mine") { foe.x -= 96 * STEP; foe.y = foe.y0 + Math.sin(age * 2.4 + foe.id) * 12; }
    else if (type === "bag") { foe.vy += 150 * STEP; foe.x -= 30 * STEP; foe.y += foe.vy * STEP; if (foe.y > SKY.bottom + 26) { foe.dead = true; boom(foe.x, foe.y, 18); } }
    else if (type === "rocket") {
      // Míssil teleguiado: vira devagar e apaga depois de um tempo. Dá para derrubar a tiros.
      const speed = 150 + Math.min(80, age * 30);
      if (drone.alive && age < 3.4) { const want = Math.atan2(drone.y - foe.y, drone.x - foe.x), diff = Math.atan2(Math.sin(want - foe.angle), Math.cos(want - foe.angle)); foe.angle += clamp(diff, -1.7 * STEP, 1.7 * STEP); }
      foe.x += Math.cos(foe.angle) * speed * STEP; foe.y += Math.sin(foe.angle) * speed * STEP;
      if (age > 6) { foe.dead = true; boom(foe.x, foe.y, 14); }
    }
    if (drone.alive && drone.guard <= 0 && Math.hypot(foe.x - drone.x, (foe.y - drone.y) * 1.1) < foe.r + 13) { hurtDrone(); damage(foe, 3); }
    if (foe.x < -50 || foe.y < -60 || foe.y > FIELD.h + 30) foe.dead = true;
  };

  const rest = () => { boss.state = "rest"; boss.time = 0; };
  const attack = (kind) => {
    const rage = midasRage(boss.hp);
    Object.assign(boss, { state: kind, time: 0, fired: false, next: 0.5, beamY: boss.y, left: { coins: 4 + rage * 2, rockets: 2 + rage, bags: 6 + rage * 2 }[kind] || 0 });
    if (kind === "ram") onRam();
  };
  const moveBoss = () => {
    boss.time += STEP; boss.age += STEP;
    boss.flash = Math.max(0, boss.flash - STEP);
    const rage = midasRage(boss.hp), home = 520, glide = (x, y, k) => { const e = 1 - Math.exp(-STEP * k); boss.x += (x - boss.x) * e; boss.y += (clamp(y, 84, 252) - boss.y) * e; };
    if (boss.state === "enter") { glide(home, 160, 2); if (boss.time > 2.6) rest(); return; }
    if (boss.state === "rest") { glide(home, 166 + Math.sin(boss.age * 1.4) * 66, 3); if (boss.time > [1, 0.8, 0.55][rage]) { attack(POOLS[rage][boss.turn % POOLS[rage].length]); boss.turn += 1; } }
    else if (boss.state === "coins") {
      // Rodas de moedas: cada volta gira um pouco e abre os vãos noutro lugar.
      glide(home, 166 + Math.sin(boss.age * 1.4) * 40, 2);
      boss.next -= STEP;
      if (boss.next <= 0 && boss.left > 0) {
        boss.left -= 1; boss.next = 0.5; boss.spin += 0.21;
        const count = 9 + rage * 2;
        for (let i = 0; i < count; i += 1) { const a = Math.PI * (0.62 + (i / (count - 1)) * 0.76) + Math.sin(boss.spin * 3) * 0.16; shoot(boss.x - 34, boss.y - 6, Math.cos(a) * 138, Math.sin(a) * 138, "coin"); }
        onEnemyShot();
      }
      if (!boss.left && boss.next < 0) rest();
    } else if (boss.state === "rockets") {
      glide(home + 20, 150, 2);
      boss.next -= STEP;
      if (boss.next <= 0 && boss.left > 0) { boss.left -= 1; boss.next = 0.55; const up = boss.left % 2 ? -1 : 1; spawn("rocket", boss.x + 10, boss.y + up * 26, { angle: Math.PI + up * -0.9 }); onEnemyShot(); }
      if (!boss.left && boss.time > 3) rest();
    } else if (boss.state === "beam") {
      // Mira, dispara e arrasta o raio na direção do jogador, devagar.
      if (boss.time < 0.95) { glide(home, drone.y, 4); boss.beamY = boss.y + 10; }
      if (boss.time > 1.35 && !boss.fired) { boss.fired = true; shake = 0.5; onLaser(); }
      if (boss.fired && boss.time < 2.7) { const drag = Math.sign(drone.y - boss.beamY) * (46 + rage * 16) * STEP; boss.beamY = clamp(boss.beamY + drag, 70, 272); boss.y = boss.beamY - 10; if (Math.abs(drone.y - boss.beamY) < 24 && drone.x < boss.x) hurtDrone(); }
      if (boss.time > 2.9) rest();
    } else if (boss.state === "bags") {
      // Passa por cima soltando sacos de dinheiro (que explodem).
      if (boss.time < 0.8) { const e = 1 - Math.exp(-STEP * 4); boss.x += (560 - boss.x) * e; boss.y += (70 - boss.y) * e; }
      else if (boss.left > 0) { boss.x = Math.max(80, boss.x - 210 * STEP); boss.next -= STEP; if (boss.next <= 0) { boss.left -= 1; boss.next = 0.3; spawn("bag", boss.x, boss.y + 30, { vy: 30 }); onEnemyShot(); } }
      else { glide(home, 150, 3); if (boss.x > home - 26) rest(); }
    } else if (boss.state === "ram") {
      if (boss.time < 0.9) { glide(boss.x, drone.y, 4); boss.x = Math.min(580, boss.x + 40 * STEP); }
      else if (boss.time < 1.8) boss.x = Math.max(90, boss.x - 660 * STEP);
      else { glide(home, 166, 3.2); if (boss.time > 3) rest(); }
    }
    if (drone.alive && ((drone.x - boss.x) / 66) ** 2 + ((drone.y - boss.y) / 42) ** 2 < 1) hurtDrone();
  };

  const collide = () => {
    for (const shot of shots) {
      shot.x += shot.vx * STEP; shot.y += shot.vy * STEP;
      if (shot.x > FIELD.w + 12 || shot.y < 0 || shot.y > FIELD.h) { shot.dead = true; continue; }
      const target = foes.find((foe) => !foe.dead && foe.x < FIELD.w + 8 && Math.hypot(foe.x - shot.x, foe.y - shot.y) < foe.r + 6);
      if (target) { shot.dead = true; damage(target, shot.power); continue; }
      if (phase === "boss" && ((shot.x - boss.x) / 62) ** 2 + ((shot.y - boss.y) / 42) ** 2 < 1) { shot.dead = true; damageBoss(shot.power); }
    }
    for (const bullet of bullets) {
      bullet.age += STEP; bullet.x += bullet.vx * STEP; bullet.y += bullet.vy * STEP;
      if (bullet.x < -12 || bullet.x > FIELD.w + 12 || bullet.y < -12 || bullet.y > FIELD.h + 6) bullet.dead = true;
      else if (drone.alive && Math.hypot(bullet.x - drone.x, bullet.y - drone.y) < bullet.r + 10 && hurtDrone()) bullet.dead = true;
    }
    for (const item of items) {
      item.age += STEP;
      const dx = drone.x - item.x, dy = drone.y - item.y, far = Math.hypot(dx, dy);
      if (drone.alive && kit.magnet && far < kit.magnet) { item.x += (dx / far) * 190 * STEP; item.y0 += (dy / far) * 190 * STEP; } else item.x -= 58 * STEP;
      item.y = item.y0 + Math.sin(item.age * 3) * 6;
      if (item.x < -20) item.dead = true;
      if (!drone.alive || far > 32) continue;
      item.dead = true;
      score += 300;
      if (item.type === "power") drone.power = Math.min(MAX_POWER, drone.power + 1);
      else if (item.type === "energy") drone.energy = Math.min(drone.maxEnergy, drone.energy + 2);
      else drone.pulses = Math.min(MAX_PULSES, drone.pulses + 1);
      popup(item.x, item.y - 16, `campaign.droneItem.${item.type}`, item.type === "power" ? "#ffd35a" : item.type === "energy" ? "#7dffb0" : "#7cf6ff");
      onItem(item.type);
    }
  };

  const direct = () => {
    phaseTime += STEP;
    if (phase === "intro") {
      // O Midas passa na frente, dá um tchauzinho e some para a direita.
      boss.age += STEP;
      boss.x = 330 + phaseTime * 40 + Math.max(0, phaseTime - 1.6) ** 2 * 260; boss.y = 120 + Math.sin(phaseTime * 3) * 10;
      if (phaseTime > 3) { setPhase("escort"); showBanner("escort"); }
      return;
    }
    if (phase === "escort") {
      while (queue.length && queue[0].at <= phaseTime) { const next = queue.shift(); spawn(next.type, FIELD.w + 30, next.y, { item: next.item }); lastSpawn = phaseTime; }
      if (queue.length || !drone.alive || (foes.length && phaseTime - lastSpawn < 7)) return;
      Object.assign(boss, { x: FIELD.w + 130, y: 150, state: "enter", time: 0 });
      setPhase("boss"); showBanner("boss"); onBoss();
      return;
    }
    if (phase === "bossdown") {
      boss.time += STEP;
      boss.x -= 12 * STEP; boss.y += (10 + phaseTime * 34) * STEP;
      if (Math.floor(phaseTime * 7) !== Math.floor((phaseTime - STEP) * 7)) { boom(boss.x + (random() - 0.5) * 110, boss.y + (random() - 0.5) * 60, 22 + random() * 20); onBoom("boss"); }
      if (phaseTime > 3.2) setPhase("won");
    }
  };

  const tick = (input = {}) => {
    time += STEP; banner.time += STEP;
    shake = Math.max(0, shake - STEP);
    direct();
    if (phase === "won") return "win";
    scroll += ((phase === "bossdown" ? 150 : phase === "boss" ? 330 : 280) - scroll) * (1 - Math.exp(-STEP * 2));
    distance += scroll * STEP;
    moveDrone(input);
    for (const foe of [...foes]) if (!foe.dead) moveFoe(foe);
    if (phase === "boss") moveBoss();
    collide();
    if (wave) { wave.age += STEP; if (wave.age > 0.6) wave = null; }
    for (const entry of [...booms, ...popups]) entry.age += STEP;
    booms = booms.filter((entry) => entry.age < 0.6);
    popups = popups.filter((entry) => entry.age < 1.3);
    [foes, shots, bullets, items] = [foes, shots, bullets, items].map((list) => list.filter((entry) => !entry.dead));
    return phase === "lost" && phaseTime > 2.4 ? "defeat" : null;
  };

  return {
    tick, damageBoss, attack,
    view: () => ({ time, phase, phaseTime, distance, scroll, score, lives: livesLeft, drone, boss, rage: midasRage(boss.hp), wave, shake, banner, foes, shots, bullets, items, booms, popups }),
    get status() { return { hp: boss.hp, max: MIDAS_HP, phase }; },
  };
}
