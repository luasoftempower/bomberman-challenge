// Fase 2 (Bosque dos Sussurros): insetos arcade, o capitão e a jaula do centro.
// Tudo é esculpido com o pincel do jogo (client/sculpt.js), no mesmo traço do personagem principal.
import { TILE_SIZE } from "../shared/constants.js";
import { drawNpc, questMark } from "./people.js";
import { INK, R, castShadow, sculpt, solid } from "./sculpt.js";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

// Para onde a cabeça aponta em cada direção.
const HEADING = { down: [0, 1], up: [0, -1], left: [1, 0], right: [1, 0] };

/** Besouro: carapaça que brilha como esmalte, chifre claro e olhos vermelhos. */
function beetle(s, cx, cy, [dx, dy], frame, ramp) {
  const legs = frame ? [2, -2, 2] : [-2, 2, -2];
  for (let i = 0; i < 3; i += 1) for (const side of [-1, 1]) {
    const y = cy - 5 + i * 6, swing = legs[i] * side;
    if (dx) s.limb(cx - 8 + i * 7, cy + 7, 1.4, cx - 9 + i * 7 + swing, cy + 14, 1.1, R.iron); else s.limb(cx + side * 10, y, 1.4, cx + side * 17, y + 3 + swing, 1.1, R.iron);
  }
  const head = () => {
    const hx = cx + dx * 13, hy = cy + (dy > 0 ? 8 : dy < 0 ? -11 : -1);
    s.ball(hx, hy, 8, 6.6, tonesDark(ramp));
    // Chifre em forquilha.
    if (dy < 0) { s.limb(hx, hy - 4, 2.2, hx, hy - 10, 1.2, R.brass); return; }
    s.limb(hx + dx * 5, hy - 4, 2.4, hx + dx * 12, hy - 12, 1.3, R.brass); if (!dx) { s.limb(hx, hy - 10, 1.4, hx - 4, hy - 14, 1, R.brass); s.limb(hx, hy - 10, 1.4, hx + 4, hy - 14, 1, R.brass); }
    for (const side of dx ? [0.6] : [-1, 1]) { s.ball(hx + side * 4.4, hy + 0.5, 2.6, 2.8, R.red, { shine: false }); s.px(hx + side * 4.4 - 1, hy - 1, "#ffffff"); }
  };
  if (dy <= 0 && !dx) head();
  s.ball(cx - dx * 2, cy, 14, 12, ramp, { power: 2.3 });
  if (dx) s.path([[cx - 14, cy + 4], [cx - 4, cy + 6], [cx + 9, cy + 3]], ramp[0]); else s.line(cx, cy - 11, cx, cy + 11, ramp[0]).line(cx + 1, cy - 9, cx + 1, cy + 9, ramp[4]);
  for (const [a, b] of [[-7, -3], [6, 2], [-6, 5], [7, -5]]) s.ball(cx + a - dx * 2, cy + b, 2, 1.8, ramp, { out: ramp[1], bias: 0.25, shine: false });
  if (dy > 0 || dx) head();
}
const tonesDark = (ramp) => [ramp[0], ramp[0], ramp[1], ramp[1], ramp[2], ramp[4]];

/** Mariposa: asas grandes com "olhos", corpo peludo e antenas de pena. */
function moth(s, cx, cy, [dx, dy], frame, ramp) {
  const open = frame ? 0.6 : 1;
  for (const side of [-1, 1]) {
    const w = (n) => cx + side * n * open;
    s.poly([[cx + side * 2, cy + 1], [w(15), cy + 4], [w(14), cy + 12], [w(8), cy + 15], [cx + side * 2, cy + 8]], ramp, (x, y) => 0.6 - (y - cy) / 40);
    s.poly([[cx + side * 2, cy - 4], [w(12), cy - 14], [w(20), cy - 12], [w(21), cy - 3], [w(14), cy + 5], [cx + side * 2, cy + 3]], ramp, (x, y) => 0.82 - Math.abs(x - cx) / 90 - (y - cy + 14) / 60);
    s.ball(w(14), cy - 5, 4.4 * open, 4.2, R.iron, { shine: false, out: ramp[1] }); s.ball(w(14), cy - 5, 2.4 * open, 2.4, R.gold, { out: null });
    s.line(w(5), cy - 6, w(12), cy - 12, ramp[1]).line(w(5), cy + 3, w(11), cy + 11, ramp[1]);
  }
  s.ball(cx, cy + 5, 4.6, 8, R.cream); for (const y of [4, 8, 11]) s.line(cx - 3, cy + y, cx + 3, cy + y, R.cream[1]);
  s.ball(cx, cy - 6, 6.4, 5.8, R.cream);
  for (const side of [-1, 1]) { s.path([[cx + side * 3, cy - 11], [cx + side * 7, cy - 16], [cx + side * 10, cy - 16]], INK); s.px(cx + side * 6, cy - 13, R.cream[4]).px(cx + side * 9, cy - 15, R.cream[4]); }
  if (dy >= 0) for (const side of dx ? [1.3, -0.1] : [-1, 1]) { s.ball(cx + side * 3, cy - 6, 2.2, 2.4, R.red, { shine: false, out: INK }); s.px(cx + side * 3 - 1, cy - 7, "#ffffff"); }
}

