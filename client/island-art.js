// Arte de Nébula-7, a ilha da campanha, com o mesmo pincel de Ampéria (sculpt.js e land-art.js):
// 1 pixel da arte = 1 unidade do mapa, luz de cima à esquerda, contorno escuro e a mesma noite neon.
// O que muda é o lugar: praia, coqueiros, bosque e pedreira. Colisões e lugares ficam em island-map.js.
import { boltMark, door, porthole, win } from "./build-art.js";
import { citySprite, drawCrate, drawPier } from "./city-art.js";
import { TILE } from "./city-map.js";
import { PALM, PAVING, PINE, TREE, copyCanvas, glow, lightPool, makeCanvas, nightGrade, paintMeadow, paintPond, palm, pavingTexture, pine, rect, seaTexture, seaWall, spread, spriteHrefs, tree } from "./land-art.js";
import { plankFloor } from "./props.js";
import { ROCK_FIELD_BOUNDS, ROCK_FIELD_ROCKS, drawRockGround, drawRockSprite } from "./rocks-art.js";
import {
  FISHING_DOCK, ISLAND_BOULDERS, ISLAND_HEIGHT, ISLAND_LAGOON, ISLAND_PROPS, ISLAND_TRAILS, ISLAND_WIDTH,
  PORT_PIER, PORT_PLAZA, ISLAND_BUILDINGS, onDeck, onPortStone, sandWidth, shoreDistance, smoothNoise, trailDistance,
} from "./island-map.js";
import { INK, R, hash, noise, rgb, sculpt } from "./sculpt.js";

const W = ISLAND_WIDTH, H = ISLAND_HEIGHT;

// ------------------------------------------------------------------ litoral

const STEP = 4;
const grids = new Map();
/** Uma distância medida numa malha de 4 em 4 (o miolo de cada célula é interpolado). */
function gridOf(key, measure) {
  const columns = Math.ceil(W / STEP) + 2, rows = Math.ceil(H / STEP) + 2;
  if (!grids.has(key)) {
    const made = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) made[row * columns + column] = measure(column * STEP, row * STEP);
    grids.set(key, made);
  }
  const grid = grids.get(key);
  return (x, y) => {
    const cx = x / STEP, cy = y / STEP;
    const column = Math.floor(cx), row = Math.floor(cy), fx = cx - column, fy = cy - row;
    const i = row * columns + column;
    return (grid[i] * (1 - fx) + grid[i + 1] * fx) * (1 - fy) + (grid[i + columns] * (1 - fx) + grid[i + columns + 1] * fx) * fy;
  };
}
/** A distância até o litoral. */
const shoreAt = () => gridOf("shore", shoreDistance);

