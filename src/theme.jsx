import { createContext, useCallback, useContext, useLayoutEffect, useState } from "react";
import { readPreference, savePreference } from "./lib/preferences";

const STORAGE_KEY = "devdaily:theme";

const getInitialTheme = () =>
  readPreference(STORAGE_KEY, ["dark", "light"]) ||
  (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");

const ThemeContext = createContext(null);

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    savePreference(STORAGE_KEY, next);
    setTheme(next);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
};
