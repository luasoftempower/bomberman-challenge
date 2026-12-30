// O saguão da Torre Krant: uma sala própria, toda de mármore e ouro, onde o personagem anda até o elevador panorâmico.
// A subida mostra a cidade ficando pequena atrás do vidro, até o último andar, onde Ozzo Krant espera.
import { characterFor, drawCyborg } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { attr, t, text } from "./i18n/index.js";
import { brand } from "./components/brand.js";
import { settingsMenu } from "./settings-menu.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { bigK } from "./finale-art.js";
import { cityView } from "./finale-duel-art.js";
import { glow, orb } from "./fx.js";
import { rect, tone } from "./land-art.js";
import { INK, R, castShadow, clamp, fbm, noise, sculpt } from "./sculpt.js";
import { playElevatorDing, playElevatorJolt, playElevatorRide } from "./audio.js";

export const LOBBY_WIDTH = 512, LOBBY_HEIGHT = 320, LOBBY_FLOOR = 124;
export const LOBBY_SPAWN = Object.freeze({ x: 256, y: 290 });
export const LOBBY_DOOR = Object.freeze({ x: 256, y: 308 });
export const LOBBY_LIFT = Object.freeze({ x: 256, y: 136 });
const TOP_FLOOR = 60, RIDE_SECONDS = 5.2, WALK_SPEED = 150;
/** Móveis: bloqueio (pés) e linha da base. */
const FURNITURE = Object.freeze([
  { kind: "desk", x: 104, y: 208, w: 128, d: 26 }, { kind: "desk", x: 408, y: 208, w: 128, d: 26 },
  { kind: "column", x: 186, y: 254, w: 34, d: 14 }, { kind: "column", x: 326, y: 254, w: 34, d: 14 },
  { kind: "statue", x: 60, y: 276, w: 44, d: 18 }, { kind: "statue", x: 452, y: 276, w: 44, d: 18 },
]);
const FEET = [[0, 0], [-10, 0], [10, 0], [-7, 5], [7, 5]];

/** O personagem (pés em x, y) cabe neste ponto do saguão? */
export function isLobbyWalkable(x, y) {
  return FEET.every(([dx, dy]) => {
    const px = x + dx, py = y + dy;
    if (px < 20 || px > LOBBY_WIDTH - 20 || py < LOBBY_FLOOR + 6 || py > (Math.abs(px - LOBBY_DOOR.x) < 40 ? LOBBY_HEIGHT - 6 : LOBBY_HEIGHT - 16)) return false;
    return !FURNITURE.some((item) => Math.abs(px - item.x) < item.w / 2 && py > item.y - item.d && py <= item.y);
  });
}

