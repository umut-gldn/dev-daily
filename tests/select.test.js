import { test } from "node:test";
import assert from "node:assert/strict";
import { createNewsItem } from "../api/_lib/news/newsItem.js";
import { selectNews } from "../api/_lib/news/select.js";
import { classifyItem } from "../api/_lib/news/classify.js";

const now = new Date("2026-12-23T04:00:00Z");
let counter = 0;
const item = (source, category, title, day, extra = {}) => createNewsItem({
  source, sourceLabel: source, isOfficial: category !== null, category, title,
  url: `https://example.com/${++counter}`, publishedAt: `2026-12-${day}T00:00:00Z`, ...extra,
});
const infoq = (title, day, tags) => item("infoq", null, title, day, { tags });
const titles = (items) => items.map((i) => i.title);

// Headlines the sources really had on 23 December 2026
const realDay = () => [
  item("spring", "java", "This Week in Spring - December 22nd, 2026", "22", { text: "CVE-2026-1 and more" }),
  item("spring", "java", "Spring AI 2.1.1 and 2.0.4 Available Now", "18", { text: "CVE-2026-59490" }),
  item("spring", "java", "Spring Cloud 2026.0.1 (aka Paddington) Has Been Released", "18", { text: "CVE-2026-59461" }),
  item("spring", "java", "Spring Cloud 2025.1.6 (aka Oakwood) Has Been Released", "18", { text: "CVE-2026-59461" }),
  item("postgresql", "data", "pg_yaap v0.0.5 — independent vectorized OLAP engine as a PostgreSQL 18 extension", "18"),
  item("postgresql", "data", "Patroni 5.0.0 released", "16"),
  item("postgresql", "data", "Patroni 4.1.6 and 4.0.12 released", "15"),
  item("postgresql", "data", "PgBouncer 1.26.2 released - Security release", "15"),
  item("kubernetes", "devops", "Kubernetes v1.38: kubectl user preferences (kuberc) are now stable", "21"),
  item("kubernetes", "devops", "Kubernetes v1.38: A Better Way to Configure File Owner of Volume Files", "18"),
  infoq("Anthropic Scales Code Review with Outcome-Driven Policies, Cutting Reverts by Two-Thirds", "22", ["Continuous Integration", "Claude", "Code Reviews", "DevOps", "Development", "news"]),
  infoq("Article: AI-Assisted Discovery of Legacy Systems: Recovering Business Context and System Structure in Apache OFBiz", "22", ["Domain Driven Design", "Agents", "Legacy Code", "Architecture", "Architecture & Design", "article"]),
  infoq("Inside Honeycomb's Move From Lambda Functions to Managed Instances", "22", ["Observability", "AWS Lambda", "DevOps", "news"]),
  infoq("Chrome 157 Ships HTML-in-Canvas", "22", ["Chrome", "JavaScript", "Web Development", "HTML", "news"]),
  infoq("Java News Roundup: Oracle CSPUs, jitNN, JNoSQL, Grails, LangChain4j CDI, Eclipse Conatia", "21", ["Jakarta EE", "Java", "Micronaut", "Architecture & Design", "news"]),
  infoq("Storybook Releases Version 11 with Agent Skills, CSF 4 Factories and a Headless CLI", "21", ["TypeScript", "Agents", "Web Development", "news"]),
  infoq("Pinterest Rebuilds Guardian Abuse Platform, Reducing Indexed Data Scale from 20K to 1K Columns", "21", ["Event Driven Architecture", "SQL", "Apache Iceberg", "Architecture", "Architecture & Design", "news"]),
  infoq("AWS Simplifies Hive-to-Iceberg Migration with Managed S3 Tables Capability", "21", ["AWS", "S3", "Big Data", "Apache Iceberg", "DevOps", "news"]),
  infoq("What Can We Do to Stay Human in the Age of AI", "21", ["Ethics", "Leadership", "Artificial Intelligence", "news"]),
  infoq("Copilot Fusion Optimizes Each Turn of an Agentic Coding Task to Reduce Costs", "20", ["copilot", "Large language models", "AI coding agents", "Architecture & Design", "news"]),
  createNewsItem({ source: "hackernews", sourceLabel: "Hacker News", title: "Kyber – An OSS in-database reactivity engine for live queries in Postgres", url: "https://kybersql.com", publishedAt: "2026-12-15T16:42:00Z", points: 65 }),
];

