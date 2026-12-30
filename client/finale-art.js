// O elenco da batalha final: o Midas (o drone de ouro de Krant), o drone aliado que leva o jogador, o Titã Krant
// (um robô gigante de smoking, com o magnata dentro da cartola de vidro) e o troféu da Dra. Íris.
// Mesmo pincel do resto do jogo (sculpt.js), 1 px = 1 unidade, luz do alto à esquerda.
import { disc, dizzy, glow, orb, smoke, sparks, tube } from "./fx.js";
import { rotor as smallRotor, smallPiece } from "./factory-art.js";
import { rotor } from "./drone-art.js";
import { characterFor, drawCyborg } from "./identity.js";
import { rect } from "./land-art.js";
import { drawNpc } from "./people.js";
import { emblem } from "./props.js";
import { INK, R, Sculpt, castShadow, clamp, sculpt, solid } from "./sculpt.js";

/** O "K" grande de Krant, com `k` pixels por célula. */
export function bigK(s, x, y, k, light, dark) {
  ["##..##", "##.##.", "####..", "####..", "##.##.", "##..##"].forEach((row, j) => [...row].forEach((cell, i) => { if (cell === "#") s.rect(x + i * k, y + j * k, k, k, light).rect(x + i * k, y + j * k + k - 1, k, 1, dark); }));
}

// ------------------------------------------------------------------ Midas

/** O Midas de lado, virado para a esquerda: um iate voador com cabeça de touro. */
const midasPiece = (pose, worn) => sculpt(`midas:${pose}:${worn}`, 208, 124, (s) => {
  const cx = 104, cy = 64, skin = worn > 1 ? R.brass : R.gold;
  // Turbina de trás e cauda.
  s.poly([[cx + 44, cy - 8], [cx + 92, cy - 34], [cx + 86, cy - 6], [cx + 60, cy + 12]], R.purple, 0.56); s.poly([[cx + 52, cy - 8], [cx + 82, cy - 25], [cx + 78, cy - 10]], R.gold, 0.7);
  s.drum(cx + 74, cy - 2, 9, 24, R.steel, { ry: 4 }); s.ball(cx + 84, cy + 10, 6, 10, R.copper, { bias: 0.1 });
  // Braços das hélices.
  for (const [x, l] of [[-62, 0.05], [58, -0.04]]) { s.limb(cx + x * 0.62, cy - 4, 4, cx + x, cy - 22, 3, R.steel, { bias: l }); s.drum(cx + x, cy - 34, 6, 14, R.purple, { ry: 2.6 }); s.ball(cx + x, cy - 35, 3, 2, R.gold, { shine: false }); }
  // Casco: quilha de veludo roxo com frisos de ouro.
  s.ball(cx + 4, cy + 14, 72, 25, R.purple, { power: 2.3 });
  s.shape(cx - 70, cy - 12, cx + 80, cy + 18, (x, y) => ((x - cx - 4) / 71) ** 2 + ((y - cy - 10) / 24) ** 2 <= 1 && y < cy + 12 + Math.sin((x - cx) / 26) * 2, (x, y) => 0.9 - (x - cx + 70) / 260 - (y - cy + 12) / 60, skin);
  for (let i = 0; i < 9; i += 1) s.ball(cx - 52 + i * 14, cy + 15 + Math.sin(i * 0.55 - 1.2) * 1.6, 2.4, 2.4, R.cream, { shine: false });
  s.slab(cx - 44, cy - 15, 96, 7, R.gold, { r: 3, light: 0.8 }); s.slab(cx - 40, cy - 18, 88, 5, R.red, { r: 2, light: 0.52 });
  // Medalhão com o K.
  s.ball(cx + 8, cy + 13, 15, 14, R.gold); s.ball(cx + 8, cy + 13, 11, 10, R.iron, { shine: false }); emblem(s, "krant", cx + 8, cy + 13, R.gold[5]);
  // Canhão debaixo do queixo.
  s.limb(cx - 14, cy + 34, 8, cx - 58, cy + 32, 7, R.steel); s.limb(cx - 34, cy + 33, 9, cx - 38, cy + 33, 9, R.gold); s.ball(cx - 64, cy + 32, 7, 8, R.iron, { shine: false }); s.ball(cx - 66, cy + 32, 4, 5, pose === "fire" ? R.pink : R.red);
  // Cabeça de touro: chifres de marfim, focinho, argola e olho vermelho.
  s.limb(cx - 58, cy - 12, 5, cx - 66, cy - 27, 3.6, R.cream); s.limb(cx - 66, cy - 27, 3.6, cx - 82, cy - 32, 1.4, R.cream);
  s.ball(cx - 64, cy + 2, 20, 18, skin); s.ball(cx - 80, cy + 9, 12, 10, skin, { bias: 0.08 });
  s.limb(cx - 46, cy - 14, 5, cx - 42, cy - 31, 3.6, R.cream); s.limb(cx - 42, cy - 31, 3.6, cx - 54, cy - 41, 1.4, R.cream);
  s.ball(cx - 86, cy + 7, 2, 2.4, R.iron, { shine: false }); s.shape(cx - 92, cy + 10, cx - 78, cy + 24, (x, y) => { const d = Math.hypot(x - cx + 85, y - cy - 16); return d < 6 && d > 3; }, (x) => 0.9 - (x - cx + 92) / 26, R.steel);
  if (pose === "hurt") s.line(cx - 74, cy - 6, cx - 68, cy, R.red[5]).line(cx - 68, cy - 6, cx - 74, cy, R.red[5]); else { s.ball(cx - 71, cy - 3, 5, 4, R.iron, { shine: false }); s.ball(cx - 72, cy - 3, 3.2, 2.8, R.red); s.rect(cx - 74, cy - 5, 2, 2, "#fff"); }
  s.poly([[cx - 82, cy - 9], [cx - 60, cy - 13], [cx - 60, cy - 8], [cx - 78, cy - 4]], skin, 0.86);
  // Estragos da luta.
  if (worn > 0) for (const [x, y, r] of [[34, 4, 7], [-22, 22, 6], [58, 14, 5]].slice(0, worn + 1)) { s.ball(cx + x, cy + y, r, r * 0.8, R.iron, { shine: false }); s.line(cx + x - r, cy + y, cx + x + r, cy + y - 3, R.copper[4]); }
});

