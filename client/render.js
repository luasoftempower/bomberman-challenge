import { drawArenaProp, isArenaArtReady } from "./arena-art.js";
import { drawEnergyTile } from './map-art.js';
import { drawForestAmbience, drawForestCanopies, drawForestStatic } from "./forest-art.js";
import { drawCaptainCage, drawForestInsect } from "./forest-creatures.js";
import { drawGolem, drawPebble, drawQuarryAmbience, drawQuarryStatic, drawReward } from "./quarry-art.js";
import { drawKrakenBack, drawKrakenFront, drawKrakenStatic, drawKrakenWater } from "./kraken-art.js";
import { drawArcadeEntities, drawArcadeStatic } from "./arcade-art.js";
import { drawPierAmbience, drawPierEntities, drawPierStatic, drawPierWater } from "./pier-art.js";
import { drawCatAmbience, drawCatEntities, drawCatFloor, drawCatStatic } from "./cat-art.js";
import { drawCargoAmbience, drawCargoEntities, drawCargoFloor, drawCargoStatic } from "./cargo-art.js";
import { drawCoreAmbience, drawCoreEntities, drawCoreFloor, drawCoreStatic } from "./core-art.js";
import { drawFactoryAmbience, drawFactoryEntities, drawFactoryFloor, drawFactoryStatic } from "./factory-art.js";
import { drawTowerAmbience, drawTowerEntities, drawTowerFloor, drawTowerStatic } from "./tower-art.js";
import { drawPlantAmbience, drawPlantEntities, drawPlantFloor, drawPlantStatic } from "./plant-art.js";
import { drawFairAmbience, drawFairEntities, drawFairFloor, drawFairStatic } from "./fair-art.js";
import { drawPondAmbience, drawPondEntities, drawPondFloor, drawPondStatic } from "./pond-art.js";
import { drawHarborAmbience, drawHarborRobot, drawHarborRobotWreck, drawHarborStatic, drawHarborWaterDetails } from "./harbor-art.js";
import { CHARACTERS, drawCyborg, drawCharge } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { drawWater, floor, pairLayers, plateFloor } from "./props.js";
import { R, castShadow, sculpt } from "./sculpt.js";
import { arenaDimensions, isArenaBoundary } from "../shared/arena.js";
import { BLAST_SECONDS, CRATE, TILE_SIZE, VOID, WALL } from "../shared/constants.js";

// Os mapas são fracos (WeakMap): quando a tela remove um canvas, o navegador
// pode liberar automaticamente o contexto e o cache associados a ele.
const gameContexts = new WeakMap();
const staticArenaLayers = new WeakMap();
// Reutilizado entre quadros para não criar Set e strings intermediárias com
// map() durante cada desenho da arena.
const liveDischargeKeys = new Set();
const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

// Piso da arena original: chapas de aço azuladas, da mesma família dos blocos.
const ARENA_FLOOR = plateFloor(["#0d1424", "#131f34", "#1b2c44", "#253a54", "#365068", "#5a7a90"], { seed: 3, light: 0.46, vary: 0.07 });
function drawWall(context,left,top,border) {
 if(drawArenaProp(context,"wall",left+1,top+1,38,38,border?.85:1))return;
 const r=(color,a,b,w,h)=>px(context,color,left+a,top+b,w,h);
 r('#0c1724',1,1,38,38);r(border?'#3b5063':'#46596c',2,2,36,32);
 r(border?'#536a7c':'#647c8f',2,2,36,4);
 r('#2e4053',4,30,34,6);r('#203041',4,36,34,2);
 // One recessed seam; one small cool indicator, no repeated circuitry.
 r('#304356',8,12,24,2);
 r('#3d5265',7,15,26,13);r('#4a6173',7,15,26,1);r('#273a4b',2,6,2,26);
 if(!border)r('#80b8c3',29,23,3,3);
}
function drawCrate(context,left,top) {
 if(drawArenaProp(context,"crate",left+3,top+3,34,35))return;
 const r=(color,a,b,w,h)=>px(context,color,left+a,top+b,w,h);
 r('#151c27',4,4,32,34);r('#77675c',5,5,30,28);
 r('#a2927d',5,5,30,4);r('#584e49',7,29,28,6);
 // Two wide panels and a copper latch identify destructible modules by shape.
 r('#8a7968',8,11,10,16);r('#857564',22,11,10,16);
 r('#4b4847',19,10,2,19);r('#cbb08a',16,17,8,5);
 r('#655849',18,18,4,3);
 r('#b09a7f',8,11,10,1);r('#ad977b',22,11,10,1);
 r('#67584f',8,26,10,1);r('#67584f',22,26,10,1);
}

/**
 * Desenha piso, paredes e caixas uma única vez em um canvas auxiliar.
 * A camada só é refeita quando a string da grade muda, como após uma explosão.
 * Isso elimina centenas de fillRect repetidos em cada frame da partida.
 * A chave inclui o carregamento de arena-props.png para não fixar o desenho provisório.
 */
