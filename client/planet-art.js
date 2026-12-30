// O planeta da campanha em pixel art: globo girando com continentes, nuvens e as luzes das cidades no lado da
// noite, e os anéis de asteroides e energia passando por trás e pela frente. Um canvas de 350×260 ampliado 2×.
import { INK, R, clamp, hash, rgb, sculpt } from "./sculpt.js";

const W = 350, H = 260, CX = 175, CY = 130, RADIUS = 88;
const MAP_W = 640, MAP_H = 200;

/** Ruído que dá a volta no globo sem emenda. */
function wrapNoise(lon, lat, scale, seed) {
  const cells = Math.round(scale), x = (lon / MAP_W) * cells, y = (lat / MAP_H) * cells * 0.5, xi = Math.floor(x), yi = Math.floor(y);
  const ease = (t) => t * t * (3 - 2 * t), u = ease(x - xi), v = ease(y - yi), at = (a, b) => hash(((a % cells) + cells) % cells, b, seed);
  return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
}

// Regiões que o jogador visita: a Ilha Elétrica, Ampéria e as que ainda vêm por aí.
const SITES = [{ lon: 120, lat: 118 }, { lon: 204, lat: 82 }, { lon: 292, lat: 104 }, { lon: 420, lat: 74 }, { lon: 520, lat: 122 }];
const OCEAN = [...R.water], SNOW = R.white;
const RAMPS = [OCEAN, R.sand, R.grass, R.leaf, R.stone, SNOW];
let globe = null;

/** Mapa do planeta: tipo de terreno, claridade própria e luz de cidade de cada ponto. */
function makeGlobe() {
  if (globe) return globe;
  const kind = new Uint8Array(MAP_W * MAP_H), shade = new Float32Array(MAP_W * MAP_H), city = new Uint8Array(MAP_W * MAP_H), cloud = new Uint8Array(MAP_W * MAP_H);
  for (let lat = 0; lat < MAP_H; lat += 1) for (let lon = 0; lon < MAP_W; lon += 1) {
    const i = lat * MAP_W + lon, n = (s, seed) => wrapNoise(lon, lat, s, seed);
    let near = 1e9; for (const site of SITES) near = Math.min(near, Math.hypot(site.lon - lon, (site.lat - lat) * 1.3));
    const height = n(9, 3) * 0.56 + n(20, 5) * 0.27 + n(46, 8) * 0.17 + Math.max(0, 1 - near / 38) * 0.26 - Math.max(0, 0.34 - Math.min(lat, MAP_H - lat) / 60) * 0.3, pole = Math.min(lat, MAP_H - lat) + (n(40, 2) - 0.5) * 22;
    const land = height > 0.535;
    kind[i] = pole < 24 ? 5 : !land ? 0 : height < 0.558 ? 1 : height > 0.7 ? 4 : n(26, 12) > 0.55 ? 3 : 2;
    shade[i] = (land ? (height - 0.55) * 0.7 : (height - 0.55) * 1.2) + (n(90, 6) - 0.5) * 0.16;
    if (land && hash(lon, lat, 4) > 0.86 - Math.max(0, 1 - near / 34) * 0.34 && n(24, 17) > 0.42) city[i] = near < 30 ? 2 : 1;
    const swirl = wrapNoise(lon + Math.sin(lat / 13) * 16, lat * 1.9, 13, 21) * 0.62 + wrapNoise(lon, lat * 1.6, 40, 23) * 0.38;
    cloud[i] = swirl > 0.68 ? 2 : swirl > 0.63 ? 1 : 0;
  }
  // Para cada pixel do disco: latitude, longitude e a luz do sol.
  const dots = [];
  for (let y = -RADIUS; y <= RADIUS; y += 1) for (let x = -RADIUS; x <= RADIUS; x += 1) {
    const u = (x + 0.5) / (RADIUS + 0.5), v = (y + 0.5) / (RADIUS + 0.5), d = u * u + v * v;
    if (d > 1) continue;
    // Eixo inclinado, como o do nosso planeta.
    const z = Math.sqrt(1 - d), tilt = -0.3, a = u * Math.cos(tilt) - v * Math.sin(tilt), b = u * Math.sin(tilt) + v * Math.cos(tilt);
    const sun = u * -0.62 + v * -0.5 + z * 0.6;
    dots.push({ i: ((CY + y) * W + CX + x) * 4, lon: ((Math.atan2(a, z) / (Math.PI * 2)) + 1) * MAP_W, lat: Math.min(MAP_H - 1, Math.floor((Math.asin(clamp(b, -1, 1)) / Math.PI + 0.5) * MAP_H)), sun, edge: d, grain: ((x + y) & 1 ? 0.018 : -0.018) });
  }
  globe = { kind, shade, city, cloud, dots, ramps: RAMPS.map((ramp) => ramp.map((color) => rgb(color))), night: rgb("#0b0a34") };
  return globe;
}

