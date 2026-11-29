import { test } from "node:test";
import assert from "node:assert/strict";
import { appNavigation, isNavItemActive, visitorNavigation, visitorLogin } from "../src/config/navigation.ts";

const labels = (role: keyof typeof appNavigation) => appNavigation[role].map((i) => i.label);

test("menus per role follow the spec", () => {
  assert.deepEqual(labels("client"), ["My orders", "Request a mechanic", "Settings"]);
  assert.deepEqual(labels("mechanic"), ["Dashboard", "My jobs", "Job history", "Settings"]);
  assert.deepEqual(labels("admin"), ["Dashboard", "Requests", "Mechanics", "Users", "SMS logs", "Settings"]);
  assert.deepEqual(
    [...visitorNavigation, visitorLogin].map((i) => i.label),
    ["Services", "Request a mechanic", "Log in"],
  );
});

test("section home items only match exactly", () => {
  const [dashboard, requests] = appNavigation.admin;
  assert.equal(isNavItemActive(dashboard, "/admin"), true);
  assert.equal(isNavItemActive(dashboard, "/admin/requests"), false);
  assert.equal(isNavItemActive(requests, "/admin/requests"), true);
  assert.equal(isNavItemActive(requests, "/admin/requests/123"), true);
  assert.equal(isNavItemActive(requests, "/admin/requestsx"), false);
});
