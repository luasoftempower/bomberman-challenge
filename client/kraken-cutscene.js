// Cutscene da pescaria: o personagem lança a linha nas bolhas, algo morde a isca
// e os tentáculos do Kraken Voltaico saem da água antes da luta começar.
// Cena em pixel art num canvas pequeno, ampliado pelo CSS. Pula com o botão,
// e Enter/Espaço/clique adiantam para o fim.
import { characterFor, drawCyborg } from "./identity.js";
import { disc, orb, ripple } from "./fx.js";
import { drawHead, drawTentacleBody, palette } from "./kraken-art.js";
import { bush, rect } from "./land-art.js";
import { questMark } from "./people.js";
import { INK, R, fbm, hash, noise, sculpt } from "./sculpt.js";
import { SCENE_HEIGHT as H, SCENE_WIDTH as W, paintClouds, paintSea, paintSky } from "./voyage-art.js";
import { text, t } from "./i18n/index.js";
import { playBossRoarSound, playSlamSound, playThrowSound } from "./audio.js";

const HORIZON = 92;
const HERO = { x: 396, y: 186 };
const BOBBER = { x: 168, y: 182 };
const MOON = 86;
const TENTACLES = [
  { x: 70, at: 3.5, height: 116, side: -1 },
  { x: 268, at: 3.85, height: 104, side: 1 },
  { x: 116, at: 4.2, height: 128, side: -1 },
  { x: 226, at: 4.5, height: 134, side: 1 },
];
const HEAD_AT = 5.2;
const CARD_AT = 6.4;
const DURATION = 8.6;
const LINES = [
  { at: 0, key: "campaign.krakenSceneLine1" },
  { at: 2.6, key: "campaign.krakenSceneLine2" },
  { at: 3.6, key: "campaign.krakenSceneLine3" },
];

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeOut = (p) => 1 - (1 - p) * (1 - p);

/** Costão de pedra com grama em cima, onde o personagem pesca. */
const shore = () => sculpt("scene-shore", 180, 110, (s) => {
  const edge = (x) => 26 - Math.min(16, Math.max(0, x - 8) * 0.24) + noise(x / 9, 1, 3) * 5;
  s.shape(0, 0, 180, 110, (x, y) => y > edge(x) && x > 4 + (y - 26) * -0.06 + noise(y / 7, 2, 4) * 9, (x, y) => {
    const row = Math.floor((y + noise(x / 16, 1, 2) * 9) / 17), u = (x + row * 13 + noise(y / 9, row, 6) * 8) % 31, v = (y + noise(x / 16, 1, 2) * 9) % 17;
    return 0.6 - (y - 20) / 230 + (hash(Math.floor((x + row * 13) / 31), row, 5) - 0.5) * 0.22 + (u < 1.4 || v < 1.4 ? -0.34 : u < 4 || v < 4 ? 0.14 : 0) + (x < 16 ? 0.12 : 0);
  }, R.stone);
  s.shape(6, 0, 180, 50, (x, y) => y > edge(x) - 3 && y < edge(x) + 26 + noise(x / 4, 1, 8) * 9 && x > 12, (x, y) => 0.76 - (y - edge(x)) / 60 + (fbm(x / 6, y / 4, 4) - 0.5) * 0.4, R.grass);
  for (const [x, y, v] of [[128, 2, 1], [150, 26, 2]]) s.put(bush(v), x, y);
  for (const [x, y, k] of [[8, 98, 12], [30, 104, 9], [2, 76, 8]]) s.rock(x, y, k, k * 0.7, R.stone, { seed: x });
});
function drawShore(context, time) {
  shore().draw(context, 306, 172);
  for (let y = 206; y < H; y += 4) { const k = Math.sin(time * 3 + y * 0.4) * 2; rect(context, "#eefaff", 303 + k + noise(y / 9, 1) * 6, y, 7, 2); rect(context, "#8ccff0", 299 + k, y + 2, 6, 1); }
}

function drawBubbles(context, time, intensity) {
  for (let i = 0; i < 2; i += 1) { const p = (time * 0.7 + i / 2) % 1; ripple(context, BOBBER.x, BOBBER.y + 4, 8 + p * (24 + intensity * 26), 0.7 * (1 - p)); }
  const count = Math.round(6 + intensity * 14);
  for (let i = 0; i < count; i += 1) {
    const p = (time * (0.8 + intensity) + i * 0.17) % 1;
    orb(context, BOBBER.x - 28 + hash(i, 4) * 56 + Math.sin(time * 4 + i) * 2, BOBBER.y + 9 - p * 16, 2 + Math.floor(hash(i, 7) * 3), R.water);
  }
}

