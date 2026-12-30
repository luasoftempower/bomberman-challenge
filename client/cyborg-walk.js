// Arcade-style walk cycles generated from the illustrated cyborg atlas.
//
// The atlas only has four walk poses per direction, and in the side view three
// of them are the same wide stride, so the legs looked frozen while the body
// glided. Here each sheet is rebuilt at the sprite's real on-screen resolution:
// head, torso and arms come from the original artwork, and the legs are drawn
// pixel by pixel from a small skeleton (hip, knee, ankle, boot) so every
// direction gets a full 8-frame cycle: contact, load, passing and push-off for
// each leg, with the body bobbing and the supporting boot staying planted.

import { ATLAS } from './cyborg-atlas-data.js';

const SCALE = 46 / ATLAS.bodyHeight;
export const WALK_FRAMES = 8;
// Distance (canvas/map pixels) covered by one footstep. A full cycle is two steps.
export const STEP_LENGTH = 24;
export const CELL_W = 48;
export const CELL_H = 60;
// Boots rest on row GROUND - 1 of a cell.
export const GROUND = 56;
const IDLE_COLUMN = WALK_FRAMES;
const ROWS = { down: 0, side: 1, up: 2 };

const INK = '#14040f';
const JEANS_NEAR = { shine: '#4a7fc8', light: '#2f63ae', base: '#173a80', shadow: '#0c1f4f' };
const JEANS_FAR = { shine: '#2f63ae', light: '#1d4891', base: '#122f6c', shadow: '#081842' };
const BOOT_NEAR = { light: '#b8582a', base: '#8e3d1c', shadow: '#65271a', sole: '#2a0f0c' };
const BOOT_FAR = { light: '#8e3d1c', base: '#6f2e18', shadow: '#4e1c12', sole: '#1e0a0a' };

// Side view, per leg phase: thigh angle (forward +), knee flex and boot pitch
// (heel up +). The far leg runs the same table four frames later.
const SIDE_GAIT = [
  { thigh: 30, knee: 4, pitch: -0.22 }, // contact: heel strikes
  { thigh: 16, knee: 14, pitch: 0 },    // load: knee absorbs the weight
  { thigh: 0, knee: 6, pitch: 0 },      // passing: leg under the hip
  { thigh: -16, knee: 2, pitch: 0 },    // push
  { thigh: -28, knee: 16, pitch: 0.45 },// toe-off
  { thigh: -16, knee: 55, pitch: 0.5 }, // lift
  { thigh: 10, knee: 65, pitch: 0.3 },  // swing through
  { thigh: 28, knee: 28, pitch: 0 },    // reach
];
// Front/back views: how far forward the boot is and how high it is lifted.
const FRONT_DEPTH = [2, 1, 0, -1, -2, -1, 0, 1];
const FRONT_LIFT = [0, 0, 0, 0, 0, 2, 3, 1];
const FRONT_BOB = [0, 1, 0, -1, 0, 1, 0, -1];
// Which illustrated upper body (atlas column) to use on each frame: arms swing
// at the contact poses and settle on the passing poses.
const ARM_COLUMNS = [1, 1, 0, 0, 3, 3, 0, 0];

const makeCanvas = (width, height) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return null;
};

const isJeans = (r, g, b) => b > r + 30 && b > g + 15;
const isBoot = (r, g, b) => r > g + 25 && g >= b && r < 180 && g < 115;
const isDark = (r, g, b) => Math.max(r, g, b) < 70;
const isHand = (r, g, b) => (r > 170 && g > 100 && r > b + 40)
  || (Math.max(r, g, b) - Math.min(r, g, b) < 40 && Math.min(r, g, b) > 85)
  || (g > 150 && b > 150 && r < 130);

function nativeFrame(image, index) {
  const [sx, sy, sw, sh] = ATLAS.frames[index];
  const width = Math.round(sw * SCALE), height = Math.round(sh * SCALE);
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.imageSmoothingEnabled = false;
  context.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  return { width, height, data: context.getImageData(0, 0, width, height).data };
}

