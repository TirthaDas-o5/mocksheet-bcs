import { MAX_QUESTIONS_PER_EXAM, OPTION_KEYS } from "./constants";
import type {
  DifficultyLevel,
  OptionKey,
  Question,
  QuestionOptions,
} from "./types";

export interface ValidationFailure {
  ok: false;
  error: string;
}

export interface ValidationSuccess<T> {
  ok: true;
  data: T;
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

export interface ValidatedExamInput {
  examiner: string;
  title: string;
  topic?: string;
  date: string;
  difficulty: DifficultyLevel;
  startImmediately: boolean;
  questions: Question[];
}

export interface ValidatedSubmissionInput {
  candidateName: string;
  answers: Record<string, OptionKey>;
  timeTakenSeconds: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOptionKey(value: string): value is OptionKey {
  return (OPTION_KEYS as readonly string[]).includes(value);
}

function isDifficultyLevel(value: string): value is DifficultyLevel {
  return value === "easy" || value === "medium" || value === "hard";
}

function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === dateStr;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Validate a single question item against the MockSheet schema. */
function validateQuestion(
  raw: unknown,
  index: number
): ValidationResult<Question> {
  const label = `Question #${index + 1}`;
  if (!isPlainObject(raw)) {
    return { ok: false, error: `${label} must be a JSON object.` };
  }

  let id = index + 1;
  if (raw.id !== undefined) {
    if (
      typeof raw.id !== "number" ||
      !Number.isInteger(raw.id) ||
      raw.id <= 0
    ) {
      return { ok: false, error: `${label} has an invalid "id" (must be a positive integer).` };
    }
    id = raw.id;
  }

  if (typeof raw.question !== "string" || !raw.question.trim()) {
    return { ok: false, error: `${label} is missing a non-empty "question" string.` };
  }

  if (!isPlainObject(raw.options)) {
    return { ok: false, error: `${label} is missing an "options" object with A, B, C, D.` };
  }

  const options: Partial<QuestionOptions> = {};
  for (const key of OPTION_KEYS) {
    const optValue = raw.options[key];
    if (typeof optValue !== "string" || !optValue.trim()) {
      return {
        ok: false,
        error: `${label} is missing a non-empty option "${key}".`,
      };
    }
    options[key] = optValue.trim();
  }

  if (typeof raw.correct_answer !== "string") {
    return {
      ok: false,
      error: `${label} is missing "correct_answer" (must be A, B, C, or D).`,
    };
  }
  const normalizedCorrect = raw.correct_answer.trim().toUpperCase();
  if (!isOptionKey(normalizedCorrect)) {
    return {
      ok: false,
      error: `${label} has invalid "correct_answer": "${raw.correct_answer}". Expected A, B, C, or D.`,
    };
  }

  if (typeof raw.explanation !== "string" || !raw.explanation.trim()) {
    return {
      ok: false,
      error: `${label} is missing a non-empty "explanation" string.`,
    };
  }

  return {
    ok: true,
    data: {
      id,
      question: raw.question.trim(),
      options: options as QuestionOptions,
      correct_answer: normalizedCorrect,
      explanation: raw.explanation.trim(),
    },
  };
}

/** Validate an array (or { questions: [...] } wrapper) of MCQ items. */
export function validateQuestionsList(
  rawInput: unknown
): ValidationResult<Question[]> {
  let rawQuestions: unknown = rawInput;
  if (isPlainObject(rawInput) && "questions" in rawInput) {
    rawQuestions = rawInput.questions;
  }

  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    return {
      ok: false,
      error:
        'Provide a non-empty JSON array of questions (or an object with a non-empty "questions" array).',
    };
  }

  if (rawQuestions.length > MAX_QUESTIONS_PER_EXAM) {
    return {
      ok: false,
      error: `Too many questions. Maximum allowed per exam is ${MAX_QUESTIONS_PER_EXAM}.`,
    };
  }

  const seenIds = new Set<number>();
  const questions: Question[] = [];
  for (let i = 0; i < rawQuestions.length; i++) {
    const result = validateQuestion(rawQuestions[i], i);
    if (!result.ok) {
      return result;
    }
    if (seenIds.has(result.data.id)) {
      return {
        ok: false,
        error: `Duplicate question id "${result.data.id}" found at Question #${i + 1}.`,
      };
    }
    seenIds.add(result.data.id);
    questions.push(result.data);
  }

