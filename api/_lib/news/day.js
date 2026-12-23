import { getDigest, listDates } from "./digestStore.js";

// A day with its neighbours; without a date the latest day, null when it does not exist
export const getDay = async (requestedDate) => {
  const dates = await listDates(); // newest first
  const date = requestedDate ?? dates[0];
  const index = dates.indexOf(date);
  const digest = index === -1 ? null : await getDigest(date);
  if (!digest) return null;
  return { digest, previousDate: dates[index + 1] ?? null, nextDate: dates[index - 1] ?? null };
};
