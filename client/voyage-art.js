// Cenários das cenas de viagem e de pescaria (480×270): céu, nuvens, mar em perspectiva, a Ilha Elétrica e
// Ampéria no horizonte e o navio com a tripulação. Mesmo pincel do resto do jogo (sculpt.js).
import { coil } from "./build-art.js";
import { glow } from "./fx.js";
import { drawCaptain } from "./forest-creatures.js";
import { characterFor, drawCyborg } from "./identity.js";
import { palm, pine, rect, tone, tree } from "./land-art.js";
import { INK, R, clamp, fbm, hash, noise, sculpt } from "./sculpt.js";
import { SHIP_WATERLINE, SHIP_WIDTH, deckAt, shipPiece, shipRail } from "./ship-art.js";

export const SCENE_WIDTH = 480;
export const SCENE_HEIGHT = 270;
const W = SCENE_WIDTH, H = SCENE_HEIGHT;

const SKIES = {
  dusk: ["#1c1258", "#33207c", "#5c2f9a", "#9a45a6", "#d9659a", "#ff9a86", "#ffd08a", "#ffeeb4"],
  night: ["#080628", "#0e0b3c", "#171454", "#24206e", "#363390", "#5250b4"],
};
const SEAS = {
  dusk: ["#123072", "#1b4d9a", "#2674bc", "#3f9ed0", "#7ccbe0", "#ffe6c0"],
  night: ["#071238", "#0c2258", "#123a7c", "#1e589e", "#4488c4", "#bfe4ff"],
};

/** Céu pintado em faixas onduladas, com estrelas e astro (sol poente ou lua). */
export function paintSky(c, time, kind, horizon, { sunX = 240 } = {}) {
  sculpt(`scene-sky:${kind}:${horizon}:${sunX}`, W, horizon, (s) => {
    const ramp = SKIES[kind];
    for (let y = 0; y < horizon; y += 1) for (let x = 0; x < W; x += 1) {
      const near = kind === "dusk" ? Math.max(0, 1 - Math.hypot((x - sunX) / 210, (y - horizon) / 110)) * 0.2 : 0;
      s.px(x, y, tone(ramp, (y / horizon) * 0.86 + near + (fbm(x / 60, y / 9, 3) - 0.5) * 0.2 + ((x + y) % 2 ? 0.012 : -0.012)));
    }
    if (kind === "dusk") { s.ball(sunX, horizon - 6, 30, 30, ["#ffb060", "#ffc86e", "#ffdc82", "#fff0a8", "#fffbd8", "#ffffff"], { out: null, bias: 0.2 }); for (const [dy, h] of [[-18, 1], [-11, 2], [-3, 3]]) s.rect(sunX - 32, horizon + dy, 64, h, "#f0889a"); }
    else { s.ball(sunX, 34, 17, 17, R.cream, { out: null, bias: 0.22 }); for (const [x, y, r] of [[-6, -4, 4], [5, 5, 5], [7, -8, 2.4]]) s.ball(sunX + x, 34 + y, r, r, R.cream, { out: null, shine: false, bias: -0.14 }); }
  }).draw(c, 0, 0);
  for (let i = 0; i < 60; i += 1) { const y = hash(i, 2) * horizon * (kind === "night" ? 0.86 : 0.45), on = Math.sin(time * 3 + i * 2) > 0.4; rect(c, on ? "#ffffff" : "#9a90e0", hash(i, 1) * W, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1); }
}

const cloud = (kind, variant) => sculpt(`scene-cloud:${kind}:${variant}`, 130, 44, (s) => {
  const ramp = kind === "dusk" ? ["#6a3a98", "#9a50a8", "#cc6ca6", "#f090a0", "#ffc0a4", "#ffecd0"] : ["#1a1858", "#26246e", "#343488", "#4a4ca4", "#6c72c4", "#9ea8e8"];
  for (let i = 0; i < 7; i += 1) { const x = 24 + i * 13.5, r = 8 + Math.sin((i / 6) * Math.PI) * 10 * (0.7 + hash(i, variant) * 0.5); s.ball(x, 34 - r * 0.5, r * 1.15, r, ramp, { out: null, shine: false, bias: 0.1 }); }
  for (let x = 0; x < 130; x += 1) for (let y = 33 + Math.round(noise(x / 6, 1, variant) * 3); y < 44; y += 1) s.erase(x, y);
});
export function paintClouds(c, time, kind, travel) {
  for (let i = 0; i < 7; i += 1) { const span = W + 260, x = (((i * 131 - time * (7 + i * 3) * travel) % span) + span) % span - 130; cloud(kind, i % 4).draw(c, x, 12 + ((i * 37) % 70), { flip: i % 2 === 1 }); }
}

