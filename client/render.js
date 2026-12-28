import { drawArenaProp, isArenaArtReady } from "./arena-art.js";
import { drawEnergyTile } from './map-art.js';
import { drawForestAmbience, drawForestCanopies, drawForestGroundDetails, drawForestHedge, drawForestPillar, drawForestStump } from "./forest-art.js";
import { drawCaptainCage, drawForestInsect } from "./forest-creatures.js";
import { drawGolem, drawPebble, drawQuarryAmbience, drawQuarryBoundary, drawQuarryFloor, drawQuarryPillar, drawQuarryRock, drawReward } from "./quarry-art.js";
import { drawKrakenBack, drawKrakenFront, drawKrakenStatic, drawKrakenWater } from "./kraken-art.js";
import { drawArcadeEntities, drawArcadeStatic } from "./arcade-art.js";
import { drawPierAmbience, drawPierEntities, drawPierStatic, drawPierWater } from "./pier-art.js";
import { drawCatAmbience, drawCatEntities, drawCatFloor, drawCatStatic } from "./cat-art.js";
import { drawCargoAmbience, drawCargoEntities, drawCargoFloor, drawCargoStatic } from "./cargo-art.js";
import { drawPlantAmbience, drawPlantEntities, drawPlantFloor, drawPlantStatic } from "./plant-art.js";
import { drawPondAmbience, drawPondEntities, drawPondFloor, drawPondStatic } from "./pond-art.js";
import { drawHarborAmbience, drawHarborRobot, drawHarborRobotWreck, drawHarborStatic, drawHarborWaterDetails } from "./harbor-art.js";
import { CHARACTERS, drawCyborg, drawCharge } from "./identity.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { arenaDimensions, isArenaBoundary } from "../shared/arena.js";
import { BLAST_SECONDS, CRATE, EMPTY, PLAYER_COLORS, TILE_SIZE, VOID, WALL } from "../shared/constants.js";

// Os mapas são fracos (WeakMap): quando a tela remove um canvas, o navegador
// pode liberar automaticamente o contexto e o cache associados a ele.
const gameContexts = new WeakMap();
const staticArenaLayers = new WeakMap();
// Reutilizado entre quadros para não criar Set e strings intermediárias com
// map() durante cada desenho da arena.
const liveDischargeKeys = new Set();
const harborWaterFrames = Array.from({ length: 6 }, (_, index) => {
  const image = new Image();
  image.src = `/raivolt-water-0${index + 1}.png`;
  return image;
});
const forestGrassSprite = new Image();
forestGrassSprite.src = "/raivolt-forest-grass.png";

const px = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
};

// Quiet matte surfaces: navigable floor, solid steel and segmented breakable cover.
function drawFloor(context,left,top,x,y) {
 // Broad slate panels: restrained material shading leaves the action readable.
 px(context,'#111e2a',left,top,40,40);
 px(context,(x+y)%2?'#1b2d3a':'#1d303d',left+1,top+1,39,39);
 px(context,'#263b48',left+2,top+1,36,1);
 px(context,'#213440',left+2,top+2,36,7);
 px(context,'#152530',left+2,top+36,36,3);
 px(context,'#172834',left+37,top+3,2,33);
 // Very occasional wear, never repeated circuitry or blinking decorations.
 if((x*7+y*3)%11===0){px(context,'#2a404b',left+27,top+29,5,1);px(context,'#152631',left+30,top+30,4,1);}
}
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

function drawForestFloor(context,left,top,x,y) {
  const shade = (x * 13 + y * 7) % 3;
  px(context, '#12232c', left, top, 40, 40);
  px(context, shade === 0 ? '#27434a' : '#2b484e', left + 1, top + 1, 38, 38);
  px(context, '#3b6260', left + 3, top + 4, 7, 2);
  px(context, '#1b343d', left + 20, top + 6, 12, 2);
  px(context, '#46716b', left + 24, top + 10, 5, 2);
  px(context, '#18323b', left + 4, top + 17, 10, 2);
  px(context, '#426b69', left + 11, top + 26, 7, 2);
  px(context, '#19343c', left + 27, top + 30, 8, 2);
  if ((x * 5 + y * 3) % 3 === 0) {
    px(context, '#77a18d', left + 7, top + 9, 2, 3);
    px(context, '#5d928b', left + 9, top + 8, 2, 2);
    px(context, '#83a996', left + 30, top + 22, 2, 3);
  } else {
    px(context, '#68918e', left + 22, top + 14, 2, 3);
    px(context, '#709b94', left + 24, top + 13, 2, 2);
    px(context, '#5d8989', left + 6, top + 31, 2, 2);
  }
  if ((x + y) % 4 === 0) px(context, '#81aaa0', left + 17, top + 20, 2, 2);
}

