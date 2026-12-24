"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  FileText,
  Loader2,
  Play,
  Printer,
  RefreshCw,
  RotateCcw,
  Square,
  Target,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { formatDuration, formatScore, sanitizeFilenamePart } from "@/lib/format";
import type { AdminDashboardResponse, ExamStatus } from "@/lib/types";
import { PrintableSummary } from "./PrintableSummary";

type DashboardPhase =
  | "loading"
  | "ready"
  | "unauthorized"
  | "not_found"
  | "error";

interface AdminDashboardClientProps {
  examId: string;
}

function difficultyBadge(difficulty: AdminDashboardResponse["exam"]["difficulty"]) {
  switch (difficulty) {
    case "easy":
      return "Easy: 36s/Q";
    case "medium":
      return "Medium: 30s/Q";
    case "hard":
      return "Hard: 25s/Q";
  }
}

export function AdminDashboardClient({ examId }: AdminDashboardClientProps) {
  const [phase, setPhase] = useState<DashboardPhase>("loading");
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [statusActionError, setStatusActionError] = useState<string | null>(
    null
  );
  const [candidateUrl, setCandidateUrl] = useState(`/exam/${examId}`);

  useEffect(() => {
    setCandidateUrl(`${window.location.origin}/exam/${examId}`);
  }, [examId]);

  const loadDashboard = useCallback(
    async (refresh = false) => {
      const key = new URL(window.location.href).searchParams
        .get("key")
        ?.trim();

      if (!key) {
        setPhase("unauthorized");
        setData(null);
        return;
      }

      if (refresh) setIsRefreshing(true);
      else setPhase("loading");

      try {
        const response = await fetch(
          `/api/exams/${examId}/admin?key=${encodeURIComponent(key)}`,
          { cache: "no-store" }
        );

        if (response.status === 403) {
          setData(null);
          setPhase("unauthorized");
          return;
        }
        if (response.status === 404) {
          setData(null);
          setPhase("not_found");
          return;
        }

        const payload = await response.json();
        if (!response.ok) {
          setErrorMessage(
            payload.error ?? "Could not load the examiner dashboard."
          );
          setPhase("error");
          return;
        }

        setData(payload as AdminDashboardResponse);
        setErrorMessage("");
        setPhase("ready");
      } catch {
        setErrorMessage(
          "Network error while loading results. Please check your connection and try again."
        );
        setPhase("error");
      } finally {
        setIsRefreshing(false);
      }
    },
    [examId]
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function copyCandidateLink() {
    try {
      await navigator.clipboard.writeText(candidateUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = candidateUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function printSummary() {
    if (!data) return;
    const originalTitle = document.title;
    const topic = data.exam.topic?.trim() || data.exam.title;
    document.title = `MockSheet_${data.exam.date}_${sanitizeFilenamePart(topic)}_Results`;
    try {
      window.print();
    } finally {
      document.title = originalTitle;
    }
  }

  async function changeExamStatus(status: ExamStatus): Promise<boolean> {
    const key = new URL(window.location.href).searchParams
      .get("key")
      ?.trim();
    if (!key) {
      setStatusActionError("Missing examiner key. Reopen the private admin link.");
      return false;
    }

    setIsChangingStatus(true);
    setStatusActionError(null);
    try {
      const response = await fetch(
        `/api/exams/${examId}/status?key=${encodeURIComponent(key)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );
      const payload = await response.json();
      if (!response.ok) {
        setStatusActionError(
          payload.error ?? "Could not update the exam status."
        );
        return false;
      }

      setData((current) =>
        current
          ? {
              ...current,
              exam: {
                ...current.exam,
                status: payload.status ?? "live",
                startedAt: payload.startedAt,
                endedAt: payload.endedAt,
              },
            }
          : current
      );
      return true;
    } catch {
      setStatusActionError(
        "Network error while updating exam status. Please try again."
      );
      return false;
    } finally {
      setIsChangingStatus(false);
    }
  }

  if (phase === "loading") {
    return (
      <div className="print-root min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar badge="Secret Examiner Dashboard" />
        <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <RefreshCw className="h-6 w-6 animate-spin text-[#2563EB]" />
            <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              Loading examiner dashboard...
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "unauthorized") {
    return (
      <StatusPage
        icon={<AlertTriangle className="h-6 w-6" />}
        title="Unauthorized — Invalid Examiner Key"
        description="This dashboard requires a valid secret examiner key."
        tone="warning"
      />
    );
  }

  if (phase === "not_found") {
    return (
      <StatusPage
        icon={<FileText className="h-6 w-6" />}
        title="Exam Not Found or Expired"
        description="The exam may have expired or the link is no longer valid."
        tone="neutral"
      />
    );
  }

  if (phase === "error") {
    return (
      <StatusPage
        icon={<AlertTriangle className="h-6 w-6" />}
        title="Unable to Load Dashboard"
        description={errorMessage}
        tone="danger"
        action={
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        }
      />
    );
  }

  if (!data) return null;

  const { exam, summary, leaderboard, mostMissedQuestions } = data;
  const examStatus = exam.status ?? "live";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="print-hidden">
        <Navbar badge="Secret Examiner Dashboard" />
      </div>

      <main className="print-hidden mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                  {exam.title}
                </h1>
                <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB] dark:border-blue-800/80 dark:bg-blue-950/50 dark:text-blue-400">
                  {difficultyBadge(exam.difficulty)}
                </span>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    examStatus === "live"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : examStatus === "waiting"
                        ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-300"
                        : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {examStatus === "live"
                    ? "Live"
                    : examStatus === "waiting"
                      ? "Waiting"
                      : "Ended"}
                </span>
              </div>
              {exam.topic && (
                <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
                  {exam.topic}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                <MetaPill icon={<Calendar className="h-3.5 w-3.5" />}>
                  {exam.date}
                </MetaPill>
                <MetaPill icon={<User className="h-3.5 w-3.5" />}>
                  {exam.examiner}
                </MetaPill>
                <MetaPill icon={<FileText className="h-3.5 w-3.5" />}>
                  {exam.totalQuestions} questions
                </MetaPill>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadDashboard(true)}
                disabled={isRefreshing}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
                Refresh Results
              </button>
              {examStatus === "waiting" && (
                <button
                  type="button"
                  onClick={() => void changeExamStatus("live")}
                  disabled={isChangingStatus}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-wait disabled:opacity-60"
                >
                  {isChangingStatus ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                  Start Exam
                </button>
              )}
              {examStatus === "live" && (
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(true)}
                  disabled={isChangingStatus}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60 dark:border-red-800/70 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950/40"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  End Exam
                </button>
              )}
              {examStatus === "ended" && (
                <button
                  type="button"
                  onClick={() => void changeExamStatus("live")}
                  disabled={isChangingStatus}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-wait disabled:opacity-60"
                >
                  {isChangingStatus ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="h-4 w-4" />
                  )}
                  Reopen Exam
                </button>
              )}
              <button
                type="button"
                onClick={copyCandidateLink}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? "Copied!" : "Copy Candidate Link"}
              </button>
              <button
                type="button"
                onClick={printSummary}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
              >
                <Printer className="h-4 w-4" />
                Export Daily Summary (PDF)
              </button>
            </div>
          </div>
          {statusActionError && (
            <p className="border-t border-red-100 px-5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:text-red-300">
              {statusActionError}
            </p>
          )}
        </section>

        <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            icon={<Users className="h-4 w-4" />}
            label="Total Candidates"
            value={String(summary.totalParticipants)}
          />
          <MetricCard
            icon={<Target className="h-4 w-4" />}
            label="Average Score"
            value={`${formatScore(summary.averageScore)} / ${exam.totalQuestions}`}
          />
          <MetricCard
            icon={<Trophy className="h-4 w-4" />}
            label="Highest Score"
            value={
              summary.highestScore === null
                ? "—"
                : `${formatScore(summary.highestScore)} / ${exam.totalQuestions}`
            }
          />
          <MetricCard
            icon={<Target className="h-4 w-4" />}
            label="Average Accuracy"
            value={`${summary.averageAccuracyPercent}%`}
          />
        </section>

        <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Ranked Leaderboard
            </h2>
          </div>
          {leaderboard.length === 0 ? (
            <div className="flex min-h-44 items-center justify-center px-5 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No submissions yet — share the candidate link to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
                  <tr>
                    {[
                      "Rank",
                      "Candidate Name",
                      "Score",
                      "Correct",
                      "Wrong",
                      "Skipped",
                      "Accuracy %",
                      "Time Taken",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="whitespace-nowrap px-4 py-3"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {leaderboard.map((row) => (
                    <tr
                      key={`${row.rank}-${row.candidateName}-${row.submittedAt}`}
                      className={
                        row.rank === 1
                          ? "bg-blue-50/70 dark:bg-blue-950/20"
                          : "bg-white dark:bg-slate-900"
                      }
                    >
                      <td className="px-4 py-3.5">
                        {row.rank === 1 ? (
                          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-amber-100 px-2 text-xs font-bold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800">
                            #1
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            #{row.rank}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                        {row.candidateName}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                        {formatScore(row.score)} / {exam.totalQuestions}
                      </td>
                      <td className="px-4 py-3.5 text-emerald-600 dark:text-emerald-400">
                        {row.correct}
                      </td>
                      <td className="px-4 py-3.5 text-red-600 dark:text-red-400">
                        {row.wrong}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                        {row.skipped}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                        {row.accuracyPercent}%
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                        {formatDuration(row.timeTakenSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-5 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Group Weak Spots
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Most missed questions
            </p>
          </div>

          {summary.totalParticipants === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No submissions yet to analyze weak spots.
            </div>
          ) : mostMissedQuestions.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No weak spots recorded.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {mostMissedQuestions.map((question) => {
                const missPercent =
                  summary.totalParticipants > 0
                    ? Math.round(
                        (question.missedCount /
                          summary.totalParticipants) *
                          1000
                      ) / 10
                    : 0;
                return (
                  <div
                    key={question.id}
                    className="grid gap-3 px-5 py-4 sm:grid-cols-[64px_minmax(0,1fr)_150px]"
                  >
                    <span className="inline-flex h-7 w-fit items-center rounded-full bg-slate-100 px-2.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Q#{question.questionNumber}
                    </span>
                    <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                      {question.question}
                    </p>
                    <div className="flex flex-col gap-1 text-xs sm:items-end">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Correct: {question.correct_answer}
                      </span>
                      <span className="font-medium text-red-600 dark:text-red-400">
                        Missed: {missPercent}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="mt-5 flex justify-end">
          <Link
            href={`/exam/${examId}`}
            className="text-xs font-medium text-slate-500 hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-blue-400"
          >
            Open candidate exam
          </Link>
        </div>

        {confirmEndOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-exam-title"
          >
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg sm:p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2
                id="end-exam-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                End this exam?
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Candidates will no longer be able to submit answers. You can
                reopen the exam later.
              </p>
              {statusActionError && (
                <p className="mt-3 text-xs font-medium text-red-700 dark:text-red-300">
                  {statusActionError}
                </p>
              )}
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(false)}
                  disabled={isChangingStatus}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (await changeExamStatus("ended")) {
                      setConfirmEndOpen(false);
                    }
                  }}
                  disabled={isChangingStatus}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {isChangingStatus && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  End Exam
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <PrintableSummary data={data} />
    </div>
  );
}

function MetaPill({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/70">
      <span className="text-slate-400 dark:text-slate-500">{icon}</span>
      {children}
    </span>
  );
}

function MetricCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
        <span className="text-[#2563EB] dark:text-blue-400">{icon}</span>
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-2 truncate text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100">
        {value}
      </p>
    </div>
  );
}

function StatusPage({
  icon,
  title,
  description,
  tone,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  tone: "warning" | "neutral" | "danger";
  action?: React.ReactNode;
}) {
  const iconClasses = {
    warning:
      "bg-amber-50 text-amber-600 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:ring-amber-800",
    neutral:
      "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    danger:
      "bg-red-50 text-red-600 ring-red-200 dark:bg-red-950/40 dark:text-red-400 dark:ring-red-800",
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar badge="Secret Examiner Dashboard" />
      <main className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ring-1 ${iconClasses[tone]}`}
          >
            {icon}
          </span>
          <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
          {action && <div className="mt-5">{action}</div>}
        </section>
      </main>
    </div>
  );
}