/** Mar em perspectiva: cada faixa de ondas anda na sua velocidade, mais rápida quanto mais perto. */
export function paintSea(c, time, kind, horizon, travel, { sunX = 240 } = {}) {
  const ramp = SEAS[kind];
  sculpt(`scene-sea:${kind}:${horizon}`, W, H - horizon, (s) => { for (let y = 0; y < H - horizon; y += 1) for (let x = 0; x < W; x += 1) { const p = y / (H - horizon); s.px(x, y, tone(ramp, 0.56 - p * 0.36 + (noise(x / (14 + p * 40), y / (2 + p * 6), 5) - 0.5) * 0.16)); } }).draw(c, 0, horizon);
  for (let row = 0; row < 20; row += 1) {
    const p = row / 19, y = horizon + 2 + Math.round(row * 3.2 + row * row * 0.24), long = 5 + p * 26, thick = 1 + Math.round(p * 1.6), speed = (8 + row * 7) * travel, count = 11 - Math.round(p * 4);
    if (y > H) break;
    for (let i = 0; i < count; i += 1) {
      const span = W + 100, x = ((((i + hash(i, row) * 0.8) * (span / count) - time * speed) % span) + span) % span - 50, lift = Math.sin(time * 2 + i * 2 + row) * (0.5 + p * 1.4), len = long * (0.6 + hash(row, i) * 0.9);
      rect(c, ramp[1], x - len * 0.1, y + lift + thick, len * 1.2, thick); rect(c, ramp[3], x, y + lift, len, thick); rect(c, ramp[4], x + len * 0.2, y + lift - 1, len * 0.45, 1);
    }
  }
  // Rastro de luz do astro na água.
  for (let i = 0; i < 22; i += 1) { const y = horizon + 1 + i * 5 + i * i * 0.05, w = (kind === "dusk" ? 34 : 18) + i * 1.8, x = sunX + Math.sin(time * 2.4 + i * 1.7) * (3 + i * 0.7); c.globalAlpha = 0.75 - i * 0.03; rect(c, kind === "dusk" ? "#ffd89a" : "#fff0c0", x - w / 2, y, w * (0.5 + 0.4 * hash(i, 3)), 1 + (i > 8)); }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ terras no horizonte

const surf = (c, x, half, y, time) => { for (let i = -half; i < half; i += 3) { const k = Math.sin(time * 3 + i * 0.3); rect(c, "#f4fdff", x + i, y + k, 3, 2); if (k > 0.4) rect(c, "#bfeaff", x + i, y + 3 + k, 3, 1); } };

const islandPiece = () => sculpt("scene-island", 300, 120, (s) => {
  // Morros verdes, praia, porto e o farol.
  const hill = (cx, rx, ry, ramp, seed) => s.shape(cx - rx, 112 - ry, cx + rx, 114, (x, y) => y > 112 - ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2)) - noise(x / 7, 1, seed) * 5, (x, y) => 0.86 - (x - cx + rx) / (rx * 3.2) - ((y - 112 + ry) / ry) * 0.24 + (fbm(x / 9, y / 6, seed) - 0.5) * 0.4, ramp);
  hill(96, 76, 72, R.pine, 1); hill(178, 82, 56, R.leaf, 4); hill(66, 58, 40, R.leaf, 7); hill(150, 134, 20, R.grass, 9);
  s.shape(6, 102, 294, 116, (x, y) => ((x - 150) / 144) ** 2 + ((y - 110) / 7) ** 2 < 1, (x) => 0.86 - x / 700, R.sand);
  for (const [x, y, v] of [[14, 14, 0], [66, -4, 1], [110, 14, 2]]) s.put(shrink(v % 2 ? pine(v) : tree(v), 2), x + 20, y + 32);
  for (const [x, y, v] of [[34, 56, 1], [84, 52, 2], [140, 54, 0], [176, 58, 3]]) s.put(shrink(tree(v), 2), x, y); s.put(shrink(palm(), 2), 210, 48); s.put(shrink(palm(), 2), 8, 50);
  s.drum(262, 40, 9, 66, R.white, { ry: 3 }); for (const y of [54, 76]) s.shape(253, y, 271, y + 9, () => true, (x) => 0.86 - (x - 253) / 26, R.red, { out: null }); s.slab(249, 38, 27, 5, R.iron, { r: 1 }); s.slab(255, 26, 15, 13, R.gold, { r: 2, light: 0.86 }); s.poly([[251, 27], [262, 15], [274, 27]], R.red, (x) => 0.9 - (x - 251) / 40); s.rock(250, 108, 14, 7, R.stone, { seed: 3 }); s.rock(276, 109, 12, 6, R.stone, { seed: 5 });
});
/** Versão reduzida de uma peça, para o que está longe. */
function shrink(source, k) { return sculpt(`shrink:${k}:${source.width}:${source.height}:${source.data[Math.floor(source.data.length / 8) * 4]}:${hashOf(source)}`, source.width / k, source.height / k, (s) => { for (let y = 0; y < s.height; y += 1) for (let x = 0; x < s.width; x += 1) { const i = (y * k * source.width + x * k) * 4; if (source.data[i + 3] > 127) s.px(x, y, `rgb(${source.data[i]},${source.data[i + 1]},${source.data[i + 2]})`); } }); }
const hashOf = (source) => { let sum = 0; for (let i = 0; i < source.data.length; i += 97) sum = (sum * 31 + source.data[i]) % 1000003; return sum; };