// Hip row and hip centre come from the unrecoloured sheet: some shirt colours
// are blue enough to be mistaken for jeans.
function measure(frame) {
  const { width, height, data } = frame;
  const jeansAt = (x, y) => {
    const k = (y * width + x) * 4;
    return data[k + 3] > 128 && isJeans(data[k], data[k + 1], data[k + 2]);
  };
  let hip = Math.round(height * 0.62);
  for (let y = Math.floor(height * 0.5); y < height; y++) {
    let count = 0;
    for (let x = 0; x < width; x++) if (jeansAt(x, y)) count++;
    if (count >= 4) { hip = y; break; }
  }
  let sum = 0, count = 0;
  for (let y = hip; y < Math.min(height, hip + 4); y++) {
    for (let x = 0; x < width; x++) if (jeansAt(x, y)) { sum += x; count++; }
  }
  // The head is what the eye tracks, so upper bodies from different atlas
  // columns are lined up by it rather than by their (noisier) hips.
  let headTop = 0;
  while (headTop < height && ![...Array(width).keys()].some((x) => data[(headTop * width + x) * 4 + 3] > 128)) headTop++;
  let left = width, right = -1;
  for (let y = headTop; y < Math.min(height, headTop + 10); y++) {
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 128) { left = Math.min(left, x); right = Math.max(right, x); }
  }
  return { hip, hipX: count ? sum / count : width / 2, legLength: height - hip, headTop, headCentre: (left + right) / 2 };
}

// Keeps the head, torso and arms; below the hip only hands (and their outline)
// survive, because the legs are redrawn.
function upperBody(frame, hip) {
  const { width, height, data } = frame;
  const out = new Uint8ClampedArray(data);
  const keep = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x, k = i * 4;
    const [r, g, b, a] = [data[k], data[k + 1], data[k + 2], data[k + 3]];
    if (a <= 128) continue;
    if (y < hip) { keep[i] = 1; continue; }
    if (isJeans(r, g, b) || isBoot(r, g, b) || isDark(r, g, b)) continue;
    if (y < hip + 2 || isHand(r, g, b)) keep[i] = 2;
  }
  for (let y = hip; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x, k = i * 4;
    if (keep[i] || data[k + 3] <= 128 || !isDark(data[k], data[k + 1], data[k + 2])) continue;
    for (let dy = -1; dy <= 1 && !keep[i]; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < width && ny < height && keep[ny * width + nx] === 2) { keep[i] = 3; break; }
    }
  }
  for (let i = 0; i < keep.length; i++) if (!keep[i]) out[i * 4 + 3] = 0;
  return { width, height, data: out };
}

// --- tiny pixel raster ----------------------------------------------------
class Mask {
  constructor() { this.cells = new Map(); }
  key(x, y) { return `${x},${y}`; }
  set(x, y, kind) { this.cells.set(this.key(x, y), { x, y, kind }); }
  has(x, y) { return this.cells.has(this.key(x, y)); }
  get(x, y) { return this.cells.get(this.key(x, y)); }
  bottom() { let max = -Infinity; for (const c of this.cells.values()) max = Math.max(max, c.y); return max; }
}

function stampSegment(mask, x0, y0, x1, y1, radius, kind) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(length * 4));
  for (let s = 0; s <= steps; s++) {
    const cx = x0 + (x1 - x0) * s / steps, cy = y0 + (y1 - y0) * s / steps;
    for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
      for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= radius * radius) mask.set(x, y, kind);
      }
    }
  }
}

function stampBoot(mask, ax, ay, pitch) {
  const cos = Math.cos(pitch), sin = Math.sin(pitch);
  for (let y = Math.floor(ay - 6); y <= Math.ceil(ay + 6); y++) {
    for (let x = Math.floor(ax - 6); x <= Math.ceil(ax + 7); x++) {
      const dx = x + 0.5 - ax, dy = y + 0.5 - ay;
      const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;
      if (u < -2.6 || u > 4.6 || v < -0.6 || v > 3.2) continue;
      if (u > 3.4 && v < 0.6) continue; // rounded toe cap
      mask.set(x, y, 'boot');
    }
  }
}

