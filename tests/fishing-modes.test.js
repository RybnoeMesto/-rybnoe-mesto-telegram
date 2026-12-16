import test from "node:test";
import assert from "node:assert/strict";
import {FISHING_MODES,getAvailableFishingModes,isFishingModeAvailable,getFishPoolForMode,getModeBiteDelay,getFishingModeBiteDelay,resolveFishingMode} from "../src/fishing-modes.js";

const fish=ids=>ids.map(id=>({id,name:id}));

test("freshwater locations offer float and spinning but not trolling",()=>{
  const location={water:"Пресная вода · спокойная ловля"};
  assert.deepEqual(getAvailableFishingModes(location),["float","spinning"]);
  assert.equal(isFishingModeAvailable(location,"trolling"),false);
});

test("deep saltwater locations offer spinning and trolling but not float",()=>{
  const location={water:"Солёная вода · северная морская рыбалка"};
  assert.deepEqual(getAvailableFishingModes(location),["spinning","trolling"]);
  assert.equal(isFishingModeAvailable(location,"float"),false);
});

test("mode fish pools are distinct and never invent species",()=>{
  const pool=fish(["karas","shchuka","okun","marlin","tuna","cod","salmon"]);
  assert.deepEqual(getFishPoolForMode(pool,"float").map(x=>x.id),["karas","shchuka","okun","salmon"]);
  assert.deepEqual(getFishPoolForMode(pool,"spinning").map(x=>x.id),["shchuka","okun","marlin","tuna","salmon"]);
  assert.deepEqual(getFishPoolForMode(pool,"trolling").map(x=>x.id),["marlin","tuna","cod","salmon"]);
  assert.deepEqual(getFishPoolForMode(pool,"unknown"),[]);
});

test("bite timing differs by technique and remains inside configured bounds",()=>{
  assert.equal(getModeBiteDelay("float",()=>0),FISHING_MODES.float.minBiteMs);
  assert.equal(getModeBiteDelay("spinning",()=>1),FISHING_MODES.spinning.maxBiteMs);
  assert.equal(getModeBiteDelay("trolling",()=>.5),8000);
  assert.throws(()=>getModeBiteDelay("unknown"),TypeError);
});

test("mode resolution falls back to a technique supported by the water",()=>{
  const salt={water:"Открытое море · глубокая вода"};
  assert.equal(resolveFishingMode(salt,"float"),"spinning");
  assert.equal(resolveFishingMode(salt,"trolling"),"trolling");
  assert.equal(resolveFishingMode({water:"Река · пресная вода"},"trolling"),"float");
});


test("bait modestly shortens the selected mode's bite delay",()=>{
 assert.equal(getFishingModeBiteDelay("float",true,()=>0),3960);
 assert.equal(getFishingModeBiteDelay("spinning",false,()=>1),4200);
 assert.equal(getFishingModeBiteDelay("trolling",true,()=>.5),7040);
});
