import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Link, QUESTIONS_PATH, homePath } from "../router";
import { Logo, Moon, Sun } from "./icons";

export const Header = () => {
  const { t, toggleLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="header">
      <Link to={homePath()} className="brand">
        <Logo />
        <span>
          <span className="brand-name">Dev Daily</span>
          <span className="brand-tagline">{t.tagline}</span>
        </span>
      </Link>
      <div className="header-actions">
        <Link to={QUESTIONS_PATH} className="button">{t.questions}</Link>
        <button type="button" className="button" onClick={toggleLang} aria-label={t.switchLangLabel}>{t.switchLang}</button>
        <button
          type="button" className="button button-icon" onClick={toggleTheme}
          aria-label={theme === "dark" ? t.toLight : t.toDark}
        >
          {theme === "dark" ? <Sun /> : <Moon />}
        </button>
      </div>
    </header>
  );
};
