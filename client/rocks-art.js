// Pedreira Elétrica: área rochosa no norte da ilha, palco da fase 3 da campanha.
// 1 pixel da arte = 1 unidade do mapa, esculpida com o mesmo pincel do jogo (sculpt.js). O chão fica
// abaixo do personagem; cada rocha é um sprite próprio, ordenado pela base para ele poder passar atrás dela.
import { INK, R, Sculpt, hash as grain, noise, sculpt } from "./sculpt.js";
import { crystalShard } from "./props.js";

// Retângulo do chão da pedreira, em unidades do mapa.
export const ROCK_FIELD_BOUNDS = { x: 410, y: 150, width: 460, height: 300 };

// Manchas que formam o chão de pedra (elipses unidas).
const GROUND_BLOBS = [
  { x: 640, y: 290, rx: 182, ry: 106 },
  { x: 535, y: 239, rx: 90, ry: 64 },
  { x: 733, y: 230, rx: 88, ry: 60 },
  { x: 523, y: 350, rx: 78, ry: 54 },
  { x: 763, y: 350, rx: 74, ry: 54 },
];

/**
 * Rochas da pedreira. (x, y) é o centro da base, onde a rocha toca o chão.
 * kind: "boulder" (pedra facetada) ou "spire" (pilar com cristal na ponta).
 * vein: cor dos veios elétricos.
 */
export const ROCK_FIELD_ROCKS = [
  { kind: "boulder", x: 497, y: 243, w: 68, h: 54, vein: "cyan", seed: 1 },
  { kind: "boulder", x: 572, y: 214, w: 46, h: 37, vein: "yellow", seed: 2 },
  { kind: "boulder", x: 672, y: 212, w: 38, h: 30, vein: "cyan", seed: 3 },
  { kind: "boulder", x: 752, y: 226, w: 76, h: 58, vein: "yellow", seed: 4 },
  { kind: "boulder", x: 794, y: 304, w: 50, h: 42, vein: "cyan", seed: 5 },
  { kind: "boulder", x: 752, y: 382, w: 62, h: 48, vein: "cyan", seed: 6 },
  { kind: "boulder", x: 508, y: 384, w: 58, h: 45, vein: "yellow", seed: 7 },
  { kind: "boulder", x: 490, y: 308, w: 38, h: 32, vein: "cyan", seed: 8 },
  { kind: "spire", x: 546, y: 322, w: 27, h: 78, vein: "cyan", seed: 9 },
  { kind: "spire", x: 584, y: 368, w: 22, h: 60, vein: "cyan", seed: 10 },
  { kind: "spire", x: 722, y: 300, w: 25, h: 70, vein: "yellow", seed: 11 },
];

// Pares de pilares ligados por um arco elétrico (índices em ROCK_FIELD_ROCKS).
export const ROCK_FIELD_ARCS = [[8, 9]];

// Áreas bloqueadas: a base de cada rocha, como elipse.
export const ROCK_FIELD_BLOCKERS = ROCK_FIELD_ROCKS.map((rock) => ({
  x: rock.x,
  y: rock.y - Math.min(rock.h * 0.16, 7),
  rx: rock.kind === "spire" ? rock.w * 0.55 + 4 : rock.w * 0.48 + 3,
  ry: rock.kind === "spire" ? 7 : Math.max(7, rock.h * 0.22),
}));

export function insideRockBlocker(x, y) {
  return ROCK_FIELD_BLOCKERS.some((block) => {
    const dx = (x - block.x) / block.rx;
    const dy = (y - block.y) / block.ry;
    return dx * dx + dy * dy <= 1;
  });
}

/** Ponto do cristal na ponta de um pilar, para os arcos e faíscas. */
export function rockTip(rock) {
  return { x: rock.x, y: rock.y - rock.h + 3 };
}

const PLATEAU = ["#2a2756", "#454478", "#676a9a", "#8c92b6", "#b6bccf", "#e6e8ea"];
const CLIFF = ["#1c1846", "#322e62", "#4c4a80", "#6a6c9c", "#949aba", "#ccd2dc"];
const CLIFF_HEIGHT = 26; // altura do penhasco, em unidades do mapa
const VEINS = { cyan: R.cyan, yellow: R.gold };

// Escada no penhasco sul: o único jeito de subir no platô.
export const ROCK_FIELD_STAIRS = { x: 612, width: 56 };

