// Retrato grande do capitão para as cutscenes: busto em pixel art (72x80),
// desenhado pixel a pixel com luz vinda da esquerda e pontilhado (dithering)
// nas transições de sombra, como nos retratos de RPG táticos de 16/32 bits.

export const PORTRAIT_WIDTH = 72;
export const PORTRAIT_HEIGHT = 80;
const W = PORTRAIT_WIDTH;
const H = PORTRAIT_HEIGHT;

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dither = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16 - 0.5;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const LIGHT = (() => {
  const [x, y, z] = [-0.62, -0.58, 0.53];
  const length = Math.hypot(x, y, z);
  return { x: x / length, y: y / length, z: z / length };
})();

const OUTLINE = "#0b0710";
const SKIN = ["#4f2a20", "#7d4331", "#a95f45", "#cd825d", "#e6a57c", "#f6c9a0"];
const NOSE = ["#6e3428", "#9c4a3a", "#c56652", "#e08a70", "#f4b39a"];
const COAT = ["#0a1024", "#141f42", "#1e3164", "#2a4686", "#3b5fa8"];
const GOLD = ["#5a3d10", "#946a1c", "#d1a23a", "#f2cf6b", "#fff0b0"];
const BEARD = ["#56524e", "#7f7a73", "#aaa59c", "#d2cec5", "#eeebe3", "#ffffff"];
const CAP = ["#070a16", "#111831", "#1b2750", "#283a70", "#3a5092"];
const VISOR = ["#030406", "#14171e", "#2c313c", "#5a6272"];
const PIPE = ["#22140c", "#3d2416", "#5e3a22", "#8a5a36"];

function ramp(colors, value, x, y, spread = 0.45) {
  const index = Math.round(clamp(value * (colors.length - 1) + dither(x, y) * spread, 0, colors.length - 1));
  return colors[index];
}

/** Luz difusa de um elipsoide: devolve 0..1, ou -1 fora da elipse. */
function ellipseLight(x, y, cx, cy, rx, ry, ambient = 0.18) {
  const nx = (x + 0.5 - cx) / rx;
  const ny = (y + 0.5 - cy) / ry;
  const distance = nx * nx + ny * ny;
  if (distance > 1) return -1;
  const nz = Math.sqrt(1 - distance);
  const dot = nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z;
  return clamp(ambient + (1 - ambient) * Math.max(0, dot), 0, 1);
}

const inEllipse = (x, y, cx, cy, rx, ry) => {
  const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
  return nx * nx + ny * ny <= 1;
};

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/**
 * Desenha o retrato em `context` (canvas de 72x80).
 * talk: boca aberta; blink: olhos fechados; time: anima a fumaça do cachimbo.
 */