/** Midas com o magnata no convés. O centro do casco fica em (x, y). */
export function drawMidas(c, x, y, time, { pose = "", worn = 0, flash = false, rider = "tycoon", mood = {}, down = false } = {}) {
  const top = Math.round(y + Math.sin(time * 4) * 2), left = Math.round(x);
  if (!down) for (let i = 4; i >= 0; i -= 1) disc(c, left + 92 + i * 8 + Math.sin(time * 40 + i) * 2, top + 10, 9 - i * 1.5, [R.white[5], R.gold[4], R.copper[4], R.red[3], R.red[2]][i], 7 - i);
  if (rider) drawNpc(c, rider, left + 4, top - 14, time, { shadow: 0, ...mood });
  const image = midasPiece(pose, worn);
  image.draw(c, left - 104, top - 64);
  if (flash) { const old = c.globalAlpha; c.globalAlpha = old * 0.3; solid(image).draw(c, left - 104, top - 64); c.globalAlpha = old; }
  for (const [dx, k] of [[-62, 0], [58, 1]]) if (!down || k) { rotor(c, left + dx - 8, top - 36, time, k); rotor(c, left + dx + 8, top - 36, time, k + 1); }
  if (worn > 0) for (let i = 0; i < worn * 2; i += 1) smoke(c, left + 30 - i * 26, top - 12 - ((time * 34 + i * 17) % 44), 6 + i, 0.55, R.iron);
}

// ------------------------------------------------------------------ o jogador no drone aliado

/** O jogador de pé em cima de um dos drones libertados. (x, y) é o meio da dupla. */
export function drawRide(c, x, y, time, { mood = "idle", happy = false, flash = false, facing = "right", empty = false } = {}) {
  const bob = Math.round(Math.sin(time * 5) * 1.4), left = Math.round(x), top = Math.round(y) + bob, image = smallPiece("scout", "ally", happy ? "happy" : "");
  if (!empty) drawCyborg(c, left, top - 17, characterFor(0), { direction: facing, frame: Math.floor(time * 4), moving: false, mood });
  (flash ? solid(image) : image).draw(c, left - 28, top - 9);
  for (const k of [-1, 1]) smallRotor(c, left + k * 19, top - 5, time, k);
}
/** Drone aliado voando sozinho. */
export function drawWing(c, x, y, time, seed = 0, happy = true) {
  const top = Math.round(y + Math.sin(time * 4 + seed * 2) * 3), left = Math.round(x);
  smallPiece("scout", "ally", happy ? "happy" : "").draw(c, left - 28, top - 23);
  for (const k of [-1, 1]) smallRotor(c, left + k * 19, top - 19, time, k + seed);
}

