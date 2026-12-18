import { characterFor, drawCyborg } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { drawCaptain } from "./forest-creatures.js";
import { t } from "./i18n/index.js";
import { startIslandAmbience, stopIslandAmbience } from "./audio.js";

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 800;
const PORT_APPROACH = { x: 770, y: 329 };
const PORT_RADIUS = 58;
const FOREST_APPROACH = { x: 630, y: 690 };
const FOREST_RADIUS = 46;
const ELEVATED_ROCKS = [
  [[326, 234], [364, 222], [394, 242], [411, 270], [389, 293], [350, 287], [325, 266]],
  [[308, 304], [333, 296], [354, 315], [347, 342], [323, 350], [306, 329]],
  [[508, 383], [535, 372], [561, 389], [576, 415], [560, 439], [530, 432], [514, 410]],
  [[684, 391], [713, 380], [744, 398], [760, 423], [744, 447], [711, 445], [688, 427]],
  [[526, 543], [550, 536], [574, 552], [582, 578], [562, 596], [535, 588], [520, 566]],
  [[369, 625], [396, 611], [423, 631], [439, 657], [418, 681], [390, 671], [371, 652]],
];
const PORT_NO_WALK = [[582, 82], [818, 82], [852, 132], [841, 182], [817, 222], [789, 260], [748, 286], [707, 281], [670, 260], [638, 235], [604, 211], [579, 164]];
// Walking pace on the island, close to the arena's base speed (112 px/s) so
// footsteps keep the same rhythm in both places.
const WALK_SPEED = 120;

let activeCleanup = null;

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const crosses = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function unmountCampaignWorld() {
  activeCleanup?.();
  activeCleanup = null;
  stopIslandAmbience();
}

