// Arte de Ampéria, a cidade da energia: prédios, ruas, praça, parque, cais, enfeites e carros, tudo esculpido com o
// mesmo pincel do Íon (sculpt.js), 1 pixel da arte = 1 unidade do mapa (32 por tile).
// - build-art.js tem as peças de construção (telha, tijolo, janela, porta, toldo, letreiro);
// - land-art.js tem as texturas do chão, as plantas e a noite neon.
// As medidas dos lugares vêm de city-map.js: aqui só muda a aparência, nunca a colisão.
import {
  CITY_BUILDINGS, CITY_FLOWER_BEDS, CITY_FOUNTAINS, CITY_HEDGES, CITY_HEIGHT, CITY_HQ_COURT, CITY_LAND, CITY_MAILBOXES, CITY_MARKET_SQUARE, CITY_MONUMENT, CITY_PARK, CITY_PIER,
  CITY_PLANTERS, CITY_PLAZA, CITY_POND, CITY_POOL_RADIUS, CITY_PROPS, CITY_ROADS, CITY_STALLS, CITY_WIDTH, GROUND_SCALE, TILE, buildingDoor,
} from "./city-map.js";
import { BRICK, DARKBRICK, PLASTER, TILE_TEAL, ac, awning, boltMark, chimney, coil, dish, door, eachDot, flatRoof, halo, ivy, lantern, mast, medal, metalRoof, pod, porthole, sign, solar, tileRoof, wall, waterTank, win } from "./build-art.js";
import {
  BUSH, PAVING, TREE, asphaltTexture, bush, copyCanvas, flower, glow, lightPool, makeCanvas, nightGrade, paintMeadow, paintPond, pavingTexture, pine,
  rect, seaTexture, seaWall, spread, spriteHrefs, tone, tree,
} from "./land-art.js";
import { cobbleFloor, plankFloor } from "./props.js";
import { INK, R, Sculpt, hash, noise, rgb, sculpt } from "./sculpt.js";

const T = TILE / GROUND_SCALE; // pixels de arte por tile (32)
const GW = CITY_WIDTH / GROUND_SCALE;
const GH = CITY_HEIGHT / GROUND_SCALE;
const tiles = ({ x, y, w, h }) => ({ X: x * T, Y: y * T, W: w * T, H: h * T });

// Paleta: cada rampa vai do escuro para o claro.
const P = {
  grass: ["#1d5238", "#276a44", "#32804d", "#3f9858", "#5db46a", "#94d988"],
  forest: ["#0e2a26", "#133a30", "#1a4c39", "#236044", "#307852", "#4a9663"],
  leaf: ["#1d5238", "#27703f", "#358c48", "#4aa954", "#73c966", "#b2ec92"],
  trunk: ["#2e2235", "#4a3540", "#6a4d52"],
  white: ["#8f9bb3", "#b3bed2", "#d2dbe9", "#e8eef6", "#f8fbff"],
  metal: ["#2f3750", "#47516e", "#66728f", "#8f9bb6", "#bcc6da", "#e4eaf4"],
  graphite: ["#12162a", "#1a2036", "#232a44", "#2e3654", "#3b4566"],
  glass: ["#0d2547", "#123764", "#1a5288", "#2d78b4", "#5eb1e2", "#bff0ff"],
  lit: ["#4a2b2e", "#8a5236", "#cf8a42", "#f0b964", "#ffe0a0", "#fff7de"],
  cyan: ["#09506e", "#0f86b0", "#25c4ea", "#7cf0ff", "#e2ffff"],
  magenta: ["#5a1a5e", "#962c88", "#d548b2", "#ff86d6", "#ffd2f0"],
  yellow: ["#7a4e10", "#c08a1c", "#f0c238", "#ffe073", "#fff5c4"],
  lime: ["#1d6a3a", "#2fa356", "#5fe07c", "#a8ff9e", "#e2ffd8"],
  orange: ["#7a3418", "#b5521f", "#e57a30", "#ffad5e", "#ffd8b0"],
  red: ["#6a1828", "#a82a3c", "#e04a50", "#ff8a7e", "#ffd0c8"],
  water: ["#0d3a78", "#13519a", "#1c6abc", "#2f88d6", "#62b4ee", "#c2ecff"],
  wood: ["#4a2c26", "#6e4232", "#93603f", "#b88152", "#d8a876"],
};

/** A mesma paleta, para outros lugares da cidade (o laboratório por dentro). */
export const CITY_PALETTE = P;

// ------------------------------------------------------------------ casas

function groundShade(s, x, y, w) { for (let j = 0; j < 7; j += 1) for (let i = Math.floor(j * 1.4); i < w + 6 - j; i += 1) s.px(x + i, y + j, `rgba(20,8,48,${0.42 - j * 0.04})`); }

function paintHouse({ s, n, W, H, style = 0 }) {
  const base = H - 7;
  groundShade(s, 10, base, W - 18);
  [paintTileHouse, paintSolarHouse, paintGardenHouse, paintDomeHouse, paintDuplexHouse][style % 5](s, n, W, H, base, Math.round(W / 2));
}

// Casa de telha azul: chaminé, janelão com floreira e escotilha.
function paintTileHouse(s, n, W, H, base, cx) {
  const top = 84;
  wall(s, 15, top, W - 30, base - top, PLASTER.cream, { seed: 3 });
  tileRoof(s, 7, 22, W - 14, top - 18, TILE_TEAL, { seed: 2 });
  chimney(s, n, W - 58, 4, 20, 40);
  // Água-furtada no meio do telhado.
  s.slab(44, 40, 42, 34, PLASTER.cream, { r: 1, light: 0.62 }); win(s, n, 53, 50, 24, 19, { lit: true, sill: false }); s.poly([[38, 44], [65, 22], [92, 44], [86, 48], [65, 31], [44, 48]], TILE_TEAL, (x) => (x < 65 ? 0.86 : 0.5));
  win(s, n, 28, top + 20, 48, 32, { lit: true, box: true, panes: 3, seed: 4 });
  porthole(s, n, W - 38, top + 36, 11);
  door(s, n, cx + 6, base - 7, 26, 44, { ramp: R.red }); lantern(s, n, cx + 26, base - 42);
  ivy(s, W - 30, top + 8, 13, 44, 5); pod(s, 25, base, { kind: 1 }); pod(s, W - 26, base, { kind: 2, seed: 4 });
}
// Casa solar: tijolo à vista, telhado de ardósia com placas e varandinha laranja.
function paintSolarHouse(s, n, W, H, base, cx) {
  const top = 86;
  wall(s, 15, top, W - 30, base - top, BRICK, { kind: "brick", seed: 6 });
  tileRoof(s, 6, 20, W - 12, top - 15, R.slate, { seed: 7, ridge: R.iron });
  chimney(s, n, 26, 2, 18, 40, DARKBRICK);
  solar(s, 50, 30, 52, 40); solar(s, 107, 30, W - 141, 40);
  win(s, n, 26, top + 20, 32, 28, { shutter: null, box: true, seed: 7 }); win(s, n, W - 60, top + 20, 32, 28, { lit: true, box: true, seed: 2, curtain: R.teal });
  s.slab(cx - 24, top + 12, 6, base - top - 18, R.wood, { r: 1 }); s.slab(cx + 18, top + 12, 6, base - top - 18, R.wood, { r: 1, light: 0.44 });
  door(s, n, cx, base - 7, 26, 42, { ramp: R.teal, light: R.gold }); awning(s, cx - 28, top + 10, 56, 14, R.copper, R.cream, { stripe: 9 });
  // Carregador do carro.
  s.slab(W - 27, base - 36, 14, 26, R.white, { r: 3, light: 0.7 }); s.slab(W - 24, base - 32, 8, 8, R.moss, { r: 1, light: 0.7 }); boltMark(s, W - 20, base - 18, 0.8); s.path([[W - 18, base - 10], [W - 12, base - 4], [W - 22, base - 3]], INK); glow(n, R.moss[4], 5, (g) => rect(g, R.moss[5], W - 23, base - 31, 6, 6));
  pod(s, 27, base, { kind: 2, seed: 8 });
}
// Casa-jardim: tábuas, telhado de grama florido e muita trepadeira.
function paintGardenHouse(s, n, W, H, base, cx) {
  const top = 84;
  wall(s, 15, top, W - 30, base - top, PLASTER.mint, { seed: 9 }); wall(s, 16, top + 1, 62, base - top - 9, R.wood, { kind: "plank", seed: 4, plinth: null });
  tileRoof(s, 7, 24, W - 14, top - 19, R.wood, { seed: 3 });
  chimney(s, n, W - 52, 0, 19, 38, R.stone);
  for (let i = 0; i < 17; i += 1) { const x = 24 + (i % 9) * ((W - 48) / 8), y = 30 + Math.floor(i / 9) * 21 + hash(i, 3) * 9; s.foliage(x, y, 15, 12, i % 3 ? R.grass : R.moss, { seed: i, clump: 5, out: i < 9 ? INK : null }); }
  for (let i = 0; i < 30; i += 1) s.put(flower(i % 5), Math.round(16 + hash(i, 6) * (W - 42)), Math.round(22 + hash(6, i) * 42));
  for (let x = 14; x < W - 18; x += 13) s.limb(x, top - 1, 2.6, x + (hash(x, 1) - 0.5) * 6, top + 7 + hash(x, 2) * 10, 1.4, R.moss);
  win(s, n, 28, top + 20, 38, 30, { lit: true, box: true, curtain: R.pink, seed: 5 }); win(s, n, W - 58, top + 20, 32, 27, { shutter: R.teal, box: false });
  door(s, n, cx + 10, base - 7, 25, 43, { ramp: R.purple, light: R.pink }); lantern(s, n, cx + 28, base - 44, R.pink);
  ivy(s, 13, top + 16, 13, 50, 12); pod(s, W - 25, base, { kind: 3, seed: 3, pot: R.blue });
}
// Casa-observatório: cúpula de cobre com fresta de telescópio.
function paintDomeHouse(s, n, W, H, base, cx) {
  const top = 96, rx = cx - 14, ry = 82;
  wall(s, 21, top, W - 42, base - top, PLASTER.rose, { seed: 12 });
  const dome = (x, y) => ((x - cx) / rx) ** 2 + ((y - top - 3) / ry) ** 2 <= 1 && y < top + 3;
  s.shape(cx - rx, top - ry, cx + rx, top + 4, dome, (x, y) => {
    const u = (x - cx) / rx, v = (y - top - 3) / ry, rib = Math.abs(((Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(Math.max(0.02, 1 - v * v))))) + 1.6) * 3.6) % 1 - 0.5), row = ((y - top + ry) % 13);
    return 0.42 + (-u * 0.5 - v * 0.62) * 0.5 + Math.sqrt(Math.max(0, 1 - u * u - v * v)) * 0.24 + (rib > 0.46 ? -0.26 : rib > 0.41 ? 0.12 : 0) + (row < 1 ? -0.16 : row < 2 ? 0.08 : 0);
  }, R.purple, { seed: 4 });
  // Fresta com o telescópio de latão.
  s.shape(cx - 19, top - ry + 6, cx + 19, top - 22, (x, y) => Math.abs(x - cx) < 9 + ((y - top + ry) / ry) * 11, (x, y) => 0.12 + (y - top + ry) / 260, R.blue); for (let i = 0; i < 9; i += 1) s.px(cx - 11 + hash(i, 2) * 22, top - ry + 14 + hash(2, i) * 42, "#ffffff");
  s.limb(cx + 9, top - 30, 8, cx - 11, top - 62, 6, R.brass); s.ball(cx - 13, top - 65, 7, 6, R.gold); s.ball(cx - 14, top - 66, 4.4, 3.6, R.cyan); s.limb(cx - 1, top - 46, 7, cx + 1, top - 43, 7, R.gold);
  s.slab(cx - 22, top - 24, 44, 6, R.gold, { r: 2, light: 0.7 }); s.slab(16, top - 3, W - 32, 9, R.gold, { r: 3, light: 0.64 }); for (let x = 24; x < W - 22; x += 13) s.ball(x, top + 1, 2, 2, R.red, { shine: false });
  porthole(s, n, 46, top + 33, 11, { lit: true }); porthole(s, n, W - 46, top + 33, 11);
  door(s, n, cx, base - 7, 26, 41, { ramp: R.blue, light: R.gold }); lantern(s, n, cx + 21, base - 42); pod(s, 27, base, { kind: 3, seed: 7 }); pod(s, W - 27, base, { kind: 1, seed: 2, pot: R.purple });
}
// Sobrado: enxaimel em cima, sacada florida e toldo.
function paintDuplexHouse(s, n, W, H, base, cx) {
  const up = 56, mid = 108;
  wall(s, 21, mid, W - 42, base - mid, BRICK, { kind: "brick", seed: 15 });
  wall(s, 13, up, W - 26, mid - up, PLASTER.cream, { seed: 17, plinth: null });
  for (const x of [13, 52, W - 59, W - 19]) s.slab(x, up + 2, 6, mid - up - 3, R.darkwood, { r: 1, light: 0.52 }); s.limb(20, up + 42, 2.4, 50, up + 8, 2.4, R.darkwood); s.limb(W - 21, up + 42, 2.4, W - 51, up + 8, 2.4, R.darkwood);
  tileRoof(s, 5, 14, W - 10, up - 8, R.red, { seed: 5, inset: 15 });
  chimney(s, n, 34, 0, 18, 36);
  win(s, n, 60, up + 12, W - 120, 30, { lit: true, panes: 3, sill: false, curtain: R.teal, seed: 6 });
  // Sacada com grade e flores.
  s.slab(54, mid - 5, W - 108, 9, R.wood, { r: 2, light: 0.7 }); for (let x = 57; x < W - 57; x += 7) s.limb(x, mid - 16, 1.1, x, mid - 5, 1.1, R.iron); s.limb(54, mid - 17, 1.8, W - 54, mid - 17, 1.8, R.iron);
  for (let x = 58; x < W - 58; x += 9) { s.foliage(x, mid - 5, 6, 5, R.leaf, { seed: x, clump: 3, out: null }); s.put(flower(x % 3), x - 5, mid - 13 + (x % 2) * 3); }
  s.slab(10, mid - 1, W - 20, 5, R.darkwood, { r: 1, light: 0.6 });
  win(s, n, 32, mid + 20, 38, 24, { box: true, seed: 3 }); door(s, n, cx + 22, base - 7, 25, 38, { ramp: R.leaf, light: R.gold }); awning(s, cx + 2, mid + 9, 40, 11, R.leaf, R.cream, { stripe: 8 });
  pod(s, 30, base, { kind: 0, seed: 6 }); pod(s, W - 30, base, { kind: 4, seed: 9 });
}

