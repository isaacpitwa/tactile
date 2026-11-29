import assert from "node:assert/strict";
import { test } from "node:test";
import { physics } from "./tokens.ts";

test("converts duration and bounce to spring physics", () => {
  const p = physics({ durationMs: 500, bounce: 0.25, doc: "" });
  // k = (2π / 0.5)² ≈ 157.91, ζ = 0.75, c = 4π·0.75 / 0.5 ≈ 18.85
  assert.equal(p.stiffness, 157.91);
  assert.equal(p.dampingRatio, 0.75);
  assert.equal(p.damping, 18.85);
});

test("zero bounce is critically damped", () => {
  const p = physics({ durationMs: 300, bounce: 0, doc: "" });
  assert.equal(p.dampingRatio, 1);
  assert.equal(Math.round(p.damping), Math.round(2 * Math.sqrt(p.stiffness)));
});
