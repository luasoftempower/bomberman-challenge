// "A Cobertura do Magnata" do começo ao fim: a ameaça, o duelo de bombas, a fuga, a perseguição de drones, a queda, o
// Titã na praia, o resgate do Kraken e a festa em Ampéria. Quem perde uma parte recomeça dela, sem rever tudo.
import { createMatch, snapshot, applyPowerup } from "../shared/sim.js";
import { TICK_SECONDS } from "../shared/constants.js";
import { brand } from "./components/brand.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { settingsMenu } from "./settings-menu.js";
import { attr, t, text } from "./i18n/index.js";
import { createInputController } from "./input.js";
import { renderGame } from "./render.js";
import { SCIENTIST_FACE } from "./lab-art.js";
import { TROPHY_ICON, trophyPiece } from "./finale-art.js";
import { DUEL_ART } from "./finale-duel-art.js";
import { createDuelStage } from "./finale-duel-stage.js";
import { drawChaseFrame, warmChaseArt } from "./finale-chase-art.js";
import { FIELD, STEP, createChaseStage } from "./finale-chase-stage.js";
import { TITAN_ART } from "./finale-titan-art.js";
import { createTitanStage } from "./finale-titan-stage.js";
import { playFinaleScene } from "./finale-scenes.js";
import { questById } from "./city-guide-data.js";
import { applyEquippedAbilities, completeCityQuest, equippedAbilities, missionLives } from "./campaign-progress.js";
import {
  playAlertSound, playBombExplosionSound, playBossHitSound, playBossRoarSound, playDeathSound, playDroneShot, playGlitchPop, playLaserBeam, playPickupSound, playPowerUpSound,
  playPulseSound, playRecordFanfare, playShockSound, playSirenSound, playSlamSound, playSurgeSound, playThrowSound, playTickSound, playWindUpSound, setMenuMusicActive, startBattleTheme, stopMatchAudio,
} from "./audio.js";

export const FINALE_QUEST = "main-6";
/** O roteiro: cutscenes e lutas, na ordem. */
export const FINALE_ACTS = Object.freeze([
  { scene: "threat" }, { fight: "duel" }, { scene: "escape" }, { fight: "chase" }, { scene: "fall" }, { fight: "titan" }, { scene: "kraken" }, { scene: "ending" },
]);
const FIGHTS = {
  duel: { part: 1, title: "campaign.duelTitle", tips: ["campaign.duelTip1", "campaign.duelTip2", "campaign.duelTip3"], alt: "campaign.duelAlt", theme: "penthouse", art: DUEL_ART },
  chase: { part: 2, title: "campaign.chaseTitle", tips: [], alt: "campaign.chaseAlt" },
  titan: { part: 3, title: "campaign.titanTitle", tips: ["campaign.titanTip1", "campaign.titanTip2", "campaign.titanTip3"], alt: "campaign.titanAlt", theme: "titan", art: TITAN_ART },
};
/** São lutas de boss longas: cada parte começa com o máximo de vidas (3), mesmo sem ter comprado. */
const FINALE_LIVES = 3;
const FLY_KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "fire", KeyE: "pulse", KeyQ: "pulse" };

const steps = (part) => `<ol class="finale-steps" ${attr("aria-label", "campaign.finaleSteps")}>${["duel", "chase", "titan"].map((id, i) => `<li class="${i + 1 < part ? "is-done" : i + 1 === part ? "is-now" : ""}"><i aria-hidden="true">${i + 1}</i>${text(FIGHTS[id].title)}</li>`).join("")}</ol>`;
const header = (id) => `<header class="game-header campaign-game-header">${brand()}${settingsMenu()}<div class="campaign-game-name"><span>${text("campaign.finalePart", { n: FIGHTS[id].part })}</span><b>${text(FIGHTS[id].title)}</b></div><button class="campaign-phase-back" id="finale-back" type="button">← ${text("campaign.pierBackToCity")}</button></header>`;
const defeat = `<section id="finale-defeat" class="campaign-phase-result finale-defeat" role="alertdialog" aria-labelledby="finale-defeat-title" hidden><div><i>✦</i><h2 id="finale-defeat-title">${text("campaign.phaseDefeat")}</h2><p>${text("campaign.finaleRetryCopy")}</p><button id="finale-retry" type="button">${text("campaign.finaleRetry")}</button><button id="finale-quit" type="button">${text("campaign.pierBackToCity")}</button></div></section>`;
const canvasBox = (w, h, alt) => `<div class="arena-wrap campaign-port-arena"><canvas width="${w}" height="${h}" role="img" ${attr("aria-label", alt)}></canvas><div class="corner-mark top-left"></div><div class="corner-mark bottom-right"></div></div>`;
const dpad = (name) => `<div class="dpad">${["up", "left", "down", "right"].map((action, i) => `<button type="button" data-${name}="${action}" data-action="${action}" ${attr("aria-label", `controls.${action}`)}>${"↑←↓→"[i]}</button>`).join("")}</div>`;

