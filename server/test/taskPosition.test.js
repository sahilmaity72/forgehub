import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  POSITION_GAP,
  needsRebalance,
  positionForIndex,
  rebalancedPositions,
} from "../utils/taskPosition.js";

describe("positionForIndex", () => {
  it("returns POSITION_GAP for an empty column", () => {
    assert.equal(positionForIndex([], 0), POSITION_GAP);
    assert.equal(positionForIndex([], 5), POSITION_GAP);
  });

  it("inserts at index 0 by halving the first position", () => {
    assert.equal(positionForIndex([1000, 2000, 3000], 0), 500);
  });

  it("inserts at or past the end by adding POSITION_GAP", () => {
    assert.equal(positionForIndex([1000, 2000], 2), 3000);
    assert.equal(positionForIndex([1000, 2000], 99), 3000);
  });

  it("inserts in the middle using the midpoint of neighbours", () => {
    assert.equal(positionForIndex([1000, 2000, 3000], 1), 1500);
    assert.equal(positionForIndex([1000, 2000, 3000], 2), 2500);
  });

  it("clamps negative indexes to 0", () => {
    assert.equal(positionForIndex([1000, 2000], -3), 500);
  });
});

describe("needsRebalance", () => {
  it("returns false for empty or well-spaced lists", () => {
    assert.equal(needsRebalance([]), false);
    assert.equal(needsRebalance([1000, 2000, 3000]), false);
    assert.equal(needsRebalance([1, 2, 3]), false);
  });

  it("returns true when first position is closer than MIN_GAP to 0", () => {
    assert.equal(needsRebalance([0.5, 1000]), true);
  });

  it("returns true when two neighbours are closer than MIN_GAP", () => {
    assert.equal(needsRebalance([1000, 1000.5, 2000]), true);
  });
});

describe("rebalancedPositions", () => {
  it("returns evenly spaced positions starting at POSITION_GAP", () => {
    assert.deepEqual(rebalancedPositions(0), []);
    assert.deepEqual(rebalancedPositions(3), [1000, 2000, 3000]);
  });
});
