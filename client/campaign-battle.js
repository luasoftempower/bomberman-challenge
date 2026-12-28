import { applyPowerup, createMatch, snapshot, step } from "../shared/sim.js";
import { decideBotInput } from "../shared/bots.js";
import { BOARD_HEIGHT, BOARD_WIDTH, TICK_SECONDS, TILE_SIZE, VOID } from "../shared/constants.js";
import { createInputController } from "./input.js";
import { renderGame } from "./render.js";
import { brand } from "./components/brand.js";
import { settingsMenu } from "./settings-menu.js";
import { pixelSvg } from "./components/pixel-icons.js";
import { CAT_FACE } from "./cat-art.js";
import { text, t, attr } from "./i18n/index.js";
import { backpackRevealMarkup, krakenRewardMarkup, playCaptainRescueCutscene, quarryRewardMarkup, shipPartDiscoveryMarkup } from "./campaign-cutscene.js";
import { BACKPACK_REVEAL_SECONDS, drawBackpackReveal } from "./harbor-art.js";
import { applyEquippedAbilities, completeCatQuest, completeCityQuest, completeFirstPortChallenge, completeForestChallenge, completeKrakenChallenge, completeQuarryChallenge, missionLives, shipPartsFound } from "./campaign-progress.js";
import { createKrakenStage, KRAKEN_MAX_HP } from "./kraken-stage.js";
import { createPierStage, NET_PIECES_TOTAL, PIER_EELS } from "./pier-stage.js";
import { CAT_LINES, CAT_RATS, createCatStage, PETS_TOTAL } from "./cat-stage.js";
import { CATFISH_HP, createPondStage, POND_FISH } from "./pond-stage.js";
import { fishIconCanvas } from "./pond-art.js";
import { pondRewardMarkup } from "./city-pond.js";
import { DRAINER_HP, GENERATORS, createPlantStage } from "./plant-stage.js";
import { robotIconCanvas } from "./plant-art.js";
import { PLANT_QUEST, plantRewardMarkup } from "./city-plant.js";
import { CONTAINERS, CRANE_HP, PROOFS, createCargoStage } from "./cargo-stage.js";
import { cargoIconCanvas, proofIconCanvas } from "./cargo-art.js";
import { CARGO_QUEST, cargoRewardMarkup } from "./city-smuggler.js";
import { catRewardMarkup } from "./city-cat.js";
import { fisherRewardMarkup } from "./city-fisher.js";
import { questById } from "./city-guide-data.js";
import { createQuarryStage, QUARRY_GOLEMS } from "./quarry-stage.js";
import { golemIconCanvas } from "./quarry-art.js";
import { createForestStage, FOREST_INSECTS } from "./forest-stage.js";
import { insectIconCanvas } from "./forest-creatures.js";
import { playAlertSound, playBeltSound, playBombExplosionSound, playBossHitSound, playBossRoarSound, playBoxSound, playDeathSound, playGlitchPop, playGulpSound, playMeowSound, playPickupSound, playPowerUpSound, playPurrSound, playShockSound, playSirenSound, playSlamSound, playSplashSound, playSpottedSound, playSuctionSound, playThrowSound, playWhistleSound, playWinSound, setMenuMusicActive, startBattleTheme, stopMatchAudio } from "./audio.js";

const portOpponents = [
  ["campaign.botOne", "bot-watch"],
  ["campaign.botTwo", "bot-cargo"],
  ["campaign.botThree", "bot-crane"],
];
// Ataques do Kraken listados na lateral da luta.
const KRAKEN_MOVES = ["campaign.krakenMoveSlam", "campaign.krakenMoveSweep", "campaign.krakenMoveInk", "campaign.krakenMoveWave", "campaign.krakenMoveRain"];
const BOT_THINK_MIN_TICKS = 12;
const BOT_THINK_MAX_TICKS = 19;