/** Posição no anel (elipse inclinada): `a` é o ângulo e `k` o tamanho da faixa. */
const ring = (a, k) => { const x = Math.cos(a) * 166 * k, y = Math.sin(a) * 54 * k, t = -0.31; return [CX + x * Math.cos(t) - y * Math.sin(t), CY + x * Math.sin(t) + y * Math.cos(t)]; };
const asteroid = (k) => sculpt(`planet-rock:${k}`, 13, 11, (s) => s.rock(6, 5, 3 + (k % 3), 2.4 + (k % 3) * 0.7, [R.stone, R.purple, R.slate][k % 3], { seed: k + 2, facets: 5 }));
const moon = () => sculpt("planet-moon", 22, 22, (s) => { s.ball(11, 11, 9, 9, R.cream); for (const [x, y, r] of [[8, 8, 2.4], [14, 12, 3], [9, 15, 1.6]]) s.ball(x, y, r, r, R.cream, { out: null, shine: false, bias: -0.24 }); });
const dot = (c, color, x, y, w = 1, h = w) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };

/** Metade de trás (`front` falso) ou da frente do anel. */
function drawRing(c, time, front) {
  const shown = (a) => (Math.sin(a) > 0) === front, dim = front ? 1 : 0.62;
  for (let b = 0; b < 5; b += 1) {
    const k = [0.86, 0.9, 0.94, 1.02, 1.05][b], color = [R.cyan[2], R.cyan[3], R.cyan[4], R.purple[3], R.purple[4]][b];
    for (let i = 0; i < 1100; i += 1) {
      const a = (i / 1100) * Math.PI * 2, piece = Math.floor((a + time * (b < 3 ? 0.12 : -0.08)) * 26), gap = hash(piece, b, 3);
      if (!shown(a) || gap < 0.16) continue;
      const [x, y] = ring(a, k); c.globalAlpha = dim * (0.5 + gap * 0.5); dot(c, color, x, y, b === 1 || b === 3 ? 2 : 1);
    }
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * Math.PI * 2 + hash(i, 1) * 0.3 + time * 0.12;
    if (!shown(a)) continue;
    const [x, y] = ring(a, 0.95 + hash(i, 2) * 0.14); asteroid(i % 7).draw(c, x - 6, y - 5);
  }
  // Faíscas correndo pelo anel.
  for (let i = 0; i < 6; i += 1) for (let tail = 0; tail < 9; tail += 1) { const a = i * 1.047 + time * 0.9 - tail * 0.018; if (!shown(a)) continue; const [x, y] = ring(a, 0.9); c.globalAlpha = 1 - tail / 9; dot(c, tail ? R.cyan[4] : "#ffffff", x, y, tail ? 1 : 2); }
  c.globalAlpha = 1;
  const a = time * 0.34 + 2; if (shown(a)) { const [x, y] = ring(a, 1.03); moon().draw(c, x - 11, y - 11); }
}

