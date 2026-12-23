import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/cron/daily.js";
import { createAiClient } from "../api/_lib/news/aiClient.js";
import { getDigest, listDates } from "../api/_lib/news/digestStore.js";
import { generateDailyDigest } from "../api/_lib/news/generate.js";
import { acquireLock, clearMemoryStorage } from "../api/_lib/storage.js";

const NOW = new Date("2026-12-23T04:20:00Z");
const NEXT_DAY = new Date("2026-12-24T04:20:00Z");
const feedItem = (title, link, body = "Details") =>
  `<item><title>${title}</title><link>${link}</link><description>${body}</description><pubDate>Tue, 22 Dec 2026 00:00:00 GMT</pubDate></item>`;
const FEEDS = {
  "spring.io": feedItem("Spring Cloud 2026.0.1 released", "https://spring.io/a", "Fixes CVE-2026-59461 in Gateway 5.1.1"),
  "postgresql.org": feedItem("PgBouncer 1.26.2 released - Security release", "https://www.postgresql.org/a"),
  "kubernetes.io": feedItem("Kubernetes v1.38: kuberc is stable", "https://kubernetes.io/a") + feedItem("Kubernetes v1.38: volume owner", "https://kubernetes.io/b") + feedItem("Kubernetes v1.38: scheduling", "https://kubernetes.io/c"),
};

const part = (over = {}) => ({ title: "Başlık", summary: "Özet.", why: "Neden.", body: "Gövde.", changes: [{ label: "Gateway", text: "Düzeldi." }], ...over });
const story = (over) => ({ tr: part(over), en: part(over), facts: [] });
const overviewPart = { lead: "Giriş.", learnTitle: "Konu", learnText: "Neden." };
const overview = (prompt) => {
  const count = Number(prompt.match(/versions of the (\d+) other/)[1]);
  return { tr: overviewPart, en: overviewPart, otherTitlesTr: Array.from({ length: count }, (_, i) => `Başlık ${i + 1}`) };
};
const completion = (value) => Response.json({ choices: [{ message: { content: typeof value === "string" ? value : JSON.stringify(value) } }] });
const goodAnswer = (prompt) => completion(prompt.includes("otherTitlesTr") ? overview(prompt) : story());

let calls;
let time;
// Fake internet: feeds answer from FEEDS, AI providers from the given functions
const fakeInternet = ({ gemini = goodAnswer, groq = goodAnswer } = {}) => {
  mock.method(globalThis, "fetch", async (input, options) => {
    const url = String(input);
    const provider = url.includes("googleapis") ? "gemini" : url.includes("groq") ? "groq" : null;
    if (provider) {
      const { model, messages } = JSON.parse(options.body);
      const prompt = messages[0].content;
      calls.push({ provider, model, at: time, prompt });
      return (provider === "gemini" ? gemini : groq)(prompt, model);
    }
    if (url.includes("api.github.com")) return Response.json([]);
    if (url.includes("algolia")) return Response.json({ hits: [] });
    const host = Object.keys(FEEDS).find((h) => url.includes(h));
    return new Response(`<rss version="2.0"><channel><title>t</title>${host ? FEEDS[host] : ""}</channel></rss>`);
  });
};
const ai = () => createAiClient({ clock: () => time, wait: async (ms) => { time += ms; } });
const run = (options = {}) => generateDailyDigest({ now: NOW, ai: ai(), ...options });

beforeEach(() => {
  clearMemoryStorage();
  calls = [];
  time = 0;
  process.env.GEMINI_API_KEY = "g";
  process.env.GROQ_API_KEY = "q";
  mock.method(console, "error", () => {});
});
afterEach(() => mock.restoreAll());

test("a normal morning writes a complete digest with Gemini only", async () => {
  fakeInternet();
  const result = await run();
  assert.deepEqual([result.status, result.date], ["created", "2026-12-23"]);
  const digest = await getDigest("2026-12-23");
  assert.ok(digest.top.every((item) => item.content.tr.title && item.content.en.title));
  assert.equal(digest.overview.otherTitlesTr.length, digest.others.length);
  assert.equal(digest.top[0].text, undefined, "the full article is not stored");
  assert.ok(calls.every((c) => c.provider === "gemini"));
  assert.deepEqual(await listDates(), ["2026-12-23"]);
});