function drawForestBoundary(context,left,top,x,y,columns,rows) {
  const horizontal=x>0&&x<columns-1;
  const upper=y===0;
  px(context,'#2c241d',left,top,40,40);
  if (horizontal) {
    px(context,'#533a25',left+1,top+2,38,36);
    px(context,'#8a5b31',left+3,top+4,34,30);
    px(context,'#b77a3b',left+4,top+5,32,5);
    px(context,'#634329',left+3,top+14,34,3);
    px(context,'#a66c36',left+4,top+19,32,8);
    px(context,'#583b28',left+3,top+29,34,5);
    px(context,'#d3984b',left+5,top+6,2,27);
    px(context,'#d3984b',left+32,top+6,2,27);
    if (upper) {
      drawForestHedge(context,left,top-2,40,20,x,y);
      px(context,'#32251c',left,top+15,40,3);
    } else {
      for (const [dx,dw] of [[4,5],[17,4],[30,6]]) {
        px(context,'#2e7c36',left+dx,top-1,dw,8);
        px(context,'#70a943',left+dx+1,top,dw-2,3);
      }
    }
  } else {
    const leftEdge=x===0;
    drawForestHedge(context,left,top,40,40,x,y);
    px(context,'#35271c',left+(leftEdge?17:3),top,20,40);
    px(context,'#704627',left+(leftEdge?20:6),top+2,14,36);
    px(context,'#a36a35',left+(leftEdge?21:7),top+3,3,33);
    px(context,'#553821',left+(leftEdge?31:17),top+2,3,36);
    px(context,'#c28b45',left+(leftEdge?22:8),top+5,8,2);
    px(context,'#432e20',left+(leftEdge?21:7),top+18,13,2);
  }
  px(context,'#1c201a',left,top,40,2);
}


/**
 * Desenha piso, paredes e caixas uma única vez em um canvas auxiliar.
 * A camada só é refeita quando a string da grade muda, como após uma explosão.
 * Isso elimina centenas de fillRect repetidos em cada frame da partida.
 * A chave inclui o carregamento de arena-props.png para não fixar o desenho provisório.
 */
