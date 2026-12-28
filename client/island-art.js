// Arte de Nébula-7, a ilha da campanha, com o mesmo traço de Ampéria (city-art.js):
// 1 pixel da arte = 1 unidade do mapa, a mesma paleta, luz de cima à esquerda, contorno
// azul-marinho e a mesma noite neon. O que muda é o lugar: praia, coqueiros, bosque e pedreira.
import { pixelEllipse } from "./kraken-art.js";
import { CITY_BRUSH, CITY_PALETTE as P, citySprite } from "./city-art.js";
import { TILE } from "./city-map.js";
import { ROCK_FIELD_BOUNDS, ROCK_FIELD_ROCKS, drawRockGround, drawRockSprite } from "./rocks-art.js";
import {
  FISHING_DOCK, ISLAND_BOULDERS, ISLAND_HEIGHT, ISLAND_LAGOON, ISLAND_PROPS, ISLAND_TRAILS, ISLAND_WIDTH,
  PORT_PIER, PORT_PLAZA, ISLAND_BUILDINGS, onDeck, onPortStone, sandWidth, shoreDistance, smoothNoise, trailDistance,
} from "./island-map.js";

const { OUT, rect, hash, shadeA, outlined, bevel, led, makeCanvas, copyCanvas, nightGrade, lightPool, spriteHrefs, drawWater, drawTree, drawWalkTile, drawPier, drawCrate, boltIcon } = CITY_BRUSH;

const W = ISLAND_WIDTH, H = ISLAND_HEIGHT;
const SAND = ["#a9814f", "#cda669", "#e2c385", "#efd8a2", "#fbedc6"];
const EARTH = ["#6e4f35", "#957049", "#b48d5e", "#cba878", "#e2c597"];
// Pinheiros azulados: a mata do continente, um tom mais fria.
const PINE = ["#0f2f38", "#174652", "#1f6063", "#2f7f76", "#55a68c", "#a4dcb4"];
const OAK = ["#133a30", "#1d5238", "#27703f", "#3a8a4a", "#5cae5c", "#9ad884"];

const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

// ------------------------------------------------------------------ litoral

const STEP = 4;
let shoreGrid = null;
/** A distância até o litoral numa malha de 4 em 4 (o miolo de cada célula é interpolado). */
function shoreAt() {
  const columns = Math.ceil(W / STEP) + 2, rows = Math.ceil(H / STEP) + 2;
  if (!shoreGrid) {
    shoreGrid = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) shoreGrid[row * columns + column] = shoreDistance(column * STEP, row * STEP);
  }
  return (x, y) => {
    const cx = x / STEP, cy = y / STEP;
    const column = Math.floor(cx), row = Math.floor(cy), fx = cx - column, fy = cy - row;
    const i = row * columns + column;
    return (shoreGrid[i] * (1 - fx) + shoreGrid[i + 1] * fx) * (1 - fy) + (shoreGrid[i + columns] * (1 - fx) + shoreGrid[i + columns + 1] * fx) * fy;
  };
}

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

function drawGrassField() {
  const { canvas, context: c } = makeCanvas(W, H);
  const g = P.grass;
  rect(c, g[3], 0, 0, W, H);
  for (let i = 0; i < 300; i += 1) pixelEllipse(c, hash(i, 1) * W, hash(i, 2) * H, 18 + hash(i, 3) * 36, 9 + hash(i, 4) * 16, i % 3 ? g[2] : g[4], 2);
  // O chão do bosque fica na sombra das copas.
  for (let i = 0; i < 90; i += 1) pixelEllipse(c, 620 + hash(i, 11) * 680, 880 + hash(i, 12) * 340, 30 + hash(i, 13) * 40, 14 + hash(i, 14) * 18, i % 4 ? g[2] : g[1], 2);
  for (let y = 0; y < H; y += 4) {
    for (let x = 0; x < W; x += 4) {
      const v = hash(x, y);
      if (v < 0.09) { rect(c, g[1], x, y + 1, 1, 3); rect(c, g[1], x + 2, y, 1, 4); rect(c, g[4], x + 1, y + 1, 1, 1); }
      else if (v > 0.95) { rect(c, g[5], x + 1, y, 1, 2); rect(c, g[4], x + 2, y + 1, 1, 2); }
      if (v > 0.9968) {
        const ramp = [P.white, P.yellow, P.magenta, P.cyan][Math.floor(hash(y, x) * 4)];
        for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [0, 2]]) rect(c, ramp[3], x + dx, y + dy, 2, 2);
        rect(c, P.yellow[3], x, y, 2, 2);
      }
    }
  }
  return c.getImageData(0, 0, W, H).data;
}

