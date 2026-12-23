import { NextRequest, NextResponse } from "next/server";
import { DIFFICULTY_CONFIG } from "@/lib/constants";
import { getExam, getStorageMode, saveExam } from "@/lib/db";
import { generateAdminSecret, generateExamId } from "@/lib/ids";
import type { CreateExamResponse, Exam } from "@/lib/types";
import { validateCreateExamInput } from "@/lib/validation";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const validation = validateCreateExamInput(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const { examiner, title, topic, date, difficulty, startImmediately, questions } =
    validation.data;
  const difficultyMeta = DIFFICULTY_CONFIG[difficulty];

  try {
    // Generate a collision-free examId
    let examId = generateExamId();
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await getExam(examId);
      if (!existing) break;
      examId = generateExamId();
    }

    const adminSecret = generateAdminSecret();
    const totalDurationSeconds =
      questions.length * difficultyMeta.secondsPerQuestion;
    const createdAt = Date.now();
    const status = startImmediately ? "live" : "waiting";
    const startedAt = startImmediately
      ? new Date(createdAt).toISOString()
      : undefined;

    const exam: Exam = {
      examId,
      adminSecret,
      title,
      ...(topic ? { topic } : {}),
      date,
      examiner,
      difficulty,
      status,
      ...(startedAt ? { startedAt } : {}),
      secondsPerQuestion: difficultyMeta.secondsPerQuestion,
      totalDurationSeconds,
      createdAt,
      questions,
    };

    await saveExam(exam);

    const response: CreateExamResponse = {
      examId,
      adminSecret,
      title,
      ...(topic ? { topic } : {}),
      date,
      examiner,
      difficulty,
      difficultyLabel: difficultyMeta.label,
      status,
      ...(startedAt ? { startedAt } : {}),
      secondsPerQuestion: difficultyMeta.secondsPerQuestion,
      totalQuestions: questions.length,
      totalDurationSeconds,
      createdAt,
      storageMode: getStorageMode(),
      candidatePath: `/exam/${examId}`,
      adminPath: `/exam/${examId}/admin?key=${adminSecret}`,
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error("Failed to create exam:", error);
    return NextResponse.json(
      { error: "Failed to save exam. Please try again." },
      { status: 500 }
    );
  }
}