// ------------------------------------------------------------------ Titã Krant

const SUIT = {
  on: ["#160c34", "#2a1a5e", "#42308c", "#6249b0", "#907cd6", "#d2c6f8"],
  doom: ["#2a0620", "#560e36", "#8c1e4c", "#c03a5c", "#ec7470", "#ffc8a8"],
  off: ["#141228", "#26233f", "#3a375a", "#535078", "#74729a", "#a4a4c4"],
};
const suit = (mode) => SUIT[mode] || SUIT.on;
export const TITAN_W = 340;
/** Ombros, peito de smoking e o reator (que também é o canhão). */
const titanBody = (mode) => sculpt(`titan-body:${mode}`, TITAN_W, 210, (s) => {
  const cx = 170, ramp = suit(mode), trim = mode === "off" ? R.brass : R.gold;
  // Chaminés nas costas.
  for (const k of [-1, 1]) { s.drum(cx + k * 78, 4, 11, 50, R.copper, { ry: 4 }); s.drum(cx + k * 78, 2, 13, 9, trim, { ry: 4 }); s.drum(cx + k * 100, 18, 8, 36, R.iron, { ry: 3 }); }
  // Tronco.
  s.shape(cx - 112, 24, cx + 112, 210, (x, y) => Math.abs((x - cx) / (104 - Math.max(0, y - 90) * 0.24)) ** 2.8 + Math.abs((y - 108) / 88) ** 3.4 <= 1 || (y > 108 && Math.abs(x - cx) < 104 - (y - 90) * 0.24), (x, y) => 0.78 - (x - cx + 110) / 330 - (y - 24) / 420, ramp);
  // Peito da camisa, lapelas de ouro e gravata.
  s.poly([[cx - 40, 26], [cx + 40, 26], [cx + 26, 210], [cx - 26, 210]], R.steel, (x, y) => 0.9 - (x - cx + 40) / 160 - y / 500);
  for (let y = 124; y < 206; y += 20) s.ball(cx, y, 4, 4, trim);
  for (const k of [-1, 1]) {
    s.poly([[cx + k * 38, 26], [cx + k * 76, 30], [cx + k * 62, 70], [cx + k * 78, 78], [cx + k * 24, 176]], ramp, k < 0 ? 0.92 : 0.6);
    s.path([[cx + k * 76, 31], [cx + k * 62, 70], [cx + k * 77, 78], [cx + k * 25, 172]], trim[4]).path([[cx + k * 76, 32], [cx + k * 61, 71], [cx + k * 76, 79], [cx + k * 24, 174]], trim[2]);
    for (let y = 96; y < 200; y += 24) for (const dx of [70, 90]) s.ball(cx + k * (dx - (y - 90) * 0.2), y, 2.6, 2.6, R.steel, { shine: false });
  }
  // Lenço no bolso, com o K.
  s.poly([[cx + 62, 100], [cx + 68, 88], [cx + 74, 97], [cx + 80, 88], [cx + 86, 100]], R.red, 0.7); s.slab(cx + 58, 98, 32, 24, ramp, { r: 3, light: 0.6 }); bigK(s, cx + 68, 103, 2, trim[4], trim[2]);
  // Reator do peito.
  s.ball(cx, 78, 31, 29, trim); s.ball(cx, 78, 25, 23, R.iron, { shine: false }); for (let i = 0; i < 12; i += 1) s.ball(cx + Math.cos(i * 0.5236) * 28, 78 + Math.sin(i * 0.5236) * 26, 1.8, 1.8, R.steel, { shine: false });
  // Ombreiras com espinhos de para-raios.
  for (const k of [-1, 1]) {
    for (const [dx, h] of [[-18, 20], [4, 27], [24, 19]]) { s.limb(cx + k * (122 + dx), 34, 4, cx + k * (124 + dx * 1.2), 34 - h, 1.6, R.steel); s.ball(cx + k * (124 + dx * 1.2), 33 - h, 3, 3, mode === "off" ? R.iron : R.cyan); }
    s.ball(cx + k * 122, 62, 44, 38, ramp, { power: 2.4, bias: k < 0 ? 0.06 : -0.06 }); s.shape(cx + k * 122 - 44, 72, cx + k * 122 + 44, 92, (x, y) => ((x - cx - k * 122) / 43) ** 2 + ((y - 62) / 37) ** 2 <= 1 && y > 76 && y < 86, (x) => 0.84 - (x - cx - k * 122 + 44) / 130, trim);
    s.ball(cx + k * 122, 56, 13, 12, trim); s.ball(cx + k * 122, 56, 9, 8, R.iron, { shine: false }); emblem(s, "krant", cx + k * 122, 56, trim[5]);
  }
  if (mode === "doom") for (const [a, b] of [[[cx - 92, 40], [cx - 70, 104]], [[cx + 96, 44], [cx + 66, 130]], [[cx - 54, 118], [cx - 60, 180]], [[cx + 40, 134], [cx + 58, 186]]]) { const m = [(a[0] + b[0]) / 2 + 9, (a[1] + b[1]) / 2]; s.path([a, m, b], R.gold[4]).path([[a[0] + 1, a[1]], [m[0] + 1, m[1]], [b[0] + 1, b[1]]], R.copper[3]); }
});
/** Cabeça: queixo de aço, bigode, monóculo e a aba da cartola. A copa é de vidro (é a cabine). */
const titanHead = (mode, mouth) => sculpt(`titan-head:${mode}:${mouth}`, 124, 128, (s) => {
  const cx = 62, ramp = R.steel, trim = mode === "off" ? R.brass : R.gold, dead = mode === "off";
  s.limb(cx, 108, 20, cx, 122, 22, R.iron);
  for (const k of [-1, 1]) { s.drum(cx + k * 41, 70, 7, 22, trim, { ry: 3 }); s.limb(cx + k * 46, 74, 2, cx + k * 54, 54, 1.4, R.steel); s.ball(cx + k * 54, 53, 3, 3, dead ? R.iron : R.red); }
  s.slab(cx - 38, 54, 76, 62, ramp, { r: 14, light: 0.7 }); s.shape(cx - 34, 96, cx + 34, 118, (x, y) => ((x - cx) / 33) ** 2 + ((y - 98) / 19) ** 2 <= 1, (x, y) => 0.6 - (x - cx) / 130 - (y - 96) / 70, ramp);
  // Olhos: uma fresta de um lado, o monóculo do outro.
  const eye = dead ? R.iron : mode === "doom" ? R.pink : R.red;
  s.slab(cx - 30, 68, 24, 13, R.iron, { r: 5, light: 0.1 }); s.slab(cx - 27, 71, 18, 7, eye, { r: 3, light: 0.76, out: null });
  s.ball(cx + 18, 75, 15, 14, trim); s.ball(cx + 18, 75, 11, 10, R.iron, { shine: false }); s.ball(cx + 18, 75, 7.6, 7, eye); if (!dead) s.rect(cx + 14, 71, 3, 3, "#fff").rect(cx - 25, 72, 4, 2, "#fff");
  s.path([[cx + 32, 78], [cx + 37, 90], [cx + 34, 104]], trim[4]);
  s.poly([[cx - 34, 62], [cx - 6, 69], [cx - 6, 74], [cx - 34, 67]], ramp, 0.4); s.poly([[cx + 3, 68], [cx + 34, 58], [cx + 34, 63], [cx + 4, 72]], ramp, 0.4);
  // Bigode e boca.
  if (mouth) { s.slab(cx - 16, 99, 32, 13, R.iron, { r: 4, light: 0.05 }); for (let i = -2; i < 3; i += 1) s.rect(cx + i * 6 - 2, 99, 4, 4, R.cream[4]).rect(cx + i * 6 - 2, 108, 4, 3, R.cream[3]); } else { s.slab(cx - 15, 101, 30, 7, R.iron, { r: 3, light: 0.16 }); for (let i = -2; i < 3; i += 1) s.rect(cx + i * 6, 102, 1, 5, R.steel[4]); }
  for (const k of [-1, 1]) { s.limb(cx + k * 4, 93, 5, cx + k * 20, 95, 4.4, R.iron, { bias: 0.1 }); s.limb(cx + k * 20, 95, 4.4, cx + k * 31, 87, 1.6, R.iron, { bias: 0.1 }); }
  // Fita e aba da cartola.
  s.drum(cx, 38, 31, 14, trim, { ry: 6 }); s.ball(cx, 54, 54, 7.4, suit(mode)); s.shape(cx - 54, 46, cx + 54, 60, (x, y) => ((x - cx) / 52) ** 2 + ((y - 52) / 4.6) ** 2 <= 1 && ((x - cx) / 31) ** 2 + ((y - 50) / 5) ** 2 > 1, (x) => 0.86 - (x - cx + 54) / 200, suit(mode), { out: null });
  s.drum(cx, 40, 30, 10, trim, { ry: 5 });
});
const hatGlass = sculpt("titan-hat", 72, 52, (s) => {
  s.shape(4, 2, 68, 50, (x, y) => Math.abs(x - 36) < 30 - Math.max(0, 10 - y) ** 2 * 0.13, () => 0.5, R.cyan, { out: INK, grain: 0 });
  // Vidro: por dentro, só um véu azulado.
  for (let y = 0; y < 52; y += 1) for (let x = 0; x < 72; x += 1) if (Math.abs(x + 0.5 - 36) < 29 - Math.max(0, 11 - y) ** 2 * 0.13 && y > 3) { s.erase(x, y); s.px(x, y, "rgba(124,228,255,.2)"); }
  s.rect(12, 8, 5, 34, "rgba(255,255,255,.55)").rect(20, 6, 2, 38, "rgba(255,255,255,.32)").rect(58, 12, 2, 28, "rgba(255,255,255,.22)");
  for (const x of [6, 66]) s.rect(x, 12, 1, 38, R.gold[4]);
});
/** Punho fechado (visto de cima e de frente), 116×92. */
const titanFist = (mode, stuck) => sculpt(`titan-fist:${mode}:${stuck}`, 120, 100, (s) => {
  const cx = 60, ramp = R.steel, trim = mode === "off" ? R.brass : R.gold;
  s.drum(cx, 2, 34, 24, suit(mode), { ry: 9 }); s.drum(cx, 20, 37, 12, R.white, { ry: 9 }); s.ball(cx - 26, 32, 4, 4, trim); s.ball(cx + 26, 32, 4, 4, trim);
  s.ball(cx, 58, 53, 33, ramp, { power: 2.7 });
  for (let i = 0; i < 4; i += 1) { const x = cx - 38 + i * 25.4; s.ball(x, 78, 13.6, 17, ramp, { power: 2.5, bias: 0.06 - i * 0.03 }); s.ball(x, 66, 6, 5, trim, { shine: i < 2 }); }
  s.limb(cx + 44, 50, 10, cx + 20, 60, 9, ramp, { bias: -0.05 });
  if (stuck) { s.path([[cx - 20, 44], [cx - 12, 52], [cx - 18, 60], [cx - 6, 66]], R.red[4]).path([[cx + 8, 42], [cx + 14, 50], [cx + 8, 56]], R.red[4]); s.ball(cx - 4, 51, 9, 8, R.red); s.rect(cx - 8, 47, 3, 3, "#fff"); }
});

