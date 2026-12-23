"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Home, Loader2 } from "lucide-react";
import type {
  OptionKey,
  PublicExamResponse,
  SubmitExamResponse,
} from "@/lib/types";
import { Navbar } from "./Navbar";
import { ExamLobby } from "./ExamLobby";
import { ExamActiveSheet } from "./ExamActiveSheet";
import { ExamResultReview } from "./ExamResultReview";

type RoomPhase = "loading" | "not_found" | "error" | "lobby" | "active" | "result";

interface StoredSession {
  candidateName: string;
  startTimeMs: number;
  answers: Record<string, OptionKey>;
}

function submittedFlagKey(examId: string): string {
  return `mocksheet_submitted_${examId}`;
}

function sessionStorageKey(examId: string): string {
  return `mocksheet_session_${examId}`;
}

function readStoredSession(examId: string): StoredSession | null {
  try {
    const raw = localStorage.getItem(sessionStorageKey(examId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (
      typeof parsed.candidateName !== "string" ||
      typeof parsed.startTimeMs !== "number" ||
      !parsed.answers ||
      typeof parsed.answers !== "object"
    ) {
      return null;
    }
    return parsed as StoredSession;
  } catch {
    return null;
  }
}

function writeStoredSession(examId: string, session: StoredSession): void {
  try {
    localStorage.setItem(sessionStorageKey(examId), JSON.stringify(session));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

function clearStoredSession(examId: string): void {
  try {
    localStorage.removeItem(sessionStorageKey(examId));
  } catch {
    // Ignore storage errors
  }
}

export function ExamRoomClient({ examId }: { examId: string }) {
  const [phase, setPhase] = useState<RoomPhase>("loading");
  const [exam, setExam] = useState<PublicExamResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [statusRefreshError, setStatusRefreshError] = useState<string | null>(
    null
  );

  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [candidateName, setCandidateName] = useState("");
  const [startTimeMs, setStartTimeMs] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitExamResponse | null>(null);

  // Refs to guarantee auto-submit runs exactly once with the latest values
  const hasSubmittedRef = useRef(false);
  const latestStateRef = useRef({
    exam: null as PublicExamResponse | null,
    candidateName: "",
    startTimeMs: null as number | null,
    answers: {} as Record<string, OptionKey>,
  });

  const refreshExamStatus = useCallback(async () => {
    setIsRefreshingStatus(true);
    setStatusRefreshError(null);
    try {
      const response = await fetch(`/api/exams/${examId}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Could not refresh exam status.");
      }

      const refreshedExam = payload as PublicExamResponse;
      setExam(refreshedExam);
      return refreshedExam;
    } catch (error) {
      setStatusRefreshError(
        error instanceof Error
          ? error.message
          : "Network error while refreshing exam status."
      );
      return null;
    } finally {
      setIsRefreshingStatus(false);
    }
  }, [examId]);

  useEffect(() => {
    latestStateRef.current = { exam, candidateName, startTimeMs, answers };
  }, [exam, candidateName, startTimeMs, answers]);

  const submitExam = useCallback(async () => {
    if (hasSubmittedRef.current) return;
    const {
      exam: currentExam,
      candidateName: currentName,
      startTimeMs: currentStart,
      answers: currentAnswers,
    } = latestStateRef.current;

    if (!currentExam || !currentStart) return;

    hasSubmittedRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    const elapsedSeconds = Math.round((Date.now() - currentStart) / 1000);
    const timeTakenSeconds = Math.min(
      currentExam.totalDurationSeconds,
      Math.max(0, elapsedSeconds)
    );

    try {
      const response = await fetch(`/api/exams/${currentExam.examId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateName: currentName.trim() || "Anonymous Candidate",
          answers: currentAnswers,
          timeTakenSeconds,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          const refreshedExam = await refreshExamStatus();
          if (refreshedExam && refreshedExam.status !== "live") {
            clearStoredSession(currentExam.examId);
            setStartTimeMs(null);
            setPhase("lobby");
            hasSubmittedRef.current = false;
            return;
          }
        }
        hasSubmittedRef.current = false;
        setSubmitError(
          data.error ?? "Failed to submit answer script. Please try again."
        );
        return;
      }

      clearStoredSession(currentExam.examId);
      try {
        localStorage.setItem(submittedFlagKey(currentExam.examId), "true");
      } catch {
        // Ignore storage errors
      }
      setAlreadySubmitted(true);
      setResult(data as SubmitExamResponse);
      setPhase("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      hasSubmittedRef.current = false;
      setSubmitError(
        "Network error while submitting. Your answers are saved — please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [refreshExamStatus]);

  // Load exam metadata & restore active session if present
  useEffect(() => {
    let cancelled = false;

    async function loadExam() {
      setPhase("loading");
      setLoadError(null);

      try {
        const response = await fetch(`/api/exams/${examId}`, {
          cache: "no-store",
        });

        if (response.status === 404) {
          if (!cancelled) setPhase("not_found");
          return;
        }

        const data = await response.json();
        if (!response.ok) {
          if (!cancelled) {
            setLoadError(data.error ?? "Could not load this exam.");
            setPhase("error");
          }
          return;
        }

        if (cancelled) return;
        const loadedExam = data as PublicExamResponse;
        setExam(loadedExam);

        try {
          setAlreadySubmitted(
            localStorage.getItem(submittedFlagKey(examId)) === "true"
          );
        } catch {
          setAlreadySubmitted(false);
        }

        const savedSession = readStoredSession(examId);
        if (savedSession && (loadedExam.status ?? "live") === "live") {
          const elapsed = Math.floor(
            (Date.now() - savedSession.startTimeMs) / 1000
          );
          const remaining = Math.max(
            0,
            loadedExam.totalDurationSeconds - elapsed
          );
          setCandidateName(savedSession.candidateName);
          setStartTimeMs(savedSession.startTimeMs);
          setAnswers(savedSession.answers);
          setRemainingSeconds(remaining);
          hasSubmittedRef.current = false;
          setPhase("active");
        } else {
          setRemainingSeconds(loadedExam.totalDurationSeconds);
          setPhase("lobby");
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            "Network error while loading the exam. Please check your connection and reload."
          );
          setPhase("error");
        }
      }
    }

    loadExam();
    return () => {
      cancelled = true;
    };
  }, [examId]);

  useEffect(() => {
    if ((phase !== "lobby" && phase !== "active") || !exam) return;

    const interval = window.setInterval(async () => {
      const refreshedExam = await refreshExamStatus();
      if (
        phase === "active" &&
        refreshedExam &&
        (refreshedExam.status ?? "live") !== "live"
      ) {
        clearStoredSession(examId);
        setStartTimeMs(null);
        setPhase("lobby");
      }
    }, 10_000);
    return () => window.clearInterval(interval);
  }, [phase, exam, examId, refreshExamStatus]);

  // Countdown timer tick during active exam
  useEffect(() => {
    if (phase !== "active" || !exam || startTimeMs === null) return;

    function syncTimer() {
      if (!exam || startTimeMs === null) return;
      const elapsed = Math.floor((Date.now() - startTimeMs) / 1000);
      const remaining = Math.max(0, exam.totalDurationSeconds - elapsed);
      setRemainingSeconds(remaining);

      if (remaining <= 0 && !hasSubmittedRef.current) {
        void submitExam();
      }
    }

    syncTimer();
    const interval = window.setInterval(syncTimer, 1000);
    return () => window.clearInterval(interval);
  }, [phase, exam, startTimeMs, submitExam]);

  function handleStartExam(name: string) {
    if (!exam || (exam.status ?? "live") !== "live") return;
    const now = Date.now();
    hasSubmittedRef.current = false;
    setCandidateName(name);
    setStartTimeMs(now);
    setAnswers({});
    setSubmitError(null);
    setRemainingSeconds(exam.totalDurationSeconds);
    writeStoredSession(exam.examId, {
      candidateName: name,
      startTimeMs: now,
      answers: {},
    });
    setPhase("active");
    window.scrollTo({ top: 0 });
  }

  function handleSelectOption(questionId: number, option: OptionKey) {
    if (!exam || startTimeMs === null) return;
    setAnswers((prev) => {
      const key = String(questionId);
      const next = { ...prev };
      // Clicking the already-selected option deselects it (BCS negative-marking safety)
      if (next[key] === option) {
        delete next[key];
      } else {
        next[key] = option;
      }
      writeStoredSession(exam.examId, {
        candidateName,
        startTimeMs,
        answers: next,
      });
      return next;
    });
  }

  function handleTakeAsAnother() {
    if (!exam) return;
    clearStoredSession(exam.examId);
    hasSubmittedRef.current = false;
    setResult(null);
    setCandidateName("");
    setStartTimeMs(null);
    setAnswers({});
    setSubmitError(null);
    setRemainingSeconds(exam.totalDurationSeconds);
    setPhase("lobby");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (phase === "active" && exam) {
    return (
      <ExamActiveSheet
        exam={exam}
        candidateName={candidateName}
        answers={answers}
        remainingSeconds={remainingSeconds}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onSelectOption={handleSelectOption}
        onSubmitExam={submitExam}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <Navbar badge="Candidate Exam Room" />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        {phase === "loading" && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <Loader2 className="h-7 w-7 animate-spin text-[#2563EB] dark:text-blue-400" />
            <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">
              Loading exam sheet...
            </p>
          </div>
        )}

        {phase === "not_found" && (
          <section className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:ring-amber-800/80">
              <AlertTriangle className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
              Exam Not Found or Expired
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              This exam link may be invalid, or it may have expired. All
              MockSheet exams are automatically deleted after 48 hours.
            </p>
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
              Exam ID:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {examId}
              </code>
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
            >
              <Home className="h-4 w-4" />
              Go to Home Page
            </Link>
          </section>
        )}

        {phase === "error" && (
          <section className="mx-auto max-w-lg rounded-xl border border-red-200 bg-white p-6 text-center shadow-xs sm:p-8 dark:border-red-800/70 dark:bg-slate-900">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-800/80">
              <AlertTriangle className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
              Unable to Load Exam
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {loadError ?? "Something went wrong. Please try again."}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
            >
              Retry
            </button>
          </section>
        )}

        {phase === "lobby" && exam && (
          <ExamLobby
            exam={exam}
            alreadySubmitted={alreadySubmitted}
            isRefreshingStatus={isRefreshingStatus}
            statusRefreshError={statusRefreshError}
            onRefreshStatus={() => void refreshExamStatus()}
            onStart={handleStartExam}
          />
        )}

        {phase === "result" && result && (
          <ExamResultReview
            result={result}
            onTakeAsAnother={handleTakeAsAnother}
          />
        )}
      </main>
    </div>
  );
}
