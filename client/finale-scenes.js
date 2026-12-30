// As cinco cutscenes da batalha final: a ameaça na cobertura, a fuga pela janela, a queda no mar e o Titã, o resgate
// do Kraken e a volta para Ampéria com o troféu. Cada cena é uma lista de falas; a fala avança sozinha, com clique ou
// com Enter, e Esc (ou o botão) pula a cena inteira. Pixel art num canvas pequeno, ampliado pelo CSS.
import { characterFor, drawCyborg } from "./identity.js";
import { bolt, boom, burst, crackle, disc, glow, impact, orb, ripple, smoke, sparks } from "./fx.js";
import { coil } from "./build-art.js";
import { skyPiece, skylinePiece } from "./drone-art.js";
import { drawMidas, drawRide, drawTitan, drawTitanFist, drawTitanFoam, drawWing, trophyPiece } from "./finale-art.js";
import { cityView } from "./finale-duel-art.js";
import { drawHead, drawTentacleBody, palette } from "./kraken-art.js";
import { rect, tone } from "./land-art.js";
import { drawHeart, drawNpc } from "./people.js";
import { INK, R, castShadow, clamp, fbm, hash, noise, sculpt } from "./sculpt.js";
import { SCENE_HEIGHT as H, SCENE_WIDTH as W, paintCity, paintClouds, paintIsland, paintSea, paintSky } from "./voyage-art.js";
import { attr, t, text } from "./i18n/index.js";
import { playAlertSound, playBombExplosionSound, playBossRoarSound, playCoinSound, playGlitchPop, playPowerUpSound, playRecordFanfare, playSirenSound, playSlamSound, playSplashSound, playSurgeSound, playThrowSound, playWindUpSound } from "./audio.js";

const ease = (p) => { const k = clamp(p); return k * k * (3 - 2 * k); };
const out = (p) => 1 - (1 - clamp(p)) ** 2;
const hero = (c, x, y, time, { direction = "down", mood = "idle", moving = false } = {}) => { castShadow(c, x, y, 13, 3.6); drawCyborg(c, Math.round(x), Math.round(y - 20), characterFor(0), { direction, frame: Math.floor(time * (moving ? 10 : 4)), moving, mood }); };

// ------------------------------------------------------------------ cenários

const FLOOR = 178;
const MARBLE = ["#0e0a26", "#1a1440", "#28205a", "#3a3076", "#564c98", "#8a82c4"];
/** A cobertura vista de frente: vidro do chão ao teto, piso de mármore e a mesa do magnata. */
const loft = sculpt("scene-loft", W, H, (s) => {
  for (let y = FLOOR; y < H; y += 1) for (let x = 0; x < W; x += 1) { const p = (y - FLOOR) / (H - FLOOR), u = (x - W / 2) / (0.5 + p * 1.2), v = 60 * Math.log(1 + p * 3), odd = (Math.floor(u / 34) + Math.floor(v / 17)) & 1; s.px(x, y, tone(MARBLE, (odd ? 0.5 : 0.24) + (fbm(x / 24, y / 8, 4) - 0.5) * 0.2 - p * 0.06)); }
  s.slab(-4, FLOOR - 8, W + 8, 12, R.gold, { r: 2, light: 0.7 }); s.slab(-4, FLOOR - 4, W + 8, 5, R.purple, { r: 1, light: 0.5 });
  s.slab(-4, 24, W + 8, 9, R.gold, { r: 2, light: 0.6 }); for (const x of [0, 96, 192, 288, 384, 480]) { s.slab(x - 5, 24, 10, FLOOR - 26, R.gold, { r: 2, light: 0.66 }); s.rect(x - 2, 32, 2, FLOOR - 42, R.gold[5]); }
  // Tapete.
  s.shape(110, 190, 370, 262, (x, y) => ((x - 240) / 126) ** 2 + ((y - 226) / 32) ** 2 <= 1, (x, y) => 0.44 + (noise(x / 2, y / 2, 3) - 0.5) * 0.18, R.red); s.shape(118, 194, 362, 258, (x, y) => { const d = ((x - 240) / 118) ** 2 + ((y - 226) / 28) ** 2; return d <= 1 && d > 0.9; }, () => 0.7, R.gold, { out: null });
});
const desk = sculpt("scene-desk", 150, 60, (s) => {
  s.block(6, 12, 138, 44, R.darkwood, { top: 14, r: 5, light: 0.5, topLight: 0.76 }); s.slab(18, 32, 34, 18, R.darkwood, { r: 2, light: 0.7 }); s.slab(98, 32, 34, 18, R.darkwood, { r: 2, light: 0.7 }); for (const x of [35, 115]) s.ball(x, 41, 2.6, 2.6, R.gold); s.slab(62, 30, 26, 20, R.gold, { r: 3, light: 0.72 });
  for (const [x, h] of [[20, 4], [32, 7], [44, 5]]) for (let i = 0; i < h; i += 1) s.ball(x, 16 - i * 2, 5, 2.4, R.gold, { shine: false }); s.drum(124, 0, 7, 14, R.blue, { ry: 2.4 });
});
const hole = sculpt("scene-hole", 92, 146, (s) => { const a = Array.from({ length: 18 }, (_, i) => { const r = i * 0.349, k = i % 2 ? 0.66 : 1; return [46 + Math.cos(r) * 42 * k, 73 + Math.sin(r) * 68 * k]; }); s.path([...a, a[0]], "#ffffff"); s.path([...a.map(([x, y]) => [x + 1, y + 1]), [a[0][0] + 1, a[0][1] + 1]], "#8fdcff"); for (let i = 0; i < 18; i += 2) s.line(...a[i], 46 + (a[i][0] - 46) * 1.4, 73 + (a[i][1] - 73) * 1.18, "#d8f6ff"); });

