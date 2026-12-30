// Arte da perseguição aérea: Ampéria ao entardecer ficando para trás, a baía, o mar aberto e a Ilha Elétrica no fim;
// o jogador no drone libertado, a escolta vermelha, o Midas e o painel da batalha.
import { drawArcadeText } from "./arcade-art.js";
import { badge, boltShot, cell, cloudPiece, drawBoom, itemPiece, minePiece, plate, skyPiece, skylinePiece } from "./drone-art.js";
import { rotor as smallRotor, smallPiece } from "./factory-art.js";
import { FIELD, MIDAS_HP } from "./finale-chase-stage.js";
import { coinPiece, drawMidas, drawRide, drawWing, moneyBag } from "./finale-art.js";
import { disc, glow, orb, smoke, sparks } from "./fx.js";
import { t } from "./i18n/index.js";
import { rect, tone } from "./land-art.js";
import { INK, R, clamp, hash, noise, sculpt, solid } from "./sculpt.js";
import { paintIsland } from "./voyage-art.js";

const { w: W, h: H } = FIELD, HORIZON = 236;
/** Onde a cidade acaba e começa o mar (na distância voada). */
const COAST = 7400;
const SEA = ["#1c2a72", "#28449a", "#3a68b8", "#6a8cd0", "#d08cc0", "#ffc8a0"];

const seaPiece = sculpt("chase-sea", W, H - HORIZON, (s) => { for (let y = 0; y < s.height; y += 1) for (let x = 0; x < W; x += 1) { const p = y / s.height, sun = Math.max(0, 1 - Math.abs(x - 470) / (30 + y * 1.1)) * 0.34; s.px(x, y, tone(SEA, 0.62 - p * 0.5 + sun + (noise(x / (12 + p * 34), y / (2 + p * 5), 5) - 0.5) * 0.26)); } });
/** Telhados da cidade que passam embaixo do voo. */
const roofPiece = (seed) => sculpt(`chase-roof:${seed}`, 150, 130, (s) => {
  const ramp = [R.copper, R.teal, R.pink, R.blue, R.purple, R.red][seed % 6], w = 104 + Math.floor(hash(seed, 2) * 30), top = 18 + Math.floor(hash(seed, 3) * 34), x0 = 8;
  s.slab(x0, top, w, 130 - top + 6, ramp, { r: 3, light: 0.5 }); s.shape(x0 + w - 14, top + 3, x0 + w - 1, 130, () => true, () => 0.2, ramp, { out: null }); s.slab(x0 - 4, top - 6, w + 8, 12, ramp, { r: 4, light: 0.86 }); s.slab(x0 - 2, top + 4, w + 4, 3, R.gold, { r: 1, light: 0.6 });
  for (let y = top + 16; y < 126; y += 18) for (let x = x0 + 10; x < x0 + w - 18; x += 17) { const on = hash(x, y, seed) > 0.4; s.slab(x, y, 11, 12, on ? R.gold : R.blue, { r: 2, light: on ? 0.86 : 0.24 }); s.rect(x + 5, y + 1, 1, 10, INK); }
  if (seed % 3 === 0) { s.drum(x0 + 28, top - 26, 11, 20, R.wood, { ry: 4 }); s.poly([[x0 + 14, top - 23], [x0 + 28, top - 36], [x0 + 42, top - 23]], R.red, 0.7); } else if (seed % 3 === 1) { s.limb(x0 + 30, top - 4, 2, x0 + 30, top - 32, 1.4, R.steel); s.ball(x0 + 30, top - 34, 3.4, 3.4, R.red); for (const [dx, dy] of [[-9, -20], [9, -20], [-6, -27], [6, -27]]) s.line(x0 + 30, top + dy, x0 + 30 + dx, top + dy - 1, R.steel[4]); }
  else { s.block(x0 + 20, top - 20, 30, 20, R.steel, { top: 7, r: 3 }); s.ball(x0 + 35, top - 6, 5, 5, R.iron, { shine: false }); }
});
const rocketPiece = sculpt("chase-rocket", 34, 20, (s) => { for (const k of [-1, 1]) s.poly([[4, 10 + k * 3], [0, 10 + k * 9], [13, 10 + k * 4]], R.red, 0.6); s.limb(8, 10, 5, 22, 10, 5, R.gold); s.ball(25, 10, 6.4, 5.4, R.red); s.rect(12, 6, 3, 8, R.purple[3]); });

export function warmChaseArt() { skyPiece("dusk").canvas(); skylinePiece("dusk").canvas(); seaPiece.canvas(); for (let i = 0; i < 6; i += 1) roofPiece(i).canvas(); }

