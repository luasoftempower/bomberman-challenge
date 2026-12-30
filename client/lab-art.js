// Laboratório da Dra. Íris Volta, por dentro: esculpido com o mesmo pincel da cidade e dos personagens
// (sculpt.js), 1 pixel da arte = 1 unidade, luz vindo de cima à esquerda, visão 3/4.
// A sala mede 16×10 tiles de 32 unidades; tudo aqui usa essas coordenadas.
import { boltMark, coil, dish } from "./build-art.js";
import { bolt, glow } from "./fx.js";
import { flower, rect, tone } from "./land-art.js";
import { drawNpc, faceOf, questMark } from "./people.js";
import { INK, R, Sculpt, hash, noise, sculpt } from "./sculpt.js";

export const LAB_WIDTH = 512;
export const LAB_HEIGHT = 320;
export const LAB_FLOOR_TOP = 116;

/** Onde a cientista fica (pés) e por onde se entra/sai. */
export const LAB_SCIENTIST = Object.freeze({ x: 256, y: 204 });
export const LAB_SPAWN = Object.freeze({ x: 256, y: 268 });
export const LAB_DOOR = Object.freeze({ x: 256, y: 308 });

const PANEL = ["#171642", "#242658", "#343a74", "#4a5592", "#6c7cb4", "#a8bcdc"];
const TILES = [["#2a2a5c", "#3c4078", "#525c92", "#6c7aac", "#8e9ec6", "#c2d0e4"], ["#20204c", "#2e3064", "#40467c", "#565f96", "#7683b4", "#a8b6d6"]];
const VIAL = [R.pink, R.leaf, R.cyan, R.gold, R.copper, R.purple];

// ------------------------------------------------------------------ parede e chão

/** Frasco de vidro com líquido e bolhas; `kind` 0 redondo, 1 cônico, 2 tubo alto. */
const flask = (kind, color) => sculpt(`lab-flask:${kind}:${color}`, 20, 28, (s) => {
  const ramp = VIAL[color % VIAL.length];
  if (kind === 2) { s.shape(5, 2, 15, 26, () => true, (x, y) => (y < 11 ? 0.9 : 0.5) - (x - 5) / 18, R.white); s.shape(6, 11, 14, 25, () => true, (x) => 0.92 - (x - 6) / 14, ramp, { out: null }); s.slab(4, 1, 12, 4, R.wood, { r: 1 }); }
  else {
    s.shape(7, 4, 13, 14, () => true, (x) => 0.9 - (x - 7) / 12, R.white); s.slab(6, 1, 8, 4, R.wood, { r: 1 });
    if (kind === 0) { s.ball(10, 18, 7.6, 7.6, R.white, { bias: 0.1 }); s.shape(3, 16, 17, 25, (x, y) => (x - 10) ** 2 + (y - 18) ** 2 < 42, (x) => 0.9 - (x - 3) / 22, ramp, { out: null }); }
    else { s.poly([[8, 12], [12, 12], [18, 26], [2, 26]], R.white, (x) => 0.92 - x / 40); s.shape(3, 18, 17, 25, (x, y) => Math.abs(x - 10) < (y - 11) * 0.5, (x) => 0.92 - (x - 3) / 22, ramp, { out: null }); }
  }
  s.px(8, 17, "#ffffff").px(8, 18, "#ffffff").px(11, 21, ramp[5]).px(12, 19, ramp[5]);
});

