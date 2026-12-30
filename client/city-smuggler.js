// Armazém do Porto: o Corvo, um informante muito suspeito, mora numa caixa de papelão ao lado do
// portão. De dia ela é só uma caixa; à noite ele sai, chama o jogador e oferece a missão principal 2,
// "Carga Clandestina" (que só pode ser feita à noite). Terminada, ele entrega a pista da missão 3.
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { INFORMANT_FACE } from "./plaza-art.js";
import { CARGO_ICON } from "./cargo-art.js";
import { isQuestUnlocked } from "./city-guide-data.js";
import { currentSky } from "./day-clock.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { openNpcTalk } from "./city-talk.js";

export const CARGO_QUEST = "main-2";

/** Caixa de papelão com dois olhinhos na fresta, para o retrato de dia. */
export const BOX_FACE = Object.freeze({
  rows: [
    ".kkkkkkkkkkkkk.", "kllllllttlllllk", "kccccccttcccddk", "kccccccttcccddk", "kkkkkkkkkkkkkkk", "kkkwekkkkwekkkk", "kkkwwkkkkwwkkkk",
    "kkkkkkkkkkkkkkk", "kcccccccccccddk", "kcrcrcccccccddk", "krrrrrccccccddk", "kcrcrcccccccddk", ".kkkkkkkkkkkkk.",
  ],
  colors: { k: "#0d0b1e", l: "#f4d8a8", c: "#c4925a", d: "#9a6c40", t: "#e8d9b8", w: "#ffffff", e: "#3b3560", r: "#7e1c2e" },
});

const LINES = {
  locked: ["campaign.boxLocked1", "campaign.boxLocked2"],
  day: ["campaign.boxDay1", "campaign.boxDay2"],
  dayDone: ["campaign.boxDay1", "campaign.boxDayDone"],
  intro: ["campaign.crowLine1", "campaign.crowLine2", "campaign.crowLine3", "campaign.crowLine4", "campaign.crowLine5", "campaign.crowLine6"],
  again: ["campaign.crowAgain1", "campaign.crowAgain2"],
  done: ["campaign.crowDone1", "campaign.crowDone2"],
};

let heardIntro = false;

export const isCargoQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(CARGO_QUEST);

/** "locked" (falta a missão 1), "day" (só a caixa), "night" (missão aberta) ou "done" (noite, já feita). */
export function informantMode(progress = getCampaignProgress(), sky = currentSky()) {
  if (!isQuestUnlocked(CARGO_QUEST, progress)) return "locked";
  if (sky.phase !== "night") return "day";
  return isCargoQuestDone(progress) ? "done" : "night";
}

/**
 * Conversa com o Corvo (ou com a caixa, de dia). `onStart()` começa a missão; se o sol nascer no meio
 * da conversa, ela não começa e `onDawn()` é chamado.
 */
export function openInformantTalk(root, { onStart = () => {}, onDawn = () => {}, onClose = () => {} } = {}) {
  const mode = informantMode();
  if (mode === "locked" || mode === "day") {
    return openNpcTalk(root, {
      nameKey: "campaign.boxName", choicesKey: "campaign.boxChoices", face: BOX_FACE, portraitClass: "is-informant",
      lines: mode === "day" && isCargoQuestDone() ? LINES.dayDone : LINES[mode],
      declineKey: "campaign.boxBye",
      onClose,
    });
  }
  const done = mode === "done";
  return openNpcTalk(root, {
    nameKey: "campaign.crowName",
    choicesKey: "campaign.crowChoices",
    face: INFORMANT_FACE,
    portraitClass: "is-informant",
    icon: CARGO_ICON,
    questId: CARGO_QUEST,
    lines: done ? LINES.done : heardIntro ? LINES.again : LINES.intro,
    startKey: done ? "campaign.fisherReplay" : "campaign.crowAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart: () => (currentSky().phase === "night" ? onStart() : onDawn()),
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": a carga apreendida, as moedas e a pista que libera a missão 3. */
export function cargoRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(CARGO_ICON, "arcade-item-icon")}${text("campaign.cargoSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-informant" aria-hidden="true">${pixelSvg(INFORMANT_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.crowName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.crowRewardMessage" : "campaign.crowReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.crowRewardClue" : "campaign.crowReplayClue")}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
