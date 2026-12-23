const LOCALES = { tr: "tr-TR", en: "en-GB" };

// dateKey is YYYY-MM-DD
export const formatDay = (dateKey, lang) =>
  new Date(`${dateKey}T12:00:00Z`).toLocaleDateString(LOCALES[lang], {
    timeZone: "UTC", weekday: "long", day: "numeric", month: "long",
  });

export const formatPublished = (isoDate, lang) =>
  new Date(isoDate).toLocaleDateString(LOCALES[lang], {
    timeZone: "Europe/Istanbul", day: "numeric", month: "long",
  });

export const isToday = (dateKey) =>
  dateKey === new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
