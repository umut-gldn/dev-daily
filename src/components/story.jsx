import { useI18n } from "../i18n";
import { formatPublished } from "../lib/format";
import { Link, storyPath } from "../router";

// A story without an AI text shows its original title and opens the source
export const StoryLink = ({ item, date, children }) =>
  item.content
    ? <Link to={storyPath(date, item.id)}>{children}</Link>
    : <a href={item.url} target="_blank" rel="noopener noreferrer">{children}</a>;

export const StoryLabels = ({ item }) => {
  const { t } = useI18n();
  return (
    <>
      <span className="category">{t.categories[item.category]}</span>
      {item.isSecurity && <span className="badge">{t.security}</span>}
    </>
  );
};

export const StoryMeta = ({ item }) => {
  const { t, lang } = useI18n();
  const parts = [item.sourceLabel, item.points !== null && `${item.points} ${t.points}`, formatPublished(item.publishedAt, lang)];
  return <span className="meta">{parts.filter(Boolean).join(" · ")}</span>;
};
