import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isClosed, isStatus, matchesFilter, parseStatusFilter, statusesFor } from "../lib/status.ts";

describe("status filters", () => {
  it("treats active as open plus in progress", () => {
    assert.deepEqual(statusesFor("active"), ["open", "in_progress"]);
    assert.equal(matchesFilter("in_progress", "active"), true);
    assert.equal(matchesFilter("done", "active"), false);
  });

  it("lets everything through for all, and one status otherwise", () => {
    assert.equal(statusesFor("all").length, 4);
    assert.deepEqual(statusesFor("done"), ["done"]);
    assert.equal(matchesFilter("dropped", "in_progress"), false);
  });

  it("parses filters with a fallback", () => {
    assert.equal(parseStatusFilter("in_progress"), "in_progress");
    assert.equal(parseStatusFilter("bogus"), "active");
    assert.equal(parseStatusFilter(undefined, "all"), "all");
  });

  it("knows statuses and which are closed", () => {
    assert.equal(isStatus("in_progress"), true);
    assert.equal(isStatus("active"), false);
    assert.equal(isClosed("done"), true);
    assert.equal(isClosed("in_progress"), false);
  });
});
