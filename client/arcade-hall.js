// Dentro do Fliperama Volt: o personagem anda pelo salão, conversa com o Pipo (o
// garoto que tem o recorde do VOLT BLASTER), compra fichas na máquina de fichas e
// joga na máquina. Missão secundária 3, "Recorde Impossível": aceitar o desafio,
// gastar 10 moedas numa ficha e passar do recorde do Pipo.
import { characterFor, drawCyborg } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { attr, t, text } from "./i18n/index.js";
import { brand } from "./components/brand.js";
import { settingsMenu } from "./settings-menu.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { cityWalletMarkup } from "./components/campaign.js";
import { acceptArcadeChallenge, buyArcadeToken, completeCityQuest, getCampaignProgress, hasCityMap } from "./campaign-progress.js";
import { ARCADE_RECORD, ARCADE_TOKEN_PRICE, questById } from "./city-guide-data.js";
import { playArcadeBlip, playCoinSound, playPickupSound, playWinSound } from "./audio.js";
import {
  HALL_BLASTER_SPOT, HALL_DOOR, HALL_FLOOR_TOP, HALL_HEIGHT, HALL_KID, HALL_PLAYER_KID, HALL_SPAWN, HALL_TOKENS_SPOT, HALL_WIDTH,
  KID_FACE, TOKEN_ICON, drawHallFurnitureEffects, drawHallWallEffects, drawKid, drawPlayingKid, hallRoomArt,
} from "./arcade-hall-art.js";

export const ARCADE_QUEST = "side-3";
const WALK_SPEED = 150;
const FOOT_SAMPLES = [[0, 0], [-10, 0], [10, 0], [-7, 5], [7, 5]];
const KID_BLOCKER = { x: HALL_KID.x - 12, y: HALL_KID.y - 10, w: 24, h: 14 };
const SPOTS = [
  { id: "kid", point: { x: HALL_KID.x, y: HALL_KID.y + 10 }, radius: 50, button: "campaign.talkKid", prompt: { x: HALL_KID.x, y: HALL_KID.y + 16 } },
  { id: "blaster", point: HALL_BLASTER_SPOT, radius: 36, button: "campaign.playBlaster", prompt: { x: HALL_BLASTER_SPOT.x, y: HALL_BLASTER_SPOT.y + 8 } },
  { id: "tokens", point: HALL_TOKENS_SPOT, radius: 36, button: "campaign.useTokenMachine", prompt: { x: HALL_TOKENS_SPOT.x + 10, y: HALL_TOKENS_SPOT.y - 70 } },
  { id: "door", point: { x: HALL_DOOR.x, y: HALL_DOOR.y - 10 }, radius: 30, button: "campaign.leaveArcade", prompt: { x: HALL_DOOR.x, y: HALL_DOOR.y - 70 } },
];

export const isArcadeQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(ARCADE_QUEST);

/** O personagem (pés em x, y) cabe neste ponto do salão? */
export function isHallWalkable(x, y) {
  const { furniture } = hallRoomArt();
  const blockers = [...furniture.map((item) => item.blocker), KID_BLOCKER];
  return FOOT_SAMPLES.every(([dx, dy]) => {
    const px = x + dx, py = y + dy;
    const nearDoor = Math.abs(px - HALL_DOOR.x) < 40;
    if (px < 22 || px > HALL_WIDTH - 22 || py < HALL_FLOOR_TOP + 8 || py > (nearDoor ? HALL_HEIGHT - 6 : HALL_HEIGHT - 16)) return false;
    return !blockers.some((box) => px >= box.x && px < box.x + box.w && py >= box.y && py < box.y + box.h);
  });
}

function hudMarkup(progress) {
  const mapButton = hasCityMap(progress)
    ? `<button id="hall-map-toggle" class="city-map-toggle lab-map-toggle" type="button" ${attr("aria-label", "campaign.openCityMap")}>${pixelSvg(PIXEL_ICONS.citymap)}<span aria-hidden="true">${text("campaign.mapShort")}</span><kbd aria-hidden="true">M</kbd></button>`
    : "";
  return `${cityWalletMarkup(progress)}<span class="arcade-token-chip" ${attr("title", "campaign.tokensTitle")}>${pixelSvg(TOKEN_ICON)}<b data-hall-tokens>${progress.arcadeTokens}</b><small>${text("campaign.tokensShort")}</small></span>${mapButton}`;
}

