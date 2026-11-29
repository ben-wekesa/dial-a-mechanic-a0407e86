import { test } from "node:test";
import assert from "node:assert/strict";
import { friendlyAuthError } from "../src/components/auth/authErrors.ts";

test("common auth errors get plain messages", () => {
  assert.match(friendlyAuthError(new Error("Invalid login credentials"), "login"), /Wrong email or password/);
  assert.match(friendlyAuthError({ message: "Email not confirmed" }, "login"), /confirm your email/);
  assert.match(friendlyAuthError(new Error("User already registered"), "signup"), /already exists/);
});

test("unknown errors keep their message, empty ones get a fallback", () => {
  assert.equal(friendlyAuthError(new Error("Something odd"), "login"), "Something odd");
  assert.equal(friendlyAuthError(undefined, "signup"), "Could not create your account. Try again.");
});