const STATIC_PAINTERS = {
  // Dentro da máquina do fliperama: labirinto de neon do VOLT BLASTER.
  arcade: (context, grid, columns, rows) => drawArcadeStatic(context, grid, columns, rows),
  // No alto da rede elétrica: os cabos e disjuntores são animados, o resto é fixo.
  cat: (context, grid, columns, rows, state) => drawCatStatic(context, grid, columns, rows, state.catStage?.lines.map((line) => line.fuse)),
  // Lago do parque: gramado, caminhos e tanques fixos; peixes, água e avisos são animados.
  pond: (context, grid, columns, rows) => drawPondStatic(context, grid, columns, rows),
  fair: (context, grid, columns, rows) => drawFairStatic(context, grid, columns, rows),
  // Sala de máquinas da usina: geradores, reator, robôs e a iluminação são animados.
  plant: (context, grid, columns, rows) => drawPlantStatic(context, grid, columns, rows),
  // Armazém do porto à noite: contêineres, esteiras, holofotes e o guindaste são animados.
  cargo: (context, grid, columns, rows) => drawCargoStatic(context, grid, columns, rows),
  // Torre Ampéria: cada andar é uma camada fixa; elevador, lasers e capangas são animados.
  core: (context, grid, columns, rows) => drawCoreStatic(context, grid, columns, rows),
  factory: (context, grid, columns, rows) => drawFactoryStatic(context, grid, columns, rows),
  tower: (context, grid, columns, rows) => drawTowerStatic(context, grid, columns, rows),
  // Debaixo do cais: tábuas e caixotes fixos; a água dos poços é animada a cada quadro.
  pier: (context, grid, columns, rows) => drawPierStatic(context, grid, columns, rows),
  // Luta contra o Kraken: só a praia é fixa; o mar é animado a cada quadro.
  kraken: (context, grid, columns, rows) => drawKrakenStatic(context, grid, columns, rows),
  harbor: (context, grid, columns, rows) => drawHarborStatic(context, grid, columns, rows),
  quarry: (context, grid, columns, rows) => drawQuarryStatic(context, grid, columns, rows),
  // A jaula da fase 2 ocupa uma célula de toco, mas é desenhada à parte (camada animada).
  forest: (context, grid, columns, rows, state) => drawForestStatic(context, grid, columns, rows, state.forestStage?.cage),
};

/**
 * Devolve duas imagens: `canvas`, com o cenário, e `front`, só com as pontas dos objetos que passam por cima
 * da casa de trás. A segunda é desenhada depois dos personagens, para esconder quem está atrás.
 */
function staticArenaLayer(canvas, grid, arenaType, columns, rows, width, height, state) {
  const themed = state.mapId && state.mapId !== 'original';
  const cageTile = state.forestStage?.cage;
  const key = `${arenaType}:${isArenaArtReady()}:${grid}:${state.mapTheme}:${state.blockColors}:${cageTile ? `${cageTile.x},${cageTile.y}` : ''}`;
  const cached = staticArenaLayers.get(canvas);
  if (cached?.key === key && cached.width === width && cached.height === height) return cached;

  const make = (options) => {
    const layer = canvas.ownerDocument.createElement("canvas");
    layer.width = width;
    layer.height = height;
    const context = layer.getContext("2d", options);
    context.imageSmoothingEnabled = false;
    return [layer, context];
  };
  const [base, context] = make({ alpha: false });
  const [front, frontContext] = make();
  pairLayers(context, frontContext);
  px(context, "#07111c", 0, 0, width, height);
  const paint = STATIC_PAINTERS[state.mapTheme] || state.bossArt?.paintStatic;
  if (paint) paint(context, grid, columns, rows, state);
  else {
    if (!themed) floor(context, width, height, ARENA_FLOOR, "arena");
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) {
      const tile = grid[y * columns + x];
      if (tile === VOID) continue;
      const left = x * TILE_SIZE, top = y * TILE_SIZE;
      if (themed) { drawEnergyTile(context, tile, left, top, state.mapTheme, state.blockColors?.[y * columns + x]); continue; }
      if (tile !== WALL && tile !== CRATE) continue;
      px(context, 'rgba(6,4,20,.32)', left + 3, top + 36, 37, 8);
      if (tile === WALL) drawWall(context, left, top, isArenaBoundary(arenaType, x, y));
      else drawCrate(context, left, top);
    }
  }
  const entry = { key, width, height, canvas: base, front };
  staticArenaLayers.set(canvas, entry);
  return entry;
}

