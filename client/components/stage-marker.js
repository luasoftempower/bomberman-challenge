// Marcadores das fases no mapa da ilha, desenhados como emblemas de fliperama em pixel art.
import { pixelRects } from "./pixel-icons.js";

const BADGE = [
  "....kkkkk....",
  "..kkFFFFFkk..",
  ".kFFhhLLLFFk.",
  ".kFhhLLLLLFk.",
  "kFhLLLLLLLLFk",
  "kFLLLLLLLLLFk",
  "kFLLLLLLLLLFk",
  "kFLLLLLLLLLFk",
  "kFLLLLLLLLsFk",
  ".kFLLLLLLsFk.",
  ".kFFsssssFFk.",
  "..kkFFFFFkk..",
  "....kkkkk....",
];

const GLYPHS = {
  1: ["..x..", ".xx..", "..x..", "..x..", "..x..", "..x..", ".xxx."],
  2: [".xxx.", "x...x", "....x", "...x.", "..x..", ".x...", "xxxxx"],
  3: ["xxxx.", "....x", "....x", ".xxx.", "....x", "....x", "xxxx."],
  lock: [".xxx.", "x...x", "x...x", "xxxxx", "xx.xx", "xx.xx", "xxxxx"],
  check: [".....", "....x", "...xx", "x.xx.", "xxx..", ".x...", "....."],
  anchor: ["..x..", ".xxx.", "..x..", "..x..", "x.x.x", "xx.xx", ".xxx."],
};

const ARROW = ["xxxxxxx", ".xxxxx.", "..xxx..", "...x..."];

const THEMES = {
  port: { F: "#4ff3ff", L: "#123a5c", h: "#2c6a8f", s: "#0b2740", glyph: "#ffe14d" },
  rocks: { F: "#ffe14d", L: "#2a2f57", h: "#45508e", s: "#141530", glyph: "#4ff3ff" },
  forest: { F: "#7dff9a", L: "#124a32", h: "#2a7a52", s: "#0a2f20", glyph: "#ffe14d" },
  locked: { F: "#6b6f8a", L: "#24253a", h: "#34364f", s: "#191a2a", glyph: "#a3a6c4" },
  cleared: { F: "#ffe14d", L: "#5a3d0e", h: "#87601c", s: "#3a2708", glyph: "#ffffff" },
  ship: { F: "#ffe14d", L: "#123a5c", h: "#2c6a8f", s: "#0b2740", glyph: "#ffffff" },
};

const PIXEL = 3;
const SIZE = BADGE.length * PIXEL;

function badgeRects(theme, glyph) {
  const shadowColors = { k: "#05030f", F: "#05030f", L: "#05030f", h: "#05030f", s: "#05030f" };
  return pixelRects({ rows: BADGE, colors: shadowColors }, 1, 1)
    + pixelRects({ rows: BADGE, colors: { k: "#05030f", F: theme.F, L: theme.L, h: theme.h, s: theme.s } })
    + pixelRects({ rows: GLYPHS[glyph], colors: { x: "#05030f" } }, 5, 4)
    + pixelRects({ rows: GLYPHS[glyph], colors: { x: theme.glyph } }, 4, 3);
}

// Cantoneiras que piscam em volta do emblema selecionado.
function brackets(color) {
  const r = SIZE / 2 + 5, arm = 7, w = 2;
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => {
    const x = sx * r, y = sy * r;
    return `<rect x="${sx < 0 ? x : x - arm}" y="${y - (sy < 0 ? 0 : w)}" width="${arm}" height="${w}" fill="${color}"/>`
      + `<rect x="${x - (sx < 0 ? 0 : w)}" y="${sy < 0 ? y : y - arm}" width="${w}" height="${arm}" fill="${color}"/>`;
  }).join("");
}

function plate(width, color, h = 22) {
  const n = 3, x = -width / 2, y = SIZE / 2 + 9;
  const path = (inset) => {
    const l = x + inset, t = y + inset, r = x + width - inset, b = y + h - inset, k = n;
    return `M${l + k} ${t}H${r - k}V${t + k}H${r}V${b - k}H${r - k}V${b}H${l + k}V${b - k}H${l}V${t + k}H${l + k}Z`;
  };
  return `<path d="${path(0)}" fill="${color}" transform="translate(3 3)" opacity=".55" class="stage-plate-shadow"/><path d="${path(0)}" fill="${color}"/><path d="${path(2)}" fill="#0b0820"/>`;
}

/**
 * kind: "port" | "forest"; state: "open" | "locked" | "cleared" | "ship".
 */
export function stageMarker({ id, stateId, kind, state, glyph, x, y, label, sublabel = "", plateWidth = 200 }) {
  const theme = THEMES[state === "open" ? kind : state];
  const half = SIZE / 2;
  const arrowColors = { x: theme.F };
  return `<g id="${id}" class="atlas-stage arcade-stage ${kind}-stage stage-${state} ${state === "locked" ? "atlas-locked" : "atlas-current"}" transform="translate(${x} ${y})" shape-rendering="crispEdges">
    <rect class="stage-ring" x="${-half - 6}" y="${-half - 6}" width="${SIZE + 12}" height="${SIZE + 12}" fill="none" stroke="${theme.F}" stroke-width="2" stroke-dasharray="4 4"/>
    <g class="stage-brackets">${brackets("#ffe14d")}</g>
    <g class="stage-badge-art"><g transform="translate(${-half} ${-half}) scale(${PIXEL})">${badgeRects(theme, glyph)}</g></g>
    ${state === "locked" ? "" : `<g class="stage-arrow"><g transform="translate(-10.5 ${-half - 20}) scale(3)">${pixelRects({ rows: ARROW, colors: { x: "#05030f" } }, 0.4, 0.4)}${pixelRects({ rows: ARROW, colors: arrowColors })}</g></g>`}
    <g class="stage-plate">${plate(plateWidth, state === "locked" ? "#6b6f8a" : theme.F, sublabel ? 34 : 22)}
      <foreignObject class="stage-label-box" x="${-plateWidth / 2}" y="${half + 9}" width="${plateWidth}" height="22"><div xmlns="http://www.w3.org/1999/xhtml" class="atlas-label">${label}</div></foreignObject>
      ${sublabel ? `<foreignObject class="stage-label-box" x="${-plateWidth / 2}" y="${half + 26}" width="${plateWidth}" height="12"><div xmlns="http://www.w3.org/1999/xhtml" class="atlas-sublabel">${sublabel}</div></foreignObject>` : ""}
      <foreignObject class="stage-state-box" x="0" y="0" width="1" height="1"><div id="${stateId}" xmlns="http://www.w3.org/1999/xhtml" class="atlas-state"></div></foreignObject>
    </g>
  </g>`;
}
