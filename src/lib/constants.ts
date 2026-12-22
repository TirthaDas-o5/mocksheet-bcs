import type { DifficultyLevel, OptionKey } from "./types";

/** 48-hour TTL in seconds for exams and submissions */
export const EXAM_TTL_SECONDS = 172_800;

/** Maximum allowed questions per exam (covers 200-question full BCS mock) */
export const MAX_QUESTIONS_PER_EXAM = 250;

/** BCS Preliminary scoring standard */
export const CORRECT_MARK = 1.0;
export const WRONG_PENALTY = 0.5;
export const SKIPPED_MARK = 0.0;

/** Valid MCQ option keys */
export const OPTION_KEYS: readonly OptionKey[] = ["A", "B", "C", "D"] as const;

/** Dynamic timing rules scaled by difficulty */
export const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  { label: string; shortLabel: string; secondsPerQuestion: number; description: string }
> = {
  easy: {
    label: "Easy (BCS Standard)",
    shortLabel: "Easy",
    secondsPerQuestion: 36,
    description: "Official BPSC pace (200Q in 120 min)",
  },
  medium: {
    label: "Medium",
    shortLabel: "Medium",
    secondsPerQuestion: 30,
    description: "Tighter pace to build recall speed",
  },
  hard: {
    label: "Hard (Pressure Mode)",
    shortLabel: "Hard",
    secondsPerQuestion: 25,
    description: "High-speed pressure simulation",
  },
};

/** Master AI Prompt copied by Question Setters for ChatGPT / Gemini */
export const MASTER_AI_PROMPT = `Act as a Bangladesh Civil Service (BCS) Preliminary Examination question setter. Based STRICTLY on the attached book pages/images, generate [INSERT NUMBER, e.g., 20] high-standard multiple-choice questions (MCQs).

Rules:
1. Do not use outside knowledge; every question and answer must be verifiable from the provided pages.
2. Match BCS Preliminary standards (include factual, conceptual, and "which of the following is true/false" style questions).
3. Use the exact language of the source text (Bangla or English).
4. Each question must have exactly 4 options (A, B, C, D) and 1 clearly correct answer.
5. Provide a 1-2 sentence explanation referencing the specific fact from the page.

Output ONLY valid JSON in the exact structure below (no markdown formatting blocks, no conversational text before or after):

{
  "questions": [
    {
      "id": 1,
      "question": "Question text here",
      "options": {
        "A": "Option A",
        "B": "Option B",
        "C": "Option C",
        "D": "Option D"
      },
      "correct_answer": "A",
      "explanation": "Brief explanation based on the text."
    }
  ]
}`;

/** Sample MCQ JSON (English + Bangla) for quick local testing */
export const SAMPLE_QUESTIONS_JSON = `{
  "questions": [
    {
      "id": 1,
      "question": "বাংলাদেশের সংবিধান কবে কার্যকর হয়?",
      "options": {
        "A": "৪ নভেম্বর ১৯৭২",
        "B": "১৬ ডিসেম্বর ১৯৭২",
        "C": "২৬ মার্চ ১৯৭১",
        "D": "১০ এপ্রিল ১৯৭১"
      },
      "correct_answer": "B",
      "explanation": "১৯৭২ সালের ৪ নভেম্বর গণপরিষদে গৃহীত হওয়ার পর ১৬ ডিসেম্বর ১৯৭২ তারিখে সংবিধান কার্যকর হয়।"
    },
    {
      "id": 2,
      "question": "Which part of the Bangladesh Constitution covers Fundamental Rights?",
      "options": {
        "A": "Part I",
        "B": "Part II",
        "C": "Part III",
        "D": "Part IV"
      },
      "correct_answer": "C",
      "explanation": "Part III (Articles 26 to 47A) guarantees Fundamental Rights to citizens."
    }
  ]
}`;