/** Braço segmentado do ombro ao punho; o punho pousa com a base em (x, y). */
export function drawTitanFist(c, shoulder, x, y, time, { mode = "on", stuck = false, hurt = false, scale = 1, center = 260 } = {}) {
  const wrist = { x, y: y - 92 * scale }, mid = { x: (shoulder.x + wrist.x) / 2 + Math.sign(shoulder.x - center || 1) * 26, y: Math.min(shoulder.y, wrist.y) - 4 + Math.abs(wrist.y - shoulder.y) * 0.3 };
  const at = (p) => ({ x: (1 - p) ** 2 * shoulder.x + 2 * p * (1 - p) * mid.x + p * p * wrist.x, y: (1 - p) ** 2 * shoulder.y + 2 * p * (1 - p) * mid.y + p * p * wrist.y });
  tube(c, Array.from({ length: 22 }, (_, i) => at(i / 21)), () => 13, R.iron, { flash: hurt });
  for (let i = 1; i < 6; i += 1) { const p = at(i / 6); orb(c, p.x, p.y, 16, suit(mode), 14); disc(c, p.x, p.y, 4, R.gold[3]); }
  const image = titanFist(mode, stuck);
  (hurt ? solid(image) : image).draw(c, x - 60, y - 96);
}

/**
 * O Titã saindo da água: `x` é o meio, `water` a linha d'água e `tall` quanto do corpo aparece acima dela.
 * `mode`: on, off, doom. `charge` (0 a 1) carrega o canhão do peito; `eyes` acende os olhos.
 */