function drawLoft(c, time, { broken = false, alarm = 0 } = {}) {
  cityView(W, FLOOR).draw(c, 0, 0);
  glow(c, 217, 32, 34, R.cyan[3], 0.4 + Math.sin(time * 5) * 0.12);
  c.save(); c.beginPath(); c.rect(0, 0, W, FLOOR); c.clip(); for (const [x, k] of [[90, 1], [330, -1]]) { const a = Math.sin(time * 0.5 + k) * 0.5; c.globalAlpha = 0.09; c.fillStyle = "#fff6c8"; c.beginPath(); c.moveTo(x, FLOOR); c.lineTo(x + a * 220 - 24, -4); c.lineTo(x + a * 220 + 24, -4); c.fill(); } c.restore();
  if (!broken) for (let i = 0; i < 5; i += 1) for (const [dx, w, a] of [[24, 12, 0.08], [44, 4, 0.12]]) { c.fillStyle = `rgba(223,244,255,${a})`; c.beginPath(); c.moveTo(i * 96 + dx + 40, 30); c.lineTo(i * 96 + dx + 40 + w, 30); c.lineTo(i * 96 + dx + w - 10, FLOOR - 8); c.lineTo(i * 96 + dx - 10, FLOOR - 8); c.fill(); }
  loft.draw(c, 0, 0);
  if (broken) { hole.draw(c, 294, 30); for (let i = 0; i < 7; i += 1) rect(c, "#d8f6ff", 292 + hash(i, 2) * 90, FLOOR + 4 + hash(i, 3) * 26, 3 + hash(i, 4) * 4, 1); }
  if (alarm) rect(c, `rgba(255,30,60,${(0.12 + Math.sin(time * 7) * 0.08) * alarm})`, 0, 0, W, H);
}

const beach = sculpt("scene-beach", W, 80, (s) => {
  s.shape(0, 0, W, 80, (x, y) => y > 18 - x * 0.02 + Math.sin(x * 0.03) * 4 + noise(x / 9, 1, 3) * 3, (x, y) => 0.74 - y / 240 + (fbm(x / 26, y / 5, 4) - 0.5) * 0.34 - (y < 26 - x * 0.02 + Math.sin(x * 0.03) * 4 ? 0.36 : 0), R.sand, { out: null });
  for (const [x, y, r] of [[20, 44, 15], [452, 30, 18], [432, 48, 11], [48, 58, 9]]) s.rock(x, y, r, r * 0.75, ["#1c1c40", "#2e3260", "#465080", "#6474a0", "#94a6c4", "#d6e4ea"], { seed: x });
});
function drawShore(c, time, kind = "night", { sunX = 390, waves = 0.3 } = {}) { paintSky(c, time, kind, 104, { sunX }); paintClouds(c, time, kind, 0.4); paintSea(c, time, kind, 104, waves, { sunX }); }
function drawBeach(c, time) { beach.draw(c, 0, 198); for (let x = 0; x < W; x += 4) { const k = Math.sin(time * 2 + x * 0.05) * 3; rect(c, "#f4fdff", x, 214 - x * 0.02 + Math.sin(x * 0.03) * 4 + k, 4, 2); rect(c, "#9adcf4", x, 216 - x * 0.02 + Math.sin(x * 0.03) * 4 + k, 4, 1); } }
const splash = (c, x, y, p, size = 1) => { if (p <= 0 || p >= 1) return; for (let i = 0; i < 26; i += 1) { const dx = (hash(i, 1) - 0.5) * 120 * size * p, h = Math.sin(p * Math.PI) * (30 + hash(i, 2) * 70) * size * (1 - Math.abs(hash(i, 1) - 0.5)); disc(c, x + dx, y - h, 1 + hash(i, 3) * 3, i % 3 ? "#e6faff" : "#9adcf4"); } ripple(c, x, y, 20 + p * 90 * size, 1 - p); };

/** Tentáculo que sai da água ao lado do robô e se enrola nele. */
function wrap(c, x, water, side, level, grow, time, id) {
  if (grow <= 0) return;
  const count = Math.max(2, Math.round(40 * clamp(grow))), points = Array.from({ length: count }, (_, i) => { const s = i / 39, k = ease((s - 0.25) / 0.75); return { x: x + side * (168 - 286 * k) + Math.sin(time * 3 + s * 5 + id) * 5, y: water + 14 - Math.sin(Math.min(1, s * 1.5) * Math.PI * 0.5) * (66 + level * 40) + k * 34 + Math.sin(s * 7 + time * 2) * 4 }; });
  c.save(); c.beginPath(); c.rect(-20, -40, W + 40, water + 44); c.clip(); drawTentacleBody(c, points, { colors: palette({ rage: 0 }), outline: INK, flash: false, time, id, thick: 15 }); c.restore();
  for (let i = -20; i < 20; i += 3) rect(c, "#f2fcff", x + side * 168 + i, water + 2 + Math.sin(time * 5 + i) * 2, 3, 3);
}

