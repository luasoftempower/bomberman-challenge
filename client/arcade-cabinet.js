// A máquina VOLT BLASTER do Fliperama Volt, de perto: a tela inteira vira o gabinete
// (letreiro iluminado, tela de tubo com linhas de varredura e curvatura, painel com
// joystick e botões que se mexem junto com o jogador, portinha da ficha).
// Fluxo da máquina: INSIRA A FICHA → CRÉDITO 01 / APERTE START → jogo → GAME OVER →
// iniciais (se entrou na tabela) → tabela de recordes → volta para o salão.
import { createMatch, snapshot } from "../shared/sim.js";
import { TICK_SECONDS } from "../shared/constants.js";
import { createInputController } from "./input.js";
import { renderGame } from "./render.js";
import { brand } from "./components/brand.js";
import { settingsMenu } from "./settings-menu.js";
import { attr, t, text } from "./i18n/index.js";
import { createArcadeStage } from "./arcade-stage.js";
import {
  drawArcadeHud, drawArcadeLogo, drawArcadeStarfield, drawArcadeText, drawHighScores, drawToken, ARCADE_COLORS as C,
} from "./arcade-art.js";
import { ARCADE_RECORD } from "./city-guide-data.js";
import { arcadeHighScores, getCampaignProgress, saveArcadeScore, useArcadeToken } from "./campaign-progress.js";
import {
  playArcadeBlip, playBombExplosionSound, playCoinSound, playDeathSound, playGlitchPop, playPickupSound, playRecordFanfare,
  setArcadeMusicTempo, startArcadeMusic, stopArcadeMusic, stopMatchAudio,
} from "./audio.js";

const WIDTH = 520;
const HEIGHT = 440;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const STICK_KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };

function cabinetMarkup() {
  const bulbs = Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
  return `<main class="campaign-screen arcade-cabinet-screen">
    <div class="arcade-room-glow" aria-hidden="true"></div>
    <header class="campaign-header">${brand()}<div class="campaign-header-tools">${settingsMenu()}<button class="campaign-back" id="cabinet-exit" type="button">← <span>${text("campaign.cabinetLeave")}</span></button></div></header>
    <section class="arcade-cabinet" ${attr("aria-label", "campaign.cabinetAlt")}>
      <div class="cab-marquee">
        <div class="cab-bulbs cab-bulbs-top" aria-hidden="true">${bulbs}</div>
        <h1><span>VOLT</span><b aria-hidden="true">ϟ</b><span>BLASTER</span></h1>
        <small>${text("campaign.cabinetMaker")}</small>
        <div class="cab-bulbs cab-bulbs-bottom" aria-hidden="true">${bulbs}</div>
      </div>
      <div class="cab-body">
        <div class="cab-side cab-side-left" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="cab-bezel">
          <div class="cab-bezel-top" aria-hidden="true"><span>1 PLAYER</span><span>★ ${text("campaign.cabinetOneToken")} ★</span><span>2 PLAYERS</span></div>
          <div class="cab-crt is-off" id="cab-crt">
            <canvas id="cabinet-canvas" width="${WIDTH}" height="${HEIGHT}" role="img" ${attr("aria-label", "campaign.cabinetScreen")}></canvas>
            <i class="crt-scan" aria-hidden="true"></i><i class="crt-mask" aria-hidden="true"></i><i class="crt-glare" aria-hidden="true"></i>
          </div>
          <p id="cabinet-status" class="visually-hidden" aria-live="polite"></p>
        </div>
        <div class="cab-side cab-side-right" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>
      <div class="cab-panel">
        <div class="cab-stick" id="cab-stick" aria-hidden="true"><span class="cab-stick-base"></span><span class="cab-stick-shaft"><b></b></span></div>
        <div class="cab-instructions"><p>${text("campaign.cabinetHowMove")}</p><p>${text("campaign.cabinetHowBomb")}</p></div>
        <div class="cab-buttons" aria-hidden="true">
          <span class="cab-button cab-button-a" id="cab-button-a"><b></b><small>${text("campaign.cabinetButtonBomb")}</small></span>
          <span class="cab-button cab-button-start" id="cab-button-start"><b></b><small>START</small></span>
        </div>
        <button class="cab-coin-door" id="cab-coin-door" type="button" ${attr("aria-label", "campaign.cabinetInsert")}><span class="cab-slot"><i></i></span><span class="cab-slot"><i></i></span><small>${text("campaign.cabinetCoinDoor")}</small><em id="cab-token-count"></em></button>
      </div>
    </section>
    <div class="touch-controls arcade-touch" ${attr("aria-label", "controls.touch")}><div class="dpad"><button data-action="up" ${attr("aria-label", "controls.up")}>↑</button><button data-action="left" ${attr("aria-label", "controls.left")}>←</button><button data-action="down" ${attr("aria-label", "controls.down")}>↓</button><button data-action="right" ${attr("aria-label", "controls.right")}>→</button></div><button class="bomb-button" data-action="drop" ${attr("aria-label", "controls.drop")}>${text("controls.bomb")}</button><button class="arcade-start-touch" id="cab-start-touch" type="button">START</button></div>
  </main>`;
}

