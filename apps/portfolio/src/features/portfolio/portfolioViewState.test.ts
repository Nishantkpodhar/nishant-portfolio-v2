import assert from "node:assert/strict";
import test from "node:test";

import { getPortfolioViewState } from "./portfolioViewState";

test("selects loading, error, empty, and content UI states", () => {
  assert.equal(getPortfolioViewState(undefined, true, false), "loading");
  assert.equal(getPortfolioViewState(undefined, false, false), "loading");
  assert.equal(getPortfolioViewState(null, false, false), "empty");
  assert.equal(getPortfolioViewState(null, false, true), "error");
});
