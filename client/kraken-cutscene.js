// Cutscene da pescaria: o personagem lança a linha nas bolhas, algo morde a isca
// e os tentáculos do Kraken Voltaico saem da água antes da luta começar.
// Cena em pixel art num canvas pequeno, ampliado pelo CSS. Pula com o botão,
// e Enter/Espaço/clique adiantam para o fim.
import { characterFor, drawCyborg } from "./identity.js";
import { pixelEllipse } from "./kraken-art.js";
import { text, t } from "./i18n/index.js";
import { playBossRoarSound, playSlamSound, playThrowSound } from "./audio.js";

const W = 320;
const H = 180;
const HORIZON = 62;
const OUTLINE = "#14061f";
const HERO = { x: 262, y: 122 };
const BOBBER = { x: 112, y: 118 };
const TENTACLES = [
  { x: 52, at: 3.5, height: 78, side: -1 },
  { x: 176, at: 3.85, height: 70, side: 1 },
  { x: 88, at: 4.2, height: 92, side: -1 },
  { x: 150, at: 4.5, height: 96, side: 1 },
];
const HEAD_AT = 5.2;
const CARD_AT = 6.4;
const DURATION = 8.6;
const LINES = [
  { at: 0, key: "campaign.krakenSceneLine1" },
  { at: 2.6, key: "campaign.krakenSceneLine2" },
  { at: 3.6, key: "campaign.krakenSceneLine3" },
];

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeOut = (p) => 1 - (1 - p) * (1 - p);
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function drawSky(context, time) {
  const bands = ["#060418", "#0b0a2a", "#12123c", "#1b1c52"];
  bands.forEach((color, index) => px(context, color, 0, (index * HORIZON) / bands.length, W, HORIZON / bands.length + 1));
  for (let i = 0; i < 40; i += 1) {
    const twinkle = Math.sin(time * 3 + i) > 0.6 ? "#ffffff" : "#8fa4ff";
    px(context, twinkle, hash(i, 1) * W, hash(i, 2) * (HORIZON - 8), 1, 1);
  }
  // Lua e o brilho dela na água.
  pixelEllipse(context, 58, 22, 11, 11, "#fff3c4", 1);
  pixelEllipse(context, 62, 19, 9, 9, "#0b0a2a", 1);
}

function drawSea(context, time) {
  const bands = ["#0a3a6a", "#0b4679", "#0d528a", "#105e98", "#136aa4"];
  const height = H - HORIZON;
  bands.forEach((color, index) => px(context, color, 0, HORIZON + (index * height) / bands.length, W, height / bands.length + 1));
  for (let row = 0; row < 16; row += 1) {
    const y = HORIZON + 3 + row * 7 + row * row * 0.12;
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 71 + row * 37 + time * (8 + row)) % (W + 30)) - 15;
      px(context, row < 5 ? "#2c74b0" : "#3a8fca", x, y + Math.sin(time * 2 + i + row) * 1, 6 + row * 0.6, 1);
    }
  }
  // Reflexo da lua.
  for (let i = 0; i < 6; i += 1) px(context, "#ffe9a6", 52 + Math.sin(time * 2 + i) * 3, HORIZON + 4 + i * 5, 12 - i, 1);
}

function drawShore(context) {
  // Rochas da costa onde o personagem está.
  context.fillStyle = "#1c2232";
  context.beginPath();
  context.moveTo(214, H);
  context.lineTo(222, 140);
  context.lineTo(236, 128);
  context.lineTo(258, 126);
  context.lineTo(290, 124);
  context.lineTo(W, 120);
  context.lineTo(W, H);
  context.closePath();
  context.fill();
  px(context, "#3a4560", 226, 132, 18, 3);
  px(context, "#3a4560", 246, 127, 40, 2);
  px(context, "#4a5670", 288, 123, 32, 2);
  for (let i = 0; i < 8; i += 1) px(context, "#2a3248", 230 + i * 11, 140 + (i % 3) * 9, 7, 4);
  // Espuma na base das rochas.
  for (let y = 140; y < H; y += 6) px(context, "#d8f4ff", 214 + (H - y) * 0.2 - 2, y, 4, 2);
}

function drawBubbles(context, time, intensity) {
  const count = Math.round(6 + intensity * 14);
  for (let i = 0; i < count; i += 1) {
    const p = (time * (0.8 + intensity) + i * 0.17) % 1;
    const x = BOBBER.x - 18 + hash(i, 4) * 36 + Math.sin(time * 4 + i) * 2;
    const y = BOBBER.y + 6 - p * 10;
    const size = hash(i, 7) > 0.6 ? 3 : 2;
    px(context, "#bfeaff", x, y, size, size);
    px(context, "#ffffff", x, y, 1, 1);
  }
}

function drawTentacle(context, x, baseY, height, time, side, id) {
  const count = 16;
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const s = i / (count - 1);
    points.push({ x: x + Math.sin(time * 3 + s * 3.5 + id) * 9 * s + side * 14 * s * s, y: baseY - height * s });
  }
  const radius = (i) => 9 - 6 * (i / (count - 1));
  for (let i = 0; i < count; i += 1) pixelEllipse(context, points[i].x, points[i].y, radius(i) + 1.5, radius(i) + 1.5, OUTLINE, 1);
  for (let i = 0; i < count; i += 1) pixelEllipse(context, points[i].x, points[i].y, radius(i), radius(i), "#7a2bb8", 1);
  for (let i = 0; i < count; i += 1) pixelEllipse(context, points[i].x - radius(i) * 0.3, points[i].y, radius(i) * 0.4, radius(i) * 0.6, "#a64fe0", 1);
  for (let i = 2; i < count - 2; i += 2) px(context, "#ffd0f0", points[i].x + radius(i) * 0.4 * -side, points[i].y, 2, 2);
  // Água escorrendo e espuma na base.
  for (let i = 0; i < 6; i += 1) px(context, "#e6faff", x - 12 + i * 5, baseY - 1 + Math.sin(time * 6 + i) * 1.5, 3, 2);
}