function sideLeg(phase, length) {
  const { thigh, knee, pitch } = SIDE_GAIT[phase];
  const legBones = length - 3;
  const upper = legBones * 0.53, lower = legBones * 0.47;
  const t = thigh * Math.PI / 180, s = (thigh - knee) * Math.PI / 180;
  const kx = Math.sin(t) * upper, ky = Math.cos(t) * upper;
  const ax = kx + Math.sin(s) * lower, ay = ky + Math.cos(s) * lower;
  const mask = new Mask();
  stampSegment(mask, 0, 0.5, kx, ky, 2.6, 'jeans');
  stampSegment(mask, kx, ky, ax, ay, 2.2, 'jeans');
  stampBoot(mask, ax, ay, pitch);
  return mask;
}

function frontLeg(phase, side, length, view) {
  const lift = FRONT_LIFT[phase];
  const toward = view === 'down' ? 1 : -1;
  const depth = Math.round(FRONT_DEPTH[phase] * 0.5) * toward;
  const bootHeight = view === 'down' ? 4 : 3;
  const footBottom = length - 2 + depth - lift; // relative to the hip row; outline below
  const legX = side * 3;
  const mask = new Mask();
  for (let y = 0; y <= footBottom - bootHeight; y++) {
    for (let x = legX - 2; x <= legX + 2; x++) mask.set(x, y, 'jeans');
  }
  const bootLeft = view === 'down' ? legX - 3 : legX - 2;
  const bootRight = view === 'down' ? legX + 2 + (side > 0 ? 1 : 0) : legX + 2;
  for (let y = footBottom - bootHeight + 1; y <= footBottom; y++) {
    for (let x = bootLeft; x <= bootRight; x++) mask.set(x, y, 'boot');
  }
  return { mask, closeness: FRONT_DEPTH[phase] * toward };
}

function paintLeg(pixels, mask, near, view, ox, oy) {
  const jeans = near ? JEANS_NEAR : JEANS_FAR, boot = near ? BOOT_NEAR : BOOT_FAR;
  // Outline first, so the near leg's ink separates it from the far leg.
  for (const { x, y } of mask.cells.values()) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!mask.has(x + dx, y + dy)) pixels.set(ox + x + dx, oy + y + dy, INK);
    }
  }
  const side = view === 'side';
  for (const { x, y, kind } of mask.cells.values()) {
    let color;
    if (kind === 'boot') {
      const above = mask.get(x, y - 1);
      if (!mask.has(x, y + 1)) color = boot.sole;
      else if (!above || above.kind !== 'boot') color = boot.light;
      else if (!mask.has(x - 1, y)) color = boot.shadow;
      else color = boot.base;
    } else if (side) {
      // Light comes from ahead: bright front edge, dark back edge.
      if (!mask.has(x + 1, y)) color = jeans.light;
      else if (!mask.has(x + 2, y)) color = jeans.shine;
      else if (!mask.has(x - 1, y)) color = jeans.shadow;
      else color = jeans.base;
    } else {
      if (!mask.has(x - 1, y)) color = jeans.light;
      else if (!mask.has(x + 1, y)) color = jeans.shadow;
      else if (!mask.has(x - 2, y) && y % 5 !== 2) color = jeans.shine;
      else color = jeans.base;
    }
    pixels.set(ox + x, oy + y, color);
  }
}

class Pixels {
  constructor() { this.cells = new Map(); }
  set(x, y, color) { this.cells.set(`${x},${y}`, { x, y, color }); }
  draw(context, left, top) {
    for (const { x, y, color } of this.cells.values()) {
      if (x < 0 || y < 0 || x >= CELL_W || y >= CELL_H) continue;
      context.fillStyle = color;
      context.fillRect(left + x, top + y, 1, 1);
    }
  }
}

function blit(context, body, left, top) {
  const canvas = makeCanvas(body.width, body.height);
  const ctx = canvas.getContext('2d');
  ctx.putImageData(new ImageData(body.data, body.width, body.height), 0, 0);
  context.drawImage(canvas, left, top);
}

