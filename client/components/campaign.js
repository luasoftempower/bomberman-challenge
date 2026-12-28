import { attr, text } from "../i18n/index.js";
import { settingsMenu } from "../settings-menu.js";
import { brand } from "./brand.js";
import { PIXEL_ICONS, pixelSvg } from "./pixel-icons.js";
import { stageMarker } from "./stage-marker.js";
import { ROCK_FIELD_ARCS, ROCK_FIELD_ROCKS, rockTip } from "../rocks-art.js";
import { ISLAND_CAPTAIN, ISLAND_HEIGHT, ISLAND_SHIP, ISLAND_STAGES, ISLAND_WIDTH, ISLAND_WRECK, KRAKEN_BUBBLES } from "../island-map.js";
import { FOAM_FRAMES } from "../island-art.js";
import { ABILITY_SLOT_START, HOTBAR_SIZE, HOTBAR_START, LAYOUT_SIZE, hasCityMap, missionLives } from "../campaign-progress.js";
import { CITY_ABILITIES } from "../city-guide-data.js";
import { catTrackerMarkup, isCatLost } from "../city-cat.js";
import { CITY_CAPTAIN, CITY_FISHER, CITY_HEIGHT, CITY_MONUMENT, CITY_SHIP, CITY_WIDTH, TILE } from "../city-map.js";

// Ícone, nome e descrição de cada tipo de item do inventário.
export const INVENTORY_ITEMS = Object.freeze({
  diary: { icon: PIXEL_ICONS.diary, title: "campaign.diaryTitle", copy: "campaign.diaryText" },
  hologram: { icon: PIXEL_ICONS.hologram, title: "campaign.deviceTitle", copy: "campaign.captainMessage" },
  coil: { icon: PIXEL_ICONS.coil, title: "campaign.partName", copy: "campaign.partDescription" },
  capacitor: { icon: PIXEL_ICONS.capacitor, title: "campaign.capacitorName", copy: "campaign.capacitorDescription" },
  rod: { icon: PIXEL_ICONS.rod, title: "campaign.rodName", copy: "campaign.rodDescription" },
  propeller: { icon: PIXEL_ICONS.propeller, title: "campaign.propellerName", copy: "campaign.propellerDescription" },
  helm: { icon: PIXEL_ICONS.helm, title: "campaign.helmName", copy: "campaign.helmDescription" },
  citymap: { icon: PIXEL_ICONS.citymap, title: "campaign.cityMapName", copy: "campaign.cityMapDescription" },
  // Habilidades compradas nas lojas de Ampéria (os mesmos poderes do modo Overdrive).
  ...Object.fromEntries(CITY_ABILITIES.map(({ id }) => [`power-${id}`, { icon: PIXEL_ICONS[`power-${id}`], title: `powers.${id}Name`, copy: `powers.${id}Description`, ability: true }])),
});

/** Moedas e vidas do jogador (na cidade, no laboratório e nas lojas). */
export function cityWalletMarkup(progress) {
  return `<div class="city-wallet" role="group" ${attr("aria-label", "campaign.walletLabel")}>
    <span class="city-wallet-coins" ${attr("title", "campaign.coins")}>${pixelSvg(PIXEL_ICONS.coin)}<b data-wallet-coins>${progress.coins}</b><small>${text("campaign.coinsShort")}</small></span>
    <span class="city-wallet-lives" ${attr("title", "campaign.livesTitle")}>${pixelSvg(PIXEL_ICONS.heart)}<b data-wallet-lives>${missionLives(progress)}</b><small>${text("campaign.livesShort")}</small></span>
  </div>`;
}

/** Mostrador do dia e da noite: sol ou lua, quanto falta e uma barrinha que vai esvaziando. */
function dayClockMarkup() {
  return `<div id="day-clock" class="day-clock" role="group" ${attr("aria-label", "campaign.dayClock")} data-phase="day">
    <span class="day-clock-icon" aria-hidden="true"><i class="is-day">${pixelSvg(PIXEL_ICONS.sun)}</i><i class="is-night">${pixelSvg(PIXEL_ICONS.moon)}</i></span>
    <span class="day-clock-copy"><b class="is-day">${text("campaign.dayPhase")}</b><b class="is-night">${text("campaign.nightPhase")}</b><small><span class="is-day">${text("campaign.nightIn")}</span><span class="is-night">${text("campaign.dayIn")}</span> <em data-clock-time>10:00</em></small></span>
    <span class="day-clock-bar" aria-hidden="true"></span>
  </div>`;
}

