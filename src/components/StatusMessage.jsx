import { useI18n } from "../i18n";
import { Link, homePath } from "../router";

// status: loading, empty, notFound or error
export const StatusMessage = ({ status, onRetry }) => {
  const { t } = useI18n();
  return (
    <main className="status" role="status">
      <p>{t[status]}</p>
      {status === "error" && <button type="button" className="button" onClick={() => onRetry()}>{t.retry}</button>}
      {status === "notFound" && <Link to={homePath()} className="button">{t.backToLatest}</Link>}
    </main>
  );
};
