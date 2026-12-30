// Elenco do jogo: a aparência de cada NPC, montada sobre o corpo do Íon (client/figures.js).
import { drawFigure, figure } from "./figures.js";
import { INK, R, Sculpt, castShadow, sculpt, tones } from "./sculpt.js";

const NAVY = tones("#2b3f86"), DENIM = ["#0c1f4f", "#173a80", "#1f4c98", "#2f63ae", "#4a7fc8", "#8ab8ec"], PLUM = tones("#4a3a78");
const SILVER = ["#4e4a78", "#7a7ca6", "#a6aecb", "#ced6e8", "#eaf0fa", "#ffffff"], AUBURN = ["#3a0f16", "#661e1a", "#94361e", "#c25526", "#e8803a", "#ffc074"];
const BLACK_HAIR = ["#120a20", "#1e1530", "#2c2346", "#40386a", "#5e5a94", "#9a9ad0"], BROWN_HAIR = ["#24101a", "#421a1c", "#64291e", "#8a3e22", "#b05a2c", "#dc9050"];
const BLOND = ["#7a3c18", "#ac6420", "#d8922c", "#f6c04a", "#ffe07c", "#fff6c0"], VIOLET = tones("#7a5ad0"), MAGENTA = tones("#b0408e"), FOREST = tones("#2f7a58");

const TUXEDO = ["#1c0c3a", "#301458", "#48207a", "#66329e", "#9058c8", "#cca0f0"];

