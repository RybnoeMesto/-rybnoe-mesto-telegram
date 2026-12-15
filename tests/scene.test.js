import test from "node:test";
import assert from "node:assert/strict";
import { rodBendTarget, castRodMotion, castProgressAt, CAST_DURATION_MS, retrieveLineProgress, smoothSceneValue, sceneTensionTarget, rodRenderStripCount, rodBendFromFilteredLoad } from "../src/scene.js";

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


test("cast swing has a stable neutral angle at the beginning and end", () => {
  const start = castRodMotion(0);
  const middle = castRodMotion(0.5);
  const end = castRodMotion(1);
  assert.equal(start.angle, 0);
  assert.equal(end.angle, 0);
  assert.ok(middle.angle < 0);
  assert.ok(Math.abs(middle.angle) < 0.2);
});

test("cast swing remains smooth and bounded throughout the cast", () => {
  const early = castRodMotion(0.24);
  const peak = castRodMotion(0.5);
  const late = castRodMotion(0.82);
  assert.ok(early.angle < 0);
  assert.ok(peak.angle < early.angle);
  assert.ok(late.angle < 0);
  assert.ok(Math.abs(late.angle) < Math.abs(peak.angle));
});

test("cast swing remains finite and bounded for out-of-range progress", () => {
  const before = castRodMotion(-10);
  const after = castRodMotion(10);
  for (const value of [...Object.values(before), ...Object.values(after)]) {
    assert.ok(Number.isFinite(value));
    assert.ok(Math.abs(value) <= 1);
  }
});

test("visual reeling values ease toward targets without snapping", () => {
  const first = smoothSceneValue(0, 1, 1 / 60, 3.8);
  const second = smoothSceneValue(first, 1, 1 / 60, 3.8);
  assert.ok(first > 0 && first < 1);
  assert.ok(second > first && second < 1);
  assert.ok(smoothSceneValue(0.7, 0, 1 / 60, 4.6) < 0.7);
});

test("rod and line can share one filtered tension value without independent easing", () => {
  const load = smoothSceneValue(0, 0.9, 1 / 60, 4.6);
  assert.ok(load > 0 && load < 0.9);
  assert.equal(load, smoothSceneValue(0, 0.9, 1 / 60, 4.6));
  const released = smoothSceneValue(load, 0, 1 / 60, 4.6);
  assert.ok(released < load && released > 0);
});

test("visual smoothing is stable for invalid and large frame deltas", () => {
  assert.equal(smoothSceneValue(0.4, 1, -1, 4), 0.4);
  assert.equal(smoothSceneValue(0.4, 1, 0, 4), 0.4);
  const value = smoothSceneValue(0.4, 1, 5, 4);
  assert.ok(Number.isFinite(value));
  assert.ok(value > 0.4 && value < 1);
});


test("rod and float cast progress share one synchronized timeline", () => {
  assert.equal(castProgressAt(0), 0);
  assert.equal(castProgressAt(CAST_DURATION_MS * 0.5), 0.5);
  assert.equal(castProgressAt(CAST_DURATION_MS), 1);
  assert.equal(castProgressAt(CAST_DURATION_MS + 250), 1);
  assert.equal(castProgressAt(-250), 0);
  assert.ok(castProgressAt(CAST_DURATION_MS - 1) < 1);
});


test("line retrieval follows the already-smoothed progress without a second easing delay", () => {
  assert.equal(retrieveLineProgress(0), 0);
  assert.equal(retrieveLineProgress(0.25), 0.25);
  assert.equal(retrieveLineProgress(0.5), 0.5);
  assert.equal(retrieveLineProgress(1), 1);
  assert.equal(retrieveLineProgress(-1), 0);
  assert.equal(retrieveLineProgress(2), 1);
});

test("fish tension is isolated to active reeling and cannot leak into the next cast", () => {
  assert.equal(sceneTensionTarget("reeling", 0.93, false, 0), 0.93);
  assert.equal(sceneTensionTarget("reeling", null, true, 0), 1);
  assert.equal(sceneTensionTarget("hookset", 0.93, false, 0), 1);
  assert.ok(Math.abs(sceneTensionTarget("bite", 0.93, false, 0.5) - 0.9) < 1e-9);
  assert.equal(sceneTensionTarget("waiting", 0.93, false, 0), 0.12);
  assert.equal(sceneTensionTarget("idle", 0.93, false, 0), 0);
});


test("rod rendering adapts strip count to viewport while preserving smooth geometry", () => {
  assert.equal(rodRenderStripCount(390), 128);
  assert.equal(rodRenderStripCount(800), 144);
  assert.equal(rodRenderStripCount(844), 152);
  assert.equal(rodRenderStripCount(1920), 176);
  assert.ok(rodRenderStripCount(844) < 220);
  assert.ok(rodRenderStripCount(1200) >= rodRenderStripCount(800));
});

test("rod bend uses filtered fish load once and stays coupled to line tension", () => {
  const lowLoad = rodBendFromFilteredLoad("reeling", 0.7, 0.2);
  const highLoad = rodBendFromFilteredLoad("reeling", 0.7, 0.9);
  assert.ok(highLoad > lowLoad);
  assert.ok(Math.abs(lowLoad - 0.7 * (0.62 + 0.2 * 0.72)) < 1e-9);
  assert.ok(Math.abs(highLoad - 0.7 * (0.62 + 0.9 * 0.72)) < 1e-9);
  assert.equal(rodBendFromFilteredLoad("idle", 0.5, 0.9), 0.5);
  assert.ok(Math.abs(rodBendFromFilteredLoad("hookset", 1, 1) - 1.34) < 1e-9);
});
