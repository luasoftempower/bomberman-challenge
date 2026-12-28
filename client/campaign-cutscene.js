import { attr, text, t } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { drawCaptainPortrait, PORTRAIT_HEIGHT, PORTRAIT_WIDTH } from "./captain-portrait.js";

const CAPTAIN_LINES = ["campaign.captainLine1", "campaign.captainLine2", "campaign.captainLine3"];
// Recorte da arena mostrado ao fundo (16:9); o CSS amplia em pixels grandes.
const VIEW_WIDTH = 320;
const VIEW_HEIGHT = 180;

function captainRescueMarkup() {
  return `<section id="captain-cutscene" class="captain-cutscene" role="dialog" aria-modal="true" aria-labelledby="captain-scene-name">
    <canvas class="captain-scene-view" width="${VIEW_WIDTH}" height="${VIEW_HEIGHT}" aria-hidden="true"></canvas>
    <div class="captain-scene-shade" aria-hidden="true"></div>
    <div class="captain-scene-bar is-top" aria-hidden="true"></div>
    <div class="captain-scene-bar is-bottom" aria-hidden="true"></div>
    <button id="captain-scene-skip" class="captain-scene-skip" type="button">${text("campaign.cutsceneSkip")} <b aria-hidden="true">▶▶</b></button>
    <canvas class="captain-scene-portrait" width="${PORTRAIT_WIDTH}" height="${PORTRAIT_HEIGHT}" role="img" ${attr("aria-label", "campaign.captainName")}></canvas>
    <div class="captain-scene-dialog">
      <strong id="captain-scene-name" class="captain-scene-name">${text("campaign.captainName")}</strong>
      <p id="captain-scene-line" class="visually-hidden" aria-live="polite"></p>
      <p class="captain-scene-text" aria-hidden="true"><span class="captain-scene-quote">「</span><span id="captain-scene-typed"></span><span class="captain-scene-quote is-close">」</span><i class="captain-scene-advance"></i></p>
    </div>
  </section>`;
}

/**
 * Cutscene da fase 2, no estilo dos RPGs táticos: a própria arena ao fundo,
 * ampliada, o retrato grande do capitão à direita e a fala embaixo.
 * O capitão agradece ao personagem e promete levá-lo de graça ao continente
 * se o navio for consertado. Avança com clique, Enter ou Espaço.
 * `arena` é o canvas da partida e `focus` o ponto (em pixels da arena) a enquadrar.
 * Devolve uma função de limpeza.
 */
