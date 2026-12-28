// Cutscene da viagem de navio entre a Ilha Elétrica e Ampéria, no continente.
// O navio consertado cruza o oceano: a terra de onde ele sai fica para trás e o
// destino aparece no horizonte. Termina num clarão que leva ao novo mapa.
// Pixel art num canvas pequeno, ampliado pelo CSS (mesmo estilo da cutscene do Kraken).
import { characterFor, drawCyborg } from "./identity.js";
import { drawCaptain } from "./forest-creatures.js";
import { pixelEllipse } from "./kraken-art.js";
import { text, t } from "./i18n/index.js";
import { playPickupSound, playThrowSound } from "./audio.js";

const W = 320;
const H = 180;
const HORIZON = 100;
const OUT = "#08111f";
const SHIP_X = 150;
const SHIP_Y = 132; // linha d'água do casco
const ARRIVE_AT = 4.6;
const CARD_AT = 6.9;
const DURATION = 9.2;

const VOYAGES = {
  city: {
    lines: [
      { at: 0, key: "campaign.voyageCityLine1" },
      { at: 3, key: "campaign.voyageCityLine2" },
      { at: 5.2, key: "campaign.voyageCityLine3" },
    ],
    kicker: "campaign.voyageDestination", title: "campaign.cityName", subtitle: "campaign.citySubtitle",
  },
  island: {
    lines: [
      { at: 0, key: "campaign.voyageIslandLine1" },
      { at: 3, key: "campaign.voyageIslandLine2" },
      { at: 5.2, key: "campaign.voyageIslandLine3" },
    ],
    kicker: "campaign.voyageDestination", title: "campaign.islandName", subtitle: "campaign.islandSubtitle",
  },
};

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
  const bands = ["#071233", "#0b1c4a", "#10285e", "#173a78", "#1f4f92", "#2a69ad", "#3a86c4"];
  bands.forEach((color, index) => px(context, color, 0, (index * HORIZON) / bands.length, W, HORIZON / bands.length + 1));
  for (let i = 0; i < 46; i += 1) {
    const y = hash(i, 2) * 50;
    px(context, Math.sin(time * 3 + i) > 0.7 ? "#ffffff" : "#8fb4ff", hash(i, 1) * W, y, 1, 1);
  }
  // Aurora elétrica no céu.
  for (let x = 0; x < W; x += 2) {
    const y = 24 + Math.sin(x * 0.03 + time * 0.8) * 8 + Math.sin(x * 0.011) * 6;
    px(context, x % 6 ? "#4ff3ff" : "#9ff6ff", x, y, 2, 1);
    context.globalAlpha = 0.35;
    px(context, "#4ff3ff", x, y + 1, 2, 5);
    context.globalAlpha = 1;
  }
}

function drawClouds(context, time, travel) {
  for (let i = 0; i < 5; i += 1) {
    const span = W + 120;
    const x = ((i * 83 - time * (6 + i * 2) * travel) % span + span) % span - 60;
    const y = 42 + i * 9;
    pixelEllipse(context, x, y, 22 + i * 3, 4, "#2a4f8a", 1);
    pixelEllipse(context, x + 8, y - 2, 12, 3, "#3d6aa8", 1);
  }
}

function drawSea(context, time, travel) {
  const bands = ["#0d4a86", "#0e5492", "#105e9e", "#1269aa", "#1574b6"];
  const height = H - HORIZON;
  bands.forEach((color, index) => px(context, color, 0, HORIZON + (index * height) / bands.length, W, height / bands.length + 1));
  px(context, "#6fd6ff", 0, HORIZON, W, 1);
  for (let row = 0; row < 14; row += 1) {
    const y = HORIZON + 4 + row * 6 + row * row * 0.1;
    const speed = (10 + row * 5) * travel;
    for (let i = 0; i < 6; i += 1) {
      const span = W + 40;
      const x = ((i * 61 + row * 29 - time * speed) % span + span) % span - 20;
      px(context, row < 5 ? "#2c7cbc" : "#47a0d8", x, y + Math.sin(time * 2 + i + row), 6 + row * 0.8, 1);
    }
  }
}

// Ilha Elétrica: morro verde-azulado com árvores de cristal e o farol do porto.
function drawIsland(context, x, time) {
  const base = HORIZON + 1;
  pixelEllipse(context, x, base, 74, 30, OUT, 2);
  pixelEllipse(context, x, base, 72, 28, "#1f6b5e", 2);
  pixelEllipse(context, x - 10, base - 6, 46, 20, "#2a8a6e", 2);
  pixelEllipse(context, x - 20, base - 12, 20, 8, "#3fae86", 2);
  for (let i = 0; i < 7; i += 1) {
    const tx = x - 50 + i * 15, ty = base - 10 - Math.sin(i * 0.9) * 8;
    pixelEllipse(context, tx, ty, 6, 6, OUT, 1);
    pixelEllipse(context, tx, ty, 5, 5, i % 2 ? "#2e86d6" : "#1b5fa8", 1);
  }
  px(context, OUT, x + 38, base - 34, 8, 34);
  px(context, "#e8eef8", x + 39, base - 33, 6, 33);
  px(context, "#ff4f6d", x + 39, base - 24, 6, 4);
  px(context, "#ff4f6d", x + 39, base - 12, 6, 4);
  const beam = Math.floor(time * 3) % 2;
  px(context, "#ffe14d", x + 39, base - 38, 6, 4);
  context.globalAlpha = 0.35;
  px(context, "#fff6b0", beam ? x + 45 : x - 25, base - 38, 30, 3);
  context.globalAlpha = 1;
  for (let i = -70; i < 70; i += 6) px(context, "#d8f4ff", x + i, base + Math.sin(time * 4 + i) * 0.8, 3, 1);
}