const DARK = ["#0e0a26", "#1a1440", "#28205a", "#3a3076", "#564c98", "#8a82c4"], PALE = ["#3a2c6a", "#5a4a92", "#8274b4", "#aa9ed2", "#d2caec", "#f6f2ff"];
const room = sculpt("krant-lobby", LOBBY_WIDTH, LOBBY_HEIGHT, (s) => {
  const F = LOBBY_FLOOR, W = LOBBY_WIDTH;
  for (let y = 0; y < F; y += 1) for (let x = 0; x < W; x += 1) { const u = x % 64, v = y % 58; s.px(x, y, u < 1 || v < 1 ? DARK[0] : tone(DARK, 0.42 - y / 700 + (u < 3 || v < 3 ? 0.14 : 0) + (Math.abs(noise(x / 11 + y / 19, y / 12, 3 + Math.floor(x / 64)) - 0.5) < 0.026 ? 0.2 : 0) + (fbm(x / 26, y / 18, 3) - 0.5) * 0.14)); }
  for (let y = F; y < LOBBY_HEIGHT; y += 1) for (let x = 0; x < W; x += 1) {
    const u = x % 32, v = (y - F) % 28, odd = (Math.floor(x / 32) + Math.floor((y - F) / 28)) & 1, r = Math.abs(x + 0.5 - 256);
    if (r < 38) { s.px(x, y, r > 35 ? R.gold[2] : r > 31 ? R.gold[4] : r > 29 ? R.red[0] : tone(R.red, 0.36 + (noise(x / 2, y / 2, 3) - 0.5) * 0.18)); continue; }
    s.px(x, y, u === 0 || v === 0 ? R.gold[1] : tone(odd ? DARK : PALE, (odd ? 0.44 : 0.24) + (fbm(x / 22, y / 17, 6) - 0.5) * 0.2 + (y < F + 8 ? -0.12 : 0) + (u < 2 || v < 2 ? 0.08 : 0)));
  }
  s.slab(-4, F - 12, W + 8, 14, R.gold, { r: 1, light: 0.7 }); s.slab(-4, F - 8, W + 8, 5, R.purple, { r: 1, light: 0.5 }); s.slab(-4, -4, W + 8, 10, R.gold, { r: 1, light: 0.6 });
  // Retratos do dono, para ninguém esquecer de quem é o prédio.
  for (const x of [58, 392]) { s.slab(x, 18, 62, 78, R.gold, { r: 4, light: 0.7 }); s.slab(x + 6, 24, 50, 66, R.purple, { r: 2, light: 0.22 }); s.ball(x + 31, 82, 21, 16, R.purple, { bias: 0.08 }); s.poly([[x + 24, 68], [x + 38, 68], [x + 31, 86]], R.white, 0.8); s.ball(x + 31, 57, 10, 12, R.skin || R.sand); s.drum(x + 31, 30, 8, 16, R.iron, { ry: 3 }); s.slab(x + 23, 42, 16, 3, R.gold, { r: 1 }); s.ball(x + 31, 47, 14, 2.6, R.iron); s.ball(x + 35, 55, 3.4, 3.4, R.gold); s.ball(x + 35, 55, 1.8, 1.8, R.iron, { shine: false }); s.limb(x + 25, 62, 1.4, x + 37, 62, 1.4, R.iron); s.rect(x + 26, 54, 3, 2, INK); }
  for (const x of [150, 326]) { s.slab(x, 26, 36, 54, R.gold, { r: 3, light: 0.56 }); s.slab(x + 4, 30, 28, 46, R.red, { r: 2, light: 0.4 }); bigK(s, x + 9, 43, 3, R.gold[4], R.gold[2]); }
  // Elevador: moldura dourada e letreiro.
  s.slab(202, 2, 108, 124, R.gold, { r: 6, light: 0.7 }); s.slab(207, 8, 98, 118, R.brass, { r: 4, light: 0.44 }); s.slab(224, 6, 64, 20, R.iron, { r: 3, light: 0.1 }); s.rect(218, 32, 76, 92, INK); s.slab(312, 70, 14, 26, R.steel, { r: 3, light: 0.6 });
});
const cab = sculpt("krant-cab", 76, 92, (s) => { for (let y = 0; y < 92; y += 1) for (let x = 0; x < 76; x += 1) s.px(x, y, tone(R.sand, 0.95 - y / 200 - Math.abs(x - 38) / 110)); s.slab(-2, 78, 80, 16, R.red, { r: 0, light: 0.42 }); s.slab(6, 44, 64, 4, R.gold, { r: 1, light: 0.7 }); for (const x of [14, 60]) s.rect(x, 0, 2, 78, R.sand[2]); });
const leaf = (side) => sculpt(`krant-leaf:${side}`, 38, 92, (s) => { s.slab(0, -2, 38, 96, R.steel, { r: 1, light: 0.66 }); s.slab(5, 6, 28, 78, R.gold, { r: 3, light: 0.6 }); s.slab(9, 10, 20, 70, R.purple, { r: 2, light: 0.4 }); bigK(s, 13, 38, 2, R.gold[4], R.gold[2]); s.rect(side ? 0 : 37, 0, 1, 92, INK); });
const FURNISH = {
  desk: sculpt("krant-desk", 140, 66, (s) => { s.block(4, 12, 132, 52, PALE, { top: 16, r: 6, light: 0.46, topLight: 0.72 }); s.slab(4, 30, 132, 4, R.gold, { r: 1, light: 0.7 }); s.slab(52, 38, 36, 22, R.gold, { r: 3, light: 0.72 }); bigK(s, 61, 41, 3, R.red[2], R.red[1]); s.slab(18, 2, 30, 20, R.iron, { r: 3, light: 0.3 }); s.slab(21, 5, 24, 13, R.cyan, { r: 1, light: 0.5 }); s.ball(104, 18, 7, 6, R.gold); s.ball(104, 12, 2, 2, R.gold); }),
  column: sculpt("krant-lobby-column", 44, 126, (s) => { s.block(3, 100, 38, 24, DARK, { top: 8, r: 3, light: 0.7, topLight: 0.95 }); s.drum(22, 12, 13, 94, PALE, { ry: 4 }); for (const x of [14, 19, 25, 30]) s.rect(x, 20, 1, 80, "rgba(60,40,120,.28)"); for (const y of [4, 92]) s.drum(22, y, 17, 9, R.gold, { ry: 4 }); }),
  statue: sculpt("krant-lobby-statue", 56, 104, (s) => { s.block(6, 66, 44, 36, DARK, { top: 10, r: 4, light: 0.7, topLight: 0.95 }); s.slab(16, 84, 24, 9, R.gold, { r: 2, light: 0.7 }); s.poly([[14, 68], [18, 42], [38, 42], [42, 68]], R.gold, (x) => 0.86 - (x - 14) / 50); s.poly([[24, 42], [32, 42], [28, 58]], R.brass, 0.4); s.limb(16, 46, 4, 10, 60, 3.4, R.gold); s.limb(40, 46, 4, 48, 34, 3.4, R.gold); s.ball(49, 30, 6, 6, R.cyan); s.ball(28, 32, 9, 10, R.gold); s.drum(28, 8, 7.4, 16, R.gold, { ry: 2.6 }); s.ball(28, 24, 13, 2.6, R.gold); s.rect(24, 32, 2, 2, R.gold[0]).rect(31, 32, 3, 2, R.gold[0]).rect(23, 37, 10, 2, R.gold[1]); }),
};

