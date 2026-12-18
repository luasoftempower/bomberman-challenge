import { createMatch, snapshot, step } from "../shared/sim.js";
import { decideBotInput } from "../shared/bots.js";
import { BOARD_HEIGHT, BOARD_WIDTH, TICK_SECONDS, TILE_SIZE, VOID } from "../shared/constants.js";
import { createInputController } from "./input.js";
import { renderGame } from "./render.js";
import { brand } from "./components/brand.js";
import { settingsMenu } from "./settings-menu.js";
import { text, t, attr } from "./i18n/index.js";
import { backpackRevealMarkup, playCaptainRescueCutscene, shipPartDiscoveryMarkup } from "./campaign-cutscene.js";
import { BACKPACK_REVEAL_SECONDS, drawBackpackReveal } from "./harbor-art.js";
import { completeFirstPortChallenge, completeForestChallenge, shipPartsFound } from "./campaign-progress.js";
import { createForestStage, FOREST_INSECTS } from "./forest-stage.js";
import { insectIconCanvas } from "./forest-creatures.js";
import { playBombExplosionSound, playDeathSound, playWinSound, setMenuMusicActive, startBattleTheme, stopMatchAudio } from "./audio.js";

const portOpponents = [
  ["campaign.botOne", "bot-watch"],
  ["campaign.botTwo", "bot-cargo"],
  ["campaign.botThree", "bot-crane"],
];
const BOT_THINK_MIN_TICKS = 12;
const BOT_THINK_MAX_TICKS = 19;