const POWERUP_RAMPS = {
  fire: R.blue, bomb: R.purple, speed: R.teal, remote: R.red, glove: R.pink, kick: R.brass,
  bombPass: R.slate, blockPass: R.copper, suit: R.cyan, fullFire: R.purple,
};
/** Desenho de cada item dentro da cápsula (o centro da cápsula é 20,18). */
const POWERUP_ART = {
  fire: (s, ramp = R.cyan) => { s.poly([[22, 7], [12, 20], [18, 20], [15, 29], [28, 15], [21, 15], [25, 7]], ramp, (x, y) => 0.98 - (y - 7) / 40); },
  fullFire: (s) => { s.ball(20, 18, 10, 10, R.pink, { shine: false, bias: -0.1 }); POWERUP_ART.fire(s, R.gold); },
  speed: (s) => {
    s.ball(14, 26, 2.6, 2.6, R.gold).ball(25, 26, 2.6, 2.6, R.gold);
    s.poly([[11, 9], [19, 9], [20, 16], [29, 18], [30, 23], [10, 23]], R.white, (x, y) => 0.95 - (x - 10) / 50 - (y - 9) / 40); s.rect(10, 21, 20, 2, R.red[3]).line(20, 13, 17, 14, R.red[3]).line(21, 16, 18, 17, R.red[3]);
  },
  remote: (s) => {
    s.limb(24, 12, 1, 28, 5, 1, R.steel); s.ball(28, 5, 2.2, 2.2, R.gold); s.slab(12, 10, 16, 20, R.iron, { r: 4, light: 0.5 });
    s.slab(15, 13, 10, 4, R.moss, { r: 1, light: 0.8 }); s.ball(20, 23, 4, 4, R.red);
  },
  glove: (s) => {
    s.slab(14, 24, 13, 6, R.gold, { r: 2, light: 0.7 }); s.limb(12, 20, 3, 14, 15, 3, R.white); s.ball(21, 17, 8.5, 8, R.white);
    for (const x of [18, 22, 26]) s.line(x, 9 + Math.abs(22 - x) / 2, x, 13, R.white[1]);
  },
  kick: (s) => {
    s.poly([[13, 7], [22, 7], [22, 17], [30, 19], [31, 26], [12, 26]], R.red, (x, y) => 0.88 - (x - 12) / 40 - (y - 7) / 50); s.slab(11, 25, 21, 4, R.iron, { r: 1, light: 0.5 }); s.rect(13, 9, 9, 2, R.cream[4]);
    for (const [x, y] of [[6, 14], [5, 19], [7, 24]]) s.line(x, y, x + 3, y, "#ffffff");
  },
  blockPass: (s) => {
    s.block(9, 8, 14, 21, R.copper, { top: 7, r: 2 }); s.line(10, 20, 22, 20, R.copper[0]).line(16, 16, 16, 20, R.copper[0]);
    s.poly([[17, 16], [25, 16], [25, 11], [33, 19], [25, 27], [25, 22], [17, 22]], R.moss, 0.84);
  },
  suit: (s) => {
    s.poly([[20, 6], [31, 10], [30, 20], [20, 31], [10, 20], [9, 10]], R.white, (x, y) => (x < 20 ? 0.95 : 0.66) - (y - 6) / 70);
    s.poly([[20, 10], [27, 12.5], [26.5, 19], [20, 26.5], [13.5, 19], [13, 12.5]], R.blue, (x, y) => (x < 20 ? 0.8 : 0.56), { out: null }); s.poly([[21, 11], [16, 19], [19, 19], [18, 25], [24, 16], [21, 16]], R.gold, 0.85, { out: null });
  },
};
const powerupPiece = (type) => sculpt(`powerup:${type}`, 40, 40, (s) => {
  const ramp = POWERUP_RAMPS[type] || R.blue;
  // Cápsula de vidro com aro de metal, para o item saltar do chão.
  s.slab(4, 2, 32, 32, R.steel, { r: 9, light: 0.72, fall: 0.4 });
  s.slab(7, 5, 26, 26, ramp, { r: 7, light: 0.34, fall: -0.3, out: ramp[0] });
  POWERUP_ART[type]?.(s);
  s.line(9, 12, 9, 9, ramp[5]).line(9, 9, 13, 7, "#ffffff"); s.px(30, 27, ramp[5]).px(29, 28, ramp[5]);
});