function drawScenery(c, stage, time) {
  const { distance, phase, phaseTime } = stage, away = clamp((distance - COAST * 0.72) / 2600);
  skyPiece("dusk").draw(c, 0, 0);
  for (let i = 0; i < 7; i += 1) { const span = W + 320, x = (((i * 151 - distance * (0.07 + (i % 3) * 0.04)) % span) + span) % span - 160; cloudPiece("dusk", i % 4).draw(c, x, 44 + ((i * 47) % 100), { flip: i % 2 === 1 }); }
  // A cidade ao longe afunda no horizonte quando o mar abre.
  const far = Math.round((distance * 0.12) % W);
  if (away < 1) { c.save(); c.beginPath(); c.rect(0, 0, W, HORIZON); c.clip(); for (const x of [-far, W - far]) skylinePiece("dusk").draw(c, x, 92 + away * 150); c.restore(); }
  seaPiece.draw(c, 0, HORIZON);
  // Ondas correndo, mais rápidas perto da câmera.
  for (let row = 0; row < 11; row += 1) { const p = row / 10, y = HORIZON + 4 + p * p * 112 + p * 6, span = W + 120; for (let i = 0; i < 9 - Math.round(p * 3); i += 1) { const x = (((i * 97 + hash(i, row) * 70 - distance * (0.3 + p * 1.1)) % span) + span) % span - 60, w = 10 + p * 54 * (0.5 + hash(row, i)); rect(c, SEA[1], x, y + 2 + p * 2, w * 1.1, 1 + p * 2); rect(c, i % 3 ? SEA[3] : SEA[5], x + 2, y, w * 0.7, 1 + Math.round(p * 1.6)); } }
  if (phase === "boss" || phase === "bossdown") { const near = phase === "bossdown" ? clamp(phaseTime / 3.4) : 0, seen = clamp((distance - COAST - 4200) / 5200); if (seen > 0) { c.save(); c.beginPath(); c.rect(0, 0, W, HORIZON + 8); c.clip(); paintIsland(c, 640 - seen * 120 - near * 90, HORIZON + 3 + (1 - seen) * 90, time); c.restore(); } }
  const first = Math.floor(distance / 140) - 1;
  for (let i = first; i < first + 7; i += 1) { if (i * 140 + 150 > COAST) break; roofPiece(((i % 6) + 6) % 6).draw(c, i * 140 - distance, H - 88 + Math.floor(hash(i, 6) * 26)); }
}

function drawFoe(c, foe, time) {
  const { type, x, y } = foe, put = (image, dx, dy) => (foe.flash > 0 ? solid(image) : image).draw(c, x - dx, y - dy);
  if (type === "scout" || type === "gunner") { put(smallPiece(type, "foe", ""), 28, 23); for (const k of [-1, 1]) smallRotor(c, x + k * 19, y - 18, time, k + foe.id); if (foe.shootAt < 0.35) glow(c, x, y, 24, R.red[4], 0.7); if (foe.item) glow(c, x, y, 30, R.gold[4], 0.4 + Math.sin(time * 8) * 0.2); }
  else if (type === "mine") { const blink = Math.floor(time * 6) % 2; put(minePiece(blink), 21, 40); if (blink) glow(c, x, y + 3, 20, R.gold[3], 0.4); }
  else if (type === "bag") put(moneyBag, 16, 20);
  else if (type === "rocket") { for (let i = 1; i < 6; i += 1) smoke(c, x - Math.cos(foe.angle) * (10 + i * 8), y - Math.sin(foe.angle) * (10 + i * 8), 3 + i, 0.6 - i * 0.1, R.slate); c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(foe.angle); disc(c, -17, 0, 4 + Math.sin(time * 50), R.gold[4]); (foe.flash > 0 ? solid(rocketPiece) : rocketPiece).draw(c, -17, -10); c.restore(); }
}

