import { attr, text } from "../i18n/index.js";
import { settingsMenu } from "../settings-menu.js";
import { brand } from "./brand.js";

const forestTreeSprites = [
  ["oak", 385, 430, 165, 170], ["blue-pine", 505, 425, 155, 175], ["birch", 600, 420, 90, 180], ["oak", 600, 435, 140, 165],
  ["blue-pine", 385, 465, 170, 175], ["oak", 465, 460, 170, 180], ["birch", 575, 445, 90, 195], ["blue-pine", 570, 460, 160, 180],
  ["oak", 380, 510, 180, 170], ["blue-pine", 455, 500, 170, 180], ["birch", 560, 485, 90, 195], ["oak", 565, 500, 180, 180],
  ["blue-pine", 380, 530, 170, 170], ["oak", 485, 520, 170, 180], ["birch", 580, 520, 90, 180], ["blue-pine", 600, 530, 140, 170],
];

function forestGroveMarkup() {
  const sprites = { oak: "oak", "blue-pine": "blue-pine", birch: "birch" };
  return forestTreeSprites.map(([kind, x, y, width, height]) => `<image class="forest-tree forest-tree-${kind}" href="/raivolt-forest-${sprites[kind]}.png" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none"/>`).join("");
}

function inventoryMarkup() {
  const inventorySlots = Array.from({ length: 27 }, (_, index) => {
    if (index === 0) return `<button class="minecraft-slot minecraft-slot-filled inventory-lore-item" type="button" data-inventory-slot="${index}" data-inventory-lore="diary" aria-pressed="true" draggable="true" ${attr("aria-label", "campaign.diaryTitle")} ${attr("title", "campaign.diaryTitle")}><span aria-hidden="true">📓</span></button>`;
    if (index === 1) return `<button class="minecraft-slot minecraft-slot-filled inventory-lore-item" type="button" data-inventory-slot="${index}" data-inventory-lore="hologram" aria-pressed="false" draggable="true" ${attr("aria-label", "campaign.deviceTitle")} ${attr("title", "campaign.deviceTitle")}><span aria-hidden="true">📡</span></button>`;
    return `<button class="minecraft-slot" type="button" data-inventory-slot="${index}" ${attr("aria-label", "campaign.emptySlot", { slot: index + 1 })}></button>`;
  }).join("");
  const hotbarSlots = Array.from({ length: 9 }, (_, index) => `<button class="minecraft-slot minecraft-hotbar-slot" type="button" data-inventory-slot="${index + 27}" ${attr("aria-label", "campaign.emptySlot", { slot: index + 28 })}><small class="minecraft-slot-number" aria-hidden="true">${index + 1}</small></button>`).join("");
  return `<div id="campaign-inventory-overlay" class="minecraft-inventory-overlay" hidden>
    <button id="campaign-inventory-backdrop" class="minecraft-inventory-backdrop" type="button" ${attr("aria-label", "campaign.closeInventory")}></button>
    <section id="campaign-inventory-panel" class="minecraft-inventory-panel" role="dialog" aria-modal="true" ${attr("aria-label", "campaign.inventory")}>
      <header class="minecraft-inventory-header"><div><span>${text("campaign.inventoryKicker")}</span><h2>${text("campaign.inventory")}</h2></div><button id="campaign-inventory-close" type="button" ${attr("aria-label", "campaign.closeInventory")}>×</button></header>
      <div class="minecraft-inventory-section-label">${text("campaign.inventoryStorage")}</div>
      <div class="minecraft-inventory-grid">${inventorySlots}</div>
      <article class="inventory-lore-panel" aria-live="polite"><span id="inventory-lore-label">${text("campaign.diaryTitle")}</span><p id="inventory-lore-copy">${text("campaign.diaryText")}</p></article>
      <div class="minecraft-inventory-summary">${text("campaign.inventoryCapacity")}</div>
      <div class="minecraft-hotbar-label">${text("campaign.hotbar")}</div>
      <div class="minecraft-inventory-grid minecraft-hotbar-grid">${hotbarSlots}</div>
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
      <footer class="campaign-footer"><span><i></i>${text("campaign.worldSelect")}</span><b>${text("campaign.firstWorld")}</b></footer>
      <div class="planet-entry-overlay" aria-hidden="true"><b>${text("campaign.entering")}</b><i></i></div>
    </main>`;
}

