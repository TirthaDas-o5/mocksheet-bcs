import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Examiner Dashboard — MockSheet",
  description: "View MockSheet exam results, leaderboard rankings, and weak spots.",
};

export default async function ExamAdminPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const { examId } = await params;
  return <AdminDashboardClient examId={examId} />;
}