// Arco elétrico em zigue-zague entre dois pontos; `seed` muda o desenho de cada quadro.
function boltPoints(from, to, seed) {
  const points = [];
  const segments = 7;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const wobble = i === 0 || i === segments ? 0 : (Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453 % 1) * 11;
    const nx = -(to.y - from.y), ny = to.x - from.x;
    const length = Math.hypot(nx, ny) || 1;
    points.push(`${Math.round(from.x + (to.x - from.x) * t + (nx / length) * wobble)},${Math.round(from.y + (to.y - from.y) * t + (ny / length) * wobble)}`);
  }
  return points.join(" ");
}

function rockFieldFxMarkup() {
  const arcs = ROCK_FIELD_ARCS.map(([a, b]) => {
    const from = rockTip(ROCK_FIELD_ROCKS[a]);
    const to = rockTip(ROCK_FIELD_ROCKS[b]);
    return [1, 2, 3].map((frame) => `<polyline class="rock-bolt rock-bolt-${frame}" points="${boltPoints(from, to, a * 7 + frame)}"/>`).join("");
  }).join("");
  const sparks = ROCK_FIELD_ROCKS.map((rock, index) => {
    const tip = rockTip(rock);
    const color = rock.vein === "yellow" ? "#ffe14d" : "#bffcff";
    const top = rock.kind === "spire" ? tip.y - 4 : rock.y - rock.h - 6;
    return `<g class="rock-spark" style="animation-delay:${(index * 0.37) % 1.6}s"><rect x="${rock.x - 1}" y="${top - 5}" width="2" height="2" fill="${color}"/><rect x="${rock.x - 4}" y="${top - 2}" width="2" height="2" fill="${color}"/><rect x="${rock.x + 2}" y="${top - 2}" width="2" height="2" fill="${color}"/></g>`;
  }).join("");
  return `<g class="rock-field-fx" aria-hidden="true">${arcs}${sparks}</g>`;
}

/** Conteúdo de uma casa do inventário: ícone do item e, na barra rápida, o número da tecla. */
export function inventorySlotContent(kind, index) {
  const isAbilitySlot = index >= ABILITY_SLOT_START;
  const number = index >= HOTBAR_START && !isAbilitySlot ? `<small class="minecraft-slot-number" aria-hidden="true">${index - HOTBAR_START + 1}</small>` : "";
  const placeholder = isAbilitySlot && !kind ? `<i class="minecraft-ability-placeholder" aria-hidden="true">ϟ</i>` : "";
  return `${kind ? pixelSvg(INVENTORY_ITEMS[kind].icon) : ""}${number}${placeholder}`;
}

function inventorySlotMarkup(kind, index, selectedKind) {
  const hotbar = index >= ABILITY_SLOT_START ? " minecraft-ability-slot" : index >= HOTBAR_START ? " minecraft-hotbar-slot" : "";
  if (!kind) return `<button class="minecraft-slot${hotbar}" type="button" data-inventory-slot="${index}" ${attr("aria-label", "campaign.emptySlot", { slot: index + 1 })}>${inventorySlotContent("", index)}</button>`;
  const item = INVENTORY_ITEMS[kind];
  return `<button class="minecraft-slot${hotbar} minecraft-slot-filled inventory-lore-item" type="button" data-inventory-slot="${index}" data-inventory-lore="${kind}" aria-pressed="${kind === selectedKind}" draggable="true" ${attr("aria-label", item.title)} ${attr("title", item.title)}>${inventorySlotContent(kind, index)}</button>`;
}

