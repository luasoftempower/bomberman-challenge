import test from "node:test";
import assert from "node:assert/strict";

// O progresso usa localStorage; nos testes basta um armazenamento em memória.
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};

const progress = await import("../client/campaign-progress.js");

function collectAllParts() {
  progress.resetCampaignProgress();
  progress.completeFirstPortChallenge();
  progress.completeForestChallenge();
  progress.completeQuarryChallenge();
  progress.completeKrakenChallenge();
}

test("o navio só pode ser consertado com as quatro peças", () => {
  progress.resetCampaignProgress();
  progress.completeFirstPortChallenge();
  progress.completeForestChallenge();
  progress.completeQuarryChallenge();
  assert.equal(progress.canRepairShip(), false);
  assert.equal(progress.repairShip(), false);
  assert.equal(progress.getCampaignProgress().shipRepaired, false);
  progress.completeKrakenChallenge();
  assert.equal(progress.canRepairShip(), true);
});

test("consertar remove as peças do inventário e marca o navio como inteiro", () => {
  collectAllParts();
  const before = progress.inventoryLayout();
  for (const kind of ["coil", "capacitor", "propeller", "helm"]) assert.ok(before.includes(kind));
  progress.saveInventoryLayout(before);

  assert.equal(progress.repairShip(), true);
  const after = progress.getCampaignProgress();
  assert.equal(after.shipRepaired, true);
  assert.equal(progress.shipPartsFound(after), 0);
  for (const item of progress.SHIP_PART_ITEMS) assert.ok(!after.inventory.includes(item));
  const layout = progress.inventoryLayout(after);
  for (const kind of ["coil", "capacitor", "propeller", "helm"]) assert.ok(!layout.includes(kind));
  // A vara de pescar e a mochila continuam.
  assert.ok(layout.includes("rod"));
  assert.ok(after.inventory.includes("captains-backpack"));
  // Não dá para consertar de novo.
  assert.equal(progress.canRepairShip(), false);
  assert.equal(progress.repairShip(), false);
});

test("concluir fases de novo não devolve peças depois do conserto", () => {
  collectAllParts();
  progress.repairShip();
  progress.completeForestChallenge();
  progress.completeQuarryChallenge();
  progress.completeKrakenChallenge();
  assert.equal(progress.shipPartsFound(), 0);
});