const cityPiece = () => sculpt("scene-city", 340, 170, (s) => {
  // Fundo de prédios lilases e, na frente, as torres coloridas com a Torre Ampéria no meio.
  for (let i = 0; i < 18; i += 1) { const x = 14 + i * 17.5, h = 34 + hash(i, 4) * 52; s.slab(x, 160 - h, 19, h + 4, ["#3a2470", "#4c3088", "#6440a2", "#8054b8", "#a070cc", "#c898e4"], { r: 1, light: 0.4, out: null }); for (let y = 164 - h; y < 154; y += 6) for (let k = 0; k < 3; k += 1) if (hash(i * 7 + k, y) > 0.55) s.rect(x + 4 + k * 4, y, 2, 3, "#ffcf8a"); }
  const tower = (x, w, h, ramp, seed) => {
    const top = 162 - h; s.slab(x, top, w, h + 2, ramp, { r: 2, light: 0.62 }); s.shape(x + w - 6, top + 2, x + w - 1, 163, () => true, () => 0.26, ramp, { out: null }); s.slab(x - 2, top - 3, w + 4, 6, ramp, { r: 2, light: 0.84 });
    for (let y = top + 9; y < 154; y += 9) for (let wx = x + 5; wx < x + w - 9; wx += 7) { const on = hash(wx, y, seed) > 0.4; s.rect(wx - 1, y - 1, 6, 7, INK).rect(wx, y, 4, 5, on ? R.gold[4] : R.blue[2]).rect(wx, y, 4, 2, on ? R.gold[5] : R.blue[3]); }
  };
  tower(20, 34, 62, R.copper, 1); tower(52, 30, 88, R.teal, 2); tower(84, 36, 54, R.pink, 3); tower(200, 32, 98, R.blue, 4); tower(230, 40, 66, R.gold, 5); tower(272, 30, 86, R.purple, 6); tower(300, 26, 48, R.copper, 7);
  tower(118, 26, 78, R.red, 8); tower(144, 54, 112, R.blue, 9); s.slab(140, 46, 62, 7, R.gold, { r: 2, light: 0.7 }); coil(s, null, 171, 6, 42, { orb: R.cyan, r: 7, rings: [13], width: 7, base: false });
  s.slab(8, 158, 324, 10, R.stone, { r: 2, light: 0.6 }); for (let x = 18; x < 326; x += 22) s.foliage(x, 157, 9, 6, R.leaf, { seed: x, clump: 4 });
});

