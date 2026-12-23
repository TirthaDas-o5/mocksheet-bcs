import { NextRequest, NextResponse } from "next/server";
import { DIFFICULTY_CONFIG } from "@/lib/constants";
import { addSubmission, getExam } from "@/lib/db";
import { gradeSubmission } from "@/lib/scoring";
import type { Submission } from "@/lib/types";
import { validateSubmissionInput } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  const { examId } = await context.params;
  const trimmedId = examId?.trim();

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

  try {
    const exam = await getExam(trimmedId);
    if (!exam) {
      return NextResponse.json(
        { error: "Exam not found or has expired (exams expire after 48 hours)." },
        { status: 404 }
      );
    }

    const status = exam.status ?? "live";
    if (status === "waiting") {
      return NextResponse.json(
        { error: "This exam has not started yet. Please wait for the examiner." },
        { status: 409 }
      );
    }
    if (status === "ended") {
      return NextResponse.json(
        { error: "Exam ended — submissions are now closed." },
        { status: 409 }
      );
    }

    const validQuestionIds = new Set(exam.questions.map((q) => q.id));
    const validation = validateSubmissionInput(
      body,
      validQuestionIds,
      exam.totalDurationSeconds
    );
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { candidateName, answers, timeTakenSeconds } = validation.data;
    const graded = gradeSubmission(exam, answers);

    const submission: Submission = {
      candidateName,
      score: graded.score,
      correct: graded.correct,
      wrong: graded.wrong,
      skipped: graded.skipped,
      timeTakenSeconds,
      submittedAt: Date.now(),
      answers,
    };

    await addSubmission(exam.examId, submission);

    return NextResponse.json(
      {
        exam: {
          examId: exam.examId,
          title: exam.title,
          ...(exam.topic ? { topic: exam.topic } : {}),
          date: exam.date,
          examiner: exam.examiner,
          difficulty: exam.difficulty,
          difficultyLabel: DIFFICULTY_CONFIG[exam.difficulty].label,
          status,
          ...(exam.startedAt ? { startedAt: exam.startedAt } : {}),
          ...(exam.endedAt ? { endedAt: exam.endedAt } : {}),
          secondsPerQuestion: exam.secondsPerQuestion,
          totalQuestions: exam.questions.length,
          totalDurationSeconds: exam.totalDurationSeconds,
        },
        submission: {
          ...submission,
          accuracyPercent: graded.accuracyPercent,
          totalQuestions: exam.questions.length,
        },
        review: graded.review,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(`Failed to submit exam ${trimmedId}:`, error);
    return NextResponse.json(
      { error: "Failed to submit answer script. Please try again." },
      { status: 500 }
    );
  }
}
