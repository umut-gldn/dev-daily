import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";

export const homePath = (date) => (date ? `/?date=${date}` : "/");
export const QUESTIONS_PATH = "/sorular";
export const storyPath = (date, id) => `/haber/${date}/${id}`;

const readRoute = () => {
  const [, page, date, id] = window.location.pathname.split("/");
  if (page === "haber" && date && id) return { name: "story", date, id };
  if (window.location.pathname === QUESTIONS_PATH) return { name: "questions" };
  return { name: "home", date: new URLSearchParams(window.location.search).get("date") };
};

const RouterContext = createContext(null);

const useRouter = () => {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter must be used within RouterProvider");
  return ctx;
};

export const useRoute = () => useRouter().route;

export const RouterProvider = ({ children }) => {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    // Rendered at once so the browser can restore the scroll position on "back"
    const onPopState = () => flushSync(() => setRoute(readRoute()));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((path) => {
    window.history.pushState(null, "", path);
    setRoute(readRoute());
    window.scrollTo(0, 0);
  }, []);

  return <RouterContext.Provider value={{ route, navigate }}>{children}</RouterContext.Provider>;
};

export const Link = ({ to, onClick, ...props }) => {
  const { navigate } = useRouter();
  const handleClick = (event) => {
    const opensElsewhere = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (opensElsewhere) return;
    event.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handleClick} {...props} />;
};