// ------------------------------------------------------------------ edifícios altos

function paintTower({ s, n, W, H, style = 0 }) {
  const kind = style % 3, base = H - 7, x0 = 10, w = W - 20, top = 58, lobby = base - 60, cx = Math.round(W / 2);
  const face = [PLASTER.rose, R.blue, DARKBRICK][kind], trim = [R.gold, R.steel, R.copper][kind], light = [R.cyan, R.cyan, R.pink][kind];
  groundShade(s, 8, base, W - 14);
  wall(s, x0, top, w, base - top, kind === 1 ? R.iron : face, { kind: kind === 2 ? "brick" : "plaster", under: BRICK, seed: 20 + style, plinth: null });
  if (kind === 1) {
    // Arranha-céu de vidro: o céu e as nuvens refletidos na fachada.
    s.shape(x0 + 4, top + 6, x0 + w - 4, lobby - 6, () => true, (x, y) => { const v = (y - top) / (lobby - top), cloud = noise(x / 22, y / 13, 8); return 0.36 + v * 0.18 + (cloud > 0.66 ? 0.2 : cloud > 0.6 ? 0.1 : 0) + (Math.abs((x - x0) * 1.5 + (y - top) * 0.5 - w * 1.5) < 8 ? 0.16 : 0) - ((x - x0) / w) * 0.12; }, R.blue, { grain: 0.1 });
    for (let y = top + 6, f = 0; y < lobby - 16; y += 24, f += 1) {
      for (let x = x0 + 5, k = 0; x < x0 + w - 14; x += 15, k += 1) if (hash(k, f + style) < 0.2) { s.slab(x + 1, y + 3, 13, 18, ["#d06a34", "#f09a44", "#ffc55c", "#ffe48a", "#fff6c4", "#ffffff"], { r: 0, light: 0.62, out: null }); halo(s, n, x + 2, y + 4, 11, 16); if (hash(f, k) > 0.5) { s.ball(x + 7, y + 13, 2.4, 2.6, R.iron, { out: null, shine: false }); s.rect(x + 4, y + 15, 7, 6, R.iron[1]); } }
      s.slab(x0, y - 3, w, 5, trim, { r: 0, light: 0.68 });
    }
    for (let x = x0 + 4; x < x0 + w; x += 15) s.rect(x, top + 4, 2, lobby - top - 8, trim[4]).rect(x + 2, top + 4, 1, lobby - top - 8, trim[1]);
  } else {
    const cols = Math.max(3, Math.floor((w - 14) / 30)), gap = (w - cols * 18) / (cols + 1);
    for (let y = top + 15, f = 0; y + 24 < lobby - 4; y += 33, f += 1) {
      for (let i = 0; i < cols; i += 1) win(s, n, x0 + gap + i * (18 + gap), y, 18, 21, { lit: hash(i + style * 11, f) < 0.34, frame: kind ? R.copper : R.cream, box: !kind && hash(f, i) > 0.62, sill: true, curtain: [R.red, R.teal, R.purple][(i + f) % 3], seed: i + f });
      if (f % 2) s.slab(x0 - 1, y + 28, w + 2, 4, trim, { r: 1, light: 0.62 });
    }
    for (const x of [x0 - 1, x0 + w - 6]) for (let y = top + 4, i = 0; y < lobby; y += 11, i += 1) s.slab(x + (i % 2 ? 0 : x === x0 - 1 ? 0 : -3), y, i % 2 ? 7 : 10, 11, kind ? R.stone : R.cream, { r: 1, light: x < cx ? 0.66 : 0.5 });
    if (kind === 2) {
      // Escada de incêndio.
      for (let y = top + 45, k = 0; y < lobby - 10; y += 33, k += 1) { s.slab(x0 + w - 54, y, 46, 4, R.iron, { r: 0, light: 0.6 }); for (let x = 0; x < 46; x += 6) s.line(x0 + w - 54 + x, y - 9, x0 + w - 54 + x, y, R.iron[4]); s.line(x0 + w - 54, y - 9, x0 + w - 9, y - 9, R.iron[5]); if (y + 33 < lobby - 10) for (let i = 0; i < 9; i += 1) s.rect(x0 + w - (k % 2 ? 46 : 16) + (k % 2 ? i * 3 : -i * 3), y + 4 + i * 3.4, 7, 2, R.iron[4]); }
    }
  }
  flatRoof(s, x0 - 5, 22, w + 10, 42, kind === 2 ? R.copper : trim, { seed: style }); ac(s, x0 + 5, 30); if (kind) mast(s, n, x0 + w * 0.5, 4, 34, light); else dish(s, x0 + w * 0.5 + 4, 24, 11);
  waterTank(s, x0 + w - 24, 4);
  if (kind === 1) {
    // Telão da Volt.
    const bw = Math.round(w * 0.74), bx = Math.round(cx - bw / 2), by = top + 26;
    for (const x of [bx + 8, bx + bw - 12]) s.slab(x, by + 40, 5, 12, R.iron, { r: 0 }); s.slab(bx - 3, by - 3, bw + 6, 50, R.gold, { r: 5, light: 0.64 }); s.slab(bx + 2, by + 2, bw - 4, 40, R.purple, { r: 3, light: 0.3, edge: 0 });
    for (let y = by + 4; y < by + 41; y += 3) s.tint(bx + 3, y, bw - 6, 1, "rgba(255,98,164,.2)"); boltMark(s, cx, by + 16, 2.2); eachDot("VOLT", cx, by + 31, 2, (a, b) => s.rect(a + 1, b + 1, 2, 2, INK).rect(a, b, 2, 2, R.pink[4]));
    glow(n, R.pink[3], 9, (g) => { eachDot("VOLT", cx, by + 31, 2, (a, b) => rect(g, R.pink[4], a, b, 2, 2)); rect(g, R.pink[3], bx, by - 1, bw, 2); rect(g, R.pink[3], bx, by + 43, bw, 2); });
  }
  if (kind === 2) sign(s, n, "HOTEL", x0 + 36, top + 24, { size: 2, ramp: R.pink });
  // Portaria.
  wall(s, x0 - 2, lobby, w + 4, base - lobby, R.stone, { seed: 5, under: R.stone, eave: false }); s.slab(x0 - 5, lobby - 5, w + 10, 8, trim, { r: 2, light: 0.7 });
  const side = Math.round(w / 2) - 34; if (side > 13) { win(s, n, x0 + 7, lobby + 15, side, 26, { lit: true, panes: 1, box: true, seed: 2 }); win(s, n, x0 + w - 7 - side, lobby + 15, side, 26, { panes: 1, box: true, seed: 3 }); }
  door(s, n, cx, base - 7, 32, 38, { kind: "glass", ramp: R.red, light, frame: trim }); awning(s, cx - 25, lobby + 3, 50, 9, kind === 1 ? R.blue : kind ? R.purple : R.red, R.cream, { stripe: 9 });
  pod(s, x0 + 8, base, { kind: style, seed: 2 }); pod(s, x0 + w - 8, base, { kind: style + 1, seed: 5 });
}

/** A Torre Ampéria. As janelas (x 18 e 114, a partir de y 182) e o emblema servem de guia para o cerco da missão 3. */
function paintHq({ s, n, W, H }) {
  const x0 = 10, w = W - 20, base = H - 7, cx = Math.round(W / 2), by = 110, ly = base - 70;
  groundShade(s, 8, base, W - 12);
  coil(s, n, cx, 2, 88, { r: 12, rings: [15, 20], width: 7, base: false });
  wall(s, x0, by, w, base - by, PLASTER.white, { seed: 31, under: R.stone, wear: 0.09 });
  // Coroa em degraus, com pináculos.
  for (const x of [x0 + 5, W - x0 - 5]) { s.poly([[x - 7, 104], [x, 66], [x + 7, 104]], R.gold, (a) => (a < x ? 0.86 : 0.5)); s.ball(x, 65, 3.6, 3.6, R.cyan); glow(n, R.cyan[3], 8, (g) => rect(g, R.cyan[4], x - 2, 63, 4, 4)); }
  s.block(x0 + 20, 82, w - 40, 22, PLASTER.white, { top: 9, r: 4 }); s.block(x0 + 8, 94, w - 16, 20, R.gold, { top: 9, r: 4 }); s.slab(x0 - 5, by - 2, w + 10, 11, R.gold, { r: 3, light: 0.66 }); for (let x = x0 + 2; x < x0 + w - 4; x += 12) s.slab(x, by + 8, 7, 6, R.gold, { r: 1, light: 0.5 });
  // Pilastras e a coluna de vidro com o raio de energia.
  for (const x of [x0 - 2, 43, W - 49, W - x0 - 4]) { s.slab(x, by + 12, 6, ly - by - 12, R.cream, { r: 1, light: x < cx ? 0.72 : 0.54 }); s.slab(x - 2, by + 11, 10, 6, R.gold, { r: 1, light: 0.7 }); }
  s.slab(cx - 18, by + 10, 36, ly - by - 14, R.gold, { r: 5, light: 0.6 }); s.shape(cx - 14, by + 14, cx + 14, ly - 8, () => true, (x, y) => 0.32 + (y - by) / 900 + (Math.abs((x - cx) * 1.2 + ((y - by) % 74) - 37) < 6 ? 0.24 : 0), R.blue, { grain: 0.1 });
  for (let y = by + 78; y < ly - 12; y += 22) s.slab(cx - 15, y, 30, 4, R.gold, { r: 0, light: 0.7 }); s.limb(cx, by + 64, 1.8, cx, ly - 12, 1.8, R.cyan); glow(n, R.cyan[3], 9, (g) => rect(g, R.cyan[4], cx - 1, by + 64, 3, ly - by - 78));
  medal(s, n, cx, by + 40, 21);
  for (let y = by + 72, f = 0; y + 22 < base - 80; y += 30, f += 1) for (const x of [18, W - 40]) win(s, n, x, y, 22, 20, { lit: hash(x, f) < 0.3, frame: R.gold, sill: true, curtain: R.purple, seed: f });
  // Térreo nobre: frontão, colunas e porta dourada.
  s.slab(x0 - 5, ly - 5, w + 10, 9, R.gold, { r: 2, light: 0.7 }); for (const x of [x0 + 5, x0 + 19, W - x0 - 19, W - x0 - 5]) { s.slab(x - 4, ly + 32, 9, base - ly - 38, R.white, { r: 1, light: x < cx ? 0.72 : 0.56 }); s.rect(x - 1, ly + 34, 1, base - ly - 44, R.white[2]).rect(x + 2, ly + 34, 1, base - ly - 44, R.white[2]); for (const y of [ly + 29, base - 11]) s.slab(x - 6, y, 13, 6, R.gold, { r: 1, light: 0.7 }); }
  door(s, n, cx, base - 7, 34, 33, { kind: "glass", ramp: R.red, light: R.gold, frame: R.gold }); sign(s, n, "AMPERIA", cx, ly + 3, { size: 2, ramp: R.gold, plate: R.purple });
}

