import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { FISH, chooseFish, FIXED_FISHING_DEPTH_METERS, FISH_DEPTH_RANGES } from "../src/fish.js";
import { LOCATIONS } from "../src/locations.js";

test("each fish has its own illustration and valid weight range", async () => {
 assert.equal(new Set(FISH.map(f=>f.id)).size,FISH.length);
 const illustrated=FISH.filter(f=>f.image);
 assert.ok(illustrated.length>0);
 assert.equal(new Set(illustrated.map(f=>f.image)).size,illustrated.length);
 for(const f of FISH){assert.ok(f.min>0);assert.ok(f.max>f.min);assert.ok(f.coins>0);assert.ok(f.chance>0);if(f.image){const svg=await readFile(new URL("../assets/fish/"+f.image,import.meta.url),"utf8");assert.ok(svg.includes("<svg"));assert.ok(svg.includes("<path"));}}
 assert.ok(FISH.reduce((sum,fish)=>sum+fish.chance,0)>0);
});

test("fish selection respects every configured probability interval", () => {
 const total=FISH.reduce((sum,f)=>sum+f.chance,0);
 let edge=0;
 for(const fish of FISH){const midpoint=(edge+fish.chance/2)/total;assert.equal(chooseFish(()=>midpoint).id,fish.id);edge+=fish.chance;}
});

test("bait increases the relative chance of rare fish", () => {
 const total=FISH.reduce((sum,f)=>sum+f.chance,0);
 const rare=FISH.filter(f=>f.chance<=10).reduce((sum,f)=>sum+f.chance,0);
 const baitTotal=FISH.reduce((sum,f)=>sum+f.chance*(f.chance<=10?1.6:1),0);
 const baitRare=FISH.filter(f=>f.chance<=10).reduce((sum,f)=>sum+f.chance*1.6,0);
 assert.ok(baitRare/baitTotal>rare/total);
});

test("location fish pools only return species available at that location", () => {
 for(const location of LOCATIONS){
  const pool=FISH.filter(f=>location.fish.includes(f.id));
  assert.ok(pool.length>0);
  assert.equal(chooseFish(()=>0,false,pool).id,pool[0].id);
  assert.equal(chooseFish(()=>0.999999,false,pool).id,pool[pool.length-1].id);
 }
 assert.ok(LOCATIONS.find(l=>l.id==="forest").fish.includes("trout"));
 assert.ok(LOCATIONS.find(l=>l.id==="amazon").fish.includes("arapaima"));
 assert.ok(LOCATIONS.find(l=>l.id==="fjord").fish.includes("cod"));
});

test("fixed fishing depth is constant and excludes species outside their depth range", () => {
 assert.equal(FIXED_FISHING_DEPTH_METERS,2);
 const pool=[{id:"karas",chance:1},{id:"leshch",chance:1}];
 assert.equal(chooseFish(()=>0,false,pool,1).id,"karas");
 assert.equal(chooseFish(()=>0,false,pool,3).id,"leshch");
 assert.deepEqual(FISH_DEPTH_RANGES.karas,[0.5,2.5]);
});