/** Mar raso, areia, gramado e trilhas, nesta ordem, cada faixa com a borda desenhada. */
function drawLand(c) {
  const shore = shoreAt();
  const grass = drawGrassField();
  const water = P.water.map(rgb), sand = SAND.map(rgb), earth = EARTH.map(rgb), green = P.grass.map(rgb);
  const mixed = [0, 0, 0];
  paintPixels(c, (x, y) => {
    const d = shore(x, y);
    if (d > 84) return null;
    if (d > 0) {
      // Fundo claro perto da praia, em três degraus.
      const v = hash(x >> 3, y);
      if (d < 3) return water[5];
      if (d < 26) return v > 0.985 ? water[5] : water[4];
      if (d < 30) return water[3];
      if (d < 54) return v > 0.985 ? water[4] : water[3];
      if (d < 57 || (d < 84 && v > 0.93)) return water[3];
      return null;
    }
    const inland = -d - sandWidth(x, y);
    if (inland < 0) {
      if (d > -10) return d > -2 ? sand[1] : sand[0]; // areia molhada
      if (d > -13) return sand[1];
      if (inland > -4) return sand[1]; // sombra do barranco de grama
      const v = hash(x, y);
      if (v > 0.994) return sand[4];
      if (v < 0.012) return sand[1];
      return Math.sin(y / 5 + Math.sin(x / 26) * 2.2) > 0.93 && hash(x >> 4, y >> 2) > 0.45 ? sand[2] : smoothNoise(x, y, 60) > 0.55 ? sand[3] : sand[2];
    }
    if (inland < 2) return green[0];
    if (inland < 5) return green[1];
    const trail = inland > 8 && !onPortStone(x, y, 2) ? trailDistance(x, y) : 1;
    if (trail < 0) {
      if (trail > -2) return green[1];
      if (trail > -4.5) return earth[1];
      const v = hash(x, y);
      if (v > 0.99) return earth[4];
      if (v < 0.014) return earth[1];
      return smoothNoise(x, y, 18) > 0.62 ? earth[2] : earth[3];
    }
    if (inland < 7) return green[4];
    const i = (y * W + x) * 4;
    mixed[0] = grass[i]; mixed[1] = grass[i + 1]; mixed[2] = grass[i + 2];
    return mixed;
  });
  // Conchas, estrelas-do-mar e tufos na areia.
  for (let i = 0; i < 700; i += 1) {
    const x = Math.round(hash(i, 31) * W), y = Math.round(hash(i, 32) * H);
    const d = shoreDistance(x, y);
    if (d > -18 || -d > sandWidth(x, y) - 10 || onPortStone(x, y, 8)) continue;
    const kind = i % 5;
    if (kind < 2) { rect(c, SAND[0], x, y + 2, 4, 1); rect(c, P.white[4], x, y, 3, 2); rect(c, P.magenta[4], x + 1, y, 1, 1); }
    else if (kind === 2) { rect(c, P.orange[2], x - 2, y, 7, 2); rect(c, P.orange[2], x, y - 2, 3, 6); rect(c, P.orange[4], x + 1, y, 1, 1); }
    else for (const dx of [0, 3, 6]) { rect(c, P.grass[2], x + dx, y - (dx === 3 ? 5 : 3), 1, dx === 3 ? 6 : 4); rect(c, P.grass[4], x + dx + 1, y - 2, 1, 2); }
  }
}