// ------------------------------------------------------------------ serviços e lojas

function paintRecharge({ s, n, W, H }) {
  const base = H - 7, top = Math.round(H * 0.47), cx = Math.round(W / 2);
  groundShade(s, 10, base, W - 18);
  wall(s, 14, top, W - 28, base - top, PLASTER.cream, { seed: 41 }); tileRoof(s, 5, 36, W - 10, top - 32, TILE_TEAL, { seed: 9 });
  solar(s, 24, 48, 62, 40); solar(s, W - 86, 48, 62, 40);
  // Torre do meio, com o medalhão.
  wall(s, cx - 44, 24, 88, top + 6, PLASTER.sky, { seed: 44, plinth: null }); for (const x of [cx - 46, cx + 38]) for (let y = 24, i = 0; y < top + 22; y += 11, i += 1) s.slab(x + (i % 2 && x > cx ? 0 : i % 2 ? 0 : x > cx ? -3 : 0), y, i % 2 ? 8 : 11, 11, R.cream, { r: 1, light: x < cx ? 0.7 : 0.52 });
  tileRoof(s, cx - 54, 2, 108, 24, TILE_TEAL, { inset: 20, seed: 4 }); medal(s, n, cx, 60, 26);
  sign(s, n, "RECARGA", cx, top - 20, { size: 2, ramp: R.cyan });
  for (const x of [26, 74, W - 60, W - 108]) win(s, n, x, top + 22, 34, 28, { lit: x > cx, box: true, seed: x % 7, curtain: R.teal });
  door(s, n, cx, base - 7, 50, 46, { kind: "glass", ramp: R.blue, light: R.cyan });
  // Bombas de recarga com mangueira.
  for (const x of [cx - 58, cx + 58]) { s.slab(x - 10, base - 8, 20, 8, R.stone, { r: 2, light: 0.7 }); s.slab(x - 8, base - 44, 16, 38, R.red, { r: 4, light: 0.6 }); s.slab(x - 5, base - 39, 10, 12, R.cyan, { r: 1, light: 0.62 }); boltMark(s, x, base - 18, 1.3); s.path([[x + 8, base - 32], [x + 13, base - 26], [x + 13, base - 13], [x + 8, base - 9]], INK).path([[x + 9, base - 32], [x + 14, base - 26], [x + 14, base - 13], [x + 9, base - 8]], R.iron[4]); s.ball(x, base - 47, 5, 4, R.gold); glow(n, R.cyan[3], 6, (g) => rect(g, R.cyan[4], x - 4, base - 38, 8, 10)); }
  pod(s, 25, base, { kind: 1, seed: 3 }); pod(s, W - 25, base, { kind: 0, seed: 4 });
}

function paintBattery({ s, n, W, H }) {
  const base = H - 7, top = Math.round(H * 0.44), cx = Math.round(W / 2);
  groundShade(s, 10, base, W - 18);
  wall(s, 14, top, W - 28, base - top, BRICK, { kind: "brick", seed: 51 }); flatRoof(s, 6, 34, W - 12, top - 28, R.stone, { seed: 5 }); ac(s, 18, 48); dish(s, W - 34, 46, 13);
  // Pilha gigante deitada no telhado.
  for (const x of [cx - 34, cx + 28]) s.slab(x, 46, 9, 14, R.iron, { r: 1 });
  s.shape(cx - 56, 4, cx + 52, 50, (x, y) => Math.abs((y - 27) / 23) ** 4 + Math.max(0, Math.abs(x - cx + 2) - 44) ** 2 / 90 < 1, (x, y) => { const v = (y - 27) / 23; return v < -0.72 ? 0.66 : v < -0.36 ? 0.92 : v < 0.2 ? 0.62 : v < 0.62 ? 0.42 : 0.24; }, R.iron);
  for (let i = 0; i < 4; i += 1) s.shape(cx - 46 + i * 21, 9, cx - 30 + i * 21, 45, () => true, (x, y) => { const v = (y - 27) / 18; return v < -0.6 ? 0.7 : v < -0.25 ? 0.96 : v < 0.3 ? 0.66 : 0.44; }, R.moss); s.shape(cx + 38, 6, cx + 50, 48, (x, y) => Math.abs((y - 27) / 21) < 1, (x, y) => 0.86 - (y - 6) / 60, R.gold); s.slab(cx + 51, 18, 9, 18, R.steel, { r: 3, light: 0.7 });
  glow(n, R.moss[4], 9, (g) => { for (let i = 0; i < 4; i += 1) rect(g, R.moss[4], cx - 44 + i * 21, 11, 12, 32); });
  sign(s, n, "BATERIAS", cx, top - 21, { size: 2, ramp: R.moss });
  const ay = top + 14, vx = 26, vw = Math.round(W * 0.47), vy = ay + 24, vh = base - vy - 18;
  win(s, n, vx, vy, vw, vh, { lit: true, panes: 1, cross: false, sill: false, frame: R.steel, curtain: R.leaf });
  for (let i = 0; i < 5; i += 1) { const x = vx + 14 + i * ((vw - 26) / 4), ramp = [R.moss, R.cyan, R.red, R.gold, R.purple][i]; s.drum(x, base - 45, 6, 23, ramp, { ry: 2 }); s.drum(x, base - 48, 2.6, 5, R.steel, { ry: 1 }); s.rect(x - 5, base - 37, 10, 3, R.iron[1]); } s.slab(vx - 3, base - 24, vw + 6, 8, R.wood, { r: 2, light: 0.7 });
  awning(s, 14, ay, W - 28, 13, R.leaf, R.cream, { stripe: 14 });
  door(s, n, W - 48, base - 7, 30, 42, { kind: "glass", ramp: R.leaf, light: R.moss }); pod(s, W - 20, base, { kind: 2, seed: 6 });
}

function paintMarket({ s, n, W, H }) {
  const base = H - 7, top = Math.round(H * 0.46), cx = Math.round(W / 2);
  groundShade(s, 10, base, W - 18);
  wall(s, 14, top, W - 28, base - top, PLASTER.cream, { seed: 61 }); tileRoof(s, 5, 20, W - 10, top - 16, R.red, { seed: 12 }); chimney(s, n, 34, 2, 18, 34);
  sign(s, n, "MERCADO", cx, top - 25, { size: 2, ramp: R.gold, frame: R.wood, plate: R.leaf });
  const ay = top + 14;
  win(s, n, 28, ay + 26, Math.round(W * 0.4), base - ay - 48, { lit: true, panes: 2, sill: false, curtain: R.leaf }); door(s, n, W - 52, base - 7, 30, 40, { kind: "glass", ramp: R.copper, light: R.gold }); awning(s, 12, ay - 1, W - 24, 15, R.copper, R.cream, { stripe: 14 });
  // Caixotes de frutas.
  for (let i = 0; i < 4; i += 1) { const x = 14 + i * 27, ramp = [R.red, R.gold, R.leaf, R.purple][i]; for (let k = 0; k < 9; k += 1) s.ball(x + 5 + (k % 5) * 4, base - 20 - Math.floor(k / 5) * 4 + (k % 2), 3.6, 3.4, ramp); s.slab(x, base - 17, 26, 16, R.wood, { r: 1, light: 0.62 }); s.line(x + 2, base - 9, x + 23, base - 9, R.wood[1]); s.slab(x + 8, base - 13, 10, 7, R.cream, { r: 1, light: 0.84 }); }
  // Lampadinhas penduradas.
  for (let i = 0; i <= 12; i += 1) { const x = 14 + (i * (W - 28)) / 12, y = ay + 24 + Math.sin((i / 12) * Math.PI * 3) ** 2 * 5; s.ball(x, y, 2, 2.6, [R.gold, R.pink, R.cyan][i % 3], { shine: false }); glow(n, [R.gold, R.pink, R.cyan][i % 3][3], 5, (g) => rect(g, "#fff6d0", x - 1, y - 1, 2, 3)); }
}

function paintArcade({ s, n, W, H }) {
  const base = H - 7, top = Math.round(H * 0.36), cx = Math.round(W / 2);
  groundShade(s, 10, base, W - 18);
  wall(s, 14, top, W - 28, base - top, DARKBRICK, { kind: "brick", seed: 71 }); flatRoof(s, 6, 18, W - 12, top - 10, R.purple, { seed: 7, deck: DARKBRICK }); ac(s, 20, 30); mast(s, n, W - 30, 6, 30, R.pink);
  // Foguete de néon no telhado.
  s.shape(cx - 14, 0, cx + 14, 46, (x, y) => Math.abs(x - cx) < 12 * Math.sin(Math.min(1, (y + 6) / 44) * Math.PI * 0.82), (x, y) => 0.76 - (x - cx + 12) / 40, R.white); for (const k of [-1, 1]) s.poly([[cx + k * 9, 24], [cx + k * 21, 42], [cx + k * 8, 40]], R.red, k < 0 ? 0.8 : 0.5); s.ball(cx, 18, 5, 5, R.cyan); s.poly([[cx - 6, 42], [cx + 6, 42], [cx, 56]], R.gold, 0.8);
  // Marquise em arco, com lâmpadas em volta.
  const y0 = top - 32; s.slab(12, y0 - 5, W - 24, 52, R.gold, { r: 9, light: 0.64 }); s.slab(18, y0 + 1, W - 36, 40, R.purple, { r: 6, light: 0.22, edge: 0 });
  for (let y = y0 + 3; y < y0 + 40; y += 1) for (let x = 20; x < W - 20; x += 1) { const k = Math.abs(((Math.atan2(y - y0 - 52, x - cx) + 7) * 6) % 1 - 0.5); if (k > 0.4 && s.alpha(x, y)) s.px(x, y, R.purple[2]); }
  eachDot("ARCADE", cx, y0 + 10, 4, (a, b) => s.rect(a - 1, b - 1, 7, 7, INK)); eachDot("ARCADE", cx, y0 + 10, 4, (a, b, r) => { s.rect(a, b, 4, 4, [R.gold[4], R.gold[3], R.copper[4], R.pink[3], R.pink[2]][r]); s.rect(a, b, 4, 1, r < 2 ? R.gold[5] : R.pink[5]); });
  glow(n, R.pink[3], 11, (g) => eachDot("ARCADE", cx, y0 + 10, 4, (a, b, r) => rect(g, r < 2 ? R.gold[4] : R.pink[4], a, b, 4, 4)));
  for (let x = 20; x < W - 16; x += 11) for (const y of [y0 - 2, y0 + 44]) { s.ball(x, y, 2.6, 2.6, R.cream); glow(n, R.gold[3], 5, (g) => rect(g, R.gold[5], x - 1, y - 1, 3, 3)); }
  // Telão com um monstrinho.
  const tx = 26, ty = top + 26; s.slab(tx - 5, ty - 5, 88, 72, R.steel, { r: 6, light: 0.56 }); s.slab(tx, ty, 78, 62, R.blue, { r: 4, light: 0.1, edge: 0 }); for (let y = ty + 2; y < ty + 60; y += 3) s.tint(tx + 2, y, 74, 1, "rgba(60,100,220,.24)");
  const bug = ["...1....1...", "....1..1....", "...111111...", "..11211211..", ".1111111111.", ".1.111111.1.", ".1.1....1.1.", "....33.33..."], hue = { 1: R.moss[4], 2: "#ff62a4", 3: R.moss[3] };
  bug.forEach((row, j) => [...row].forEach((k, i) => { if (hue[k]) { s.rect(tx + 15 + i * 4, ty + 9 + j * 4, 4, 4, hue[k]); if (j < 5 && k === "1") s.rect(tx + 15 + i * 4, ty + 9 + j * 4, 4, 1, R.moss[5]); rect(n, hue[k], tx + 15 + i * 4, ty + 9 + j * 4, 4, 4); } })); for (let i = 0; i < 4; i += 1) s.ball(tx + 14 + i * 16, ty + 51, 2.2, 2.2, R.gold, { out: null });
  // Entrada com três máquinas.
  const dx = cx + 24; s.slab(dx - 8, base - 72, 58, 68, R.pink, { r: 8, light: 0.56 }); s.slab(dx - 3, base - 66, 48, 60, R.iron, { r: 5, light: 0.08, edge: 0 }); glow(n, R.pink[3], 10, (g) => { rect(g, R.pink[4], dx - 5, base - 64, 2, 56); rect(g, R.pink[4], dx + 45, base - 64, 2, 56); rect(g, R.pink[4], dx, base - 70, 42, 2); });
  for (let i = 0; i < 3; i += 1) { const x = dx + i * 15, ramp = [R.cyan, R.red, R.gold][i]; s.slab(x, base - 52, 13, 44, ramp, { r: 2, light: 0.4 }); s.slab(x + 2, base - 45, 9, 11, R.white, { r: 1, light: 0.8 }); s.slab(x + 3, base - 44, 7, 9, ramp, { r: 0, light: 0.8, out: null }); s.slab(x - 1, base - 31, 15, 5, R.iron, { r: 1, light: 0.5 }); s.ball(x + 4, base - 33, 1.8, 1.8, R.red, { out: null }); halo(s, n, x + 2, base - 45, 9, 12, ramp[3]); }
  s.slab(dx - 11, base - 6, 64, 7, R.stone, { r: 2, light: 0.74 }); pod(s, W - 26, base, { kind: 1, seed: 5, pot: R.purple }); pod(s, cx + 4, base, { kind: 3, seed: 8, pot: R.purple });
}

