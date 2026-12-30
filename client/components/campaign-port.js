import { attr, text } from "../i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./pixel-icons.js";
import { settingsMenu } from "../settings-menu.js";
import { brand } from "./brand.js";
import { shipPortHref } from "../ship-art.js";

// Pontos do casco onde o scanner da mochila encontra sinais de peças (em % da imagem).
const SHIP_HOTSPOTS = [
  { x: 67, y: 72 },
  { x: 26, y: 58 },
  { x: 58, y: 44 },
  { x: 38, y: 21 },
];

function shipHotspots(partsFound) {
  return SHIP_HOTSPOTS.map(({ x, y }, index) => {
    const found = index < partsFound;
    const name = found ? text("campaign.partName") : text("campaign.scanUnknown");
    const state = text(found ? "campaign.scanInstalled" : "campaign.scanMissing");
    return `<div class="ship-hotspot ${found ? "is-found" : ""}" style="--x:${x}%;--y:${y}%;--d:${index * 0.35}s">
      <i aria-hidden="true"></i>
      <span><b>${text("campaign.scanPart", { n: index + 1 })} · ${name}</b><small>${state}</small></span>
    </div>`;
  }).join("");
}

/** Texto que o scanner mostra ao examinar o navio. */
export function examineResultKey({ shipRepaired = false, canRepair = false } = {}) {
  if (shipRepaired) return "campaign.examineShipRepaired";
  return canRepair ? "campaign.examineShipReady" : "campaign.examineShipResult";
}

export function campaignPortMarkup({ hasBackpack = false, partsFound = 0, hasCaptain = false, shipRepaired = false, canRepair = false } = {}) {
  const total = 4;
  const partsLabel = shipRepaired ? text("campaign.shipRepairedStatus") : text("campaign.shipPartsCount", { found: partsFound, total });
  const shipTitle = text(shipRepaired ? "campaign.shipRepaired" : "campaign.shipwreck");
  const shipAlt = shipRepaired ? "campaign.shipRepairedAlt" : "campaign.shipAlt";
  const lore = shipRepaired ? "campaign.shipRepairedLore" : hasCaptain ? "campaign.shipLoreFreed" : "campaign.shipLore";
  const captainLine = shipRepaired ? "campaign.captainRepairedLine" : "campaign.captainAtPortLine";
  const partSlots = Array.from({ length: total }, (_, index) => index < partsFound
    ? `<i class="found" ${attr("title", "campaign.partName")}>${pixelSvg(PIXEL_ICONS.coil)}<small>${index + 1}</small></i>`
    : `<i><b aria-hidden="true">?</b><small>${index + 1}</small></i>`).join("");
  return `<main class="campaign-screen port-hub-screen arcade-port ${shipRepaired ? "is-ship-repaired" : ""}">
    <div class="campaign-stars" aria-hidden="true"></div>
    <header class="campaign-header">${brand()}<div class="campaign-header-tools">${settingsMenu()}<button class="campaign-back" id="campaign-port-back" type="button">← <span>${text("campaign.backIsland")}</span></button></div></header>
    <section class="port-hub-content">
      <div class="port-hub-heading"><span>01 · ${text("campaign.portLocation")}</span><h1>${text("campaign.harborTitle")}</h1><p>${text("campaign.harborSubtitle")}</p></div>
      <div class="port-hub-layout">
        <div id="port-ship-scene" class="port-hub-ship-scene" ${attr("aria-label", shipAlt)}>
          <canvas class="port-hub-view" id="port-hub-view" width="480" height="270" aria-hidden="true"></canvas>
          <div class="port-ship-frame">
            <img src="${shipPortHref(!shipRepaired)}" ${attr("alt", shipAlt)} />
            <div class="ship-scan-grid" aria-hidden="true"></div>
            <div class="ship-scan-beam" aria-hidden="true"></div>
            <div class="ship-repair-flash" aria-hidden="true"></div>
            ${shipRepaired ? "" : shipHotspots(partsFound)}
          </div>
          ${hasCaptain ? `<div class="port-captain" role="img" ${attr("aria-label", "campaign.captainAlt")}><p class="port-captain-bubble"><b>${text("campaign.captainName")}</b>${text(captainLine)}</p><canvas id="port-captain-canvas" width="64" height="74"></canvas></div>` : ""}
          <span class="port-hub-marker">${pixelSvg(PIXEL_ICONS.hologram)} <b id="ship-scan-status" aria-live="polite">${shipTitle}</b></span>
        </div>
        <aside class="port-repair-panel">
          <span class="port-panel-kicker">${text("campaign.shipCondition")}</span>
          <h2>${shipTitle}</h2>
          <p>${text(lore)}</p>
          ${shipRepaired
            ? `<div class="port-repair-status is-repaired"><i aria-hidden="true">${pixelSvg(PIXEL_ICONS.helm)}</i><span><b>${partsLabel}</b><small>${text("campaign.shipRepairedReady")}</small></span></div>`
            : `<div class="port-repair-status"><i aria-hidden="true">${pixelSvg(PIXEL_ICONS.coil)}</i><span><b>${text("campaign.repairGoal")}</b><small>${partsFound ? partsLabel : text("campaign.shipPartsMissing")}</small></span></div>
          <div class="port-parts-list" ${attr("aria-label", "campaign.shipPartsCount", { found: partsFound, total })}>${partSlots}</div>`}
          ${hasBackpack ? `<div class="port-backpack-note"><i aria-hidden="true">${pixelSvg(PIXEL_ICONS.backpack)}</i><span><b>${text("campaign.backpackName")}</b><small>${text("campaign.backpackDescription")}</small></span></div>` : ""}
          ${shipRepaired ? `<div class="port-travel-note"><i aria-hidden="true">${pixelSvg(PIXEL_ICONS.helm)}</i><span>${text("campaign.travelHint")}</span></div>
          <button id="campaign-travel-city" class="port-inspect-button port-travel-button" type="button"><b aria-hidden="true">⛵</b> <span>${text("campaign.travelToCity")}</span></button>` : ""}
          <button id="campaign-inspect-ship" class="port-inspect-button" type="button"><b aria-hidden="true">▶</b> <span>${text("campaign.examineShip")}</span></button>
          ${canRepair ? `<button id="campaign-repair-ship" class="port-inspect-button port-repair-button" type="button" hidden><b aria-hidden="true">✚</b> <span>${text("campaign.repairShip")}</span></button>` : ""}
          <div id="campaign-inspect-result" class="port-inspect-result" hidden>
            <span class="port-inspect-label">${text("campaign.scanComplete")}</span>
            <p class="visually-hidden">${text(examineResultKey({ shipRepaired, canRepair }))}</p>
            <p class="port-inspect-text" aria-hidden="true"><span id="campaign-inspect-typed"></span><i class="arcade-caret"></i></p>
          </div>
        </aside>
      </div>
    </section>
    <footer class="campaign-footer"><span><i></i>${text("campaign.portUnlocked")}</span><b>${partsLabel}</b></footer>
  </main>`;
}
