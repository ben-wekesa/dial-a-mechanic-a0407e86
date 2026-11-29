import { test } from "node:test";
import assert from "node:assert/strict";
import { site } from "../src/config/site.ts";

test("site constants match the spec", () => {
  assert.equal(site.name, "Dial-a-Mechanic");
  assert.equal(site.phone, "+254729219485");
  assert.equal(site.whatsapp, site.phone);
  assert.equal(site.phoneHref, "tel:+254729219485");
});

test("whatsapp link uses digits only and encodes text", () => {
  assert.equal(site.whatsappHref(), "https://wa.me/254729219485");
  assert.equal(site.whatsappHref("Hi, help"), "https://wa.me/254729219485?text=Hi%2C%20help");
});

test("M-Pesa account number is the first 8 chars of the order id, upper case", () => {
  assert.equal(site.mpesa.accountFor("ab12cd34-ef56-7890"), "AB12CD34");
});
