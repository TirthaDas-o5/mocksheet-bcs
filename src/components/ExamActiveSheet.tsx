"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ListOrdered,
  Loader2,
  Send,
  X,
  ChevronDown,
} from "lucide-react";
import { OPTION_KEYS } from "@/lib/constants";
import { formatCountdown } from "@/lib/format";
import type { OptionKey, PublicExamResponse } from "@/lib/types";
import { ThemeToggle } from "./ThemeToggle";

interface ExamActiveSheetProps {
  exam: PublicExamResponse;
  candidateName: string;
  answers: Record<string, OptionKey>;
  remainingSeconds: number;
  isSubmitting: boolean;
  submitError: string | null;
  onSelectOption: (questionId: number, option: OptionKey) => void;
  onSubmitExam: () => void;
}

export function ExamActiveSheet({
  exam,
  candidateName,
  answers,
  remainingSeconds,
  isSubmitting,
  submitError,
  onSelectOption,
  onSubmitExam,
}: ExamActiveSheetProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);

  const totalQuestions = exam.totalQuestions;
  const answeredCount = exam.questions.reduce(
    (count, q) => (answers[String(q.id)] ? count + 1 : count),
    0
  );
  const skippedCount = totalQuestions - answeredCount;
  const progressPercent =
    totalQuestions === 0 ? 0 : Math.round((answeredCount / totalQuestions) * 100);

  const isCritical = remainingSeconds <= 30;
  const isWarning = remainingSeconds > 30 && remainingSeconds <= 120;

  const timerClass = isCritical
    ? "border-red-300 bg-red-50 text-red-700 animate-pulse dark:border-red-700 dark:bg-red-950/60 dark:text-red-300"
    : isWarning
      ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
      : "border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100";

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto max-w-4xl px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Brand + Title */}
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white sm:flex">
                <ClipboardCheck className="h-4.5 w-4.5" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                  {exam.title}
                </h1>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Candidate: <span className="font-medium">{candidateName}</span>
                </p>
              </div>
            </div>

            {/* Right Controls: Counter (desktop) + Timer + Theme Toggle */}
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400" />
                {answeredCount} / {totalQuestions} answered
              </span>

              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums transition-colors sm:px-3 ${timerClass}`}
                aria-live="polite"
                aria-label="Time remaining"
              >
                <Clock className="h-4 w-4 shrink-0" />
                {formatCountdown(remainingSeconds)}
              </div>

              <ThemeToggle />
            </div>
          </div>

          {/* Mobile Answered Counter Row */}
          <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-600 sm:hidden dark:text-slate-400">
            <span>
              <strong className="text-slate-900 dark:text-slate-100">
                {answeredCount} / {totalQuestions}
              </strong>{" "}
              answered
            </span>
            <span>{skippedCount} skipped</span>
          </div>

          <div className="mt-2">
            <button
              type="button"
              onClick={() => setNavigatorOpen((open) => !open)}
              aria-expanded={navigatorOpen}
              aria-controls="question-jump-navigator"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ListOrdered className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400" />
              Jump to question
              <span className="text-slate-500 dark:text-slate-400">
                ({answeredCount}/{totalQuestions})
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  navigatorOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {navigatorOpen && (
            <nav
              id="question-jump-navigator"
              aria-label="Question jump navigator"
              className="mt-2 max-h-[35vh] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-950/70"
            >
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
                {exam.questions.map((question, index) => {
                  const answered = Boolean(answers[String(question.id)]);
                  return (
                    <button
                      key={question.id}
                      type="button"
                      aria-label={`Go to question ${index + 1}${
                        answered ? ", answered" : ", unanswered"
                      }`}
                      onClick={() => {
                        document
                          .getElementById(`question-${question.id}`)
                          ?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                        if (
                          window.matchMedia("(max-width: 639px)").matches
                        ) {
                          setNavigatorOpen(false);
                        }
                      }}
                      className={`flex h-8 items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
                        answered
                          ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
                          : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800"
                      }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
        </div>

        {/* Thin Progress Bar */}
        <div className="h-0.5 w-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-[#2563EB] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Scrollable Question Sheet */}
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <span>
            Scoring:{" "}
            <strong className="text-emerald-700 dark:text-emerald-400">+1</strong>{" "}
            correct •{" "}
            <strong className="text-red-700 dark:text-red-400">−0.5</strong>{" "}
            wrong •{" "}
            <strong className="text-slate-900 dark:text-slate-200">0</strong>{" "}
            skipped
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Tap a selected option again to deselect
          </span>
        </div>

        {submitError && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-800/80 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="space-y-4">
          {exam.questions.map((question, index) => {
            const selectedOption = answers[String(question.id)] ?? null;
            return (
              <article
                key={question.id}
                id={`question-${question.id}`}
                className="scroll-mt-36 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-colors sm:p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center justify-center rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                      selectedOption
                        ? "bg-[#2563EB] text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    Q{index + 1}
                  </span>
                  <h2 className="text-[15px] font-medium leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
                    {question.question}
                  </h2>
                </div>

                {/* OMR Option Cards */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {OPTION_KEYS.map((key) => {
                    const isSelected = selectedOption === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSelectOption(question.id, key)}
                        disabled={isSubmitting}
                        aria-pressed={isSelected}
                        className={`group flex min-h-12 w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors disabled:opacity-70 ${
                          isSelected
                            ? "border-[#2563EB] bg-blue-50/70 text-slate-900 ring-1 ring-[#2563EB] dark:border-blue-500 dark:bg-blue-950/45 dark:text-slate-100 dark:ring-blue-500"
                            : "border-slate-200 bg-slate-50/40 text-slate-800 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800/60"
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                            isSelected
                              ? "border-[#2563EB] bg-[#2563EB] text-white"
                              : "border-slate-300 bg-white text-slate-600 group-hover:border-slate-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:group-hover:border-slate-500"
                          }`}
                        >
                          {key}
                        </span>
                        <span className="leading-snug">
                          {question.options[key]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Submit Section */}
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-slate-100">
                {answeredCount}
              </strong>{" "}
              answered •{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                {skippedCount}
              </strong>{" "}
              skipped out of {totalQuestions}
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Exam
                </>
              )}
            </button>
          </div>
        </section>
      </main>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-confirm-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
                  <AlertTriangle className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2
                    id="submit-confirm-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-100"
                  >
                    Submit Answer Script?
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    You won&apos;t be able to change your answers after
                    submitting.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Close confirmation dialog"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-800/70 dark:bg-blue-950/35">
                <p className="text-lg font-bold text-[#2563EB] dark:text-blue-400">
                  {answeredCount}
                </p>
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Answered
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-lg font-bold text-slate-700 dark:text-slate-200">
                  {skippedCount}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Skipped
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
                  {formatCountdown(remainingSeconds)}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Time Left
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isSubmitting}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Review Answers
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setConfirmOpen(false);
                  onSubmitExam();
                }}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