function drawTentacle(context, x, baseY, height, time, side, id) {
  const points = Array.from({ length: 34 }, (_, i) => { const s = i / 33; return { x: x + Math.sin(time * 3 + s * 3.5 + id) * 13 * s + side * 22 * s * s, y: baseY + 10 - (height + 10) * s }; });
  context.save(); context.beginPath(); context.rect(-9, 0, W + 18, baseY); context.clip();
  drawTentacleBody(context, points, { colors: palette({ rage: 0 }), outline: INK, flash: false, time, id, thick: 14 });
  context.restore();
  // Água escorrendo e espuma na base.
  for (let i = -22; i < 22; i += 2) { const k = Math.sin(time * 5 + i * 0.35 + id) * 1.6 - Math.sqrt(1 - (i / 23) ** 2) * -4; rect(context, "#f2fcff", x + i, baseY - 5 + k, 2, 4); rect(context, "#8ccff0", x + i, baseY - 1 + k, 2, 2); }
  for (let i = 0; i < 6; i += 1) { const p = (time * 1.5 + i / 6) % 1; rect(context, "#e6faff", x - 16 + hash(i, id) * 32, baseY - Math.sin(p * Math.PI) * (10 + hash(id, i) * 14), 2, 2); }
}

function drawHero(context, time, alert) {
  drawCyborg(context, HERO.x, HERO.y, characterFor(0), { direction: "left", frame: Math.floor(time * 4), moving: false, mood: "idle" });
  if (alert) questMark(context, HERO.x, HERO.y - 34, time * 2);
}

const ROD = { hand: { x: HERO.x - 11, y: HERO.y - 2 }, tip: { x: HERO.x - 52, y: HERO.y - 52 } };
function drawRodAndLine(context, bobber) {
  const { hand, tip } = ROD, bend = bobber?.taut ? 9 : 2;
  const at = (s) => ({ x: hand.x + (tip.x - hand.x) * s - Math.sin(s * Math.PI) * bend, y: hand.y + (tip.y - hand.y) * s + s * s * bend });
  for (const [grow, color] of [[1, INK], [0, R.wood[3]], [-1, R.wood[5]]]) for (let i = 0; i <= 60; i += 1) { const { x, y } = at(i / 60), size = Math.max(grow < 0 ? 1 : 0, Math.round(3 - (i / 60) * 2) + grow * 2); if (size > 0) rect(context, color, x - size / 2, y - size / 2, size, size); }
  disc(context, hand.x + 1, hand.y - 6, 4, INK); disc(context, hand.x + 1, hand.y - 6, 3, R.steel[4]); disc(context, hand.x + 1, hand.y - 6, 1, R.gold[4]);
  if (!bobber) return;
  const end = at(1), sag = Math.max(end.y, bobber.y) + (bobber.taut ? -6 : 20);
  for (let i = 0; i <= 260; i += 1) { const s = i / 260, k = 1 - s; rect(context, "#dff2ff", k * k * end.x + 2 * k * s * ((end.x + bobber.x) / 2) + s * s * bobber.x, k * k * end.y + 2 * k * s * sag + s * s * bobber.y, 1, 1); }
  sculpt("scene-bobber", 14, 18, (s) => { s.limb(7, 1, 1, 7, 5, 1, R.wood); s.ball(7, 10, 5, 5.4, R.red); s.shape(2, 10, 12, 16, (x, y) => ((x - 7) / 5) ** 2 + ((y - 10) / 5.4) ** 2 < 1, (x) => 0.95 - x / 40, R.white, { out: null }); }).draw(context, bobber.x - 7, bobber.y - 9);
}

function bobberAt(time) {
  const { tip } = ROD;
  if (time < 0.5) return null;
  if (time < 1.4) {
    const p = (time - 0.5) / 0.9;
    return { x: tip.x + (BOBBER.x - tip.x) * p, y: tip.y + (BOBBER.y - tip.y) * p - Math.sin(Math.PI * p) * 56 };
  }
  if (time < 2.6) return { x: BOBBER.x, y: BOBBER.y + Math.sin(time * 3) * 1 };
  if (time < 3.5) {
    // Puxões: a boia afunda e volta.
    const tug = Math.max(0, Math.sin((time - 2.6) * 18));
    return { x: BOBBER.x, y: BOBBER.y + tug * 7, taut: tug > 0.5 };
  }
  return null;
}