/** Placas de luz ao longo das trilhas, como as dos jardins de Ampéria. */
function drawTrailPlates(c) {
  for (const trail of ISLAND_TRAILS) {
    for (let i = 1; i < trail.length; i += 1) {
      const [x1, y1] = trail[i - 1], [x2, y2] = trail[i];
      const count = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 58));
      for (let k = 0; k < count; k += 1) {
        const t = (k + 0.5) / count;
        const x = Math.round(x1 + (x2 - x1) * t), y = Math.round(y1 + (y2 - y1) * t);
        if (onPortStone(x, y, 10)) continue;
        pixelEllipse(c, x, y, 9, 4, OUT, 1);
        pixelEllipse(c, x, y, 8, 3, P.white[2], 1);
        rect(c, P.white[4], x - 5, y - 2, 8, 1);
        rect(c, P.cyan[3], x - 1, y + 1, 3, 1);
      }
    }
  }
}

function drawLagoon(c) {
  const { x, y, rx, ry } = ISLAND_LAGOON;
  pixelEllipse(c, x, y, rx + 13, ry + 10, P.grass[1], 1);
  pixelEllipse(c, x, y, rx + 11, ry + 9, SAND[1], 1);
  pixelEllipse(c, x - 1, y - 1, rx + 8, ry + 6, SAND[3], 1);
  pixelEllipse(c, x, y, rx + 1, ry + 1, OUT, 1);
  pixelEllipse(c, x, y, rx, ry, P.water[1], 1);
  pixelEllipse(c, x - 4, y + 3, rx - 8, ry - 6, P.water[2], 1);
  pixelEllipse(c, x - 8, y + 4, rx - 32, ry - 18, P.water[3], 1);
  for (let i = 0; i < 11; i += 1) rect(c, P.water[5], x - 66 + i * 12, y - 24 + ((i * 5) % 4) * 14, 7, 1);
  for (const [lx, ly] of [[-50, 14], [40, -18], [54, 16], [-22, -26]]) {
    pixelEllipse(c, x + lx, y + ly, 8, 5, OUT, 1);
    pixelEllipse(c, x + lx, y + ly, 7, 4, P.leaf[2], 1);
    rect(c, P.leaf[4], x + lx - 4, y + ly - 2, 4, 1);
    rect(c, P.water[1], x + lx, y + ly - 2, 3, 3);
  }
  rect(c, P.magenta[3], x + 40, y - 21, 3, 3);
  rect(c, P.magenta[4], x + 41, y - 21, 1, 1);
  // Junco nas margens.
  for (const [lx, ly] of [[-86, 12], [-80, 18], [-74, 22], [78, -18], [84, -10], [70, 26]]) {
    rect(c, P.leaf[1], x + lx, y + ly - 16, 2, 17);
    rect(c, P.leaf[3], x + lx + 3, y + ly - 10, 1, 11);
    rect(c, P.wood[1], x + lx - 1, y + ly - 19, 3, 6);
  }
}

