import { test } from "node:test";
import assert from "node:assert/strict";
import {
  actionNeeded,
  areaOf,
  carLabel,
  computeAdminKpis,
  filterRequests,
  formatKES,
  parsePrice,
  pricePrefill,
  requestSummary,
  startOfWeekMonday,
  type RequestLike,
} from "../src/components/admin/requestLogic.ts";

const base: RequestLike = {
  id: "abcdef12-0000-0000-0000-000000000000",
  status: "pending",
  payment_status: "unpaid",
  created_at: "2026-11-30T08:00:00",
  completed_at: null,
  estimated_cost: null,
  final_cost: null,
  client_name: "Test Client",
  car_make: "Toyota",
  car_model: "Axio",
  car_year: 2015,
  license_plate: "KAA 000A",
  location_address: "Westlands, Nairobi",
  client_phone: "0700000000",
};
const r = (over: Partial<RequestLike>): RequestLike => ({ ...base, ...over });

test("formatKES formats whole shillings and cents", () => {
  assert.equal(formatKES(1500), "KES 1,500");
  assert.equal(formatKES(0), "KES 0");
  assert.equal(formatKES(99.5), "KES 99.50");
  assert.equal(formatKES(null), "KES -");
});

test("row summary is name, car, area", () => {
  assert.equal(requestSummary(base), "Test Client · 2015 Toyota Axio · Westlands");
  assert.equal(requestSummary(r({ car_make: null, car_model: null, car_year: null, location_address: "" })), "Test Client · No location");
  assert.equal(carLabel(r({ car_make: null, car_model: null, car_year: null })), "Vehicle not given");
  assert.equal(areaOf("  Kilimani ,Nairobi"), "Kilimani");
});

test("week starts on Monday", () => {
  // Sunday 6 Dec 2026 -> Monday 30 Nov 2026
  const monday = startOfWeekMonday(new Date(2026, 11, 6, 15, 0));
  assert.equal(monday.getDay(), 1);
  assert.equal(monday.getDate(), 30);
  assert.equal(monday.getHours(), 0);
  // A Monday maps to itself
  assert.equal(startOfWeekMonday(new Date(2026, 10, 30, 9)).getDate(), 30);
});

test("KPIs come only from the data", () => {
  const now = new Date(2026, 11, 2, 12, 0); // Wed 2 Dec 2026
  const iso = (d: Date) => d.toISOString();
  const requests = [
    r({ status: "pending" }),
    r({ status: "approved" }),
    r({ status: "assigned" }),
    r({ status: "in_progress" }),
    // completed today, paid, final cost wins over estimate
    r({ status: "completed", completed_at: iso(new Date(2026, 11, 2, 9)), payment_status: "paid", estimated_cost: 1000, final_cost: 1200 }),
    // completed Monday, paid, estimate only
    r({ status: "completed", completed_at: iso(new Date(2026, 10, 30, 9)), payment_status: "paid", estimated_cost: 800 }),
    // completed last week, paid: not this week
    r({ status: "completed", completed_at: iso(new Date(2026, 10, 29, 23)), payment_status: "paid", final_cost: 5000 }),
    // completed today, payment submitted but not confirmed
    r({ status: "completed", completed_at: iso(new Date(2026, 11, 2, 8)), payment_status: "pending", final_cost: 700 }),
    r({ status: "cancelled", payment_status: "pending" }),
  ];
  assert.deepEqual(computeAdminKpis(requests, now), {
    waiting: 2,
    onTheRoad: 2,
    completedToday: 2,
    paidThisWeek: 2000,
    paymentsToConfirm: 1,
  });
  assert.deepEqual(computeAdminKpis([], now), {
    waiting: 0,
    onTheRoad: 0,
    completedToday: 0,
    paidThisWeek: 0,
    paymentsToConfirm: 0,
  });
});

test("action needed per state", () => {
  assert.equal(actionNeeded({ status: "pending", payment_status: "unpaid" }), "Approve");
  assert.equal(actionNeeded({ status: "approved", payment_status: "unpaid" }), "Assign a mechanic");
  assert.equal(actionNeeded({ status: "completed", payment_status: "pending" }), "Confirm payment");
  assert.equal(actionNeeded({ status: "completed", payment_status: "paid" }), null);
  assert.equal(actionNeeded({ status: "cancelled", payment_status: "pending" }), null);
  assert.equal(actionNeeded({ status: "in_progress", payment_status: "unpaid" }), null);
});

test("filters: status, active, payment and search", () => {
  const list = [
    r({ id: "11111111-a", status: "pending", client_name: "Amina" }),
    r({ id: "22222222-b", status: "in_progress", client_name: "Brian", license_plate: "KCD 123X" }),
    r({ id: "33333333-c", status: "completed", payment_status: "pending", client_name: "Chao" }),
    r({ id: "44444444-d", status: "cancelled", client_name: "Dee" }),
  ];
  const f = (status: string, payment = "all", query = "") =>
    filterRequests(list, { status: status as never, payment: payment as never, query }).map((x) => x.client_name);
  assert.deepEqual(f("all"), ["Amina", "Brian", "Chao", "Dee"]);
  assert.deepEqual(f("active"), ["Amina", "Brian"]);
  assert.deepEqual(f("completed"), ["Chao"]);
  assert.deepEqual(f("all", "pending"), ["Chao"]);
  assert.deepEqual(f("all", "all", "kcd"), ["Brian"]);
  assert.deepEqual(f("all", "all", "3333"), ["Chao"]);
  assert.deepEqual(f("all", "all", "  "), ["Amina", "Brian", "Chao", "Dee"]);
});

test("price parsing: KES, zero or more", () => {
  assert.deepEqual(parsePrice("2500"), { ok: true, value: 2500 });
  assert.deepEqual(parsePrice("2,500"), { ok: true, value: 2500 });
  assert.deepEqual(parsePrice(" KES 1 200.50 "), { ok: true, value: 1200.5 });
  assert.deepEqual(parsePrice("0"), { ok: true, value: 0 });
  assert.equal(parsePrice("").ok, false);
  assert.equal(parsePrice("-5").ok, false);
  assert.equal(parsePrice("abc").ok, false);
  assert.equal(parsePrice("1.234").ok, false);
});

test("price prefill uses final cost, then estimate", () => {
  assert.equal(pricePrefill({ final_cost: 900, estimated_cost: 1000 }), "900");
  assert.equal(pricePrefill({ final_cost: null, estimated_cost: 1000 }), "1000");
  assert.equal(pricePrefill({ final_cost: null, estimated_cost: null }), "");
});
