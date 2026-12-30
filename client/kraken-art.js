// Arte da luta contra o Kraken Voltaico, desenhada em pixels "grossos" no canvas.
// Mar animado na metade de cima, praia na de baixo, a cabeça do Kraken no mar,
// os tentáculos (erguidos, golpeando, caídos e recolhendo), tinta e ondas.
import { TILE_SIZE, VOID, WALL } from "../shared/constants.js";
import { PIXEL_ICONS } from "./components/pixel-icons.js";
import { disc, iconPiece, orb, smoke, sparks, tube, warnTile } from "./fx.js";
import { questMark } from "./people.js";
import { boulder, dirtFloor, floor, place, waterFrame } from "./props.js";
import { INK, R, castShadow, sculpt, solid } from "./sculpt.js";

const T = TILE_SIZE;
const OUTLINE = INK;

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

function hash(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Elipse cheia desenhada em faixas de pixel. */
export function pixelEllipse(context, cx, cy, rx, ry, color, step = 1) {
  if (rx <= 0 || ry <= 0) return;
  context.fillStyle = color;
  for (let dy = -ry; dy < ry; dy += step) {
    const mid = dy + step / 2;
    const half = rx * Math.sqrt(Math.max(0, 1 - (mid * mid) / (ry * ry)));
    if (half < 0.5) continue;
    context.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.max(1, Math.round(half * 2)), step);
  }
}

// ---------------------------------------------------------------- Praia (camada estática)

const BEACH = dirtFloor(R.sand, { seed: 6, light: 0.62, pebbles: 0.5, ripple: 0.12 });
const SHORE_ROCK = ["#1c1c40", "#2e3260", "#465080", "#6474a0", "#94a6c4", "#d6e4ea"];
const shoreRock = (variant) => boulder(`shore:${variant}`, SHORE_ROCK, { seed: 60 + variant * 4, moss: variant % 2 ? null : ["#0f3a44", "#16595a", "#1f7a6a", "#38a07c", "#70c890", "#b8f0b0"], crystal: variant === 1 ? R.cyan : null, size: variant === 3 ? 0.86 : 1 });
const shells = (kind) => sculpt(`shore-detail:${kind}`, 24, 22, (s) => {
  if (kind === 0) { const p = []; for (let i = 0; i < 10; i += 1) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4 : 10; p.push([12 + Math.cos(a) * r, 11 + Math.sin(a) * r]); } s.poly(p, R.red, (x, y) => 0.9 - (x + y) / 60); for (const [x, y] of [[12, 6], [8, 10], [16, 10], [10, 15], [14, 15], [12, 11]]) s.px(x, y, R.red[5]); }
  else if (kind === 1) { s.shape(3, 3, 21, 18, (x, y) => ((x - 12) / 9) ** 2 + ((y - 17) / 13) ** 2 <= 1 && y < 17, (x) => 0.95 - (x - 3) / 40, R.cream); for (const dx of [-5, -2, 2, 5]) s.line(12 + dx * 0.3, 16, 12 + dx, 6, R.cream[1]); s.rect(9, 16, 6, 3, R.cream[2]); }
  else { s.limb(3, 17, 1.6, 20, 12, 1.4, R.bark); s.limb(12, 14, 1.2, 15, 7, 1, R.bark); }
});

