import test from "node:test";
import assert from "node:assert/strict";
import { rodBendTarget } from "../src/scene.js";

test("rod bends progressively while the player holds to reel", () => {
  assert.equal(rodBendTarget("idle"), 0);
  assert.equal(rodBendTarget("waiting"), 0);
  assert.ok(rodBendTarget("bite") > 0.5);
  assert.ok(rodBendTarget("reeling", 0.8, true) < rodBendTarget("reeling", 0.2, true));
  assert.ok(rodBendTarget("reeling", 0.2, true) > rodBendTarget("reeling", 0.2, false));
  assert.ok(rodBendTarget("reeling", 0, true) <= 1);
});

test("rod bend stays within safe limits at progress boundaries", () => {
  assert.equal(rodBendTarget("reeling", -1, true), 1);
  assert.equal(rodBendTarget("reeling", 2, true), 0.28);
  assert.equal(rodBendTarget("reeling", 1, false), 0.12);
  assert.equal(rodBendTarget("reeling", 0, false), 0.3);
});
