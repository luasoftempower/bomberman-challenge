import { characterFor } from "./identity.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { islandWarmup, mountCampaignWorld, unmountCampaignWorld } from "./campaign-world.js";
import { cityWarmup, mountCityWorld, unmountCityWorld } from "./city-world.js";
import { skipToNight, startDayClock } from "./day-clock.js";
import { playVoyageCutscene } from "./voyage-cutscene.js";
import { mountPortView } from "./voyage-art.js";
import { mountPlanet } from "./planet-art.js";
import { startCampaignBattle } from "./campaign-battle.js";
import { ABILITY_SLOT_START, acceptCatQuest, canRepairShip, travelTo, getCampaignProgress, hasNewItems, HOTBAR_SIZE, repairShip, HOTBAR_START, inventoryLayout, isAbilityKind, markItemsSeen, resetCampaignProgress, restartFromCityArrival, saveInventoryLayout, selectHotbarSlot, shipPartsFound } from "./campaign-progress.js";
import { labMarkup, mountLab } from "./lab-interior.js";
import { arcadeHallMarkup, mountArcadeHall } from "./arcade-hall.js";
import { openArcadeCabinet } from "./arcade-cabinet.js";
import { openCityGuide } from "./city-guide.js";
import { openCityShop } from "./city-shop.js";
import { openFisherTalk } from "./city-fisher.js";
import { isCatLost, openCatLadyTalk } from "./city-cat.js";
import { PLANT_QUEST, openTechnicianTalk } from "./city-plant.js";
import { CARGO_QUEST, openInformantTalk } from "./city-smuggler.js";
import { TOWER_QUEST, openDoormanTalk } from "./city-tower.js";
import { CORE_QUEST, openCommanderTalk } from "./city-core.js";
import { FACTORY_QUEST, openNinaTalk } from "./city-factory.js";
import { isQuestUnlocked } from "./city-guide-data.js";
import { openGuardTalk, openVillagerTalk } from "./city-pond.js";
import { openVendorTalk } from "./city-fair.js";
import { openCourierTalk } from "./city-courier.js";
import { startDroneFlight } from "./drone-flight.js";
import { FINALE_QUEST, startFinale } from "./finale-run.js";
import { lobbyMarkup, mountLobby } from "./krant-lobby.js";
import { playKrakenIntroCutscene } from "./kraken-cutscene.js";
import { campaignPortMarkup, examineResultKey } from "./components/campaign-port.js";
import { drawCaptain } from "./forest-creatures.js";
import { mountMapStudio, closeMapEditor, showMapError } from './components/map-picker.js';
// ============================================================
// IMPORTAÇÕES
// ============================================================

import "./i18n/language.css";
import "./settings-menu.css";
// Componentes devolvem o HTML das partes da interface; utilitários concentram
// operações compartilhadas, como tratar valores no HTML e formatar o tempo.
import { activePowers, powerLegendMarkup, powerListMarkup } from "./components/power-legend.js";
import { brand } from "./components/brand.js";
import { landingMarkup, createRoomButtonContent } from "./components/landing.js";
import { campaignMarkup, INVENTORY_ITEMS, inventorySlotContent } from "./components/campaign.js";
import { compactPowerupLegendMarkup, initializeGameplayGuide, paintPowerupIcons } from "./components/gameplay-guide.js";
import { initializeMenuIntro } from "./components/menu-intro.js";
import { REPLAY_INTRO_EVENT, settingsMenu, initializeSettingsMenu } from "./settings-menu.js";
import { t, text, attr, setText, initializeLanguage } from "./i18n/index.js";
import { escapeHtml } from "./utils/html.js";
import { formatMatchTime } from "./utils/format-time.js";
import "./styles.css";
import "./retro.css";

import {
  initializeAudio,
  playBombExplosionSound,
  playDeathSound,
  playDrawSound,
  playLuaSoftSound,
  playMatchCountdown,
  playPickupSound,
  playWinSound,
  setMenuMusicActive,
  setWalkingSoundActive,
  startBattleTheme,
  startCityAmbience,
  stopMatchAudio,
} from "./audio.js";

import { createInputController } from "./input.js";
import { activeHudPowerups } from "./gameplay-guide.js";
import { reconcileLocalPlayer } from "./netcode.js";

import {
  renderGame,
  startMenuMascotAnimation,
  startResultCharacterAnimation,
  startVictoryAnimation,
} from "./render.js";

import {
  GAME_MODES,
  MOVE_SPEED,
  PLAYER_COLORS,
  ROOM_CAPACITY,
  getRoomCapacity,
} from "../shared/constants.js";

// Registra os eventos de idioma e menu uma vez. Eles continuam ativos quando
// as telas são substituídas, pois usam delegação de eventos no document.
initializeLanguage();
initializeSettingsMenu();
document.addEventListener(REPLAY_INTRO_EVENT, () => {
  renderLanding({ forceIntro: true });
});

// ============================================================
// CONFIGURAÇÕES
// ============================================================

// Elemento principal onde as telas do jogo são renderizadas.
const root = document.querySelector("#app");

// Limite da predição visual utilizada no multiplayer.
// Tolera picos curtos do Render sem congelar no meio de uma casa. A distância
// visual continua limitada no reconciliador, portanto ampliar a janela de tempo
// não permite que o cliente atravesse a arena sem confirmação do servidor.
const MAX_PREDICTION_MS = 650;
// Mesmo em rede local há alguns milissegundos entre snapshots. Este piso evita
// uma microparada visual quando um snapshot novo zera a sua idade.
const MIN_ACTIVE_PREDICTION_MS = 35;
// Tempo da transição entre lobby e partida.
const MATCH_TRANSITION_MS = 680;

// Tempos das animações da tela de resultado.
const WIN_SOUND_MUSIC_CUE_MS = 4150;
const RESULT_BOARD_REVEAL_MS = 1250;
const DRAW_BOARD_REVEAL_MS = 2800;
const TROPHY_ANIMATION_DELAY_MS = 520;

const TROPHY_ANIMATION_DURATION_MS =
  WIN_SOUND_MUSIC_CUE_MS -
  RESULT_BOARD_REVEAL_MS -
  TROPHY_ANIMATION_DELAY_MS;

// ============================================================
// ESTADO GLOBAL DA APLICAÇÃO
// ============================================================

// Conexão com o servidor.
let socket;

// Informações do jogador local.
let player = null;
let stopCampaignBattle = null;

// Último estado da partida recebido do servidor.
let latestSnapshot = null;

// Snapshot utilizado para desenhar movimentos suavemente.
let displaySnapshot = null;

// Controle de entrada do jogador.
let stopInput = null;

let localInput = {
  dx: 0,
  dy: 0,
  drop: false,
  detonate: false,
  special: false,
};

// Controle da renderização.
let animationFrame = null;

// Evita reconstruir o HUD quando nada relevante mudou.
let lastHudSignature = "";

// Controle das animações.
let stopVictoryLoop = null;
let stopMenuMascotLoop = null;

// Timers das telas e animações.
let resultTimers = [];
let matchIntroTimers = [];
let lobbyRevealTimer = null;

// Estados do menu/lobby.
let errorShown = false;
let introShown = false;
let roomTransitionStartedAt = 0;
let pendingLobby = null;
let lobbyMounted = false;
let lastLobbyGameMode = null;

// Informações de latência da conexão.
let latestSnapshotReceivedAt = 0;
let estimatedRtt = 0;
let rttSamples = [];
let latencyTimer = null;


// ============================================================
// FUNÇÕES UTILITÁRIAS
// ============================================================

/**
 * Obtém o código da sala através da URL.
 * Exemplo:
 * /r/ABC123 -> ABC123
 */
const roomFromPath = () =>
  location.pathname
    .match(/^\/r\/([A-Z2-9]{6})\/?$/i)?.[1]
    ?.toUpperCase();


/**
 * Recupera o nome salvo anteriormente no navegador.
 */
const getName = () => localStorage.getItem("blast-name") || t("common.defaultName");

// ============================================================
// CONTROLE DE ANIMAÇÕES E TRANSIÇÕES
// ============================================================

/**
 * Para animações e timers relacionados à tela de vitória.
 */
function stopVictory() {
  stopVictoryLoop?.();
  stopVictoryLoop = null;

  for (const timer of resultTimers) {
    clearTimeout(timer);
  }

  resultTimers = [];
}

/**
 * Para a animação do personagem do menu.
 */
function stopMenuMascot() {
  stopMenuMascotLoop?.();
  stopMenuMascotLoop = null;
}

/**
 * Limpa a transição de entrada/retorno da sala.
 */
function clearRoomTransition() {
  clearTimeout(lobbyRevealTimer);

  lobbyRevealTimer = null;
  roomTransitionStartedAt = 0;
  pendingLobby = null;
}

/**
 * Para os timers da introdução da partida.
 */
function stopMatchIntro() {
  for (const timer of matchIntroTimers) {
    clearTimeout(timer);
  }

  matchIntroTimers = [];
}


// ============================================================
// SNAPSHOTS E RENDERIZAÇÃO EM TEMPO REAL
// ============================================================

/**
 * Cria uma cópia segura do snapshot.
 *
 * O moveTarget também precisa ser copiado para não alterar
 * diretamente os dados recebidos do servidor.
 */
function copySnapshot(state) {
  if (!state) {
    return null;
  }

  return {
    ...state,

    players: state.players.map((candidate) => ({
      ...candidate,

      moveTarget: candidate.moveTarget
        ? { ...candidate.moveTarget }
        : null,
    })),
  };
}

/**
 * Atualiza visualmente o jogador local utilizando
 * reconciliação/predição de movimento.
 */
function updateLocalDisplay(
  current,
  target,
  state,
  elapsed,
  predictionMs,
) {
  Object.assign(
    current,
    reconcileLocalPlayer(
      current,
      target,
      state,
      localInput,
      elapsed,
      predictionMs,
    ),
  );
}

/**
 * Inicia o loop principal de renderização.
 *
 * Jogador local:
 * utiliza predição/reconciliação.
 *
 * Outros jogadores:
 * utilizam suavização/interpolação.
 */
