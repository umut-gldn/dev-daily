import { SERVER_CONFIG } from "../config.js";
import { fetchWithTimeout } from "../http.js";
import { NEWS_CONFIG } from "./config.js";

const { maxFailuresPerProvider, deadlineMs } = NEWS_CONFIG.ai;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const parseJson = (text) => {
  const json = String(text || "").match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error("Response is not JSON");
  return JSON.parse(json);
};

const requestCompletion = async (provider, prompt) => {
  const data = await fetchWithTimeout(provider.url, {
    method: "POST",
    timeoutMs: provider.timeoutMs,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env[provider.apiKeyEnv]}`,
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: provider.maxTokens,
      temperature: 0.3,
      reasoning_effort: provider.reasoningEffort,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  return data?.choices?.[0]?.message?.content;
};

// One client per run: it remembers when a provider was last called and how often it failed
export const createAiClient = ({ clock = Date.now, wait = sleep } = {}) => {
  const deadline = clock() + deadlineMs;
  const providers = SERVER_CONFIG.ai.providers
    .filter((provider) => process.env[provider.apiKeyEnv])
    .map((provider) => ({ ...provider, nextCallAt: 0, failures: 0 }));

  const callProvider = async (provider, prompt, validate) => {
    const startAt = Math.max(clock(), provider.nextCallAt);
    if (startAt + provider.timeoutMs > deadline) throw new Error("no time left");
    if (startAt > clock()) await wait(startAt - clock());
    provider.nextCallAt = clock() + provider.minIntervalMs;
    return validate(parseJson(await requestCompletion(provider, prompt)));
  };

  // Returns the validated answer of the first provider that gives one and the model that wrote it, or null
  const ask = async (prompt, validate) => {
    for (const provider of providers) {
      for (let attempt = 1; attempt <= 2 && provider.failures < maxFailuresPerProvider; attempt++) {
        try {
          const answer = await callProvider(provider, prompt, validate);
          provider.failures = 0;
          return { answer, writtenBy: provider.model };
        } catch (error) {
          console.error(`AI provider ${provider.name} failed: ${error.message} ${error.detail || ""}`);
          if (error.status === 429) {
            provider.failures += 1;
            provider.nextCallAt = clock() + (error.retryAfter || 30) * 1000;
          } else if (error.status) {
            provider.failures += 1;
            break;
          } else if (error.message === "no time left") {
            break;
          }
        }
      }
    }
    return null;
  };

  return { ask };
};
