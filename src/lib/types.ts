export type OptionKey = "A" | "B" | "C" | "D";

export type DifficultyLevel = "easy" | "medium" | "hard";

export type ExamStatus = "waiting" | "live" | "ended";

export type AnswerStatus = "correct" | "wrong" | "skipped";

export interface QuestionOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export interface Question {
  id: number;
  question: string;
  options: QuestionOptions;
  correct_answer: OptionKey;
  explanation: string;
}

export interface PublicQuestion {
  id: number;
  question: string;
  options: QuestionOptions;
}

export interface Exam {
  examId: string;
  adminSecret: string;
  title: string;
  topic?: string;
  date: string; // YYYY-MM-DD
  examiner: string;
  difficulty: DifficultyLevel;
  status?: ExamStatus;
  startedAt?: string;
  endedAt?: string;
  secondsPerQuestion: number;
  totalDurationSeconds: number;
  createdAt: number;
  questions: Question[];
}

export interface PublicExamResponse {
  examId: string;
  title: string;
  topic?: string;
  date: string;
  examiner: string;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  status?: ExamStatus;
  startedAt?: string;
  endedAt?: string;
  secondsPerQuestion: number;
  totalQuestions: number;
  totalDurationSeconds: number;
  createdAt: number;
  questions: PublicQuestion[];
}

export interface CreateExamResponse {
  examId: string;
  adminSecret: string;
  title: string;
  topic?: string;
  date: string;
  examiner: string;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  status?: ExamStatus;
  startedAt?: string;
  endedAt?: string;
  secondsPerQuestion: number;
  totalQuestions: number;
  totalDurationSeconds: number;
  createdAt: number;
  storageMode: "redis" | "memory";
  candidatePath: string;
  adminPath: string;
}

export interface Submission {
  candidateName: string;
  score: number;
  correct: number;
  wrong: number;
  skipped: number;
  timeTakenSeconds: number;
  submittedAt: number;
  answers: Record<string, OptionKey>;
}

export interface GradedQuestionReview {
  id: number;
  question: string;
  options: QuestionOptions;
  userAnswer: OptionKey | null;
  correct_answer: OptionKey;
  status: AnswerStatus;
  explanation: string;
}

export interface SubmitExamResponse {
  exam: Omit<PublicExamResponse, "questions" | "createdAt">;
  submission: Submission & {
    accuracyPercent: number;
    totalQuestions: number;
  };
  review: GradedQuestionReview[];
}

export interface RankedSubmission extends Submission {
  rank: number;
  accuracyPercent: number;
}

export interface QuestionAnalytics {
  id: number;
  questionNumber: number;
  question: string;
  correct_answer: OptionKey;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  missedCount: number;
  accuracyPercent: number;
}

export interface AdminDashboardSummary {
  totalParticipants: number;
  averageScore: number;
  highestScore: number | null;
  lowestScore: number | null;
  averageAccuracyPercent: number;
}

export interface AdminDashboardResponse {
  exam: Omit<PublicExamResponse, "questions">;
  summary: AdminDashboardSummary;
  leaderboard: RankedSubmission[];
  questionAnalytics: QuestionAnalytics[];
  mostMissedQuestions: QuestionAnalytics[];
}