export function drawTitan(c, x, water, time, { tall = 92, mode = "on", lean = 0, hurt = false, charge = 0, eyes = 0, mouth = false, rider = {}, tilt = 0, quiet = false } = {}) {
  const sway = quiet ? 0 : Math.sin(time * 1.4) * 2, left = Math.round(x + lean * 5), top = Math.round(water - tall + sway), hx = Math.round(left + lean * 9), hy = top - 76;
  c.save();
  if (tilt) { c.translate(x, water); c.rotate(tilt); c.translate(-x, -water); }
  c.beginPath(); c.rect(x - 360, -200, 720, water + 200); c.clip();
  const body = titanBody(mode), flash = hurt && Math.floor(time * 18) % 2 === 0;
  if (mode !== "off") for (const k of [-1, 1]) for (let i = 0; i < 4; i += 1) { const p = (time * 0.5 + i / 4 + (k > 0 ? 0.12 : 0)) % 1; smoke(c, left + k * (78 + p * 18), top - 4 - p * 50, 7 + p * 11, (1 - p) * 0.6, mode === "doom" ? R.red : R.slate); }
  body.draw(c, left - 170, top);
  if (flash) { c.globalAlpha = 0.55; solid(body).draw(c, left - 170, top); c.globalAlpha = 1; }
  // Reator.
  const core = mode === "off" ? null : mode === "doom" ? R.pink : R.cyan, beat = 0.6 + Math.sin(time * (mode === "doom" ? 12 : 5)) * 0.2;
  if (core) { orb(c, left, top + 78, 12 + charge * 9 + Math.sin(time * 9) * 1.4, core); glow(c, left, top + 78, 36 + charge * 60, core[3], Math.min(1, beat * 0.7 + charge * 0.4)); } else if (Math.floor(time * 7) % 5 === 0) sparks(c, left, top + 78, time, { amount: 4, radius: 22 });
  // Cabeça, com o magnata na cartola de vidro.
  const cab = hy + 42;
  c.save(); c.beginPath(); c.rect(hx - 29, hy - 8, 58, 50); c.clip(); rect(c, mode === "doom" ? "#5a1440" : "#1c2466", hx - 29, hy - 8, 58, 50); drawNpc(c, "ruined", hx, cab + 20, time, { shadow: 0, ...rider }); c.restore();
  hatGlass.draw(c, hx - 36, hy - 9);
  const head = titanHead(mode, mouth);
  head.draw(c, hx - 62, hy); if (flash) { c.globalAlpha = 0.55; solid(head).draw(c, hx - 62, hy); c.globalAlpha = 1; }
  if (eyes > 0 && mode !== "off") for (const [dx, r] of [[-18, 20], [18, 26]]) glow(c, hx + dx, hy + 75, r * (0.6 + eyes), mode === "doom" ? R.pink[4] : R.red[4], Math.min(1, eyes));
  if (mode === "off") dizzy(c, hx, hy + 48, time, 34);
  c.restore();
  return { shoulders: [-1, 1].map((k) => ({ x: left + k * 122, y: top + 62 })), core: { x: left, y: top + 78 }, eyes: [{ x: hx - 18, y: hy + 75 }, { x: hx + 18, y: hy + 75 }], head: { x: hx, y: hy + 60 } };
}
/** Espuma em volta do robô, na linha d'água. */
export function drawTitanFoam(c, x, water, time, half = 126) {
  for (let i = -half; i < half; i += 3) { const k = Math.sin(time * 5 + i * 0.21) * 2, bow = Math.sqrt(Math.max(0, 1 - (i / half) ** 2)) * 8; rect(c, "#f4fdff", x + i, water - 4 + k + bow, 3, 5); rect(c, "#9adcf4", x + i, water + 1 + k + bow, 3, 3); }
}

