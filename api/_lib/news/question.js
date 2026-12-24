import { LANGUAGES, askAndSign, assertTurkishLetters, readString } from "./aiText.js";
import { pickTopic } from "./topics.js";

const PROMPT_HISTORY = 30;
const MAX_SIMILARITY = 0.6;

const buildPrompt = (topic, earlierQuestions) => `You are a senior backend developer who interviews junior and mid-level Java backend developers. Write one interview question about this topic: ${topic.about}

JSON shape:
{"tr": {"question": "", "answer": "", "extra": ""}, "en": {"question": "", "answer": "", "extra": ""}}
- question: up to 110 characters, ends with "?", asks one thing
- answer: 2-3 sentences, the short correct answer with one concrete example from a real application
- extra: 1-2 sentences, a trade-off or pitfall that shows deeper knowledge

Good questions, clear and from daily work:
- @Transactional aynı sınıfın içinden çağrılınca neden çalışmaz?
- Index eklemek yazma işlemini neden yavaşlatır?
- Kafka’da aynı mesaj iki kez gelirse ne yaparsın?
Bad questions:
- Kubernetes’te container’ların host process table’ı tüketmesi nasıl engellenir? (a cluster admin's job, and it reads like a translation)
- Spring Boot nedir? (too general, a definition)

Rules:
- Ask what a backend developer meets while writing or running an application, not what a cluster or database administrator sets up.
- Write only what is well established and used in production today. Never mention alpha, beta or experimental features, versions, exact defaults or limits. If you are not sure about a detail, leave it out.
- The answer must answer the question directly in its first sentence.
- "tr" and "en" say the same. Write "tr" the way a Turkish developer talks to a colleague, not as a translation, with Turkish letters (ç, ğ, ı, İ, ö, ş, ü); keep technical terms in English.
- No markdown.
- Do not repeat or rephrase an earlier question, take another side of the topic.
Return ONLY one valid JSON object.

<earlier_questions>
${earlierQuestions
  .filter((question, i) => i < PROMPT_HISTORY || question.topicId === topic.id)
  .map((question) => `- ${question.tr.question}`)
  .join("\n")}
</earlier_questions>`;

const COMMON_WORDS = new Set(["neden", "nasıl", "nedir", "hangi", "zaman", "arasındaki", "fark", "farkı", "için", "ile", "bir", "var", "varken", "kullanılır", "kullanırsın", "yaparsın", "gerekir"]);

// "PgBouncer’a" and "PgBouncer" are the same word, so only the part before the apostrophe counts
const toWords = (text) =>
  new Set(
    text.toLocaleLowerCase("tr")
      .replace(/['’]\p{L}+/gu, "")
      .split(/[^\p{L}\p{N}@]+/u)
      .filter((word) => word.length > 2 && !COMMON_WORDS.has(word))
  );

export const isSameQuestion = (first, second) => {
  const a = toWords(first);
  const b = toWords(second);
  const shared = [...a].filter((word) => b.has(word)).length;
  const total = new Set([...a, ...b]).size;
  return total > 0 && shared / total >= MAX_SIMILARITY;
};

const validateQuestion = ({ topic, story }, earlierQuestions) => (answer) => {
  const question = { category: topic.category, topicId: topic.id, storyId: story?.id ?? null };
  for (const lang of LANGUAGES) {
    question[lang] = {
      question: readString(answer?.[lang]?.question, `${lang}.question`, 160),
      answer: readString(answer?.[lang]?.answer, `${lang}.answer`, 700),
      extra: readString(answer?.[lang]?.extra, `${lang}.extra`, 500),
      // Null when the story has no page to link to
      storyTitle: story?.content?.[lang].title ?? null,
    };
    if (!question[lang].question.endsWith("?")) throw new Error("Not a question");
  }

  const { tr } = question;
  const text = `${tr.question} ${tr.answer} ${tr.extra}`;
  assertTurkishLetters(text);
  if (/\b(alpha|beta|feature gate)\b/i.test(text)) throw new Error("The answer is about an unfinished feature");
  if (/CVE-\d|\d+\.\d+\.\d+/.test(tr.question)) throw new Error("The question is about a release");
  if (earlierQuestions.some((earlier) => isSameQuestion(earlier.tr.question, tr.question))) throw new Error("The question was asked before");
  return question;
};

export const writeQuestion = (ai, stories, earlierQuestions) => {
  const pick = pickTopic(stories, earlierQuestions);
  return askAndSign(ai, buildPrompt(pick.topic, earlierQuestions), validateQuestion(pick, earlierQuestions));
};