/** Barra rápida fixa na tela do mapa: o item da casa selecionada fica na mão do personagem. */
export function hotbarHudMarkup(layout = [], selected = 0) {
  const slots = Array.from({ length: HOTBAR_SIZE }, (_, index) => {
    const kind = layout[HOTBAR_START + index] || "";
    const label = kind ? attr("aria-label", INVENTORY_ITEMS[kind].title) : attr("aria-label", "campaign.emptySlot", { slot: HOTBAR_START + index + 1 });
    return `<button class="campaign-hotbar-slot${kind ? " is-filled" : ""}" type="button" data-hotbar-slot="${index}" aria-pressed="${index === selected}" ${label}>${kind ? pixelSvg(INVENTORY_ITEMS[kind].icon) : ""}<small aria-hidden="true">${index + 1}</small></button>`;
  }).join("");
  const held = layout[HOTBAR_START + selected];
  return `<div id="campaign-hotbar" class="campaign-hotbar" role="toolbar" ${attr("aria-label", "campaign.hotbar")}><span id="campaign-hotbar-held" class="campaign-hotbar-held">${held ? text(INVENTORY_ITEMS[held].title) : text("campaign.hotbarEmptyHand")}</span><div class="campaign-hotbar-slots">${slots}</div></div>`;
}

function krakenBubblesMarkup() {
  const { x, y } = KRAKEN_BUBBLES;
  const bubbles = [[-18, 4, 4, 0], [-6, -8, 6, 0.5], [10, 2, 5, 1.1], [20, -6, 3, 0.3], [0, 10, 3, 1.5], [-14, -14, 3, 0.9], [12, 12, 4, 1.9], [4, -2, 4, 2.4], [-22, -4, 2, 1.7]]
    .map(([dx, dy, r, delay]) => `<circle class="kraken-bubble" cx="${x + dx}" cy="${y + dy}" r="${r}" style="animation-delay:${delay}s"/>`).join("");
  // Uma sombra grande se mexe embaixo da água, sob as bolhas.
  return `<g id="kraken-bubbles" class="kraken-bubbles" ${attr("aria-label", "campaign.bubblesAlt")}><ellipse class="kraken-bubble-shadow" cx="${x}" cy="${y + 2}" rx="34" ry="15"/><ellipse class="kraken-bubble-ripple" cx="${x}" cy="${y + 4}" rx="30" ry="11"/><ellipse class="kraken-bubble-ripple is-late" cx="${x}" cy="${y + 4}" rx="30" ry="11"/>${bubbles}</g>`;
}

function inventoryMarkup(layout = [], selectedKind = "diary") {
  const inventorySlots = Array.from({ length: HOTBAR_START }, (_, index) => inventorySlotMarkup(layout[index], index, selectedKind)).join("");
  const hotbarSlots = Array.from({ length: HOTBAR_SIZE }, (_, index) => inventorySlotMarkup(layout[HOTBAR_START + index], HOTBAR_START + index, selectedKind)).join("");
  const abilitySlots = Array.from({ length: LAYOUT_SIZE - ABILITY_SLOT_START }, (_, index) => inventorySlotMarkup(layout[ABILITY_SLOT_START + index], ABILITY_SLOT_START + index, selectedKind)).join("");
  return `<div id="campaign-inventory-overlay" class="minecraft-inventory-overlay" hidden>
    <button id="campaign-inventory-backdrop" class="minecraft-inventory-backdrop" type="button" ${attr("aria-label", "campaign.closeInventory")}></button>
    <section id="campaign-inventory-panel" class="minecraft-inventory-panel" role="dialog" aria-modal="true" ${attr("aria-label", "campaign.inventory")}>
      <header class="minecraft-inventory-header"><div><span>${text("campaign.inventoryKicker")}</span><h2>${text("campaign.inventory")}</h2></div><button id="campaign-inventory-close" type="button" ${attr("aria-label", "campaign.closeInventory")}>×</button></header>
      <div class="minecraft-inventory-section-label">${text("campaign.inventoryStorage")}</div>
      <div class="minecraft-inventory-grid">${inventorySlots}</div>
      <article class="inventory-lore-panel" aria-live="polite"><span id="inventory-lore-label">${text(INVENTORY_ITEMS[selectedKind].title)}</span><p id="inventory-lore-copy">${text(INVENTORY_ITEMS[selectedKind].copy)}</p></article>
      <div class="minecraft-inventory-summary">${text("campaign.inventoryCapacity")}</div>
      <div class="minecraft-hotbar-label">${text("campaign.hotbar")}</div>
      <div class="minecraft-inventory-grid minecraft-hotbar-grid">${hotbarSlots}</div>
      <div class="minecraft-ability-label">${text("campaign.abilitySlots")}</div>
      <div class="minecraft-ability-row"><div class="minecraft-inventory-grid minecraft-ability-grid">${abilitySlots}</div><p id="inventory-ability-note" class="minecraft-ability-note" aria-live="polite">${text("campaign.abilitySlotsHelp")}</p></div>
      <footer class="minecraft-inventory-footer"><kbd>ESC</kbd><span>${text("campaign.inventoryHelp")}</span><small>${text("campaign.inventoryMoveHelp")}</small></footer>
    </section>
  </div>`;
}

