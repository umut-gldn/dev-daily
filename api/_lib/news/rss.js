import { escapeUTF8 } from "entities";

const DESCRIPTIONS = {
  tr: "Backend geliştiricinin sabah özeti",
  en: "The backend developer's morning digest",
};

const buildItem = (item, date, siteUrl, lang) => {
  const content = item.content?.[lang];
  const link = content ? `${siteUrl}/haber/${date}/${item.id}` : item.url;
  return `    <item>
      <title>${escapeUTF8(content?.title ?? item.title)}</title>
      <link>${escapeUTF8(link)}</link>
      <description>${escapeUTF8(content?.summary ?? item.sourceLabel)}</description>
      <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>
      <guid isPermaLink="false">${item.id}</guid>
    </item>`;
};

export const buildRss = (digests, { siteUrl, lang }) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Dev Daily</title>
    <link>${escapeUTF8(siteUrl)}</link>
    <description>${escapeUTF8(DESCRIPTIONS[lang])}</description>
    <language>${lang}</language>
${digests.flatMap((digest) => digest.top.map((item) => buildItem(item, digest.date, siteUrl, lang))).join("\n")}
  </channel>
</rss>`;
