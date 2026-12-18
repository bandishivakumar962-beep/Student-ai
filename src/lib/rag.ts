import { getEffectiveAIConfig } from '@/lib/config';
import type { KnowledgeDocument, StudentProfile } from '@/types/campus';

export const OFFICIAL_FALLBACK_MESSAGE =
  'I couldn’t find the official information for this question. Please contact the relevant college department.';

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'for', 'to', 'in', 'of',
  'what', 'when', 'where', 'how', 'can', 'i', 'my', 'me', 'do', 'does', 'are', 'there',
  'with', 'about', 'please', 'tell', 'give', 'from', 'by', 'this', 'that', 'any',
  'official', 'college', 'campus', 'university', 'rule', 'rules', 'policy', 'policies',
  'guideline', 'guidelines', 'information', 'details', 'criteria', 'student', 'students',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export interface RetrievedDoc {
  doc: KnowledgeDocument;
  score: number;
}

export function retrieveApprovedKnowledge(
  query: string,
  docs: KnowledgeDocument[],
  topK = 3
): RetrievedDoc[] {
  const approved = docs.filter((d) => d.is_approved && d.status === 'approved');
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const qLower = query.toLowerCase();
  const scored: RetrievedDoc[] = [];

  for (const doc of approved) {
    const titleLower = doc.title.toLowerCase();
    const catLower = doc.category.toLowerCase();
    const bodyLower = doc.content_text.toLowerCase();
    const docTokens = new Set(tokenize(`${doc.title} ${doc.category} ${doc.content_text}`));

    let score = 0;
    let matchedTokens = 0;
    for (const token of queryTokens) {
      let matched = false;
      if (titleLower.includes(token)) {
        score += 3.5;
        matched = true;
      }
      if (catLower.includes(token)) {
        score += 2.0;
        matched = true;
      }
      if (docTokens.has(token)) {
        score += 1.8;
        matched = true;
      } else if (bodyLower.includes(token)) {
        score += 0.9;
        matched = true;
      }
      if (matched) matchedTokens += 1;
    }

    const coverage = matchedTokens / queryTokens.length;
    if (matchedTokens < Math.min(2, queryTokens.length) || coverage < 0.5) {
      continue;
    }

    // Phrase bonuses for common college intents (only when topic actually matches)
    if (qLower.includes('attendance') && catLower.includes('attendance')) score += 4;
    if (qLower.includes('library') && catLower.includes('library')) score += 4;
    if (qLower.includes('fee') && catLower.includes('fee')) score += 3;
    if (qLower.includes('scholarship') && catLower.includes('scholarship')) score += 4;
    if (qLower.includes('placement') && catLower.includes('placement')) score += 4;
    if ((qLower.includes('exam') || qLower.includes('hall ticket')) && catLower.includes('exam')) score += 4;
    if ((qLower.includes('hostel') || qLower.includes('ragging') || qLower.includes('bus') || qLower.includes('transport') || qLower.includes('medical')) && catLower.includes('hostel')) score += 4;
    if ((qLower.includes('leave') || qLower.includes('calendar') || qLower.includes('holiday')) && catLower.includes('calendar')) score += 3.5;

    if (score >= 3.5) {
      scored.push({ doc, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}

export interface StudentPersonalContext {
  overallAttendancePct: number;
  subjectAttendance: Array<{ code: string; name: string; percentage: number; status: string }>;
  todayClasses: Array<{ start_time: string; end_time: string; subject_name: string; room_number: string; faculty_name: string }>;
  upcomingExams: Array<{ title: string; exam_date: string; start_time: string; hall_number: string }>;
  pendingAssignments: Array<{ title: string; subject_name: string; due_date: string }>;
  feeSummary: { total: number; paid: number; pending: number; due_date: string; status: string } | null;
  cgpa: number;
  departmentContacts: Array<{ code: string; name: string; email: string; phone: string | null }>;
}

function isPersonalAcademicQuery(q: string): boolean {
  return /\b(my attendance|attendance percentage|my timetable|timetable today|classes today|next exam|next examination|my exam|pending assignment|my assignment|my fee|pay my|college fee|my result|my cgpa|my sgpa|my grade)\b/i.test(
    q
  );
}

function isCollegeOfficialQuery(q: string): boolean {
  return /\b(college|campus|university|rule|regulation|policy|attendance|library|hostel|ragging|bus|transport|fee|scholarship|placement|eligibility|exam|hall ticket|leave|bonafide|transcript|calendar|holiday|faculty|hod|department|dean|canteen|mess|uniform|dress code|parking)\b/i.test(
    q
  );
}

function isGeneralEducationalQuery(q: string): boolean {
  return /\b(explain|study plan|prepare|algorithm|programming|code|python|java|javascript|typescript|react|sql|database|machine learning|neural|operating system|network|resume|interview|career|summarize|summary|recursion|polymorphism|calculus|tutorial|concept)\b/i.test(
    q
  );
}

function buildPersonalAnswer(query: string, profile: StudentProfile, ctx: StudentPersonalContext): string | null {
  const q = query.toLowerCase();

  if (q.includes('attendance')) {
    const lines = ctx.subjectAttendance.map(
      (s) => `- **${s.code} (${s.name})**: ${s.percentage}% — *${s.status}*`
    );
    const warnings = ctx.subjectAttendance.filter((s) => s.percentage < 75);
    return [
      `Hi **${profile.full_name}**, your current overall attendance is **${ctx.overallAttendancePct}%**.`,
      '',
      '### Subject-Wise Breakdown',
      ...lines,
      '',
      warnings.length > 0
        ? `> **Alert:** ${warnings.map((w) => w.code).join(', ')} ${warnings.length === 1 ? 'is' : 'are'} below the **75% minimum requirement**. Please attend upcoming classes or apply for medical condonation via **Student Services**.`
        : 'All subjects currently meet the **75% minimum attendance requirement**.',
    ].join('\n');
  }

  if (q.includes('timetable') || q.includes('classes today') || q.includes('schedule today')) {
    if (ctx.todayClasses.length === 0) {
      return `Hi **${profile.full_name}**, you have **no scheduled classes today**. You can review your full Monday–Saturday timetable in **Academics → Timetable**.`;
    }
    return [
      `Here is your timetable for today (**${profile.department_code ?? 'CSE'} Sem ${profile.semester}**):`,
      '',
      ...ctx.todayClasses.map(
        (c) => `- **${c.start_time} – ${c.end_time}**: ${c.subject_name} (Room \`${c.room_number}\` • ${c.faculty_name})`
      ),
    ].join('\n');
  }

  if (q.includes('next exam') || q.includes('next examination') || q.includes('upcoming exam')) {
    if (ctx.upcomingExams.length === 0) {
      return 'There are currently no upcoming examinations scheduled in your record.';
    }
    const next = ctx.upcomingExams[0];
    return [
      `Your next scheduled examination is **${next.title}** on **${next.exam_date}** (${next.start_time}) in **${next.hall_number}**.`,
      '',
      '### Upcoming Examinations',
      ...ctx.upcomingExams.slice(0, 4).map((e) => `- **${e.exam_date}** (${e.start_time}): ${e.title} — *${e.hall_number}*`),
      '',
      'Remember to bring your physical College ID card and verified Hall Ticket.',
    ].join('\n');
  }

  if (q.includes('assignment') && (q.includes('pending') || q.includes('due') || q.includes('my'))) {
    if (ctx.pendingAssignments.length === 0) {
      return 'Great news! You have **no pending assignments** right now.';
    }
    return [
      `You currently have **${ctx.pendingAssignments.length} pending assignment(s)**:`,
      '',
      ...ctx.pendingAssignments.map(
        (a) => `- **${a.title}** (${a.subject_name}) — Due: **${a.due_date.slice(0, 10)}**`
      ),
      '',
      'You can upload your submissions in **Academics → Assignments**.',
    ].join('\n');
  }

  if ((q.includes('my fee') || q.includes('fee status') || q.includes('how can i pay')) && ctx.feeSummary) {
    return [
      `### Current Fee Summary (Semester ${profile.semester})`,
      `- **Total Semester Fee:** ₹${ctx.feeSummary.total.toLocaleString('en-IN')}`,
      `- **Paid Amount:** ₹${ctx.feeSummary.paid.toLocaleString('en-IN')}`,
      `- **Pending Balance:** ₹${ctx.feeSummary.pending.toLocaleString('en-IN')}`,
      `- **Due Date:** ${ctx.feeSummary.due_date} (Status: **${ctx.feeSummary.status.toUpperCase()}**)`,
      '',
      'You can pay at the **Accounts Office** (Admin Block Ground Floor, 9:30 AM – 4:00 PM) via UPI, NetBanking, or Demand Draft, or via **Fees & Scholarships** when the online payment gateway is active.',
    ].join('\n');
  }

  if (q.includes('cgpa') || q.includes('result') || q.includes('grade')) {
    return `Your current cumulative CGPA on record is **${ctx.cgpa.toFixed(2)}**. You can inspect subject-wise internal marks, grades, and SGPA trends in **Academics → Results**.`;
  }

  return null;
}

function buildLocalRagResponse(
  query: string,
  retrieved: RetrievedDoc[],
  profile: StudentProfile,
  ctx: StudentPersonalContext
): { content: string; sources: Array<{ id: string; title: string; category: string }> } {
  // 1. Check personal academic context first (strictly scoped to current authenticated student)
  if (isPersonalAcademicQuery(query)) {
    const personal = buildPersonalAnswer(query, profile, ctx);
    if (personal) {
      return {
        content: personal,
        sources: retrieved.map((r) => ({ id: r.doc.id, title: r.doc.title, category: r.doc.category })),
      };
    }
  }

  // 2. Check retrieved approved knowledge documents
  if (retrieved.length > 0) {
    const top = retrieved[0].doc;
    const secondary = retrieved.slice(1);
    const parts = [
      `Based on the official **${top.title}** (${top.category}):`,
      '',
      top.content_text,
    ];
    if (secondary.length > 0) {
      parts.push('', '**Related Official References:**');
      for (const item of secondary) {
        parts.push(`- **${item.doc.title}**: ${item.doc.content_text.slice(0, 180)}...`);
      }
    }
    return {
      content: parts.join('\n'),
      sources: retrieved.map((r) => ({ id: r.doc.id, title: r.doc.title, category: r.doc.category })),
    };
  }

  // 3. Official college query with NO matching approved document -> MUST NOT invent!
  if (isCollegeOfficialQuery(query) && !isGeneralEducationalQuery(query)) {
    const depts = ctx.departmentContacts
      .slice(0, 3)
      .map((d) => `- **${d.name} (${d.code})**: ${d.email}${d.phone ? ` • ${d.phone}` : ''}`)
      .join('\n');
    return {
      content: `${OFFICIAL_FALLBACK_MESSAGE}\n\n**Department & Support Contacts:**\n${depts}\n\nYou can also submit an inquiry via **Student Services** or browse the **Faculty Directory**.`,
      sources: [],
    };
  }

  // 4. General educational / study plan / career guidance helper (when no external LLM key is configured)
  const q = query.toLowerCase();
  if (q.includes('study plan')) {
    return {
      content: [
        `### Personalized 7-Day Study Plan (${profile.department_code ?? 'CSE'} Sem ${profile.semester})`,
        '',
        '- **Days 1–2 (Core Concepts):** Review lecture notes and highlight key theorems/formulas for your upcoming subjects.',
        '- **Days 3–4 (Active Recall & Practice):** Solve previous internal exam papers and pending assignment problems without notes.',
        '- **Day 5 (Weak Areas & Labs):** Focus extra time on lower-attendance or challenging modules; visit faculty office hours for doubts.',
        '- **Day 6 (Timed Mock Test):** Simulate exam conditions (3 hours, closed book) and review mistakes.',
        '- **Day 7 (Light Revision):** Review condensed summary sheets and rest well before exam day.',
        '',
        '*Tip: Connect an OpenAI or Gemini API key in `.env.local` (or Admin Settings) for custom subject-by-subject AI tutoring!*',
      ].join('\n'),
      sources: [],
    };
  }

  if (q.includes('career') || q.includes('interview') || q.includes('resume')) {
    return {
      content: [
        `### Career & Placement Guidance for ${profile.department_code ?? 'CSE'} (CGPA ${ctx.cgpa.toFixed(2)})`,
        '',
        '1. **Core Readiness:** Strengthen Data Structures, SQL, and System Design fundamentals for SDE/Analyst roles.',
        '2. **Resume Optimization:** Highlight measurable project impact (metrics, latency gains, scale) in **Placements → Resume Builder**.',
        '3. **Interview Prep:** Practice daily aptitude, STAR behavioral answers, and technical problem breakdowns in the **Placements** module.',
        '',
        'Check **Placements** to see active drives matching your department and CGPA.',
      ].join('\n'),
      sources: [],
    };
  }

  if (isGeneralEducationalQuery(query)) {
    return {
      content: [
        `I can help explain concepts, build study plans, review code, or summarize documents!`,
        '',
        `Right now Student's AI is running in **Local Knowledge-Base Mode** (no external OpenAI/Gemini key configured yet). For deep open-ended tutoring or custom document summarization, add \`OPENAI_API_KEY\` or \`GEMINI_API_KEY\` in \`.env.local\` or **Admin → Settings**.`,
        '',
        `Meanwhile, try asking about your **attendance, timetable, upcoming exams, pending assignments, fees, scholarships, library hours, hostel rules, or placement eligibility**!`,
      ].join('\n'),
      sources: [],
    };
  }

  // Fallback for unrecognized college-specific or ambiguous queries
  return {
    content: `${OFFICIAL_FALLBACK_MESSAGE}\n\nYou can reach out via the **Faculty & Department Directory** or submit a request in **Student Services**.`,
    sources: [],
  };
}

export async function generateCampusMateReply(params: {
  query: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  docs: KnowledgeDocument[];
  profile: StudentProfile;
  studentContext: StudentPersonalContext;
  subjectContext?: string | null;
}): Promise<{
  content: string;
  sources: Array<{ id: string; title: string; category: string }>;
  providerUsed: string;
}> {
  const { query, history, docs, profile, studentContext, subjectContext } = params;
  const retrieved = retrieveApprovedKnowledge(query, docs, 3);
  const aiConfig = getEffectiveAIConfig();

  // If no external AI API key is configured, use our deterministic grounded RAG synthesizer
  if (!aiConfig.aiConfigured) {
    const local = buildLocalRagResponse(query, retrieved, profile, studentContext);
    return { ...local, providerUsed: 'local-rag' };
  }

  // Build strict grounded system prompt with ONLY this student's private context + approved docs
  const knowledgeBlock =
    retrieved.length > 0
      ? retrieved
          .map(
            (r, i) =>
              `[Doc ${i + 1}: ${r.doc.title} (${r.doc.category})]\n${r.doc.content_text}`
          )
          .join('\n\n')
      : 'NO MATCHING OFFICIAL COLLEGE DOCUMENTS FOUND FOR THIS QUERY.';

  const studentContextBlock = JSON.stringify(
    {
      student_name: profile.full_name,
      department: profile.department_code,
      semester: profile.semester,
      cgpa: studentContext.cgpa,
      overall_attendance_pct: studentContext.overallAttendancePct,
      subject_attendance: studentContext.subjectAttendance,
      today_classes: studentContext.todayClasses,
      upcoming_exams: studentContext.upcomingExams,
      pending_assignments: studentContext.pendingAssignments,
      fee_summary: studentContext.feeSummary,
      department_contacts: studentContext.departmentContacts,
    },
    null,
    2
  );

  const systemPrompt = `You are Student's AI Assistant for Shivvvv College of Engineering, an intelligent, student-friendly college support assistant.

STRICT RULES:
1. Never invent college rules, examination dates, fee amounts, deadlines, scholarships, or official announcements.
2. For college-specific official questions, rely ONLY on the "APPROVED KNOWLEDGE BASE" and "CURRENT STUDENT CONTEXT" below.
3. If official college information is unavailable in those sections, respond with the exact sentence:
"${OFFICIAL_FALLBACK_MESSAGE}"
followed by relevant department contact information from the context.
4. Never reveal or speculate about any other student's private information.
5. For general educational topics (explaining difficult concepts, programming help, study plans, exam prep, career guidance, summarizing text the student pasted), provide clear, structured, helpful markdown explanations.
${subjectContext ? `6. Active subject focus: ${subjectContext}` : ''}

CURRENT STUDENT CONTEXT (Private to ${profile.full_name}):
${studentContextBlock}

APPROVED KNOWLEDGE BASE:
${knowledgeBlock}`;

  try {
    if (aiConfig.provider === 'gemini') {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(aiConfig.geminiKey)}`;
      const contents = [
        ...history.slice(-8).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: query }] },
      ];
      const res = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.2, maxOutputTokens: 900 },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return {
            content: text,
            sources: retrieved.map((r) => ({ id: r.doc.id, title: r.doc.title, category: r.doc.category })),
            providerUsed: 'gemini',
          };
        }
      }
    } else {
      const endpoint = `${aiConfig.baseUrl.replace(/\/$/, '')}/chat/completions`;
      const messages = [
        { role: 'system', content: systemPrompt },
        ...history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: query },
      ];
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiConfig.openaiKey}`,
        },
        body: JSON.stringify({
          model: aiConfig.model,
          messages,
          temperature: 0.2,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content;
        if (text) {
          return {
            content: text,
            sources: retrieved.map((r) => ({ id: r.doc.id, title: r.doc.title, category: r.doc.category })),
            providerUsed: aiConfig.provider,
          };
        }
      }
    }
  } catch {
    // Fall back safely to grounded local RAG if external API call fails
  }

  const local = buildLocalRagResponse(query, retrieved, profile, studentContext);
  return { ...local, providerUsed: 'local-rag-fallback' };
}