/** Ilha Elétrica no horizonte, com o centro em x. */
export function paintIsland(c, x, horizon, time) {
  islandPiece().draw(c, x - 150, horizon - 107);
  const beam = Math.sin(time * 1.8), lx = x + 112, ly = horizon - 75;
  c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 90; i += 3) { c.globalAlpha = 0.26 * (1 - i / 90); rect(c, R.gold[3], beam > 0 ? lx + i : lx - i, ly - 2 - i * 0.12, 3, 5 + i * 0.24); } c.restore();
  glow(c, lx, ly, 22, R.gold[4], 0.7); surf(c, x, 140, horizon + 5, time);
}
/** Ampéria no horizonte, com o centro em x. */
export function paintCity(c, x, horizon, time) {
  cityPiece().draw(c, x - 170, horizon - 163);
  glow(c, x + 1, horizon - 150, 46, R.cyan[3], 0.4 + Math.sin(time * 5) * 0.1); glow(c, x, horizon - 40, 150, R.gold[3], 0.12); surf(c, x, 166, horizon + 4, time);
}

// ------------------------------------------------------------------ o navio

/** Navio navegando: casco cortado na linha d'água e a tripulação no convés, atrás do corrimão. */
export function paintShip(c, x, y, time, facing) {
  const left = Math.round(x - SHIP_WIDTH / 2), top = y - SHIP_WATERLINE + Math.round(Math.sin(time * 2.2) * 2), flip = facing < 0;
  const spot = (at) => ({ x: left + (flip ? SHIP_WIDTH - at : at), y: Math.round(top + deckAt(at)) });
  c.save(); c.beginPath(); c.rect(0, 0, W, y + 5); c.clip();
  shipPiece().draw(c, left, top, { flip });
  const captain = spot(206), hero = spot(262);
  drawCaptain(c, captain.x, captain.y, time);
  drawCyborg(c, hero.x, hero.y - 20, characterFor(0), { direction: flip ? "left" : "right", frame: Math.floor(time * 4), moving: false, mood: "idle" });
  shipRail().draw(c, left, top, { flip });
  c.restore();
}
export function paintWake(c, x, y, time, facing) {
  const half = 136;
  for (let i = -half; i < half; i += 3) { const k = Math.sin(time * 6 + i * 0.22); rect(c, "#f4fdff", x + i, y + 3 + k * 1.5, 3, 3); rect(c, "#9adcf4", x + i, y + 6 + k * 1.5, 3, 2); if (hash(i + 200, Math.floor(time * 7)) > 0.86) rect(c, "#ffffff", x + i, y - 2 + k, 2, 2); }
  for (let i = 0; i < 16; i += 1) { const p = (time * 1.7 + i / 16) % 1, bx = x + facing * (half - 6 - p * 26 + hash(i, 1) * 22), by = y + 4 - Math.sin(p * Math.PI) * (8 + hash(i, 2) * 20); rect(c, i % 3 ? "#e8faff" : "#ffffff", bx, by, 3 - Math.round(p), 3 - Math.round(p)); }
  for (let i = 0; i < 34; i += 1) { const back = x - facing * (half - 10 + i * 8 + ((time * 46) % 8)); c.globalAlpha = clamp(1 - i / 30); rect(c, i % 3 ? "#cdeffc" : "#ffffff", back, y + 7 + Math.sin(time * 5 + i) * 2 + (i % 2) * (2 + i * 0.4), 9, 2); }
  c.globalAlpha = 1;
}

/** Fundo vivo da tela do porto: entardecer, nuvens, mar e o cais de pedra ao longe. Para sozinho quando a tela sai. */
export function mountPortView(canvas) {
  const c = canvas?.getContext("2d"), still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!c) return;
  c.imageSmoothingEnabled = false;
  let last = -1;
  const draw = (now) => {
    if (!canvas.isConnected) return;
    const frame = Math.floor(now / 66);
    if (frame !== last) { last = frame; const time = now / 1000; paintSky(c, time, "dusk", 120, { sunX: 392 }); paintClouds(c, time, "dusk", 0.25); paintIsland(c, 96, 120, time); paintSea(c, time, "dusk", 120, 0.12, { sunX: 392 }); surf(c, 96, 140, 125, time); }
    if (!still) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
