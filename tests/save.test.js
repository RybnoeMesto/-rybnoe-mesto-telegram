import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultSave, normalizeSaveData, SAVE_KEY } from "../src/save.js";

test("new profile starts with the expected starter balance", () => {
  assert.deepEqual(createDefaultSave(), {
    coins: 250, caught: 0, inventory: [], stats: { casts: 0, bestWeight: 0 }, daily: { date: "", caught: 0, claimed: false }, marketOrder: { date: "", fishId: "karas", location: "kamysh", claimed: false }, equipment: { rod: "rod01", ownedRods: ["rod01"], bait: 0, selectedBait: "worms", baitStock: { maggots: 0, bloodworms: 0, corn: 0 }, selectedGroundbait: "universal", groundbaitStock: { universal: 0, peaceful: 0, predator: 0 }, ownedReels:["reel01"], ownedLines:["line01"], ownedHooks:["hook01"], reel:"reel01", line:"line01", hook:"hook01" }, location: "kamysh", ownedLocations: ["kamysh"]
  });
});

test("legacy save keeps coins, catches, inventory and statistics", () => {
  const save = normalizeSaveData({
    coins: 840, caught: 3,
    inventory: [{ name: "Карась", weight: 1.25, reward: 94, at: 1234 }],
    stats: { casts: 7, bestWeight: 1.25 }
  });
  assert.equal(save.coins, 840);
  assert.equal(save.caught, 3);
  assert.equal(save.inventory[0].name, "Карась");
  assert.equal(save.inventory[0].location, "kamysh");
  assert.equal(save.inventory[0].sold, false);
  assert.equal(save.stats.casts, 7);
  assert.equal(save.stats.bestWeight, 1.25);
});

test("broken or partial save data is safely normalized", () => {
  const save = normalizeSaveData({ coins: -40, caught: "bad", inventory: "bad", stats: null });
  assert.deepEqual(save, {
    coins: 0, caught: 0, inventory: [], stats: { casts: 0, bestWeight: 0 }, daily: { date: "", caught: 0, claimed: false }, marketOrder: { date: "", fishId: "karas", location: "kamysh", claimed: false }, equipment: { rod: "rod01", ownedRods: ["rod01"], bait: 0, selectedBait: "worms", baitStock: { maggots: 0, bloodworms: 0, corn: 0 }, selectedGroundbait: "universal", groundbaitStock: { universal: 0, peaceful: 0, predator: 0 }, ownedReels:["reel01"], ownedLines:["line01"], ownedHooks:["hook01"], reel:"reel01", line:"line01", hook:"hook01" }, location: "kamysh", ownedLocations: ["kamysh"]
  });
});

test("invalid inventory entries are discarded and numeric values are bounded", () => {
  const save = normalizeSaveData({
    coins: 12.8, inventory: [null, {}, { name: "Окунь", weight: -2, reward: "bad", at: -1 }],
    stats: { casts: -4, bestWeight: "bad" }
  });
  assert.equal(save.coins, 12);
  assert.deepEqual(save.inventory, [{ name: "Окунь", fishId: "", location: "kamysh", weight: 0, reward: 0, at: 0, sold: false }]);
  assert.deepEqual(save.stats, { casts: 0, bestWeight: 0 });
});

test("save key remains compatible with existing player profiles", () => {
  assert.equal(SAVE_KEY, "rybnoe_mesto_save_v1");
});

test("daily quest progress is normalized and invalid dates are discarded", () => {
  const save = normalizeSaveData({ daily: { date: "2026-12-13", caught: 2, claimed: true } });
  assert.deepEqual(save.daily, { date: "2026-12-13", caught: 2, claimed: true });
  const invalid = normalizeSaveData({ daily: { date: "yesterday", caught: -5, claimed: "yes" } });
  assert.deepEqual(invalid.daily, { date: "", caught: 0, claimed: false });
});


test("equipment and bait data are normalized safely", () => {
  const save = normalizeSaveData({ equipment: { rod: "rod03", ownedRods: ["rod02", "rod03", "bad", "rod02"], bait: 4.8 } });
  assert.deepEqual(save.equipment, { rod: "rod03", ownedRods: ["rod01", "rod02", "rod03"], bait: 4, selectedBait: "worms", baitStock: { maggots: 0, bloodworms: 0, corn: 0 }, selectedGroundbait: "universal", groundbaitStock: { universal: 0, peaceful: 0, predator: 0 }, ownedReels:["reel01"], ownedLines:["line01"], ownedHooks:["hook01"], reel:"reel01", line:"line01", hook:"hook01" });
  const invalid = normalizeSaveData({ equipment: { rod: "unknown", ownedRods: "bad", bait: -2 } });
  assert.deepEqual(invalid.equipment, { rod: "rod01", ownedRods: ["rod01"], bait: 0, selectedBait: "worms", baitStock: { maggots: 0, bloodworms: 0, corn: 0 }, selectedGroundbait: "universal", groundbaitStock: { universal: 0, peaceful: 0, predator: 0 }, ownedReels:["reel01"], ownedLines:["line01"], ownedHooks:["hook01"], reel:"reel01", line:"line01", hook:"hook01" });
});