function campaignHeader(backLabel) {
  return `<header class="campaign-header">${brand()}<div class="campaign-header-tools">${settingsMenu()}<button class="campaign-back" id="campaign-back" type="button">← <span>${text(backLabel)}</span></button></div></header>`;
}

function planetMarkup() {
  const land = `<path d="M205 172l44 17 25-13 33 12-9 28-34 6-14 35-25 8-5 38-26 19-24-28 9-47-20-23 18-29z"/><path d="M326 120l30 16 5 28 33 18-8 24-27 6-10 32-27 10-18-17 12-32-21-19 5-35z"/><path d="M407 268l37-25 45 8 18 26-17 19-7 34-28 19-33-14-25-32z"/><path d="M277 322l28-16 26 17 14 39-25 37-24-15-14-37z"/>`;
  const surface = (offset = 0) => `<g transform="translate(${offset} 0)" class="planet-map-copy"><g fill="#5ce4ca" stroke="#228db1" stroke-width="4">${land}</g><g fill="none" stroke="#b7ffff" stroke-width="3" opacity=".55"><path d="M202 220 Q350 165 518 220"/><path d="M190 258 Q350 217 520 258"/><path d="M202 297 Q350 348 518 297"/><path d="M280 85 Q230 260 280 435"/><path d="M350 80 Q310 260 350 440"/><path d="M420 85 Q470 260 420 435"/></g><path d="M235 333q45-80 115-85t83-75q24-32 66-37" fill="none" stroke="#e9ff83" stroke-width="5" stroke-dasharray="2 13"/><g fill="#fff7b2" stroke="#1d3a68" stroke-width="5"><circle cx="235" cy="333" r="12"/><circle cx="350" cy="248" r="14"/><circle cx="433" cy="173" r="12"/></g></g>`;
  return `
    <main class="campaign-screen">
      <div class="campaign-stars" aria-hidden="true"></div>
      ${campaignHeader("campaign.back")}
      <section class="campaign-heading"><span>${text("campaign.kicker")}</span><h1>${text("campaign.title")}</h1><p>${text("campaign.subtitle")}</p></section>
      <section class="campaign-map" ${attr("aria-label", "campaign.mapLabel")}>
        <div class="planet-stage"><div class="planet-system">
        <svg class="planet-ring-layer planet-ring-back" viewBox="0 0 700 520" aria-hidden="true"><defs><clipPath id="ringBackClip"><rect x="0" y="0" width="700" height="260"/></clipPath></defs><g clip-path="url(#ringBackClip)"><g transform="rotate(-18 350 260)"><ellipse class="ring-band" cx="350" cy="260" rx="335" ry="112"/><ellipse class="ring-band ring-band-mid" cx="350" cy="260" rx="306" ry="97"/><ellipse class="ring-trace ring-trace-a" cx="350" cy="260" rx="365" ry="125"/><ellipse class="ring-trace ring-trace-b" cx="350" cy="260" rx="278" ry="79"/><circle class="ring-moon" r="8"><animateMotion dur="18s" repeatCount="indefinite" path="M 15 260 A 335 112 0 1 0 685 260 A 335 112 0 1 0 15 260"/></circle></g></g></svg>
        <button class="campaign-planet" id="enter-planet" type="button" ${attr("aria-label", "campaign.enterWorld")}>
          <span class="planet-art">
            <span class="planet-halo" aria-hidden="true"></span>
            <svg viewBox="0 0 700 520" aria-hidden="true">
            <defs>
              <radialGradient id="voltWorld" cx="32%" cy="24%"><stop stop-color="#e8ffff"/><stop offset=".09" stop-color="#82ffff"/><stop offset=".34" stop-color="#31c4dc"/><stop offset=".72" stop-color="#2853a4"/><stop offset=".94" stop-color="#192857"/><stop offset="1" stop-color="#101b43"/></radialGradient>
              <linearGradient id="globeShade" x1="0" x2="1"><stop stop-color="#fff" stop-opacity=".27"/><stop offset=".5" stop-color="#c3ffff" stop-opacity="0"/><stop offset=".76" stop-color="#08113d" stop-opacity=".12"/><stop offset="1" stop-color="#050b2a" stop-opacity=".8"/></linearGradient>
              <clipPath id="worldClip"><circle cx="350" cy="260" r="178"/></clipPath>
              <filter id="worldGlow"><feGaussianBlur stdDeviation="13"/></filter>
            </defs>
            <circle cx="350" cy="260" r="191" fill="#49eaff" opacity=".4" filter="url(#worldGlow)"/>
            <circle cx="350" cy="260" r="178" fill="url(#voltWorld)" stroke="#bcffff" stroke-width="3"/>
            <g clip-path="url(#worldClip)"><g class="planet-spin-track">${surface(-356)}${surface()}${surface(356)}</g></g>
            <circle cx="350" cy="260" r="178" fill="url(#globeShade)" pointer-events="none"/>
            <path d="M215 162q35-37 87-39" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".62"/>
            <path d="M220 171q28-22 63-24" fill="none" stroke="#b8ffff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
            </svg>
            <span class="planet-caption"><i></i><b>${text("campaign.world")}</b><small>${text("campaign.worldStatus")}</small></span>
          </span>
        </button>
        <svg class="planet-ring-layer planet-ring-front" viewBox="0 0 700 520" aria-hidden="true"><defs><clipPath id="ringFrontClip"><rect x="0" y="260" width="700" height="260"/></clipPath></defs><g clip-path="url(#ringFrontClip)"><g transform="rotate(-18 350 260)"><ellipse class="ring-band" cx="350" cy="260" rx="335" ry="112"/><ellipse class="ring-band ring-band-mid" cx="350" cy="260" rx="306" ry="97"/><ellipse class="ring-trace ring-trace-a" cx="350" cy="260" rx="365" ry="125"/><ellipse class="ring-trace ring-trace-b" cx="350" cy="260" rx="278" ry="79"/><circle class="ring-moon" r="8"><animateMotion dur="18s" repeatCount="indefinite" path="M 15 260 A 335 112 0 1 0 685 260 A 335 112 0 1 0 15 260"/></circle></g></g></svg>
        </div></div>
        <div class="planet-hint"><i>↗</i><span>${text("campaign.tapPlanet")}</span></div>
      </section>
      <footer class="campaign-footer"><span><i></i>${text("campaign.worldSelect")}</span><button id="campaign-reset" class="campaign-reset" type="button" ${attr("title", "campaign.resetHint")}>↺ ${text("campaign.reset")}</button><b>${text("campaign.firstWorld")}</b></footer>
      <div class="planet-entry-overlay" aria-hidden="true"><b>${text("campaign.entering")}</b><i></i></div>
    </main>`;
}

