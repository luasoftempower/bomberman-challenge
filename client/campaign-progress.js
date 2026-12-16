const STORAGE_KEY = "raivolt-campaign-progress-v1";
const emptyProgress = () => ({ portCleared: false, inventory: [] });
let memoryProgress = emptyProgress();

export function getCampaignProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      return {
        portCleared: Boolean(saved.portCleared),
        inventory: Array.isArray(saved.inventory) ? saved.inventory.filter((item) => typeof item === "string") : [],
      };
    }
  } catch {
    // Keep local progress available for this session when browser storage is disabled.
  }
  return { ...memoryProgress, inventory: [...memoryProgress.inventory] };
}

function saveCampaignProgress(progress) {
  memoryProgress = { portCleared: Boolean(progress.portCleared), inventory: [...progress.inventory] };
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
