// Base das duas lutas a pé da batalha final (a cobertura e a praia): vidas, quedas, faixas, pontos e a barra do chefe.
// Só lógica e o painel do jogo; cada luta entra com o próprio roteiro em `update()`.
import { step } from "../shared/sim.js";
import { BOARD_HEIGHT, BOARD_WIDTH, TICK_RATE, TICK_SECONDS, TILE_SIZE } from "../shared/constants.js";
import { t } from "./i18n/index.js";
import { drawHeart } from "./forest-stage.js";

const T = TILE_SIZE;
export const READY_SECONDS = 2.4;
export const RESPAWN_SECONDS = 1.6;
export const SHIELD_SECONDS = 3;
export const centerOf = (tile) => (tile + 0.5) * T;
export const tileOf = (pixel) => Math.floor(pixel / T);
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Junta as linhas do desenho da arena na grade da simulação. */
export function gridFrom(layout) {
  if (layout.length !== BOARD_HEIGHT || layout.some((row) => row.length !== BOARD_WIDTH)) throw new Error("Layout does not match the board size");
  return layout.join("").replaceAll("~", "x");
}

/**
 * `update(input)` roda a cada tique com a luta valendo e devolve "win", "defeat" ou null; `calm()` recolhe os golpes quando o
 * jogador cai; `immortal()` diz se a queda não custa vida (o fim da luta contra o Titã é só resistir).
 */
