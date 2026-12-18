# CampusMate AI — Complete College Student Support Platform

**Your College Life, Simplified with AI.**  
One smart full-stack platform for academics, AI student assistance, campus services, fees & scholarships, placements, central library, and college administration.

---

## Key Features

- **Public Homepage**: Hero with live interactive AI preview, academic & student service highlights, placement support overview, interactive FAQ, Light/Dark mode, and Login/Registration.
- **Student Authentication & RBAC**: Registration (Full Name, Student ID, College Email, Department, Course, Year, Semester, Phone), Login, Email Verification, Forgot/Reset Password, Secure Logout, and Role-Based Access Control (`student`, `faculty`, `admin`).
- **Personalized Student Dashboard**: Attendance percentage, Recharts attendance & marks visualizations, upcoming classes, upcoming exams, pending assignments, fee status, latest announcements, placement notifications, and embedded AI assistant.
- **CampusMate AI Assistant (RAG)**:
  - Dedicated chat page (`/portal/assistant`), dashboard widget, and floating chat drawer across the entire portal.
  - Grounded in approved `knowledge_documents` and strictly scoped to the authenticated student's own academic records.
  - Never fabricates official dates, rules, or fee amounts — returns `"I couldn’t find the official information for this question. Please contact the relevant college department."` with department contacts when official info is missing.
  - Supports conversation history, markdown formatting, copy button, helpful/not-helpful feedback, and OpenAI / Gemini / custom OpenAI-compatible endpoints.
- **Academic Management**: Subject-wise attendance & shortage warnings (< 75%), daily/weekly timetable, assignment submissions with file uploads, exam schedules & printable hall tickets, internal/semester marks, grades, SGPA & CGPA charts.
- **Fees & Scholarships**: Fee breakdown, confirmed receipts, payment gateway readiness guard (never fakes successful payments), and scholarship applications.
- **Placements & Career Guidance**: Eligibility-checked drives, application tracking, Resume Builder & PDF upload, Aptitude/Technical/HR prep, and AI career advice.
- **Library, Announcements, Student Services & Faculty Directory**: Book search & borrow/return tracking, category/date-filtered notices, 8 digital service request workflows (leave, bonafide, ID card, transcript, grievance, counselling, hostel, transport), anti-ragging/medical/emergency info, and searchable faculty office hours.
- **Admin & Staff Dashboard (`/admin` & `/admin/knowledge`)**: Role-protected management for service request approvals, announcements, departments, subjects, assignments, exams, placements, user roles, chatbot feedback review, server-side AI configuration, and PDF/DOCX/TXT knowledge base indexing.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 (Navy Blue, White & Light Blue theme with Dark Mode)
- **Icons & Charts**: Lucide React & Recharts
- **Backend & Database**: Next.js API Routes + Supabase PostgreSQL (`supabase/schema.sql` with Row Level Security)
- **Auth & Storage**: Supabase Auth (`@supabase/ssr`) & Supabase Storage (`campus-files` bucket)
- **AI**: OpenAI / Google Gemini / Custom OpenAI-compatible API + Grounded RAG Engine

---

## Local Installation & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase and AI keys in `.env.local` (all secret keys stay strictly server-side).

3. **Run development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

> **Note on Demo Mode**: If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not yet configured, Student's AI (Shivvvv College of Engineering) automatically runs in **Demo Mode** with a persistent local server-side database (`.campusmate-data/demo-db.json`):
> - **Student**: `aarav.sharma@campusmate.edu` / `Student@123`
> - **Faculty**: `sneha.sharma@campusmate.edu` / `Faculty@123`

---

## Supabase Database Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** and execute `supabase/schema.sql` to create all 25+ tables, indexes, RLS policies, and the `campus-files` storage bucket.
3. Execute `supabase/seed.sql` to populate sample departments, courses, faculty, subjects, library books, scholarships, placements, announcements, and approved AI knowledge documents.
4. Copy your **Project URL**, **Anon Key**, and **Service Role Key** into `.env.local`.
5. In Supabase Authentication → URL Configuration, add `http://localhost:3000/auth/callback` (and your Vercel domain `/auth/callback`) to **Redirect URLs**.

---

## Vercel Deployment

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example` in **Vercel Project Settings → Environment Variables** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CAMPUSMATE_SESSION_SECRET`, `AI_PROVIDER`, `OPENAI_API_KEY`, etc.).
4. Update `NEXT_PUBLIC_APP_URL` to your production `https://your-app.vercel.app` URL.
5. Deploy!
# Student-ai
