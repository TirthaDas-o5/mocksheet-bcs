import { CORRECT_MARK, SKIPPED_MARK, WRONG_PENALTY } from "./constants";
import type {
  AdminDashboardSummary,
  AnswerStatus,
  Exam,
  GradedQuestionReview,
  OptionKey,
  QuestionAnalytics,
  RankedSubmission,
  Submission,
} from "./types";

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Calculate BCS score: +1.0 correct, -0.5 wrong, 0 skipped. */
export function calculateScore(correct: number, wrong: number): number {
  return roundTwo(correct * CORRECT_MARK - wrong * WRONG_PENALTY + 0 * SKIPPED_MARK);
}

/** Accuracy % among attempted questions (0 if none attempted). */
export function calculateAccuracyPercent(
  correct: number,
  wrong: number
): number {
  const attempted = correct + wrong;
  if (attempted === 0) return 0;
  return roundTwo((correct / attempted) * 100);
}

/** Grade a candidate's submitted answers server-side against the exam's answer key. */
export function gradeSubmission(
  exam: Exam,
  answers: Record<string, OptionKey>
): {
  score: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracyPercent: number;
  review: GradedQuestionReview[];
} {
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  const review: GradedQuestionReview[] = exam.questions.map((q) => {
    const userAnswer = answers[String(q.id)] ?? null;
    let status: AnswerStatus;

    if (!userAnswer) {
      status = "skipped";
      skipped++;
    } else if (userAnswer === q.correct_answer) {
      status = "correct";
      correct++;
    } else {
      status = "wrong";
      wrong++;
    }

    return {
      id: q.id,
      question: q.question,
      options: q.options,
      userAnswer,
      correct_answer: q.correct_answer,
      status,
      explanation: q.explanation,
    };
  });

  const score = calculateScore(correct, wrong);
  const accuracyPercent = calculateAccuracyPercent(correct, wrong);

  return {
    score,
    correct,
    wrong,
    skipped,
    accuracyPercent,
    review,
  };
}

/** Rank submissions by Score descending, tie-broken by Time Taken ascending (then earliest submit). */
export function rankSubmissions(submissions: Submission[]): RankedSubmission[] {
  const sorted = [...submissions].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.timeTakenSeconds !== b.timeTakenSeconds) {
      return a.timeTakenSeconds - b.timeTakenSeconds;
    }
    return a.submittedAt - b.submittedAt;
  });

  return sorted.map((sub, index) => ({
    ...sub,
    rank: index + 1,
    accuracyPercent: calculateAccuracyPercent(sub.correct, sub.wrong),
  }));
}

/** Compute live summary metrics for the examiner dashboard. */
export function computeSummary(
  submissions: Submission[]
): AdminDashboardSummary {
  const totalParticipants = submissions.length;
  if (totalParticipants === 0) {
    return {
      totalParticipants: 0,
      averageScore: 0,
      highestScore: null,
      lowestScore: null,
      averageAccuracyPercent: 0,
    };
  }

  let sum = 0;
  let accuracySum = 0;
  let highest = -Infinity;
  let lowest = Infinity;

  for (const sub of submissions) {
    sum += sub.score;
    accuracySum += calculateAccuracyPercent(sub.correct, sub.wrong);
    if (sub.score > highest) highest = sub.score;
    if (sub.score < lowest) lowest = sub.score;
  }

  return {
    totalParticipants,
    averageScore: roundTwo(sum / totalParticipants),
    highestScore: roundTwo(highest),
    lowestScore: roundTwo(lowest),
    averageAccuracyPercent: roundTwo(accuracySum / totalParticipants),
  };
}

/** Compute question-by-question accuracy breakdown across all submissions. */
export function computeQuestionAnalytics(
  exam: Exam,
  submissions: Submission[]
): {
  questionAnalytics: QuestionAnalytics[];
  mostMissedQuestions: QuestionAnalytics[];
} {
  const totalParticipants = submissions.length;

  const questionAnalytics: QuestionAnalytics[] = exam.questions.map(
    (q, index) => {
      let correctCount = 0;
      let wrongCount = 0;
      let skippedCount = 0;

      for (const sub of submissions) {
        const answer = sub.answers[String(q.id)];
        if (!answer) {
          skippedCount++;
        } else if (answer === q.correct_answer) {
          correctCount++;
        } else {
          wrongCount++;
        }
      }

      const missedCount = wrongCount + skippedCount;
      const accuracyPercent =
        totalParticipants === 0
          ? 0
          : roundTwo((correctCount / totalParticipants) * 100);

      return {
        id: q.id,
        questionNumber: index + 1,
        question: q.question,
        correct_answer: q.correct_answer,
        correctCount,
        wrongCount,
        skippedCount,
        missedCount,
        accuracyPercent,
      };
    }
  );

  const mostMissedQuestions = [...questionAnalytics].sort((a, b) => {
    if (b.missedCount !== a.missedCount) return b.missedCount - a.missedCount;
    if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
    return a.questionNumber - b.questionNumber;
  });

  return { questionAnalytics, mostMissedQuestions };
}
