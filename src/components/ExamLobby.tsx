"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Calendar,
  Clock,
  FileText,
  Gauge,
  Info,
  Play,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import { DIFFICULTY_CONFIG } from "@/lib/constants";
import { formatDuration } from "@/lib/format";
import type { PublicExamResponse } from "@/lib/types";

interface ExamLobbyProps {
  exam: PublicExamResponse;
  alreadySubmitted: boolean;
  initialName?: string;
  isRefreshingStatus: boolean;
  statusRefreshError: string | null;
  onRefreshStatus: () => void;
  onStart: (candidateName: string) => void;
}

export function ExamLobby({
  exam,
  alreadySubmitted,
  initialName = "",
  isRefreshingStatus,
  statusRefreshError,
  onRefreshStatus,
  onStart,
}: ExamLobbyProps) {
  const [candidateName, setCandidateName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);

  const difficultyMeta = DIFFICULTY_CONFIG[exam.difficulty];
  const status = exam.status ?? "live";

  const difficultyBadgeClass =
    exam.difficulty === "hard"
      ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800/80 dark:bg-red-950/40 dark:text-red-300"
      : exam.difficulty === "medium"
        ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-300"
        : "border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-800/80 dark:bg-blue-950/50 dark:text-blue-400";

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = candidateName.trim();
    if (!trimmed) {
      setError("Please enter your name before starting the exam.");
      return;
    }
    setError(null);
    onStart(trimmed);
  }

  return (
    <div className="space-y-5">
      {/* Soft Duplicate Submission Banner */}
      {alreadySubmitted && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="leading-relaxed">
            <strong>You have already submitted this exam on this device.</strong>{" "}
            Sharing a phone or laptop? Enter another candidate&apos;s name below
            to take the exam again.
          </p>
        </div>
      )}

      {/* Main Lobby Card */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
        {/* Exam Header */}
        <div className="border-b border-slate-100 p-5 sm:p-6 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${difficultyBadgeClass}`}
            >
              <Gauge className="h-3.5 w-3.5" />
              {difficultyMeta.shortLabel}: {exam.secondsPerQuestion}s/Q
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                status === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : status === "waiting"
                    ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-300"
                    : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {status === "live"
                ? "Live"
                : status === "waiting"
                  ? "Waiting"
                  : "Ended"}
            </span>
            {exam.topic && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {exam.topic}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
            {exam.title}
          </h1>

          {/* Exam Metadata Grid */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <FileText className="h-3.5 w-3.5" />
                Questions
              </div>
              <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                {exam.totalQuestions}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                Duration
              </div>
              <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                {formatDuration(exam.totalDurationSeconds)}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5" />
                Date
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {exam.date}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <User className="h-3.5 w-3.5" />
                Examiner
              </div>
              <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {exam.examiner}
              </p>
            </div>
          </div>
        </div>

        {/* Rules + Start Form */}
        <div className="space-y-5 p-5 sm:p-6">
          {/* BCS Rules Box */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-800 dark:text-slate-200">
              <ShieldCheck className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
              BCS Examination Rules
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>
                  <strong className="font-semibold text-emerald-700 dark:text-emerald-400">
                    +1.00
                  </strong>{" "}
                  mark for each correct answer.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                <span>
                  <strong className="font-semibold text-red-700 dark:text-red-400">
                    −0.50
                  </strong>{" "}
                  mark deducted for each wrong answer (strict BCS negative
                  marking).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    0.00
                  </strong>{" "}
                  marks for skipped questions. Tap a selected option again to
                  deselect it.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                <span>
                  All questions appear on a{" "}
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    single scrollable OMR sheet
                  </strong>
                  . Once started, the timer cannot be paused and auto-submits at{" "}
                  <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-xs dark:bg-slate-800">
                    00:00
                  </code>
                  .
                </span>
              </li>
            </ul>
          </div>

          {status === "waiting" ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/80 dark:bg-amber-950/30">
              <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Waiting for examiner to start the exam...
              </h2>
              <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                Your exam details and rules are ready. Refresh to check for the
                examiner&apos;s start signal.
              </p>
              <button
                type="button"
                onClick={onRefreshStatus}
                disabled={isRefreshingStatus}
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-wait disabled:opacity-60 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950/60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    isRefreshingStatus ? "animate-spin" : ""
                  }`}
                />
                Refresh Status
              </button>
              {statusRefreshError && (
                <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
                  {statusRefreshError}
                </p>
              )}
            </div>
          ) : status === "ended" ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Exam Ended — submissions are now closed
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                The examiner has closed this exam. You can no longer begin or
                submit an answer sheet.
              </p>
            </div>
          ) : (
            /* Candidate Name Form */
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="candidate-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Candidate Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="candidate-name"
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={candidateName}
                  onChange={(e) => {
                    setCandidateName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your full name (e.g., Rafi)"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950"
                />
                {error && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Exam
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
