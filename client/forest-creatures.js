// Fase 2 (Bosque dos Sussurros): insetos arcade, o capitão e a jaula do centro.
// Os sprites são desenhados como pixel art em grade (cada "pixel" vira 2px na arena)
// e são espelhados a partir da metade esquerda, para ficarem simétricos.
import { TILE_SIZE } from "../shared/constants.js";

const SCALE = 2;

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

/** Cada linha traz só as colunas 0..7; a coluna 7 é o eixo e o resto é espelhado. */
const mirror = (rows) => rows.map((half) => half + [...half.slice(0, -1)].reverse().join(""));

const spriteCache = new Map();
function spriteCanvas(key, rows, palette) {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = rows[0].length * SCALE;
  canvas.height = rows.length * SCALE;
  const context = canvas.getContext("2d");
  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      const color = palette[cell];
      if (color) px(context, color, x * SCALE, y * SCALE, SCALE, SCALE);
    });
  });
  spriteCache.set(key, canvas);
  return canvas;
}

// Visto de costas (andando para cima), os olhos somem.
const backView = (rows) => rows.map((row) => row.replace(/[ew]/g, "d"));

// --- Besouro: carapaça brilhante dividida ao meio e chifre na cabeça ---
const BEETLE_FRAMES = [
  mirror([
    ".......h",
    "......hH",
    "......kh",
    "....kkdd",
    "...kdewd",
    "...kdddd",
    ".lkkkkkk",
    "l.kgGggk",
    ".kgGGggk",
    "lkgGgggk",
    ".kgggggk",
    ".kdggggk",
    "l.kdgggk",
    "...kdddk",
    "....kkkk",
  ]),
  mirror([
    ".......h",
    "......hH",
    "......kh",
    "....kkdd",
    "...kdewd",
    "l..kdddd",
    "..kkkkkk",
    "..kgGggk",
    "lkgGGggk",
    ".kgGgggk",
    "lkgggggk",
    ".kdggggk",
    "..kdgggk",
    "l..kdddk",
    "....kkkk",
  ]),
];

// --- Mariposa: asas grandes com "olhos", voa por cima dos tocos ---
const MOTH_FRAMES = [
  mirror([
    "..a.....",
    "...a....",
    "....akkk",
    "kk..kfef",
    "kWWkkfff",
    "kWWWWkfb",
    "kWocWkbf",
    "kWooWkfb",
    "kVWWWkbf",
    ".kVVWkfb",
    "..kVVkbf",
    "...kVkfb",
    "....kkkf",
    ".......k",
  ]),
  mirror([
    "..a.....",
    "...a....",
    "....akkk",
    "....kfef",
    "...kkfff",
    "..kWWkfb",
    "..kWokbf",
    "..kWWkfb",
    "..kVWkbf",
    "...kVkfb",
    "...kVkbf",
    "....kkfb",
    "....kkkf",
    ".......k",
  ]),
];

// --- Louva-deus: cabeça triangular, olhos enormes e patas em garra ---
const MANTIS_FRAMES = [
  mirror([
    ".a......",
    "..a.....",
    "..kkkkkk",
    ".kewgggg",
    ".keegggg",
    "..kkgggg",
    "...kkgdg",
    ".t...kgk",
    ".sk..kgk",
    ".ss.kGgk",
    "..sskggk",
    "....kggk",
    "....kdgk",
    ".l..kdgk",
    "l...kddk",
    ".....kkk",
  ]),
  mirror([
    ".a......",
    "..a.....",
    "..kkkkkk",
    ".kewgggg",
    ".keegggg",
    "..kkgggg",
    "...kkgdg",
    "t....kgk",
    "ss...kgk",
    ".sss.kgk",
    "...sskgk",
    "....kggk",
    "....kdgk",
    "l...kdgk",
    ".l..kddk",
    ".....kkk",
  ]),
];

