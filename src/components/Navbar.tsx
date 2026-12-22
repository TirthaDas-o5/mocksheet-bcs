import type { ReactNode } from "react";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

interface NavbarProps {
  badge?: string;
  rightSlot?: ReactNode;
}

export function Navbar({
  badge = "BCS Standard • No Login",
  rightSlot,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-85 dark:text-slate-100"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
            <ClipboardCheck className="h-5 w-5" strokeWidth={2} />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
              MockSheet
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block dark:text-slate-400">
              Daily BCS Mock Exam Platform
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {rightSlot ?? (
            <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-[#2563EB] dark:border-blue-800/80 dark:bg-blue-950/60 dark:text-blue-400">
              {badge}
            </span>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
