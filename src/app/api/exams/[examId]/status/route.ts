import { NextRequest, NextResponse } from "next/server";
import { DIFFICULTY_CONFIG } from "@/lib/constants";
import { getExam, updateExamStatus } from "@/lib/db";
import { secretsEqual } from "@/lib/ids";
import type { ExamStatus, PublicExamResponse } from "@/lib/types";

function isExamStatus(value: unknown): value is ExamStatus {
  return value === "waiting" || value === "live" || value === "ended";
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  const { examId } = await context.params;
  const trimmedId = examId?.trim();
  const key = request.nextUrl.searchParams.get("key")?.trim() ?? "";

  if (!trimmedId) {
    return NextResponse.json({ error: "Exam ID is required." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const requestedStatus =
    typeof body === "object" && body !== null && "status" in body
      ? body.status
      : undefined;
  if (!isExamStatus(requestedStatus)) {
    return NextResponse.json(
      { error: 'Invalid exam status. Expected "waiting", "live", or "ended".' },
      { status: 400 }
    );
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

    const updatedExam = await updateExamStatus(
      exam.examId,
      requestedStatus,
      new Date().toISOString()
    );
    if (!updatedExam) {
      return NextResponse.json(
        { error: "Exam not found or has expired (exams expire after 48 hours)." },
        { status: 404 }
      );
    }

    const response: Omit<PublicExamResponse, "questions"> = {
      examId: updatedExam.examId,
      title: updatedExam.title,
      ...(updatedExam.topic ? { topic: updatedExam.topic } : {}),
      date: updatedExam.date,
      examiner: updatedExam.examiner,
      difficulty: updatedExam.difficulty,
      difficultyLabel: DIFFICULTY_CONFIG[updatedExam.difficulty].label,
      status: updatedExam.status ?? "live",
      ...(updatedExam.startedAt ? { startedAt: updatedExam.startedAt } : {}),
      ...(updatedExam.endedAt ? { endedAt: updatedExam.endedAt } : {}),
      secondsPerQuestion: updatedExam.secondsPerQuestion,
      totalQuestions: updatedExam.questions.length,
      totalDurationSeconds: updatedExam.totalDurationSeconds,
      createdAt: updatedExam.createdAt,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error(`Failed to update exam status for ${trimmedId}:`, error);
    return NextResponse.json(
      { error: "Failed to update exam status. Please try again." },
      { status: 500 }
    );
  }
}
