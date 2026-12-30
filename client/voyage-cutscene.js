// Cutscene da viagem de navio entre a Ilha Elétrica e Ampéria, no continente.
// O navio consertado cruza o oceano: a terra de onde ele sai fica para trás e o
// destino aparece no horizonte. Termina num clarão que leva ao novo mapa.
// Pixel art num canvas pequeno, ampliado pelo CSS (mesmo estilo da cutscene do Kraken).
import { SCENE_HEIGHT as H, SCENE_WIDTH as W, paintCity, paintClouds, paintIsland, paintSea, paintShip, paintSky, paintWake } from "./voyage-art.js";
import { text, t } from "./i18n/index.js";
import { playPickupSound, playThrowSound } from "./audio.js";

const HORIZON = 150;
const SHIP_Y = 222; // linha d'água do casco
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

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeOut = (p) => 1 - (1 - p) * (1 - p);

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
  const paintOrigin = to === "island" ? paintCity : paintIsland;
  const paintDestination = to === "island" ? paintIsland : paintCity;
  const sunX = facing > 0 ? 424 : 56, shipX = W / 2 - facing * 20;

  const draw = (now) => {
    if (finished) return;
    const time = (now - start) / 1000;
    paintSky(context, time, "dusk", HORIZON, { sunX });
    paintClouds(context, time, "dusk", facing);
    paintSea(context, time, "dusk", HORIZON, facing, { sunX });
    // A terra de partida sai pelas costas do navio; o destino sobe no horizonte à frente.
    const leave = easeOut(clamp01(time / 3.2));
    if (leave < 1) paintOrigin(context, W / 2 - facing * (90 + leave * 330), HORIZON, time);
    const arrive = easeOut(clamp01((time - ARRIVE_AT) / 3));
    if (arrive > 0) paintDestination(context, W / 2 + facing * (420 - arrive * 285), HORIZON, time);
    paintShip(context, shipX, SHIP_Y, time, facing);
    paintWake(context, shipX, SHIP_Y, time, facing);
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
