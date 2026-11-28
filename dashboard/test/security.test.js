import assert from "node:assert/strict";
import test from "node:test";
import { safeHttpsUrl } from "../src/security.js";

test("accepts and canonicalizes absolute HTTPS URLs", () => {
  assert.equal(safeHttpsUrl(" https://example.com/evidence?q=1 "), "https://example.com/evidence?q=1");
});

test("rejects non-HTTPS and script-capable URL schemes", () => {
  for (const value of [
    "http://example.com/evidence",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "/relative/path",
    "not a URL",
  ]) {
    assert.equal(safeHttpsUrl(value), null, `expected ${value} to be rejected`);
  }
});

test("rejects credential-bearing HTTPS URLs", () => {
  assert.equal(safeHttpsUrl("https://name:password@example.com/evidence"), null);
});
