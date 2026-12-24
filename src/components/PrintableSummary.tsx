import { ClipboardCheck } from "lucide-react";
import { formatDuration, formatScore } from "@/lib/format";
import type { AdminDashboardResponse } from "@/lib/types";

export function PrintableSummary({
  data,
}: {
  data: AdminDashboardResponse;
}) {
  const { exam, summary, leaderboard, mostMissedQuestions } = data;

  return (
    <article className="printable-summary hidden print:block">
      <header className="print-summary-header">
        <div className="print-brand">
          <span className="print-logo">
            <ClipboardCheck aria-hidden="true" />
          </span>
          <span>MockSheet</span>
        </div>
        <p className="print-report-label">Daily Exam Summary</p>
        <h1>{exam.title}</h1>
        {exam.topic && <p className="print-topic">{exam.topic}</p>}

        <dl className="print-metadata">
          <div>
            <dt>Date</dt>
            <dd>{exam.date}</dd>
          </div>
          <div>
            <dt>Examiner</dt>
            <dd>{exam.examiner}</dd>
          </div>
          <div>
            <dt>Difficulty</dt>
            <dd>
              {exam.difficultyLabel} ({exam.secondsPerQuestion}s/Q)
            </dd>
          </div>
          <div>
            <dt>Total Questions</dt>
            <dd>{exam.totalQuestions}</dd>
          </div>
        </dl>
      </header>

      <section className="print-section">
        <h2>Summary</h2>
        <div className="print-metrics">
          <Metric label="Total Candidates" value={summary.totalParticipants} />
          <Metric
            label="Average Score"
            value={`${formatScore(summary.averageScore)} / ${exam.totalQuestions}`}
          />
          <Metric
            label="Highest Score"
            value={
              summary.highestScore === null
                ? "—"
                : `${formatScore(summary.highestScore)} / ${exam.totalQuestions}`
            }
          />
          <Metric
            label="Average Accuracy"
            value={`${summary.averageAccuracyPercent}%`}
          />
        </div>
      </section>

      <section className="print-section">
        <h2>Ranked Leaderboard</h2>
        {leaderboard.length === 0 ? (
          <p className="print-empty">No submissions yet.</p>
        ) : (
          <table className="print-table print-leaderboard">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Candidate Name</th>
                <th>Score</th>
                <th>Correct</th>
                <th>Wrong</th>
                <th>Skipped</th>
                <th>Accuracy %</th>
                <th>Time Taken</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row) => (
                <tr key={`${row.rank}-${row.candidateName}-${row.submittedAt}`}>
                  <td>{row.rank}</td>
                  <td>{row.candidateName}</td>
                  <td>
                    {formatScore(row.score)} / {exam.totalQuestions}
                  </td>
                  <td>{row.correct}</td>
                  <td>{row.wrong}</td>
                  <td>{row.skipped}</td>
                  <td>{row.accuracyPercent}%</td>
                  <td>{formatDuration(row.timeTakenSeconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="print-section">
        <h2>Group Weak Spots</h2>
        {summary.totalParticipants === 0 ? (
          <p className="print-empty">
            No submissions yet to analyze question-level weak spots.
          </p>
        ) : mostMissedQuestions.length === 0 ? (
          <p className="print-empty">No weak spots recorded.</p>
        ) : (
          <table className="print-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Question Text</th>
                <th>Correct Answer</th>
                <th>Missed By</th>
              </tr>
            </thead>
            <tbody>
              {mostMissedQuestions.map((question) => {
                const missPercent =
                  Math.round(
                    (question.missedCount / summary.totalParticipants) * 1000
                  ) / 10;
                return (
                  <tr key={question.id}>
                    <td>Q#{question.questionNumber}</td>
                    <td>{question.question}</td>
                    <td>{question.correct_answer}</td>
                    <td>{missPercent}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="print-metric">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