function drawPowerup(context, powerup, animationTime) {
  const left = powerup.x * TILE_SIZE;
  const top = powerup.y * TILE_SIZE + Math.round(Math.sin(animationTime * 5 + powerup.id) * 2);
  const { type } = powerup;
  castShadow(context, left + 21, powerup.y * TILE_SIZE + 35, 14 - (powerup.y * TILE_SIZE - top) * 0.6, 4, 0.36);
  powerupPiece(type).draw(context, left, top);
  if (type === "bomb" || type === "bombPass") {
    drawCharge(context, left + 20, top + 18, false, true);
    if (type === "bombPass") for (const [x, flip] of [[8, -1], [32, 1]]) for (let i = 0; i < 3; i += 1) px(context, "#e8ffff", left + x - (flip > 0 ? i : -i), top + 16 - 2 + i, 1, 5 - i * 2 + (i === 2 ? 0 : 0) || 1);
  }
  // Reflexo que corre pela cápsula de tempos em tempos.
  const sweep = Math.floor(animationTime * 26 + powerup.id * 17) % 90;
  if (sweep < 26) for (let i = 0; i < 8; i += 1) { const x = 7 + sweep - i; if (x > 7 && x < 32) px(context, "rgba(255,255,255,.45)", left + x, top + 9 + i * 2, 2, 2); }
}

// Desenha a miniatura exatamente com os mesmos pixels usados na arena.
// O guia do menu chama esta função para que os ícones nunca fiquem diferentes
// do item que o jogador encontra durante a partida.
export function drawPowerupIcon(canvas, type) {
  const context = canvas?.getContext?.("2d");
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  drawPowerup(context, { id: 0, type, x: 0, y: 0 }, 0);
}

export function drawBlast(context, blast, animationTime, occupied) {
 const x=blast.x*TILE_SIZE,y=blast.y*TILE_SIZE;
 const remaining=Number.isFinite(blast.ttl)?Math.max(0,Math.min(BLAST_SECONDS,blast.ttl)):BLAST_SECONDS*.55;
 if(remaining<=0)return;
 const age=1-remaining/BLAST_SECONDS,growth=Math.min(1,.4+age*6);
 const strength=age<.18?.55+age*2.5:Math.max(.18,1-Math.pow((age-.18)/.82,2));
 // A geometria muda em 18 quadros por segundo. O estilo continua elétrico,
 // mas evita recalcular dezenas de curvas em todo refresh de monitores rápidos.
 const frame=Math.floor(animationTime*18);
 const noise=n=>{
  let value=(blast.x*73856093)^(blast.y*19349663)^(frame*83492791)^(n*2654435761);
  value=Math.imul(value^(value>>>16),2246822507);
  return ((value^(value>>>13))>>>0)/4294967295;
 };
 const links=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>occupied?.has((blast.x+dx)+','+(blast.y+dy)));
 const paths=links.length?links:[[1,0],[-1,0],[0,1],[0,-1]];
 context.save();context.beginPath();context.rect(x,y,TILE_SIZE,TILE_SIZE);context.clip();
 // The complete lethal cell remains tinted even during formation and dissipation.
 px(context,'rgba(71,176,213,.10)',x+1,y+1,38,38);
 context.lineJoin='round';context.lineCap='round';
 const stroke=(points,branch=false)=>{
  const layers=branch?[[`rgba(35,197,241,${.20*strength})`,3.5],[`rgba(220,255,255,${strength})`,.8]]:
   [[`rgba(31,166,219,${.14*strength})`,8],[`rgba(89,230,255,${.82*strength})`,2.4],[`rgba(235,255,255,${strength})`,.8]];
  for(const [color,width] of layers){context.strokeStyle=color;context.lineWidth=width;context.beginPath();points.forEach(([a,b],i)=>i?context.lineTo(x+a,y+b):context.moveTo(x+a,y+b));context.stroke();}
 };
 paths.forEach(([dx,dy],index)=>{
  const points=[[20,20]];
  for(let n=1;n<=6;n++){
   const length=n/6*20*growth,offset=n===6?0:(noise(index*13+n)-.5)*8;
   points.push([20+dx*length-dy*offset,20+dy*length+dx*offset]);
  }
  stroke(points);
  // Um único arco secundário alterna entre as direções. Antes cada braço
  // criava outro conjunto de traços, multiplicando o custo em explosões longas.
  if(age<.8&&index===frame%paths.length){const [a,b]=points[3],sign=noise(index+80)>.5?1:-1;
   stroke([[a,b],[a+dx*3-dy*sign*4,b+dy*3+dx*sign*4],[a-dy*sign*7,b+dx*sign*7],[a+dx*3-dy*sign*9,b+dy*3+dx*sign*9]],true);
  }
 });
 if(age>.65){context.fillStyle=`rgba(122,240,255,${strength})`;context.fillRect(x+8+noise(99)*22,y+8+noise(100)*22,1,2);}
 context.restore();
}

