import { test, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { collectNews } from "../api/_lib/news/collect.js";

afterEach(() => mock.restoreAll());

const rss = `<rss version="2.0"><channel><item><title>Java news</title><link>https://a.com/1</link><pubDate>Tue, 22 Dec 2026 00:00:00 GMT</pubDate></item></channel></rss>`;
const respond = (status, body) => new Response(body, { status });

test("one source being down does not stop the others", async () => {
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async (url) => {
    if (String(url).includes("infoq")) return respond(403, "blocked");
    if (String(url).includes("api.github.com")) return respond(200, "[]");
    if (String(url).includes("algolia")) return respond(200, '{"hits":[]}');
    return respond(200, rss);
  });
  const { items, failedSources } = await collectNews(new Date("2026-12-23T04:00:00Z"));
  assert.deepEqual(failedSources, ["infoq"]);
  assert.equal(items.length, 3);
});

test("all sources down is an error, not an empty day", async () => {
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async () => respond(403, ""));
  await assert.rejects(collectNews(), /No news source/);
});