// ------------------------------------------------------------------ sacos, cofres e troféu

export const moneyBag = sculpt("krant-bag", 32, 36, (s) => { s.poly([[11, 2], [21, 2], [18, 9], [14, 9]], R.sand, 0.7); s.ball(16, 22, 13, 12, R.sand); s.limb(11, 10, 1.8, 21, 10, 1.8, R.red); bigK(s, 10, 17, 2, "#6a4418", "#4a2c10"); });
export const safePiece = sculpt("krant-safe", 44, 50, (s) => {
  s.block(2, 4, 40, 42, R.steel, { top: 10, r: 4, light: 0.5, topLight: 0.8 }); s.slab(7, 17, 30, 25, R.iron, { r: 3, light: 0.5 }); s.ball(22, 29, 8, 8, R.gold); s.ball(22, 29, 4, 4, R.iron, { shine: false });
  for (let i = 0; i < 4; i += 1) s.limb(22, 29, 1, 22 + Math.cos(i * 1.57 + 0.78) * 9, 29 + Math.sin(i * 1.57 + 0.78) * 9, 1, R.gold); for (const x of [6, 38]) s.rect(x - 1, 20, 2, 6, R.gold[4]).rect(x - 1, 34, 2, 6, R.gold[3]);
});
export const coinPiece = (turn) => sculpt(`krant-coin:${turn}`, 16, 16, (s) => { const w = [6.4, 4.6, 1.8, 4.6][turn]; s.ball(8, 8, w, 6.6, R.gold); if (w > 3) s.ball(8, 8, w - 2, 4.4, R.gold, { out: null, shine: false, bias: -0.2 }); if (w > 5) s.rect(6, 5, 1, 6, R.gold[5]).rect(8, 5, 1, 2, R.gold[5]).rect(7, 7, 1, 2, R.gold[5]).rect(8, 9, 1, 2, R.gold[5]); });

