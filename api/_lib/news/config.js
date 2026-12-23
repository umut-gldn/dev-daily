export const NEWS_CONFIG = Object.freeze({
  // Feeds with a category are official blogs of that technology; the others are classified item by item
  feeds: [
    { id: "spring", label: "spring.io", url: "https://spring.io/blog.atom", category: "java" },
    { id: "postgresql", label: "postgresql.org", url: "https://www.postgresql.org/news.rss", category: "data" },
    { id: "kubernetes", label: "kubernetes.io", url: "https://kubernetes.io/feed.xml", category: "devops" },
    { id: "infoq", label: "InfoQ", url: "https://feed.infoq.com/", category: null },
  ],
  // Kafka is missing on purpose: it does not publish GitHub releases, Hacker News covers it
  releases: [
    { id: "redis", name: "Redis", repo: "redis/redis", category: "data", tagPattern: /^v?(\d+\.\d+\.\d+)$/ },
    { id: "docker", name: "Docker", repo: "moby/moby", category: "devops", tagPattern: /^docker-v(\d+\.\d+\.\d+)$/ },
  ],
  hackerNews: {
    searchUrl: "https://hn.algolia.com/api/v1/search_by_date",
    queries: ["java", "jvm", "spring boot", "postgres", "kafka", "redis", "kubernetes", "docker", "microservices"],
    minPoints: 40,
    hitsPerQuery: 10,
  },
  limits: {
    maxAgeDays: 10,
    topCount: 5,
    otherCount: 10,
    maxPerCategory: 2,
    minTopScore: 40,
    textMaxLength: 6000,
  },
  ai: {
    timeoutMs: 30000,
    maxTokens: 3000,
    sourceTextMaxLength: 5000,
    maxFailuresPerProvider: 2,
    deadlineMs: 240 * 1000, // the job itself may run 300 seconds
  },
  storage: {
    keepDays: 120,
    lockSeconds: 300,
  },
  timeZone: "Europe/Istanbul",
  categoryKeywords: {
    java: ["java", "jvm", "jdk", "openjdk", "spring boot", "spring framework", "spring cloud", "spring security", "spring ai", "kotlin", "quarkus", "micronaut", "hibernate", "graalvm", "jakarta ee", "gradle", "maven"],
    data: ["postgres", "postgresql", "mysql", "sqlite", "redis", "valkey", "kafka", "sql", "nosql", "mongodb", "cassandra", "clickhouse", "elasticsearch", "iceberg", "database", "databases", "replication", "big data"],
    architecture: ["architecture", "microservice", "microservices", "system design", "distributed systems", "event-driven", "event driven architecture", "domain driven design", "monolith", "serverless", "lambda", "legacy", "scalability", "platform"],
    devops: ["devops", "docker", "kubernetes", "container", "containers", "terraform", "helm", "ci/cd", "continuous integration", "observability", "opentelemetry", "incident response", "on-call"],
    ai: ["ai", "llm", "large language models", "agent", "agents", "agentic", "copilot", "claude", "openai", "anthropic", "gemini", "mcp", "ai coding agents", "ai-assisted"],
  },
  excludedKeywords: ["web development", "frontend", "css", "html", "react", "angular", "ios", "android", "game development", "leadership"],
});