function drawWall(s) {
  const W = LAB_WIDTH, F = LAB_FLOOR_TOP;
  // Painéis de aço rebitados, gastos, com canos de cobre no alto.
  for (let y = 0; y < F; y += 1) for (let x = 0; x < W; x += 1) {
    const u = (x - 16 + 64) % 64, v = y, seam = u < 1 || y === 52, edge = u < 3 || y === 53 || y < 2 ? 0.16 : u > 60 || y === 51 ? -0.16 : 0, rust = noise(x / 18, y / 13, 4);
    s.px(x, y, seam ? INK : tone(PANEL, 0.52 - (v / F) * 0.1 + edge + (noise(x / 9, y / 6, 2) - 0.5) * 0.16 + (y < 9 ? -0.2 : 0) - (rust > 0.78 ? 0.14 : 0)));
  }
  for (let x = 16; x < W; x += 64) for (const [a, b] of [[6, 14], [57, 14], [6, 46], [57, 46], [6, 60], [57, 60]]) s.ball(x + a, b, 1.6, 1.6, R.steel, { shine: false });
  s.limb(0, 5, 3, W, 5, 3, R.copper); s.limb(0, 12, 2, W, 12, 2, R.teal); for (let x = 40; x < W; x += 90) s.slab(x, 1, 10, 14, R.steel, { r: 2, light: 0.62 });
  // Rodapé de madeira com trilho de energia.
  s.slab(-4, 97, W + 8, 16, R.iron, { r: 0, light: 0.52 }); s.rect(0, 103, W, 4, R.cyan[0]).rect(0, 104, W, 2, R.cyan[3]); s.rect(0, 113, W, 3, INK);
  // Prateleiras com frascos e livros.
  for (const sy of [38, 70]) { s.rect(27, sy + 7, 138, 5, "rgba(12,6,44,.45)"); s.slab(22, sy, 148, 7, R.wood, { r: 1, light: 0.68 }); for (const x of [32, 156]) s.poly([[x, sy + 7], [x + 6, sy + 7], [x, sy + 14]], R.gold, 0.6); }
  for (let i = 0; i < 6; i += 1) s.put(flask([0, 2, 1][i % 3], i), 28 + i * 23, 11);
  for (let i = 0, bx = 27; bx < 160; i += 1) {
    const ramp = [R.red, R.blue, R.gold, R.leaf, R.purple, R.copper, R.teal][i % 7], w = 7 + Math.floor(hash(i, 3) * 4), h = 17 + Math.floor(hash(i, 7) * 7);
    if (i === 5) { s.ball(bx + 9, 60, 8, 8, R.blue); s.ball(bx + 7, 58, 4, 3, R.leaf, { out: null }); s.limb(bx + 9, 68, 2, bx + 9, 70, 5, R.gold); bx += 22; continue; }
    if (i % 6 === 3) { s.poly([[bx + 2, 70], [bx, 54], [bx + 7, 52], [bx + 10, 69]], ramp, 0.62); bx += 12; continue; }
    s.slab(bx, 70 - h, w, h, ramp, { r: 1, light: 0.62 }); s.rect(bx + 2, 73 - h, w - 3, 2, R.gold[4]).rect(bx + 2, 66, w - 3, 1, R.gold[3]); bx += w + 1;
  }
  // Moldura do telão central (o desenho que pisca é feito a cada quadro).
  s.rect(194, 92, 132, 5, "rgba(12,6,44,.4)"); s.slab(192, 7, 132, 85, R.steel, { r: 7, light: 0.62 }); s.slab(199, 13, 118, 74, R.iron, { r: 4, light: 0.2, edge: 0 }); for (const [x, y] of [[196, 11], [319, 11], [196, 88], [319, 88]]) s.ball(x, y, 2, 2, R.gold); boltMark(s, 258, 90, 0.7);
  // Janela com o céu e as torres de Ampéria.
  s.slab(334, 11, 84, 74, R.wood, { r: 5, light: 0.66 }); s.shape(341, 18, 411, 77, () => true, (x, y) => 0.2 + ((y - 18) / 59) * 0.62, ["#170f44", "#2a1c6c", "#4c2c92", "#8a44a8", "#d8648e", "#ffb07a"], { grain: 0.16 });
  for (let i = 0; i < 18; i += 1) s.px(344 + hash(i, 1) * 64, 20 + hash(i, 2) * 24, "#ffffff"); s.ball(396, 30, 6, 6, R.cream, { out: null });
  for (const [tx, th, tw] of [[343, 30, 12], [355, 19, 12], [369, 42, 11], [381, 24, 14], [396, 34, 13]]) { s.rect(tx - 1, 76 - th, tw + 2, th + 1, "#1c1246").rect(tx, 77 - th, tw, th, "#2c2060").rect(tx, 77 - th, 2, th, "#4a3888"); for (let wy = 80 - th; wy < 74; wy += 5) for (let wx = tx + 3; wx < tx + tw - 2; wx += 4) if (hash(wx, wy) > 0.45) s.rect(wx, wy, 2, 3, hash(wy, wx) > 0.5 ? R.gold[4] : R.cyan[4]); }
  s.slab(374, 17, 4, 61, R.wood, { r: 0, light: 0.6 }); s.slab(340, 46, 72, 4, R.wood, { r: 0, light: 0.6 }); s.poly([[344, 20], [354, 20], [344, 40]], ["rgba(255,255,255,.22)"], 0.5, { out: null }); s.slab(328, 84, 96, 7, R.wood, { r: 2, light: 0.72 });
  for (const x of [338, 408]) { s.drum(x, 73, 5, 11, R.copper, { ry: 2 }); s.foliage(x, 70, 7, 6, R.leaf, { seed: x, clump: 3 }); s.put(flower(x % 3), x - 4, 62); }
  // Quadro com fórmulas.
  s.slab(424, 17, 4, 3, R.steel, { r: 0 });
}

