import { NextRequest, NextResponse } from "next/server";
import { DIFFICULTY_CONFIG } from "@/lib/constants";
import { getExam, getSubmissions } from "@/lib/db";
import { secretsEqual } from "@/lib/ids";
import {
  computeQuestionAnalytics,
  computeSummary,
  rankSubmissions,
} from "@/lib/scoring";
import type { AdminDashboardResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  const { examId } = await context.params;
  const trimmedId = examId?.trim();
  const key = request.nextUrl.searchParams.get("key")?.trim() ?? "";

  if (!trimmedId) {
    return NextResponse.json({ error: "Exam ID is required." }, { status: 400 });
  }

  try {
    const exam = await getExam(trimmedId);
    if (!exam) {
      return NextResponse.json(
        { error: "Exam not found or has expired (exams expire after 48 hours)." },
        { status: 404 }
      );
    }

    if (!key || !secretsEqual(key, exam.adminSecret)) {
      return NextResponse.json(
        { error: "Unauthorized. Invalid or missing admin key." },
        { status: 403 }
      );
    }

    const submissions = await getSubmissions(exam.examId);
    const leaderboard = rankSubmissions(submissions);
    const summary = computeSummary(submissions);
    const { questionAnalytics, mostMissedQuestions } = computeQuestionAnalytics(
      exam,
      submissions
    );

    const response: AdminDashboardResponse = {
      exam: {
        examId: exam.examId,
        title: exam.title,
        ...(exam.topic ? { topic: exam.topic } : {}),
        date: exam.date,
        examiner: exam.examiner,
        difficulty: exam.difficulty,
        difficultyLabel: DIFFICULTY_CONFIG[exam.difficulty].label,
        status: exam.status ?? "live",
        ...(exam.startedAt ? { startedAt: exam.startedAt } : {}),
        ...(exam.endedAt ? { endedAt: exam.endedAt } : {}),
        secondsPerQuestion: exam.secondsPerQuestion,
        totalQuestions: exam.questions.length,
        totalDurationSeconds: exam.totalDurationSeconds,
        createdAt: exam.createdAt,
      },
      summary,
      leaderboard,
      questionAnalytics,
      mostMissedQuestions,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error(`Failed to fetch admin dashboard for ${trimmedId}:`, error);
    return NextResponse.json(
      { error: "Failed to load examiner dashboard. Please try again." },
      { status: 500 }
    );
  }
}
