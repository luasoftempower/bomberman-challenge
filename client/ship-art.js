// O Relâmpago, o navio do capitão: inteiro (navegando ou no cais) e naufragado.
// Visto de lado, proa à direita, esculpido no mesmo traço dos personagens (sculpt.js), 1 pixel = 1 unidade.
import { boltMark, coil, porthole, win } from "./build-art.js";
import { INK, R, Sculpt, hash, noise, sculpt } from "./sculpt.js";
import { makeCanvas } from "./land-art.js";

export const SHIP_WIDTH = 330;
export const SHIP_HEIGHT = 262;
/** Linha d'água e altura do convés, em pixels do desenho. */
export const SHIP_WATERLINE = 232;
export const SHIP_DECK = 170;
const HULL = ["#14194c", "#1e2f78", "#2a4ea4", "#3e78cc", "#6cb0ea", "#c0eaff"];

export const deckAt = (x) => { const t = (x - 22) / 286; return 172 - Math.max(0, t - 0.55) ** 2 * 190 - Math.max(0, 0.14 - t) * 60; };

function hull(s, broken) {
  const front = (y) => 312 - (y - 134) * 0.52, back = (y) => 18 + Math.max(0, y - 176) * 0.32;
  s.shape(0, 120, 330, 254, (x, y) => x > back(y) && x < front(y) && y > deckAt(x) && y < 250 - Math.max(0, x - 250) * 0.16, (x, y) => {
    const v = (y - deckAt(x)) / 78, row = Math.floor((y - deckAt(x)) / 11), seam = (y - deckAt(x)) % 11 < 1.2, joint = Math.abs(((x + row * 23) % 46) - 1) < 1;
    return 0.74 - v * 0.38 - (x > 262 ? (x - 262) / 190 : 0) - (seam || joint ? 0.2 : 0) + ((y - deckAt(x)) % 11 < 2.6 && !seam ? 0.08 : 0);
  }, HULL, { grain: 0.06 });
  // Fundo vermelho, faixa dourada e a borda de madeira.
  for (let x = 14; x < 318; x += 1) for (let y = 222; y < 252; y += 1) if (s.alpha(x, y) && x > back(y) + 1 && x < front(y) - 1 && y < 249 - Math.max(0, x - 250) * 0.16) s.px(x, y, R.red[Math.max(0, Math.min(5, Math.round(3.4 - (y - 222) / 11 + (y < 224 ? 1.4 : 0) - (x > 270 ? 1 : 0))))]);
  for (let x = 20; x < 306; x += 1) for (let k = 0; k < 6; k += 1) { const y = Math.round(deckAt(x) + 15 + k); if (s.alpha(x, y) && x < front(y) - 1) s.px(x, y, k === 0 || k === 5 ? INK : R.gold[k === 1 ? 5 : k < 4 ? 3 : 1]); }
  for (let x = 14; x < 312; x += 3) s.limb(x, deckAt(x) - 1, 3.4, x + 3, deckAt(x + 3) - 1, 3.4, R.wood);
  for (let i = 0; i < 5; i += 1) porthole(s, null, 62 + i * 42, deckAt(62 + i * 42) + 36, 7, { lit: !broken && i % 2 === 0 });
  for (let i = 0; i < 24; i += 1) s.px(26 + i * 11, deckAt(26 + i * 11) + 27, HULL[5]);
  // Âncora na proa e o nome do navio num raio dourado.
  s.ball(279, 158, 4, 4, R.iron); s.limb(279, 160, 1.6, 279, 178, 1.6, R.steel); s.path([[270, 172], [273, 178], [279, 181], [285, 178], [288, 172]], INK).path([[271, 172], [274, 177], [279, 180], [284, 177], [287, 172]], R.steel[4]);
}

