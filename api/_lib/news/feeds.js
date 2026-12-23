import { XMLParser } from "fast-xml-parser";
import { decodeXML } from "entities";
import { fetchWithRetry } from "../http.js";
import { createNewsItem } from "./newsItem.js";
import { htmlToText } from "./text.js";

const parser = new XMLParser({
  processEntities: false,
  parseTagValue: false,
  isArray: (name) => name === "item" || name === "category",
});

const readText = (value) => htmlToText(decodeXML(String(value ?? "")));

export const parseFeed = (xml, feed) => {
  const channel = parser.parse(xml)?.rss?.channel;
  if (channel === undefined) throw new Error(`${feed.label}: not an RSS feed`);

  return (channel.item || [])
    .map((item) => createNewsItem({
      source: feed.id,
      sourceLabel: feed.label,
      isOfficial: feed.category !== null,
      category: feed.category,
      title: readText(item.title),
      url: decodeXML(String(item.link ?? "")),
      text: readText(item["content:encoded"] ?? item.description),
      tags: (item.category || []).map(readText),
      publishedAt: item.pubDate,
    }))
    .filter(Boolean);
};

export const fetchFeed = async (feed) => {
  const xml = await fetchWithRetry(feed.url, { responseType: "text" });
  return parseFeed(xml, feed);
};
