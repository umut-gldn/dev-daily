import { useI18n } from "../i18n";

export const Footer = () => {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <span>{t.footer}</span>
      <span>{t.madeBy}</span>
    </footer>
  );
};
