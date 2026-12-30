// A tela da missão "Entregas do Bairro": o jogo de nave (drone-stage.js) numa arena larga, a lista das cinco entregas
// e os controles. Aqui não valem as regras da arena de bombas: o voo tem teclado próprio, com diagonais.
import { brand } from "./components/brand.js";
import { pixelSvg } from "./components/pixel-icons.js";
import { settingsMenu } from "./settings-menu.js";
import { attr, t, text } from "./i18n/index.js";
import { faceOf } from "./people.js";
import { DELIVERIES, FIELD, STEP, createDroneStage } from "./drone-stage.js";
import { drawDroneFrame, warmDroneArt } from "./drone-art.js";
import { DRONE_QUEST, droneRewardMarkup } from "./city-courier.js";
import { questById } from "./city-guide-data.js";
import { completeCityQuest, equippedAbilities, missionLives } from "./campaign-progress.js";
import {
  playAlertSound, playBombExplosionSound, playBossHitSound, playBossRoarSound, playDeathSound, playDeliverySound, playDroneShot, playGlitchPop, playLaserBeam,
  playPickupSound, playPowerUpSound, playPulseSound, playShockSound, playTickSound, playWinSound, setMenuMusicActive, startBattleTheme, stopMatchAudio,
} from "./audio.js";

const KEYS = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  Space: "fire", KeyE: "pulse", KeyQ: "pulse",
};

function flightMarkup() {
  const stops = DELIVERIES.map(({ who }, i) => `<li id="drone-stop-${i}"><i aria-hidden="true">${pixelSvg(faceOf(who))}</i><span><b>${text(`campaign.villager.${who}.Name`)}</b><small></small></span></li>`).join("");
  const pad = ["up", "left", "down", "right"].map((action, i) => `<button data-drone="${action}" data-action="${action}" ${attr("aria-label", `controls.${action}`)}>${"↑←↓→"[i]}</button>`).join("");
  return `<main class="game-shell campaign-battle campaign-battle-drone match-live">
    <header class="game-header campaign-game-header">${brand()}${settingsMenu()}<div class="campaign-game-name"><span>${text("campaign.pierStageNumber")}</span><b>${text("campaign.droneBattleTitle")}</b></div><button class="campaign-phase-back" id="drone-back" type="button">← ${text("campaign.pierBackToCity")}</button></header>
    <section class="game-layout drone-layout">
      <div class="arena-wrap campaign-port-arena"><canvas width="${FIELD.w}" height="${FIELD.h}" role="img" ${attr("aria-label", "campaign.droneArenaAlt")}></canvas><div class="corner-mark top-left"></div><div class="corner-mark bottom-right"></div></div>
      <div class="drone-panel">
        <ol class="drone-stops" ${attr("aria-label", "campaign.droneStops")}>${stops}</ol>
        <p class="drone-help"><span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${text("campaign.droneHelpFly")}</span><span><kbd>${text("campaign.droneKeySpace")}</kbd> ${text("campaign.droneHelpFire")}</span><span><kbd>E</kbd> ${text("campaign.droneHelpPulse")}</span></p>
      </div>
      <p id="drone-status" class="visually-hidden" aria-live="polite"></p>
    </section>
    <div class="touch-controls campaign-battle-touch" ${attr("aria-label", "controls.touch")}><div class="dpad">${pad}</div><div class="drone-touch-buttons"><button class="bomb-button drone-pulse-button" data-drone="pulse" type="button">${text("campaign.dronePulseButton")}</button><button class="bomb-button" data-drone="fire" type="button">${text("campaign.droneFireButton")}</button></div></div>
    <section id="campaign-phase-result" class="campaign-phase-result" role="status" aria-live="assertive" hidden><div><i>✦</i><h2>${text("campaign.phaseDefeat")}</h2><p>${text("campaign.droneReturning")}</p></div></section>
  </main>`;
}