export function createArenaFight(state, {
  layout, spawn, lives = 1, readyKey, readySub, nameKey, update, calm = () => {}, animate = () => {}, immortal = () => false, onExplosion = () => {}, onDeath = () => {},
}) {
  state.grid = gridFrom(layout);
  state.manualFinish = true;
  const player = state.players[0];
  Object.assign(player, { x: centerOf(spawn.x), y: centerOf(spawn.y), facing: "up", moveTarget: null });
  const maxLives = lives;
  const popups = [];
  let livesLeft = lives, score = 0, phase = "ready", phaseTime = 0, banner = { key: readyKey, sub: readySub, time: 0, last: READY_SECONDS, danger: false };

  const fight = {
    player,
    showBanner(key, { sub = null, last = 1.6, danger = false } = {}) { banner = { key, sub, time: 0, last, danger }; },
    popup(x, y, key, params = null, color = "#fff6a8") { popups.push({ x, y, key, params, color, age: 0 }); if (popups.length > 12) popups.shift(); },
    addScore(points) { score += points; },
    heroTile: () => ({ x: tileOf(player.x), y: tileOf(player.y) }),
    heroSafe: () => !player.alive || player.invincibleUntilTick > state.tick,
    shield(seconds) { player.invincibleUntilTick = Math.max(player.invincibleUntilTick, state.tick + Math.round(seconds * TICK_RATE)); },
    /** Acerta o jogador se ele estiver numa das casas ("x,y"). */
    strike(tiles) { const { x, y } = fight.heroTile(); if (!fight.heroSafe() && tiles.has(`${x},${y}`)) player.alive = false; },
    get lives() { return livesLeft; },
    get score() { return score; },
    get phase() { return phase; },
  };

  const respawn = () => {
    Object.assign(player, { alive: true, x: centerOf(spawn.x), y: centerOf(spawn.y), moveTarget: null, queuedDirection: null });
    fight.shield(SHIELD_SECONDS);
  };

  fight.tick = (input) => {
    phaseTime += TICK_SECONDS;
    banner.time += TICK_SECONDS;
    for (const entry of popups) entry.age += TICK_SECONDS;
    while (popups.length && popups[0].age > 1.3) popups.shift();
    animate();
    if (phase === "ready") {
      if (phaseTime >= READY_SECONDS) { phase = "playing"; phaseTime = 0; fight.showBanner("campaign.bannerGo", { last: 0.9 }); }
      return null;
    }
    if (phase === "dead") {
      if (phaseTime < RESPAWN_SECONDS) return null;
      if (livesLeft <= 0) return "defeat";
      respawn();
      phase = "playing";
      phaseTime = 0;
      return null;
    }
    const flames = state.blasts.length;
    step(state, { [player.id]: input });
    if (state.blasts.length > flames) onExplosion();
    const outcome = update(input);
    if (outcome) return outcome;
    if (player.alive) return null;
    if (immortal()) {
      // Derrubado, mas de pé de novo: daqui em diante só o relógio decide.
      player.alive = true;
      fight.shield(2);
      fight.popup(player.x, player.y - 36, "campaign.finaleHoldOn", null, "#ff9cc0");
      onDeath();
      return null;
    }
    livesLeft -= 1;
    phase = "dead";
    phaseTime = 0;
    state.bombs = [];
    calm();
    onDeath();
    fight.showBanner(livesLeft > 0 ? "campaign.bannerOuch" : "campaign.bannerGameOver", { last: livesLeft > 0 ? 1.1 : 2.6, danger: true });
    return null;
  };

  // ---------------------------------------------------------------- painel

  const drawBanner = (context, width, height) => {
    const { key, sub, time, last, danger } = banner;
    if (time > last) return;
    const enter = Math.min(1, time / 0.18), leave = Math.min(1, Math.max(0, (last - time) / 0.25)), mid = height / 2 + 24, band = Math.round((sub ? 66 : 46) * enter), tint = danger ? "#ff5a6e" : "#ffc636";
    context.globalAlpha = Math.min(enter, leave);
    context.fillStyle = "rgba(12,5,28,.84)";
    context.fillRect(0, mid - band / 2, width, band);
    context.fillStyle = tint;
    context.fillRect(0, mid - band / 2, width, 2);
    context.fillRect(0, mid + band / 2 - 2, width, 2);
    context.textAlign = "center";
    if (sub) { context.font = "700 9px Silkscreen, monospace"; context.fillStyle = "#e8c8ff"; context.fillText(t(sub), width / 2, mid + 18); }
    const message = t(key), size = message.length > 24 ? 16 : 20, y = mid - (sub ? 6 : 0);
    context.font = `700 ${size}px Silkscreen, monospace`;
    context.fillStyle = "#14081a";
    context.fillText(message, width / 2 + 2, y + 2);
    context.fillStyle = Math.floor(time * 6) % 2 ? "#ffffff" : danger ? "#ff8ea0" : "#ffe676";
    context.fillText(message, width / 2, y);
    context.globalAlpha = 1;
  };

  /** Corações, pontos, barra do chefe (com as marcas de cada fúria), avisos e a faixa. */
  fight.drawOverlay = (context, width, height, { hp, maxHp, marks = [], ramp = ["#7e1c38", "#e34c48", "#ffc89c"], frozen = false, veil = 0.86 }) => {
    context.save();
    context.textBaseline = "middle";
    context.fillStyle = `rgba(12,5,28,${veil})`;
    context.fillRect(6, 5, width - 12, 27);
    context.fillStyle = "#ffc636";
    context.fillRect(6, 31, width - 12, 1);
    for (let i = 0; i < maxLives; i += 1) drawHeart(context, 14 + i * 16, 12, i < livesLeft);
    context.font = "700 10px Silkscreen, monospace";
    context.textAlign = "left";
    context.fillStyle = "#e8f1ff";
    context.fillText(String(score).padStart(6, "0"), 70, 19);
    const x = 132, w = width - x - 16, fill = Math.round(w * clamp(hp / maxHp, 0, 1));
    context.font = "700 8px Silkscreen, monospace";
    context.fillStyle = "#ffe676";
    context.fillText(t(nameKey), x, 12);
    context.fillStyle = "#14081a"; context.fillRect(x - 2, 17, w + 4, 11);
    context.fillStyle = ramp[0]; context.fillRect(x, 19, w, 7);
    context.fillStyle = ramp[1]; context.fillRect(x, 19, fill, 7);
    context.fillStyle = ramp[2]; context.fillRect(x, 19, fill, 2);
    if (frozen) for (let i = Math.floor(banner.time * 22) % 14 - 14; i < w; i += 14) { context.fillStyle = "rgba(255,255,255,.45)"; const a = Math.max(0, i); context.fillRect(x + a, 19, Math.max(0, Math.min(5, w - a)), 7); }
    context.fillStyle = "#14081a";
    for (const mark of marks) context.fillRect(x + Math.round(w * mark), 19, 2, 7);
    context.textAlign = "center";
    context.font = "700 10px Silkscreen, monospace";
    for (const entry of popups) {
      const message = t(entry.key, entry.params || {}), y = entry.y - entry.age * 26, half = context.measureText(message).width / 2, at = clamp(entry.x, half + 8, width - half - 8);
      context.globalAlpha = clamp(1.3 - entry.age, 0, 1);
      context.fillStyle = "#14081a";
      for (const [dx, dy] of [[1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) context.fillText(message, at + dx, y + dy);
      context.fillStyle = entry.color;
      context.fillText(message, at, y);
    }
    context.globalAlpha = 1;
    drawBanner(context, width, height);
    context.restore();
  };
  return fight;
}
