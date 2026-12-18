import { randomUUID } from 'crypto';
import { isSupabaseConfigured } from '@/lib/config';
import { getDemoDb, saveDemoDb } from '@/lib/demo-store';
import type { StudentPersonalContext } from '@/lib/rag';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  AnnouncementItem,
  AssignmentItem,
  AssignmentSubmission,
  AttendanceRecord,
  ChatbotConversation,
  ChatbotMessage,
  Course,
  Department,
  ExaminationItem,
  FacultyMember,
  FeeRecord,
  KnowledgeDocument,
  LibraryBook,
  LibraryTransaction,
  NotificationItem,
  PlacementApplication,
  PlacementOpportunity,
  ResultRecord,
  ScholarshipItem,
  ServiceRequestItem,
  StudentProfile,
  StudentResume,
  Subject,
  SubjectAttendanceSummary,
  TimetableSlot,
} from '@/types/campus';

async function getDbClient() {
  if (!isSupabaseConfigured()) return null;
  return (await createSupabaseServerClient()) ?? createSupabaseAdminClient();
}

export async function getDepartmentsAndCourses(): Promise<{
  departments: Department[];
  courses: Course[];
}> {
  const supabase = await getDbClient();
  if (supabase) {
    const [{ data: depts }, { data: courses }] = await Promise.all([
      supabase.from('departments').select('*').order('code'),
      supabase.from('courses').select('*').order('code'),
    ]);
    return {
      departments: (depts ?? []) as Department[],
      courses: (courses ?? []) as Course[],
    };
  }
  const db = getDemoDb();
  return { departments: db.departments, courses: db.courses };
}

export async function getStudentAttendanceData(studentId: string): Promise<{
  overallPercentage: number;
  subjectSummary: SubjectAttendanceSummary[];
  records: AttendanceRecord[];
  monthlyTrend: Array<{ month: string; percentage: number }>;
}> {
  const supabase = await getDbClient();
  let subjects: Subject[] = [];
  let faculty: FacultyMember[] = [];
  let records: AttendanceRecord[] = [];

  if (supabase) {
    const [{ data: subRows }, { data: facRows }, { data: attRows }] = await Promise.all([
      supabase.from('subjects').select('*'),
      supabase.from('faculty').select('*'),
      supabase
        .from('attendance')
        .select('*')
        .eq('student_id', studentId)
        .order('date', { ascending: false }),
    ]);
    subjects = (subRows ?? []) as Subject[];
    faculty = (facRows ?? []) as FacultyMember[];
    records = (attRows ?? []) as AttendanceRecord[];
  } else {
    const db = getDemoDb();
    subjects = db.subjects;
    faculty = db.faculty;
    records = db.attendance
      .filter((a) => a.student_id === studentId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const facMap = new Map(faculty.map((f) => [f.id, f]));

  const enrichedRecords = records.map((r) => {
    const sub = subMap.get(r.subject_id);
    return {
      ...r,
      subject_code: sub?.code ?? 'SUB',
      subject_name: sub?.name ?? 'Subject',
    };
  });

  const grouped = new Map<string, { total: number; attended: number }>();
  for (const r of records) {
    const cur = grouped.get(r.subject_id) ?? { total: 0, attended: 0 };
    cur.total += 1;
    if (r.status === 'present' || r.status === 'late' || r.status === 'excused') {
      cur.attended += 1;
    }
    grouped.set(r.subject_id, cur);
  }

  const subjectSummary: SubjectAttendanceSummary[] = [];
  let grandTotal = 0;
  let grandAttended = 0;

  for (const [subId, counts] of grouped.entries()) {
    const sub = subMap.get(subId);
    const fac = sub?.faculty_id ? facMap.get(sub.faculty_id) : undefined;
    const pct = counts.total > 0 ? Math.round((counts.attended / counts.total) * 1000) / 10 : 100;
    grandTotal += counts.total;
    grandAttended += counts.attended;
    subjectSummary.push({
      subject_id: subId,
      subject_code: sub?.code ?? 'SUB',
      subject_name: sub?.name ?? 'Subject',
      faculty_name: fac?.full_name ?? 'Department Faculty',
      total_classes: counts.total,
      attended_classes: counts.attended,
      percentage: pct,
      status: pct >= 80 ? 'Good' : pct >= 75 ? 'Borderline' : 'Shortage',
    });
  }

  const overallPercentage =
    grandTotal > 0 ? Math.round((grandAttended / grandTotal) * 1000) / 10 : 100;

  // Monthly aggregation
  const monthMap = new Map<string, { total: number; attended: number }>();
  for (const r of records) {
    const monthKey = r.date.slice(0, 7);
    const cur = monthMap.get(monthKey) ?? { total: 0, attended: 0 };
    cur.total += 1;
    if (r.status === 'present' || r.status === 'late' || r.status === 'excused') cur.attended += 1;
    monthMap.set(monthKey, cur);
  }
  const monthlyTrend = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, c]) => ({
      month,
      percentage: c.total > 0 ? Math.round((c.attended / c.total) * 1000) / 10 : 0,
    }));

  return { overallPercentage, subjectSummary, records: enrichedRecords, monthlyTrend };
}

