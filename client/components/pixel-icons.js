import { iconPiece } from "../fx.js";

// Ícones em pixel art (mapas de caracteres -> SVG nítido), no estilo arcade da campanha.
const OUTLINE = "#0a1219";

export const BACKPACK_PIXELS = {
  rows: [
    ".....kkkkkk.....",
    "....kSSSSSSk....",
    "....kSk..kSk....",
    "..kkkkkkkkkkkk..",
    ".kBBBBBBBBBBBBk.",
    ".kBwwBBBBBBBBdk.",
    ".kBBBBBBBBBBBdk.",
    ".kkkkkkyykkkkkk.",
    ".kbbbbbYybbbbdk.",
    ".kbbbbbyybbbbdk.",
    ".kbkkkkkkkkkbdk.",
    ".kbkdcccccdkbdk.",
    ".kbkdddddddkbdk.",
    ".kbkkkkkkkkkbdk.",
    ".kbbbbbbbbbbbdk.",
    ".kddddddddddddk.",
    "..kkkkkkkkkkkk..",
  ],
  colors: {
    k: OUTLINE, S: "#c08a52", B: "#5cc0e6", w: "#e9ffff", b: "#2f7fb0", d: "#1b4a70",
    y: "#ffd85a", Y: "#fff3a8", c: "#74f6ef",
  },
};

const DIARY_PIXELS = {
  rows: [
    "..kkkkkkkkk.",
    ".kRRRRRRRRwk",
    ".kRrrrrrrRwk",
    ".kRrYYYYrRwk",
    ".kRrrrrrrRwk",
    ".kRrYYYrrRwk",
    ".kRrrrrrrRwk",
    ".kRRRRRRRRwk",
    ".kRRRRRyRRwk",
    ".kRRRRRyRRwk",
    ".kkkkkkkkkkk",
  ],
  colors: { k: OUTLINE, R: "#8a3a2e", r: "#b4553f", Y: "#ffd85a", y: "#ffd85a", w: "#f4ecd6" },
};

const HOLOGRAM_PIXELS = {
  rows: [
    "....c..c....",
    ".....cc.....",
    "...cCCCCc...",
    "..cCwCCCCc..",
    "...cCCCCc...",
    "....cccc....",
    ".....cc.....",
    "..kkkkkkkk..",
    ".kGGGGGGGGk.",
    ".kgggcggggk.",
    "..kkkkkkkk..",
  ],
  colors: { k: OUTLINE, c: "#3fd8e6", C: "#a8fbff", w: "#ffffff", G: "#8a9ba0", g: "#3a4247" },
};

const COIL_PIXELS = {
  rows: [
    "....kkkk....",
    "....kGGk....",
    "..kkkkkkkk..",
    "..kOOOOOOk..",
    "..kooooook..",
    "..kOOOOOOk..",
    "..kooooook..",
    "..kOOOOOOk..",
    "..kooooook..",
    "..kkkkkkkk..",
    "....kGGk....",
    "....kkkk....",
  ],
  colors: { k: OUTLINE, G: "#9aa4a8", O: "#ffb054", o: "#c46a2a" },
};

/** Só os <rect> de um mapa de pixels, para montar dentro de outro SVG. */
export function pixelRects({ rows, colors }, offsetX = 0, offsetY = 0) {
  const width = rows[0].length;
  let rects = "";
  rows.forEach((row, y) => {
    let x = 0;
    while (x < width) {
      const key = row[x];
      let run = 1;
      while (x + run < width && row[x + run] === key) run += 1;
      if (colors[key]) rects += `<rect x="${x + offsetX}" y="${y + offsetY}" width="${run}" height="1" fill="${colors[key]}"/>`;
      x += run;
    }
  });
  return rects;
}

