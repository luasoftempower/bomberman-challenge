// Arte da luta contra o Titã Krant na praia do Kraken: o robô no mar, os punhos na areia, o raio dos olhos,
// os mísseis, as ondas de choque e o canhão do peito.
import { TILE_SIZE } from "../shared/constants.js";
import { boom, burst, crackle, disc, fallShadow, glow, impact, orb, smoke, warnTile } from "./fx.js";
import { drawTitan, drawTitanFist, drawTitanFoam } from "./finale-art.js";
import { rect } from "./land-art.js";
import { drawKrakenStatic, drawKrakenWater } from "./kraken-art.js";
import { CANNON_SECONDS, EYES_FIRE, FIST_HOVER, FIST_LOCK, MISSILE_FALL, REBOOT_SECONDS } from "./finale-titan-stage.js";
import { INK, R, castShadow, clamp, hash, sculpt } from "./sculpt.js";

const T = TILE_SIZE, WATER = 188, SHORE = 200, BOTTOM = 400;

const missilePiece = sculpt("titan-missile", 26, 52, (s) => {
  for (const k of [-1, 1]) s.poly([[13 + k * 6, 8], [13 + k * 12, 0], [13 + k * 11, 18], [13 + k * 6, 22]], R.red, 0.6); s.drum(13, 8, 7, 28, R.purple, { ry: 2.6 }); s.shape(5, 34, 21, 51, (x, y) => ((x - 13) / 7.4) ** 2 + ((y - 34) / 16) ** 2 <= 1, (x) => 0.9 - (x - 5) / 24, R.gold); s.slab(6, 18, 14, 5, R.gold, { r: 1 });
});
const wavePiece = (frame) => sculpt(`titan-wave:${frame}`, T, 44, (s) => {
  s.shape(0, 0, T, 44, (x, y) => y > 16 + Math.sin((x + frame * 10) * 0.157) * 5 && y < 40, (x, y) => 0.95 - (y - 10) / 40 + Math.sin((x + frame * 10) * 0.3) * 0.08, R.pink, { out: null });
  for (let x = 0; x < T; x += 1) { const y = Math.round(16 + Math.sin((x + frame * 10) * 0.157) * 5); s.rect(x, y - 1, 1, 3, "#ffffff").rect(x, y + 2, 1, 2, R.pink[5]); if (hash(x, frame) > 0.8) s.rect(x, y - 5 - hash(frame, x) * 7, 2, 2, R.gold[4]); }
});

export const paintStatic = (context, grid, columns, rows) => drawKrakenStatic(context, grid, columns, rows);

export function drawFloor(context, stage, time) {
  drawKrakenWater(context, 13, 5, time);
  const { fists, missiles, eyes, quake } = stage;
  for (const fist of fists) {
    const x = (fist.x + 0.5) * T, y = (fist.y + 1) * T;
    if (fist.state === "hover" && fist.time >= 0) { const p = clamp(fist.time / (FIST_HOVER + FIST_LOCK)); for (let dy = 0; dy < 2; dy += 1) for (let dx = -1; dx < 2; dx += 1) warnTile(context, { x: fist.x + dx, y: fist.y + dy }, p, time, "255,96,74"); castShadow(context, x, y, 30 + p * 26, 14 + p * 14, 0.25 + p * 0.25); }
    if (fist.state === "stuck") { castShadow(context, x, y + 30, 60, 15, 0.4); for (let i = 0; i < 9; i += 1) { const a = i * 0.7; let px = x, py = y + 22; for (let k = 0; k < 5; k += 1) { px += Math.cos(a + hash(i, k) - 0.5) * 15; py += Math.sin(a + hash(k, i) - 0.5) * 8; rect(context, INK, px - 3, py, 7, 2); } } }
  }
  for (const missile of missiles) if (missile.set && !missile.landed) { const p = clamp(missile.time / MISSILE_FALL); warnTile(context, missile, p, time, "255,150,60"); fallShadow(context, (missile.x + 0.5) * T, (missile.y + 0.5) * T + 8, p); }
  if (eyes && eyes.time < eyes.warn) for (const x of eyes.columns) for (let y = 5; y < 10; y += 1) warnTile(context, { x, y }, clamp(eyes.time / eyes.warn), time, stage.act === "doom" ? "255,98,196" : "255,90,80");
  if (quake) for (const wave of quake.waves) {
    // O vão por onde passar fica marcado em verde desde o aviso.
    const early = wave.row < 5 && quake.time > wave.start - 0.9;
    if (early || (wave.row >= 5 && wave.row < 10)) for (let x = wave.gap - 1; x <= wave.gap + 1; x += 1) for (let y = Math.max(5, Math.floor(wave.row)); y < 10; y += 1) rect(context, Math.floor(time * 6 + y) % 2 ? "rgba(124,255,176,.34)" : "rgba(124,255,176,.2)", x * T + 2, y * T + 2, T - 4, T - 4);
  }
}