export function drawKrakenStatic(context, grid, columns, rows) {
  let first = rows;
  for (let y = 0; y < rows; y += 1) if (grid[y * columns + 1] !== VOID) first = Math.min(first, y);
  const shore = first * T;
  // Areia molhada e escura perto do mar, com a linha da maré ondulada; ondulações do vento mais acima.
  floor(context, columns * T, rows * T, (x, y) => {
    if (y < shore) return null;
    const edge = y - shore + Math.sin(x * 0.045) * 4 + Math.sin(x * 0.11 + 2) * 2.5;
    if (edge < 13) return ["#6a4a58", "#80604f", "#8c6c58"][Math.floor(hash(x >> 2, y >> 1) * 2.2)];
    if (edge < 15) return R.sand[5];
    return edge < 24 ? R.sand[(x + y) % 5 ? 1 : 2] : BEACH(x, y);
  }, "kraken-beach");
  for (let y = first + 1; y < rows - 1; y += 1) for (let x = 1; x < columns - 1; x += 1) { const roll = hash(x * 13 + 1, y * 17 + 3); if (roll > 0.8) shells(Math.floor(roll * 97) % 3).draw(context, x * T + 8, y * T + 12); }
  const each = (paint) => { for (let y = first; y < rows; y += 1) for (let x = 0; x < columns; x += 1) if (grid[y * columns + x] === WALL) paint(x * T, y * T, x, y); };
  each((left, top) => castShadow(context, left + 24, top + 35, 23, 7, 0.34));
  each((left, top, x, y) => place(context, shoreRock(Math.floor(hash(x * 3, y * 5) * 4)), left, top));
  // A fileira de baixo ganha uma segunda linha de pedras, fechando a praia.
  for (let x = 0; x < columns - 1; x += 1) shoreRock((x * 7) % 4).draw(context, x * T + 16, rows * T - 54);
}

// ---------------------------------------------------------------- Mar animado

const STORM = ["#071640", "#0b2660", "#103c82", "#1a5ca4", "#3a90cc", "#b4f0ff"];
export function drawKrakenWater(context, columns, waterRows, time) {
  const width = columns * T, height = waterRows * T, frame = Math.floor(time * 7) % 8;
  waterFrame(width, height, frame, { ramp: STORM, seed: 9, light: 0.4, scale: 1.5 }).draw(context, 0, 0);
  // O fundo do mar escurece para cima.
  for (let i = 0; i < 6; i += 1) px(context, "rgba(5,8,44,.13)", 0, 0, width, height - 40 - i * 26);
  // Cristas das ondas correndo de lado, maiores perto da praia.
  for (let row = 0; row < 7; row += 1) {
    const y = 20 + row * (height - 40) / 7, dir = row % 2 ? 1 : -1, size = 14 + row * 3;
    for (let i = 0; i < 5; i += 1) {
      const span = width + 80, x = ((i * 121 + row * 47 + time * (9 + row * 2) * dir) % span + span) % span - 40, wobble = Math.sin(time * 2 + i + row) * 2;
      sculpt(`wave-crest:${size}`, size * 2, 8, (s) => { for (let k = 0; k < size * 2; k += 1) { const h = Math.sin((k / (size * 2)) * Math.PI), top = 6 - h * 5; s.px(k, top, h > 0.5 ? "#e8fbff" : STORM[4]).px(k, top + 1, STORM[4]); if (h > 0.6) s.px(k, top + 2, STORM[3]); } }).draw(context, x, y + wobble);
    }
  }
  // Brilhos elétricos na água.
  for (let i = 0; i < 6; i += 1) {
    const beat = time * 0.7 + i * 0.37, phase = beat % 1;
    if (phase < 0.25) sparks(context, hash(i, Math.floor(beat)) * width, 14 + hash(i + 9, Math.floor(beat)) * (height - 40), time + i, { amount: 1, radius: 3, color: R.cyan[3] });
  }
  // Espuma batendo na areia, em duas camadas.
  for (let x = 0; x < width; x += 2) {
    const swell = Math.sin(time * 2.2 + x * 0.05) * 3 + Math.sin(time * 1.3 + x * 0.11) * 2, y = height - 6 + swell;
    px(context, "rgba(120,210,240,.55)", x, y - 5 - Math.sin(x * 0.2 + time) * 1.5, 2, 2); px(context, "#eefcff", x, y, 2, 3); px(context, "rgba(90,60,80,.3)", x, y + 3, 2, 3);
    if (hash(x >> 2, Math.floor(time * 3)) > 0.8) px(context, "#ffffff", x, y + 4, 2, 1);
  }
}

// ---------------------------------------------------------------- Cabeça do Kraken

