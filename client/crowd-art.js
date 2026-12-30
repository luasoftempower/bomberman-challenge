// Desenho dos pedestres de Ampéria e do comércio da feira (a lógica fica em city-crowd.js).
import { STALL_SELLERS, TRADE } from "./city-crowd.js";
import { CITY_STALLS, TILE } from "./city-map.js";
import { STEP_LENGTH } from "./cyborg-walk.js";
import { drawFigure } from "./figures.js";
import { LOOKS, drawNpc, prop } from "./people.js";
import { speech } from "./plaza-art.js";
import { INK, R } from "./sculpt.js";

/** Canvas de cada pedestre: os pés ficam em (footX, footY). */
export const CROWD_BOX = Object.freeze({ width: 176, height: 112, footX: 88, footY: 102 });

// Sacola de papel com frutas, presente com laço e pipoca: o que cada cor de barraca vende.
const GOODS = [
  prop("crowd-fruit-bag", 16, 19, (s) => { s.ball(6, 6, 3.4, 3.4, R.red); s.ball(10, 6, 3.4, 3.4, R.copper); s.foliage(8, 3, 4, 2.4, R.leaf, { seed: 3, clump: 2 }); s.slab(2, 7, 12, 11, R.sand, { r: 1, light: 0.72 }); s.rect(5, 12, 6, 1, R.wood[3]); }),
  prop("crowd-gift", 16, 18, (s) => { s.ball(5, 4, 3, 2.4, R.gold); s.ball(11, 4, 3, 2.4, R.gold); s.slab(1, 6, 14, 11, R.pink, { r: 1, light: 0.66 }); s.rect(7, 6, 2, 10, R.gold[4]).rect(2, 10, 12, 2, R.gold[3]); }),
  prop("crowd-popcorn", 15, 20, (s) => { for (const [x, y] of [[4, 6], [8, 4], [11, 6], [6, 7], [10, 8]]) s.ball(x, y, 3, 2.8, R.cream); s.poly([[2, 8], [13, 8], [11, 19], [4, 19]], R.red, 0.66); s.rect(5, 10, 2, 8, R.white[5]).rect(9, 10, 2, 8, R.white[4]); }),
];
const COIN = prop("crowd-coin", 11, 11, (s) => { s.ball(5, 5, 4, 4.4, R.gold); s.rect(5, 3, 1, 5, R.gold[1]); });

const arc = (from, to, p, height) => ({ x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * height });
const VIEW = { up: "back", down: "front", left: "side", right: "side" };

/** O quadro do passo em que a pessoa está. */
const stepOf = (person) => (person.state === "walk" ? Math.floor((person.walked / STEP_LENGTH) * 4) : 0);

/** Muda só quando o desenho muda: enquanto for igual, o canvas não precisa ser refeito. */
export function personPose(person, time) {
  // Na compra, moeda e mercadoria voam a cada quadro.
  if (person.state === "trade") return `t${Math.floor(time * 30)}`;
  const talk = person.state === "greet" || person.chat >= 0 ? Math.floor(time * 8) : "";
  return `${person.state}:${person.dir}:${stepOf(person) % 4}:${person.bag}:${talk}:${Math.floor(time * 1.3 + person.id * 0.7) % 2}`;
}

