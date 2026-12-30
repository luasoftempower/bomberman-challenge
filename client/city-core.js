// Praça da Grande Bobina: a Comandante Brasa, dos bombeiros, interdita o centro da cidade depois da missão
// principal 3 e pede ajuda (missão principal 4, "O Coração de Ampéria"). Terminada a fase, a praça reabre e
// ela entrega a pista da missão 5.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { COMMANDER_FACE } from "./plaza-art.js";
import { CORE_ICON } from "./brigade-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { isQuestUnlocked } from "./city-guide-data.js";
import { openNpcTalk } from "./city-talk.js";

export const CORE_QUEST = "main-4";
const INTRO_LINES = ["campaign.coreLine1", "campaign.coreLine2", "campaign.coreLine3", "campaign.coreLine4", "campaign.coreLine5", "campaign.coreLine6"];
const AGAIN_LINES = ["campaign.coreAgain1", "campaign.coreAgain2"];
const DONE_LINES = ["campaign.coreDone1", "campaign.coreDone2"];

let heardIntro = false;

/** Como está a praça: "open" (missão ainda fechada), "closed" (interditada) ou "calm" (bobina salva). */
export function plazaMode(progress = getCampaignProgress()) {
  if (progress.questsDone.includes(CORE_QUEST)) return "calm";
  return isQuestUnlocked(CORE_QUEST, progress) ? "closed" : "open";
}

/** Conversa com a comandante. `onStart()` começa a missão. */
export function openCommanderTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const done = plazaMode() === "calm";
  return openNpcTalk(root, {
    nameKey: "campaign.commanderName",
    choicesKey: "campaign.commanderChoices",
    face: COMMANDER_FACE,
    portraitClass: "is-commander",
    icon: CORE_ICON,
    questId: CORE_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.coreAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": a bobina salva, as moedas e a pista que libera a missão 5. */
export function coreRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(CORE_ICON, "arcade-item-icon")}${text("campaign.coreSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-commander" aria-hidden="true">${pixelSvg(COMMANDER_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.commanderName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.coreRewardMessage" : "campaign.coreReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.coreRewardClue" : "campaign.coreReplayClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