export function lobbyMarkup() {
  const pad = [["up", "▲", "Up"], ["left", "◀", "Left"], ["", "✦", ""], ["right", "▶", "Right"], ["down", "▼", "Down"]].map(([id, sign, key]) => (id ? `<button class="world-control world-${id}" type="button" data-world-direction="${id}" ${attr("aria-label", `campaign.move${key}`)}>${sign}</button>` : `<span class="world-control-center" aria-hidden="true">${sign}</span>`)).join("");
  return `<main class="campaign-screen lab-screen krant-screen">
    <div class="campaign-stars" aria-hidden="true"></div>
    <header class="campaign-header">${brand()}<div class="campaign-header-tools">${settingsMenu()}<button class="campaign-back" id="lobby-back" type="button">← <span>${text("campaign.backToCity")}</span></button></div></header>
    <section class="lab-stage" ${attr("aria-label", "campaign.lobbyAlt")}>
      <div class="lab-frame"><canvas id="lobby-canvas" width="${LOBBY_WIDTH}" height="${LOBBY_HEIGHT}" role="img" ${attr("aria-label", "campaign.lobbyAlt")}></canvas>
        <div class="lab-title"><span>✦</span>${text("campaign.lobbyTitle")}</div>
        <div id="lobby-prompt" class="stage-play-prompt lab-prompt" hidden><button id="lobby-action" type="button"></button></div></div>
      <p id="lobby-help" class="lab-help">${text("campaign.lobbyHelp")}</p>
      <div class="world-controls lab-controls" role="group" ${attr("aria-label", "campaign.touchControls")}>${pad}</div>
    </section>
    <footer class="campaign-footer"><span><i></i>${text("campaign.lobbyFooter")}</span><b>${text("campaign.cityName")}</b></footer>
  </main>`;
}