function paintLab({ s, n, W, H }) {
  const base = H - 7, top = Math.round(H * 0.46), cx = Math.round(W / 2);
  groundShade(s, 10, base, W - 18);
  wall(s, 14, top, W - 28, base - top, PLASTER.sky, { seed: 81, under: R.stone, wear: 0.05 }); flatRoof(s, 6, 34, W - 12, top - 28, R.white, { seed: 8 });
  // Observatório.
  const dx = 74, dy = top - 24; s.drum(dx, dy - 6, 48, 30, R.steel, { ry: 7 }); s.ball(dx, dy - 8, 44, 40, TILE_TEAL); s.shape(dx - 44, dy - 48, dx + 44, dy - 2, (x, y) => ((x - dx) / 43) ** 2 + ((y - dy + 8) / 39) ** 2 < 1 && (Math.abs(Math.abs(x - dx) / Math.sqrt(Math.max(0.05, 1 - ((y - dy + 8) / 39) ** 2)) - 26) < 1), () => 0.24, TILE_TEAL, { out: null });
  s.shape(dx - 11, dy - 47, dx + 11, dy - 8, (x, y) => Math.abs(x - dx) < 6 + (y - dy + 47) * 0.12, () => 0.1, R.blue); s.limb(dx + 3, dy - 16, 6, dx - 12, dy - 50, 5, R.brass); s.ball(dx - 13, dy - 53, 6, 5, R.gold); s.ball(dx - 13.5, dy - 54, 3.6, 3, R.cyan); s.slab(dx - 49, dy + 2, 98, 7, R.gold, { r: 2, light: 0.7 });
  // Tubos de energia e antena.
  for (const [x, ramp] of [[W - 134, R.cyan], [W - 104, R.moss]]) { s.drum(x, 70, 14, 16, R.steel, { ry: 4 }); s.shape(x - 11, 20, x + 11, 76, (a, b) => Math.abs(a - x) < 10.4 && b > 24 - Math.sqrt(Math.max(0, 108 - (a - x) ** 2)) * 0.5, (a, b) => { const u = (a - x) / 10; return (u < -0.5 ? 0.9 : u < 0.2 ? 0.6 : 0.4) + (b < 40 ? 0.12 : 0); }, ramp); for (let i = 0; i < 4; i += 1) s.ball(x - 4 + hash(i, x) * 8, 34 + i * 10, 2, 2, ["#ffffff"], { out: null }); s.drum(x, 14, 13, 13, R.steel, { ry: 4 }); glow(n, ramp[3], 8, (g) => rect(g, ramp[4], x - 7, 30, 13, 40)); }
  dish(s, W - 50, 42, 24); sign(s, n, "LAB", cx, top - 30, { size: 3, ramp: R.cyan, frame: R.steel });
  s.slab(12, top + 9, W - 24, 5, R.cyan, { r: 1, light: 0.66 }); glow(n, R.cyan[3], 7, (g) => rect(g, R.cyan[4], 14, top + 11, W - 28, 2));
  for (let x = 28; x < W - 54; x += 46) if (Math.abs(x + 17 - cx) > 48) win(s, n, x, top + 24, 34, 28, { lit: hash(x, 3) > 0.5, frame: R.steel, box: true, seed: x % 5, curtain: R.cyan });
  door(s, n, cx, base - 7, 42, 46, { kind: "glass", ramp: R.teal, light: R.cyan, frame: R.steel }); lantern(s, n, cx - 40, base - 46, R.cyan); lantern(s, n, cx + 32, base - 46, R.cyan);
  s.poly([[W - 40, base - 22], [W - 30, base - 40], [W - 20, base - 22]], R.gold, 0.7); s.rect(W - 31, base - 34, 3, 6, INK).rect(W - 31, base - 26, 3, 2, INK); pod(s, 26, base, { kind: 1, seed: 11 }); pod(s, cx - 58, base, { kind: 3, seed: 12 }); pod(s, cx + 58, base, { kind: 0, seed: 13 });
}

/** A usina. Bobinas em x 46 e 338, letreiro, janelas e portão são guias para o apagão (plant-art.js). */
function paintPlant({ s, n, W, H }) {
  const base = H - 7, top = Math.round(H * 0.5), cx = Math.round(W / 2);
  groundShade(s, 8, base, W - 14);
  wall(s, 12, top, W - 24, base - top, BRICK, { kind: "brick", seed: 91 }); flatRoof(s, 4, 38, W - 8, top - 30, R.stone, { deck: R.iron, seed: 9, lip: 11 });
  for (let i = 0; i < 4; i += 1) {
    const x = 100 + i * 48; for (const k of [9, 19, 29]) { s.limb(x + k, 34, 2.4, x + k, 46, 3, R.cream); s.ball(x + k, 32, 3, 3, R.copper); }
    s.block(x, 44, 38, 50, R.steel, { top: 10, r: 3 }); for (let k = 0; k < 6; k += 1) s.slab(x + 3 + k * 5.6, 58, 4, 30, R.teal, { r: 1, light: 0.52 }); s.slab(x + 11, 66, 16, 12, R.gold, { r: 1, light: 0.7 }); boltMark(s, x + 19, 72, 0.9, R.iron);
    if (i < 3) s.path([[x + 34, 32], [x + 41, 37], [x + 52, 36], [x + 57, 32]], R.iron[1]);
  }
  for (const x of [46, W - 46]) coil(s, n, x, 0, top - 4, { orb: R.cyan, r: 11, rings: [15, 21], width: 8 });
  s.slab(8, top - 1, W - 16, 8, R.gold, { r: 1, light: 0.64 }); for (let x = 12; x < W - 20; x += 17) s.poly([[x, top + 7], [x + 6, top], [x + 13, top], [x + 7, top + 7]], R.iron, 0.2, { out: null });
  sign(s, n, "USINA", cx, top + 11, { size: 3, ramp: R.gold, frame: R.steel });
  // Portão de enrolar.
  s.slab(cx - 46, base - 66, 92, 62, R.gold, { r: 4, light: 0.58 }); for (let i = 0; i < 6; i += 1) s.poly([[cx - 44 + i * 16, base - 58], [cx - 38 + i * 16, base - 65], [cx - 30 + i * 16, base - 65], [cx - 36 + i * 16, base - 58]], R.iron, 0.2, { out: null }); for (let y = base - 57; y < base - 6; y += 6) s.slab(cx - 40, y, 80, 6, R.steel, { r: 0, light: 0.6, out: R.steel[1] }); s.slab(cx - 46, base - 6, 92, 7, R.stone, { r: 2, light: 0.7 });
  for (const x of [28, 72, W - 56, W - 100]) win(s, n, x, top + 40, 28, 22, { frame: R.steel, sill: true, lit: x > cx });
  for (const [x, dir] of [[16, 1], [W - 16, -1]]) { s.limb(x, top + 12, 3.6, x, base - 14, 3.6, R.copper); for (const y of [top + 26, base - 34]) s.slab(x - 5, y, 10, 5, R.steel, { r: 1 }); s.limb(x, base - 22, 3, x + dir * 14, base - 16, 3, R.copper); }
  for (const x of [32, 52]) s.drum(x, base - 24, 9, 25, x > 40 ? R.gold : R.teal, { ry: 3 }); pod(s, W - 30, base, { kind: 2, seed: 9 });
}

/** Armazém do porto. Os três portões (centros a cada 100) são guias para a noite da missão 2 (cargo-art.js). */
function paintWarehouse({ s, n, W, H, seed = 1 }) {
  const base = H - 7, top = Math.round(H * 0.46), cx = Math.round(W / 2);
  groundShade(s, 8, base, W - 14);
  wall(s, 12, top, W - 24, base - top, seed === 2 ? R.teal : R.red, { kind: "plank", seed: 100 + seed }); metalRoof(s, 4, 6, W - 8, top - 2, seed === 2 ? R.teal : R.steel, { seed });
  for (const x of [66, W - 66]) { s.drum(x, 4, 9, 16, R.steel, { ry: 3 }); s.ball(x, 5, 10, 5, R.iron); }
  (W < 340 ? [cx - 60, cx + 60] : [cx - 100, cx, cx + 100]).forEach((x, i, list) => {
    s.slab(x - 38, base - 53, 76, 50, R.wood, { r: 3, light: 0.62 }); for (let y = base - 47; y < base - 6; y += 6) s.slab(x - 32, y, 64, 6, R.steel, { r: 0, light: 0.6, out: R.steel[1] }); s.slab(x - 6, base - 15, 12, 5, R.gold, { r: 1 }); s.slab(x - 38, base - 6, 76, 7, R.stone, { r: 2, light: 0.7 });
    sign(s, n, `${seed === 2 ? "B" : "A"}${i + 1}`, x, base - 79, { size: 2, ramp: R.gold, frame: R.steel, bulbs: false }); if (i < list.length - 1) lantern(s, n, list.length < 3 ? cx - 5 : x + 45, base - 58);
  });
  for (const [x, ramp] of [[18, R.wood], [W - 26, R.blue]]) { s.block(x - 8, base - 26, 24, 26, ramp, { top: 8, r: 2 }); s.line(x - 6, base - 9, x + 13, base - 9, ramp[1]); }
}

const PAINTERS = {
  house: paintHouse, tower: paintTower, hq: paintHq, recharge: paintRecharge, battery: paintBattery,
  market: paintMarket, arcade: paintArcade, lab: paintLab, plant: paintPlant, warehouse: paintWarehouse,
};

/** Pinta um prédio em três telas: de dia, de noite e só as luzes, em 1 px = 1 unidade. */
export function buildingCanvases(building) {
  const W = Math.round(building.w * T), H = Math.round(building.h * T), s = new Sculpt(W, H), neon = makeCanvas(W, H);
  PAINTERS[building.kind]({ s, n: neon.context, W, H, style: building.style || 0, seed: building.seed });
  const day = s.canvas(), night = copyCanvas(day);
  nightGrade(night.canvas);
  for (const [x, y, w, h] of s.lit || []) night.context.drawImage(day, x, y, w, h, x, y, w, h);
  night.context.globalAlpha = 0.85;
  night.context.drawImage(neon.canvas, 0, 0);
  return { day, night: night.canvas, neon: neon.canvas };
}
/** As mesmas três telas de um prédio, como data URLs (para o mapa). */
export function drawProceduralBuilding(building) {
  const { day, night, neon } = buildingCanvases(building);
  return { dayHref: day.toDataURL(), nightHref: night.toDataURL(), neonHref: neon.toDataURL() };
}

// ------------------------------------------------------------------ chão

