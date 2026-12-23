// Shared checks for everything the AI writes

export const LANGUAGES = ["tr", "en"];

// AI models like special hyphens, which would hide "CVE‑2026‑1" from the check below
export const normalizeHyphens = (text) => text.replace(/[\u2010-\u2012]/g, "-");

export const readString = (value, name, maxLength) => {
  const text = typeof value === "string" ? normalizeHyphens(value).replace(/[*`]/g, "").replace(/\s+/g, " ").trim() : "";
  if (!text) throw new Error(`Missing field: ${name}`);
  if (text.length > maxLength) throw new Error(`Field too long: ${name}`);
  return text;
};

// Small models sometimes write Turkish without its letters; real text of this length always has enough "ı"
export const assertTurkishLetters = (text) => {
  const letters = text.match(/\p{L}/gu) || [];
  const dotless = letters.filter((letter) => letter === "ı").length;
  if (dotless < letters.length * 0.01 || !/[şğ]/i.test(text)) throw new Error("Turkish letters are missing");
};

// Full versions (4.2.1) and CVE numbers are what readers act on, so each one must exist in the source
export const assertVersionsInSource = (text, source) => {
  const found = text.match(/CVE-\d{4}-\d+|(?<![\d.])\d+(?:\.\d+){2,}(?![\d.]*\d)/gi) || [];
  for (const value of found) {
    const isTurkishFormat = /^\d{1,3}(\.\d{3})+$|^\d{1,2}\.\d{1,2}\.\d{4}$/.test(value); // 1.000.000 or 18.12.2026
    if (!isTurkishFormat && !source.toLowerCase().includes(value.toLowerCase())) {
      throw new Error(`Not in the source: ${value}`);
    }
  }
};

export const askAndSign = async (ai, prompt, validate) => {
  const result = await ai.ask(prompt, validate);
  return result && { ...result.answer, writtenBy: result.writtenBy };
};