const CROWD = [["kid", 62, 238], ["nina", 96, 214], ["elder", 128, 236], ["courier", 34, 212], ["commander", 164, 212], ["doorman", 330, 214], ["fisher", 364, 238], ["vendor", 396, 214], ["guard", 428, 238], ["lady", 458, 214], ["technician", 296, 210], ["schoolgirl", 14, 240], ["baker", 470, 244], ["captain", 196, 206]];
const plazaCoil = sculpt("scene-coil", 120, 170, (s) => { coil(s, null, 60, 6, 156, { orb: R.cyan, r: 17, rings: [34, 27, 21], width: 13 }); });
const ground = sculpt("scene-plaza", W, 84, (s) => { for (let y = 0; y < 84; y += 1) for (let x = 0; x < W; x += 1) { const p = y / 84, u = (x - W / 2) / (0.6 + p * 0.8), row = Math.floor(Math.log(1 + p * 4) * 9), joint = Math.abs((u + (row % 2) * 13) % 26) < 1.2 || (y > 0 && Math.floor(Math.log(1 + ((y - 1) / 84) * 4) * 9) !== row); s.px(x, y, tone(R.stone, joint ? 0.3 : 0.74 - p * 0.1 + (hash(Math.floor((u + (row % 2) * 13) / 26), row, 3) - 0.5) * 0.14)); } s.rect(0, 0, W, 2, INK).rect(0, 2, W, 2, R.stone[5]); });
function drawPlaza(c, time) {
  skyPiece("day").draw(c, -80, -60); skylinePiece("day").draw(c, -80, 46);
  for (let i = 0; i < 9; i += 1) sculpt(`scene-tree:${i % 3}`, 70, 60, (s) => { s.limb(35, 58, 4, 35, 40, 4, R.bark); s.foliage(35, 26, 28, 22, [R.leaf, R.pine, R.grass][i % 3], { seed: i, clump: 7 }); }).draw(c, i * 58 - 24, 138);
  plazaCoil.draw(c, 180, 24); glow(c, 240, 48, 44, R.cyan[3], 0.5 + Math.sin(time * 5) * 0.12);
  ground.draw(c, 0, 186);
  // Bandeirinhas.
  for (let i = 0; i < 30; i += 1) { const x = i * 16.5, y = 26 + Math.abs(Math.sin(i * 0.42)) * -10 + Math.sin(time * 3 + i) * 1.5; rect(c, INK, x, y, 17, 1); const ramp = [R.red, R.gold, R.cyan, R.leaf, R.pink][i % 5]; for (let k = 0; k < 8; k += 1) rect(c, ramp[k < 3 ? 4 : 3], x + 3 + k / 2, y + 1 + k, 9 - k, 1); }
}
function drawCrowd(c, time, { talk = false } = {}) { for (const [id, x, y] of [...CROWD].sort((a, b) => a[2] - b[2])) { const { cx, top } = drawNpc(c, id, x, y, time, { cheer: true, talking: talk }); if (hash(x, 3) > 0.6) drawHeart(c, cx - 7, top - 6 - ((time * 12 + x) % 16)); } }
function drawFireworks(c, time) {
  for (let k = 0; k < 5; k += 1) { const beat = time * 0.7 + k * 0.21, p = beat % 1, seed = Math.floor(beat) * 5 + k, x = 40 + hash(seed, 1) * 400, y = 36 + hash(seed, 2) * 60, ramp = [R.gold, R.pink, R.cyan, R.moss, R.purple][seed % 5]; c.globalAlpha = 1 - p; for (let i = 0; i < 20; i += 1) for (const q of [1, 0.6]) { const a = (i / 20) * 6.283, r = 46 * q * (1 - (1 - p) ** 3); rect(c, ramp[q === 1 ? 3 : 5], x + Math.cos(a) * r, y + Math.sin(a) * r + p * p * 14, 3, 3); } }
  c.globalAlpha = 1;
}
const confetti = (c, time) => { for (let i = 0; i < 70; i += 1) { const p = (time * (0.16 + hash(i, 5) * 0.12) + hash(i, 1)) % 1; rect(c, [R.red, R.gold, R.cyan, R.leaf, R.pink][i % 5][4], hash(i, 2) * W + Math.sin(time * 3 + i) * 8, p * H, Math.floor(time * 6 + i) % 2 ? 3 : 1, 3); } };

// ------------------------------------------------------------------ as cenas

const KRANT = "campaign.krantName", ALLY = "campaign.finaleAlly", IRIS = "campaign.scientistName", CROWD_NAME = "campaign.finaleCrowd";
const inTitan = (c, x, water, time, options, fists = 0) => { const at = drawTitan(c, x, water, time, options); drawTitanFoam(c, x, water, time); if (fists) at.shoulders.forEach((shoulder, i) => { const side = i ? 1 : -1; drawTitanFist(c, shoulder, shoulder.x + side * 10, water + 8 - fists * (i ? 70 : 46) + Math.sin(time * 2 + i) * 5, time, { mode: options.mode, center: x }); }); return at; };