const svgKeys = new WeakMap();
let svgCount = 0;
/** SVG nítido de um ícone, com o dobro da definição do mapa e o volume do traço do jogo. */
const svgTag = (width, height, className, rects) => `<svg class="${className}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
/** Uma peça esculpida (sculpt.js) como SVG, para usar no meio do HTML. */
export function pieceSvg(image, className = "") {
  const { width, height, data: d } = image;
  let rects = "";
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width;) {
    const k = (y * width + x) * 4;
    let run = 1;
    while (x + run < width && [0, 1, 2, 3].every((c) => d[k + c] === d[k + run * 4 + c])) run += 1;
    if (d[k + 3]) rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="rgb(${d[k]},${d[k + 1]},${d[k + 2]})"/>`;
    x += run;
  }
  return svgTag(width, height, className, rects);
}
export function pixelSvg(icon, className = "") {
  const { rows } = icon;
  if (rows[0].length > 26) return svgTag(rows[0].length, rows.length, className, pixelRects(icon));
  if (!svgKeys.has(rows)) svgKeys.set(rows, `svg-${svgCount += 1}`);
  return pieceSvg(iconPiece(svgKeys.get(rows), icon), className);
}

const CAPACITOR_PIXELS = {
  rows: [
    "....kkkk....",
    "...kCCck....",
    "...kcCck....",
    "..kkkkkkkk..",
    "..kGggggGk..",
    "..kQqqqqQk..",
    "..kqYqqqqk..",
    "..kqqYqqqk..",
    "..kqqqYqqk..",
    "..kGggggGk..",
    "..kkkkkkkk..",
    "...kk..kk...",
  ],
  colors: { k: OUTLINE, C: "#e8ffff", c: "#4ff3ff", G: "#9aa4a8", g: "#5c666b", Q: "#c4a2f0", q: "#6a4aa8", Y: "#ffe14d" },
};

const ROD_PIXELS = {
  rows: [
    "..........kk",
    ".........kWk",
    "........kWk.",
    ".......kWk.l",
    "......kWk..l",
    ".....kBk...l",
    "....kBk....l",
    "..kkBk.....l",
    ".kRRkk....hl",
    ".kRrk.....hh",
    "kBkkk.......",
    "kk..........",
  ],
  colors: { k: OUTLINE, W: "#e0b77d", B: "#8a5a2e", R: "#c8d0d8", r: "#5c666b", l: "#cfe8ff", h: "#c8d0d8" },
};

// Hélice de bronze do navio (terceira peça, guardada pelo Kraken).
const PROPELLER_PIXELS = {
  rows: [
    "....kk......",
    "...kBBk.....",
    "...kBbk.....",
    "....kBk..kk.",
    ".....kk.kBBk",
    "kkk..kCCkBbk",
    "kBBkkCccCkk.",
    ".kbBkCccCk..",
    "..kk.kCCk...",
    ".....kBk....",
    "....kBbk....",
    "....kkkk....",
  ],
  colors: { k: OUTLINE, B: "#e8b04a", b: "#a8692a", C: "#4ff3ff", c: "#1c6a7a" },
};

// Timão do navio (quarta peça, guardada pelo Kraken).
const HELM_PIXELS = {
  rows: [
    ".....kk.....",
    "..k..kk..k..",
    "...kkWWkk...",
    "..kWkkkkWk..",
    ".kWk.YY.kWk.",
    "kkWkYyyYkWkk",
    "kkWkYyyYkWkk",
    ".kWk.YY.kWk.",
    "..kWkkkkWk..",
    "...kkWWkk...",
    "..k..kk..k..",
    ".....kk.....",
  ],
  colors: { k: OUTLINE, W: "#c47a3a", Y: "#ffe14d", y: "#a8692a" },
};