/** Pinta uma área pixel a pixel com uma função de piso (`paint(x, y)`, coordenadas do mapa) e a cola em `c`. */
function paintArea(c, X, Y, W, H, paint) {
  X = Math.round(X); Y = Math.round(Y);
  const { canvas, context } = makeCanvas(W, H), image = context.createImageData(canvas.width, canvas.height), data = image.data;
  for (let y = 0; y < canvas.height; y += 1) for (let x = 0; x < canvas.width; x += 1) {
    const color = paint(X + x, Y + y);
    if (!color) continue;
    const [r, g, b, a] = rgb(color), i = (y * canvas.width + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a;
  }
  context.putImageData(image, 0, 0);
  c.drawImage(canvas, X, Y);
}

/** LED embutido no chão: aparece de dia e fica aceso na camada de luz. */
function led(c, n, x, y, w, h, ramp = R.cyan) { rect(c, ramp[1], x - 1, y - 1, w + 2, h + 2); rect(c, ramp[4], x, y, w, h); glow(n, ramp[3], 4, (g) => rect(g, ramp[4], x, y, w, h)); }

const FOREST = [["#0b2434", "#103a40", "#17504a", "#226a52", "#38885c", "#74b878"], ["#0f2a30", "#184438", "#235c40", "#33784a", "#569a52", "#98c868"]];
function drawForest(c) {
  const landX = CITY_LAND.x0 * T, landY = CITY_LAND.y0 * T, landBottom = CITY_LAND.y1 * T, right = CITY_LAND.x1 * T;
  rect(c, FOREST[0][0], 0, 0, right, landY); rect(c, FOREST[0][0], 0, 0, landX, landBottom);
  for (let y = 30, row = 0; y < landBottom - 4; y += 27, row += 1) for (let x = -10 + (row % 2) * 24; x < right - 16; x += 47) {
    if (x > landX - 34 && y > landY - 2) continue;
    const v = hash(x, y), k = Math.floor(v * 4), px = x + v * 16, py = y + hash(y, x) * 9;
    if (hash(x, row) > 0.42) tree(k, FOREST[k % 2]).draw(c, px - 44, py - 97); else pine(k % 3, FOREST[0]).draw(c, px - 36, py - 97);
  }
}

function inAnyRoad(tx, ty) { return CITY_ROADS.some((road) => tx >= road.x && tx < road.x + road.w && ty >= road.y && ty < road.y + road.h); }

/** Uma pedra de meio-fio, com o lado da rua virado para `side` ("down", "up", "left" ou "right"). */
const curb = (side, k) => sculpt(`curb:${side}:${k}`, side === "down" || side === "up" ? 32 : 9, side === "down" || side === "up" ? 9 : 32, (s) => {
  const flat = side === "down" || side === "up"; s.rect(0, 0, s.width, s.height, INK);
  for (const i of [0, 1]) s.slab(flat ? i * 16 : side === "right" ? 0 : 1, flat ? (side === "down" ? 0 : 1) : i * 16, flat ? 16 : 8, flat ? 8 : 16, PAVING, { r: 2, light: 0.7 + (hash(i, k) - 0.5) * 0.18, out: PAVING[0] });
  if (side === "down") s.rect(0, 6, 32, 2, PAVING[1]);
});
function drawSidewalks(c, n) {
  const { x0, y0, x1, y1 } = CITY_LAND, done = new Set(), paving = pavingTexture();
  const once = (tx, ty) => {
    const key = `${tx},${ty}`;
    if (done.has(key) || inAnyRoad(tx, ty)) return;
    done.add(key);
  };
  for (const road of CITY_ROADS) for (let ty = Math.max(y0, road.y - 1); ty < Math.min(y1, road.y + road.h + 1); ty += 1) for (let tx = Math.max(x0, road.x - 1); tx < Math.min(x1, road.x + road.w + 1); tx += 1) once(tx, ty);
  for (let tx = x0; tx < x1; tx += 1) for (const ty of [y1 - 2, y1 - 1]) once(tx, ty);
  for (let ty = y0; ty < y1; ty += 1) once(x1 - 1, ty);
  for (const key of done) {
    const [tx, ty] = key.split(",").map(Number), x = tx * T, y = ty * T, k = (tx * 3 + ty * 5) % 4;
    spread(c, paving, x, y, T, T);
    // A grama invade a beirada da calçada.
    const wild = (dx, dy) => !done.has(`${tx + dx},${ty + dy}`) && !inAnyRoad(tx + dx, ty + dy) && tx + dx >= x0 && ty + dy >= y0 && tx + dx < x1 && ty + dy < y1;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (wild(dx, dy)) for (let i = 0; i < T; i += 1) { const reach = 1 + Math.round(noise((dx ? y + i : x + i) / 4, dx + dy * 3 + 5, 3) * 5); for (let j = 0; j < reach; j += 1) rect(c, j === reach - 1 ? R.grass[0] : R.grass[2 + ((i + j) % 3 === 0 ? 1 : 0)], dx ? (dx < 0 ? x + j : x + T - 1 - j) : x + i, dy ? (dy < 0 ? y + j : y + T - 1 - j) : y + i, 1, 1); }
    if (inAnyRoad(tx, ty + 1)) curb("down", k).draw(c, x, y + T - 9); if (inAnyRoad(tx, ty - 1)) curb("up", k).draw(c, x, y);
    if (inAnyRoad(tx - 1, ty)) curb("left", k).draw(c, x, y); if (inAnyRoad(tx + 1, ty)) curb("right", k).draw(c, x + T - 9, y);
    if ((tx * 3 + ty) % 4 === 0) { if (inAnyRoad(tx, ty + 1)) led(c, n, x + 10, y + T - 6, 12, 1); else if (inAnyRoad(tx, ty - 1)) led(c, n, x + 10, y + 5, 12, 1); else if (inAnyRoad(tx - 1, ty)) led(c, n, x + 5, y + 10, 1, 12); else if (inAnyRoad(tx + 1, ty)) led(c, n, x + T - 6, y + 10, 1, 12); }
  }
}

function crossesOtherRoad(road, tx, ty) { return CITY_ROADS.some((other) => other !== road && tx >= other.x - 1 && tx < other.x + other.w + 1 && ty >= other.y - 1 && ty < other.y + other.h + 1); }

const manhole = () => sculpt("manhole", 26, 20, (s) => { s.ball(13, 10, 11, 8, R.iron, { shine: false }); s.ball(13, 10, 8, 5.6, R.steel, { shine: false, bias: -0.1 }); for (let i = -6; i < 7; i += 3) s.line(13 + i, 6, 13 + i, 14, R.iron[1]); });
const paint = (c, x, y, w, h, color = "#f2ead8") => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const v = noise((x + i) / 5, (y + j) / 4, 17); if (v > 0.2) { c.fillStyle = v > 0.36 ? color : "#a59db0"; c.fillRect(x + i, y + j, 1, 1); } } };
function drawRoads(c, n) {
  const tar = asphaltTexture();
  for (const road of CITY_ROADS) { const { X, Y, W, H } = tiles(road); spread(c, tar, X, Y, W, H); }
  for (const road of CITY_ROADS) {
    const horizontal = road.w > road.h, wide = (horizontal ? road.h : road.w) >= 4, { X, Y, W, H } = tiles(road), length = horizontal ? W : H, center = horizontal ? Y + H / 2 : X + W / 2;
    const put = (along, across, long, thick, draw) => (horizontal ? draw(along, across, long, thick) : draw(across, along, thick, long));
    for (let step = 0; step < length; step += 16) {
      const along = (horizontal ? X : Y) + step, start = horizontal ? Y : X, end = start + (horizontal ? H : W), tx = Math.floor((horizontal ? along + 8 : center) / T), ty = Math.floor((horizontal ? center : along + 8) / T);
      if (crossesOtherRoad(road, tx, ty)) continue;
      const box = (color) => (x, y, w, h) => rect(c, color, x, y, w, h);
      put(along, start, 16, 5, box("rgba(10,4,34,.42)")); put(along, end - 3, 16, 3, box("rgba(10,4,34,.3)"));
      for (const lane of [-0.86, -0.4, 0.4, 0.86]) put(along, center + lane * T * (wide ? 1.2 : 0.9), 16, 5, box("rgba(10,4,34,.12)"));
      if (wide) {
        // Trilho de energia no meio das avenidas, preso por grampos de latão.
        put(along, center - 6, 16, 12, box(INK)); put(along, center - 5, 16, 10, box(R.iron[2])); put(along, center - 5, 16, 1, box(R.steel[4])); put(along, center - 3, 16, 6, box(R.cyan[0])); put(along, center - 2, 16, 4, box(R.cyan[2])); put(along, center - 1, 16, 2, box(step % 32 ? R.cyan[4] : R.cyan[5]));
        put(along, center - 2, 16, 4, (x, y, w, h) => glow(n, R.cyan[3], 5, (g) => rect(g, R.cyan[step % 32 ? 3 : 4], x, y, w, h)));
        if (step % 64 === 0) put(along, center - 7, 5, 14, (x, y, w, h) => { rect(c, INK, x - 1, y - 1, w + 2, h + 2); rect(c, R.gold[3], x, y, w, h); rect(c, R.gold[5], x, y, horizontal ? 1 : w, horizontal ? h : 1); });
        if (step % 32 === 0) { put(along, start + 9, 16, 3, (...a) => paint(c, ...a)); put(along, end - 12, 16, 3, (...a) => paint(c, ...a)); }
      } else if (step % 32 === 0) put(along, center - 1, 17, 3, (...a) => paint(c, ...a, "#ffd35a"));
      if (step % 224 === 112) manhole().draw(c, horizontal ? along : X + 10, horizontal ? Y + H - 28 : along);
    }
  }
  // Faixas de pedestre com tinta gasta.
  for (const road of CITY_ROADS) for (const other of CITY_ROADS) {
    if (other === road || road.w <= road.h || other.w > other.h) continue;
    if (other.x + other.w <= road.x || other.x >= road.x + road.w || road.y + road.h <= other.y || road.y >= other.y + other.h) continue;
    const left = other.x * T, right = (other.x + other.w) * T, top = road.y * T, bottom = (road.y + road.h) * T;
    for (let x = left + 7; x < right - 7; x += 13) { if (inAnyRoad(Math.floor(x / T), road.y - 1)) paint(c, x, top - 25, 8, 21); if (inAnyRoad(Math.floor(x / T), road.y + road.h)) paint(c, x, bottom + 4, 8, 21); }
    for (let y = top + 7; y < bottom - 7; y += 13) { if (inAnyRoad(other.x - 1, Math.floor(y / T))) paint(c, left - 25, y, 21, 8); if (inAnyRoad(other.x + other.w, Math.floor(y / T))) paint(c, right + 4, y, 21, 8); }
  }
}

/** Canteiro redondo de pedra com flores. */
const planter = (k) => sculpt(`planter:${k}`, 46, 38, (s) => { castInto(s, 25, 31, 19, 5); s.drum(23, 14, 18, 19, PAVING, { ry: 8 }); for (let i = 0; i < 6; i += 1) s.line(8 + i * 6, 27, 8 + i * 6, 31, PAVING[1]); s.foliage(23, 18, 15, 11, R.leaf, { seed: k + 4, clump: 5 }); for (let i = 0; i < 9; i += 1) s.put(flower((k + (i % 2)) % 5), Math.round(6 + hash(i, k) * 26), Math.round(6 + hash(k, i) * 15)); });
const castInto = (s, cx, cy, rx, ry, a = 0.36) => { for (let y = -ry; y < ry; y += 1) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5) / ry) ** 2))); for (let x = -half; x < half; x += 1) s.px(cx + x, cy + y, `rgba(20,8,48,${a})`); } };

function drawPlaza(c, n) {
  const cx = CITY_PLAZA.x * T, cy = CITY_PLAZA.y * T, radius = CITY_PLAZA.r * T, pool = CITY_POOL_RADIUS, ROSE = ["#5a2c50", "#84445e", "#b0686a", "#d2907c", "#ecbc98", "#fde4c0"];
  const sea = seaTexture().getContext("2d").getImageData(0, 0, 384, 384).data;
  paintArea(c, cx - radius - 5, cy - radius - 5, radius * 2 + 10, radius * 2 + 10, (x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
    if (d > radius + 4) return null;
    if (d > radius + 3 || Math.abs(d - radius + 9) < 0.7) return INK;
    if (d < pool) { const i = (((Math.floor(y) % 384) * 384) + (Math.floor(x) % 384)) * 4, k = d > pool - 6 ? 0.66 : d < 34 ? 1.2 : 1; return `rgb(${Math.min(255, sea[i] * k) | 0},${Math.min(255, sea[i + 1] * k) | 0},${Math.min(255, sea[i + 2] * k) | 0})`; }
    // Anéis de pedra: cada um com as suas pedras, em leque.
    const edge = d < pool + 11 ? 0 : d > radius - 9 ? 1 : 2, r0 = edge === 0 ? pool : edge === 1 ? radius - 9 : pool + 11, size = edge === 0 ? 11 : edge === 1 ? 13 : 16, ring = Math.floor((d - r0) / size), v = (d - r0) % size;
    if (Math.abs(d - 121) < 5) return Math.abs(d - 121) > 4 ? INK : Math.abs(d - 121) > 2.6 ? R.gold[dx + dy < 0 ? 4 : 2] : R.cyan[Math.abs(d - 121) < 1.2 ? 5 : 3];
    const count = Math.max(8, Math.round((Math.PI * 2 * d) / (edge === 2 ? 25 : 20))), n0 = edge === 2 ? Math.round((Math.PI * 2 * (r0 + (ring + 0.5) * size)) / 25) : Math.round((Math.PI * 2 * (r0 + 6)) / 20), u = ((a + ring * 0.037) * n0) % 1, w = (Math.PI * 2 * d) / n0, id = hash(Math.floor((a + ring * 0.037) * n0) % n0, ring, 4 + edge);
    if (v < 1.1 || u * w < 1.1) return edge === 2 ? ROSE[1] : PAVING[0];
    const star = edge === 2 && (Math.floor(a * 16 + (ring % 2) * 0.5) % 2) ? PAVING : edge === 2 ? ROSE : PAVING;
    return tone(star, 0.62 + (id - 0.5) * 0.24 + (noise(x / 6, y / 4, 6) - 0.5) * 0.16 + (v < 2.4 || u * w < 2.4 ? 0.12 : v > size - 1.6 ? -0.12 : 0) - (count > 999 ? 1 : 0) + (edge === 0 ? (-dx - dy) / d * 0.12 : 0));
  });
  glow(n, R.cyan[3], 9, (g) => { g.strokeStyle = R.cyan[4]; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 121, 0, Math.PI * 2); g.stroke(); });
  for (let i = 0; i < 24; i += 1) { const a = (i * Math.PI) / 12, x = cx + Math.cos(a) * (radius - 4), y = cy + Math.sin(a) * (radius - 4), ramp = i % 2 ? R.gold : R.cyan; sculpt(`stud:${i % 2}`, 9, 9, (s) => s.ball(4.5, 4.5, 3.4, 3.4, ramp)).draw(c, x - 4, y - 4); glow(n, ramp[3], 5, (g) => rect(g, ramp[4], x - 1, y - 1, 3, 3)); }
  for (const [i, { x, y }] of CITY_PLANTERS.entries()) planter(i).draw(c, x - 23, y - 24);
}