/** Botão de ação, mochila, barra rápida e controles de toque (iguais na ilha e na cidade). */
function worldChromeMarkup({ buttonLabel, hasBackpack, layout, selectedHotbar, mapTitle }) {
  return `<div id="stage-play-prompt" class="stage-play-prompt" hidden><button id="enter-port-stage" type="button">${text(buttonLabel)}</button></div>
        ${hasBackpack ? `<button id="campaign-inventory-toggle" class="campaign-inventory-toggle" type="button" ${attr("aria-label", "campaign.inventory")} ${attr("title", "campaign.inventory")} aria-haspopup="dialog" aria-expanded="false">${pixelSvg(PIXEL_ICONS.backpack)}<span aria-hidden="true">${text("campaign.inventoryShort")}</span></button>${inventoryMarkup(layout)}${hotbarHudMarkup(layout, selectedHotbar)}` : ""}
        <div class="world-controls" role="group" ${attr("aria-label", "campaign.touchControls")}>
          <button class="world-control world-up" type="button" data-world-direction="up" ${attr("aria-label", "campaign.moveUp")}>▲</button>
          <button class="world-control world-left" type="button" data-world-direction="left" ${attr("aria-label", "campaign.moveLeft")}>◀</button>
          <span class="world-control-center" aria-hidden="true">✦</span>
          <button class="world-control world-right" type="button" data-world-direction="right" ${attr("aria-label", "campaign.moveRight")}>▶</button>
          <button class="world-control world-down" type="button" data-world-direction="down" ${attr("aria-label", "campaign.moveDown")}>▼</button>
        </div>
        <div class="stage-map-title"><span>✦</span>${text(mapTitle)}</div>`;
}

