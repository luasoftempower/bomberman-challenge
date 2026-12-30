import { characterFor, drawCyborg } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { drawCaptain } from "./forest-creatures.js";
import { mountSky } from "./day-night.js";
import { t } from "./i18n/index.js";
import { startIslandAmbience, stopIslandAmbience } from "./audio.js";
import { buildingNode, canvasUrl, dayNightNode, mountDepthItems, proceduralArt } from "./city-world.js";
import { shipHref } from "./ship-art.js";
import { FOAM_FRAMES, drawIslandFoam, drawIslandGround, islandTallSprites } from "./island-art.js";
import { ISLAND_ARRIVAL, ISLAND_BUILDINGS, ISLAND_HEIGHT, ISLAND_SPAWN, ISLAND_STAGES, ISLAND_WIDTH, KRAKEN_BUBBLES, isIslandWalkable } from "./island-map.js";
import { TILE } from "./city-map.js";

// O mesmo passo e a mesma altura de câmera de Ampéria (city-world.js).
const WALK_SPEED = 170;
const VIEW_HEIGHT = 560;

let activeCleanup = null;
let artUrls = null;

/** O chão (dia e noite) e os quadros da espuma, desenhados uma vez e reaproveitados. */
export function islandArtUrls() {
  if (!artUrls) {
    const { day, night } = drawIslandGround();
    const pause = () => new Promise((resolve) => { setTimeout(resolve, 30); });
    artUrls = { ground: [day, night].map(canvasUrl), foam: pause().then(() => Promise.all(drawIslandFoam().map(canvasUrl))) };
  }
  return artUrls;
}

function mountIslandArt(root) {
  const { ground, foam } = islandArtUrls(), place = (id) => (href) => root.querySelector(id)?.setAttribute("href", href);
  ground[0].then(place("#island-ground"));
  ground[1].then(place("#island-ground-night"));
  foam.then((frames) => { for (let i = 0; i < FOAM_FRAMES; i += 1) place(`#island-foam-${i}`)(frames[i]); });
  const ship = root.querySelector("#island-ship");
  ship?.setAttribute("href", shipHref(ship.dataset.state === "wreck"));
  return mountDepthItems(root.querySelector("#island-back"), root.querySelector("#island-front"), [
    ...ISLAND_BUILDINGS.map((building) => ({ node: buildingNode(building), baseY: building.bottom * TILE })),
    ...islandTallSprites().map((sprite) => ({ node: dayNightNode(sprite, sprite, `city-prop city-prop-${sprite.kind}`), baseY: sprite.baseY })),
  ]);
}

// Vara de pescar na mão do personagem (canvas de 40×56 do andarilho).
export function drawHeldRod(context, direction, time) {
  const side = direction === "left" ? -1 : 1;
  const handX = direction === "up" ? 28 : direction === "down" ? 29 : 20 + side * 8;
  const handY = 36;
  const sway = Math.round(Math.sin(time / 300));
  const tipX = handX + side * 9, tipY = 8 + sway;
  context.save();
  context.lineCap = "square";
  context.strokeStyle = "#0a0716";
  context.lineWidth = 3;
  context.beginPath(); context.moveTo(handX, handY); context.lineTo(tipX, tipY); context.stroke();
  context.strokeStyle = "#a8703a";
  context.lineWidth = 1.4;
  context.beginPath(); context.moveTo(handX, handY); context.lineTo(tipX, tipY); context.stroke();
  // Molinete e linha com a boia.
  context.fillStyle = "#c8d0d8";
  context.fillRect(handX - 2 + side, handY - 6, 3, 3);
  context.strokeStyle = "rgba(220,240,255,.75)";
  context.lineWidth = 1;
  context.beginPath(); context.moveTo(tipX, tipY); context.lineTo(tipX + side * 2, tipY + 12 + sway); context.stroke();
  context.fillStyle = "#ff4f6d";
  context.fillRect(tipX + side * 2 - 1, tipY + 12 + sway, 3, 3);
  context.restore();
}