const fountain = () => sculpt("court-fountain", 104, 92, (s) => {
  castInto(s, 56, 76, 47, 13); s.drum(52, 34, 46, 46, PAVING, { ry: 20 }); s.ball(52, 54, 39, 15, R.water, { shine: false, bias: 0.04 }); for (let i = 0; i < 14; i += 1) s.rect(18 + hash(i, 1) * 60, 46 + hash(1, i) * 17, 5, 1, i % 2 ? R.water[5] : R.water[4]);
  s.drum(52, 34, 6, 24, PAVING, { ry: 3 }); s.ball(52, 34, 21, 7, PAVING); s.ball(52, 32, 17, 4.4, R.water, { shine: false, bias: 0.2 }); for (const k of [-1, 1]) for (let i = 0; i < 18; i += 1) { const t = i / 17; s.rect(52 + k * (18 + t * 8), 34 + t * t * 20, 2, 3, R.water[i % 3 ? 4 : 5]); } for (let i = 0; i < 16; i += 1) s.rect(51 + Math.sin(i) * 1.5, 12 + i, 3, 1, R.water[i % 3 ? 4 : 5]); s.ball(52, 12, 6, 5, R.cyan);
});
const MARBLE_A = ["#6a6494", "#8e8ab4", "#b4b2d0", "#d4d4e4", "#ececf2", "#ffffff"], MARBLE_B = ["#3c3a74", "#565896", "#747ab4", "#949cca", "#b6c0de", "#dfe8f4"];
function drawHqCourt(c) {
  const { X, Y, W, H } = tiles(CITY_HQ_COURT), cx = X + W / 2;
  paintArea(c, X, Y, W, H, (x, y) => {
    const a = x - X, b = y - Y, edge = Math.min(a, b, W - 1 - a, H - 1 - b);
    if (edge < 1) return INK;
    if (edge < 8) return edge === 7 ? R.gold[1] : tone(R.gold, 0.62 + (noise(x / 5, y / 5, 2) - 0.5) * 0.2 + (edge < 2 ? 0.16 : edge > 5 ? -0.14 : 0));
    const u = (a + b) % 32, v = (a - b + 640) % 32, dark = (Math.floor((a + b) / 32) + Math.floor((a - b + 640) / 32)) % 2, vein = Math.abs(noise(x / 24 + dark * 7, y / 15, 5) - 0.5) < 0.02;
    if (u < 1 || v < 1) return MARBLE_B[0];
    return tone(dark ? MARBLE_A : MARBLE_B, 0.6 + (noise(x / 11, y / 8, 7) - 0.5) * 0.22 - (vein ? 0.2 : 0) + (u < 3 ? 0.12 : u > 29 ? -0.12 : 0));
  });
  // Tapete da porta.
  paintArea(c, cx - 24, Y + H * 0.5, 48, H * 0.5, (x, y) => { const a = Math.abs(x + 0.5 - cx); return a > 23 ? INK : a > 18 ? R.gold[a > 22 ? 4 : a > 19 ? 3 : 1] : tone(R.red, 0.44 + ((x + y) % 2 ? 0.05 : -0.05) + (noise(x / 8, y / 6, 3) - 0.5) * 0.2); });
}

/** Cerca viva aparada, com flores. */
function hedge(c, x, y, w, h) {
  w = Math.round(w); h = Math.round(h);
  sculpt(`hedge:${w}:${h}`, w + 10, h + 18, (s) => {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < 4; i += 1) s.px(w + 4 + i, j + 12, "rgba(20,8,48,.3)"); for (let i = 0; i < w; i += 1) for (let j = 0; j < 4; j += 1) s.px(i + 8, h + 11 + j, "rgba(20,8,48,.34)");
    const step = 11, list = []; for (let j = 0; j <= Math.max(0, h - 12); j += step) for (let i = 0; i <= Math.max(0, w - 12); i += step) list.push([i + 9, j + 12]);
    for (const [i, j] of list) s.foliage(i + (hash(i, j) - 0.5) * 3, j, 9, 9, R.leaf, { seed: i * 3 + j, clump: 4.4, out: null }); s.outline();
    for (let k = 0; k < (w * h) / 420; k += 1) s.put(flower(k % 2 ? 0 : 1), Math.round(4 + hash(k, 5) * (w - 6)), Math.round(4 + hash(5, k) * (h - 2)));
  }).draw(c, x - 3, y - 7);
}

function drawPark(c) {
  const { X, Y, W, H } = tiles(CITY_PARK), px = CITY_POND.x * T, py = CITY_POND.y * T, rx = CITY_POND.rx * T, ry = CITY_POND.ry * T, path = cobbleFloor(R.sand, { grout: R.bark, weed: R.grass, size: 11, seed: 4, light: 0.66 });
  paintMeadow(c, X, Y, W, H, { seed: 9 });
  paintArea(c, X, Y, W, H, (x, y) => {
    const dx = x - px, dy = y - py, ring = Math.sqrt((dx / (rx + 34)) ** 2 + (dy / (ry + 28)) ** 2), wob = (noise(x / 6, y / 6, 8) - 0.5) * 5, lane = Math.abs(dx) - 18 - wob, around = (ring - 1) * (ry + 28) - wob, d = Math.min(lane, around);
    if (d > 2) return null;
    return d > 0 ? R.grass[0] : d > -2 ? R.sand[0] : path(x, y);
  });
  paintPond(c, px, py, rx, ry, { seed: 3 });
  for (const [i, [fx, fy]] of CITY_FLOWER_BEDS.map(({ x, y }) => [x - 24, y - 10]).entries()) sculpt(`flower-bed:${i}`, 66, 40, (s) => { s.shape(4, 8, 62, 36, (x, y) => ((x - 33) / 28) ** 2 + ((y - 22) / 13) ** 2 < 1, () => 0.34, R.bark, { grain: 0.24 }); for (let k = 0; k < 24; k += 1) { const a = (k / 24) * Math.PI * 2; s.rock(33 + Math.cos(a) * 28, 22 + Math.sin(a) * 13, 4.4, 3.6, R.stone, { seed: k, facets: 4 }); } for (let k = 0; k < 40; k += 1) { const a = hash(k, i) * 6.3, d = Math.sqrt(hash(i, k)) * 0.8; s.put(flower((i + Math.floor(d * 4)) % 5), Math.round(29 + Math.cos(a) * 26 * d), Math.round(15 + Math.sin(a) * 11 * d)); } }).draw(c, fx - 9, fy - 12);
}

/** Praça da feira: paralelepípedos quentes com um grande medalhão. */
function drawMarketSquare(c) {
  const { X, Y, W, H } = tiles(CITY_MARKET_SQUARE), stones = cobbleFloor(["#3c2050", "#643a5e", "#925c68", "#bc8474", "#dcae8a", "#f8dcb0"], { grout: R.bark, size: 14, seed: 6, light: 0.52 }), mx = X + W / 2, my = Y + H / 2;
  paintArea(c, X, Y, W, H, (x, y) => {
    const edge = Math.min(x - X, y - Y, X + W - 1 - x, Y + H - 1 - y), d = Math.hypot(x - mx, (y - my) * 1.1);
    if (edge < 9) { const k = (edge === x - X || edge === X + W - 1 - x ? y : x) % 24; return edge < 1 || edge === 8 || k < 1 ? PAVING[0] : tone(PAVING, 0.64 + (hash(Math.floor(((edge === x - X || edge === X + W - 1 - x) ? y : x) / 24), 3) - 0.5) * 0.2 + (edge < 2 || k < 2 ? 0.14 : 0) + (noise(x / 5, y / 4, 4) - 0.5) * 0.14); }
    if (Math.abs(d - 74) < 3 || Math.abs(d - 58) < 1.6) return tone(R.gold, 0.5 + (noise(x / 5, y / 5, 9) - 0.5) * 0.3);
    return stones(x, y);
  });
}

function drawShore(c, n) {
  const { x0, y0, y1, x1 } = CITY_LAND, bottom = y1 * T, right = x1 * T, left = x0 * T, top = y0 * T;
  for (let x = 0; x < right + 24; x += 32) seaWall((x / 32) % 3).draw(c, x, bottom);
  // Muro leste, visto de cima: capa de pedra e a beirada na água.
  paintArea(c, right, 0, 28, bottom + 2, (x, y) => { const a = x - right, k = y % 30; if (a > 23 + noise(y / 5, 2, 6) * 3) return null; if (a > 21) return R.water[5]; if (a === 0 || a === 13 || k < 1 && a < 14) return INK; return a < 13 ? tone(PAVING, 0.68 + (hash(Math.floor(y / 30), 8) - 0.5) * 0.2 + (a < 3 || k < 3 ? 0.14 : a > 11 ? -0.16 : 0) + (noise(x / 5, y / 5, 3) - 0.5) * 0.14) : tone(R.stone, 0.36 + (hash(Math.floor((y + 13) / 26), 4) - 0.5) * 0.16 - ((y + 13) % 26 < 1.5 ? 0.3 : 0) - (a - 13) * 0.02); });
  for (let y = top + 30; y < bottom; y += 90) led(c, n, right + 6, y, 2, 14); for (let x = left + 40; x < right; x += 90) led(c, n, x, bottom + 3, 14, 2);
  // Corrente entre os pilares do calçadão.
  const post = sculpt("shore-post", 14, 24, (s) => { castInto(s, 8, 20, 6, 2); s.drum(7, 6, 4, 15, R.iron, { ry: 1.6 }); s.ball(7, 5, 4, 4, R.gold); });
  for (let x = left; x < right - 20; x += 40) { for (let i = 0; i < 40; i += 3) { const y = bottom - 12 + Math.sin((i / 40) * Math.PI) * 5; rect(c, INK, x + i - 1, y - 1, 4, 4); rect(c, i % 2 ? R.steel[4] : R.steel[2], x + i, y, 2, 2); } post.draw(c, x - 7, bottom - 24); }
}

