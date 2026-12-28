// Dentro do laboratório: uma sala própria onde o personagem anda até a Dra. Íris
// Volta. Ela conta a história de Ampéria (o plano do magnata Ozzo Krant) e, na
// primeira conversa, entrega o mapa da cidade e a verba para as lojas.
import { characterFor, drawCyborg } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { attr, t, text } from "./i18n/index.js";
import { brand } from "./components/brand.js";
import { settingsMenu } from "./settings-menu.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { cityWalletMarkup } from "./components/campaign.js";
import { getCampaignProgress, hasCityMap, meetScientist } from "./campaign-progress.js";
import { SCIENTIST_STIPEND } from "./city-guide-data.js";
import { playPickupSound } from "./audio.js";
import {
  LAB_DOOR, LAB_FLOOR_TOP, LAB_HEIGHT, LAB_SCIENTIST, LAB_SPAWN, LAB_WIDTH, SCIENTIST_FACE,
  drawLabEffects, drawScientist, labRoomArt,
} from "./lab-art.js";

const WALK_SPEED = 150;
const TALK_RADIUS = 58;
const DOOR_RADIUS = 30;
const STORY_LINES = ["campaign.labLine1", "campaign.labLine2", "campaign.labLine3", "campaign.labLine4", "campaign.labLine5", "campaign.labLine6", "campaign.labLine7"];
const REPEAT_LINES = ["campaign.labRepeat1", "campaign.labRepeat2"];
const FOOT_SAMPLES = [[0, 0], [-10, 0], [10, 0], [-7, 5], [7, 5]];
const SCIENTIST_BLOCKER = { x: LAB_SCIENTIST.x - 14, y: LAB_SCIENTIST.y - 12, w: 28, h: 16 };

/** O personagem (pés em x, y) cabe neste ponto da sala? */
export function isLabWalkable(x, y) {
  const { furniture } = labRoomArt();
  const blockers = [...furniture.map((item) => item.blocker), SCIENTIST_BLOCKER];
  return FOOT_SAMPLES.every(([dx, dy]) => {
    const px = x + dx, py = y + dy;
    const nearDoor = Math.abs(px - LAB_DOOR.x) < 40;
    if (px < 22 || px > LAB_WIDTH - 22 || py < LAB_FLOOR_TOP + 6 || py > (nearDoor ? LAB_HEIGHT - 6 : LAB_HEIGHT - 16)) return false;
    return !blockers.some((box) => px >= box.x && px < box.x + box.w && py >= box.y && py < box.y + box.h);
  });
}

/** Moedas, vidas e (depois da conversa) o botão do mapa. */
function labHudMarkup(progress) {
  const mapButton = hasCityMap(progress)
    ? `<button id="lab-map-toggle" class="city-map-toggle lab-map-toggle" type="button" ${attr("aria-label", "campaign.openCityMap")}>${pixelSvg(PIXEL_ICONS.citymap)}<span aria-hidden="true">${text("campaign.mapShort")}</span><kbd aria-hidden="true">M</kbd></button>`
    : "";
  return `${cityWalletMarkup(progress)}${mapButton}`;
}

