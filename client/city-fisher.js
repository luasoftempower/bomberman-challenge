// Seu Tobias, o pescador do cais de Ampéria (missão secundária "A Rede do Pescador").
// Conversa em caixa de diálogo arcade: ele conta o que aconteceu, explica como
// enfrentar as enguias e, no fim, aparecem as opções de começar a missão ou não.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { FISHER_FACE } from "./pier-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { openNpcTalk } from "./city-talk.js";

export const FISHER_QUEST = "side-5";
const INTRO_LINES = ["campaign.fisherLine1", "campaign.fisherLine2", "campaign.fisherLine3", "campaign.fisherLine4", "campaign.fisherLine5"];
const AGAIN_LINES = ["campaign.fisherAgain1", "campaign.fisherAgain2"];
const DONE_LINES = ["campaign.fisherDone1", "campaign.fisherDone2"];

// Já ouviu a história nesta visita? Na próxima conversa ele vai direto ao ponto.
let heardIntro = false;

/** Ícone da rede de pesca (malha com boias), no mesmo estilo dos ícones do inventário. */
export const NET_ICON = Object.freeze({
  rows: [
    "....kkkkkk....",
    "..kkLnLnLnkk..",
    ".kLnLnLnLnLnk.",
    ".knLnLnLnLnLk.",
    "kLnLnLnLnLnLnk",
    "knLnLoonLnLnLk",
    "kLnLnoOnLnLnLk",
    "knLnLnLnLnooLk",
    "kLnLnLnLnLoOnk",
    ".knLnLnLnLnLk.",
    ".kLnLnLnLnLnk.",
    "..kkLnLnLnkk..",
    "....kkkkkk....",
  ],
  colors: { k: "#0a0f1c", L: "#e8dcb8", n: "#2c4250", o: "#ff8f3d", O: "#ffd0a0" },
});

export const isFisherQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(FISHER_QUEST);

/**
 * Abre a conversa com o pescador por cima da cidade. `onStart()` começa a missão;
 * `onClose()` é chamado quando a conversa termina sem começar. Devolve uma função que fecha.
 */
export function openFisherTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const done = isFisherQuestDone();
  return openNpcTalk(root, {
    nameKey: "campaign.fisherName",
    choicesKey: "campaign.fisherChoices",
    face: FISHER_FACE,
    icon: NET_ICON,
    questId: FISHER_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.fisherStart",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": a rede recuperada, as moedas e a fala de agradecimento do pescador. */
export function fisherRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(NET_ICON, "arcade-item-icon")}${text("campaign.fisherNetName")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait" aria-hidden="true">${pixelSvg(FISHER_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.fisherName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.fisherRewardMessage" : "campaign.fisherReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.fisherRewardClue" : "campaign.fisherReplayClue", { coins })}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