/** Cais de tábuas grossas sobre estacas, com cabeços e pneus. */
export function drawPier(c, pier = CITY_PIER, n = null) {
  const { X, Y, W, H } = tiles(pier), planks = plankFloor(R.wood, { board: 11, seed: 5, light: 0.56, wear: 0.1 });
  const pile = sculpt("pier-pile", 18, 30, (s) => { s.drum(9, 2, 6.4, 25, R.darkwood, { ry: 2.4 }); s.rect(3, 20, 12, 4, R.moss[1]).rect(1, 26, 16, 1, R.water[5]); }), tyre = sculpt("pier-tyre", 20, 20, (s) => { s.ball(10, 10, 8.4, 8.4, R.iron, { shine: false }); s.ball(10, 10, 3.8, 3.8, R.darkwood, { shine: false, bias: -0.3 }); s.px(5, 5, R.iron[5]).px(6, 4, R.iron[5]); });
  for (let x = X + 8; x < X + W - 8; x += 40) pile.draw(c, x, Y + H - 4);
  paintArea(c, X, Y - 1, W + 1, H + 10, (x, y) => { const a = x - X, b = y - Y; if (b < 0 || a >= W || b >= H + 8) return INK; if (b >= H) return b === H ? INK : tone(R.wood, 0.4 - (b - H) * 0.03 + (noise(x / 13, y, 3) - 0.5) * 0.24); return planks(y - Y, x - X); });
  // Vigas de borda, tintas com faixa amarela no lado do mar.
  sculpt(`pier-rim:${W}:${H}`, W, H, (s) => { s.slab(0, 0, W, 6, R.wood, { r: 1, light: 0.76 }); s.slab(0, H - 8, W, 8, R.gold, { r: 1, light: 0.64 }); for (let x = 4; x < W - 10; x += 18) s.poly([[x, H - 1], [x + 6, H - 8], [x + 13, H - 8], [x + 7, H - 1]], R.iron, 0.2, { out: null }); s.slab(W - 8, 0, 8, H, R.gold, { r: 1, light: 0.6 }); for (let y = 4; y < H - 10; y += 18) s.poly([[W - 7, y + 7], [W, y], [W, y + 7], [W - 7, y + 14]], R.iron, 0.2, { out: null }); }).draw(c, X, Y);
  for (let x = X + 28; x < X + W - 20; x += 80) tyre.draw(c, x, Y + H - 7);
  for (let x = X + 24; x < X + W - 20; x += 64) led(c, n, x, Y + 2, 10, 2, R.gold);
  const bollard = sculpt("pier-bollard", 26, 28, (s) => { castInto(s, 14, 23, 10, 3); s.drum(13, 8, 6, 16, R.iron, { ry: 2.4 }); s.ball(13, 8, 9, 5, R.iron); for (const y of [15, 18]) s.path([[7, y], [10, y + 2], [16, y + 2], [19, y]], R.sand[4]).path([[7, y + 1], [10, y + 3], [16, y + 3], [19, y + 1]], R.sand[1]); });
  // No cais da cidade, a colisão destes cabeços é CITY_BOLLARDS (city-map.js).
  for (const [bx, by] of [[X + 14, Y + H - 14], [X + W - 16, Y + H - 14], [X + W - 16, Y + 14]]) bollard.draw(c, bx - 13, by - 20);
}

const fencePost = () => sculpt("fence-post", 20, 42, (s) => { castInto(s, 12, 38, 8, 3); s.drum(10, 14, 5, 25, R.iron, { ry: 2 }); s.slab(3, 34, 14, 6, R.stone, { r: 1 }); s.drum(10, 11, 6, 6, R.gold, { ry: 2 }); s.ball(10, 7, 5, 5, R.cyan); });
function drawFence(c, n) {
  const left = CITY_LAND.x0 * T, top = CITY_LAND.y0 * T, right = CITY_LAND.x1 * T, bottom = CITY_LAND.y1 * T;
  rect(c, "rgba(20,8,48,.3)", left, top, right - left, 4);
  const wire = (x, y, w, h) => { rect(c, R.cyan[1], x, y, w + (h > 1 ? 1 : 0), h + (w > 1 ? 1 : 0)); rect(c, R.cyan[4], x, y, w, h); glow(n, R.cyan[3], 5, (g) => rect(g, R.cyan[4], x, y, w, h)); };
  for (const base of [top - 17, top - 9]) for (let x = left; x < right; x += 4) wire(x, base + Math.round(Math.sin((((x - left) % 64) / 64) * Math.PI) * 3), 4, 1);
  for (const base of [left - 12, left - 5]) for (let y = top; y < bottom; y += 4) wire(base + Math.round(Math.sin((((y - top) % 64) / 64) * Math.PI) * 2), y, 1, 4);
  for (let y = top; y <= bottom; y += 64) fencePost().draw(c, left - 18, y - 32);
  for (let x = left; x <= right; x += 64) { fencePost().draw(c, x - 10, top - 36); glow(n, R.cyan[3], 8, (g) => rect(g, R.cyan[4], x - 2, top - 31, 4, 5)); }
}

const CANOPIES = [R.teal, R.pink, R.gold];
/** Barraca da feira, com balcão de madeira, mercadorias e bandeirinhas. */
const stallPiece = (color) => sculpt(`stall:${color}`, 118, 88, (s) => {
  const ramp = CANOPIES[color], x = 11, y = 14; castInto(s, 62, 78, 53, 7);
  for (const a of [x + 2, x + 90]) s.limb(a, y + 8, 2.2, a, y + 44, 2.2, R.wood); s.rect(x + 5, y + 14, 84, 20, "rgba(20,8,48,.5)");
  s.block(x, y + 29, 94, 36, R.wood, { top: 13, r: 2 }); for (let a = x + 9; a < x + 92; a += 10) s.line(a, y + 44, a, y + 63, R.wood[1]);
  const goods = [[R.red, R.copper, R.gold, R.leaf], [R.purple, R.pink, R.cyan, R.gold], [R.gold, R.brass, R.red, R.cream]][color];
  for (let i = 0; i < 4; i += 1) { s.slab(x + 4 + i * 22, y + 30, 20, 10, R.darkwood, { r: 1, light: 0.4 }); for (let k = 0; k < 7; k += 1) s.ball(x + 8 + i * 22 + (k % 4) * 4, y + 31 + Math.floor(k / 4) * 4, 3.2, 3, goods[i]); }
  s.slab(x + 34, y + 46, 26, 13, R.cream, { r: 2, light: 0.84 }); if (color === 0) { s.ball(x + 47, y + 53, 4, 4, R.red); s.px(x + 48, y + 48, R.leaf[3]); } else if (color === 1) boltMark(s, x + 47, y + 52.5, 1.1, R.pink); else s.ball(x + 47, y + 53, 4.4, 3, R.gold);
  awning(s, x - 1, y - 4, 96, 17, ramp, R.cream, { stripe: 12, flare: 6 }); for (const a of [x + 2, x + 92]) { s.ball(a, y - 6, 3.4, 3.4, R.gold); }
  for (let i = 0; i < 8; i += 1) s.poly([[x + 5 + i * 11, y + 20], [x + 12 + i * 11, y + 20], [x + 8.5 + i * 11, y + 27]], [R.red, R.cyan, R.gold, R.leaf][i % 4], 0.7);
});
function drawStall(c, stall) { stallPiece(stall.color).draw(c, stall.x * T - 11, stall.y * T - 10); }

/** Contêiner de carga; `x`, `y` é o canto de baixo à esquerda da área sólida. */
export function drawCrate(c, x, y, color) {
  sculpt(`yard-container:${color}`, 104, 70, (s) => {
    const ramp = [R.red, R.blue, R.leaf][color]; castInto(s, 56, 62, 46, 6); s.block(6, 4, 88, 56, ramp, { top: 18, r: 3, light: 0.46 });
    for (let i = 0; i < 9; i += 1) s.rect(12 + i * 9, 7, 3, 12, ramp[2]).rect(15 + i * 9, 7, 1, 12, ramp[5]); for (let i = 0; i < 13; i += 1) s.rect(11 + i * 6, 26, 2, 29, ramp[1]).rect(13 + i * 6, 26, 1, 29, ramp[4]);
    for (let i = 0; i < 3; i += 1) { const a = 20 + hash(i, color) * 60, b = 44 + hash(color, i) * 10; s.shape(a - 9, b - 5, a + 9, b + 5, (p, q) => ((p - a) / 8) ** 2 + ((q - b) / 4) ** 2 < 0.4 + noise(p / 3, q / 3, i) * 0.8, () => 0.4, R.copper, { out: null }); }
    s.slab(34, 30, 32, 18, R.cream, { r: 2, light: 0.84 }); boltMark(s, 43, 39, 1.3, ramp); for (let i = 0; i < 3; i += 1) s.rect(51, 34 + i * 4, 11 - i * 3, 1, R.slate[2]);
    for (const a of [6, 86]) for (const b of [4, 21, 52]) { s.slab(a, b, 8, 8, R.steel, { r: 1, light: 0.64 }); s.rect(a + 3, b + 3, 2, 2, INK); }
  }).draw(c, x - 10, y - 48);
}

const benchPiece = () => sculpt("park-bench", 66, 42, (s) => { castInto(s, 35, 36, 28, 4); for (const x of [10, 50]) { s.limb(x, 14, 2, x, 36, 2.4, R.iron); s.limb(x + 5, 26, 2, x + 5, 37, 2.2, R.iron); } for (const y of [5, 12]) s.slab(4, y, 58, 6, R.wood, { r: 2, light: 0.66 }); for (const y of [21, 26]) s.slab(3, y, 60, 5, R.wood, { r: 2, light: 0.74 }); for (const x of [10, 50]) for (const y of [7, 14]) s.ball(x, y + 1, 1.3, 1.3, R.gold, { out: null, shine: false }); });
function drawGroundProps(c) {
  for (const prop of CITY_PROPS) {
    const x = (prop.x * TILE) / GROUND_SCALE, y = (prop.y * TILE) / GROUND_SCALE;
    if (prop.kind === "bench") benchPiece().draw(c, x - 33, y - 35); else if (prop.kind === "crate") drawCrate(c, x, y, prop.color);
  }
}

/** Lajotas da porta de cada casa até a calçada, caixa de correio e canteiro. */
function drawYards(c) {
  for (const b of CITY_BUILDINGS) {
    if (b.kind !== "house") continue;
    const dx = buildingDoor(b).x / GROUND_SCALE, dy = b.bottom * T;
    for (let i = 0; i < 3; i += 1) sculpt(`yard-stone:${i}`, 28, 16, (s) => { castInto(s, 15, 9, 12, 5, 0.26); s.rock(13, 7, 11, 5.6, PAVING, { seed: i + 2, facets: 4, rough: 0.12 }); }).draw(c, dx - 14 + (i % 2 ? 3 : -3), dy + 2 + i * 12);
    const kind = Math.round(b.x) % 5;
    for (let i = 0; i < 9; i += 1) flower((kind + (i % 2)) % 5).draw(c, b.x * T + 10 + i * 7 + (hash(i, kind) - 0.5) * 4, dy + 5 + (hash(kind, i)) * 6);
  }
  for (const { x, y } of CITY_MAILBOXES) sculpt("mailbox", 20, 30, (s) => { castInto(s, 11, 26, 7, 3); s.limb(9, 14, 1.8, 9, 26, 1.8, R.wood); s.slab(3, 4, 14, 11, R.red, { r: 4, light: 0.62 }); s.rect(6, 9, 7, 1, INK); s.rect(16, 3, 2, 6, R.gold[3]); }).draw(c, x, y);
}

/** Desenha o chão inteiro de Ampéria (o que fica sempre embaixo do personagem), de dia e de noite. */
export function drawCityGround() {
  const { canvas, context: c } = makeCanvas(GW, GH), lights = makeCanvas(GW, GH), n = lights.context, { x0, y0, x1, y1 } = CITY_LAND;
  spread(c, seaTexture(), 0, 0, GW, GH);
  drawForest(c);
  paintMeadow(c, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T, { seed: 2 });
  drawHqCourt(c);
  drawSidewalks(c, n);
  drawRoads(c, n);
  drawMarketSquare(c);
  drawPark(c);
  drawPlaza(c, n);
  drawYards(c);
  for (const { x, y, w, h } of CITY_HEDGES) hedge(c, x, y, w, h);
  drawShore(c, n);
  drawPier(c, CITY_PIER, n);
  drawFence(c, n);
  for (const stall of CITY_STALLS) drawStall(c, stall);
  drawGroundProps(c);
  const night = copyCanvas(canvas);
  nightGrade(night.canvas);
  night.context.drawImage(lights.canvas, 0, 0);
  drawNightLights(night.context);
  return { day: canvas, night: night.canvas };
}

/** Luzes da noite no chão: postes, semáforos, portas acesas e o brilho das barracas. */
function drawNightLights(c) {
  for (const prop of CITY_PROPS) {
    const x = (prop.x * TILE) / GROUND_SCALE, y = (prop.y * TILE) / GROUND_SCALE;
    if (prop.kind === "lamp") lightPool(c, x + 9, y - 4, 52, 27, R.gold[3], 0.075, 4);
    else if (prop.kind === "signal") lightPool(c, x, y - 2, 20, 10, R.red[3], 0.09, 2);
  }
  for (const building of CITY_BUILDINGS) { const door = buildingDoor(building); lightPool(c, door.x / GROUND_SCALE, (door.y - 12) / GROUND_SCALE, building.w * 5, 16, "#f0b964", 0.07, 3); }
  for (const stall of CITY_STALLS) lightPool(c, (stall.x + 1.5) * T, (stall.y + 1.4) * T, 64, 30, CANOPIES[stall.color][3], 0.07, 3);
  // A praça do monumento brilha em volta da bobina.
  lightPool(c, CITY_MONUMENT.x * T, CITY_MONUMENT.y * T, 150, 110, R.gold[4], 0.035, 6);
}

