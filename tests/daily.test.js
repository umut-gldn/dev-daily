import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/cron/daily.js";
import { createAiClient } from "../api/_lib/news/aiClient.js";
import { getDigest, listDates, listQuestions, saveDigest, saveQuestion } from "../api/_lib/news/digestStore.js";
import { isSameQuestion } from "../api/_lib/news/question.js";
import { TOPICS, pickTopic } from "../api/_lib/news/topics.js";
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
const overviewPart = { lead: "Giriş." };
const overview = (prompt) => {
  const count = Number(prompt.match(/versions of the (\d+) other/)[1]);
  return { tr: overviewPart, en: overviewPart, otherTitlesTr: Array.from({ length: count }, (_, i) => `Başlık ${i + 1}`) };
};
const completion = (value) => Response.json({ choices: [{ message: { content: typeof value === "string" ? value : JSON.stringify(value) } }] });
const isOverview = (prompt) => prompt.includes("otherTitlesTr");
const isQuestion = (prompt) => prompt.includes("<earlier_questions>");
const isStory = (prompt) => !isOverview(prompt) && !isQuestion(prompt);
const questionPart = (question) => ({ question, answer: "Bağlantıları paylaştırır, sayı düşük kalır.", extra: "Transaction modunu da söyle." });
const question = (text = "HikariCP varken PgBouncer’a neden ihtiyaç duyulur?", over = {}) => ({ tr: questionPart(text), en: questionPart("Why PgBouncer?"), ...over });
const goodAnswer = (prompt) => completion(isOverview(prompt) ? overview(prompt) : isQuestion(prompt) ? question() : story());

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
  fakeInternet({ gemini: (p) => (p.includes("PgBouncer") && isStory(p) ? completion("sorry") : goodAnswer(p)), groq: () => completion("sorry") });
  assert.equal((await run()).status, "partial");
  mock.restoreAll();
  calls = [];
  fakeInternet();
  assert.equal((await run()).status, "created");
  assert.equal(calls.length, 1, "the day text and the question are kept");
  assert.ok(isStory(calls[0].prompt));
});