/** Louva-deus: cabeça triangular, olhos enormes e patas em foice. */
function mantis(s, cx, cy, [dx, dy], frame, ramp) {
  for (const side of [-1, 1]) for (const [i, y] of [[0, 6], [1, 11]]) { const lift = (frame + i) % 2 ? 2 : 0; s.limb(cx + side * 3, cy + y - 3, 1.3, cx + side * 12, cy + y - 4 - lift, 1, ramp); s.limb(cx + side * 12, cy + y - 4 - lift, 1, cx + side * 14, cy + 17 - lift, 0.9, ramp); }
  s.ball(cx - dx * 5, cy + 7, 6, 10, ramp); s.line(cx - dx * 5, cy, cx - dx * 5, cy + 16, ramp[1]);
  s.limb(cx, cy, 3.6, cx + dx * 2, cy - 9, 2.8, ramp);
  const claws = () => { for (const side of dx ? [1, 0.55] : [-1, 1]) { const up = frame ? -2 : 1, ex = cx + side * 13; s.limb(cx + side * 3, cy - 5, 2, ex, cy + 1 + up, 2.2, ramp); s.limb(ex, cy + 1 + up, 2.4, ex - side * 1 + dx * 3, cy - 12 + up, 1.2, ramp); for (let i = 0; i < 3; i += 1) s.px(ex - side * 3, cy - 3 - i * 3 + up, R.cream[5]); } };
  if (dy < 0) claws();
  const hx = cx + dx * 4, hy = cy - 15;
  for (const side of [-1, 1]) s.path([[hx + side * 3, hy - 4], [hx + side * 7, hy - 11], [hx + side * 11, hy - 12]], INK);
  s.poly([[hx - 10, hy - 5], [hx + 10, hy - 5], [hx + 5, hy + 3], [hx, hy + 8], [hx - 5, hy + 3]], ramp, (x, y) => 0.86 - (x - hx + 10) / 60 - (y - hy + 5) / 40);
  if (dy >= 0) { for (const side of dx ? [0.2, 1.1] : [-1, 1]) { s.ball(hx + side * 7, hy - 3, 4, 4.4, R.gold); s.ball(hx + side * 6.4, hy - 2, 1.5, 2, R.iron, { shine: false, out: null }); } s.line(hx - 1, hy + 4, hx + 1, hy + 4, INK); }
  if (dy >= 0) claws();
}

export const INSECT_TYPES = Object.freeze({
  beetle: { paint: beetle, ramps: [R.leaf, R.blue], hover: 0 },
  moth: { paint: moth, ramps: [R.sand, R.purple], hover: 9 },
  mantis: { paint: mantis, ramps: [R.moss], hover: 0 },
});
const insectPiece = (type, variant, dir, frame) => {
  const kind = INSECT_TYPES[type] || INSECT_TYPES.beetle, ramp = kind.ramps[variant % kind.ramps.length], view = dir === "left" || dir === "right" ? "side" : dir;
  return sculpt(`insect:${type}:${ramp[3]}:${view}:${frame}`, 56, 56, (s) => kind.paint(s, 28, 30, HEADING[dir] || HEADING.down, frame, ramp));
};

/**
 * Desenha um inseto vivo ou morrendo. `enemy` traz x/y em pixels, tipo, direção,
 * variante e o estado de perseguição (o louva-deus mostra "!" quando caça).
 */
