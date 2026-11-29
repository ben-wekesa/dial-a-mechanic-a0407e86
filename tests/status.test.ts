import { test } from "node:test";
import assert from "node:assert/strict";
import {
  amountDue,
  getStatusConfig,
  paymentStatusConfig,
  requestStatusConfig,
  statusToneDotClass,
} from "../src/lib/status.ts";

test("request status tones follow the spec", () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(requestStatusConfig).map(([k, v]) => [k, v.tone])),
    {
      pending: "warning",
      approved: "info",
      assigned: "info",
      in_progress: "primary",
      completed: "success",
      cancelled: "destructive",
    },
  );
});

test("payment status tones follow the spec", () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(paymentStatusConfig).map(([k, v]) => [k, v.tone])),
    { unpaid: "muted", pending: "warning", paid: "success" },
  );
});

test("every tone maps to a theme-token dot class", () => {
  for (const cls of Object.values(statusToneDotClass)) {
    assert.match(cls, /^bg-(warning|info|primary|success|destructive|muted-foreground)$/);
  }
});

test("unknown statuses fall back to a neutral humanized label", () => {
  assert.deepEqual(getStatusConfig("request", "on_hold"), { label: "On hold", tone: "muted" });
  assert.deepEqual(getStatusConfig("payment", null), { label: "Unknown", tone: "muted" });
  // no prototype keys
  assert.equal(getStatusConfig("request", "toString").tone, "muted");
  assert.equal(getStatusConfig("payment", "pending").label, "Payment pending");
});

test("amountDue prefers final cost over the estimate", () => {
  assert.equal(amountDue({ final_cost: 2500, estimated_cost: 2000 }), 2500);
  assert.equal(amountDue({ final_cost: null, estimated_cost: 2000 }), 2000);
  assert.equal(amountDue({ final_cost: 0, estimated_cost: 2000 }), 0);
  assert.equal(amountDue({ final_cost: null, estimated_cost: null }), null);
});