function staticArenaLayer(canvas, grid, arenaType, columns, rows, width, height, state) {
  const themed = state.mapId && state.mapId !== 'original';
  const harbor = state.mapTheme === 'harbor';
  const forest = state.mapTheme === 'forest';
  const quarry = state.mapTheme === 'quarry';
  const forestArtworkReady = forest && forestGrassSprite.complete && forestGrassSprite.naturalWidth;
  // A jaula da fase 2 ocupa uma célula de toco, mas é desenhada à parte (camada animada).
  const cageTile = state.forestStage?.cage;
  const key = `${arenaType}:${isArenaArtReady()}:${forestArtworkReady}:${grid}:${state.mapTheme}:${state.blockColors}:${cageTile ? `${cageTile.x},${cageTile.y}` : ''}`;
  const cached = staticArenaLayers.get(canvas);
  if (cached?.key === key && cached.width === width && cached.height === height) {
    return cached.canvas;
  }

  const layer = canvas.ownerDocument.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const context = layer.getContext("2d", { alpha: false });
  context.imageSmoothingEnabled = false;
  px(context, "#07111c", 0, 0, width, height);
  if (state.mapTheme === 'arcade') {
    // Dentro da máquina do fliperama: labirinto de neon do VOLT BLASTER.
    drawArcadeStatic(context, grid, columns, rows);
    staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
    return layer;
  }
  if (state.mapTheme === 'cat') {
    // No alto da rede elétrica: os cabos e disjuntores são animados, o resto é fixo.
    drawCatStatic(context, grid, columns, rows, state.catStage?.lines.map((line) => line.fuse));
    staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
    return layer;
  }
  if (state.mapTheme === 'pond') {
    // Lago do parque: gramado, caminhos e tanques fixos; peixes, água e avisos são animados.
    drawPondStatic(context, grid, columns, rows);
    staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
    return layer;
  }
  if (state.mapTheme === 'plant') {
    // Sala de máquinas da usina: geradores, reator, robôs e a iluminação são animados.
    drawPlantStatic(context, grid, columns, rows);
    staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
    return layer;
  }
  if (state.mapTheme === 'cargo') {
    // Armazém do porto à noite: contêineres, esteiras, holofotes e o guindaste são animados.
    drawCargoStatic(context, grid, columns, rows);
    staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
    return layer;
  }
  if (state.mapTheme === 'pier') {
    // Debaixo do cais: tábuas e caixotes fixos; a água dos poços é animada a cada quadro.
    drawPierStatic(context, grid, columns, rows);
    staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
    return layer;
  }
  if (state.mapTheme === 'kraken') {
    // Luta contra o Kraken: só a praia é fixa; o mar é animado a cada quadro.
    drawKrakenStatic(context, grid, columns, rows);
    staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
    return layer;
  }
  if (forest && forestGrassSprite.complete && forestGrassSprite.naturalWidth) {
    // Use the grass sprite as one large continuous surface instead of
    // shrinking the same square into every 40px cell.
    context.drawImage(forestGrassSprite, 0, 0, width, height);
    context.globalCompositeOperation = 'source-atop';
    context.fillStyle = 'rgba(79,130,101,.30)';
    context.fillRect(0,0,width,height);
    context.globalCompositeOperation = 'source-over';
  }

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const tile = grid[y * columns + x];
      if (tile === VOID) continue;
      const left = x * TILE_SIZE;
      const top = y * TILE_SIZE;
      if (themed) {
        drawEnergyTile(context, tile, left, top, state.mapTheme, state.blockColors?.[y * columns + x]);
        continue;
      }
      if (harbor) continue;
      if (quarry) {
        drawQuarryFloor(context, left, top, x, y);
        continue;
      }
      if (forest) {
        if (!forestGrassSprite.complete || !forestGrassSprite.naturalWidth) drawForestFloor(context, left, top, x, y);
      }
      else drawFloor(context, left, top, x, y);
      if (forest) continue;
      if (tile === WALL) drawWall(context, left, top, isArenaBoundary(arenaType, x, y));
      else if (tile === CRATE) drawCrate(context, left, top);
    }
  }

  if (harbor) drawHarborStatic(context, grid, columns, rows);

  if (quarry) {
    // Bordas primeiro; pilares e rochas de cima para baixo, para o topo de uma
    // pedra não ser coberto pela de trás.
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        const tile = grid[y * columns + x];
        const left = x * TILE_SIZE, top = y * TILE_SIZE;
        if (tile === WALL && isArenaBoundary(arenaType, x, y)) drawQuarryBoundary(context, left, top, x, y);
        else if (tile === WALL) drawQuarryPillar(context, left, top, x, y);
        else if (tile === CRATE) drawQuarryRock(context, left, top, x, y);
      }
    }
  }

  if (forest) {
    drawForestGroundDetails(context, grid, columns, rows);
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        const tile = grid[y * columns + x];
        if (tile === WALL) {
          if (isArenaBoundary(arenaType, x, y)) drawForestBoundary(context,x*TILE_SIZE,y*TILE_SIZE,x,y,columns,rows);
          else drawForestPillar(context,x*TILE_SIZE,y*TILE_SIZE,x,y);
        } else if (tile === CRATE && !(cageTile?.x === x && cageTile?.y === y)) drawForestStump(context,x*TILE_SIZE,y*TILE_SIZE,x,y);
      }
    }
  }

  staticArenaLayers.set(canvas, { key, width, height, canvas: layer });
  return layer;
}

function drawHarborWater(context, grid, columns, rows, animationTime) {
  const frame = harborWaterFrames[Math.floor(animationTime * 12) % harborWaterFrames.length];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      if (grid[y * columns + x] !== VOID) continue;
      const left = x * TILE_SIZE, top = y * TILE_SIZE;
      if (frame.complete && frame.naturalWidth) context.drawImage(frame, left, top, TILE_SIZE, TILE_SIZE);
      else {
        px(context, '#0875bd', left, top, TILE_SIZE, TILE_SIZE);
        px(context, '#33c9ef', left + 5, top + 8, 8, 2);
        px(context, '#07518f', left + 20, top + 25, 10, 2);
      }
    }
  }
}