/** Taça de ouro com o raio de Ampéria. */
export const trophyPiece = sculpt("finale-trophy", 60, 76, (s) => {
  for (const k of [-1, 1]) s.shape(30 + k * 20 - 11, 10, 30 + k * 20 + 11, 38, (x, y) => { const d = Math.hypot((x - 30 - k * 17) / 10, (y - 23) / 12); return d < 1 && d > 0.56; }, (x) => 0.8 - (x - 10) / 90, R.gold);
  s.shape(12, 6, 48, 46, (x, y) => Math.abs(x - 30) < 17 * Math.sqrt(Math.max(0, 1 - ((y - 6) / 39) ** 2.4)), (x, y) => 0.96 - (x - 12) / 48 - y / 260, R.gold); s.ball(30, 8, 18, 4.4, R.gold); s.ball(30, 8, 14.6, 2.8, R.gold, { out: null, shine: false, bias: -0.34 });
  s.limb(30, 44, 4, 30, 54, 5, R.gold); s.ball(30, 49, 6.4, 3.6, R.gold); s.slab(17, 54, 26, 7, R.gold, { r: 2, light: 0.8 }); s.block(12, 58, 36, 16, R.darkwood, { top: 5, r: 3, light: 0.5 }); s.slab(20, 65, 20, 6, R.gold, { r: 1, light: 0.8 });
  s.poly([[33, 14], [22, 28], [29, 28], [26, 39], [38, 24], [31, 24]], R.cyan, (x, y) => 0.95 - y / 80); s.rect(17, 14, 2, 14, "#ffffff");
});
export const TROPHY_ICON = Object.freeze({
  rows: ["..kkkkkkkkkk..", ".kYYYYYYYYYYk.", "kkkYyyyCyyOkkk", "kYkYyyCCyyOkYk", "kYkYyCCCCyOkYk", ".kkYyyyCCyOkk.", "..kYyyCyyyOk..", "...kYyyyyOk...", "....kYyyOk....", ".....kYOk.....", ".....kYOk.....", "....kYYOOk....", "...kwwwwwwk...", "...kwYYYYwk...", "...kkkkkkkk..."],
  colors: { k: INK, Y: "#fff0a0", y: "#ffc636", O: "#dc9220", C: "#22dcf6", w: "#6a3a28" },
});
export { Sculpt, castShadow, clamp };