// A cor do Kraken esquenta conforme ele se enfurece.
const BODY = [
  { ramp: ["#260c52", "#451a84", "#6a2cb4", "#924ade", "#bf80f8", "#ecd0ff"], spot: R.cyan },
  { ramp: ["#3a0a50", "#641878", "#942c9c", "#c44cc0", "#ec84dc", "#ffd4f4"], spot: R.gold },
  { ramp: ["#480a34", "#7c1644", "#b42a56", "#e44c6c", "#ff8c8c", "#ffd6c4"], spot: R.gold },
];
export const palette = (view) => BODY[view?.rage || 0];
const HEAD_X = 90, HEAD_Y = 100;
/** Manto do Kraken: cúpula inchada com barbatanas, sobrancelhas de couro, manchas e cicatrizes. */
const mantle = (rage) => sculpt(`kraken-head:${rage}`, 180, 190, (s) => {
  const { ramp } = BODY[rage], cx = HEAD_X, cy = HEAD_Y;
  for (const side of [-1, 1]) {
    s.poly([[cx + side * 30, cy - 52], [cx + side * 62, cy - 76], [cx + side * 78, cy - 50], [cx + side * 68, cy - 22], [cx + side * 44, cy - 18]], ramp, (x, y) => (side < 0 ? 0.7 : 0.46) - (y - cy + 76) / 200);
    for (const [a, b] of [[62, -70], [73, -48], [66, -27]]) s.line(cx + side * 42, cy - 34, cx + side * a, cy + b, ramp[1]);
  }
  s.shape(cx - 62, cy - 84, cx + 62, cy + 60, (x, y) => {
    const v = (y - cy + 84) / 144, half = v < 0.52 ? 58 * Math.sqrt(1 - ((0.52 - v) / 0.52) ** 2.3) : 58 - (v - 0.52) * 22 + Math.sin(v * 26) * 1.4;
    return Math.abs(x - cx) <= half;
  }, (x, y) => {
    const nx = (x - cx) / 62, ny = (y - cy + 14) / 74;
    return 0.42 + 0.56 * (-nx * 0.5 - ny * 0.62 + Math.sqrt(Math.max(0, 1 - nx * nx * 0.9 - ny * ny * 0.8)) * 0.5);
  }, ramp, { grain: 0.09, seed: 5 });
  // Rugas do manto e pintas de couro.
  for (const [a, b, c, d] of [[-34, -52, -44, -20], [30, -58, 42, -24], [-8, -78, -12, -52], [14, -76, 18, -50]]) s.path([[cx + a, cy + b], [cx + (a + c) / 2 + (a < 0 ? -4 : 4), cy + (b + d) / 2], [cx + c, cy + d]], ramp[1]);
  for (let i = 0; i < 26; i += 1) { const a = hash(i, 5) * Math.PI * 2, r = hash(i, 6), x = cx + Math.cos(a) * r * 48, y = cy - 22 + Math.sin(a) * r * 50; s.ball(x, y, 1.6 + hash(i, 7) * 1.6, 1.6, ramp, { out: null, shine: false, bias: 0.22 }); }
  // Cavidade dos olhos, pálpebras e a boca com bico.
  for (const side of [-1, 1]) { s.ball(cx + side * 24, cy + 9, 20, 17, ramp, { bias: -0.26, shine: false, out: ramp[0] }); s.limb(cx + side * 8, cy + (rage ? 3 : -3), 5, cx + side * 42, cy - 9, 5.6, ramp, { bias: 0.12, out: ramp[0] }); }
  s.ball(cx, cy + 36, 13, 9, R.iron, { shine: false, bias: -0.2 }); s.poly([[cx - 9, cy + 31], [cx + 9, cy + 31], [cx, cy + 42]], R.brass, (x) => 0.8 - (x - cx + 9) / 40); s.poly([[cx - 6, cy + 43], [cx + 6, cy + 43], [cx, cy + 36]], R.brass, 0.42);
});
const headSpots = (rage) => sculpt(`kraken-spots:${rage}`, 180, 190, (s) => {
  for (const [sx, sy, r] of [[-30, -34, 5.4], [26, -44, 4.4], [40, -18, 5], [-6, -62, 5], [8, -28, 3.6], [-46, -14, 3.6], [-16, -48, 3]]) { s.ball(HEAD_X + sx, HEAD_Y + sy, r + 1.4, r + 1.2, BODY[rage].spot, { out: BODY[rage].ramp[0] }); }
});
const krakenEye = () => sculpt("kraken-eye", 34, 30, (s) => { s.ball(17, 15, 14, 12, R.gold); s.shape(3, 3, 31, 27, (x, y) => ((x - 17) / 14) ** 2 + ((y - 15) / 12) ** 2 <= 1 && y < 7, () => 0.16, R.copper, { out: null }); });

