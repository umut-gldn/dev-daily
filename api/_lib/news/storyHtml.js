import { escapeUTF8 as escape } from "entities";
import { fillTemplate } from "../pageTemplate.js";

const buildBody = (item) => {
  const { title, body, why, changes } = item.content.tr;
  const changeList = changes.map((c) => `<div><dt>${escape(c.label)}</dt><dd>${escape(c.text)}</dd></div>`).join("");
  return `<main class="story">
      <h1>${escape(title)}</h1>
      <div class="story-text">
        <h2>Ne oldu?</h2><p>${escape(body)}</p>
        ${changeList && `<h2>Ne değişti?</h2><dl class="changes">${changeList}</dl>`}
        <h2>Seni neden ilgilendiriyor?</h2><p>${escape(why)}</p>
      </div>
      <p><a href="${escape(item.url)}">Kaynak: ${escape(item.sourceLabel)}</a> · <a href="/">Dev Daily</a></p>
    </main>`;
};

export const buildStoryHtml = (page, { day, item, siteUrl }) => {
  const { title, summary } = item.content.tr;
  const { date } = day.digest;
  const path = `/haber/${date}/${item.id}`;
  return fillTemplate(page, {
    meta: {
      siteUrl, path, title, type: "article", description: summary,
      article: {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: title,
        description: summary,
        datePublished: date,
        inLanguage: "tr",
        mainEntityOfPage: `${siteUrl}${path}`,
        image: `${siteUrl}/og.png`,
        isBasedOn: item.url,
        publisher: { "@type": "Organization", name: "Dev Daily", url: siteUrl },
      },
    },
    body: buildBody(item),
    data: { id: "initial-digest", value: day },
  });
};
