import { useI18n } from "../i18n";
import { StoryLabels, StoryLink, StoryMeta } from "./story";

const StoryCard = ({ item, date, rank }) => {
  const { t, lang } = useI18n();
  const content = item.content?.[lang];
  const isLead = rank === 1;
  return (
    <li className={`card cat-${item.category} ${isLead ? "card-lead" : ""}`}>
      <span className="rank" aria-hidden="true">{rank}</span>
      <article className="card-body">
        <div className="labels"><StoryLabels item={item} /></div>
        <h2><StoryLink item={item} date={date}>{content?.title ?? item.title}</StoryLink></h2>
        {content && <p>{content.summary}</p>}
        {!isLead && <StoryMeta item={item} />}
      </article>
      {isLead && (
        <div className="card-why">
          {content && <><strong>{t.why}</strong><p>{content.why}</p></>}
          <StoryMeta item={item} />
        </div>
      )}
    </li>
  );
};

export const TopStories = ({ items, date }) => (
  <ol className="top-stories">
    {items.map((item, index) => <StoryCard key={item.id} item={item} date={date} rank={index + 1} />)}
  </ol>
);