// --- Ampéria: mapa, moedas, vidas, laboratório e as habilidades das lojas ---
const icon = (rows, colors) => ({ rows, colors: { k: OUTLINE, ...colors } });
const CITY_ICONS = {
  citymap: icon([
    "kkkkkkkkkkkk",
    "kPPkGGGkPPPk",
    "kPRkGGGkPPPk",
    "kPPkGBGkPRPk",
    "kPPkGGGkPPPk",
    "kPPkGGRkPPPk",
    "kRPkGGGkPPPk",
    "kppkgggkpppk",
    "kkkkkkkkkkkk",
  ], { P: "#f4ecd6", p: "#cbbd98", G: "#8fd88a", g: "#5fae63", B: "#5eb1e2", R: "#e04a50" }),
  lock: icon([
    "...kkkk...",
    "..kSSSSk..",
    ".kSkkkkSk.",
    ".kSk..kSk.",
    "kkkkkkkkkk",
    "kYYYYYYYyk",
    "kYYYkkYYyk",
    "kYYYkkYYyk",
    "kYYYYYYYyk",
    "kyyyyyyyyk",
    "kkkkkkkkkk",
  ], { S: "#bcc6da", Y: "#ffe073", y: "#c08a1c" }),
  coin: icon([
    "..kkkkkk..",
    ".kYYYYYYk.",
    "kYWYYkYYyk",
    "kYYYkkYYyk",
    "kYYkkkkYyk",
    "kYYYYkkYyk",
    "kYYYYkYYyk",
    "kYYYYYYyyk",
    ".kyyyyyyk.",
    "..kkkkkk..",
  ], { Y: "#ffe073", y: "#c08a1c", W: "#fff5c4" }),
  heart: icon([
    ".kk...kk.",
    "kRRk.kRRk",
    "kRWRkRRrk",
    "kRRRRRRrk",
    ".kRRRRrk.",
    "..kRRrk..",
    "...kRk...",
    "....k....",
  ], { R: "#ff5a6a", r: "#a82a3c", W: "#ffd0c8" }),
  flask: icon([
    "...kkkk...",
    "....kk....",
    "....kk....",
    "...kCCk...",
    "..kCCCCk..",
    ".kCcCCCCk.",
    ".kCCCCCCk.",
    "..kkkkkk..",
  ], { C: "#7cf0ff", c: "#e2ffff" }),
  shopbag: icon([
    "...kkkk...",
    "..k....k..",
    ".kkkkkkkk.",
    ".kOOOOOOk.",
    ".kOoYYOOk.",
    ".kOYOOOOk.",
    ".kOOYYOOk.",
    ".kOOOOYOk.",
    ".kOYYYOOk.",
    ".kkkkkkkk.",
  ], { O: "#e57a30", o: "#ffad5e", Y: "#ffe073" }),
  "power-fire": icon([
    "......kkkk..",
    ".....kYYk...",
    "....kYYk....",
    "...kYYkkkk..",
    "..kYWYYYYk..",
    "..kkkkYYk...",
    "....kYYk....",
    "...kYYk.....",
    "..kYk.......",
    "..kk........",
  ], { Y: "#ffe14d", W: "#fff5c4" }),
  "power-bomb": icon([
    "....kkkk....",
    "...kGGGGk...",
    "..kkkkkkkk..",
    "..kLLLLLLk..",
    "..kLlLYLLk..",
    "..kLlYYLLk..",
    "..kLYYYYLk..",
    "..kLLYYLLk..",
    "..kLLYLLLk..",
    "..kLLLLLLk..",
    "..kkkkkkkk..",
  ], { G: "#8f9bb6", L: "#2fa356", l: "#a8ff9e", Y: "#ffe073" }),
  "power-speed": icon([
    "..kkkk......",
    "..kRRk......",
    "..kRrk......",
    "..kRRkkkk...",
    "..kRrRRRRk..",
    "..kRRRRRRRk.",
    "..kkkkkkkkk.",
    "...kWk..kWk.",
    "...kkk..kkk.",
  ], { R: "#d548b2", r: "#ff86d6", W: "#e2ffff" }),
  "power-remote": icon([
    ".....kk.....",
    "....kCCk....",
    ".....kk.....",
    "..k..kk..k..",
    ".kC..kk..Ck.",
    "..k..kk..k..",
    "....kGGk....",
    "...kGRRGk...",
    "...kGGGGk...",
    "...kGgGGk...",
    "...kkkkkk...",
  ], { C: "#7cf0ff", G: "#8f9bb6", g: "#47516e", R: "#e04a50" }),
  "power-glove": icon([
    "..kk.kk.kk..",
    ".kOOkOOkOOk.",
    ".kOOkOOkOOk.",
    ".kOOOOOOOOk.",
    "kOkOoOOOOOk.",
    "kOOkOOOOOOk.",
    ".kOOOOOOOk..",
    "..kOOOOOk...",
    "..kWWWWWk...",
    "..kkkkkkk...",
  ], { O: "#ffad5e", o: "#ffd8b0", W: "#e57a30" }),
  "power-kick": icon([
    "...kkkkk....",
    "...kBBBk....",
    "...kBbBk....",
    "...kBBBk....",
    "...kBBBkkk..",
    "..kBBBBBBBk.",
    "..kBbBBBBBBk",
    "..kkkkkkkkkk",
  ], { B: "#93603f", b: "#d8a876" }),
  "power-bombPass": icon([
    "...kkkkkk...",
    "..kWWWWWWk..",
    ".kWWWWWWWWk.",
    ".kWkkWWkkWk.",
    ".kWkCWWkCWk.",
    ".kWWWWWWWWk.",
    ".kWWWWWWWwk.",
    ".kWWWWWWWwk.",
    ".kWkWWkWWkk.",
    ".kk.kk.kk...",
  ], { W: "#e8eef6", w: "#b3bed2", C: "#25c4ea" }),
  "power-blockPass": icon([
    "kkkkkkkkkkkk",
    "kRRRkRRRRkRk",
    "kkkkkkkkkkkk",
    "kRkRRCRkRRRk",
    "kkkkCCCkkkkk",
    "kRRCCCCCRkRk",
    "kkkkCCCkkkkk",
    "kRkRRCRkRRRk",
    "kkkkkkkkkkkk",
  ], { R: "#b5521f", C: "#7cf0ff" }),
  sun: icon([
    ".....yy.....",
    ".y...yy...y.",
    "..y.kkkk.y..",
    "...kYYYYk...",
    "..kYwYYYYk..",
    "yykYYYYYYkyy",
    "yykYYYYYYkyy",
    "..kYYYYYOk..",
    "...kYYOOk...",
    "..y.kkkk.y..",
    ".y...yy...y.",
    ".....yy.....",
  ], { Y: "#ffe14d", y: "#ffad5e", w: "#fff5c4", O: "#f0a030" }),
  moon: icon([
    "....kkkk....",
    "..kkMMMMk...",
    ".kMMMMkk..w.",
    ".kMwMMk.....",
    "kMMMMk...w..",
    "kMMMMk......",
    "kMMMMk....w.",
    "kMMMMMk.....",
    ".kMMMMMkkkk.",
    ".kmMMMMMMMk.",
    "..kkmmmmkk..",
    "....kkkk....",
  ], { M: "#cfe0ff", m: "#8fa4e0", w: "#ffffff" }),
  "power-suit": icon([
    ".kkkkkkkkkk.",
    "kCCCCCCCCCCk",
    "kCcCCCCCCCCk",
    "kCCCCCYYCCCk",
    "kCCCCYYCCCCk",
    ".kCCCYYYCCk.",
    ".kCCCCYYCCk.",
    "..kCCCYCCk..",
    "...kCCCCk...",
    "....kkkk....",
  ], { C: "#0f86b0", c: "#7cf0ff", Y: "#ffe14d" }),
  "power-fullFire": icon([
    "...kkkkkk...",
    "..kMMMMMMk..",
    ".kMMmMMMMMk.",
    ".kkkkkkkkkk.",
    "...kYk.kYk..",
    "..kYk.kYk...",
    "..kYYkkYYk..",
    "...kYk..kYk.",
    "..kYk..kYk..",
    "..kk...kk...",
  ], { M: "#962c88", m: "#d548b2", Y: "#ffe14d" }),
};

export const PIXEL_ICONS = {
  ...CITY_ICONS,
  backpack: BACKPACK_PIXELS,
  diary: DIARY_PIXELS,
  hologram: HOLOGRAM_PIXELS,
  coil: COIL_PIXELS,
  capacitor: CAPACITOR_PIXELS,
  rod: ROD_PIXELS,
  propeller: PROPELLER_PIXELS,
  helm: HELM_PIXELS,
};
