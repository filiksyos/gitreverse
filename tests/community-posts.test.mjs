import assert from "node:assert/strict";
import test from "node:test";
import { communityPosts, embedSource } from "../lib/community-posts.ts";

test("the launch, Marc Kaz and Better Stack lead the feed; all originals are unique", () => {
  assert.deepEqual(communityPosts.slice(0, 3).map(p => p.id), ["launch", "marc-kaz", "better-stack"]);
  assert.equal(new Set(communityPosts.map(p => p.id)).size, communityPosts.length);
  assert.equal(new Set(communityPosts.map(p => p.url)).size, communityPosts.length);
  const domains = { X: "x.com", Instagram: "www.instagram.com", YouTube: "www.youtube.com", LinkedIn: "www.linkedin.com", GitHub: "github.com" };
  for (const post of communityPosts) {
    const link = new URL(post.url);
    assert.equal(link.protocol, "https:");
    assert.equal(link.hostname, domains[post.platform]);
    if (post.embed) assert.ok(embedSource(post.embed));
  }
});
test("embed sources use fixed trusted hosts and reject malformed IDs", () => {
  assert.equal(new URL(embedSource({ kind: "x", id: "2039364035494215847" })).hostname, "platform.twitter.com");
  assert.equal(embedSource({ kind: "youtube", id: "ohswEFr4LVU" }), "https://www.youtube-nocookie.com/embed/ohswEFr4LVU");
  assert.equal(embedSource({ kind: "instagram", id: "DWoZspWDo6F" }), "https://www.instagram.com/reel/DWoZspWDo6F/embed/");
  for (const kind of ["x", "youtube", "youtubeShort", "instagram"]) assert.equal(embedSource({ kind, id: "../evil?x" }), null);
});