/** Pinta pixel a pixel: `pick(x, y)` devolve a cor ([r, g, b]) ou null para deixar como está. */
function paintPixels(c, pick) {
  const image = c.getImageData(0, 0, W, H);
  const data = image.data;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const color = pick(x, y);
      if (!color) continue;
      const i = (y * W + x) * 4;
      data[i] = color[0]; data[i + 1] = color[1]; data[i + 2] = color[2]; data[i + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
}

const pixelsOf = (canvas) => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
const steps = (ramp) => ramp.map((color) => rgb(color));

/** Mar raso, areia, gramado e trilhas, nesta ordem, cada faixa com a borda desenhada. */
function drawLand(c) {
  const shore = shoreAt(), path = gridOf("trail", trailDistance), field = makeCanvas(W, H), out = [0, 0, 0];
  paintMeadow(field.context, 0, 0, W, H, { seed: 5 });
  // O chão do bosque fica na sombra das copas, coberto de folhas.
  field.context.save(); field.context.globalAlpha = 0.5;
  for (let i = 0; i < 90; i += 1) field.context.drawImage(sculpt(`wood-shade:${i % 4}`, 120, 64, (s) => s.shape(0, 0, 120, 64, (x, y) => ((x - 60) / 58) ** 2 + ((y - 32) / 30) ** 2 < 0.6 + noise(x / 9, y / 7, i % 4) * 0.4, (x, y) => 0.3 + (noise(x / 3, y / 2, 4) - 0.5) * 0.5, R.pine, { out: null })).canvas(), 580 + hash(i, 11) * 680, 850 + hash(i, 12) * 330);
  field.context.restore();
  for (let i = 0; i < 260; i += 1) { const x = 600 + hash(i, 21) * 720, y = 870 + hash(i, 22) * 360; rect(field.context, R.bark[0], x, y + 1, 4, 1); rect(field.context, [R.copper[4], R.gold[3], R.leaf[4]][i % 3], x, y, 3, 1); }
  const meadow = field.context.getImageData(0, 0, W, H).data, water = pixelsOf(seaTexture()), sand = steps(R.sand), bark = steps(R.bark), green = steps(R.grass), foam = rgb(R.water[5]), shoal = [96, 224, 220];
  paintPixels(c, (x, y) => {
    const d = shore(x, y);
    if (d > 96) return null;
    if (d > 0) {
      // Fundo claro perto da praia, em degraus de borda ondulada, com o brilho das ondas.
      const wave = d + (noise(x / 13, y / 9, 6) - 0.5) * 12, k = wave < 16 ? 0.72 : wave < 38 ? 0.52 : wave < 62 ? 0.32 : 0.15, i = ((y % 384) * 384 + (x % 384)) * 4;
      if (d < 2.4) return foam;
      if (wave > 92) return null;
      for (let q = 0; q < 3; q += 1) out[q] = water[i + q] + (shoal[q] - water[i + q]) * k;
      if (d < 30 && noise(x / 9, y / 5, 12) > 0.8) for (let q = 0; q < 3; q += 1) out[q] = out[q] * 0.7 + sand[4][q] * 0.3;
      return out;
    }
    const ragged = (noise(x / 5, y / 5, 9) - 0.5) * 9 + (noise(x / 2.2, y / 3, 4) - 0.5) * 4, inland = -d - sandWidth(x, y) + ragged;
    if (inland < 0) {
      const damp = d > -13 + (noise(x / 8, y / 8, 2) - 0.5) * 5, ripple = Math.sin(y / 3.4 + noise(x / 24, y / 16, 3) * 9), v = hash(x, y);
      if (inland > -5) return bark[inland > -2 ? 1 : 2]; // barranco de terra debaixo da grama
      if (inland > -9) return sand[1];
      let l = 0.66 + (noise(x / 26, y / 18, 7) - 0.5) * 0.26 + (ripple > 0.82 ? 0.12 : ripple < -0.86 ? -0.11 : 0) + (v > 0.985 ? 0.22 : v < 0.03 ? -0.17 : 0);
      if (damp) l -= d > -4 ? 0.36 : 0.24;
      return sand[Math.max(0, Math.min(5, Math.floor(l * 6)))];
    }
    if (inland < 1.4) return green[0];
    if (inland < 4) return green[4];
    const trail = inland > 8 && !onPortStone(x, y, 2) ? path(x, y) + (noise(x / 3, y / 3, 5) - 0.5) * 6 : 1;
    if (trail < 0) {
      if (trail > -1.6) return green[0];
      if (trail > -4) return bark[1];
      const track = Math.sin(noise(x / 40, y / 40, 2) * 6), v = hash(x, y), pebble = noise(x / 3.2, y / 2.6, 15);
      const l = 0.6 + (noise(x / 14, y / 10, 8) - 0.5) * 0.34 + track * 0.03 + (trail > -8 ? -0.12 : 0) + (pebble > 0.82 ? 0.22 : pebble > 0.78 ? -0.2 : 0) + (v > 0.97 ? 0.1 : v < 0.04 ? -0.12 : 0);
      return steps(EARTH)[Math.max(0, Math.min(5, Math.floor(l * 6)))];
    }
    const i = (y * W + x) * 4;
    out[0] = meadow[i]; out[1] = meadow[i + 1]; out[2] = meadow[i + 2];
    return out;
  });
  // Conchas, estrelas-do-mar, algas e tufos na areia.
  for (let i = 0; i < 900; i += 1) {
    const x = Math.round(hash(i, 31) * W), y = Math.round(hash(i, 32) * H), d = shoreDistance(x, y);
    if (d > -18 || -d > sandWidth(x, y) - 12 || onPortStone(x, y, 8)) continue;
    beachThing(i % 6).draw(c, x - 8, y - 8);
  }
}
const EARTH = ["#4e2a38", "#784a48", "#a06e58", "#c4946c", "#e2ba88", "#f8deac"];
const beachThing = (kind) => sculpt(`beach:${kind}`, 17, 15, (s) => {
  if (kind === 0) { s.ball(8, 9, 5, 4, R.cream); for (const x of [5, 8, 11]) s.line(8, 12, x, 6, R.pink[3]); }
  else if (kind === 1) { for (let i = 0; i < 5; i += 1) { const a = i * 1.257 - 1.57; s.limb(8, 8, 2, 8 + Math.cos(a) * 5, 8 + Math.sin(a) * 4.6, 1.2, R.copper); } s.px(8, 8, R.gold[5]).px(6, 6, R.gold[4]); }
  else if (kind === 2) { s.rock(6, 9, 4.6, 3.4, R.stone, { seed: 2 }); s.rock(12, 11, 2.8, 2.2, R.stone, { seed: 5 }); }
  else if (kind === 3) { s.path([[3, 12], [5, 9], [4, 6], [7, 4]], R.moss[1]).path([[7, 13], [8, 9], [11, 7], [10, 3]], R.moss[3]); }
  else if (kind === 4) s.limb(2, 10, 1.6, 14, 6, 1.4, R.wood);
  else for (let i = 0; i < 6; i += 1) s.line(8, 13, 3 + i * 2, 3 + (i % 2) * 3, i % 2 ? R.grass[4] : R.grass[2]);
});

/** Lajes no caminho, com um cristal de luz no meio. */
const trailSlab = (k) => sculpt(`trail-slab:${k}`, 34, 20, (s) => { for (let y = 12; y < 18; y += 1) s.rect(6 + (y - 12), y, 24 - (y - 12) * 2, 1, "rgba(20,8,48,.3)"); s.rock(17, 9, 14, 6.6, PAVING, { seed: k + 3, facets: 5, rough: 0.14 }); s.ball(17, 9, 3.4, 2.4, R.cyan); });
function drawTrailPlates(c, n) {
  for (const trail of ISLAND_TRAILS) {
    for (let i = 1; i < trail.length; i += 1) {
      const [x1, y1] = trail[i - 1], [x2, y2] = trail[i];
      const count = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 58));
      for (let k = 0; k < count; k += 1) {
        const t = (k + 0.5) / count, x = Math.round(x1 + (x2 - x1) * t), y = Math.round(y1 + (y2 - y1) * t);
        if (onPortStone(x, y, 14)) continue;
        trailSlab(k % 4).draw(c, x - 17, y - 9); glow(n, R.cyan[3], 7, (g) => rect(g, R.cyan[4], x - 2, y - 1, 4, 2));
      }
    }
  }
}

