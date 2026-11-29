import { test } from "node:test";
import assert from "node:assert/strict";
import { canAccessPath, getRoleHome, getShellRole, isClientRoles } from "../src/lib/roles.ts";

test("getRoleHome picks the home for each role", () => {
  assert.equal(getRoleHome(["admin"]), "/admin");
  assert.equal(getRoleHome(["mechanic"]), "/mechanic");
  assert.equal(getRoleHome(["client"]), "/orders");
  assert.equal(getRoleHome([]), "/orders");
});

test("admin wins over mechanic, mechanic over client", () => {
  assert.equal(getRoleHome(["mechanic", "admin"]), "/admin");
  assert.equal(getRoleHome(["client", "mechanic"]), "/mechanic");
  assert.equal(getShellRole(["client", "admin"]), "admin");
});

test("a client is neither admin nor mechanic", () => {
  assert.equal(isClientRoles(["client"]), true);
  assert.equal(isClientRoles([]), true);
  assert.equal(isClientRoles(["client", "mechanic"]), false);
  assert.equal(isClientRoles(["admin"]), false);
});

test("canAccessPath: admin and mechanic sections", () => {
  assert.equal(canAccessPath("/admin/requests", ["admin"]), true);
  assert.equal(canAccessPath("/admin", ["mechanic"]), false);
  assert.equal(canAccessPath("/mechanic/jobs", ["mechanic"]), true);
  assert.equal(canAccessPath("/mechanic", ["admin"]), false);
  assert.equal(canAccessPath("/mechanic", ["admin", "mechanic"]), true);
  // prefix must be a whole segment
  assert.equal(canAccessPath("/administrator", ["client"]), true);
});

test("canAccessPath: client-only pages", () => {
  for (const path of ["/orders", "/request", "/settings", "/request?service=emergency"]) {
    assert.equal(canAccessPath(path, ["client"]), true, path);
    assert.equal(canAccessPath(path, ["admin"]), false, path);
    assert.equal(canAccessPath(path, ["mechanic", "client"]), false, path);
  }
});

test("canAccessPath: landing and login are never a redirect target", () => {
  assert.equal(canAccessPath("/", ["client"]), false);
  assert.equal(canAccessPath("/login", ["admin"]), false);
  assert.equal(canAccessPath("/#services", ["client"]), false);
});
