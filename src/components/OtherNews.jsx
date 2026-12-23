import { useState } from "react";
import { useI18n } from "../i18n";
import { ExternalArrow } from "./icons";
import { StoryMeta } from "./story";

const ALL = "all";

export const OtherNews = ({ items, titlesTr }) => {
  const { t, lang } = useI18n();
  const [filter, setFilter] = useState(ALL);

  const news = items.map((item, index) => ({ ...item, title: (lang === "tr" && titlesTr?.[index]) || item.title }));
  const visible = news.filter((item) => filter === ALL || item.category === filter);
  const filters = [[ALL, t.all], ...Object.entries(t.categories)];

  return (
    <section className="others">
      <div className="others-head">
        <h2>{t.others}</h2>
        <div className="filters" role="group" aria-label={t.filterLabel}>
          {filters.map(([key, label]) => (
            <button key={key} type="button" className="chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {visible.length === 0 && <p className="others-empty">{t.noOthers}</p>}
      <ul>
        {visible.map((item) => (
          <li key={item.id}>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className={`row cat-${item.category}`}>
              <span className="category meta">{t.categories[item.category]}</span>
              <span className="row-title">
                {item.title}
                {item.isSecurity && <span className="badge">{t.security}</span>}
              </span>
              <span className="row-meta">
                <StoryMeta item={item} />
                <ExternalArrow size={16} />
                <span className="visually-hidden">({t.opensSource})</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};
