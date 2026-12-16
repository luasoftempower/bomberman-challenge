import { createMatch, snapshot, step } from "../shared/sim.js";
import { decideBotInput } from "../shared/bots.js";
import { BOARD_HEIGHT, BOARD_WIDTH, CRATE, EMPTY, TICK_SECONDS, VOID } from "../shared/constants.js";
import { createInputController } from "./input.js";
import { renderGame } from "./render.js";
import { brand } from "./components/brand.js";
import { settingsMenu } from "./settings-menu.js";
import { text, t, attr } from "./i18n/index.js";
import { backpackDiscoveryMarkup } from "./campaign-cutscene.js";
import { completeFirstPortChallenge } from "./campaign-progress.js";
import { playBombExplosionSound, playDeathSound, playWinSound, setMenuMusicActive, startBattleTheme, stopMatchAudio } from "./audio.js";

const opponents = [
  ["campaign.botOne", "bot-watch"],
  ["campaign.botTwo", "bot-cargo"],
  ["campaign.botThree", "bot-crane"],
];
const BOT_THINK_MIN_TICKS = 12;
const BOT_THINK_MAX_TICKS = 19;

function createForestStageGrid() {
  const grid = Array(BOARD_WIDTH * BOARD_HEIGHT).fill(EMPTY);
  const put = (x, y, tile) => { grid[y * BOARD_WIDTH + x] = tile; };
  for (let x = 0; x < BOARD_WIDTH; x += 1) { put(x, 0, WALL); put(x, BOARD_HEIGHT - 1, WALL); }
  for (let y = 0; y < BOARD_HEIGHT; y += 1) { put(0, y, WALL); put(BOARD_WIDTH - 1, y, WALL); }

  // Stumps sit in tidy rows through the lower half of the clearing.
  for (const x of [2, 4, 6, 8, 10]) put(x, 7, CRATE);
  for (const x of [3, 5, 7, 9]) put(x, 9, CRATE);

  // Solid footprint for the small forest skiff at the north side of the map.
  for (let y = 1; y <= 3; y += 1) for (let x = 5; x <= 7; x += 1) put(x, y, WALL);
  return grid.join("");
}