function drawPortGround(c, n) {
  const x = PORT_PLAZA.x * TILE, y = PORT_PLAZA.y * TILE, w = PORT_PLAZA.w * TILE, h = PORT_PLAZA.h * TILE;
  // Muro de arrimo: capa de pedra em volta e a face de blocos embaixo.
  for (let a = x - 8; a < x + w; a += 32) { c.save(); c.beginPath(); c.rect(x - 8, y + h, w + 8, 14); c.clip(); seaWall(((a / 32) | 0) % 3).draw(c, a, y + h - 2); c.restore(); }
  spread(c, pavingTexture(), x, y, w, h);
  sculpt("port-rim", w + 10, h + 8, (s) => {
    for (let a = 0; a < w; a += 26) { s.slab(8 + a, 0, Math.min(26, w - a), 9, PAVING, { r: 2, light: 0.76 + (hash(a, 1) - 0.5) * 0.12 }); s.slab(8 + a, h - 4, Math.min(26, w - a), 10, PAVING, { r: 2, light: 0.66 + (hash(a, 2) - 0.5) * 0.12 }); }
    for (let b = 0; b < h; b += 26) s.slab(0, b, 10, Math.min(27, h + 6 - b), PAVING, { r: 2, light: 0.72 + (hash(b, 3) - 0.5) * 0.12 });
  }).draw(c, x - 8, y - 2);
  for (let lx = x + 12; lx < x + w - 14; lx += 48) { rect(c, R.cyan[1], lx - 1, y + h, 14, 3); rect(c, R.cyan[4], lx, y + h + 1, 12, 1); glow(n, R.cyan[3], 5, (g) => rect(g, R.cyan[4], lx, y + h + 1, 12, 1)); }
  drawPier(c, PORT_PIER, n);
  // Rampa de aço entre o calçadão e o cais, e o raio do porto pintado nas tábuas.
  sculpt("port-ramp", 16, h, (s) => { s.slab(0, 0, 16, h, R.gold, { r: 1, light: 0.62 }); for (let b = 4; b < h - 10; b += 18) s.poly([[1, b + 8], [15, b], [15, b + 8], [1, b + 16]], R.iron, 0.2, { out: null }); }).draw(c, x + w - 8, y);
  sculpt("port-bolt", 96, 112, (s) => { boltMark(s, 48, 56, 9.4, R.gold); for (let b = 0; b < 112; b += 1) for (let a = 0; a < 96; a += 1) if (s.alpha(a, b) && (noise(a / 4, b / 9, 3) > 0.66 || b % 11 < 1)) s.erase(a, b); }).draw(c, x + w + 76, y + 24);
}

