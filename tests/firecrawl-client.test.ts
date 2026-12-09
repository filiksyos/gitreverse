import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { scrapeWebsite } from "../lib/firecrawl-client";

function stubFirecrawl(t: TestContext, handler: typeof fetch) {
  const originalKey = process.env.FIRECRAWL_API_KEY;
  process.env.FIRECRAWL_API_KEY = "fc-test";
  t.mock.method(globalThis, "fetch", handler);
  t.after(() => {
    if (originalKey === undefined) delete process.env.FIRECRAWL_API_KEY;
    else process.env.FIRECRAWL_API_KEY = originalKey;
  });
}

test("uses Firecrawl v2 and preserves the website evidence contract", async (t) => {
  const url = "https://example.com/";
  const branding = { colors: { primary: "#123456" } };
  stubFirecrawl(t, async (input, init) => {
    assert.equal(input, "https://api.firecrawl.dev/v2/scrape");
    assert.equal(init?.method, "POST");
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer fc-test");
    assert.deepEqual(JSON.parse(String(init?.body)), {
      url,
      formats: ["branding", "markdown"],
      onlyMainContent: true,
    });
    return Response.json({
      success: true,
      data: {
        branding,
        markdown: "  # Example  ",
        metadata: { title: "Example", sourceURL: url },
      },
    });
  });
  assert.deepEqual(await scrapeWebsite(url), {
    branding,
    markdown: "# Example",
    title: "Example",
    sourceUrl: url,
  });
});

test("surfaces a provider error instead of treating it as website evidence", async (t) => {
  stubFirecrawl(t, async () =>
    Response.json({ success: false, error: "Rate limit exceeded" }, { status: 429 }),
  );
  await assert.rejects(scrapeWebsite("https://example.com/"), /Rate limit exceeded/);
});
