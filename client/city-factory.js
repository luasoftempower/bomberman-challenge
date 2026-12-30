// Armazém do sul: Nina Rebite, a engenheira que desenhou os drones de entrega que Krant transformou em soldados
// (missão principal 5, "Fábrica de Drones"). Antes de a missão 4 ser feita, ela só observa o prédio, desconfiada;
// terminada a fase, os drones voltam a entregar encomendas e ela dá a pista da missão 6.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { NINA_FACE } from "./plaza-art.js";
import { FACTORY_ICON } from "./factory-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { isQuestUnlocked } from "./city-guide-data.js";
import { openNpcTalk } from "./city-talk.js";

export const FACTORY_QUEST = "main-5";
const INTRO_LINES = ["campaign.ninaLine1", "campaign.ninaLine2", "campaign.ninaLine3", "campaign.ninaLine4", "campaign.ninaLine5", "campaign.ninaLine6"];
const AGAIN_LINES = ["campaign.ninaAgain1", "campaign.ninaAgain2"];
const DONE_LINES = ["campaign.ninaDone1", "campaign.ninaDone2"];
const LOCKED_LINES = ["campaign.ninaLocked1", "campaign.ninaLocked2"];

let heardIntro = false;

/** "locked" (missão ainda fechada), "running" (a fábrica a todo vapor) ou "calm" (os drones libertados). */
export function factoryMode(progress = getCampaignProgress()) {
  if (progress.questsDone.includes(FACTORY_QUEST)) return "calm";
  return isQuestUnlocked(FACTORY_QUEST, progress) ? "running" : "locked";
}

/** Conversa com a Nina. `onStart()` começa a missão. */
export function openNinaTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const mode = factoryMode();
  const look = { nameKey: "campaign.ninaName", choicesKey: "campaign.ninaChoices", face: NINA_FACE, portraitClass: "is-nina", icon: FACTORY_ICON };
  if (mode === "locked") return openNpcTalk(root, { ...look, lines: LOCKED_LINES, declineKey: "campaign.fisherBye", onClose });
  const done = mode === "calm";
  return openNpcTalk(root, {
    ...look,
    questId: FACTORY_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.ninaAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": o exército libertado, as moedas e a pista que libera a missão 6. */
export function factoryRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(FACTORY_ICON, "arcade-item-icon")}${text("campaign.factorySaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-nina" aria-hidden="true">${pixelSvg(NINA_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.ninaName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.ninaRewardMessage" : "campaign.ninaReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.ninaRewardClue" : "campaign.ninaReplayClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