// Ampéria: arranha-céus de vidro azul com janelas acesas e a Torre Ampéria.
function drawCity(context, x, time) {
  const base = HORIZON + 1;
  const towers = [[-70, 26, 22], [-48, 44, 18], [-30, 34, 16], [-14, 62, 22], [8, 40, 18], [26, 52, 16], [42, 30, 20], [60, 44, 16]];
  px(context, "#1b3158", x - 84, base - 8, 168, 8);
  for (const [dx, height, width] of towers) {
    const left = x + dx;
    px(context, OUT, left - 1, base - height - 1, width + 2, height + 1);
    px(context, dx === -14 ? "#1a3f7a" : "#1d4a86", left, base - height, width, height);
    for (let wy = base - height + 4; wy < base - 4; wy += 5) {
      for (let wx = left + 2; wx < left + width - 2; wx += 4) {
        const v = hash(wx, wy);
        if (v > 0.35) px(context, v > 0.82 ? "#ffe14d" : "#9ff3ff", wx, wy, 2, 2);
      }
    }
    px(context, "#4ff3ff", left, base - height, 1, height);
  }
  // Torre Ampéria com o raio e a antena piscando.
  px(context, "#ffe14d", x - 14, base - 62, 22, 2);
  px(context, OUT, x - 4, base - 74, 2, 12);
  if (Math.floor(time * 2) % 2) px(context, "#ff4f6d", x - 5, base - 76, 4, 3);
  context.globalAlpha = 0.25;
  pixelEllipse(context, x, base - 20, 90, 30, "#4ff3ff", 2);
  context.globalAlpha = 1;
  for (let i = -84; i < 84; i += 5) px(context, i % 10 ? "#4ff3ff" : "#ffe14d", x + i, base + 1 + Math.sin(time * 3 + i) * 0.6, 2, 1);
}

function drawShip(context, time, facing) {
  const bob = Math.round(Math.sin(time * 2.2) * 1.5);
  const tilt = Math.sin(time * 1.6) * 0.02;
  context.save();
  context.translate(SHIP_X, SHIP_Y + bob);
  context.rotate(tilt);
  context.scale(facing, 1);
  // Casco: proa à direita.
  context.fillStyle = OUT;
  context.beginPath();
  context.moveTo(-64, -14); context.lineTo(58, -14); context.lineTo(74, -20); context.lineTo(60, 8); context.lineTo(-56, 8); context.lineTo(-66, -6);
  context.closePath(); context.fill();
  context.fillStyle = "#1d3a6e";
  context.beginPath();
  context.moveTo(-62, -12); context.lineTo(57, -12); context.lineTo(70, -17); context.lineTo(58, 6); context.lineTo(-55, 6); context.lineTo(-63, -6);
  context.closePath(); context.fill();
  px(context, "#ffe14d", -60, -9, 124, 2);
  px(context, "#0f2347", -56, 0, 114, 6);
  for (let x = -46; x < 50; x += 14) { px(context, OUT, x - 1, -6, 7, 6); px(context, "#7fe9ff", x, -5, 5, 4); }
  px(context, "#5f8fd6", -62, -14, 120, 2);
  // Cabine com janelas, timão e mastro com a bandeira do raio.
  px(context, OUT, -42, -36, 46, 23);
  px(context, "#2f5592", -40, -34, 42, 21);
  px(context, "#3e68ab", -40, -34, 42, 4);
  for (let x = -36; x < 0; x += 10) { px(context, OUT, x - 1, -27, 8, 7); px(context, "#9ff3ff", x, -26, 6, 5); }
  px(context, OUT, -26, -76, 3, 42);
  px(context, "#8aa0c0", -25, -76, 1, 42);
  const wave = Math.floor(time * 6) % 2;
  context.fillStyle = OUT;
  context.fillRect(-23, -76, 22 + wave, 13);
  context.fillStyle = "#ffe14d";
  context.fillRect(-22, -75, 20 + wave, 11);
  // Raio na bandeira.
  px(context, OUT, -11, -74, 3, 2); px(context, OUT, -13, -72, 3, 2); px(context, OUT, -16, -70, 8, 2); px(context, OUT, -12, -68, 3, 2); px(context, OUT, -14, -66, 3, 2);
  px(context, "#4ff3ff", -27, -79, 5, 3);
  // Núcleo de energia na popa soltando faíscas.
  pixelEllipse(context, -52, -18, 5, 5, OUT, 1);
  pixelEllipse(context, -52, -18, 4, 4, "#4ff3ff", 1);
  if (Math.floor(time * 10) % 3 === 0) px(context, "#ffffff", -54, -26, 2, 2);
  context.restore();
  // Personagens no convés (sempre de pé, sem espelhar o desenho).
  drawCaptain(context, SHIP_X + facing * 14, SHIP_Y + bob - 13, time);
  // drawCyborg desenha os pés 20 px abaixo do ponto dado.
  drawCyborg(context, SHIP_X + facing * 40, SHIP_Y + bob - 34, characterFor(0), { direction: facing > 0 ? "right" : "left", frame: Math.floor(time * 4), moving: false, mood: "idle" });
}

