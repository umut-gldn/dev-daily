import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { XMLParser } from "fast-xml-parser";
import digestHandler from "../api/digest.js";
import rssHandler from "../api/rss.js";
import { saveDigest } from "../api/_lib/news/digestStore.js";
import { clearMemoryStorage } from "../api/_lib/storage.js";

const text = (title) => ({ title, summary: "A & B < C", why: "", body: "", changes: [] });
const day = (date) => ({
  date,
  overview: null,
  top: [
    { id: `w-${date}`, title: "Written", url: "https://a.com/1", sourceLabel: "A", publishedAt: "2026-12-20T00:00:00Z", content: { tr: text("Türkçe <T>"), en: text("English") } },
    { id: `n-${date}`, title: "No text", url: "https://a.com/2?a=1&b=2", sourceLabel: "A", publishedAt: "2026-12-20T00:00:00Z", content: null },
  ],
  others: [],
});

const request = async (handler, query = {}) => {
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; },
  };
  await handler({ method: "GET", query, headers: { host: "devdaily.test" } }, res);
  return res;
};

beforeEach(async () => {
  clearMemoryStorage();
  for (const date of ["2026-12-21", "2026-12-23", "2026-12-22"]) await saveDigest(day(date));
});

test("the home page gets the newest day, arrows go one day at a time", async () => {
  const latest = await request(digestHandler);
  assert.deepEqual([latest.body.digest.date, latest.body.previousDate, latest.body.nextDate], ["2026-12-23", "2026-12-22", null]);
  const middle = await request(digestHandler, { date: "2026-12-22" });
  assert.deepEqual([middle.body.previousDate, middle.body.nextDate], ["2026-12-21", "2026-12-23"]);
});

test("unknown and invalid days are not cached as real answers", async () => {
  const missing = await request(digestHandler, { date: "2020-01-01" });
  assert.equal(missing.code, 404);
  assert.equal(missing.headers["Cache-Control"], undefined);
  assert.equal((await request(digestHandler, { date: "../x" })).code, 400);
  assert.equal((await request(digestHandler, { date: ["2026-12-22", "x"] })).code, 400);
  clearMemoryStorage();
  assert.equal((await request(digestHandler)).code, 404, "before the first morning");
});

test("RSS is valid XML and links to the detail page only when there is one", async () => {
  const { body } = await request(rssHandler);
  const items = new XMLParser().parse(body).rss.channel.item;
  assert.equal(items.length, 6);
  assert.equal(items[0].title, "Türkçe <T>");
  assert.equal(items[0].link, "http://devdaily.test/haber/2026-12-23/w-2026-12-23");
  assert.equal(items[1].link, "https://a.com/2?a=1&b=2");
  assert.match((await request(rssHandler, { lang: "en" })).body, /English/);
  clearMemoryStorage();
  assert.equal((await request(rssHandler)).code, 200, "empty feed before the first morning");
});

test("RSS links use the production address, not what the visitor sends", async () => {
  process.env.VERCEL_PROJECT_PRODUCTION_URL = "real.example";
  const { body } = await request(rssHandler);
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  assert.match(body, /https:\/\/real\.example\/haber/);
  assert.doesNotMatch(body, /devdaily\.test/);
});