function drawPortGround(c) {
  const x = PORT_PLAZA.x * TILE, y = PORT_PLAZA.y * TILE, w = PORT_PLAZA.w * TILE, h = PORT_PLAZA.h * TILE;
  rect(c, OUT, x - 5, y - 3, w + 6, h + 11);
  for (let ty = PORT_PLAZA.y; ty < PORT_PLAZA.y + PORT_PLAZA.h; ty += 1) for (let tx = PORT_PLAZA.x; tx < PORT_PLAZA.x + PORT_PLAZA.w; tx += 1) drawWalkTile(c, tx, ty, false);
  // Meio-fio de metal com LED, como o das ruas.
  rect(c, P.metal[3], x - 4, y - 2, 4, h + 6); rect(c, P.metal[4], x - 4, y - 2, 1, h + 6);
  rect(c, P.metal[4], x - 4, y + h, w + 4, 1); rect(c, P.metal[3], x - 4, y + h + 1, w + 4, 3); rect(c, P.metal[1], x - 4, y + h + 4, w + 4, 3);
  for (let lx = x + 6; lx < x + w - 8; lx += 24) rect(c, P.cyan[3], lx, y + h + 2, 12, 1);
  // Faixa amarela onde o calçadão encontra o cais e o raio do porto no piso.
  for (let ly = y; ly < y + h; ly += 8) rect(c, ((ly - y) / 8) % 2 ? OUT : P.yellow[2], x + w - 5, ly, 5, 8);
  drawPier(c, PORT_PIER);
  boltIcon(c, x + w + 118, y + 60, P.yellow[1], 5);
  boltIcon(c, x + w + 117, y + 59, P.yellow[2], 5);
}

/** Trapiche de tábuas onde se pesca. */
function drawDock(c) {
  const { x, y, w, h } = FISHING_DOCK;
  for (let px = x + 4; px < x + w - 30; px += 46) {
    outlined(c, P.wood[1], px, y + h, 8, 13);
    rect(c, P.wood[3], px, y + h, 2, 13);
    rect(c, P.water[5], px - 3, y + h + 13, 14, 1);
  }
  rect(c, OUT, x - 1, y - 1, w + 2, h + 5);
  for (let px = x; px < x + w; px += 10) {
    const v = hash(px, 9);
    rect(c, P.wood[v > 0.7 ? 2 : 3], px, y, 9, h);
    rect(c, P.wood[4], px, y, 1, h);
    rect(c, P.wood[4], px, y, 9, 1);
    rect(c, P.wood[1], px + 9, y, 1, h);
    rect(c, P.wood[1], px + 3, y + 10 + Math.round(v * 24), 1, 8);
    for (const ny of [y + 4, y + h - 6]) rect(c, OUT, px + 4, ny, 1, 1);
  }
  rect(c, P.wood[1], x, y + h, w, 3);
  led(c, null, x, y + h + 1, w - 26, 1, P.cyan);
  // Cabeços com corda nas pontas e um balde.
  for (const [px, py] of [[x + 5, y + 4], [x + 5, y + h - 4], [x + 92, y + 4]]) {
    rect(c, OUT, px - 5, py - 14, 10, 17);
    rect(c, P.wood[2], px - 4, py - 13, 8, 15);
    rect(c, P.wood[4], px - 4, py - 13, 8, 2);
    rect(c, P.white[3], px - 4, py - 6, 8, 2);
  }
}

/** O chão inteiro da ilha (o que fica sempre embaixo do personagem), de dia e de noite. */
export function drawIslandGround() {
  // A natureza (mar, areia, mato) não brilha à noite; o que foi construído tem LEDs.
  const nature = makeCanvas(W, H);
  drawWater(nature.context, W, H);
  drawLand(nature.context);
  drawLagoon(nature.context);
  const built = makeCanvas(W, H);
  drawTrailPlates(built.context);
  built.context.drawImage(drawRockGround(), ROCK_FIELD_BOUNDS.x, ROCK_FIELD_BOUNDS.y);
  drawPortGround(built.context);
  drawDock(built.context);
  const day = copyCanvas(nature.canvas);
  day.context.drawImage(built.canvas, 0, 0);
  nightGrade(nature.canvas, { matte: true });
  nightGrade(built.canvas);
  nature.context.drawImage(built.canvas, 0, 0);
  drawNightLights(nature.context);
  return { day: day.canvas, night: nature.canvas };
}

