import test from "node:test";
import assert from "node:assert/strict";
import { getBiteDelay, advanceReelProgress, calculateCatch, dailyQuestProgress, canClaimDailyQuest, partitionFishForSale, ReelingMechanic, TapFishingController, ROD_FIGHT_CONFIG, REEL_FIGHT_CONFIG, REELING_INPUT_CONFIG } from "../src/mechanics.js";

test("bait shortens the bite wait without making it instantaneous", () => {
  assert.equal(getBiteDelay(true, () => 0), 3000);
  assert.equal(getBiteDelay(true, () => 1), 5500);
  assert.equal(getBiteDelay(false, () => 0), 4500);
  assert.equal(getBiteDelay(false, () => 1), 9000);
  assert.equal(getBiteDelay(true, () => 0, 1.25), 2400);
  assert.equal(getBiteDelay(false, () => 1, 1.5), 6000);
  assert.equal(getBiteDelay(true, () => 0, 0.5), 3000, "groundbait must not slow the normal bite window");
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



test("the live fight mechanic lets the fish reclaim line during pauses", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic({ id: "leshch", weightKg: 3, struggleChance: 0 });
    reel.start();
    reel.distanceToShore = 50;
    reel.setPulling(false);
    reel.update(0.5);
    assert.ok(reel.distanceToShore < 50, "the fish should take back line during a pause");
  } finally { Math.random = previousRandom; }
});

test("light fish can be landed with controlled pulling before the single gauge reaches red", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic({ id: "karas", weightKg: 0.5, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod01, reel: REEL_FIGHT_CONFIG.default });
    reel.start();
    let result;
    for (let i = 0; i < 1000 && reel.state === "reeling"; i++) {
      if (i % 16 === 0 && reel.fishMarkerX <= 58) reel.press();
      result = reel.update(0.025);
    }
    assert.equal(result.state, "caught");
    assert.ok(result.dangerMeter < 100);
  } finally { Math.random = previousRandom; }
});

test("regular taps pull a medium fish better than an equivalent passive pause", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const make = () => new ReelingMechanic({ id: "leshch", weightKg: 3, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod05, reel: REEL_FIGHT_CONFIG.default });
    const active = make(); active.start();
    const passive = make(); passive.start();
    for (let i = 0; i < 80; i++) {
      if (i % 6 === 0) active.press();
      active.update(0.025); passive.update(0.025);
    }
    assert.ok(active.distanceToShore > passive.distanceToShore);
  } finally { Math.random = previousRandom; }
});

test("the fish marker sweeps across the single timing gauge without a second bar", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic({ weightKg: 2, struggleChance: 0 });
    reel.start();
    const positions = [];
    for (let i = 0; i < 80; i++) positions.push(reel.update(0.05).fishMarkerX);
    assert.ok(Math.max(...positions) - Math.min(...positions) > 35);
    assert.ok(positions.every(value => value >= 0 && value <= 100));
    assert.equal("lineTension" in reel.getSnapshot(), false);
    assert.equal("catchProgress" in reel.getSnapshot(), false);
  } finally { Math.random = previousRandom; }
});

test("fish surges raise tension and can make the marker enter the danger zone", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic({ id: "marlin", weightKg: 80, struggleChance: 0 });
    reel.start(); reel.isStruggling = true; reel.struggleTimer = 2; reel.setPulling(true);
    reel.fishMarkerX = 90;
    reel.markerPhase = Math.PI / 2;
    const before = reel.dangerMeter;
    reel.update(0.05);
    assert.ok(reel.dangerMeter > before);
    assert.ok(reel.getSnapshot().overTension);
  } finally { Math.random = previousRandom; }
});

test("poorly timed pulls in the red zone build line stress and can lose the fish", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic({ id: "marlin", weightKg: 160, struggleChance: 0 },
      { rod: ROD_FIGHT_CONFIG.rod01, reel: REEL_FIGHT_CONFIG.default });
    reel.start();
    reel.fishMarkerX = 96;
    for (let i = 0; i < 20 && reel.state === "reeling"; i++) reel.press();
    assert.equal(reel.state, "escaped");
  } finally { Math.random = previousRandom; }
});

test("large fish requires a faster tapping rhythm than a small fish", () => {
  const make = weightKg => new ReelingMechanic({ weightKg, struggleChance: 0 });
  assert.ok(make(30).getSnapshot().optimalTapInterval < make(0.5).getSnapshot().optimalTapInterval);
});