export function arcadeHallMarkup(progress = getCampaignProgress()) {
  return `<main class="campaign-screen lab-screen arcade-hall-screen">
    <div class="campaign-stars" aria-hidden="true"></div>
    <header class="campaign-header">${brand()}<div class="campaign-header-tools">${settingsMenu()}<button class="campaign-back" id="hall-back" type="button">← <span>${text("campaign.backToCity")}</span></button></div></header>
    <section class="lab-stage" ${attr("aria-label", "campaign.arcadeHallAlt")}>
      <div class="lab-frame arcade-hall-frame">
        <canvas id="hall-canvas" width="${HALL_WIDTH}" height="${HALL_HEIGHT}" role="img" ${attr("aria-label", "campaign.arcadeHallAlt")}></canvas>
        <div class="lab-title arcade-hall-title"><span>ϟ</span>${text("campaign.arcadeHallTitle")}</div>
        <div id="hall-prompt" class="stage-play-prompt lab-prompt" hidden><button id="hall-action" type="button"></button></div>
        <div id="hall-toast" class="arcade-hall-toast" role="status" aria-live="polite" hidden></div>
        <div id="hall-dialog" class="lab-dialog hall-dialog" role="dialog" aria-modal="false" hidden>
          <div class="arcade-dialog-portrait hall-portrait" id="hall-portrait" aria-hidden="true"></div>
          <div class="arcade-dialog-body">
            <span class="arcade-dialog-label" id="hall-dialog-label"></span>
            <p class="arcade-dialog-text" aria-live="polite"><span id="hall-dialog-text"></span><i class="arcade-caret" aria-hidden="true"></i></p>
            <small id="hall-dialog-page" class="lab-dialog-page"></small>
          </div>
          <button id="hall-dialog-next" class="arcade-continue" type="button"><b aria-hidden="true">▶</b> <span>${text("campaign.dialogNext")}</span></button>
          <div id="hall-choices" class="fisher-choices" role="group" hidden></div>
        </div>
        <div id="hall-reward" class="lab-reward" hidden role="dialog" aria-modal="true" ${attr("aria-label", "campaign.questComplete")}>
          <div class="lab-reward-card arcade-reward-card">
            <strong class="arcade-item-flash">${text("campaign.questComplete")}</strong>
            <div class="lab-reward-items">
              <span>${pixelSvg(TOKEN_ICON)}<b>${text("campaign.arcadeTrophy")}</b></span>
              <span>${pixelSvg(PIXEL_ICONS.coin)}<b>${text("campaign.coinsGained", { coins: questById(ARCADE_QUEST).reward })}</b></span>
            </div>
            <p>${text("campaign.arcadeRewardHint")}</p>
            <div class="lab-reward-actions"><button id="hall-reward-close" type="button">${text("campaign.dialogContinue")}</button></div>
          </div>
        </div>
      </div>
      <div class="lab-hud">${hudMarkup(progress)}</div>
      <p id="hall-help" class="lab-help">${text("campaign.arcadeWalkHelp")}</p>
      <div class="world-controls lab-controls" role="group" ${attr("aria-label", "campaign.touchControls")}>
        <button class="world-control world-up" type="button" data-world-direction="up" ${attr("aria-label", "campaign.moveUp")}>▲</button>
        <button class="world-control world-left" type="button" data-world-direction="left" ${attr("aria-label", "campaign.moveLeft")}>◀</button>
        <span class="world-control-center" aria-hidden="true">✦</span>
        <button class="world-control world-right" type="button" data-world-direction="right" ${attr("aria-label", "campaign.moveRight")}>▶</button>
        <button class="world-control world-down" type="button" data-world-direction="down" ${attr("aria-label", "campaign.moveDown")}>▼</button>
      </div>
    </section>
    <footer class="campaign-footer"><span><i></i>${text("campaign.arcadeFooter")}</span><b>${text("campaign.cityName")}</b></footer>
  </main>`;
}

