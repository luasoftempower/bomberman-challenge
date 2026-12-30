// Torre Ampéria, a prefeitura: o porteiro Seu Anselmo pede ajuda ao lado da porta (missão principal 3,
// "Cerco à Torre Ampéria"). Antes de a missão 2 ser feita, ele só trabalha; terminada a fase, ele
// entrega a pista da missão 4.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { DOORMAN_FACE } from "./plaza-art.js";
import { TOWER_ICON } from "./tower-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { isQuestUnlocked } from "./city-guide-data.js";
import { openNpcTalk } from "./city-talk.js";

export const TOWER_QUEST = "main-3";
const INTRO_LINES = ["campaign.doorLine1", "campaign.doorLine2", "campaign.doorLine3", "campaign.doorLine4", "campaign.doorLine5", "campaign.doorLine6"];
const AGAIN_LINES = ["campaign.doorAgain1", "campaign.doorAgain2"];
const DONE_LINES = ["campaign.doorDone1", "campaign.doorDone2"];
const LOCKED_LINES = ["campaign.doorLocked1", "campaign.doorLocked2"];

let heardIntro = false;

/** "locked" (dia normal na prefeitura), "siege" (invadida) ou "done" (em paz). */
export function towerMode(progress = getCampaignProgress()) {
  if (progress.questsDone.includes(TOWER_QUEST)) return "done";
  return isQuestUnlocked(TOWER_QUEST, progress) ? "siege" : "locked";
}

/** Conversa com o porteiro. `onStart()` começa a missão. */
export function openDoormanTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const mode = towerMode();
  const look = { nameKey: "campaign.doorName", choicesKey: "campaign.doorChoices", face: DOORMAN_FACE, portraitClass: "is-doorman", icon: TOWER_ICON };
  if (mode === "locked") return openNpcTalk(root, { ...look, lines: LOCKED_LINES, declineKey: "campaign.fisherBye", onClose });
  const done = mode === "done";
  return openNpcTalk(root, {
    ...look,
    questId: TOWER_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.doorAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": a prefeita salva, as moedas e a pista que libera a missão 4. */
export function towerRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(TOWER_ICON, "arcade-item-icon")}${text("campaign.towerSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-doorman" aria-hidden="true">${pixelSvg(DOORMAN_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.doorName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.doorRewardMessage" : "campaign.doorReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.doorRewardClue" : "campaign.doorReplayClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
