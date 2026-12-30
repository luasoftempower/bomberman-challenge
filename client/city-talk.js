// Conversa com um morador de Ampéria que dá uma missão (Seu Tobias, Dona Celeste, o técnico da usina…):
// caixa de diálogo arcade com as falas letra por letra e, no fim, as opções.
import { attr, t, text } from "./i18n/index.js";
import { PIXEL_ICONS, pixelSvg } from "./components/pixel-icons.js";
import { questById } from "./city-guide-data.js";

function talkMarkup({ nameKey, choicesKey, face, icon, portraitClass }, quest) {
  return `<div id="npc-dialog" class="lab-dialog fisher-dialog" role="dialog" aria-modal="false" ${attr("aria-label", nameKey)}>
    <div class="arcade-dialog-portrait fisher-portrait ${portraitClass || ""}" aria-hidden="true">${pixelSvg(face)}</div>
    <div class="arcade-dialog-body">
      <span class="arcade-dialog-label">${text(nameKey)}</span>
      <p class="arcade-dialog-text" aria-live="polite"><span id="npc-dialog-text"></span><i class="arcade-caret" aria-hidden="true"></i></p>
      <small id="npc-dialog-page" class="lab-dialog-page"></small>
    </div>
    <button id="npc-dialog-next" class="arcade-continue" type="button"><b aria-hidden="true">▶</b> <span>${text("campaign.dialogNext")}</span></button>
    <div id="npc-choices" class="fisher-choices" role="group" ${attr("aria-label", choicesKey)} hidden>
      ${quest ? `<div class="fisher-quest-card${quest.type === "main" ? " is-main" : ""}"><i aria-hidden="true">${pixelSvg(icon)}</i><span><small>${text(quest.type === "main" ? "campaign.mainQuestLabel" : "campaign.sideQuestLabel", { n: quest.order })}</small><b>${text(`campaign.questName.${quest.id}`)}</b></span><em>${pixelSvg(PIXEL_ICONS.coin)}${quest.reward}</em></div>` : ""}
      <button id="npc-start" class="fisher-choice is-primary" type="button"><b aria-hidden="true">▶</b> <span></span></button>
      <button id="npc-decline" class="fisher-choice" type="button"><span></span></button>
    </div>
  </div>`;
}

/**
 * Abre a conversa por cima da cidade. `onStart()` é a opção principal, `onClose()` a recusa (ou ESC),
 * `onHeard()` avisa que o jogador chegou à última fala. Sem `startKey`, só aparece o botão de
 * despedida. Devolve uma função que fecha a conversa.
 */
export function openNpcTalk(root, { lines, startKey = null, declineKey, questId, onHeard = () => {}, onStart = () => {}, onClose = () => {}, ...look }) {
  // Sem `questId` é só uma conversa: nada de cartão de missão.
  const quest = questById(questId);
  const coins = quest?.reward ?? 0;
  const host = root.querySelector(".city-atlas") || root;
  host.querySelector("#npc-dialog")?.remove();
  host.insertAdjacentHTML("beforeend", talkMarkup(look, quest));
  const dialog = host.querySelector("#npc-dialog");
  const dialogText = dialog.querySelector("#npc-dialog-text");
  const page = dialog.querySelector("#npc-dialog-page");
  const next = dialog.querySelector("#npc-dialog-next");
  const choices = dialog.querySelector("#npc-choices");
  const startButton = dialog.querySelector("#npc-start");
  const declineButton = dialog.querySelector("#npc-decline");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const controller = new AbortController();
  if (startKey) startButton.querySelector("span").textContent = t(startKey);
  else startButton.remove();
  declineButton.querySelector("span").textContent = t(declineKey);
  let index = 0;
  let typing = 0;
  let typed = false;
  let closed = false;

  const finishLine = () => {
    clearInterval(typing);
    dialogText.textContent = t(lines[index], { coins });
    typed = true;
    dialog.classList.add("is-ready");
    // Última fala: aparecem as opções.
    if (index === lines.length - 1) {
      onHeard();
      next.hidden = true;
      choices.hidden = false;
      (startKey ? startButton : declineButton).focus();
    }
  };
  const showLine = () => {
    const message = t(lines[index], { coins });
    clearInterval(typing);
    typed = false;
    dialog.classList.remove("is-ready");
    page.textContent = `${index + 1}/${lines.length}`;
    next.querySelector("span").textContent = t("campaign.dialogNext");
    if (reducedMotion) { finishLine(); return; }
    let shown = 0;
    dialogText.textContent = "";
    typing = window.setInterval(() => {
      shown += 1;
      dialogText.textContent = message.slice(0, shown);
      if (shown >= message.length) finishLine();
    }, 22);
  };
  const advance = () => {
    if (!choices.hidden) return;
    if (!typed) { finishLine(); return; }
    index = Math.min(lines.length - 1, index + 1);
    showLine();
  };
  const close = () => {
    if (closed) return;
    closed = true;
    clearInterval(typing);
    controller.abort();
    dialog.remove();
  };

  next.addEventListener("click", (event) => { event.stopPropagation(); advance(); }, { signal: controller.signal });
  dialog.addEventListener("click", (event) => { if (!event.target.closest("button")) advance(); }, { signal: controller.signal });
  startButton.addEventListener("click", () => { close(); onStart(); }, { signal: controller.signal });
  declineButton.addEventListener("click", () => { close(); onClose(); }, { signal: controller.signal });
  window.addEventListener("keydown", (event) => {
    // A conversa "segura" o teclado: nada de andar nem abrir o mapa enquanto ela está aberta.
    if (event.code === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); close(); onClose(); return; }
    if (!choices.hidden) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS"].includes(event.code)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (startKey) (document.activeElement === startButton ? declineButton : startButton).focus();
      }
      return;
    }
    if (["Enter", "Space", "KeyE"].includes(event.code)) { event.preventDefault(); event.stopImmediatePropagation(); advance(); }
  }, { signal: controller.signal, capture: true });

  showLine();
  next.focus();
  return () => { close(); onClose(); };
}
