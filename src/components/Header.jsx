import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Link, homePath } from "../router";
import { Logo, Moon, Sun } from "./icons";

export const Header = () => {
  const { t, lang, toggleLang } = useI18n();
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
        <button type="button" className="button" onClick={toggleLang} aria-label={t.switchLangLabel}>{t.switchLang}</button>
        <button
          type="button" className="button button-icon" onClick={toggleTheme}
          aria-label={theme === "dark" ? t.toLight : t.toDark}
        >
          {theme === "dark" ? <Sun /> : <Moon />}
        </button>
        <a className="button" href={`/api/rss?lang=${lang}`}>RSS</a>
      </div>
    </header>
  );
};
