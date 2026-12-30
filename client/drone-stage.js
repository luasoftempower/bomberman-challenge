// "Entregas do Bairro", missão secundária de Ampéria, no estilo dos jogos de nave de antigamente (rolagem lateral).
// O jogador pilota o Bipe, o drone manual da carteira: atira no entulho e nas vespas que tomaram o céu e leva cinco
// encomendas até as casas do sul. Cada casa tem uma trava da Krant na frente: só dá para pousar depois de destruí-la.
// Na última casa quem espera é o Gavião, o interceptador que derrubava os drones de entrega.
// Só lógica (sem DOM), para os testes rodarem no Node.

export const FIELD = Object.freeze({ w: 640, h: 360, ground: 322 });
export const STEP = 1 / 60;
export const MAX_ENERGY = 4;
export const MAX_POWER = 4;
export const MAX_PULSES = 4;
export const BOSS_HP = 150;
/** Onde a casa para na tela e a que altura fica o ponto de entrega. */
export const HOUSE_STOP = 452;
export const DROP_Y = 270;
export const DOCK_SECONDS = 0.8;

/** As cinco entregas: quem recebe, o tipo da casa (o mesmo da cidade) e a porta em relação ao meio dela. */
export const DELIVERIES = Object.freeze([
  { who: "elder", style: 2, door: 10 },
  { who: "painter", style: 3, door: 0 },
  { who: "student", style: 4, door: 22 },
  { who: "icecream", style: 1, door: 0 },
  { who: "kid", style: 0, door: 6 },
].map(Object.freeze));

/** `r` = raio da batida; `points` = pontos ao destruir. */
export const OBJECTS = Object.freeze({
  kite: { hp: 1, r: 14, points: 100 },
  crate: { hp: 3, r: 17, points: 150 },
  scrap: { hp: 5, r: 22, points: 250 },
  bit: { hp: 1, r: 10, points: 80 },
  wasp: { hp: 2, r: 14, points: 200 },
  mine: { hp: 1, r: 13, points: 120 },
  cloud: { hp: 7, r: 22, points: 400 },
  lock: { hp: 10, r: 20, points: 600 },
});
export const ITEMS = Object.freeze(["power", "energy", "pulse"]);

/** Cada trecho: [segundo, objeto, altura, { n, gap, dy, item }]. */
export const LEGS = Object.freeze([
  [
    [0.4, "kite", 120, { n: 4 }], [3, "kite", 230, { n: 4 }], [5.4, "crate", 160, { item: "power" }],
    [7.4, "scrap", 110], [8.6, "scrap", 240], [11, "kite", 90, { n: 5, dy: 34 }],
  ],
  [
    [0.4, "wasp", 110], [1.2, "wasp", 220], [4, "kite", 170, { n: 5 }], [6, "crate", 100, { item: "energy" }],
    [6.6, "crate", 230, { item: "power" }], [8.4, "wasp", 80, { n: 3, gap: 0.5, dy: 80 }], [12, "scrap", 160],
  ],
  [
    [0.4, "mine", 90, { n: 4, gap: 0.3, dy: 48 }], [2.6, "scrap", 130], [3.2, "mine", 240], [4.6, "wasp", 90, { n: 2, gap: 0.6, dy: 130 }],
    [7.4, "crate", 170, { item: "pulse" }], [8.6, "mine", 250, { n: 5, gap: 0.45, dy: -36 }], [11.4, "scrap", 90], [11.8, "scrap", 230],
  ],
  [
    [0.4, "cloud", 82], [2, "kite", 210, { n: 5 }], [4, "cloud", 76], [5, "wasp", 200, { n: 2, gap: 0.7, dy: 50 }],
    [7, "crate", 140, { item: "power" }], [8.4, "crate", 230, { item: "energy" }], [9.6, "mine", 130, { n: 3, gap: 0.4, dy: 50 }], [11, "cloud", 84], [12, "wasp", 170, { n: 3, gap: 0.5, dy: 40 }],
  ],
  [
    [0.4, "wasp", 80, { n: 4, gap: 0.45, dy: 58 }], [4, "scrap", 100], [4.4, "scrap", 220], [6, "crate", 120, { item: "energy" }], [6.8, "crate", 220, { item: "pulse" }],
    [8, "kite", 160, { n: 6 }], [9.4, "mine", 100, { n: 4, gap: 0.35, dy: 48 }],
  ],
]);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SCROLL = 92;

