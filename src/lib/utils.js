export const getDisplayDate = (lang) =>
  new Date().toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", {
    weekday: "long", year: "numeric", month: "short", day: "numeric",
  });
