import test from "node:test";
import assert from "node:assert/strict";
import { getBiteDelay, advanceReelProgress, calculateCatch, dailyQuestProgress, canClaimDailyQuest, partitionFishForSale, ReelingMechanic, ROD_FIGHT_CONFIG, REEL_FIGHT_CONFIG, REELING_INPUT_CONFIG } from "../src/mechanics.js";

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


test("light fish can be reeled in by holding without entering the red tension zone", () => {
  const previousRandom = Math.random;
  Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic(
      { id: "karas", name: "Карась", weightKg: 0.5, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod01, reel: REEL_FIGHT_CONFIG.default }
    );
    reel.start();
    reel.setPulling(true);
    let result;
    for (let i = 0; i < 100 && reel.state === "reeling"; i++) result = reel.update(0.05);
    assert.equal(result.state, "caught");
    assert.ok(result.lineTension <= REELING_INPUT_CONFIG.lightHoldTensionCap);
  } finally {
    Math.random = previousRandom;
  }
});

test("medium fish responds better to repeated taps than continuous holding", () => {
  const previousRandom = Math.random;
  Math.random = () => 0.999999;
  try {
    const makeReel = () => new ReelingMechanic(
      { id: "leshch", name: "Лещ", weightKg: 3, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod05, reel: REEL_FIGHT_CONFIG.default }
    );
    const held = makeReel();
    held.start();
    held.setPulling(true);
    for (let i = 0; i < 30; i++) held.update(0.05);

    const tapped = makeReel();
    tapped.start();
    for (let i = 0; i < 30; i++) {
      if (i % 6 === 0) tapped.press();
      tapped.update(0.05);
    }
    assert.ok(tapped.catchProgress > held.catchProgress);
  } finally {
    Math.random = previousRandom;
  }
});

test("an overpowering fish can still escape through the red zone", () => {
  const previousRandom = Math.random;
  Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic(
      { id: "marlin", name: "Синий марлин", weightKg: 160, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod01, reel: REEL_FIGHT_CONFIG.default }
    );
    reel.start();
    reel.setPulling(true);
    let result;
    for (let i = 0; i < 40 && reel.state === "reeling"; i++) result = reel.update(0.05);
    assert.equal(result.state, "escaped");
    assert.ok(result.overTension || result.lineTension >= 85);
  } finally {
    Math.random = previousRandom;
  }
});

test("tap strength fades smoothly instead of applying a full-strength step", () => {
  const previousRandom = Math.random;
  Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic(
      { id: "leshch", name: "Лещ", weightKg: 3, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod05, reel: REEL_FIGHT_CONFIG.default }
    );
    reel.start();
    reel.press();
    const before = reel.catchProgress;
    reel.update(0.05);
    const firstGain = reel.catchProgress - before;
    const afterFirst = reel.catchProgress;
    reel.update(0.05);
    const secondGain = reel.catchProgress - afterFirst;
    const afterSecond = reel.catchProgress;
    reel.update(0.05);
    const thirdGain = reel.catchProgress - afterSecond;
    assert.ok(firstGain > secondGain);
    assert.ok(secondGain > thirdGain);
    assert.ok(!Number.isInteger(reel.getSnapshot().catchProgress));
  } finally {
    Math.random = previousRandom;
  }
});

test("heavier fish reclaim distance faster when the player releases the button", () => {
  const previousRandom = Math.random;
  Math.random = () => 0.999999;
  try {
    const makeReel = weightKg => {
      const reel = new ReelingMechanic(
        { name: "Рыба", weightKg, struggleChance: 0 },
        { rod: ROD_FIGHT_CONFIG.rod05, reel: REEL_FIGHT_CONFIG.default }
      );
      reel.start();
      return reel;
    };
    const light = makeReel(0.5);
    const heavy = makeReel(30);
    for (let i = 0; i < 20; i++) {
      light.update(0.05);
      heavy.update(0.05);
    }
    assert.ok(heavy.catchProgress < light.catchProgress);
  } finally {
    Math.random = previousRandom;
  }
});


test("heavy fish requires a faster tapping rhythm than light fish", () => {
  const make = weightKg => new ReelingMechanic({ weightKg, struggleChance: 0 });
  const light = make(0.5);
  const heavy = make(30);
  assert.ok(heavy.getSnapshot().optimalTapInterval < light.getSnapshot().optimalTapInterval);
});

test("rapid taps during a fish surge load the line more than controlled taps", () => {
  const previousRandom = Math.random;
  Math.random = () => 0.999999;
  try {
    const make = () => {
      const reel = new ReelingMechanic(
        { id: "leshch", weightKg: 3, struggleChance: 0 },
        { rod: ROD_FIGHT_CONFIG.rod05, reel: REEL_FIGHT_CONFIG.default }
      );
      reel.start();
      reel.isStruggling = true;
      reel.struggleTimer = 1;
      return reel;
    };
    const controlled = make();
    controlled.press();
    for (let i = 0; i < 4; i++) controlled.update(0.05);
    controlled.press();
    controlled.update(0.05);

    const aggressive = make();
    aggressive.press();
    aggressive.update(0.05);
    aggressive.press();
    aggressive.update(0.05);
    aggressive.update(0.05);
    aggressive.update(0.05);
    aggressive.update(0.05);
    assert.ok(aggressive.getSnapshot().lineTension > controlled.getSnapshot().lineTension);
  } finally {
    Math.random = previousRandom;
  }
});

test("sustained severe overload can break the line", () => {
  const previousRandom = Math.random;
  Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic(
      { id: "karas", weightKg: 0.5, tensionGain: 220, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod01, reel: REEL_FIGHT_CONFIG.default }
    );
    reel.start();
    reel.isStruggling = true;
    reel.struggleTimer = 10;
    reel.press();
    let result;
    for (let i = 0; i < 100 && reel.state === "reeling"; i++) {
      if (i % 3 === 0) reel.press();
      result = reel.update(0.05);
    }
    assert.equal(result.state, "escaped");
    assert.equal(result.lineBroken, true);
    assert.ok(result.lineIntegrity <= 0);
  } finally {
    Math.random = previousRandom;
  }
});
