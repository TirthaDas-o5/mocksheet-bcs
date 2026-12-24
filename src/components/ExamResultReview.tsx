"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toPng } from "html-to-image";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Home,
  Image as ImageIcon,
  Loader2,
  MinusCircle,
  RotateCcw,
  Share2,
  Target,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { OPTION_KEYS } from "@/lib/constants";
import { formatDuration, formatScore, sanitizeFilenamePart } from "@/lib/format";
import {
  downloadMarkdownFile,
  generateCandidateReviewMarkdown,
  getCandidateReviewFilename,
} from "@/lib/markdown";
import type { SubmitExamResponse } from "@/lib/types";
import { ResultCard } from "./ResultCard";

interface ExamResultReviewProps {
  result: SubmitExamResponse;
  onTakeAsAnother: () => void;
}

export function ExamResultReview({
  result,
  onTakeAsAnother,
}: ExamResultReviewProps) {
  const { exam, submission, review } = result;
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);
  const [isDownloadingCard, setIsDownloadingCard] = useState(false);
  const [cardDownloadError, setCardDownloadError] = useState<string | null>(
    null
  );
  const previewFrameRef = useRef<HTMLDivElement>(null);
  const resultCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shareModalOpen || !previewFrameRef.current) return;

    const frame = previewFrameRef.current;
    const updateScale = () => {
      setPreviewScale(Math.min(1, frame.clientWidth / 540));
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [shareModalOpen]);

  function handleDownloadMarkdown() {
    const filename = getCandidateReviewFilename(result);
    const content = generateCandidateReviewMarkdown(result);
    downloadMarkdownFile(filename, content);
  }

  async function handleDownloadResultCard() {
    const card = resultCardRef.current;
    if (!card) {
      setCardDownloadError("The result card preview is not ready yet.");
      return;
    }

    setIsDownloadingCard(true);
    setCardDownloadError(null);
    try {
      await document.fonts.ready;
      const imageUrl = await toPng(card, {
        cacheBust: true,
        pixelRatio: 2,
        style: { transform: "none" },
      });
      const link = document.createElement("a");
      const topic = exam.topic?.trim() || exam.title;
      link.download = `MockSheet_${exam.date}_${sanitizeFilenamePart(topic)}_Result.png`;
      link.href = imageUrl;
      link.click();
    } catch (error) {
      setCardDownloadError(
        error instanceof Error
          ? `Could not create the result card image: ${error.message}`
          : "Could not create the result card image. Please try again."
      );
    } finally {
      setIsDownloadingCard(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Scorecard */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 p-5 sm:p-6 dark:border-slate-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Trophy className="h-3.5 w-3.5" />
                Result Published
              </span>
              <h1 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                {exam.title}
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                Candidate:{" "}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {submission.candidateName}
                </strong>
                {exam.topic ? ` • ${exam.topic}` : ""} • {exam.date}
              </p>
            </div>

            {/* Primary Score Badge */}
            <div className="flex w-fit flex-col items-start rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-3 sm:items-end dark:border-blue-800/80 dark:bg-blue-950/40">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB] dark:text-blue-400">
                Final Score
              </span>
              <p className="mt-0.5 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
                {formatScore(submission.score)}
                <span className="ml-1 text-base font-semibold text-slate-500 dark:text-slate-400">
                  / {submission.totalQuestions}
                </span>
              </p>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-800/70 dark:bg-emerald-950/35">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Correct
              </div>
              <p className="mt-1 text-lg font-bold text-emerald-800 tabular-nums dark:text-emerald-300">
                {submission.correct}
              </p>
            </div>

            <div className="rounded-lg border border-red-200 bg-red-50/60 p-3 dark:border-red-800/70 dark:bg-red-950/35">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-red-700 dark:text-red-400">
                <XCircle className="h-3.5 w-3.5" />
                Wrong
              </div>
              <p className="mt-1 text-lg font-bold text-red-800 tabular-nums dark:text-red-300">
                {submission.wrong}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <MinusCircle className="h-3.5 w-3.5" />
                Skipped
              </div>
              <p className="mt-1 text-lg font-bold text-slate-800 tabular-nums dark:text-slate-200">
                {submission.skipped}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <Target className="h-3.5 w-3.5" />
                Accuracy
              </div>
              <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {submission.accuracyPercent}%
              </p>
            </div>

            <div className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-1 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                Time Taken
              </div>
              <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatDuration(submission.timeTakenSeconds)}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
          >
            <Download className="h-4 w-4" />
            Download Explanations (.md)
          </button>
          <button
            type="button"
            onClick={() => {
              setCardDownloadError(null);
              setShareModalOpen(true);
            }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Share2 className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
            Share Result Card
          </button>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onTakeAsAnother}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Take Exam as Another Candidate
            </button>

            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
          </div>
        </div>
      </section>

      {shareModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-result-card-title"
        >
          <div className="max-h-[96vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2
                  id="share-result-card-title"
                  className="text-base font-bold text-white"
                >
                  Share Result Card
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Download a square PNG to share your score.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close result card preview"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              ref={previewFrameRef}
              className="relative mx-auto aspect-square w-full max-w-[540px] overflow-hidden rounded-3xl"
            >
              <ResultCard
                result={result}
                cardRef={resultCardRef}
                scale={previewScale}
              />
            </div>

            {cardDownloadError && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-800/70 bg-red-950/50 px-3 py-2 text-xs text-red-200"
              >
                {cardDownloadError}
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleDownloadResultCard()}
              disabled={isDownloadingCard}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-wait disabled:opacity-70"
            >
              {isDownloadingCard ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
              {isDownloadingCard
                ? "Preparing PNG..."
                : "Download Result Card (PNG)"}
            </button>
          </div>
        </div>
      )}

      {/* Full Question-by-Question Review */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Answer Key &amp; Explanations
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {review.length} questions
          </span>
        </div>

        {review.map((item, index) => {
          const cardBorderClass =
            item.status === "correct"
              ? "border-emerald-200 dark:border-emerald-800/70"
              : item.status === "wrong"
                ? "border-red-200 dark:border-red-800/70"
                : "border-slate-200 dark:border-slate-800";

          const statusBadgeClass =
            item.status === "correct"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/80"
              : item.status === "wrong"
                ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/80"
                : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";

          return (
            <article
              key={item.id}
              className={`rounded-xl border bg-white p-4 shadow-xs transition-colors sm:p-5 dark:bg-slate-900 ${cardBorderClass}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                    Q{index + 1}
                  </span>
                  <h3 className="text-[15px] font-medium leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
                    {item.question}
                  </h3>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass}`}
                >
                  {item.status === "correct" && (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Correct (+1)
                    </>
                  )}
                  {item.status === "wrong" && (
                    <>
                      <XCircle className="h-3.5 w-3.5" />
                      Wrong (−0.5)
                    </>
                  )}
                  {item.status === "skipped" && (
                    <>
                      <MinusCircle className="h-3.5 w-3.5" />
                      Skipped (0)
                    </>
                  )}
                </span>
              </div>

              {/* Options */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {OPTION_KEYS.map((key) => {
                  const isCorrect = key === item.correct_answer;
                  const isUserChoice = key === item.userAnswer;
                  const isWrongChoice = isUserChoice && !isCorrect;

                  const optionClass = isCorrect
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/45 dark:text-emerald-100"
                    : isWrongChoice
                      ? "border-red-300 bg-red-50 text-red-950 dark:border-red-700 dark:bg-red-950/45 dark:text-red-100"
                      : "border-slate-200 bg-slate-50/50 text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300";

                  const bubbleClass = isCorrect
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : isWrongChoice
                      ? "border-red-600 bg-red-600 text-white"
                      : "border-slate-300 bg-white text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400";

                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-sm ${optionClass}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${bubbleClass}`}
                        >
                          {key}
                        </span>
                        <span className="leading-snug">
                          {item.options[key]}
                        </span>
                      </div>

                      {isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {isWrongChoice && (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Meta & Explanation */}
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                <div className="mb-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span>
                    Your Answer:{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {item.userAnswer ?? "Skipped"}
                    </strong>
                  </span>
                  <span>
                    Correct Answer:{" "}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {item.correct_answer}
                    </strong>
                  </span>
                </div>
                <p className="flex items-start gap-2">
                  <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-blue-400" />
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-slate-100">
                      Explanation:
                    </strong>{" "}
                    {item.explanation}
                  </span>
                </p>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
