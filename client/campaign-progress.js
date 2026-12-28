import { ABILITY_SLOTS, ARCADE_DEFAULT_SCORES, ARCADE_TOKEN_PRICE, CITY_ABILITIES, LIFE_PRICES, MAX_ARCADE_TOKENS, MAX_EXTRA_LIVES, SCIENTIST_STIPEND, abilityById, isQuestUnlocked, questById } from "./city-guide-data.js";
import { CITY_CAT_POLES } from "./city-map.js";
import { resetDayClock } from "./day-clock.js";

const STORAGE_KEY = "raivolt-campaign-progress-v1";
export const SHIP_PARTS_TOTAL = 4;
export const SHIP_PART_ITEMS = Object.freeze(["ignition-coil", "quartz-capacitor", "brass-propeller", "storm-helm"]);
export const INVENTORY_SLOTS = 36;
export const HOTBAR_START = 27;
export const HOTBAR_SIZE = 9;
// Depois das 36 casas comuns vêm as casas de habilidade equipada (só aceitam habilidades).
export const ABILITY_SLOT_START = INVENTORY_SLOTS;
export const LAYOUT_SIZE = INVENTORY_SLOTS + ABILITY_SLOTS;
/** Tipo de item (no inventário) de cada habilidade comprada. */
export const abilityKind = (id) => `power-${id}`;
export const isAbilityKind = (kind) => typeof kind === "string" && kind.startsWith("power-") && Boolean(abilityById(kind.slice(6)));

// Itens guardados no progresso e o "tipo" usado no inventário (ícone e descrição).
const ITEM_KINDS = Object.freeze({
  "ignition-coil": "coil",
  "quartz-capacitor": "capacitor",
  "fishing-rod": "rod",
  "brass-propeller": "propeller",
  "storm-helm": "helm",
  "city-map": "citymap",
});
// Onde cada item aparece da primeira vez que entra na mochila.
const DEFAULT_SLOTS = Object.freeze({ diary: 0, hologram: 1, coil: 2, capacitor: 3, rod: 4, propeller: 5, helm: 6, citymap: 7 });

const emptyProgress = () => ({
  portCleared: false, forestCleared: false, quarryCleared: false, krakenCleared: false, shipRepaired: false,
  location: "island", inventory: [], layout: [], selectedHotbar: 0,
  // Ampéria: conversa com a cientista, moedas, vidas compradas, habilidades e missões concluídas.
  metScientist: false, coins: 0, extraLives: 0, abilities: [], questsDone: [],
  // Fliperama Volt: desafio do Pipo aceito, fichas guardadas e a melhor pontuação no VOLT BLASTER.
  arcadeChallenged: false, arcadeTokens: 0, arcadeBest: 0, arcadeInitials: "",
  // Poste (posição em CITY_CAT_POLES) onde o gato da Dona Celeste está preso; -1 = não está perdido.
  catPole: -1,
  // Tipos de item que o jogador já viu ao abrir a mochila (o resto acende o aviso de item novo).
  seenItems: [],
});
const wholeNumber = (value, max = Number.MAX_SAFE_INTEGER) => (Number.isInteger(value) && value > 0 ? Math.min(value, max) : 0);
let memoryProgress = emptyProgress();

function normalize(saved) {
  const hotbar = Number(saved.selectedHotbar);
  return {
    portCleared: Boolean(saved.portCleared),
    forestCleared: Boolean(saved.forestCleared),
    quarryCleared: Boolean(saved.quarryCleared),
    krakenCleared: Boolean(saved.krakenCleared),
    shipRepaired: Boolean(saved.shipRepaired),
    // Só dá para estar no continente com o navio consertado.
    location: saved.location === "city" && saved.shipRepaired ? "city" : "island",
    inventory: Array.isArray(saved.inventory) ? saved.inventory.filter((item) => typeof item === "string") : [],
    layout: Array.isArray(saved.layout) ? saved.layout.slice(0, LAYOUT_SIZE).map((kind) => (typeof kind === "string" ? kind : "")) : [],
    selectedHotbar: Number.isInteger(hotbar) && hotbar >= 0 && hotbar < HOTBAR_SIZE ? hotbar : 0,
    metScientist: Boolean(saved.metScientist),
    coins: wholeNumber(saved.coins),
    extraLives: wholeNumber(saved.extraLives, MAX_EXTRA_LIVES),
    abilities: Array.isArray(saved.abilities) ? [...new Set(saved.abilities.filter((id) => abilityById(id)))] : [],
    questsDone: Array.isArray(saved.questsDone) ? [...new Set(saved.questsDone.filter((id) => questById(id)))] : [],
    arcadeChallenged: Boolean(saved.arcadeChallenged),
    arcadeTokens: wholeNumber(saved.arcadeTokens, MAX_ARCADE_TOKENS),
    arcadeBest: wholeNumber(saved.arcadeBest),
    arcadeInitials: typeof saved.arcadeInitials === "string" ? saved.arcadeInitials.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) : "",
    catPole: Number.isInteger(saved.catPole) && saved.catPole >= 0 && saved.catPole < CITY_CAT_POLES.length ? saved.catPole : -1,
    seenItems: Array.isArray(saved.seenItems) ? [...new Set(saved.seenItems.filter((kind) => typeof kind === "string"))] : [],
  };
}