function drawBomb(context, bomb, animationTime) {
  let bombX = bomb.x;
  let bombY = bomb.y;
  let arc = 0;
  if (bomb.airborneTtl > 0 && Number.isFinite(bomb.throwFromX)) {
    const progress = 1 - bomb.airborneTtl / (bomb.throwDuration || 0.42);
    bombX = bomb.throwFromX + (bomb.x - bomb.throwFromX) * progress;
    bombY = bomb.throwFromY + (bomb.y - bomb.throwFromY) * progress;
    arc = Math.sin(progress * Math.PI) * TILE_SIZE * 3;
  } else if (bomb.slideVisualTtl > 0 && Number.isFinite(bomb.slideFromX)) {
    const progress = 1 - bomb.slideVisualTtl / (bomb.slideDuration || 0.12);
    bombX = bomb.slideFromX + (bomb.x - bomb.slideFromX) * progress;
    bombY = bomb.slideFromY + (bomb.y - bomb.slideFromY) * progress;
  }
  const x = Math.round((bombX + 0.5) * TILE_SIZE);
  const y = Math.round((bombY + 0.5) * TILE_SIZE - arc);
  const alert = bomb.fuse < 0.7 && Math.floor(animationTime * 12) % 2 === 0;
  castShadow(context, x + 1, y + arc + 14, 14 - arc / 14, 4, 0.36);
  drawCharge(context, x, y, alert);
}

function drawFallingBlock(context, block, animationTime) {
  const progress = 1 - block.ttl / (block.duration || 0.62);
  const left = block.x * TILE_SIZE;
  const targetTop = block.y * TILE_SIZE;
  const top = targetTop - (1 - progress) * 105;
  const flash = Math.floor(animationTime * 12) % 2 === 0;
  context.globalAlpha = 0.42 + progress * 0.35;
  px(context, flash ? "#ff365f" : "#ffd24d", left + 3, targetTop + 3, 34, 34);
  px(context, "#120b18", left + 8, targetTop + 8, 24, 24);
  context.globalAlpha = 1;
  px(context, "rgba(0,0,0,.45)", left + 5, targetTop + 31, 30, 6);
  drawWall(context, left, top, false);
  // Red warning stripe belongs only to the falling hazard.
  px(context, '#351323', left+10, top+28, 21, 5);
  for(let i=0;i<4;i++) px(context, '#ff688c', left+11+i*5, top+29, 3, 3);

}

const spriteMotion = new Map();
const CHARACTER_PALETTES = CHARACTERS;

function motionFor(player, animationTime) {
 const previous=spriteMotion.get(player.id);
 const dx=previous?player.x-previous.x:0,dy=previous?player.y-previous.y:0;
 const distance=Math.hypot(dx,dy);
 let direction=previous?.direction||'down';
 if(distance>.02)direction=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
 const lastMoved=distance>.02?animationTime:(previous?.lastMoved??-Infinity);
 const moving=animationTime-lastMoved<.12;
 // Drive the walk cycle by distance travelled (4 frames per footstep), so the
 // feet keep pace with the ground at any speed, power-ups included. Jumps
 // larger than a tile (respawns, teleports) do not count as walking.
 const stepped=distance<TILE_SIZE?distance:0;
 const walked=moving?(previous?.moving?previous.walked:STEP_LENGTH/4)+stepped:0;
 // Left unwrapped: sprites take it modulo their own cycle length.
 const frame=moving?Math.floor(walked/STEP_LENGTH*4):0;
 spriteMotion.set(player.id,{x:player.x,y:player.y,direction,lastMoved,moving,walked});
 return {direction,moving,frame};
}

function drawKnockedOutPlayer(context, player, palette, mapTheme) {
 if (mapTheme === 'harbor' && player.kind === 'bot') {
   drawHarborRobotWreck(context, player, performance.now() / 1000);
   return;
 }
 context.save(); context.globalAlpha = 0.72;
 context.translate(Math.round(player.x), Math.round(player.y)+5);
 context.rotate(-Math.PI/2); context.scale(0.72,0.72);
 drawCyborg(context,0,0,palette,{mood:'crying'}); context.restore();
}

/** Bolha de proteção: película de energia com brilho e faíscas dando a volta. */
function drawShieldBubble(context, x, y, time) {
  const image = sculpt("shield-bubble", 60, 64, (s) => {
    const ring = (rx, ry, color) => { for (let i = 0; i < 260; i += 1) { const a = (i / 260) * Math.PI * 2; s.px(30 + Math.cos(a) * rx, 32 + Math.sin(a) * ry, color); } };
    ring(26, 28, R.cyan[2]); ring(25, 27, R.cyan[3]); ring(24, 26, "rgba(124,246,255,.5)");
    for (let i = 0; i < 26; i += 1) { const a = Math.PI * (1.06 + i / 60); s.px(30 + Math.cos(a) * 21, 32 + Math.sin(a) * 23, "#ffffff").px(30 + Math.cos(a) * 20, 32 + Math.sin(a) * 22, R.cyan[5]); }
  });
  const alpha = context.globalAlpha;
  context.globalAlpha = 0.7 + Math.sin(time * 9) * 0.2;
  image.draw(context, x - 30, y - 32);
  context.globalAlpha = alpha;
  for (let i = 0; i < 3; i += 1) { const a = time * 4 + i * 2.1, sx = x + Math.cos(a) * 25, sy = y + Math.sin(a) * 27; px(context, R.cyan[3], sx - 2, sy, 5, 1); px(context, R.cyan[3], sx, sy - 2, 1, 5); px(context, "#ffffff", sx, sy, 1, 1); }
}

