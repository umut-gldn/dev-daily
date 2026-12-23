import { useEffect } from "react";
import { useI18n } from "../i18n";
import { useDigest } from "../hooks/useDigest";
import { isToday } from "../lib/format";
import { DailyQuestion } from "./DailyQuestion";
import { DayNav } from "./DayNav";
import { OtherNews } from "./OtherNews";
import { StatusMessage } from "./StatusMessage";
import { TopStories } from "./TopStories";

export const HomePage = ({ date }) => {
  const { t, lang } = useI18n();
  const { status, data, retry } = useDigest(date);

  useEffect(() => {
    document.title = `Dev Daily · ${t.tagline}`;
  }, [t]);

  if (!data) {
    // No digest at all yet, as opposed to an unknown day
    return <StatusMessage status={status === "notFound" && !date ? "empty" : status} onRetry={retry} />;
  }

  const { digest, previousDate, nextDate } = data;
  const overview = digest.overview?.[lang];
  const buildTitle = isToday(digest.date) ? t.todayTitle : t.dayTitle;

  return (
    <main>
      <section className="intro">
        <div>
          <h1>{buildTitle(digest.top.length)}</h1>
          {overview && <p>{overview.lead}</p>}
        </div>
        <DayNav date={digest.date} previousDate={previousDate} nextDate={nextDate} />
      </section>
      <TopStories items={digest.top} date={digest.date} />
      {digest.question && (
        <DailyQuestion key={`question-${digest.date}`} date={digest.date} question={digest.question} stories={digest.top} />
      )}
      {digest.others.length > 0 && (
        <OtherNews key={digest.date} items={digest.others} titlesTr={digest.overview?.otherTitlesTr} />
      )}
    </main>
  );
};