export function drawHead(context, view, time, focus, waterLine) {
  const { head } = view, rage = view.rage || 0, { ramp } = palette(view);
  const flash = head.hurt > 0 && Math.floor(head.hurt * 16) % 2 === 0;
  const sinkOffset = head.sink * 110 + (1 - head.rise) * 90, bob = Math.sin(time * 1.6) * 3;
  const cx = head.x, cy = head.y + bob + sinkOffset;
  // A cabeça corta a água numa linha própria: ao afundar ou subir, some nela.
  const surface = Math.min(waterLine - 6, head.y + 30 + bob);
  context.save();
  context.beginPath();
  context.rect(0, 0, context.canvas.width, surface);
  context.clip();
  // Braços curtos acenando ao lado da cabeça.
  for (const side of [-1, 1]) {
    const points = Array.from({ length: 14 }, (_, i) => { const p = i / 13; return { x: cx + side * (54 + p * 34) + Math.sin(time * 2.4 + p * 4 + side) * 8 * p, y: cy + 30 - p * 46 + Math.cos(time * 2 + p * 3) * 5 * p }; });
    tube(context, points, (i) => 10 - (i / 13) * 6.4, ramp, { flash });
    for (let i = 2; i < 13; i += 3) disc(context, points[i].x + side * 2, points[i].y + 2, 2, "#ffd6ee");
  }
  const x0 = cx - HEAD_X, y0 = cy - HEAD_Y;
  (flash ? solid(mantle(rage)) : mantle(rage)).draw(context, x0, y0);
  if (!flash) { context.globalAlpha = 0.62 + Math.sin(time * 5) * 0.38; headSpots(rage).draw(context, x0, y0); context.globalAlpha = 1; }
  // Olhos que seguem o jogador e piscam.
  const angry = head.attack > 0 || rage > 0, shut = !angry && time % 4.2 < 0.14;
  for (const side of [-1, 1]) {
    const ex = cx + side * 24, ey = cy + 9;
    if (shut) { px(context, OUTLINE, ex - 13, ey + 1, 26, 2); continue; }
    krakenEye().draw(context, ex - 17, ey - 15);
    const lookX = focus ? Math.max(-6, Math.min(6, (focus.x - ex) / 24)) : 0, lookY = focus ? Math.max(-3, Math.min(4, (focus.y - ey) / 46)) : 0;
    disc(context, ex + lookX, ey + lookY, angry ? 3 : 4, OUTLINE, 8); px(context, "#ffffff", ex + lookX - 2, ey + lookY - 5, 2, 3);
    // Pálpebra brava.
    if (angry) for (let i = 0; i < 28; i += 1) { const fall = side < 0 ? i * 0.34 : (27 - i) * 0.34; px(context, ramp[2], ex - 14 + i, ey - 14, 1, 4 + fall); px(context, OUTLINE, ex - 14 + i, ey - 10 + fall, 1, 2); }
  }
  context.restore();
  // Anel de espuma onde a cabeça corta a água.
  if (head.sink < 0.95) {
    const spread = 66 + Math.sin(time * 3) * 4;
    for (let i = -spread; i < spread; i += 2) { const lift = Math.sin(time * 5 + i * 0.2) * 1.6 + (1 - (i / spread) ** 2) * 4; px(context, "#eefcff", cx + i, surface + lift - 3, 2, 3); px(context, "rgba(120,220,250,.6)", cx + i, surface + lift, 2, 2); if (hash(i + 90, Math.floor(time * 4)) > 0.8) px(context, "#ffffff", cx + i, surface + lift - 6, 2, 2); }
  }
  // Bolhas subindo enquanto ele afunda.
  if (head.sink > 0 && head.sink < 1) for (let i = 0; i < 12; i += 1) { const p = (time * 1.4 + i * 0.13) % 1; orb(context, cx - 50 + hash(i, 3) * 100, surface - p * 40, 2 + (i % 3), R.water); }
}

// ---------------------------------------------------------------- Tentáculos

function pathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return total;
}

