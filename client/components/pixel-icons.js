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

export function pixelSvg({ rows, colors }, className = "") {
  const width = rows[0].length;
  const height = rows.length;
  let rects = "";
  rows.forEach((row, y) => {
    // Junta pixels vizinhos da mesma cor num só retângulo para um SVG enxuto.
    let x = 0;
    while (x < width) {
      const key = row[x];
      let run = 1;
      while (x + run < width && row[x + run] === key) run += 1;
      if (colors[key]) rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${colors[key]}"/>`;
      x += run;
    }
  });
  return `<svg class="${className}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
}

export const PIXEL_ICONS = {
  backpack: BACKPACK_PIXELS,
  diary: DIARY_PIXELS,
  hologram: HOLOGRAM_PIXELS,
  coil: COIL_PIXELS,
};
