import { attr, text } from "../i18n/index.js";
import { settingsMenu } from "../settings-menu.js";
import { brand } from "./brand.js";

export function campaignPortMarkup({ hasBackpack = false } = {}) {
  return `<main class="campaign-screen port-hub-screen">
    <div class="campaign-stars" aria-hidden="true"></div>
    <header class="campaign-header">${brand()}<div class="campaign-header-tools">${settingsMenu()}<button class="campaign-back" id="campaign-port-back" type="button">← <span>${text("campaign.backIsland")}</span></button></div></header>
    <section class="port-hub-content">
      <div class="port-hub-heading"><span>01 · ${text("campaign.portLocation")}</span><h1>${text("campaign.harborTitle")}</h1><p>${text("campaign.harborSubtitle")}</p></div>
      <div class="port-hub-layout">
        <div class="port-hub-ship-scene" ${attr("aria-label", "campaign.shipAlt")}>
          <div class="port-hub-water" aria-hidden="true"></div>
          <img src="/raivolt-broken-ship.png" ${attr("alt", "campaign.shipAlt")} />
          <span class="port-hub-marker">⚓ ${text("campaign.shipwreck")}</span>
        </div>
        <aside class="port-repair-panel">
          <span class="port-panel-kicker">${text("campaign.shipCondition")}</span>
          <h2>${text("campaign.shipwreck")}</h2>
          <p>${text("campaign.shipLore")}</p>
          <div class="port-repair-status"><i aria-hidden="true">✦</i><span><b>${text("campaign.repairGoal")}</b><small>${text("campaign.shipPartsMissing")}</small></span></div>
          ${hasBackpack ? `<div class="port-backpack-note"><i aria-hidden="true">🎒</i><span><b>${text("campaign.backpackName")}</b><small>${text("campaign.backpackDescription")}</small></span></div>` : ""}
          <button id="campaign-inspect-ship" class="port-inspect-button" type="button">${text("campaign.examineShip")}</button>
          <p id="campaign-inspect-result" class="port-inspect-result" hidden>${text("campaign.examineShipResult")}</p>
        </aside>
      </div>
    </section>
    <footer class="campaign-footer"><span><i></i>${text("campaign.portUnlocked")}</span><b>${text("campaign.shipNeedsParts")}</b></footer>
  </main>`;
}
