import type { DifficultyLevel } from "./types";

const STORAGE_KEY = "mocksheet_hosted_exams";
const HOSTED_EXAM_TTL_MS = 48 * 60 * 60 * 1000;
const CHANGE_EVENT = "mocksheet-hosted-exams-changed";

export interface HostedExamEntry {
  examId: string;
  title: string;
  date: string;
  examiner: string;
  difficulty: DifficultyLevel;
  totalQuestions: number;
  adminUrl: string;
  candidateUrl: string;
  createdAt: number;
}

function isHostedExamEntry(value: unknown): value is HostedExamEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Partial<HostedExamEntry>;
  return (
    typeof entry.examId === "string" &&
    typeof entry.title === "string" &&
    typeof entry.date === "string" &&
    typeof entry.examiner === "string" &&
    (entry.difficulty === "easy" ||
      entry.difficulty === "medium" ||
      entry.difficulty === "hard") &&
    typeof entry.totalQuestions === "number" &&
    typeof entry.adminUrl === "string" &&
    typeof entry.candidateUrl === "string" &&
    typeof entry.createdAt === "number" &&
    Number.isFinite(entry.createdAt)
  );
}

function readStoredEntries(): HostedExamEntry[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isHostedExamEntry) : [];
  } catch {
    return [];
  }
}

function isActiveEntry(entry: HostedExamEntry, now: number): boolean {
  return (
    entry.createdAt <= now &&
    now - entry.createdAt < HOSTED_EXAM_TTL_MS
  );
}

function notifyHostedExamsChanged(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Save or replace an exam in this browser's 48-hour hosted-exam vault. */
export function saveHostedExam(entry: HostedExamEntry): boolean {
  if (typeof window === "undefined") return false;

  try {
    const now = Date.now();
    const entries = readStoredEntries().filter((saved) =>
      isActiveEntry(saved, now)
    );
    const updated = [
      entry,
      ...entries.filter((saved) => saved.examId !== entry.examId),
    ];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    notifyHostedExamsChanged();
    return true;
  } catch {
    return false;
  }
}

/** Return active exams newest-first, pruning expired entries from localStorage. */
export function getHostedExams(): HostedExamEntry[] {
  if (typeof window === "undefined") return [];

  const now = Date.now();
  const allEntries = readStoredEntries();
  const activeEntries = allEntries
    .filter((entry) => isActiveEntry(entry, now))
    .sort((a, b) => b.createdAt - a.createdAt);

  if (activeEntries.length !== allEntries.length) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(activeEntries));
    } catch {
      return activeEntries;
    }
  }

  return activeEntries;
}

/** Remove one exam from the local vault without affecting the exam itself. */
export function removeHostedExam(examId: string): void {
  if (typeof window === "undefined") return;

  try {
    const remaining = getHostedExams().filter(
      (entry) => entry.examId !== examId
    );
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    notifyHostedExamsChanged();
  } catch {
    return;
  }
}

/** Subscribe to vault changes made by this tab or another same-origin tab. */
export function subscribeToHostedExamChanges(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
