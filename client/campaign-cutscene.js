import { attr, text } from "./i18n/index.js";

export function backpackDiscoveryMarkup() {
  return `<section id="campaign-backpack-cutscene" class="campaign-backpack-cutscene" role="dialog" aria-modal="true" aria-labelledby="backpack-scene-title">
    <div class="backpack-scene-stars" aria-hidden="true"></div>
    <div class="backpack-scene-copy"><span>${text("campaign.discoveryKicker")}</span><h2 id="backpack-scene-title">${text("campaign.discoveryTitle")}</h2><p>${text("campaign.discoverySubtitle")}</p></div>
    <div class="discovery-ocean" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="backpack-splash" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="discovery-backpack" aria-hidden="true">
      <svg viewBox="0 0 180 190" role="presentation">
        <path d="M52 48c0-18 12-31 38-31s38 13 38 31" fill="none" stroke="#243c55" stroke-width="13" stroke-linecap="round"/>
        <path d="M42 58c2-16 15-25 28-25h40c15 0 27 10 29 25l9 92c1 12-8 21-20 21H51c-12 0-21-9-20-21z" fill="#193752" stroke="#9adff0" stroke-width="5"/>
        <path d="M48 70q42-15 85 0l7 72q-45 16-98 0z" fill="#315d79" stroke="#71bcd1" stroke-width="4"/>
        <path d="M53 77h75M48 135h92" stroke="#9bd7df" stroke-width="4"/>
        <path d="M70 73v68m40-68v68" stroke="#192e45" stroke-width="5"/>
        <rect x="68" y="101" width="46" height="34" rx="7" fill="#0b1f36" stroke="#ffd86c" stroke-width="4"/>
        <path d="m80 118 7 7 15-17" fill="none" stroke="#74f6ef" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M32 74 21 148m127-74 11 74" stroke="#c2a86f" stroke-width="7" stroke-linecap="round"/>
        <path d="M37 57h18m70 0h18" stroke="#ffe38a" stroke-width="5"/>
      </svg>
      <span class="backpack-scanline"></span>
    </div>
    <article class="captain-hologram" aria-live="polite">
      <span class="hologram-label">${text("campaign.hologramLabel")}</span>
      <h3>${text("campaign.captainMessageTitle")}</h3>
      <p>${text("campaign.captainMessage")}</p>
      <b>▰ ${text("campaign.repairClue")}</b>
    </article>
    <div class="discovery-reward">✦ <span>${text("campaign.backpackAdded")}</span></div>
    <button id="campaign-discovery-continue" class="discovery-continue" type="button" disabled ${attr("aria-label", "campaign.continueFromDiscovery")}>${text("campaign.continueFromDiscovery")} <b>→</b></button>
  </section>`;
}