function startRenderLoop() {
  cancelAnimationFrame(animationFrame);

  let lastFrameAt = performance.now();
  // A arena não muda durante uma partida. Guardar essas estruturas evita
  // consultas ao DOM e alocações de Map em cada quadro, reduzindo pausas do GC.
  const canvas = root.querySelector(".arena-wrap canvas");
  const displayById = new Map();
  // Estatísticas leves, apenas no servidor de desenvolvimento, permitem medir
  // a cadência real no navegador sem inserir elementos ou afetar a partida.
  const renderStats = import.meta.env.DEV
    ? {
        frames: 0,
        totalGapMs: 0,
        maxGapMs: 0,
        over25Ms: 0,
        startedAt: lastFrameAt,
      }
    : null;
  if (renderStats) globalThis.__raivoltRenderStats = renderStats;

  const frame = (now) => {
    // requestAnimationFrame já acompanha a frequência física da tela. O antigo
    // prazo manual de 60 Hz pulava um refresh inteiro quando o timestamp chegava
    // frações de milissegundo antes do previsto, alternando entre 60 e 30 FPS.
    const frameGap = Math.max(0, now - lastFrameAt);
    const elapsed = Math.min(50, frameGap);
    lastFrameAt = now;
    if (renderStats) {
      renderStats.frames += 1;
      renderStats.totalGapMs += frameGap;
      renderStats.maxGapMs = Math.max(renderStats.maxGapMs, frameGap);
      if (frameGap > 25) renderStats.over25Ms += 1;
      renderStats.averageGapMs = renderStats.totalGapMs / renderStats.frames;
      renderStats.elapsedMs = now - renderStats.startedAt;
      if (renderStats.frames % 60 === 0) {
        root.dataset.renderStats = JSON.stringify({
          frames: renderStats.frames,
          elapsedMs: Math.round(renderStats.elapsedMs),
          fps: Number((renderStats.frames * 1000 / renderStats.elapsedMs).toFixed(1)),
          averageGapMs: Number(renderStats.averageGapMs.toFixed(2)),
          maxGapMs: Number(renderStats.maxGapMs.toFixed(2)),
          over25Ms: renderStats.over25Ms,
        });
      }
    }

    if (canvas && latestSnapshot) {
      if (!displaySnapshot) {
        displaySnapshot = copySnapshot(latestSnapshot);
      }

      const smoothing = 1 - Math.exp(-elapsed * 0.028);

      const snapshotAge = latestSnapshotReceivedAt
        ? now - latestSnapshotReceivedAt
        : 0;

      const halfRtt = estimatedRtt / 2;
      const networkHorizon = localInput.dx || localInput.dy
        ? Math.max(MIN_ACTIVE_PREDICTION_MS, halfRtt)
        : halfRtt;
      const predictionMs = Math.min(
        MAX_PREDICTION_MS,
        Math.max(0, snapshotAge) + networkHorizon,
      );

      displayById.clear();
      for (const candidate of displaySnapshot.players) {
        displayById.set(candidate.id, candidate);
      }

      const players = latestSnapshot.players.map((target) => {
        const current =
          displayById.get(target.id) || { ...target };

        // Jogador local.
        if (target.id === player?.playerId) {
          updateLocalDisplay(
            current,
            target,
            latestSnapshot,
            elapsed,
            predictionMs,
          );

          const displayX = current.x;
          const displayY = current.y;
          const displayFacing = current.facing;

          const displayMoveTarget = current.moveTarget
            ? { ...current.moveTarget }
            : null;

          Object.assign(current, target, {
            x: displayX,
            y: displayY,
            facing: displayFacing,
            moveTarget: displayMoveTarget,
          });
        }

        // Outros jogadores.
        else {
          current.x += (target.x - current.x) * smoothing;
          current.y += (target.y - current.y) * smoothing;

          const displayX = current.x;
          const displayY = current.y;
          const displayFacing = current.facing;

          Object.assign(current, target, {
            x: displayX,
            y: displayY,
            facing: displayFacing,
          });
        }

        return current;
      });

      Object.assign(displaySnapshot, latestSnapshot, { players });

      renderGame(canvas, displaySnapshot);
    }

    animationFrame = requestAnimationFrame(frame);
  };

  animationFrame = requestAnimationFrame(frame);
}

/**
 * Para o loop de renderização da partida.
 */
function stopRenderLoop() {
  cancelAnimationFrame(animationFrame);

  animationFrame = null;
  displaySnapshot = null;
  if (import.meta.env.DEV) {
    delete globalThis.__raivoltRenderStats;
    delete root.dataset.renderStats;
  }
}


// ============================================================
// MENU PRINCIPAL
// ============================================================

/**
 * Renderiza a tela inicial do Raivolt.
 */
function renderLanding({ forceIntro = false } = {}) {
  closeMapEditor();
  setMenuMusicActive(true);

  stopVictory();
  stopMenuMascot();
  clearRoomTransition();
  stopMatchIntro();

  // A abertura volta a aparecer em cada novo acesso. A preferência persistente
  // usada antes fazia o jogo parecer quebrado depois de um teste que clicasse
  // em "Pular", porque todas as visitas seguintes abriam direto no menu.
  // Durante a mesma página ela ainda roda só uma vez; "Rever intro" força a
  // apresentação novamente e o atalho permite entrar no menu imediatamente.
  const showIntro = forceIntro || !introShown;

  lastLobbyGameMode = null;
  introShown = true;
  player = null;

  // Entrega ao componente apenas os dados usados para montar a página inicial.
  // O nome salvo é preservado; somente o nome padrão vem do dicionário de idioma.
  root.innerHTML = landingMarkup({ showIntro, playerName: getName() });
  paintPowerupIcons(root);
  initializeGameplayGuide(root);

  // O canvas e o botão de início já existem no DOM após a montagem acima.

  // Animação do personagem presente no menu.
  stopMenuMascotLoop = startMenuMascotAnimation(
    root.querySelector("#menu-mascot-canvas"),
  );

  // Passa a função de áudio sem executá-la: a abertura a chama no momento adequado.
  if (showIntro) initializeMenuIntro(root, playLuaSoftSound);

  // Criação de uma nova sala.
  root
    .querySelector("#create-form")
    .addEventListener("submit", async (event) => {
      event.preventDefault();

      const button = event.submitter;

      button.disabled = true;
      button.innerHTML = text("menu.preparing");

      const name = saveName();

      try {
        const response = await fetch("/api/rooms", {
          method: "POST",
        });

        if (!response.ok) throw new Error(t("error.create"));

        const data = await response.json();

        sessionStorage.setItem(
          `blast-host-${data.roomCode}`,
          data.hostToken,
        );

        history.pushState(
          {},
          "",
          data.path,
        );

        connectToRoom(
          data.roomCode,
          name,
          data.hostToken,
        );
      } catch {
        root.querySelector("#form-error").innerHTML = text("error.retry");

        button.disabled = false;

        // Reutiliza o conteúdo original no idioma atual, permitindo tentar novamente.
        button.innerHTML = createRoomButtonContent();
      }
    });

  // Entrada através de código.
  root
    .querySelector("#join-button")
    .addEventListener(
      "click",
      joinFromLanding,
    );

  root.querySelector("#room-code").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      // Enter no campo de código deve entrar na sala, e não enviar o formulário
      // de criação que envolve esse campo. Por isso bloqueamos o submit padrão.
      event.preventDefault();
      joinFromLanding();
    }
  });

  root.querySelector("#campaign-button").addEventListener("click", () => {
    history.pushState({}, "", "/campaign");
    renderCampaign();
  });
}

/** Desmonta o mapa da ilha e o da cidade (só um fica montado por vez). */
function unmountWorlds() {
  unmountCampaignWorld();
  unmountCityWorld();
}

/**
 * Viagem de navio entre a ilha e Ampéria: toca a cutscene e abre o mapa do destino.
 * Na chegada à cidade aparece o letreiro com o nome; na ilha, o personagem desembarca no porto.
 */
function startVoyage(to) {
  if (!travelTo(to)) return;
  unmountWorlds();
  stopCampaignBattle?.();
  const stopScene = playVoyageCutscene(root, to, () => {
    stopCampaignBattle = null;
    history.pushState({}, "", to === "city" ? "/campaign#city" : "/campaign#world");
    renderCampaign({ inside: true, arriving: true });
  });
  stopCampaignBattle = stopScene;
}

/** Prepara a arte do mapa aos poucos enquanto a tela do planeta está aberta, para a entrada ser imediata. */
function warmCampaignArt(tasks) {
  const next = () => {
    if (!root.querySelector("#planet-canvas") || !tasks.length) return;
    tasks.shift()();
    window.setTimeout(next, 60);
  };
  window.setTimeout(next, 500);
}