export async function getTimetableForProfile(profile: StudentProfile): Promise<TimetableSlot[]> {
  const supabase = await getDbClient();
  let slots: TimetableSlot[] = [];
  let subjects: Subject[] = [];
  let faculty: FacultyMember[] = [];

  if (supabase) {
    const [{ data: ttRows }, { data: subRows }, { data: facRows }] = await Promise.all([
      supabase
        .from('timetable')
        .select('*')
        .order('day_of_week')
        .order('start_time'),
      supabase.from('subjects').select('*'),
      supabase.from('faculty').select('*'),
    ]);
    slots = (ttRows ?? []) as TimetableSlot[];
    subjects = (subRows ?? []) as Subject[];
    faculty = (facRows ?? []) as FacultyMember[];
  } else {
    const db = getDemoDb();
    slots = db.timetable;
    subjects = db.subjects;
    faculty = db.faculty;
  }

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const facMap = new Map(faculty.map((f) => [f.id, f]));

  const filtered =
    profile.role === 'student' && profile.department_id
      ? slots.filter(
          (s) =>
            s.department_id === profile.department_id &&
            (profile.semester ? s.semester === profile.semester : true)
        )
      : slots;

  const list = filtered.length > 0 ? filtered : slots;
  return list.map((slot) => {
    const sub = subMap.get(slot.subject_id);
    const fac = slot.faculty_id ? facMap.get(slot.faculty_id) : undefined;
    return {
      ...slot,
      subject_code: sub?.code ?? 'SUB',
      subject_name: sub?.name ?? 'Subject',
      faculty_name: fac?.full_name ?? 'Department Faculty',
    };
  });
}

export async function getAssignmentsForStudent(studentId: string): Promise<AssignmentItem[]> {
  const supabase = await getDbClient();
  let assignments: AssignmentItem[] = [];
  let submissions: AssignmentSubmission[] = [];
  let subjects: Subject[] = [];
  let faculty: FacultyMember[] = [];

  if (supabase) {
    const [{ data: asgnRows }, { data: submRows }, { data: subRows }, { data: facRows }] =
      await Promise.all([
        supabase.from('assignments').select('*').order('due_date'),
        supabase.from('assignment_submissions').select('*').eq('student_id', studentId),
        supabase.from('subjects').select('*'),
        supabase.from('faculty').select('*'),
      ]);
    assignments = (asgnRows ?? []) as AssignmentItem[];
    submissions = (submRows ?? []) as AssignmentSubmission[];
    subjects = (subRows ?? []) as Subject[];
    faculty = (facRows ?? []) as FacultyMember[];
  } else {
    const db = getDemoDb();
    assignments = [...db.assignments].sort((a, b) => a.due_date.localeCompare(b.due_date));
    submissions = db.assignment_submissions.filter((s) => s.student_id === studentId);
    subjects = db.subjects;
    faculty = db.faculty;
  }

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const facMap = new Map(faculty.map((f) => [f.id, f]));
  const submMap = new Map(submissions.map((s) => [s.assignment_id, s]));

  return assignments.map((a) => {
    const sub = subMap.get(a.subject_id);
    const fac = sub?.faculty_id ? facMap.get(sub.faculty_id) : undefined;
    return {
      ...a,
      subject_code: sub?.code ?? 'SUB',
      subject_name: sub?.name ?? 'Subject',
      faculty_name: fac?.full_name ?? 'Course Instructor',
      submission: submMap.get(a.id) ?? null,
    };
  });
}

