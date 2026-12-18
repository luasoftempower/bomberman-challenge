const STORAGE_KEY = "raivolt-campaign-progress-v1";
export const SHIP_PARTS_TOTAL = 4;
export const SHIP_PART_ITEMS = Object.freeze(["ignition-coil"]);
const emptyProgress = () => ({ portCleared: false, forestCleared: false, inventory: [] });
let memoryProgress = emptyProgress();

function normalize(saved) {
  return {
    portCleared: Boolean(saved.portCleared),
    forestCleared: Boolean(saved.forestCleared),
    inventory: Array.isArray(saved.inventory) ? saved.inventory.filter((item) => typeof item === "string") : [],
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

function saveCampaignProgress(progress) {
  memoryProgress = normalize(progress);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryProgress));
  } catch {
    // In-memory state remains usable for the current session.
  }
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
  if (!progress.inventory.includes("ignition-coil")) progress.inventory.push("ignition-coil");
  saveCampaignProgress(progress);
  return firstClear;
}

/** Apaga todo o progresso da campanha, como se o jogador entrasse pela primeira vez. */
export function resetCampaignProgress() {
  memoryProgress = emptyProgress();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sem acesso ao armazenamento: o progresso em memória já foi zerado.
  }
}