function drawHead(context, rise, time) {
  const cx = 112, waterline = 112;
  const cy = waterline + 40 - rise * 58 + Math.sin(time * 1.6) * 1.5;
  context.save();
  context.beginPath();
  context.rect(0, 0, W, waterline);
  context.clip();
  pixelEllipse(context, cx, cy, 42, 44, OUTLINE, 1);
  pixelEllipse(context, cx, cy, 40, 42, "#7a2bb8", 1);
  pixelEllipse(context, cx + 10, cy + 8, 26, 30, "#4f1880", 1);
  pixelEllipse(context, cx - 8, cy - 10, 28, 30, "#7a2bb8", 1);
  pixelEllipse(context, cx - 16, cy - 24, 10, 12, "#a64fe0", 1);
  const glow = 0.6 + Math.sin(time * 6) * 0.4;
  context.globalAlpha = glow;
  for (const [sx, sy, r] of [[-20, -14, 4], [18, -22, 3], [24, -4, 5], [-4, -34, 3]]) pixelEllipse(context, cx + sx, cy + sy, r, r, "#4ff3ff", 1);
  context.globalAlpha = 1;
  for (const side of [-1, 1]) {
    const ex = cx + side * 17, ey = cy + 10;
    pixelEllipse(context, ex, ey, 10, 8, OUTLINE, 1);
    pixelEllipse(context, ex, ey, 8.5, 6.5, "#ffe46b", 1);
    px(context, OUTLINE, ex - 1 + 3, ey - 5, 3, 10);
    context.fillStyle = "#4f1880";
    for (let i = 0; i < 12; i += 1) context.fillRect(Math.round(ex - 10 + i), Math.round(ey - 10 + (side < 0 ? i * 0.35 : (11 - i) * 0.35)), 1, 5);
  }
  context.restore();
  for (let i = -48; i < 48; i += 4) px(context, "#e6faff", cx + i, waterline - 2 + Math.sin(time * 5 + i * 0.2) * 1.2, 3, 2);
}

function drawHero(context, time, alert) {
  drawCyborg(context, HERO.x, HERO.y, characterFor(0), { direction: "left", frame: Math.floor(time * 4), moving: false, mood: "idle" });
  if (alert && Math.floor(time * 6) % 2 === 0) {
    px(context, OUTLINE, HERO.x - 4, HERO.y - 72, 8, 20);
    px(context, "#ffe14d", HERO.x - 2, HERO.y - 70, 4, 10);
    px(context, "#ffe14d", HERO.x - 2, HERO.y - 58, 4, 4);
  }
}

function drawRodAndLine(context, time, bobber) {
  const hand = { x: HERO.x - 10, y: HERO.y - 22 };
  const tip = { x: HERO.x - 34, y: HERO.y - 52 };
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.beginPath(); context.moveTo(hand.x, hand.y); context.lineTo(tip.x, tip.y); context.stroke();
  context.strokeStyle = "#8a5a2e";
  context.lineWidth = 1.5;
  context.beginPath(); context.moveTo(hand.x, hand.y); context.lineTo(tip.x, tip.y); context.stroke();
  if (!bobber) return;
  context.strokeStyle = "rgba(220,240,255,.8)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(tip.x, tip.y);
  context.quadraticCurveTo((tip.x + bobber.x) / 2, Math.max(tip.y, bobber.y) + (bobber.taut ? -4 : 14), bobber.x, bobber.y);
  context.stroke();
  px(context, OUTLINE, bobber.x - 3, bobber.y - 4, 6, 7);
  px(context, "#ff4f6d", bobber.x - 2, bobber.y - 3, 4, 3);
  px(context, "#ffffff", bobber.x - 2, bobber.y, 4, 2);
}

function bobberAt(time) {
  const tip = { x: HERO.x - 34, y: HERO.y - 52 };
  if (time < 0.5) return null;
  if (time < 1.4) {
    const p = (time - 0.5) / 0.9;
    return { x: tip.x + (BOBBER.x - tip.x) * p, y: tip.y + (BOBBER.y - tip.y) * p - Math.sin(Math.PI * p) * 40 };
  }
  if (time < 2.6) return { x: BOBBER.x, y: BOBBER.y + Math.sin(time * 3) * 1 };
  if (time < 3.5) {
    // Puxões: a boia afunda e volta.
    const tug = Math.max(0, Math.sin((time - 2.6) * 18));
    return { x: BOBBER.x, y: BOBBER.y + tug * 5, taut: tug > 0.5 };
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
    drawSky(context, time);
    drawSea(context, time);
    const headRise = clamp01((time - HEAD_AT) / 1.2);
    if (headRise > 0) drawHead(context, easeOut(headRise), time);
    drawBubbles(context, time, time < 2.6 ? 0.2 : time < 3.6 ? 1 : 0.6);
    for (const [index, tentacle] of TENTACLES.entries()) {
      const rise = clamp01((time - tentacle.at) / 0.6);
      if (rise <= 0) continue;
      if (rise < 1) once(`t${index}`, playSlamSound);
      drawTentacle(context, tentacle.x, 116 + index * 3, tentacle.height * easeOut(rise), time, tentacle.side, index);
    }
    drawShore(context);
    drawHero(context, time, time > 2.6 && time < 4.2);
    drawRodAndLine(context, time, bobberAt(time));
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