/** Pontos igualmente espaçados ao longo de `points`, até a distância `limit`. */
function sample(points, spacing, limit = Infinity) {
  const result = [{ ...points[0] }];
  let carried = 0;
  let walked = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1], b = points[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    let along = spacing - carried;
    while (along <= length) {
      if (walked + along > limit) return result;
      result.push({ x: a.x + (b.x - a.x) * (along / length), y: a.y + (b.y - a.y) * (along / length) });
      along += spacing;
    }
    carried = length - (along - spacing);
    walked += length;
    if (walked > limit) break;
  }
  return result;
}

function resample(points, count) {
  const total = pathLength(points);
  const spaced = sample(points, Math.max(1, total / (count - 1)));
  while (spaced.length < count) spaced.push({ ...points[points.length - 1] });
  return spaced.slice(0, count);
}

function raisedPose(tentacle, time, height) {
  const { anchor, side } = tentacle;
  const points = [];
  for (let i = 0; i <= 10; i += 1) {
    const s = i / 10;
    points.push({
      x: anchor.x + Math.sin(time * 4 + s * 3 + tentacle.id) * 10 * s - side * 16 * s * s,
      y: anchor.y - height * s,
    });
  }
  return points;
}

const easeOut = (p) => 1 - (1 - p) * (1 - p);

export function drawTentacleBody(context, points, { colors, outline, flash, time, id, thick = 16 }) {
  if (points.length < 2) return;
  const count = points.length, radius = (i) => thick - (thick - 4) * (i / (count - 1));
  // Sombra no chão, um pouco abaixo do braço.
  for (let i = 0; i < count; i += 2) disc(context, points[i].x + 5, points[i].y + 8, radius(i), "rgba(30,10,50,.1)", radius(i) * 0.7);
  tube(context, points, radius, colors.ramp, { outline, flash });
  if (flash) return;
  // Ventosas em fila dupla ao longo do braço.
  let run = 0;
  for (let i = 2; i < count - 1; i += 1) {
    const a = points[i - 1], b = points[i + 1], length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    run += length / 2;
    if (run < Math.max(9, radius(i) * 0.95)) continue;
    run = 0;
    const nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length, side = ny > 0 || (ny === 0 && nx > 0) ? 1 : -1, offset = radius(i) * 0.5 * side, size = Math.max(1.4, radius(i) * 0.27);
    disc(context, points[i].x + nx * offset, points[i].y + ny * offset, size + 1, colors.ramp[0]); disc(context, points[i].x + nx * offset, points[i].y + ny * offset, size, "#ffd6ee"); if (size > 2.4) disc(context, points[i].x + nx * offset, points[i].y + ny * offset, 1, colors.ramp[2]);
  }
  // Faíscas elétricas na ponta.
  const tip = points[count - 1];
  if (Math.floor(time * 10 + id) % 3 === 0) sparks(context, tip.x, tip.y, time + id, { amount: 3, radius: 7, color: R.cyan[3] });
}

function drawTileWarning(context, tiles, progress, time, color = "255,64,96") {
  for (const tile of tiles) warnTile(context, tile, progress, time, color);
  if (tiles.length) { const tile = tiles[Math.min(tiles.length - 1, 1)]; questMark(context, tile.x * T + T / 2, tile.y * T + 34, time); }
}

function tentaclePose(tentacle, time) {
  const progress = Math.min(1, tentacle.time / tentacle.duration);
  const laid = tentacle.path;
  const total = pathLength(laid);
  if (tentacle.state === "warn") return raisedPose(tentacle, time, 30 + 80 * easeOut(progress));
  if (tentacle.state === "strike") {
    if (tentacle.kind === "sweep") {
      const lead = pathLength(laid.slice(0, 2));
      return sample(laid, 5, lead + (total - lead) * progress);
    }
    const raised = resample(raisedPose(tentacle, time, 110), 24);
    const flat = resample(laid, 24);
    return flat.map((point, i) => ({ x: raised[i].x + (point.x - raised[i].x) * progress, y: raised[i].y + (point.y - raised[i].y) * progress }));
  }
  if (tentacle.state === "rest") {
    // Caído na areia, a ponta ainda se mexe um pouco.
    const points = sample(laid, 5);
    const n = points.length;
    return points.map((point, i) => {
      const s = i / Math.max(1, n - 1);
      return { x: point.x + Math.sin(time * 3 + i * 0.4) * 1.5 * s, y: point.y + Math.cos(time * 3 + i * 0.3) * 1.5 * s };
    });
  }
  if (tentacle.state === "retract" || tentacle.state === "hurt") return sample(laid, 5, total * (1 - easeOut(progress)));
  return [];
}