/** Trapiche de tábuas onde se pesca. */
function drawDock(c, n) {
  const { x, y, w, h } = FISHING_DOCK, planks = plankFloor(R.wood, { board: 10, seed: 9, light: 0.58, wear: 0.1 });
  const pile = sculpt("dock-pile", 18, 26, (s) => { s.drum(9, 2, 6, 21, R.darkwood, { ry: 2.2 }); s.rect(4, 15, 10, 4, R.moss[1]).rect(1, 22, 16, 1, R.water[5]); });
  for (let a = x + 4; a < x + w - 30; a += 42) pile.draw(c, a - 4, y + h - 3);
  sculpt("fishing-dock", w + 4, h + 10, (s) => {
    s.rect(0, 0, w + 3, h + 8, INK); for (let b = 1; b < h + 1; b += 1) for (let a = 1; a < w + 2; a += 1) s.px(a, b, planks(b, a));
    s.slab(0, h - 1, w + 3, 9, R.wood, { r: 1, light: 0.46 }); s.slab(0, 0, w + 3, 5, R.wood, { r: 1, light: 0.76 });
    for (let a = 5; a < w; a += 10) for (const b of [8, h - 6]) s.px(a, b, INK).px(a + 1, b, R.steel[4]);
  }).draw(c, x - 1, y - 1);
  const post = sculpt("dock-post", 18, 30, (s) => { s.drum(9, 5, 6, 21, R.wood, { ry: 2.4 }); for (const b of [14, 17]) s.path([[3, b], [6, b + 2], [12, b + 2], [15, b]], R.sand[5]).path([[3, b + 1], [6, b + 3], [12, b + 3], [15, b + 1]], R.sand[2]); });
  for (const [a, b] of [[x + 6, y + 4], [x + 6, y + h - 3], [x + 94, y + 4]]) post.draw(c, a - 9, b - 24);
  sculpt("dock-bucket", 24, 22, (s) => { s.drum(12, 6, 8, 13, R.steel, { ry: 3 }); s.ball(12, 6, 6, 2, R.water, { shine: false }); s.poly([[13, 6], [18, 0], [20, 5]], R.copper, 0.7); }).draw(c, x + 116, y + 2);
  glow(n, R.gold[3], 7, (g) => rect(g, R.gold[4], x + 5, y - 18, 3, 3));
}

/** O chão inteiro da ilha (o que fica sempre embaixo do personagem), de dia e de noite. */
export function drawIslandGround() {
  const { canvas, context: c } = makeCanvas(W, H), lights = makeCanvas(W, H), n = lights.context;
  spread(c, seaTexture(), 0, 0, W, H);
  drawLand(c);
  paintPond(c, ISLAND_LAGOON.x, ISLAND_LAGOON.y, ISLAND_LAGOON.rx - 2, ISLAND_LAGOON.ry - 2, { seed: 7 });
  drawTrailPlates(c, n);
  c.drawImage(drawRockGround(), ROCK_FIELD_BOUNDS.x, ROCK_FIELD_BOUNDS.y);
  drawPortGround(c, n);
  drawDock(c, n);
  const night = copyCanvas(canvas);
  nightGrade(night.canvas);
  night.context.drawImage(lights.canvas, 0, 0);
  drawNightLights(night.context);
  return { day: canvas, night: night.canvas };
}