/**
 * Abre a máquina. `onExit({ played, score, recordBroken })` volta para o salão.
 * A ficha só é gasta quando o jogador a põe na máquina.
 */
export function openArcadeCabinet(root, { onExit = () => {} } = {}) {
  root.innerHTML = cabinetMarkup();
  const canvas = root.querySelector("#cabinet-canvas");
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  const crt = root.querySelector("#cab-crt");
  const stick = root.querySelector("#cab-stick");
  const buttonA = root.querySelector("#cab-button-a");
  const buttonStart = root.querySelector("#cab-button-start");
  const coinDoor = root.querySelector("#cab-coin-door");
  const tokenCount = root.querySelector("#cab-token-count");
  const status = root.querySelector("#cabinet-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const controller = new AbortController();
  const held = new Set();

  // Tela atual da máquina: insert → credit → game → initials → table.
  let screen = "insert";
  let screenTime = 0;
  let coinDrop = null; // animação da ficha caindo
  let state = null;
  let stage = null;
  let localInput = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
  let stopInput = null;
  let accumulator = 0;
  let lastTime = performance.now();
  let animation = 0;
  let disposed = false;
  let played = false;
  let finalScore = 0;
  let recordBroken = false;
  let hurryMusic = false;
  const playerName = (localStorage.getItem("blast-name") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const initials = { letters: [...(playerName + "AAA").slice(0, 3)], index: 0, done: false };
  let highlight = -1;

  const say = (key, params) => { status.textContent = t(key, params); };
  const setScreen = (name) => { screen = name; screenTime = 0; };
  const refreshTokens = () => {
    const tokens = getCampaignProgress().arcadeTokens;
    tokenCount.textContent = t("campaign.cabinetTokensLeft", { count: tokens });
    coinDoor.classList.toggle("is-ready", screen === "insert" && tokens > 0);
  };
  const labels = () => ({
    time: t("campaign.arcadeTime"), round: t("campaign.arcadeRound"), ready: t("campaign.arcadeReady"), go: t("campaign.arcadeGo"),
    miss: t("campaign.arcadeMiss"), over: "GAME OVER", timeUp: t("campaign.arcadeTimeUp"), hurry: t("campaign.arcadeHurry"),
    clear: t("campaign.arcadeClear"), timeBonus: t("campaign.arcadeTimeBonus"), roundBonus: t("campaign.arcadeRoundBonus"),
    nextRound: t("campaign.arcadeNextRound"), newRecord: t("campaign.arcadeNewRecord"), recordSub: t("campaign.arcadeRecordSub"),
    recordTarget: t("campaign.arcadeTarget", { score: String(ARCADE_RECORD).padStart(6, "0") }), chain: t("campaign.arcadeChain"),
  });

  const insertToken = () => {
    if (screen !== "insert" || coinDrop) return;
    if (!useArcadeToken()) {
      say("campaign.cabinetNoToken");
      coinDoor.classList.remove("is-denied");
      void coinDoor.offsetWidth;
      coinDoor.classList.add("is-denied");
      return;
    }
    coinDrop = { time: 0 };
    coinDoor.classList.add("is-inserting");
    playCoinSound();
    refreshTokens();
  };

  const startGame = () => {
    if (screen !== "credit") return;
    playArcadeBlip(true);
    state = createMatch((Date.now() ^ Math.floor(Math.random() * 0xffffffff) || 1) >>> 0, [
      { id: "arcade-player", slot: 0, name: "1UP", kind: "human" },
    ]);
    state.mapTheme = "arcade";
    state.mapId = "original";
    stage = createArcadeStage(state, {
      record: ARCADE_RECORD,
      onExplosion: playBombExplosionSound,
      onDeath: playDeathSound,
      onKill: (chain) => playGlitchPop(chain),
      onPickup: playPickupSound,
      onExtraLife: () => playArcadeBlip(true),
      onRecord: () => { recordBroken = true; playRecordFanfare(); say("campaign.arcadeNewRecord"); },
      onRoundClear: () => playPickupSound(),
    });
    played = true;
    startArcadeMusic();
    stopInput = createInputController((packet) => {
      localInput = { dx: packet.dx, dy: packet.dy, drop: packet.drop, detonate: packet.detonate, special: packet.special };
    });
    accumulator = 0;
    setScreen("game");
    say("campaign.cabinetPlaying");
  };

  const gameOver = () => {
    stopInput?.();
    stopInput = null;
    stopArcadeMusic();
    finalScore = stage.score;
    const best = getCampaignProgress().arcadeBest;
    const table = arcadeHighScores();
    // Entra nas iniciais quem passou da própria melhor marca e cabe no top 5.
    if (finalScore > best && finalScore > (table[4]?.score ?? 0)) {
      setScreen("initials");
      say("campaign.arcadeEnterInitials");
    } else {
      saveArcadeScore(finalScore);
      highlight = -1;
      setScreen("table");
    }
  };

  const confirmInitials = () => {
    saveArcadeScore(finalScore, initials.letters.join(""));
    highlight = arcadeHighScores().findIndex((entry) => entry.mine);
    playArcadeBlip(true);
    setScreen("table");
  };

  const exit = () => {
    if (disposed) return;
    // Saiu no meio da partida: a pontuação até ali ainda conta.
    if (screen === "game" && stage) saveArcadeScore(stage.score);
    const result = { played, score: stage ? stage.score : 0, recordBroken: Boolean(stage?.recordBroken) || recordBroken };
    cleanup();
    onExit(result);
  };

  // ---------------------------------------------------------------- desenho das telas

  const drawInsert = (time) => {
    drawArcadeStarfield(context, WIDTH, HEIGHT, time);
    drawArcadeLogo(context, WIDTH, 92, time);
    // Alterna entre a tabela de recordes e as instruções, como no modo de demonstração.
    const page = Math.floor(time / 5) % 2;
    if (page === 0) drawHighScores(context, WIDTH, 196, arcadeHighScores(), time, { title: t("campaign.arcadeHighScores") });
    else {
      drawArcadeText(context, t("campaign.arcadeHowTitle"), WIDTH / 2, 200, { size: 13, color: C.yellow });
      drawArcadeText(context, t("campaign.arcadeHow1"), WIDTH / 2, 232, { size: 9, color: C.white });
      drawArcadeText(context, t("campaign.arcadeHow2"), WIDTH / 2, 254, { size: 9, color: C.white });
      drawArcadeText(context, t("campaign.arcadeHow3"), WIDTH / 2, 276, { size: 9, color: C.white });
      drawArcadeText(context, t("campaign.arcadeHow4"), WIDTH / 2, 298, { size: 9, color: C.cyan });
    }
    if (coinDrop) {
      // A ficha gira e cai para dentro da entrada (embaixo da tela).
      const fall = Math.min(1, coinDrop.time / 0.7);
      drawToken(context, WIDTH / 2, 330 + fall * fall * 130, time * 2, 4);
    } else if (Math.floor(time * 2) % 2) {
      drawArcadeText(context, t("campaign.arcadeInsert"), WIDTH / 2, 370, { size: 16, color: C.yellow });
    }
    const tokens = getCampaignProgress().arcadeTokens;
    drawArcadeText(context, t("campaign.arcadeTokensHeld", { count: tokens }), WIDTH / 2, 404, { size: 9, color: tokens ? C.green : C.red });
    drawArcadeText(context, "© 1987 VOLT GAMES", WIDTH / 2, 426, { size: 8, color: C.grey });
  };

  const drawCredit = (time) => {
    drawArcadeStarfield(context, WIDTH, HEIGHT, time);
    drawArcadeLogo(context, WIDTH, 110, time);
    drawArcadeText(context, "CREDIT 01", WIDTH / 2, 230, { size: 14, color: C.green });
    if (Math.floor(time * 3) % 2) drawArcadeText(context, t("campaign.arcadePressStart"), WIDTH / 2, 280, { size: 16, color: C.white });
    drawArcadeText(context, t("campaign.arcadeBeat", { score: ARCADE_RECORD }), WIDTH / 2, 330, { size: 10, color: C.pink });
    drawArcadeText(context, "© 1987 VOLT GAMES", WIDTH / 2, 426, { size: 8, color: C.grey });
  };

  const drawInitials = (time) => {
    drawArcadeStarfield(context, WIDTH, HEIGHT, time * 0.5);
    drawArcadeText(context, t("campaign.arcadeCongrats"), WIDTH / 2, 70, { size: 16, color: recordBroken ? C.green : C.yellow });
    drawArcadeText(context, String(finalScore).padStart(6, "0"), WIDTH / 2, 112, { size: 26, color: C.white });
    drawArcadeText(context, t("campaign.arcadeEnterInitials"), WIDTH / 2, 160, { size: 12, color: C.cyan });
    initials.letters.forEach((letter, index) => {
      const x = WIDTH / 2 - 70 + index * 70;
      const active = index === initials.index;
      context.fillStyle = active ? "#1d1550" : "#0b0820";
      context.fillRect(x - 24, 196, 48, 60);
      context.fillStyle = active ? C.yellow : C.purple;
      context.fillRect(x - 24, 254, 48, 4);
      if (!active || Math.floor(time * 4) % 2) drawArcadeText(context, letter, x, 226, { size: 32, color: active ? C.yellow : C.white });
      if (active) {
        drawArcadeText(context, "▲", x, 184, { size: 10, color: C.pink });
        drawArcadeText(context, "▼", x, 272, { size: 10, color: C.pink });
      }
    });
    drawArcadeText(context, t("campaign.arcadeInitialsHelp"), WIDTH / 2, 320, { size: 9, color: C.grey });
  };

  const drawTable = (time) => {
    drawArcadeStarfield(context, WIDTH, HEIGHT, time * 0.6);
    drawArcadeText(context, "GAME OVER", WIDTH / 2, 60, { size: 26, color: C.red });
    drawArcadeText(context, t("campaign.arcadeYourScore", { score: String(finalScore).padStart(6, "0") }), WIDTH / 2, 100, { size: 11, color: C.white });
    drawHighScores(context, WIDTH, 146, arcadeHighScores(), time, { title: t("campaign.arcadeHighScores"), highlight });
    const verdict = recordBroken ? "campaign.arcadeVerdictWin" : "campaign.arcadeVerdictLose";
    drawArcadeText(context, t(verdict), WIDTH / 2, 320, { size: 12, color: recordBroken ? C.green : C.orange });
    if (screenTime > 1.5 && Math.floor(time * 2) % 2) drawArcadeText(context, t("campaign.arcadePressContinue"), WIDTH / 2, 380, { size: 11, color: C.yellow });
  };

  const drawGame = (now) => {
    renderGame(canvas, { ...snapshot(state), arcadeStage: stage.view() });
    drawArcadeHud(context, WIDTH, HEIGHT, stage.view(), now / 1000, labels());
  };

  // ---------------------------------------------------------------- laço

  const frame = (now) => {
    if (disposed) return;
    const elapsed = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    screenTime += elapsed;
    const time = now / 1000;
    if (screen === "game") {
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= TICK_SECONDS && steps < 5) {
        const outcome = stage.tick({ ...localInput });
        accumulator -= TICK_SECONDS;
        steps += 1;
        if (outcome === "over") { gameOver(); break; }
      }
      if (screen === "game") {
        const hurry = stage.phase === "playing" && stage.timeLeft <= 15;
        if (hurry !== hurryMusic) { hurryMusic = hurry; setArcadeMusicTempo(hurry ? 1.35 : 1); }
        drawGame(now);
      }
    }
    if (screen === "insert") {
      if (coinDrop) {
        coinDrop.time += elapsed;
        if (coinDrop.time > 0.9) {
          coinDrop = null;
          coinDoor.classList.remove("is-inserting");
          setScreen("credit");
          refreshTokens();
          say("campaign.arcadePressStart");
        }
      }
      drawInsert(time);
    } else if (screen === "credit") drawCredit(time);
    else if (screen === "initials") drawInitials(time);
    else if (screen === "table") drawTable(time);
    animation = requestAnimationFrame(frame);
  };

  // Joystick e botões do painel acompanham o teclado (e o toque).
  const updateStick = () => {
    const dirs = [...held].map((code) => STICK_KEYS[code]).filter(Boolean);
    const dx = Number(dirs.includes("right")) - Number(dirs.includes("left"));
    const dy = Number(dirs.includes("down")) - Number(dirs.includes("up"));
    stick.style.setProperty("--dx", String(dx));
    stick.style.setProperty("--dy", String(dy));
    stick.classList.toggle("is-tilted", Boolean(dx || dy));
  };

  const pressStartAction = () => {
    if (screen === "insert") insertToken();
    else if (screen === "credit") startGame();
    else if (screen === "initials") {
      if (initials.index < 2) { initials.index += 1; playArcadeBlip(); } else confirmInitials();
    } else if (screen === "table" && screenTime > 1.5) exit();
  };

  window.addEventListener("keydown", (event) => {
    if (event.target.closest?.("input,textarea,select,[contenteditable='true']")) return;
    if (event.code === "Escape") { event.preventDefault(); exit(); return; }
    held.add(event.code);
    updateStick();
    if (event.code === "Space") buttonA.classList.add("is-pressed");
    if (event.code === "Enter") buttonStart.classList.add("is-pressed");
    if (screen === "game") return;
    if (screen === "initials") {
      const letter = LETTERS.indexOf(initials.letters[initials.index]);
      if (["ArrowUp", "KeyW"].includes(event.code)) { initials.letters[initials.index] = LETTERS[(letter + 1) % LETTERS.length]; playArcadeBlip(); event.preventDefault(); return; }
      if (["ArrowDown", "KeyS"].includes(event.code)) { initials.letters[initials.index] = LETTERS[(letter - 1 + LETTERS.length) % LETTERS.length]; playArcadeBlip(); event.preventDefault(); return; }
      if (["ArrowLeft", "KeyA"].includes(event.code)) { initials.index = Math.max(0, initials.index - 1); playArcadeBlip(); event.preventDefault(); return; }
      if (["ArrowRight", "KeyD"].includes(event.code) && initials.index < 2) { initials.index += 1; playArcadeBlip(); event.preventDefault(); return; }
    }
    if (["Enter", "Space", "KeyE"].includes(event.code)) { event.preventDefault(); pressStartAction(); }
  }, { signal: controller.signal });
  window.addEventListener("keyup", (event) => {
    held.delete(event.code);
    updateStick();
    if (event.code === "Space") buttonA.classList.remove("is-pressed");
    if (event.code === "Enter") buttonStart.classList.remove("is-pressed");
  }, { signal: controller.signal });
  window.addEventListener("blur", () => { held.clear(); updateStick(); }, { signal: controller.signal });
  root.querySelector("#cabinet-exit").addEventListener("click", exit, { signal: controller.signal });
  coinDoor.addEventListener("click", () => { if (screen === "insert") insertToken(); else pressStartAction(); }, { signal: controller.signal });
  root.querySelector("#cab-start-touch")?.addEventListener("click", pressStartAction, { signal: controller.signal });
  canvas.addEventListener("click", () => { if (screen !== "game") pressStartAction(); }, { signal: controller.signal });
  root.querySelectorAll(".arcade-touch [data-action]").forEach((button) => {
    // No toque, o joystick da máquina também se mexe.
    const code = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" }[button.dataset.action];
    if (!code) return;
    button.addEventListener("pointerdown", () => { held.add(code); updateStick(); }, { signal: controller.signal });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) button.addEventListener(type, () => { held.delete(code); updateStick(); }, { signal: controller.signal });
  });

  // Liga a tela (efeito de tubo acendendo).
  stopMatchAudio();
  refreshTokens();
  say("campaign.arcadeInsert");
  window.setTimeout(() => crt.classList.remove("is-off"), reducedMotion ? 0 : 120);
  animation = requestAnimationFrame(frame);
  coinDoor.focus();

  function cleanup() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(animation);
    stopInput?.();
    stopInput = null;
    stopArcadeMusic();
    controller.abort();
  }
  return cleanup;
}