// ---------------------------------------------------------------- Itens

function drawPart(context, reward, time) {
  const rise = Math.min(1, reward.age / 0.9);
  const targetX = (reward.x + 0.5) * T, targetY = (reward.y + 0.5) * T;
  const startY = 3.4 * T;
  const x = targetX;
  const y = rise < 1 ? startY + (targetY - startY) * rise - Math.sin(Math.PI * rise) * 46 : targetY + Math.sin(time * 4 + reward.x) * 3;
  // Brilho e respingo.
  const glow = 14 + Math.sin(time * 6) * 3;
  context.fillStyle = "rgba(255,225,77,.22)";
  context.beginPath(); context.arc(x, y, glow + 6, 0, Math.PI * 2); context.fill();
  if (rise >= 1) pixelEllipse(context, targetX, targetY + 16, 14, 4, "rgba(20,10,20,.35)");
  context.imageSmoothingEnabled = false;
  const image = iconPiece(`part-${reward.kind}`, PIXEL_ICONS[reward.kind]);
  image.draw(context, x - image.width / 2, y - image.height / 2);
  if (rise >= 1 && Math.floor(time * 4) % 2 === 0) {
    px(context, "#fff7a8", x + 12, y - 16, 3, 3);
    px(context, "#fff7a8", x - 16, y + 8, 2, 2);
  }
}

// ---------------------------------------------------------------- Cena

const TAR = ["#0c0420", "#180a34", "#28124e", "#40206e", "#6a42a0", "#b89ae8"];
const INK_SPLAT = () => sculpt("kraken-ink-splat", 44, 40, (s) => {
  const blob = (x, y) => { const a = Math.atan2((y - 22) * 1.5, x - 22), r = Math.hypot(x - 22, (y - 22) * 1.5); return r <= 15 + Math.sin(a * 5) * 3 + Math.sin(a * 3 + 1) * 2; };
  s.shape(1, 6, 43, 38, blob, (x, y) => 0.36 - (y - 10) / 90, TAR); s.ball(5, 10, 3, 2.4, TAR).ball(39, 13, 2.6, 2, TAR).ball(35, 34, 2.4, 2, TAR); s.shape(10, 13, 24, 20, (x, y) => ((x - 17) / 7) ** 2 + ((y - 17) / 2.4) ** 2 <= 1, () => 0.7, TAR, { out: null }); s.px(14, 16, TAR[5]).px(15, 16, TAR[5]);
});

/** Tudo o que fica por baixo do personagem: cabeça, avisos, poças e peças. */
export function drawKrakenBack(context, view, time, focus, waterLine) {
  drawHead(context, view, time, focus, waterLine);
  for (const tentacle of view.tentacles) {
    if (tentacle.state !== "warn") continue;
    const progress = Math.min(1, tentacle.time / tentacle.duration);
    drawTileWarning(context, tentacle.tiles, progress, time);
  }
  for (const ink of view.inks) {
    if (ink.time < 0) continue;
    const progress = Math.min(1, ink.time / ink.flight);
    drawTileWarning(context, [{ x: ink.x, y: ink.y }], progress, time, "150,60,255");
  }
  if (view.wave && view.wave.time < view.wave.warn) {
    const tiles = [];
    for (const y of view.wave.rows) for (let x = 1; x < 12; x += 1) tiles.push({ x, y });
    drawTileWarning(context, tiles, view.wave.time / view.wave.warn, time, "70,170,255");
  }
  for (const puddle of view.puddles) {
    const fade = Math.max(0, 1 - puddle.age / 1.6);
    context.globalAlpha = fade;
    const cx = (puddle.x + 0.5) * T, cy = (puddle.y + 0.5) * T;
    INK_SPLAT().draw(context, cx - 22, cy - 18);
    context.globalAlpha = 1;
  }
  for (const reward of view.rewards) drawPart(context, reward, time);
}