function drawGlobe(c, image, time) {
  const { kind, shade, city, cloud, dots, ramps, night } = makeGlobe(), data = image.data, spin = time * 11, drift = time * 15;
  for (const dotted of dots) {
    const lon = Math.floor(dotted.lon + spin) % MAP_W, at = dotted.lat * MAP_W + lon, over = dotted.lat * MAP_W + (Math.floor(dotted.lon + drift) % MAP_W), type = kind[at], { sun, i } = dotted;
    const light = clamp(sun, 0, 1), dark = sun < 0.12;
    let level = 0.2 + light * 0.66 + shade[at] + dotted.grain, ramp = ramps[type];
    if (cloud[over]) { ramp = ramps[5]; level = 0.24 + light * 0.7 + (cloud[over] === 2 ? 0.1 : -0.06); }
    let color = ramp[Math.max(0, Math.min(5, Math.floor(level * 6)))];
    const fade = dark ? 0.8 : sun < 0.26 ? 0.5 : sun < 0.38 ? 0.22 : 0;
    let r = color[0] + (night[0] - color[0]) * fade, g = color[1] + (night[1] - color[1]) * fade, b = color[2] + (night[2] - color[2]) * fade;
    if (fade >= 0.5 && city[at] && !cloud[over]) { color = city[at] === 2 ? [124, 246, 255] : [255, 206, 92]; r = color[0]; g = color[1]; b = color[2]; }
    // Atmosfera: borda azul-clara no lado do sol.
    if (dotted.edge > 0.9 && sun > 0.05) { const k = (dotted.edge - 0.9) * 6 * light + 0.12; r += (150 - r) * k; g += (240 - g) * k; b += (255 - b) * k; }
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
  }
}

/** Bandeirinhas de energia nas regiões do mapa, girando com o globo. */
function drawSites(c, time) {
  const spin = (time * 11 / MAP_W) * Math.PI * 2, tilt = 0.3, points = SITES.map(({ lon, lat }) => {
    const a = (lon / MAP_W) * Math.PI * 2 - spin, b = (lat / MAP_H - 0.5) * Math.PI, x = Math.sin(a) * Math.cos(b), y = Math.sin(b), z = Math.cos(a) * Math.cos(b);
    return { x: CX + (x * Math.cos(tilt) - y * Math.sin(tilt)) * RADIUS, y: CY + (x * Math.sin(tilt) + y * Math.cos(tilt)) * RADIUS, z };
  });
  points.forEach(({ x, y, z }, index) => {
    if (z < 0.22) return;
    const pulse = (time * 0.8 + index * 0.3) % 1, open = index < 2, ramp = open ? R.gold : R.pink;
    c.globalAlpha = 1 - pulse; for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; dot(c, ramp[4], x + Math.cos(a) * (4 + pulse * 9), y + Math.sin(a) * (2 + pulse * 5)); } c.globalAlpha = 1;
    sculpt(`planet-pin:${open}`, 13, 19, (s) => { s.poly([[2, 7], [11, 7], [6.5, 17]], ramp, 0.5); s.ball(6.5, 6, 5, 5, ramp); s.ball(6.5, 6, 2, 2, R.white, { out: null, shine: false, bias: 0.3 }); }).draw(c, x - 6, y - 17 - Math.round(Math.abs(Math.sin(time * 2.4 + index)) * 3));
  });
}

/** Liga a animação; ela para sozinha quando a tela do planeta sai. */
export function mountPlanet(canvas) {
  const c = canvas?.getContext?.("2d");
  if (!c) return;
  c.imageSmoothingEnabled = false;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, layer = document.createElement("canvas");
  layer.width = W; layer.height = H;
  const g = layer.getContext("2d"), image = g.createImageData(W, H);
  let last = -1;
  const draw = (now) => {
    if (!canvas.isConnected) return;
    const frame = Math.floor(now / 60);
    if (frame !== last) {
      last = frame;
      const time = still ? 0 : now / 1000;
      c.clearRect(0, 0, W, H);
      drawRing(c, time, false);
      drawGlobe(g, image, time); g.putImageData(image, 0, 0);
      // Contorno escuro e halo de ar em volta do globo.
      sculpt("planet-rim", W, H, (s) => { for (let y = -RADIUS - 6; y <= RADIUS + 6; y += 1) for (let x = -RADIUS - 6; x <= RADIUS + 6; x += 1) { const d = Math.hypot(x + 0.5, y + 0.5), sunny = (x * -0.62 + y * -0.5) / RADIUS; if (d <= RADIUS + 1.6) s.px(CX + x, CY + y, INK); else if (d < RADIUS + 3 && sunny > -0.35) s.px(CX + x, CY + y, R.cyan[4]); else if (d < RADIUS + 5.5 && sunny > -0.1 && (x + y) % 2) s.px(CX + x, CY + y, "rgba(80,220,255,.6)"); } }).draw(c, 0, 0);
      c.drawImage(layer, 0, 0);
      drawSites(c, time);
      drawRing(c, time, true);
    }
    if (!still) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
