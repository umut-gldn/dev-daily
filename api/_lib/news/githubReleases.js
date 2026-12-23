import { SERVER_CONFIG } from "../config.js";
import { fetchWithRetry } from "../http.js";
import { createNewsItem } from "./newsItem.js";

const { baseUrl } = SERVER_CONFIG.api.github;

const buildHeaders = () => {
  const headers = { Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
};

export const parseReleases = (releases, project) =>
  releases
    .filter((release) => !release.draft && !release.prerelease)
    .map((release) => {
      const version = project.tagPattern.exec(release.tag_name)?.[1];
      if (!version) return null;
      return createNewsItem({
        source: project.id,
        sourceLabel: "GitHub",
        isOfficial: true,
        category: project.category,
        title: `${project.name} ${version} released`,
        url: release.html_url,
        text: release.body,
        publishedAt: release.published_at,
      });
    })
    .filter(Boolean);

export const fetchReleases = async (project) => {
  const releases = await fetchWithRetry(`${baseUrl}/repos/${project.repo}/releases?per_page=20`, {
    headers: buildHeaders(),
  });
  return parseReleases(releases, project);
};