function drawFloor(s) {
  const F = LAB_FLOOR_TOP;
  for (let y = F; y < LAB_HEIGHT; y += 1) for (let x = 0; x < LAB_WIDTH; x += 1) {
    if (x < 14 || x >= LAB_WIDTH - 14) { const d = x < 14 ? 13 - x : x - LAB_WIDTH + 14; s.px(x, y, d < 1 ? INK : tone(PANEL, 0.36 - d * 0.018 + ((y % 40) < 1 ? -0.2 : (y % 40) < 3 ? 0.1 : 0))); continue; }
    const u = (x - 16 + 32) % 32, v = (y - F) % 32, k = (Math.floor((x - 16 + 32) / 32) + Math.floor((y - F) / 32)) % 2, id = hash(Math.floor((x - 16 + 32) / 32), Math.floor((y - F) / 32), 3);
    if (u < 1 || v < 1) { s.px(x, y, TILES[1][0]); continue; }
    const chip = Math.min(u, 32 - u) + Math.min(v, 32 - v) < 3 + id * 3, shine = Math.abs(u + v - 22 - id * 14) < 2 ? 0.08 : 0, wear = noise(x / 13, y / 9, 6);
    s.px(x, y, chip ? TILES[1][0] : tone(TILES[k], 0.56 + (id - 0.5) * 0.12 + shine + (u < 3 || v < 3 ? 0.13 : u > 29 || v > 29 ? -0.13 : 0) + (wear - 0.5) * 0.18 - (y < F + 12 ? 0.3 - (y - F) * 0.024 : 0)));
  }
  // Cabo grosso de energia até o gerador e um tapete redondo no centro.
  for (const [ramp, r] of [[R.iron, 4], [R.cyan, 1.4]]) { s.limb(300, 238, r, 440, 238, r, ramp, { out: r > 2 ? INK : null }); s.limb(440, 238, r, 456, 226, r, ramp, { out: r > 2 ? INK : null }); s.limb(456, 226, r, 456, 194, r, ramp, { out: r > 2 ? INK : null }); }
  for (let x = 320; x < 440; x += 34) s.slab(x, 232, 8, 12, R.gold, { r: 1, light: 0.64 });
  s.shape(186, 196, 328, 276, (x, y) => ((x - 256) / 69) ** 2 + ((y - 236) / 38) ** 2 < 1, (x, y) => { const d = Math.sqrt(((x - 256) / 69) ** 2 + ((y - 236) / 38) ** 2); return (d > 0.93 ? 0.8 : d > 0.86 ? 0.2 : d > 0.66 && d < 0.72 ? 0.8 : 0.46) + ((x + y) % 2 ? 0.04 : -0.04); }, R.purple, { grain: 0.1 }); boltMark(s, 256, 236, 3.6, R.gold);
  // Tapete da saída, com faixas de aviso.
  s.slab(212, 296, 88, 30, R.iron, { r: 3, light: 0.4 }); for (let x = 216; x < 292; x += 14) s.poly([[x, 320], [x + 6, 300], [x + 13, 300], [x + 7, 320]], R.gold, 0.66, { out: null });
}

// ------------------------------------------------------------------ móveis (cada um com a sua base para a profundidade)

const shade = (s, cx, cy, rx, ry, alpha = 0.42) => { for (let y = -ry; y < ry; y += 1) { const half = Math.round(rx * Math.sqrt(1 - ((y + 0.5) / ry) ** 2)); for (let x = -half; x < half; x += 1) s.px(cx + x, cy + y, `rgba(14,6,44,${alpha})`); } };
const strip = (s, x, y, w, h = 7) => { for (let j = 0; j < h; j += 1) for (let i = j; i < w - j; i += 1) s.px(x + i, y + j, `rgba(14,6,44,${0.46 - j * 0.045})`); };
const furniture = (draw) => { const s = new Sculpt(LAB_WIDTH, LAB_HEIGHT); draw(s); return s.canvas(); };

