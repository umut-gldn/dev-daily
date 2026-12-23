export const SERVER_CONFIG = Object.freeze({
  github: {
    baseUrl: "https://api.github.com",
  },
  http: {
    timeoutMs: 10000,
    retryAttempts: 2,
    retryDelayMs: 1000,
  },
  ai: {
    // Tried in order; both speak the OpenAI chat completions format
    providers: [
      {
        name: "gemini",
        url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        model: "gemini-3.8-flash",
        apiKeyEnv: "GEMINI_API_KEY",
        reasoningEffort: "low", // the lowest level this model accepts
        maxTokens: 8000,
        timeoutMs: 25000,
        minIntervalMs: 6000,
      },
      {
        // Steps in when the bigger model is overloaded; no reasoning level, its default is used
        name: "gemini-lite",
        url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        model: "gemini-3.5-flash-lite",
        apiKeyEnv: "GEMINI_API_KEY",
        maxTokens: 8000,
        timeoutMs: 20000,
        minIntervalMs: 6000,
      },
      {
        name: "groq",
        url: "https://api.groq.com/openai/v1/chat/completions",
        model: "openai/gpt-oss-120b",
        apiKeyEnv: "GROQ_API_KEY",
        reasoningEffort: "low",
        maxTokens: 3000,
        timeoutMs: 30000,
        minIntervalMs: 30000, // free plan allows 8K tokens per minute
      },
    ],
  },
});