test("a real day gives five stories from five categories, security first", () => {
  const { top, others } = selectNews(realDay(), { now });
  assert.equal(top.length, 5);
  assert.deepEqual(new Set(top.map((i) => i.category)), new Set(["java", "data", "architecture", "devops", "ai"]));
  assert.deepEqual(top.slice(0, 2).map((i) => i.isSecurity), [true, true]);
  assert.ok(titles(top).includes("PgBouncer 1.26.2 released - Security release"));
  assert.ok(others.length > 0 && others.length <= 10);
  assert.ok(!titles([...top, ...others]).some((t) => /Chrome|Storybook|Stay Human/.test(t)), "frontend and leadership stay out");
});

test("a statement about security does not take the place of a real update", () => {
  const statement = item("kubernetes", "devops", "Joint Statement on sorona.xyz and Vulnerability Disclosures", "15", { text: "Report security issues and security vulnerabilities only to the committee. CVE-2026-1 is an example." });
  assert.equal(statement.isSecurity, false);
  const { top } = selectNews([...realDay(), statement], { now });
  assert.ok(!titles(top).includes(statement.title));
});

test("two versions of the same product are one story", () => {
  const { top, others } = selectNews(realDay(), { now });
  const all = titles([...top, ...others]);
  assert.equal(all.filter((t) => t.startsWith("Spring Cloud")).length, 1);
  assert.equal(all.filter((t) => t.startsWith("Patroni")).length, 1);
  assert.equal(all.filter((t) => t.startsWith("Kubernetes v1.38")).length, 2, "different posts about one version are kept");
});

test("only real 0.x versions are treated as small tools", () => {
  const { top, others } = selectNews(realDay(), { now });
  const all = titles([...top, ...others]);
  assert.ok(all.includes("Spring Cloud 2026.0.1 (aka Paddington) Has Been Released"), "the newer line wins");
  assert.ok(all.indexOf("Patroni 5.0.0 released") < all.findIndex((t) => t.startsWith("pg_yaap v0.0.5")));
});

test("a story that was in the top five never comes back", () => {
  const items = realDay();
  const first = selectNews(items, { now });
  const second = selectNews(items, { now, featuredIds: first.top.map((i) => i.id) });
  const again = new Set([...second.top, ...second.others].map((i) => i.id));
  assert.ok(first.top.every((i) => !again.has(i.id)));
});

test("a day full of AI news still shows at most two of them", () => {
  const items = [1, 2, 3, 4, 5, 6].map((n) => infoq(`OpenAI agents story ${n}`, "22", ["Agents"]));
  assert.equal(selectNews(items, { now }).top.length, 2);
});

test("without real Java news a weekly roundup does not take a top place", () => {
  const { top, others } = selectNews([
    item("spring", "java", "This Week in Spring - December 22nd, 2026", "22"),
    item("kubernetes", "devops", "Kubernetes v1.39 released", "22"),
  ], { now });
  assert.deepEqual(titles(top), ["Kubernetes v1.39 released"]);
  assert.equal(others.length, 1);
});

test("old and future items are dropped", () => {
  const { top, others } = selectNews([item("spring", "java", "Old", "10"), item("spring", "java", "Future", "29")], { now });
  assert.deepEqual([...top, ...others], []);
});

test("short keywords match whole words only", () => {
  assert.equal(classifyItem(infoq("He said the email domain is again available", "22", [])), null);
  assert.equal(classifyItem(infoq("JavaScript bundlers compared", "22", [])), null);
  assert.equal(classifyItem(infoq("What is new in Java 28", "22", [])), "java");
});