function drawBench(s) {
  // Bancada com microscópio, frascos borbulhando e um caderno.
  strip(s, 22, 173, 160); s.block(22, 120, 156, 53, R.wood, { top: 20, r: 3, topRamp: R.white, topLight: 0.72 });
  for (let i = 0; i < 3; i += 1) { s.slab(28 + i * 50, 145, 44, 22, R.wood, { r: 2, light: 0.6 }); s.slab(33 + i * 50, 149, 34, 14, R.wood, { r: 1, light: 0.46 }); s.limb(45 + i * 50, 155, 1.6, 55 + i * 50, 155, 1.6, R.gold); }
  s.slab(34, 129, 26, 6, R.iron, { r: 2, light: 0.6 }); s.limb(54, 128, 3, 55, 108, 2.6, R.iron); s.limb(53, 106, 4, 42, 120, 3, R.steel); s.limb(56, 102, 3.4, 60, 96, 3, R.gold); s.ball(47, 126, 6, 2.4, R.cyan);
  s.put(flask(1, 1), 70, 106); s.put(flask(0, 0), 88, 108); s.put(flask(2, 2), 106, 105);
  s.poly([[126, 122], [147, 118], [170, 122], [170, 134], [147, 131], [126, 134]], R.cream, (x) => (x < 147 ? 0.94 : 0.76)); s.line(147, 119, 147, 130, R.cream[1]); for (let i = 0; i < 3; i += 1) s.rect(130, 124 + i * 3, 13 - i * 2, 1, R.blue[2]).rect(151, 124 + i * 3, 14 - i * 3, 1, R.red[2]);
}
function drawDesk(s) {
  // Escrivaninha da cientista: teclado, papéis, luminária e café.
  strip(s, 194, 161, 132); s.block(194, 112, 128, 49, R.wood, { top: 20, r: 3 });
  for (const x of [200, 270]) for (const y of [135, 147]) { s.slab(x, y, 46, 11, R.wood, { r: 1, light: 0.6 }); s.ball(x + 23, y + 5.5, 2, 2, R.gold); }
  s.slab(232, 116, 50, 12, R.iron, { r: 2, light: 0.5 }); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 11; i += 1) s.rect(235 + i * 4, 118 + j * 3, 3, 2, (i * 7 + j) % 9 === 0 ? R.pink[4] : R.steel[4]);
  s.poly([[200, 116], [222, 113], [225, 125], [203, 128]], R.cream, 0.9); for (let i = 0; i < 3; i += 1) s.line(205, 118 + i * 3, 219 - i * 3, 116 + i * 3, R.red[2]); s.poly([[288, 119], [306, 117], [308, 127], [290, 129]], R.white, 0.84);
  s.drum(302, 104, 5, 12, R.red, { ry: 2 }); s.path([[307, 107], [311, 109], [310, 113], [307, 114]], INK); s.ball(302, 105, 3, 1.4, R.wood, { shine: false, bias: -0.3 });
  s.drum(214, 108, 6, 5, R.iron, { ry: 2 }); s.limb(214, 108, 1.4, 208, 92, 1.4, R.gold); s.limb(208, 92, 1.4, 216, 82, 1.4, R.gold); s.poly([[210, 84], [218, 78], [227, 89], [214, 93]], R.teal, 0.76); s.ball(220, 91, 4, 2.4, R.gold, { bias: 0.4 });
}
function drawGenerator(s) {
  // Gerador de Tesla num tubo de vidro (os raios lá dentro piscam a cada quadro).
  shade(s, 456, 191, 45, 9); s.drum(456, 158, 38, 32, R.steel, { ry: 9 }); for (let x = 424; x < 488; x += 13) s.poly([[x, 186 - Math.abs(x - 453) * 0.06], [x + 5, 178], [x + 11, 178], [x + 6, 186]], R.gold, 0.66, { out: null });
  s.slab(442, 164, 28, 12, R.iron, { r: 2, light: 0.3 }); for (let i = 0; i < 3; i += 1) s.ball(448 + i * 8, 170, 2.6, 2.6, [R.red, R.gold, R.moss][i]);
  s.drum(456, 144, 31, 14, R.gold, { ry: 7 });
  s.shape(431, 40, 481, 152, () => true, (x, y) => { const u = (x - 456) / 25; return 0.24 + Math.abs(u) ** 3 * 0.34 + (u < -0.6 && u > -0.8 ? 0.4 : 0) + (y - 40) / 900; }, R.blue, { grain: 0.04 });
  coil(s, null, 456, 62, 86, { orb: R.gold, r: 9, rings: [15], width: 8, base: false }); s.shape(434, 44, 441, 146, () => true, () => 0.9, ["rgba(226,250,255,.5)"], { out: null }); s.rect(472, 50, 2, 90, "rgba(190,240,255,.4)");
  s.drum(456, 32, 33, 13, R.gold, { ry: 7 }); s.ball(456, 25, 10, 10, R.cyan); for (const x of [430, 481]) s.limb(x, 44, 2.6, x, 148, 2.6, R.copper);
}
function drawHoloTable(s) { shade(s, 128, 251, 34, 7); s.drum(128, 238, 17, 12, R.iron, { ry: 4 }); s.drum(128, 226, 30, 12, R.steel, { ry: 9 }); s.ball(128, 226, 24, 6.4, R.cyan, { shine: false, bias: 0.1 }); s.ball(128, 226, 15, 4, R.cyan, { shine: false, bias: 0.4, out: null }); for (const x of [104, 116, 140, 152]) s.ball(x, 234, 2, 2, R.gold); }
function drawPlant(s) {
  shade(s, 45, 302, 22, 5); s.drum(44, 283, 14, 19, R.copper, { ry: 4 }); s.slab(29, 280, 30, 7, R.copper, { r: 3, light: 0.72 });
  for (const [dx, dy, w] of [[-19, 262, 5], [-11, 246, 6], [0, 238, 6], [12, 247, 6], [19, 263, 5]]) { s.poly([[42, 282], [44 + dx - w, dy + 10], [44 + dx, dy], [44 + dx + w, dy + 11], [47, 282]], R.leaf, (x, y) => 0.82 - (x - 44 - dx + w) / 30 - (y - dy) / 140); s.line(44, 280, 44 + dx, dy + 3, R.leaf[4]); }
}
function drawCrates(s) {
  strip(s, 426, 301, 72); const crate = (x, y, w, h, ramp, mark) => { s.block(x, y, w, h, ramp, { top: 9, r: 2 }); s.slab(x + 3, y + 12, w - 6, h - 15, ramp, { r: 1, light: 0.4 }); s.line(x + 4, y + h - 5, x + w - 5, y + 13, ramp[4]).line(x + 4, y + h - 4, x + w - 5, y + 14, ramp[1]); if (mark) boltMark(s, x + w / 2, y + h - 11, 1); };
  crate(438, 236, 30, 34, R.wood, true); crate(428, 264, 33, 37, R.wood, true); crate(461, 268, 32, 33, R.steel, false); dish(s, 477, 252, 12);
}