/** Monta o saguão. `onExit` volta para a rua; `onTop` é chamado quando o elevador chega na cobertura. */
export function mountLobby(root, { onExit = () => {}, onTop = () => {} } = {}) {
  const canvas = root.querySelector("#lobby-canvas"), context = canvas.getContext("2d"), prompt = root.querySelector("#lobby-prompt"), action = root.querySelector("#lobby-action"), help = root.querySelector("#lobby-help");
  context.imageSmoothingEnabled = false;
  const controller = new AbortController(), { signal } = controller, position = { ...LOBBY_SPAWN }, keys = new Set(), fingers = new Map();
  const MOVES = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  const done = getCampaignProgress().questsDone.includes("main-6");
  let direction = "up", frame = 0, last = 0, animation = 0, spot = null, walked = 0, over = false, door = 0, ride = null;

  const leave = (action_) => { if (over) return; over = true; action_(); };
  const act = () => { if (ride) { if (ride.stage === "ride" && ride.time > 0.8) ride.time = Math.max(ride.time, RIDE_SECONDS - 0.4); } else if (spot === "door") leave(onExit); else if (spot === "lift") { ride = { stage: "open", time: 0 }; prompt.hidden = true; help.hidden = true; playElevatorDing(); } };
  const updateSpot = () => {
    const found = ride ? null : Math.hypot(position.x - LOBBY_LIFT.x, position.y - LOBBY_LIFT.y) < 46 ? "lift" : Math.hypot(position.x - LOBBY_DOOR.x, position.y - LOBBY_DOOR.y) < 26 && walked > 10 ? "door" : null;
    if (found === spot) return;
    spot = found; prompt.hidden = !found;
    if (!found) return;
    action.textContent = t(found === "lift" ? (done ? "campaign.lobbyLiftAgain" : "campaign.lobbyLift") : "campaign.lobbyLeave");
    prompt.style.left = "50%"; prompt.style.top = found === "lift" ? "49%" : "74%";
  };
  const sign = (label, x, y, size) => { context.font = `700 ${size}px Silkscreen, monospace`; context.textAlign = "center"; context.textBaseline = "middle"; context.fillStyle = "#ffd98a"; context.fillText(label, x, y); };

  const drawRoom = (time, moving) => {
    room.draw(context, 0, 0);
    context.save(); context.beginPath(); context.rect(218, 32, 76, 92); context.clip();
    cab.draw(context, 218, 32);
    if (ride) drawCyborg(context, 256, Math.round(position.y - 20), characterFor(0), { direction: ride.stage === "close" ? "down" : "up", frame: Math.floor(time * 8), moving: ride.stage === "enter", mood: "idle" });
    const gap = Math.round(door * 36);
    leaf(0).draw(context, 218 - gap, 32); leaf(1).draw(context, 256 + gap, 32); context.restore();
    sign(ride ? "↑" : String(TOP_FLOOR), 256, 16, 12);
    orb(context, 319, 78, 3, ride ? R.moss : R.gold); orb(context, 319, 88, 3, R.red);
    for (const x of [106, 406]) { const k = 0.3 + Math.sin(time * 2 + x) * 0.05; glow(context, x, 8, 60, R.gold[4], k); }
    const items = FURNITURE.map((item) => ({ y: item.y, draw: () => { const image = FURNISH[item.kind]; castShadow(context, item.x, item.y - 2, item.w / 2 + 4, 7, 0.36); image.draw(context, item.x - image.width / 2, item.y - image.height + 3); } }));
    if (!ride) items.push({ y: position.y, draw: () => { castShadow(context, position.x, position.y, 13, 3.6); drawCyborg(context, Math.round(position.x), Math.round(position.y - 20), characterFor(0), { direction, frame: moving ? frame : Math.floor(time * 4), moving, mood: "idle" }); } });
    for (const item of items.sort((a, b) => a.y - b.y)) item.draw();
  };
  /** Dentro do elevador de vidro: a cidade desce, os andares sobem. */
  const drawRide = (time) => {
    const p = clamp(ride.time / RIDE_SECONDS), k = p * p * (3 - 2 * p), W = LOBBY_WIDTH, H = LOBBY_HEIGHT;
    context.save(); context.translate(0, Math.round(-260 * (1 - k)) + 20); cityView(W, 400).draw(context, 0, 0); context.restore();
    rect(context, "#0a0730", 0, 420 - 260 * (1 - k), W, H);
    for (let i = 0; i < 5; i += 1) { const y = ((i * 90 + k * 2600) % 450) - 60; rect(context, "rgba(10,6,40,.72)", 0, y, W, 12); rect(context, R.gold[2], 0, y + 12, W, 2); }
    // Cabine: colunas douradas, piso e painel.
    sculpt("krant-ride", W, H, (s) => { for (const x of [0, 158, 340, 498]) { s.slab(x - 6, -4, 20, H + 8, R.gold, { r: 3, light: 0.66 }); s.rect(x, 0, 3, H, R.gold[5]); } s.slab(-6, -6, W + 12, 40, R.gold, { r: 3, light: 0.7 }); s.slab(-6, 6, W + 12, 18, R.purple, { r: 1, light: 0.4 }); s.slab(-6, 246, W + 12, 84, R.red, { r: 1, light: 0.36 }); s.slab(-6, 238, W + 12, 12, R.gold, { r: 2, light: 0.7 }); s.slab(190, 176, 132, 6, R.gold, { r: 2, light: 0.7 }); s.slab(214, 2, 84, 38, R.iron, { r: 5, light: 0.12 }); }).draw(context, 0, 0);
    sign(String(Math.max(1, Math.round(k * TOP_FLOOR))), 256, 21, 20);
    const shake = Math.sin(time * 40) * (p < 0.96 ? 0.6 : 2);
    castShadow(context, 256, 280, 26, 7); context.save(); context.translate(256, 240 + shake); context.scale(2, 2); drawCyborg(context, 0, 0, characterFor(0), { direction: p > 0.9 ? "down" : "up", frame: Math.floor(time * 4), moving: false, mood: "idle" }); context.restore();
    for (let i = 0; i < 4; i += 1) { const y = ((i * 120 + k * 5200) % 480) - 80; context.fillStyle = "rgba(255,240,190,.13)"; context.fillRect(0, y, W, 34); }
    rect(context, `rgba(5,3,15,${clamp(1 - ride.time / 0.4) + clamp((ride.time - RIDE_SECONDS + 0.4) / 0.4)})`, 0, 0, W, H);
  };

  const tick = (now) => {
    const delta = last ? Math.min((now - last) / 1000, 0.05) : 0, time = now / 1000;
    last = now;
    let moving = false;
    if (ride) {
      ride.time += delta;
      const go = (stage) => { ride.stage = stage; ride.time = 0; };
      if (ride.stage === "open") { door = clamp(ride.time / 0.6); position.x += (256 - position.x) * Math.min(1, delta * 8); if (ride.time > 0.7) go("enter"); }
      else if (ride.stage === "enter") { position.y = Math.max(118, position.y - 60 * delta); if (ride.time > 0.6) { go("close"); } }
      else if (ride.stage === "close") { door = 1 - clamp(ride.time / 0.6); if (ride.time > 0.9) { go("ride"); playElevatorRide(); playElevatorJolt(); } }
      else if (ride.time >= RIDE_SECONDS) { playElevatorDing(); leave(onTop); return; }
    } else {
      const held = new Set([...keys, ...fingers.values()]);
      let dx = Number(held.has("right")) - Number(held.has("left")), dy = Number(held.has("down")) - Number(held.has("up"));
      if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
      if (dx || dy) {
        direction = dx < 0 ? "left" : dx > 0 ? "right" : dy < 0 ? "up" : "down";
        const { x, y } = position, step = WALK_SPEED * delta;
        if (isLobbyWalkable(x + dx * step, y)) position.x += dx * step;
        if (isLobbyWalkable(position.x, y + dy * step)) position.y += dy * step;
        const gone = Math.hypot(position.x - x, position.y - y);
        walked += gone; frame += (gone / STEP_LENGTH) * 4; moving = gone > 0;
        if (dy > 0 && position.y >= LOBBY_HEIGHT - 12 && Math.abs(position.x - 256) < 36) { leave(onExit); return; }
      }
    }
    if (ride?.stage === "ride") drawRide(time); else drawRoom(time, moving);
    updateSpot();
    animation = requestAnimationFrame(tick);
  };

  window.addEventListener("keydown", (event) => {
    if (event.target.closest?.("input,textarea,select,[data-settings-menu]")) return;
    if (event.code === "Escape") { event.preventDefault(); leave(onExit); return; }
    if (["Enter", "Space", "KeyE"].includes(event.code) && (spot || ride)) { event.preventDefault(); if (!event.repeat) act(); return; }
    if (MOVES[event.code]) { event.preventDefault(); keys.add(MOVES[event.code]); }
  }, { signal });
  window.addEventListener("keyup", (event) => keys.delete(MOVES[event.code]), { signal });
  window.addEventListener("blur", () => { keys.clear(); fingers.clear(); }, { signal });
  action.addEventListener("click", act, { signal });
  canvas.addEventListener("click", () => { if (ride) act(); }, { signal });
  root.querySelector("#lobby-back").addEventListener("click", () => leave(onExit), { signal });
  root.querySelectorAll("[data-world-direction]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => { event.preventDefault(); fingers.set(event.pointerId, button.dataset.worldDirection); button.setPointerCapture?.(event.pointerId); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, (event) => fingers.delete(event.pointerId), { signal });
  });
  animation = requestAnimationFrame(tick);
  return () => { over = true; cancelAnimationFrame(animation); controller.abort(); };
}