export function getCampaignProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") return normalize(saved);
  } catch {
    // Keep local progress available for this session when browser storage is disabled.
  }
  return normalize(memoryProgress);
}

export function shipPartsFound(progress = getCampaignProgress()) {
  return progress.inventory.filter((item) => SHIP_PART_ITEMS.includes(item)).length;
}

/** Com as quatro peças na mochila e o navio ainda quebrado, dá para consertá-lo. */
export function canRepairShip(progress = getCampaignProgress()) {
  return !progress.shipRepaired && SHIP_PART_ITEMS.every((item) => progress.inventory.includes(item));
}

/** Tipos de item que o jogador tem na mochila (diário e holograma vêm com ela). */
export function ownedItemKinds(progress = getCampaignProgress()) {
  if (!progress.inventory.includes("captains-backpack")) return [];
  return [
    "diary", "hologram",
    ...progress.inventory.map((item) => ITEM_KINDS[item]).filter(Boolean),
    ...CITY_ABILITIES.filter(({ id }) => progress.abilities.includes(id)).map(({ id }) => abilityKind(id)),
  ];
}

/** Há na mochila algum item que o jogador ainda não viu? */
export function hasNewItems(progress = getCampaignProgress()) {
  return ownedItemKinds(progress).some((kind) => !progress.seenItems.includes(kind));
}

/** O jogador abriu a mochila: tudo o que está nela deixa de ser novidade. */
export function markItemsSeen() {
  const progress = getCampaignProgress();
  if (!hasNewItems(progress)) return;
  progress.seenItems = [...progress.seenItems, ...ownedItemKinds(progress)];
  saveCampaignProgress(progress);
}

/**
 * Posição de cada item nas 36 casas (27 do depósito + 9 da barra rápida) e nas
 * 3 casas de habilidade equipada. Mantém onde o jogador deixou cada item; itens
 * novos vão para a casa padrão ou, se ela estiver ocupada, para a primeira livre.
 */
export function inventoryLayout(progress = getCampaignProgress()) {
  const owned = ownedItemKinds(progress);
  const layout = Array.from({ length: LAYOUT_SIZE }, (_, index) => {
    const kind = progress.layout[index] || "";
    if (!owned.includes(kind)) return "";
    // As casas de habilidade só guardam habilidades.
    return index >= ABILITY_SLOT_START && !isAbilityKind(kind) ? "" : kind;
  });
  // Remove duplicados que um salvamento antigo possa ter deixado.
  const seen = new Set();
  layout.forEach((kind, index) => {
    if (!kind) return;
    if (seen.has(kind)) layout[index] = "";
    seen.add(kind);
  });
  for (const kind of owned) {
    if (layout.includes(kind)) continue;
    const preferred = DEFAULT_SLOTS[kind];
    const free = layout.findIndex((entry, index) => !entry && index < ABILITY_SLOT_START);
    const slot = preferred !== undefined && !layout[preferred] ? preferred : free;
    if (slot >= 0) layout[slot] = kind;
  }
  return layout;
}

/** Itens da barra rápida, na ordem das teclas 1–9. */
export function hotbarItems(progress = getCampaignProgress()) {
  return inventoryLayout(progress).slice(HOTBAR_START, HOTBAR_START + HOTBAR_SIZE);
}

/** Item que o personagem está segurando (a casa selecionada da barra rápida). */
export function heldItem(progress = getCampaignProgress()) {
  return hotbarItems(progress)[progress.selectedHotbar] || "";
}

function saveCampaignProgress(progress) {
  memoryProgress = normalize(progress);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryProgress));
  } catch {
    // In-memory state remains usable for the current session.
  }
}

export function saveInventoryLayout(layout) {
  const progress = getCampaignProgress();
  progress.layout = layout.slice(0, LAYOUT_SIZE);
  saveCampaignProgress(progress);
}

export function selectHotbarSlot(index) {
  const progress = getCampaignProgress();
  progress.selectedHotbar = index;
  saveCampaignProgress(progress);
}

export function completeFirstPortChallenge() {
  const progress = getCampaignProgress();
  const firstClear = !progress.portCleared;
  progress.portCleared = true;
  if (!progress.inventory.includes("captains-backpack")) progress.inventory.push("captains-backpack");
  saveCampaignProgress(progress);
  return firstClear;
}

