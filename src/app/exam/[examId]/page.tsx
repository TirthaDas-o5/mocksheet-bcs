import type { Metadata } from "next";
import { ExamRoomClient } from "@/components/ExamRoomClient";

export const metadata: Metadata = {
  title: "Exam Room — MockSheet",
  description:
    "Take a timed BCS Preliminary mock exam with automatic negative marking and instant explanation review.",
};

export default async function ExamPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const { examId } = await params;
  return <ExamRoomClient examId={examId} />;
}
