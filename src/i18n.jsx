import { createContext, useCallback, useContext, useLayoutEffect, useState } from "react";
import { readPreference, savePreference } from "./lib/preferences";

const TR_SUFFIXES = { 1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i" };

const translations = Object.freeze({
  tr: {
    tagline: "Backend geliştiricinin sabah özeti",
    switchLang: "EN",
    switchLangLabel: "Switch to English",
    toLight: "Açık temaya geç",
    toDark: "Koyu temaya geç",
    todayTitle: (count) => `Bugünün ${count}’${TR_SUFFIXES[count]}`,
    dayTitle: (count) => `Günün ${count}’${TR_SUFFIXES[count]}`,
    chooseDay: "Gün seç",
    previousDay: "Önceki gün",
    nextDay: "Sonraki gün",
    security: "Önemli: güvenlik",
    why: "Seni neden ilgilendiriyor?",
    questions: "Sorular",
    dailyQuestion: "Günün mülakat sorusu",
    showAnswer: "Cevabı göster",
    hideAnswer: "Cevabı gizle",
    earlierQuestions: "Geçmiş sorular",
    tryFirst: "Önce kendin cevaplamayı dene, sonra karşılaştır.",
    relatedRank: (rank) => `Günün ${rank}. haberiyle ilgili.`,
    shortAnswer: "Kısa cevap",
    extraAnswer: "Mülakatta bunu da söyle",
    answerNote: "Cevabı AI yazdı, yanlış olabilir.",
    relatedStory: "İlgili haber:",
    questionsTitle: "Mülakat soruları",
    questionsIntro: "Her sabah backend mülakatlarından bir soru. Önce kendin cevapla, sonra aç.",
    noQuestionsYet: "İlk soru yarın sabah burada olacak.",
    noQuestions: "Bu başlıkta henüz soru yok.",
    others: "Diğer haberler",
    filterLabel: "Başlığa göre süz",
    all: "Hepsi",
    noOthers: "Bu başlıkta bugün başka haber yok.",
    points: "puan",
    opensSource: "kaynağı yeni sekmede açar",
    whatHappened: "Ne oldu?",
    whatChanged: "Ne değişti?",
    facts: "Sürümler ve rakamlar",
    goToSource: "Kaynağa git",
    aiNote: (source) => `Bu özeti AI, ${source} yazısından hazırladı. Karar vermeden önce kaynağa da bak.`,
    nextStory: "Sıradaki haber",
    loading: "Yükleniyor…",
    empty: "İlk özet yarın sabah hazır olacak.",
    notFound: "Bu gün ya da haber arşivde yok.",
    error: "Sayfa yüklenemedi. Bağlantını kontrol edip tekrar dene.",
    retry: "Tekrar dene",
    backToLatest: "Bugünün haberlerine dön",
    footer: "Her sabah hazırlanır. Haberleri kod seçer, özetleri AI yazar.",
    madeBy: "Umut tarafından yapıldı",
    categories: { java: "Java & Spring", data: "Veri", architecture: "Mimari", devops: "DevOps", ai: "AI & Araçlar" },
  },
  en: {
    tagline: "The backend developer’s morning digest",
    switchLang: "TR",
    switchLangLabel: "Türkçeye geç",
    toLight: "Switch to light theme",
    toDark: "Switch to dark theme",
    todayTitle: (count) => `Today’s ${count}`,
    dayTitle: (count) => `The day’s ${count}`,
    chooseDay: "Choose a day",
    previousDay: "Previous day",
    nextDay: "Next day",
    security: "Important: security",
    why: "Why it matters to you",
    questions: "Questions",
    dailyQuestion: "Interview question of the day",
    showAnswer: "Show the answer",
    hideAnswer: "Hide the answer",
    earlierQuestions: "Earlier questions",
    tryFirst: "Try to answer it yourself first, then compare.",
    relatedRank: (rank) => `Related to story ${rank} of the day.`,
    shortAnswer: "Short answer",
    extraAnswer: "Mention this in the interview too",
    answerNote: "AI wrote this answer, it can be wrong.",
    relatedStory: "Related story:",
    questionsTitle: "Interview questions",
    questionsIntro: "One backend interview question every morning. Answer it yourself first, then open it.",
    noQuestionsYet: "The first question will be here tomorrow morning.",
    noQuestions: "No question on this topic yet.",
    others: "Other news",
    filterLabel: "Filter by topic",
    all: "All",
    noOthers: "No other news on this topic today.",
    points: "points",
    opensSource: "opens the source in a new tab",
    whatHappened: "What happened?",
    whatChanged: "What changed?",
    facts: "Versions and figures",
    goToSource: "Go to the source",
    aiNote: (source) => `AI wrote this summary from the ${source} post. Check the source before you decide.`,
    nextStory: "Next story",
    loading: "Loading…",
    empty: "The first digest will be ready tomorrow morning.",
    notFound: "This day or story is not in the archive.",
    error: "The page could not be loaded. Check your connection and try again.",
    retry: "Try again",
    backToLatest: "Back to today’s news",
    footer: "Prepared every morning. Code picks the news, AI writes the summaries.",
    madeBy: "Made by Umut",
    categories: { java: "Java & Spring", data: "Data", architecture: "Architecture", devops: "DevOps", ai: "AI & Tools" },
  },
});

const STORAGE_KEY = "devdaily:lang";

const getInitialLang = () =>
  readPreference(STORAGE_KEY, ["tr", "en"]) || (navigator.language?.startsWith("tr") ? "tr" : "en");

const I18nContext = createContext(null);

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
};

export const I18nProvider = ({ children }) => {
  const [lang, setLang] = useState(getInitialLang);

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = useCallback(() => {
    const next = lang === "tr" ? "en" : "tr";
    savePreference(STORAGE_KEY, next);
    setLang(next);
  }, [lang]);

  return (
    <I18nContext.Provider value={{ t: translations[lang], lang, toggleLang }}>
      {children}
    </I18nContext.Provider>
  );
};
