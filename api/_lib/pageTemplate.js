import { escapeUTF8 as escape } from "entities";
import { fetchWithRetry } from "./http.js";

const META_BLOCK = /<!-- meta:start[\s\S]*?<!-- meta:end -->/;
const ROOT = '<div id="root"></div>';

let template;

// The built page is a static file of the same deployment, it is read once per instance
export const getTemplate = async (siteUrl) => {
  template ??= await fetchWithRetry(`${siteUrl}/index.html`, { responseType: "text" });
  return template;
};

// "<" is escaped so that a text can never close the script tag
const toScriptJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

const buildMeta = ({ siteUrl, path, type, title, description, article }) => {
  const url = escape(`${siteUrl}${path}`);
  return `<title>${escape(title)} · Dev Daily</title>
    <meta name="description" content="${escape(description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:site_name" content="Dev Daily" />
    <meta property="og:type" content="${type}" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${escape(siteUrl)}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />${article ? `\n    <script type="application/ld+json">${toScriptJson(article)}</script>` : ""}`;
};

// body is a plain version for readers without JavaScript, React replaces it as soon as it starts;
// data is what the page would otherwise request again
export const fillTemplate = (page, { meta, body, data }) => {
  if (!META_BLOCK.test(page) || !page.includes(ROOT)) throw new Error("Page template has changed");
  const script = `<script type="application/json" id="${data.id}">${toScriptJson(data.value)}</script>`;
  return page
    .replace(META_BLOCK, () => buildMeta(meta))
    .replace(ROOT, () => `<div id="root"><div class="page">${body}</div></div>\n    ${script}`);
};