/** Luzes da noite no chão: postes, farol, cristais, lagoa e a porta do armazém. */
function drawNightLights(c) {
  for (const { kind, x, y } of ISLAND_PROPS) {
    if (kind === "lamp") lightPool(c, x + 9, y - 4, 46, 24, P.cyan[2], 0.085, 3);
    else if (kind === "lighthouse") lightPool(c, x, y - 4, 130, 62, P.yellow[3], 0.05, 5);
    else if (kind === "crane") lightPool(c, x, y - 4, 60, 28, P.yellow[3], 0.06, 3);
  }
  for (const rock of ROCK_FIELD_ROCKS) lightPool(c, rock.x, rock.y, rock.w * 1.1, rock.w * 0.55, rock.vein === "yellow" ? P.yellow[2] : P.cyan[2], 0.07, 3);
  for (const b of ISLAND_BUILDINGS) lightPool(c, (b.x + b.w / 2) * TILE, b.bottom * TILE + 6, b.w * 16, 26, P.lit[3], 0.06, 3);
  lightPool(c, ISLAND_LAGOON.x, ISLAND_LAGOON.y, ISLAND_LAGOON.rx, ISLAND_LAGOON.ry, P.cyan[2], 0.05, 4);
}

// ------------------------------------------------------------------ espuma animada

export const FOAM_FRAMES = 4;
/** Quadros da espuma: a onda chega na areia, espalha e volta. */
export function drawIslandFoam() {
  const shore = shoreAt();
  const foam = rgb("#f2fcff"), pale = rgb(P.water[5]), wet = rgb(SAND[1]);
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

function drawPine(c, x, bottom) {
  pixelEllipse(c, x + 3, bottom - 1, 18, 4, shadeA(0.3), 1);
  outlined(c, P.trunk[1], x - 4, bottom - 14, 8, 13);
  rect(c, P.trunk[2], x - 4, bottom - 14, 2, 13);
  rect(c, P.trunk[0], x + 2, bottom - 14, 2, 13);
  // Três saias de galhos, cada uma com a barra recortada.
  const layers = [[bottom - 12, 27, 34], [bottom - 32, 22, 30], [bottom - 51, 16, 30]];
  for (const pass of [0, 1]) {
    for (const [by, half, h] of layers) {
      for (let r = 0; r < h; r += 1) {
        const y = by - r;
        const wide = Math.max(1, Math.round(half * (1 - r / h) + (r % 6 < 2 && r > 2 ? 2 : 0)));
        if (pass === 0) { rect(c, OUT, x - wide - 1, y, wide * 2 + 2, 1); if (r === 0) rect(c, OUT, x - wide, y + 1, wide * 2, 1); continue; }
        rect(c, r < 5 ? PINE[0] : PINE[1], x - wide, y, wide * 2, 1);
        rect(c, PINE[2], x - wide, y, Math.round(wide * 1.25), 1);
        if (r > 5) rect(c, PINE[3], x - wide + 1, y, Math.round(wide * 0.62), 1);
        if (r > 7 && r % 6 < 2) rect(c, PINE[4], x - wide + 1, y, Math.max(1, Math.round(wide * 0.36)), 1);
      }
      if (pass) for (let i = 0; i < half; i += 1) {
        const px = x - half + 3 + Math.round(hash(i, by) * (half * 2 - 6));
        rect(c, i % 2 ? PINE[0] : PINE[2], px, by - 2 - Math.round(hash(by, i) * 6), 3, 1);
      }
    }
  }
  rect(c, PINE[5], x - 1, bottom - 79, 1, 4);
}

// Coqueiro: tronco curvo com anéis, folhas em arco e cocos.
function drawPalm(c, x, bottom) {
  pixelEllipse(c, x + 6, bottom - 1, 20, 4, shadeA(0.28), 1);
  const lean = (t) => Math.round(18 * t * t);
  for (const pass of [0, 1]) {
    for (let r = 0; r < 60; r += 1) {
      const t = r / 60, half = Math.round(5 - t * 2), px = x + lean(t), y = bottom - r;
      if (pass === 0) { rect(c, OUT, px - half - 1, y - 1, half * 2 + 2, 2); continue; }
      rect(c, r % 7 === 0 ? P.wood[0] : P.wood[2], px - half, y, half * 2, 1);
      if (r % 7) { rect(c, P.wood[4], px - half, y, 2, 1); rect(c, P.wood[1], px + half - 2, y, 2, 1); }
    }
  }
  const tx = x + 18, ty = bottom - 62;
  // [dx, dy da ponta, altura do arco, claro?]
  const fronds = [[-24, -16, 10, 0], [26, -14, 10, 0], [13, -23, 9, 0], [-11, -23, 9, 1], [-34, 8, 16, 1], [34, 10, 16, 0], [-21, 24, 13, 1], [21, 26, 13, 0], [-2, 18, 4, 1]];
  for (const pass of [0, 1]) {
    for (const [dx, dy, arch, bright] of fronds) {
      const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 2;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const px = Math.round(tx + dx * t), py = Math.round(ty + dy * t - Math.sin(t * Math.PI) * arch);
        const thick = Math.max(1, Math.round(7 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI * 0.92)));
        if (pass === 0) { rect(c, OUT, px - 1, py - 2, 3, thick + 4); continue; }
        rect(c, P.leaf[bright ? 2 : 1], px, py, 1, thick + 1);
        rect(c, P.leaf[bright ? 4 : 3], px, py - 1, 1, 2);
        if (i % 5 === 0) rect(c, P.leaf[0], px, py + 2, 1, thick);
      }
    }
  }
  for (const [dx, dy] of [[-5, 4], [4, 5], [0, 8]]) { pixelEllipse(c, tx + dx, ty + dy, 4, 4, OUT, 1); pixelEllipse(c, tx + dx, ty + dy, 3, 3, P.wood[1], 1); rect(c, P.wood[3], tx + dx - 2, ty + dy - 2, 2, 1); }
}

