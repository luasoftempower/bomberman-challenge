// Usina Raivolt: o técnico Téo Fusível, do lado de fora, pede ajuda (missão principal 1, "Apagão na
// Usina"). Ao aceitar, começa a fase dentro da usina; terminada, ele entrega a pista da missão 2.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { TECHNICIAN_FACE } from "./plaza-art.js";
import { PLANT_ICON } from "./plant-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { openNpcTalk } from "./city-talk.js";

export const PLANT_QUEST = "main-1";
const INTRO_LINES = ["campaign.techLine1", "campaign.techLine2", "campaign.techLine3", "campaign.techLine4", "campaign.techLine5"];
const AGAIN_LINES = ["campaign.techAgain1", "campaign.techAgain2"];
const DONE_LINES = ["campaign.techDone1", "campaign.techDone2"];

let heardIntro = false;

export const isPlantQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(PLANT_QUEST);

/** Conversa com o técnico da usina. `onStart()` começa a missão. */
export function openTechnicianTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const done = isPlantQuestDone();
  return openNpcTalk(root, {
    nameKey: "campaign.techName",
    choicesKey: "campaign.techChoices",
    face: TECHNICIAN_FACE,
    portraitClass: "is-technician",
    icon: PLANT_ICON,
    questId: PLANT_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.techAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": a energia de volta, as moedas e a pista que libera a missão 2. */
export function plantRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(PLANT_ICON, "arcade-item-icon")}${text("campaign.plantSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-technician" aria-hidden="true">${pixelSvg(TECHNICIAN_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.techName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.techRewardMessage" : "campaign.techReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.techRewardClue" : "campaign.techReplayClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