let roomCache = null;

/** Fundo (parede e chão) e móveis da sala, desenhados uma vez só. */
export function labRoomArt() {
  if (roomCache) return roomCache;
  const background = furniture((s) => { drawWall(s); drawFloor(s); });
  roomCache = {
    background,
    furniture: [
      { id: "bench", baseY: 172, canvas: furniture(drawBench), blocker: { x: 24, y: 128, w: 152, h: 46 } },
      { id: "desk", baseY: 160, canvas: furniture(drawDesk), blocker: { x: 196, y: 116, w: 124, h: 46 } },
      { id: "generator", baseY: 190, canvas: furniture(drawGenerator), blocker: { x: 420, y: 150, w: 72, h: 42 } },
      { id: "holo", baseY: 250, canvas: furniture(drawHoloTable), blocker: { x: 104, y: 232, w: 48, h: 18 } },
      { id: "plant", baseY: 302, canvas: furniture(drawPlant), blocker: { x: 28, y: 284, w: 30, h: 20 } },
      { id: "crates", baseY: 300, canvas: furniture(drawCrates), blocker: { x: 428, y: 252, w: 64, h: 50 } },
    ],
  };
  return roomCache;
}

/** Fundo fixo do telão: grade e o desenho técnico da Grande Bobina. */
const blueprint = () => sculpt("lab-blueprint", 112, 68, (s) => {
  for (let y = 0; y < 68; y += 1) for (let x = 0; x < 112; x += 1) s.px(x, y, x % 14 === 0 || y % 14 === 0 ? "#173a78" : y % 2 ? "#0c1f50" : "#0e2458");
  coil(s, null, 56, 5, 56, { orb: R.gold, r: 6, rings: [12, 9], width: 6 }); s.slab(12, 13, 13, 46, R.iron, { r: 2, light: 0.2 });
});