export const LOOKS = {
  // Ampéria
  guard: { skin: "tan", hair: BLACK_HAIR, hairStyle: "short", hat: "police", hatColor: R.blue, mustache: BLACK_HAIR, shirt: R.blue, sleeves: true, pants: NAVY, belt: R.darkwood, badge: true, boots: R.iron },
  kid: { skin: "dark", hair: BROWN_HAIR, hairStyle: "curly", shirt: R.gold, skirt: R.copper, pants: SILVER, boots: R.red, kid: 8 },
  elder: { skin: "light", hair: SILVER, hairStyle: "sides", mustache: SILVER, shirt: R.leaf, sleeves: true, belly: true, pants: R.wood, boots: R.darkwood },
  icecream: { skin: "tan", hair: AUBURN, hairStyle: "bob", hat: "paper", band: R.pink, shirt: R.pink, apron: R.cream, pants: DENIM, boots: R.iron },
  jogger: { skin: "dark", hair: BLACK_HAIR, hairStyle: "spiky", hat: "band", hatColor: R.cyan, shirt: R.cyan, pants: MAGENTA, boots: R.gold },
  painter: { skin: "light", hair: AUBURN, hairStyle: "bob", hat: "beret", hatColor: R.red, shirt: R.red, stripe: R.cream, pants: NAVY, boots: R.darkwood, sleeves: true },
  student: { skin: "tan", hair: BLACK_HAIR, hairStyle: "own", shirt: VIOLET, sleeves: true, pants: DENIM, boots: R.white },
  tourist: { skin: "light", hair: BLOND, hairStyle: "long", shirt: R.teal, skirt: R.cream, pants: SILVER, boots: R.copper },
  technician: { skin: "tan", hair: BROWN_HAIR, hairStyle: "short", hat: "helmet", hatColor: R.gold, shirt: R.copper, vest: R.gold, belt: R.darkwood, pants: DENIM, boots: R.darkwood },
  informant: { skin: "tan", hair: BLACK_HAIR, hairStyle: "short", hat: "fedora", hatColor: PLUM, band: R.red, glasses: R.iron, shades: true, scarf: R.red, shirt: R.wood, sleeves: true, coat: R.wood, belt: R.darkwood, pants: R.iron, boots: R.iron },
  doorman: { skin: "dark", hair: SILVER, hairStyle: "short", hat: "porter", hatColor: R.red, mustache: SILVER, shirt: R.red, sleeves: true, coat: R.red, gloves: R.white, pants: R.iron, boots: R.iron },
  commander: { skin: "dark", hair: AUBURN, hairStyle: "long", hat: "helmet", hatColor: R.red, shirt: R.red, sleeves: true, vest: R.gold, belt: R.darkwood, badge: true, gloves: R.iron, pants: NAVY, boots: R.iron },
  fireman: { skin: "tan", hair: BLACK_HAIR, hairStyle: "short", hat: "helmet", hatColor: R.gold, shirt: R.iron, sleeves: true, vest: R.gold, belt: R.red, mustache: BLACK_HAIR, pants: R.iron, boots: R.copper },
  nina: { skin: "tan", hair: MAGENTA, hairStyle: "bun", glasses: R.gold, shirt: R.cream, sleeves: true, vest: R.teal, belt: R.darkwood, gloves: R.copper, pants: DENIM, boots: R.copper },
  mayor: { skin: "tan", hair: SILVER, hairStyle: "bun", shirt: R.teal, sleeves: true, skirt: R.teal, tie: R.gold, badge: true, pants: R.iron, boots: R.iron },
  clerk: { skin: "light", hair: BROWN_HAIR, hairStyle: "own", shirt: R.blue, sleeves: true, tie: R.red, pants: NAVY, boots: R.iron },
  archivist: { skin: "dark", hair: BLACK_HAIR, hairStyle: "bun", glasses: R.gold, shirt: R.leaf, skirt: R.gold, sleeves: true, pants: R.iron, boots: R.darkwood },
  cook: { skin: "light", hair: AUBURN, hairStyle: "short", hat: "chef", shirt: R.teal, apron: R.white, pants: R.slate, boots: R.iron, mustache: AUBURN },
  analyst: { skin: "tan", hair: BLACK_HAIR, hairStyle: "bob", glasses: R.cyan, shirt: R.purple, sleeves: true, pants: NAVY, boots: R.white },
  thug: { skin: "light", hair: BLACK_HAIR, hairStyle: "short", hat: "bowler", hatColor: PLUM, band: R.red, glasses: R.iron, shades: true, shirt: PLUM, sleeves: true, tie: R.red, pants: R.iron, boots: R.iron },
  bomber: { skin: "tan", hair: BROWN_HAIR, hairStyle: "short", hat: "bowler", hatColor: R.copper, band: R.gold, glasses: R.iron, shades: true, shirt: R.copper, sleeves: true, tie: R.gold, pants: R.darkwood, boots: R.iron },
  riot: { skin: "dark", hair: BLACK_HAIR, hairStyle: "none", hat: "riot", hatColor: R.teal, shirt: R.teal, sleeves: true, gloves: R.iron, vest: R.slate, pants: R.slate, boots: R.iron },
  lady: { skin: "light", hair: SILVER, hairStyle: "bun", glasses: R.gold, shirt: R.purple, sleeves: true, skirt: R.purple, apron: R.cream, pants: SILVER, boots: R.darkwood },
  scientist: { skin: "light", hair: tones("#b9a8f0"), hairStyle: "bob", glasses: R.cyan, shirt: R.cyan, sleeves: true, sleeve: R.white, coat: R.white, pants: NAVY, boots: R.iron },
  // Ozzo Krant, o magnata: smoking de veludo roxo com colete dourado, cartola, monóculo de ouro e luvas brancas.
  tycoon: { skin: "light", hair: SILVER, hairStyle: "short", hat: "top", hatColor: TUXEDO, band: R.gold, glasses: R.gold, mustache: BLACK_HAIR, shirt: R.white, sleeves: true, coat: TUXEDO, vest: R.gold, tie: R.red, gloves: R.white, belly: true, pants: ["#120a20", "#1e1530", "#2c2346", "#40386a", "#5e5a94", "#9a9ad0"], boots: R.iron },
  // O mesmo Krant depois de perder a cartola na queda.
  ruined: { skin: "light", hair: SILVER, hairStyle: "spiky", glasses: R.gold, mustache: BLACK_HAIR, shirt: R.white, sleeves: true, coat: TUXEDO, vest: R.gold, tie: R.red, gloves: R.white, belly: true, pants: ["#120a20", "#1e1530", "#2c2346", "#40386a", "#5e5a94", "#9a9ad0"], boots: R.iron },
  // Feira da Praça
  vendor: { skin: "tan", hair: BLACK_HAIR, hairStyle: "short", hat: "straw", hatColor: R.sand, band: R.red, mustache: BLACK_HAIR, shirt: R.copper, stripe: R.cream, belly: true, apron: R.leaf, pants: DENIM, boots: R.darkwood },
  popcorn: { skin: "dark", hair: BLACK_HAIR, hairStyle: "curly", hat: "paper", band: R.red, shirt: R.red, stripe: R.white, apron: R.white, pants: NAVY, boots: R.red },
  toymaker: { skin: "light", hair: SILVER, hairStyle: "sides", glasses: R.gold, mustache: SILVER, shirt: VIOLET, sleeves: true, vest: R.gold, pants: R.wood, boots: R.darkwood },
  lanternmaker: { skin: "light", hair: BLACK_HAIR, hairStyle: "bun", hat: "scarf", hatColor: R.pink, shirt: R.teal, sleeves: true, skirt: R.teal, apron: R.gold, pants: SILVER, boots: R.iron },
  // Casas do sul
  courier: { skin: "dark", hair: BROWN_HAIR, hairStyle: "curly", hat: "police", hatColor: R.blue, shirt: R.gold, sleeve: R.gold, stripe: R.blue, sleeves: true, belt: R.darkwood, pants: NAVY, boots: R.copper },
  // Porto e ilha
  fisher: { skin: "light", hair: SILVER, hairStyle: "short", hat: "bucket", hatColor: R.gold, beard: SILVER, shirt: FOREST, sleeves: true, belly: true, belt: R.darkwood, pants: DENIM, boots: R.gold },
  captain: { skin: "light", hair: SILVER, hairStyle: "short", hat: "captain", hatColor: R.blue, beard: SILVER, shirt: R.blue, sleeves: true, coat: R.blue, belt: R.darkwood, pants: NAVY, boots: R.darkwood },
  // Feirantes das barracas da cidade
  grocer: { skin: "dark", hair: BLACK_HAIR, hairStyle: "bun", hat: "scarf", hatColor: R.gold, shirt: R.red, sleeves: true, skirt: R.red, apron: R.cream, pants: SILVER, boots: R.darkwood },
  greengrocer: { skin: "light", hair: AUBURN, hairStyle: "short", beard: AUBURN, shirt: R.teal, belly: true, apron: R.gold, pants: DENIM, boots: R.darkwood },
  candymaker: { skin: "tan", hair: VIOLET, hairStyle: "bob", shirt: R.pink, stripe: R.cream, apron: R.white, pants: PLUM, boots: R.pink },
  juicer: { skin: "tan", hair: BLOND, hairStyle: "spiky", hat: "band", hatColor: R.red, shirt: R.gold, apron: R.leaf, pants: NAVY, boots: R.white },
  // Pedestres de Ampéria (client/city-crowd.js)
  baker: { skin: "light", hair: BROWN_HAIR, hairStyle: "bob", hat: "scarf", hatColor: R.cyan, shirt: R.cream, sleeves: true, skirt: R.copper, apron: R.white, pants: SILVER, boots: R.darkwood },
  surfer: { skin: "tan", hair: BLOND, hairStyle: "long", shirt: R.cyan, stripe: R.white, pants: R.copper, boots: R.sand },
  granny: { skin: "dark", hair: SILVER, hairStyle: "bun", glasses: R.gold, shirt: R.pink, sleeves: true, skirt: PLUM, scarf: R.cream, pants: SILVER, boots: R.darkwood },
  businessman: { skin: "dark", hair: BLACK_HAIR, hairStyle: "short", shirt: R.slate, sleeves: true, coat: R.slate, tie: R.cyan, pants: R.iron, boots: R.iron },
  gardener: { skin: "tan", hair: BROWN_HAIR, hairStyle: "long", hat: "straw", hatColor: R.sand, band: R.leaf, shirt: R.white, vest: R.leaf, pants: DENIM, boots: R.leaf },
  nurse: { skin: "tan", hair: BLACK_HAIR, hairStyle: "bun", shirt: R.white, sleeves: true, skirt: R.teal, badge: true, pants: SILVER, boots: R.white },
  rocker: { skin: "light", hair: MAGENTA, hairStyle: "spiky", shirt: R.iron, sleeves: true, vest: R.red, belt: R.darkwood, pants: R.iron, boots: R.red },
  schoolgirl: { skin: "light", hair: AUBURN, hairStyle: "long", shirt: R.white, sleeves: true, tie: R.red, skirt: R.blue, pants: SILVER, boots: R.iron, kid: 7 },
  sailor: { skin: "tan", hair: BROWN_HAIR, hairStyle: "short", hat: "paper", band: R.blue, shirt: R.white, stripe: R.blue, pants: NAVY, boots: R.iron },
  farmer: { skin: "light", hair: BLOND, hairStyle: "short", hat: "straw", hatColor: R.gold, band: R.blue, mustache: BLOND, shirt: R.red, sleeves: true, vest: DENIM, pants: DENIM, boots: R.wood },
  artist: { skin: "dark", hair: BLACK_HAIR, hairStyle: "curly", glasses: R.pink, shirt: VIOLET, scarf: R.gold, pants: R.teal, boots: R.copper },
  grandpa: { skin: "tan", hair: SILVER, hairStyle: "sides", hat: "bucket", hatColor: R.sand, beard: SILVER, shirt: R.wood, sleeves: true, vest: R.sand, pants: R.slate, boots: R.darkwood },
  skater: { skin: "dark", hair: BROWN_HAIR, hairStyle: "short", hat: "cap", hatColor: R.red, shirt: R.gold, sleeve: R.white, sleeves: true, pants: R.slate, boots: R.red, kid: 5 },
  florist: { skin: "light", hair: BROWN_HAIR, hairStyle: "bun", shirt: R.leaf, skirt: R.pink, pants: SILVER, boots: R.leaf },
  engineer: { skin: "dark", hair: BLACK_HAIR, hairStyle: "short", hat: "helmet", hatColor: R.white, shirt: R.blue, vest: R.copper, belt: R.darkwood, pants: NAVY, boots: R.wood },
  teacher: { skin: "tan", hair: AUBURN, hairStyle: "bob", glasses: R.iron, shirt: R.copper, sleeves: true, tie: R.leaf, skirt: R.wood, pants: SILVER, boots: R.darkwood },
  boy: { skin: "tan", hair: BLACK_HAIR, hairStyle: "spiky", shirt: R.red, stripe: R.gold, pants: DENIM, boots: R.cyan, kid: 8 },
  dancer: { skin: "dark", hair: BLACK_HAIR, hairStyle: "long", hat: "band", hatColor: R.pink, shirt: MAGENTA, skirt: MAGENTA, pants: PLUM, boots: R.gold },
  reader: { skin: "light", hair: BLACK_HAIR, hairStyle: "own", glasses: R.iron, shirt: FOREST, sleeves: true, pants: R.wood, boots: R.darkwood },
  waiter: { skin: "light", hair: BLACK_HAIR, hairStyle: "short", mustache: BLACK_HAIR, shirt: R.white, sleeves: true, vest: R.iron, tie: R.iron, apron: R.white, pants: R.iron, boots: R.iron },
  // Fliperama
  pipo: { skin: "light", hair: BROWN_HAIR, hairStyle: "short", hat: "cap", hatColor: R.copper, shirt: R.leaf, stripe: R.cream, pants: DENIM, boots: R.white, kid: 8 },
  player: { skin: "dark", hair: BLACK_HAIR, hairStyle: "short", hat: "cap", hatColor: R.cyan, shirt: R.purple, sleeves: true, pants: DENIM, boots: R.white, kid: 6 },
};