export function startCampaignBattle(root, onReturn, { stageId = "port" } = {}) {
  const isForest = stageId === "forest";
  const players = [
    { id: "campaign-player", slot: 0, name: localStorage.getItem("blast-name") || t("common.defaultName"), kind: "human" },
    ...opponents.map(([nameKey], index) => ({ id: `port-robot-${index + 1}`, slot: index + 1, name: t(nameKey), kind: "bot" })),
  ];
  const state = createMatch((Date.now() ^ Math.floor(Math.random() * 0xffffffff) || 1) >>> 0, players);
  for (const bot of state.players) {
    if (bot.kind === "bot") bot.moveSpeed = 90;
  }
  state.mapTheme = isForest ? "forest" : "harbor";
  state.mapId = "original";
  state.mapName = t(isForest ? "campaign.forestBattleTitle" : "campaign.battleTitle");
  if (isForest) state.grid = createForestStageGrid();
  // Poça central 3x3: fica visualmente aberta para o mar e não é caminhável.
  if (!isForest) {
    const centerWater = state.grid.split("");
    const centerX = Math.floor(BOARD_WIDTH / 2), centerY = Math.floor(BOARD_HEIGHT / 2);
    for (let y = centerY - 1; y <= centerY + 1; y += 1) {
      for (let x = centerX - 1; x <= centerX + 1; x += 1) centerWater[y * BOARD_WIDTH + x] = VOID;
    }
    state.grid = centerWater.join("");
  }

  root.innerHTML = `<main class="game-shell campaign-battle ${isForest ? "campaign-battle-forest" : ""} match-live">
    <header class="game-header campaign-game-header">${brand()}${settingsMenu()}<div class="campaign-game-name"><span>${isForest ? "FASE 02" : "FASE 01"}</span><b>${text(isForest ? "campaign.forestBattleTitle" : "campaign.battleTitle")}</b></div><button class="campaign-phase-back" id="campaign-battle-back" type="button">← ${text("campaign.backToIsland")}</button></header>
    <section class="game-layout">
      <div class="arena-wrap campaign-port-arena"><canvas width="520" height="440" ${attr("aria-label", "match.arena")}></canvas><div class="corner-mark top-left"></div><div class="corner-mark bottom-right"></div></div>
      <aside class="match-sidebar campaign-battle-sidebar"><div class="panel-title"><span>${text("campaign.battleBots")}</span><b id="campaign-bot-count">3</b></div><div class="campaign-opponent-list">${opponents.map(([nameKey, className], i) => `<div class="campaign-opponent ${className}" id="campaign-opponent-${i + 1}"><i aria-hidden="true"></i><b>${text(nameKey)}</b><span>${text("hud.alive")}</span></div>`).join("")}</div><div class="campaign-battle-note"><b>${isForest ? "🌲" : "⚓"}</b><span>${text(isForest ? "campaign.forestBattleHelp" : "campaign.battleHelp")}</span></div></aside>
    </section>
    <div class="touch-controls campaign-battle-touch" ${attr("aria-label", "controls.touch")}><div class="dpad"><button data-action="up" ${attr("aria-label", "controls.up")}>↑</button><button data-action="left" ${attr("aria-label", "controls.left")}>←</button><button data-action="down" ${attr("aria-label", "controls.down")}>↓</button><button data-action="right" ${attr("aria-label", "controls.right")}>→</button></div><button class="bomb-button" data-action="drop" ${attr("aria-label", "controls.drop")}>${text("controls.bomb")}</button></div>
    <section id="campaign-phase-result" class="campaign-phase-result" role="status" aria-live="assertive" hidden><div><i>✦</i><h2 id="campaign-phase-result-title"></h2><p id="campaign-phase-result-copy"></p><button id="campaign-phase-result-back" type="button">${text("campaign.backToIsland")}</button></div></section>
  </main>`;

  const canvas = root.querySelector(".campaign-port-arena canvas");
  const result = root.querySelector("#campaign-phase-result");
  const resultTitle = root.querySelector("#campaign-phase-result-title");
  const resultCopy = root.querySelector("#campaign-phase-result-copy");
  const botCount = root.querySelector("#campaign-bot-count");
  let localInput = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
  let stopInput = null;
  let animation = 0;
  let returnTimer = 0;
  let lastTime = performance.now();
  let accumulator = 0;
  let previousBlastCount = 0;
  let finished = false;
  let disposed = false;
  const botBrains = new Map(state.players.filter((candidate) => candidate.kind === "bot").map((candidate) => [candidate.id, {
    nextThink: 0,
    input: { dx: 0, dy: 0, drop: false },
  }]));

  setMenuMusicActive(false);
  startBattleTheme("classic");
  renderGame(canvas, snapshot(state));
  stopInput = createInputController((packet) => {
    localInput = { dx: packet.dx, dy: packet.dy, drop: packet.drop, detonate: packet.detonate, special: packet.special };
  });

  const returnToIsland = () => {
    if (disposed) return;
    cleanup();
    onReturn();
  };
  const endBattle = (outcome) => {
    if (finished) return;
    finished = true;
    stopInput?.();
    stopInput = null;
    result.hidden = false;
    if (outcome === "defeat") {
      playDeathSound();
      resultTitle.textContent = t("campaign.phaseDefeat");
      resultCopy.textContent = t("campaign.phaseReturning");
      root.querySelector("#campaign-phase-result-back").hidden = true;
      returnTimer = window.setTimeout(returnToIsland, 1900);
    } else {
      if (outcome === "win") {
        playWinSound();
        if (completeFirstPortChallenge()) {
          result.hidden = true;
          root.insertAdjacentHTML("beforeend", backpackDiscoveryMarkup());
          const continueButton = root.querySelector("#campaign-discovery-continue");
          const revealDelay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 150 : 6500;
          returnTimer = window.setTimeout(() => {
            if (disposed || !continueButton) return;
            continueButton.disabled = false;
            continueButton.focus();
          }, revealDelay);
          continueButton?.addEventListener("click", returnToIsland, { once: true });
          return;
        }
      }
      resultTitle.textContent = t(outcome === "win" ? "campaign.phaseClear" : "campaign.phaseDraw");
      resultCopy.textContent = "";
      root.querySelector("#campaign-phase-result-back").hidden = false;
    }
  };

  const updateBots = () => {
    const aliveBots = state.players.filter((candidate) => candidate.kind === "bot" && candidate.alive).length;
    botCount.textContent = t("campaign.botsAlive", { count: aliveBots });
    state.players.filter((candidate) => candidate.kind === "bot").forEach((candidate) => {
      const row = root.querySelector(`#campaign-opponent-${candidate.slot}`);
      if (!row) return;
      row.classList.toggle("dead", !candidate.alive);
      row.querySelector("span").textContent = candidate.alive ? t("hud.alive") : t("campaign.botOut");
    });
  };

  const frame = (now) => {
    if (disposed) return;
    const elapsed = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (!finished) {
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= TICK_SECONDS && state.status === "playing" && steps < 5) {
        const inputs = Object.create(null);
        for (const candidate of state.players) {
          if (candidate.kind !== "bot") {
            inputs[candidate.id] = { ...localInput };
            continue;
          }
          const brain = botBrains.get(candidate.id);
          if (state.tick >= brain.nextThink) {
            const decision = decideBotInput(state, candidate.id);
            brain.input = { ...decision.input };
            // Em momentos tranquilos, eles às vezes hesitam, viram para o lado errado
            // ou deixam passar uma oportunidade de bomba. Em perigo, ainda tentam fugir.
            if (!decision.urgent) {
              if (Math.random() < 0.16) {
                const directions = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
                brain.input = { ...directions[Math.floor(Math.random() * directions.length)], drop: false };
              } else if (Math.random() < 0.22) {
                brain.input = { dx: 0, dy: 0, drop: false };
              }
            } else if (decision.input.drop && Math.random() < 0.4) {
              brain.input = { ...decision.input, drop: false };
            }
            brain.nextThink = state.tick + BOT_THINK_MIN_TICKS + Math.floor(Math.random() * (BOT_THINK_MAX_TICKS - BOT_THINK_MIN_TICKS + 1));
          }
          inputs[candidate.id] = brain.input;
        }
        const blastCount = state.blasts.length;
        step(state, inputs);
        if (state.blasts.length > blastCount) playBombExplosionSound();
        accumulator -= TICK_SECONDS;
        steps += 1;
        if (!state.players[0].alive) {
          endBattle("defeat");
          break;
        }
        if (state.status !== "playing") {
          endBattle(state.winnerSlot === 0 ? "win" : "draw");
          break;
        }
      }
      updateBots();
    }
    renderGame(canvas, snapshot(state));
    animation = requestAnimationFrame(frame);
  };

  const keydown = (event) => {
    if (event.code !== "Escape") return;
    event.preventDefault();
    returnToIsland();
  };
  window.addEventListener("keydown", keydown);
  root.querySelector("#campaign-battle-back").addEventListener("click", returnToIsland);
  root.querySelector("#campaign-phase-result-back").addEventListener("click", returnToIsland);
  animation = requestAnimationFrame(frame);

  function cleanup() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(animation);
    clearTimeout(returnTimer);
    stopInput?.();
    stopInput = null;
    window.removeEventListener("keydown", keydown);
    stopMatchAudio();
  }
  return cleanup;
}
