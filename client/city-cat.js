// Dona Celeste e o gato Fiapo (missão secundária "O Gato Eletrizado").
// Ela conta que o gato subiu em algum poste; ao aceitar, o Fiapo aparece num poste sorteado
// da cidade e o jogador precisa procurá-lo (o radar de miados fica mais forte perto dele).
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { CAT_FACE, LADY_FACE } from "./cat-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { openNpcTalk } from "./city-talk.js";

export const CAT_QUEST = "side-4";
const INTRO_LINES = ["campaign.catLine1", "campaign.catLine2", "campaign.catLine3", "campaign.catLine4"];
const AGAIN_LINES = ["campaign.catAgain1", "campaign.catAgain2"];
const SEARCH_LINES = ["campaign.catSearch1", "campaign.catSearch2"];
const DONE_LINES = ["campaign.catDone1", "campaign.catDone2"];

let heardIntro = false;

export const isCatQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(CAT_QUEST);
/** O gato está num poste agora, esperando ser encontrado? */
export const isCatLost = (progress = getCampaignProgress()) => progress.catPole >= 0;

/** Conversa com a Dona Celeste. `onAccept()` é chamado quando o jogador aceita procurar o gato. */
export function openCatLadyTalk(root, { onAccept = () => {}, onClose = () => {} } = {}) {
  const progress = getCampaignProgress();
  const lost = isCatLost(progress), done = isCatQuestDone(progress);
  return openNpcTalk(root, {
    nameKey: "campaign.catLadyName",
    choicesKey: "campaign.catChoices",
    face: LADY_FACE,
    portraitClass: "is-cat-lady",
    icon: CAT_FACE,
    questId: CAT_QUEST,
    lines: lost ? SEARCH_LINES : done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: lost ? null : done ? "campaign.catReplay" : "campaign.catAccept",
    declineKey: lost ? "campaign.catKeepLooking" : done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart: onAccept,
    onClose,
  });
}

/** Radar de miados no canto da tela, enquanto o gato está perdido. */
export function catTrackerMarkup() {
  return `<div id="cat-tracker" class="cat-tracker" role="status" data-heat="0">
    <i aria-hidden="true">${pixelSvg(CAT_FACE)}</i>
    <span><small>${text("campaign.catTracker")}</small><b id="cat-tracker-label">${text("campaign.catHeat0")}</b><em aria-hidden="true"><u></u><u></u><u></u><u></u></em></span>
  </div>`;
}

/** Força do miado (0 = longe, 4 = ao lado) pela distância até o poste, em unidades do mapa. */
export function catHeat(distance) {
  return [220, 520, 950, 1500].reduce((heat, limit) => heat + (distance < limit ? 1 : 0), 0);
}

/** "MISSÃO CONCLUÍDA": o gato de volta, as moedas e a fala da Dona Celeste. */
export function catRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(CAT_FACE, "arcade-item-icon")}${text("campaign.catRescued")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-cat-lady" aria-hidden="true">${pixelSvg(LADY_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.catLadyName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.catRewardMessage" : "campaign.catReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.fisherRewardClue" : "campaign.catReplayClue", { coins })}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
