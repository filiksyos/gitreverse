import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../app/api/coderabbit/route.ts";

test("CodeRabbit restores the original destination exactly at the ten-hour cutoff", (t) => {
  const original = "https://coderabbit.link/filiksyos-destaw";
  const review = "https://coderabbit.link/hPCDH0Q";
  const starts = Date.parse("2026-11-30T17:10:00Z");
  const ends = Date.parse("2026-12-01T03:10:00Z");
  assert.equal(ends - starts, 10 * 60 * 60 * 1000);
  for (const [when, expected] of [
    [starts - 1, original],
    [starts, review],
    [ends - 1, review],
    [ends, original],
    [ends + 90 * 86_400_000, original],
  ]) {
    const clock = t.mock.method(Date, "now", () => when);
    try {
      const result = GET();
      assert.equal(result.status, 302);
      assert.equal(result.headers.get("location"), expected);
      assert.match(result.headers.get("cache-control"), /\bno-store\b/);
    } finally {
      clock.mock.restore();
    }
  }
});
