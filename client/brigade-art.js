// A praça interditada, vista da cidade: a Comandante Brasa e os bombeiros, o caminhão, os cavaletes e o
// sobrecarregador de Krant preso na Grande Bobina. A fase fica em core-stage.js e core-art.js.
import { bolt, crackle, disc, glow, orb, sparks } from "./fx.js";
import { INK, R, castShadow, hash, sculpt } from "./sculpt.js";
import { drawPerson, questMark, speech } from "./plaza-art.js";
import { prop } from "./people.js";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

const MEGAPHONE = prop("brigade-megaphone", 24, 18, (s) => {
  s.poly([[3, 7], [16, 2], [16, 15], [3, 11]], R.red, (x, y) => 0.92 - (y - 2) / 20); s.ball(17, 8.5, 3, 7, R.cream, { shine: false }); s.ball(17.6, 8.5, 1.6, 4.4, R.iron, { shine: false }); s.slab(6, 10, 4, 7, R.iron, { r: 1 });
});

/** Comandante Brasa. `calling` ergue os braços e grita; com a bobina salva, ela bate continência (`salute`). */
export function drawCommander(context, x, y, time, { attention = false, calling = false, callText = "", talking = false, salute = false } = {}) {
  const { cx, top, headY } = drawPerson(context, "commander", x, y, time, { talking: talking || calling, raised: salute ? "right" : calling ? "left" : "" });
  // Lanterna do capacete.
  if (Math.floor(time * 2) % 5) { disc(context, cx, headY - 8, 5, "rgba(255,230,118,.3)"); px(context, "#fffbd2", cx - 1, headY - 9, 3, 2); }
  if (calling) {
    MEGAPHONE.draw(context, cx + 15, headY + 13);
    for (let i = 0; i < 3; i += 1) { const r = 4 + ((time * 24 + i * 6) % 18); px(context, "#fff6a8", cx + 27 + r, headY + 3 - r * 0.45 + i * 5, 4, 1); }
    if (callText) speech(context, cx, top - 10, callText);
  }
  if (attention && !calling) questMark(context, x, top - 8, time);
}

/** Bombeiro com a placa de desvio na mão. */
const SIGN = prop("brigade-sign", 26, 40, (s) => {
  s.limb(13, 20, 1.6, 13, 38, 1.6, R.steel); s.ball(13, 12, 11, 11, R.red); s.ball(13, 12, 8, 8, R.cream, { out: null, shine: false, bias: 0.24 }); s.slab(7, 10, 12, 4, R.red, { r: 1, light: 0.5, out: null });
});
export function drawFireman(context, x, y, time, { message = "" } = {}) {
  const { cx, top } = drawPerson(context, "fireman", x, y, time, { talking: Boolean(message), raised: message ? "left" : "" });
  SIGN.draw(context, cx + 15, y + 1);
  if (message) speech(context, cx, top - 6, message);
}

