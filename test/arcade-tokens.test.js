import test from "node:test";
import assert from "node:assert/strict";
import { ARCADE_RECORD, ARCADE_TOKEN_PRICE, MAX_ARCADE_TOKENS, PLAYABLE_QUESTS } from "../client/city-guide-data.js";

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
const progress = await import("../client/campaign-progress.js");

function withCoins(coins) {
  progress.resetCampaignProgress();
  progress.completeFirstPortChallenge();
  const saved = JSON.parse(localStorage.getItem([...store.keys()][0]));
  saved.coins = coins;
  localStorage.setItem([...store.keys()][0], JSON.stringify(saved));
}

test("the arcade quest is playable and a token costs 10 coins", () => {
  assert.ok(PLAYABLE_QUESTS.includes("side-3"));
  assert.equal(ARCADE_TOKEN_PRICE, 10);
  withCoins(25);
  assert.equal(progress.acceptArcadeChallenge(), true);
  assert.equal(progress.acceptArcadeChallenge(), false);
  assert.deepEqual(progress.buyArcadeToken(), { ok: true, coins: 15, tokens: 1 });
  assert.deepEqual(progress.buyArcadeToken(), { ok: true, coins: 5, tokens: 2 });
  assert.deepEqual(progress.buyArcadeToken(), { ok: false, reason: "coins" });
  assert.equal(progress.useArcadeToken(), true);
  assert.equal(progress.useArcadeToken(), true);
  assert.equal(progress.useArcadeToken(), false);
});

test("tokens are capped and the best score joins the high-score table", () => {
  withCoins(1000);
  for (let i = 0; i < MAX_ARCADE_TOKENS; i += 1) progress.buyArcadeToken();
  assert.deepEqual(progress.buyArcadeToken(), { ok: false, reason: "full" });
  assert.equal(progress.arcadeHighScores()[0].name, "PIP");
  assert.equal(progress.saveArcadeScore(ARCADE_RECORD + 50, "ana"), true);
  assert.equal(progress.saveArcadeScore(100, "ZZZ"), false);
  const table = progress.arcadeHighScores();
  assert.equal(table[0].name, "ANA");
  assert.ok(table[0].mine);
  assert.equal(table.length, 5);
});
