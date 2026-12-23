import { useCallback, useEffect, useState } from "react";
import { fetchDigest } from "../services/digest";

const LATEST = "latest";

// Story pages arrive with their day inside, see api/story.js
const readInitialDay = () => {
  const element = document.getElementById("initial-digest");
  return element ? JSON.parse(element.textContent) : null;
};

// Days already seen open at once, also when the reader comes back from a story
const loadedDays = new Map();

const remember = (key, data) => {
  loadedDays.set(key, data);
  loadedDays.set(data.digest.date, data);
};

const initialDay = readInitialDay();
if (initialDay) loadedDays.set(initialDay.digest.date, initialDay);

export const useDigest = (date) => {
  const key = date || LATEST;
  const [failure, setFailure] = useState(null);
  const [, setLoadedKey] = useState(null);
  const data = loadedDays.get(key) || null;

  const load = useCallback(async (isActive = () => true) => {
    setFailure(null);
    try {
      remember(key, await fetchDigest(date));
      if (isActive()) setLoadedKey(key);
    } catch (error) {
      if (isActive()) setFailure({ key, status: error.status === 404 || error.status === 400 ? "notFound" : "error" });
    }
  }, [key, date]);

  useEffect(() => {
    if (loadedDays.has(key)) return undefined;
    let active = true;
    load(() => active);
    return () => { active = false; };
  }, [key, load]);

  if (data) return { status: "success", data, retry: load };
  return { status: failure?.key === key ? failure.status : "loading", data: null, retry: load };
};