// Segunda roupa de cada pedestre (`baker2`, `sailor2`…): outra pele, cabelo e cores, para a rua não ter gêmeos.
export const PASSERBY_IDS = Object.freeze(["baker", "surfer", "granny", "businessman", "gardener", "nurse", "rocker", "schoolgirl", "sailor", "farmer", "artist", "grandpa", "skater", "florist", "engineer", "teacher", "boy", "dancer", "reader", "waiter"]);
const SHIRTS = [R.teal, R.copper, VIOLET, R.leaf, R.blue, R.gold, R.red], HAIR_COLORS = [BLACK_HAIR, AUBURN, BROWN_HAIR, BLOND], NEXT_SKIN = { light: "dark", dark: "tan", tan: "light" };
PASSERBY_IDS.forEach((id, i) => {
  const look = LOOKS[id], hair = look.hair === SILVER ? SILVER : HAIR_COLORS.find((ramp, k) => k >= i % 3 && ramp !== look.hair), shirt = SHIRTS.find((ramp, k) => k >= i % 5 && ramp !== look.shirt);
  LOOKS[`${id}2`] = {
    ...look, skin: NEXT_SKIN[look.skin], hair, shirt,
    ...(look.mustache && { mustache: hair }), ...(look.beard && { beard: hair }), ...(look.coat && { coat: shirt }),
    ...(look.skirt && { skirt: SHIRTS[(i + 3) % 7] }), ...(look.hatColor && { hatColor: SHIRTS[(i + 5) % 7] }), ...(look.sleeve && { sleeve: shirt }),
  };
});