/** Luzes da noite no chão: postes, farol, cristais, lagoa e a porta do armazém. */
function drawNightLights(c) {
  for (const { kind, x, y } of ISLAND_PROPS) {
    if (kind === "lamp") lightPool(c, x + 9, y - 4, 50, 26, R.gold[3], 0.075, 4);
    else if (kind === "lighthouse") lightPool(c, x, y - 4, 130, 62, R.gold[4], 0.045, 6);
    else if (kind === "crane") lightPool(c, x, y - 4, 60, 28, R.gold[4], 0.055, 3);
  }
  for (const rock of ROCK_FIELD_ROCKS) lightPool(c, rock.x, rock.y, rock.w * 1.1, rock.w * 0.55, rock.vein === "yellow" ? R.gold[3] : R.cyan[3], 0.06, 4);
  for (const b of ISLAND_BUILDINGS) lightPool(c, (b.x + b.w / 2) * TILE, b.bottom * TILE + 6, b.w * 16, 26, R.gold[4], 0.05, 4);
  lightPool(c, ISLAND_LAGOON.x, ISLAND_LAGOON.y, ISLAND_LAGOON.rx, ISLAND_LAGOON.ry, R.cyan[3], 0.05, 5);
}

// ------------------------------------------------------------------ espuma animada

export const FOAM_FRAMES = 4;
/** Quadros da espuma: a onda chega na areia, espalha e volta. */
export function drawIslandFoam() {
  const shore = shoreAt();
  const foam = rgb("#f6ffff"), pale = rgb(R.water[5]), wet = rgb(R.sand[2]);
  return Array.from({ length: FOAM_FRAMES }, (_, frame) => {
    const { canvas, context } = makeCanvas(W, H);
    const reach = [7, 1, -5, 2][frame]; // até onde a onda sobe na areia
    const far = [48, 40, 32, 24][frame]; // a próxima onda vem vindo
    paintPixels(context, (x, y) => {
      const d = shore(x, y);
      if (d > 62 || d < -9 || onDeck(x, y)) return null;
      const wave = Math.sin(x / 23 + y / 31) * 2.4 + Math.sin(x / 9 - y / 14) * 1.1;
      const edge = d - reach + wave;
      if (edge > 0 && edge < 2.6) return foam;
      if (edge >= 2.6 && d < 3) return pale;
      if (edge > 5 && edge < 8 && hash(x >> 2, y >> 1) > 0.55) return foam;
      if (edge < 0 && d > -1 && d <= 4) return wet;
      const line = d - far + wave * 1.7;
      return line > 0 && line < 1.6 && smoothNoise(x, y + frame * 40, 38) > 0.42 ? pale : null;
    });
    return canvas;
  });
}

// ------------------------------------------------------------------ enfeites altos

