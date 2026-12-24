"use client";

import type { RefObject } from "react";
import {
  Check,
  ClipboardCheck,
  Clock3,
  Crosshair,
  Flame,
  ShieldCheck,
  SkipForward,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import {
  getEarnedBadge,
  type EarnedBadgeIconName,
  type EarnedBadgeTone,
} from "@/lib/resultCardHelpers";
import type { SubmitExamResponse } from "@/lib/types";

const BADGE_ICONS = {
  ShieldCheck,
  Crosshair,
  Zap,
  TrendingUp,
  Flame,
} satisfies Record<EarnedBadgeIconName, typeof ShieldCheck>;

const BADGE_TONES: Record<
  EarnedBadgeTone,
  { surface: string; icon: string; glow: string }
> = {
  emerald: {
    surface: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    icon: "text-emerald-300",
    glow: "rgba(52, 211, 153, 0.24)",
  },
  cyan: {
    surface: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
    icon: "text-cyan-300",
    glow: "rgba(34, 211, 238, 0.24)",
  },
  amber: {
    surface: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    icon: "text-amber-300",
    glow: "rgba(251, 191, 36, 0.24)",
  },
  blue: {
    surface: "border-blue-400/30 bg-blue-400/10 text-blue-200",
    icon: "text-blue-300",
    glow: "rgba(96, 165, 250, 0.24)",
  },
  rose: {
    surface: "border-rose-400/30 bg-rose-400/10 text-rose-200",
    icon: "text-rose-300",
    glow: "rgba(251, 113, 133, 0.24)",
  },
};

interface ResultCardProps {
  result: SubmitExamResponse;
  cardRef?: RefObject<HTMLDivElement | null>;
  scale?: number;
}

export function ResultCard({
  result,
  cardRef,
  scale = 1,
}: ResultCardProps) {
  const { exam, submission } = result;
  const total = submission.totalQuestions;
  const badge = getEarnedBadge({
    correct: submission.correct,
    wrong: submission.wrong,
    skipped: submission.skipped,
    total,
    timeTakenSec: submission.timeTakenSeconds,
    totalTimeSec: exam.totalDurationSeconds,
  });
  const BadgeIcon = BADGE_ICONS[badge.iconName];
  const tone = BADGE_TONES[badge.tone];
  const progress =
    total > 0 ? Math.max(0, Math.min(submission.score / total, 1)) : 0;
  const circumference = 2 * Math.PI * 66;
  const correctMarks = submission.correct.toFixed(2);
  const wrongMarks = (submission.wrong * 0.5).toFixed(2);
  const timeTaken = formatCardDuration(submission.timeTakenSeconds);
  const secondsPerQuestion =
    total > 0 ? (submission.timeTakenSeconds / total).toFixed(1) : "0.0";
  const topic = exam.topic?.trim() || "BCS Special Test";

  return (
    <div
      ref={cardRef}
      className="relative flex h-[540px] w-[540px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-[#09151A] to-[#0D1B24] p-6 font-sans text-white"
      style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148, 190, 202, 0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 190, 202, 0.2) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
          maskImage:
            "linear-gradient(to bottom, black 0%, transparent 85%)",
        }}
      />

      <header className="relative z-10 flex h-9 items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
            <ClipboardCheck className="h-[18px] w-[18px]" strokeWidth={2} />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-white">
              MockSheet
            </p>
            <p className="mt-0.5 text-[9px] font-medium tracking-wide text-slate-400">
              mocksheet-bcs.vercel.app
            </p>
          </div>
        </div>
      </header>

      <section className="relative z-10 rounded-2xl border border-[#1E3A44] bg-[#0F222A]/80 p-5 shadow-2xl backdrop-blur-md">
        <div className="text-center">
          <span className="inline-flex max-w-full items-center rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
            <span className="truncate">{topic}</span>
          </span>
          <h1 className="mt-2 truncate text-[17px] font-bold tracking-tight text-white">
            {exam.title} ({total} Qs)
          </h1>
          <div className="mt-1 flex items-center justify-center gap-2 text-[10px] text-slate-400">
            <span className="max-w-[260px] truncate font-medium text-slate-200">
              {submission.candidateName}
            </span>
            <span className="text-slate-600">•</span>
            <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5">
              {exam.date}
            </span>
          </div>
        </div>

        <div className="mt-2 flex flex-col items-center">
          <div className="relative flex h-[166px] w-[166px] items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-3 rounded-full blur-2xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(6,182,212,0.15), rgba(37,99,235,0.06) 60%, transparent 72%)",
              }}
            />
            <svg
              aria-label={`Score progress: ${Math.round(progress * 100)} percent`}
              className="absolute inset-0 -rotate-90"
              viewBox="0 0 160 160"
              role="img"
            >
              <defs>
                <linearGradient
                  id="result-card-ring-gradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#06B6D4" />
                  <stop offset="100%" stopColor="#2563EB" />
                </linearGradient>
              </defs>
              <circle
                cx="80"
                cy="80"
                r="66"
                fill="none"
                stroke="#1E3A44"
                strokeWidth="7"
              />
              <circle
                cx="80"
                cy="80"
                r="66"
                fill="none"
                stroke="url(#result-card-ring-gradient)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
              />
            </svg>
            <div className="relative text-center">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Net Score
              </p>
              <p className="mt-1 text-[34px] font-extrabold leading-none tracking-tight text-white tabular-nums">
                {submission.score.toFixed(2)}
                <span className="ml-1 text-sm font-semibold text-slate-400">
                  / {total}
                </span>
              </p>
              <p className="mt-2 text-[8px] font-medium tracking-[0.08em] text-slate-400">
                NET MARKS (+{correctMarks}, -{wrongMarks})
              </p>
            </div>
          </div>

          <div
            className={`-mt-1 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold tracking-wide ${tone.surface}`}
            style={{ boxShadow: `0 0 22px ${tone.glow}` }}
          >
            <BadgeIcon className={`h-4 w-4 ${tone.icon}`} strokeWidth={2.2} />
            {badge.label}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          <StatBox
            icon={<Clock3 className="h-3.5 w-3.5" />}
            label="Time Taken"
            value={timeTaken}
            detail={`${secondsPerQuestion} s/Q`}
            tone="cyan"
          />
          <StatBox
            icon={<Check className="h-3.5 w-3.5" />}
            label="Correct"
            value={String(submission.correct)}
            detail={`+${correctMarks} marks`}
            tone="emerald"
          />
          <StatBox
            icon={<X className="h-3.5 w-3.5" />}
            label="Wrong"
            value={String(submission.wrong)}
            detail={`-${wrongMarks} marks`}
            tone="rose"
          />
          <StatBox
            icon={<SkipForward className="h-3.5 w-3.5" />}
            label="Skipped"
            value={String(submission.skipped)}
            detail="0 marks"
            tone="slate"
          />
        </div>
      </section>

      <footer className="relative z-10 flex h-7 items-center justify-between gap-2">
        <p className="truncate text-[10px] font-medium tracking-wide text-slate-400">
          Challenge this exam at mocksheet-bcs.vercel.app
        </p>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2.5 py-1 text-[9px] font-semibold text-emerald-200">
          <ShieldCheck className="h-3 w-3 text-emerald-300" />
          Verified Score
        </span>
      </footer>
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
  tone: "cyan" | "emerald" | "rose" | "slate";
}) {
  const tones = {
    cyan: "text-cyan-300",
    emerald: "text-emerald-300",
    rose: "text-rose-300",
    slate: "text-slate-300",
  };

  return (
    <div className="min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.035] px-2 py-2.5 text-center">
      <div
        className={`flex items-center justify-center gap-1 text-[8px] font-semibold uppercase tracking-[0.08em] text-slate-400`}
      >
        <span className={tones[tone]}>{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1.5 truncate text-[14px] font-bold leading-tight text-white tabular-nums">
        {value}
      </p>
      <p className={`mt-1 truncate text-[8px] font-semibold ${tones[tone]}`}>
        {detail}
      </p>
    </div>
  );
}

function formatCardDuration(timeTakenSec: number): string {
  const safe = Math.max(0, Math.round(timeTakenSec));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}
