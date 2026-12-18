import { ATLAS } from './cyborg-atlas-data.js';
import { buildWalkSheet, drawWalkFrame } from './cyborg-walk.js';

const sheets = Array.from({ length: 8 }, (_, slot) => {
  if (typeof Image === 'undefined') return null;
  const image = new Image();
  const entry = { image, ready: false, failed: false };
  image.onload = () => { entry.ready = true; };
  image.onerror = () => { entry.failed = true; };
  image.src = `/cyborg-${slot + 1}.png`;
  return entry;
});

export function spriteFrame({direction='down',frame=0,moving=false,mood='idle'}={}) {
  const row=mood==='winner'?3:direction==='up'?2:(direction==='left'||direction==='right')?1:0;
  const cycle=((frame%12)+12)%12;
  let column=0, bob=0;
  if(moving&&row===1) {
    // Side view: columns 1-3 are all wide strides, so alternate them with the
    // passing pose (0). Legs visibly open and close on every step instead of
    // holding a frozen stride while the body glides. The body rises slightly
    // on the passing pose, like a real step.
    const phase=Math.floor(cycle/3);
    column=[1,0,3,0][phase];
    bob=column===0?1:0;
  } else if(moving) {
    column=[0,1,2,3,2,1][Math.floor(cycle/2)];
  }
  return { source: ATLAS.frames[row*4+column], mirror: direction==='left', row, column, bob };
}

// Keep one scale across all frames. Crops remove transparent gutters, not artwork.
// All frames share a foot anchor so differing source margins never cause skating.
export function drawAtlasFrame(context,image,x,y,options={}) {
  const frame=spriteFrame(options);
  const {source,mirror,bob}=frame;
  const [sx,sy,sw,sh]=source;
  const scale=46/ATLAS.bodyHeight;
  context.save();
  context.imageSmoothingEnabled=false;
  
  context.translate(Math.round(x),Math.round(y)+18-bob);
  if(mirror)context.scale(-1,1);
  if(options.mood==='crying')context.translate(0,1);
  context.drawImage(image,sx,sy,sw,sh,-Math.round(sw*scale/2),-Math.round(sh*scale),Math.round(sw*scale),Math.round(sh*scale));
  context.restore();
}

// Walk sheets are generated once per player colour, after both its atlas and
// the unrecoloured reference (slot 1, used to find the hips) have loaded.
function walkSheetFor(entry) {
  if (entry.walk !== undefined) return entry.walk;
  const reference = sheets[0];
  if (!reference?.ready) return null;
  try { entry.walk = buildWalkSheet(entry.image, reference.image); }
  catch { entry.walk = null; }
  return entry.walk;
}

export function drawAtlasCyborg(context,x,y,palette,options) {
  const entry=sheets[(palette.mark||1)-1]||sheets[0];
  // The geometric version remains a network-failure fallback and supports headless tools.
  if(!entry||entry.failed)return false;
  if(!entry.ready)return true;
  const mood=options?.mood||'idle';
  const walk=mood==='idle'?walkSheetFor(entry):null;
  if(walk)drawWalkFrame(context,walk,x,y,options);
  else drawAtlasFrame(context,entry.image,x,y,options);
  return true;
}