export function drawCaptainPortrait(context, { talk = false, blink = false, time = 0 } = {}) {
  const pixels = new Array(W * H).fill(null);
  const set = (x, y, color) => {
    if (x < 0 || y < 0 || x >= W || y >= H || !color) return;
    pixels[y * W + x] = color;
  };
  const get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : pixels[y * W + x]);
  const fill = (x0, y0, x1, y1, painter) => {
    for (let y = Math.floor(y0); y <= y1; y += 1) {
      for (let x = Math.floor(x0); x <= x1; x += 1) set(x, y, painter(x, y));
    }
  };

  // --- Casaco e ombros ---
  fill(0, 52, W - 1, H - 1, (x, y) => {
    const light = ellipseLight(x, y, 36, 92, 40, 40, 0.22);
    if (light < 0) return null;
    // Dobras do tecido: faixas verticais sutis.
    const fold = Math.sin(x * 0.55 + y * 0.08) * 0.06;
    return ramp(COAT, light + fold, x, y);
  });
  // Lapelas em V com debrum dourado.
  fill(14, 56, 58, H - 1, (x, y) => {
    const edge = (y - 56) * 0.5 + 3;
    const distance = Math.abs(x - 36);
    if (distance < edge - 1.5) return null;
    if (distance <= edge) return ramp(GOLD, x < 36 ? 0.85 : 0.45, x, y);
    if (distance <= edge + 3) return ramp(COAT, x < 36 ? 0.95 : 0.55, x, y, 0.3);
    return null;
  });
  // Botões dourados.
  for (const [bx, by] of [[25, 70], [47, 70], [24, 77], [48, 77]]) {
    fill(bx - 1, by - 1, bx + 1, by + 1, (x, y) => (x === bx - 1 && y === by - 1 ? GOLD[4] : x + y > bx + by ? GOLD[1] : GOLD[3]));
  }
  // Dragonas nos ombros, com franja.
  for (const [cx, side] of [[11, -1], [61, 1]]) {
    fill(cx - 9, 55, cx + 9, 62, (x, y) => {
      const light = ellipseLight(x, y, cx, 59, 9, 3.6, 0.3);
      return light < 0 ? null : ramp(GOLD, light, x, y);
    });
    for (let x = cx - 8; x <= cx + 8; x += 2) {
      const length = 3 + ((x * 3) % 2);
      for (let y = 62; y < 62 + length; y += 1) set(x, y, y === 62 ? GOLD[2] : GOLD[side < 0 ? 2 : 1]);
    }
  }

  // --- Pescoço na sombra da cabeça ---
  fill(27, 44, 45, 57, (x, y) => ramp(SKIN, x < 34 ? 0.35 : 0.15, x, y));

  // --- Cabelo branco saindo do quepe, atrás das orelhas ---
  for (const [x0, x1, lit] of [[19, 24, 0.85], [48, 53, 0.45]]) {
    fill(x0, 21, x1, 34, (x, y) => {
      const wave = Math.sin(y * 1.3 + x) > -0.4;
      return wave ? ramp(BEARD, lit - (y - 21) * 0.02, x, y) : null;
    });
  }

  // --- Orelhas ---
  for (const [cx, lit] of [[21.5, 0.75], [50.5, 0.35]]) {
    fill(cx - 4, 30, cx + 4, 42, (x, y) => {
      const light = ellipseLight(x, y, cx, 36, 3.4, 5.2, 0.25);
      if (light < 0) return null;
      const inner = inEllipse(x, y, cx, 36.5, 1.4, 3) ? -0.3 : 0;
      return ramp(SKIN, light * lit + inner + 0.15, x, y);
    });
  }

  // --- Rosto ---
  fill(21, 15, 51, 52, (x, y) => {
    const light = ellipseLight(x, y, 36, 34, 14.5, 17.5, 0.16);
    if (light < 0) return null;
    // Bochechas coradas e pele castigada pelo sol.
    const cheek = inEllipse(x, y, 28.5, 40, 4.2, 3) || inEllipse(x, y, 43.5, 40, 4.2, 3);
    if (cheek && dither(x, y) > -0.05) return ramp(NOSE, light * 0.75 + 0.25, x, y, 0.2);
    return ramp(SKIN, light, x, y);
  });
  // Rugas na testa e pés de galinha.
  for (const [x0, x1, y] of [[29, 34, 24], [38, 43, 24], [31, 41, 26]]) {
    for (let x = x0; x <= x1; x += 1) if ((x + y) % 3 !== 0) set(x, y, SKIN[2]);
  }
  for (const [x, y] of [[24, 31], [23, 32], [24, 34], [48, 31], [49, 32], [48, 34]]) set(x, y, SKIN[1]);
  // Sulcos ao lado do nariz.
  for (const [x, y] of [[31, 39], [30, 40], [41, 39], [42, 40]]) set(x, y, SKIN[2]);

  // --- Olhos (olhando para o personagem, à esquerda) ---
  for (const cx of [30, 42]) {
    for (let x = cx - 3; x <= cx + 3; x += 1) set(x, 30, SKIN[1]); // pálpebra
    if (blink) {
      for (let x = cx - 2; x <= cx + 2; x += 1) set(x, 32, SKIN[1]);
      continue;
    }
    set(cx - 2, 31, "#e9e2d4");
    set(cx - 1, 31, "#2a6680");
    set(cx, 31, OUTLINE);
    set(cx + 1, 31, "#2a6680");
    set(cx + 2, 31, "#d8d0c0");
    set(cx - 1, 32, "#1d4a5e");
    set(cx, 32, "#1d4a5e");
    set(cx - 1, 31, "#3f8aa8");
    set(cx + 1, 30, "#ffffff"); // brilho
    for (let x = cx - 2; x <= cx + 2; x += 1) set(x, 33, SKIN[2]); // olheira
  }
  // Sobrancelhas brancas e grossas.
  for (const [x0, x1, slope] of [[25, 34, 1], [38, 47, -1]]) {
    for (let x = x0; x <= x1; x += 1) {
      const t = (x - x0) / (x1 - x0);
      const top = 26 + Math.round((slope > 0 ? 1 - t : t) * 2);
      set(x, top, BEARD[slope > 0 ? 5 : 4]);
      set(x, top + 1, BEARD[slope > 0 ? 4 : 3]);
      if ((x & 1) === 0) set(x, top + 2, BEARD[2]);
    }
  }

  // --- Nariz grande e avermelhado ---
  fill(32, 33, 40, 43, (x, y) => {
    const light = ellipseLight(x, y, 36, 38.5, 3.6, 4, 0.2);
    return light < 0 ? null : ramp(NOSE, light, x, y, 0.4);
  });
  set(34, 41, NOSE[0]);
  set(38, 41, NOSE[0]);
  set(35, 36, NOSE[4]);

  // --- Barba cheia ---
  fill(17, 36, 55, 66, (x, y) => {
    const sides = (x <= 24 || x >= 48) && y >= 36;
    const chin = inEllipse(x, y, 36, 50, 18, 16) && y >= 42 + (Math.abs(x - 36) < 7 ? 2 : 0);
    if (!sides && !chin) return null;
    if (sides && !chin && !inEllipse(x, y, 36, 40, 19, 14)) return null;
    const bottom = 63 + Math.round(Math.sin(x * 0.85) * 1.6) - Math.round(Math.abs(x - 36) * 0.18);
    if (y > bottom) return null;
    let light = ellipseLight(x, y, 36, 46, 20, 20, 0.3);
    if (light < 0) light = 0.3;
    // Fios da barba: listras que descem levemente tortas.
    const strand = (x * 3 + Math.floor((y + x * 0.4) / 3)) % 5 === 0 ? -0.2 : 0;
    const tip = y > bottom - 2 ? -0.15 : 0;
    return ramp(BEARD, light + strand + tip, x, y, 0.25);
  });

  // --- Bigode ---
  for (const [cx, lit] of [[31, 1], [41, 0.75]]) {
    fill(cx - 7, 42, cx + 7, 48, (x, y) => {
      const light = ellipseLight(x, y, cx, 44.4, 6.6, 2.6, 0.35);
      return light < 0 ? null : ramp(BEARD, light * lit + 0.12, x, y);
    });
  }
  for (const [x, y] of [[24, 46], [24, 47], [25, 47], [48, 46], [48, 47], [47, 47]]) set(x, y, BEARD[3]);
  for (let x = 27; x <= 45; x += 1) if (get(x, 47)) set(x, 47, BEARD[1]); // sombra sob o bigode

  // --- Boca ---
  if (talk) {
    for (let x = 33; x <= 39; x += 1) { set(x, 48, "#3a1416"); set(x, 49, x > 34 && x < 38 ? "#7a2a2c" : "#3a1416"); }
  } else {
    for (let x = 34; x <= 38; x += 1) set(x, 48, BEARD[0]);
  }

  // --- Cachimbo ---
  for (let i = 0; i <= 8; i += 1) {
    const x = 41 + i, y = 48 + Math.round(i * 0.25);
    set(x, y, PIPE[1]);
    set(x, y + 1, PIPE[0]);
  }
  fill(49, 43, 54, 51, (x, y) => {
    if (y === 43) return x === 49 || x === 54 ? null : PIPE[3];
    if (y === 51) return x === 49 || x === 54 ? null : PIPE[0];
    return x === 49 ? PIPE[3] : x === 54 ? PIPE[0] : ramp(PIPE, 0.6 - (y - 44) * 0.06, x, y);
  });
  const ember = Math.floor(time * 3) % 2 === 0;
  set(51, 43, ember ? "#ff9a3d" : "#ff6a2a");
  set(52, 43, ember ? "#ffd27a" : "#ff9a3d");

  // --- Quepe de capitão ---
  fill(15, 3, 57, 22, (x, y) => {
    // Copa: mais larga em cima e inclinada.
    const crown = inEllipse(x, y, 36, 10, 20.5, 7.4);
    const band = y >= 14 && y <= 21 && x >= 21 && x <= 51;
    if (!crown && !band) return null;
    if (band && y >= 17) return y === 21 ? ramp(GOLD, x < 36 ? 0.8 : 0.45, x, y) : ramp(CAP, 0.12, x, y, 0.3);
    const light = ellipseLight(x, y, 34, 8, 22, 10, 0.25);
    const rim = !inEllipse(x, y, 36, 10, 19, 6) && y < 10 ? 0.25 : 0;
    return ramp(CAP, (light < 0 ? 0.3 : light) + rim, x, y);
  });
  // Emblema: âncora dourada no meio da copa.
  const anchor = ["..x..", ".xxx.", "..x..", "x.x.x", "xx.xx", ".xxx."];
  anchor.forEach((row, dy) => [...row].forEach((cell, dx) => {
    if (cell === "x") set(34 + dx, 9 + dy, dx < 2 ? GOLD[4] : GOLD[3]);
  }));
  for (const [x, y] of [[32, 11], [32, 12], [33, 14], [40, 11], [40, 12], [39, 14]]) set(x, y, GOLD[1]); // ramos
  // Pala preta e brilhante.
  fill(18, 20, 54, 26, (x, y) => {
    if (!inEllipse(x, y, 36, 21, 18, 4.6) || y < 21) return null;
    const shine = y === 22 && x > 20 && x < 33 ? 3 : y === 23 && x > 22 && x < 28 ? 2 : -1;
    if (shine >= 0) return VISOR[shine];
    return ramp(VISOR, 0.45 - (y - 21) * 0.12, x, y, 0.3);
  });
  // Sombra da pala sobre a testa.
  for (let x = 24; x <= 48; x += 1) if ((x & 1) === 0) set(x, 23, SKIN[1]);

  // --- Contorno escuro de 1px em volta de tudo ---
  const outline = [];
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (pixels[y * W + x]) continue;
      if (get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1)) outline.push([x, y]);
    }
  }
  for (const [x, y] of outline) set(x, y, OUTLINE);

  // --- Fumaça do cachimbo (fora do contorno, semitransparente) ---
  const image = context.createImageData(W, H);
  pixels.forEach((color, index) => {
    if (!color) return;
    const [r, g, b] = hexToRgb(color);
    image.data.set([r, g, b, 255], index * 4);
  });
  for (let puff = 0; puff < 3; puff += 1) {
    const phase = (time * 0.6 + puff / 3) % 1;
    const sx = Math.round(52 + Math.sin((phase + puff) * 5) * 2 + phase * 4);
    const sy = Math.round(41 - phase * 30);
    const alpha = Math.round(200 * (1 - phase));
    for (const [dx, dy] of [[0, 0], [1, 0], [0, -1], [1, -1], [-1, 0]]) {
      const x = sx + dx, y = sy + dy;
      if (x < 0 || y < 0 || x >= W || y >= H || pixels[y * W + x]) continue;
      image.data.set([220, 226, 232, alpha], (y * W + x) * 4);
    }
  }
  context.clearRect(0, 0, W, H);
  context.putImageData(image, 0, 0);
}