const reach = (fist, shoulder) => {
  // Onde o punho está agora: pairando, caindo, preso ou voltando.
  const tx = (fist.x + 0.5) * T, ty = (fist.y + 2) * T - 2, rest = { x: shoulder.x + fist.side * 6, y: WATER + 2 };
  if (fist.state === "stuck") return { x: tx, y: ty };
  if (fist.state === "lift") { const p = clamp(fist.time / 0.7), k = p * p * (3 - 2 * p); return { x: tx + (rest.x - tx) * k, y: ty + (rest.y - ty) * k - Math.sin(p * Math.PI) * 50 }; }
  const hover = { x: tx, y: ty - 108 }, up = clamp((fist.time + 0.1) / 0.45), fall = clamp((fist.time - (FIST_HOVER + FIST_LOCK) * 0.92) / ((FIST_HOVER + FIST_LOCK) * 0.08));
  return { x: rest.x + (hover.x - rest.x) * up, y: rest.y + (hover.y - rest.y) * up + (ty - hover.y) * fall * fall };
};

export function drawEntities(context, stage, time, { heroY = 0, drawHero = () => {}, drawFront = () => {} } = {}) {
  const { act, actTime, eyes, fists, missiles, quake, hurt } = stage;
  const mode = act === "break" ? "off" : act === "reboot" ? (Math.floor(time * 10) % 2 && actTime < REBOOT_SECONDS * 0.6 ? "off" : "doom") : act === "doom" || act === "cannon" ? "doom" : "on";
  const firing = eyes && eyes.time >= eyes.warn && eyes.time < eyes.warn + EYES_FIRE, charge = act === "cannon" ? clamp(actTime / CANNON_SECONDS) : 0;
  const slump = act === "break" ? clamp(actTime / 1.2) * 24 : act === "reboot" ? 24 * (1 - clamp(actTime / 1)) : 0;
  const at = drawTitan(context, 260, WATER, time, {
    tall: 94 - slump, mode, lean: stage.lean, hurt: hurt > 0, charge, eyes: firing ? 1.4 : eyes ? clamp(eyes.time / eyes.warn) : 0, mouth: act === "doom" || act === "cannon" || hurt > 0 || fists.length > 0,
    rider: act === "break" ? { scared: true, raised: "both" } : hurt > 0 ? { scared: true } : { cheer: false, raised: Math.floor(time) % 3 === 0 ? "left" : "", talking: true },
  });
  drawTitanFoam(context, 260 + stage.lean * 5, WATER, time);
  if (act === "break") for (let i = 0; i < 6; i += 1) { smoke(context, 150 + i * 44, 130 - ((time * 40 + i * 23) % 80), 9 + (i % 3) * 3, 0.6, R.iron); const p = (time * 0.9 + hash(i, 8)) % 1; boom(context, 130 + hash(i, Math.floor(time * 0.9 + hash(i, 8))) * 260, 70 + hash(Math.floor(time), i) * 90, p, 20); }
  if (act === "reboot") crackle(context, at.core.x, at.core.y, time, 14, 90, [R.pink[3], R.pink[5]]);
  // Braços parados do lado do corpo.
  for (const side of [-1, 1]) if (!fists.some((fist) => fist.side === side)) { const shoulder = at.shoulders[side < 0 ? 0 : 1]; drawTitanFist(context, shoulder, shoulder.x + side * 8, WATER + 10 + Math.sin(time * 1.8 + side) * 4 + slump * 0.6, time, { mode }); drawTitanFoam(context, shoulder.x + side * 8, WATER + 6, time + side, 56); }
  const cast = [{ y: heroY, draw: drawHero }];
  for (const fist of fists) if (fist.state === "stuck") cast.push({ y: (fist.y + 1.9) * T, draw: () => {
    drawTitanFist(context, at.shoulders[fist.side < 0 ? 0 : 1], (fist.x + 0.5) * T, (fist.y + 2) * T - 2, time, { mode, stuck: act === "fight" });
    impact(context, (fist.x + 0.5) * T, (fist.y + 1.6) * T, clamp(fist.time / 0.4), 84); if (fist.time < 0.7) burst(context, (fist.x + 0.5) * T, (fist.y + 1.5) * T, fist.time / 0.7, [R.sand, R.sand, R.stone], { seed: fist.id, count: 14, spread: 76, rise: 34 });
    if (act === "fight") glow(context, (fist.x + 0.5) * T - 4, (fist.y + 2) * T - 47, 22, R.red[4], 0.5 + Math.sin(time * 9) * 0.3);
  } });
  for (const actor of cast.sort((a, b) => a.y - b.y)) actor.draw();
  drawFront();
  if (quake) for (const wave of quake.waves) if (wave.row >= 4.4 && wave.row < 10.6) for (let x = 1; x < 12; x += 1) if (Math.abs(x - wave.gap) > 1) wavePiece(Math.floor(time * 12) % 4).draw(context, x * T, Math.floor(wave.row * 8) * 5 - 6);
  for (const missile of missiles) if (missile.set) {
    const x = (missile.x + 0.5) * T, y = (missile.y + 0.5) * T;
    if (missile.landed) { const p = (missile.time - MISSILE_FALL) / 0.5; boom(context, x, y, p, 24); burst(context, x, y, p, [R.sand, R.gold, R.iron], { seed: missile.id, count: 7, spread: 30 }); }
    else { const p = missile.time / MISSILE_FALL, my = y + 12 - (1 - p) * 430; missilePiece.draw(context, x - 13, my - 48); for (let i = 0; i < 4; i += 1) disc(context, x + Math.sin(time * 30 + i) * 2, my - 50 - i * 8, 6 - i, [R.white[5], R.gold[4], R.copper[4], R.slate[4]][i]); }
  }
  for (const fist of fists) if (fist.state !== "stuck") { const shoulder = at.shoulders[fist.side < 0 ? 0 : 1], { x, y } = reach(fist, shoulder); drawTitanFist(context, shoulder, x, y, time, { mode, hurt: fist.hit && Math.floor(time * 18) % 2 === 0 }); if (fist.hit) crackle(context, x, y - 40, time, 9, 46); }
  if (firing) {
    const ramp = act === "doom" ? R.pink : R.red, wide = 14 + Math.sin(time * 50) * 2;
    eyes.columns.forEach((column, i) => {
      const x = (column + 0.5) * T, from = at.eyes[i % 2];
      context.save(); context.globalAlpha = 0.5; context.strokeStyle = ramp[4]; context.lineWidth = 5; context.beginPath(); context.moveTo(from.x, from.y); context.lineTo(x, SHORE); context.stroke(); context.restore();
      for (const [k, color] of [[1.3, "rgba(255,120,130,.34)"], [1, ramp[2]], [0.76, ramp[3]], [0.46, ramp[5]], [0.2, "#ffffff"]]) rect(context, color, x - wide * k, SHORE, wide * k * 2, BOTTOM - SHORE);
      for (let y = 220; y < BOTTOM; y += 45) disc(context, x + Math.sin(time * 40 + y) * 10, y, 3, R.gold[5]);
    });
  }
  if (act === "cannon") {
    const { x, y } = at.core, p = charge;
    for (let i = 0; i < 26; i += 1) { const q = (time * 1.2 + hash(i, 2)) % 1, a = hash(i, 3) * 6.283, r = (1 - q) * 210; disc(context, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 1 + q * 3, i % 3 ? R.pink[4] : "#ffffff"); }
    orb(context, x, y, 12 + p * 44 + Math.sin(time * 40) * 2, R.pink); disc(context, x, y, 5 + p * 28, "#ffffff"); glow(context, x, y, 60 + p * 130, R.pink[4], 0.9);
  }
}

export function drawAmbience(context, width, height, time, stage) {
  const { act, actTime } = stage;
  const alpha = act === "cannon" ? 0.1 + clamp(actTime / CANNON_SECONDS) ** 3 * 0.75 : act === "doom" ? 0.07 + Math.sin(time * 3) * 0.03 : 0;
  if (alpha > 0) rect(context, act === "cannon" ? `rgba(255,210,244,${alpha})` : `rgba(255,30,110,${alpha})`, 0, 0, width, height);
}
export const TITAN_ART = { paintStatic, drawFloor, drawEntities, drawAmbience };
