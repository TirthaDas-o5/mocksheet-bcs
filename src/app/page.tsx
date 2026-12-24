import { Navbar } from "@/components/Navbar";
import { MasterPromptCard } from "@/components/MasterPromptCard";
import { ExamCreatorForm } from "@/components/ExamCreatorForm";
import { HostedExamsVault } from "@/components/HostedExamsVault";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Turn today&apos;s reading pages into a timed BCS mock exam.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Generate MCQs from your book or PDF with an AI assistant, paste the
            JSON below, and share one clean exam link with your study group. No
            accounts required.
          </p>
        </div>

        {/* Stacked Setter Workflow */}
        <div className="space-y-5">
          <HostedExamsVault />
          <MasterPromptCard />
          <ExamCreatorForm />
        </div>

        {/* Footer */}
        <footer className="mt-8 border-t border-slate-200 pt-5 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
          MockSheet • BCS Preliminary Standard (+1.0 / −0.5 / 0) • Exams expire
          automatically after 48 hours.
        </footer>
      </main>
    </div>
  );
}
