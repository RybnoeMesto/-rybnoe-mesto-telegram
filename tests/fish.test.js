import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { FISH, chooseFish } from "../src/fish.js";

test("each fish has its own illustration and valid weight range", async () => {
 assert.equal(new Set(FISH.map(f=>f.id)).size,FISH.length);
 assert.equal(new Set(FISH.map(f=>f.image)).size,FISH.length);
 for(const f of FISH){assert.ok(f.min>0);assert.ok(f.max>f.min);assert.ok(f.coins>0);assert.ok(f.chance>0);const svg=await readFile(new URL("../assets/fish/"+f.image,import.meta.url),"utf8");assert.ok(svg.includes("<svg"));assert.ok(svg.includes("<path"));}
 assert.equal(FISH.reduce((sum,fish)=>sum+fish.chance,0),100);
});

test("fish selection follows the configured catch probabilities", () => {
 assert.equal(chooseFish(()=>0).id,"karas");
 assert.equal(chooseFish(()=>0.2699).id,"karas");
 assert.equal(chooseFish(()=>0.27).id,"plotva");
 assert.equal(chooseFish(()=>0.5199).id,"plotva");
 assert.equal(chooseFish(()=>0.52).id,"okun");
 assert.equal(chooseFish(()=>0.70).id,"leshch");
 assert.equal(chooseFish(()=>0.80).id,"shchuka");
 assert.equal(chooseFish(()=>0.87).id,"karp");
 assert.equal(chooseFish(()=>0.93).id,"lin");
 assert.equal(chooseFish(()=>0.97).id,"krasnoperka");
 assert.equal(chooseFish(()=>1).id,"krasnoperka");
});

test("bait increases the relative chance of rare fish", () => {
 assert.equal(chooseFish(()=>0.78).id,"leshch");
 assert.equal(chooseFish(()=>0.78,true).id,"shchuka");
});

test("location fish pools only return species available at that location", () => {
 const pool = FISH.filter(f => ["plotva", "okun"].includes(f.id));
 assert.equal(chooseFish(() => 0, false, pool).id, "plotva");
 assert.equal(chooseFish(() => 0.999999, false, pool).id, "okun");
});
