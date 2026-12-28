import test from "node:test";
import assert from "node:assert/strict";
import { CYCLE_MS, DAY_MS, NIGHT_MS, TWILIGHT_MS, formatRemaining, skyAt } from "../client/day-clock.js";

const MINUTE = 60 * 1000;

test("day and night last ten minutes each", () => {
  assert.equal(DAY_MS, 10 * MINUTE);
  assert.equal(NIGHT_MS, 10 * MINUTE);
  assert.equal(skyAt(0).phase, "day");
  assert.equal(skyAt(10 * MINUTE - 1).phase, "day");
  assert.equal(skyAt(10 * MINUTE).phase, "night");
  assert.equal(skyAt(20 * MINUTE - 1).phase, "night");
  assert.equal(skyAt(20 * MINUTE).phase, "day");
});

test("light is full outside twilight and changes without jumps", () => {
  assert.equal(skyAt(0).night, 0);
  assert.equal(skyAt(DAY_MS - TWILIGHT_MS).night, 0);
  assert.equal(skyAt(DAY_MS).night, 1);
  assert.equal(skyAt(CYCLE_MS - TWILIGHT_MS).night, 1);
  let previous = skyAt(0).night;
  for (let ms = 0; ms <= CYCLE_MS; ms += 250) {
    const { night, dusk } = skyAt(ms);
    assert.ok(night >= 0 && night <= 1 && dusk >= 0 && dusk <= 1);
    assert.ok(Math.abs(night - previous) < 0.02, `jump at ${ms}`);
    previous = night;
  }
});

test("remaining time counts down and bad values fall back to dawn", () => {
  assert.equal(formatRemaining(skyAt(0).remaining), "10:00");
  assert.equal(formatRemaining(skyAt(DAY_MS + 9 * MINUTE + 55 * 1000).remaining), "0:05");
  assert.deepEqual(skyAt(NaN), skyAt(0));
  assert.deepEqual(skyAt(-1), skyAt(CYCLE_MS - 1));
});