// Guindaste do porto: torre treliçada amarela, cabine de vidro e um gancho.
function drawCrane(c) {
  const y = P.yellow, m = P.metal;
  rect(c, shadeA(0.32), 82, 194, 100, 6);
  bevel(c, m, 88, 176, 88, 20, 1);
  for (let x = 88; x < 176; x += 8) rect(c, (x / 8) % 2 ? OUT : y[2], x, 190, 8, 5);
  rect(c, P.cyan[3], 94, 182, 76, 1);
  // Torre.
  rect(c, OUT, 113, 44, 38, 134);
  rect(c, m[0], 115, 46, 34, 130);
  for (let ty = 48; ty < 174; ty += 22) {
    for (let i = 0; i < 22; i += 1) { rect(c, y[1], 118 + Math.round(i * 1.2), ty + i, 3, 1); rect(c, y[2], 143 - Math.round(i * 1.2), ty + i, 3, 1); }
    rect(c, y[2], 115, ty, 34, 3); rect(c, y[3], 115, ty, 34, 1);
  }
  rect(c, y[2], 114, 45, 6, 132); rect(c, y[3], 114, 45, 2, 132);
  rect(c, y[1], 144, 45, 6, 132); rect(c, y[2], 144, 45, 2, 132);
  // Lança, contrapeso e cabos.
  for (let i = 0; i < 90; i += 1) { rect(c, OUT, 132 - i, 6 + Math.round(i * 0.24), 1, 2); if (i < 44) rect(c, OUT, 132 + i, 6 + Math.round(i * 0.5), 1, 2); }
  rect(c, OUT, 126, 2, 12, 28); rect(c, y[2], 128, 4, 8, 26); rect(c, y[3], 128, 4, 2, 26);
  rect(c, OUT, 5, 27, 180, 16);
  rect(c, y[2], 7, 29, 176, 12);
  rect(c, y[3], 7, 29, 176, 2); rect(c, y[1], 7, 38, 176, 3);
  for (let x = 12; x < 180; x += 12) for (let i = 0; i < 6; i += 1) rect(c, y[0], x + i, 32 + i, 2, 1);
  bevel(c, m, 158, 42, 26, 22, 0);
  bevel(c, P.white, 116, 42, 36, 28, 1);
  rect(c, OUT, 119, 46, 24, 16); rect(c, P.glass[2], 120, 47, 22, 14); rect(c, P.glass[4], 120, 47, 9, 4); rect(c, P.glass[5], 121, 48, 4, 1);
  // Gancho.
  rect(c, OUT, 23, 42, 3, 58); rect(c, m[4], 24, 42, 1, 58);
  bevel(c, y, 17, 98, 15, 12, 1);
  rect(c, OUT, 23, 111, 4, 8); rect(c, OUT, 17, 117, 10, 4); rect(c, OUT, 16, 112, 4, 7); rect(c, m[4], 24, 111, 2, 7); rect(c, m[4], 18, 118, 7, 2); rect(c, m[4], 17, 114, 2, 4);
  pixelEllipse(c, 132, 2, 3, 3, P.red[3], 1);
}

