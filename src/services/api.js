const fetchJson = async (path) => {
  const response = await fetch(path);
  if (!response.ok) {
    const error = new Error(`API error: ${response.status} ${path}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
};

export const fetchDigest = (date) => fetchJson(date ? `/api/digest?date=${encodeURIComponent(date)}` : "/api/digest");

export const fetchQuestions = async () => (await fetchJson("/api/questions")).questions;