function stagesMarkup({ portCleared = false, hasBackpack = false } = {}) {
  const stageNode = `<g id="port-stage-node" class="atlas-stage atlas-current port-stage ${portCleared ? "port-repaired-unlocked" : ""}" transform="translate(770 294)">
    <circle class="stage-halo" r="20"/><circle class="port-stage-outer" r="13"/><circle class="stage-badge" r="8"/>
    <circle class="port-stage-core" r="3"/><text class="stage-index" y="3">${portCleared ? "⚓" : "1"}</text>
    <rect class="stage-label-bg port-stage-label" x="-108" y="25" width="216" height="45" rx="11"/>
    <foreignObject class="stage-label-box" x="-103" y="27" width="206" height="22"><div xmlns="http://www.w3.org/1999/xhtml" class="atlas-label">${text(portCleared ? "campaign.shipwreck" : "campaign.stageOne")}</div></foreignObject>
    <foreignObject class="stage-state-box" x="-103" y="48" width="206" height="18"><div id="port-stage-state" xmlns="http://www.w3.org/1999/xhtml" class="atlas-state">${text(portCleared ? "campaign.shipNeedsRepair" : "campaign.stageAvailable")}</div></foreignObject>
  </g>`;
  const forestNode = `<g id="forest-stage-node" class="atlas-stage forest-stage ${portCleared ? "atlas-current" : "atlas-locked"}" transform="translate(630 690)">
    <circle class="stage-halo" r="24"/><circle class="forest-stage-outer" r="16"/><circle class="stage-badge" r="10"/>
    ${portCleared ? `<text class="stage-index" y="3">2</text>` : `<g class="forest-lock-icon" aria-hidden="true"><path d="M-2 -1v-3a2 2 0 0 1 4 0v3"/><rect x="-4" y="-1" width="8" height="7" rx="1"/><circle cx="0" cy="2" r=".8"/></g>`}
    <rect class="stage-label-bg forest-stage-label" x="-104" y="24" width="208" height="45" rx="11"/>
    <foreignObject class="stage-label-box" x="-100" y="26" width="200" height="22"><div xmlns="http://www.w3.org/1999/xhtml" class="atlas-label">${text("campaign.forestStage")}</div></foreignObject>
    <foreignObject class="stage-state-box" x="-100" y="47" width="200" height="18"><div id="forest-stage-state" xmlns="http://www.w3.org/1999/xhtml" class="atlas-state">${text(portCleared ? "campaign.forestAvailable" : "campaign.forestLocked")}</div></foreignObject>
  </g>`;
  return `
    <main class="campaign-screen stage-screen">
      <div class="campaign-stars" aria-hidden="true"></div>
      ${campaignHeader("campaign.backWorld")}
      <section class="campaign-heading"><span>01 · ${text("campaign.world")}</span><h1>${text("campaign.stageTitle")}</h1><p>${text("campaign.stageSubtitle")}</p></section>
      <section class="stage-atlas" ${attr("aria-label", "campaign.stageMapLabel")}>
        <div class="atlas-sea-animation" aria-hidden="true"><i class="atlas-sea-frame sea-frame-one"></i><i class="atlas-sea-frame sea-frame-two"></i><i class="atlas-sea-frame sea-frame-three"></i><i class="atlas-sea-frame sea-frame-four"></i><i class="atlas-sea-frame sea-frame-five"></i><i class="atlas-sea-frame sea-frame-six"></i></div>
        <svg class="atlas-map" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa de regiões e fases">
          <image class="atlas-island-image" href="/raivolt-electric-island.png" x="0" y="0" width="1200" height="800" preserveAspectRatio="none" />
          <image class="campaign-broken-ship" href="/raivolt-broken-ship.png" x="805" y="132" width="350" height="234" preserveAspectRatio="xMidYMid meet" />
          <foreignObject id="campaign-walker" class="campaign-walker" x="380" y="466" width="40" height="56" aria-label="Personagem do jogador"><canvas id="campaign-walker-canvas" width="40" height="56"></canvas></foreignObject>
          <g class="forest-grove" ${attr("aria-label", "campaign.forestAlt")}>${forestGroveMarkup()}</g>
          ${stageNode}
          ${forestNode}
        </svg>
        <div class="world-notice" aria-live="polite"><span id="world-walk-help">${text("campaign.walkHelp")}</span><div id="world-arrival" class="world-arrival-card" hidden><strong id="world-arrival-title">${text(portCleared ? "campaign.shipAtPort" : "campaign.stageSelected")}</strong><button id="enter-port-stage" type="button">${text(portCleared ? "campaign.interactShip" : "campaign.enterStage")}</button></div></div>
        ${hasBackpack ? `<button id="campaign-inventory-toggle" class="campaign-inventory-toggle" type="button" ${attr("aria-label", "campaign.inventory")} ${attr("title", "campaign.inventory")} aria-haspopup="dialog" aria-expanded="false"><svg aria-hidden="true" viewBox="0 0 32 32" focusable="false"><path class="bag-shadow" d="M10 7V5h3v2h6V5h3v2h3v3h2v14h-2v3H7v-3H5V10h2V7z"/><path class="bag-body" d="M10 8V6h3v2h6V6h3v2h3v3h2v13h-2v3H7v-3H5V11h2V8z"/><path class="bag-flap" d="M9 11h14v5H9z"/><path class="bag-pocket" d="M11 17h10v6H11z"/><path class="bag-highlight" d="M8 12v9m2-12h2m12 2v9"/><path class="bag-buckle" d="M14 17h4v3h-4z"/></svg></button>${inventoryMarkup()}` : ""}
        <div class="world-controls" role="group" ${attr("aria-label", "campaign.touchControls")}>
          <button class="world-control world-up" type="button" data-world-direction="up" ${attr("aria-label", "campaign.moveUp")}>▲</button>
          <button class="world-control world-left" type="button" data-world-direction="left" ${attr("aria-label", "campaign.moveLeft")}>◀</button>
          <span class="world-control-center" aria-hidden="true">✦</span>
          <button class="world-control world-right" type="button" data-world-direction="right" ${attr("aria-label", "campaign.moveRight")}>▶</button>
          <button class="world-control world-down" type="button" data-world-direction="down" ${attr("aria-label", "campaign.moveDown")}>▼</button>
        </div>
        <div class="stage-map-title"><span>✦</span>${text("campaign.world")}</div>
      </section>
      <footer class="campaign-footer"><span><i></i>${text(portCleared ? "campaign.portUnlocked" : "campaign.progress")}</span><b>${portCleared ? text("campaign.shipNeedsParts") : `0 / 1 ${text("campaign.stages")}`}</b></footer>
    </main>`;
}

export function campaignMarkup({ inside = false, portCleared = false, hasBackpack = false } = {}) {
  return inside ? stagesMarkup({ portCleared, hasBackpack }) : planetMarkup();
}