test("a timed pull gives an immediate eased retrieval impulse and the gauge moves fractionally", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic({ weightKg: 3, struggleChance: 0 });
    reel.start();
    reel.fishMarkerX = 25;
    reel.press();
    assert.ok(reel.distanceToShore > 0);
    const firstMarker = reel.fishMarkerX;
    reel.update(0.037);
    assert.notEqual(reel.fishMarkerX, firstMarker);
    assert.ok(!Number.isInteger(reel.dangerMeter));
    assert.ok(!Number.isInteger(reel.distanceToShore));
  } finally { Math.random = previousRandom; }
});


test("a fish surge changes the movement of the single timing marker", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const calm = new ReelingMechanic({ id: "marlin", weightKg: 80, struggleChance: 0 });
    const surge = new ReelingMechanic({ id: "marlin", weightKg: 80, struggleChance: 0 });
    calm.start(); surge.start();
    surge.isStruggling = true;
    surge.struggleTimer = 0.8;
    surge.struggleDirection = 1;
    const calmResult = calm.update(0.025);
    const surgeResult = surge.update(0.025);
    assert.ok(surgeResult.isStruggling, "the timed surge should remain active");
    assert.ok(Math.abs(surgeResult.fishMarkerX - calmResult.fishMarkerX) > 0.1);
    assert.ok(surgeResult.fishMarkerX >= 0 && surgeResult.fishMarkerX <= 100);
  } finally { Math.random = previousRandom; }
});

test("a well-timed pull advances the fish while a red-zone pull increases line stress", () => {
  const previousRandom = Math.random; Math.random = () => 0.999999;
  try {
    const reel = new ReelingMechanic({ weightKg: 1, struggleChance: 0 });
    reel.start();
    reel.fishMarkerX = 25;
    reel.press();
    const progressAfterGoodPull = reel.distanceToShore;
    reel.fishMarkerX = 94;
    const stressBeforeBadPull = reel.lineStress;
    reel.press();
    assert.ok(progressAfterGoodPull > 0);
    assert.ok(reel.lineStress > stressBeforeBadPull);
    assert.equal("lineTension" in reel.getSnapshot(), false);
    assert.equal("catchProgress" in reel.getSnapshot(), false);
  } finally { Math.random = previousRandom; }
});


test("holding the pull button retrieves fish smoothly over time", () => {
  const controller = new TapFishingController({ weightKg: 0.5 }, { rodLevel: 3 });
  controller.start();
  const initial = controller.progress;
  controller.setPulling(true);
  for (let i = 0; i < 20; i++) controller.update(0.05);
  assert.ok(controller.progress > initial);
  assert.equal(controller.getSnapshot().distanceToShore, controller.displayProgress * 100);
  assert.equal(controller.getSnapshot().fishMarkerX >= 0, true);
});

test("short taps create eased pulling impulses rather than instant jumps", () => {
  const controller = new TapFishingController({ weightKg: 0.5 }, { rodLevel: 12 });
  controller.start();
  controller.press();
  const immediatelyAfterPress = controller.progress;
  controller.update(0.05);
  assert.notEqual(controller.progress, immediatelyAfterPress);
  assert.ok(controller.progress > immediatelyAfterPress - 0.05);
});

test("releasing the button makes the fish run away rapidly", () => {
  const controller = new TapFishingController({ weightKg: 4 }, { rodLevel: 1 });
  controller.start();
  controller.setPulling(true);
  for (let i = 0; i < 30; i++) controller.update(0.05);
  const heldPosition = controller.progress;
  controller.setPulling(false);
  for (let i = 0; i < 8; i++) controller.update(0.05);
  assert.ok(controller.progress < heldPosition - 0.08);
  assert.equal(controller.getSnapshot().dangerMeter, (1 - controller.progress) * 100);
});

test("stronger rods improve smooth retrieval against fish resistance", () => {
  const weak = new TapFishingController({ weightKg: 8 }, { rodLevel: 1 });
  const strong = new TapFishingController({ weightKg: 8 }, { rodLevel: 12 });
  assert.ok(strong.holdPullSpeed > weak.holdPullSpeed);
});


test("fish resistance pulls the same progress back when the player does not tap", () => {
  const controller = new TapFishingController({ weightKg: 4 }, { rodLevel: 1 });
  controller.start();
  const initial = controller.progress;
  controller.update(0.05);
  assert.ok(controller.progress < initial);
  assert.equal(controller.getSnapshot().dangerMeter, (1 - controller.progress) * 100);
});

test("stronger rods increase tap strength and reduce fish pull speed", () => {
  const weak = new TapFishingController({ weightKg: 8 }, { rodLevel: 1 });
  const strong = new TapFishingController({ weightKg: 8 }, { rodLevel: 12 });
  assert.ok(strong.pullStep > weak.pullStep);
  assert.ok(strong.fishPullSpeed < weak.fishPullSpeed);
});