function renderCampaign({ inside = ["#world", "#port", "#harbor", "#city", "#lab", "#pier", "#cat", "#pond", "#fair", "#plant", "#cargo", "#tower", "#core", "#factory", "#drone", "#krant", "#finale", "#arcade"].includes(location.hash), arriving = false, spawnAt = null } = {}) {
  // O porto só existe na ilha: quem está no continente volta para a cidade.
  if (location.hash === "#harbor" && getCampaignProgress().location !== "city") {
    renderCampaignPort();
    return;
  }
  // O laboratório fica em Ampéria.
  if (location.hash === "#lab" && getCampaignProgress().location === "city") {
    renderLab();
    return;
  }
  // A Torre Krant também (recarregar no meio da batalha final volta para o saguão).
  if (["#krant", "#finale"].includes(location.hash) && getCampaignProgress().location === "city" && isQuestUnlocked(FINALE_QUEST, getCampaignProgress())) {
    history.replaceState({}, "", "/campaign#krant");
    renderKrantLobby();
    return;
  }
  // O Fliperama Volt também (a máquina, ao recarregar a página, volta para o salão).
  if (["#arcade", "#cabinet"].includes(location.hash) && getCampaignProgress().location === "city") {
    renderArcadeHall();
    return;
  }
  unmountWorlds();
  stopCampaignBattle?.();
  stopCampaignBattle = null;
  closeMapEditor();
  // Dentro de Ampéria toca a música calma da cidade com o ambiente de rua (no lugar do tema do menu).
  if (inside && getCampaignProgress().location === "city") startCityAmbience();
  else setMenuMusicActive(true);
  stopVictory();
  stopMenuMascot();
  clearRoomTransition();
  stopMatchIntro();
  player = null;
  const progress = getCampaignProgress();
  const hasBackpack = progress.inventory.includes("captains-backpack");
  const layout = inventoryLayout(progress);
  let selectedHotbar = progress.selectedHotbar;
  const region = progress.location === "city" ? "city" : "island";
  root.innerHTML = campaignMarkup({ inside, region, arriving, progress, portCleared: progress.portCleared, forestCleared: progress.forestCleared, quarryCleared: progress.quarryCleared, krakenCleared: progress.krakenCleared, shipRepaired: progress.shipRepaired, layout, selectedHotbar, hasBackpack, partsFound: shipPartsFound(progress) });
  // Item na mão do personagem: o da casa selecionada da barra rápida.
  const heldItem = () => layout[HOTBAR_START + selectedHotbar] || "";
  const hotbarHud = root.querySelector("#campaign-hotbar");
  const refreshHotbarHud = () => {
    if (!hotbarHud) return;
    hotbarHud.querySelectorAll("[data-hotbar-slot]").forEach((slot) => {
      const index = Number(slot.dataset.hotbarSlot);
      const kind = layout[HOTBAR_START + index];
      slot.classList.toggle("is-filled", Boolean(kind));
      slot.setAttribute("aria-pressed", String(index === selectedHotbar));
      slot.setAttribute("aria-label", kind ? t(INVENTORY_ITEMS[kind].title) : t("campaign.emptySlot", { slot: HOTBAR_START + index + 1 }));
      slot.innerHTML = `${kind ? pixelSvg(INVENTORY_ITEMS[kind].icon) : ""}<small aria-hidden="true">${index + 1}</small>`;
    });
    const held = heldItem();
    hotbarHud.querySelector("#campaign-hotbar-held").textContent = held ? t(INVENTORY_ITEMS[held].title) : t("campaign.hotbarEmptyHand");
    hotbarHud.classList.remove("is-switching");
    void hotbarHud.offsetWidth;
    hotbarHud.classList.add("is-switching");
  };
  const selectHotbar = (index) => {
    if (index < 0 || index >= HOTBAR_SIZE) return;
    selectedHotbar = index;
    selectHotbarSlot(index);
    refreshHotbarHud();
  };
  hotbarHud?.querySelectorAll("[data-hotbar-slot]").forEach((slot) => {
    slot.addEventListener("click", () => selectHotbar(Number(slot.dataset.hotbarSlot)));
  });
  root.querySelector("#campaign-back").addEventListener("click", () => {
    if (inside) {
      history.pushState({}, "", "/campaign");
      renderCampaign({ inside: false });
    } else {
      history.pushState({}, "", "/");
      renderLanding();
    }
  });
  root.querySelector("#campaign-reset")?.addEventListener("click", () => {
    if (!window.confirm(t("campaign.resetConfirm"))) return;
    resetCampaignProgress();
    renderCampaign({ inside: false });
  });
  const enterPlanet = root.querySelector("#enter-planet");
  if (enterPlanet) {
    mountPlanet(root.querySelector("#planet-canvas"));
    warmCampaignArt(getCampaignProgress().location === "city" ? cityWarmup() : islandWarmup());
  }
  if (enterPlanet) enterPlanet.addEventListener("click", () => {
    root.querySelector(".campaign-screen").classList.add("entering-world");
    enterPlanet.disabled = true;
    window.setTimeout(() => {
      history.pushState({}, "", "/campaign#world");
      renderCampaign({ inside: true });
    }, 1250);
  });
  const inventoryToggle = root.querySelector("#campaign-inventory-toggle");
  const inventoryOverlay = root.querySelector("#campaign-inventory-overlay");
  const inventoryClose = root.querySelector("#campaign-inventory-close");
  const inventoryOpen = () => Boolean(inventoryOverlay) && !inventoryOverlay.hidden;
  // Conversa, loja ou mapa abertos por cima da cidade.
  let closeOverlay = null;
  if (inventoryToggle && inventoryOverlay && inventoryClose) {
    let escapeHandler;
    let openedByKey = false;
    // A bolinha piscando só aparece enquanto há item que o jogador ainda não viu.
    inventoryToggle.classList.toggle("has-new-item", hasNewItems(progress));
    const closeInventory = () => {
      inventoryOverlay.hidden = true;
      inventoryToggle.setAttribute("aria-expanded", "false");
      window.removeEventListener("keydown", escapeHandler);
      // Aberta pela tecla E, o foco volta para o jogo: assim Enter e Espaço não reabrem a mochila.
      if (openedByKey) document.activeElement?.blur();
      else inventoryToggle.focus();
      openedByKey = false;
    };
    // Tecla E: abre e fecha a mochila enquanto o jogador anda pela ilha ou pela cidade.
    const onBackpackKey = (event) => {
      if (!inventoryOverlay.isConnected) { window.removeEventListener("keydown", onBackpackKey); return; }
      if (event.code !== "KeyE" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.("input,textarea,select,[contenteditable='true']")) return;
      // Nada de mochila no meio de uma conversa, loja, mapa, viagem ou cutscene.
      if (closeOverlay || stopCampaignBattle) return;
      event.preventDefault();
      if (inventoryOpen()) { closeInventory(); return; }
      inventoryToggle.click();
      openedByKey = true;
    };
    window.addEventListener("keydown", onBackpackKey);
    inventoryToggle.addEventListener("click", () => {
      const opening = inventoryOverlay.hidden;
      inventoryOverlay.hidden = !opening;
      inventoryToggle.setAttribute("aria-expanded", String(opening));
      if (opening) {
        markItemsSeen();
        inventoryToggle.classList.remove("has-new-item");
        escapeHandler = (event) => { if (event.key === "Escape") closeInventory(); };
        window.addEventListener("keydown", escapeHandler);
        inventoryClose.focus();
      } else {
        window.removeEventListener("keydown", escapeHandler);
      }
    });
    inventoryClose.addEventListener("click", closeInventory);
    root.querySelector("#campaign-inventory-backdrop")?.addEventListener("click", closeInventory);
    const loreLabel = root.querySelector("#inventory-lore-label");
    const loreCopy = root.querySelector("#inventory-lore-copy");
    const slots = [...inventoryOverlay.querySelectorAll("[data-inventory-slot]")];
    let heldSlot = null;
    let dragJustFinished = false;
    const loreItems = INVENTORY_ITEMS;
    const abilityNote = root.querySelector("#inventory-ability-note");
    const showLore = (kind) => {
      const item = loreItems[kind];
      if (!item) return;
      slots.forEach((slot) => slot.setAttribute("aria-pressed", String(slot.dataset.inventoryLore === kind)));
      loreLabel.textContent = t(item.title);
      loreCopy.textContent = t(item.copy);
    };
    // As casas de habilidade só aceitam habilidades (e nada sai delas trocando por um item comum).
    const fitsSlot = (kind, slot) => !kind || Number(slot.dataset.inventorySlot) < ABILITY_SLOT_START || isAbilityKind(kind);
    const setSlotItem = (slot, kind) => {
      const slotNumber = Number(slot.dataset.inventorySlot);
      slot.classList.toggle("minecraft-slot-filled", Boolean(kind));
      slot.classList.toggle("inventory-lore-item", Boolean(kind));
      slot.classList.remove("inventory-item-held");
      slot.innerHTML = inventorySlotContent(kind, slotNumber);
      layout[slotNumber] = kind || "";
      if (kind) {
        const itemKey = loreItems[kind].title;
        slot.dataset.inventoryLore = kind;
        slot.setAttribute("aria-label", t(itemKey));
        slot.title = t(itemKey);
        slot.draggable = true;
      } else {
        delete slot.dataset.inventoryLore;
        slot.setAttribute("aria-label", t("campaign.emptySlot", { slot: slotNumber + 1 }));
        slot.removeAttribute("title");
        slot.draggable = false;
      }
    };
    const moveItem = (from, to) => {
      if (!from || !to || from === to) return;
      const sourceKind = from.dataset.inventoryLore || "";
      const destinationKind = to.dataset.inventoryLore || "";
      if (!sourceKind) return;
      if (!fitsSlot(sourceKind, to) || !fitsSlot(destinationKind, from)) {
        if (abilityNote) {
          abilityNote.textContent = t("campaign.abilitySlotsOnly");
          abilityNote.classList.remove("is-warning");
          void abilityNote.offsetWidth;
          abilityNote.classList.add("is-warning");
        }
        from.classList.remove("inventory-item-held");
        heldSlot = null;
        return;
      }
      setSlotItem(from, destinationKind);
      setSlotItem(to, sourceKind);
      heldSlot = null;
      showLore(sourceKind);
      // Guarda as posições e atualiza a barra rápida da tela.
      saveInventoryLayout(layout);
      if (abilityNote && [from, to].some((slot) => Number(slot.dataset.inventorySlot) >= ABILITY_SLOT_START)) {
        abilityNote.classList.remove("is-warning");
        abilityNote.textContent = t("campaign.abilityEquipped", { count: layout.slice(ABILITY_SLOT_START).filter(Boolean).length });
      }
      refreshHotbarHud();
    };
    slots.forEach((slot) => {
      slot.addEventListener("click", () => {
        if (dragJustFinished) { dragJustFinished = false; return; }
        const kind = slot.dataset.inventoryLore;
        if (heldSlot && heldSlot !== slot) {
          moveItem(heldSlot, slot);
          return;
        }
        if (heldSlot === slot) {
          heldSlot = null;
          slot.classList.remove("inventory-item-held");
          return;
        }
        if (kind) {
          heldSlot = slot;
          slot.classList.add("inventory-item-held");
          showLore(kind);
        }
      });
      slot.addEventListener("dragstart", (event) => {
        if (!slot.dataset.inventoryLore) { event.preventDefault(); return; }
        heldSlot = slot;
        event.dataTransfer?.setData("text/plain", slot.dataset.inventorySlot);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
      });
      slot.addEventListener("dragover", (event) => { if (heldSlot && heldSlot !== slot) event.preventDefault(); });
      slot.addEventListener("drop", (event) => {
        event.preventDefault();
        if (!heldSlot) return;
        moveItem(heldSlot, slot);
        dragJustFinished = true;
      });
      slot.addEventListener("dragend", () => {
        slots.forEach((entry) => entry.classList.remove("inventory-item-held"));
        heldSlot = null;
      });
    });
  }
  const startStage = (stageId) => {
    history.pushState({}, "", `/campaign#${stageId}`);
    stopCampaignBattle = startCampaignBattle(root, () => {
      stopCampaignBattle = null;
      history.pushState({}, "", "/campaign#world");
      renderCampaign({ inside: true });
    }, { stageId });
  };
  if (inside && region === "city") {
    // Com qualquer janela aberta, o personagem fica parado.
    const isPaused = () => Boolean(closeOverlay) || inventoryOpen();
    mountCityWorld(root, {
      heldItem,
      onHotbarKey: selectHotbar,
      onSail: () => startVoyage("island"),
      isPaused,
      spawnAt,
      onPlace: (id) => {
        if (id === "fisher") {
          // Seu Tobias conta da rede roubada e oferece a missão debaixo do cais.
          closeOverlay = openFisherTalk(root, {
            onStart: () => {
              closeOverlay = null;
              unmountWorlds();
              history.pushState({}, "", "/campaign#pier");
              stopCampaignBattle = startCampaignBattle(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "fisher" });
              }, { stageId: "pier" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "technician") {
          // Missão principal 1: o técnico pede ajuda do lado de fora e a fase começa dentro da usina.
          closeOverlay = openTechnicianTalk(root, {
            onStart: () => {
              closeOverlay = null;
              if (!isQuestUnlocked(PLANT_QUEST, getCampaignProgress())) return;
              unmountWorlds();
              history.pushState({}, "", "/campaign#plant");
              stopCampaignBattle = startCampaignBattle(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "technician" });
              }, { stageId: "plant" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "informant") {
          // Missão principal 2: o Corvo só sai da caixa (e só deixa entrar no armazém) à noite.
          const talk = () => {
            closeOverlay = openInformantTalk(root, {
              onStart: () => {
                closeOverlay = null;
                if (!isQuestUnlocked(CARGO_QUEST, getCampaignProgress())) return;
                unmountWorlds();
                history.pushState({}, "", "/campaign#cargo");
                stopCampaignBattle = startCampaignBattle(root, () => {
                  stopCampaignBattle = null;
                  history.pushState({}, "", "/campaign#city");
                  renderCampaign({ inside: true, spawnAt: "informant" });
                }, { stageId: "cargo" });
              },
              // Amanheceu no meio da conversa: ele volta para dentro da caixa.
              onDawn: talk,
              onClose: () => { closeOverlay = null; },
            });
          };
          talk();
          return;
        }
        if (id === "doorman") {
          // Missão principal 3: o porteiro pede ajuda e o jogador sobe a prefeitura andar por andar.
          closeOverlay = openDoormanTalk(root, {
            onStart: () => {
              closeOverlay = null;
              if (!isQuestUnlocked(TOWER_QUEST, getCampaignProgress())) return;
              unmountWorlds();
              history.pushState({}, "", "/campaign#tower");
              stopCampaignBattle = startCampaignBattle(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "doorman" });
              }, { stageId: "tower" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "commander") {
          // Missão principal 4: a Comandante Brasa empresta o traje isolante e o jogador entra na praça interditada.
          closeOverlay = openCommanderTalk(root, {
            onStart: () => {
              closeOverlay = null;
              if (!isQuestUnlocked(CORE_QUEST, getCampaignProgress())) return;
              unmountWorlds();
              history.pushState({}, "", "/campaign#core");
              stopCampaignBattle = startCampaignBattle(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "commander" });
              }, { stageId: "core" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "nina") {
          // Missão principal 5: a Nina empresta o conversor e o jogador entra na fábrica de drones.
          closeOverlay = openNinaTalk(root, {
            onStart: () => {
              closeOverlay = null;
              if (!isQuestUnlocked(FACTORY_QUEST, getCampaignProgress())) return;
              unmountWorlds();
              history.pushState({}, "", "/campaign#factory");
              stopCampaignBattle = startCampaignBattle(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "nina" });
              }, { stageId: "factory" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "guard") {
          // O Guarda Bento pede ajuda com os peixes; ao aceitar, começa a fase no lago do parque.
          closeOverlay = openGuardTalk(root, {
            onStart: () => {
              closeOverlay = null;
              unmountWorlds();
              history.pushState({}, "", "/campaign#pond");
              stopCampaignBattle = startCampaignBattle(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "guard" });
              }, { stageId: "pond" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "vendor") {
          // O Zé Caqui pede socorro com as barracas em curto; ao aceitar, começa a fase na feira.
          closeOverlay = openVendorTalk(root, {
            onStart: () => {
              closeOverlay = null;
              unmountWorlds();
              history.pushState({}, "", "/campaign#fair");
              stopCampaignBattle = startCampaignBattle(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "vendor" });
              }, { stageId: "fair" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "courier") {
          // A Lila empresta o Bipe: a missão é um jogo de nave, com tela própria.
          closeOverlay = openCourierTalk(root, {
            onStart: () => {
              closeOverlay = null;
              unmountWorlds();
              history.pushState({}, "", "/campaign#drone");
              stopCampaignBattle = startDroneFlight(root, () => {
                stopCampaignBattle = null;
                history.pushState({}, "", "/campaign#city");
                renderCampaign({ inside: true, spawnAt: "courier" });
              });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id.startsWith("villager:")) {
          closeOverlay = openVillagerTalk(root, id.slice(9), { onClose: () => { closeOverlay = null; } });
          return;
        }
        if (id === "catlady") {
          // Dona Celeste pede ajuda: ao aceitar, o Fiapo aparece num poste e o radar de miados liga.
          closeOverlay = openCatLadyTalk(root, {
            onAccept: () => {
              closeOverlay = null;
              acceptCatQuest();
              renderCampaign({ inside: true, spawnAt: "catlady" });
            },
            onClose: () => { closeOverlay = null; },
          });
          return;
        }
        if (id === "catpole") {
          unmountWorlds();
          history.pushState({}, "", "/campaign#cat");
          stopCampaignBattle = startCampaignBattle(root, () => {
            stopCampaignBattle = null;
            history.pushState({}, "", "/campaign#city");
            // Salvo, o gato já está com a dona; senão, o jogador volta para o pé do poste.
            renderCampaign({ inside: true, spawnAt: isCatLost() ? "catpole" : "catlady" });
          }, { stageId: "cat" });
          return;
        }
        if (id === "lab") {
          history.pushState({}, "", "/campaign#lab");
          renderLab();
          return;
        }
        if (id === "krant") {
          if (!isQuestUnlocked(FINALE_QUEST, getCampaignProgress())) return;
          history.pushState({}, "", "/campaign#krant");
          renderKrantLobby();
          return;
        }
        if (id === "arcade") {
          history.pushState({}, "", "/campaign#arcade");
          renderArcadeHall();
          return;
        }
        closeOverlay = openCityShop(root, id, {
          onClose: (changed) => {
            closeOverlay = null;
            // Comprou algo: redesenha a cidade (mochila e carteira) com o personagem na porta da loja.
            if (changed) renderCampaign({ inside: true, spawnAt: id });
          },
        });
      },
      onOpenMap: (here) => {
        closeOverlay = openCityGuide(root, { here, onClose: () => { closeOverlay = null; } });
      },
    });
    return;
  }
  if (inside) mountCampaignWorld(root, (stageId) => {
    unmountCampaignWorld();
    if (stageId !== "kraken") {
      startStage(stageId);
      return;
    }
    // Pescar nas bolhas: a cutscene dos tentáculos abre a luta contra o Kraken.
    let stopScene = playKrakenIntroCutscene(root, () => {
      stopScene = null;
      startStage("kraken");
    });
    stopCampaignBattle = () => stopScene?.();
  }, {
    portCleared: progress.portCleared,
    forestCleared: progress.forestCleared,
    quarryCleared: progress.quarryCleared,
    krakenCleared: progress.krakenCleared,
    shipRepaired: progress.shipRepaired,
    spawnAtPort: arriving,
    heldItem,
    isPaused: inventoryOpen,
    onHotbarKey: selectHotbar,
    onPortInteract: () => {
      history.pushState({}, "", "/campaign#harbor");
      renderCampaignPort();
    },
  });
}

/** Dentro do laboratório da Dra. Íris, em Ampéria. */
function renderLab() {
  unmountWorlds();
  stopCampaignBattle?.();
  stopCampaignBattle = null;
  closeMapEditor();
  startCityAmbience();
  stopVictory();
  stopMenuMascot();
  clearRoomTransition();
  stopMatchIntro();
  player = null;
  root.innerHTML = labMarkup(getCampaignProgress());
  let closeMap = null;
  const stopLab = mountLab(root, {
    onExit: () => {
      history.pushState({}, "", "/campaign#city");
      renderCampaign({ inside: true, spawnAt: "lab" });
    },
    onOpenMap: () => {
      if (closeMap) return;
      closeMap = openCityGuide(root, { onClose: () => { closeMap = null; } });
    },
  });
  stopCampaignBattle = () => { closeMap?.(); stopLab(); };
}

/** Dentro da Torre Krant: o saguão, o elevador e, lá em cima, a batalha final. */
function renderKrantLobby() {
  unmountWorlds();
  stopCampaignBattle?.();
  stopCampaignBattle = null;
  closeMapEditor();
  startCityAmbience();
  stopVictory();
  stopMenuMascot();
  clearRoomTransition();
  stopMatchIntro();
  player = null;
  const toStreet = () => {
    history.pushState({}, "", "/campaign#city");
    renderCampaign({ inside: true, spawnAt: "krant" });
  };
  root.innerHTML = lobbyMarkup();
  stopCampaignBattle = mountLobby(root, {
    onExit: toStreet,
    onTop: () => {
      unmountWorlds();
      stopCampaignBattle?.();
      history.pushState({}, "", "/campaign#finale");
      stopCampaignBattle = startFinale(root, () => {
        stopCampaignBattle = null;
        toStreet();
      });
    },
  });
}

/** Dentro do Fliperama Volt, em Ampéria. `result` é a partida que acabou de terminar na máquina. */
function renderArcadeHall(result = null) {
  unmountWorlds();
  stopCampaignBattle?.();
  stopCampaignBattle = null;
  closeMapEditor();
  startCityAmbience();
  stopVictory();
  stopMenuMascot();
  clearRoomTransition();
  stopMatchIntro();
  player = null;
  root.innerHTML = arcadeHallMarkup(getCampaignProgress());
  let closeMap = null;
  const stopHall = mountArcadeHall(root, {
    result,
    onExit: () => {
      history.pushState({}, "", "/campaign#city");
      renderCampaign({ inside: true, spawnAt: "arcade" });
    },
    onPlay: () => {
      stopHall();
      closeMap?.();
      history.pushState({}, "", "/campaign#cabinet");
      const stopCabinet = openArcadeCabinet(root, {
        onExit: (played) => {
          stopCampaignBattle = null;
          history.pushState({}, "", "/campaign#arcade");
          renderArcadeHall(played);
        },
      });
      stopCampaignBattle = stopCabinet;
    },
    onOpenMap: () => {
      if (closeMap) return;
      closeMap = openCityGuide(root, { onClose: () => { closeMap = null; } });
    },
  });
  stopCampaignBattle = () => { closeMap?.(); stopHall(); };
}

function renderCampaignPort() {
  unmountWorlds();
  stopCampaignBattle?.();
  stopCampaignBattle = null;
  closeMapEditor();
  setMenuMusicActive(true);
  stopVictory();
  stopMenuMascot();
  clearRoomTransition();
  stopMatchIntro();
  player = null;
  const progress = getCampaignProgress();
  const hasBackpack = progress.inventory.includes("captains-backpack");
  const shipState = { shipRepaired: progress.shipRepaired, canRepair: canRepairShip(progress) };
  root.innerHTML = campaignPortMarkup({ hasBackpack, partsFound: shipPartsFound(progress), hasCaptain: progress.forestCleared, ...shipState });
  mountPortView(root.querySelector("#port-hub-view"));
  const portCaptain = root.querySelector("#port-captain-canvas")?.getContext("2d");
  if (portCaptain) drawCaptain(portCaptain, 32, 70, 0);
  root.querySelector("#campaign-port-back").addEventListener("click", () => {
    history.pushState({}, "", "/campaign#world");
    renderCampaign({ inside: true });
  });
  mountShipScanner(root, shipState);
  mountShipRepair(root);
  root.querySelector("#campaign-travel-city")?.addEventListener("click", () => startVoyage("city"));
}

/**
 * Consertar o navio: com as quatro peças, o botão aparece depois do scan.
 * Um clarão cobre o casco, as peças saem da mochila e o porto volta com o navio inteiro.
 */
function mountShipRepair(root) {
  const button = root.querySelector("#campaign-repair-ship");
  const scene = root.querySelector("#port-ship-scene");
  const status = root.querySelector("#ship-scan-status");
  if (!button || !scene || !status) return;
  button.addEventListener("click", () => {
    if (!repairShip()) return;
    playPickupSound();
    button.disabled = true;
    root.querySelector("#campaign-inspect-ship")?.setAttribute("disabled", "");
    status.textContent = t("campaign.repairing");
    scene.classList.remove("is-scanning", "is-scanned");
    scene.classList.add("is-repairing");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      if (!scene.isConnected) return;
      renderCampaignPort();
      root.querySelector("#port-ship-scene")?.classList.add("is-just-repaired");
      root.querySelector("#campaign-inspect-ship")?.focus();
    }, reducedMotion ? 0 : 1400);
  });
}

/**
 * Examinar o navio: o holograma da mochila varre o casco, marca os sinais
 * das peças um a um e escreve o resultado numa caixa de diálogo arcade.
 */
function mountShipScanner(root, shipState = {}) {
  const button = root.querySelector("#campaign-inspect-ship");
  const scene = root.querySelector("#port-ship-scene");
  const status = root.querySelector("#ship-scan-status");
  const result = root.querySelector("#campaign-inspect-result");
  const typed = root.querySelector("#campaign-inspect-typed");
  if (!button || !scene || !status || !result || !typed) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const message = t(examineResultKey(shipState));
  const repairButton = root.querySelector("#campaign-repair-ship");
  let timer = 0;
  let typing = 0;
  button.addEventListener("click", () => {
    clearTimeout(timer);
    clearInterval(typing);
    scene.classList.remove("is-scanned");
    result.hidden = true;
    result.classList.remove("is-done");
    typed.textContent = "";
    void scene.offsetWidth;
    scene.classList.add("is-scanning");
    status.textContent = t("campaign.scanning");
    button.disabled = true;
    timer = window.setTimeout(() => {
      if (!scene.isConnected) return;
      scene.classList.remove("is-scanning");
      scene.classList.add("is-scanned");
      status.textContent = t("campaign.scanComplete");
      result.hidden = false;
      const finish = () => {
        clearInterval(typing);
        typed.textContent = message;
        result.classList.add("is-done");
        button.disabled = false;
        button.querySelector("span").textContent = t("campaign.scanAgain");
        if (repairButton) repairButton.hidden = false;
      };
      if (reducedMotion) { finish(); return; }
      let index = 0;
      typing = window.setInterval(() => {
        if (!typed.isConnected) { clearInterval(typing); return; }
        index += 1;
        typed.textContent = message.slice(0, index);
        if (index >= message.length) finish();
      }, 24);
      result.onclick = finish;
    }, reducedMotion ? 0 : 1900);
  });
}

/**
 * Salva o nome do jogador no navegador.
 */
function saveName() {
  const name = (root.querySelector("#player-name")?.value || getName()).trim().slice(0, 16) || t("common.defaultName");
  localStorage.setItem("blast-name", name);
  return name;
}

/**
 * Entra em uma sala utilizando o código informado no menu.
 */
function joinFromLanding() {
  const code = root.querySelector("#room-code").value.trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(code)) { root.querySelector("#form-error").innerHTML = text("error.code"); return; }
  const name = saveName();
  history.pushState({}, "", `/r/${code}`);
  connectToRoom(code, name);
}

/**
 * Tela exibida quando o jogador entra diretamente
 * através de um link de convite.
 */
function renderDirectJoin(code) {
  setMenuMusicActive(true);
  root.innerHTML = `<main class="center-shell"><nav>${brand()}${settingsMenu()}</nav><form class="compact-card" id="direct-join"><div class="card-kicker">${text("common.room", { code })}</div><h2>${text("join.invited")}</h2><p>${text("join.description")}</p><label for="player-name">${text("join.name")}</label><input id="player-name" maxlength="16" autocomplete="nickname" value="${escapeHtml(getName())}" required /><button class="primary" type="submit">${text("join.enter")} <span>→</span></button><a href="/" class="text-link">${text("common.back")}</a></form></main>`;
  root.querySelector("#direct-join").addEventListener("submit", (event) => { event.preventDefault(); connectToRoom(code, saveName(), sessionStorage.getItem(`blast-host-${code}`)); });
}

/**
 * Mostra a tela enquanto a conexão com a sala é criada.
 */
function renderConnecting(code) {
  setMenuMusicActive(true);
  root.innerHTML = `<main class="room-transition"><div class="settings-corner">${settingsMenu()}</div><div class="transition-grid" aria-hidden="true"></div><div class="transition-radar" aria-hidden="true"><i></i><i></i><i></i></div><section class="transition-content" role="status"><span class="transition-kicker">${text("common.room", { code })}</span><div class="transition-logo"><i aria-hidden="true"></i><img src="/raivolt-logo.png" alt="Raivolt" /></div><div class="transition-copy"><b>${text("transition.opening")}</b><span>${text("transition.sync")}</span></div><div class="transition-track"><i></i></div></section><div class="transition-tip"><span>●</span> ${text("transition.explosion")}</div></main>`;
}


// ============================================================
// CONEXÃO COM O SERVIDOR
// ============================================================

/**
 * Abre a conexão WebSocket e solicita entrada na sala.
 */
function connectToRoom(
  code,
  name,
  hostToken = null,
) {
  clearInterval(latencyTimer);

  latencyTimer = null;
  estimatedRtt = 0;
  rttSamples = [];

  clearRoomTransition();

  lobbyMounted = false;
  roomTransitionStartedAt = performance.now();

  renderConnecting(code);

  errorShown = false;

  const protocol =
    location.protocol === "https:"
      ? "wss:"
      : "ws:";

  socket = new WebSocket(
    `${protocol}//${location.host}/ws`,
  );

  socket.addEventListener(
    "open",
    () => {
      socket.send(
        JSON.stringify({
          type: "join",
          roomCode: code,
          name,
          hostToken,
        }),
      );
    },
  );

  socket.addEventListener(
    "message",
    (event) => {
      handleMessage(
        JSON.parse(event.data),
      );
    },
  );

  socket.addEventListener(
    "close",
    () => {
      clearInterval(latencyTimer);

      latencyTimer = null;

      if (!errorShown && player) {
        showToast(
          "error.connection",
          true,
        );
      }
    },
  );
}

/**
 * Envia uma mensagem para o servidor.
 */
function send(message) {
  if (
    socket?.readyState ===
    WebSocket.OPEN
  ) {
    socket.send(
      JSON.stringify(message),
    );
  }
}

/**
 * Mede periodicamente a latência entre cliente e servidor.
 */
function startLatencyMonitoring() {
  clearInterval(latencyTimer);

  const ping = () => {
    send({
      type: "ping",
      clientTime: Date.now(),
    });
  };

  ping();

  latencyTimer = setInterval(
    ping,
    2000,
  );
}

/**
 * Processa todas as mensagens recebidas pelo WebSocket.
 */
function handleMessage(message) {
  if (message.type === 'mapError') { showMapError(message.key); return; }
  // Jogador entrou na sala.
  if (message.type === "joined") {
    player = message;
    startLatencyMonitoring();
  }

  // Resposta do servidor utilizada para calcular latência.
  else if (message.type === "pong") {
    const sample =
      Date.now() -
      Number(message.clientTime);

    if (
      Number.isFinite(sample) &&
      sample >= 0 &&
      sample < 5000
    ) {
      rttSamples.push(sample);

      if (rttSamples.length > 12) {
        rttSamples.shift();
      }

      /*
       * Usa o primeiro quartil em vez do menor valor isolado: continua
       * ignorando picos de fila, mas não subestima permanentemente conexões
       * remotas como a do Render. A média exponencial impede mudanças bruscas
       * na distância prevista do jogador.
       */
      const ordered = [...rttSamples].sort((left, right) => left - right);
      const baseline = ordered[Math.floor((ordered.length - 1) * 0.25)];
      estimatedRtt = estimatedRtt
        ? estimatedRtt * 0.8 + baseline * 0.2
        : baseline;
    }
  }

  // Retorno para o lobby depois de uma partida.
  else if (
    message.type === "lobbyReturn"
  ) {
    renderLobbyReturnTransition(
      message,
    );
  }

  // Atualização do lobby.
  else if (
    message.type === "lobby"
  ) {
    queueLobbyReveal(message);
  }

  // Início da partida.
  else if (
    message.type === "matchStart"
  ) {
    transitionToMatch(message);
  }

  // Novo estado da partida.
  else if (
    message.type === "snapshot"
  ) {
    playSnapshotEffects(
      latestSnapshot,
      message,
    );

    latestSnapshot = message;

    latestSnapshotReceivedAt =
      performance.now();

    updateHud(message);
  }

  // Fim da partida.
  else if (
    message.type === "matchEnd"
  ) {
    renderResult(
      message.winnerSlot,
      message.standings || [],
      message.reason,
    );
  }

  // Atualização do anfitrião.
  else if (
    message.type === "host"
  ) {
    player.isHost =
      message.hostId ===
      player.playerId;
  }

  // Erro retornado pelo servidor.
  else if (
    message.type === "error"
  ) {
    renderError(message);
  }
}

/**
 * Detecta eventos comparando o snapshot anterior
 * com o snapshot atual e toca os efeitos necessários.
 */
function playSnapshotEffects(
  previous,
  current,
) {
  if (
    !previous?.players ||
    !current?.players
  ) {
    return;
  }

  // Detecta bombas que desapareceram.
  const currentBombIds = new Set(
    (current.bombs || []).map(
      (bomb) => bomb.id,
    ),
  );

  if (
    (previous.bombs || []).some(
      (bomb) =>
        !currentBombIds.has(bomb.id),
    )
  ) {
    playBombExplosionSound();
  }

  // Detecta morte de jogadores.
  if (
    previous.players.some(
      (oldPlayer) =>
        oldPlayer.alive &&
        current.players.some(
          (nextPlayer) =>
            nextPlayer.id ===
              oldPlayer.id &&
            !nextPlayer.alive,
        ),
    )
  ) {
    playDeathSound();
  }

  const oldSelf =
    previous.players.find(
      (candidate) =>
        candidate.id ===
        player?.playerId,
    );

  const nextSelf =
    current.players.find(
      (candidate) =>
        candidate.id ===
        player?.playerId,
    );

  const moved = Boolean(
    oldSelf?.alive &&
      nextSelf?.alive &&
      (
        oldSelf.x !== nextSelf.x ||
        oldSelf.y !== nextSelf.y
      ),
  );

  setWalkingSoundActive(moved);

  // Interrompe teclado, toque, heartbeat de rede e predição assim que a morte
  // autoritativa chega. O servidor já ignorava o morto; agora o cliente também.
  // No modo Super, a morte transfere o jogador para a borda para que ele ainda
  // possa se mover e tentar o revive. Só encerre os controles após eliminação
  // definitiva (fora da arena e sem estado de borda).
  if (nextSelf?.alive === false && !nextSelf?.edgeActive && stopInput) {
    stopInput();
    stopInput = null;
    localInput = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
    setWalkingSoundActive(false);
    root.querySelector(".game-shell")?.classList.add("local-player-out");
    for (const control of root.querySelectorAll("[data-action]")) {
      control.disabled = true;
    }
  }
}


// ============================================================
// LOBBY
// ============================================================

/**
 * Transição exibida quando uma rodada termina
 * e os jogadores retornam para o lobby.
 */
function renderLobbyReturnTransition(message) {
  stopVictory();
  stopMatchAudio();
  setMenuMusicActive(true);
  stopMatchIntro();
  stopInput?.();
  stopInput = null;
  stopRenderLoop();
  clearRoomTransition();
  lobbyMounted = false;
  roomTransitionStartedAt = performance.now();
  const roster = (latestSnapshot?.players || []).map((candidate) => `<span style="--return-color:${PLAYER_COLORS[candidate.slot]}"><img src="/player-avatar-${candidate.slot + 1}.png" alt="${escapeHtml(candidate.name)}" /></span>`).join("");
  root.innerHTML = `<main class="room-transition return-transition"><div class="settings-corner">${settingsMenu()}</div><div class="transition-grid" aria-hidden="true"></div><div class="transition-radar" aria-hidden="true"><i></i><i></i><i></i></div><section class="transition-content" role="status"><span class="transition-kicker">${text("transition.finished")}</span><div class="transition-logo"><i aria-hidden="true"></i><img src="/raivolt-logo.png" alt="Raivolt" /></div><div class="transition-copy"><b>${text("transition.returning")}</b><span>${text("transition.regroup")}</span></div><div class="return-roster">${roster}</div><div class="transition-track"><i style="animation-duration:${Math.max(800, Number(message?.transitionMs) || 1320) - 170}ms"></i></div></section><div class="transition-tip"><span>●</span> ${text("transition.rematch")}</div></main>`;
}

/**
 * Aguarda a animação de conexão terminar
 * antes de revelar o lobby.
 */
function queueLobbyReveal(lobby) {
  if (!roomTransitionStartedAt) {
    renderLobby(lobby);
    return;
  }

  pendingLobby = lobby;

  if (lobbyRevealTimer) {
    return;
  }

  const remaining = Math.max(
    0,
    1320 -
      (
        performance.now() -
        roomTransitionStartedAt
      ),
  );

  lobbyRevealTimer = setTimeout(
    () => {
      lobbyRevealTimer = null;
      roomTransitionStartedAt = 0;

      const nextLobby =
        pendingLobby;

      pendingLobby = null;

      if (nextLobby) {
        renderLobby(nextLobby);
      }
    },
    remaining,
  );
}

/**
 * Faz a animação de saída do lobby
 * antes de abrir a arena.
 */
function transitionToMatch(start) {
  const lobbyShell = root.querySelector(".lobby-shell");
  if (!lobbyShell) {
    renderMatch(start);
    return;
  }
  stopMatchIntro();
  const transitionStartedAt = performance.now();
  lobbyShell.classList.add("match-starting");
  root.insertAdjacentHTML("beforeend", `<section class="match-loading-transition" role="status" aria-live="assertive"><div class="match-loading-grid" aria-hidden="true"></div><div class="match-loading-beam" aria-hidden="true"></div><div class="match-loading-content"><span>${text("transition.confirmed")}</span><img src="/raivolt-logo.png" alt="Raivolt" /><b>${text("transition.entering")}</b><div><i></i></div></div></section>`);
  matchIntroTimers.push(setTimeout(() => {
    const elapsed = performance.now() - transitionStartedAt;
    const networkTravel = estimatedRtt / 2;
    renderMatch({ ...start, countdownMs: Math.max(3200, (Number(start.countdownMs) || 4420) - elapsed - networkTravel) });
  }, MATCH_TRANSITION_MS));
}

/**
 * Renderiza o lobby e todas as opções
 * disponíveis antes da partida.
 */
function renderLobby(lobby) {
  setMenuMusicActive(true, lobby.gameMode);
  stopVictory();
  stopMenuMascot();
  stopInput?.();
  stopInput = null;
  stopRenderLoop();
  stopMatchIntro();
  const isHost = lobby.hostId === player.playerId;
  player.isHost = isHost;
  const ownSlot = lobby.slots.find((slot) => slot.id === player.playerId);
  const roomUrl = `${location.origin}/r/${player.roomCode}`;
  const onlineCount = lobby.slots.filter((slot) => slot.kind === "human").length;
  const capacity = getRoomCapacity(lobby.gameMode);
  const occupiedCount = lobby.slots.filter((slot) => slot.kind !== "empty").length;
  const canUseClassic = occupiedCount <= getRoomCapacity(GAME_MODES.CLASSIC);
  const hasManualBots = lobby.slots.some((slot) => slot.kind === "bot" && slot.manual);
  const firstLobbyRender = !lobbyMounted;
  const botDifficulty = ["easy", "normal", "hard"].includes(lobby.botDifficulty) ? lobby.botDifficulty : "normal";
  const difficultyOptions = [
    { value: "easy", label: text("difficulty.easy"), detail: text("difficulty.easyDetail"), icon: "Ⅰ" },
    { value: "normal", label: text("difficulty.normal"), detail: text("difficulty.normalDetail"), icon: "Ⅱ" },
    { value: "hard", label: text("difficulty.hard"), detail: text("difficulty.hardDetail"), icon: "Ⅲ" },
  ];
  const botDifficultyPanel = isHost && onlineCount === 1
    ? `<section class="bot-difficulty-panel"><header><span>${text("difficulty.solo")}</span><b>${text("difficulty.title")}</b></header><div class="bot-difficulty-options" role="group" ${attr("aria-label", "difficulty.choose")}>${difficultyOptions.map((option) => `<button type="button" class="${option.value === botDifficulty ? "active" : ""}" data-bot-difficulty="${option.value}" aria-pressed="${option.value === botDifficulty}"><i aria-hidden="true">${option.icon}</i><span>${option.label}<small>${option.detail}</small></span></button>`).join("")}</div><p>${text("difficulty.available")}</p></section>`
    : "";
  const gameMode = lobby.gameMode === GAME_MODES.SUPER ? GAME_MODES.SUPER : GAME_MODES.CLASSIC;
  const modeChanged = lobbyMounted && lastLobbyGameMode && lastLobbyGameMode !== gameMode;
  const switchDirection = modeChanged ? (gameMode === GAME_MODES.SUPER ? "switch-to-super" : "switch-to-classic") : "";
  lastLobbyGameMode = gameMode;
  const modePanel = `<section class="mode-panel"><header><span>${text("mode.rules")}</span><b>${text("mode.choose")}</b><small>${isHost ? text("mode.hostRules") : text("mode.guestRules")}</small></header><div class="mode-options" role="group" ${attr("aria-label", "mode.label")}><button type="button" data-game-mode="classic" class="mode-card classic ${gameMode === GAME_MODES.CLASSIC ? "active" : ""}" aria-pressed="${gameMode === GAME_MODES.CLASSIC}" ${isHost && canUseClassic ? "" : "disabled"}><i class="mode-icon">ϟ</i><span><strong>RAIVOLT</strong><small>${text("mode.classicItems")}</small><em>${text("mode.classicDescription")} · ${text("mode.capacity", { capacity: getRoomCapacity(GAME_MODES.CLASSIC) })}</em></span><b>${text("mode.classic")}</b></button><button type="button" data-game-mode="super" class="mode-card super ${gameMode === GAME_MODES.SUPER ? "active" : ""}" aria-pressed="${gameMode === GAME_MODES.SUPER}" ${isHost ? "" : "disabled"}><i class="mode-icon">ϟ</i><span><strong>RAIVOLT OVERDRIVE</strong><small>${text("mode.superItems")}</small><em>${text("mode.superDescription")} · ${text("mode.capacity", { capacity: getRoomCapacity(GAME_MODES.SUPER) })}</em></span><b>OVERDRIVE</b></button></div></section>`;
  const botControlPanel = isHost ? `
    <section class="bot-control-panel">
      <header><span>${text("bots.team")}</span><b>${text("bots.title")}</b></header>
      <div class="bot-control-buttons">
        <button type="button" id="add-bot-button" ${occupiedCount >= capacity ? "disabled" : ""}>${text("bots.add")}</button>
        <button type="button" id="remove-bot-button" ${hasManualBots ? "" : "disabled"}>${text("bots.remove")}</button>
      </div>
      <p>${text("bots.help", { capacity })}</p>
    </section>` : "";
  lobbyMounted = true;
  const squadPreview = lobby.slots.map((slot) => slot.kind === "empty"
    ? `<i class="squad-empty" aria-hidden="true">+</i>`
    : `<img src="/player-avatar-${slot.slot + 1}.png" alt="${escapeHtml(slot.name)}" />`).join("");
  root.innerHTML = `<main class="lobby-shell ${firstLobbyRender ? "lobby-entering" : ""} ${gameMode === GAME_MODES.SUPER ? "super-lobby" : ""} ${modeChanged ? `mode-switching ${switchDirection}` : ""}"><div class="lobby-backdrop" aria-hidden="true"><i></i><i></i><i></i></div><nav class="lobby-nav">${brand()}${settingsMenu()}<div class="room-chip"><i></i><span>${text("lobby.active")}</span><b>${escapeHtml(player.roomCode)}</b></div></nav><section class="lobby-heading"><div class="lobby-heading-copy"><div class="eyebrow"><span>●</span> ${text("lobby.waitingRoom")}</div><h2>${text("lobby.build")}<br><strong>${text("lobby.squad")}</strong></h2><p>${isHost ? text("lobby.hostDescription") : text("lobby.guestDescription")}</p></div><aside class="lobby-squad-card"><span>${text("lobby.currentTeam")}</span><b>${onlineCount}<small>/${capacity}</small></b><em>${text("lobby.onlinePlayers")}</em><div class="squad-preview">${squadPreview}</div></aside></section><section class="lobby-grid"><div class="players-panel"><div class="panel-title"><span><i></i> ${text("lobby.roster")}</span><b>${text("lobby.onlineCount", { count: onlineCount, capacity })}</b></div><div class="slot-list">${lobby.slots.map((slot) => slotMarkup(slot, lobby.hostId)).join("")}</div></div><aside class="invite-panel"><div class="invite-panel-heading"><div><span>${text("lobby.invite")}</span><b>${text("lobby.callTeam")}</b></div><i aria-hidden="true">✦</i></div><label>${text("lobby.link")}</label><div class="copy-row"><input readonly value="${escapeHtml(roomUrl)}" ${attr("aria-label", "lobby.roomLink")} /><button id="copy-link" ${attr("aria-label", "lobby.copyLabel")}>${text("lobby.copy")}</button></div><div class="room-pass" ${attr("aria-label", "common.roomCodeValue", { code: player.roomCode })}><div class="pass-pixels" aria-hidden="true"></div><span><small>${text("common.roomCodeLabel")}</small><strong>${escapeHtml(player.roomCode)}</strong><em>${text("lobby.characters")}</em></span></div><p>${text("lobby.linkHelp", { capacity })}</p>${botDifficultyPanel}${botControlPanel}</aside></section><section class="lobby-actions"><div class="lobby-action-copy"><span>${text("lobby.status")}</span><b>${ownSlot?.ready ? text("lobby.youReady") : text("lobby.confirm")}</b></div><button class="ready-button ${ownSlot?.ready ? "active" : ""}" id="ready-button">${ownSlot?.ready ? text("lobby.ready") : text("lobby.imReady")}</button>${isHost ? `<button class="primary start-button" id="start-button"><span><small>${text("common.host")}</small>${text("lobby.start")}</span><b>▶</b></button>` : `<div class="host-wait"><i></i> ${text("common.waitHost")}</div>`}</section></main>`;
  root.querySelector(".lobby-heading-copy")?.insertAdjacentHTML("beforeend", `<label class="lobby-player-name" for="lobby-player-name"><span>${text("lobby.playerName")}</span><input id="lobby-player-name" maxlength="16" autocomplete="nickname" value="${escapeHtml(ownSlot?.name || getName())}" /><small>${text("lobby.nameHelp")}</small></label>`);
  root.querySelector(".lobby-grid")?.insertAdjacentHTML("beforebegin", modePanel);
  mountMapStudio(root, lobby, isHost, send);
  if (!canUseClassic) {
    root.querySelector(".mode-panel")?.insertAdjacentHTML("beforeend", `<p class="mode-capacity-hint">${text("mode.classicFull")}</p>`);
  }
  root.querySelector("#add-bot-button")?.addEventListener("click", () => send({ type: "addBot" }));
  root.querySelector("#remove-bot-button")?.addEventListener("click", () => send({ type: "removeBot" }));
  root.querySelector("#copy-link").addEventListener("click", async () => { await navigator.clipboard.writeText(roomUrl); root.querySelector("#copy-link").innerHTML = text("lobby.copied"); });
  root.querySelector("#ready-button").addEventListener("click", () => send({ type: "ready", ready: !ownSlot?.ready }));
  root.querySelector("#lobby-player-name")?.addEventListener("change", (event) => {
    const name = event.currentTarget.value.trim().slice(0, 16) || t("common.defaultName");
    event.currentTarget.value = name;
    localStorage.setItem("blast-name", name);
    send({ type: "playerName", name });
  });
  for (const button of root.querySelectorAll("[data-bot-difficulty]")) {
    button.addEventListener("click", () => send({ type: "botDifficulty", difficulty: button.dataset.botDifficulty }));
  }
  for (const button of root.querySelectorAll("[data-game-mode]")) {
    button.addEventListener("click", () => send({ type: "gameMode", mode: button.dataset.gameMode }));
  }
  root.querySelector("#start-button")?.addEventListener("click", (event) => {
    event.currentTarget.disabled = true;
    event.currentTarget.classList.add("starting");
    event.currentTarget.closest(".lobby-shell")?.classList.add("match-queued");
    event.currentTarget.querySelector("span").innerHTML = `<small>${text("common.preparing")}</small>${text("transition.opening")}`;
    send({ type: "start" });
  });
}

/**
 * Gera o HTML de cada vaga da sala.
 */
function slotMarkup(slot, hostId) {
  const color = PLAYER_COLORS[slot.slot];
  if (slot.kind === "empty") return `<div class="player-slot empty" style="--slot-color:${color}"><span class="slot-number">0${slot.slot + 1}</span><i aria-hidden="true">+</i><div><b>${text("slot.open")}</b><small>${text("slot.waiting")}</small></div><em>${text("slot.available")}</em></div>`;
  return `<div class="player-slot occupied" style="--slot-color:${color}"><span class="slot-number">0${slot.slot + 1}</span><img src="/player-avatar-${slot.slot + 1}.png" alt="" /><div><b>${escapeHtml(slot.name)} ${slot.id === hostId ? `<mark>${text("common.host")}</mark>` : ""}</b><small>${slot.kind === "bot" ? text("slot.bot") : text("slot.connected")} · ${characterFor(slot.slot).name}</small></div><span class="slot-trophies" ${attr("title", "common.trophyCount", { count: Number(slot.trophies) || 0 })}><img src="/trophy-pixel.png" alt="" /><b>${Number(slot.trophies) || 0}</b></span><em class="${slot.ready ? "is-ready" : ""}">${slot.ready ? text("slot.ready") : text("slot.notReady")}</em></div>`;
}


// ============================================================
// PARTIDA
// ============================================================

/**
 * Renderiza a tela da partida e inicia
 * canvas, countdown, áudio e controles.
 */
function renderMatch(start) {
  closeMapEditor();
  setMenuMusicActive(false);
  stopVictory();
  stopMenuMascot();
  stopMatchIntro();
  stopInput?.();
  stopInput = null;
  localInput = { dx: 0, dy: 0, drop: false, detonate: false, special: false };
  latestSnapshot = { ...start, bombs: start.bombs || [], blasts: start.blasts || [], powerups: start.powerups || [], fallingBlocks: start.fallingBlocks || [] };
  latestSnapshotReceivedAt = performance.now();
  displaySnapshot = copySnapshot(latestSnapshot);
  lastHudSignature = "";
  const countdownMs = Math.max(1200, Number(start.countdownMs) || 4420);
  const initialMatchTime = formatMatchTime(start.durationMs || 90_000);
  const roster = start.players.map((candidate) => `<span style="--intro-color:${PLAYER_COLORS[candidate.slot]}"><img src="/player-avatar-${candidate.slot + 1}.png" alt="${escapeHtml(candidate.name)}" /><b>P${candidate.slot + 1}</b></span>`).join("");
  root.innerHTML = `<main class="game-shell match-pending"><header class="game-header">${brand()}${settingsMenu()}<div class="match-label"><span>${text("common.room", { code: player.roomCode })}</span><b>${text("match.lastAlive")}</b></div><div class="match-timer" id="match-timer" role="timer" ${attr("aria-label", "match.timeLabel")}><small>${text("match.time")}</small><b>${initialMatchTime}</b></div></header><section class="game-layout"><div class="arena-wrap"><canvas width="520" height="440" ${attr("aria-label", "match.arena")}></canvas><div class="corner-mark top-left"></div><div class="corner-mark bottom-right"></div></div><aside class="match-sidebar"><div class="panel-title"><span>${text("match.survivors")}</span><b id="alive-count">${text("match.aliveMany", { count: start.players.filter((candidate) => candidate.alive).length })}</b></div><div id="hud-players"></div>${powerLegendMarkup()}<div class="controls-card"><span>${text("controls.title")}</span><p><kbd>WASD</kbd> ${text("controls.or")} <kbd>↑↓←→</kbd> ${text("controls.move")}</p><p><kbd>${text("controls.space")}</kbd> ${text("controls.drop")}</p></div></aside></section><div class="touch-controls" ${attr("aria-label", "controls.touch")}><div class="dpad"><button data-action="up" ${attr("aria-label", "controls.up")}>↑</button><button data-action="left" ${attr("aria-label", "controls.left")}>←</button><button data-action="down" ${attr("aria-label", "controls.down")}>↓</button><button data-action="right" ${attr("aria-label", "controls.right")}>→</button></div><button class="bomb-button" data-action="drop" ${attr("aria-label", "controls.drop")}>${text("controls.bomb")}</button></div></main><section class="match-intro" id="match-intro" role="status" aria-live="assertive"><div class="settings-corner">${settingsMenu()}</div><div class="match-intro-grid" aria-hidden="true"></div><div class="match-intro-burst" aria-hidden="true"></div><div class="match-intro-content"><span class="match-intro-kicker">${text("common.room", { code: player.roomCode })}</span><div class="match-intro-logo"><i></i><img src="/raivolt-logo.png" alt="Raivolt" /></div><div class="countdown-stage"><span>${text("match.starts")}</span><b id="countdown-number">…</b><strong class="go-signal" aria-hidden="true">${text("match.go")}</strong><em id="countdown-label">${text("match.getReady")}</em></div><div class="match-intro-roster">${roster}</div></div></section>`;
  // O botão de iniciar fica no fim de um lobby alto. Ao trocar todo o DOM, o
  // navegador preservava aquele scroll e a arena parecia "descer" sozinha.
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  const isSuperMode = start.mode === GAME_MODES.SUPER;
  root.querySelector(".game-shell")?.classList.toggle("super-mode", isSuperMode);
  setText(root.querySelector(".match-label b"), isSuperMode ? "match.super" : "match.classic");
  setText(root.querySelector(".match-intro-kicker"), "match.intro", { code: player.roomCode, mode: isSuperMode ? "RAIVOLT OVERDRIVE" : "RAIVOLT" });
  if (isSuperMode) {
    root.querySelector(".controls-card")?.insertAdjacentHTML("beforeend", `<p><kbd>E</kbd> ${text("controls.detonate")}</p><p><kbd>Q</kbd> ${text("controls.throw")}</p>`);
    root.querySelector(".match-sidebar")?.insertAdjacentHTML("beforeend", compactPowerupLegendMarkup());
    root.querySelector(".touch-controls")?.insertAdjacentHTML("beforeend", `<div class="power-buttons"><button data-action="detonate" ${attr("aria-label", "controls.remoteLabel")}>${text("controls.remote")}</button><button data-action="special" ${attr("aria-label", "controls.gloveLabel")}>${text("controls.glove")}</button></div>`);
    paintPowerupIcons(root);
  }
  // O modo clássico não tem itens, então a legenda aparece apenas no Super.
  const legend = root.querySelector("#power-legend");
  legend.hidden = !isSuperMode;
  // Começa sempre fechada. Abrir automaticamente aumentava a página no mesmo
  // instante da transição e deslocava a arena, sobretudo em notebooks baixos.
  legend.open = false;
  renderGame(root.querySelector("canvas"), latestSnapshot);
  updateHud(latestSnapshot);
  startRenderLoop();
  const intro = root.querySelector("#match-intro");
  const number = root.querySelector("#countdown-number");
  const label = root.querySelector("#countdown-label");
  const setCountdown = (value) => {
    if (!number) return;
    number.classList.remove("count-pop");
    void number.offsetWidth;
    number.textContent = value;

    number.classList.add("count-pop");
  };
  playMatchCountdown();
  matchIntroTimers.push(
    setTimeout(() => setCountdown("3"), 200),
    setTimeout(() => setCountdown("2"), 1200),
    setTimeout(() => setCountdown("1"), 2200),
    setTimeout(() => {
      number.textContent = "";
      number.classList.remove("count-pop");
      setText(label, "match.blast");
      intro?.classList.add("launching");
    }, 3200),
    setTimeout(() => {
      root.querySelector(".game-shell")?.classList.replace("match-pending", "match-live");
      intro?.classList.add("leaving");
      startBattleTheme(start.mode);
      stopInput = createInputController(send, (input) => { localInput = input; });
    }, countdownMs),
    setTimeout(() => intro?.remove(), countdownMs + 900),
  );
}


// ============================================================
// HUD DA PARTIDA
// ============================================================

/**
 * Atualiza informações exibidas ao lado da arena:
 *
 * - tempo;
 * - jogadores vivos;
 * - bombas;
 * - fogo;
 * - velocidade;
 * - habilidades;
 * - Sudden Death.
 */
function updateHud(state) {
  const timer = root.querySelector("#match-timer");
  if (timer) {
    const remainingMs = Number.isFinite(state.remainingMs) ? state.remainingMs : state.durationMs;
    const remainingSeconds = Math.max(0, Math.ceil((Number(remainingMs) || 0) / 1000));
    const formattedTime = formatMatchTime(remainingMs);
    const timerValue = timer.querySelector("b");
    if (timerValue.textContent !== formattedTime) timerValue.textContent = formattedTime;
    timer.classList.toggle("warning", remainingSeconds <= 30 && remainingSeconds > 10);
    timer.classList.toggle("critical", remainingSeconds <= 10);
    timer.classList.toggle("sudden", Boolean(state.suddenDeathActive));
  }
  const matchLabel = root.querySelector(".match-label b");
  if (matchLabel && state.suddenDeathActive && matchLabel.dataset.suddenDeath !== "true") {
    matchLabel.dataset.suddenDeath = "true";
    setText(matchLabel, "match.suddenDeath");
  }
  const target = root.querySelector("#hud-players");
  if (!target || !state.players) return;
  // A legenda mostra os poderes de quem está jogando neste navegador.
  const self = state.players.find((candidate) => candidate.id === player.playerId);
  let rescueNotice = root.querySelector("#edge-rescue");
  if (!rescueNotice && root.querySelector(".match-sidebar")) {
    rescueNotice = document.createElement("p");
    rescueNotice.id = "edge-rescue";
    rescueNotice.className = "edge-rescue";
    root.querySelector(".match-sidebar").prepend(rescueNotice);
  }
  if (rescueNotice) {
    rescueNotice.hidden = !self?.edgeActive;
    rescueNotice.textContent = self?.edgeActive ? t("match.edgeRescue") : "";
  }
  const powerList = root.querySelector("#power-list");
  // Guarda um resumo dos poderes e de o jogador estar vivo.
  // Assim, a lista só é refeita quando essas informações mudam.
  const powers = activePowers(self, state.grid);
  const powerSignature = JSON.stringify([Boolean(self?.alive), powers]);
  if (powerList && powerList.dataset.signature !== powerSignature) {
    // Atualiza só o conteúdo: a legenda continua aberta ou fechada como o jogador escolheu.
    powerList.innerHTML = powerListMarkup(self, state.grid);
    powerList.dataset.signature = powerSignature;
    root.querySelector("#power-count").textContent = powers.length;
  }
  const signature = state.players.map((candidate) => `${candidate.id}:${candidate.alive}:${candidate.edgeActive}:${candidate.kind}:${candidate.maxBombs}:${candidate.fireRange}:${candidate.fullFire}:${candidate.moveSpeed}:${candidate.remote}:${candidate.glove}:${candidate.kick}:${candidate.bombPass}:${candidate.blockPass}:${candidate.protected}`).join("|");
  if (signature === lastHudSignature) return;
  lastHudSignature = signature;
  const alive = state.players.filter((candidate) => candidate.alive).length;
  setText(root.querySelector("#alive-count"), alive === 1 ? "match.aliveOne" : "match.aliveMany", { count: alive });
  target.innerHTML = state.players.map((candidate) => {
    const abilities = activeHudPowerups(candidate).map((powerup) => `<i class="${powerup.hudClass || ""}" ${attr("title", powerup.nameKey)}>${powerup.hudBadge}</i>`);
    return `<div class="hud-player ${candidate.alive ? "" : candidate.edgeActive ? "edge-active" : "dead"}"><img src="/player-avatar-${candidate.slot + 1}.png" alt="" /><span><b>${escapeHtml(candidate.name)}</b><small>${candidate.kind === "bot" ? text("hud.bot") : candidate.id === player.playerId ? text("hud.you") : text("hud.human")} · ${characterFor(candidate.slot).name}</small><span class="hud-stats"><i ${attr("title", "hud.bombs")}>● ${candidate.maxBombs || 2}</i><i ${attr("title", "hud.fire")}>✦ ${candidate.fireRange || 2}</i><i ${attr("title", "hud.speed")}>» ${candidate.moveSpeed || MOVE_SPEED}</i></span><span class="hud-abilities">${abilities.join("")}</span></span><em>${candidate.alive ? text("hud.alive") : candidate.edgeActive ? text("hud.edge") : text("hud.out")}</em></div>`;
  }).join("");
}


// ============================================================
// RESULTADO DA PARTIDA
// ============================================================

/**
 * Renderiza vitória, empate e classificação da rodada.
 */
function renderResult(winnerSlot, standings = [], reason = "elimination") {
  stopMatchAudio();
  setMenuMusicActive(false);
  stopMatchIntro();
  stopInput?.();
  stopInput = null;
  stopRenderLoop();
  stopVictory();

  const scoreById = new Map(standings.map((entry) => [entry.id, Number(entry.trophies) || 0]));
  const competitors = latestSnapshot?.players?.length ? latestSnapshot.players : standings;
  const ranking = competitors.map((candidate) => ({
    ...candidate,
    trophies: scoreById.get(candidate.id) || 0,
  })).sort((left, right) => {
    const leftWon = left.slot === winnerSlot;
    const rightWon = right.slot === winnerSlot;
    if (leftWon !== rightWon) return leftWon ? -1 : 1;
    return right.trophies - left.trophies || left.slot - right.slot;
  });
  const winner = ranking.find((candidate) => candidate.slot === winnerSlot);
  const headingKey = winner ? "result.first" : "result.draw";
  const subtitleKey = winner
    ? "result.winnerDescription"
    : reason === "timeout"
      ? "result.timeoutDescription"
      : "result.drawDescription";

  if (winner) {
    playWinSound();
    root.insertAdjacentHTML("beforeend", `<section class="winner-celebration" id="winner-celebration" role="status" aria-live="assertive"><div class="settings-corner">${settingsMenu()}</div><div class="winner-celebration-burst" aria-hidden="true"></div><span>${text("result.lastSurvivor")}</span><canvas width="112" height="96" ${attr("aria-label", "result.celebrating", { name: winner.name })}></canvas><h2>${escapeHtml(winner.name)}<b> ${text("result.won")}</b></h2><p>${text("result.championReady")}</p></section>`);
    stopVictoryLoop = startVictoryAnimation(root.querySelector("#winner-celebration canvas"), winner.slot);
  } else {
    playDrawSound();
    const drawPlayers = (reason === "timeout" ? ranking.filter((candidate) => candidate.alive) : ranking).slice(0, ROOM_CAPACITY);
    const drawRoster = drawPlayers.map((candidate, index) => `<article style="--draw-color:${PLAYER_COLORS[candidate.slot]};--draw-delay:${index * .12}s"><i></i><img src="/player-avatar-${candidate.slot + 1}.png" alt="${escapeHtml(candidate.name)}" /><b>${escapeHtml(candidate.name)}</b></article>`).join("");
    const drawKicker = reason === "timeout" ? text("result.timeout") : text("result.doubleBlast");
    const drawClock = reason === "timeout" ? "00:00" : "K.O.";
    root.insertAdjacentHTML("beforeend", `<section class="draw-celebration" id="draw-celebration" role="status" aria-live="assertive"><div class="settings-corner">${settingsMenu()}</div><div class="draw-grid" aria-hidden="true"></div><div class="draw-divider" aria-hidden="true"></div><div class="draw-content"><span class="draw-kicker">${drawKicker}</span><div class="draw-clock"><small>${text("result.roundEnd")}</small><b>${drawClock}</b></div><div class="draw-contenders">${drawRoster}</div><h2><span>${text("result.drawFirst")}</span><b>${text("result.drawSecond")}</b></h2><p>${text("result.noTrophy")}</p></div></section>`);
  }

  const mountResultBoard = () => {
    const celebration = root.querySelector("#winner-celebration, #draw-celebration");
    celebration?.classList.add("leaving");
    stopVictoryLoop?.();
    stopVictoryLoop = null;
    resultTimers.push(setTimeout(() => celebration?.remove(), 480));

    const rankingMarkup = ranking.map((candidate, index) => {
      const isWinner = candidate.slot === winnerSlot;
      const isDraw = !winner;
      const mood = isWinner ? "winner" : "crying";
      const status = isWinner
        ? text("result.roundWinner")
        : isDraw
          ? reason === "timeout" && candidate.alive ? text("result.survivedDraw") : text("result.tied")
        : candidate.kind === "bot"
          ? text("result.botDefeated")
          : text("result.playerDefeated");
      const character = isDraw
        ? `<img class="battle-avatar draw-result-avatar" src="/player-avatar-${candidate.slot + 1}.png" alt="" />`
        : `<canvas class="battle-avatar result-character-canvas" width="112" height="96" data-result-slot="${candidate.slot}" data-result-mood="${mood}" role="img" ${attr("aria-label", isWinner ? "result.celebrating" : "result.crying", { name: candidate.name })}></canvas>`;
      return `<article class="battle-rank-row ${isWinner ? "champion" : isDraw ? "tied" : "crying"}" style="--rank-color:${PLAYER_COLORS[candidate.slot]};--rank-delay:${.24 + index * .12}s"><span class="battle-position">${isDraw ? "=" : text("result.position", { position: index + 1 })}</span><div class="battle-character">${character}${isWinner ? `<span class="trophy-flight" aria-hidden="true"><img src="/trophy-pixel.png" alt="" /></span>` : ""}</div><div class="battle-player-copy"><strong>${escapeHtml(candidate.name)}</strong><small>${status}</small></div><div class="battle-trophy-total"><img src="/trophy-pixel.png" alt="" /><span><b>${candidate.trophies}</b><small>${text("common.trophies")}</small></span></div></article>`;
    }).join("");

    root.insertAdjacentHTML("beforeend", `<section class="result-overlay battle-result-overlay"><div class="settings-corner">${settingsMenu()}</div><div class="result-pixel-rain" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="battle-result-board ${winner ? "has-champion" : "is-draw"}" style="--trophy-delay:${TROPHY_ANIMATION_DELAY_MS}ms;--trophy-duration:${TROPHY_ANIMATION_DURATION_MS}ms"><header class="battle-result-header"><span>${text("result.battleEnd")}</span><h2>${text(headingKey)}</h2><p>${text(subtitleKey, { name: winner?.name })}</p></header><div class="battle-ranking" ${attr("aria-label", "result.ranking")}>${rankingMarkup}</div><footer class="battle-result-actions">${player.isHost ? `<button class="result-rematch-button" id="rematch-button" type="button"><span><small>${text("result.sameTeam")}</small>${text("result.playAgain")}</span><b>↻</b></button>` : `<div class="host-wait"><i></i> ${text("result.waitHost")}</div>`}<button class="result-exit-button" id="exit-room-button" type="button"><span><small>${text("result.endSession")}</small>${text("result.exit")}</span><b>×</b></button></footer></div></section>`);

    const characterStops = [...root.querySelectorAll(".result-character-canvas")].map((canvas) =>
      startResultCharacterAnimation(canvas, Number(canvas.dataset.resultSlot), canvas.dataset.resultMood));
    stopVictoryLoop = () => {
      for (const stopCharacter of characterStops) stopCharacter();
    };

    root.querySelector("#rematch-button")?.addEventListener("click", (event) => {
      event.currentTarget.disabled = true;
      event.currentTarget.querySelector("span").innerHTML = `<small>${text("common.preparing")}</small>${text("result.returning")}`;
      stopVictory();
      stopMatchAudio();
      send({ type: "rematch" });
    });
    root.querySelector("#exit-room-button")?.addEventListener("click", () => {
      stopVictory();
      stopMatchAudio();
      errorShown = true;
      socket?.close();
      socket = null;
      history.pushState({}, "", "/");
      player = null;
      latestSnapshot = null;
      lobbyMounted = false;
      renderLanding();
    });
  };

  resultTimers.push(setTimeout(mountResultBoard, winner ? RESULT_BOARD_REVEAL_MS : DRAW_BOARD_REVEAL_MS));
}


// ============================================================
// ERROS E AVISOS
// ============================================================

/**
 * Renderiza erros retornados pelo servidor.
 */
function renderError(message) {
  closeMapEditor();
  const knownErrors = { ROOM_FULL: "error.fullTitle", ROOM_NOT_FOUND: "error.notFoundTitle", MATCH_IN_PROGRESS: "error.inProgressTitle" };
  const knownError = Object.hasOwn(knownErrors, message.code);
  const errorTitle = knownError ? knownErrors[message.code] : "error.genericTitle";
  const errorKey = knownError ? `error.${message.code}` : "error.unknown";
  setMenuMusicActive(true);
  stopVictory();
  stopMenuMascot();
  clearRoomTransition();
  stopMatchIntro();
  errorShown = true; socket?.close();
  root.innerHTML = `<main class="center-shell"><nav>${brand()}${settingsMenu()}</nav><section class="compact-card error-card"><div class="error-code">${escapeHtml(message.code)}</div><h2>${text(errorTitle)}</h2><p>${text(errorKey)}</p><button class="primary" id="new-room">${text("error.newRoom")} <span>→</span></button><a class="text-link" href="/">${text("common.back")}</a></section></main>`;
  root.querySelector("#new-room").addEventListener("click", () => { history.pushState({}, "", "/"); renderLanding(); });
}

/**
 * Mostra uma mensagem temporária na tela.
 */
function showToast(key, danger = false) { document.body.insertAdjacentHTML("beforeend", `<div class="toast ${danger ? "danger" : ""}" role="status">${text(key)}</div>`); }


// ============================================================
// INICIALIZAÇÃO
// ============================================================

// Inicializa o sistema de áudio.
initializeAudio();

// Dia e noite: o tempo corre dentro do mundo da campanha (a tela do planeta não tem hash).
startDayClock(() => location.pathname === "/campaign" && Boolean(location.hash));

/**
 * Detecta navegação pelo histórico do navegador.
 */
window.addEventListener(
  "popstate",
  () => {
    socket?.close();

    const code =
      roomFromPath();

    if (code) {
      renderDirectJoin(code);
    } else if (location.pathname === "/campaign") {
      renderCampaign();
    } else {
      renderLanding();
    }
  },
);

// /campaign?reiniciar=amperia volta a campanha para a chegada em Ampéria (para testar as fases da cidade).
if (location.pathname === "/campaign" && new URLSearchParams(location.search).get("reiniciar") === "amperia") {
  const confirmed = window.confirm(t("campaign.restartCityConfirm"));
  if (confirmed) restartFromCityArrival();
  history.replaceState({}, "", confirmed ? "/campaign#city" : "/campaign");
}

// /campaign?hora=noite adianta o relógio para o começo da noite (para testar o que só acontece no escuro).
if (location.pathname === "/campaign" && new URLSearchParams(location.search).get("hora") === "noite") {
  skipToNight();
  history.replaceState({}, "", "/campaign#city");
}

// Verifica se o usuário abriu diretamente
// um link para uma sala.
const initialRoom =
  roomFromPath();

if (initialRoom) {
  renderDirectJoin(initialRoom);
} else if (location.pathname === "/campaign") {
  renderCampaign();
} else {
  renderLanding();
}
