export const fetchDigest = async (date) => {
  const response = await fetch(date ? `/api/digest?date=${encodeURIComponent(date)}` : "/api/digest");
  if (!response.ok) {
    const error = new Error(`Digest API error: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
};
