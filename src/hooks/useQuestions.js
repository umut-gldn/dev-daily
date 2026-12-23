import { useCallback, useEffect, useState } from "react";
import { readInitialData } from "../lib/initialData";
import { fetchQuestions } from "../services/api";

// Kept so the list opens at once when the reader comes back
let loadedQuestions = readInitialData("initial-questions");

export const useQuestions = () => {
  const [questions, setQuestions] = useState(loadedQuestions);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(async () => {
    setHasFailed(false);
    try {
      loadedQuestions = await fetchQuestions();
      setQuestions(loadedQuestions);
    } catch {
      setHasFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!loadedQuestions) load();
  }, [load]);

  if (questions) return { status: "success", questions, retry: load };
  return { status: hasFailed ? "error" : "loading", questions: null, retry: load };
};