export function mountCampaignWorld(root, onStart = () => {}, { portCleared = false, forestCleared = false, onPortInteract = () => {} } = {}) {
  unmountCampaignWorld();
  const map = root.querySelector(".atlas-map");
  const walker = root.querySelector("#campaign-walker");
  const canvas = root.querySelector("#campaign-walker-canvas");
  const port = root.querySelector("#port-stage-node");
  const forest = root.querySelector("#forest-stage-node");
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

  context.imageSmoothingEnabled = false;
  const seaFrames = [...root.querySelectorAll(".atlas-sea-frame")];
  let walkerPosition = { x: 600, y: 410 };
  let camera = null;
  const pressedKeys = new Set();
  const heldPointers = new Map();
  const controller = new AbortController();
  let mask = null;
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

  const islandImage = new Image();
  islandImage.onload = () => {
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = MAP_WIDTH;
    maskCanvas.height = MAP_HEIGHT;
    const maskContext = maskCanvas.getContext("2d", { willReadFrequently: true });
    if (!maskContext) return;
    maskContext.drawImage(islandImage, 0, 0, MAP_WIDTH, MAP_HEIGHT);
    mask = maskContext.getImageData(0, 0, MAP_WIDTH, MAP_HEIGHT).data;
    walkerPosition = findCentralSpawn();
  };
  islandImage.src = "/raivolt-electric-island.png";

  const isWalkable = (x, y) => {
    if (!mask) return false;
    const footSamples = [[0, 0], [-14, 0], [14, 0], [-10, 7], [10, 7], [0, 12]];
    return footSamples.every(([offsetX, offsetY]) => {
      const sampleX = Math.round(x + offsetX);
      const sampleY = Math.round(y + offsetY);
      if (sampleX < 0 || sampleX >= MAP_WIDTH || sampleY < 0 || sampleY >= MAP_HEIGHT) return false;
      const colorIndex = (sampleY * MAP_WIDTH + sampleX) * 4;
      if (mask[colorIndex + 3] < 210) return false;
      let lightWaterPixels = 0;
      for (let yOffset = -3; yOffset <= 3; yOffset++) {
        for (let xOffset = -3; xOffset <= 3; xOffset++) {
          const nearbyX = sampleX + xOffset;
          const nearbyY = sampleY + yOffset;
          if (nearbyX < 0 || nearbyX >= MAP_WIDTH || nearbyY < 0 || nearbyY >= MAP_HEIGHT) continue;
          const nearbyIndex = (nearbyY * MAP_WIDTH + nearbyX) * 4;
          const red = mask[nearbyIndex];
          const green = mask[nearbyIndex + 1];
          const blue = mask[nearbyIndex + 2];
          if (mask[nearbyIndex + 3] > 210 && red < 110 && green > 145 && blue > 175 && green - red > 50) lightWaterPixels++;
        }
      }
      if (lightWaterPixels >= 7) return false;
      return !insidePolygon(sampleX, sampleY, PORT_NO_WALK)
        && !ELEVATED_ROCKS.some((rock) => insidePolygon(sampleX, sampleY, rock));
    });
  };

  const findCentralSpawn = () => {
    const center = { x: 600, y: 410 };
    for (let radius = 0; radius <= 240; radius += 8) {
      for (let degrees = 0; degrees < 360; degrees += 10) {
        const angle = degrees * Math.PI / 180;
        const candidate = { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
        if (isWalkable(candidate.x, candidate.y)) return candidate;
      }
    }
    return center;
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

  const drawWalker = (moving, time) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawCyborg(context, 20, 34, characterFor(0), {
      direction,
      frame: moving ? frame : Math.floor(time / 240),
      moving,
      mood: "idle",
    });
    walker.setAttribute("x", String(walkerPosition.x - 20));
    walker.setAttribute("y", String(walkerPosition.y - 54));
  };

  let selectedStage = null;
  const updatePhaseSelection = () => {
    const candidates = [
      { id: "port", node: port, state: portState, point: PORT_APPROACH, radius: PORT_RADIUS,
        label: portCleared ? "campaign.shipAtPort" : "campaign.stageSelected",
        button: portCleared ? "campaign.interactShip" : "campaign.enterStage" },
      // Com o capitão resgatado, o bosque fica concluído e não pode mais ser jogado.
      ...(portCleared && !forestCleared ? [{ id: "forest", node: forest, state: forestState, point: FOREST_APPROACH, radius: FOREST_RADIUS, label: "campaign.forestSelected", button: "campaign.enterForest" }] : []),
    ];
    const selected = candidates.find(({ id, point, radius }) => {
      const dx = walkerPosition.x - point.x;
      const dy = walkerPosition.y - point.y;
      const activeRadius = selectedStage === id ? radius + 14 : radius;
      return dx * dx + dy * dy <= activeRadius * activeRadius;
    }) || null;
    const nextId = selected?.id || null;
    if (selectedStage === nextId) return;
    selectedStage = nextId;
    phaseSelected = Boolean(selected);
    for (const candidate of candidates) {
      const active = candidate.id === selectedStage;
      candidate.node.classList.toggle("is-selected", active);
      if (candidate.state) candidate.state.textContent = "";
    }
    const arrivalLabel = root.querySelector("#world-arrival-title");
    const arrivalButton = root.querySelector("#enter-port-stage");
    if (arrivalLabel && selected) arrivalLabel.textContent = t(selected.label);
    if (arrivalButton && selected) arrivalButton.textContent = t(selected.button);
    if (arrivalNotice) arrivalNotice.hidden = !selected;
    if (walkHelp) walkHelp.hidden = Boolean(selected);
    if (playPrompt) playPrompt.hidden = !selected;
  };

  // Mantém o botão de jogar logo abaixo do marcador da fase selecionada,
  // acompanhando a câmera do mapa.
  const PROMPT_OFFSET_Y = 60; // abaixo do emblema e da placa com o nome
  const positionPlayPrompt = () => {
    if (!playPrompt || !atlas || !selectedStage) return;
    const node = selectedStage === "port" ? port : forest;
    const ctm = node.getScreenCTM();
    if (!ctm) return;
    const atlasRect = atlas.getBoundingClientRect();
    const screenX = ctm.e - atlasRect.left;
    const screenY = ctm.f + PROMPT_OFFSET_Y * ctm.d - atlasRect.top;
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
    const movement = getMovement();
    let walked = 0;
    if (movement.moving) {
      const speed = WALK_SPEED * delta;
      const startX = walkerPosition.x, startY = walkerPosition.y;
      const nextX = walkerPosition.x + movement.dx * speed;
      const nextY = walkerPosition.y + movement.dy * speed;
      if (isWalkable(nextX, walkerPosition.y)) walkerPosition.x = nextX;
      if (isWalkable(walkerPosition.x, nextY)) walkerPosition.y = nextY;
      walked = Math.hypot(walkerPosition.x - startX, walkerPosition.y - startY);
      // Drive the gait by distance, not time: one step (4 walk frames) every
      // STEP_LENGTH map pixels, so feet keep pace with the ground.
      frame += (walked / STEP_LENGTH) * 4;
    }
    drawWalker(movement.moving && walked > 0, time);
    if (captainContext) {
      // Capitão parado no porto; acena quando o personagem chega perto dele.
      captainContext.clearRect(0, 0, captainCanvas.width, captainCanvas.height);
      drawCaptain(captainContext, 24, 40, time / 1000, { waving: selectedStage === "port" });
    }
    const mapRect = map.getBoundingClientRect();
    const viewHeight = 520;
    const viewWidth = viewHeight * (mapRect.width / Math.max(mapRect.height, 1));
    const targetX = Math.max(0, Math.min(MAP_WIDTH - viewWidth, walkerPosition.x - viewWidth / 2));
    const targetY = Math.max(0, Math.min(MAP_HEIGHT - viewHeight, walkerPosition.y - viewHeight / 2));
    if (!camera) camera = { x: targetX, y: targetY };
    else {
      const follow = 1 - Math.exp(-delta * 6);
      camera.x += (targetX - camera.x) * follow;
      camera.y += (targetY - camera.y) * follow;
    }
    map.setAttribute("viewBox", `${camera.x.toFixed(2)} ${camera.y.toFixed(2)} ${viewWidth.toFixed(2)} ${viewHeight}`);
    const scale = mapRect.height / viewHeight;
    const seaTileSize = 60 * scale;
    for (const seaFrame of seaFrames) {
      seaFrame.style.backgroundSize = `${seaTileSize}px ${seaTileSize}px`;
      seaFrame.style.backgroundPosition = `${-camera.x * scale}px ${-camera.y * scale}px`;
    }
    updatePhaseSelection();
    positionPlayPrompt();
    animationId = requestAnimationFrame(tick);
  };

  const onKeyDown = (event) => {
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