test("the second run of the same morning does nothing", async () => {
  fakeInternet();
  await run();
  const before = calls.length;
  assert.equal((await run()).status, "exists");
  assert.equal(calls.length, before);
});

test("Gemini down: Groq writes everything, slowly enough for the free limit", async () => {
  fakeInternet({ gemini: () => new Response("", { status: 503 }) });
  assert.equal((await run()).status, "created");
  assert.equal(calls.filter((c) => c.provider === "gemini").length, 4, "gives up on both Gemini models after two failures each");
  const groqTimes = calls.filter((c) => c.provider === "groq").map((c) => c.at);
  groqTimes.slice(1).forEach((at, i) => assert.ok(at - groqTimes[i] >= 30000));
  assert.ok(time < 300000, "fits in the five minutes Vercel gives");
});

test("the big Gemini model is overloaded: the small one writes, Groq is not needed", async () => {
  fakeInternet({ gemini: (prompt, model) => (model.includes("lite") ? goodAnswer(prompt) : new Response("", { status: 503 })) });
  assert.equal((await run()).status, "created");
  const digest = await getDigest("2026-12-23");
  assert.ok(digest.top.every((item) => item.content.writtenBy === "gemini-3.5-flash-lite"));
  assert.ok(calls.every((c) => c.provider === "gemini"));
});

test("every Gemini call hangs until the timeout: the job still ends in time", async () => {
  fakeInternet({ gemini: (prompt, model) => {
    time += model.includes("lite") ? 20000 : 25000;
    throw new DOMException("aborted", "AbortError");
  } });
  assert.equal((await run()).status, "created");
  assert.ok(time < 280000, `took ${time / 1000} seconds`);
});

test("both down: the list is still saved and the next run fills the texts", async () => {
  const down = () => new Response("", { status: 500 });
  fakeInternet({ gemini: down, groq: down });
  assert.equal((await run()).status, "partial");
  assert.ok((await getDigest("2026-12-23")).top.every((item) => item.content === null));
  mock.restoreAll();
  fakeInternet();
  assert.equal((await run()).status, "created");
});

test("a second run asks only for the missing story", async () => {
  fakeInternet({ gemini: (p) => (p.includes("PgBouncer") && !p.includes("otherTitlesTr") ? completion("sorry") : goodAnswer(p)), groq: () => completion("sorry") });
  assert.equal((await run()).status, "partial");
  mock.restoreAll();
  calls = [];
  fakeInternet();
  assert.equal((await run()).status, "created");
  assert.equal(calls.filter((c) => !c.prompt.includes("otherTitlesTr")).length, 1);
});

test("an invented version is rejected, a real one is accepted", async () => {
  let first = true;
  fakeInternet({ gemini: (prompt) => {
    if (!prompt.includes("Spring Cloud") || prompt.includes("otherTitlesTr")) return goodAnswer(prompt);
    const version = first ? "9.9.9" : "2026.0.1";
    first = false;
    return completion({ ...story({ body: `Sürüm ${version} çıktı.` }), facts: [{ label: "Gateway", value: "5.1.1" }, { label: "Fake", value: "7.7.7" }] });
  } });
  await run();
  const spring = (await getDigest("2026-12-23")).top.find((item) => item.title.includes("Spring"));
  assert.match(spring.content.tr.body, /2026\.0\.1/);
  assert.deepEqual(spring.content.facts, [{ label: "Gateway", value: "5.1.1" }]);
});

test("an invented CVE is rejected even when it is written with special hyphens", async () => {
  const invented = story({ body: "CVE\u20112026\u201199999 kapatıldı." });
  const real = story({ body: "CVE\u20112026\u201159461 kapatıldı." });
  const answers = [invented, real];
  fakeInternet({ gemini: (p) => (p.includes("Spring Cloud") && !p.includes("otherTitlesTr") ? completion(answers.shift()) : goodAnswer(p)) });
  await run();
  const spring = (await getDigest("2026-12-23")).top.find((item) => item.title.includes("Spring"));
  assert.equal(spring.content.tr.body, "CVE-2026-59461 kapatıldı.");
});

test("the request uses only settings the providers accept", async () => {
  const bodies = [];
  fakeInternet({ gemini: () => new Response("", { status: 400 }) });
  const fake = globalThis.fetch;
  mock.method(globalThis, "fetch", (url, options) => {
    if (options?.body) bodies.push(JSON.parse(options.body));
    return fake(url, options);
  });
  await run();
  assert.ok(bodies.some((b) => b.model.startsWith("gemini")) && bodies.some((b) => b.model.startsWith("openai/")));
  assert.ok(bodies.every((b) => [undefined, "low", "medium", "high"].includes(b.reasoning_effort) && b.max_tokens > 0));
});

