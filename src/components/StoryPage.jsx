import { useEffect } from "react";
import { useI18n } from "../i18n";
import { useDigest } from "../hooks/useDigest";
import { isToday } from "../lib/format";
import { Link, homePath, storyPath } from "../router";
import { ChevronLeft, ExternalArrow } from "./icons";
import { StatusMessage } from "./StatusMessage";
import { StoryLabels, StoryMeta } from "./story";

const Facts = ({ facts }) => {
  const { t } = useI18n();
  if (facts.length === 0) return null;
  return (
    <section className="panel">
      <h2>{t.facts}</h2>
      <dl>
        {facts.map((fact) => (
          <div key={`${fact.label}-${fact.value}`}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>
        ))}
      </dl>
    </section>
  );
};

export const StoryPage = ({ date, id }) => {
  const { t, lang } = useI18n();
  const { status, data, retry } = useDigest(date);

  const stories = data ? data.digest.top.filter((item) => item.content) : [];
  const index = stories.findIndex((item) => item.id === id);
  const item = stories[index];
  const content = item?.content[lang];

  useEffect(() => {
    if (content) document.title = `${content.title} · Dev Daily`;
  }, [content]);

  if (!content) return <StatusMessage status={data ? "notFound" : status} onRetry={retry} />;

  const { digest, nextDate } = data;
  const next = stories[index + 1];
  const buildTitle = isToday(digest.date) ? t.todayTitle : t.dayTitle;

  return (
    <main className={`story cat-${item.category}`}>
      <Link to={homePath(nextDate ? digest.date : null)} className="back"><ChevronLeft />{buildTitle(digest.top.length)}</Link>
      <div className="labels"><StoryLabels item={item} /><StoryMeta item={item} /></div>
      <h1>{content.title}</h1>
      <div className="story-columns">
        <div className="story-text">
          <h2>{t.whatHappened}</h2>
          <p>{content.body}</p>
          {content.changes.length > 0 && (
            <>
              <h2>{t.whatChanged}</h2>
              <dl className="changes">
                {content.changes.map((change) => (
                  <div key={change.label + change.text}><dt>{change.label}</dt><dd>{change.text}</dd></div>
                ))}
              </dl>
            </>
          )}
        </div>
        <aside>
          <section className="panel panel-why"><h2>{t.why}</h2><p>{content.why}</p></section>
          <Facts facts={item.content.facts} />
          <a className="source-button" href={item.url} target="_blank" rel="noopener noreferrer">
            {t.goToSource}<ExternalArrow />
          </a>
          <p className="meta">{t.aiNote(item.sourceLabel)}</p>
        </aside>
      </div>
      {next && (
        <nav className="next-story" aria-label={t.nextStory}>
          <Link to={storyPath(digest.date, next.id)}>
            <span className="meta">{t.nextStory}</span>
            <strong>{next.content[lang].title}</strong>
          </Link>
        </nav>
      )}
    </main>
  );
};