function plateauValue(x, y) {
  let best = -1;
  for (const blob of GROUND_BLOBS) {
    const dx = (x - blob.x) / blob.rx;
    const dy = (y - blob.y) / blob.ry;
    best = Math.max(best, 1 - Math.sqrt(dx * dx + dy * dy));
  }
  // Borda ondulada, em curvas suaves.
  return best + (Math.sin(x / 17) + Math.sin(y / 13 + x / 29) + Math.sin(x / 7 + 2) * 0.4) * 0.016;
}

/** Ponto em cima do platô? */
export function onPlateau(x, y) {
  return plateauValue(x, y) > 0;
}

/** Ponto na face do penhasco (fora do platô, logo abaixo da borda). */
export function onCliff(x, y) {
  if (onPlateau(x, y)) return false;
  for (let lift = 2; lift <= CLIFF_HEIGHT; lift += 2) if (onPlateau(x, y - lift)) return true;
  return false;
}

export function inStairs(x) {
  return x >= ROCK_FIELD_STAIRS.x && x <= ROCK_FIELD_STAIRS.x + ROCK_FIELD_STAIRS.width;
}

/** Chão da pedreira: platô de lajes rachadas com penhasco ao sul e fendas que brilham. */
export function drawRockGround() {
  const { x: originX, y: originY, width, height } = ROCK_FIELD_BOUNDS, s = new Sculpt(width, height + 8);
  const up = (x, y) => plateauValue(x + 0.5, y + 0.5) > 0;
  // Lajes: a pedra mais próxima de cada ponto numa malha embaralhada.
  const slab = (x, y) => {
    let best = 1e9, second = 1e9, id = 0, bx = 0, by = 0;
    const cx = Math.floor(x / 30), cy = Math.floor(y / 22);
    for (let j = cy - 1; j <= cy + 1; j += 1) for (let i = cx - 1; i <= cx + 1; i += 1) {
      const px = (i + 0.2 + grain(i, j, 3) * 0.6) * 30, py = (j + 0.2 + grain(i, j, 5) * 0.6) * 22, d = Math.hypot(x - px, (y - py) * 1.3);
      if (d < best) { second = best; best = d; id = grain(i, j, 9); bx = x - px; by = y - py; } else if (d < second) second = d;
    }
    return { gap: second - best, id, bx, by };
  };
  for (let row = 0; row < height; row += 1) for (let column = 0; column < width; column += 1) {
    const x = originX + column, y = originY + row;
    if (up(x, y)) {
      const edge = !up(x - 1, y) || !up(x + 1, y) || !up(x, y - 1) || !up(x, y + 1), rim = !up(x, y - 4) || !up(x - 4, y), lip = !up(x, y + 5);
      if (edge) { s.px(column, row, INK); continue; }
      const { gap, id, bx, by } = slab(x, y);
      if (gap < 2) { s.px(column, row, noise(x / 8, y / 8, 4) > 0.66 && grain(x, y) > 0.4 ? R.moss[2] : PLATEAU[0]); continue; }
      const l = 0.56 + (id - 0.5) * 0.24 - (bx + by * 1.4) * 0.006 + (noise(x / 6, y / 5, 7) - 0.5) * 0.2 + (gap < 4 ? (bx + by < 0 ? 0.13 : -0.12) : 0) + (rim ? 0.24 : lip ? 0.14 : 0) + (grain(x, y, 8) > 0.97 ? 0.16 : grain(x, y, 8) < 0.03 ? -0.14 : 0);
      s.px(column, row, PLATEAU[Math.max(1, Math.min(5, Math.floor(l * 6)))]);
      continue;
    }
    let depth = 0;
    for (let k = 1; k <= CLIFF_HEIGHT; k += 1) if (up(x, y - k)) { depth = k; break; }
    if (!depth) continue;
    if (inStairs(x + 0.5)) {
      // Degraus de pedra, com a quina clara e gasta.
      const part = (depth - 1) % 6, side = Math.min(x + 0.5 - ROCK_FIELD_STAIRS.x, ROCK_FIELD_STAIRS.x + ROCK_FIELD_STAIRS.width - x - 0.5);
      if (side < 1 || depth === CLIFF_HEIGHT || part === 5) { s.px(column, row, INK); continue; }
      if (side < 7) { s.px(column, row, side > 6 ? INK : R.stone[Math.max(1, Math.min(5, Math.floor(4 - side * 0.3 + (depth % 9 < 1 ? -2 : 0))))]); continue; }
      s.px(column, row, R.stone[Math.max(1, Math.min(5, (part === 0 ? 5 : part < 3 ? 4 : 2) - (noise(x / 5, Math.floor((depth - 1) / 6) * 3, 2) > 0.66 ? 1 : 0)))]);
      continue;
    }
    if (depth === CLIFF_HEIGHT || depth === 1) { s.px(column, row, INK); continue; }
    // Paredão de blocos irregulares, com musgo no alto e a base na sombra.
    const course = Math.floor(depth / 9), at = x + (course % 2) * 11 + Math.floor(noise(x / 60, course, 3) * 14), u = at % 22, v = depth % 9, id = grain(Math.floor(at / 22), course, 6);
    if (u === 0 || v === 0) { s.px(column, row, CLIFF[0]); continue; }
    if (depth < 5 + noise(x / 4, 2, 5) * 7 && noise(x / 11, 1, 8) > 0.5) { s.px(column, row, R.moss[depth < 4 ? 3 : 1]); continue; }
    const l = 0.62 + (id - 0.5) * 0.2 - depth * 0.013 + (v === 1 || u === 1 ? 0.18 : v === 8 || u === 21 ? -0.14 : 0) + (noise(x / 4, y / 3, 9) - 0.5) * 0.18;
    s.px(column, row, CLIFF[Math.max(1, Math.min(5, Math.floor(l * 6)))]);
  }
  // Fendas elétricas partindo do centro da pedreira: o sulco escuro e a luz lá no fundo.
  const cracks = [
    [[640, 296], [613, 287], [589, 293], [565, 281]],
    [[640, 296], [667, 275], [694, 278], [709, 260]],
    [[640, 296], [628, 323], [643, 341], [637, 362]],
    [[640, 296], [679, 317], [706, 320], [727, 338]],
  ];
  for (const pass of [0, 1, 2]) for (const crack of cracks) for (let i = 0; i < crack.length - 1; i += 1) {
    const [x0, y0] = crack[i], [x1, y1] = crack[i + 1], count = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4), wide = [4.4, 3.4, 2.4][i] - pass * 1.2;
    for (let k = 0; k <= count; k += 1) {
      const t = k / count, jag = (noise(k / 3, i, pass ? 7 : 7) - 0.5) * 7 * Math.sin(t * Math.PI), x = x0 + (x1 - x0) * t - originX, y = y0 + (y1 - y0) * t + jag - originY;
      for (let b = Math.round(y - wide * 0.8); b <= y + wide * 0.8; b += 1) for (let a = Math.round(x - wide); a <= x + wide; a += 1) if (up(a + originX, b + originY) && up(a + originX, b + originY + 4)) s.px(a, b, pass === 0 ? INK : pass === 1 ? R.cyan[b < y ? 1 : 2] : R.cyan[k % 7 < 2 ? 5 : 4]);
    }
  }
  return s.canvas();
}

