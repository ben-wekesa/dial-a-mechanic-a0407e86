import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { site } from "../src/config/site.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const files = {
  "index.html": read("index.html"),
  "public/sitemap.xml": read("public/sitemap.xml"),
  "public/robots.txt": read("public/robots.txt"),
  "src/hooks/useSEO.tsx": read("src/hooks/useSEO.tsx"),
  "src/pages/Index.tsx": read("src/pages/Index.tsx"),
};

test("site URL is the confirmed one", () => {
  assert.equal(site.url, "https://dialamechanic.vercel.app");
});

test("no invented ratings, reviews, old domain or social accounts", () => {
  const banned = [
    /aggregateRating/i,
    /"review"/i,
    /reviewCount|ratingValue/i,
    /call-a-mechanic/i,
    /Call A Mechanic/i,
    /CallAMechanic/i,
    /facebook\.com|instagram\.com|twitter\.com/i,
    /twitter:(site|creator)/i,
    /30[- ]min/i,
    /5-Star|testimonial/i,
  ];
  for (const [name, text] of Object.entries(files)) {
    for (const pattern of banned) {
      assert.doesNotMatch(text, pattern, `${name} matches ${pattern}`);
    }
  }
});

test("sitemap and robots point at site.url", () => {
  const locs = [...files["public/sitemap.xml"].matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 0);
  for (const loc of locs) assert.ok(loc.startsWith(`${site.url}/`), loc);
  assert.match(files["public/robots.txt"], new RegExp(`^Sitemap: ${site.url}/sitemap\\.xml$`, "m"));
});

test("index.html structured data is valid JSON once placeholders are filled", () => {
  const match = files["index.html"].match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match);
  const filled = match[1].replace(/%SITE_[A-Z_]+%/g, "x");
  const data = JSON.parse(filled);
  const business = data["@graph"].find((node: { "@id"?: string }) => node["@id"]?.endsWith("#business"));
  assert.ok(business);
  assert.equal(business.sameAs, undefined);
  assert.equal(business.aggregateRating, undefined);
});

test("landing page has no hard-coded phone numbers or hex colours", () => {
  const landing = files["src/pages/Index.tsx"];
  assert.doesNotMatch(landing, /254\s?7\d{2}/);
  assert.doesNotMatch(landing, /#[0-9a-fA-F]{3,6}\b/);
});
