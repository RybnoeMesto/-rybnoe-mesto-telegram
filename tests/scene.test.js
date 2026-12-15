import test from "node:test";
import assert from "node:assert/strict";
import { rodBendTarget, castRodMotion } from "../src/scene.js";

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


test("cast motion has a stable neutral pose at the beginning and end", () => {
  const start = castRodMotion(0);
  const end = castRodMotion(1);
  assert.equal(start.tipX, 0);
  assert.equal(start.tipY, 0);
  assert.equal(start.flex, 0);
  assert.equal(end.tipX, 0);
  assert.equal(end.tipY, 0);
  assert.equal(end.flex, 0);
});

test("cast motion moves through backswing, forward cast and follow-through", () => {
  const back = castRodMotion(0.24);
  const forward = castRodMotion(0.58);
  const follow = castRodMotion(0.82);
  assert.ok(back.tipX > 0 && back.tipY > 0);
  assert.ok(forward.tipX < 0 && forward.tipY < 0);
  assert.ok(follow.tipX < 0);
  assert.ok(back.flex > 0);
  assert.ok(forward.flex > 0);
  assert.ok(follow.flex > 0);
});

test("cast motion remains finite and bounded for out-of-range progress", () => {
  const before = castRodMotion(-10);
  const after = castRodMotion(10);
  for (const value of [...Object.values(before), ...Object.values(after)]) {
    assert.ok(Number.isFinite(value));
    assert.ok(Math.abs(value) <= 1);
  }
});