const POWERUP_COLORS = {
  fire: ["#327cbb", "#b5faff"], bomb: ["#776dff", "#dad5ff"], speed: ["#26d7f2", "#c8ff50"],
  remote: ["#ff4f7d", "#ffe45c"], glove: ["#ff79b8", "#fff0f7"], kick: ["#f2b43d", "#fff173"],
  bombPass: ["#7774a8", "#8ff4ff"], blockPass: ["#b76b3e", "#f2b35e"], suit: ["#55dff7", "#ecffff"],
  fullFire: ["#7859d0", "#b5faff"],
};

function drawPowerup(context, powerup, animationTime) {
  const left = powerup.x * TILE_SIZE;
  const top = powerup.y * TILE_SIZE + Math.round(Math.sin(animationTime * 5 + powerup.id) * 2);
  const [main, light] = POWERUP_COLORS[powerup.type] || POWERUP_COLORS.fire;
  const pulse = Math.floor(animationTime * 8 + powerup.id) % 2;
  px(context, "rgba(0,0,0,.38)", left + 8, top + 31, 25, 4);
  px(context, "#090c18", left + 5, top + 5, 30, 29);
  px(context, pulse ? "#4b3d74" : "#332a55", left + 7, top + 7, 26, 25);
  px(context, main, left + 9, top + 9, 22, 21);
  px(context, light, left + 11, top + 10, 18, 3);
  px(context, "rgba(8,10,20,.4)", left + 11, top + 27, 18, 2);

  if (powerup.type === "fire" || powerup.type === "fullFire") {
    px(context, "#e4ffff", left + 20, top + 13, 6, 5);
    px(context, "#65f5ff", left + 16, top + 17, 8, 5);
    px(context, "#e4ffff", left + 19, top + 21, 5, 4);
    px(context, "#65f5ff", left + 16, top + 25, 5, 4);
    if (powerup.type === "fullFire") px(context, "#ffffff", left + 12, top + 12, 4, 4);
  } else if (powerup.type === "bomb" || powerup.type === "bombPass") {
    drawCharge(context, left + 20, top + 21, false, true);
    if (powerup.type === "bombPass") {
      px(context, "#ecffff", left + 10, top + 19, 4, 4);
      px(context, "#ecffff", left + 27, top + 19, 4, 4);
    }
  } else if (powerup.type === "speed") {
    px(context, "#071522", left + 12, top + 22, 17, 6);
    px(context, "#f4ffff", left + 14, top + 16, 9, 8);
    px(context, "#c8ff50", left + 22, top + 20, 7, 5);
    px(context, "#071522", left + 15, top + 28, 4, 3);
    px(context, "#071522", left + 25, top + 28, 4, 3);
  } else if (powerup.type === "remote") {
    px(context, "#151627", left + 13, top + 13, 14, 16);
    px(context, "#f4f2ff", left + 15, top + 15, 10, 4);
    px(context, "#ff365f", left + 17, top + 22, 6, 5);
    px(context, "#ffe45c", left + 24, top + 11, 3, 4);
  } else if (powerup.type === "glove") {
    px(context, "#7e244e", left + 13, top + 18, 15, 10);
    px(context, "#fff0f7", left + 15, top + 14, 4, 9);
    px(context, "#fff0f7", left + 20, top + 13, 4, 10);
    px(context, "#fff0f7", left + 25, top + 16, 4, 9);
  } else if (powerup.type === "kick") {
    px(context, "#3e2630", left + 13, top + 14, 8, 13);
    px(context, "#fff173", left + 16, top + 15, 7, 10);
    px(context, "#fff173", left + 21, top + 22, 9, 6);
    px(context, "#3e2630", left + 13, top + 27, 17, 3);
  } else if (powerup.type === "blockPass") {
    px(context, "#542719", left + 12, top + 14, 17, 15);
    px(context, "#ffd174", left + 14, top + 16, 5, 11);
    px(context, "#ffd174", left + 23, top + 16, 4, 11);
    px(context, "#33223a", left + 19, top + 19, 4, 8);
  } else if (powerup.type === "suit") {
    px(context, "#ecffff", left + 13, top + 13, 14, 5);
    px(context, "#166a9e", left + 14, top + 18, 12, 8);
    px(context, "#ecffff", left + 17, top + 18, 6, 10);
    px(context, "#166a9e", left + 19, top + 20, 3, 5);
  }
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
  px(context, "rgba(0,0,0,.35)", x - 12, y + 12, 27, 5);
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

function drawPlayer(context, player, palette, animationTime, mapTheme) {
  if (!player.alive && !player.edgeActive) {
    drawKnockedOutPlayer(context, player, palette, mapTheme);
    return;
  }

  const motion = motionFor(player, animationTime);
  const x = Math.round(player.x);
  const y = Math.round(player.y);
  if (player.protected) {
    const pulse = 18 + Math.sin(animationTime * 8 + player.slot) * 2;
    context.strokeStyle = Math.floor(animationTime * 10) % 2 ? "#7ff9ff" : "#f4ffff";
    context.lineWidth = 3;
    context.globalAlpha = 0.72;
    context.beginPath();
    context.arc(x, y - 4, pulse, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
  }

  const harborBot = mapTheme === 'harbor' && player.kind === 'bot';
  if (!harborBot) px(context, "rgba(0,0,0,.42)", x - 13, y + 12, 26, 5);

  if (harborBot) drawHarborRobot(context, x, y, player.slot, motion, animationTime);
  else drawCyborg(context, x, y, palette, motion);
  if (player.edgeActive) {
    context.strokeStyle = "#55dff7";
    context.lineWidth = 2;
    context.globalAlpha = 0.85;
    context.strokeRect(x - 15, y - 17, 30, 30);
    context.globalAlpha = 1;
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
  context.drawImage(
    staticArenaLayer(canvas, grid, state.arenaType, columns, rows, width, height, state),
    0,
    0,
  );
  if (state.mapTheme === 'harbor') {
    drawHarborWater(context, grid, columns, rows, animationTime);
    drawHarborWaterDetails(context, grid, columns, rows, prefersReducedMotion() ? 0 : animationTime);
  }
  const pierStage = state.pierStage;
  if (state.mapTheme === 'pier') drawPierWater(context, grid, columns, rows, prefersReducedMotion() ? 0 : animationTime, pierStage);
  const catStage = state.catStage;
  if (catStage) drawCatFloor(context, catStage, animationTime);
  const pondStage = state.pondStage;
  if (pondStage) drawPondFloor(context, grid, columns, rows, pondStage, animationTime, { reducedMotion: prefersReducedMotion() });
  const plantStage = state.plantStage;
  if (plantStage) drawPlantFloor(context, grid, columns, rows, plantStage, animationTime, { reducedMotion: prefersReducedMotion() });
  const cargoStage = state.cargoStage;
  if (cargoStage) drawCargoFloor(context, cargoStage, animationTime, { reducedMotion: prefersReducedMotion() });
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
  if (forestStage?.cage) drawCaptainCage(context, forestStage.cage, animationTime);
  for (const reward of state.quarryStage?.rewards || []) drawReward(context, reward, animationTime);
  if (state.arcadeStage) drawArcadeEntities(context, state.arcadeStage, animationTime);
  for (const player of state.players || []) drawPlayer(context, player, CHARACTER_PALETTES[player.slot] || CHARACTER_PALETTES[0], animationTime, state.mapTheme);
  for (const enemy of forestStage?.enemies || []) drawForestInsect(context, enemy, animationTime);
  if (krakenStage) drawKrakenFront(context, krakenStage, animationTime);
  if (pierStage) {
    drawPierEntities(context, pierStage, animationTime);
    drawPierAmbience(context, width, height, animationTime, { reducedMotion: prefersReducedMotion() });
  }
  if (catStage) {
    drawCatEntities(context, catStage, animationTime);
    drawCatAmbience(context, width, height, animationTime, catStage, { reducedMotion: prefersReducedMotion() });
  }
  if (pondStage) {
    drawPondEntities(context, pondStage, animationTime);
    drawPondAmbience(context, width, height, animationTime, pondStage, { reducedMotion: prefersReducedMotion() });
  }
  if (plantStage) {
    drawPlantEntities(context, plantStage, animationTime);
    drawPlantAmbience(context, width, height, animationTime, plantStage, { reducedMotion: prefersReducedMotion() });
  }
  if (cargoStage) {
    drawCargoEntities(context, cargoStage, animationTime);
    drawCargoAmbience(context, width, height, animationTime, cargoStage, { reducedMotion: prefersReducedMotion() });
  }
  const quarryStage = state.quarryStage;
  if (quarryStage) {
    for (const golem of quarryStage.golems) drawGolem(context, golem, animationTime);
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
