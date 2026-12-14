import test from "node:test";
import assert from "node:assert/strict";
import { getBiteDelay, advanceReelProgress, calculateCatch, dailyQuestProgress, canClaimDailyQuest, partitionFishForSale } from "../src/mechanics.js";

test("bait shortens the bite wait without making it instantaneous", () => {
  assert.equal(getBiteDelay(true, () => 0), 3000);
  assert.equal(getBiteDelay(true, () => 1), 5500);
  assert.equal(getBiteDelay(false, () => 0), 4500);
  assert.equal(getBiteDelay(false, () => 1), 9000);
});

test("reeling progresses only while the player holds the action", () => {
  assert.equal(advanceReelProgress(0.8, 1, 0.3, false), 0.8);
  assert.equal(advanceReelProgress(0.8, 1, 0.3, true), 0.5);
  assert.equal(advanceReelProgress(0.1, 1, 0.5, true), 0);
  assert.equal(advanceReelProgress(0.8, -1, 0.3, true), 0.8);
});

test("catch weight and reward stay within fish metadata", () => {
  const fish = { min: 1, max: 2, coins: 100 };
  assert.deepEqual(calculateCatch(fish, () => 0), { weight: 1, reward: 100 });
  assert.deepEqual(calculateCatch(fish, () => 1), { weight: 2, reward: 200 });
});

test("invalid fish metadata is rejected rather than producing a broken reward", () => {
  assert.throws(() => calculateCatch({ min: 2, max: 1, coins: 0 }), TypeError);
});

test("daily quest progress is clamped to the three-catch goal", () => {
  assert.equal(dailyQuestProgress(-2), 0);
  assert.equal(dailyQuestProgress(2.8), 2);
  assert.equal(dailyQuestProgress(9), 3);
});

test("daily reward can be claimed once after three catches", () => {
  assert.equal(canClaimDailyQuest({ caught: 2, claimed: false }), false);
  assert.equal(canClaimDailyQuest({ caught: 3, claimed: false }), true);
  assert.equal(canClaimDailyQuest({ caught: 3, claimed: true }), false);
});


test("fish for the daily market order are protected from bulk sale", () => {
  const inventory = [
    { name: "Щука", fishId: "pike", location: "lake", sold: false },
    { name: "Карась", fishId: "crucian", location: "lake", sold: false },
    { name: "Щука", fishId: "pike", location: "river", sold: false },
    { name: "Щука", fishId: "pike", location: "lake", sold: true }
  ];
  const result = partitionFishForSale(inventory, { fishId: "pike", location: "lake", claimed: false });
  assert.equal(result.reserved.length, 1);
  assert.equal(result.available.length, 2);
  assert.equal(result.reserved[0], inventory[0]);
});

test("legacy market fish records match by name and claimed orders reserve nothing", () => {
  const legacy = [{ name: "Щука", location: "lake", sold: false }];
  assert.equal(partitionFishForSale(legacy, { fishId: "pike", fishName: "Щука", location: "lake" }).reserved.length, 1);
  assert.equal(partitionFishForSale(legacy, { fishId: "pike", location: "lake", claimed: true }).reserved.length, 0);
});

test("inventory sorting keeps the source intact and orders trophy and value views", async () => {
  const { sortFishInventory } = await import("../src/mechanics.js");
  const inventory = [
    { name: "Карась", weight: 0.4, reward: 40, at: "2026-12-12T10:00:00Z" },
    { name: "Щука", weight: 4.2, reward: 260, at: "2026-12-11T10:00:00Z" },
    { name: "Лещ", weight: 1.2, reward: 110, at: "2026-12-13T10:00:00Z" }
  ];
  assert.deepEqual(sortFishInventory(inventory, "newest").map(fish => fish.name), ["Лещ", "Карась", "Щука"]);
  assert.deepEqual(sortFishInventory(inventory, "heaviest").map(fish => fish.name), ["Щука", "Лещ", "Карась"]);
  assert.deepEqual(sortFishInventory(inventory, "valuable").map(fish => fish.name), ["Щука", "Лещ", "Карась"]);
  assert.equal(inventory[0].name, "Карась");
});

test("inventory sorting handles saved millisecond timestamps", async () => {
  const { sortFishInventory } = await import("../src/mechanics.js");
  const inventory = [
    { name: "Старая рыба", weight: 1, reward: 100, at: 1765533600000 },
    { name: "Новая рыба", weight: 1, reward: 100, at: 1765620000000 },
    { name: "Без даты", weight: 1, reward: 100, at: 0 }
  ];
  assert.deepEqual(sortFishInventory(inventory, "newest").map(fish => fish.name), ["Новая рыба", "Старая рыба", "Без даты"]);
  assert.deepEqual(sortFishInventory(inventory, "heaviest").map(fish => fish.name), ["Новая рыба", "Старая рыба", "Без даты"]);
});