/** Marca o Bosque dos Sussurros como concluído e entrega a primeira peça do navio. */
export function completeForestChallenge() {
  const progress = getCampaignProgress();
  const firstClear = !progress.forestCleared;
  progress.forestCleared = true;
  if (!progress.shipRepaired && !progress.inventory.includes("ignition-coil")) progress.inventory.push("ignition-coil");
  saveCampaignProgress(progress);
  return firstClear;
}

/** Marca a Pedreira Elétrica como concluída e entrega a segunda peça e a vara de pescar. */
export function completeQuarryChallenge() {
  const progress = getCampaignProgress();
  const firstClear = !progress.quarryCleared;
  progress.quarryCleared = true;
  for (const item of ["quartz-capacitor", "fishing-rod"]) if (!progress.inventory.includes(item) && !(progress.shipRepaired && SHIP_PART_ITEMS.includes(item))) progress.inventory.push(item);
  saveCampaignProgress(progress);
  return firstClear;
}

/** Derrota do Kraken Voltaico: entrega as duas últimas peças do navio. */
export function completeKrakenChallenge() {
  const progress = getCampaignProgress();
  const firstClear = !progress.krakenCleared;
  progress.krakenCleared = true;
  if (!progress.shipRepaired) for (const item of ["brass-propeller", "storm-helm"]) if (!progress.inventory.includes(item)) progress.inventory.push(item);
  saveCampaignProgress(progress);
  return firstClear;
}

/**
 * Conserta o navio: as quatro peças saem da mochila (e das casas do inventário)
 * e o navio fica inteiro. Devolve false se ainda faltar alguma peça.
 */
export function repairShip() {
  const progress = getCampaignProgress();
  if (!canRepairShip(progress)) return false;
  const usedKinds = SHIP_PART_ITEMS.map((item) => ITEM_KINDS[item]);
  progress.inventory = progress.inventory.filter((item) => !SHIP_PART_ITEMS.includes(item));
  progress.layout = progress.layout.map((kind) => (usedKinds.includes(kind) ? "" : kind));
  progress.shipRepaired = true;
  saveCampaignProgress(progress);
  return true;
}

/** Lugares para onde o navio consertado navega. */
export const CAMPAIGN_LOCATIONS = Object.freeze(["island", "city"]);

/**
 * Viaja de navio entre a ilha e o continente (Ampéria).
 * Só funciona com o navio consertado. Devolve false se não puder viajar.
 */
export function travelTo(location) {
  const progress = getCampaignProgress();
  if (!CAMPAIGN_LOCATIONS.includes(location) || !progress.shipRepaired) return false;
  progress.location = location;
  saveCampaignProgress(progress);
  return true;
}

/** Habilidades nas casas de equipar (ids de poder, ex.: "fire"), na ordem das casas. */
export function equippedAbilities(progress = getCampaignProgress()) {
  return inventoryLayout(progress).slice(ABILITY_SLOT_START).filter(isAbilityKind).map((kind) => kind.slice(6));
}

/**
 * Liga as habilidades equipadas num jogador da simulação, no começo da partida.
 * Elas continuam equipadas mesmo se o jogador perder a partida.
 */
export function applyEquippedAbilities(player, { applyPower, progress = getCampaignProgress() } = {}) {
  const powers = equippedAbilities(progress);
  for (const power of powers) applyPower(player, power);
  return powers;
}

/** Conversa com a Dra. Íris: entrega o mapa de Ampéria e a verba inicial (só na primeira vez). */
export function meetScientist() {
  const progress = getCampaignProgress();
  if (progress.metScientist) return false;
  progress.metScientist = true;
  progress.coins += SCIENTIST_STIPEND;
  if (!progress.inventory.includes("city-map")) progress.inventory.push("city-map");
  saveCampaignProgress(progress);
  return true;
}

export const hasCityMap = (progress = getCampaignProgress()) => progress.inventory.includes("city-map");

/** Compra uma habilidade com moedas. Devolve o motivo quando não dá. */
export function buyAbility(id) {
  const ability = abilityById(id);
  const progress = getCampaignProgress();
  if (!ability) return { ok: false, reason: "unknown" };
  if (progress.abilities.includes(id)) return { ok: false, reason: "owned" };
  if (progress.coins < ability.price) return { ok: false, reason: "coins" };
  progress.coins -= ability.price;
  progress.abilities.push(id);
  saveCampaignProgress(progress);
  return { ok: true, coins: progress.coins };
}

/** Preço da próxima vida (a última é a mais cara); null com as vidas no máximo. */
export function nextLifePrice(progress = getCampaignProgress()) {
  return LIFE_PRICES[progress.extraLives] ?? null;
}