export function labMarkup(progress = getCampaignProgress()) {
  return `<main class="campaign-screen lab-screen">
    <div class="campaign-stars" aria-hidden="true"></div>
    <header class="campaign-header">${brand()}<div class="campaign-header-tools">${settingsMenu()}<button class="campaign-back" id="lab-back" type="button">← <span>${text("campaign.backToCity")}</span></button></div></header>
    <section class="lab-stage" ${attr("aria-label", "campaign.labAlt")}>
      <div class="lab-frame">
        <canvas id="lab-canvas" width="${LAB_WIDTH}" height="${LAB_HEIGHT}" role="img" ${attr("aria-label", "campaign.labAlt")}></canvas>
        <div class="lab-title"><span>✦</span>${text("campaign.labTitle")}</div>
        <div id="lab-prompt" class="stage-play-prompt lab-prompt" hidden><button id="lab-action" type="button"></button></div>
        <div id="lab-dialog" class="lab-dialog" hidden>
          <div class="arcade-dialog-portrait" aria-hidden="true">${pixelSvg(SCIENTIST_FACE)}</div>
          <div class="arcade-dialog-body">
            <span class="arcade-dialog-label">${text("campaign.scientistName")}</span>
            <p class="arcade-dialog-text" aria-live="polite"><span id="lab-dialog-text"></span><i class="arcade-caret" aria-hidden="true"></i></p>
            <small id="lab-dialog-page" class="lab-dialog-page"></small>
          </div>
          <button id="lab-dialog-next" class="arcade-continue" type="button"><b aria-hidden="true">▶</b> <span>${text("campaign.dialogNext")}</span></button>
        </div>
        <div id="lab-reward" class="lab-reward" hidden role="dialog" aria-modal="true" ${attr("aria-label", "campaign.itemObtained")}>
          <div class="lab-reward-card">
            <strong class="arcade-item-flash">${text("campaign.itemObtained")}</strong>
            <div class="lab-reward-items">
              <span>${pixelSvg(PIXEL_ICONS.citymap)}<b>${text("campaign.cityMapName")}</b></span>
              <span>${pixelSvg(PIXEL_ICONS.coin)}<b>${text("campaign.coinsGained", { coins: SCIENTIST_STIPEND })}</b></span>
            </div>
            <p>${text("campaign.cityMapHint")}</p>
            <div class="lab-reward-actions"><button id="lab-reward-map" type="button">${text("campaign.openCityMap")}</button><button id="lab-reward-close" type="button">${text("campaign.dialogContinue")}</button></div>
          </div>
        </div>
      </div>
      <div class="lab-hud">${labHudMarkup(progress)}</div>
      <p id="lab-help" class="lab-help">${text("campaign.labWalkHelp")}</p>
      <div class="world-controls lab-controls" role="group" ${attr("aria-label", "campaign.touchControls")}>
        <button class="world-control world-up" type="button" data-world-direction="up" ${attr("aria-label", "campaign.moveUp")}>▲</button>
        <button class="world-control world-left" type="button" data-world-direction="left" ${attr("aria-label", "campaign.moveLeft")}>◀</button>
        <span class="world-control-center" aria-hidden="true">✦</span>
        <button class="world-control world-right" type="button" data-world-direction="right" ${attr("aria-label", "campaign.moveRight")}>▶</button>
        <button class="world-control world-down" type="button" data-world-direction="down" ${attr("aria-label", "campaign.moveDown")}>▼</button>
      </div>
    </section>
    <footer class="campaign-footer"><span><i></i>${text("campaign.labFooter")}</span><b>${text("campaign.cityName")}</b></footer>
  </main>`;
}

/**
 * Monta a sala. `onExit` volta para a cidade (na porta do laboratório);
 * `onOpenMap` abre o mapa de Ampéria; `onMapReceived` avisa que o mapa entrou na mochila.
 */