export const INSECT_TYPES = Object.freeze({
  beetle: {
    frames: BEETLE_FRAMES,
    palettes: [
      { k: "#07120d", d: "#1f6b3c", g: "#3fae5a", G: "#b6ff9a", h: "#e6ff9a", H: "#ffffff", e: "#ff3d5a", w: "#ffffff", l: "#0b1a12" },
      { k: "#07120d", d: "#225a6b", g: "#3c9fb0", G: "#a8f7ff", h: "#e6ff9a", H: "#ffffff", e: "#ff3d5a", w: "#ffffff", l: "#0b1a12" },
    ],
    hover: 0,
  },
  moth: {
    frames: MOTH_FRAMES,
    palettes: [
      { k: "#120d07", W: "#d9c27d", V: "#8a7448", o: "#2c3d3a", c: "#8ff0d2", f: "#f1e6c6", b: "#6b5a3a", a: "#f1e6c6", e: "#ff3d5a" },
      { k: "#0f0a16", W: "#b89cff", V: "#6a4fb0", o: "#22183d", c: "#ffd86c", f: "#efe1ff", b: "#4c3a7a", a: "#efe1ff", e: "#ff3d5a" },
    ],
    hover: 9,
  },
  mantis: {
    frames: MANTIS_FRAMES,
    palettes: [
      { k: "#06140b", g: "#6fd46a", G: "#c8ff9a", d: "#2e7a45", e: "#ffb02e", w: "#fff6c8", s: "#4fb860", t: "#e8ffb0", l: "#0d2414", a: "#c8ff9a" },
    ],
    hover: 0,
  },
});

/**
 * Desenha um inseto vivo ou morrendo. `enemy` traz x/y em pixels, tipo, direção,
 * variante e o estado de perseguição (o louva-deus mostra "!" quando caça).
 */
export function drawForestInsect(context, enemy, time) {
  const kind = INSECT_TYPES[enemy.type] || INSECT_TYPES.beetle;
  const palette = kind.palettes[enemy.variant % kind.palettes.length];
  const x = Math.round(enemy.x), y = Math.round(enemy.y);

  if (enemy.dying) {
    // Morte arcade: pisca branco, gira e encolhe até sumir.
    const progress = Math.min(1, enemy.dying / 0.7);
    context.save();
    context.translate(x, y);
    context.rotate(progress * Math.PI * 1.5);
    context.scale(1 - progress * 0.8, 1 - progress * 0.8);
    context.globalAlpha = 1 - progress * 0.6;
    const flash = Math.floor(enemy.dying * 20) % 2 === 0;
    const sprite = spriteCanvas(`${enemy.type}-${enemy.variant}-0-${flash ? "w" : "n"}`, kind.frames[0], flash
      ? Object.fromEntries(Object.keys(palette).map((key) => [key, "#ffffff"]))
      : palette);
    context.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
    context.restore();
    return;
  }

  const hover = kind.hover ? kind.hover + Math.round(Math.sin(time * 5 + enemy.id) * 2) : 0;
  // Sombra no chão (afasta quando a mariposa sobe).
  context.fillStyle = "rgba(0,0,0,.42)";
  context.beginPath();
  context.ellipse(x, y + 13, hover ? 9 : 13, hover ? 3 : 4, 0, 0, Math.PI * 2);
  context.fill();

  // Brilho elétrico de quem se alimenta da carga do bosque.
  const pulse = 0.18 + Math.sin(time * 4 + enemy.id * 2) * 0.08;
  const aura = context.createRadialGradient(x, y - hover, 0, x, y - hover, 22);
  aura.addColorStop(0, `rgba(140,255,220,${pulse})`);
  aura.addColorStop(1, "rgba(140,255,220,0)");
  context.fillStyle = aura;
  context.fillRect(x - 22, y - hover - 22, 44, 44);

  const frameRate = enemy.type === "moth" ? 14 : enemy.chasing ? 12 : 7;
  const frame = Math.floor(time * frameRate + enemy.id) % 2;
  const rows = enemy.dir === "up" ? backView(kind.frames[frame]) : kind.frames[frame];
  const sprite = spriteCanvas(`${enemy.type}-${enemy.variant}-${frame}-${enemy.dir === "up" ? "b" : "f"}`, rows, palette);
  // Leve balanço lateral na direção do passo.
  const lean = enemy.dir === "left" ? -1 : enemy.dir === "right" ? 1 : 0;
  const bob = enemy.type === "moth" ? 0 : frame;
  context.save();
  context.translate(x, y - hover - bob);
  if (lean) context.transform(1, 0, lean * 0.12, 1, 0, 0);
  context.drawImage(sprite, -sprite.width / 2, -sprite.height / 2 - 2);
  context.restore();

  if (enemy.chasing) {
    const blink = Math.floor(time * 6) % 2;
    px(context, "#05070d", x - 3, y - 36, 6, 11);
    px(context, blink ? "#ff4d6d" : "#ffd24d", x - 1, y - 35, 2, 6);
    px(context, blink ? "#ff4d6d" : "#ffd24d", x - 1, y - 28, 2, 2);
  }
}