function drawPlayer(context, player, palette, animationTime, mapTheme) {
  if (!player.alive && !player.edgeActive) {
    drawKnockedOutPlayer(context, player, palette, mapTheme);
    return;
  }

  const motion = motionFor(player, animationTime);
  const x = Math.round(player.x);
  const y = Math.round(player.y);
  if (player.protected) {
    drawShieldBubble(context, x, y - 8, animationTime);
  }

  const harborBot = mapTheme === 'harbor' && player.kind === 'bot';
  if (!harborBot) castShadow(context, x, y + 15, 14, 4, 0.4);

  if (harborBot) drawHarborRobot(context, x, y, player.slot, motion, animationTime);
  else drawCyborg(context, x, y, palette, motion);
  if (player.edgeActive) {
    drawShieldBubble(context, x, y - 8, animationTime);
  }

  context.fillStyle = "#f7f3ff";
  context.font = "700 8px Silkscreen, monospace";
  context.textAlign = "center";
  context.textBaseline = "bottom";
  context.shadowColor = "#05070d";
  context.shadowBlur = 0;
  context.fillText(player.name, x, y - (harborBot ? 44 : 29));
}

function drawVictoryMascot(context, palette, elapsed) {
  const jump = Math.round(Math.abs(Math.sin(elapsed * 3.8)) * 12);
  for (let i = 0; i < 16; i++) px(context, ['#c8ff50','#a675ff','#55dff7'][i%3], 6 + (i*29)%98 + Math.sin(elapsed*1.8+i*2.1)*5, 4 + (elapsed*(18+i%4*5)+i*9)%76, 3, 4);
  drawCyborg(context, 56, 72-jump, palette, { mood: 'winner', moving: true, frame: Math.floor(elapsed*12)%8 });
}



function drawCryingMascot(context, palette, elapsed) {
  const y = 69 + Math.round(Math.abs(Math.sin(elapsed * 5.4)) * 2);
  drawCyborg(context, 56, y, palette, { mood: 'crying', moving: true, frame: Math.floor(elapsed*8)%8 });
  const fall = Math.round((elapsed*24)%24);
  px(context, '#55dff7', 49, y-8+fall, 2, 4);
  px(context, '#55dff7', 60, y-8+(fall+10)%24, 2, 4);
}



function drawJugglingBomb(context,x,y,sparkFrame) { drawCharge(context,x,y,Boolean(sparkFrame),true); }

function drawJugglingMascot(context, elapsed) {
  const palette = CHARACTER_PALETTES[0];
  const x = 60;
  const sway = Math.round(Math.sin(elapsed * 2.5));
  const y = 105 + Math.abs(sway);
  const leftHandX = x - 20;
  const rightHandX = x + 20;
  const catchHeight = y - 26;
  for (let index = 0; index < 3; index += 1) {
    const fullPhase = (elapsed * 0.82 + index * (2 / 3)) % 2;
    const movingRight = fullPhase < 1;
    const throwProgress = fullPhase % 1;
    const fromX = movingRight ? leftHandX : rightHandX;
    const toX = movingRight ? rightHandX : leftHandX;
    const bombX = fromX + (toX - fromX) * throwProgress;
    const bombY = catchHeight - Math.sin(throwProgress * Math.PI) * 34;
    drawJugglingBomb(context, bombX, bombY, (Math.floor(elapsed * 12) + index) % 2);
  }

  context.save(); context.translate(x,y); context.scale(1.3,1.3);
  drawCyborg(context,0,0,palette,{mood:'winner',moving:true,frame:Math.floor(elapsed*8)%8});
  context.restore();
}

export function startMenuMascotAnimation(canvas) {
  const context = canvas?.getContext("2d", { alpha: true, desynchronized: true });
  if (!context) return () => {};
  const startedAt = performance.now();
  let animationFrameId;
  const frame = (now) => {
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.scale(3, 3);
    drawJugglingMascot(context, (now - startedAt) / 1000);
    context.restore();
    animationFrameId = requestAnimationFrame(frame);
  };
  animationFrameId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(animationFrameId);
}