function arenaMarkup(id) {
  const { tips, alt, part } = FIGHTS[id];
  return `<main class="game-shell campaign-battle campaign-battle-finale is-${id} match-live">${header(id)}
    <section class="game-layout">${canvasBox(520, 440, alt)}
      <aside class="match-sidebar campaign-battle-sidebar"><div class="panel-title"><span>${text("campaign.finaleSide")}</span><b>${part}/3</b></div>${steps(part)}<ul class="finale-tips">${tips.map((key) => `<li>${text(key)}</li>`).join("")}</ul></aside>
    </section>
    <div class="touch-controls campaign-battle-touch" ${attr("aria-label", "controls.touch")}>${dpad("move")}<button class="bomb-button" data-action="drop" ${attr("aria-label", "controls.drop")}>${text("controls.bomb")}</button></div>${defeat}</main>`;
}
function chaseMarkup() {
  return `<main class="game-shell campaign-battle campaign-battle-drone campaign-battle-finale is-chase match-live">${header("chase")}
    <section class="game-layout drone-layout">${canvasBox(FIELD.w, FIELD.h, "campaign.chaseAlt")}
      <div class="drone-panel">${steps(2)}<p class="drone-help"><span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> ${text("campaign.droneHelpFly")}</span><span><kbd>${text("campaign.droneKeySpace")}</kbd> ${text("campaign.droneHelpFire")}</span><span><kbd>E</kbd> ${text("campaign.droneHelpPulse")}</span></p></div>
    </section>
    <div class="touch-controls campaign-battle-touch" ${attr("aria-label", "controls.touch")}><div class="dpad">${["up", "left", "down", "right"].map((action, i) => `<button type="button" data-drone="${action}" data-action="${action}" ${attr("aria-label", `controls.${action}`)}>${"↑←↓→"[i]}</button>`).join("")}</div><div class="drone-touch-buttons"><button class="bomb-button drone-pulse-button" data-drone="pulse" type="button">${text("campaign.dronePulseButton")}</button><button class="bomb-button" data-drone="fire" type="button">${text("campaign.droneFireButton")}</button></div></div>${defeat}</main>`;
}
function rewardMarkup({ coins, reward }) {
  return `<main class="game-shell finale-reward-screen"><div class="finale-reward-trophy" aria-hidden="true"><i></i><canvas width="60" height="76"></canvas></div><section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner"><span class="arcade-item-flash">${text("campaign.questComplete")}</span><h2 id="arcade-item-title">${pixelSvg(TROPHY_ICON, "arcade-item-icon")}${text("campaign.finaleSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}</div>
    <article class="arcade-dialog"><div class="arcade-dialog-portrait" aria-hidden="true">${pixelSvg(SCIENTIST_FACE)}</div>
      <div class="arcade-dialog-body"><span class="arcade-dialog-label">${text("campaign.scientistName")}</span><p class="visually-hidden">${text("campaign.finaleRewardMessage")}</p><p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p><b class="arcade-dialog-clue">${text("campaign.finaleRewardClue")}</b></div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled><b aria-hidden="true">▶</b> <span>${text("campaign.pierBackToCity")}</span></button></article></section></main>`;
}