export function drawForestInsect(context, enemy, time) {
  const kind = INSECT_TYPES[enemy.type] || INSECT_TYPES.beetle, x = Math.round(enemy.x), y = Math.round(enemy.y);
  if (enemy.dying) {
    // Morte arcade: pisca branco, gira e encolhe até sumir.
    const progress = Math.min(1, enemy.dying / 0.7), image = insectPiece(enemy.type, enemy.variant, "down", 0);
    context.save();
    context.translate(x, y);
    context.rotate(progress * Math.PI * 1.5);
    context.scale(1 - progress * 0.8, 1 - progress * 0.8);
    context.globalAlpha = 1 - progress * 0.6;
    (Math.floor(enemy.dying * 20) % 2 === 0 ? solid(image) : image).draw(context, -28, -30);
    context.restore();
    return;
  }
  const hover = kind.hover ? kind.hover + Math.round(Math.sin(time * 5 + enemy.id) * 2) : 0;
  castShadow(context, x, y + 14, hover ? 11 : 16, hover ? 3 : 5, 0.42);
  // Brilho elétrico de quem se alimenta da carga do bosque.
  const pulse = 0.2 + Math.sin(time * 4 + enemy.id * 2) * 0.08;
  const aura = context.createRadialGradient(x, y - hover, 0, x, y - hover, 26);
  aura.addColorStop(0, `rgba(140,255,220,${pulse})`);
  aura.addColorStop(1, "rgba(140,255,220,0)");
  context.fillStyle = aura;
  context.fillRect(x - 26, y - hover - 26, 52, 52);
  const frame = Math.floor(time * (enemy.type === "moth" ? 14 : enemy.chasing ? 12 : 7) + enemy.id) % 2;
  insectPiece(enemy.type, enemy.variant, enemy.dir, frame).draw(context, x - 28, y - 32 - hover - (enemy.type === "moth" ? 0 : frame), { flip: enemy.dir === "left" });
  if (enemy.chasing) questMark(context, x, y - 30, time);
}

/** Desenha o capitão com os pés em (x, y). Também usado na cutscene e no porto. */
export function drawCaptain(context, x, y, time, { waving = false, worried = false } = {}) {
  const { cx, headY } = drawNpc(context, "captain", x, y, time, { cheer: waving, scared: worried });
  // Gota de suor.
  if (worried && Math.floor(time * 2) % 3 === 0) { px(context, "#2a8ad0", cx + 13, headY - 8, 2, 5); px(context, "#c2f6ff", cx + 13, headY - 8, 1, 3); }
}

const cageBase = () => sculpt("cage-base", 52, 18, (s) => { s.block(3, 3, 46, 13, R.darkwood, { top: 7, r: 3 }); for (const x of [14, 26, 37]) s.line(x, 5, x, 14, R.darkwood[0]); });
/** Grades da jaula (56×76): poucas e finas, para o rosto do capitão aparecer; entortam e somem com o dano. */
const cageBars = (damage, locked) => sculpt(`cage-bars:${damage}:${locked}`, 56, 76, (s) => {
  const metal = locked ? R.steel : R.iron;
  s.limb(28, 9, 6, 28, 9, 6, metal); s.shape(24, 5, 32, 13, (x, y) => Math.hypot(x - 28, y - 9) < 3, () => 0.1, R.iron, { out: null }); for (let y = 6; y < 12; y += 1) for (let x = 25; x < 31; x += 1) if (Math.hypot(x - 27.6, y - 8.6) < 3) s.erase(x, y);
  [10, 20, 36, 46].forEach((x, i) => {
    if (damage >= 2 && i === 2) { s.limb(x, 22, 1.8, x + 2, 28, 1.6, metal); s.limb(x, 64, 1.8, x - 1, 58, 1.6, metal); return; }
    const bend = damage >= 1 && (i === 1 || i === 2) ? (i === 1 ? -5 : 5) : 0;
    s.limb(x, 20, 1.8, x + bend, 42, 1.8, metal); s.limb(x + bend, 42, 1.8, x, 65, 1.8, metal);
  });
  s.block(5, 14, 46, 11, R.wood, { top: 6, r: 3 }); for (const x of [10, 46]) s.ball(x, 20, 1.6, 1.6, R.brass, { shine: false });
  // Cadeado preso no rodapé.
  s.limb(24, 58, 1.2, 24, 54, 1.2, R.steel); s.limb(32, 58, 1.2, 32, 54, 1.2, R.steel); s.limb(24, 53, 1.2, 32, 53, 1.2, R.steel);
  s.slab(21, 57, 14, 12, locked ? R.gold : R.copper, { r: 3, light: 0.7 }); s.rect(27, 61, 2, 5, INK).rect(26, 61, 4, 2, INK);
  if (damage >= 1) s.path([[31, 57], [30, 61], [33, 64]], INK); if (damage >= 2) s.path([[22, 63], [25, 65], [24, 69]], INK);
});