export async function submitAssignmentForStudent(params: {
  studentId: string;
  assignmentId: string;
  fileUrl: string;
  fileName: string;
  notes?: string;
}): Promise<AssignmentSubmission> {
  const supabase = await getDbClient();
  const submission: AssignmentSubmission = {
    id: randomUUID(),
    assignment_id: params.assignmentId,
    student_id: params.studentId,
    file_url: params.fileUrl,
    file_name: params.fileName,
    notes: params.notes ?? null,
    submitted_at: new Date().toISOString(),
    status: 'submitted',
    marks_obtained: null,
    feedback: null,
  };

  if (supabase) {
    const { data, error } = await supabase
      .from('assignment_submissions')
      .upsert(
        {
          assignment_id: submission.assignment_id,
          student_id: submission.student_id,
          file_url: submission.file_url,
          file_name: submission.file_name,
          notes: submission.notes,
          submitted_at: submission.submitted_at,
          status: 'submitted',
        },
        { onConflict: 'assignment_id,student_id' }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AssignmentSubmission;
  }

  const db = getDemoDb();
  const idx = db.assignment_submissions.findIndex(
    (s) => s.assignment_id === params.assignmentId && s.student_id === params.studentId
  );
  if (idx >= 0) {
    db.assignment_submissions[idx] = { ...db.assignment_submissions[idx], ...submission, id: db.assignment_submissions[idx].id };
  } else {
    db.assignment_submissions.push(submission);
  }
  saveDemoDb(db);
  return submission;
}

export async function getExaminationsList(): Promise<ExaminationItem[]> {
  const supabase = await getDbClient();
  let exams: ExaminationItem[] = [];
  let subjects: Subject[] = [];

  if (supabase) {
    const [{ data: exRows }, { data: subRows }] = await Promise.all([
      supabase.from('examinations').select('*').order('exam_date'),
      supabase.from('subjects').select('*'),
    ]);
    exams = (exRows ?? []) as ExaminationItem[];
    subjects = (subRows ?? []) as Subject[];
  } else {
    const db = getDemoDb();
    exams = [...db.examinations].sort((a, b) => a.exam_date.localeCompare(b.exam_date));
    subjects = db.subjects;
  }

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  return exams.map((e) => {
    const sub = subMap.get(e.subject_id);
    return {
      ...e,
      subject_code: sub?.code ?? 'SUB',
      subject_name: sub?.name ?? 'Subject',
    };
  });
}

export async function getResultsForStudent(studentId: string): Promise<{
  results: ResultRecord[];
  sgpaBySemester: Array<{ semester: string; sgpa: number }>;
  cgpa: number;
}> {
  const supabase = await getDbClient();
  let results: ResultRecord[] = [];
  let subjects: Subject[] = [];

  if (supabase) {
    const [{ data: resRows }, { data: subRows }] = await Promise.all([
      supabase.from('results').select('*').eq('student_id', studentId).order('semester'),
      supabase.from('subjects').select('*'),
    ]);
    results = (resRows ?? []) as ResultRecord[];
    subjects = (subRows ?? []) as Subject[];
  } else {
    const db = getDemoDb();
    results = db.results.filter((r) => r.student_id === studentId);
    subjects = db.subjects;
  }

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const enriched = results.map((r) => {
    const sub = subMap.get(r.subject_id);
    return {
      ...r,
      subject_code: sub?.code ?? 'SUB',
      subject_name: sub?.name ?? 'Subject',
      credits: sub?.credits ?? 4,
    };
  });

  const semMap = new Map<number, { pts: number; credits: number }>();
  let totalPts = 0;
  let totalCredits = 0;
  for (const r of enriched) {
    const cr = r.credits ?? 4;
    const cur = semMap.get(r.semester) ?? { pts: 0, credits: 0 };
    cur.pts += r.grade_points * cr;
    cur.credits += cr;
    semMap.set(r.semester, cur);
    totalPts += r.grade_points * cr;
    totalCredits += cr;
  }

  const sgpaBySemester = Array.from(semMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([sem, val]) => ({
      semester: `Sem ${sem}`,
      sgpa: val.credits > 0 ? Math.round((val.pts / val.credits) * 100) / 100 : 0,
    }));

  const cgpa = totalCredits > 0 ? Math.round((totalPts / totalCredits) * 100) / 100 : 0;
  return { results: enriched, sgpaBySemester, cgpa };
}

export async function getFeesAndScholarshipsForStudent(studentId: string): Promise<{
  fees: FeeRecord[];
  scholarships: ScholarshipItem[];
}> {
  const supabase = await getDbClient();
  if (supabase) {
    const [{ data: feeRows }, { data: schRows }, { data: appRows }] = await Promise.all([
      supabase.from('fee_records').select('*').eq('student_id', studentId).order('semester', { ascending: false }),
      supabase.from('scholarships').select('*').eq('is_active', true),
      supabase.from('scholarship_applications').select('*').eq('student_id', studentId),
    ]);
    const appMap = new Map((appRows ?? []).map((a: { scholarship_id: string; status: string }) => [a.scholarship_id, a.status]));
    const scholarships = (schRows ?? []).map((s: ScholarshipItem) => ({
      ...s,
      application_status: appMap.get(s.id) ?? null,
    }));
    return { fees: (feeRows ?? []) as FeeRecord[], scholarships };
  }

  const db = getDemoDb();
  const fees = db.fee_records
    .filter((f) => f.student_id === studentId)
    .sort((a, b) => b.semester - a.semester);
  const appMap = new Map(
    db.scholarship_applications
      .filter((a) => a.student_id === studentId)
      .map((a) => [a.scholarship_id, a.status])
  );
  const scholarships = db.scholarships
    .filter((s) => s.is_active)
    .map((s) => ({ ...s, application_status: appMap.get(s.id) ?? null }));
  return { fees, scholarships };
}

export async function applyScholarshipForStudent(params: {
  studentId: string;
  scholarshipId: string;
  statement: string;
}) {
  const supabase = await getDbClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('scholarship_applications')
      .upsert(
        {
          scholarship_id: params.scholarshipId,
          student_id: params.studentId,
          statement: params.statement,
          status: 'submitted',
        },
        { onConflict: 'scholarship_id,student_id' }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const db = getDemoDb();
  const existing = db.scholarship_applications.find(
    (a) => a.scholarship_id === params.scholarshipId && a.student_id === params.studentId
  );
  if (existing) {
    existing.statement = params.statement;
    saveDemoDb(db);
    return existing;
  }
  const app = {
    id: randomUUID(),
    scholarship_id: params.scholarshipId,
    student_id: params.studentId,
    statement: params.statement,
    supporting_doc_url: null,
    status: 'submitted' as const,
    created_at: new Date().toISOString(),
  };
  db.scholarship_applications.push(app);
  saveDemoDb(db);
  return app;
}

export async function getPlacementsForStudent(studentId: string): Promise<{
  opportunities: PlacementOpportunity[];
  applications: PlacementApplication[];
  resume: StudentResume | null;
}> {
  const supabase = await getDbClient();
  if (supabase) {
    const [{ data: oppRows }, { data: appRows }, { data: resRow }] = await Promise.all([
      supabase.from('placement_opportunities').select('*').eq('is_active', true).order('deadline'),
      supabase.from('placement_applications').select('*').eq('student_id', studentId),
      supabase.from('student_resumes').select('*').eq('student_id', studentId).maybeSingle(),
    ]);
    const opps = (oppRows ?? []) as PlacementOpportunity[];
    const oppMap = new Map(opps.map((o) => [o.id, o]));
    const apps = ((appRows ?? []) as PlacementApplication[]).map((a) => ({
      ...a,
      company_name: oppMap.get(a.opportunity_id)?.company_name,
      role_title: oppMap.get(a.opportunity_id)?.role_title,
    }));
    const appStatusMap = new Map(apps.map((a) => [a.opportunity_id, a.status]));
    return {
      opportunities: opps.map((o) => ({ ...o, application_status: appStatusMap.get(o.id) ?? null })),
      applications: apps,
      resume: (resRow as StudentResume | null) ?? null,
    };
  }

  const db = getDemoDb();
  const apps = db.placement_applications.filter((a) => a.student_id === studentId);
  const oppMap = new Map(db.placement_opportunities.map((o) => [o.id, o]));
  const appStatusMap = new Map(apps.map((a) => [a.opportunity_id, a.status]));
  return {
    opportunities: db.placement_opportunities
      .filter((o) => o.is_active)
      .map((o) => ({ ...o, application_status: appStatusMap.get(o.id) ?? null })),
    applications: apps.map((a) => ({
      ...a,
      company_name: oppMap.get(a.opportunity_id)?.company_name,
      role_title: oppMap.get(a.opportunity_id)?.role_title,
    })),
    resume: db.student_resumes.find((r) => r.student_id === studentId) ?? null,
  };
}

export async function applyPlacementForStudent(params: {
  studentId: string;
  opportunityId: string;
  coverNote?: string;
  resumeUrl?: string | null;
}) {
  const supabase = await getDbClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('placement_applications')
      .upsert(
        {
          opportunity_id: params.opportunityId,
          student_id: params.studentId,
          cover_note: params.coverNote ?? null,
          resume_url: params.resumeUrl ?? null,
          status: 'applied',
        },
        { onConflict: 'opportunity_id,student_id' }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  const db = getDemoDb();
  const existing = db.placement_applications.find(
    (a) => a.opportunity_id === params.opportunityId && a.student_id === params.studentId
  );
  if (existing) return existing;
  const app: PlacementApplication = {
    id: randomUUID(),
    opportunity_id: params.opportunityId,
    student_id: params.studentId,
    resume_url: params.resumeUrl ?? null,
    cover_note: params.coverNote ?? null,
    status: 'applied',
    applied_at: new Date().toISOString(),
  };
  db.placement_applications.push(app);
  saveDemoDb(db);
  return app;
}

export async function saveStudentResume(resume: StudentResume): Promise<StudentResume> {
  const supabase = await getDbClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('student_resumes')
      .upsert(resume, { onConflict: 'student_id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as StudentResume;
  }
  const db = getDemoDb();
  const idx = db.student_resumes.findIndex((r) => r.student_id === resume.student_id);
  if (idx >= 0) db.student_resumes[idx] = resume;
  else db.student_resumes.push(resume);
  saveDemoDb(db);
  return resume;
}

export async function getLibraryForStudent(studentId: string): Promise<{
  books: LibraryBook[];
  transactions: LibraryTransaction[];
}> {
  const supabase = await getDbClient();
  if (supabase) {
    const [{ data: bookRows }, { data: txRows }] = await Promise.all([
      supabase.from('library_books').select('*').order('title'),
      supabase.from('library_transactions').select('*').eq('student_id', studentId).order('issued_at', { ascending: false }),
    ]);
    const books = (bookRows ?? []) as LibraryBook[];
    const bookMap = new Map(books.map((b) => [b.id, b]));
    const txs = ((txRows ?? []) as LibraryTransaction[]).map((t) => ({
      ...t,
      book_title: bookMap.get(t.book_id)?.title,
      book_author: bookMap.get(t.book_id)?.author,
    }));
    return { books, transactions: txs };
  }

  const db = getDemoDb();
  const bookMap = new Map(db.library_books.map((b) => [b.id, b]));
  return {
    books: db.library_books,
    transactions: db.library_transactions
      .filter((t) => t.student_id === studentId)
      .map((t) => ({
        ...t,
        book_title: bookMap.get(t.book_id)?.title,
        book_author: bookMap.get(t.book_id)?.author,
      })),
  };
}

export async function borrowLibraryBook(studentId: string, bookId: string) {
  const due = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const supabase = await getDbClient();
  if (supabase) {
    const { data: book } = await supabase.from('library_books').select('*').eq('id', bookId).single();
    if (!book || book.available_copies <= 0) throw new Error('Book currently unavailable');
    await supabase
      .from('library_books')
      .update({ available_copies: book.available_copies - 1 })
      .eq('id', bookId);
    const { data: tx, error } = await supabase
      .from('library_transactions')
      .insert({ book_id: bookId, student_id: studentId, due_date: due, status: 'borrowed' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return tx;
  }

  const db = getDemoDb();
  const book = db.library_books.find((b) => b.id === bookId);
  if (!book || book.available_copies <= 0) throw new Error('Book currently unavailable');
  book.available_copies -= 1;
  const tx: LibraryTransaction = {
    id: randomUUID(),
    book_id: bookId,
    book_title: book.title,
    book_author: book.author,
    student_id: studentId,
    issued_at: new Date().toISOString(),
    due_date: due,
    returned_at: null,
    fine_amount: 0,
    status: 'borrowed',
  };
  db.library_transactions.unshift(tx);
  saveDemoDb(db);
  return tx;
}

export async function returnLibraryBook(studentId: string, txId: string) {
  const supabase = await getDbClient();
  if (supabase) {
    const { data: tx } = await supabase
      .from('library_transactions')
      .select('*')
      .eq('id', txId)
      .eq('student_id', studentId)
      .single();
    if (!tx || tx.status === 'returned') throw new Error('Transaction not found or already returned');
    await supabase
      .from('library_transactions')
      .update({ status: 'returned', returned_at: new Date().toISOString() })
      .eq('id', txId);
    const { data: book } = await supabase.from('library_books').select('available_copies').eq('id', tx.book_id).single();
    if (book) {
      await supabase
        .from('library_books')
        .update({ available_copies: book.available_copies + 1 })
        .eq('id', tx.book_id);
    }
    return { ok: true };
  }
  const db = getDemoDb();
  const tx = db.library_transactions.find((t) => t.id === txId && t.student_id === studentId);
  if (!tx || tx.status === 'returned') throw new Error('Transaction not found or already returned');
  tx.status = 'returned';
  tx.returned_at = new Date().toISOString();
  const book = db.library_books.find((b) => b.id === tx.book_id);
  if (book) book.available_copies += 1;
  saveDemoDb(db);
  return { ok: true };
}

export async function getAnnouncementsList(): Promise<AnnouncementItem[]> {
  const supabase = await getDbClient();
  if (supabase) {
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false });
    return (data ?? []) as AnnouncementItem[];
  }
  const db = getDemoDb();
  return [...db.announcements].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    return b.published_at.localeCompare(a.published_at);
  });
}

export async function getServiceRequestsForUser(profile: StudentProfile): Promise<ServiceRequestItem[]> {
  const supabase = await getDbClient();
  if (supabase) {
    let query = supabase.from('service_requests').select('*').order('created_at', { ascending: false });
    if (profile.role === 'student') {
      query = query.eq('student_id', profile.id);
    }
    const { data } = await query;
    return (data ?? []) as ServiceRequestItem[];
  }
  const db = getDemoDb();
  const profileMap = new Map(db.profiles.map((p) => [p.id, p]));
  const rows =
    profile.role === 'student'
      ? db.service_requests.filter((r) => r.student_id === profile.id)
      : db.service_requests;
  return [...rows]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((r) => ({
      ...r,
      student_name: profileMap.get(r.student_id)?.full_name,
      student_code: profileMap.get(r.student_id)?.student_id ?? undefined,
    }));
}

export async function createServiceRequest(params: {
  studentId: string;
  request_type: ServiceRequestItem['request_type'];
  title: string;
  details: string;
  start_date?: string | null;
  end_date?: string | null;
  attachment_url?: string | null;
}): Promise<ServiceRequestItem> {
  const supabase = await getDbClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('service_requests')
      .insert({
        student_id: params.studentId,
        request_type: params.request_type,
        title: params.title,
        details: params.details,
        start_date: params.start_date || null,
        end_date: params.end_date || null,
        attachment_url: params.attachment_url || null,
        status: 'pending',
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ServiceRequestItem;
  }

  const db = getDemoDb();
  const now = new Date().toISOString();
  const item: ServiceRequestItem = {
    id: randomUUID(),
    student_id: params.studentId,
    request_type: params.request_type,
    title: params.title,
    details: params.details,
    start_date: params.start_date || null,
    end_date: params.end_date || null,
    attachment_url: params.attachment_url || null,
    status: 'pending',
    admin_remarks: null,
    created_at: now,
    updated_at: now,
  };
  db.service_requests.unshift(item);
  db.notifications.unshift({
    id: randomUUID(),
    user_id: params.studentId,
    title: `Service Request Submitted: ${params.title}`,
    message: `Your ${params.request_type.replace('_', ' ')} request has been logged for review.`,
    category: 'service',
    link_url: '/portal/services',
    is_read: false,
    created_at: now,
  });
  saveDemoDb(db);
  return item;
}

export async function getFacultyDirectory(): Promise<{
  faculty: FacultyMember[];
  departments: Department[];
  subjects: Subject[];
}> {
  const supabase = await getDbClient();
  if (supabase) {
    const [{ data: facRows }, { data: deptRows }, { data: subRows }] = await Promise.all([
      supabase.from('faculty').select('*').order('full_name'),
      supabase.from('departments').select('*').order('code'),
      supabase.from('subjects').select('*').order('code'),
    ]);
    const depts = (deptRows ?? []) as Department[];
    const deptMap = new Map(depts.map((d) => [d.id, d]));
    const faculty = ((facRows ?? []) as FacultyMember[]).map((f) => ({
      ...f,
      department_name: deptMap.get(f.department_id)?.name,
      department_code: deptMap.get(f.department_id)?.code,
    }));
    return { faculty, departments: depts, subjects: (subRows ?? []) as Subject[] };
  }

  const db = getDemoDb();
  const deptMap = new Map(db.departments.map((d) => [d.id, d]));
  const faculty = db.faculty.map((f) => ({
    ...f,
    department_name: deptMap.get(f.department_id)?.name,
    department_code: deptMap.get(f.department_id)?.code,
  }));
  return { faculty, departments: db.departments, subjects: db.subjects };
}

export async function getNotificationsForUser(userId: string): Promise<NotificationItem[]> {
  const supabase = await getDbClient();
  if (supabase) {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return (data ?? []) as NotificationItem[];
  }
  const db = getDemoDb();
  return db.notifications
    .filter((n) => n.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function markNotificationsRead(userId: string, id?: string) {
  const supabase = await getDbClient();
  if (supabase) {
    let q = supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
    if (id) q = q.eq('id', id);
    await q;
    return;
  }
  const db = getDemoDb();
  for (const n of db.notifications) {
    if (n.user_id === userId && (!id || n.id === id)) {
      n.is_read = true;
    }
  }
  saveDemoDb(db);
}

export async function getKnowledgeDocuments(includeUnapproved = false): Promise<KnowledgeDocument[]> {
  const supabase = await getDbClient();
  if (supabase) {
    let q = supabase.from('knowledge_documents').select('*').order('updated_at', { ascending: false });
    if (!includeUnapproved) q = q.eq('is_approved', true).eq('status', 'approved');
    const { data } = await q;
    return (data ?? []) as KnowledgeDocument[];
  }
  const db = getDemoDb();
  const docs = includeUnapproved
    ? db.knowledge_documents
    : db.knowledge_documents.filter((d) => d.is_approved && d.status === 'approved');
  return [...docs].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function buildStudentPersonalContext(
  profile: StudentProfile
): Promise<StudentPersonalContext> {
  const [attData, timetable, assignments, exams, feesData, deptsData] = await Promise.all([
    getStudentAttendanceData(profile.id),
    getTimetableForProfile(profile),
    getAssignmentsForStudent(profile.id),
    getExaminationsList(),
    getFeesAndScholarshipsForStudent(profile.id),
    getDepartmentsAndCourses(),
  ]);

  const jsDay = new Date().getDay(); // 0=Sun .. 6=Sat
  const todayClasses = timetable
    .filter((t) => t.day_of_week === jsDay)
    .map((t) => ({
      start_time: t.start_time,
      end_time: t.end_time,
      subject_name: `${t.subject_code} ${t.subject_name}`,
      room_number: t.room_number,
      faculty_name: t.faculty_name ?? 'Faculty',
    }));

  const pendingAssignments = assignments
    .filter((a) => !a.submission)
    .map((a) => ({
      title: a.title,
      subject_name: a.subject_name ?? 'Subject',
      due_date: a.due_date,
    }));

  const latestFee = feesData.fees[0];

  return {
    overallAttendancePct: attData.overallPercentage,
    subjectAttendance: attData.subjectSummary.map((s) => ({
      code: s.subject_code,
      name: s.subject_name,
      percentage: s.percentage,
      status: s.status,
    })),
    todayClasses,
    upcomingExams: exams.map((e) => ({
      title: e.title,
      exam_date: e.exam_date,
      start_time: e.start_time,
      hall_number: e.hall_number,
    })),
    pendingAssignments,
    feeSummary: latestFee
      ? {
          total: Number(latestFee.total_amount),
          paid: Number(latestFee.paid_amount),
          pending: Number(latestFee.total_amount) - Number(latestFee.paid_amount),
          due_date: latestFee.due_date,
          status: latestFee.status,
        }
      : null,
    cgpa: profile.cgpa,
    departmentContacts: deptsData.departments.map((d) => ({
      code: d.code,
      name: d.name,
      email: d.email,
      phone: d.phone,
    })),
  };
}

export async function getChatConversationsForUser(userId: string): Promise<ChatbotConversation[]> {
  const supabase = await getDbClient();
  if (supabase) {
    const { data } = await supabase
      .from('chatbot_conversations')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    return (data ?? []) as ChatbotConversation[];
  }
  const db = getDemoDb();
  return db.chatbot_conversations
    .filter((c) => c.user_id === userId)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function getChatMessagesForConversation(
  userId: string,
  conversationId: string
): Promise<ChatbotMessage[]> {
  const supabase = await getDbClient();
  if (supabase) {
    const { data } = await supabase
      .from('chatbot_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .eq('user_id', userId)
      .order('created_at');
    return (data ?? []) as ChatbotMessage[];
  }
  const db = getDemoDb();
  return db.chatbot_messages
    .filter((m) => m.conversation_id === conversationId && m.user_id === userId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function getDashboardOverview(profile: StudentProfile) {
  const [
    attendanceData,
    timetable,
    assignments,
    exams,
    announcements,
    feesData,
    resultsData,
    placementsData,
    notifications,
  ] = await Promise.all([
    getStudentAttendanceData(profile.id),
    getTimetableForProfile(profile),
    getAssignmentsForStudent(profile.id),
    getExaminationsList(),
    getAnnouncementsList(),
    getFeesAndScholarshipsForStudent(profile.id),
    getResultsForStudent(profile.id),
    getPlacementsForStudent(profile.id),
    getNotificationsForUser(profile.id),
  ]);

  const jsDay = new Date().getDay();
  const displayDay = jsDay === 0 ? 1 : jsDay;
  const upcomingClasses = timetable.filter((t) => t.day_of_week === displayDay);
  const pendingAssignments = assignments.filter((a) => !a.submission);

  return {
    profile,
    attendance: attendanceData,
    upcomingClasses,
    displayDay,
    upcomingExams: exams,
    pendingAssignments,
    latestAnnouncements: announcements.slice(0, 5),
    fees: feesData.fees,
    results: resultsData,
    placementOpportunities: placementsData.opportunities.slice(0, 4),
    unreadNotificationsCount: notifications.filter((n) => !n.is_read).length,
  };
}