/** Tentáculos, bolas de tinta e a onda, por cima do personagem. */
export function drawKrakenFront(context, view, time) {
  const colors = palette(view);
  // Tentáculos caídos primeiro; os que estão no ar ficam por cima.
  const order = [...view.tentacles].sort((a, b) => (a.state === "rest" ? 0 : 1) - (b.state === "rest" ? 0 : 1));
  for (const tentacle of order) {
    if (tentacle.state === "wait") continue;
    const points = tentaclePose(tentacle, time);
    const vulnerable = tentacle.state === "rest";
    const blink = vulnerable && Math.floor(time * 5) % 2 === 0;
    drawTentacleBody(context, points, {
      colors,
      outline: blink ? "#ffe14d" : OUTLINE,
      flash: tentacle.state === "hurt" && Math.floor(time * 16) % 2 === 0,
      time,
      id: tentacle.id,
    });
    if (tentacle.state === "strike" && tentacle.kind === "slam" && tentacle.time / tentacle.duration > 0.7) {
      // Poeira do impacto.
      for (const tile of tentacle.tiles) {
        const cx = (tile.x + 0.5) * T, cy = (tile.y + 0.5) * T;
        smoke(context, cx - 18, cy + 10, 5, 0.75, R.sand); smoke(context, cx + 16, cy + 8, 6, 0.75, R.sand);
      }
    }
  }
  for (const ink of view.inks) {
    if (ink.time < 0) continue;
    const p = Math.min(1, ink.time / ink.flight);
    const tx = (ink.x + 0.5) * T, ty = (ink.y + 0.5) * T;
    const x = ink.fromX + (tx - ink.fromX) * p;
    const y = ink.fromY + (ty - ink.fromY) * p - Math.sin(Math.PI * p) * 80;
    const size = 7 + Math.sin(Math.PI * p) * 3;
    castShadow(context, ink.fromX + (tx - ink.fromX) * p, ink.fromY + (ty - ink.fromY) * p + 10, 6 + p * 4, 3, 0.3);
    orb(context, x, y, size + 1, TAR);
    for (let i = 1; i < 4; i += 1) disc(context, x - (tx - ink.fromX) * 0.05 * i, y - 5 * i, 4 - i, TAR[2]);
  }
  const { wave } = view;
  if (wave && wave.time >= wave.warn) {
    const hit = Math.min(1, (wave.time - wave.warn) / 0.6);
    const top = wave.rows[0] * T - 18;
    const bottom = (wave.rows[wave.rows.length - 1] + 1) * T;
    const reach = top + (bottom - top) * easeOut(Math.min(1, hit * 1.6));
    const fade = wave.time > wave.warn + 0.6 ? Math.max(0, 1 - (wave.time - wave.warn - 0.6) / 0.4) : 1;
    context.globalAlpha = fade;
    // Parede de água: corpo com ondulação, crista de espuma e respingos na frente.
    const body = waterFrame(11 * T, Math.ceil(bottom - top), Math.floor(time * 12) % 8, { ramp: STORM, seed: 4, light: 0.56 }).canvas(), tall = Math.round(reach - top);
    if (body && tall > 0) { context.globalAlpha = fade * 0.88; context.drawImage(body, 0, 0, body.width, Math.min(tall, body.height), T, top, body.width, Math.min(tall, body.height)); context.globalAlpha = fade; }
    for (let x = T; x < 12 * T; x += 2) {
      const crest = reach + Math.sin(time * 9 + x * 0.12) * 3 + Math.sin(x * 0.31) * 1.5;
      px(context, STORM[4], x, crest - 11, 2, 4); px(context, "#c4f2ff", x, crest - 7, 2, 3); px(context, "#ffffff", x, crest - 4, 2, 6); px(context, "rgba(40,10,60,.25)", x, crest + 2, 2, 3);
      if (hash(x, Math.floor(time * 14)) > 0.86) px(context, "#ffffff", x, crest - 14 - hash(x, 3) * 10, 2, 2);
    }
    context.globalAlpha = 1;
  }
}