const TRUCK = prop("brigade-truck", 116, 74, (s) => {
  // Cabine à esquerda, caçamba com mangueira, escada em cima e sirene.
  s.block(38, 18, 74, 44, R.red, { top: 11, r: 5, light: 0.52, topLight: 0.78 });
  s.block(4, 22, 40, 40, R.red, { top: 10, r: 7, light: 0.6, topLight: 0.84 });
  s.slab(8, 31, 13, 14, R.blue, { r: 3, light: 0.72 }); s.slab(24, 31, 14, 14, R.blue, { r: 3, light: 0.6 }); s.line(10, 41, 17, 33, "#ffffff").line(27, 42, 35, 33, R.blue[5]);
  s.slab(3, 49, 109, 5, R.cream, { r: 1, light: 0.8 }); s.slab(2, 57, 111, 6, R.iron, { r: 2, light: 0.5 });
  s.ball(5, 53, 3, 3.4, R.gold); s.slab(1, 59, 8, 4, R.steel, { r: 2, light: 0.8 });
  for (const [x, ramp] of [[49, R.steel], [70, R.steel]]) { s.slab(x, 32, 18, 15, ramp, { r: 2, light: 0.66 }); for (let i = 0; i < 3; i += 1) s.rect(x + 3, 35 + i * 4, 12, 1, ramp[2]); s.rect(x + 7, 44, 5, 1, INK); }
  s.ball(100, 40, 8, 8, R.iron); s.ball(100, 40, 5.6, 5.6, R.cream, { out: R.cream[1] }); s.ball(100, 40, 2.4, 2.4, R.red);
  s.limb(36, 13, 2, 110, 7, 2, R.steel); s.limb(37, 20, 2, 111, 14, 2, R.steel); for (let i = 0; i < 9; i += 1) s.limb(42 + i * 8, 13 - i * 0.6, 1, 43 + i * 8, 19 - i * 0.6, 1, R.steel, { out: null });
  s.slab(14, 15, 22, 8, R.iron, { r: 2, light: 0.4 });
  for (const x of [22, 88]) { s.ball(x, 63, 10, 10, R.iron, { shine: false }); s.ball(x, 63, 5.4, 5.4, R.steel); s.ball(x, 63, 2, 2, R.gold, { shine: false }); }
});
/** Caminhão de bombeiros parado, com as rodas em (x, y). `alarm` liga a sirene. */
export function drawFiretruck(context, x, y, time, { alarm = true } = {}) {
  castShadow(context, x + 3, y, 54, 7);
  TRUCK.draw(context, x, y + 3);
  const side = Math.floor(time * 5) % 2;
  for (const i of [0, 1]) {
    const lx = x - 38 + i * 9, on = alarm && side === i;
    orb(context, lx, y - 57, 4, i ? R.blue : R.red);
    if (on) glow(context, lx, y - 57, 30, i ? "#3a80d8" : "#ff4a3c", 0.75);
  }
}

/** Canvas de cada cavalete: o meio dele, no chão, fica em (footX, footY). */
export const SAWHORSE_BOX = Object.freeze({ width: 64, height: 76, footX: 32, footY: 54 });
/** Cavalete listrado virado para o ângulo `angle` do cordão, com um giroflex em cima. */
export function drawSawhorse(context, angle, on) {
  const tx = -Math.sin(angle) * 20, ty = Math.cos(angle) * 20, { width, height, footX, footY } = SAWHORSE_BOX;
  // As duas pontas em ordem de profundidade.
  const ends = [[-tx, -ty], [tx, ty]].sort((a, b) => a[1] - b[1]);
  for (const [dx, dy] of ends) castShadow(context, footX + dx + 2, footY + dy, 8, 3);
  sculpt(`sawhorse:${angle.toFixed(3)}`, width, height, (s) => {
    const leg = ([dx, dy]) => { for (const k of [-1, 1]) s.limb(footX + dx, footY + dy - 24, 1.8, footX + dx + k * 5, footY + dy, 1.8, R.wood, { bias: k > 0 ? -0.12 : 0 }); };
    const board = (z, h) => {
      const [[ax, ay], [bx, by]] = ends;
      s.poly([[footX + ax * 1.1, footY + ay * 1.1 - z - h], [footX + bx * 1.1, footY + by * 1.1 - z - h], [footX + bx * 1.1 + (Math.abs(tx) < 6 ? 3 : 0), footY + by * 1.1 - z], [footX + ax * 1.1 + (Math.abs(tx) < 6 ? 3 : 0), footY + ay * 1.1 - z]], R.cream, 0.78);
      for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
        // Listras vermelhas inclinadas, só por cima da tábua.
        const along = ((x - footX) * (bx - ax) + (y - footY + z + h / 2) * (by - ay)) / 40, across = Math.abs((x - footX) * (by - ay) - (y - footY + z + h / 2) * (bx - ax)) / 40;
        if (across < h / 2 - 1 && Math.abs(along) < 20 && ((along + (y - footY) * (Math.abs(tx) < 6 ? 0 : 0.8) + 80) % 12) < 6) s.tint(x, y, 1, 1, R.red[3]);
      }
    };
    leg(ends[0]); board(9, 6); board(19, 9); leg(ends[1]);
    s.ball(footX, footY - 31, 4, 4, R.gold); s.slab(footX - 3, footY - 29, 6, 3, R.iron, { r: 1 });
  }).draw(context, 0, 0);
  if (on) { glow(context, footX, footY - 31, 18, "#ffc636", 0.8); disc(context, footX, footY - 31, 2, "#fffbd2"); }
}