function drawBoss(c, stage, time) {
  const { boss, phase, rage } = stage, { x, y, state } = boss, blink = Math.floor(time * 12) % 2;
  if (!["intro", "boss", "bossdown"].includes(phase)) return;
  if (state === "beam" && !boss.fired) { const p = clamp(boss.time / 1.35); c.save(); c.globalAlpha = 0.2 + p * 0.3; rect(c, R.gold[blink ? 5 : 3], 0, boss.beamY + 22 - 24 * p, x - 60, 48 * p + 1); c.restore(); glow(c, x - 66, y + 32, 14 + p * 24, R.gold[4], 0.9); }
  if (state === "ram" && boss.time < 0.9) for (let i = 0; i < 6; i += 1) sculpt("chase-chevron", 20, 30, (s) => s.poly([[14, 1], [18, 5], [8, 15], [18, 25], [14, 29], [1, 15]], R.red, 0.72)).draw(c, 30 + i * 74 - ((time * 160) % 74), y - 9);
  const down = phase === "bossdown", pose = down ? "hurt" : (state === "beam" && boss.time > 0.5) || (state === "coins" && boss.next > 0.3) ? "fire" : "";
  const mood = down ? { scared: true, raised: "both" } : phase === "intro" ? { raised: Math.floor(time * 4) % 2 ? "left" : "" } : boss.flash > 0 ? { scared: true } : state === "rest" ? { talking: true } : { raised: "left" };
  if (state === "ram" && boss.time > 0.9 && boss.time < 1.8) for (let i = 1; i < 6; i += 1) { c.globalAlpha = 0.3 - i * 0.05; disc(c, x + i * 34, y + 8, 40 - i * 4, R.gold[4], 22 - i * 2); } c.globalAlpha = 1;
  drawMidas(c, x, y, time, { pose, worn: down ? 3 : rage, flash: boss.flash > 0, mood, down });
  if (state === "beam" && boss.fired && boss.time < 2.7) {
    const wide = 19 + Math.sin(time * 50) * 2, end = x - 66, by = boss.beamY + 22;
    c.save(); c.translate(0, -22);
    for (const [k, color] of [[1.35, "rgba(255,214,90,.35)"], [1, R.gold[2]], [0.78, R.gold[4]], [0.5, R.gold[5]], [0.24, "#ffffff"]]) rect(c, color, 0, by - wide * k, end, wide * k * 2);
    for (let i = 0; i < 16; i += 1) rect(c, "#ffffff", ((i * 61 - time * 900) % end + end) % end, by + (hash(i, 4) - 0.5) * wide * 1.8, 18, 1);
    c.restore(); glow(c, end, boss.beamY + 6, 38, R.gold[4], 0.9);
  }
  if (down) sparks(c, x, y, time, { amount: 8, radius: 60 });
}

function drawHero(c, stage, time) {
  const { drone, phase } = stage;
  // Dois amigos da fábrica acompanham de longe.
  if (drone.alive) for (const [i, dx, dy] of [[0, -64, -52], [1, -72, 44]]) { const x = drone.x + dx, y = clamp(drone.y + dy, 60, 300); if (x > -20) { c.globalAlpha = 0.92; drawWing(c, x, y, time, i + 1, phase === "bossdown"); c.globalAlpha = 1; } }
  if (!drone.alive || (drone.guard > 0 && drone.guard < 2.4 && Math.floor(time * 16) % 2 && phase !== "bossdown")) return;
  for (let i = 1; i < 5; i += 1) disc(c, drone.x - 14 - i * 9, drone.y + 16 + Math.sin(time * 30 + i) * 1.6, 5 - i, i < 2 ? "#ffffff" : R.cyan[4]);
  drawRide(c, drone.x, drone.y, time, { happy: phase === "bossdown", mood: drone.guard > 0.7 && drone.guard < 1.4 ? "crying" : "idle" });
  if (drone.guard > 2.4) for (let i = 0; i < 40; i += 1) { const a = (i / 40) * 6.283 + time * 2; rect(c, i % 4 ? R.cyan[4] : "#ffffff", drone.x + Math.cos(a) * 38, drone.y - 6 + Math.sin(a) * 38, 2, 2); }
  if (drone.energy === 1 && Math.floor(time * 7) % 3 === 0) smoke(c, drone.x - 14, drone.y - ((time * 20) % 10), 4, 0.6, R.iron);
}