export const FINALE_SCENES = Object.freeze({
  threat: { card: ["campaign.finaleThreatKicker", KRANT, "campaign.finaleThreatSub"], beats: [
    { last: 4.6, who: KRANT, key: "campaign.finaleThreat1", draw: (c, b, time, p) => { drawLoft(c, time); desk.draw(c, 40, 160); drawNpc(c, "tycoon", 262, 214, time, { back: true }); hero(c, 452 - out(b / 1.4) * 62, 240, time, { direction: "left", moving: b < 1.4 }); } },
    { last: 4, who: KRANT, key: "campaign.finaleThreat2", zoom: [250, 196, 2], sound: playSlamSound, draw: (c, b, time) => { drawLoft(c, time); desk.draw(c, 40, 160); drawNpc(c, "tycoon", 262, 214, time, { talking: true, raised: Math.floor(time * 2) % 2 ? "left" : "" }); hero(c, 390, 240, time, { direction: "left" }); } },
    { last: 4.6, who: KRANT, key: "campaign.finaleThreat3", draw: (c, b, time) => { drawLoft(c, time); desk.draw(c, 40, 160); const x = 262 - ease(b / 2) * 96; drawNpc(c, "tycoon", x, 214, time, b < 2 ? { run: -1 } : { talking: true }); hero(c, 390, 240, time, { direction: "left" }); } },
    { last: 5.4, who: KRANT, key: "campaign.finaleThreat4", sound: playSirenSound, shake: 2, draw: (c, b, time) => {
      drawLoft(c, time, { alarm: ease(b) }); desk.draw(c, 40, 160); const { cx, top } = drawNpc(c, "tycoon", 166, 214, time, { raised: "both", talking: true });
      glow(c, cx, top - 6, 34, R.red[4], 0.8); orb(c, cx, top - 4, 7, R.red); sparks(c, cx, top - 4, time, { amount: 7, radius: 20 });
      for (let i = 0; i < 3; i += 1) if (Math.floor(time * 3 + i) % 4 === 0) bolt(c, 90 + i * 140, 32, 70 + i * 150, 150, i + Math.floor(time * 3), time, R.pink[4]); hero(c, 390, 240, time, { direction: "left", mood: "idle" });
    } },
    { last: 3, card: true, sound: playBossRoarSound, draw: (c, b, time) => { drawLoft(c, time, { alarm: 1 }); c.save(); c.translate(240, 236); c.scale(2, 2); drawNpc(c, "tycoon", 0, 0, time, { talking: true }); c.restore(); for (let i = 0; i < 12; i += 1) disc(c, 240 + Math.cos(time * 2 + i * 0.52) * 100, 190 + Math.sin(time * 2 + i * 0.52) * 30, 3, R.gold[4]); } },
  ] },
  escape: { beats: [
    { last: 3.6, who: KRANT, key: "campaign.finaleEscape1", zoom: [290, 200, 2], draw: (c, b, time) => { drawLoft(c, time, { alarm: 0.6 }); drawNpc(c, "tycoon", 250, 222, time, { sit: b < 2.2, scared: true, talking: true }); for (let i = 0; i < 4; i += 1) smoke(c, 236 + i * 10, 190 - ((time * 30 + i * 12) % 40), 7, 0.5, R.iron); hero(c, 400, 240, time, { direction: "left" }); } },
    { last: 2.6, sound: playBombExplosionSound, shake: 3, draw: (c, b, time) => {
      const p = clamp(b / 0.7), gone = b > 0.7; drawLoft(c, time, { broken: gone, alarm: 0.6 });
      if (!gone) drawNpc(c, "tycoon", 250 + p * 90, 222 - p * 40, time, { run: 1, shadow: 0 }); else if (b < 1.5) { const q = (b - 0.7) / 0.8; drawNpc(c, "tycoon", 340 + q * 20, 182 - Math.sin(q * 2.4) * 46 + q * q * 120, time, { scared: true, raised: "both", shadow: 0 }); loft.draw(c, 0, 0); hole.draw(c, 294, 30); }
      if (gone) for (let i = 0; i < 40; i += 1) { const q = b - 0.7, a = hash(i, 1) * 6.283, v = 40 + hash(i, 2) * 130; rect(c, i % 3 ? "#d8f6ff" : "#ffffff", 340 + Math.cos(a) * v * q, 104 + Math.sin(a) * v * q + q * q * 120, 2 + hash(i, 3) * 5, 2 + hash(i, 4) * 4); }
      hero(c, 400, 240, time, { direction: "left" });
    } },
    { last: 4.8, who: KRANT, key: "campaign.finaleEscape2", sound: playWindUpSound, draw: (c, b, time) => {
      paintSky(c, time, "dusk", 270, { sunX: 90 }); paintClouds(c, time, "dusk", 1); skylinePiece("dusk").draw(c, -60, 170 - out(b / 2) * 30);
      if (b < 1.1) { drawNpc(c, "tycoon", 230, 30 + b * b * 130, time * 2, { scared: true, raised: "both", shadow: 0 }); for (let i = 0; i < 14; i += 1) rect(c, "#ffffff", hash(i, 3) * W, H - ((time * 420 + hash(i, 4) * 400) % 320), 1, 26); }
      const rise = out((b - 0.7) / 1); drawMidas(c, 236 + Math.sin(time) * 6, 340 - rise * 196, time, { rider: b >= 1.1 ? "tycoon" : null, mood: { talking: b > 1.6, raised: b > 1.6 && Math.floor(time * 2) % 2 ? "left" : "" } });
      if (b > 1.1) glow(c, 236, 170, 130, R.gold[4], 0.35 * Math.max(0, 1 - (b - 1.1)));
    } },
    { last: 4.4, who: ALLY, key: "campaign.finaleEscape3", sound: playPowerUpSound, draw: (c, b, time) => { drawLoft(c, time, { broken: true }); const p = out(b / 1.6); drawWing(c, 340 + (1 - p) * 60, 90 + p * 96, time, 1); if (b > 1.6) for (let i = 0; i < 3; i += 1) drawHeart(c, 372 + i * 14, 150 - ((time * 18 + i * 9) % 26)); hero(c, 236, 236, time, { direction: "right" }); } },
    { last: 3, sound: playThrowSound, draw: (c, b, time) => { paintSky(c, time, "dusk", 270, { sunX: 90 }); paintClouds(c, time, "dusk", 3); skylinePiece("dusk").draw(c, -60 - b * 20, 140); const p = ease(b / 2.6); drawMidas(c, 330 + p * 260, 90 - p * 20, time); drawRide(c, -40 + p * 330, 180 - p * 60, time); for (const [i, dx, dy] of [[1, -70, -30], [2, -80, 40]]) drawWing(c, -40 + p * 330 + dx, 180 - p * 60 + dy, time, i); for (let i = 0; i < 16; i += 1) rect(c, "#ffffff", ((hash(i, 2) * 600 - time * 700) % 560 + 560) % 560 - 40, hash(i, 4) * H, 34, 1); } },
  ] },
  fall: { card: ["campaign.finaleTitanKicker", "campaign.titanName", "campaign.finaleTitanSub"], beats: [
    { last: 4.2, who: KRANT, key: "campaign.finaleFall1", sound: playBombExplosionSound, shake: 2, draw: (c, b, time) => {
      drawShore(c, time, "dusk", { sunX: 120 }); paintIsland(c, 400, 107, time); const p = clamp(b / 2.6), x = 70 + p * 190, y = 34 + p * p * 190;
      if (p < 1) { c.save(); c.beginPath(); c.rect(0, 0, W, 226); c.clip(); c.translate(x, y); c.scale(-1, 1); c.rotate(0.2 + p * 0.35); c.translate(-x, -y); drawMidas(c, x, y, time, { rider: "ruined", pose: "hurt", worn: 3, down: true, mood: { scared: true, raised: "both" } }); c.restore(); for (let i = 0; i < 9; i += 1) smoke(c, x - i * 13, y - 14 - i * 15, 8 + i * 2, 0.7 - i * 0.07, R.iron); for (let i = 0; i < 3; i += 1) boom(c, x + (hash(i, Math.floor(time * 5)) - 0.5) * 110, y + (hash(Math.floor(time * 5), i) - 0.5) * 50, (time * 1.7 + i / 3) % 1, 20); }
      else splash(c, 262, 214, (b - 2.6) / 1.5, 1.4);
    }, cues: [[2.6, playSplashSound]] },
    { last: 4.4, key: "campaign.finaleFall2", draw: (c, b, time) => { drawShore(c, time, "dusk", { sunX: 120 }); drawBeach(c, time); const p = out(b / 1.8), landed = b > 1.8; if (!landed) drawRide(c, 40 + p * 180, 90 + p * 116, time); else { hero(c, 220, 240, time, { direction: "right" }); const q = ease((b - 1.8) / 2); drawWing(c, 260 + q * 90, 206 - q * 100, time, 1); } for (let i = 0; i < 5; i += 1) ripple(c, 330, 176, 10 + ((time * 20 + i * 16) % 80), 0.4); } },
    { last: 4, key: "campaign.finaleFall3", draw: (c, b, time) => { const night = ease(b / 2.4); drawShore(c, time, "dusk", { sunX: 120 }); c.save(); c.globalAlpha = night; drawShore(c, time, "night", { sunX: 390 }); c.restore(); drawBeach(c, time); for (let i = 0; i < 16; i += 1) { const p = (time * (0.5 + b * 0.25) + i * 0.21) % 1; if (b > 1) orb(c, 250 + hash(i, 4) * 110, 190 - p * 14, 1 + hash(i, 6) * 4, R.water); } hero(c, 220, 244, time, { direction: b > 2 ? "up" : "right" }); } },
    { last: 5, who: KRANT, key: "campaign.finaleFall4", sound: playSlamSound, shake: 3, cues: [[0.8, playBossRoarSound], [2.4, playSlamSound]], draw: (c, b, time) => { drawShore(c, time); const p = ease(b / 2.8); inTitan(c, 300, 198, time, { tall: -80 + p * 198, eyes: ease((b - 2) / 1), mouth: b > 2.6, rider: { talking: b > 2.6, raised: b > 2.6 ? "both" : "" } }, b > 1.8 ? ease((b - 1.8) / 1) : 0); if (b < 2.8) for (let i = 0; i < 3; i += 1) splash(c, 200 + i * 100, 200, (time * 1.2 + i / 3) % 1, 0.8); drawBeach(c, time); hero(c, 120, 246, time, { direction: "right", mood: "idle" }); } },
    { last: 3, card: true, sound: playBossRoarSound, shake: 1, draw: (c, b, time) => { drawShore(c, time); inTitan(c, 240, 224, time, { tall: 142, eyes: 1, mouth: true, rider: { talking: true, raised: "both" } }, 1); } },
  ] },
  kraken: { card: ["campaign.finaleKrakenKicker", "campaign.krakenName", "campaign.finaleKrakenSub"], beats: [
    { last: 4.2, who: KRANT, key: "campaign.finaleKraken1", sound: playSurgeSound, shake: 2, draw: (c, b, time) => { drawShore(c, time); const at = inTitan(c, 300, 198, time, { tall: 118, mode: "doom", eyes: 1, mouth: true, charge: 0.5 + clamp(b / 4) * 0.5, rider: { talking: true, raised: "both" } }, 1); disc(c, at.core.x, at.core.y, 16 + b * 5, "#ffffff"); glow(c, at.core.x, at.core.y, 90 + b * 20, R.pink[4], 0.9); drawBeach(c, time); hero(c, 100, 246, time, { direction: "right", mood: "crying" }); rect(c, `rgba(255,200,240,${0.06 + b * 0.05})`, 0, 0, W, H); } },
    { last: 4, who: KRANT, key: "campaign.finaleKraken2", sound: playAlertSound, cues: [[1, playSlamSound], [1.5, playSlamSound], [2, playSlamSound]], shake: 2, draw: (c, b, time) => { drawShore(c, time); inTitan(c, 300, 198, time, { tall: 118, mode: "doom", charge: 0.5 * (1 - clamp(b / 2)), rider: { scared: true } }, 1); [[-1, 0], [1, 1], [-1, 2], [1, 0.4]].forEach(([side, level], i) => wrap(c, 300, 198, side, level, (b - 0.8 - i * 0.45) / 1.6, time, i)); drawBeach(c, time); hero(c, 100, 246, time, { direction: "right" }); } },
    { last: 3.2, card: true, sound: playBossRoarSound, shake: 3, draw: (c, b, time) => { drawShore(c, time); const p = out(b / 1.2); drawHead(c, { head: { x: 240, y: 150, rise: p, sink: 0, hurt: 0, attack: 1 }, rage: 1 }, time, { x: 400, y: 120 }, 214); for (const [i, x, side] of [[0, 50, -1], [1, 120, -1], [2, 360, 1], [3, 430, 1]]) { const grow = out((b - i * 0.12) / 0.8), points = Array.from({ length: 34 }, (_, k) => { const s = k / 33; return { x: x + Math.sin(time * 3 + s * 3.5 + i) * 13 * s + side * 22 * s * s, y: 234 - 150 * grow * s }; }); c.save(); c.beginPath(); c.rect(0, 0, W, 226); c.clip(); drawTentacleBody(c, points, { colors: palette({ rage: 0 }), outline: INK, flash: false, time, id: i, thick: 14 }); c.restore(); } for (let x = 0; x < W; x += 4) rect(c, "#e6faff", x, 224 + Math.sin(time * 4 + x * 0.08) * 3, 4, 2); } },
    { last: 4.6, who: KRANT, key: "campaign.finaleKraken3", sound: playBombExplosionSound, cues: [[1, playBombExplosionSound], [1.9, playSlamSound], [2.8, playBombExplosionSound]], shake: 4, draw: (c, b, time) => {
      drawShore(c, time); drawHead(c, { head: { x: 96, y: 130, rise: 1, sink: 0, hurt: 0, attack: 1 }, rage: 1 }, time, { x: 300, y: 100 }, 190);
      inTitan(c, 300 + Math.sin(time * 40) * 2, 198, time, { tall: 118 - b * 5, mode: Math.floor(time * 9) % 2 ? "doom" : "off", tilt: Math.sin(b * 1.8) * 0.1 + b * 0.02, mouth: true, hurt: true, rider: { scared: true, raised: "both" } }, 0);
      [[-1, 0], [1, 1], [-1, 2], [1, 0.4]].forEach(([side, level], i) => wrap(c, 300, 198 + b * 4, side, level, 1, time * 1.5, i)); crackle(c, 300, 110, time, 14, 110, [R.pink[4], R.gold[4]]);
      for (let i = 0; i < 5; i += 1) { const q = (time * 1.4 + i / 5) % 1, k = Math.floor(time * 1.4 + i / 5); boom(c, 220 + hash(i, k) * 160, 60 + hash(k, i) * 110, q, 26); burst(c, 220 + hash(i, k) * 160, 60 + hash(k, i) * 110, q, [R.steel, R.purple, R.gold], { seed: k, count: 6, spread: 40 }); } drawBeach(c, time); hero(c, 60, 250, time, { direction: "right" });
    } },
    { last: 4.6, who: KRANT, key: "campaign.finaleKraken4", sound: playBossRoarSound, cues: [[2.4, playSplashSound], [3, playSplashSound]], shake: 2, draw: (c, b, time) => { drawShore(c, time); const p = ease(b / 3); drawHead(c, { head: { x: 96, y: 130, rise: 1, sink: p, hurt: 0, attack: 0 }, rage: 0 }, time, { x: 300, y: 100 }, 190); if (p < 1) { inTitan(c, 300, 198, time, { tall: 95 - p * 190, mode: "off", tilt: 0.16 + p * 0.2, mouth: true, rider: { scared: true, raised: "both" } }, 0); [[-1, 0], [1, 1], [-1, 2], [1, 0.4]].forEach(([side, level], i) => wrap(c, 300, 198 + p * 170, side, level, 1, time, i)); } splash(c, 300, 200, (b - 2.2) / 2, 1.7); for (let i = 0; i < 4; i += 1) ripple(c, 300, 200, 20 + ((time * 34 + i * 30) % 130), 0.5); drawBeach(c, time); hero(c, 60, 250, time, { direction: "right" }); } },
    { last: 4.6, key: "campaign.finaleKraken5", draw: (c, b, time) => { drawShore(c, time, "night", { waves: 0.12 }); const sink = ease((b - 2.8) / 1.6); drawHead(c, { head: { x: 300, y: 132, rise: out(b / 1), sink, hurt: 0, attack: 0 }, rage: 0 }, time, { x: 130, y: 246 }, 186); if (b > 0.9 && b < 3) drawHeart(c, 330, 70 - (b - 0.9) * 10); sculpt("scene-lost-hat", 30, 20, (s) => { s.drum(15, 3, 7, 12, R.purple, { ry: 2.4 }); s.slab(8, 11, 14, 3, R.gold, { r: 1 }); s.ball(15, 16, 13, 2.6, R.purple); }).draw(c, 392, 184 + Math.sin(time * 2) * 2); drawBeach(c, time); hero(c, 130, 246, time, { direction: b < 3.2 ? "right" : "down" }); } },
  ] },
  ending: { card: ["campaign.finaleEndKicker", "campaign.finaleEndTitle", "campaign.finaleEndSub"], beats: [
    { last: 4.4, key: "campaign.finaleEnd1", draw: (c, b, time) => { paintSky(c, time, "dusk", 150, { sunX: 110 }); paintClouds(c, time, "dusk", 1.4); paintSea(c, time, "dusk", 150, 1.2, { sunX: 110 }); paintCity(c, 420 - b * 16, 153, time); const x = 40 + ease(b / 4.4) * 190; drawRide(c, x, 120 - b * 6, time, { happy: true }); drawWing(c, x - 62, 84 - b * 6, time, 1); drawWing(c, x - 70, 152 - b * 6, time, 2); } },
    { last: 4.6, who: CROWD_NAME, key: "campaign.finaleEnd2", sound: playPowerUpSound, draw: (c, b, time) => { drawPlaza(c, time); drawCrowd(c, time, { talk: true }); const p = out(b / 1.8); if (b < 1.8) drawRide(c, 240, -30 + p * 236, time, { happy: true, facing: "down" }); else { hero(c, 240, 242, time, { direction: "down" }); drawWing(c, 286, 150, time, 1); } confetti(c, time); } },
    { last: 4.6, who: CROWD_NAME, key: "campaign.finaleEnd3", sound: playCoinSound, draw: (c, b, time) => { drawPlaza(c, time); drawCrowd(c, time, { talk: true }); drawFireworks(c, time); hero(c, 240, 242, time, { direction: Math.floor(b) % 2 ? "left" : "right" }); drawWing(c, 286, 150, time, 1); confetti(c, time); } },
    { last: 6, who: IRIS, key: "campaign.finaleEnd4", zoom: [262, 204, 2], draw: (c, b, time) => { drawPlaza(c, time); drawCrowd(c, time); const x = 330 - ease(b / 1.4) * 46, walking = b < 1.4; hero(c, 226, 244, time, { direction: "right" }); drawNpc(c, "scientist", x, 246, time, walking ? { run: -1 } : { talking: true }); c.save(); c.translate(x - 42, 201 - Math.round(ease((b - 1.6) / 0.6) * 5)); c.scale(0.5, 0.5); trophyPiece.draw(c, 0, 0); c.restore(); glow(c, x - 26, 214, 40, R.gold[4], 0.3); confetti(c, time); } },
    { last: 4.6, who: IRIS, key: "campaign.finaleEnd5", sound: playRecordFanfare, draw: (c, b, time) => { drawPlaza(c, time); drawFireworks(c, time); drawCrowd(c, time); drawNpc(c, "scientist", 292, 246, time, { cheer: true }); const up = out(b / 0.8); for (let i = 0; i < 16; i += 1) { const a = (i / 16) * 6.283 + time * 0.5; c.globalAlpha = 0.24; c.fillStyle = "#ffe676"; c.beginPath(); c.moveTo(232, 158); c.lineTo(232 + Math.cos(a) * 150, 158 + Math.sin(a) * 150); c.lineTo(232 + Math.cos(a + 0.16) * 150, 158 + Math.sin(a + 0.16) * 150); c.fill(); } c.globalAlpha = 1; hero(c, 232, 246, time, { direction: "down" }); trophyPiece.draw(c, 202, 184 - up * 60); glow(c, 232, 160, 60, R.gold[4], 0.5); impact(c, 232, 160, clamp(b / 0.6), 90); confetti(c, time); } },
    { last: 6, card: true, draw: (c, b, time) => { drawPlaza(c, time); drawFireworks(c, time); drawCrowd(c, time); drawNpc(c, "scientist", 292, 246, time, { cheer: true }); hero(c, 232, 246, time, { direction: "down" }); trophyPiece.draw(c, 202, 124); glow(c, 232, 160, 60, R.gold[4], 0.5); drawWing(c, 150, 150, time, 1); confetti(c, time); } },
  ] },
});

