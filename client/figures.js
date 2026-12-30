// NPCs do jogo inteiro, feitos com o mesmo corpo, traço e luz do Íon (client/figure-data.js).
// Cada pessoa tem a sua pele, cabelo, roupa, chapéu e acessórios; a pose vem dos quadros do personagem principal.
import { FIGURE_FRAMES } from "./figure-data.js";
import { INK, R, Sculpt, castShadow, clamp, noise, tones } from "./sculpt.js";

export const SKINS = {
  light: ["#5a2424", "#a2543a", "#d98a5a", "#f8b67c", "#ffd29c", "#ffecc6"],
  tan: ["#4a1c20", "#83402c", "#b26a40", "#d8935a", "#eeb478", "#ffd8a4"],
  dark: ["#2c1220", "#4e2628", "#6e3c30", "#91563c", "#b0744e", "#d49c6c"],
};
// Margem em volta do quadro, para chapéus, casacos e objetos na mão.
export const PAD_X = 14, PAD_TOP = 14, FIGURE_HEIGHT = 46;
const VIEWS = { front: [0, 1, 0, 3], side: [4, 5, 4, 7], back: [8, 9, 8, 11], cheer: [12, 14, 12, 14], left: [15], sad: [0] };

const tone = (ramp, light) => ramp[Math.max(0, Math.min(5, Math.floor(light)))];
// Luz (0 a 9) do desenho original → posição na rampa de 6 tons, por parte do corpo.
const LIGHT = {
  H: (l) => l * 1.25 - 0.4, S: (l) => (l - 3) * 0.86, T: (l) => l * 1.05 - 0.6, P: (l) => l * 1.15 - 0.2,
  B: (l) => l * 1.3 - 0.2, M: (l) => l * 0.55 + 0.4,
};

// Guias de cada quadro: `head` = centro da cabeça, `eyes` = linha dos olhos, `lens` = colunas de cada olho,
// `body` = centro do tronco, `waist` = primeira linha da calça. É nelas que roupas e acessórios se encaixam.
const GUIDES = {
  0: { head: 12.5, eyes: 12, lens: [[8, 10], [13, 15]], body: 12.5, waist: 27 },
  1: { head: 12, eyes: 12, lens: [[8, 10], [14, 16]], body: 12.5, waist: 27 },
  3: { head: 12, eyes: 12, lens: [[8, 10], [14, 16]], body: 12.5, waist: 27 },
  4: { head: 14, eyes: 12, lens: [[17, 19]], body: 13, waist: 28 },
  5: { head: 15, eyes: 12, lens: [[18, 20]], body: 13, waist: 28 },
  7: { head: 14, eyes: 12, lens: [[17, 19]], body: 12, waist: 28 },
  8: { head: 13, eyes: 12, lens: [], body: 13, waist: 28 },
  9: { head: 13.5, eyes: 12, lens: [], body: 13.5, waist: 28 },
  11: { head: 13.5, eyes: 12, lens: [], body: 13.5, waist: 28 },
  12: { head: 14.5, eyes: 12, lens: [[10, 12], [15, 17]], body: 14, waist: 27 },
  14: { head: 15, eyes: 12, lens: [[10, 12], [16, 18]], body: 14, waist: 27 },
  15: { head: 15, eyes: 13, lens: [[10, 12], [16, 18]], body: 14, waist: 28 },
};

/** Que pixels são braço (ficam sempre na frente da roupa) e quais deles são a mão. */
function armsOf(frame, index) {
  const { part, w, h } = frame, raised = index >= 12, arm = new Uint8Array(w * h);
  const limb = (x, y, p) => {
    if (raised) return (x <= 8 && y <= 15 && (/[SM]/.test(p) || (p === "H" && x <= 8 && y < 15))) || (x >= (y < 14 ? 21 : 19) && y >= (index === 15 ? 17 : 0) && y <= 25 && /[SM]/.test(p)) || (x >= 22 && y >= (index === 15 ? 17 : 0) && y <= 25 && /[Tiw]/.test(p));
    return y >= 21 && y <= 33 && (/[SM]/.test(p) || (y >= 24 && /[TP]/.test(p) && (x <= 6 || x >= 19)));
  };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (limb(x, y, part[y][x])) arm[y * w + x] = 1;
  const near = (x, y) => { for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h && arm[(y + j) * w + x + i] === 1) return true; return false; };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (part[y][x] === "k" && near(x, y)) arm[y * w + x] = 2; // contorno do braço
  const hand = (x, y) => (!raised ? y >= 28 : x <= 9 ? y < 7 : index === 15 ? y < 22 : y < 7);
  return { is: (x, y) => arm[y * w + x] > 0, solid: (x, y) => arm[y * w + x] === 1, hand };
}
const ARMS = new Map();