/** Sprite de uma rocha: a peça, as luzes da noite e onde ela fica no mapa. */
export function drawRockSprite(rock) {
  const pad = 14, width = Math.ceil(rock.w + pad * 2), height = Math.ceil(rock.h + pad * 2), cx = width / 2, base = height - pad, vein = VEINS[rock.vein];
  const crystals = [], piece = sculpt(`rock:${rock.kind}:${rock.w}:${rock.h}:${rock.seed}:${rock.vein || ""}`, width, height, (s) => {
    for (let y = -5; y < 6; y += 1) { const half = Math.round((rock.w * 0.56 + 3) * Math.sqrt(Math.max(0, 1 - (y / 6) ** 2))); for (let x = -half; x < half; x += 1) s.px(cx + 4 + x, base - 1 + y, "rgba(20,8,48,.36)"); }
    if (rock.kind === "spire") {
      const half = rock.w / 2, top = base - rock.h;
      s.shape(0, 0, width, base + 1, (x, y) => { const t = (y - top - 8) / (rock.h - 8); return t > 0 && y < base && Math.abs(x - cx - Math.sin(t * 5 + rock.seed) * 1.6) < half * (0.42 + 0.58 * t ** 0.8) + (noise(y / 4, 1, rock.seed) - 0.5) * 3.4 + (t > 0.86 ? (t - 0.86) * 28 : 0); },
        (x, y) => { const t = (y - top) / rock.h, u = (x - cx) / (half * (0.42 + 0.58 * t)), face = u < -0.4 ? 0.84 : u < 0.12 ? 0.64 : u < 0.55 ? 0.4 : 0.24, ledge = noise(y / 5, Math.floor(u * 2), rock.seed + 3); return face + (ledge > 0.72 ? 0.12 : ledge < 0.26 ? -0.16 : 0) - (t > 0.9 ? 0.12 : 0); }, PLATEAU, { seed: rock.seed, grain: 0.16 });
      crystals.push([cx - 1, top + 13, 17, 1, 4.6], [cx - half * 0.5, top + 26, 9, -3, 2.6], [cx + half * 0.6, base - 6, 12, 4, 3]);
    } else {
      s.rock(cx, base - rock.h * 0.45, rock.w * 0.5, rock.h * 0.5, rock.plain ? R.stone : PLATEAU, { seed: rock.seed, facets: 7 });
      s.rock(cx - rock.w * 0.32, base - rock.h * 0.18, rock.w * 0.2, rock.h * 0.2, rock.plain ? R.stone : PLATEAU, { seed: rock.seed + 4, facets: 5 });
      if (rock.w > 34) s.rock(cx + rock.w * 0.34, base - rock.h * 0.14, rock.w * 0.16, rock.h * 0.16, rock.plain ? R.stone : PLATEAU, { seed: rock.seed + 9, facets: 5 });
      if (!rock.plain) { const y = base - rock.h * 0.82; crystals.push([cx - rock.w * 0.14, y + 6, 12 + (rock.seed % 2) * 3, -3, 3.6]); if (rock.w > 40) crystals.push([cx + rock.w * 0.08, y + 7, 17, 2, 4.4], [cx + rock.w * 0.26, y + 12, 10, 5, 3], [cx - rock.w * 0.36, base - rock.h * 0.24, 9, -4, 2.8]); }
    }
    if (rock.plain) {
      // Pedra de praia e campo: musgo na coroa e capim no pé.
      for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) if (s.alpha(x, y) > 200 && y < base - rock.h * 0.62 + (noise(x / 4, y / 4, rock.seed) - 0.5) * rock.h * 0.5 && s.alpha(x, y - 1) > 200) s.px(x, y, R.moss[y < base - rock.h * 0.8 ? 4 : noise(x / 2, y / 2, 3) > 0.5 ? 3 : 2]);
      for (let i = 0; i < 7; i += 1) { const x = cx - rock.w * 0.5 + (i / 6) * rock.w; s.line(x, base + 1, x + (i % 3) - 1, base - 5 - (i % 2) * 3, R.grass[i % 2 ? 4 : 2]); }
      return;
    }
    // Veios elétricos descendo pela face.
    const count = rock.w > 40 ? 2 : 1;
    for (let v = 0; v < count; v += 1) {
      let x = cx + (v - (count - 1) / 2) * rock.w * 0.32, y = base - rock.h * (rock.kind === "spire" ? 0.76 : 0.6);
      while (y < base - 4) { const nx = x + (grain(y, v, rock.seed) - 0.5) * 9, ny = y + 4 + grain(v, y, rock.seed) * 4; if (s.alpha(nx, ny) < 200) break; s.line(x - 1, y, nx - 1, ny, INK).line(x + 1, y, nx + 1, ny, vein[1]).line(x, y, nx, ny, vein[4]); x = nx; y = ny; }
    }
    for (const [x, y, h, lean, w] of crystals) crystalShard(s, x, y, h, lean, vein, w);
  });
  return {
    piece,
    lights: (n) => {
      if (!n || rock.plain) return;
      n.save(); n.shadowColor = vein[3]; n.shadowBlur = 9;
      // `crystals` só é preenchido quando a peça é esculpida; no cache, usa o topo da rocha.
      const list = crystals.length ? crystals : [[cx, base - rock.h * 0.82, 12, 0, 3]];
      for (const [x, y, h, lean, w] of list) { n.fillStyle = vein[4]; n.beginPath(); n.moveTo(x - w, y); n.lineTo(x - w + lean * 0.7, y - h * 0.7); n.lineTo(x + lean, y - h); n.lineTo(x + w * 0.4, y); n.fill(); }
      n.restore();
    },
    x: rock.x - cx, y: rock.y - base, width, height,
  };
}
