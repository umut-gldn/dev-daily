import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { XMLParser } from "fast-xml-parser";
import storyHandler from "../api/story.js";
import sitemapHandler from "../api/sitemap.js";
import questionsHandler from "../api/questions.js";
import questionsPageHandler from "../api/questions-page.js";
import { saveDigest, saveQuestion } from "../api/_lib/news/digestStore.js";
import { clearMemoryStorage } from "../api/_lib/storage.js";

const template = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const text = { title: 'Güvenlik </title><script>alert("1")</script>', summary: 'Özet "tırnak" $& ile', why: "Neden", body: "Gövde </script><img src=x>", changes: [{ label: "Gateway", text: "Düzeldi" }] };
const item = (id, content) => ({ id, category: "java", title: "Original", url: "https://a.com/?a=1&b=2", sourceLabel: "spring.io", publishedAt: "2026-12-20T00:00:00Z", content });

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
  mock.method(globalThis, "fetch", async () => new Response(template));
  await saveDigest({ date: "2026-12-23", overview: null, others: [], top: [item("written", { tr: text, en: text, facts: [] }), item("untouched", null)] });
});
afterEach(() => mock.restoreAll());

test("a shared story link carries its own title, summary and text", async () => {
  const { code, body, headers } = await request(storyHandler, { date: "2026-12-23", id: "written" });
  assert.equal(code, 200);
  assert.match(headers["Content-Type"], /text\/html/);
  assert.match(body, /<meta property="og:title" content="Güvenlik /);
  assert.match(body, /content="Özet &quot;tırnak&quot; \$&amp; ile"/);
  assert.match(body, /<link rel="canonical" href="http:\/\/devdaily\.test\/haber\/2026-12-23\/written"/);
  assert.match(body, /<h1>Güvenlik /);
  assert.match(body, /<dt>Gateway<\/dt><dd>Düzeldi<\/dd>/);
  assert.equal(body.match(/<title>/g).length, 1, "the home page title is replaced, not added to");
});

test("text from the news cannot add scripts to the page", async () => {
  const { body } = await request(storyHandler, { date: "2026-12-23", id: "written" });
  assert.doesNotMatch(body, /<script>alert/);
  assert.doesNotMatch(body, /<img src=x>/);
  const data = body.match(/id="initial-digest">([\s\S]*?)<\/script>/)[1];
  assert.equal(JSON.parse(data).digest.top[0].content.tr.body, text.body);
});

test("unknown stories, days and stories without a text answer 404 and are not cached", async () => {
  for (const query of [{ date: "2026-12-23", id: "x" }, { date: "2020-01-01", id: "written" }, { date: "2026-12-23", id: "untouched" }, {}]) {
    const { code, body, headers } = await request(storyHandler, query);
    assert.equal(code, 404);
    assert.match(body, /<div id="root"><\/div>/);
    assert.equal(headers["Cache-Control"], undefined);
  }
});

test("the sitemap lists the main pages and only stories that have a page", async () => {
  const { body } = await request(sitemapHandler);
  const urls = new XMLParser().parse(body).urlset.url.map((url) => url.loc);
  assert.deepEqual(urls, ["http://devdaily.test/", "http://devdaily.test/sorular", "http://devdaily.test/haber/2026-12-23/written"]);
  clearMemoryStorage();
  assert.equal((await request(sitemapHandler)).code, 200);
});

const question = (text, storyId) => {
  const part = { question: text, answer: "Cevap </script><b>x</b>", extra: "Ek", storyTitle: "Haber" };
  return { category: "data", storyId, tr: part, en: part };
};

test("the questions page can be read without JavaScript and is safe", async () => {
  await saveQuestion("2026-12-22", question("Eski soru?", "a"));
  await saveQuestion("2026-12-23", question("Yeni soru <img src=x>?", "written"));
  const { code, body } = await request(questionsPageHandler);
  assert.equal(code, 200);
  assert.match(body, /<link rel="canonical" href="http:\/\/devdaily\.test\/sorular"/);
  assert.ok(body.indexOf("<h2>Yeni soru") < body.indexOf("<h2>Eski soru"), "newest first");
  assert.doesNotMatch(body, /<img src=x>|<b>x<\/b>/);
  const data = JSON.parse(body.match(/id="initial-questions">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.length, 2);
});

test("an old question loses its story link when that day is no longer kept", async () => {
  await saveQuestion("2026-01-01", question("Eski soru?", "gone"));
  await saveQuestion("2026-12-23", question("Yeni soru?", "written"));
  const { questions } = (await request(questionsHandler)).body;
  assert.deepEqual(questions.map((q) => q.storyId), ["written", null]);
  clearMemoryStorage();
  assert.deepEqual((await request(questionsHandler)).body.questions, []);
  assert.equal((await request(questionsPageHandler)).code, 200, "before the first question");
});
