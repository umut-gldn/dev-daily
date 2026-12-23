import { escapeUTF8 as escape } from "entities";

const META_BLOCK = /<!-- meta:start[\s\S]*?<!-- meta:end -->/;
const ROOT = '<div id="root"></div>';

// "<" is escaped so that a text can never close the script tag
const toScriptJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

const buildMeta = (item, siteUrl, date) => {
  const { title, summary } = item.content.tr;
  const url = `${siteUrl}/haber/${date}/${item.id}`;
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: summary,
    datePublished: date,
    inLanguage: "tr",
    mainEntityOfPage: url,
    image: `${siteUrl}/og.png`,
    isBasedOn: item.url,
    publisher: { "@type": "Organization", name: "Dev Daily", url: siteUrl },
  };
  return `<title>${escape(title)} · Dev Daily</title>
    <meta name="description" content="${escape(summary)}" />
    <link rel="canonical" href="${escape(url)}" />
    <meta property="og:site_name" content="Dev Daily" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(summary)}" />
    <meta property="og:url" content="${escape(url)}" />
    <meta property="og:image" content="${escape(siteUrl)}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${toScriptJson(article)}</script>`;
};

// Plain version of StoryPage for readers without JavaScript; React replaces it as soon as it starts
const buildBody = (item) => {
  const { title, body, why, changes } = item.content.tr;
  const changeList = changes.map((c) => `<div><dt>${escape(c.label)}</dt><dd>${escape(c.text)}</dd></div>`).join("");
  return `<div class="page"><main class="story">
      <h1>${escape(title)}</h1>
      <div class="story-text">
        <h2>Ne oldu?</h2><p>${escape(body)}</p>
        ${changeList && `<h2>Ne değişti?</h2><dl class="changes">${changeList}</dl>`}
        <h2>Seni neden ilgilendiriyor?</h2><p>${escape(why)}</p>
      </div>
      <p><a href="${escape(item.url)}">Kaynak: ${escape(item.sourceLabel)}</a> · <a href="/">Dev Daily</a></p>
    </main></div>`;
};

export const buildStoryHtml = (template, { day, item, siteUrl }) => {
  if (!META_BLOCK.test(template) || !template.includes(ROOT)) throw new Error("Page template has changed");
  const data = `<script type="application/json" id="initial-digest">${toScriptJson(day)}</script>`;
  return template
    .replace(META_BLOCK, () => buildMeta(item, siteUrl, day.digest.date))
    .replace(ROOT, () => `<div id="root">${buildBody(item)}</div>\n    ${data}`);
};
