// Casas do Sul: Lila Correia, a carteira do bairro, pede ajuda com as encomendas presas (missão secundária
// "Entregas do Bairro"). Ao aceitar, começa o voo do Bipe.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { COURIER_FACE, DRONE_ICON } from "./drone-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { openNpcTalk } from "./city-talk.js";

export const DRONE_QUEST = "side-6";
const INTRO_LINES = ["campaign.courierLine1", "campaign.courierLine2", "campaign.courierLine3", "campaign.courierLine4", "campaign.courierLine5"];
const AGAIN_LINES = ["campaign.courierAgain1", "campaign.courierAgain2"];
const DONE_LINES = ["campaign.courierDone1", "campaign.courierDone2"];

let heardIntro = false;

export const isDroneQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(DRONE_QUEST);

/** Conversa com a Lila. `onStart()` começa o voo. */
export function openCourierTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const done = isDroneQuestDone();
  return openNpcTalk(root, {
    nameKey: "campaign.courierName",
    choicesKey: "campaign.courierChoices",
    face: COURIER_FACE,
    portraitClass: "is-courier",
    icon: DRONE_ICON,
    questId: DRONE_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.courierAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": as encomendas entregues, as moedas e a fala da carteira. */
export function droneRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(DRONE_ICON, "arcade-item-icon")}${text("campaign.droneSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-courier" aria-hidden="true">${pixelSvg(COURIER_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.courierName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.courierRewardMessage" : "campaign.courierReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.fisherRewardClue" : "campaign.courierReplayClue", { coins })}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
