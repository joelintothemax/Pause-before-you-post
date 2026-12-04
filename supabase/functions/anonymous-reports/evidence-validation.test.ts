import { evidenceMetadataMatches } from "./evidence-validation.ts";

function assertEquals(actual: unknown, expected: unknown): void {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, received ${String(actual)}`);
  }
}

Deno.test("accepts matching evidence size and MIME type", () => {
  assertEquals(evidenceMetadataMatches(2048, "image/jpeg", 2048, "image/jpeg"), true);
});

Deno.test("compares MIME types without case sensitivity", () => {
  assertEquals(evidenceMetadataMatches(2048, "IMAGE/JPEG", 2048, "image/jpeg"), true);
});

Deno.test("rejects a size mismatch", () => {
  assertEquals(evidenceMetadataMatches(2048, "image/jpeg", 2047, "image/jpeg"), false);
});

Deno.test("rejects a MIME type mismatch or missing metadata", () => {
  assertEquals(evidenceMetadataMatches(2048, "image/jpeg", 2048, "image/png"), false);
  assertEquals(evidenceMetadataMatches(2048, "image/jpeg", 2048, undefined), false);
});