/** Adianta a arte da ilha, um pedaço por vez, enquanto o jogador ainda está na tela do planeta. */
export const islandWarmup = () => [islandArtUrls, islandTallSprites, () => shipHref(false), () => shipHref(true), ...ISLAND_BUILDINGS.map((building) => () => proceduralArt(building))];

export function unmountCampaignWorld() {
  activeCleanup?.();
  activeCleanup = null;
  stopIslandAmbience();
}

export function mountCampaignWorld(root, onStart = () => {}, { portCleared = false, forestCleared = false, quarryCleared = false, krakenCleared = false, shipRepaired = false, spawnAtPort = false, heldItem = () => "", onHotbarKey = () => {}, onPortInteract = () => {}, isPaused = () => false } = {}) {
  unmountCampaignWorld();
  const map = root.querySelector(".atlas-map");
  const walker = root.querySelector("#campaign-walker");
  const canvas = root.querySelector("#campaign-walker-canvas");
  const port = root.querySelector("#port-stage-node");
  const forest = root.querySelector("#forest-stage-node");
  const quarry = root.querySelector("#rocks-stage-node");
  const bubbles = root.querySelector("#kraken-bubbles");
  const portState = root.querySelector("#port-stage-state");
  const forestState = root.querySelector("#forest-stage-state");
  const arrivalNotice = root.querySelector("#world-arrival");
  const walkHelp = root.querySelector("#world-walk-help");
  const startButton = root.querySelector("#enter-port-stage");
  const playPrompt = root.querySelector("#stage-play-prompt");
  const atlas = root.querySelector(".stage-atlas");
  const context = canvas?.getContext("2d", { alpha: true });
  const captainCanvas = root.querySelector("#campaign-port-captain-canvas");
  const captainContext = captainCanvas?.getContext("2d", { alpha: true });
  if (!map || !walker || !canvas || !context || !port || !forest) return;

  startIslandAmbience();
  const sortSprites = mountIslandArt(root);
  const updateSky = mountSky(root);
  const lights = root.querySelectorAll(".atlas-lights");

  context.imageSmoothingEnabled = false;
  // Quem chega de navio desembarca no cais; senão, começa no meio da ilha.
  const walkerPosition = { ...(spawnAtPort ? ISLAND_ARRIVAL : ISLAND_SPAWN) };
  let camera = null;
  const pressedKeys = new Set();
  const heldPointers = new Map();
  const controller = new AbortController();
  let lastTime = 0;
  let frame = 0;
  let direction = "down";
  let phaseSelected = false;
  let startRequested = false;
  let animationId = 0;
  const directions = new Map([
    ["ArrowUp", "up"], ["KeyW", "up"], ["ArrowDown", "down"], ["KeyS", "down"],
    ["ArrowLeft", "left"], ["KeyA", "left"], ["ArrowRight", "right"], ["KeyD", "right"],
  ]);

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

  const drawWalker = (moving, time) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    const holdingRod = heldItem() === "rod";
    // De costas, a vara fica atrás do corpo; nos outros lados, na frente.
    if (holdingRod && direction === "up") drawHeldRod(context, direction, time);
    drawCyborg(context, 20, 34, characterFor(0), {
      direction,
      frame: moving ? frame : Math.floor(time / 240),
      moving,
      mood: "idle",
    });
    if (holdingRod && direction !== "up") drawHeldRod(context, direction, time);
    walker.setAttribute("x", String(walkerPosition.x - 20));
    walker.setAttribute("y", String(walkerPosition.y - 54));
  };

  let selectedStage = null;
  let selectionKey = null;
  let stageNodes = new Map();
  const updatePhaseSelection = () => {
    const candidates = [
      { id: "port", node: port, state: portState, ...ISLAND_STAGES.port,
        label: !portCleared ? "campaign.stageSelected" : shipRepaired ? "campaign.shipRepairedAtPort" : "campaign.shipAtPort",
        button: portCleared ? "campaign.interactShip" : "campaign.enterStage" },
      // Com o capitão resgatado, o bosque fica concluído e não pode mais ser jogado.
      ...(portCleared && !forestCleared ? [{ id: "forest", node: forest, state: forestState, ...ISLAND_STAGES.forest, label: "campaign.forestSelected", button: "campaign.enterForest" }] : []),
      // A pedreira abre depois do bosque e, concluída, não pode mais ser jogada.
      ...(forestCleared && !quarryCleared && quarry ? [{ id: "quarry", node: quarry, state: null, ...ISLAND_STAGES.quarry, label: "campaign.quarrySelected", button: "campaign.enterQuarry" }] : []),
      // As bolhas aparecem depois da pedreira; só dá para pescar com a vara na mão.
      ...(quarryCleared && !krakenCleared && bubbles ? [{
        id: "kraken", node: bubbles, state: null, ...ISLAND_STAGES.kraken,
        label: heldItem() === "rod" ? "campaign.fishSelected" : "campaign.fishNeedRod",
        button: heldItem() === "rod" ? "campaign.fishAction" : null,
      }] : []),
    ];
    stageNodes = new Map(candidates.map((candidate) => [candidate.id, candidate.node]));
    const selected = candidates.find(({ id, point, radius }) => {
      const dx = walkerPosition.x - point.x;
      const dy = walkerPosition.y - point.y;
      const activeRadius = selectedStage === id ? radius + 14 : radius;
      return dx * dx + dy * dy <= activeRadius * activeRadius;
    }) || null;
    const nextId = selected?.id || null;
    // Trocar o item da mão perto das bolhas também muda o aviso.
    const nextKey = selected ? `${selected.id}:${selected.button}` : null;
    if (selectionKey === nextKey) return;
    selectionKey = nextKey;
    selectedStage = nextId;
    phaseSelected = Boolean(selected?.button);
    for (const candidate of candidates) {
      const active = candidate.id === selectedStage;
      candidate.node.classList.toggle("is-selected", active);
      if (candidate.state) candidate.state.textContent = "";
    }
    const arrivalLabel = root.querySelector("#world-arrival-title");
    const arrivalButton = root.querySelector("#enter-port-stage");
    if (arrivalLabel && selected) arrivalLabel.textContent = t(selected.label);
    if (arrivalButton && selected?.button) arrivalButton.textContent = t(selected.button);
    if (arrivalNotice) arrivalNotice.hidden = !selected;
    if (walkHelp) walkHelp.hidden = Boolean(selected);
    if (playPrompt) playPrompt.hidden = !selected?.button;
  };

  // Mantém o botão de jogar logo abaixo do marcador da fase selecionada,
  // acompanhando a câmera do mapa.
  const PROMPT_OFFSET_Y = 60; // abaixo do emblema e da placa com o nome
  const promptOffset = () => (selectedStage === "kraken" ? 30 : PROMPT_OFFSET_Y);
  const positionPlayPrompt = () => {
    if (!playPrompt || !atlas || !selectedStage) return;
    const node = stageNodes.get(selectedStage);
    if (!node) return;
    const ctm = node.getScreenCTM();
    if (!ctm) return;
    const atlasRect = atlas.getBoundingClientRect();
    // As bolhas não têm emblema: o botão fica logo abaixo delas.
    const anchorX = selectedStage === "kraken" ? KRAKEN_BUBBLES.x : 0;
    const anchorY = selectedStage === "kraken" ? KRAKEN_BUBBLES.y : 0;
    const screenX = ctm.a * anchorX + ctm.e - atlasRect.left;
    const screenY = ctm.d * (anchorY + promptOffset()) + ctm.f - atlasRect.top;
    playPrompt.style.left = `${screenX.toFixed(1)}px`;
    playPrompt.style.top = `${screenY.toFixed(1)}px`;
  };

  const startSelectedStage = () => {
    if (!phaseSelected || startRequested) return;
    startRequested = true;
    if (selectedStage === "port" && portCleared) onPortInteract();
    else onStart(selectedStage);
  };

  const tick = (time) => {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    updateSky();
    // Com a mochila aberta o personagem fica parado.
    if (isPaused()) { pressedKeys.clear(); heldPointers.clear(); }
    const movement = getMovement();
    let walked = 0;
    if (movement.moving) {
      const speed = WALK_SPEED * delta;
      const startX = walkerPosition.x, startY = walkerPosition.y;
      const nextX = walkerPosition.x + movement.dx * speed;
      const nextY = walkerPosition.y + movement.dy * speed;
      if (isIslandWalkable(nextX, walkerPosition.y)) walkerPosition.x = nextX;
      if (isIslandWalkable(walkerPosition.x, nextY)) walkerPosition.y = nextY;
      walked = Math.hypot(walkerPosition.x - startX, walkerPosition.y - startY);
      // Drive the gait by distance, not time: one step (4 walk frames) every
      // STEP_LENGTH map pixels, so feet keep pace with the ground.
      frame += (walked / STEP_LENGTH) * 4;
    }
    drawWalker(movement.moving && walked > 0, time);
    sortSprites(walkerPosition.y);
    if (captainContext) {
      // Capitão parado no porto; acena quando o personagem chega perto dele.
      captainContext.clearRect(0, 0, captainCanvas.width, captainCanvas.height);
      drawCaptain(captainContext, 32, 70, time / 1000, { waving: selectedStage === "port" });
    }
    const mapRect = map.getBoundingClientRect();
    const viewHeight = VIEW_HEIGHT;
    const viewWidth = Math.min(ISLAND_WIDTH, viewHeight * (mapRect.width / Math.max(mapRect.height, 1)));
    const targetX = Math.max(0, Math.min(ISLAND_WIDTH - viewWidth, walkerPosition.x - viewWidth / 2));
    const targetY = Math.max(0, Math.min(ISLAND_HEIGHT - viewHeight, walkerPosition.y - viewHeight / 2));
    if (!camera) camera = { x: targetX, y: targetY };
    else {
      const follow = 1 - Math.exp(-delta * 6);
      camera.x += (targetX - camera.x) * follow;
      camera.y += (targetY - camera.y) * follow;
    }
    const viewBox = `${camera.x.toFixed(2)} ${camera.y.toFixed(2)} ${viewWidth.toFixed(2)} ${viewHeight}`;
    map.setAttribute("viewBox", viewBox);
    lights.forEach((layer) => layer.setAttribute("viewBox", viewBox));
    updatePhaseSelection();
    positionPlayPrompt();
    animationId = requestAnimationFrame(tick);
  };

  const onKeyDown = (event) => {
    if (isPaused()) return;
    // Teclas 1–9 escolhem o item da barra rápida.
    const digit = /^Digit([1-9])$/.exec(event.code);
    if (digit && !event.target.closest("input,textarea,select,[contenteditable='true']")) {
      onHotbarKey(Number(digit[1]) - 1);
      return;
    }
    if (event.code === "Enter" && phaseSelected) {
      event.preventDefault();
      startSelectedStage();
      return;
    }
    const move = directions.get(event.code);
    if (!move || event.target.closest("input,textarea,select,[contenteditable='true']")) return;
    event.preventDefault();
    pressedKeys.add(move);
  };
  const onKeyUp = (event) => {
    const move = directions.get(event.code);
    if (move) pressedKeys.delete(move);
  };
  const clearMovement = () => { pressedKeys.clear(); heldPointers.clear(); };
  window.addEventListener("keydown", onKeyDown, { signal: controller.signal });
  window.addEventListener("keyup", onKeyUp, { signal: controller.signal });
  window.addEventListener("blur", clearMovement, { signal: controller.signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearMovement(); }, { signal: controller.signal });
  startButton?.addEventListener("click", startSelectedStage, { signal: controller.signal });

  root.querySelectorAll("[data-world-direction]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      heldPointers.set(event.pointerId, button.dataset.worldDirection);
      button.setPointerCapture?.(event.pointerId);
    }, { signal: controller.signal });
    const release = (event) => heldPointers.delete(event.pointerId);
    button.addEventListener("pointerup", release, { signal: controller.signal });
    button.addEventListener("pointercancel", release, { signal: controller.signal });
    button.addEventListener("lostpointercapture", release, { signal: controller.signal });
    button.addEventListener("contextmenu", (event) => event.preventDefault(), { signal: controller.signal });
  });

  animationId = requestAnimationFrame(tick);
  activeCleanup = () => {
    cancelAnimationFrame(animationId);
    controller.abort();
    stopIslandAmbience();
  };
}