function drawHud(c, stage, time) {
  const { drone, lives, score, boss, phase } = stage;
  plate(c, 6, 6, 206, 28);
  c.save(); c.translate(20, 25); c.scale(0.5, 0.5); drawRide(c, 0, 0, 0); c.restore();
  drawArcadeText(c, `×${lives}`, 38, 21, { size: 11, align: "left", color: "#ffffff" });
  for (let i = 0; i < drone.maxEnergy; i += 1) cell(i < drone.energy && !(drone.energy === 1 && Math.floor(time * 5) % 2)).draw(c, 66 + i * 13, 11);
  badge("bolt").draw(c, 140, 11); drawArcadeText(c, String(drone.power), 160, 21, { size: 11, align: "left", color: "#ffd35a" });
  badge("wave").draw(c, 174, 11); drawArcadeText(c, String(drone.pulses), 194, 21, { size: 11, align: "left", color: drone.pulses ? "#7cf6ff" : "#8f9ac0" });
  plate(c, W - 100, 6, 94, 28); drawArcadeText(c, String(score).padStart(6, "0"), W - 14, 21, { size: 14, align: "right", color: "#ffffff" });
  if (phase !== "boss" && phase !== "bossdown") return;
  const x = 170, y = H - 18, w = 300, fill = Math.round(w * (boss.hp / MIDAS_HP));
  drawArcadeText(c, t("campaign.midasName"), W / 2, y - 9, { size: 10, color: "#ffe676" });
  rect(c, INK, x - 3, y - 2, w + 6, 14); rect(c, R.gold[2], x - 2, y - 1, w + 4, 12); rect(c, R.red[0], x, y + 1, w, 8); rect(c, R.gold[2], x, y + 1, fill, 8); rect(c, R.gold[4], x, y + 1, fill, 3); rect(c, "#ffffff", x, y + 1, fill, 1);
  for (const k of [0.34, 0.68]) rect(c, INK, x + w * k, y + 1, 2, 8);
}

const TONES = { stage: "#ffd35a", escort: "#ff9cc0", boss: "#ffd35a", angry: "#ff8264", fury: "#ff5a6e", bossdown: "#b8f078", lost: "#ff8264" };
function drawBanner(c, { banner: { key, time: age } }) {
  if (age > 2.4) return;
  const enter = clamp(age / 0.18), leave = clamp((2.4 - age) / 0.25), band = Math.round(58 * enter), mid = 146;
  c.save(); c.globalAlpha = Math.min(enter, leave); rect(c, "rgba(12,5,28,.82)", 0, mid - band / 2, W, band); for (const y of [mid - band / 2, mid + band / 2 - 2]) rect(c, TONES[key], 0, y, W, 2);
  drawArcadeText(c, t(`campaign.chaseBanner.${key}`), W / 2, mid - 7, { size: 20, color: Math.floor(age * 6) % 2 ? "#ffffff" : TONES[key] }); drawArcadeText(c, t(`campaign.chaseBannerSub.${key}`), W / 2, mid + 16, { size: 9, color: "#e8d8ff" }); c.restore();
}

/** Um quadro inteiro da perseguição. */
export function drawChaseFrame(c, stage, time, { reducedMotion = false } = {}) {
  c.imageSmoothingEnabled = false;
  c.save();
  if (stage.shake > 0 && !reducedMotion) c.translate(Math.round(Math.sin(time * 70) * 3), Math.round(Math.cos(time * 60) * 2));
  drawScenery(c, stage, reducedMotion ? 0 : time);
  for (const item of stage.items) { glow(c, item.x, item.y, 22, R.gold[4], 0.3); itemPiece(item.type).draw(c, item.x - 16, item.y - 16); }
  drawBoss(c, stage, time);
  for (const foe of stage.foes) drawFoe(c, foe, time);
  drawHero(c, stage, time);
  for (const shot of stage.shots) boltShot(shot.power).draw(c, shot.x - 13, shot.y - 6);
  for (const bullet of stage.bullets) if (bullet.kind === "coin") { disc(c, bullet.x, bullet.y, 9, "rgba(255,90,60,.35)"); coinPiece(Math.floor(time * 10 + bullet.id) % 4).draw(c, bullet.x - 8, bullet.y - 8); } else { disc(c, bullet.x, bullet.y, 8, "rgba(255,98,164,.4)"); orb(c, bullet.x, bullet.y, 5, R.pink); disc(c, bullet.x, bullet.y, 2, "#ffffff"); }
  for (const entry of stage.booms) drawBoom(c, entry);
  if (stage.wave) { const p = stage.wave.age / 0.6, r = 30 + p * 620; c.save(); c.globalAlpha = 1 - p; for (const [k, color] of [[1, R.cyan[3]], [0.96, "#ffffff"], [0.9, R.cyan[4]]]) { c.strokeStyle = color; c.lineWidth = 5; c.beginPath(); c.arc(stage.wave.x, stage.wave.y, r * k, 0, 7); c.stroke(); } c.restore(); }
  for (const entry of stage.popups) drawArcadeText(c, t(entry.key), entry.x, entry.y - entry.age * 24, { size: 10, color: entry.color });
  c.restore();
  drawHud(c, stage, time);
  drawBanner(c, stage);
}
