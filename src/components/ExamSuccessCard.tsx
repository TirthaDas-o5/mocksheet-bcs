"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  User,
} from "lucide-react";
import { DIFFICULTY_CONFIG } from "@/lib/constants";
import { formatDuration, sanitizeFilenamePart } from "@/lib/format";
import type { CreateExamResponse } from "@/lib/types";

interface ExamSuccessCardProps {
  exam: CreateExamResponse;
  hostedExamSaved: boolean;
  onCreateAnother: () => void;
}

export function ExamSuccessCard({
  exam,
  hostedExamSaved,
  onCreateAnother,
}: ExamSuccessCardProps) {
  const [origin, setOrigin] = useState("");
  const [copiedField, setCopiedField] = useState<
    "candidate" | "admin" | "invite" | null
  >(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const candidateUrl = origin
    ? `${origin}${exam.candidatePath}`
    : exam.candidatePath;
  const adminUrl = origin ? `${origin}${exam.adminPath}` : exam.adminPath;

  async function copyText(
    text: string,
    field: "candidate" | "admin" | "invite"
  ) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  const whatsappInvite = [
    `*${exam.title}*${exam.topic ? ` — ${exam.topic}` : ""}`,
    "",
    `📝 *Questions:* ${exam.totalQuestions}`,
    `⏱️ *Duration:* ${formatDuration(exam.totalDurationSeconds)}`,
    `🎯 *Difficulty pace:* ${DIFFICULTY_CONFIG[exam.difficulty].shortLabel} (${exam.secondsPerQuestion}s/Q)`,
    "📊 *Scoring:* +1.00 / -0.50 / 0.00",
    "",
    `🔗 *Candidate Exam Link:*\n${candidateUrl}`,
  ].join("\n");

  function downloadAdminKey() {
    const content = [
      `Exam: ${exam.title}`,
      `Candidate Link: ${candidateUrl}`,
      `Secret Admin Dashboard: ${adminUrl}`,
      "",
      "Keep the admin dashboard URL private. Anyone with it can view exam results and control exam status.",
      "",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `MockSheet_${sanitizeFilenamePart(exam.title)}_Admin_Key.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <div className="border-b border-slate-100 p-5 sm:p-6 dark:border-slate-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:ring-emerald-800/80">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Exam Ready to Share
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {exam.title}
                </span>
                {exam.topic ? ` — ${exam.topic}` : ""}
              </p>
            </div>
          </div>

          {exam.storageMode === "memory" && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-300">
              <Database className="h-3 w-3" />
              Memory Mode (Local Dev)
            </span>
          )}
        </div>

        {/* Metadata pills */}
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/70">
            <User className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            {exam.examiner}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/70">
            <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            {exam.date}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/70">
            <FileText className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            {exam.totalQuestions} Questions
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/70">
            <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            {formatDuration(exam.totalDurationSeconds)} ({exam.difficultyLabel})
          </span>
        </div>
      </div>

      {!hostedExamSaved && (
        <p
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200"
        >
          This browser could not save the exam in My Hosted Exams. Download the
          admin key or save the private dashboard link somewhere safe.
        </p>
      )}

      {/* Links */}
      <div className="space-y-4 p-5 sm:p-6">
        {/* Candidate Link */}
        <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-800/70 dark:bg-blue-950/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-[#2563EB] dark:text-blue-400">
              1. Candidate Exam Link
            </label>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Share this in your study group chat
            </span>
          </div>

          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              readOnly
              value={candidateUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:border-blue-500"
              aria-label="Candidate Exam Link"
            />
            <div className="flex shrink-0 flex-wrap gap-2 sm:flex-nowrap">
              <button
                type="button"
                onClick={() => copyText(candidateUrl, "candidate")}
                className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-initial sm:px-3.5 ${
                  copiedField === "candidate"
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {copiedField === "candidate" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => copyText(whatsappInvite, "invite")}
                className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-initial sm:px-3.5 ${
                  copiedField === "invite"
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {copiedField === "invite" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy WhatsApp Invite
                  </>
                )}
              </button>

              <Link
                href={exam.candidatePath}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1d4ed8] sm:flex-initial sm:px-4"
              >
                Open Exam
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Secret Admin Link */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-800 dark:text-slate-200">
              <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              2. Secret Examiner Admin Link
            </label>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Do NOT share with candidates
            </span>
          </div>

          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              readOnly
              value={adminUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800 outline-none focus:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-slate-500"
              aria-label="Secret Examiner Admin Link"
            />
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => copyText(adminUrl, "admin")}
                className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:flex-initial ${
                  copiedField === "admin"
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {copiedField === "admin" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>

              <Link
                href={exam.adminPath}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 sm:flex-initial dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Dashboard
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          <button
            type="button"
            onClick={downloadAdminKey}
            className="mt-2.5 inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download Admin Key (.txt)
          </button>

          <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>
              <strong>Save this link privately!</strong> MockSheet has no user
              accounts or login. If you lose this URL, you won&apos;t be able to
              access the leaderboard or export the daily summary. Exams expire
              automatically after 48 hours.
            </p>
          </div>
        </div>

        {/* Footer action */}
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exam ID:{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {exam.examId}
            </code>
          </p>
          <button
            type="button"
            onClick={onCreateAnother}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Another Exam
          </button>
        </div>
      </div>
    </section>
  );
}