function house(s, broken) {
  // Casa de máquinas, ponte de comando e chaminé.
  s.block(46, 96, 128, 76, R.cream, { top: 10, r: 4 }); s.slab(40, 92, 140, 9, R.teal, { r: 3, light: 0.7 });
  for (let i = 0; i < 3; i += 1) win(s, null, 58 + i * 28, 116, 18, 18, { lit: !broken && i !== 1, sill: false, frame: R.wood });
  s.slab(145, 116, 20, 50, R.wood, { r: 3, light: 0.56 }); porthole(s, null, 155, 131, 5, { lit: !broken }); s.ball(161, 148, 2, 2, R.gold);
  s.block(76, 54, 92, 42, R.white, { top: 8, r: 4 }); s.slab(68, 47, 108, 11, R.red, { r: 4, light: 0.72 });
  for (let i = 0; i < 3; i += 1) win(s, null, 85 + i * 27, 66, 21, 20, { lit: !broken && i < 2, sill: false, frame: R.steel });
  s.shape(48, 30, 74, 96, () => true, (x, y) => 0.8 - (x - 48) / 38 - (y < 44 ? 0.1 : 0), R.red); s.shape(48, 44, 74, 56, () => true, (x) => 0.92 - (x - 48) / 40, R.cream, { out: null }); s.drum(61, 27, 15, 8, R.iron, { ry: 4 }); boltMark(s, 61, 73, 1.6);
  for (const x of [54, 122]) { s.ball(x, 152, 9, 9, R.white); for (const [a, b] of [[-6, -6], [6, 6], [-6, 6], [6, -6]]) s.ball(x + a, 152 + b, 2.6, 2.6, R.red, { out: null, shine: false }); s.ball(x, 152, 4, 4, R.cream, { shine: false, bias: -0.3 }); }
}

/** Corrimão e borda da frente do convés: separados para a tripulação ficar atrás deles. */
export const shipRail = () => sculpt("ship-rail", SHIP_WIDTH, SHIP_HEIGHT, (s) => {
  for (let x = 184; x < 304; x += 14) s.limb(x, deckAt(x) - 15, 1.2, x, deckAt(x) - 2, 1.2, R.steel); for (let x = 184; x < 298; x += 7) s.limb(x, deckAt(x) - 15, 1.4, x + 7, deckAt(x + 7) - 15, 1.4, R.white);
  for (let x = 172; x < 304; x += 3) s.limb(x, deckAt(x) - 1, 3.4, x + 3, deckAt(x + 3) - 1, 3.4, R.wood);
});
/** Navio inteiro, sem a água. */
export const shipPiece = () => sculpt("ship-whole", SHIP_WIDTH, SHIP_HEIGHT, (s) => {
  // Mastro com a bandeira do raio, guincho e bobina de energia, atrás do convés.
  s.limb(206, 14, 2.4, 206, 172, 3.6, R.wood); s.limb(182, 44, 1.6, 230, 44, 1.6, R.wood); s.limb(208, 140, 2, 262, 74, 1.6, R.steel); s.path([[262, 74], [262, 118]], INK); s.ball(262, 121, 4, 5, R.gold);
  for (const [a, b] of [[20, 160], [300, 138]]) s.path([[206, 18], [a, b]], R.sand[1]);
  s.shape(208, 14, 258, 44, (x, y) => { const w = Math.sin(x * 0.14) * 2.4; return y > 16 + w && y < 41 + w && x < 256 - Math.abs(y - 29 - w) * 0.5; }, (x) => 0.7 + Math.sin(x * 0.28) * 0.2, R.gold); boltMark(s, 230, 29, 1.7, R.purple); s.ball(206, 12, 4, 4, R.gold);
  hull(s, false); house(s, false);
  coil(s, null, 236, 116, 50, { orb: R.cyan, r: 9, rings: [13], width: 6 });
  // Barris, caixotes e corrimão.
  s.drum(190, 146, 9, 25, R.wood, { ry: 3 }); s.block(257, 136, 24, 24, R.wood, { top: 8, r: 2 }); boltMark(s, 269, 152, 0.8);
  s.put(shipRail(), 0, 0);
});