const LIGHTHOUSE_RED = ["#5a1a26", "#842a36", "#ad3f44", "#cb5a54"];
// Farol: torre branca com faixas, varanda e lanterna de energia.
function drawLighthouse(c) {
  const w = P.white, cx = 52;
  rect(c, shadeA(0.3), 18, 212, 84, 6);
  pixelEllipse(c, cx, 206, 43, 13, OUT, 1);
  pixelEllipse(c, cx, 205, 42, 12, P.metal[2], 1);
  pixelEllipse(c, cx, 202, 40, 10, P.metal[4], 1);
  for (let r = 0; r < 146; r += 1) {
    const y = 56 + r, half = Math.round(17 + r * 0.088);
    const band = r % 58 >= 30 && r < 136;
    const ramp = band ? LIGHTHOUSE_RED : w;
    rect(c, OUT, cx - half - 1, y, half * 2 + 2, 1);
    rect(c, ramp[band ? 2 : 3], cx - half, y, half * 2, 1);
    rect(c, ramp[band ? 3 : 4], cx - half + 2, y, Math.round(half * 0.5), 1);
    rect(c, ramp[1], cx + Math.round(half * 0.45), y, half - Math.round(half * 0.45), 1);
    rect(c, ramp[0], cx + half - 3, y, 3, 1);
    if (r % 58 === 30 || (r % 58 === 0 && r)) rect(c, OUT, cx - half, y, half * 2, 1);
  }
  for (const y of [76, 128]) { outlined(c, P.lit[3], cx - 5, y, 9, 12); rect(c, P.lit[5], cx - 5, y, 4, 4); rect(c, OUT, cx - 1, y, 1, 12); rect(c, w[4], cx - 7, y + 13, 13, 2); }
  rect(c, OUT, cx - 11, 166, 22, 36); rect(c, P.metal[3], cx - 10, 167, 20, 35); rect(c, P.glass[2], cx - 7, 171, 14, 31); rect(c, P.glass[4], cx - 7, 171, 4, 12); rect(c, P.cyan[3], cx - 9, 164, 18, 2);
  // Varanda e lanterna.
  outlined(c, P.metal[3], cx - 25, 50, 50, 7); rect(c, P.metal[5], cx - 25, 50, 50, 1); rect(c, P.cyan[3], cx - 21, 54, 42, 1);
  for (let x = cx - 24; x <= cx + 23; x += 6) { rect(c, OUT, x - 1, 40, 3, 10); rect(c, P.metal[4], x, 40, 1, 10); }
  rect(c, OUT, cx - 26, 38, 52, 3); rect(c, P.metal[5], cx - 25, 39, 50, 1);
  outlined(c, P.yellow[3], cx - 14, 22, 28, 28);
  rect(c, P.yellow[4], cx - 9, 24, 12, 24); rect(c, "#ffffff", cx - 6, 28, 5, 14);
  for (const x of [cx - 14, cx - 1, cx + 12]) rect(c, OUT, x, 22, 2, 28);
  for (let r = 0; r < 15; r += 1) { const half = Math.round(4 + r * 1.05); rect(c, OUT, cx - half - 1, 7 + r, half * 2 + 2, 1); rect(c, P.red[r < 5 ? 3 : 2], cx - half, 7 + r, half * 2, 1); rect(c, P.red[1], cx + Math.round(half * 0.4), 7 + r, half - Math.round(half * 0.4), 1); }
  rect(c, OUT, cx - 1, 0, 3, 8); rect(c, P.metal[5], cx, 0, 1, 7);
}