test("equipped rod must be owned and catch history is capped", () => {
  const invalidRod = normalizeSaveData({ equipment: { rod: "rod03", ownedRods: ["rod02"], bait: 101 } });
  assert.equal(invalidRod.equipment.rod, "rod01");
  assert.equal(invalidRod.equipment.bait, 99);
  const history = Array.from({ length: 520 }, (_, i) => ({ name: "Карась", weight: i / 100, reward: i, at: i }));
  const save = normalizeSaveData({ inventory: history });
  assert.equal(save.inventory.length, 500);
  assert.equal(save.inventory[0].at, 20);
  assert.equal(save.inventory.at(-1).at, 519);
});

test("market order is persisted and safely normalized", () => {
  const save = normalizeSaveData({ marketOrder: { date: "2026-12-13", fishId: "leshch", claimed: true } });
  assert.deepEqual(save.marketOrder, { date: "2026-12-13", fishId: "leshch", location: "kamysh", claimed: true });
  const invalid = normalizeSaveData({ marketOrder: { date: "today", fishId: 42, claimed: "yes" } });
  assert.deepEqual(invalid.marketOrder, { date: "", fishId: "karas", location: "kamysh", claimed: false });
});

test("location progress is persisted and invalid selections fall back safely", () => {
  const save = normalizeSaveData({ location: "forest", ownedLocations: ["forest", "fjord", "bad"] });
  assert.equal(save.location, "forest");
  assert.deepEqual(save.ownedLocations, ["kamysh", "forest", "fjord"]);
  const knownLocation = normalizeSaveData({ location: "amazon", ownedLocations: ["forest"] });
  assert.equal(knownLocation.location, "amazon");
});

test("catch history keeps its fish species and original location", () => {
 const save=normalizeSaveData({inventory:[{name:"Синий марлин",fishId:"marlin",location:"fjord",weight:24,reward:5000,at:99,sold:false}]});
 assert.equal(save.inventory[0].fishId,"marlin");
 assert.equal(save.inventory[0].location,"fjord");
 assert.equal(save.inventory[0].sold,false);
});


test("market order preserves the location where it was generated", () => {
 const save = normalizeSaveData({ marketOrder: { date: "2026-12-14", fishId: "marlin", location: "fjord", claimed: false } });
 assert.deepEqual(save.marketOrder, { date: "2026-12-14", fishId: "marlin", location: "fjord", claimed: false });
 const invalid = normalizeSaveData({ marketOrder: { date: "2026-12-14", fishId: "marlin", location: "moon" } });
 assert.equal(invalid.marketOrder.location, "kamysh");
});

import { normalizeTackle, getEquippedFloatTackle, buyTackleItem } from "../src/tackle.js";
test("legacy saves are migrated to a complete starter float rig",()=>{const s=normalizeSaveData({coins:70,equipment:{rod:"rod01",ownedRods:["rod01"],bait:1}});assert.equal(s.equipment.reel,"reel01");assert.equal(s.equipment.line,"line01");assert.equal(s.equipment.hook,"hook01");});
test("tackle save data rejects unknown or unowned equipment",()=>{const s=normalizeTackle({ownedReels:["reel02","bad"],reel:"reel03",ownedLines:["line02"],line:"line02"});assert.deepEqual(s.ownedReels,["reel01","reel02"]);assert.equal(s.reel,"reel01");assert.equal(s.line,"line02");});
test("purchased tackle is owned, equipped and charged once",()=>{const e=normalizeTackle({});const r=buyTackleItem(e,"reels","reel02",1000);assert.equal(r.ok,true);assert.equal(r.cost,650);assert.equal(e.reel,"reel02");assert.equal(buyTackleItem(e,"reels","reel03",100).ok,false);});
test("equipped reel, line and hook supply live simulation stats",()=>{const e=normalizeTackle({ownedReels:["reel02"],ownedLines:["line02"],ownedHooks:["hook02"],reel:"reel02",line:"line02",hook:"hook02"});const rig=getEquippedFloatTackle(e,{rodPower:1.2});assert.equal(rig.reel.reelPower,1.05);assert.equal(rig.line.strength,1.05);assert.equal(rig.hook.strength,1.05);});


test("groundbait stock and selection are normalized and persist safely",()=>{const s=normalizeSaveData({equipment:{selectedGroundbait:"predator",groundbaitStock:{universal:2,peaceful:130,predator:-4}}});assert.equal(s.equipment.selectedGroundbait,"predator");assert.deepEqual(s.equipment.groundbaitStock,{universal:2,peaceful:99,predator:0});const invalid=normalizeSaveData({equipment:{selectedGroundbait:"unknown",groundbaitStock:"bad"}});assert.equal(invalid.equipment.selectedGroundbait,"universal");assert.deepEqual(invalid.equipment.groundbaitStock,{universal:0,peaceful:0,predator:0});});
