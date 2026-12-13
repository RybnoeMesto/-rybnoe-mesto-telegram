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

test("fish selection respects common and rare catch chances", () => {
 assert.equal(chooseFish(()=>0).id,"karas");
 assert.equal(chooseFish(()=>0.3799).id,"karas");
 assert.equal(chooseFish(()=>0.38).id,"plotva");
 assert.equal(chooseFish(()=>0.72).id,"okun");
 assert.equal(chooseFish(()=>0.92).id,"leshch");
 assert.equal(chooseFish(()=>1).id,"leshch");
});