test("an invented version is rejected, a real one is accepted", async () => {
  let first = true;
  fakeInternet({ gemini: (prompt) => {
    if (!prompt.includes("Spring Cloud") || !isStory(prompt)) return goodAnswer(prompt);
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
  fakeInternet({ gemini: (p) => (p.includes("Spring Cloud") && isStory(p) ? completion(answers.shift()) : goodAnswer(p)) });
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
  fakeInternet({ gemini: (p) => (p.includes("PgBouncer 1.26.2") && isStory(p) ? completion({ ...story(), tr: part(broken) }) : goodAnswer(p)) });
  assert.equal((await run()).status, "created");
  const item = (await getDigest("2026-12-23")).top.find((i) => i.title.includes("PgBouncer"));
  assert.equal(item.content.tr.title, "Başlık");
  assert.equal(item.content.writtenBy, "openai/gpt-oss-120b");
});

test("other titles that were not translated are rejected", async () => {
  const lazy = (p) => {
    if (!isOverview(p)) return goodAnswer(p);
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
  const short = (p) => (isOverview(p) ? completion({ ...overview(p), otherTitlesTr: ["tek", "iki", "üç", "dört"] }) : goodAnswer(p));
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

test("the question fits a story of the day when it can and goes to the archive", async () => {
  fakeInternet();
  await run();
  const digest = await getDigest("2026-12-23");
  const pgbouncer = digest.top.find((item) => item.title.includes("PgBouncer"));
  assert.deepEqual([digest.question.topicId, digest.question.category, digest.question.storyId], ["connection-pool", "data", pgbouncer.id]);
  assert.equal(digest.question.tr.storyTitle, "Başlık");
  assert.deepEqual(await listQuestions(), [{ date: "2026-12-23", ...digest.question }]);
  await run({ force: true });
  assert.equal((await listQuestions()).length, 1, "a forced run replaces the question of the day");
});

test("a question that was asked before is rejected, also when it is rephrased", async () => {
  await saveQuestion("2026-12-20", question("PgBouncer’a HikariCP varken neden ihtiyaç duyulur?"));
  const texts = ["HikariCP varken PgBouncer’a neden ihtiyaç duyulur?", "Outbox pattern hangi sorunu çözer?"];
  fakeInternet({ gemini: (p) => (isQuestion(p) ? completion(question(texts.shift())) : goodAnswer(p)) });
  await run();
  assert.equal((await getDigest("2026-12-23")).question.tr.question, "Outbox pattern hangi sorunu çözer?");
  assert.match(calls.find((c) => isQuestion(c.prompt)).prompt, /- PgBouncer’a HikariCP/);
});

test("different questions about the same topic are allowed", () => {
  assert.equal(isSameQuestion("Kafka’da aynı mesaj iki kez gelirse ne yaparsın?", "Kafka’da partition sayısı neyi belirler?"), false);
  assert.equal(isSameQuestion("Index sorguyu nasıl hızlandırır?", "Index yazma işlemini neden yavaşlatır?"), false);
  assert.equal(isSameQuestion("Optimistic ve pessimistic lock farkı nedir?", "Optimistic lock ile pessimistic lock arasındaki fark nedir?"), true);
});

test("questions about a release or without Turkish letters are rejected", async () => {
  const bad = [question("PgBouncer 1.26.2 ile ne değişti?"), question("Outbox nedir?", { en: undefined }), question("PID sayısı nasıl sınırlanır?", { tr: { ...questionPart("PID sayısı nasıl sınırlanır?"), answer: "Bu özellik alpha, önce açman lazım." } }), question("Outbox pattern’i anlat"),
    question("Baglanti havuzu nedir?", { tr: { question: "Baglanti havuzu nedir?", answer: "Hazir baglantilari paylastirir.", extra: "Sayisi onemli." } })];
  for (const answer of bad) {
    clearMemoryStorage();
    const fake = (p) => (isQuestion(p) ? completion(answer) : goodAnswer(p));
    fakeInternet({ gemini: fake, groq: fake });
    assert.equal((await run()).status, "partial");
    const digest = await getDigest("2026-12-23");
    assert.equal(digest.question, null);
    assert.ok(digest.top.every((item) => item.content) && digest.overview, "the news is not affected");
    assert.deepEqual(await listQuestions(), []);
    mock.restoreAll();
    mock.method(console, "error", () => {});
  }
});

const newsStory = (title) => ({ id: "s", title, content: null });

test("no topic returns before every other topic was asked, categories take turns", () => {
  const asked = [];
  for (let i = 0; i < TOPICS.length; i++) {
    const { topic } = pickTopic([], asked);
    asked.unshift({ topicId: topic.id, category: topic.category });
  }
  assert.equal(new Set(asked.map((question) => question.topicId)).size, TOPICS.length);
  assert.equal(new Set(asked.slice(-5).map((question) => question.category)).size, 5, "the first five days cover all categories");
  assert.equal(pickTopic([], asked).topic.id, asked.at(-1).topicId, "then the oldest one comes back");
});

test("a story decides the topic only when it is really about it", () => {
  assert.equal(pickTopic([newsStory("Apache Kafka 5.0 released")], []).topic.id, "kafka-duplicates");
  assert.equal(pickTopic([newsStory("Apache Kafka 5.0 released")], [{ topicId: "kafka-duplicates", category: "data" }]).topic.id, "kafka-ordering");
  // The real story behind the bad question of 24 December 2026
  for (const title of ["Kubernetes v1.38: Per-Pod PID Limits", "Company raises 5 million, storage prices fall"]) {
    assert.equal(pickTopic([newsStory(title)], []).story, null, title);
  }
});

test("the topic list has no mistakes", () => {
  assert.equal(new Set(TOPICS.map((topic) => topic.id)).size, TOPICS.length);
  assert.ok(TOPICS.length >= 60);
  assert.ok(TOPICS.every((topic) => ["java", "data", "architecture", "devops", "ai"].includes(topic.category) && topic.about));
});

test("a question without a story survives the second run of the day", async () => {
  await saveQuestion("2026-12-20", { ...question("Havuz neden var?"), topicId: "connection-pool", category: "data" });
  let storyFails = true;
  const answer = (p) => (isStory(p) && p.includes("Spring Cloud") && storyFails ? completion("sorry") : goodAnswer(p));
  fakeInternet({ gemini: answer, groq: answer });
  assert.equal((await run()).status, "partial");
  const before = (await getDigest("2026-12-23")).question;
  assert.equal(before.storyId, null);
  storyFails = false;
  calls = [];
  assert.equal((await run()).status, "created");
  assert.ok(!calls.some((c) => isQuestion(c.prompt)));
  assert.deepEqual((await getDigest("2026-12-23")).question, before);
});

test("a day written before the questions existed gets only its question", async () => {
  fakeInternet();
  await run();
  const { question: removed, ...old } = await getDigest("2026-12-23");
  await saveDigest(old);
  calls = [];
  assert.equal((await run()).status, "created");
  assert.equal(calls.length, 1);
  assert.ok(removed && isQuestion(calls[0].prompt));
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