/** Começa a batalha final. `onReturn(won)` volta para a cidade. Devolve a função que encerra tudo. */
export function startFinale(root, onReturn, { act = 0 } = {}) {
  let index = act - 1, stopAct = () => {}, disposed = false, won = false;
  const cleanup = () => { if (disposed) return; disposed = true; stopAct(); stopMatchAudio(); };
  const back = () => { if (disposed) return; cleanup(); onReturn(won); };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const next = () => { if (disposed) return; stopAct(); stopAct = () => {}; index += 1; play(); };
  const play = () => {
    if (index >= FINALE_ACTS.length) { showReward(); return; }
    const { scene, fight } = FINALE_ACTS[index];
    if (scene) {
      stopMatchAudio();
      root.innerHTML = '<main class="game-shell finale-reward-screen"></main>';
      stopAct = playFinaleScene(root, scene, next);
    } else stopAct = fight === "chase" ? runChase() : runArena(fight);
  };

  /** Fim de uma luta: segue o roteiro ou oferece tentar a mesma parte de novo. */
  const settle = (outcome, signal) => {
    if (outcome === "win") { next(); return; }
    stopMatchAudio();
    const panel = root.querySelector("#finale-defeat");
    panel.hidden = false;
    panel.querySelector("#finale-retry").addEventListener("click", () => { stopAct(); play(); }, { signal, once: true });
    panel.querySelector("#finale-quit").addEventListener("click", back, { signal, once: true });
    panel.querySelector("#finale-retry").focus();
  };
  const listenBack = (signal) => {
    root.querySelector("#finale-back").addEventListener("click", back, { signal });
    window.addEventListener("keydown", (event) => { if (event.code === "Escape") { event.preventDefault(); back(); } }, { signal });
  };

  function runArena(id) {
    const { theme, art, title } = FIGHTS[id];
    root.innerHTML = arenaMarkup(id);
    const canvas = root.querySelector(".campaign-port-arena canvas"), controller = new AbortController(), { signal } = controller;
    const state = createMatch((Date.now() >>> 0) || 1, [{ id: "campaign-player", slot: 0, name: "Volt", kind: "human" }]);
    applyEquippedAbilities(state.players[0], { applyPower: (player, power) => applyPowerup(state, player, power) });
    Object.assign(state, { mapTheme: theme, mapId: "original", mapName: t(title) });
    const common = { lives: Math.max(FINALE_LIVES, missionLives()), onExplosion: playBombExplosionSound, onDeath: playDeathSound, onHit: playBossHitSound, onSlam: playSlamSound };
    const stage = id === "duel"
      ? createDuelStage(state, { ...common, onThrow: playThrowSound, onWind: playWindUpSound, onRage: () => { playBossRoarSound(); playShockSound(); }, onBeaten: playBossRoarSound })
      : createTitanStage(state, { ...common, onLaser: playLaserBeam, onMissile: playBombExplosionSound, onBreak: () => { playBossRoarSound(); playBombExplosionSound(); }, onReboot: () => { playSirenSound(); startBattleTheme("super"); }, onCannon: () => { playSurgeSound(); playAlertSound(); }, onClang: playTickSound });
    let input = { dx: 0, dy: 0, drop: false, detonate: false, special: false }, accumulator = 0, last = performance.now(), animation = 0, finished = false;
    const stopInput = createInputController((packet) => { input = { dx: packet.dx, dy: packet.dy, drop: packet.drop, detonate: packet.detonate, special: packet.special }; });
    const frame = (now) => {
      accumulator += Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      while (accumulator >= TICK_SECONDS && !finished) {
        accumulator -= TICK_SECONDS;
        const outcome = stage.tick(input);
        if (outcome) { finished = true; settle(outcome, signal); if (signal.aborted) return; }
      }
      renderGame(canvas, { ...snapshot(state), bossArt: art, bossView: stage.view() });
      stage.drawOverlay(canvas.getContext("2d"), canvas.width, canvas.height);
      animation = requestAnimationFrame(frame);
    };
    setMenuMusicActive(false);
    startBattleTheme(id === "titan" ? "super" : "classic");
    listenBack(signal);
    document.activeElement?.blur?.();
    animation = requestAnimationFrame(frame);
    if (import.meta.env?.DEV) window.__finale = { stage, state, settle: (outcome) => { finished = true; settle(outcome, signal); } };
    return () => { cancelAnimationFrame(animation); stopInput?.(); controller.abort(); };
  }

  function runChase() {
    root.innerHTML = chaseMarkup();
    const canvas = root.querySelector(".campaign-port-arena canvas"), context = canvas.getContext("2d"), controller = new AbortController(), { signal } = controller, sources = new Map();
    const stage = createChaseStage({
      lives: Math.max(FINALE_LIVES, missionLives()), abilities: equippedAbilities(), onShot: playDroneShot, onHit: playTickSound, onBoom: (type) => (["mine", "gunner", "boss"].includes(type) ? playBombExplosionSound() : playGlitchPop(1)), onHurt: playBossHitSound, onDeath: playDeathSound,
      onItem: playPickupSound, onPulse: playPulseSound, onEnemyShot: () => playGlitchPop(0), onBoss: () => { playAlertSound(); playBossRoarSound(); }, onLaser: playLaserBeam, onRam: playSirenSound, onRage: () => { playBossRoarSound(); playPowerUpSound(); }, onBossDown: playBossRoarSound,
    });
    let target = null, accumulator = 0, last = performance.now(), animation = 0, finished = false;
    const press = (action, source) => { if (!sources.has(action)) sources.set(action, new Set()); sources.get(action).add(source); }, release = (source) => { for (const held of sources.values()) held.delete(source); }, held = (action) => Boolean(sources.get(action)?.size);
    const readInput = () => {
      let dx = Number(held("right")) - Number(held("left")), dy = Number(held("down")) - Number(held("up"));
      if (target && !dx && !dy) { const { drone } = stage.view(), mx = target.x - drone.x, my = target.y - drone.y, far = Math.hypot(mx, my); if (far > 3) { const k = Math.min(1, far / 22) / far; dx = mx * k; dy = my * k; } }
      return { dx, dy, fire: held("fire") || Boolean(target), pulse: held("pulse") };
    };
    const frame = (now) => {
      accumulator += Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      while (accumulator >= STEP && !finished) {
        accumulator -= STEP;
        const outcome = stage.tick(readInput());
        if (outcome) { finished = true; settle(outcome, signal); if (signal.aborted) return; }
      }
      drawChaseFrame(context, stage.view(), now / 1000, { reducedMotion });
      animation = requestAnimationFrame(frame);
    };
    window.addEventListener("keydown", (event) => { const action = FLY_KEYS[event.code]; if (!action || finished || event.target.closest?.("[data-settings-menu], input, textarea, select")) return; event.preventDefault(); press(action, event.code); }, { signal });
    window.addEventListener("keyup", (event) => release(event.code), { signal });
    window.addEventListener("blur", () => { sources.clear(); target = null; }, { signal });
    root.querySelectorAll("[data-drone]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => { event.preventDefault(); button.setPointerCapture?.(event.pointerId); press(button.dataset.drone, `p${event.pointerId}`); }, { signal });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, (event) => release(`p${event.pointerId}`), { signal });
    });
    const follow = (event) => { const box = canvas.getBoundingClientRect(); target = { x: ((event.clientX - box.left) / box.width) * FIELD.w, y: ((event.clientY - box.top) / box.height) * FIELD.h }; };
    canvas.addEventListener("pointerdown", (event) => { event.preventDefault(); canvas.setPointerCapture?.(event.pointerId); follow(event); }, { signal });
    canvas.addEventListener("pointermove", (event) => { if (target) follow(event); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(type, () => { target = null; }, { signal });
    listenBack(signal);
    warmChaseArt();
    setMenuMusicActive(false);
    startBattleTheme("super");
    document.activeElement?.blur?.();
    last = performance.now();
    animation = requestAnimationFrame(frame);
    if (import.meta.env?.DEV) window.__finale = { stage, settle: (outcome) => { finished = true; settle(outcome, signal); } };
    return () => { cancelAnimationFrame(animation); controller.abort(); };
  }

  function showReward() {
    won = true;
    const { reward } = questById(FINALE_QUEST), coins = completeCityQuest(FINALE_QUEST), message = t("campaign.finaleRewardMessage");
    root.innerHTML = rewardMarkup({ coins, reward });
    trophyPiece.draw(root.querySelector(".finale-reward-trophy canvas").getContext("2d"), 0, 0);
    playRecordFanfare();
    const controller = new AbortController(), { signal } = controller, overlay = root.querySelector("#arcade-item-get"), typed = overlay.querySelector("#arcade-dialog-typed"), button = overlay.querySelector("#campaign-discovery-continue");
    let typing = 0;
    const finish = () => { if (!button.disabled) return; clearInterval(typing); typed.textContent = message; overlay.classList.add("is-ready"); button.disabled = false; button.focus(); };
    const timer = setTimeout(() => { overlay.classList.add("show-dialog"); if (reducedMotion) { finish(); return; } let i = 0; typing = setInterval(() => { i += 1; typed.textContent = message.slice(0, i); if (i >= message.length) finish(); }, 26); }, reducedMotion ? 0 : 1400);
    overlay.querySelector(".arcade-dialog").addEventListener("click", (event) => { if (!event.target.closest("button") && overlay.classList.contains("show-dialog")) finish(); }, { signal });
    window.addEventListener("keydown", (event) => { if (event.code === "Escape") { event.preventDefault(); back(); } else if (["Enter", "Space"].includes(event.code) && button.disabled && overlay.classList.contains("show-dialog")) { event.preventDefault(); finish(); } }, { signal });
    button.addEventListener("click", back, { signal, once: true });
    stopAct = () => { clearTimeout(timer); clearInterval(typing); controller.abort(); };
  }

  setMenuMusicActive(false);
  next();
  return cleanup;
}
