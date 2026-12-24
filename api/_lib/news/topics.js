// What the daily question can be about. The code picks the topic, the AI only writes the question.
// keywords: words in a story that make the topic fit the news of the day
export const TOPICS = [
  // Java & Spring
  { id: "transactional-proxy", category: "java", about: "Spring @Transactional: proxies and self-invocation", keywords: ["@Transactional"] },
  { id: "transactional-rollback", category: "java", about: "Spring @Transactional: which exceptions roll back", keywords: [] },
  { id: "transaction-propagation", category: "java", about: "Spring transaction propagation: REQUIRED and REQUIRES_NEW", keywords: [] },
  { id: "bean-scope", category: "java", about: "Spring bean scopes and keeping state in a singleton bean", keywords: [] },
  { id: "dependency-injection", category: "java", about: "constructor injection compared with field injection", keywords: ["dependency injection"] },
  { id: "auto-configuration", category: "java", about: "how Spring Boot auto-configuration decides what to create", keywords: ["auto-configuration", "autoconfiguration"] },
  { id: "jpa-n-plus-one", category: "java", about: "the N+1 query problem in JPA and how to solve it", keywords: ["hibernate", "jpa", "spring data"] },
  { id: "jpa-lazy-loading", category: "java", about: "lazy loading and LazyInitializationException", keywords: ["hibernate", "jpa"] },
  { id: "jpa-dirty-checking", category: "java", about: "JPA persistence context and dirty checking", keywords: ["hibernate", "jpa"] },
  { id: "spring-security-filters", category: "java", about: "the Spring Security filter chain", keywords: ["spring security"] },
  { id: "exception-handling", category: "java", about: "central error handling with @RestControllerAdvice", keywords: [] },
  { id: "equals-hashcode", category: "java", about: "the equals and hashCode contract", keywords: [] },
  { id: "hashmap", category: "java", about: "how HashMap works and what a collision costs", keywords: [] },
  { id: "concurrent-hashmap", category: "java", about: "ConcurrentHashMap compared with a synchronized map", keywords: [] },
  { id: "thread-pool", category: "java", about: "choosing thread pool and queue sizes", keywords: ["thread pool", "executor"] },
  { id: "virtual-threads", category: "java", about: "virtual threads: when they help and when they do not", keywords: ["virtual threads", "virtual thread", "project loom"] },
  { id: "race-condition", category: "java", about: "race conditions: volatile, synchronized and atomic classes", keywords: ["race condition"] },
  { id: "garbage-collection", category: "java", about: "how garbage collection works and what a pause means for a service", keywords: ["garbage collector", "garbage collection", "zgc", "g1"] },
  { id: "memory-leak", category: "java", about: "how a Java application can leak memory and how to find it", keywords: ["memory leak", "heap dump"] },
  { id: "immutability", category: "java", about: "immutable objects and records", keywords: [] },
  { id: "checked-exceptions", category: "java", about: "checked and unchecked exceptions", keywords: [] },
  { id: "test-types", category: "java", about: "unit tests with mocks compared with integration tests on a real database", keywords: ["testcontainers", "junit", "mockito"] },

  // Data
  { id: "connection-pool", category: "data", about: "database connection pools and choosing their size", keywords: ["pgbouncer", "hikaricp", "connection pool", "connection pooling", "connection pooler"] },
  { id: "index-cost", category: "data", about: "how an index speeds up reads and what it costs on writes", keywords: ["b-tree", "indexes"] },
  { id: "composite-index", category: "data", about: "column order in a composite index", keywords: [] },
  { id: "query-plan", category: "data", about: "finding out why a query is slow with an execution plan", keywords: ["query planner", "query optimizer", "slow queries"] },
  { id: "isolation-levels", category: "data", about: "transaction isolation levels and the anomalies they prevent", keywords: ["isolation level", "serializable"] },
  { id: "mvcc", category: "data", about: "MVCC: why readers do not block writers", keywords: ["mvcc", "vacuum"] },
  { id: "optimistic-lock", category: "data", about: "optimistic compared with pessimistic locking", keywords: [] },
  { id: "deadlock", category: "data", about: "how a database deadlock happens and how to avoid it", keywords: ["deadlock", "deadlocks"] },
  { id: "pagination", category: "data", about: "offset pagination compared with keyset pagination", keywords: ["pagination"] },
  { id: "schema-migration", category: "data", about: "changing a table on a live system without downtime", keywords: ["schema migration", "schema migrations", "flyway", "liquibase"] },
  { id: "replication-lag", category: "data", about: "read replicas and replication lag", keywords: ["read replica", "read replicas", "replication"] },
  { id: "sql-injection", category: "data", about: "how prepared statements prevent SQL injection", keywords: ["sql injection"] },
  { id: "cache-invalidation", category: "data", about: "keeping a cache consistent with the database", keywords: ["redis", "valkey", "caching"] },
  { id: "cache-stampede", category: "data", about: "what happens when a popular cache key expires", keywords: ["redis", "valkey"] },
  { id: "kafka-duplicates", category: "data", about: "at-least-once delivery and handling the same Kafka message twice", keywords: ["kafka"] },
  { id: "kafka-ordering", category: "data", about: "message order, keys and partitions in Kafka", keywords: ["kafka"] },
  { id: "kafka-consumer-group", category: "data", about: "Kafka consumer groups, partitions and rebalancing", keywords: ["kafka"] },
  { id: "sql-nosql", category: "data", about: "choosing between a relational and a document database", keywords: ["mongodb", "nosql"] },

  // Architecture
  { id: "idempotency", category: "architecture", about: "idempotent APIs: the same payment request sent twice", keywords: ["idempotency", "idempotent"] },
  { id: "outbox", category: "architecture", about: "the outbox pattern: saving data and publishing an event together", keywords: ["outbox", "change data capture", "debezium"] },
  { id: "saga", category: "architecture", about: "the saga pattern and compensation steps", keywords: ["saga", "distributed transactions"] },
  { id: "circuit-breaker", category: "architecture", about: "circuit breakers: protecting a service from a slow dependency", keywords: ["circuit breaker", "resilience4j"] },
  { id: "retry-backoff", category: "architecture", about: "retries with backoff and jitter, and when a retry is harmful", keywords: ["retries", "backoff"] },
  { id: "timeouts", category: "architecture", about: "why every remote call needs a timeout", keywords: ["timeouts"] },
  { id: "rate-limiting", category: "architecture", about: "rate limiting an API that runs in several copies", keywords: ["rate limiting", "rate limiter"] },
  { id: "sync-async", category: "architecture", about: "calling a service over HTTP compared with sending a message", keywords: ["event-driven"] },
  { id: "eventual-consistency", category: "architecture", about: "eventual consistency and what the user sees", keywords: ["eventual consistency"] },
  { id: "monolith-microservices", category: "architecture", about: "when a monolith is better than microservices", keywords: ["monolith", "microservices"] },
  { id: "api-versioning", category: "architecture", about: "changing an API without breaking its clients", keywords: ["api versioning"] },
  { id: "jwt-session", category: "architecture", about: "JWT compared with server-side sessions, and how to log a user out", keywords: ["jwt", "oauth"] },
  { id: "http-methods", category: "architecture", about: "the difference between PUT, PATCH and POST", keywords: [] },
  { id: "distributed-lock", category: "architecture", about: "running a scheduled job only once when there are several copies", keywords: ["distributed lock"] },
  { id: "stateless-service", category: "architecture", about: "stateless services and horizontal scaling", keywords: [] },

  // DevOps
  { id: "health-probes", category: "devops", about: "readiness compared with liveness probes", keywords: ["liveness", "readiness"] },
  { id: "resource-limits", category: "devops", about: "CPU and memory requests and limits, and why a Java container is killed", keywords: ["memory limits", "resource limits", "oomkilled"] },
  { id: "rolling-deploy", category: "devops", about: "rolling updates and deploying without downtime", keywords: ["rolling update", "zero downtime", "zero-downtime"] },
  { id: "graceful-shutdown", category: "devops", about: "graceful shutdown: requests in progress when a pod stops", keywords: ["graceful shutdown"] },
  { id: "docker-layers", category: "devops", about: "Docker image layers, build cache and multi-stage builds", keywords: ["docker", "buildkit"] },
  { id: "container-vm", category: "devops", about: "containers compared with virtual machines", keywords: ["containerd"] },
  { id: "secrets", category: "devops", about: "keeping passwords and API keys out of code and images", keywords: ["secrets management", "leaked secrets"] },
  { id: "tracing", category: "devops", about: "following one request through several services: logs, metrics and traces", keywords: ["opentelemetry", "distributed tracing", "observability"] },
  { id: "blue-green-canary", category: "devops", about: "blue-green compared with canary releases", keywords: ["canary"] },
  { id: "ci-pipeline", category: "devops", about: "what a CI pipeline should check before a merge", keywords: ["ci/cd", "github actions"] },

  // AI & Tools
  { id: "llm-calls", category: "ai", about: "calling a slow and unreliable AI model from a backend service", keywords: ["spring ai", "llm"] },
  { id: "rag", category: "ai", about: "RAG: letting an AI model answer from the company's own documents", keywords: ["rag", "vector search", "pgvector", "embeddings"] },
  { id: "prompt-injection", category: "ai", about: "prompt injection and limiting what an AI model may do", keywords: ["prompt injection", "mcp"] },
];

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isAbout = (story, topic) => {
  const text = `${story.title} ${story.content?.en.title ?? ""} ${story.content?.en.summary ?? ""}`;
  return topic.keywords.some((keyword) => new RegExp(`(?<!\\w)${escapeRegExp(keyword)}(?!\\w)`, "i").test(text));
};

// How many questions ago something was last asked; Infinity when it never was
const askedAgo = (earlierQuestions, isMatch) => {
  const index = earlierQuestions.findIndex(isMatch);
  return index === -1 ? Infinity : index;
};

const keepOldest = (topics, getAge) => {
  const ages = topics.map(getAge);
  const oldest = Math.max(...ages);
  return topics.filter((_, i) => ages[i] === oldest);
};

// earlierQuestions is newest first. No topic returns before all the others were asked;
// among those left, one that fits a story wins, then the category that waited longest
export const pickTopic = (stories, earlierQuestions) => {
  const waiting = keepOldest(TOPICS, (topic) => askedAgo(earlierQuestions, (question) => question.topicId === topic.id));

  for (const story of stories) {
    const topic = waiting.find((candidate) => isAbout(story, candidate));
    if (topic) return { topic, story };
  }

  const [topic] = keepOldest(waiting, ({ category }) => askedAgo(earlierQuestions, (question) => question.category === category));
  return { topic, story: null };
};