/** Compra uma vida no Centro de Recarga. Ela é permanente: perder uma missão não a gasta. */
export function buyLife() {
  const progress = getCampaignProgress();
  const price = nextLifePrice(progress);
  if (price === null) return { ok: false, reason: "full" };
  if (progress.coins < price) return { ok: false, reason: "coins" };
  progress.coins -= price;
  progress.extraLives += 1;
  saveCampaignProgress(progress);
  return { ok: true, coins: progress.coins, lives: missionLives(progress) };
}

/** Vidas com que o jogador começa uma missão: uma sempre, mais as compradas. */
export function missionLives(progress = getCampaignProgress()) {
  return 1 + progress.extraLives;
}

/** Conclui uma missão da cidade e paga a recompensa (só na primeira vez, e as principais só em ordem). */
export function completeCityQuest(id) {
  const quest = questById(id);
  const progress = getCampaignProgress();
  if (!quest || progress.questsDone.includes(id) || !isQuestUnlocked(id, progress)) return 0;
  progress.questsDone.push(id);
  progress.coins += quest.reward;
  saveCampaignProgress(progress);
  return quest.reward;
}

/** Aceita procurar o gato da Dona Celeste: ele aparece num poste sorteado. Devolve o poste. */
export function acceptCatQuest(random = Math.random) {
  const progress = getCampaignProgress();
  if (progress.catPole < 0) {
    progress.catPole = Math.floor(random() * CITY_CAT_POLES.length);
    saveCampaignProgress(progress);
  }
  return progress.catPole;
}

/** O gato foi salvo: sai do poste e a missão paga a recompensa (só na primeira vez). */
export function completeCatQuest() {
  const coins = completeCityQuest("side-4");
  const progress = getCampaignProgress();
  progress.catPole = -1;
  saveCampaignProgress(progress);
  return coins;
}

/** O jogador aceitou o desafio do Pipo no fliperama. */
export function acceptArcadeChallenge() {
  const progress = getCampaignProgress();
  if (progress.arcadeChallenged) return false;
  progress.arcadeChallenged = true;
  saveCampaignProgress(progress);
  return true;
}

/** Compra uma ficha do fliperama (10 moedas). */
export function buyArcadeToken() {
  const progress = getCampaignProgress();
  if (progress.arcadeTokens >= MAX_ARCADE_TOKENS) return { ok: false, reason: "full" };
  if (progress.coins < ARCADE_TOKEN_PRICE) return { ok: false, reason: "coins" };
  progress.coins -= ARCADE_TOKEN_PRICE;
  progress.arcadeTokens += 1;
  saveCampaignProgress(progress);
  return { ok: true, coins: progress.coins, tokens: progress.arcadeTokens };
}

/** Põe uma ficha na máquina. Devolve false se o jogador não tem ficha. */
export function useArcadeToken() {
  const progress = getCampaignProgress();
  if (!progress.arcadeTokens) return false;
  progress.arcadeTokens -= 1;
  saveCampaignProgress(progress);
  return true;
}

/** Guarda a pontuação de uma partida no VOLT BLASTER (só a melhor fica na tabela). */
export function saveArcadeScore(score, initials = "") {
  const progress = getCampaignProgress();
  const clean = String(initials).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
  if (!Number.isInteger(score) || score <= progress.arcadeBest) return false;
  progress.arcadeBest = score;
  if (clean) progress.arcadeInitials = clean;
  saveCampaignProgress(progress);
  return true;
}

/** Tabela de recordes da máquina: os nomes de fábrica mais a melhor partida do jogador. */
export function arcadeHighScores(progress = getCampaignProgress()) {
  const entries = ARCADE_DEFAULT_SCORES.map((entry) => ({ ...entry, mine: false }));
  if (progress.arcadeBest) entries.push({ name: progress.arcadeInitials || "YOU", score: progress.arcadeBest, mine: true });
  return entries.sort((a, b) => b.score - a.score || Number(a.mine) - Number(b.mine)).slice(0, 5);
}

/** Apaga todo o progresso da campanha, como se o jogador entrasse pela primeira vez. */
/**
 * Volta para o momento em que o jogador acabou de desembarcar em Ampéria: ilha concluída e
 * navio consertado, mas sem moedas, vidas, habilidades nem missões da cidade.
 */
export function restartFromCityArrival() {
  resetCampaignProgress();
  saveCampaignProgress({
    ...emptyProgress(),
    portCleared: true, forestCleared: true, quarryCleared: true, krakenCleared: true, shipRepaired: true,
    location: "city", inventory: ["captains-backpack", "fishing-rod"],
  });
}

export function resetCampaignProgress() {
  memoryProgress = emptyProgress();
  resetDayClock();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sem acesso ao armazenamento: o progresso em memória já foi zerado.
  }
}