/** Ampéria, a cidade da energia no continente (o desenho vem de city-art.js). */
function cityMarkup({ layout = [], selectedHotbar = 0, hasBackpack = false, arriving = false, progress = null } = {}) {
  const mapButton = progress && hasCityMap(progress)
    ? `<button id="city-map-toggle" class="city-map-toggle" type="button" ${attr("aria-label", "campaign.openCityMap")} ${attr("title", "campaign.openCityMap")}>${pixelSvg(PIXEL_ICONS.citymap)}<span aria-hidden="true">${text("campaign.mapShort")}</span><kbd aria-hidden="true">M</kbd></button>`
    : "";
  const hud = `<div class="city-hud">${dayClockMarkup()}${progress ? cityWalletMarkup(progress) : ""}${mapButton}${progress && isCatLost(progress) ? catTrackerMarkup() : ""}</div>`;
  const ship = CITY_SHIP;
  const glow = { x: CITY_MONUMENT.x * TILE, y: CITY_MONUMENT.y * TILE - 136 }; // na esfera do monumento (city-art.js)
  return `
    <main class="campaign-screen stage-screen city-screen ${arriving ? "is-arriving" : ""}">
      <div class="campaign-stars" aria-hidden="true"></div>
      ${campaignHeader("campaign.backWorld")}
      <section class="campaign-heading"><span>02 · ${text("campaign.continent")}</span><h1>${text("campaign.cityName")}</h1><p>${text("campaign.citySubtitle")}</p></section>
      <section class="stage-atlas city-atlas" ${attr("aria-label", "campaign.cityMapLabel")}>
        <svg class="atlas-map city-map" viewBox="0 0 ${CITY_WIDTH} ${CITY_HEIGHT}" preserveAspectRatio="xMidYMid meet" role="img" ${attr("aria-label", "campaign.cityMapLabel")}>
          <rect width="${CITY_WIDTH}" height="${CITY_HEIGHT}" fill="#2a73c0"/>
          <image id="city-ground" class="city-ground city-day-art" x="0" y="0" width="${CITY_WIDTH}" height="${CITY_HEIGHT}" preserveAspectRatio="none"/>
          <image id="city-ground-night" class="city-ground city-night-art" x="0" y="0" width="${CITY_WIDTH}" height="${CITY_HEIGHT}" preserveAspectRatio="none"/>
          <image class="city-ship" href="/raivolt-repaired-ship.png" x="${ship.x}" y="${ship.y}" width="${ship.width}" height="${ship.height}" preserveAspectRatio="xMidYMid meet" ${attr("aria-label", "campaign.shipRepairedAlt")}/>
          <g id="city-traffic" aria-hidden="true"></g>
          <g id="city-back"></g>
          <foreignObject class="city-fisher" x="${CITY_FISHER.x - 44}" y="${CITY_FISHER.y - 66}" width="96" height="72" ${attr("aria-label", "campaign.fisherAlt")}><canvas id="city-fisher-canvas" width="96" height="72"></canvas></foreignObject>
          <foreignObject class="campaign-port-captain" x="${CITY_CAPTAIN.x - 24}" y="${CITY_CAPTAIN.y - 40}" width="48" height="42" ${attr("aria-label", "campaign.captainAlt")}><canvas id="city-captain-canvas" width="48" height="42"></canvas></foreignObject>
          <foreignObject id="campaign-walker" class="campaign-walker" x="0" y="0" width="40" height="56" aria-label="Personagem do jogador"><canvas id="campaign-walker-canvas" width="40" height="56"></canvas></foreignObject>
          <g id="city-front"></g>
          <g class="city-fx" aria-hidden="true"><circle class="city-monument-glow" cx="${glow.x}" cy="${glow.y}" r="30"/><circle class="city-monument-glow is-late" cx="${glow.x}" cy="${glow.y}" r="30"/></g>
        </svg>
        <div class="sky-dusk" aria-hidden="true"></div>
        <div class="city-crt" aria-hidden="true"></div>
        <div class="world-notice" aria-live="polite"><span id="world-walk-help">${text("campaign.cityWalkHelp")}</span><div id="world-arrival" class="world-arrival-card" hidden><strong id="world-arrival-title"></strong></div></div>
        ${worldChromeMarkup({ buttonLabel: "campaign.sailToIsland", hasBackpack, layout, selectedHotbar, mapTitle: "campaign.cityName" })}
        ${hud}
        <div class="city-arrival-banner" aria-hidden="true"><small>${text("campaign.continent")}</small><strong>${text("campaign.cityName")}</strong><span>${text("campaign.citySubtitle")}</span></div>
      </section>
      <footer class="campaign-footer"><span><i></i>${text("campaign.cityFooter")}</span><button id="campaign-reset" class="campaign-reset" type="button" ${attr("title", "campaign.resetHint")}>↺ ${text("campaign.reset")}</button><b>${text("campaign.shipRepaired")}</b></footer>
    </main>`;
}

