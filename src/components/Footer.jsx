import { useI18n } from "../i18n";

export const Footer = () => {
  const { t, lang } = useI18n();
  return (
    <footer className="footer">
      <span>{t.footer} <a href={`/api/rss?lang=${lang}`}>RSS</a></span>
      <span>{t.madeBy}</span>
    </footer>
  );
};
