import { formatDuration, formatScore, sanitizeFilenamePart } from "./format";
import type {
  AdminDashboardResponse,
  AnswerStatus,
  SubmitExamResponse,
} from "./types";

function statusLabel(status: AnswerStatus): { label: string; emoji: string } {
  switch (status) {
    case "correct":
      return { label: "Correct", emoji: "✅" };
    case "wrong":
      return { label: "Wrong", emoji: "❌" };
    case "skipped":
      return { label: "Skipped", emoji: "⏭️" };
  }
}

/** Build the filename `MockSheet_[Topic]_Review.md` (falls back to title if topic is unset). */
export function getCandidateReviewFilename(
  result: SubmitExamResponse
): string {
  const baseName = result.exam.topic?.trim() || result.exam.title;
  return `MockSheet_${sanitizeFilenamePart(baseName)}_Review.md`;
}

/** Generate Markdown content for the candidate's personal explanation sheet. */
export function generateCandidateReviewMarkdown(
  result: SubmitExamResponse
): string {
  const { exam, submission, review } = result;
  const formattedTime = formatDuration(submission.timeTakenSeconds);

  const lines: string[] = [
    `# MockSheet Practice Review: ${exam.title}`,
    ...(exam.topic ? [`- **Topic:** ${exam.topic}`] : []),
    `- **Candidate:** ${submission.candidateName}`,
    `- **Date:** ${exam.date} | **Examiner:** ${exam.examiner}`,
    `- **Difficulty:** ${exam.difficultyLabel} (${exam.secondsPerQuestion}s/Q)`,
    `- **Final Score:** ${formatScore(submission.score)} / ${submission.totalQuestions} (Correct: ${submission.correct} | Wrong: ${submission.wrong} | Skipped: ${submission.skipped})`,
    `- **Accuracy:** ${submission.accuracyPercent}%`,
    `- **Time Taken:** ${formattedTime}`,
    "",
    "---",
    "",
    "## Detailed Question & Explanation Key",
    "",
  ];

  review.forEach((item, index) => {
    const { label, emoji } = statusLabel(item.status);
    const userAnswerText = item.userAnswer ?? "Skipped";

    lines.push(
      `### ${index + 1}. ${item.question}`,
      `- **A)** ${item.options.A}`,
      `- **B)** ${item.options.B}`,
      `- **C)** ${item.options.C}`,
      `- **D)** ${item.options.D}`,
      "",
      `- **Your Answer:** ${userAnswerText}`,
      `- **Status:** ${label} ${emoji}`,
      `- **Correct Answer:** **${item.correct_answer}**`,
      `- **Explanation:** ${item.explanation}`,
      ""
    );
  });

  return lines.join("\n");
}

/** Escape pipe characters so Markdown table cells stay intact. */
function escapeMdCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

/** Build the filename `MockSheet_[YYYY-MM-DD]_[Topic]_Results.md` (falls back to title if topic is unset). */
export function getExaminerSummaryFilename(
  data: AdminDashboardResponse
): string {
  const baseName = data.exam.topic?.trim() || data.exam.title;
  return `MockSheet_${data.exam.date}_${sanitizeFilenamePart(baseName)}_Results.md`;
}

/** Generate Markdown content for the examiner's daily summary report. */
export function generateExaminerSummaryMarkdown(
  data: AdminDashboardResponse
): string {
  const { exam, summary, leaderboard, mostMissedQuestions } = data;
  const totalParticipants = summary.totalParticipants;

  const lines: string[] = [
    `# MockSheet Daily BCS Summary: ${exam.title}`,
    ...(exam.topic ? [`- **Topic:** ${exam.topic}`] : []),
    `- **Date:** ${exam.date}`,
    `- **Examiner:** ${exam.examiner}`,
    `- **Difficulty:** ${exam.difficultyLabel} (${exam.secondsPerQuestion}s per question)`,
    `- **Total Questions:** ${exam.totalQuestions} | **Total Candidates:** ${totalParticipants}`,
    "",
    "## Summary Stats",
    `- **Average Score:** ${formatScore(summary.averageScore)} / ${exam.totalQuestions}`,
    `- **Highest Score:** ${summary.highestScore !== null ? `${formatScore(summary.highestScore)} / ${exam.totalQuestions}` : "—"}`,
    `- **Average Accuracy:** ${summary.averageAccuracyPercent}%`,
    "",
    "## Final Leaderboard",
  ];

  if (leaderboard.length === 0) {
    lines.push("", "_No submissions recorded yet._", "");
  } else {
    lines.push(
      "| Rank | Candidate Name | Score | Correct | Wrong | Skipped | Accuracy | Time Taken |",
      "| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |"
    );
    for (const row of leaderboard) {
      lines.push(
        `| ${row.rank} | ${escapeMdCell(row.candidateName)} | **${formatScore(row.score)}** | ${row.correct} | ${row.wrong} | ${row.skipped} | ${row.accuracyPercent}% | ${formatDuration(row.timeTakenSeconds)} |`
      );
    }
    lines.push("");
  }

  lines.push("## Group Weak Spots (Most Missed Questions)");
  if (totalParticipants === 0) {
    lines.push("_No submissions yet to analyze question-level weak spots._");
  } else {
    const missedItems = mostMissedQuestions.filter((q) => q.missedCount > 0);
    if (missedItems.length === 0) {
      lines.push("🎉 Every candidate answered all questions correctly!");
    } else {
      for (const q of missedItems) {
        const missPercent =
          Math.round((q.missedCount / totalParticipants) * 1000) / 10;
        lines.push(
          `- **Q${q.questionNumber}:** ${escapeMdCell(q.question)} — Correct: **${q.correct_answer}** *(Missed by ${missPercent}% · Wrong: ${q.wrongCount}, Skipped: ${q.skippedCount})*`
        );
      }
    }
  }

  lines.push("");
  return lines.join("\n");
}

/** Trigger a client-side Markdown (.md) file download using a Blob URL. */
export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