// Guindaste do porto: torre treliçada amarela, cabine de vidro e um gancho.
const cranePiece = () => sculpt("port-crane", 200, 214, (s) => {
  for (let j = 0; j < 8; j += 1) s.rect(92 + j, 203 + j, 98 - j * 2, 1, "rgba(20,8,48,.36)");
  s.block(94, 180, 90, 26, R.stone, { top: 9, r: 3 }); s.slab(94, 198, 90, 8, R.gold, { r: 1, light: 0.62 }); for (let x = 98; x < 178; x += 16) s.poly([[x, 206], [x + 6, 198], [x + 12, 198], [x + 6, 206]], R.iron, 0.2, { out: null });
  // Torre.
  for (let y = 54, i = 0; y < 178; y += 21, i += 1) { s.limb(124, y, 1.6, 154, y + 21, 1.6, R.gold, { bias: -0.16 }); s.limb(154, y, 1.6, 124, y + 21, 1.6, R.gold); s.limb(122, y, 1.8, 156, y, 1.8, R.gold); }
  s.slab(119, 46, 9, 138, R.gold, { r: 1, light: 0.68 }); s.slab(151, 46, 9, 138, R.gold, { r: 1, light: 0.48 });
  // Lança, contrapeso e cabos.
  s.path([[138, 8], [40, 34]], INK).path([[139, 8], [184, 34]], INK); s.path([[138, 9], [40, 35]], R.steel[4]).path([[139, 9], [184, 35]], R.steel[4]); s.slab(133, 6, 11, 32, R.gold, { r: 2, light: 0.7 });
  s.slab(10, 32, 180, 15, R.gold, { r: 2, light: 0.7 }); for (let x = 16; x < 184; x += 14) s.line(x, 44, x + 7, 35, R.gold[1]).line(x + 7, 35, x + 14, 44, R.gold[1]); s.block(166, 44, 28, 26, R.iron, { top: 6, r: 2 }); boltMark(s, 180, 60, 0.9);
  s.slab(120, 46, 42, 34, R.red, { r: 4, light: 0.62 }); win(s, null, 126, 53, 28, 18, { sill: false, frame: R.steel }); s.ball(138, 5, 4, 4, R.red);
  // Gancho.
  s.limb(29, 46, 1.2, 29, 102, 1.2, R.steel); s.slab(20, 100, 19, 15, R.gold, { r: 3, light: 0.68 }); s.path([[30, 116], [30, 122], [27, 127], [21, 126], [19, 120]], INK); s.limb(30, 116, 2, 30, 122, 2, R.steel); s.limb(30, 122, 2, 25, 127, 2, R.steel); s.limb(25, 127, 2, 20, 121, 1.6, R.steel);
});

// Farol: torre de pedra caiada com faixas, varanda e lanterna de energia.
const lighthousePiece = () => sculpt("lighthouse", 130, 236, (s) => {
  for (let j = 0; j < 9; j += 1) s.rect(18 + j, 218 + j, 100 - j * 2, 1, "rgba(20,8,48,.36)");
  s.drum(65, 198, 47, 24, R.stone, { ry: 13 }); for (let i = 0; i < 12; i += 1) s.line(22 + i * 8, 214 + Math.sin((i / 11) * Math.PI) * 8, 22 + i * 8, 219 + Math.sin((i / 11) * Math.PI) * 8, R.stone[0]);
  const half = (y) => 19 + (y - 62) * 0.105, band = (y) => (y > 92 && y < 122) || (y > 152 && y < 182);
  for (const [a, b, ramp] of [[60, 92, R.white], [92, 122, R.red], [122, 152, R.white], [152, 182, R.red], [182, 210, R.white]]) s.shape(20, a, 110, b + 1, (x, y) => Math.abs(x - 65) < half(y) && y < b + (b === 210 ? -Math.abs(((x - 65) / half(y)) ** 2) * -1 : 1), (x, y) => { const u = (x - 65) / half(y), row = Math.floor(y / 8), joint = (y % 8 < 1) || Math.abs(((x + (row % 2) * 9 + 180) % 18) - 1) < 0.8; return 0.8 - Math.abs(u + 0.34) * 0.4 - (u > 0.4 ? (u - 0.4) * 0.5 : 0) - (joint ? 0.11 : 0) + (noise(x / 6, y / 5, 4) - 0.5) * 0.12; }, ramp, { out: band(a + 5) ? null : INK });
  for (let y = 60; y < 210; y += 1) for (const k of [-1, 1]) s.px(65 + k * (half(y) + 0.4), y, INK);
  porthole(s, null, 65, 108, 6, { lit: true }); porthole(s, null, 65, 138, 6, { lit: true }); door(s, null, 65, 205, 20, 30, { ramp: R.teal, light: R.gold, step: true });
  for (let i = 0; i < 22; i += 1) s.foliage(30 + hash(i, 1) * 20 - (i / 22) * 4, 200 - (i / 22) * 66, 5, 4, R.leaf, { seed: i, clump: 3, out: i % 2 ? null : R.leaf[0] });
  // Varanda e lanterna.
  s.slab(36, 54, 58, 9, R.stone, { r: 3, light: 0.72 }); for (let x = 39; x < 93; x += 7) s.limb(x, 43, 1, x, 55, 1, R.iron); s.limb(37, 42, 1.6, 93, 42, 1.6, R.iron);
  s.slab(49, 25, 32, 29, R.gold, { r: 3, light: 0.84 }); s.ball(65, 40, 10, 11, R.gold, { bias: 0.36 }); s.ball(63, 38, 5, 6, ["#ffffff"], { out: null }); for (const x of [49, 64, 79]) s.slab(x, 24, 3, 31, R.iron, { r: 0 });
  s.shape(42, 4, 88, 28, (x, y) => Math.abs(x - 65) < 21 * Math.sqrt(Math.max(0, 1 - ((27 - y) / 21) ** 2)) + 1, (x, y) => 0.86 - (x - 44) / 58 - (y - 6) / 90, R.red); s.limb(65, 0, 1.4, 65, 8, 1.6, R.steel); s.ball(65, 6, 4, 4, R.gold);
});

