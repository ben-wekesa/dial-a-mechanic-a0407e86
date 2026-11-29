import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canEditPrice,
  currentJob,
  historyTotals,
  nextJobAction,
  todaysJobs,
  type JobLike,
} from "../src/components/mechanic/jobLogic.ts";

const job = (over: Partial<JobLike>): JobLike => ({
  id: "x",
  status: "assigned",
  payment_status: "unpaid",
  created_at: "2026-11-30T08:00:00",
  started_at: null,
  completed_at: null,
  final_cost: null,
  estimated_cost: null,
  ...over,
});

test("mechanic actions follow the database guard", () => {
  assert.equal(nextJobAction({ status: "assigned" }), "start");
  assert.equal(nextJobAction({ status: "approved" }), "start");
  assert.equal(nextJobAction({ status: "in_progress" }), "complete");
  assert.equal(nextJobAction({ status: "completed" }), null);
  assert.equal(nextJobAction({ status: "cancelled" }), null);
  assert.equal(nextJobAction({ status: "pending" }), null);
});

test("price is locked once paid", () => {
  assert.equal(canEditPrice({ payment_status: "unpaid" }), true);
  assert.equal(canEditPrice({ payment_status: "pending" }), true);
  assert.equal(canEditPrice({ payment_status: "paid" }), false);
});

test("current job: in progress first, else oldest assigned", () => {
  const a = job({ id: "a", status: "assigned", created_at: "2026-11-30T09:00:00" });
  const b = job({ id: "b", status: "assigned", created_at: "2026-11-30T07:00:00" });
  const c = job({ id: "c", status: "in_progress", started_at: "2026-11-30T10:00:00" });
  assert.equal(currentJob([a, b, c])?.id, "c");
  assert.equal(currentJob([a, b])?.id, "b");
  assert.equal(currentJob([job({ status: "completed" })]), null);
  assert.equal(currentJob([]), null);
});

test("today's jobs: active plus finished today", () => {
  const now = new Date(2026, 10, 30, 15);
  const list = [
    job({ id: "active", status: "assigned" }),
    job({ id: "today", status: "completed", completed_at: new Date(2026, 10, 30, 9).toISOString() }),
    job({ id: "old", status: "completed", completed_at: new Date(2026, 10, 29, 9).toISOString() }),
  ];
  assert.deepEqual(todaysJobs(list, now).map((j) => j.id).sort(), ["active", "today"]);
});

test("history totals", () => {
  const totals = historyTotals([
    job({ status: "completed", payment_status: "paid", final_cost: 1500, estimated_cost: 1000 }),
    job({ status: "completed", payment_status: "pending", estimated_cost: 800 }),
    job({ status: "cancelled", estimated_cost: 999 }),
    job({ status: "in_progress", estimated_cost: 400 }),
  ]);
  assert.deepEqual(totals, { completed: 2, cancelled: 1, billed: 2300, paid: 1500 });
});