function buildCell(context, cellX, cellY, view, phase, bodies, geometry) {
  const centre = CELL_W / 2;
  const column = ARM_COLUMNS[phase];
  const body = bodies[column], geo = geometry[column];
  const length = geometry[0].legLength;
  const pixels = new Pixels();
  let hipY;
  if (view === 'side') {
    const near = sideLeg(phase, length), far = sideLeg((phase + 4) % 8, length);
    // The lowest boot's outline lands on the ground row, like the idle art.
    hipY = GROUND - 2 - Math.max(near.bottom(), far.bottom());
    // Pelvis block joins both thighs under the shirt hem.
    for (let y = -1; y <= 2; y++) for (let x = -3; x <= 3; x++) pixels.set(centre + x, hipY + y, JEANS_NEAR.base);
    paintLeg(pixels, far, false, view, centre, hipY);
    paintLeg(pixels, near, true, view, centre, hipY);
  } else {
    hipY = GROUND - length + FRONT_BOB[phase];
    const legs = [frontLeg(phase, -1, length - FRONT_BOB[phase], view), frontLeg((phase + 4) % 8, 1, length - FRONT_BOB[phase], view)];
    legs.sort((a, b) => a.closeness - b.closeness);
    for (let y = -1; y <= 1; y++) for (let x = -5; x <= 5; x++) pixels.set(centre + x, hipY + y, JEANS_NEAR.base);
    legs.forEach((leg, index) => paintLeg(pixels, leg.mask, index === legs.length - 1, view, centre, hipY));
  }
  pixels.draw(context, cellX, cellY);
  const base = geometry[0];
  const left = centre - base.hipX + (base.headCentre - geo.headCentre);
  const top = hipY - base.hip + (base.headTop - geo.headTop);
  blit(context, body, cellX + Math.round(left), cellY + top);
}

function buildIdleCell(context, cellX, cellY, frame, geo) {
  const body = { width: frame.width, height: frame.height, data: frame.data };
  blit(context, body, cellX + Math.round(CELL_W / 2 - geo.hipX), cellY + GROUND - frame.height);
}

/**
 * Builds a sheet with one row per view (down, side facing right, up) and
 * WALK_FRAMES walk cells plus one idle cell per row.
 */
export function buildWalkSheet(image, referenceImage = image) {
  const sheet = makeCanvas(CELL_W * (WALK_FRAMES + 1), CELL_H * 3);
  if (!sheet) return null;
  const context = sheet.getContext('2d');
  context.imageSmoothingEnabled = false;
  for (const [view, row] of Object.entries(ROWS)) {
    const frames = [0, 1, 2, 3].map((column) => nativeFrame(image, row * 4 + column));
    const geometry = [0, 1, 2, 3].map((column) => measure(nativeFrame(referenceImage, row * 4 + column)));
    const bodies = frames.map((frame, column) => upperBody(frame, geometry[column].hip));
    for (let phase = 0; phase < WALK_FRAMES; phase++) {
      buildCell(context, phase * CELL_W, row * CELL_H, view, phase, bodies, geometry);
    }
    buildIdleCell(context, IDLE_COLUMN * CELL_W, row * CELL_H, frames[0], geometry[0]);
  }
  return sheet;
}

export function walkCell({ direction = 'down', frame = 0, moving = false } = {}) {
  const view = direction === 'up' ? 'up' : direction === 'left' || direction === 'right' ? 'side' : 'down';
  const column = moving ? ((Math.floor(frame) % WALK_FRAMES) + WALK_FRAMES) % WALK_FRAMES : IDLE_COLUMN;
  return { row: ROWS[view], column, mirror: direction === 'left' };
}

// Draws with the same anchor as the atlas: boots end on row y + 17.
export function drawWalkFrame(context, sheet, x, y, options = {}) {
  const { row, column, mirror } = walkCell(options);
  context.save();
  context.imageSmoothingEnabled = false;
  context.translate(Math.round(x), Math.round(y) + 18 - GROUND);
  if (mirror) context.scale(-1, 1);
  context.drawImage(sheet, column * CELL_W, row * CELL_H, CELL_W, CELL_H, -CELL_W / 2, 0, CELL_W, CELL_H);
  context.restore();
}
