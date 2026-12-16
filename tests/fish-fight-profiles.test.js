import test from "node:test";
import assert from "node:assert/strict";
import {getFishFightProfile,FISH_FIGHT_PROFILE_COUNT} from "../src/fish-fight-profiles.js";

test("species receive distinct fight profiles",()=>{
  const roach=getFishFightProfile({id:"plotva",min:.15,max:.8},.4);
  const pike=getFishFightProfile({id:"shchuka",min:1.2,max:8.5},3);
  const marlin=getFishFightProfile({id:"marlin",min:12,max:160},40);
  assert.ok(roach.fightPower<pike.fightPower);
  assert.ok(pike.fightPower<marlin.fightPower);
  assert.ok(marlin.resistance>roach.resistance);
});

test("larger specimens of the same species fight harder",()=>{
  const fish={id:"karas",min:.25,max:1.8};
  const small=getFishFightProfile(fish,.3);
  const large=getFishFightProfile(fish,1.7);
  assert.ok(large.fightPower>small.fightPower);
  assert.ok(large.resistance>small.resistance);
});

test("all currently catalogued fish profiles have a safe fallback",()=>{
  assert.ok(FISH_FIGHT_PROFILE_COUNT>=80);
  const unknown=getFishFightProfile({id:"future_species",min:1,max:5},2);
  assert.ok(Number.isFinite(unknown.fightPower));
  assert.ok(unknown.struggleChance>=.05&&unknown.struggleChance<=.65);
});