  return { ok: true, data: questions };
}

/** Parse raw JSON text from the textarea and validate every question item. */
export function parseAndValidateQuestionsJson(
  rawText: string
): ValidationResult<Question[]> {
  let normalized = rawText.trim();
  if (!normalized) {
    return { ok: false, error: "Paste the AI-generated JSON questions above." };
  }

  const fencedContent = normalized.match(
    /^```(?:[ \t]*[a-zA-Z0-9_-]+)?[ \t]*\r?\n([\s\S]*?)\r?\n?```$/
  );
  if (fencedContent) {
    normalized = fencedContent[1].trim();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Check brackets, quotes, and commas.";
    return { ok: false, error: `Invalid JSON syntax: ${message}` };
  }

  return validateQuestionsList(parsed);
}

/** Validate the payload for POST /api/exams. */
export function validateCreateExamInput(
  body: unknown
): ValidationResult<ValidatedExamInput> {
  if (!isPlainObject(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const examiner =
    typeof body.examiner === "string" ? body.examiner.trim() : "";
  if (!examiner) {
    return { ok: false, error: "Examiner name is required." };
  }
  if (examiner.length > 100) {
    return { ok: false, error: "Examiner name must be 100 characters or fewer." };
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return { ok: false, error: "Exam title / name is required." };
  }
  if (title.length > 200) {
    return { ok: false, error: "Exam title must be 200 characters or fewer." };
  }

  let topic: string | undefined;
  if (body.topic !== undefined && body.topic !== null) {
    if (typeof body.topic !== "string") {
      return { ok: false, error: "Topic must be a string." };
    }
    const trimmedTopic = body.topic.trim();
    if (trimmedTopic.length > 200) {
      return { ok: false, error: "Topic must be 200 characters or fewer." };
    }
    if (trimmedTopic) {
      topic = trimmedTopic;
    }
  }

  let date = todayIsoDate();
  if (body.date !== undefined && body.date !== "") {
    if (typeof body.date !== "string" || !isValidIsoDate(body.date.trim())) {
      return {
        ok: false,
        error: "Invalid exam date. Expected YYYY-MM-DD format.",
      };
    }
    date = body.date.trim();
  }

  const rawDifficulty =
    typeof body.difficulty === "string"
      ? body.difficulty.trim().toLowerCase()
      : "";
  if (!isDifficultyLevel(rawDifficulty)) {
    return {
      ok: false,
      error: 'Invalid difficulty level. Expected "easy", "medium", or "hard".',
    };
  }

  const startImmediately =
    body.startImmediately === undefined ? true : body.startImmediately;
  if (typeof startImmediately !== "boolean") {
    return { ok: false, error: "Start immediately must be a boolean." };
  }

  const questionsResult = validateQuestionsList(body.questions);
  if (!questionsResult.ok) {
    return questionsResult;
  }

  return {
    ok: true,
    data: {
      examiner,
      title,
      ...(topic ? { topic } : {}),
      date,
      difficulty: rawDifficulty,
      startImmediately,
      questions: questionsResult.data,
    },
  };
}

/** Validate the payload for POST /api/exams/[examId]/submit. */
export function validateSubmissionInput(
  body: unknown,
  validQuestionIds: Set<number>,
  maxDurationSeconds: number
): ValidationResult<ValidatedSubmissionInput> {
  if (!isPlainObject(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const candidateName =
    typeof body.candidateName === "string" ? body.candidateName.trim() : "";
  if (!candidateName) {
    return { ok: false, error: "Candidate name is required." };
  }
  if (candidateName.length > 100) {
    return {
      ok: false,
      error: "Candidate name must be 100 characters or fewer.",
    };
  }

  const rawAnswers = body.answers ?? {};
  if (!isPlainObject(rawAnswers)) {
    return { ok: false, error: '"answers" must be an object mapping question IDs to options.' };
  }

  const answers: Record<string, OptionKey> = {};
  for (const [key, value] of Object.entries(rawAnswers)) {
    if (value === null || value === undefined || value === "") {
      continue;
    }
    const numericId = Number(key);
    if (!Number.isInteger(numericId) || !validQuestionIds.has(numericId)) {
      continue;
    }
    if (typeof value !== "string") {
      return {
        ok: false,
        error: `Invalid answer for question "${key}". Expected A, B, C, or D.`,
      };
    }
    const normalized = value.trim().toUpperCase();
    if (!isOptionKey(normalized)) {
      return {
        ok: false,
        error: `Invalid answer "${value}" for question "${key}". Expected A, B, C, or D.`,
      };
    }
    answers[String(numericId)] = normalized;
  }

  const rawTime = body.timeTakenSeconds;
  if (
    typeof rawTime !== "number" ||
    !Number.isFinite(rawTime) ||
    rawTime < 0
  ) {
    return {
      ok: false,
      error: '"timeTakenSeconds" must be a non-negative number.',
    };
  }

  const timeTakenSeconds = Math.min(
    Math.round(rawTime),
    Math.max(0, maxDurationSeconds)
  );

  return {
    ok: true,
    data: {
      candidateName,
      answers,
      timeTakenSeconds,
    },
  };
}
