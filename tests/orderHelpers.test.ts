import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LOCATION_MAX_AGE_MS,
  formatKES,
  isLiveStatus,
  isLocationFresh,
  progressStepIndex,
} from "../src/components/orders/orderHelpers.ts";

const now = Date.parse("2026-11-29T12:00:00Z");
const at = (msAgo: number) => new Date(now - msAgo).toISOString();

test("mechanic location shows only when updated less than 5 minutes ago", () => {
  assert.equal(LOCATION_MAX_AGE_MS, 300_000);
  assert.equal(isLocationFresh({ updated_at: at(60_000), is_tracking: true }, now), true);
  assert.equal(isLocationFresh({ updated_at: at(299_000), is_tracking: null }, now), true);
  assert.equal(isLocationFresh({ updated_at: at(300_000), is_tracking: true }, now), false);
  assert.equal(isLocationFresh({ updated_at: at(3_600_000), is_tracking: true }, now), false);
});

test("stopped tracking, missing or broken locations are not shown", () => {
  assert.equal(isLocationFresh({ updated_at: at(1000), is_tracking: false }, now), false);
  assert.equal(isLocationFresh(null, now), false);
  assert.equal(isLocationFresh({ updated_at: "not a date" }, now), false);
});

test("progress steps follow the request flow", () => {
  assert.equal(progressStepIndex("pending"), 0);
  assert.equal(progressStepIndex("in_progress"), 3);
  assert.equal(progressStepIndex("completed"), 4);
  assert.equal(progressStepIndex("cancelled"), -1);
  assert.ok(isLiveStatus("assigned") && isLiveStatus("in_progress") && !isLiveStatus("completed"));
});

test("amounts are shown in whole shillings", () => {
  assert.equal(formatKES(1500), "KES 1,500");
  assert.equal(formatKES(250000.4), "KES 250,000");
  assert.equal(formatKES(0), "KES 0");
});