export function playCaptainRescueCutscene(root, onDone = () => {}, { arena = null, focus = null } = {}) {
  root.insertAdjacentHTML("beforeend", captainRescueMarkup());
  const scene = root.querySelector("#captain-cutscene");
  const view = scene.querySelector(".captain-scene-view");
  const portrait = scene.querySelector(".captain-scene-portrait");
  const typed = scene.querySelector("#captain-scene-typed");
  const spoken = scene.querySelector("#captain-scene-line");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const viewContext = view.getContext("2d");
  const portraitContext = portrait.getContext("2d");
  viewContext.imageSmoothingEnabled = false;
  let line = -1;
  let typing = 0;
  let typingNow = false;
  let lineDone = false;
  let finished = false;
  let animation = 0;
  let lastPortraitKey = "";
  const startedAt = performance.now();

  const drawView = () => {
    if (!arena) return;
    // Recorte em volta do foco (capitão e personagem), preso às bordas da arena.
    const cropWidth = Math.min(arena.width, VIEW_WIDTH);
    const cropHeight = Math.min(arena.height, VIEW_HEIGHT);
    const centerX = focus?.x ?? arena.width / 2;
    const centerY = (focus?.y ?? arena.height / 2) + cropHeight * 0.12;
    const left = Math.max(0, Math.min(arena.width - cropWidth, Math.round(centerX - cropWidth / 2)));
    const top = Math.max(0, Math.min(arena.height - cropHeight, Math.round(centerY - cropHeight / 2)));
    viewContext.drawImage(arena, left, top, cropWidth, cropHeight, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  };

  const draw = (now) => {
    const time = reducedMotion ? 0 : (now - startedAt) / 1000;
    drawView();
    // Boca mexe enquanto o texto é digitado; pisca a cada ~3,5 s.
    const talk = typingNow && Math.floor(time * 9) % 2 === 0;
    const blink = !reducedMotion && time % 3.5 > 3.35;
    const smoke = Math.floor(time * 8);
    const key = `${talk}|${blink}|${smoke}`;
    if (key !== lastPortraitKey) {
      lastPortraitKey = key;
      drawCaptainPortrait(portraitContext, { talk, blink, time: smoke / 8 });
    }
    animation = requestAnimationFrame(draw);
  };

  const finishLine = () => {
    clearInterval(typing);
    typingNow = false;
    typed.textContent = t(CAPTAIN_LINES[line]);
    lineDone = true;
    scene.classList.add("is-ready");
  };

  const showLine = (index) => {
    line = index;
    lineDone = false;
    scene.classList.remove("is-ready");
    const message = t(CAPTAIN_LINES[index]);
    spoken.textContent = message;
    typed.textContent = "";
    if (reducedMotion) { finishLine(); return; }
    let chars = 0;
    typingNow = true;
    typing = window.setInterval(() => {
      chars += 1;
      typed.textContent = message.slice(0, chars);
      if (chars >= message.length) finishLine();
    }, 32);
  };

  const cleanup = () => {
    if (finished) return;
    finished = true;
    clearInterval(typing);
    cancelAnimationFrame(animation);
    window.removeEventListener("keydown", onKey, true);
    scene.remove();
  };
  const end = () => {
    if (finished) return;
    cleanup();
    onDone();
  };
  const advance = () => {
    if (finished || line < 0) return;
    if (!lineDone) { finishLine(); return; }
    if (line >= CAPTAIN_LINES.length - 1) { end(); return; }
    showLine(line + 1);
  };
  const onKey = (event) => {
    if (event.code !== "Enter" && event.code !== "Space") return;
    event.preventDefault();
    event.stopPropagation();
    advance();
  };

  const skip = scene.querySelector("#captain-scene-skip");
  skip.addEventListener("click", (event) => { event.stopPropagation(); end(); });
  scene.addEventListener("click", advance);
  window.addEventListener("keydown", onKey, true);
  animation = requestAnimationFrame(draw);
  // O retrato entra deslizando antes da primeira fala.
  const firstLineTimer = window.setTimeout(() => { if (!finished) showLine(0); }, reducedMotion ? 0 : 900);
  return () => { clearTimeout(firstLineTimer); cleanup(); };
}

// Fase 1: caixa de diálogo arcade sobre a própria arena, enquanto a mochila sai da água.
export function backpackRevealMarkup() {
  return `<section id="arcade-item-get" class="arcade-item-get" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.itemGet")}</span>
      <h2 id="arcade-item-title">${pixelSvg(PIXEL_ICONS.backpack, "arcade-item-icon")}${text("campaign.backpackName")}</h2>
      <small>${text("campaign.backpackAdded")}</small>
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait" aria-hidden="true">${pixelSvg(PIXEL_ICONS.hologram)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.hologramLabel")}</span>
        <p class="visually-hidden">${text("campaign.captainMessage")}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text("campaign.repairClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.continueFromDiscovery")} <b>▶</b></button>
    </article>
  </section>`;
}

// Fase 3: "ITEM OBTIDO" com a peça do navio e a vara de pescar, e a fala do capitão.
export function quarryRewardMarkup({ found = 2, total = 4 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.itemGet")}</span>
      <h2 id="arcade-item-title">${pixelSvg(PIXEL_ICONS.capacitor, "arcade-item-icon")}${text("campaign.capacitorName")}</h2>
      <h2>${pixelSvg(PIXEL_ICONS.rod, "arcade-item-icon")}${text("campaign.rodName")}</h2>
      <small>${text("campaign.partProgress", { found, total })}</small>
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait" aria-hidden="true">${pixelSvg(PIXEL_ICONS.hologram)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.captainName")}</span>
        <p class="visually-hidden">${text("campaign.quarryCaptainMessage")}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text("campaign.quarryClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.continueFromDiscovery")} <b>▶</b></button>
    </article>
  </section>`;
}

// Chefe: "ITEM OBTIDO" com a hélice e o timão que subiram do mar, e a fala do capitão.
export function krakenRewardMarkup({ found = 4, total = 4 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-kraken" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.itemGet")}</span>
      <h2 id="arcade-item-title">${pixelSvg(PIXEL_ICONS.propeller, "arcade-item-icon")}${text("campaign.propellerName")}</h2>
      <h2>${pixelSvg(PIXEL_ICONS.helm, "arcade-item-icon")}${text("campaign.helmName")}</h2>
      <small>${text("campaign.partProgress", { found, total })}</small>
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait" aria-hidden="true">${pixelSvg(PIXEL_ICONS.hologram)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.captainName")}</span>
        <p class="visually-hidden">${text("campaign.krakenCaptainMessage")}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text("campaign.krakenClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.continueFromDiscovery")} <b>▶</b></button>
    </article>
  </section>`;
}