function markup({ card = ["campaign.finaleThreatKicker", KRANT, "campaign.finaleThreatSub"] }) {
  return `<section class="kraken-cutscene finale-cutscene" role="dialog" aria-modal="true" ${attr("aria-label", "campaign.questName.main-6")}>
    <canvas class="kraken-scene-view" width="${W}" height="${H}" aria-hidden="true"></canvas>
    <div class="captain-scene-bar is-top" aria-hidden="true"></div><div class="captain-scene-bar is-bottom" aria-hidden="true"></div>
    <button class="captain-scene-skip" type="button">${text("campaign.cutsceneSkip")} <b aria-hidden="true">▶▶</b></button>
    <div class="kraken-scene-line finale-scene-line"><b class="finale-speaker"></b><p class="visually-hidden" aria-live="polite"></p><span aria-hidden="true"></span><i aria-hidden="true">▼</i></div>
    <div class="kraken-scene-card" aria-hidden="true"><small>${text(card[0])}</small><strong>${text(card[1])}</strong><span>${text(card[2])}</span></div>
    <div class="kraken-scene-flash" aria-hidden="true"></div>
  </section>`;
}

/** Toca uma das cenas e chama `onDone` no fim (ou ao pular). Devolve a função de limpeza. */
export function playFinaleScene(root, id, onDone = () => {}) {
  const { beats, card } = FINALE_SCENES[id];
  root.insertAdjacentHTML("beforeend", markup({ card }));
  const scene = root.querySelector(".finale-cutscene"), canvas = scene.querySelector("canvas"), context = canvas.getContext("2d");
  const box = scene.querySelector(".finale-scene-line"), speaker = box.querySelector("b"), spoken = box.querySelector("p"), typed = box.querySelector("span");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const begin = performance.now();
  let index = -1, start = begin, message = "", animation = 0, finished = false, cues = [], full = false;
  context.imageSmoothingEnabled = false;

  const cleanup = () => { if (finished) return; finished = true; cancelAnimationFrame(animation); window.removeEventListener("keydown", onKey, true); scene.remove(); };
  const end = () => { if (finished) return; cleanup(); onDone(); };
  const next = () => {
    index += 1;
    if (index >= beats.length) { end(); return; }
    const beat = beats[index];
    start = performance.now(); full = reducedMotion; cues = [...(beat.cues || [])];
    beat.sound?.();
    message = beat.key ? t(beat.key) : "";
    box.hidden = !message;
    speaker.hidden = !beat.who;
    speaker.textContent = beat.who ? t(beat.who) : "";
    spoken.textContent = message;
    scene.classList.toggle("show-card", Boolean(beat.card));
  };
  const frame = (now) => {
    if (finished) return;
    const beat = beats[index], b = Math.max(0, (now - start) / 1000), time = (now - begin) / 1000;
    while (cues.length && b >= cues[0][0]) cues.shift()[1]();
    const shake = beat.shake && !reducedMotion ? beat.shake : 0;
    context.save();
    context.translate(Math.round(Math.sin(now / 17) * shake * 0.6), Math.round(Math.cos(now / 23) * shake * 0.5));
    if (beat.zoom) { const [x, y, k] = beat.zoom; context.translate(-Math.round(clamp(x * k - W / 2, 0, W * (k - 1))), -Math.round(clamp(y * k - H / 2, 0, H * (k - 1)))); context.scale(k, k); }
    beat.draw(context, b, time, clamp(b / beat.last));
    context.restore();
    const shown = full ? message.length : Math.min(message.length, Math.floor(b * 36));
    if (typed.textContent.length !== shown || index !== Number(typed.dataset.beat)) { typed.textContent = message.slice(0, shown); typed.dataset.beat = index; if (beat.who && shown % 4 === 1 && shown < message.length) playGlitchPop(0); }
    box.classList.toggle("is-ready", shown >= message.length);
    // Sempre sobra tempo para ler: a fala só passa sozinha bem depois de terminar de aparecer.
    if (b > Math.max(beat.last, message.length / 36 + 2.2 + message.length / 45)) next();
    animation = requestAnimationFrame(frame);
  };
  const advance = () => { const b = (performance.now() - start) / 1000; if (!full && message && b * 36 < message.length) full = true; else next(); };
  const onKey = (event) => {
    if (!["Enter", "Space", "Escape"].includes(event.code)) return;
    event.preventDefault(); event.stopPropagation();
    if (event.repeat) return;
    if (event.code === "Escape") end(); else advance();
  };
  scene.querySelector(".captain-scene-skip").addEventListener("click", (event) => { event.stopPropagation(); end(); });
  scene.addEventListener("click", advance);
  window.addEventListener("keydown", onKey, true);
  document.activeElement?.blur?.();
  next();
  animation = requestAnimationFrame(frame);
  return cleanup;
}
