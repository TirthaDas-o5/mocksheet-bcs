"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileJson,
  Loader2,
  Send,
} from "lucide-react";
import { DIFFICULTY_CONFIG, SAMPLE_QUESTIONS_JSON } from "@/lib/constants";
import { formatDuration, getLocalTodayIso } from "@/lib/format";
import { saveHostedExam } from "@/lib/hostedExams";
import type { CreateExamResponse, DifficultyLevel } from "@/lib/types";
import { parseAndValidateQuestionsJson } from "@/lib/validation";
import { ExamSuccessCard } from "./ExamSuccessCard";

const DIFFICULTY_ORDER: DifficultyLevel[] = ["easy", "medium", "hard"];

export function ExamCreatorForm() {
  const [examiner, setExaminer] = useState("");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [date, setDate] = useState<string>("");

  useEffect(() => {
    setDate(getLocalTodayIso());
  }, []);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("easy");
  const [startImmediately, setStartImmediately] = useState(true);
  const [questionsJson, setQuestionsJson] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdExam, setCreatedExam] = useState<CreateExamResponse | null>(
    null
  );
  const [hostedExamSaved, setHostedExamSaved] = useState(true);

  // Live client-side validation for JSON textarea
  const jsonValidation = useMemo(() => {
    if (!questionsJson.trim()) {
      return null;
    }
    return parseAndValidateQuestionsJson(questionsJson);
  }, [questionsJson]);

  const validQuestionsCount = jsonValidation?.ok
    ? jsonValidation.data.length
    : 0;
  const secondsPerQuestion = DIFFICULTY_CONFIG[difficulty].secondsPerQuestion;
  const totalDurationSeconds = validQuestionsCount * secondsPerQuestion;

  const canSubmit =
    !isSubmitting &&
    examiner.trim().length > 0 &&
    title.trim().length > 0 &&
    jsonValidation?.ok === true;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);

    if (!examiner.trim()) {
      setSubmitError("Please enter the examiner name.");
      return;
    }
    if (!title.trim()) {
      setSubmitError("Please enter an exam title or name.");
      return;
    }
    if (!jsonValidation || !jsonValidation.ok) {
      setSubmitError(
        jsonValidation?.error ?? "Please paste valid JSON questions."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examiner: examiner.trim(),
          title: title.trim(),
          topic: topic.trim() || undefined,
          date: date || getLocalTodayIso(),
          difficulty,
          startImmediately,
          questions: jsonValidation.data,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setSubmitError(data.error ?? "Failed to create exam. Please try again.");
        return;
      }

      const created = data as CreateExamResponse;
      const origin = window.location.origin;
      const saved = saveHostedExam({
        examId: created.examId,
        title: created.title,
        date: created.date,
        examiner: created.examiner,
        difficulty: created.difficulty,
        totalQuestions: created.totalQuestions,
        adminUrl: `${origin}${created.adminPath}`,
        candidateUrl: `${origin}${created.candidatePath}`,
        createdAt: created.createdAt,
      });
      setHostedExamSaved(saved);
      setCreatedExam(created);
    } catch {
      setSubmitError(
        "Network error while creating the exam. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setCreatedExam(null);
    setTitle("");
    setTopic("");
    setStartImmediately(true);
    setQuestionsJson("");
    setDate(getLocalTodayIso());
    setSubmitError(null);
  }

  if (createdExam) {
    return (
      <ExamSuccessCard
        exam={createdExam}
        hostedExamSaved={hostedExamSaved}
        onCreateAnother={handleReset}
      />
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900"
      noValidate
    >
      <div className="border-b border-slate-100 px-5 py-4 sm:px-6 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Create Mock Exam
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Fill in the exam details and paste the JSON output from your LLM.
          Duration and negative marking (+1 / −0.5) are applied automatically.
        </p>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* Basic Details Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="examiner"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Examiner Name <span className="text-red-500">*</span>
            </label>
            <input
              id="examiner"
              type="text"
              required
              maxLength={100}
              value={examiner}
              onChange={(e) => setExaminer(e.target.value)}
              placeholder="e.g., Tanvir"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950"
            />
          </div>

          <div>
            <label
              htmlFor="exam-date"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Exam Date <span className="text-red-500">*</span>
            </label>
            <input
              id="exam-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-950"
            />
          </div>

          <div>
            <label
              htmlFor="exam-title"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Exam Title / Name <span className="text-red-500">*</span>
            </label>
            <input
              id="exam-title"
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Bangladesh Constitution — Part I & II"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950"
            />
          </div>

          <div>
            <label
              htmlFor="exam-topic"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Topic{" "}
              <span className="font-normal text-slate-400 dark:text-slate-500">
                (optional)
              </span>
            </label>
            <input
              id="exam-topic"
              type="text"
              maxLength={200}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Fundamental Rights, Liberation War 1971"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-950"
            />
          </div>
        </div>

        {/* Difficulty Selector */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Difficulty &amp; Pace
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {DIFFICULTY_ORDER.map((level) => {
              const meta = DIFFICULTY_CONFIG[level];
              const selected = difficulty === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    selected
                      ? "border-[#2563EB] bg-blue-50/60 ring-1 ring-[#2563EB] dark:border-blue-500 dark:bg-blue-950/40 dark:ring-blue-500"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-slate-600 dark:hover:bg-slate-800/60"
                  }`}
                  aria-pressed={selected}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        selected
                          ? "text-[#2563EB] dark:text-blue-400"
                          : "text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {meta.shortLabel}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        selected
                          ? "bg-[#2563EB] text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {meta.secondsPerQuestion}s/Q
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {meta.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-950/50">
          <input
            type="checkbox"
            checked={startImmediately}
            onChange={(event) => setStartImmediately(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB] accent-[#2563EB] focus:ring-blue-500 dark:border-slate-600"
          />
          <span>
            <span className="block font-semibold text-slate-800 dark:text-slate-200">
              Start immediately
            </span>
            <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
              Uncheck to keep the exam waiting until you start it from the
              examiner dashboard.
            </span>
          </span>
        </label>

        {/* Questions JSON Input */}
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="questions-json"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <FileJson className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              Questions JSON <span className="text-red-500">*</span>
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuestionsJson(SAMPLE_QUESTIONS_JSON)}
                className="text-xs font-medium text-[#2563EB] transition-colors hover:text-[#1d4ed8] dark:text-blue-400 dark:hover:text-blue-300"
              >
                Load sample JSON
              </button>
              {questionsJson && (
                <button
                  type="button"
                  onClick={() => setQuestionsJson("")}
                  className="text-xs font-medium text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            id="questions-json"
            rows={11}
            value={questionsJson}
            onChange={(e) => setQuestionsJson(e.target.value)}
            placeholder={`Paste { "questions": [...] } or a raw array [...] here.\n\nEach item needs: question, options (A, B, C, D), correct_answer (A|B|C|D), and explanation.`}
            spellCheck={false}
            className={`w-full rounded-lg border bg-slate-50/50 p-3.5 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 outline-none transition-colors dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 ${
              jsonValidation?.ok === true
                ? "border-emerald-300 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-emerald-700 dark:bg-slate-950 dark:focus:border-emerald-500 dark:focus:ring-emerald-950"
                : jsonValidation?.ok === false
                  ? "border-red-300 bg-white focus:border-red-500 focus:ring-2 focus:ring-red-100 dark:border-red-700 dark:bg-slate-950 dark:focus:border-red-500 dark:focus:ring-red-950"
                  : "border-slate-200 focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:focus:border-blue-500 dark:focus:bg-slate-950 dark:focus:ring-blue-950"
            }`}
          />

          {/* Live Validation Feedback */}
          {jsonValidation?.ok === true && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                Valid JSON — {validQuestionsCount}{" "}
                {validQuestionsCount === 1 ? "question" : "questions"} detected
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900 dark:text-emerald-200">
                <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Total Duration: {formatDuration(totalDurationSeconds)} (
                {secondsPerQuestion}s/Q)
              </span>
            </div>
          )}

          {jsonValidation?.ok === false && (
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/80 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
              <span>{jsonValidation.error}</span>
            </div>
          )}
        </div>

        {/* Live Exam Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-slate-600 dark:text-slate-400">
            <span>
              Questions:{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                {validQuestionsCount > 0 ? validQuestionsCount : "—"}
              </strong>
            </span>
            <span>
              Total Time:{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                {validQuestionsCount > 0
                  ? formatDuration(totalDurationSeconds)
                  : "—"}
              </strong>
            </span>
            <span>
              Scoring:{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                +1 / −0.5 / 0
              </strong>
            </span>
          </div>

          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Auto-expires in 48 hours
          </span>
        </div>

        {/* Submit Error */}
        {submitError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-800/80 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating Exam...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Create Exam &amp; Generate Links
            </>
          )}
        </button>
      </div>
    </form>
  );
}
