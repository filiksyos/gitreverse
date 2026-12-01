import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../app/api/coderabbit/route.ts";

test("CodeRabbit always uses the tracked review link, independent of the old test window", (t) => {
  for (const when of ["2026-11-30T17:00:00Z", "2026-11-30T18:00:00Z", "2026-12-01T03:10:00Z", "2027-01-01T00:00:00Z"]) {
    const clock = t.mock.method(Date, "now", () => Date.parse(when));
    try {
      const result = GET();
      assert.equal(result.status, 302);
      assert.equal(result.headers.get("location"), "https://coderabbit.link/hPCDH0Q");
      assert.match(result.headers.get("cache-control"), /\bno-store\b/);
    } finally {
      clock.mock.restore();
    }
  }
});