const questCard = () => {
  const quest = questById(ARCADE_QUEST);
  return `<div class="fisher-quest-card"><i aria-hidden="true">${pixelSvg(TOKEN_ICON)}</i><span><small>${text("campaign.sideQuestLabel", { n: quest.order })}</small><b>${text(`campaign.questName.${ARCADE_QUEST}`)}</b></span><em>${pixelSvg(PIXEL_ICONS.coin)}${quest.reward}</em></div>`;
};

/**
 * Monta o salão. `onExit` volta para a cidade; `onPlay` abre a máquina VOLT BLASTER;
 * `onOpenMap` abre o mapa. `result` é a partida que acabou de terminar (ao voltar da máquina).
 */
export function mountArcadeHall(root, { onExit = () => {}, onPlay = () => {}, onOpenMap = () => {}, result = null } = {}) {
  const canvas = root.querySelector("#hall-canvas");
  const context = canvas?.getContext("2d");
  if (!context) return () => {};
  context.imageSmoothingEnabled = false;
  const prompt = root.querySelector("#hall-prompt");
  const actionButton = root.querySelector("#hall-action");
  const dialog = root.querySelector("#hall-dialog");
  const portrait = root.querySelector("#hall-portrait");
  const dialogLabel = root.querySelector("#hall-dialog-label");
  const dialogText = root.querySelector("#hall-dialog-text");
  const dialogPage = root.querySelector("#hall-dialog-page");
  const nextButton = root.querySelector("#hall-dialog-next");
  const choices = root.querySelector("#hall-choices");
  const toast = root.querySelector("#hall-toast");
  const help = root.querySelector("#hall-help");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const room = hallRoomArt();
  const position = result ? { x: HALL_BLASTER_SPOT.x, y: HALL_BLASTER_SPOT.y + 16 } : { ...HALL_SPAWN };
  const pressedKeys = new Set();
  const heldPointers = new Map();
  const controller = new AbortController();
  const directions = new Map([
    ["ArrowUp", "up"], ["KeyW", "up"], ["ArrowDown", "down"], ["KeyS", "down"],
    ["ArrowLeft", "left"], ["KeyA", "left"], ["ArrowRight", "right"], ["KeyD", "right"],
  ]);
  let direction = result ? "down" : "up";
  let frame = 0;
  let lastTime = 0;
  let animationId = 0;
  let spot = null;
  let walked = 0;
  let talk = null; // { speaker, lines, index, done, typing, choices, onEnd }
  let toastTimer = 0;
  let kidCheer = 0;
  let exiting = false;

  const progressNow = () => getCampaignProgress();
  const refreshHud = () => {
    const hud = root.querySelector(".lab-hud");
    if (!hud) return;
    hud.innerHTML = hudMarkup(progressNow());
    hud.querySelector("#hall-map-toggle")?.addEventListener("click", () => onOpenMap(), { signal: controller.signal });
  };
  const showToast = (message, tone = "") => {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className = `arcade-hall-toast ${tone}`;
    toast.hidden = false;
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 2200);
  };

  const getMovement = () => {
    const held = new Set([...pressedKeys, ...heldPointers.values()]);
    let dx = Number(held.has("right")) - Number(held.has("left"));
    let dy = Number(held.has("down")) - Number(held.has("up"));
    if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
    if (dx < 0) direction = "left";
    else if (dx > 0) direction = "right";
    else if (dy < 0) direction = "up";
    else if (dy > 0) direction = "down";
    return { dx, dy, moving: Boolean(dx || dy) };
  };

  // ---------------------------------------------------------------- caixa de diálogo

  const SPEAKERS = {
    kid: { label: "campaign.kidName", face: KID_FACE, className: "is-kid" },
    tokens: { label: "campaign.tokenMachineName", face: TOKEN_ICON, className: "is-machine" },
    blaster: { label: "campaign.blasterName", face: TOKEN_ICON, className: "is-machine" },
  };
  const params = () => ({ price: ARCADE_TOKEN_PRICE, record: ARCADE_RECORD, coins: questById(ARCADE_QUEST).reward, tokens: progressNow().arcadeTokens, score: result?.score ?? 0 });

  const finishLine = () => {
    clearInterval(talk.typing);
    dialogText.textContent = t(talk.lines[talk.index], params());
    talk.done = true;
    dialog.classList.add("is-ready");
    if (talk.index === talk.lines.length - 1 && talk.choices?.length) {
      nextButton.hidden = true;
      choices.hidden = false;
      choices.querySelector("button")?.focus();
    }
  };
  const showLine = () => {
    const message = t(talk.lines[talk.index], params());
    clearInterval(talk.typing);
    talk.done = false;
    dialog.classList.remove("is-ready");
    dialogPage.textContent = talk.lines.length > 1 ? `${talk.index + 1}/${talk.lines.length}` : "";
    nextButton.hidden = false;
    choices.hidden = true;
    nextButton.querySelector("span").textContent = t(talk.index === talk.lines.length - 1 && !talk.choices?.length ? "campaign.dialogEnd" : "campaign.dialogNext");
    if (reducedMotion) { finishLine(); return; }
    let shown = 0;
    dialogText.textContent = "";
    talk.typing = window.setInterval(() => {
      shown += 1;
      dialogText.textContent = message.slice(0, shown);
      if (shown >= message.length) finishLine();
    }, 22);
  };
  const closeTalk = () => {
    if (!talk) return;
    clearInterval(talk.typing);
    const after = talk.onEnd;
    talk = null;
    dialog.hidden = true;
    choices.innerHTML = "";
    canvas.focus?.();
    after?.();
  };
  /** Abre uma conversa. `options` = [{ label, primary, action }] aparecem na última fala. */
  const openTalk = (speakerId, lines, { options = [], onEnd = null } = {}) => {
    if (talk) return;
    pressedKeys.clear();
    heldPointers.clear();
    const speaker = SPEAKERS[speakerId];
    portrait.innerHTML = pixelSvg(speaker.face);
    portrait.className = `arcade-dialog-portrait hall-portrait ${speaker.className}`;
    dialogLabel.textContent = t(speaker.label);
    dialog.setAttribute("aria-label", t(speaker.label));
    choices.innerHTML = (speakerId === "kid" && options.length ? questCard() : "")
      + options.map((option, index) => `<button type="button" class="fisher-choice ${option.primary ? "is-primary" : ""}" data-choice="${index}">${option.primary ? '<b aria-hidden="true">▶</b> ' : ""}<span>${t(option.label, params())}</span></button>`).join("");
    choices.setAttribute("aria-label", t(speaker.label));
    choices.querySelectorAll("[data-choice]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        const option = options[Number(button.dataset.choice)];
        talk.onEnd = null;
        closeTalk();
        option.action?.();
      }, { signal: controller.signal });
    });
    talk = { speaker: speakerId, lines, index: 0, done: false, typing: 0, choices: options, onEnd };
    dialog.hidden = false;
    prompt.hidden = true;
    spot = null;
    showLine();
    nextButton.focus();
  };
  const advanceTalk = () => {
    if (!talk) return;
    if (!talk.done) { finishLine(); return; }
    if (talk.index === talk.lines.length - 1) {
      if (talk.choices?.length) return;
      closeTalk();
      return;
    }
    talk.index += 1;
    showLine();
  };

  // ---------------------------------------------------------------- o que cada lugar faz

  const talkToKid = () => {
    const progress = progressNow();
    if (isArcadeQuestDone(progress)) {
      openTalk("kid", ["campaign.kidDone1", "campaign.kidDone2"]);
      return;
    }
    if (!progress.arcadeChallenged) {
      openTalk("kid", ["campaign.kidLine1", "campaign.kidLine2", "campaign.kidLine3", "campaign.kidLine4"], {
        options: [
          { label: "campaign.kidAccept", primary: true, action: () => {
            acceptArcadeChallenge();
            playArcadeBlip(true);
            openTalk("kid", ["campaign.kidAccepted1", "campaign.kidAccepted2"]);
          } },
          { label: "campaign.kidDecline", action: () => openTalk("kid", ["campaign.kidDeclined"]) },
        ],
      });
      return;
    }
    openTalk("kid", progress.arcadeTokens ? ["campaign.kidHasToken"] : ["campaign.kidAgain1", "campaign.kidAgain2"]);
  };

  const buyToken = () => {
    const outcome = buyArcadeToken();
    if (outcome.ok) {
      playCoinSound();
      refreshHud();
      const wallet = root.querySelector(".city-wallet");
      wallet?.classList.add("is-paid");
      showToast(t("campaign.tokenBought", { tokens: outcome.tokens }), "is-good");
      return;
    }
    showToast(t(outcome.reason === "full" ? "campaign.tokensFull" : "campaign.tokenNoCoins", { price: ARCADE_TOKEN_PRICE }), "is-bad");
  };

  const useTokenMachine = () => {
    openTalk("tokens", ["campaign.tokenMachineLine"], {
      options: [
        { label: "campaign.tokenBuy", primary: true, action: buyToken },
        { label: "campaign.tokenLeave", action: () => {} },
      ],
    });
  };

  const useBlaster = () => {
    const progress = progressNow();
    if (!progress.arcadeChallenged && !isArcadeQuestDone(progress)) {
      openTalk("blaster", ["campaign.blasterLocked"]);
      return;
    }
    if (!progress.arcadeTokens) {
      openTalk("blaster", ["campaign.blasterNoToken"]);
      return;
    }
    exiting = true;
    onPlay();
  };

  const exit = () => {
    if (exiting) return;
    exiting = true;
    onExit();
  };

  const act = () => {
    if (talk) return;
    if (spot === "kid") talkToKid();
    else if (spot === "tokens") useTokenMachine();
    else if (spot === "blaster") useBlaster();
    else if (spot === "door") exit();
  };

  const updateSpot = () => {
    const found = talk || !root.querySelector("#hall-reward")?.hidden ? null : SPOTS.find(({ id, point, radius }) => Math.hypot(position.x - point.x, position.y - point.y) <= (spot === id ? radius + 10 : radius))?.id || null;
    if (help) help.hidden = walked > 80 && !found;
    if (found === spot) return;
    spot = found;
    prompt.hidden = !found;
    if (!found) return;
    const entry = SPOTS.find((candidate) => candidate.id === found);
    actionButton.textContent = t(entry.button);
    prompt.style.left = `${(entry.prompt.x / HALL_WIDTH) * 100}%`;
    prompt.style.top = `${(entry.prompt.y / HALL_HEIGHT) * 100}%`;
  };

  // ---------------------------------------------------------------- desenho

  const draw = (time, moving) => {
    const seconds = time / 1000;
    const progress = progressNow();
    const best = progress.arcadeBest > ARCADE_RECORD;
    context.clearRect(0, 0, HALL_WIDTH, HALL_HEIGHT);
    context.drawImage(room.background, 0, 0);
    drawHallWallEffects(context, seconds, {
      record: String(Math.max(ARCADE_RECORD, progress.arcadeBest)).padStart(6, "0"),
      recordHolder: best ? (progress.arcadeInitials || "YOU") : "PIP",
    });
    const items = [
      ...room.furniture.map((item) => ({ baseY: item.baseY, draw: () => { context.drawImage(item.canvas, 0, 0); drawHallFurnitureEffects(context, item.id, seconds, { tokens: progress.arcadeTokens }); } })),
      { baseY: HALL_PLAYER_KID.y - 6, draw: () => drawPlayingKid(context, HALL_PLAYER_KID.x, HALL_PLAYER_KID.y, seconds) },
      { baseY: HALL_KID.y, draw: () => drawKid(context, HALL_KID.x, HALL_KID.y, seconds, {
        talking: talk?.speaker === "kid" && !talk.done,
        attention: !progress.arcadeChallenged && !isArcadeQuestDone(progress) && !talk,
        cheering: kidCheer > seconds,
      }) },
      { baseY: position.y, draw: () => drawCyborg(context, Math.round(position.x), Math.round(position.y - 20), characterFor(0), { direction, frame: moving ? frame : Math.floor(time / 240), moving, mood: "idle" }) },
    ].sort((a, b) => a.baseY - b.baseY);
    for (const item of items) item.draw();
  };

  const tick = (time) => {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    const rewardOpen = !root.querySelector("#hall-reward")?.hidden;
    const movement = talk || rewardOpen ? { moving: false } : getMovement();
    let step = 0;
    if (movement.moving) {
      const speed = WALK_SPEED * delta;
      const startX = position.x, startY = position.y;
      const nextX = position.x + movement.dx * speed, nextY = position.y + movement.dy * speed;
      if (isHallWalkable(nextX, position.y)) position.x = nextX;
      if (isHallWalkable(position.x, nextY)) position.y = nextY;
      step = Math.hypot(position.x - startX, position.y - startY);
      walked += step;
      frame += (step / STEP_LENGTH) * 4;
    }
    if (movement.moving && movement.dy > 0 && position.y >= HALL_HEIGHT - 12 && Math.abs(position.x - HALL_DOOR.x) < 36) exit();
    draw(time, movement.moving && step > 0);
    updateSpot();
    animationId = requestAnimationFrame(tick);
  };

  const typing = (event) => event.target.closest?.("input,textarea,select,[contenteditable='true']");
  window.addEventListener("keydown", (event) => {
    if (typing(event)) return;
    if (talk) {
      if (event.code === "Escape") { event.preventDefault(); talk.onEnd = null; closeTalk(); return; }
      if (!choices.hidden) {
        if (directions.has(event.code)) {
          event.preventDefault();
          const buttons = [...choices.querySelectorAll("button")];
          const current = buttons.indexOf(document.activeElement);
          buttons[(current + 1) % buttons.length]?.focus();
        }
        return;
      }
      if (["Enter", "Space", "KeyE"].includes(event.code)) { event.preventDefault(); advanceTalk(); }
      return;
    }
    if (!root.querySelector("#hall-reward")?.hidden) return;
    if (event.code === "KeyM" && hasCityMap()) { event.preventDefault(); onOpenMap(); return; }
    if (["Enter", "Space", "KeyE"].includes(event.code) && spot) { event.preventDefault(); act(); return; }
    const move = directions.get(event.code);
    if (!move) return;
    event.preventDefault();
    pressedKeys.add(move);
  }, { signal: controller.signal });
  window.addEventListener("keyup", (event) => { const move = directions.get(event.code); if (move) pressedKeys.delete(move); }, { signal: controller.signal });
  window.addEventListener("blur", () => { pressedKeys.clear(); heldPointers.clear(); }, { signal: controller.signal });
  actionButton.addEventListener("click", act, { signal: controller.signal });
  nextButton.addEventListener("click", (event) => { event.stopPropagation(); advanceTalk(); }, { signal: controller.signal });
  dialog.addEventListener("click", (event) => { if (!event.target.closest("button")) advanceTalk(); }, { signal: controller.signal });
  root.querySelector("#hall-back")?.addEventListener("click", exit, { signal: controller.signal });
  root.querySelector("#hall-map-toggle")?.addEventListener("click", () => onOpenMap(), { signal: controller.signal });
  root.querySelectorAll("[data-world-direction]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      heldPointers.set(event.pointerId, button.dataset.worldDirection);
      button.setPointerCapture?.(event.pointerId);
    }, { signal: controller.signal });
    const release = (event) => heldPointers.delete(event.pointerId);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, release, { signal: controller.signal });
  });

  // Voltando da máquina: o Pipo comenta a partida (e paga, se o recorde caiu pela primeira vez).
  if (result?.played) {
    const beat = result.recordBroken || result.score > ARCADE_RECORD;
    const firstTime = beat && !isArcadeQuestDone();
    if (firstTime) {
      const coins = completeCityQuest(ARCADE_QUEST);
      window.setTimeout(() => {
        playWinSound();
        kidCheer = performance.now() / 1000 + 4;
        openTalk("kid", ["campaign.kidBeaten1", "campaign.kidBeaten2", "campaign.kidBeaten3"], {
          onEnd: () => {
            refreshHud();
            if (!coins) return;
            playPickupSound();
            const reward = root.querySelector("#hall-reward");
            reward.hidden = false;
            const close = root.querySelector("#hall-reward-close");
            close.focus();
            close.addEventListener("click", () => { reward.hidden = true; canvas.focus?.(); }, { once: true, signal: controller.signal });
          },
        });
      }, 300);
    } else {
      window.setTimeout(() => openTalk("kid", beat ? ["campaign.kidReplayWin"] : ["campaign.kidTaunt1", "campaign.kidTaunt2"]), 300);
    }
  }

  animationId = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(animationId);
    clearInterval(talk?.typing);
    clearTimeout(toastTimer);
    controller.abort();
  };
}