/** Peça de roupa ou mecha: pinta a forma e contorna só as bordas em que `edge` for verdadeiro. */
function piece(s, x0, y0, x1, y1, inside, light, ramp, edge = () => true, options = {}) {
  s.shape(x0, y0, x1, y1, inside, light, ramp, { grain: 0.03, ...options, out: null });
  const hit = (x, y) => x >= Math.floor(x0) && x < Math.ceil(x1) && y >= Math.floor(y0) && y < Math.ceil(y1) && inside(x + 0.5, y + 0.5);
  for (let y = Math.floor(y0) - 1; y <= Math.ceil(y1); y += 1) for (let x = Math.floor(x0) - 1; x <= Math.ceil(x1); x += 1) {
    if (!hit(x, y) && edge(x, y) && (hit(x - 1, y) || hit(x + 1, y) || hit(x, y - 1) || hit(x, y + 1))) s.px(x, y, INK);
  }
}

// ------------------------------------------------------------------ cabelos e chapéus

const strands = (cx, cy, rx, ry, seed) => (x, y) => 0.6 - (x - cx + rx) / (rx * 6) - (y - cy + ry) / (ry * 9) + (noise((x - cx) * 0.75, (y - cy) * 0.14, seed) - 0.5) * 0.6;
/** Mecha que desce de `y0` a `y1`, afinando na ponta. */
function lock(s, x, y0, y1, r0, r1, ramp, seed, lean = 0, bias = 0) {
  const light = strands(x, (y0 + y1) / 2, r0 + 1, (y1 - y0) / 2, seed), reach = r0 + Math.abs(lean) + 1;
  piece(s, x - reach, y0, x + reach, y1, (a, b) => { const t = (b - y0) / (y1 - y0); return Math.abs(a - x - lean * t) <= (r0 + (r1 - r0) * t) * (t > 0.86 ? 1 - (t - 0.86) * 3.4 : 1); }, (a, b) => light(a, b) + bias, ramp, (a, b) => b > y0);
}

// O que cada penteado põe atrás (`under`) e na frente (`over`) da cabeça do Íon. `y` é a linha dos olhos; `hat` diz se há chapéu.
const HAIRS = {
  own: {}, short: {}, none: {}, sides: {},
  spiky: { under(s, cx, y, ramp, view, hat) {
    if (hat) return;
    for (const [dx, h] of [[-6, 0], [6, 1], [-2.5, 2], [2, 3]]) s.poly([[cx + dx - 3.4, y - 6], [cx + dx - 0.5, y - 11 - h], [cx + dx + 0.8, y - 11 - h], [cx + dx + 3.4, y - 6]], ramp, 0.5 - dx * 0.012);
  } },
  long: {
    under(s, cx, y, ramp, view) {
      if (view === "back") lock(s, cx, y - 1, y + 13, 7.6, 5.6, ramp, 8);
      else if (view === "side") lock(s, cx - 5.5, y - 4, y + 13, 4.6, 3, ramp, 8, -1.5);
      else { lock(s, cx - 7, y - 3, y + 11, 2.6, 1.8, ramp, 8); lock(s, cx + 7, y - 3, y + 11, 2.6, 1.8, ramp, 9, 0, -0.14); }
    },
  },
  bob: {
    under(s, cx, y, ramp, view) {
      if (view === "back") lock(s, cx, y - 1, y + 6, 8.4, 7.4, ramp, 4);
      else if (view === "side") lock(s, cx - 4.5, y - 4, y + 5, 5, 4.4, ramp, 4);
      else { lock(s, cx - 6.8, y - 4, y + 5, 2.8, 2.8, ramp, 4); lock(s, cx + 6.8, y - 4, y + 5, 2.8, 2.8, ramp, 5, 0, -0.14); }
    },
  },
  bun: {
    under(s, cx, y, ramp, view, hat) {
      if (view === "side") s.ball(cx - 8.5, y - (hat ? 1 : 5), 3.6, 3.6, ramp, { shine: false, bias: -0.2 });
      else if (view !== "back" && !hat) s.ball(cx, y - 12, 4.4, 4, ramp, { shine: false, bias: -0.2 });
    },
    over(s, cx, y, ramp, view, hat) { if (view === "back") s.ball(cx, y - (hat ? 0 : 7), 4.4, 3.8, ramp, { shine: false, bias: -0.2 }); },
  },
  curly: {
    under(s, cx, y, ramp, view, hat) {
      if (view !== "back") s.foliage(cx - (view === "side" ? 2 : 0), y - (hat ? 1 : 4), 10.5, hat ? 7 : 9, ramp, { seed: 4, clump: 3.4 });
    },
    over(s, cx, y, ramp, view, hat) { if (view === "back") s.foliage(cx, y - (hat ? 1 : 3), 10.5, hat ? 6 : 9, ramp, { seed: 4, clump: 3.4 }); },
  },
};