function markup() {
  return `<section id="kraken-cutscene" class="kraken-cutscene" role="dialog" aria-modal="true" aria-labelledby="kraken-scene-title">
    <canvas class="kraken-scene-view" width="${W}" height="${H}" aria-hidden="true"></canvas>
    <div class="captain-scene-bar is-top" aria-hidden="true"></div>
    <div class="captain-scene-bar is-bottom" aria-hidden="true"></div>
    <button id="kraken-scene-skip" class="captain-scene-skip" type="button">${text("campaign.cutsceneSkip")} <b aria-hidden="true">▶▶</b></button>
    <p id="kraken-scene-line" class="kraken-scene-line" aria-live="polite"></p>
    <div class="kraken-scene-card" aria-hidden="true"><small>${text("campaign.krakenSceneKicker")}</small><strong id="kraken-scene-title">${text("campaign.krakenName")}</strong><span>${text("campaign.krakenSceneSubtitle")}</span></div>
    <div class="kraken-scene-flash" aria-hidden="true"></div>
  </section>`;
}

/** Toca a cutscene e chama `onDone` no fim (ou ao pular). Devolve a função de limpeza. */
export function playKrakenIntroCutscene(root, onDone = () => {}) {
  root.insertAdjacentHTML("beforeend", markup());
  const scene = root.querySelector("#kraken-cutscene");
  const canvas = scene.querySelector(".kraken-scene-view");
  const line = scene.querySelector("#kraken-scene-line");
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let start = performance.now();
  let animation = 0;
  let finished = false;
  let lineIndex = -1;
  const played = new Set();
  const once = (key, action) => { if (!played.has(key)) { played.add(key); action(); } };

  const draw = (now) => {
    if (finished) return;
    const time = (now - start) / 1000;
    const shake = time > 3.4 && time < 6.6 && !reducedMotion ? Math.round(Math.sin(time * 50) * (time > HEAD_AT ? 2 : 1)) : 0;
    context.save();
    context.translate(shake, 0);
    paintSky(context, time, "night", HORIZON, { sunX: MOON });
    paintClouds(context, time, "night", 0.5);
    paintSea(context, time, "night", HORIZON, 0.35, { sunX: MOON });
    const headRise = clamp01((time - HEAD_AT) / 1.2);
    if (headRise > 0) drawHead(context, { head: { x: BOBBER.x, y: 132, rise: easeOut(headRise), sink: 0, hurt: 0, attack: 1 }, rage: 0 }, time, HERO, 176);
    drawBubbles(context, time, time < 2.6 ? 0.2 : time < 3.6 ? 1 : 0.6);
    for (const [index, tentacle] of TENTACLES.entries()) {
      const rise = clamp01((time - tentacle.at) / 0.6);
      if (rise <= 0) continue;
      if (rise < 1) once(`t${index}`, playSlamSound);
      drawTentacle(context, tentacle.x, 184 + index * 5, tentacle.height * easeOut(rise), time, tentacle.side, index);
    }
    drawShore(context, time);
    drawHero(context, time, time > 2.6 && time < 4.2);
    drawRodAndLine(context, bobberAt(time));
    context.restore();
    if (time > 0.5) once("cast", playThrowSound);
    if (time > HEAD_AT + 0.2) once("roar", playBossRoarSound);
    const current = LINES.reduce((found, entry, index) => (time >= entry.at ? index : found), -1);
    if (current !== lineIndex) {
      lineIndex = current;
      line.textContent = t(LINES[current].key);
    }
    scene.classList.toggle("show-card", time >= CARD_AT);
    scene.classList.toggle("is-flashing", time >= DURATION - 0.4);
    if (time >= DURATION) { end(); return; }
    animation = requestAnimationFrame(draw);
  };

  const cleanup = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(animation);
    window.removeEventListener("keydown", onKey, true);
    scene.remove();
  };
  const end = () => {
    if (finished) return;
    cleanup();
    onDone();
  };
  // Clique/Enter adianta para o cartão com o nome do chefe; se já está nele, começa a luta.
  const advance = () => {
    const time = (performance.now() - start) / 1000;
    if (time < CARD_AT) start = performance.now() - CARD_AT * 1000;
    else end();
  };
  const onKey = (event) => {
    if (event.code !== "Enter" && event.code !== "Space" && event.code !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.code === "Escape") end();
    else advance();
  };
  scene.querySelector("#kraken-scene-skip").addEventListener("click", (event) => { event.stopPropagation(); end(); });
  scene.addEventListener("click", advance);
  window.addEventListener("keydown", onKey, true);
  animation = requestAnimationFrame(draw);
  return cleanup;
}