export function mountLab(root, { onExit = () => {}, onOpenMap = () => {} } = {}) {
  const canvas = root.querySelector("#lab-canvas");
  const context = canvas?.getContext("2d");
  if (!context) return () => {};
  context.imageSmoothingEnabled = false;
  const prompt = root.querySelector("#lab-prompt");
  const actionButton = root.querySelector("#lab-action");
  const dialog = root.querySelector("#lab-dialog");
  const dialogText = root.querySelector("#lab-dialog-text");
  const dialogPage = root.querySelector("#lab-dialog-page");
  const nextButton = root.querySelector("#lab-dialog-next");
  const reward = root.querySelector("#lab-reward");
  const help = root.querySelector("#lab-help");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const room = labRoomArt();
  const position = { ...LAB_SPAWN };
  const pressedKeys = new Set();
  const heldPointers = new Map();
  const controller = new AbortController();
  const directions = new Map([
    ["ArrowUp", "up"], ["KeyW", "up"], ["ArrowDown", "down"], ["KeyS", "down"],
    ["ArrowLeft", "left"], ["KeyA", "left"], ["ArrowRight", "right"], ["KeyD", "right"],
  ]);
  let direction = "up";
  let frame = 0;
  let lastTime = 0;
  let animationId = 0;
  let spot = null;
  let walked = 0;
  // Conversa em andamento: { lines, index, typed, typing }.
  let talk = null;
  let exiting = false;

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

  const showLine = () => {
    const message = t(talk.lines[talk.index], { coins: SCIENTIST_STIPEND });
    clearInterval(talk.typing);
    talk.done = false;
    dialogPage.textContent = `${talk.index + 1}/${talk.lines.length}`;
    nextButton.querySelector("span").textContent = t(talk.index === talk.lines.length - 1 ? "campaign.dialogEnd" : "campaign.dialogNext");
    dialog.classList.remove("is-ready");
    const finish = () => {
      clearInterval(talk.typing);
      dialogText.textContent = message;
      talk.done = true;
      dialog.classList.add("is-ready");
    };
    talk.finish = finish;
    if (reducedMotion) { finish(); return; }
    let index = 0;
    dialogText.textContent = "";
    talk.typing = window.setInterval(() => {
      index += 1;
      dialogText.textContent = message.slice(0, index);
      if (index >= message.length) finish();
    }, 22);
  };

  const endTalk = () => {
    clearInterval(talk?.typing);
    talk = null;
    dialog.hidden = true;
    // Primeira conversa: a cientista entrega o mapa e as moedas.
    if (meetScientist()) {
      playPickupSound();
      const hud = root.querySelector(".lab-hud");
      if (hud) hud.innerHTML = labHudMarkup(getCampaignProgress());
      root.querySelector("#lab-map-toggle")?.addEventListener("click", () => onOpenMap(), { signal: controller.signal });
      reward.hidden = false;
      root.querySelector("#lab-reward-map")?.focus();
    }
  };

  const startTalk = () => {
    if (talk || !reward.hidden) return;
    pressedKeys.clear();
    heldPointers.clear();
    direction = "up";
    talk = { lines: getCampaignProgress().metScientist ? REPEAT_LINES : STORY_LINES, index: 0, typing: 0, done: false };
    dialog.hidden = false;
    prompt.hidden = true;
    showLine();
    nextButton.focus();
  };

  const advanceTalk = () => {
    if (!talk) return;
    if (!talk.done) { talk.finish(); return; }
    talk.index += 1;
    if (talk.index >= talk.lines.length) endTalk();
    else showLine();
  };

  const exit = () => {
    if (exiting) return;
    exiting = true;
    onExit();
  };

  const act = () => {
    if (spot === "scientist") startTalk();
    else if (spot === "door") exit();
  };

  const updateSpot = () => {
    const nearScientist = Math.hypot(position.x - LAB_SCIENTIST.x, position.y - LAB_SCIENTIST.y - 10) <= TALK_RADIUS;
    const nearDoor = Math.hypot(position.x - LAB_DOOR.x, position.y - LAB_DOOR.y) <= DOOR_RADIUS;
    const found = talk || !reward.hidden ? null : nearScientist ? "scientist" : nearDoor ? "door" : null;
    if (help) help.hidden = walked > 80 && !found;
    if (found === spot) return;
    spot = found;
    prompt.hidden = !found;
    if (!found) return;
    actionButton.textContent = t(found === "scientist" ? "campaign.talkScientist" : "campaign.leaveLab");
    // O botão fica acima da cientista ou da porta (em % da sala, que acompanha o tamanho da tela).
    const point = found === "scientist" ? { x: LAB_SCIENTIST.x, y: LAB_SCIENTIST.y + 18 } : { x: LAB_DOOR.x, y: LAB_DOOR.y - 66 };
    prompt.style.left = `${(point.x / LAB_WIDTH) * 100}%`;
    prompt.style.top = `${(point.y / LAB_HEIGHT) * 100}%`;
  };

  const draw = (time, moving) => {
    const seconds = time / 1000;
    context.clearRect(0, 0, LAB_WIDTH, LAB_HEIGHT);
    context.drawImage(room.background, 0, 0);
    drawLabEffects(context, seconds, "wall");
    // Móveis, cientista e personagem, de trás para a frente pela linha da base.
    const items = [
      ...room.furniture.map((item) => ({ baseY: item.baseY, draw: () => { context.drawImage(item.canvas, 0, 0); if (item.id === "generator" || item.id === "holo") drawLabEffects(context, seconds, item.id); } })),
      { baseY: LAB_SCIENTIST.y, draw: () => drawScientist(context, LAB_SCIENTIST.x, LAB_SCIENTIST.y, seconds, { talking: Boolean(talk) && !talk.done, attention: !getCampaignProgress().metScientist && !talk }) },
      { baseY: position.y, draw: () => drawCyborg(context, Math.round(position.x), Math.round(position.y - 20), characterFor(0), { direction, frame: moving ? frame : Math.floor(time / 240), moving, mood: "idle" }) },
    ].sort((a, b) => a.baseY - b.baseY);
    for (const item of items) item.draw();
  };

  const tick = (time) => {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    const movement = talk || !reward.hidden ? { moving: false } : getMovement();
    let step = 0;
    if (movement.moving) {
      const speed = WALK_SPEED * delta;
      const startX = position.x, startY = position.y;
      const nextX = position.x + movement.dx * speed, nextY = position.y + movement.dy * speed;
      if (isLabWalkable(nextX, position.y)) position.x = nextX;
      if (isLabWalkable(position.x, nextY)) position.y = nextY;
      step = Math.hypot(position.x - startX, position.y - startY);
      walked += step;
      frame += (step / STEP_LENGTH) * 4;
    }
    // Encostado na porta, andando para baixo: sai direto.
    if (movement.moving && movement.dy > 0 && position.y >= LAB_HEIGHT - 12 && Math.abs(position.x - LAB_DOOR.x) < 36) exit();
    draw(time, movement.moving && step > 0);
    updateSpot();
    animationId = requestAnimationFrame(tick);
  };

  const typing = (event) => event.target.closest?.("input,textarea,select,[contenteditable='true']");
  window.addEventListener("keydown", (event) => {
    if (typing(event)) return;
    if (talk && ["Enter", "Space", "KeyE"].includes(event.code)) { event.preventDefault(); advanceTalk(); return; }
    if (!reward.hidden) return;
    if (event.code === "KeyM" && hasCityMap()) { event.preventDefault(); onOpenMap(); return; }
    if (["Enter", "Space", "KeyE"].includes(event.code) && spot) { event.preventDefault(); act(); return; }
    const move = directions.get(event.code);
    if (!move || talk) return;
    event.preventDefault();
    pressedKeys.add(move);
  }, { signal: controller.signal });
  window.addEventListener("keyup", (event) => { const move = directions.get(event.code); if (move) pressedKeys.delete(move); }, { signal: controller.signal });
  window.addEventListener("blur", () => { pressedKeys.clear(); heldPointers.clear(); }, { signal: controller.signal });
  actionButton.addEventListener("click", act, { signal: controller.signal });
  nextButton.addEventListener("click", advanceTalk, { signal: controller.signal });
  dialog.addEventListener("click", (event) => { if (event.target !== nextButton && !nextButton.contains(event.target)) advanceTalk(); }, { signal: controller.signal });
  root.querySelector("#lab-back")?.addEventListener("click", exit, { signal: controller.signal });
  root.querySelector("#lab-reward-close")?.addEventListener("click", () => { reward.hidden = true; canvas.focus?.(); }, { signal: controller.signal });
  root.querySelector("#lab-reward-map")?.addEventListener("click", () => { reward.hidden = true; onOpenMap(); }, { signal: controller.signal });
  root.querySelector("#lab-map-toggle")?.addEventListener("click", () => onOpenMap(), { signal: controller.signal });
  root.querySelectorAll("[data-world-direction]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      heldPointers.set(event.pointerId, button.dataset.worldDirection);
      button.setPointerCapture?.(event.pointerId);
    }, { signal: controller.signal });
    const release = (event) => heldPointers.delete(event.pointerId);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, release, { signal: controller.signal });
  });

  animationId = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(animationId);
    clearInterval(talk?.typing);
    controller.abort();
  };
}