function drawWake(context, time, facing) {
  // Espuma na proa e esteira atrás do navio.
  const bow = SHIP_X + facing * 66;
  for (let i = 0; i < 6; i += 1) px(context, "#e6faff", bow + facing * (i * 3) - 2, SHIP_Y + 4 - i * 2 + Math.sin(time * 9 + i), 3, 2);
  for (let i = 0; i < 18; i += 1) {
    const back = SHIP_X - facing * (62 + i * 7 + ((time * 40) % 7));
    px(context, i % 3 ? "#bfeaff" : "#ffffff", back, SHIP_Y + 7 + Math.sin(time * 5 + i) * 1.5 + i * 0.4, 5, 1);
  }
}

function markup(voyage) {
  return `<section id="voyage-cutscene" class="kraken-cutscene voyage-cutscene" role="dialog" aria-modal="true" aria-labelledby="voyage-scene-title">
    <canvas class="kraken-scene-view" width="${W}" height="${H}" aria-hidden="true"></canvas>
    <div class="captain-scene-bar is-top" aria-hidden="true"></div>
    <div class="captain-scene-bar is-bottom" aria-hidden="true"></div>
    <button id="voyage-scene-skip" class="captain-scene-skip" type="button">${text("campaign.cutsceneSkip")} <b aria-hidden="true">▶▶</b></button>
    <p id="voyage-scene-line" class="kraken-scene-line" aria-live="polite"></p>
    <div class="kraken-scene-card voyage-scene-card" aria-hidden="true"><small>${text(voyage.kicker)}</small><strong id="voyage-scene-title">${text(voyage.title)}</strong><span>${text(voyage.subtitle)}</span></div>
    <div class="kraken-scene-flash" aria-hidden="true"></div>
  </section>`;
}

/**
 * Toca a viagem até `to` ("city" ou "island") e chama `onDone` no fim (ou ao pular).
 * Devolve a função de limpeza.
 */
export function playVoyageCutscene(root, to, onDone = () => {}) {
  const voyage = VOYAGES[to] || VOYAGES.city;
  root.insertAdjacentHTML("beforeend", markup(voyage));
  const scene = root.querySelector("#voyage-cutscene");
  const canvas = scene.querySelector(".kraken-scene-view");
  const line = scene.querySelector("#voyage-scene-line");
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  // Para a cidade o navio segue para a direita; de volta à ilha, para a esquerda.
  const facing = to === "island" ? -1 : 1;
  let start = performance.now();
  let animation = 0;
  let finished = false;
  let lineIndex = -1;
  const played = new Set();
  const once = (key, action) => { if (!played.has(key)) { played.add(key); action(); } };
  const drawOrigin = to === "island" ? drawCity : drawIsland;
  const drawDestination = to === "island" ? drawIsland : drawCity;

  const draw = (now) => {
    if (finished) return;
    const time = (now - start) / 1000;
    drawSky(context, time);
    drawClouds(context, time, facing);
    // A terra de partida sai pelas costas do navio; o destino sobe no horizonte à frente.
    const leave = easeOut(clamp01(time / 3.2));
    drawOrigin(context, W / 2 - facing * (60 + leave * 220), time);
    const arrive = easeOut(clamp01((time - ARRIVE_AT) / 3));
    if (arrive > 0) drawDestination(context, W / 2 + facing * (260 - arrive * 140), time);
    drawSea(context, time, facing);
    drawWake(context, time, facing);
    drawShip(context, time, facing);
    once("horn", playThrowSound);
    if (time > ARRIVE_AT) once("land", playPickupSound);
    const current = voyage.lines.reduce((found, entry, index) => (time >= entry.at ? index : found), -1);
    if (current !== lineIndex) {
      lineIndex = current;
      line.textContent = t(voyage.lines[current].key);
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
  // Clique/Enter adianta para o cartão do destino; se já está nele, desembarca.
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
  scene.querySelector("#voyage-scene-skip").addEventListener("click", (event) => { event.stopPropagation(); end(); });
  scene.addEventListener("click", advance);
  window.addEventListener("keydown", onKey, true);
  animation = requestAnimationFrame(draw);
  return cleanup;
}
