# MockSheet — Daily BCS Mock Exam Platform

> A lightweight, login-free web app that converts exact book/PDF pages into timed, BCS-standard MCQ exams with automatic negative marking, single-page scrollable OMR layouts, and instant Markdown (`.md`) score/explanation exports.

## Project Identity & Branding

* **App Name:** MockSheet
* **Tagline:** Turn today's reading pages into a timed BCS mock exam.
* **Suggested Repo Name:** `mocksheet-bcs`
* **Exported File Naming Convention:**
  * Candidate Review: `MockSheet_[Topic]_Review.md`
  * Examiner Daily Summary: `MockSheet_[YYYY-MM-DD]_[Topic]_Results.md`
* **UI Aesthetic:** Minimalist SaaS light theme, subtle blue accents (`#2563EB`), clean typography (`Hind Siliguri` for Bangla + `Inter` for English), distraction-free exam mode.

---

> **Instructions for AI Coding Assistant (Google Antigravity / Vibe Coding Context):** You are acting as a Senior Full-Stack Developer helping build and deploy **MockSheet**. Read this entire specification carefully before writing code. Follow the exact branding, data schemas, scoring rules, timing calculations, UI layouts, and Markdown export templates defined below. Keep the architecture lightweight, zero-auth, mobile-first (most candidates will use smartphones), and ready for one-click deployment on **Vercel**.

---

## 1. Project Overview & Problem Statement

A friction-free, zero-login web application built for a Bangladesh Civil Service (BCS) Preliminary study group. Every day, a designated "Question Setter" reads assigned book pages/PDFs, uses an external LLM (ChatGPT/Gemini) to generate structured JSON MCQs strictly from those pages, and pastes the JSON into **MockSheet**. The app generates a shareable exam link for candidates and a secret admin link for the setter, simulating official BPSC exam conditions with dynamic difficulty-based timing, negative marking, real-time leaderboard tracking, and downloadable `.md` (Markdown) reports.

---

## 2. Tech Stack & Hosting Architecture

* **Framework:** Next.js 15 (App Router) with TypeScript
* **Styling:** Tailwind CSS v4 (Mobile-first, minimalist light/dark themes, Bangla & English font support — `Hind Siliguri` + `Inter`, subtle `#2563EB` blue accent)
* **Database / Ephemeral Storage:** Upstash Redis (via `@upstash/redis` or Vercel KV)
  * *Why Redis?* Zero schema migrations, ultra-fast reads/writes, and native **TTL (Time-To-Live)** support. Every exam key automatically expires after **48 hours** (`ex: 172800`), keeping the database completely clean without manual maintenance.
  * *Local Dev Fallback:* Structure the `db.ts` helper to support an in-memory mock store when `UPSTASH_REDIS_REST_URL` is not set so local testing works immediately.
* **Hosting:** GitHub repository connected to **Vercel** (Free Hobby Tier).
* **File Exports:** 100% client-side Markdown (`.md`) file generation using native browser `Blob` and `URL.createObjectURL`.

---

## 3. Core Rules & Exam Engine Logic

### A. BCS Preliminary Scoring Standard

* **Correct Answer:** `+1.00` mark
* **Wrong Answer:** `-0.50` marks (strict BCS negative marking)
* **Unanswered / Skipped:** `0.00` marks
* **Formula:** `Total Score = (Correct_Count * 1.0) - (Wrong_Count * 0.5)`

### B. Dynamic Timing Formula (Difficulty Scaling)

Official BCS Preliminary standard is 200 questions in 120 minutes (`36 seconds` per question). Time scales downward as difficulty rises to train speed under pressure:

* **Easy (BCS Standard):** `36 seconds` per question
* **Medium:** `30 seconds` per question
* **Hard (Pressure Mode):** `25 seconds` per question
* **Calculation:** `totalTimeInSeconds = totalQuestions * secondsPerQuestion`

### C. Duplicate Submission Handling (Balanced Approach)

* Use a soft `localStorage` flag (`mocksheet_submitted_[examId] = true`) that shows a friendly warning banner (*"You have already submitted this exam on this device"*) while still allowing a **"Take Exam as Another Candidate"** button in case two friends share the same phone/laptop.

---

## 4. User Workflows & Pages

### Route 1: `/` — Question Setter Portal (Home Page)

1. **"Copy Master AI Prompt" Card:**
   * A collapsible box with a one-click **"Copy Prompt"** button containing the exact prompt the setter pastes into ChatGPT/Gemini alongside photos/PDFs of their daily book pages.
