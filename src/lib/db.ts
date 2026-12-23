import { Redis } from "@upstash/redis";
import { EXAM_TTL_SECONDS } from "./constants";
import type { Exam, Submission } from "./types";

interface MemoryEntry<T> {
  value: T;
  expiresAt: number;
}

interface MockStore {
  exams: Map<string, MemoryEntry<Exam>>;
  submissions: Map<string, MemoryEntry<Submission[]>>;
}

const globalForMockSheet = globalThis as typeof globalThis & {
  __mocksheetMockStore?: MockStore;
  __mocksheetRedisClient?: Redis | null;
};

function getMockStore(): MockStore {
  if (!globalForMockSheet.__mocksheetMockStore) {
    globalForMockSheet.__mocksheetMockStore = {
      exams: new Map(),
      submissions: new Map(),
    };
  }
  return globalForMockSheet.__mocksheetMockStore;
}

function getRedisCredentials(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    return null;
  }
  return { url, token };
}

function getRedisClient(): Redis | null {
  const creds = getRedisCredentials();
  if (!creds) {
    return null;
  }
  if (!globalForMockSheet.__mocksheetRedisClient) {
    globalForMockSheet.__mocksheetRedisClient = new Redis({
      url: creds.url,
      token: creds.token,
    });
  }
  return globalForMockSheet.__mocksheetRedisClient;
}

function examKey(examId: string): string {
  return `exam:${examId}`;
}

function submissionsKey(examId: string): string {
  return `submissions:${examId}`;
}

function readValidEntry<T>(
  map: Map<string, MemoryEntry<T>>,
  key: string
): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

/** Indicates whether MockSheet is currently backed by Upstash Redis or the local in-memory mock store. */
export function getStorageMode(): "redis" | "memory" {
  return getRedisCredentials() ? "redis" : "memory";
}

/** Persist an exam with a 48-hour TTL. */
export async function saveExam(exam: Exam): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    await redis.set(examKey(exam.examId), exam, { ex: EXAM_TTL_SECONDS });
    return;
  }

  const store = getMockStore();
  store.exams.set(exam.examId, {
    value: exam,
    expiresAt: Date.now() + EXAM_TTL_SECONDS * 1000,
  });
}

/** Update exam status fields without extending the exam's existing TTL. */
export async function updateExamStatus(
  examId: string,
  status: NonNullable<Exam["status"]>,
  timestamp: string
): Promise<Exam | null> {
  const redis = getRedisClient();
  if (redis) {
    const exam = await getExam(examId);
    if (!exam) return null;

    const ttl = await redis.ttl(examKey(examId));
    if (ttl === -2) return null;

    const updatedExam: Exam = {
      ...exam,
      status,
      ...(status === "live"
        ? { startedAt: timestamp, endedAt: undefined }
        : status === "ended"
          ? { endedAt: timestamp }
          : { startedAt: undefined, endedAt: undefined }),
    };

    if (ttl > 0) {
      await redis.set(examKey(examId), updatedExam, { ex: ttl });
    } else if (ttl === 0) {
      await redis.set(examKey(examId), updatedExam, { ex: 1 });
    } else {
      await redis.set(examKey(examId), updatedExam);
    }
    return updatedExam;
  }

  const store = getMockStore();
  const existing = readValidEntry(store.exams, examId);
  if (!existing) return null;

  const entry = store.exams.get(examId);
  if (!entry) return null;

  const updatedExam: Exam = {
    ...existing,
    status,
    ...(status === "live"
      ? { startedAt: timestamp, endedAt: undefined }
      : status === "ended"
        ? { endedAt: timestamp }
        : { startedAt: undefined, endedAt: undefined }),
  };
  store.exams.set(examId, { value: updatedExam, expiresAt: entry.expiresAt });
  return structuredClone(updatedExam);
}

/** Retrieve an exam by ID, returning null if missing or expired. */
export async function getExam(examId: string): Promise<Exam | null> {
  const redis = getRedisClient();
  if (redis) {
    const data = await redis.get<Exam | string>(examKey(examId));
    if (!data) return null;
    if (typeof data === "string") {
      try {
        const exam = JSON.parse(data) as Exam;
        return { ...exam, status: exam.status ?? "live" };
      } catch {
        return null;
      }
    }
    return { ...data, status: data.status ?? "live" };
  }

  const store = getMockStore();
  const exam = readValidEntry(store.exams, examId);
  return exam
    ? { ...structuredClone(exam), status: exam.status ?? "live" }
    : null;
}

/** Append a submission atomically (Redis List RPUSH in production, array in mock store) and sync TTL. */
export async function addSubmission(
  examId: string,
  submission: Submission
): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    const sKey = submissionsKey(examId);
    const remainingTtl = await redis.ttl(examKey(examId));
    const ttlToApply = remainingTtl > 0 ? remainingTtl : EXAM_TTL_SECONDS;
    await redis.rpush(sKey, submission);
    await redis.expire(sKey, ttlToApply);
    return;
  }

  const store = getMockStore();
  const examEntry = store.exams.get(examId);
  const expiresAt =
    examEntry && Date.now() <= examEntry.expiresAt
      ? examEntry.expiresAt
      : Date.now() + EXAM_TTL_SECONDS * 1000;

  const existing = readValidEntry(store.submissions, examId) ?? [];
  existing.push(structuredClone(submission));
  store.submissions.set(examId, {
    value: existing,
    expiresAt,
  });
}

/** Retrieve all submissions for an exam. */
export async function getSubmissions(examId: string): Promise<Submission[]> {
  const redis = getRedisClient();
  if (redis) {
    const rawItems = await redis.lrange<Submission | string>(
      submissionsKey(examId),
      0,
      -1
    );
    if (!Array.isArray(rawItems)) return [];

    const parsed: Submission[] = [];
    for (const item of rawItems) {
      if (typeof item === "string") {
        try {
          parsed.push(JSON.parse(item) as Submission);
        } catch {
          // Skip malformed entries rather than breaking the dashboard
        }
      } else if (item && typeof item === "object") {
        parsed.push(item);
      }
    }
    return parsed;
  }

  const store = getMockStore();
  const list = readValidEntry(store.submissions, examId);
  return list ? structuredClone(list) : [];
}
