// Parque de Ampéria: o Guarda Bento (missão secundária "Peixes Faiscantes") e os moradores em
// volta do lago e na praça. O guarda pede ajuda e, ao aceitar, começa a fase no lago; os outros
// só conversam (e dão dicas de como lidar com os peixes e com o Bagrão).
import { text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { FISH_ICON, GUARD_FACE, personFace } from "./plaza-art.js";
import { getCampaignProgress } from "./campaign-progress.js";
import { cityVillagers } from "./city-map.js";
import { openNpcTalk } from "./city-talk.js";

export const POND_QUEST = "side-1";
const INTRO_LINES = ["campaign.guardLine1", "campaign.guardLine2", "campaign.guardLine3", "campaign.guardLine4", "campaign.guardLine5"];
const AGAIN_LINES = ["campaign.guardAgain1", "campaign.guardAgain2"];
const DONE_LINES = ["campaign.guardDone1", "campaign.guardDone2"];

let heardIntro = false;

export const isPondQuestDone = (progress = getCampaignProgress()) => progress.questsDone.includes(POND_QUEST);

/** Conversa com o Guarda Bento. `onStart()` começa a missão no lago. */
export function openGuardTalk(root, { onStart = () => {}, onClose = () => {} } = {}) {
  const done = isPondQuestDone();
  return openNpcTalk(root, {
    nameKey: "campaign.guardName",
    choicesKey: "campaign.guardChoices",
    face: GUARD_FACE,
    portraitClass: "is-guard",
    icon: FISH_ICON,
    questId: POND_QUEST,
    lines: done ? DONE_LINES : heardIntro ? AGAIN_LINES : INTRO_LINES,
    startKey: done ? "campaign.fisherReplay" : "campaign.guardAccept",
    declineKey: done ? "campaign.fisherBye" : "campaign.fisherDecline",
    onHeard: () => { heardIntro = true; },
    onStart,
    onClose,
  });
}

/** Conversa com um morador: duas falas, que mudam depois que o lago é salvo. */
export function openVillagerTalk(root, id, { onClose = () => {} } = {}) {
  // Com a praça da bobina interditada, quem foi tirado de lá só fala disso.
  const away = cityVillagers().some((villager) => villager.id === id && villager.evacuated);
  const when = away ? "Away" : isPondQuestDone() ? "Done" : "Line";
  return openNpcTalk(root, {
    nameKey: `campaign.villager.${id}.Name`,
    choicesKey: `campaign.villager.${id}.Name`,
    face: personFace(id),
    portraitClass: "is-villager",
    lines: [1, 2].map((n) => `campaign.villager.${id}.${when}${n}`),
    declineKey: "campaign.fisherBye",
    onClose,
  });
}

/** "MISSÃO CONCLUÍDA": o lago salvo, as moedas e a fala do guarda. */
export function pondRewardMarkup({ coins = 0, reward = 0 } = {}) {
  return `<section id="arcade-item-get" class="arcade-item-get arcade-item-get-quarry arcade-item-get-pier" role="dialog" aria-modal="true" aria-labelledby="arcade-item-title">
    <div class="arcade-item-banner">
      <span class="arcade-item-flash">${text("campaign.questComplete")}</span>
      <h2 id="arcade-item-title">${pixelSvg(FISH_ICON, "arcade-item-icon")}${text("campaign.pondSaved")}</h2>
      ${coins ? `<h2>${pixelSvg(PIXEL_ICONS.coin, "arcade-item-icon")}${text("campaign.coinsGained", { coins })}</h2>` : `<small>${text("campaign.fisherAlreadyPaid", { coins: reward })}</small>`}
    </div>
    <article class="arcade-dialog">
      <div class="arcade-dialog-portrait fisher-portrait is-guard" aria-hidden="true">${pixelSvg(GUARD_FACE)}</div>
      <div class="arcade-dialog-body">
        <span class="arcade-dialog-label">${text("campaign.guardName")}</span>
        <p class="visually-hidden">${text(coins ? "campaign.guardRewardMessage" : "campaign.guardReplayMessage", { coins: coins || reward })}</p>
        <p class="arcade-dialog-text" aria-hidden="true"><span id="arcade-dialog-typed"></span><i class="arcade-caret"></i></p>
        <b class="arcade-dialog-clue">${text(coins ? "campaign.fisherRewardClue" : "campaign.guardReplayClue", { coins })}</b>
      </div>
      <button id="campaign-discovery-continue" class="arcade-continue" type="button" disabled>${text("campaign.pierBackToCity")} <b>▶</b></button>
    </article>
  </section>`;
}
