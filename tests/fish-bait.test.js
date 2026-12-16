import test from "node:test";
import assert from "node:assert/strict";
import {chooseFish} from "../src/fish.js";
import {normalizeSaveData,createDefaultSave} from "../src/save.js";

test("selected bait changes species encounter weighting",()=>{
  const pool=[
    {id:"karas",chance:23},
    {id:"plotva",chance:22}
  ];
  assert.equal(chooseFish(()=>.52,false,pool).id,"plotva");
  assert.equal(chooseFish(()=>.52,"corn",pool).id,"karas");
});

test("legacy saves migrate safely to typed bait inventory",()=>{
  const legacy=normalizeSaveData({coins:120,equipment:{rod:"rod01",ownedRods:["rod01"],bait:4}});
  assert.equal(legacy.equipment.bait,4);
  assert.equal(legacy.equipment.selectedBait,"worms");
  assert.deepEqual(legacy.equipment.baitStock,{maggots:0,bloodworms:0,corn:0});
  const fresh=createDefaultSave();
  assert.equal(fresh.equipment.selectedBait,"worms");
});

test("typed bait stock is clamped and invalid bait selection is rejected",()=>{
  const data=normalizeSaveData({equipment:{selectedBait:"unknown",baitStock:{corn:150,maggots:-5,bloodworms:2}}});
  assert.equal(data.equipment.selectedBait,"worms");
  assert.deepEqual(data.equipment.baitStock,{maggots:0,bloodworms:2,corn:99});
});


test("groundbait changes encounter weighting",()=>{const pool=[{id:"karas",chance:1},{id:"shchuka",chance:1}];assert.equal(chooseFish(()=>.5,false,pool,null).id,"shchuka");assert.equal(chooseFish(()=>.5,false,pool,null,"peaceful").id,"karas");assert.equal(chooseFish(()=>.5,false,pool,null,"predator").id,"shchuka");});