/** Canvas do que está acontecendo na bobina: o pé do monumento fica em (footX, footY). */
export const OVERLOAD_BOX = Object.freeze({ width: 280, height: 330, footX: 140, footY: 260 });
/** O sobrecarregador: um caranguejo de ferro abraçado na coluna da bobina. */
export const overloaderPiece = () => sculpt("overloader-city", 92, 76, (s) => {
  for (const k of [-1, 1]) for (const [a, b, c] of [[20, 12, 4], [24, 40, 66], [14, 58, 72]]) {
    const x0 = 46 + k * 16, y0 = 36, xm = 46 + k * (a + 16), ym = b, x1 = 46 + k * 9, y1 = c;
    s.limb(x0, y0, 4, xm, ym, 3.4, R.iron, { bias: k > 0 ? -0.1 : 0.04 }); s.limb(xm, ym, 3.4, x1, y1, 2.2, R.steel, { bias: k > 0 ? -0.1 : 0 }); s.ball(xm, ym, 4, 4, R.red);
  }
  s.slab(24, 20, 44, 34, R.red, { r: 9, light: 0.6 }); s.slab(28, 24, 36, 10, R.red, { r: 5, light: 0.8, out: null });
  s.ball(46, 38, 13, 12, R.iron); s.ball(46, 38, 9, 8.4, R.gold); s.ball(46, 38, 4, 4, R.red, { shine: false });
  for (const x of [29, 60]) { s.ball(x, 48, 2, 2, R.steel, { shine: false }); s.ball(x, 26, 2, 2, R.steel, { shine: false }); }
  s.rect(35, 24, 3, 7, R.cream[4]); s.poly([[38, 27], [42, 23], [46, 23], [41, 28], [46, 31], [42, 31]], R.cream, 0.8, { out: null });
});
export function drawCityOverload(context, time, { still = false } = {}) {
  const { footX: x, footY: y } = OVERLOAD_BOX, beat = still ? 0.5 : 0.5 + Math.sin(time * 5) * 0.5, orbY = y - 168, shake = still ? 0 : Math.round(Math.sin(time * 38) * (beat > 0.8 ? 1.4 : 0));
  // Poça de luz vermelha no chão e o clarão da esfera.
  glow(context, x, y - 26, 118, "#e34c48", 0.16 + beat * 0.14);
  glow(context, x, orbY, 74, "#ff5a3c", 0.4 + beat * 0.35);
  overloaderPiece().draw(context, x - 46 + shake, y - 128);
  disc(context, x + shake, y - 90, 4 + beat * 3, beat > 0.6 ? "#fffbd2" : "#ff8264");
  glow(context, x, y - 90, 30, "#ff4a3c", 0.4 + beat * 0.4);
  if (still) return;
  crackle(context, x, orbY, time, 6, 24, [R.red[4], R.gold[3]]);
  // Raios que escapam da esfera e batem no calçamento, um de cada vez.
  for (let i = 0; i < 3; i += 1) {
    const turn = Math.floor(time * 0.9 + i / 3), p = (time * 0.9 + i / 3) % 1;
    if (p > 0.34) continue;
    const a = hash(turn, i) * Math.PI * 2, tx = x + Math.cos(a) * 104, ty = y - 28 + Math.sin(a) * 78;
    bolt(context, x + Math.cos(a) * 16, orbY + 6, tx, ty, i + turn, time, i % 2 ? R.red[3] : R.gold[3]);
    disc(context, tx, ty, 7, "rgba(255,230,118,.6)", 4); sparks(context, tx, ty - 3, time, { amount: 4, radius: 10, color: R.gold[4] });
  }
}

/** A bobina com o raio, para os ícones da missão. */
export const CORE_ICON = Object.freeze({
  rows: [
    "....kkkkk....", "...kcCWCck...", "..kcCWWCCck..", "..kcCCCCCck..", "...kccccck...", ".kkkkkokkkkk.", "ksSSSSSSSSssk", ".kkkkkokkkkk.",
    "...krRRRrk...", "..krkRyRkrk..", "..kk.kok.kk..", "....kOOOk....", "....koook....", "...ksSSSsk...", "..kkkkkkkkk..",
  ],
  colors: { k: INK, c: R.cyan[2], C: R.cyan[3], W: "#ffffff", o: R.copper[2], O: R.copper[4], s: R.steel[3], S: R.steel[5], r: R.red[2], R: R.red[3], y: R.gold[4] },
});