/** Copa arredondada que termina reta na linha `y`. */
function dome(s, cx, y, rx, ry, c, power = 2.4) {
  s.shape(cx - rx, y - ry, cx + rx, y, (a, b) => Math.abs((a - cx) / rx) ** power + Math.abs((b - y) / ry) ** power <= 1,
    (a, b) => 0.9 - Math.hypot((a - cx + rx * 0.4) / rx, (b - y + ry * 0.75) / ry) * 0.42, c, { grain: 0.04 });
}
/** Faixa que acompanha a copa. */
function ribbon(s, cx, y, half, h, c) { for (let i = -Math.floor(half); i < half; i += 1) for (let j = 0; j < h; j += 1) s.px(cx + i, y + j, c[i < -half * 0.3 ? 4 : i < half * 0.45 ? 3 : 2]); }
/** Aba redonda, vista um pouco de cima. */
function brim(s, cx, y, rx, ry, c, weave = false) {
  s.shape(cx - rx, y - ry, cx + rx, y + ry, (a, b) => ((a - cx) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1,
    (a, b) => (b < y ? 0.8 : 0.56) - (a - cx) / (rx * 5) - (weave && Math.floor(a) % 3 === 0 ? 0.14 : 0), c, { grain: 0 });
}
/** Pala na frente do rosto; de lado, aponta para onde a pessoa olha. */
function visor(s, cx, y, c, view, reach = 7) {
  if (view === "back") return;
  if (view === "side") s.shape(cx + 2, y, cx + 14, y + 2, (a, b) => a < cx + 13 - (b - y), (a) => (a < cx + 7 ? 0.62 : 0.4), c, { grain: 0 });
  else s.shape(cx - reach, y, cx + reach, y + 2, (a, b) => Math.abs(a - cx) < reach - (b - y) * 1.1, (a) => (a < cx - 1 ? 0.62 : 0.36), c, { grain: 0 });
}
const front = (cx, view) => cx + (view === "side" ? 5 : 0);

// `y` é a linha em que o chapéu assenta na testa: nada abaixo dela, fora abas e palas.
const HATS = {
  police(s, cx, y, c, view) {
    s.ball(cx, y - 5, 10.5, 4.6, c, { power: 2.5, shine: false });
    s.slab(cx - 9, y - 3, 18, 3, c, { light: 0.24, r: 1, edge: 0 });
    visor(s, cx, y, R.iron, view);
    if (view !== "back") s.ball(front(cx, view), y - 5, 1.8, 2, R.gold, { shine: false });
  },
  porter(s, cx, y, c, view) {
    s.slab(cx - 8, y - 9, 16, 9, c, { light: 0.62, r: 2, fall: 0.3 });
    ribbon(s, cx, y - 3, 8, 2, R.gold);
    visor(s, cx, y, R.iron, view);
    if (view !== "back") s.ball(front(cx, view), y - 6, 1.6, 1.6, R.gold, { shine: false });
  },
  helmet(s, cx, y, c, view) {
    dome(s, cx, y - 1, 9.5, 9, c, 2.2);
    s.rect(cx - 1, y - 9, 2, 7, c[5]).rect(cx + 1, y - 9, 1, 7, c[2]);
    if (view === "side") s.shape(cx - 11, y - 1, cx + 13, y + 1, () => true, (a) => 0.78 - (a - cx + 11) / 60, c, { grain: 0 });
    else s.shape(cx - 11, y - 1, cx + 11, y + 1, () => true, (a) => 0.8 - (a - cx + 11) / 60, c, { grain: 0 });
    if (view !== "back") s.ball(front(cx, view) + (view === "side" ? 2 : 0), y - 4, 2.4, 2.2, R.cyan, { shine: false });
  },
  bowler(s, cx, y, c, view, band) { dome(s, cx, y - 1, 8.5, 9, c); ribbon(s, cx, y - 3, 8, 2, band); brim(s, cx, y, 12, 1.7, c); },
  fedora(s, cx, y, c, view, band) {
    s.poly([[cx - 8, y - 1], [cx - 7, y - 9], [cx - 3, y - 11], [cx, y - 9.5], [cx + 3, y - 11], [cx + 7, y - 9], [cx + 8, y - 1]], c, (a, b) => 0.75 - (a - cx + 8) / 30 - (b - y + 11) / 46);
    ribbon(s, cx, y - 3, 8, 2, band); brim(s, cx, y, 13, 1.8, c);
  },
  // Cartola de seda: copa alta e reta, fita e aba curta virada.
  top(s, cx, y, c, view, band) {
    s.shape(cx - 7, y - 13, cx + 7, y, (a, b) => Math.abs(a - cx) <= 5.8 + ((b - y + 7) / 7) ** 2 * 1.1, (a, b) => (a < cx - 4 ? 0.52 : a < cx - 1.5 ? 0.9 : a < cx + 3 ? 0.5 : 0.26) - (b - y + 13) / 90, c);
    s.shape(cx - 7, y - 14, cx + 7, y - 10, (a, b) => ((a - cx) / 6.6) ** 2 + ((b - y + 12) / 1.8) ** 2 <= 1, () => 0.7, c, { grain: 0 });
    ribbon(s, cx, y - 4, 7, 3, band); brim(s, cx, y, 11.5, 1.7, c);
  },
  bucket(s, cx, y, c, view) {
    s.poly([[cx - 8.5, y], [cx - 6.5, y - 9], [cx + 6.5, y - 9], [cx + 8.5, y]], c, (a, b) => 0.84 - (a - cx + 8) / 30 - (b - y + 9) / 40);
    ribbon(s, cx, y - 3, 8, 1, [c[1], c[1], c[1], c[1], c[1], c[1]]);
    s.poly([[cx - 8.5, y - 2], [cx + 8.5, y - 2], [cx + 11.5, y + 1.6], [cx - 11.5, y + 1.6]], c, (a) => 0.7 - (a - cx) / 50);
    if (view !== "back") s.line(cx + 5, y - 4, cx + 7, y - 7, R.red[3]).px(cx + 7, y - 8, R.red[5]);
  },
  // Chapéu de palha: copa redonda, fita e aba larga trançada.
  straw(s, cx, y, c, view, band) { dome(s, cx, y - 1, 8.5, 9, c); ribbon(s, cx, y - 3, 8, 2, band); brim(s, cx, y, 14, 2, c, true); for (const [dx, dy] of [[-4, -6], [1, -8], [4, -5]]) s.px(cx + dx, y + dy, c[2]); },
  // Lenço de bolinhas amarrado na nuca.
  scarf(s, cx, y, c, view) {
    if (view === "side") { s.limb(cx - 9, y, 1.6, cx - 12, y + 5, 1.2, c); s.ball(cx - 9, y - 1, 2, 1.8, c, { shine: false }); }
    dome(s, cx, y, 9.5, 9, c);
    for (const [dx, dy] of [[-6, -3], [-2, -6], [3, -4], [-1, -2], [6, -2]]) s.px(cx + dx, y + dy, c[5]);
    if (view === "back") { s.limb(cx - 1, y + 1, 1.4, cx - 3, y + 6, 1.4, c); s.limb(cx + 1, y + 1, 1.4, cx + 3, y + 6, 1.4, c); s.ball(cx, y, 2.4, 1.8, c, { shine: false }); }
  },
  captain(s, cx, y, c, view) {
    s.ball(cx, y - 6, 11, 4.6, R.white, { power: 2.4, shine: false });
    s.slab(cx - 9, y - 4, 18, 4, c, { light: 0.42, r: 1, edge: 0 });
    ribbon(s, cx, y - 1, 9, 1, R.gold);
    visor(s, cx, y, R.iron, view);
    if (view !== "back") s.ball(front(cx, view), y - 5, 2, 2, R.gold, { shine: false });
  },
  beret(s, cx, y, c) {
    s.shape(cx - 12, y - 7, cx + 10, y + 1, (a, b) => ((a - cx + 1) / 10.6) ** 2 + ((b - y + 3 + (a - cx) * 0.1) / 3.9) ** 2 <= 1, (a, b) => 0.84 - (a - cx + 12) / 36 - (b - y + 7) / 26, c);
    s.px(cx, y - 8, c[1]).px(cx, y - 7, c[1]);
  },
  paper(s, cx, y, c, view, band) {
    s.poly([[cx - 9, y], [cx - 8, y - 6], [cx, y - 9], [cx + 8, y - 6], [cx + 9, y]], R.white, (a) => 0.9 - (a - cx + 9) / 34);
    ribbon(s, cx, y - 2, 9, 2, band);
  },
  chef(s, cx, y) {
    s.ball(cx - 5, y - 7, 5, 4, R.white, { shine: false }); s.ball(cx + 5, y - 7, 5, 4, R.white, { shine: false }); s.ball(cx, y - 8.5, 6, 4.6, R.white, { shine: false });
    s.slab(cx - 8, y - 5, 16, 5, R.white, { light: 0.72, r: 1 });
  },
  band(s, cx, y, c) { ribbon(s, cx, y - 2, 9, 2, c); },
  cap(s, cx, y, c, view) {
    dome(s, cx, y, 9.5, 9, c, 2.2);
    s.rect(cx - 1, y - 9, 2, 1, c[1]);
    if (view === "back") s.rect(cx - 3, y - 2, 6, 2, c[0]); else visor(s, cx, y, c, view, 8);
  },
  riot(s, cx, y, c, view) {
    s.ball(cx, y - 1, 10.5, 10, c, { power: 2.4 });
    if (view === "back") return;
    const x0 = view === "side" ? cx : cx - 9, w = view === "side" ? 11 : 18;
    s.slab(x0, y, w, 7, R.cyan, { light: 0.62, r: 2 });
    s.line(x0 + 3, y + 5, x0 + 6, y + 2, R.cyan[5]).line(x0 + 5, y + 5, x0 + 8, y + 2, R.cyan[5]);
  },
};
// Chapéus de aba larga assentam mais alto, para o rosto aparecer.
const HAT_LIFT = { straw: 5, fedora: 5, bowler: 4.5, bucket: 5, top: 5, scarf: 5, riot: 2, beret: 5 };

// ------------------------------------------------------------------ montagem

const sheets = new Map();

/**
 * Pinta uma pessoa. `look`: { skin, hair, hairStyle ("own" = o cabelo do Íon), hat, hatColor, band, shirt, pants, boots, eyes,
 * sleeves (manga comprida), gloves, coat, skirt, apron, vest, tie, badge, beard, mustache, glasses, shades (lente escura), scarf, belly, kid }.
 * `view`: front, side, back, cheer (dois braços), left (um braço).
 * A roupa recolore o próprio tronco do quadro (com as dobras dele); só o que passa da cintura é desenhado por fora.
 */
export function figure(id, look, view = "front", step = 0) {
  const list = VIEWS[view] || VIEWS.front, frameIndex = list[step % list.length];
  const key = `${id}:${frameIndex}`;
  if (sheets.has(key)) return sheets.get(key);
  const frame = FIGURE_FRAMES[frameIndex], guide = GUIDES[frameIndex], { part } = frame;
  if (!ARMS.has(frameIndex)) ARMS.set(frameIndex, armsOf(frame, frameIndex));
  const arms = ARMS.get(frameIndex);
  const back = view === "back", side = view === "side", raised = view === "cheer" || view === "left", facing = !back && !side;
  const s = new Sculpt(frame.w + PAD_X * 2, frame.h + PAD_TOP + 2);
  const ox = PAD_X, oy = PAD_TOP;
  const skin = SKINS[look.skin] || SKINS.tan, hairRamp = look.hair, style = look.hairStyle || "own";
  const shirt = look.shirt, pants = look.pants, boots = look.boots || R.darkwood, sleeve = look.coat || look.sleeve || shirt;
  const { head: hx, eyes: ey, body: bx, waist } = guide;
  const hatY = look.hat ? ey - (HAT_LIFT[look.hat] ?? 4) : -99, covered = look.hat && look.hat !== "band";
  const neck = ey + 5, hem = 37, closed = look.coat && (look.coat === shirt || look.belt);
  const at = (x, y) => (part[y] && part[y][x]) || ".";
  const trimmed = ["short", "sides", "none"].includes(style);
  const inHead = (x, y) => y < neck && !arms.is(x, y) && (y < neck - 1 || Math.abs(x + 0.5 - hx) < 7);
  // Cabelo curto e careca: a cabeça sem as pontas espetadas do Íon.
  const skull = (x, y) => y >= ey + 1 || ((x + 0.5 - hx) / 8.2) ** 2 + ((y + 0.5 - ey + 2) / 8) ** 2 <= 1;
  const face = (x, y) => y >= ey - 2 && at(x, y) !== "H" && (side ? x > hx - 1 : Math.abs(x + 0.5 - hx) < 6.6);
  const tuft = (x, y) => (back ? y >= ey - 3 : y >= ey - 4 && (side ? x < hx - 1 : Math.abs(x + 0.5 - hx) > 5.4));

  /** Cor do tecido que cobre o tronco naquele ponto. */
  const cloth = (x, y) => {
    const dx = x + 0.5 - bx;
    if (look.apron && !back && y >= 21 && (side ? dx > -1.5 : Math.abs(dx) < 4)) return look.apron;
    if (look.coat) return closed || back || (side ? dx < 3 : Math.abs(dx) > 1.6) ? look.coat : shirt;
    if (look.vest && Math.abs(dx) < 5.6 && (back || (side ? dx < 3 : Math.abs(dx) > 1.6))) return look.vest;
    return look.stripe && y % 4 === 0 ? look.stripe : shirt;
  };
  /** O braço de metal do Íon vira pele ou manga: luz amaciada, sem os rebites. */
  const soft = (x, y) => { let sum = 0, n = 0; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) if (/[MTPiw]/.test(at(x + i, y + j)) && arms.solid(x + i, y + j)) { sum += Number(frame.light[y + j][x + i]); n += 1; } return n ? sum / n : 0; };
  const armRamp = (x, y) => (arms.hand(x, y) ? look.gloves || skin : look.sleeves ? sleeve : skin);
  const paint = (test) => {
    for (let y = 0; y < frame.h; y += 1) for (let x = 0; x < frame.w; x += 1) {
      const p = part[y][x], l = Number(frame.light[y][x]);
      if (p === "." || !test(x, y, p)) continue;
      let color = INK;
      if (arms.solid(x, y)) color = p === "S" || p === "H" ? tone(armRamp(x, y), LIGHT.S(p === "H" ? 4 : l) - (look.sleeves && !arms.hand(x, y) ? 0.6 : 0)) : tone(armRamp(x, y), soft(x, y) * 0.42 + (look.sleeves && !arms.hand(x, y) ? 0.3 : 0.9));
      else if (arms.is(x, y)) {
        const metal = [[-1, 0], [1, 0], [0, -1], [0, 1]].every(([i, j]) => arms.is(x + i, y + j)) && [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([i, j]) => at(x + i, y + j) === "M").length > 1;
        if (metal) color = armRamp(x, y)[1];
      } else if (inHead(x, y)) {
        if (p === "w") color = "#f4f6ff";
        else if (p === "i") color = Math.abs(y - ey) <= 2 ? tone(look.eyes || R.blue, l * 0.7) : tone(hairRamp, 1);
        else if (p === "S" || p === "M") color = tone(skin, LIGHT.S(Math.max(l, 4)));
        else if (style === "sides" && !tuft(x, y) && y < ey) color = p === "k" && y >= ey - 1 ? skin[1] : tone(skin, 4.6 - Math.hypot(x - hx + 3, y - ey + 8) * 0.22);
        else if (p === "H") color = y >= ey + 2 && !back && (side ? x > hx - 3 : Math.abs(x + 0.5 - hx) < 6) ? skin[2] : tone(hairRamp, LIGHT.H(l));
        else if (p === "c") color = tone(hairRamp, 3);
        else if (p === "T") color = tone(shirt, LIGHT.T(l));
      } else if (p === "T" || (p !== "k" && p !== "P" && p !== "B" && p !== "S" && p !== "H" && y < waist)) color = y > waist ? tone(pants, LIGHT.P(l)) : tone(cloth(x, y), LIGHT.T(l));
      else if (p === "P") color = tone(pants, LIGHT.P(l));
      else if (p === "B" || (p === "S" && y > 32)) color = tone(boots, LIGHT.B(p === "S" ? 2 : l));
      else if (p === "S" || p === "H") color = tone(skin, p === "H" ? 2 : LIGHT.S(l));
      s.px(ox + x, oy + y, color);
    }
  };

  const hx0 = ox + hx, eyes = oy + ey, cx = ox + bx, belt = oy + waist, shoulder = oy + 18;
  const hairs = HAIRS[style] || HAIRS.own;
  const lit = (x) => 0.74 - (x - cx + 10) / 34;
  // Corpo; debaixo da saia só aparecem os pés.
  paint((x, y) => !inHead(x, y) && !(look.skirt && !arms.is(x, y) && y > waist && y < hem));

  // ---- o que passa da cintura, preso nela e sempre atrás dos braços
  const flare = (top, bottom, w0, w1, ramp, light, keep = () => true) => piece(s, cx - w1 - 1, top, cx + w1 + 1, bottom,
    (x, y) => Math.abs(x - cx) <= w0 + (w1 - w0) * ((y - top) / (bottom - top)) ** 0.8 && keep(x, y), light, ramp, (x, y) => y >= top);
  if (look.belly) piece(s, cx - 8, belt - 7, cx + 8, belt + 2, (x, y) => ((x - cx - (side ? 1.5 : 0)) / 7) ** 2 + ((y - belt + 2.5) / 4.6) ** 2 <= 1,
    (x, y) => lit(x) + 0.02 - (y - belt + 6) / 60, look.apron && !back ? look.apron : look.vest || shirt, (x, y) => y > belt - 4);
  if (look.skirt) flare(belt - 1, oy + hem, 5.6, raised ? 10 : 8.6, look.skirt, (x, y) => lit(x) + (Math.sin((x - cx) * 1.05) > 0.45 ? 0.13 : -0.05) - (y - belt) / 90);
  if (look.coat) {
    const slit = side ? 3 : 0;
    flare(belt - 1, oy + hem - 1, 5.6, raised ? 8.6 : 7.8, look.coat, (x, y) => lit(x) - (y - belt) / 80, (x, y) => Math.abs(x - cx - slit) > (y - belt < 1 && closed ? -1 : 0.4 + Math.max(0, y - belt) * (closed ? 0.06 : 0.12)));
  }
  if (look.apron && !back) {
    const x0 = side ? -1.5 : -5.4, x1 = side ? 6.6 : 5.4;
    piece(s, cx + x0, belt - (look.belly ? 0 : 1), cx + x1 + 1, oy + hem - 2, (x, y) => x > cx + x0 && x < cx + x1, (x, y) => lit(x) + 0.12 - (y - belt) / 90, look.apron, (x, y) => y > belt);
    s.rect(cx + (side ? 1 : -3), belt + 2, side ? 4 : 6, 1, look.apron[1]);
  }

  // ---- detalhes sobre o tronco
  const torso = (x, y) => /[TP]/.test(at(x, y)) && !arms.is(x, y);
  const across = (y, ramp, light, half = 9) => { for (let x = 0; x < frame.w; x += 1) if (torso(x, y) && Math.abs(x + 0.5 - bx) < half) s.px(ox + x, oy + y, ramp[light - (x > bx + 1 ? 1 : 0)]); };
  if (look.apron) {
    if (side && !look.belly) across(waist - 1, look.apron, 3);
    if (back) { across(waist - 2, look.apron, 3); s.rect(cx - 2, belt - 2, 4, 2, look.apron[4]).rect(cx - 2, belt, 1, 4, look.apron[3]).rect(cx + 1, belt, 1, 4, look.apron[2]); }
    else if (facing) for (const dx of [-4, 3]) s.line(cx + dx, shoulder, cx + dx, shoulder + 2, look.apron[3]);
  }
  if (look.vest) {
    if (facing) for (let y = 19; y < waist - 1; y += 1) for (const dx of [-2, 1]) if (torso(Math.floor(bx + dx), y)) s.px(cx + dx, oy + y, look.vest[1]);
    if (look.hat === "helmet") for (let x = 0; x < frame.w; x += 1) if (torso(x, 23) && cloth(x, 23) === look.vest) s.px(ox + x, oy + 23, look.vest[5]);
  }
  if (look.coat && facing) {
    for (const [side_, shade] of [[-1, 5], [1, 1]]) s.line(cx + side_ * 4 - 0.5, shoulder, cx + side_ * 1.5 - 0.5, shoulder + 5, look.coat[shade]);
    if (closed) { s.line(cx, shoulder + 5, cx, belt - 1, look.coat[0]); for (const dy of [5, 8]) s.px(cx + 2, shoulder + dy, R.gold[4]).px(cx - 3, shoulder + dy, R.gold[4]); }
  }
  if (look.belt) {
    const y = look.belly ? belt + 1 : belt - 1, half = look.belly || look.coat ? 6 : 5;
    if (look.belly || look.coat) s.rect(cx - half, y, half * 2, 1, look.belt[3]).rect(cx - half, y + 1, half * 2, 1, look.belt[1]);
    else { across(waist - 1, look.belt, 3, 6); across(waist, look.belt, 1, 6); }
    if (!back) s.rect(cx + (side ? 3 : -1), y, 2, 2, R.gold[4]);
  }
  if (facing) {
    if (look.tie) {
      s.line(cx - 3, shoulder - 1, cx - 1, shoulder + 1, R.white[5]).line(cx - 2, shoulder - 1, cx - 1, shoulder, R.white[4]).line(cx + 2, shoulder - 1, cx + 1, shoulder + 1, R.white[3]);
      s.rect(cx - 1, shoulder, 2, 1, look.tie[4]).rect(cx - 1, shoulder + 1, 1, 6, look.tie[3]).rect(cx, shoulder + 1, 1, 6, look.tie[2]).px(cx - 1, shoulder + 7, look.tie[1]);
    }
    if (look.badge) s.rect(cx + 3, shoulder + 2, 2, 2, R.gold[4]).px(cx + 3, shoulder + 2, R.gold[5]).px(cx + 4, shoulder + 4, R.gold[2]);
  }
  paint((x, y) => arms.is(x, y));
  if (look.scarf) {
    const x = side ? hx0 - 1 : cx;
    s.slab(x - 6, oy + neck - 1, 11, 3, look.scarf, { r: 1, light: 0.62 });
    if (side) s.limb(x - 6, oy + neck + 1, 1.2, x - 9, oy + neck + 6, 1.2, look.scarf, { shine: false });
    else if (!back) piece(s, cx + 1, oy + neck + 2, cx + 4, oy + neck + 8, () => true, (a) => (a < cx + 2 ? 0.75 : 0.5), look.scarf, (a, b) => b > oy + neck + 1);
  }

  // ---- cabeça: cabelo de trás, rosto, barba, óculos, cabelo da frente e chapéu
  hairs.under?.(s, hx0, eyes, hairRamp, view, Boolean(covered));
  if (covered) for (let y = 0; y < oy + hatY - 1; y += 1) for (let x = 0; x < s.width; x += 1) s.erase(x, y);
  paint((x, y, p) => inHead(x, y) && !(covered && y < hatY - 1) && (style !== "curly" || face(x, y)) && !(trimmed && !skull(x, y)));
  if (trimmed) {
    // Contorno novo na borda aparada.
    for (let y = 0; y <= ey; y += 1) for (let x = -1; x <= frame.w; x += 1) {
      if (skull(x, y) || (covered && y < hatY - 1) || arms.is(x, y)) continue;
      if ((y <= ey && (skull(x - 1, y) || skull(x + 1, y))) || (y < ey && skull(x, y + 1))) s.px(ox + x, oy + y, INK);
    }
  }
  if (!back) {
    const mx = side ? hx0 + 4 : ox + (guide.lens[0][0] + guide.lens[1][1] + 1) / 2;
    if (look.beard) {
      const half = side ? 5 : 6;
      piece(s, mx - half - 1, eyes + 1, mx + half + 1, eyes + 10,
        (x, y) => { const dx = Math.abs(x - mx); return dx <= half - Math.max(0, y - eyes - 4) * 0.85 && (y > eyes + 3 || (side ? x < mx - 2 : dx > half - 1.6)); },
        (x, y) => 0.86 - (x - mx + half) / 40 - (y - eyes) / 50 + (noise((x - mx) * 0.8, (y - eyes) * 0.25, 2) - 0.5) * 0.4, look.beard, (x, y) => y > eyes + 4);
      if (!side) s.rect(mx - 1, eyes + 4, 2, 1, "#7a2838");
    } else if (look.mustache) {
      for (let i = side ? -1 : -3; i < 3; i += 1) s.px(mx + i, eyes + 2, look.mustache[i < 0 ? 3 : 2]);
      if (!side) s.px(mx - 4, eyes + 3, look.mustache[2]).px(mx + 3, eyes + 3, look.mustache[1]);
      s.px(mx - 3 + (side ? 2 : 0), eyes + 3, look.mustache[2]).px(mx + 2, eyes + 3, look.mustache[2]);
    } else if (facing) s.px(mx - 1, eyes + 3, skin[1]).px(mx, eyes + 3, skin[1]);
    if (look.glasses) {
      const c = look.glasses, top = eyes - 1;
      for (const [a, b] of guide.lens) {
        const x0 = ox + a - 1, w = b - a + 3;
        if (look.shades) s.rect(x0, top, w, 3, c[0]).rect(x0 + 1, top + 3, w - 2, 1, c[0]).rect(x0 + 1, top + 1, 2, 1, c[5]);
        else {
          s.rect(x0 + 1, top, w - 2, 1, c[3]).rect(x0 + 1, top + 3, w - 2, 1, c[2]).rect(x0, top + 1, 1, 2, c[3]).rect(x0 + w - 1, top + 1, 1, 2, c[2]);
          s.px(x0 + 1, top + 1, "#ffffff");
        }
      }
      if (side) s.line(ox + guide.lens[0][0] - 5, top + 1, ox + guide.lens[0][0] - 2, top + 1, c[2]);
      else s.line(ox + guide.lens[0][1] + 2, top + 1, ox + guide.lens[1][0] - 2, top + 1, look.shades ? c[0] : c[2]);
    }
  }
  hairs.over?.(s, hx0, eyes, hairRamp, view, Boolean(covered));
  if (look.hat) HATS[look.hat](s, Math.round(hx0), Math.round(oy + hatY), look.hatColor || shirt, view, look.band || R.red);
  if (raised) paint((x, y) => arms.is(x, y)); // as mãos erguidas passam na frente do cabelo e do chapéu
  const result = look.kid ? shrink(s, look.kid) : s;
  sheets.set(key, Object.assign(result, { anchorX: ox + (raised ? 14 : 12), feet: result.height - 1, headY: eyes }));
  return sheets.get(key);
}

