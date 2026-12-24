"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import {
  getHostedExams,
  removeHostedExam,
  subscribeToHostedExamChanges,
  type HostedExamEntry,
} from "@/lib/hostedExams";
import { DIFFICULTY_CONFIG } from "@/lib/constants";

export function HostedExamsVault() {
  const [exams, setExams] = useState<HostedExamEntry[] | null>(null);
  const [copiedExamId, setCopiedExamId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);

  const refreshExams = useCallback(() => {
    setExams(getHostedExams());
  }, []);

  useEffect(() => {
    refreshExams();
    const unsubscribe = subscribeToHostedExamChanges(refreshExams);
    const expiryCheck = window.setInterval(refreshExams, 60_000);
    return () => {
      unsubscribe();
      window.clearInterval(expiryCheck);
    };
  }, [refreshExams]);

  async function copyCandidateLink(exam: HostedExamEntry) {
    try {
      await navigator.clipboard.writeText(exam.candidateUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = exam.candidateUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopiedExamId(exam.examId);
    window.setTimeout(() => {
      setCopiedExamId((current) =>
        current === exam.examId ? null : current
      );
    }, 2000);
  }

  function dismissExam(examId: string) {
    removeHostedExam(examId);
  }

  if (!exams || exams.length === 0) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
      <button
        type="button"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        aria-controls="hosted-exams-list"
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left sm:px-6"
      >
        <span>
          <span className="block text-base font-semibold text-slate-900 dark:text-slate-100">
            My Hosted Exams
          </span>
          <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
            Private dashboard links saved in this browser
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-400">
          {exams.length}
        </span>
      </button>

      {expanded && (
        <div
          id="hosted-exams-list"
          className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800"
        >
          {exams.map((exam) => (
            <article
              key={exam.examId}
              className="flex flex-col gap-3 px-5 py-4 sm:px-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {exam.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {exam.date} <span aria-hidden="true">·</span>{" "}
                    {exam.totalQuestions} questions{" "}
                    <span aria-hidden="true">·</span>{" "}
                    {DIFFICULTY_CONFIG[exam.difficulty].shortLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissExam(exam.examId)}
                  aria-label={`Remove ${exam.title} from My Hosted Exams`}
                  title="Remove from this browser"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/30 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={exam.adminUrl}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
                >
                  Open Admin Dashboard
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => void copyCandidateLink(exam)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    copiedExamId === exam.examId
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {copiedExamId === exam.examId ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Candidate Link
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