const OAK = ["#103a38", "#1a5444", "#28744a", "#3f9650", "#74bc58", "#c8e884"];
const variants = (kind, count, make) => Object.fromEntries(Array.from({ length: count }, (_, k) => [`${kind}${k}`, make(k)]));
const SPRITES = {
  ...variants("oak", 4, (k) => ({ ...TREE, paint: (c) => tree(k, OAK, k === 1 ? R.copper : null).draw(c, 0, 0) })),
  ...variants("pine", 3, (k) => ({ ...PINE, paint: (c) => pine(k).draw(c, 0, 0) })),
  palm: { ...PALM, paint: (c) => palm().draw(c, 0, 0) },
  palmLeft: { ...PALM, anchorX: PALM.width - PALM.anchorX, paint: (c) => palm().draw(c, 0, 0, { flip: true }) },
  crate: { width: 110, height: 76, anchorX: 12, anchorY: 50, paint: (c, n, color) => drawCrate(c, 12, 50, color) },
  crane: { width: 200, height: 214, anchorX: 139, anchorY: 202, paint: (c, n) => { cranePiece().draw(c, 0, 0); glow(n, R.red[3], 9, (g) => rect(g, R.red[4], 136, 3, 5, 5)); glow(n, R.cyan[3], 6, (g) => { rect(g, R.cyan[4], 128, 55, 10, 6); rect(g, R.cyan[4], 143, 55, 9, 6); }); } },
  lighthouse: { width: 130, height: 236, anchorX: 65, anchorY: 220, paint: (c, n) => { lighthousePiece().draw(c, 0, 0); glow(n, R.gold[4], 22, (g) => { rect(g, R.gold[4], 53, 28, 11, 24); rect(g, R.gold[4], 68, 28, 11, 24); }); glow(n, R.gold[4], 8, (g) => { rect(g, "#fffbe0", 58, 32, 6, 14); for (const y of [104, 134]) rect(g, R.gold[4], 62, y, 7, 8); }); } },
};

let spriteCache = null;

/** Tudo o que é alto na ilha (árvores, postes, farol, pedras): imagens de dia e de noite e onde ficam. */
export function islandTallSprites() {
  if (spriteCache) return spriteCache;
  const hrefs = new Map(), many = { tree: 4, bush: 3, oak: 4, pine: 3 };
  const props = ISLAND_PROPS.map(({ kind, x, y, color = 0 }) => {
    const name = many[kind] ? `${kind}${Math.floor(hash(x, y) * many[kind])}` : kind, sprite = SPRITES[name] || citySprite(name), key = `${name}:${color}`;
    if (!hrefs.has(key)) hrefs.set(key, spriteHrefs(sprite.width, sprite.height, (c, n) => sprite.paint(c, n, color)));
    // O contêiner é fundo: a base dele fica um pouco abaixo do pé.
    return { kind, ...hrefs.get(key), x: x - sprite.anchorX, y: y - sprite.anchorY, width: sprite.width, height: sprite.height, baseY: y };
  });
  const rocks = [...ROCK_FIELD_ROCKS, ...ISLAND_BOULDERS].map((rock) => {
    const { piece, lights, x, y, width, height } = drawRockSprite(rock);
    return { kind: "rock", ...spriteHrefs(width, height, (c, n) => { piece.draw(c, 0, 0); lights(n); }), x, y, width, height, baseY: rock.y };
  });
  spriteCache = [...props, ...rocks];
  return spriteCache;
}
