import { NextRequest, NextResponse } from "next/server";
import { DIFFICULTY_CONFIG } from "@/lib/constants";
import { getExam } from "@/lib/db";
import type { PublicExamResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  const { examId } = await context.params;
  const trimmedId = examId?.trim();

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

    const response: PublicExamResponse = {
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
      // Explicitly strip correct_answer and explanation before submission
      questions: exam.questions.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
      })),
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error(`Failed to fetch exam ${trimmedId}:`, error);
    return NextResponse.json(
      { error: "Failed to load exam. Please try again." },
      { status: 500 }
    );
  }
}