// --- Capitão: chapéu de marinheiro, barba branca e casaco azul ---
const CAPTAIN = mirror([
  "....kkkk",
  "...knnnn",
  "..knNNNy",
  ".kkkkkkk",
  "..ksssss",
  "..ksesss",
  "..kbsssS",
  "..kbbbbb",
  "...kbBbb",
  "..kckbbb",
  ".kcCcccy",
  ".kcCcccc",
  ".kcCcccy",
  "..kcccck",
  "..kdddkk",
  "..kk..kk",
]);
const CAPTAIN_PALETTE = {
  k: "#0a0f1c", n: "#1d2b4f", N: "#34508a", y: "#ffd24d", s: "#f1b98a", S: "#c98a62",
  e: "#0a0f1c", b: "#eef2f4", B: "#b9c4cc", c: "#2a5fa8", C: "#4d86d6", d: "#1b2233",
};

/** Desenha o capitão com os pés em (x, y). Também usado na cutscene e no porto. */
export function drawCaptain(context, x, y, time, { waving = false, worried = false } = {}) {
  const sprite = spriteCanvas("captain", CAPTAIN, CAPTAIN_PALETTE);
  const jump = waving ? Math.round(Math.abs(Math.sin(time * 7)) * 6) : 0;
  const shake = worried ? Math.round(Math.sin(time * 18)) : 0;
  const left = x - sprite.width / 2 + shake, top = y - sprite.height - jump;
  context.drawImage(sprite, left, top);
  if (waving) {
    // Braços para cima, acenando.
    const wave = Math.floor(time * 8) % 2 ? -2 : 0;
    for (const side of [-1, 1]) {
      const handX = x + side * 15 - 2 + shake;
      px(context, "#0a0f1c", handX - 1, top + 9 + wave, 6, 13);
      px(context, "#2a5fa8", handX, top + 12 + wave, 4, 9);
      px(context, "#f1b98a", handX, top + 9 + wave, 4, 4);
    }
  } else if (worried && Math.floor(time * 2) % 3 === 0) {
    // Gota de suor.
    px(context, "#8ff0ff", left + 25, top + 8, 2, 4);
  }
}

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
      const bx = centerX + Math.cos(angle) * distance, by = floorY - 22 + Math.sin(angle) * distance + fall;
      context.globalAlpha = Math.max(0, 1 - t * 0.7);
      px(context, "#3a2616", bx - 2, by - 6, 4, 12);
      px(context, "#b07a45", bx - 1, by - 5, 2, 10);
    }
    context.globalAlpha = 1;
    px(context, "#2a1b12", left + 2, floorY - 3, 36, 6);
    px(context, "#6b4527", left + 3, floorY - 2, 34, 3);
    drawCaptain(context, centerX, floorY - 2, time, { waving: true });
    return;
  }

  const damage = cage.maxHp - cage.hp; // 0..maxHp-1
  const hitFlash = cage.hitFlash > 0 && Math.floor(cage.hitFlash * 24) % 2 === 0;
  const shakeX = cage.hitFlash > 0 ? Math.round(Math.sin(time * 60) * 2) : 0;

  context.fillStyle = "rgba(0,0,0,.45)";
  context.beginPath(); context.ellipse(centerX, floorY + 3, 22, 6, 0, 0, Math.PI * 2); context.fill();

  // Capitão atrás das grades.
  drawCaptain(context, centerX + shakeX, floorY - 5, time, { worried: true });

  // Base e teto de madeira.
  const barTop = top - 14;
  px(context, "#2a1b12", left + 1 + shakeX, floorY - 4, 38, 8);
  px(context, "#8a5b31", left + 2 + shakeX, floorY - 3, 36, 3);
  px(context, "#5a3b26", left + 2 + shakeX, floorY, 36, 3);
  px(context, "#2a1b12", left - 1 + shakeX, barTop - 6, 42, 8);
  px(context, "#a66c36", left + shakeX, barTop - 5, 40, 3);
  px(context, "#6b4527", left + shakeX, barTop - 2, 40, 3);
  // Argola no topo.
  px(context, "#2a1b12", centerX - 4 + shakeX, barTop - 12, 8, 7);
  px(context, "#8c96a0", centerX - 3 + shakeX, barTop - 11, 6, 2);
  px(context, "#8c96a0", centerX - 3 + shakeX, barTop - 11, 2, 5);
  px(context, "#8c96a0", centerX + 1 + shakeX, barTop - 11, 2, 5);

  // Grades: poucas e finas, para o rosto do capitão aparecer entre elas.
  // As que já quebraram somem e as danificadas ficam tortas.
  const bars = [2, 12, 26, 36];
  const missing = damage >= 2 ? [2] : [];
  const bent = damage >= 1 ? [1, 2] : [];
  bars.forEach((bx, index) => {
    if (missing.includes(index)) {
      // Toco de grade quebrada.
      px(context, "#141820", left + bx - 1 + shakeX, barTop + 1, 4, 6);
      px(context, "#141820", left + bx - 1 + shakeX, floorY - 9, 4, 5);
      return;
    }
    const bend = bent.includes(index) ? (index < 2 ? -3 : 3) : 0;
    const height = floorY - 4 - (barTop + 1);
    const color = cage.locked ? (hitFlash ? "#ffffff" : "#b4c0cc") : (hitFlash ? "#ffe4a8" : "#8c7a66");
    for (let segment = 0; segment < height; segment += 4) {
      const offset = Math.round(Math.sin((segment / height) * Math.PI) * bend);
      px(context, "#141820", left + bx - 1 + offset + shakeX, barTop + 1 + segment, 4, 4);
      px(context, color, left + bx + offset + shakeX, barTop + 1 + segment, 2, 4);
    }
  });

  // Cadeado preso no rodapé da jaula.
  const lockY = floorY - 7;
  px(context, "#141820", centerX - 6 + shakeX, lockY - 6, 12, 14);
  px(context, cage.locked ? "#c9d3db" : "#8c7a5a", centerX - 3 + shakeX, lockY - 5, 6, 2);
  px(context, cage.locked ? "#ffd24d" : "#9c7a3a", centerX - 5 + shakeX, lockY - 1, 10, 8);
  px(context, "#141820", centerX - 1 + shakeX, lockY + 1, 2, 4);
  if (!cage.locked) {
    // Rachaduras conforme o dano.
    if (damage >= 1) px(context, "#141820", centerX + 2 + shakeX, lockY, 1, 6);
    if (damage >= 2) px(context, "#141820", centerX - 4 + shakeX, lockY + 2, 3, 1);
  }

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
  const kind = INSECT_TYPES[type] || INSECT_TYPES.beetle;
  return spriteCanvas(`${type}-${variant}-0-f`, kind.frames[0], kind.palettes[variant % kind.palettes.length]);
}
