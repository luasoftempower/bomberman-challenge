// Mapa de Ampéria que a Dra. Íris entrega: a cidade inteira vista de cima, com
// marcadores das missões principais, das secundárias, das lojas e do laboratório.
// Passando o mouse (ou o foco do teclado) num marcador aparece o nome do lugar.
import { attr, t, text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { currentSky } from "./day-clock.js";
import { cityGroundUrls, proceduralArt } from "./city-world.js";
import { CITY_BUILDINGS, CITY_HEIGHT, CITY_WIDTH, TILE, buildingHeight } from "./city-map.js";
import { CITY_LAB, CITY_QUESTS, CITY_SHOPS, PLAYABLE_QUESTS, isQuestUnlocked, previousMainQuest } from "./city-guide-data.js";
import { getCampaignProgress } from "./campaign-progress.js";

const pct = (tiles, total) => `${((tiles * TILE) / total * 100).toFixed(2)}%`;

/** Todos os lugares marcados no mapa, na ordem da legenda. */
export function cityGuideSpots(progress = getCampaignProgress()) {
  return [
    ...CITY_QUESTS.map((quest) => ({
      id: quest.id, kind: quest.type, x: quest.x, y: quest.y, order: quest.order, reward: quest.reward,
      done: progress.questsDone.includes(quest.id), locked: !isQuestUnlocked(quest.id, progress),
      name: `campaign.questName.${quest.id}`, place: `campaign.questPlace.${quest.id}`, hint: `campaign.questHint.${quest.id}`,
    })),
    ...CITY_SHOPS.map((shop) => ({
      id: shop.id, kind: "shop", x: shop.x, y: shop.y,
      name: `campaign.shopName.${shop.id}`, place: `campaign.shopKind.${shop.sells}`, hint: `campaign.shopSells.${shop.id}`,
    })),
    { id: CITY_LAB.id, kind: "lab", x: CITY_LAB.x, y: CITY_LAB.y, name: "campaign.labName", place: "campaign.labKind", hint: "campaign.labHint" },
  ];
}

function markerFace(spot) {
  if (spot.locked) return `${pixelSvg(PIXEL_ICONS.lock)}<small>${spot.order}</small>`;
  if (spot.kind === "main") return `<b>${spot.done ? "✓" : "!"}</b><small>${spot.order}</small>`;
  if (spot.kind === "side") return `<b>${spot.done ? "✓" : "?"}</b>`;
  return pixelSvg(spot.kind === "lab" ? PIXEL_ICONS.flask : PIXEL_ICONS.shopbag);
}

function cityPictureMarkup(isNight) {
  // Os prédios por cima do chão, na mesma posição do mapa jogável.
  const buildings = [...CITY_BUILDINGS].sort((a, b) => a.bottom - b.bottom).map((building) => {
    const art = proceduralArt(building);
    const width = building.w * TILE, height = buildingHeight(building) * TILE;
    const x = building.x * TILE, y = building.bottom * TILE - height;
    const flip = building.mirror ? ` transform="translate(${x * 2 + width} 0) scale(-1 1)"` : "";
    return `<image href="${isNight ? art.nightHref : art.dayHref}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none"${flip}/>`;
  }).join("");
  return `<svg class="city-guide-picture" viewBox="0 0 ${CITY_WIDTH} ${CITY_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
    <rect width="${CITY_WIDTH}" height="${CITY_HEIGHT}" fill="#1c6abc"/>
    <image id="city-guide-ground" x="0" y="0" width="${CITY_WIDTH}" height="${CITY_HEIGHT}" preserveAspectRatio="none"/>
    ${buildings}
  </svg>`;
}

function legendSection(titleKey, spots, className) {
  if (!spots.length) return "";
  const items = spots.map((spot) => `<li><button type="button" class="city-guide-legend-item is-${spot.kind}${spot.done ? " is-done" : ""}${spot.locked ? " is-locked" : ""}" data-guide-focus="${spot.id}"><i aria-hidden="true">${markerFace(spot)}</i><span><b>${text(spot.name)}</b><small>${text(spot.place)}</small></span>${spot.reward ? `<em>${pixelSvg(PIXEL_ICONS.coin)}${spot.reward}</em>` : ""}</button></li>`).join("");
  return `<section class="city-guide-legend-group ${className}"><h3>${text(titleKey)}</h3><ul>${items}</ul></section>`;
}

export function cityGuideMarkup({ progress = getCampaignProgress(), here = null, isNight = false } = {}) {
  const spots = cityGuideSpots(progress);
  const markers = spots.map((spot) => `<button type="button" class="city-guide-marker is-${spot.kind}${spot.done ? " is-done" : ""}${spot.locked ? " is-locked" : ""}" data-guide-spot="${spot.id}" style="left:${pct(spot.x, CITY_WIDTH)};top:${pct(spot.y, CITY_HEIGHT)}" ${attr("aria-label", spot.name)} aria-describedby="city-guide-tip">${markerFace(spot)}</button>`).join("");
  const hereMarker = here ? `<span class="city-guide-here" style="left:${(here.x / CITY_WIDTH * 100).toFixed(2)}%;top:${(here.y / CITY_HEIGHT * 100).toFixed(2)}%"><i aria-hidden="true"></i><small>${text("campaign.mapHere")}</small></span>` : "";
  const main = spots.filter((spot) => spot.kind === "main");
  const side = spots.filter((spot) => spot.kind === "side");
  const places = spots.filter((spot) => spot.kind === "shop" || spot.kind === "lab");
  return `<div id="city-guide-overlay" class="minecraft-inventory-overlay city-guide-overlay">
    <button class="minecraft-inventory-backdrop" type="button" data-guide-close ${attr("aria-label", "campaign.closeCityMap")}></button>
    <section class="minecraft-inventory-panel city-guide-panel" role="dialog" aria-modal="true" ${attr("aria-label", "campaign.cityMapName")}>
      <header class="minecraft-inventory-header"><div><span>${text("campaign.cityMapKicker")}</span><h2>${text("campaign.cityMapName")}</h2></div><button type="button" data-guide-close ${attr("aria-label", "campaign.closeCityMap")}>×</button></header>
      <div class="city-guide-body">
        <div class="city-guide-map">
          ${cityPictureMarkup(isNight)}
          <div class="city-guide-grid" aria-hidden="true"></div>
          ${hereMarker}
          ${markers}
          <div id="city-guide-tip" class="city-guide-tip" role="tooltip" hidden><b></b><small></small><p></p><em></em></div>
        </div>
        <aside class="city-guide-legend">
          <p class="city-guide-intro">${text("campaign.cityMapIntro")}</p>
          ${legendSection("campaign.mainQuests", main, "is-main")}
          ${legendSection("campaign.sideQuests", side, "is-side")}
          ${legendSection("campaign.mapPlaces", places, "is-places")}
        </aside>
      </div>
      <footer class="minecraft-inventory-footer"><kbd>ESC</kbd><span>${text("campaign.cityMapClose")}</span><small>${text("campaign.cityMapHelp")}</small></footer>
    </section>
  </div>`;
}

/** Abre o mapa por cima da tela atual. Devolve uma função que o fecha. */
export function openCityGuide(root, { here = null, onClose = () => {} } = {}) {
  root.querySelector("#city-guide-overlay")?.remove();
  const progress = getCampaignProgress();
  const spots = new Map(cityGuideSpots(progress).map((spot) => [spot.id, spot]));
  // O mapa mostra a cidade como ela está agora: de dia ou de noite.
  const isNight = currentSky().phase === "night";
  root.insertAdjacentHTML("beforeend", cityGuideMarkup({ progress, here, isNight }));
  const overlay = root.querySelector("#city-guide-overlay");
  const map = overlay.querySelector(".city-guide-map");
  const tip = overlay.querySelector("#city-guide-tip");
  const previousFocus = document.activeElement;
  const controller = new AbortController();
  cityGroundUrls().then(({ day, night }) => { const url = isNight ? night : day; if (url) overlay.querySelector("#city-guide-ground")?.setAttribute("href", url); });

  const showTip = (id) => {
    const spot = spots.get(id);
    const marker = overlay.querySelector(`[data-guide-spot="${id}"]`);
    if (!spot || !marker) return;
    overlay.querySelectorAll(".city-guide-marker.is-active").forEach((entry) => entry.classList.remove("is-active"));
    marker.classList.add("is-active");
    const typeLabel = spot.kind === "main" ? t("campaign.mainQuestLabel", { n: spot.order }) : spot.kind === "side" ? t("campaign.sideQuestLabel", { n: spot.order }) : t(spot.place);
    tip.querySelector("b").textContent = t(spot.name);
    tip.querySelector("small").textContent = spot.kind === "main" || spot.kind === "side" ? `${typeLabel} · ${t(spot.place)}` : typeLabel;
    tip.querySelector("p").textContent = t(spot.hint);
    tip.querySelector("em").textContent = spot.locked ? t("campaign.questLocked", { name: t(`campaign.questName.${previousMainQuest(spot.id).id}`) }) : spot.reward ? t(spot.done ? "campaign.questDone" : PLAYABLE_QUESTS.includes(spot.id) ? "campaign.questRewardOpen" : "campaign.questReward", { coins: spot.reward }) : "";
    tip.querySelector("em").hidden = !spot.reward;
    tip.className = `city-guide-tip is-${spot.kind}`;
    tip.hidden = false;
    // O balão fica acima do marcador e não sai das bordas do mapa.
    const mapRect = map.getBoundingClientRect();
    const markerRect = marker.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const centerX = markerRect.left + markerRect.width / 2 - mapRect.left;
    const left = Math.max(4, Math.min(mapRect.width - tipRect.width - 4, centerX - tipRect.width / 2));
    const above = markerRect.top - mapRect.top - tipRect.height - 10;
    const top = above >= 4 ? above : markerRect.bottom - mapRect.top + 10;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  };
  const hideTip = () => {
    tip.hidden = true;
    overlay.querySelectorAll(".city-guide-marker.is-active").forEach((entry) => entry.classList.remove("is-active"));
  };

  overlay.querySelectorAll("[data-guide-spot]").forEach((marker) => {
    const id = marker.dataset.guideSpot;
    marker.addEventListener("pointerenter", () => showTip(id), { signal: controller.signal });
    marker.addEventListener("focus", () => showTip(id), { signal: controller.signal });
    marker.addEventListener("click", () => showTip(id), { signal: controller.signal });
    marker.addEventListener("pointerleave", () => { if (document.activeElement !== marker) hideTip(); }, { signal: controller.signal });
    marker.addEventListener("blur", hideTip, { signal: controller.signal });
  });
  // Passar pela legenda acende o marcador correspondente.
  overlay.querySelectorAll("[data-guide-focus]").forEach((item) => {
    const id = item.dataset.guideFocus;
    item.addEventListener("pointerenter", () => showTip(id), { signal: controller.signal });
    item.addEventListener("pointerleave", hideTip, { signal: controller.signal });
    item.addEventListener("focus", () => showTip(id), { signal: controller.signal });
    item.addEventListener("blur", hideTip, { signal: controller.signal });
    item.addEventListener("click", () => overlay.querySelector(`[data-guide-spot="${id}"]`)?.focus(), { signal: controller.signal });
  });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    controller.abort();
    overlay.remove();
    previousFocus?.focus?.();
    onClose();
  };
  overlay.querySelectorAll("[data-guide-close]").forEach((button) => button.addEventListener("click", close, { signal: controller.signal }));
  window.addEventListener("keydown", (event) => {
    if (event.code === "Escape" || event.code === "KeyM") { event.preventDefault(); event.stopImmediatePropagation(); close(); }
  }, { signal: controller.signal, capture: true });
  overlay.querySelector(".minecraft-inventory-header [data-guide-close]")?.focus();
  return close;
}