const faces = new Map();
/** Rosto de um NPC em linhas de texto (retratos de diálogo e ícones), recortado do próprio desenho. */
export function faceOf(id) {
  if (!faces.has(id)) {
    const image = figure(id, LOOKS[id], "front", 0), cx = image.anchorX - 1, size = 32, top = Math.max(0, image.headY - 18);
    const colors = {}, names = new Map();
    const rows = Array.from({ length: 28 }, (_, j) => Array.from({ length: size }, (_, i) => {
      const k = ((top + j) * image.width + cx - size / 2 + i) * 4, d = image.data;
      if (!d[k + 3]) return ".";
      const color = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`;
      if (!names.has(color)) { const name = String.fromCharCode(0x4e00 + names.size); names.set(color, name); colors[name] = color; }
      return names.get(color);
    }).join(""));
    faces.set(id, Object.freeze({ rows: Object.freeze(rows), colors: Object.freeze(colors) }));
  }
  return faces.get(id);
}

const ids = Object.keys(LOOKS);
const legs = (id) => sculpt(`sit-${id}`, 26, 18, (s) => {
  const { pants, boots, skirt } = LOOKS[id];
  for (const x of [8, 17]) { s.limb(x, 4, 3.6, x, 9, 3, skirt || pants, { bias: x > 10 ? -0.08 : 0 }); s.ball(x, 13, 4.2, 3, boots || R.darkwood, { shine: false }); }
});

/**
 * Um NPC com os pés em (x, y). `raised`: "both", "left" ou "right" ergue os braços; `scared` treme, `cheer` pula de alegria,
 * `run` (−1, 1) corre para o lado, `back` fica de costas, `sit` senta e `talking` mexe a boca.
 */
export function drawNpc(context, id, x, y, time, { talking = false, scared = false, cheer = false, run = 0, sit = false, back = false, step = null, raised = cheer ? "both" : "", shadow } = {}) {
  const look = LOOKS[id], phase = ids.indexOf(id) * 0.7;
  const hop = cheer ? Math.abs(Math.sin(time * 7 + phase)) * 9 : run ? Math.abs(Math.sin(time * 12)) * 2 : 0;
  const breathe = !hop && !run && Math.floor(time * 1.3 + phase) % 2 ? 1 : 0;
  const shiver = scared && Math.floor(time * 1.1 + phase) % 3 === 0 ? Math.round(Math.sin(time * 40)) : 0;
  const view = run ? "side" : back ? "back" : raised === "both" ? "cheer" : raised ? "left" : "front";
  const frame = run ? Math.floor(time * 9) : step ?? 0;
  const flip = run < 0 || raised === "right";
  // Sentado: o tronco (sem as pernas do quadro) encosta nas pernas dobradas.
  const cut = sit ? 16 - Math.round((look.kid || 0) * 0.6) : 0;
  const at = drawFigure(context, id, look, x + shiver, y - (sit ? 12 - cut : 0), { view, step: frame, flip, lift: hop, squash: breathe, cut, shadow: sit ? 0 : shadow });
  if (sit) { castShadow(context, x, y, 14, 3.4); legs(id).draw(context, at.cx - 13, y - 15); }
  const mouth = Math.round(at.headY) + 3;
  if (talking && Math.floor(time * 8) % 2 && !back) { context.fillStyle = "#6a1428"; context.fillRect(at.cx - 2, mouth, 3, 2); context.fillStyle = INK; context.fillRect(at.cx - 2, mouth - 1, 3, 1); }
  // `top` continua sendo a linha usada para balões e objetos: 54 px acima dos pés.
  return { cx: at.cx, top: Math.round(y - 54 - breathe - hop) + (sit ? 8 : 0), headY: at.headY };
}

/** Objeto de cena esculpido uma vez, com o pé no centro da base. */
export const prop = (key, width, height, make) => ({
  draw(context, x, y, options) { sculpt(key, width, height, make).draw(context, Math.round(x - width / 2), Math.round(y - height), options); },
});

/** Balão com "!" de missão, pulando. */
const mark = prop("quest-mark", 20, 26, (s) => {
  s.slab(2, 1, 16, 17, R.gold, { r: 4, light: 0.74 });
  s.poly([[7, 17], [13, 17], [10, 23]], R.gold, 0.6);
  s.rect(7, 16, 6, 2, R.gold[3]);
  s.rect(9, 4, 3, 7, "#7a1838").rect(9, 4, 1, 6, "#c23048").rect(9, 13, 3, 2, "#7a1838");
});
export function questMark(context, x, top, time) { mark.draw(context, x, top + 2 - Math.round(Math.abs(Math.sin(time * 4)) * 3)); }

/** Coração de carinho em cima de quem está feliz. */
const heartPiece = prop("love-heart", 16, 15, (s) => {
  s.shape(1, 1, 15, 14, (x, y) => { const u = (x - 8) / 6.2, v = (6.4 - y) / 6; return (u * u + v * v - 0.62) ** 3 - u * u * v * v * v < 0; }, (x, y) => 0.86 - (x - 2) / 22 - (y - 2) / 26, R.red);
  s.px(5, 4, "#fff").px(4, 5, "#fff");
});
export function drawHeart(context, x, y) { heartPiece.draw(context, x, y); }
export { Sculpt };