/**
 * O que cada habilidade equipada na mochila vira aqui no ar (a arena é outra, mas a compra continua valendo).
 */
export function droneLoadout(abilities = []) {
  const has = (id) => abilities.includes(id);
  return {
    power: has("fullFire") ? 3 : has("fire") ? 2 : 1,
    pulses: Math.min(MAX_PULSES, 2 + Number(has("bomb")) + Number(has("remote"))),
    speed: has("speed") ? 236 : 200,
    energy: MAX_ENERGY + Number(has("suit")),
    rate: has("kick") ? 0.13 : 0.16,
    magnet: has("glove") ? 130 : 0,
    guard: 1.3 + (has("bombPass") ? 0.4 : 0) + (has("blockPass") ? 0.4 : 0),
  };
}

/**
 * Cria o voo. `lives` segue a regra das missões da cidade. Cada `tick(input)` avança 1/60 s e devolve
 * "win", "defeat" ou null; `input` = { dx, dy, fire, pulse }.
 */
export function createDroneStage({
  random = Math.random, lives = 1, abilities = [],
  onShot = () => {}, onHit = () => {}, onBoom = () => {}, onHurt = () => {}, onDeath = () => {}, onItem = () => {}, onPulse = () => {},
  onZap = () => {}, onEnemyShot = () => {}, onUnlock = () => {}, onDeliver = () => {}, onBoss = () => {}, onLaser = () => {}, onBossDown = () => {},
} = {}) {
  const kit = droneLoadout(abilities);
  const drone = { x: -40, y: 170, vx: 0, vy: 0, energy: kit.energy, maxEnergy: kit.energy, power: kit.power, pulses: kit.pulses, alive: true, guard: 3, cool: 0 };
  let time = 0, phase = "intro", phaseTime = 0, leg = 0, legTime = 0, scroll = SCROLL, distance = 0;
  let score = 0, delivered = 0, livesLeft = lives, respawn = 0, pulseHeld = false, dock = 0, nextId = 1;
  let house = null, boss = null, queue = [], lastSpawn = 0, wave = null, shake = 0;
  let banner = { key: "stage", time: 0 };
  let objects = [], shots = [], bullets = [], items = [], booms = [], popups = [];

  const setPhase = (name) => { phase = name; phaseTime = 0; };
  const showBanner = (key) => { banner = { key, time: 0 }; };
  const popup = (x, y, key, params = null, color = "#fff6a8") => popups.push({ x, y, key, params, color, age: 0 });
  const boom = (x, y, size = 20) => { booms.push({ id: nextId++, x, y, size, age: 0 }); };

  const spawn = (type, x, y, extra = {}) => {
    const hp = extra.hp ?? OBJECTS[type].hp;
    const object = { id: nextId++, type, x, y, y0: y, vx: 0, vy: 0, r: OBJECTS[type].r, hp, maxHp: hp, age: 0, flash: 0, seed: random() * 6.28, item: null, ...extra };
    if (type === "kite") object.vx = -128;
    else if (type === "crate") object.vx = -76;
    else if (type === "scrap") { object.vx = -84 - random() * 16; object.vy = (random() - 0.5) * 26; }
    else if (type === "mine") object.vx = -78;
    else if (type === "cloud") object.vx = -58;
    else if (type === "wasp") { object.stop = 430 + random() * 130; object.shootAt = 1.1 + random() * 0.6; }
    Object.assign(object, extra);
    objects.push(object);
    return object;
  };

  const startLeg = () => {
    legTime = 0; lastSpawn = 0; house = null; dock = 0;
    queue = LEGS[leg].flatMap(([at, type, y, { n = 1, gap = 0.32, dy = 0, item = null } = {}]) => (
      Array.from({ length: n }, (_, i) => ({ at: at + i * gap, type, y: clamp(y + i * dy, 50, 286), item }))
    )).sort((a, b) => a.at - b.at);
    setPhase("flight");
    if (leg) showBanner("leg");
  };

  // ---------------------------------------------------------------- pancadas

  const shoot = (x, y, vx, vy, kind = "bolt") => bullets.push({ id: nextId++, x, y, vx, vy, r: kind === "ring" ? 6 : 5, kind, age: 0 });
  const aim = (from, speed, spread = 0) => {
    const angle = Math.atan2(drone.y - from.y, drone.x - from.x) + spread;
    shoot(from.x, from.y, Math.cos(angle) * speed, Math.sin(angle) * speed);
  };

  const hurtDrone = () => {
    if (!drone.alive || drone.guard > 0 || ["party", "bossdown", "won"].includes(phase)) return false;
    drone.energy -= 1;
    drone.guard = kit.guard;
    shake = 0.3;
    if (drone.energy > 0) { onHurt(); return true; }
    drone.alive = false;
    livesLeft -= 1;
    respawn = 1.7;
    bullets = [];
    dock = 0;
    boom(drone.x, drone.y, 38);
    onDeath();
    if (livesLeft <= 0) { setPhase("lost"); showBanner("lost"); }
    return true;
  };

  const destroy = (object) => {
    object.dead = true;
    score += OBJECTS[object.type].points;
    boom(object.x, object.y, object.r * (object.type === "mine" ? 2.6 : 1.25));
    onBoom(object.type);
    if (object.type === "scrap") for (const side of [-1, 1]) spawn("bit", object.x, object.y + side * 8, { vx: -110, vy: side * 62 });
    if (object.item) items.push({ id: nextId++, type: object.item, x: object.x, y: object.y, y0: object.y, age: 0 });
    if (object.type === "mine") {
      // A mina-balão explode de verdade: leva junto o que estiver perto, de um lado ou do outro.
      for (const other of objects) if (!other.dead && other !== object && Math.hypot(other.x - object.x, other.y - object.y) < 58 + other.r * 0.5) damage(other, 4);
      if (drone.alive && Math.hypot(drone.x - object.x, drone.y - object.y) < 48) hurtDrone();
    }
    if (object.type === "lock") {
      popup(object.x, object.y - 22, "campaign.droneUnlocked", null, "#7dffb0");
      onUnlock();
    }
  };
  function damage(object, amount) {
    if (object.dead) return;
    object.hp -= amount;
    object.flash = 0.09;
    if (object.hp <= 0) destroy(object); else onHit();
  }

  const damageBoss = (amount) => {
    if (!boss || phase !== "boss" || boss.state === "enter") return false;
    boss.hp = Math.max(0, boss.hp - amount);
    boss.flash = 0.07;
    onHit();
    if (boss.hp) return true;
    score += 5000;
    bullets = [];
    objects = [];
    boss.state = "down";
    setPhase("bossdown");
    showBanner("bossdown");
    onBossDown();
    return true;
  };

  const firePulse = () => {
    if (drone.pulses <= 0 || wave) return;
    drone.pulses -= 1;
    drone.guard = Math.max(drone.guard, 0.8);
    wave = { x: drone.x, y: drone.y, age: 0 };
    bullets = [];
    for (const object of [...objects]) if (object.x < FIELD.w + 10) damage(object, 6);
    damageBoss(12);
    shake = 0.35;
    onPulse();
  };

  // ---------------------------------------------------------------- movimento

  const moveDrone = (input) => {
    drone.guard = Math.max(0, drone.guard - STEP);
    drone.cool = Math.max(0, drone.cool - STEP);
    if (!drone.alive) {
      if (phase === "lost") return;
      respawn -= STEP;
      if (respawn > 0) return;
      Object.assign(drone, { alive: true, x: -30, y: 170, vx: 0, vy: 0, energy: drone.maxEnergy, guard: 3, power: Math.max(kit.power, drone.power - 1), pulses: Math.max(drone.pulses, 1) });
      return;
    }
    // Entrando pela esquerda (no começo e depois de uma queda) ele voa sozinho até a tela.
    if (drone.x < 60 && drone.guard > 1.8) { drone.x += 170 * STEP; return; }
    let dx = clamp(Number(input.dx) || 0, -1, 1), dy = clamp(Number(input.dy) || 0, -1, 1);
    const length = Math.hypot(dx, dy);
    if (length > 1) { dx /= length; dy /= length; }
    const ease = 1 - Math.exp(-STEP * 16);
    drone.vx += (dx * kit.speed - drone.vx) * ease;
    drone.vy += (dy * kit.speed - drone.vy) * ease;
    // O Gavião suga o ar: dá para resistir, mas não para ficar parado.
    const pull = boss?.state === "suck" ? 84 : 0;
    drone.x = clamp(drone.x + (drone.vx + pull) * STEP, 26, FIELD.w - 30);
    drone.y = clamp(drone.y + drone.vy * STEP, 44, 288);
    if (input.fire && drone.cool <= 0 && phase !== "intro") {
      drone.cool = kit.rate;
      const add = (oy, vy, power = 1) => shots.push({ id: nextId++, x: drone.x + 24, y: drone.y + oy, vx: 520, vy, power });
      if (drone.power === 1) add(2, 0);
      else if (drone.power === 2) { add(-4, 0); add(8, 0); }
      else if (drone.power === 3) { add(2, 0); add(-3, -90); add(7, 90); }
      else { add(2, 0, 2); add(-5, -90); add(9, 90); }
      onShot();
    }
    if (input.pulse && !pulseHeld && phase !== "intro") firePulse();
    pulseHeld = Boolean(input.pulse);
  };

  const moveObject = (object) => {
    object.age += STEP;
    object.flash = Math.max(0, object.flash - STEP);
    const { type, age } = object;
    if (type === "kite") { object.x += object.vx * STEP; object.y = object.y0 + Math.sin(age * 3.2 + 0.4) * 26; }
    else if (type === "crate") { object.x += object.vx * STEP; object.y = object.y0 + Math.sin(age * 1.8) * 10; }
    else if (type === "mine") { object.x += object.vx * STEP; object.y = object.y0 + Math.sin(age * 2.4 + object.seed) * 12; }
    else if (type === "scrap" || type === "bit") {
      object.x += object.vx * STEP;
      object.y += object.vy * STEP;
      if ((object.y < 48 && object.vy < 0) || (object.y > 288 && object.vy > 0)) object.vy *= -1;
    } else if (type === "wasp") {
      if (age > 6.4) { object.vx = Math.max(-260, (object.vx || 0) - 420 * STEP); object.x += object.vx * STEP; } // vai embora de rasante
      else {
        object.x += (object.stop - object.x) * (1 - Math.exp(-STEP * 2.4));
        object.y = clamp(object.y0 + Math.sin(age * 2.1 + object.seed) * 34, 48, 288);
        object.shootAt -= STEP;
        if (object.shootAt <= 0 && drone.alive) { object.shootAt = 1.9; aim(object, 172); onEnemyShot(); }
      }
    } else if (type === "cloud") {
      object.x += object.vx * STEP;
      // Escurece (aviso) e solta o raio até o chão.
      const beat = age % 2.6, before = object.zap;
      object.warn = beat > 1.3 && beat < 2.15 ? (beat - 1.3) / 0.85 : 0;
      object.zap = beat >= 2.15 && beat < 2.5;
      if (object.zap && !before) onZap();
      if (object.zap && drone.y > object.y && Math.abs(drone.x - object.x) < 20) hurtDrone();
    } else if (type === "lock") {
      object.x = house.x + DELIVERIES[leg].door - 34 + Math.cos(age * 1.3) * 10;
      object.y = 214 + Math.sin(age * 1.7) * 26;
      object.shootAt -= STEP;
      if (object.shootAt <= 0 && house.x < HOUSE_STOP + 60) {
        object.shootAt = 2.5;
        const count = 5 + leg * 2, turn = Math.atan2(drone.y - object.y, drone.x - object.x); // um dos tiros do anel vai sempre no drone: ficar parado não é seguro
        for (let i = 0; i < count; i += 1) shoot(object.x, object.y, Math.cos(turn + (i / count) * 6.283) * 112, Math.sin(turn + (i / count) * 6.283) * 112, "ring");
        onEnemyShot();
      }
    }
    if (drone.alive && Math.abs(object.x - drone.x) < object.r + 12 && Math.hypot(object.x - drone.x, (object.y - drone.y) * 1.2) < object.r + 9 && drone.guard <= 0) {
      hurtDrone();
      if (type !== "lock") damage(object, 3);
    }
    // Quem veio de trás (sugado pelo Gavião) sai pela direita.
    if (object.x < -50 || (object.vx > 0 && object.x > FIELD.w + 40)) object.dead = true;
  };

  const bossAttack = () => {
    const ratio = boss.hp / BOSS_HP;
    const list = ratio > 0.66 ? ["fan", "laser"] : ratio > 0.33 ? ["suck", "fan", "dive", "laser"] : ["laser", "dive", "fan", "suck"];
    boss.state = list[boss.turn % list.length];
    boss.turn += 1;
    boss.time = 0;
    boss.shotsLeft = ratio > 0.33 ? 3 : 4;
    boss.next = 0.45;
    boss.beamY = boss.y;
    boss.fired = false;
  };
  const moveBoss = () => {
    boss.time += STEP;
    boss.age += STEP;
    boss.flash = Math.max(0, boss.flash - STEP);
    const rage = boss.hp / BOSS_HP <= 0.33;
    const follow = (y, k) => { boss.y += (clamp(y, 84, 250) - boss.y) * (1 - Math.exp(-STEP * k)); };
    if (boss.state === "enter") {
      boss.x += (528 - boss.x) * (1 - Math.exp(-STEP * 2));
      if (boss.time > 2.6) { boss.state = "rest"; boss.time = 0; }
      return;
    }
    if (boss.state === "rest") {
      boss.x += (528 - boss.x) * (1 - Math.exp(-STEP * 3));
      boss.y += (166 + Math.sin(boss.age * 1.5) * 62 - boss.y) * (1 - Math.exp(-STEP * 3));
      if (boss.time > (rage ? 0.6 : 1)) bossAttack();
    } else if (boss.state === "fan") {
      follow(166 + Math.sin(boss.age * 1.5) * 70, 2);
      boss.next -= STEP;
      if (boss.next <= 0 && boss.shotsLeft > 0) {
        boss.shotsLeft -= 1;
        boss.next = 0.72;
        const count = rage ? 3 : 2;
        for (let i = -count; i <= count; i += 1) aim({ x: boss.x - 46, y: boss.y + 8 }, 168, i * 0.23);
        onEnemyShot();
      }
      if (!boss.shotsLeft && boss.next < 0) { boss.state = "rest"; boss.time = 0; }
    } else if (boss.state === "laser") {
      // Mira acompanhando o drone, trava a altura por um instante e dispara.
      if (boss.time < 0.95) { follow(drone.y, 4); boss.beamY = boss.y + 6; }
      if (boss.time > 1.4 && !boss.fired) { boss.fired = true; shake = 0.5; onLaser(); }
      if (boss.fired && boss.time < 2.2 && Math.abs(drone.y - boss.beamY) < 24 && drone.x < boss.x) hurtDrone();
      if (boss.time > 2.35) { boss.state = "rest"; boss.time = 0; }
    } else if (boss.state === "dive") {
      if (boss.time < 0.9) { follow(drone.y, 4); boss.x += 26 * STEP; }
      else if (boss.time < 1.75) boss.x = Math.max(96, boss.x - 620 * STEP);
      else { boss.x += (528 - boss.x) * (1 - Math.exp(-STEP * 3.4)); if (boss.time > 3) { boss.state = "rest"; boss.time = 0; } }
    } else if (boss.state === "suck") {
      follow(170, 2);
      boss.next -= STEP;
      if (boss.next <= 0 && boss.time < 2.5) { boss.next = 0.5; spawn("bit", -24, 70 + random() * 200, { vx: 165, vy: 0 }); }
      if (boss.time > 3) { boss.state = "rest"; boss.time = 0; }
    }
    if (drone.alive && ((drone.x - boss.x) / 58) ** 2 + ((drone.y - boss.y) / 40) ** 2 < 1) hurtDrone();
  };

  const collide = () => {
    for (const shot of shots) {
      shot.x += shot.vx * STEP;
      shot.y += shot.vy * STEP;
      if (shot.x > FIELD.w + 12 || shot.y < 0 || shot.y > FIELD.ground) { shot.dead = true; continue; }
      const target = objects.find((object) => !object.dead && object.x < FIELD.w + 8 && Math.hypot(object.x - shot.x, object.y - shot.y) < object.r + 6);
      if (target) { shot.dead = true; damage(target, shot.power); continue; }
      if (boss && phase === "boss" && ((shot.x - boss.x) / 60) ** 2 + ((shot.y - boss.y) / 42) ** 2 < 1) { shot.dead = true; damageBoss(shot.power); }
    }
    for (const bullet of bullets) {
      bullet.age += STEP;
      bullet.x += bullet.vx * STEP;
      bullet.y += bullet.vy * STEP;
      if (bullet.x < -12 || bullet.x > FIELD.w + 12 || bullet.y < -12 || bullet.y > FIELD.ground) bullet.dead = true;
      else if (drone.alive && Math.hypot(bullet.x - drone.x, bullet.y - drone.y) < bullet.r + 9 && hurtDrone()) bullet.dead = true;
    }
    for (const item of items) {
      item.age += STEP;
      const dx = drone.x - item.x, dy = drone.y - item.y, distanceTo = Math.hypot(dx, dy);
      if (drone.alive && kit.magnet && distanceTo < kit.magnet) { item.x += (dx / distanceTo) * 190 * STEP; item.y0 += (dy / distanceTo) * 190 * STEP; } else item.x -= 46 * STEP;
      item.y = item.y0 + Math.sin(item.age * 3) * 6;
      if (item.x < -20) item.dead = true;
      if (!drone.alive || distanceTo > 30) continue;
      item.dead = true;
      score += 300;
      if (item.type === "power") drone.power = Math.min(MAX_POWER, drone.power + 1);
      else if (item.type === "energy") drone.energy = Math.min(drone.maxEnergy, drone.energy + 2);
      else drone.pulses = Math.min(MAX_PULSES, drone.pulses + 1);
      popup(item.x, item.y - 16, `campaign.droneItem.${item.type}`, null, item.type === "power" ? "#ffd35a" : item.type === "energy" ? "#7dffb0" : "#7cf6ff");
      onItem(item.type);
    }
  };

  // ---------------------------------------------------------------- roteiro

  const bringHouse = () => {
    house = { index: leg, x: FIELD.w + 130, locked: leg < DELIVERIES.length - 1, delivered: false };
    if (house.locked) spawn("lock", FIELD.w + 100, 214, { hp: OBJECTS.lock.hp + leg * 4, shootAt: 1.4 });
    setPhase("approach");
    showBanner(house.locked ? "lock" : "last");
  };
  const direct = () => {
    phaseTime += STEP;
    if (phase === "intro") { if (phaseTime > 2.4) startLeg(); return; }
    if (phase === "flight") {
      legTime += STEP;
      while (queue.length && queue[0].at <= legTime) { const next = queue.shift(); spawn(next.type, FIELD.w + 30, next.y, { item: next.item }); lastSpawn = legTime; }
      // O trecho acaba quando o céu fica limpo (ou, no máximo, alguns segundos depois do último objeto).
      if (queue.length || !drone.alive || (objects.length && legTime - lastSpawn < 7)) return;
      if (leg === DELIVERIES.length - 1 && !boss) {
        objects = objects.filter((object) => object.x > drone.x + 60);
        boss = { x: FIELD.w + 110, y: 160, hp: BOSS_HP, maxHp: BOSS_HP, state: "enter", time: 0, age: 0, flash: 0, turn: 0, beamY: 160, fired: false };
        setPhase("boss");
        showBanner("boss");
        onBoss();
        return;
      }
      bringHouse();
      return;
    }
    if (phase === "bossdown") {
      boss.time += STEP;
      boss.x += 10 * STEP;
      boss.y += (24 + phaseTime * 44) * STEP;
      if (Math.floor(phaseTime * 7) !== Math.floor((phaseTime - STEP) * 7)) { boom(boss.x + (random() - 0.5) * 100, boss.y + (random() - 0.5) * 60, 22 + random() * 18); onBoom("boss"); }
      if (phaseTime < 2.8) return;
      boom(boss.x, boss.y, 70);
      boss = null;
      drone.energy = drone.maxEnergy;
      bringHouse();
      return;
    }
    if (phase === "approach") {
      house.locked = objects.some((object) => object.type === "lock");
      const { door } = DELIVERIES[leg];
      const parked = house.x <= HOUSE_STOP + 0.5;
      const near = drone.alive && parked && !house.locked && Math.hypot(drone.x - house.x - door, drone.y - DROP_Y) < 26;
      dock = clamp(dock + (near ? STEP / DOCK_SECONDS : -STEP * 1.5), 0, 1);
      if (dock < 1) return;
      delivered += 1;
      house.delivered = true;
      score += 1000;
      bullets = [];
      drone.energy = Math.min(drone.maxEnergy, drone.energy + 2);
      setPhase("party");
      showBanner(delivered === DELIVERIES.length ? "won" : "delivered");
      onDeliver(delivered);
      return;
    }
    if (phase === "party" && phaseTime > (delivered === DELIVERIES.length ? 4.6 : 2.5)) {
      if (delivered === DELIVERIES.length) { setPhase("won"); return; }
      leg += 1;
      const last = house;
      startLeg();
      house = last; // a casa entregue vai ficando para trás
    }
  };

  const tick = (input = {}) => {
    time += STEP;
    banner.time += STEP;
    shake = Math.max(0, shake - STEP);
    direct();
    if (phase === "won") return "win";
    // A rolagem freia quando a casa chega e volta a acelerar depois da entrega.
    const goal = phase === "party" ? 0 : phase === "approach" ? clamp((house.x - HOUSE_STOP) * 1.6, 0, SCROLL * 1.5) : SCROLL;
    scroll = phase === "approach" ? Math.min(goal, scroll + 160 * STEP) : scroll + (goal - scroll) * (1 - Math.exp(-STEP * 3));
    distance += scroll * STEP;
    if (house) { house.x -= scroll * STEP; if (house.x < -160 && phase !== "approach") house = null; }
    moveDrone(input);
    for (const object of [...objects]) if (!object.dead) moveObject(object);
    if (boss && phase === "boss") moveBoss();
    collide();
    if (wave) { wave.age += STEP; if (wave.age > 0.6) wave = null; }
    for (const entry of [...booms, ...popups]) entry.age += STEP;
    booms = booms.filter((entry) => entry.age < 0.6);
    popups = popups.filter((entry) => entry.age < 1.3);
    [objects, shots, bullets, items] = [objects, shots, bullets, items].map((list) => list.filter((entry) => !entry.dead));
    return phase === "lost" && phaseTime > 2.4 ? "defeat" : null;
  };

  const view = () => ({
    time, phase, phaseTime, leg, distance, scroll, score, delivered, lives: livesLeft, drone, house, boss, dock, wave, shake, banner,
    objects, shots, bullets, items, booms, popups,
    // Hora do dia na missão: começa de tarde e a última entrega é à noite.
    dusk: clamp((leg + (phase === "flight" ? Math.min(1, legTime / 14) : phase === "approach" || phase === "party" ? 1 : phase === "intro" ? 0 : 1)) / DELIVERIES.length, 0, 1),
  });

  return { tick, view, damageBoss };
}