export function startCampaignBattle(root, onReturn, { stageId = "port" } = {}) {
  const isForest = stageId === "forest";
  const isQuarry = stageId === "quarry";
  const isKraken = stageId === "kraken";
  // Missão secundária da cidade: a rede do pescador, debaixo do cais.
  const isPier = stageId === "pier";
  // Missão secundária da cidade: o gato da Dona Celeste, no alto da rede elétrica.
  const isCat = stageId === "cat";
  // Missão secundária da cidade: os peixes faiscantes do lago do parque.
  const isPond = stageId === "pond";
  // Missão principal 1 da cidade: o apagão, dentro da Usina Raivolt.
  const isPlant = stageId === "plant";
  // Missão principal 2 da cidade: a carga clandestina, dentro do Armazém do Porto.
  const isCargo = stageId === "cargo";
  // Nas fases 2 e 3 (e no chefe) os inimigos não são jogadores da simulação: são inimigos arcade próprios.
  const opponents = isForest || isQuarry || isKraken || isPier || isCat || isPond || isPlant || isCargo ? [] : portOpponents;
  const players = [
    { id: "campaign-player", slot: 0, name: localStorage.getItem("blast-name") || t("common.defaultName"), kind: "human" },
    ...opponents.map(([nameKey], index) => ({ id: `port-robot-${index + 1}`, slot: index + 1, name: t(nameKey), kind: "bot" })),
  ];
  const state = createMatch((Date.now() ^ Math.floor(Math.random() * 0xffffffff) || 1) >>> 0, players);
  for (const bot of state.players) {
    if (bot.kind === "bot") bot.moveSpeed = 90;
  }
  // Habilidades compradas em Ampéria e equipadas no inventário valem em toda partida
  // (e continuam equipadas mesmo depois de uma derrota).
  applyEquippedAbilities(state.players[0], { applyPower: (player, power) => applyPowerup(state, player, power) });
  state.mapTheme = isForest ? "forest" : isQuarry ? "quarry" : isKraken ? "kraken" : isPier ? "pier" : isCat ? "cat" : isPond ? "pond" : isPlant ? "plant" : isCargo ? "cargo" : "harbor";
  state.mapId = "original";
  state.mapName = t(isForest ? "campaign.forestBattleTitle" : isQuarry ? "campaign.quarryBattleTitle" : isKraken ? "campaign.krakenBattleTitle" : isPier ? "campaign.pierBattleTitle" : isCat ? "campaign.catBattleTitle" : isPond ? "campaign.pondBattleTitle" : isPlant ? "campaign.plantBattleTitle" : isCargo ? "campaign.cargoBattleTitle" : "campaign.battleTitle");
  const forest = isForest ? createForestStage(state, {
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
  }) : null;
  const quarry = isQuarry ? createQuarryStage(state, {
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
    onThrow: playThrowSound,
    onPickup: playPickupSound,
  }) : null;
  const kraken = isKraken ? createKrakenStage(state, {
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
    onHit: playBossHitSound,
    onSlam: playSlamSound,
    onPickup: playPickupSound,
    onDefeat: playBossRoarSound,
  }) : null;
  // Na cidade vale a regra das vidas: 1 vida base + as compradas no Centro de Recarga,
  // que são permanentes: as quedas só valem dentro da tentativa, e a próxima começa cheia de novo.
  const pier = isPier ? createPierStage(state, {
    lives: missionLives(),
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
    onZap: playThrowSound,
    onHit: playBossHitSound,
    onPickup: playPickupSound,
  }) : null;
  const catRescue = isCat ? createCatStage(state, {
    lives: missionLives(),
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
    onZap: playThrowSound,
    onHit: () => playGlitchPop(1),
    onFuse: playBossHitSound,
    onMeow: playMeowSound,
    onPet: playPurrSound,
  }) : null;
  const pond = isPond ? createPondStage(state, {
    lives: missionLives(),
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
    onSplash: playSplashSound,
    onZap: playThrowSound,
    onStun: () => playGlitchPop(2),
    onPickup: () => playGlitchPop(3),
    onDeliver: playPickupSound,
    onWhistle: playWhistleSound,
    onRoar: playBossRoarSound,
    onSuction: playSuctionSound,
    onGulp: playGulpSound,
    onHit: playBossHitSound,
  }) : null;
  const plant = isPlant ? createPlantStage(state, {
    lives: missionLives(),
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
    onClamp: playBossHitSound,
    onPower: playPowerUpSound,
    onAlert: playAlertSound,
    onZap: playShockSound,
    onKill: () => playGlitchPop(2),
    onLand: playSlamSound,
    onRoar: playBossRoarSound,
    onHit: playBossHitSound,
  }) : null;
  const cargo = isCargo ? createCargoStage(state, {
    lives: missionLives(),
    onExplosion: playBombExplosionSound,
    onDeath: playDeathSound,
    onHide: playBoxSound,
    onSpotted: playSpottedSound,
    onAlarm: playSirenSound,
    onOpen: playSlamSound,
    onProof: playPowerUpSound,
    onPickup: playPickupSound,
    onKill: () => playGlitchPop(2),
    onLand: playSlamSound,
    onRoar: playBossRoarSound,
    onBelt: playBeltSound,
    onThrow: playThrowSound,
    onGrab: playAlertSound,
    onHit: playBossHitSound,
  }) : null;
  // A fase arcade em curso (bosque, pedreira, chefe, cais, gato, lago, usina ou armazém), com tick/view/drawOverlay próprios.
  const arcade = forest || quarry || kraken || pier || catRescue || pond || plant || cargo;
  const stageNumber = isForest ? "FASE 02" : isQuarry ? "FASE 03" : isKraken ? t("campaign.krakenStageNumber") : isPlant || isCargo ? t("campaign.mainQuestLabel", { n: questById(isPlant ? PLANT_QUEST : CARGO_QUEST).order }) : isPier || isCat || isPond ? t("campaign.pierStageNumber") : "FASE 01";
  const titleKey = isForest ? "campaign.forestBattleTitle" : isQuarry ? "campaign.quarryBattleTitle" : isKraken ? "campaign.krakenBattleTitle" : isPier ? "campaign.pierBattleTitle" : isCat ? "campaign.catBattleTitle" : isPond ? "campaign.pondBattleTitle" : isPlant ? "campaign.plantBattleTitle" : isCargo ? "campaign.cargoBattleTitle" : "campaign.battleTitle";
  const backKey = isPier || isCat || isPond || isPlant || isCargo ? "campaign.pierBackToCity" : "campaign.backToIsland";
  // Poça central 3x3: fica visualmente aberta para o mar e não é caminhável.
  if (!arcade) {
    const centerWater = state.grid.split("");
    const centerX = Math.floor(BOARD_WIDTH / 2), centerY = Math.floor(BOARD_HEIGHT / 2);
    for (let y = centerY - 1; y <= centerY + 1; y += 1) {
      for (let x = centerX - 1; x <= centerX + 1; x += 1) centerWater[y * BOARD_WIDTH + x] = VOID;
    }
    state.grid = centerWater.join("");
  }

  const sidebarRows = isForest
    ? FOREST_INSECTS.map((bug, i) => `<div class="campaign-opponent campaign-insect" id="campaign-opponent-${i + 1}"><img alt="" src="${insectIconCanvas(bug.type, bug.variant).toDataURL()}"><b>${text(bug.nameKey)}</b><span>${text("hud.alive")}</span></div>`).join("")
      + `<div class="campaign-opponent campaign-cage-row is-locked" id="campaign-cage-row"><i aria-hidden="true"></i><b>${text("campaign.cageLabel")}</b><span id="campaign-cage-state">${text("campaign.cageShielded")}</span></div>`
    : isKraken
      ? `<div class="campaign-opponent campaign-boss-row" id="campaign-boss-row"><i aria-hidden="true"></i><b>${text("campaign.krakenName")}</b><span id="campaign-boss-hp">${text("campaign.krakenHp", { hp: KRAKEN_MAX_HP, max: KRAKEN_MAX_HP })}</span></div>`
        + `<div class="campaign-boss-moves"><small>${text("campaign.krakenMovesTitle")}</small>${KRAKEN_MOVES.map((key) => `<p>${text(key)}</p>`).join("")}</div>`
    : isPier
      ? PIER_EELS.map((eel, i) => `<div class="campaign-opponent campaign-eel campaign-eel-${eel.type}" id="campaign-opponent-${i + 1}"><i aria-hidden="true"></i><b>${text(eel.nameKey)}</b><span>${text("campaign.eelHasNet")}</span></div>`).join("")
        + `<div class="campaign-opponent campaign-net-row" id="campaign-net-row"><i aria-hidden="true"></i><b>${text("campaign.pierNetLabel")}</b><span id="campaign-net-state">${text("campaign.pierNetState", { found: 0, total: NET_PIECES_TOTAL })}</span></div>`
    : isCat
      ? CAT_LINES.map((line, i) => `<div class="campaign-opponent campaign-fuse" id="campaign-fuse-${i + 1}"><i aria-hidden="true"></i><b>${text(line.nameKey)}</b><span>${text("campaign.catFuseOn")}</span></div>`).join("")
        + `<div class="campaign-opponent campaign-volt-rats" id="campaign-volt-rats"><i aria-hidden="true"></i><b>${text("campaign.catRats")}</b><span>${text("campaign.catRatsLeft", { count: CAT_RATS.length })}</span></div>`
        + `<div class="campaign-opponent campaign-cat-row" id="campaign-cat-row"><i aria-hidden="true">${pixelSvg(CAT_FACE)}</i><b>${text("campaign.catName")}</b><span id="campaign-cat-state">${text("campaign.catStateTrapped")}</span></div>`
    : isPond
      ? POND_FISH.map((entry, i) => `<div class="campaign-opponent campaign-insect campaign-pond-fish" id="campaign-opponent-${i + 1}"><img alt="" src="${fishIconCanvas(i, entry.type).toDataURL()}"><b>${text(entry.nameKey)}</b><span>${text("campaign.fishLoose")}</span></div>`).join("")
        + `<div class="campaign-opponent campaign-catfish-row" id="campaign-catfish-row"><i aria-hidden="true"></i><b>${text("campaign.pondBossUnknown")}</b><span>${text("campaign.pondBossHidden")}</span></div>`
    : isPlant
      ? GENERATORS.map((gen, i) => `<div class="campaign-opponent campaign-generator" id="campaign-generator-${i + 1}"><i aria-hidden="true"></i><b>${text(gen.nameKey)}</b><span>${text("campaign.genDrained")}</span></div>`).join("")
        + `<div class="campaign-opponent campaign-insect campaign-plant-robot" id="campaign-sentries"><img alt="" src="${robotIconCanvas("sentry").toDataURL()}"><b>${text("campaign.plantSentry")}</b><span>×0</span></div>`
        + `<div class="campaign-opponent campaign-insect campaign-plant-robot" id="campaign-coils"><img alt="" src="${robotIconCanvas("coil").toDataURL()}"><b>${text("campaign.plantCoil")}</b><span>×0</span></div>`
        + `<div class="campaign-opponent campaign-drainer-row" id="campaign-drainer-row"><i aria-hidden="true"></i><b>${text("campaign.plantBossUnknown")}</b><span>${text("campaign.pondBossHidden")}</span></div>`
    : isCargo
      ? PROOFS.map((proof, i) => `<div class="campaign-opponent campaign-insect campaign-proof" id="campaign-proof-${i + 1}"><img alt="" src="${proofIconCanvas(i).toDataURL()}"><b>${text("campaign.proofUnknown")}</b><span>${text("campaign.proofMissing")}</span></div>`).join("")
        + `<div class="campaign-opponent campaign-insect campaign-cargo-robot" id="campaign-containers"><img alt="" src="${cargoIconCanvas("container").toDataURL()}"><b>${text("campaign.cargoContainers")}</b><span>×${CONTAINERS.length}</span></div>`
        + [["watchers", "watcher", "campaign.cargoWatchers"], ["forklifts", "forklift", "campaign.cargoForklifts"], ["wasps", "wasp", "campaign.cargoWasps"]].map(([id, type, nameKey]) => `<div class="campaign-opponent campaign-insect campaign-cargo-robot" id="campaign-${id}"><img alt="" src="${cargoIconCanvas(type).toDataURL()}"><b>${text(nameKey)}</b><span>×0</span></div>`).join("")
        + `<div class="campaign-opponent campaign-crane-row" id="campaign-crane-row"><i aria-hidden="true"></i><b>${text("campaign.cargoBossUnknown")}</b><span>${text("campaign.pondBossHidden")}</span></div>`
    : isQuarry
      ? QUARRY_GOLEMS.map((golem, i) => `<div class="campaign-opponent campaign-insect campaign-golem" id="campaign-opponent-${i + 1}"><img alt="" src="${golemIconCanvas(golem.type).toDataURL()}"><b>${text(golem.nameKey)}</b><span>${text("hud.alive")}</span></div>`).join("")
      : opponents.map(([nameKey, className], i) => `<div class="campaign-opponent ${className}" id="campaign-opponent-${i + 1}"><i aria-hidden="true"></i><b>${text(nameKey)}</b><span>${text("hud.alive")}</span></div>`).join("");
  const sideTitle = isForest ? "campaign.forestBattleBots" : isQuarry ? "campaign.quarryBattleBots" : isKraken ? "campaign.krakenBattleBots" : isPier ? "campaign.pierBattleBots" : isCat ? "campaign.catBattleBots" : isPond ? "campaign.pondBattleBots" : isPlant ? "campaign.plantBattleBots" : isCargo ? "campaign.cargoBattleBots" : "campaign.battleBots";
  const helpKey = isForest ? "campaign.forestBattleHelp" : isQuarry ? "campaign.quarryBattleHelp" : isKraken ? "campaign.krakenBattleHelp" : isPier ? "campaign.pierBattleHelp" : isCat ? "campaign.catBattleHelp" : isPond ? "campaign.pondBattleHelp" : isPlant ? "campaign.plantBattleHelp" : isCargo ? "campaign.cargoBattleHelp" : "campaign.battleHelp";
  root.innerHTML = `<main class="game-shell campaign-battle ${isForest ? "campaign-battle-forest" : ""} ${isQuarry ? "campaign-battle-quarry" : ""} ${isKraken ? "campaign-battle-kraken" : ""} ${isPier ? "campaign-battle-pier" : ""} ${isCat ? "campaign-battle-cat" : ""} ${isPond ? "campaign-battle-pond" : ""} ${isPlant ? "campaign-battle-plant" : ""} ${isCargo ? "campaign-battle-cargo" : ""} match-live">
    <header class="game-header campaign-game-header">${brand()}${settingsMenu()}<div class="campaign-game-name"><span>${stageNumber}</span><b>${text(titleKey)}</b></div><button class="campaign-phase-back" id="campaign-battle-back" type="button">← ${text(backKey)}</button></header>
    <section class="game-layout">
      <div class="arena-wrap campaign-port-arena"><canvas width="520" height="440" ${attr("aria-label", "match.arena")}></canvas><div class="corner-mark top-left"></div><div class="corner-mark bottom-right"></div></div>
      <aside class="match-sidebar campaign-battle-sidebar"><div class="panel-title"><span>${text(sideTitle)}</span><b id="campaign-bot-count">${isForest ? FOREST_INSECTS.length : isQuarry ? QUARRY_GOLEMS.length : isKraken ? KRAKEN_MAX_HP : isPier ? PIER_EELS.length : isCat ? CAT_LINES.length : isPond ? POND_FISH.length : isPlant ? `0/${GENERATORS.length}` : isCargo ? `0/${PROOFS.length}` : 3}</b></div><div class="campaign-opponent-list">${sidebarRows}</div><div class="campaign-battle-note"><b>${isForest ? "🌲" : isQuarry ? "⚡" : isKraken ? "🐙" : isPier ? "🎣" : isCat ? "🐈" : isPond ? "🐟" : isPlant ? "🏭" : isCargo ? "📦" : "⚓"}</b><span>${text(helpKey)}</span></div></aside>
    </section>
    <div class="touch-controls campaign-battle-touch" ${attr("aria-label", "controls.touch")}><div class="dpad"><button data-action="up" ${attr("aria-label", "controls.up")}>↑</button><button data-action="left" ${attr("aria-label", "controls.left")}>←</button><button data-action="down" ${attr("aria-label", "controls.down")}>↓</button><button data-action="right" ${attr("aria-label", "controls.right")}>→</button></div><button class="bomb-button" data-action="drop" ${attr("aria-label", "controls.drop")}>${text("controls.bomb")}</button></div>
    <section id="campaign-phase-result" class="campaign-phase-result" role="status" aria-live="assertive" hidden><div><i>✦</i><h2 id="campaign-phase-result-title"></h2><p id="campaign-phase-result-copy"></p><button id="campaign-phase-result-back" type="button">${text(backKey)}</button></div></section>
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
    if (!arcade) {
      renderGame(canvas, snapshot(state));
      return;
    }
    const stageView = forest ? { forestStage: forest.view() } : quarry ? { quarryStage: quarry.view() } : pier ? { pierStage: pier.view() } : catRescue ? { catStage: catRescue.view() } : pond ? { pondStage: pond.view() } : plant ? { plantStage: plant.view() } : cargo ? { cargoStage: cargo.view() } : { krakenStage: kraken.view() };
    renderGame(canvas, { ...snapshot(state), ...stageView });
    arcade.drawOverlay(canvas.getContext("2d"), canvas.width, canvas.height, now / 1000);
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
      if (!arcade) playDeathSound();
      resultTitle.textContent = t("campaign.phaseDefeat");
      resultCopy.textContent = t(isPier ? "campaign.pierReturning" : isCat ? "campaign.catReturning" : isPond ? "campaign.pondReturning" : isPlant ? "campaign.plantReturning" : isCargo ? "campaign.cargoReturning" : "campaign.phaseReturning");
      root.querySelector("#campaign-phase-result-back").hidden = true;
      returnTimer = window.setTimeout(returnToIsland, 1900);
    } else {
      if (outcome === "win") {
        playWinSound();
        if (isPier) {
          // Recompensa só na primeira vez; jogando de novo, o pescador só agradece.
          const coins = completeCityQuest("side-5");
          result.hidden = true;
          showArcadeReward(fisherRewardMarkup({ coins, reward: questById("side-5").reward }), coins ? "campaign.fisherRewardMessage" : "campaign.fisherReplayMessage", { coins: coins || questById("side-5").reward });
          return;
        }
        if (isCat) {
          const coins = completeCatQuest();
          const reward = questById("side-4").reward;
          result.hidden = true;
          showArcadeReward(catRewardMarkup({ coins, reward }), coins ? "campaign.catRewardMessage" : "campaign.catReplayMessage", { coins: coins || reward });
          return;
        }
        if (isPond) {
          const coins = completeCityQuest("side-1");
          const reward = questById("side-1").reward;
          result.hidden = true;
          showArcadeReward(pondRewardMarkup({ coins, reward }), coins ? "campaign.guardRewardMessage" : "campaign.guardReplayMessage", { coins: coins || reward });
          return;
        }
        if (isPlant) {
          const coins = completeCityQuest(PLANT_QUEST);
          const { reward } = questById(PLANT_QUEST);
          result.hidden = true;
          showArcadeReward(plantRewardMarkup({ coins, reward }), coins ? "campaign.techRewardMessage" : "campaign.techReplayMessage", { coins: coins || reward });
          return;
        }
        if (isCargo) {
          const coins = completeCityQuest(CARGO_QUEST);
          const { reward } = questById(CARGO_QUEST);
          result.hidden = true;
          showArcadeReward(cargoRewardMarkup({ coins, reward }), coins ? "campaign.crowRewardMessage" : "campaign.crowReplayMessage", { coins: coins || reward });
          return;
        }
        const firstClear = isForest ? completeForestChallenge() : isQuarry ? completeQuarryChallenge() : isKraken ? completeKrakenChallenge() : completeFirstPortChallenge();
        if (firstClear && isKraken) {
          result.hidden = true;
          showArcadeReward(krakenRewardMarkup({ found: shipPartsFound() }), "campaign.krakenCaptainMessage");
          return;
        }
        if (firstClear && isQuarry) {
          result.hidden = true;
          showQuarryReward();
          return;
        }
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
        ? (isForest ? "campaign.forestClear" : isQuarry ? "campaign.quarryClear" : isKraken ? "campaign.krakenClear" : "campaign.phaseClear")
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

  // Fase 3 e chefe: caixa arcade "ITEM OBTIDO" com as recompensas e a fala do capitão.
  const showQuarryReward = () => showArcadeReward(quarryRewardMarkup({ found: shipPartsFound() }), "campaign.quarryCaptainMessage");
  const showArcadeReward = (markup, messageKey, params = {}) => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    canvas.closest(".arena-wrap").insertAdjacentHTML("beforeend", markup);
    const overlay = root.querySelector("#arcade-item-get");
    const typed = overlay.querySelector("#arcade-dialog-typed");
    const continueButton = overlay.querySelector("#campaign-discovery-continue");
    const message = t(messageKey, params);
    reveal = { startedAt: 0, typing: 0, done: false, drawsBackpack: false };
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
    }, reducedMotion ? 0 : 1600);
    overlay.querySelector(".arcade-dialog").addEventListener("click", (event) => {
      if (event.target !== continueButton && overlay.classList.contains("show-dialog")) finishTyping();
    });
    continueButton.addEventListener("click", returnToIsland, { once: true });
  };

  // Fase 1: a mochila do capitão sai da poça na própria arena, sem trocar de tela.
  let reveal = null;
  const startBackpackReveal = () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reveal = { startedAt: performance.now() - (reducedMotion ? 6000 : 0), typing: 0, done: false, drawsBackpack: true };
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
    if (cargo) {
      const { proofs, containers, watchers, robots, boss, act, landed } = cargo;
      botCount.textContent = `${proofs}/${PROOFS.length}`;
      PROOFS.forEach((proof, index) => {
        const row = root.querySelector(`#campaign-proof-${index + 1}`), found = index < proofs;
        row.classList.toggle("is-free", found);
        row.querySelector("b").textContent = t(found ? proof.nameKey : "campaign.proofUnknown");
        row.querySelector("span").textContent = t(found ? "campaign.proofFound" : "campaign.proofMissing");
      });
      const counts = [
        ["containers", landed ? 0 : containers.filter((entry) => !entry.open).length],
        ["watchers", watchers.filter((watcher) => watcher.state !== "off").length],
        ["forklifts", robots.filter((robot) => robot.alive && robot.type === "forklift").length],
        ["wasps", robots.filter((robot) => robot.alive && robot.type === "wasp").length],
      ];
      for (const [id, count] of counts) {
        const row = root.querySelector(`#campaign-${id}`);
        row.classList.toggle("dead", !count);
        row.querySelector("span").textContent = `×${count}`;
      }
      const row = root.querySelector("#campaign-crane-row"), known = act === 2 || landed;
      row.classList.toggle("is-known", known);
      row.classList.toggle("dead", boss.hp <= 0);
      row.querySelector("b").textContent = t(known ? "campaign.cargoBossName" : "campaign.cargoBossUnknown");
      row.querySelector("span").textContent = !known ? t("campaign.pondBossHidden") : boss.hp > 0 ? t("campaign.krakenHp", { hp: boss.hp, max: CRANE_HP }) : t("campaign.krakenOut");
      return;
    }
    if (plant) {
      const { generators, robots, boss, act, phase } = plant;
      botCount.textContent = `${generators.filter((gen) => gen.on && boss.plug !== gen.id).length}/${generators.length}`;
      generators.forEach((gen, index) => {
        const row = root.querySelector(`#campaign-generator-${index + 1}`);
        const plugged = boss.plug === gen.id;
        row.classList.toggle("is-on", gen.on && !plugged);
        row.classList.toggle("is-plugged", plugged);
        row.querySelector("span").textContent = t(plugged ? "campaign.genPlugged" : gen.on ? "campaign.genOn" : gen.hp < 2 ? "campaign.genCracked" : "campaign.genDrained");
      });
      for (const [id, type] of [["sentries", "sentry"], ["coils", "coil"]]) {
        const count = robots.filter((robot) => robot.alive && robot.type === type).length;
        const row = root.querySelector(`#campaign-${id}`);
        row.classList.toggle("dead", !count);
        row.querySelector("span").textContent = `×${count}`;
      }
      const row = root.querySelector("#campaign-drainer-row");
      const known = act === 2 || (phase === "awaken" && plant.view().boss.visible);
      row.classList.toggle("is-known", known);
      row.classList.toggle("dead", boss.hp <= 0);
      row.querySelector("b").textContent = t(known ? "campaign.plantBossName" : "campaign.plantBossUnknown");
      row.querySelector("span").textContent = !known ? t("campaign.pondBossHidden") : boss.hp > 0 ? t("campaign.krakenHp", { hp: boss.hp, max: DRAINER_HP }) : t("campaign.krakenOut");
      return;
    }
    if (pond) {
      const { fish, boss, act, phase } = pond;
      botCount.textContent = act === 1 ? `${fish.filter((entry) => entry.state === "saved").length}/${fish.length}` : String(boss.hp);
      fish.forEach((entry, index) => {
        const row = root.querySelector(`#campaign-opponent-${index + 1}`);
        row.classList.toggle("is-free", entry.state === "saved");
        row.querySelector("span").textContent = t(entry.state === "saved" ? "campaign.fishSaved" : entry.state === "carried" ? "campaign.fishCarried" : entry.state === "flop" ? "campaign.fishStunned" : "campaign.fishLoose");
      });
      const row = root.querySelector("#campaign-catfish-row");
      const known = act === 2 || phase === "rumble";
      row.classList.toggle("is-known", known);
      row.classList.toggle("is-free", boss.hp <= 0);
      row.querySelector("b").textContent = t(known ? "campaign.pondBossName" : "campaign.pondBossUnknown");
      row.querySelector("span").textContent = !known ? t("campaign.pondBossHidden") : boss.hp > 0 ? t("campaign.krakenHp", { hp: boss.hp, max: CATFISH_HP }) : t("campaign.fishSaved");
      return;
    }
    if (catRescue) {
      const { cat, lines, rats, act } = catRescue;
      botCount.textContent = act === 1 ? `${lines.filter((line) => !line.alive).length}/${lines.length}` : `${cat.pets}/${PETS_TOTAL}`;
      lines.forEach((line, index) => {
        const row = root.querySelector(`#campaign-fuse-${index + 1}`);
        row.classList.toggle("dead", !line.alive);
        row.querySelector("span").textContent = t(line.alive ? "campaign.catFuseOn" : "campaign.catFuseOff");
      });
      const around = rats.filter((rat) => rat.alive && !rat.fled).length;
      const ratRow = root.querySelector("#campaign-volt-rats");
      ratRow.classList.toggle("dead", !around);
      ratRow.querySelector("span").textContent = around ? t("campaign.catRatsLeft", { count: around }) : t("campaign.catRatsGone");
      root.querySelector("#campaign-cat-row").classList.toggle("is-free", cat.state === "calm");
      root.querySelector("#campaign-cat-state").textContent = t(cat.state === "calm" ? "campaign.catStateCalm" : act === 1 ? "campaign.catStateTrapped" : cat.state === "tired" ? "campaign.catStateTired" : "campaign.catStateStatic");
      return;
    }
    if (pier) {
      const alive = pier.eels.filter((eel) => eel.alive).length;
      botCount.textContent = t("campaign.eelsAlive", { count: alive });
      pier.eels.forEach((eel, index) => {
        const row = root.querySelector(`#campaign-opponent-${index + 1}`);
        if (!row) return;
        row.classList.toggle("dead", !eel.alive);
        row.querySelector("span").textContent = eel.alive ? t(eel.maxHp > 1 && eel.hp < eel.maxHp ? "campaign.eelHurt" : "campaign.eelHasNet") : t("campaign.eelOut");
      });
      const found = pier.nets.filter((net) => net.collected).length;
      const netState = root.querySelector("#campaign-net-state");
      if (netState) netState.textContent = t("campaign.pierNetState", { found, total: NET_PIECES_TOTAL });
      root.querySelector("#campaign-net-row")?.classList.toggle("is-free", found === NET_PIECES_TOTAL);
      return;
    }
    if (kraken) {
      botCount.textContent = String(kraken.hp);
      const row = root.querySelector("#campaign-boss-row");
      row?.classList.toggle("dead", kraken.hp <= 0);
      const hpLabel = root.querySelector("#campaign-boss-hp");
      if (hpLabel) hpLabel.textContent = kraken.hp > 0 ? t("campaign.krakenHp", { hp: kraken.hp, max: KRAKEN_MAX_HP }) : t("campaign.krakenOut");
      return;
    }
    if (quarry) {
      const alive = quarry.golems.filter((golem) => golem.alive).length;
      botCount.textContent = t("campaign.golemsAlive", { count: alive });
      quarry.golems.forEach((golem, index) => {
        const row = root.querySelector(`#campaign-opponent-${index + 1}`);
        if (!row) return;
        row.classList.toggle("dead", !golem.alive);
        row.querySelector("span").textContent = golem.alive ? t("hud.alive") : t("campaign.golemOut");
      });
      return;
    }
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
      while (arcade && accumulator >= TICK_SECONDS && steps < 5) {
        const outcome = arcade.tick({ ...localInput });
        accumulator -= TICK_SECONDS;
        steps += 1;
        if (outcome) {
          endBattle(outcome);
          break;
        }
      }
      while (!arcade && accumulator >= TICK_SECONDS && state.status === "playing" && steps < 5) {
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
    if (reveal?.drawsBackpack) {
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