export function startCampaignBattle(root, onReturn, { stageId = "port" } = {}) {
  const isForest = stageId === "forest";
  // Na fase 2 os insetos não são jogadores da simulação: são inimigos arcade próprios.
  const opponents = isForest ? [] : portOpponents;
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
  const forest = isForest ? createForestStage(state, {
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
  }) : null;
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
      <aside class="match-sidebar campaign-battle-sidebar"><div class="panel-title"><span>${text(isForest ? "campaign.forestBattleBots" : "campaign.battleBots")}</span><b id="campaign-bot-count">${isForest ? FOREST_INSECTS.length : 3}</b></div><div class="campaign-opponent-list">${isForest
        ? FOREST_INSECTS.map((bug, i) => `<div class="campaign-opponent campaign-insect" id="campaign-opponent-${i + 1}"><img alt="" src="${insectIconCanvas(bug.type, bug.variant).toDataURL()}"><b>${text(bug.nameKey)}</b><span>${text("hud.alive")}</span></div>`).join("")
          + `<div class="campaign-opponent campaign-cage-row is-locked" id="campaign-cage-row"><i aria-hidden="true"></i><b>${text("campaign.cageLabel")}</b><span id="campaign-cage-state">${text("campaign.cageShielded")}</span></div>`
        : opponents.map(([nameKey, className], i) => `<div class="campaign-opponent ${className}" id="campaign-opponent-${i + 1}"><i aria-hidden="true"></i><b>${text(nameKey)}</b><span>${text("hud.alive")}</span></div>`).join("")}</div><div class="campaign-battle-note"><b>${isForest ? "🌲" : "⚓"}</b><span>${text(isForest ? "campaign.forestBattleHelp" : "campaign.battleHelp")}</span></div></aside>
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
  const drawFrame = (now) => {
    if (!forest) {
      renderGame(canvas, snapshot(state));
      return;
    }
    renderGame(canvas, { ...snapshot(state), forestStage: forest.view() });
    forest.drawOverlay(canvas.getContext("2d"), canvas.width, canvas.height, now / 1000);
  };
  drawFrame(performance.now());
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
      if (!forest) playDeathSound();
      resultTitle.textContent = t("campaign.phaseDefeat");
      resultCopy.textContent = t("campaign.phaseReturning");
      root.querySelector("#campaign-phase-result-back").hidden = true;
      returnTimer = window.setTimeout(returnToIsland, 1900);
    } else {
      if (outcome === "win") {
        playWinSound();
        const firstClear = isForest ? completeForestChallenge() : completeFirstPortChallenge();
        if (firstClear && !isForest) {
          result.hidden = true;
          startBackpackReveal();
          return;
        }
        if (firstClear) {
          result.hidden = true;
          // Primeiro o capitão agradece e propõe o trato; depois entrega a peça do navio.
          // A cena enquadra o capitão livre e o personagem na própria arena.
          const hero = state.players[0];
          const cageX = (forest.cage.x + 0.5) * TILE_SIZE, cageY = (forest.cage.y + 0.5) * TILE_SIZE;
          stopCutscene = playCaptainRescueCutscene(root, () => {
            stopCutscene = null;
            if (!disposed) showPartDiscovery();
          }, { arena: canvas, focus: { x: (cageX + hero.x) / 2, y: (cageY + hero.y) / 2 } });
          return;
        }
      }
      resultTitle.textContent = t(outcome === "win"
        ? (isForest ? "campaign.forestClear" : "campaign.phaseClear")
        : (isForest ? "campaign.forestDraw" : "campaign.phaseDraw"));
      resultCopy.textContent = "";
      root.querySelector("#campaign-phase-result-back").hidden = false;
    }
  };

  let stopCutscene = null;
  const showPartDiscovery = () => {
    root.insertAdjacentHTML("beforeend", shipPartDiscoveryMarkup({ found: shipPartsFound() }));
    const continueButton = root.querySelector("#campaign-discovery-continue");
    const revealDelay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 150 : 4200;
    returnTimer = window.setTimeout(() => {
      if (disposed || !continueButton) return;
      continueButton.disabled = false;
      continueButton.focus();
    }, revealDelay);
    continueButton?.addEventListener("click", returnToIsland, { once: true });
  };

  // Fase 1: a mochila do capitão sai da poça na própria arena, sem trocar de tela.
  let reveal = null;
  const startBackpackReveal = () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reveal = { startedAt: performance.now() - (reducedMotion ? 6000 : 0), typing: 0, done: false };
    canvas.closest(".arena-wrap").insertAdjacentHTML("beforeend", backpackRevealMarkup());
    const overlay = root.querySelector("#arcade-item-get");
    const typed = overlay.querySelector("#arcade-dialog-typed");
    const continueButton = overlay.querySelector("#campaign-discovery-continue");
    const message = t("campaign.captainMessage");
    const finishTyping = () => {
      if (reveal.done) return;
      clearInterval(reveal.typing);
      typed.textContent = message;
      reveal.done = true;
      overlay.classList.add("is-ready");
      continueButton.disabled = false;
      continueButton.focus();
    };
    reveal.finishTyping = finishTyping;
    const dialogDelay = reducedMotion ? 0 : (BACKPACK_REVEAL_SECONDS + 1.2) * 1000;
    returnTimer = window.setTimeout(() => {
      if (disposed) return;
      overlay.classList.add("show-dialog");
      if (reducedMotion) { finishTyping(); return; }
      let index = 0;
      reveal.typing = window.setInterval(() => {
        index += 1;
        typed.textContent = message.slice(0, index);
        if (index >= message.length) finishTyping();
      }, 26);
    }, dialogDelay);
    overlay.querySelector(".arcade-dialog").addEventListener("click", (event) => {
      if (event.target !== continueButton && overlay.classList.contains("show-dialog")) finishTyping();
    });
    continueButton.addEventListener("click", returnToIsland, { once: true });
  };

  const updateBots = () => {
    if (forest) {
      const aliveBugs = forest.enemies.filter((bug) => bug.alive).length;
      botCount.textContent = t("campaign.bugsAlive", { count: aliveBugs });
      forest.enemies.forEach((bug, index) => {
        const row = root.querySelector(`#campaign-opponent-${index + 1}`);
        if (!row) return;
        row.classList.toggle("dead", !bug.alive);
        row.querySelector("span").textContent = bug.alive ? t("hud.alive") : t("campaign.botOut");
      });
      const cageRow = root.querySelector("#campaign-cage-row");
      const cageState = root.querySelector("#campaign-cage-state");
      const { cage } = forest;
      cageRow.classList.toggle("is-locked", cage.locked);
      cageRow.classList.toggle("is-open", !cage.locked && !cage.broken);
      cageRow.classList.toggle("is-free", cage.broken);
      cageState.textContent = cage.broken ? t("campaign.cageFree")
        : cage.locked ? t("campaign.cageShielded") : t("campaign.cageOpen", { hp: cage.hp, max: cage.maxHp });
      return;
    }
    const aliveBots = state.players.filter((candidate) => candidate.kind === "bot" && candidate.alive).length;
    botCount.textContent = t(isForest ? "campaign.bugsAlive" : "campaign.botsAlive", { count: aliveBots });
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
      while (forest && accumulator >= TICK_SECONDS && steps < 5) {
        const outcome = forest.tick({ ...localInput });
        accumulator -= TICK_SECONDS;
        steps += 1;
        if (outcome) {
          endBattle(outcome);
          break;
        }
      }
      while (!forest && accumulator >= TICK_SECONDS && state.status === "playing" && steps < 5) {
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
    drawFrame(now);
    if (reveal) {
      const context = canvas.getContext("2d");
      drawBackpackReveal(context, state.grid, BOARD_WIDTH, BOARD_HEIGHT, (now - reveal.startedAt) / 1000);
    }
    animation = requestAnimationFrame(frame);
  };

  const keydown = (event) => {
    if (reveal && (event.code === "Enter" || event.code === "Space") && !reveal.done
      && root.querySelector("#arcade-item-get.show-dialog")) {
      event.preventDefault();
      reveal.finishTyping();
      return;
    }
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
    if (reveal) clearInterval(reveal.typing);
    stopCutscene?.();
    stopCutscene = null;
    stopInput?.();
    stopInput = null;
    window.removeEventListener("keydown", keydown);
    stopMatchAudio();
  }
  return cleanup;
}