export function shipPartDiscoveryMarkup({ found = 1, total = 4 } = {}) {
  return `<section id="campaign-part-cutscene" class="campaign-backpack-cutscene campaign-part-cutscene" role="dialog" aria-modal="true" aria-labelledby="part-scene-title">
    <div class="backpack-scene-stars" aria-hidden="true"></div>
    <div class="part-scene-leaves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="backpack-scene-copy"><span>${text("campaign.partKicker")}</span><h2 id="part-scene-title">${text("campaign.partTitle")}</h2><p>${text("campaign.partSubtitle")}</p></div>
    <div class="discovery-ship-part" aria-hidden="true">
      <svg viewBox="0 0 180 180" role="presentation">
        <ellipse cx="90" cy="160" rx="58" ry="10" fill="#0b1f1a" opacity=".6"/>
        <rect x="52" y="34" width="76" height="16" rx="4" fill="#5b4a2c" stroke="#ffd86c" stroke-width="4"/>
        <rect x="52" y="128" width="76" height="16" rx="4" fill="#5b4a2c" stroke="#ffd86c" stroke-width="4"/>
        <rect x="64" y="50" width="52" height="78" fill="#1c3b47" stroke="#9adff0" stroke-width="4"/>
        <path d="M64 60h52M64 72h52M64 84h52M64 96h52M64 108h52M64 120h52" stroke="#d98a3a" stroke-width="6"/>
        <path d="M64 60h52M64 84h52M64 108h52" stroke="#ffc472" stroke-width="2"/>
        <path d="M90 14v20M90 144v14" stroke="#9adff0" stroke-width="6" stroke-linecap="round"/>
        <path class="part-spark" d="M96 70l-14 22h12l-8 22 22-30h-12l8-14z" fill="#fff7a8" stroke="#74f6ef" stroke-width="2" stroke-linejoin="round"/>
      </svg>
      <span class="part-glow"></span>
    </div>
    <article class="captain-hologram part-hologram" aria-live="polite">
      <span class="hologram-label">${text("campaign.partHologramLabel")}</span>
      <h3>${text("campaign.partName")}</h3>
      <p>${text("campaign.partDescription")}</p>
      <b>▰ ${text("campaign.partProgress", { found, total })}</b>
    </article>
    <div class="discovery-reward">✦ <span>${text("campaign.partAdded")}</span></div>
    <button id="campaign-discovery-continue" class="discovery-continue" type="button" disabled ${attr("aria-label", "campaign.continueFromDiscovery")}>${text("campaign.continueFromDiscovery")} <b>→</b></button>
  </section>`;
}
