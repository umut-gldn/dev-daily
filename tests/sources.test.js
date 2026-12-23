import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFeed } from "../api/_lib/news/feeds.js";
import { parseReleases } from "../api/_lib/news/githubReleases.js";
import { parseHits } from "../api/_lib/news/hackerNews.js";
import { NEWS_CONFIG } from "../api/_lib/news/config.js";

const feed = (id) => NEWS_CONFIG.feeds.find((f) => f.id === id);
const project = (id) => NEWS_CONFIG.releases.find((p) => p.id === id);
const rss = (items) => `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>t</title>${items}</channel></rss>`;

test("Spring: CDATA title, encoded content and a CVE only in the body", () => {
  const [item] = parseFeed(rss(`<item><title><![CDATA[Spring Cloud 2025.1.6 (aka Oakwood) Has Been Released]]></title>
    <link>https://spring.io/blog/2026/12/18/spring-cloud-2025-1-6-has-been-released</link><pubDate>Fri, 18 Dec 2026 00:00:00 GMT</pubDate>
    <content:encoded>&lt;h2&gt;&lt;svg&gt;&lt;path d=&quot;M4 9h1&quot;&gt;&lt;/path&gt;&lt;/svg&gt;Gateway&lt;/h2&gt;&lt;p&gt;CVE-2026-59461 - Host header &amp;amp; Forwarded, List&amp;#x3C;Resource&gt;&lt;/p&gt;</content:encoded></item>`), feed("spring"));
  assert.equal(item.title, "Spring Cloud 2025.1.6 (aka Oakwood) Has Been Released");
  assert.equal(item.text, "Gateway CVE-2026-59461 - Host header & Forwarded, List<Resource>");
  assert.equal(item.category, "java");
  assert.equal(item.isSecurity, true);
});

test("InfoQ: tracking parameters are removed and tags are read", () => {
  const [item] = parseFeed(rss(`<item><title>Inside Honeycomb's Move</title>
    <link>https://www.infoq.com/news/2026/12/honeycomb/?utm_campaign=infoq_content&amp;utm_source=infoq&amp;utm_medium=feed</link>
    <description>&lt;img src="x.png"/&gt;&lt;p&gt;R&amp;amp;D costs fell.&lt;/p&gt;</description>
    <category>Observability</category><category>AWS Lambda</category><pubDate>Tue, 22 Dec 2026 09:00:00 GMT</pubDate></item>`), feed("infoq"));
  assert.equal(item.url, "https://www.infoq.com/news/2026/12/honeycomb/");
  assert.deepEqual(item.tags, ["Observability", "AWS Lambda"]);
  assert.equal(item.text, "R&D costs fell.");
});

test("PostgreSQL: a security release is recognised without a CVE number", () => {
  const [item] = parseFeed(rss(`<item><title>PgBouncer 1.26.2 released - Security release
</title><link>https://www.postgresql.org/about/news/pgbouncer-3491/</link><description>d</description><pubDate>Tue, 15 Dec 2026 00:00:00 +0000</pubDate></item>`), feed("postgresql"));
  assert.equal(item.title, "PgBouncer 1.26.2 released - Security release");
  assert.equal(item.isSecurity, true);
});

test("Kubernetes: a long feed full of entities is parsed completely", () => {
  const body = "&lt;p&gt;a &amp;amp; b&lt;/p&gt;".repeat(40000);
  const items = parseFeed(rss(`<item><title>Kubernetes v1.38</title><link>https://kubernetes.io/blog/1/</link><description>${body}</description><pubDate>Mon, 21 Dec 2026 10:30:00 -0800</pubDate></item>`.repeat(2)), feed("kubernetes"));
  assert.equal(items.length, 2);
  assert.equal(items[0].publishedAt, "2026-12-21T18:30:00.000Z");
  assert.equal(items[0].text.length, NEWS_CONFIG.limits.textMaxLength);
});

test("broken feed items are skipped, a page that is not a feed is an error", () => {
  const items = parseFeed(rss(`<item><title>x</title><link>javascript:alert(1)</link><pubDate>Tue, 15 Dec 2026 00:00:00 GMT</pubDate></item>
    <item><title>x</title><link>https://a.com</link><pubDate>yesterday</pubDate></item><item><link>https://a.com</link></item>`), feed("infoq"));
  assert.deepEqual(items, []);
  assert.deepEqual(parseFeed(rss(""), feed("infoq")), []);
  assert.throws(() => parseFeed("<html><body>Access denied</body></html>", feed("infoq")), /not an RSS feed/);
});

test("GitHub: previews and sub-packages are not releases of the product", () => {
  const release = (tag_name, extra = {}) => ({ tag_name, html_url: `https://github.com/moby/moby/releases/tag/${tag_name}`, published_at: "2026-12-20T10:00:00Z", body: "## notes", ...extra });
  const items = parseReleases([
    release("docker-v29.9.3"), release("client/v0.6.2"), release("api/v1.56.1"),
    release("docker-v29.9.0-rc.2", { prerelease: true }), release("docker-v30.0.0", { draft: true }),
  ], project("docker"));
  assert.deepEqual(items.map((i) => i.title), ["Docker 29.9.3 released"]);
});

test("GitHub: a Redis release without a name still gets a title and a security flag", () => {
  const [item] = parseReleases([{ name: "", tag_name: "8.10.2", html_url: "https://github.com/redis/redis/releases/tag/8.10.2", published_at: "2026-12-20T10:00:00Z", body: "Update urgency: `SECURITY`: There are security fixes in the release." }], project("redis"));
  assert.equal(item.title, "Redis 8.10.2 released");
  assert.equal(item.isSecurity, true);
});

test("Hacker News: only stories whose title is about the query", () => {
  const hit = (title, extra = {}) => ({ title, url: "https://a.com/" + encodeURIComponent(title), points: 65, created_at: "2026-12-15T16:42:00Z", objectID: "1", ...extra });
  const items = parseHits([
    hit("Kyber – An OSS in-database reactivity engine for live queries in Postgres"),
    hit("Show HN: TabRetake – Re-record app demos from JSON using Playwright and FFmpeg"),
    hit("Postgres quiz", { points: 12 }),
    hit("Ask HN: Postgres or not?", { url: null, objectID: "42" }),
  ], "postgres");
  assert.deepEqual(items.map((i) => i.url).slice(1), ["https://news.ycombinator.com/item?id=42"]);
  assert.equal(items.length, 2);
  assert.deepEqual(parseHits([hit("JavaScript engines compared")], "java"), []);
});