test("Turkish without Turkish letters is rejected and the next model writes it", async () => {
  // What gemini-3.5-flash-lite really wrote on 23 December 2026
  const broken = { title: "PgBouncer 1.26.2 Guvenlik Surumu Yayinlandi", summary: "Guvenlik aciklarini kapatan PgBouncer 1.26.2 surumu cikti.", why: "Tum kullanicilarin bu guncellemeyi yapmasi oneriliyor.", body: "PostgreSQL icin hafif baglanti havuzlayicisi olan PgBouncer yeni surumunu duyurdu." };
  fakeInternet({ gemini: (p) => (p.includes("PgBouncer 1.26.2") && !p.includes("otherTitlesTr") ? completion({ ...story(), tr: part(broken) }) : goodAnswer(p)) });
  assert.equal((await run()).status, "created");
  const item = (await getDigest("2026-12-23")).top.find((i) => i.title.includes("PgBouncer"));
  assert.equal(item.content.tr.title, "Başlık");
  assert.equal(item.content.writtenBy, "openai/gpt-oss-120b");
});

test("other titles that were not translated are rejected", async () => {
  const lazy = (p) => {
    if (!p.includes("otherTitlesTr")) return goodAnswer(p);
    const titles = p.split('name="Other titles">')[1].match(/^\d+\. .+$/gm).map((line) => line.replace(/^\d+\. /, ""));
    return completion({ ...overview(p), otherTitlesTr: titles });
  };
  fakeInternet({ gemini: lazy });
  await run();
  const { overview: result } = await getDigest("2026-12-23");
  assert.equal(result.writtenBy, "openai/gpt-oss-120b");
  assert.equal(result.otherTitlesTr[0], "Başlık 1");
});

test("Turkish titles are never put on the wrong story", async () => {
  const short = (p) => (p.includes("otherTitlesTr") ? completion({ ...overview(p), otherTitlesTr: ["tek", "iki", "üç", "dört"] }) : goodAnswer(p));
  fakeInternet({ gemini: short, groq: short });
  await run();
  assert.equal((await getDigest("2026-12-23")).overview, null);
});

test("rate limit: waits as long as the provider asks and tries again", async () => {
  let limited = false;
  fakeInternet({ gemini: (p) => {
    if (limited) return goodAnswer(p);
    limited = true;
    return new Response("", { status: 429, headers: { "retry-after": "20" } });
  } });
  assert.equal((await run()).status, "created");
  assert.equal(calls[1].at - calls[0].at, 20000);
});

test("yesterday's top stories do not return", async () => {
  fakeInternet();
  await run();
  const yesterday = (await getDigest("2026-12-23")).top.map((item) => item.id);
  await run({ now: NEXT_DAY }).catch(() => {});
  const today = (await getDigest("2026-12-24"))?.top.map((item) => item.id) || [];
  assert.ok(today.every((id) => !yesterday.includes(id)));
});

test("two runs at the same time: only one works", async () => {
  fakeInternet();
  await acquireLock("news:lock", 300);
  assert.equal((await run()).status, "running");
  assert.equal(calls.length, 0);
});

test("a crash releases the lock", async () => {
  mock.method(globalThis, "fetch", async () => new Response("", { status: 403 }));
  await assert.rejects(run());
  fakeInternet();
  assert.equal((await run()).status, "created");
});

test("the job address refuses visitors", async () => {
  const request = async (headers) => {
    const res = { status(code) { this.code = code; return this; }, json() { return this; } };
    await handler({ method: "GET", headers, query: {} }, res);
    return res.code;
  };
  delete process.env.CRON_SECRET;
  assert.equal(await request({ authorization: "Bearer undefined" }), 401);
  process.env.CRON_SECRET = "a-long-enough-secret";
  assert.equal(await request({}), 401);
  assert.equal(await request({ authorization: "Bearer a-long-enough-wrong!" }), 401);
  fakeInternet();
  await acquireLock("news:lock", 300);
  assert.equal(await request({ authorization: "Bearer a-long-enough-secret" }), 200);
  delete process.env.CRON_SECRET;
});