2. **Exam Creation Form:**
   * **Examiner Name** (Text input, required)
   * **Exam Title / Topic** (Text input, e.g., *Bangladesh Affairs - Liberation War 1971*, required)
   * **Exam Date** (Date picker, defaults to today)
   * **Difficulty Level** (Radio/Select: `Easy (36s/Q - BCS Standard)`, `Medium (30s/Q)`, `Hard (25s/Q)`)
   * **Start timing:** Choose **Start immediately** (default) or leave the exam waiting for the examiner to start it from the dashboard.
   * **Questions JSON Input** (Large monospace textarea where the setter pastes the AI's JSON response; surrounding Markdown code fences, with or without a language label, are stripped automatically)
   * **Live Validator:** Validates JSON syntax, ensures every question has `question`, `options` (`A`, `B`, `C`, `D`), `correct_answer` (`A|B|C|D`), and `explanation`. Displays question count and auto-calculated exam duration before submission.
3. **Post-Creation Success Screen:**
   * Generates a unique `examId` (e.g., 8-char alphanumeric) and `adminSecret` (16-char token).
   * Displays two copyable URLs:
     1. **Candidate Exam Link:** `https://<domain>/exam/<examId>` (for the group chat)
     2. **Private Examiner Dashboard Link:** `https://<domain>/exam/<examId>/admin?key=<adminSecret>` (with a warning to bookmark/save it)
   * Includes a **Copy WhatsApp Invite** action with the exam details, scoring, duration, pace, and candidate link, plus a **Download Admin Key (.txt)** offline backup.
   * The home page's **My Hosted Exams** vault saves private dashboard links in this browser's local storage, newest first, and removes entries after 48 hours. It can reopen the dashboard or copy the candidate link; clearing browser storage or switching devices removes access to the local vault, so download or securely save the admin key for backup. MockSheet has no account-based recovery.

---

### Route 2: `/exam/[examId]` — Candidate Exam Room

1. **Lobby / Pre-Exam Screen:**
   * Displays: Exam Title, Topic, Date, Examiner Name, Total Questions, Total Time Allowed, and Difficulty Mode.
   * **Preset BCS Examination Rules Box:**
     * Each correct answer carries `+1` mark.
     * Each wrong answer deducts `0.50` marks.
     * Unanswered questions carry `0` marks.
     * Once started, the countdown timer cannot be paused.
     * The exam will auto-submit immediately when the timer reaches `00:00`.
   * **Candidate Name Input** (Required) + **"Start Exam"** button.
   * **Waiting exams** show the rules and exam details, then refresh status manually or poll periodically until the examiner starts the exam. **Ended exams** display that submissions are closed.
2. **Active Exam Interface (Single Scrollable Question Paper):**
   * **Sticky Top Header:** Shows **MockSheet** branding + Exam Title, live countdown timer (turns red and pulses under 60 seconds), and live counter (`Answered: X / Total`).
   * **Single Scrollable Sheet:** Renders all questions vertically on one scrollable page (mimicking a printed BCS OMR question sheet so candidates can easily skip tough questions and scroll back).
   * **Question Jump Navigator:** A collapsed-by-default responsive grid lets candidates jump to any numbered question and marks answered questions.
   * **OMR-Style Option Selection:** Clicking an option selects it; clicking the same selected option again **deselects** it (crucial in BCS so candidates can leave doubtful questions blank to avoid `-0.50` negative marks).
   * **Bottom Submit Bar:** **"Submit Answer Script"** button with a confirmation modal showing how many questions are answered vs. skipped.
   * **State Persistence:** Save selected answers and `startTime` in `localStorage` so an accidental browser refresh does not wipe progress or reset the timer.
3. **Post-Exam Result & Review Screen (Candidate View):**
   * Displays personal scorecard: **Final Score**, **Correct**, **Wrong**, **Skipped**, **Accuracy %**, and **Time Taken**.
   * **Download Button:** **"Download Explanations (.md)"** — downloads `MockSheet_[Topic]_Review.md` containing their personal scorecard plus every question, their chosen option, the right answer, and the book explanation.
   * Full on-screen answer key review below the scorecard (color-coded green for correct, red for wrong, gray for skipped).
   * *Note:* Does **not** expose other candidates' scores (only the Question Setter sees the group rank).

---

### Route 3: `/exam/[examId]/admin?key=[adminSecret]` — Examiner Dashboard

* Validates `key === exam.adminSecret` (returns `403 Unauthorized` if invalid).
* **Exam Lifecycle Controls:** Shows **Waiting**, **Live**, or **Ended** status. The examiner can start a waiting exam, end a live exam (with confirmation), or reopen an ended exam. Status updates preserve the exam's existing 48-hour TTL.
* **Live Summary Metrics:** Total Participants, Average Score, Highest Score, Average Accuracy.
* **Ranked Leaderboard Table:**
  * Sorted primarily by **Score (Descending)**, tie-broken by **Time Taken (Ascending)**.
  * Columns: `Rank`, `Candidate Name`, `Score`, `Correct`, `Wrong`, `Skipped`, `Time Taken`.
* **Question Accuracy Breakdown:** Shows the most-missed questions, correct answers, and group miss percentages.
* **Refresh Results:** Fetches new submissions without reloading the dashboard.
* **Candidate Link:** Copy the shareable candidate exam link from the dashboard.
* **Primary Action Button:** **"Export Daily Summary (.md)"** — downloads `MockSheet_[YYYY-MM-DD]_[Topic]_Results.md` with exam metadata, summary stats, leaderboard, and weak spots.

---

## 5. Data Schemas (Redis / JSON)

### A. Master AI Prompt (Embedded in UI)

```text
Act as a Bangladesh Civil Service (BCS) Preliminary Examination question setter. Based STRICTLY on the attached book pages/images, generate [INSERT NUMBER, e.g., 20] high-standard multiple-choice questions (MCQs).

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
}
```

### B. Redis Storage Structure (48-Hour TTL)

* **Key `exam:{examId}`:**

  ```json
  {
    "examId": "bcs89x2a",
    "adminSecret": "sec_9f8a7b6c5d4e3f2a",
    "title": "Bangladesh Constitution - Part I & II",
    "date": "2026-12-22",
    "examiner": "Tanvir",
    "difficulty": "easy",
    "status": "live",
    "startedAt": "2026-12-22T09:50:00.000Z",
    "secondsPerQuestion": 36,
    "totalDurationSeconds": 720,
    "createdAt": 1797952200000,
    "questions": [ ... ]
  }
  ```
* **Key `submissions:{examId}`** (Redis List or JSON Array):

  ```json
  [
    {
      "candidateName": "Rafi",
      "score": 16.5,
      "correct": 17,
      "wrong": 1,
      "skipped": 2,
      "timeTakenSeconds": 412,
      "submittedAt": 1797952900000,
      "answers": { "1": "A", "2": "C" }
    }
  ]
  ```

---

## 6. Markdown (`.md`) Export Templates

### Template 1: Candidate Explanation Sheet (`MockSheet_[Topic]_Review.md`)

```markdown
# MockSheet Practice Review: {{examTitle}}
- **Candidate:** {{candidateName}}
- **Date:** {{date}} | **Examiner:** {{examiner}}
- **Final Score:** {{score}} / {{totalQuestions}} (Correct: {{correct}} | Wrong: {{wrong}} | Skipped: {{skipped}})
- **Time Taken:** {{formattedTime}}

---

## Detailed Question & Explanation Key

### 1. {{questionText}}
- **A)** {{optionA}}
- **B)** {{optionB}}
- **C)** {{optionC}}
- **D)** {{optionD}}

- **Your Answer:** {{userAnswerOrSkipped}} {{statusEmoji}}
- **Correct Answer:** **{{correctAnswer}}**
- **Explanation:** {{explanation}}
```

### Template 2: Examiner Daily Summary (`MockSheet_[YYYY-MM-DD]_[Topic]_Results.md`)

```markdown
# MockSheet Daily BCS Summary: {{examTitle}}
- **Date:** {{date}}
- **Examiner:** {{examiner}}
- **Difficulty:** {{difficultyLabel}} ({{secondsPerQuestion}}s per question)
- **Total Questions:** {{totalQuestions}} | **Total Participants:** {{participantCount}}

## Final Leaderboard
| Rank | Candidate Name | Score | Correct | Wrong | Skipped | Time Taken |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| 1 | {{name}} | **{{score}}** | {{correct}} | {{wrong}} | {{skipped}} | {{formattedTime}} |

## Group Weak Spots (Most Missed Questions)
- **Q{{qNum}}:** {{questionText}} *(Wrong: {{wrongCount}}, Skipped: {{skippedCount}})*
```

---

## 7. Step-by-Step Build & Deployment Guide (For Google Antigravity)

1. **Initialize Project:** Run `npx create-next-app@latest mocksheet-bcs --typescript --tailwind --eslint --app` and install `@upstash/redis` and `lucide-react`.
2. **Configure Environment Variables:** Create a free Redis database on [Upstash](https://upstash.com/) and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to `.env.local` (and Vercel Project Settings).
3. **Build Backend API Routes:**
   * `POST /api/exams` — Validates incoming JSON, generates `examId` & `adminSecret`, saves to Redis with 48h TTL.
   * `GET /api/exams/[examId]` — Returns exam metadata and questions (strips `correct_answer` and `explanation` until submission).
   * `POST /api/exams/[examId]/submit` — Server-side grades candidate answers using BCS rules (`+1` / `-0.5`), stores submission in Redis, and returns full graded review.
   * `GET /api/exams/[examId]/admin` — Verifies `key` query param against `adminSecret` and returns ranked submissions + question-level analytics.
   * `PATCH /api/exams/[examId]/status?key=<adminSecret>` — Authenticates with the examiner secret and sets the exam to `waiting`, `live`, or `ended`. Waiting/ended exams reject new submissions; exams without a stored status are treated as `live` for backwards compatibility.
4. **Build Frontend Pages & Markdown Generators:** Implement `/`, `/exam/[examId]`, and `/exam/[examId]/admin`, ensuring full Bangla Unicode support (`Hind Siliguri` Google Font), subtle `#2563EB` accents, and mobile responsiveness.
5. **Deploy:** Push to GitHub and import into Vercel.