export function startResultCharacterAnimation(canvas, slot = 0, mood = "crying") {
  const context = canvas?.getContext("2d", { alpha: true, desynchronized: true });
  if (!context) return () => {};
  const palette = CHARACTER_PALETTES[slot] || CHARACTER_PALETTES[0];
  const startedAt = performance.now();
  let animationFrameId;
  const frame = (now) => {
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (mood === "winner") drawVictoryMascot(context, palette, (now - startedAt) / 1000);
    else drawCryingMascot(context, palette, (now - startedAt) / 1000);
    animationFrameId = requestAnimationFrame(frame);
  };
  animationFrameId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(animationFrameId);
}
export function startVictoryAnimation(canvas, slot = 0) {
  const context = canvas?.getContext("2d", { alpha: true, desynchronized: true });
  if (!context) return () => {};
  const palette = CHARACTER_PALETTES[slot] || CHARACTER_PALETTES[0];
  const startedAt = performance.now();
  let animationFrameId;
  const frame = (now) => {
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawVictoryMascot(context, palette, (now - startedAt) / 1000);
    animationFrameId = requestAnimationFrame(frame);
  };
  animationFrameId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(animationFrameId);
}

let reducedMotionQuery = null;
function prefersReducedMotion() {
  reducedMotionQuery ??= typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  return Boolean(reducedMotionQuery?.matches);
}