// ------------------------------------------------------------------ enfeites altos e carros (1 px = 1 unidade)

const lampPiece = () => sculpt("street-lamp", 44, 98, (s) => {
  castInto(s, 20, 93, 12, 4); s.drum(17, 78, 8, 16, R.iron, { ry: 3 }); s.drum(17, 72, 5.6, 9, R.iron, { ry: 2 }); s.limb(17, 74, 2.8, 17, 18, 2.2, R.iron); for (const y of [30, 60]) s.slab(13, y, 8, 5, R.gold, { r: 1, light: 0.7 });
  s.path([[17, 20], [19, 14], [24, 11], [30, 12]], INK); s.limb(17, 19, 2, 22, 11, 1.8, R.iron); s.limb(22, 11, 1.8, 30, 12, 1.8, R.iron); s.poly([[22, 18], [30, 10], [38, 18]], R.iron, (x) => 0.9 - (x - 22) / 24); s.slab(24, 18, 13, 14, R.gold, { r: 3, light: 0.86 }); s.rect(28, 20, 3, 8, "#fffdf0"); s.slab(25, 31, 11, 3, R.iron, { r: 1 }); s.ball(17, 16, 3, 3, R.gold);
});
const signalPiece = () => sculpt("street-signal", 32, 100, (s) => {
  castInto(s, 18, 95, 10, 4); s.drum(16, 86, 7, 11, R.iron, { ry: 3 }); s.limb(16, 88, 2.6, 16, 40, 2.6, R.steel); s.slab(5, 3, 22, 43, R.iron, { r: 5, light: 0.46 }); s.slab(8, 6, 16, 37, R.iron, { r: 4, light: 0.12, edge: 0 });
  for (const [y, ramp, bias] of [[13, R.red, 0.12], [24.5, R.gold, -0.42], [36, R.moss, -0.42]]) { s.ball(16, y, 4.6, 4.6, ramp, { bias, shine: bias > 0 }); s.shape(9, y - 7, 23, y - 1, (x, b) => ((x - 16) / 6.4) ** 2 + ((b - y) / 6) ** 2 < 1 && ((x - 16) / 5.4) ** 2 + ((b - y - 1.4) / 5.4) ** 2 > 1 && b < y - 2, () => 0.7, R.steel, { out: null }); } s.slab(7, 45, 18, 4, R.gold, { r: 1 });
});
const pylonPiece = () => sculpt("city-pylon", 76, 152, (s) => {
  castInto(s, 41, 146, 32, 5); for (const [a, b] of [[12, 32], [64, 44]]) { s.limb(a, 144, 3, b, 20, 2.2, R.steel); s.block(a - 7, 137, 14, 11, R.stone, { top: 5, r: 2 }); }
  for (let y = 36, i = 0; y < 136; y += 18, i += 1) { const half = 7 + (y - 20) * 0.16; s.limb(38 - half, y, 1.2, 38 + half + 2.6, y + 18, 1.2, R.steel); s.limb(38 + half, y, 1.2, 38 - half - 2.6, y + 18, 1.2, R.steel, { bias: -0.16 }); s.limb(38 - half, y, 1.4, 38 + half, y, 1.4, R.steel); }
  for (const [y, half] of [[30, 34], [14, 24]]) { s.slab(38 - half, y - 3, half * 2, 6, R.steel, { r: 2, light: 0.66 }); for (const x of [38 - half + 4, 38 + half - 4]) { for (let k = 0; k < 3; k += 1) s.ball(x, y + 6 + k * 4, 3.4, 2.2, R.cream, { shine: false }); s.ball(x, y + 19, 2.4, 2.4, R.cyan); } } s.limb(38, 14, 1.6, 38, 6, 1.4, R.steel); s.ball(38, 5, 3.4, 3.4, R.red);
});
const monumentPaint = (c, n) => {
  const s = new Sculpt(116, 204);
  castInto(s, 64, 192, 46, 9); s.block(18, 164, 80, 28, PAVING, { top: 11, r: 5 }); s.block(27, 146, 62, 27, R.steel, { top: 10, r: 4 }); s.slab(41, 160, 34, 10, R.gold, { r: 2, light: 0.7 }); s.rect(46, 163, 24, 1, R.gold[0]).rect(49, 166, 18, 1, R.gold[0]);
  coil(s, n, 58, 1, 152, { r: 19, rings: [24, 34], width: 11 }); s.draw(c, 0, 0);
};
const SPRITES = {
  lamp: { width: 44, height: 98, anchorX: 17, anchorY: 91, paint: (c, n) => { lampPiece().draw(c, 0, 0); glow(n, R.gold[3], 10, (g) => rect(g, R.gold[4], 26, 20, 9, 10)); } },
  signal: { width: 32, height: 100, anchorX: 16, anchorY: 94, paint: (c, n) => { signalPiece().draw(c, 0, 0); glow(n, R.red[3], 8, (g) => rect(g, R.red[4], 13, 10, 6, 6)); } },
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`tree${k}`, { ...TREE, paint: (c) => tree(k, k === 3 ? R.moss : R.leaf, k === 2 ? R.red : null).draw(c, 0, 0) }])),
  ...Object.fromEntries([0, 1, 2].map((k) => [`bush${k}`, { ...BUSH, paint: (c) => bush(k).draw(c, 0, 0) }])),
  pylon: { width: 76, height: 152, anchorX: 38, anchorY: 145, paint: (c, n) => { pylonPiece().draw(c, 0, 0); glow(n, R.red[3], 8, (g) => rect(g, R.red[4], 36, 3, 4, 4)); for (const x of [8, 68, 18, 58]) glow(n, R.cyan[3], 6, (g) => rect(g, R.cyan[4], x - 1, x === 8 || x === 68 ? 48 : 32, 3, 3)); } },
  fountain: { width: 104, height: 92, anchorX: 52, anchorY: 58, paint: (c, n) => { fountain().draw(c, 0, 0); glow(n, R.cyan[3], 9, (g) => rect(g, R.cyan[4], 48, 9, 8, 6)); } },
  monument: { width: 116, height: 204, anchorX: 58, anchorY: 188, paint: monumentPaint },
};
SPRITES.tree = SPRITES.tree0; SPRITES.bush = SPRITES.bush0;

const CAR_RAMPS = [R.blue, R.red, R.gold, R.teal];
// Carro flutuante de lataria redonda; virado para a direita, ou para baixo quando `vertical`.
const carPiece = (color, vertical) => sculpt(`hover-car:${color}:${vertical}`, vertical ? 44 : 76, vertical ? 70 : 44, (s) => {
  const ramp = CAR_RAMPS[color];
  if (vertical) {
    castInto(s, 22, 62, 15, 5, 0.3); for (const k of [-1, 1]) for (const y of [14, 50]) s.ball(22 + k * 15, y, 4.6, 7, R.iron);
    s.shape(5, 3, 39, 64, (x, y) => Math.abs((x - 22) / 16) ** 3 + Math.abs((y - 33) / 30) ** 4 <= 1, (x, y) => 0.78 - ((x - 5) / 34) * 0.32 - (y > 54 ? (y - 54) / 22 : 0) + (Math.abs(x - 22) < 1.2 ? 0.12 : 0), ramp);
    s.shape(9, 17, 35, 48, (x, y) => Math.abs((x - 22) / 12) ** 3 + Math.abs((y - 32) / 15) ** 4 <= 1, (x, y) => 0.4 + (y < 23 ? 0.3 : 0) + (Math.abs(x - y * 0.6 + 2) < 3 ? 0.26 : 0), R.blue); s.slab(12, 25, 20, 13, ramp, { r: 4, light: 0.8 });
    for (const x of [11, 28]) s.ball(x + 2.5, 58, 4, 3, R.gold, { bias: 0.2 }); for (const x of [12, 28]) s.slab(x, 4, 5, 3, R.red, { r: 1, light: 0.8 }); s.slab(15, 60, 14, 4, R.steel, { r: 2, light: 0.7 }); return;
  }
  castInto(s, 39, 37, 32, 5, 0.3); for (const x of [18, 57]) { s.ball(x, 31, 8, 5, R.iron); s.ball(x, 32, 5.6, 2.6, R.cyan); }
  s.shape(15, 2, 57, 20, (x, y) => Math.abs((x - 35) / 20) ** 2.4 + Math.abs((y - 19) / 16) ** 2.4 <= 1, (x, y) => 0.44 + (y < 7 ? 0.26 : 0) + (Math.abs(x - 26 + (y - 10) * 0.7) < 3 ? 0.3 : 0), R.blue); s.slab(34, 3, 4, 16, ramp, { r: 0, light: 0.7 }); s.shape(18, 1, 52, 6, (x, y) => ((x - 35) / 17) ** 2 + ((y - 6) / 4.6) ** 2 < 1, () => 0.84, ramp);
  s.shape(3, 14, 73, 33, (x, y) => Math.abs((x - 38) / 34) ** 4 + Math.abs((y - 23.5) / 9) ** 2.6 <= 1 && !(x > 60 && y < 17), (x, y) => (y < 17.5 ? 0.92 : y < 24 ? 0.66 : 0.4) - (x - 3) / 340, ramp); s.slab(7, 24, 62, 3, R.white, { r: 1, light: 0.8, out: null });
  s.ball(68, 21, 4, 4, R.gold, { bias: 0.2 }); s.slab(3, 18, 4, 7, R.red, { r: 1, light: 0.8 }); s.poly([[4, 15], [2, 7], [13, 14]], ramp, 0.8); s.slab(27, 20, 6, 2, R.steel, { r: 0, light: 0.9 });
});

let spriteCache = null;

/** Enfeites altos (uma imagem por tipo) e onde cada um fica, em unidades do mapa. */
export function cityTallSprites() {
  if (!spriteCache) {
    const hrefs = Object.fromEntries(Object.entries(SPRITES).filter(([kind]) => kind !== "tree" && kind !== "bush").map(([kind, sprite]) => [kind, spriteHrefs(sprite.width, sprite.height, sprite.paint)]));
    const place = (kind, x, y) => {
      const variant = kind === "tree" ? `tree${Math.floor(hash(x, y) * 4)}` : kind === "bush" ? `bush${Math.floor(hash(x, y) * 3)}` : kind, sprite = SPRITES[variant], s = GROUND_SCALE;
      return { kind, ...hrefs[variant], x: x - sprite.anchorX * s, y: y - sprite.anchorY * s, width: sprite.width * s, height: sprite.height * s, baseY: y };
    };
    spriteCache = [
      ...CITY_PROPS.filter((prop) => SPRITES[prop.kind]).map((prop) => place(prop.kind, prop.x * TILE, prop.y * TILE)),
      ...CITY_FOUNTAINS.map(({ x, y }) => place("fountain", x, y)),
      place("monument", CITY_MONUMENT.x * TILE, CITY_MONUMENT.y * TILE + 28),
    ];
  }
  return spriteCache;
}

let carCache = null;

/** Imagens dos carros flutuantes, por cor: { horizontal, vertical } em unidades do mapa. */
export function cityCarSprites() {
  if (!carCache) {
    carCache = CAR_RAMPS.map((_, color) => ({
      horizontal: { ...spriteHrefs(76, 44, (c, n) => { carPiece(color, false).draw(c, 0, 0); glow(n, R.gold[3], 6, (g) => rect(g, R.gold[4], 66, 19, 4, 4)); glow(n, R.cyan[3], 6, (g) => { rect(g, R.cyan[4], 14, 31, 8, 2); rect(g, R.cyan[4], 53, 31, 8, 2); }); }, 0.6), width: 76 * GROUND_SCALE, height: 44 * GROUND_SCALE },
      vertical: { ...spriteHrefs(44, 70, (c, n) => { carPiece(color, true).draw(c, 0, 0); glow(n, R.gold[3], 6, (g) => { rect(g, R.gold[4], 12, 57, 4, 3); rect(g, R.gold[4], 29, 57, 4, 3); }); }, 0.6), width: 44 * GROUND_SCALE, height: 70 * GROUND_SCALE },
    }));
  }
  return carCache;
}

/** Um enfeite da cidade (lamp, tree, bush...) para usar em outros mapas: tamanho, pé e pintura. */
export const citySprite = (kind) => SPRITES[kind];