const wreckPiece = () => sculpt("ship-wreck", SHIP_WIDTH, SHIP_HEIGHT + 60, (s) => {
  const ship = new Sculpt(SHIP_WIDTH, SHIP_HEIGHT);
  hull(ship, true); house(ship, true);
  // Mastro quebrado, bandeira rasgada e o rombo no casco.
  ship.limb(206, 126, 3, 206, 172, 3.6, R.wood); ship.poly([[202, 128], [204, 118], [207, 124], [210, 116], [211, 128]], R.wood, 0.8); ship.limb(209, 128, 2.6, 268, 158, 2.4, R.wood);
  ship.shape(236, 140, 276, 176, (x, y) => y > 142 + (x - 236) * 0.42 && y < 160 + (x - 236) * 0.3 + noise(x / 3, 1, 2) * 12, (x) => 0.6 + Math.sin(x * 0.4) * 0.2, R.gold);
  const hole = (x, y) => ((x - 226) / 38) ** 2 + ((y - 200) / 25) ** 2 < 0.72 + noise(x / 5, y / 5, 9) * 0.6; ship.shape(180, 168, 274, 234, hole, (x, y) => 0.1 + (y - 170) / 380, R.iron);
  for (const [a, b, c, d] of [[196, 180, 212, 206], [214, 172, 220, 200], [238, 174, 230, 206], [254, 184, 240, 212], [204, 224, 220, 210]]) ship.limb(a, b, 3, c, d, 2, R.wood);
  ship.path([[166, 180], [150, 188], [156, 200], [138, 212]], INK).path([[262, 206], [274, 198], [270, 186]], INK).path([[92, 104], [100, 116], [94, 126], [104, 138]], INK); for (const [x, y] of [[70, 74], [120, 72]]) ship.path([[x, y], [x + 6, y + 6], [x + 3, y + 11]], INK);
  for (let i = 0; i < 5; i += 1) { const x = 40 + hash(i, 3) * 120, y = 186 + hash(3, i) * 24; ship.shape(x - 11, y - 6, x + 11, y + 6, (a, b) => ((a - x) / 10) ** 2 + ((b - y) / 5) ** 2 < 0.5 + noise(a / 3, b / 3, i) * 0.6, () => 0.42, R.copper, { out: null }); }
  // Adernado: a popa afunda e a proa sobe.
  for (let y = 0; y < SHIP_HEIGHT; y += 1) for (let x = 0; x < SHIP_WIDTH; x += 1) if (ship.alpha(x, y)) { const lean = Math.round((165 - x) * 0.2), i = (y * SHIP_WIDTH + x) * 4, d = ship.data; s.px(x + Math.round((y - 170) * 0.1), y + lean + 34, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`); }
});

/** Espuma e água clara em volta do casco; `line` é a linha d'água. */
function wash(s, x0, x1, line) {
  const mid = (x0 + x1) / 2, half = (x1 - x0) / 2 + 16;
  for (let x = Math.floor(mid - half) - 20; x < mid + half + 40; x += 1) { const y = Math.round(line + 2 + Math.sin(x * 0.18) * 1.4); for (let k = 0; k < 70; k += 1) s.erase(x, y + k); }
  for (let y = line - 6; y < line + 22; y += 1) for (let x = Math.floor(mid - half); x < mid + half; x += 1) {
    const d = ((x - mid) / half) ** 2 + ((y - line - 4) / (16 + noise(x / 9, 2, 5) * 7)) ** 2, over = y > line + 1 + Math.sin(x * 0.18) * 1.4;
    if (d > 1 || (!over && s.alpha(x, y))) continue;
    const foam = y < line + 4 + Math.sin(x * 0.18) * 1.4 || noise(x / 7, y / 2, 8) > 0.74; s.px(x, y, foam ? R.water[5] : R.water[d > 0.75 ? 3 : 4]);
  }
}

const cache = new Map();
/** Imagem do navio no tamanho que o mapa espera (720×480), com a água em volta. */
export function shipHref(broken = false) {
  if (!cache.has(broken)) {
    const { canvas, context } = makeCanvas(720, 480), s = new Sculpt(720, 480), left = 176, top = 112;
    if (broken) {
      s.put(wreckPiece(), left, top - 26); wash(s, left + 14, left + 300, top + 226);
      // Caixotes e tábuas boiando.
      for (const [x, y, ramp] of [[130, 366, R.wood], [520, 330, R.blue], [470, 388, R.wood]]) { s.block(x, y, 34, 30, ramp, { top: 10, r: 2 }); s.line(x + 3, y + 20, x + 30, y + 20, ramp[1]); wash(s, x, x + 34, y + 24); }
      for (const [x, y, w] of [[230, 384, 40], [548, 382, 34], [390, 398, 28]]) { s.slab(x, y, w, 7, R.wood, { r: 2, light: 0.62 }); s.rect(x - 3, y + 7, w + 6, 2, R.water[5]); }
    } else { s.put(shipPiece(), left, top); wash(s, left + 24, left + 292, top + SHIP_WATERLINE); }
    s.draw(context, 0, 0);
    cache.set(`canvas:${broken}`, canvas); cache.set(broken, canvas.toDataURL());
  }
  return cache.get(broken);
}

/** Recorte do navio com menos água em volta, para a tela do porto (380×304). */
export function shipPortHref(broken = false) {
  const key = `port:${broken}`;
  if (!cache.has(key)) {
    shipHref(broken);
    const { canvas, context } = makeCanvas(PORT_VIEW.width, PORT_VIEW.height);
    context.drawImage(cache.get(`canvas:${broken}`), -PORT_VIEW.x, -PORT_VIEW.y);
    cache.set(key, canvas.toDataURL());
  }
  return cache.get(key);
}
const PORT_VIEW = { x: 150, y: 90, width: 380, height: 304 };
