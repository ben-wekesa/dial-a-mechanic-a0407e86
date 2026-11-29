import { test } from "node:test";
import assert from "node:assert/strict";
import {
  REQUEST_DRAFT_KEY,
  clearRequestDraft,
  emptyRequestForm,
  isPlausiblePhone,
  loadRequestDraft,
  saveRequestDraft,
  toRequestInsert,
  validateRequestForm,
} from "../src/components/services/requestForm.ts";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const filled = () => ({
  ...emptyRequestForm("repair_at_home"),
  carMake: "Toyota",
  carYear: "2015",
  licensePlate: "kcb 123a",
  location: "Westlands, Nairobi",
  lat: -1.26,
  lng: 36.8,
  name: "Test Client",
  phone: "0712 345 678",
  email: "client@example.test",
  description: "Will not start",
});

test("draft round-trips through storage and clears", () => {
  const storage = memoryStorage();
  saveRequestDraft(filled(), storage);
  assert.deepEqual(loadRequestDraft(storage), filled());
  clearRequestDraft(storage);
  assert.equal(loadRequestDraft(storage), null);
});

test("unreadable or foreign drafts are ignored", () => {
  const storage = memoryStorage();
  storage.setItem(REQUEST_DRAFT_KEY, "{not json");
  assert.equal(loadRequestDraft(storage), null);
  storage.setItem(REQUEST_DRAFT_KEY, JSON.stringify({ version: 99, values: filled() }));
  assert.equal(loadRequestDraft(storage), null);
  assert.equal(loadRequestDraft(null), null);
});

test("draft with a bad service type or half coordinates is repaired", () => {
  const storage = memoryStorage();
  storage.setItem(
    REQUEST_DRAFT_KEY,
    JSON.stringify({ version: 1, values: { ...filled(), serviceType: "body-paint", lng: "x", name: 42 } }),
  );
  const draft = loadRequestDraft(storage)!;
  assert.equal(draft.serviceType, "normal_service");
  assert.equal(draft.lat, null);
  assert.equal(draft.lng, null);
  assert.equal(draft.name, "");
});

test("phone numbers: any plausible number, not only Kenyan", () => {
  for (const ok of ["0712345678", "0712 345 678", "+254 712 345 678", "254712345678", "+44 20 7946 0958"]) {
    assert.ok(isPlausiblePhone(ok), ok);
  }
  for (const bad of ["", "12345", "phone", "07123456789012345"]) {
    assert.ok(!isPlausiblePhone(bad), bad);
  }
});

test("validation reports missing and malformed fields", () => {
  const errors = validateRequestForm(emptyRequestForm(), new Date("2026-11-29"));
  assert.deepEqual(Object.keys(errors).sort(), ["email", "location", "name", "phone"]);
  assert.deepEqual(validateRequestForm(filled(), new Date("2026-11-29")), {});
  const bad = validateRequestForm({ ...filled(), email: "nope", carYear: "2050" }, new Date("2026-11-29"));
  assert.ok(bad.email);
  assert.match(bad.carYear!, /1950 and 2027/);
});

test("insert holds only the client's own fields", () => {
  const insert = toRequestInsert(filled());
  assert.deepEqual(insert, {
    service_type: "repair_at_home",
    client_name: "Test Client",
    client_email: "client@example.test",
    client_phone: "0712 345 678",
    car_make: "Toyota",
    car_model: null,
    car_year: 2015,
    license_plate: "KCB 123A",
    location_address: "Westlands, Nairobi",
    location_lat: -1.26,
    location_lng: 36.8,
    problem_description: "Will not start",
  });
  for (const forbidden of ["status", "payment_status", "mechanic_id", "estimated_cost", "final_cost", "client_id"]) {
    assert.ok(!(forbidden in insert), forbidden);
  }
});