/** Criança: a mesma cabeça, com tronco e pernas mais curtos (tira linhas do corpo). */
function shrink(s, amount) {
  const cut = new Set([21, 24, 27, 30, 32, 34, 36, 38, 25, 29].slice(0, amount).map((y) => y + PAD_TOP));
  const out = new Sculpt(s.width, s.height - cut.size);
  let to = 0;
  for (let y = 0; y < s.height; y += 1) {
    if (cut.has(y)) continue;
    out.data.set(s.data.subarray(y * s.width * 4, (y + 1) * s.width * 4), to * s.width * 4);
    to += 1;
  }
  return out;
}

/**
 * Desenha a pessoa com os pés em (x, y). Devolve o centro e o topo da cabeça, para quem quiser pôr algo na mão ou um balão.
 */
export function drawFigure(context, id, look, x, y, { view = "front", step = 0, flip = false, lift = 0, squash = 0, cut = 0, shadow = 12 } = {}) {
  const image = figure(id, look, view, step);
  const left = Math.round(x) - (flip ? image.width - image.anchorX : image.anchorX), top = Math.round(y - lift) - image.feet + squash;
  if (shadow) castShadow(context, x, y, shadow * clamp(1 - lift / 60, 0.5, 1), 3.4);
  if (cut || squash) {
    // A respiração encosta o corpo nas pernas (a sola não sai do lugar).
    const canvas = image.canvas(), split = image.feet - 18;
    if (!canvas) image.draw(context, left, top, { flip });
    else {
      context.save();
      if (flip) { context.translate(left * 2 + image.width, 0); context.scale(-1, 1); }
      if (!cut) context.drawImage(canvas, 0, split, image.width, image.height - split, left, top - squash + split, image.width, image.height - split);
      context.drawImage(canvas, 0, 0, image.width, cut ? image.height - cut : split, left, top, image.width, cut ? image.height - cut : split);
      context.restore();
    }
  } else image.draw(context, left, top, { flip });
  return { cx: Math.round(x), top: top + PAD_TOP, headY: top + image.headY };
}
export { tones };
