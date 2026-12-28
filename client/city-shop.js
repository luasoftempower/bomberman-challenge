// Lojas de Ampéria: a Loja de Baterias e o Mercado Volt vendem as habilidades do
// modo Overdrive; o Centro de Recarga vende vidas. Tudo é pago com moedas.
import { attr, t, text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { cityWalletMarkup } from "./components/campaign.js";
import { buyAbility, buyLife, getCampaignProgress, missionLives, nextLifePrice } from "./campaign-progress.js";
import { CITY_ABILITIES, CITY_SHOPS, MAX_EXTRA_LIVES } from "./city-guide-data.js";
import { playPickupSound } from "./audio.js";

function abilityCard(ability, progress) {
  const owned = progress.abilities.includes(ability.id);
  const affordable = progress.coins >= ability.price;
  const state = owned ? "owned" : affordable ? "buy" : "poor";
  const label = owned ? t("campaign.shopOwned") : t("campaign.shopBuy");
  return `<li class="city-shop-item is-${state}">
    <i class="city-shop-icon" aria-hidden="true">${pixelSvg(PIXEL_ICONS[`power-${ability.id}`])}</i>
    <span class="city-shop-copy"><b>${text(`powers.${ability.id}Name`)}</b><small>${text(`powers.${ability.id}Description`)}</small></span>
    <span class="city-shop-price">${pixelSvg(PIXEL_ICONS.coin)}<b>${ability.price}</b></span>
    <button type="button" data-shop-buy="${ability.id}" ${owned || !affordable ? "disabled" : ""} ${attr("aria-label", owned ? "campaign.shopOwnedLabel" : "campaign.shopBuyLabel", { item: t(`powers.${ability.id}Name`), coins: ability.price })}>${label}</button>
  </li>`;
}

function livesMarkup(progress) {
  const lives = missionLives(progress);
  const price = nextLifePrice(progress);
  const full = price === null;
  const affordable = !full && progress.coins >= price;
  const hearts = Array.from({ length: MAX_EXTRA_LIVES + 1 }, (_, index) => `<i class="${index < lives ? "is-full" : ""}" aria-hidden="true">${pixelSvg(PIXEL_ICONS.heart)}</i>`).join("");
  return `<div class="city-shop-lives">
    <div class="city-shop-hearts" role="img" ${attr("aria-label", "campaign.shopLivesNow", { lives })}>${hearts}</div>
    <p>${text("campaign.shopLivesHelp")}</p>
    <ul><li class="city-shop-item ${full ? "is-owned" : affordable ? "is-buy" : "is-poor"}">
      <i class="city-shop-icon" aria-hidden="true">${pixelSvg(PIXEL_ICONS.heart)}</i>
      <span class="city-shop-copy"><b>${text("campaign.shopLifeName")}</b><small>${text("campaign.shopLifeDescription", { lives })}</small></span>
      ${full ? "" : `<span class="city-shop-price">${pixelSvg(PIXEL_ICONS.coin)}<b>${price}</b></span>`}
      <button type="button" data-shop-life ${affordable ? "" : "disabled"}>${full ? text("campaign.shopLivesFull") : text("campaign.shopBuy")}</button>
    </li></ul>
  </div>`;
}

function shopBodyMarkup(shop, progress) {
  if (shop.sells === "lives") return livesMarkup(progress);
  return `<ul class="city-shop-list">${CITY_ABILITIES.filter((ability) => ability.shop === shop.id).map((ability) => abilityCard(ability, progress)).join("")}</ul>`;
}

/** Abre a loja `shopId`. `onClose(changed)` avisa se o jogador comprou algo. */
export function openCityShop(root, shopId, { onClose = () => {} } = {}) {
  const shop = CITY_SHOPS.find((entry) => entry.id === shopId);
  if (!shop) return () => {};
  root.querySelector("#city-shop-overlay")?.remove();
  let progress = getCampaignProgress();
  root.insertAdjacentHTML("beforeend", `<div id="city-shop-overlay" class="minecraft-inventory-overlay city-shop-overlay">
    <button class="minecraft-inventory-backdrop" type="button" data-shop-close ${attr("aria-label", "campaign.shopClose")}></button>
    <section class="minecraft-inventory-panel city-shop-panel is-${shop.id}" role="dialog" aria-modal="true" ${attr("aria-label", `campaign.shopName.${shop.id}`)}>
      <header class="minecraft-inventory-header"><div><span>${text(`campaign.shopKind.${shop.sells}`)}</span><h2>${text(`campaign.shopName.${shop.id}`)}</h2></div><button type="button" data-shop-close ${attr("aria-label", "campaign.shopClose")}>×</button></header>
      <div class="city-shop-top"><p class="city-shop-greeting">${pixelSvg(PIXEL_ICONS.shopbag)}<span>${text(`campaign.shopGreeting.${shop.id}`)}</span></p><div id="city-shop-wallet">${cityWalletMarkup(progress)}</div></div>
      <div id="city-shop-body">${shopBodyMarkup(shop, progress)}</div>
      <p id="city-shop-status" class="city-shop-status" aria-live="polite">${shop.sells === "abilities" ? text("campaign.shopEquipHint") : ""}</p>
      <footer class="minecraft-inventory-footer"><kbd>ESC</kbd><span>${text("campaign.shopLeave")}</span></footer>
    </section>
  </div>`);
  const overlay = root.querySelector("#city-shop-overlay");
  const body = overlay.querySelector("#city-shop-body");
  const wallet = overlay.querySelector("#city-shop-wallet");
  const status = overlay.querySelector("#city-shop-status");
  const previousFocus = document.activeElement;
  const controller = new AbortController();
  let changed = false;

  const refresh = (focusSelector) => {
    progress = getCampaignProgress();
    body.innerHTML = shopBodyMarkup(shop, progress);
    wallet.innerHTML = cityWalletMarkup(progress);
    wallet.classList.remove("is-paid");
    void wallet.offsetWidth;
    wallet.classList.add("is-paid");
    (overlay.querySelector(focusSelector) || overlay.querySelector("[data-shop-buy]:not([disabled]),[data-shop-life]:not([disabled])") || overlay.querySelector(".minecraft-inventory-header [data-shop-close]"))?.focus();
  };

  body.addEventListener("click", (event) => {
    const abilityButton = event.target.closest("[data-shop-buy]");
    const lifeButton = event.target.closest("[data-shop-life]");
    if (abilityButton) {
      const id = abilityButton.dataset.shopBuy;
      const result = buyAbility(id);
      if (!result.ok) { status.textContent = t(result.reason === "coins" ? "campaign.shopNoCoins" : "campaign.shopOwnedLabel", { item: t(`powers.${id}Name`), coins: 0 }); return; }
      changed = true;
      playPickupSound();
      status.textContent = t("campaign.shopBought", { item: t(`powers.${id}Name`) });
      refresh(`[data-shop-buy="${id}"]`);
    } else if (lifeButton) {
      const result = buyLife();
      if (!result.ok) { status.textContent = t(result.reason === "coins" ? "campaign.shopNoCoins" : "campaign.shopLivesFull"); return; }
      changed = true;
      playPickupSound();
      status.textContent = t("campaign.shopLifeBought", { lives: result.lives });
      refresh("[data-shop-life]");
    }
  }, { signal: controller.signal });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    controller.abort();
    overlay.remove();
    previousFocus?.focus?.();
    onClose(changed);
  };
  overlay.querySelectorAll("[data-shop-close]").forEach((button) => button.addEventListener("click", close, { signal: controller.signal }));
  window.addEventListener("keydown", (event) => {
    if (event.code === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); close(); }
  }, { signal: controller.signal, capture: true });
  refresh();
  wallet.classList.remove("is-paid");
  return close;
}
