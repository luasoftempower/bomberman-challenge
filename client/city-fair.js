// Feira da Praça de Ampéria: Zé Caqui, o feirante, pede ajuda com as barracas em curto (missão
// secundária "Barracas em Curto"). Ao aceitar, começa a fase na feira.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { VENDOR_FACE } from "./plaza-art.js";
import { FAIR_ICON } from "./fair-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { openNpcTalk } from "./city-talk.js";

export const FAIR_QUEST = "side-2";
const INTRO_LINES = ["campaign.vendorLine1", "campaign.vendorLine2", "campaign.vendorLine3", "campaign.vendorLine4", "campaign.vendorLine5"];
const AGAIN_LINES = ["campaign.vendorAgain1", "campaign.vendorAgain2"];
const DONE_LINES = ["campaign.vendorDone1", "campaign.vendorDone2"];

let heardIntro = false;

export const isFairQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(FAIR_QUEST);

/** Conversa com o Zé Caqui. `onStart()` começa a missão na feira. */
export function openVendorTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const done = isFairQuestDone();
  return openNpcTalk(root, {
    nameKey: "campaign.vendorName",
    choicesKey: "campaign.vendorChoices",
    face: VENDOR_FACE,
    portraitClass: "is-vendor",
    icon: FAIR_ICON,
    questId: FAIR_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.vendorAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": a feira acesa, as moedas e a fala do feirante. */
export function fairRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(FAIR_ICON, "arcade-item-icon")}${text("campaign.fairSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-vendor" aria-hidden="true">${pixelSvg(VENDOR_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.vendorName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.vendorRewardMessage" : "campaign.vendorReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.fisherRewardClue" : "campaign.vendorReplayClue", { coins })}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