const SPRITES = {
  oak: { width: 76, height: 88, anchorX: 38, anchorY: 83, paint: (c) => drawTree(c, 38, 83, 1.18, OAK) },
  pine: { width: 66, height: 88, anchorX: 32, anchorY: 83, paint: (c) => drawPine(c, 32, 83) },
  palm: { width: 100, height: 108, anchorX: 32, anchorY: 103, paint: (c) => drawPalm(c, 32, 103) },
  palmLeft: { width: 100, height: 108, anchorX: 68, anchorY: 103, paint: (c) => { c.translate(100, 0); c.scale(-1, 1); drawPalm(c, 32, 103); } },
  crate: { width: 100, height: 64, anchorX: 6, anchorY: 48, paint: (c, color) => drawCrate(c, 6, 48, color) },
  crane: { width: 190, height: 202, anchorX: 132, anchorY: 194, paint: drawCrane },
  lighthouse: { width: 108, height: 220, anchorX: 52, anchorY: 212, paint: drawLighthouse },
};

let spriteCache = null;

/** Tudo o que é alto na ilha (árvores, postes, farol, pedras): imagens de dia e de noite e onde ficam. */
export function islandTallSprites() {
  if (spriteCache) return spriteCache;
  const hrefs = new Map();
  const props = ISLAND_PROPS.map(({ kind, x, y, color = 0 }) => {
    const sprite = SPRITES[kind] || citySprite(kind);
    const key = `${kind}:${color}`;
    if (!hrefs.has(key)) hrefs.set(key, spriteHrefs(sprite.width, sprite.height, (c) => sprite.paint(c, color)));
    // O contêiner é fundo: a base dele fica um pouco abaixo do pé.
    return { kind, ...hrefs.get(key), x: x - sprite.anchorX, y: y - sprite.anchorY, width: sprite.width, height: sprite.height, baseY: y };
  });
  const rocks = [...ROCK_FIELD_ROCKS, ...ISLAND_BOULDERS].map((rock) => {
    const { canvas, x, y, width, height } = drawRockSprite(rock);
    return { kind: "rock", ...spriteHrefs(canvas.width, canvas.height, (c) => c.drawImage(canvas, 0, 0)), x, y, width, height, baseY: rock.y };
  });
  spriteCache = [...props, ...rocks];
  return spriteCache;
}

/**
 * O navio naufragado, com a água em volta dele nas cores do mar do mapa.
 * Devolve uma promessa com o endereço da imagem.
 */
let wreck = null;
export function islandWreckHref() {
  wreck ??= new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const { canvas, context } = makeCanvas(image.width / 4, image.height / 4);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const { data } = pixels;
      const shallow = rgb(P.water[3]);
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) { data[i + 3] = 0; continue; }
        data[i + 3] = 255;
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        if (b > 225 && g > 140 && g < 200 && r < 110) [data[i], data[i + 1], data[i + 2]] = shallow;
      }
      context.putImageData(pixels, 0, 0);
      resolve(canvas.toDataURL());
    };
    image.onerror = () => resolve("/raivolt-broken-ship.png");
    image.src = "/raivolt-broken-ship.png";
  });
  return wreck;
}

