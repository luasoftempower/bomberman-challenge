import { BLOCK_COLORS, MAP_THEMES } from '../shared/maps.js';
import { CRATE, WALL } from '../shared/constants.js';
import { gridDimensions, spawnsForArena, ARENA_TYPES } from '../shared/arena.js';
import { drawArenaProp } from './arena-art.js';
import { boltMark } from './build-art.js';
import { R, hash, noise, sculpt, tones } from './sculpt.js';

const tile = (key, make) => sculpt(key, 40, 40, make);
/** Placa de piso do tema, com junta, rebites e gasto. */
const floorTile = (theme, variant) => tile(`theme-floor:${theme.floor}:${variant}`, (s) => {
  const ramp = tones(theme.floor, { warm: 0 });
  for (let y = 0; y < 40; y += 1) for (let x = 0; x < 40; x += 1) {
    const seam = x < 1 || y < 1, lit = x < 2 || y < 2, low = x > 38 || y > 38;
    s.px(x, y, seam ? ramp[0] : ramp[Math.max(1, Math.min(4, Math.floor((0.56 + (lit ? 0.14 : low ? -0.16 : 0) + (noise(x / 7 + variant * 9, y / 5, 4) - 0.5) * 0.22 + ((x + y) % 2 ? 0.02 : -0.02)) * 6)))]);
  }
  for (const [x, y] of [[5, 5], [34, 5], [5, 34], [34, 34]]) s.px(x, y, ramp[0]).px(x + 1, y, ramp[1]).px(x, y - 1, ramp[5]);
  if (variant === 1) s.path([[9, 14], [14, 17], [13, 22], [18, 25]], ramp[1]); if (variant === 2) for (let i = 0; i < 4; i += 1) s.rect(12 + i * 4, 18, 2, 6, ramp[0]);
});
/** Pilar maciço do tema, com o raio aceso no peito. */
const wallTile = (theme) => tile(`theme-wall:${theme.wall}:${theme.color}`, (s) => {
  const ramp = tones(theme.wall, { warm: 0 }), light = tones(theme.color);
  s.block(1, 1, 38, 38, ramp, { top: 14, r: 4 }); s.slab(6, 4, 28, 8, ramp, { r: 2, light: 0.52 }); s.slab(8, 18, 24, 17, ramp, { r: 3, light: 0.2 });
  for (const x of [4, 35]) s.limb(x, 21, 1.4, x, 32, 1.4, light); for (const [x, y] of [[4, 4], [35, 4], [4, 36], [35, 36]]) s.px(x, y, ramp[5]).px(x + 1, y + 1, ramp[0]);
  boltMark(s, 20, 26.5, 1.7, light);
});
/** Caixa de energia: moldura de metal, vidro colorido e o raio no lacre. */
const crateTile = (color) => tile(`theme-crate:${color}`, (s) => {
  const ramp = tones(color);
  for (let i = 0; i < 30; i += 1) s.rect(5 + i, 36, 1, 3, "rgba(8,4,30,.4)");
  s.block(3, 3, 34, 34, ramp, { top: 11, r: 4 }); s.slab(7, 16, 26, 18, R.iron, { r: 2, light: 0.24 }); for (const x of [8, 25]) s.slab(x, 18, 7, 14, ramp, { r: 2, light: 0.8 });
  s.slab(15, 1, 10, 13, R.steel, { r: 2, light: 0.72 }); s.ball(20, 25, 6.4, 6.4, R.iron); boltMark(s, 20, 25, 1.1, ramp); for (const x of [5, 32]) s.limb(x + 1, 6, 1.2, x + 1, 10, 1.2, R.steel);
});

/** Casa de uma arena temática, usada no jogo, no editor e nas prévias. */
export function drawEnergyTile(ctx, kind, x, y, themeId = 'reactor', colorIndex = 0, size = 40) {
  const theme = MAP_THEMES[themeId] || MAP_THEMES.reactor, color = BLOCK_COLORS[Number(colorIndex)] || theme.color;
  const pick = Math.floor(hash(x / size, y / size) * 9);
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 40, size / 40);
  floorTile(theme, pick < 7 ? 0 : pick - 6).draw(ctx, 0, 0);
  if (kind === WALL) wallTile(theme).draw(ctx, 0, 0);
  else if (kind === CRATE) crateTile(color).draw(ctx, 0, 0);
  ctx.restore();
}

export function paintMapPreview(canvas, map, showSpawns = true) {
  const { width, height } = gridDimensions(map.grid);
  const size = 16;
  canvas.width = width * size; canvas.height = height * size;
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < map.grid.length; i++) {
    const x = (i % width) * size, y = Math.floor(i / width) * size;
    drawEnergyTile(ctx, map.grid[i], x, y, map.theme, map.colors[i], size);
    if (map.id === 'original' && [WALL, CRATE].includes(map.grid[i])) {
      drawArenaProp(ctx, map.grid[i] === WALL ? 'wall' : 'crate', x + 1, y + 1, size - 2, size - 2);
    }
  }
  if (showSpawns) {
    ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [slot, spawn] of spawnsForArena(width === 23 ? ARENA_TYPES.RECTANGLE : ARENA_TYPES.SQUARE).entries()) {
      ctx.fillStyle = '#101c2a'; ctx.fillRect(spawn.x * size + 1, spawn.y * size + 1, 14, 14);
      ctx.fillStyle = '#e9ffff'; ctx.fillText(String(slot + 1), (spawn.x + .5) * size, (spawn.y + .5) * size);
    }
  }
}