/** Brilhos animados: telão com o alerta da Grande Bobina, raios do gerador e o holograma. */
export function drawLabEffects(c, time, layer) {
  const blink = Math.floor(time * 2) % 2 === 0;
  if (layer === "wall") {
    blueprint().draw(c, 202, 16);
    // Barra de energia subindo, gráficos e o alerta vermelho.
    const level = 0.62 + 0.3 * Math.abs(Math.sin(time * 0.9)), ramp = level > 0.85 ? R.red : R.gold, tall = Math.round(42 * level);
    rect(c, ramp[2], 216, 73 - tall, 9, tall); rect(c, ramp[4], 216, 73 - tall, 3, tall); rect(c, ramp[5], 216, 73 - tall, 9, 1); for (let y = 34; y < 72; y += 5) rect(c, R.iron[0], 216, y, 9, 1);
    for (let i = 0; i < 4; i += 1) { const w = 24 - ((i * 7 + Math.floor(time * 3)) % 14); rect(c, R.moss[1], 280, 30 + i * 10, 26, 5); rect(c, R.moss[4], 280, 30 + i * 10, w, 4); rect(c, R.moss[5], 280, 30 + i * 10, w, 1); }
    if (blink) { rect(c, INK, 208, 75, 100, 9); rect(c, R.red[3], 209, 76, 98, 7); for (let x = 211; x < 304; x += 12) { rect(c, R.gold[4], x, 78, 6, 3); } }
    for (let y = 16; y < 84; y += 3) rect(c, "rgba(8,4,40,.2)", 202, y, 112, 1);
    c.globalAlpha = 0.4 + 0.3 * Math.sin(time * 3); rect(c, R.cyan[5], 0, 104, LAB_WIDTH, 2); c.globalAlpha = 1;
    glow(c, 258, 50, 90, R.cyan[3], 0.12);
    return;
  }
  if (layer === "generator") {
    // Raios dentro do tubo.
    for (let i = 0; i < 3; i += 1) { const a = Math.floor(time * 12) + i * 5, side = i % 2 ? 1 : -1; bolt(c, 456 + side * 7, 70, 456 + side * (12 + hash(a, 2) * 8), 104 + hash(a, 3) * 36, a, time, i ? R.cyan[4] : R.purple[4]); }
    glow(c, 456, 74, 40, R.gold[3], 0.24 + (blink ? 0.08 : 0)); glow(c, 456, 25, 26, R.cyan[3], 0.4);
    return;
  }
  if (layer === "holo") {
    // Maquete holográfica da cidade girando sobre a mesa.
    const turn = time * 1.1;
    for (let i = 0; i < 40; i += 1) { const half = 8 + (i / 40) * 14; c.globalAlpha = 0.05 + (i / 40) * 0.16; rect(c, R.cyan[4], 128 - half, 186 + i, half * 2, 1); }
    c.globalAlpha = 1;
    const towers = [[0, 0, 36], [12, 0, 22], [-12, 2, 26], [3, 11, 18], [-4, -11, 28]].map(([x, z, h]) => ({ x: x * Math.cos(turn) - z * Math.sin(turn), z: x * Math.sin(turn) + z * Math.cos(turn), h })).sort((a, b) => a.z - b.z);
    for (const { x, z, h } of towers) { const px = Math.round(128 + x), by = Math.round(224 + z * 0.24); c.globalAlpha = 0.62; rect(c, R.cyan[2], px - 4, by - h, 8, h); rect(c, R.cyan[4], px - 4, by - h, 3, h); c.globalAlpha = 0.95; rect(c, R.cyan[5], px - 4, by - h, 8, 1); for (let y = by - h + 3; y < by - 2; y += 4) rect(c, "#ffffff", px + 1, y, 2, 1); }
    c.globalAlpha = 1;
    if (blink) glow(c, 128, 188, 8, R.red[3], 0.9);
  }
}

// ------------------------------------------------------------------ Dra. Íris Volta

/** Rosto da cientista, para o retrato da caixa de diálogo. */
export const SCIENTIST_FACE = faceOf("scientist");

/** Desenha a cientista com os pés em (x, y). Falando, ela mexe a boca e gesticula. */
export function drawScientist(c, x, y, time, { talking = false, attention = false } = {}) {
  const { top } = drawNpc(c, "scientist", x, y, time, { talking, raised: talking && Math.floor(time * 1.5) % 2 ? "left" : "" });
  // Balão de "!" chamando o jogador antes da primeira conversa.
  if (attention) questMark(c, x, top - 8, time);
}
