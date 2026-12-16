import test from "node:test";
import assert from "node:assert/strict";
import {FloatFightSimulation,baitAttraction,validateFloatRig} from "../src/fishing-systems.js";

test("float rig validation rejects missing or incompatible components",()=>{
  assert.deepEqual(validateFloatRig({rod:{family:"float"}}).missing,["reel","line","hook","bait"]);
  assert.equal(validateFloatRig({rod:{family:"spinning"},reel:{},line:{strength:2},hook:{strength:2},bait:{}}).valid,false);
  const valid=validateFloatRig({rod:{family:"float",power:1.2},reel:{family:"float",power:1},line:{strength:1.1},hook:{strength:.9},bait:{id:"worms"}});
  assert.equal(valid.valid,true);assert.equal(valid.weakestComponentPower,.9);
});

test("bait attraction is species-specific and unknown combinations are weak",()=>{
  assert.ok(baitAttraction("karp","corn")>baitAttraction("karp","bloodworms"));
  assert.equal(baitAttraction("marlin","worms"),.35);
});

test("fight marker moves continuously and reverses at the gauge bounds",()=>{
  const fight=new FloatFightSimulation({id:"karas",weightKg:.7,struggleChance:0},{rodPower:1});
  fight.start();const positions=[];
  for(let i=0;i<900;i++)positions.push(fight.update(1/60).fishMarkerX);
  assert.ok(Math.max(...positions)>90);assert.ok(Math.min(...positions)<10);
  assert.ok(positions.every(x=>x>=3&&x<=97));
  assert.ok(positions.some((x,i)=>i>0&&Math.abs(x-positions[i-1])<2));
});

test("a well-timed pull in the target window gains more line than a mistimed pull",()=>{
  const good=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1});
  const bad=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1});
  good.start();bad.start();good.fishMarkerX=50;bad.fishMarkerX=94;
  good.press();bad.press();
  good.update(.12);bad.update(.12);
  assert.ok(good.distanceToShore>bad.distanceToShore);
  assert.ok(good.lastPullQuality>bad.lastPullQuality);
});

test("heavier fish and weaker tackle make retrieval slower",()=>{
  const small=new FloatFightSimulation({weightKg:.5,struggleChance:0},{rodPower:1.6,reelPower:1.5});
  const large=new FloatFightSimulation({weightKg:18,struggleChance:0},{rodPower:.7,reelPower:.7});
  small.start();large.start();small.setPulling(true);large.setPulling(true);
  for(let i=0;i<240;i++){small.update(1/60);large.update(1/60);}
  assert.ok(small.distanceToShore>large.distanceToShore);
});

test("simulation outcome and marker are stable across different frame rates",()=>{
  const make=()=>new FloatFightSimulation({weightKg:2,struggleChance:0},{rodPower:1.2,reelPower:1.1},{random:()=>.5});
  const a=make(),b=make();a.start();b.start();
  for(let i=0;i<120;i++)a.update(1/60);
  for(let i=0;i<60;i++)b.update(1/30);
  assert.ok(Math.abs(a.fishMarkerX-b.fishMarkerX)<.8);
  assert.ok(Math.abs(a.distanceToShore-b.distanceToShore)<.8);
});

test("fight snapshot exposes a finite marker direction for the rod animation",()=>{
  const fight=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1});
  fight.start();
  assert.ok([-1,1].includes(fight.getSnapshot().struggleDirection));
  fight.fishMarkerX=96.9;
  fight.markerVelocity=40;
  fight.markerDirection=1;
  fight.update(.05);
  assert.equal(fight.getSnapshot().struggleDirection,-1);
});


test("a weak hook breaks under stress that a strong hook can withstand",()=>{
  const weak=new FloatFightSimulation({weightKg:1,struggleChance:0},{lineStrength:1.2,hookStrength:.5});
  const strong=new FloatFightSimulation({weightKg:1,struggleChance:0},{lineStrength:1.2,hookStrength:1.5});
  weak.start();strong.start();weak.lineStress=60;strong.lineStress=60;
  weak.resolveOutcome();strong.resolveOutcome();
  assert.equal(weak.state,"escaped");
  assert.equal(strong.state,"reeling");
});

test("stronger fish fight power produces faster runs at equal weight",()=>{
  const calm=new FloatFightSimulation({weightKg:2,fightPower:.5,struggleChance:0},{rodPower:1});
  const strong=new FloatFightSimulation({weightKg:2,fightPower:2,struggleChance:0},{rodPower:1});
  calm.start();strong.start();
  for(let i=0;i<45;i++){calm.update(1/60);strong.update(1/60);}
  assert.ok(strong.markerVelocity>calm.markerVelocity);
});

test("holding pulls smoothly while releasing lets the fish reclaim line faster",()=>{
  const held=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1.2,reelPower:1.1},{random:()=>.5});
  const released=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1.2,reelPower:1.1},{random:()=>.5});
  held.start();released.start();held.setPulling(true);
  for(let i=0;i<180;i++){held.update(1/60);released.update(1/60);}
  assert.ok(held.distanceToShore>released.distanceToShore+10);
});

test("tap pulls are eased over time rather than applied as an instant progress jump",()=>{
  const fight=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1});
  fight.start();fight.fishMarkerX=50;
  const before=fight.distanceToShore;
  fight.press();
  assert.equal(fight.distanceToShore,before);
  fight.update(1/60);
  assert.ok(fight.distanceToShore>before);
  assert.ok(fight.distanceToShore<1);
});


test("rapid button mashing builds line pressure instead of unlimited pull power",()=>{
  const fight=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1});
  fight.start();fight.fishMarkerX=50;
  fight.press();
  fight.update(.08);
  fight.press();
  assert.ok(fight.getSnapshot().spamPressure>0);
  assert.ok(fight.getSnapshot().tapRhythm<1);
});

test("deliberate taps recover rhythm after a short pause",()=>{
  const fight=new FloatFightSimulation({weightKg:1,struggleChance:0},{rodPower:1});
  fight.start();fight.fishMarkerX=50;
  fight.press();
  fight.update(.1);
  fight.press();
  const rushed=fight.getSnapshot().tapRhythm;
  fight.update(.8);
  assert.ok(fight.getSnapshot().tapRhythm>rushed);
});
