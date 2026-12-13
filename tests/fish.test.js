import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { FISH } from "../src/fish.js";
test("each fish has its own illustration and valid weight range", async () => {
 assert.equal(new Set(FISH.map(f=>f.id)).size,FISH.length);
 assert.equal(new Set(FISH.map(f=>f.image)).size,FISH.length);
 for(const f of FISH){assert.ok(f.min>0);assert.ok(f.max>f.min);assert.ok(f.coins>0);const svg=await readFile(new URL("../assets/fish/"+f.image,import.meta.url),"utf8");assert.match(svg,/<svg[\s>]/);assert.match(svg,/<path/);}
});