/**
 * Jaula do capitão no centro da clareira. Enquanto há insetos, um escudo elétrico
 * protege as grades (imune). Depois, cada explosão entorta e quebra uma parte.
 */
export function drawCaptainCage(context, cage, time) {
  const left = cage.x * TILE_SIZE, top = cage.y * TILE_SIZE;
  const centerX = left + TILE_SIZE / 2, floorY = top + 36;

  if (cage.broken) {
    // Grades voando para os lados e o capitão comemorando livre.
    const t = cage.brokenFor;
    for (let i = 0; i < 8; i += 1) {
      const angle = -Math.PI / 2 + (i - 3.5) * 0.42;
      const distance = Math.min(1, t * 1.6) * (34 + (i % 3) * 10);
      const fall = Math.max(0, t - 0.25) * Math.max(0, t - 0.25) * 90;
      context.globalAlpha = Math.max(0, 1 - t * 0.7);
      sculpt(`cage-splinter:${i % 3}`, 16, 18, (s) => s.limb(4 + (i % 3) * 3, 3, 1.8, 12 - (i % 3) * 3, 14, 1.8, i % 2 ? R.wood : R.steel)).draw(context, centerX + Math.cos(angle) * distance - 8, floorY - 31 + Math.sin(angle) * distance + fall);
    }
    context.globalAlpha = 1;
    cageBase().draw(context, left - 6, floorY - 8);
    drawCaptain(context, centerX, floorY - 2, time, { waving: true });
    return;
  }

  const damage = cage.maxHp - cage.hp; // 0..maxHp-1
  const hitFlash = cage.hitFlash > 0 && Math.floor(cage.hitFlash * 24) % 2 === 0;
  const shakeX = cage.hitFlash > 0 ? Math.round(Math.sin(time * 60) * 2) : 0;
  const barTop = top - 14;
  castShadow(context, centerX + 2, floorY + 4, 26, 7, 0.45);
  cageBase().draw(context, left - 6 + shakeX, floorY - 8);
  // Capitão atrás das grades.
  drawCaptain(context, centerX + shakeX, floorY - 5, time, { worried: true });
  const bars = cageBars(Math.min(2, damage), cage.locked);
  (hitFlash ? solid(bars, cage.locked ? "#ffffff" : "#ffe4a8") : bars).draw(context, left - 8 + shakeX, top - 34);

  if (cage.locked) {
    // Escudo elétrico: deixa claro que a jaula ainda não leva dano.
    const pulse = 0.25 + Math.sin(time * 5) * 0.12 + (cage.hitFlash > 0 ? 0.35 : 0);
    context.save();
    context.globalCompositeOperation = "lighter";
    context.strokeStyle = `rgba(110,240,255,${pulse + 0.25})`;
    context.lineWidth = 2;
    context.fillStyle = `rgba(80,220,255,${pulse * 0.45})`;
    context.beginPath();
    context.roundRect(left - 4, barTop - 16, 48, floorY - barTop + 24, 10);
    context.fill();
    context.stroke();
    // Faíscas correndo pela borda do escudo.
    for (let i = 0; i < 3; i += 1) {
      const travel = (time * 0.7 + i / 3) % 1;
      const sx = left - 4 + travel * 48, sy = i % 2 ? barTop - 16 : floorY + 8;
      px(context, "#f4ffff", sx - 1, sy - 1, 3, 3);
    }
    context.restore();
  } else {
    // Vida restante da jaula, em blocos arcade acima dela.
    for (let i = 0; i < cage.maxHp; i += 1) {
      const filled = i < cage.hp;
      px(context, "#05070d", left + 7 + i * 9, barTop - 24, 8, 6);
      px(context, filled ? (hitFlash ? "#ffffff" : "#ff6b3d") : "#2b2f3a", left + 8 + i * 9, barTop - 23, 6, 4);
    }
  }
}

/** Ícone pequeno do inseto para a barra lateral e o placar. */
export function insectIconCanvas(type, variant = 0) {
  return insectPiece(type, variant, "down", 0).canvas();
}
