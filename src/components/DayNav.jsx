import { useI18n } from "../i18n";
import { formatDay } from "../lib/format";
import { Link, homePath } from "../router";
import { ChevronLeft, ChevronRight } from "./icons";

const DayLink = ({ date, label, children }) =>
  date
    ? <Link to={homePath(date)} className="button button-icon" aria-label={label}>{children}</Link>
    : <span className="button button-icon button-disabled" aria-hidden="true">{children}</span>;

export const DayNav = ({ date, previousDate, nextDate }) => {
  const { t, lang } = useI18n();
  return (
    <nav className="day-nav" aria-label={t.chooseDay}>
      <DayLink date={previousDate} label={t.previousDay}><ChevronLeft /></DayLink>
      <time dateTime={date}>{formatDay(date, lang)}</time>
      <DayLink date={nextDate} label={t.nextDay}><ChevronRight /></DayLink>
    </nav>
  );
};