export function renderGame(canvas, state) {
  if (!state) return;
  let context = gameContexts.get(canvas);
  if (!context) {
    // desynchronized reduz a fila entre o desenho e a composição quando o
    // navegador oferece esse recurso; navegadores sem suporte apenas o ignoram.
    context = canvas.getContext("2d", { alpha: false, desynchronized: true });
    gameContexts.set(canvas, context);
  }
  const { width: columns, height: rows } = arenaDimensions(state.arenaType);
  const width = columns * TILE_SIZE;
  const height = rows * TILE_SIZE;
  const grid = state.grid || ".".repeat(columns * rows);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const animationTime = performance.now() / 1000;
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, width, height);
  const { canvas: scenery, front } = staticArenaLayer(canvas, grid, state.arenaType, columns, rows, width, height, state);
  context.drawImage(scenery, 0, 0);
  if (state.mapTheme === 'harbor') {
    drawWater(context, grid, columns, rows, prefersReducedMotion() ? 0 : animationTime);
    drawHarborWaterDetails(context, grid, columns, rows, prefersReducedMotion() ? 0 : animationTime);
  }
  const pierStage = state.pierStage;
  if (state.mapTheme === 'pier') drawPierWater(context, grid, columns, rows, prefersReducedMotion() ? 0 : animationTime, pierStage);
  const catStage = state.catStage;
  if (catStage) drawCatFloor(context, catStage, animationTime);
  const pondStage = state.pondStage;
  if (pondStage) drawPondFloor(context, grid, columns, rows, pondStage, animationTime, { reducedMotion: prefersReducedMotion() });
  const fairStage = state.fairStage;
  if (fairStage) drawFairFloor(context, fairStage, animationTime);
  const plantStage = state.plantStage;
  if (plantStage) drawPlantFloor(context, grid, columns, rows, plantStage, animationTime, { reducedMotion: prefersReducedMotion() });
  const cargoStage = state.cargoStage;
  if (cargoStage) drawCargoFloor(context, cargoStage, animationTime, { reducedMotion: prefersReducedMotion() });
  const towerStage = state.towerStage;
  if (towerStage) drawTowerFloor(context, towerStage, animationTime, { reducedMotion: prefersReducedMotion() });
  const coreStage = state.coreStage;
  if (coreStage) drawCoreFloor(context, coreStage, animationTime, { reducedMotion: prefersReducedMotion() });
  const factoryStage = state.factoryStage;
  if (factoryStage) drawFactoryFloor(context, factoryStage, animationTime, { reducedMotion: prefersReducedMotion() });
  // Batalha final: cada arena traz o próprio desenho (`bossArt`), com o mesmo contrato das outras fases.
  const { bossArt, bossView } = state;
  bossArt?.drawFloor(context, bossView, animationTime, { grid, columns, rows, reducedMotion: prefersReducedMotion() });
  const krakenStage = state.krakenStage;
  if (krakenStage) {
    let waterRows = 0;
    while (waterRows < rows && grid[waterRows * columns + 1] === VOID) waterRows += 1;
    const time = prefersReducedMotion() ? 0 : animationTime;
    drawKrakenWater(context, columns, waterRows, time);
    const hero = state.players?.[0];
    drawKrakenBack(context, krakenStage, animationTime, hero?.alive ? hero : null, waterRows * TILE_SIZE);
  }
  for (const powerup of state.powerups || []) drawPowerup(context, powerup, animationTime);
  liveDischargeKeys.clear();
  for (const { x, y } of state.blasts || []) liveDischargeKeys.add(`${x},${y}`);
  for (const blast of state.blasts || []) drawBlast(context, blast, animationTime, liveDischargeKeys);
  for (const bomb of state.bombs || []) drawBomb(context, bomb, animationTime);
  const forestStage = state.forestStage;
  for (const reward of state.quarryStage?.rewards || []) drawReward(context, reward, animationTime);
  if (state.arcadeStage) drawArcadeEntities(context, state.arcadeStage, animationTime);
  // Quem está mais embaixo na tela está mais perto: personagens e inimigos são pintados de trás para a frente.
  const cast = (state.players || []).map((player) => ({ y: player.y, draw: () => drawPlayer(context, player, CHARACTER_PALETTES[player.slot] || CHARACTER_PALETTES[0], animationTime, state.mapTheme) }));
  for (const enemy of forestStage?.enemies || []) cast.push({ y: enemy.y, draw: () => drawForestInsect(context, enemy, animationTime) });
  if (forestStage?.cage) cast.push({ y: (forestStage.cage.y + 0.5) * TILE_SIZE, draw: () => drawCaptainCage(context, forestStage.cage, animationTime) });
  for (const golem of state.quarryStage?.golems || []) cast.push({ y: golem.y, draw: () => drawGolem(context, golem, animationTime) });
  const drawCast = () => { for (const actor of cast.sort((a, b) => a.y - b.y)) actor.draw(); };
  // Pontas de caixas e pedras que escondem quem está atrás.
  const drawFront = () => context.drawImage(front, 0, 0);
  // Nestas fases o jogador entra na fila de profundidade da própria fase, junto com os inimigos dela.
  const depth = { heroY: state.players?.[0]?.y ?? 0, grid, columns, rows, drawHero: drawCast, drawFront };
  const ownDepth = bossArt || factoryStage || coreStage || towerStage || pierStage || catStage || pondStage || fairStage || plantStage || cargoStage;
  if (!ownDepth) { drawCast(); drawFront(); }
  if (krakenStage) drawKrakenFront(context, krakenStage, animationTime);
  if (pierStage) {
    drawPierEntities(context, pierStage, animationTime, depth);
    drawPierAmbience(context, width, height, animationTime, { reducedMotion: prefersReducedMotion() });
  }
  if (catStage) {
    drawCatEntities(context, catStage, animationTime, depth);
    drawCatAmbience(context, width, height, animationTime, catStage, { reducedMotion: prefersReducedMotion() });
  }
  if (pondStage) {
    drawPondEntities(context, pondStage, animationTime, depth);
    drawPondAmbience(context, width, height, animationTime, pondStage, { reducedMotion: prefersReducedMotion() });
  }
  if (fairStage) {
    drawFairEntities(context, fairStage, animationTime, depth);
    drawFairAmbience(context, width, height, animationTime, fairStage, { reducedMotion: prefersReducedMotion() });
  }
  if (plantStage) {
    drawPlantEntities(context, plantStage, animationTime, depth);
    drawPlantAmbience(context, width, height, animationTime, plantStage, { reducedMotion: prefersReducedMotion() });
  }
  if (cargoStage) {
    drawCargoEntities(context, cargoStage, animationTime, depth);
    drawCargoAmbience(context, width, height, animationTime, cargoStage, { reducedMotion: prefersReducedMotion() });
  }
  if (towerStage) {
    drawTowerEntities(context, towerStage, animationTime, depth);
    drawTowerAmbience(context, width, height, animationTime, towerStage, { reducedMotion: prefersReducedMotion() });
  }
  if (coreStage) {
    drawCoreEntities(context, coreStage, animationTime, depth);
    drawCoreAmbience(context, width, height, animationTime, coreStage, { reducedMotion: prefersReducedMotion() });
  }
  if (factoryStage) {
    drawFactoryEntities(context, factoryStage, animationTime, depth);
    drawFactoryAmbience(context, width, height, animationTime, factoryStage, { reducedMotion: prefersReducedMotion() });
  }
  bossArt?.drawEntities(context, bossView, animationTime, depth);
  bossArt?.drawAmbience?.(context, width, height, animationTime, bossView, { reducedMotion: prefersReducedMotion() });
  const quarryStage = state.quarryStage;
  if (quarryStage) {
    for (const pebble of quarryStage.pebbles) drawPebble(context, pebble, animationTime);
    drawQuarryAmbience(context, width, height, animationTime, { reducedMotion: prefersReducedMotion() });
  }
  if (state.mapTheme === 'forest') {
    const occupants = [];
    for (const player of state.players || []) if (player.alive) occupants.push(player);
    for (const enemy of forestStage?.enemies || []) occupants.push(enemy);
    for (const bomb of state.bombs || []) occupants.push({ x: (bomb.x + 0.5) * TILE_SIZE, y: (bomb.y + 0.5) * TILE_SIZE });
    drawForestCanopies(context, grid, columns, rows, animationTime, occupants);
    drawForestAmbience(context, width, height, animationTime, { reducedMotion: prefersReducedMotion() });
  }
  if (state.mapTheme === 'harbor') drawHarborAmbience(context, width, height, animationTime, { reducedMotion: prefersReducedMotion() });
  for (const block of state.fallingBlocks || []) drawFallingBlock(context, block, animationTime);
}