function stagesMarkup({ portCleared = false, forestCleared = false, quarryCleared = false, krakenCleared = false, shipRepaired = false, layout = [], selectedHotbar = 0, hasBackpack = false, partsFound = 0, arriving = false } = {}) {
  const partsLabel = shipRepaired ? text("campaign.shipRepaired") : text("campaign.shipPartsCount", { found: partsFound, total: 4 });
  const stageNode = stageMarker({
    id: "port-stage-node", stateId: "port-stage-state", kind: "port",
    state: portCleared ? "ship" : "open", glyph: portCleared ? "anchor" : 1,
    ...ISLAND_STAGES.port.marker, plateWidth: 190,
    label: text(!portCleared ? "campaign.stageOne" : shipRepaired ? "campaign.shipRepaired" : "campaign.shipwreck"),
  });
  const forestNode = stageMarker({
    id: "forest-stage-node", stateId: "forest-stage-state", kind: "forest",
    state: !portCleared ? "locked" : forestCleared ? "cleared" : "open",
    glyph: !portCleared ? "lock" : forestCleared ? "check" : 2,
    ...ISLAND_STAGES.forest.marker,
    label: text("campaign.forestStage"),
    sublabel: !portCleared ? text("campaign.forestLocked") : forestCleared ? text("campaign.forestRescued") : "",
    plateWidth: portCleared && !forestCleared ? 200 : 230,
  });
  // Fase 3: abre depois do bosque; concluída, fica marcada e não pode mais ser jogada.
  const rocksNode = stageMarker({
    id: "rocks-stage-node", stateId: "rocks-stage-state", kind: "rocks",
    state: !forestCleared ? "locked" : quarryCleared ? "cleared" : "open",
    glyph: !forestCleared ? "lock" : quarryCleared ? "check" : 3,
    ...ISLAND_STAGES.quarry.marker,
    label: text("campaign.rocksStage"),
    sublabel: !forestCleared ? text("campaign.rocksLocked") : quarryCleared ? text("campaign.rocksCleared") : "",
    plateWidth: forestCleared && !quarryCleared ? 200 : 230,
  });
  // Depois de liberto no bosque, o capitão passa a esperar no porto, ao lado do cais.
  const captainNode = forestCleared
    ? `<foreignObject id="campaign-port-captain" class="campaign-port-captain" x="${ISLAND_CAPTAIN.x - 24}" y="${ISLAND_CAPTAIN.y - 40}" width="48" height="42" ${attr("aria-label", "campaign.captainAlt")}><canvas id="campaign-port-captain-canvas" width="48" height="42"></canvas></foreignObject>`
    : "";
  const ship = shipRepaired ? ISLAND_SHIP : ISLAND_WRECK;
  const fullMap = `x="0" y="0" width="${ISLAND_WIDTH}" height="${ISLAND_HEIGHT}" preserveAspectRatio="none"`;
  return `
    <main class="campaign-screen stage-screen island-screen ${arriving ? "is-arriving" : ""}">
      <div class="campaign-stars" aria-hidden="true"></div>
      ${campaignHeader("campaign.backWorld")}
      <section class="campaign-heading"><span>01 · ${text("campaign.world")}</span><h1>${text("campaign.stageTitle")}</h1><p>${text("campaign.stageSubtitle")}</p></section>
      <section class="stage-atlas" ${attr("aria-label", "campaign.stageMapLabel")}>
        <svg class="atlas-map city-map" viewBox="0 0 ${ISLAND_WIDTH} ${ISLAND_HEIGHT}" preserveAspectRatio="xMidYMid meet" role="img" ${attr("aria-label", "campaign.stageMapLabel")}>
          <rect width="${ISLAND_WIDTH}" height="${ISLAND_HEIGHT}" fill="#1c6abc"/>
          <image id="island-ground" class="city-ground city-day-art" ${fullMap}/>
          <image id="island-ground-night" class="city-ground city-night-art" ${fullMap}/>
          <g class="island-foam" aria-hidden="true">${Array.from({ length: FOAM_FRAMES }, (_, i) => `<image id="island-foam-${i}" class="city-ground" style="--frame:${i}" ${fullMap}/>`).join("")}</g>
          <image ${shipRepaired ? 'href="/raivolt-repaired-ship.png"' : 'id="island-wreck"'} class="city-ship" x="${ship.x}" y="${ship.y}" width="${ship.width}" height="${ship.height}" preserveAspectRatio="xMidYMid meet"/>
          ${quarryCleared && !krakenCleared ? krakenBubblesMarkup() : ""}
          <g id="island-back"></g>
          ${captainNode}
          <foreignObject id="campaign-walker" class="campaign-walker" x="0" y="0" width="40" height="56" aria-label="Personagem do jogador"><canvas id="campaign-walker-canvas" width="40" height="56"></canvas></foreignObject>
          <g id="island-front"></g>
        </svg>
        <svg class="atlas-map atlas-lights" viewBox="0 0 ${ISLAND_WIDTH} ${ISLAND_HEIGHT}" preserveAspectRatio="xMidYMid meet">
          ${rockFieldFxMarkup()}
          <g ${attr("aria-label", "campaign.rocksAlt")}>${rocksNode}</g>
          ${stageNode}
          <g ${attr("aria-label", "campaign.forestAlt")}>${forestNode}</g>
        </svg>
        <div class="city-crt" aria-hidden="true"></div>
        <div class="sky-dusk" aria-hidden="true"></div>
        <div class="city-hud">${dayClockMarkup()}</div>
        <div class="world-notice" aria-live="polite"><span id="world-walk-help">${text("campaign.walkHelp")}</span><div id="world-arrival" class="world-arrival-card" hidden><strong id="world-arrival-title">${text(!portCleared ? "campaign.stageSelected" : shipRepaired ? "campaign.shipRepairedAtPort" : "campaign.shipAtPort")}</strong></div></div>
        ${worldChromeMarkup({ buttonLabel: portCleared ? "campaign.interactShip" : "campaign.enterStage", hasBackpack, layout, selectedHotbar, mapTitle: "campaign.world" })}
      </section>
      <footer class="campaign-footer"><span><i></i>${text(portCleared ? "campaign.portUnlocked" : "campaign.progress")}</span><b>${portCleared ? partsLabel : `0 / 2 ${text("campaign.stages")}`}</b></footer>
    </main>`;
}

export function campaignMarkup({ inside = false, region = "island", ...options } = {}) {
  if (!inside) return planetMarkup();
  return region === "city" ? cityMarkup(options) : stagesMarkup(options);
}