/** Um pedestre com os pés em (x, y). `message` é o que ele diz ao cumprimentar. */
export function drawPasserby(context, person, x, y, time, message = "") {
  const { look, dir, state } = person;
  if (person.sit) { drawNpc(context, look, x, y, time, { sit: true }); return; }
  const breathe = state === "walk" ? 0 : Math.floor(time * 1.3 + person.id * 0.7) % 2;
  const cheering = state === "trade" && person.timer >= TRADE.deliver;
  const hop = cheering ? Math.abs(Math.sin((person.timer - TRADE.deliver) * 8)) * 6 : 0;
  // Quem conversa em pé fala e escuta, um de cada vez.
  const chatting = person.chat >= 0 && Math.floor(time / 3) % 2 === person.chat;
  const waving = state === "greet" && Math.floor(time * 5) % 2 === 0;
  const at = drawFigure(context, look, LOOKS[look], x, y, {
    view: waving || (chatting && Math.floor(time * 1.5) % 4 === 0) ? "left" : state === "greet" ? "front" : VIEW[dir], step: stepOf(person), flip: dir === "left", lift: hop, squash: breathe,
  });
  const facing = dir === "left" ? -1 : 1;
  if (person.bag >= 0 && dir !== "up") GOODS[person.bag].draw(context, x + facing * 10, y - 9 - hop);
  if (state === "greet") {
    if (Math.floor(time * 8) % 2 && !waving) { context.fillStyle = "#6a1428"; context.fillRect(at.cx - 2, at.headY + 3, 3, 2); context.fillStyle = INK; context.fillRect(at.cx - 2, at.headY + 2, 3, 1); }
    if (message) speech(context, x, y - 60, message, "#24508c");
  }
  if (chatting) {
    // Três pontinhos de conversa em cima da cabeça.
    const dots = Math.floor(time * 3) % 4;
    context.fillStyle = INK; context.fillRect(x - 11, y - 66, 22, 12); context.fillRect(x - 2, y - 54, 4, 3);
    context.fillStyle = "#fff4e2"; context.fillRect(x - 10, y - 65, 20, 10); context.fillRect(x - 1, y - 55, 2, 2);
    context.fillStyle = "#24508c"; for (let i = 0; i < Math.min(3, dots); i += 1) context.fillRect(x - 7 + i * 5, y - 61, 3, 3);
  }
  if (state === "trade") drawTrade(context, person, x, y);
}

/** A moeda vai para o feirante e a mercadoria volta para o freguês. */
function drawTrade(context, person, x, y) {
  const stall = CITY_STALLS[person.spot.stall], left = person.spot.x < (stall.x + 1.5) * TILE;
  const hand = { x: x + (left ? 9 : -9), y: y - 22 }, counter = { x: x + (left ? 28 : -28), y: y - 40 };
  if (person.timer < TRADE.choose) return;
  if (person.timer < TRADE.pay) { const p = arc(hand, counter, (person.timer - TRADE.choose) / (TRADE.pay - TRADE.choose), 16); COIN.draw(context, p.x, p.y + 5); return; }
  if (person.timer < TRADE.deliver) { const p = arc(counter, hand, (person.timer - TRADE.pay) / (TRADE.deliver - TRADE.pay), 18); GOODS[stall.color].draw(context, p.x, p.y + 9); return; }
  GOODS[stall.color].draw(context, hand.x, hand.y + 9);
}

/** Canvas do feirante de uma barraca: o meio do balcão fica em (footX, footY). */
export const SELLER_BOX = Object.freeze({ width: 176, height: 96, footX: 88, footY: 80 });
/** Meio do balcão de uma barraca, no mapa. */
export const sellerPoint = (index) => ({ x: (CITY_STALLS[index].x + 1.5) * TILE, y: CITY_STALLS[index].y * TILE + 36 });

/** O feirante atrás do balcão: `customer` é quem ele está atendendo; `call`, o pregão. */
export function drawSeller(context, index, x, y, time, { customer = null, call = "", thanks = "" } = {}) {
  const serving = Boolean(customer), happy = serving && customer.timer >= TRADE.deliver;
  const bob = Math.round(Math.abs(Math.sin(time * (happy ? 8 : 2) + index)) * (happy ? 3 : 1));
  const look = STALL_SELLERS[index];
  context.save();
  context.beginPath();
  context.rect(x - 41, y - 19, 82, 19);
  context.clip();
  // Só a cabeça e os ombros aparecem entre o toldo e o balcão.
  const at = drawFigure(context, look, LOOKS[look], x + Math.round(Math.sin(time * 0.6 + index * 2) * (serving ? 0 : 5)), y + 22 - bob, { shadow: 0 });
  if ((serving || call) && Math.floor(time * 7) % 2) { context.fillStyle = "#6a1428"; context.fillRect(at.cx - 2, at.headY + 3, 3, 2); }
  context.restore();
  if (happy && thanks) speech(context, x, y - 18, thanks, "#1d6b46");
  else if (call) speech(context, x, y - 18, call);
}
