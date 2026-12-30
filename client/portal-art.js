// Portais elétricos no fim das ruas de Ampéria: os carros flutuantes entram de um lado da cidade e
// saem do outro. "front" é o portal de frente (ruas verticais) e "side" é o de lado (ruas horizontais).
// Esculpido com o mesmo pincel do jogo: aro de aço com braçadeiras de ouro e um redemoinho de energia.
import { boltMark } from "./build-art.js";
import { bolt, disc, sparks } from "./fx.js";
import { INK, R, noise, sculpt } from "./sculpt.js";

const SWIRL = ["#170a3c", "#34147a", "#6a24b4", "#b83ce0", "#f07cf0", "#3cc8f4", "#a8f6ff", "#ffffff"];
const FRAMES = 14;

/** Tamanho do canvas de cada tipo e o ponto dele que fica no meio da rua (no chão). */
export const PORTAL_SIZE = Object.freeze({
  front: Object.freeze({ width: 144, height: 112, footX: 72, footY: 102 }),
  side: Object.freeze({ width: 80, height: 196, footX: 40, footY: 134 }),
});

/** Redemoinho de energia que gira para o centro (`FRAMES` quadros que emendam). */
const swirl = (rx, ry, frame) => sculpt(`portal-swirl:${rx}:${frame}`, rx * 2, ry * 2, (s) => {
  const phase = frame / FRAMES;
  s.shape(0, 0, rx * 2, ry * 2, (x, y) => ((x - rx) / rx) ** 2 + ((y - ry) / ry) ** 2 < 1, () => 0, SWIRL, { out: null });
  for (let y = 0; y < ry * 2; y += 1) for (let x = 0; x < rx * 2; x += 1) {
    if (!s.alpha(x, y)) continue;
    const u = (x + 0.5 - rx) / rx, v = (y + 0.5 - ry) / ry, d = Math.hypot(u, v), a = Math.atan2(v, u) / (Math.PI * 2);
    const arm = (((a * 3 + Math.log(d + 0.08) * 1.15 + phase + (noise(x / 5, y / 5, 3) - 0.5) * 0.22) % 1) + 1) % 1, wave = Math.abs(arm - 0.5) * 2;
    s.px(x, y, SWIRL[d < 0.13 ? 7 : d < 0.22 ? 6 : wave > 0.93 ? 6 : wave > 0.8 ? 5 : wave > 0.62 ? 4 : wave > 0.42 ? 3 : wave > 0.2 ? 2 : d > 0.86 ? 0 : 1]);
  }
});

const inRing = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
/** Aro de aço com volume e braçadeiras douradas; o miolo fica vazado. */
const ringPiece = (kind) => sculpt(`portal-ring:${kind}`, PORTAL_SIZE[kind].width, PORTAL_SIZE[kind].height, (s) => {
  const { footX, footY, width, height } = PORTAL_SIZE[kind], front = kind === "front", cx = footX, cy = footY - (front ? 34 : 30), rx = front ? 46 : 13, ry = front ? 46 : 78, bandX = front ? 12 : 8, bandY = 9;
  const bottom = front ? footY + 1 : height;
  s.shape(0, 0, width, bottom, (x, y) => y < bottom && inRing(x, y, cx, cy, rx + bandX, ry + bandY) < 1 && inRing(x, y, cx, cy, rx + 1, ry + 1) > 1, (x, y) => {
    const a = Math.atan2((y - cy) / ry, (x - cx) / rx), inner = Math.sqrt(inRing(x, y, cx, cy, rx, ry)) - 1, across = inner / (Math.hypot(bandX * Math.cos(a) / rx, bandY * Math.sin(a) / ry)), seam = Math.abs((((a / (Math.PI * 2)) * 16 + 16) % 1) - 0.5);
    return 0.5 - (Math.cos(a) * 0.12 + Math.sin(a) * 0.2) * (across > 0.45 ? 1.5 : -1) + (across > 0.36 && across < 0.52 ? -0.24 : 0) - (seam > 0.47 ? 0.24 : 0);
  }, R.steel, { grain: 0.06 });
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8, x = cx + Math.cos(a) * (rx + bandX / 2), y = cy + Math.sin(a) * (ry + bandY / 2); if (front && y > footY - 8) continue; s.ball(x, y, front ? 7 : 5.4, front ? 7 : 6.4, R.gold); s.ball(x, y, 3, 3, R.cyan); }
  const foot = (x, y, w) => { s.block(x - w / 2, y - 18, w, 21, R.stone, { top: 6, r: 3 }); s.slab(x - w / 2 - 3, y - 3, w + 6, 7, R.stone, { r: 2, light: 0.62 }); s.slab(x - w / 2 + 3, y - 10, w - 6, 5, R.gold, { r: 1, light: 0.7 }); };
  if (front) for (const side of [-1, 1]) foot(footX + side * 52, footY + 5, 24); else { foot(footX, footY + 57, 32); }
  s.slab(footX - 13, 3, 26, 21, R.gold, { r: 6, light: 0.66 }); s.slab(footX - 9, 7, 18, 13, R.iron, { r: 3, light: 0.14, edge: 0 }); boltMark(s, footX, 13, 1.1);
});

/** Desenha o portal no canvas dele. `pulse` (0 a 1) acende quando um carro atravessa. */
export function drawPortal(context, kind, time, pulse = 0) {
  const { width, height, footX, footY } = PORTAL_SIZE[kind], front = kind === "front", cy = footY - (front ? 34 : 30), rx = front ? 46 : 13, ry = front ? 46 : 78;
  context.clearRect(0, 0, width, height);
  context.globalAlpha = 0.2 + pulse * 0.3;
  if (front) disc(context, footX, footY + 1, 64, R.cyan[3], 8); else disc(context, footX, footY + 46, 34, R.cyan[3], 12);
  context.globalAlpha = 1;
  context.save();
  if (front) { context.beginPath(); context.rect(0, 0, width, footY); context.clip(); }
  swirl(rx + 1, ry + 1, Math.floor(time * 16) % FRAMES).draw(context, footX - rx - 1, cy - ry - 1);
  if (pulse > 0.05) { context.globalAlpha = Math.min(1, pulse); disc(context, footX, cy, Math.round(rx * (0.3 + pulse * 0.5)), SWIRL[6], Math.round(ry * (0.3 + pulse * 0.5))); disc(context, footX, cy, Math.round(rx * (0.15 + pulse * 0.4)), "#ffffff", Math.round(ry * (0.15 + pulse * 0.4))); context.globalAlpha = 1; }
  sparks(context, footX, cy, time, { amount: 5, radius: front ? 34 : 10 });
  context.restore();
  ringPiece(kind).draw(context, 0, 0);
  // Luzes correndo pelo aro.
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2, x = footX + Math.cos(a) * (rx + 5), y = cy + Math.sin(a) * (ry + 5);
    if (front && y > footY - 16) continue;
    if (pulse > 0.3 || (Math.floor(time * 8) + i) % 4 === 0) { disc(context, x, y, 3, INK); disc(context, x, y, 2, SWIRL[6]); }
  }
  // Raios escapando do anel.
  if (Math.floor(time * 7) % 4 === 0 || pulse > 0.4) {
    const side = Math.floor(time * 3) % 2 ? 1 : -1, x = footX + side * (rx + 8), y = cy + Math.sin(time * 5) * ry * 0.5;
    bolt(context, x, y - 12, x + side * 9, y + 14, Math.floor(time * 7), time, SWIRL[4]);
  }
}