/** Começa o voo. `onReturn()` volta para a cidade. Devolve a função que encerra a tela. */
export function startDroneFlight(root, onReturn) {
  root.innerHTML = flightMarkup();
  const canvas = root.querySelector(".campaign-port-arena canvas"), context = canvas.getContext("2d");
  const status = root.querySelector("#drone-status"), stops = DELIVERIES.map((_, i) => root.querySelector(`#drone-stop-${i}`));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const controller = new AbortController(), { signal } = controller;
  const sources = new Map(); // ação → teclas e dedos que a seguram
  let target = null, accumulator = 0, last = performance.now(), animation = 0, timer = 0, typing = 0, disposed = false, finished = false, panelKey = "", finishTyping = null;

  const stage = createDroneStage({
    lives: missionLives(), abilities: equippedAbilities(),
    onShot: playDroneShot,
    onHit: playTickSound,
    onBoom: (type) => (["scrap", "mine", "lock", "cloud", "boss"].includes(type) ? playBombExplosionSound() : playGlitchPop(1)),
    onHurt: playBossHitSound,
    onDeath: playDeathSound,
    onItem: playPickupSound,
    onPulse: playPulseSound,
    onZap: playShockSound,
    onEnemyShot: () => playGlitchPop(0),
    onUnlock: playPowerUpSound,
    onDeliver: playDeliverySound,
    onBoss: () => { playAlertSound(); playBossRoarSound(); },
    onLaser: playLaserBeam,
    onBossDown: playBossRoarSound,
  });

  const back = () => { if (disposed) return; cleanup(); onReturn(); };

  const showReward = () => {
    const { reward } = questById(DRONE_QUEST), coins = completeCityQuest(DRONE_QUEST), key = coins ? "campaign.courierRewardMessage" : "campaign.courierReplayMessage";
    playWinSound();
    canvas.closest(".arena-wrap").insertAdjacentHTML("beforeend", droneRewardMarkup({ coins, reward }));
    const overlay = root.querySelector("#arcade-item-get"), typed = overlay.querySelector("#arcade-dialog-typed"), next = overlay.querySelector("#campaign-discovery-continue");
    const message = t(key, { coins: coins || reward });
    finishTyping = () => {
      if (!next.disabled) return;
      clearInterval(typing);
      typed.textContent = message;
      overlay.classList.add("is-ready");
      next.disabled = false;
      next.focus();
    };
    timer = window.setTimeout(() => {
      overlay.classList.add("show-dialog");
      if (reducedMotion) { finishTyping(); return; }
      let index = 0;
      typing = window.setInterval(() => { index += 1; typed.textContent = message.slice(0, index); if (index >= message.length) finishTyping(); }, 26);
    }, reducedMotion ? 0 : 1400);
    overlay.querySelector(".arcade-dialog").addEventListener("click", (event) => { if (!event.target.closest("button") && overlay.classList.contains("show-dialog")) finishTyping(); }, { signal });
    next.addEventListener("click", back, { once: true, signal });
  };

  const finish = (outcome) => {
    finished = true;
    if (outcome === "win") { showReward(); return; }
    root.querySelector("#campaign-phase-result").hidden = false;
    timer = window.setTimeout(back, 1900);
  };

  const readInput = () => {
    const held = (action) => Boolean(sources.get(action)?.size);
    let dx = Number(held("right")) - Number(held("left")), dy = Number(held("down")) - Number(held("up"));
    // Arrastando o dedo (ou o mouse) na tela, o drone vai atrás e atira sozinho.
    if (target && !dx && !dy) { const { drone } = stage.view(), mx = target.x - drone.x, my = target.y - drone.y, far = Math.hypot(mx, my); if (far > 3) { const k = Math.min(1, far / 22) / far; dx = mx * k; dy = my * k; } }
    return { dx, dy, fire: held("fire") || Boolean(target), pulse: held("pulse") };
  };

  const refreshPanel = (view) => {
    const key = `${view.leg}:${view.delivered}`;
    if (key === panelKey) return;
    panelKey = key;
    stops.forEach((stop, i) => {
      const done = i < view.delivered, now = !done && i === view.leg;
      stop.classList.toggle("is-done", done);
      stop.classList.toggle("is-now", now);
      stop.querySelector("small").textContent = t(done ? "campaign.droneStopDone" : now ? "campaign.droneStopNow" : "campaign.droneStopNext");
    });
    status.textContent = t("campaign.droneStatus", { count: view.delivered, total: DELIVERIES.length });
  };

  const frame = (now) => {
    if (disposed) return;
    accumulator += Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (finished) continue;
      const outcome = stage.tick(readInput());
      if (outcome) finish(outcome);
    }
    const view = stage.view();
    refreshPanel(view);
    drawDroneFrame(context, view, now / 1000, { reducedMotion });
    animation = requestAnimationFrame(frame);
  };

  const press = (action, source) => { if (!sources.has(action)) sources.set(action, new Set()); sources.get(action).add(source); };
  const release = (source) => { for (const held of sources.values()) held.delete(source); };
  const releaseAll = () => { sources.clear(); target = null; };
  window.addEventListener("keydown", (event) => {
    if (event.target.closest?.("[data-settings-menu], input, textarea, select")) return;
    if (event.code === "Escape") { event.preventDefault(); back(); return; }
    if (finished) {
      const dialog = root.querySelector("#arcade-item-get.show-dialog:not(.is-ready)");
      if (dialog && ["Enter", "Space"].includes(event.code)) { event.preventDefault(); finishTyping?.(); }
      return;
    }
    const action = KEYS[event.code];
    if (!action) return;
    event.preventDefault();
    press(action, event.code);
  }, { signal });
  window.addEventListener("keyup", (event) => release(event.code), { signal });
  window.addEventListener("blur", releaseAll, { signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) releaseAll(); }, { signal });
  root.querySelectorAll("[data-drone]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => { event.preventDefault(); button.setPointerCapture?.(event.pointerId); press(button.dataset.drone, `p${event.pointerId}`); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, (event) => release(`p${event.pointerId}`), { signal });
    button.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
  });
  const follow = (event) => { const box = canvas.getBoundingClientRect(); target = { x: ((event.clientX - box.left) / box.width) * FIELD.w, y: ((event.clientY - box.top) / box.height) * FIELD.h }; };
  canvas.addEventListener("pointerdown", (event) => { event.preventDefault(); canvas.setPointerCapture?.(event.pointerId); follow(event); }, { signal });
  canvas.addEventListener("pointermove", (event) => { if (target) follow(event); }, { signal });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(type, () => { target = null; }, { signal });
  root.querySelector("#drone-back").addEventListener("click", back, { signal });

  warmDroneArt();
  setMenuMusicActive(false);
  startBattleTheme("super");
  document.activeElement?.blur?.();
  last = performance.now();
  animation = requestAnimationFrame(frame);

  function cleanup() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(animation);
    clearTimeout(timer);
    clearInterval(typing);
    controller.abort();
    stopMatchAudio();
  }
  return cleanup;
}
