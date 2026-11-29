import { test } from "node:test";
import assert from "node:assert/strict";
import { Constants } from "../src/integrations/supabase/types.ts";
import {
  SERVICE_TYPES,
  parseServiceParam,
  serviceTypeLabel,
} from "../src/components/services/serviceTypes.ts";

test("service types match the database enum", () => {
  assert.deepEqual([...SERVICE_TYPES].sort(), [...Constants.public.Enums.service_type].sort());
});

test("service links accept enum values and the old short names", () => {
  assert.equal(parseServiceParam("repair_at_home"), "repair_at_home");
  assert.equal(parseServiceParam("emergency"), "emergency_rescue");
  assert.equal(parseServiceParam("home-repair"), "repair_at_home");
  assert.equal(parseServiceParam("home"), "repair_at_home");
  assert.equal(parseServiceParam("regular-service"), "normal_service");
  assert.equal(parseServiceParam("body-paint"), null);
  assert.equal(parseServiceParam(null), null);
});

test("service labels are human readable", () => {
  assert.equal(serviceTypeLabel("emergency_rescue"), "Emergency rescue");
  assert.equal(serviceTypeLabel("something_new"), "Something new");
  assert.equal(serviceTypeLabel(null), "Service");
});
