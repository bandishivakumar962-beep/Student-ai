import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { requireRole, sanitizeText } from '@/lib/auth-server';
import {
  getSystemConfigStatus,
  isSupabaseConfigured,
  writeRuntimeConfig,
} from '@/lib/config';
import { getDemoDb, saveDemoDb } from '@/lib/demo-store';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  let actor;
  try {
    actor = await requireRole(['admin', 'faculty']);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNAUTHORIZED';
    return NextResponse.json({ error: msg }, { status: msg === 'FORBIDDEN' ? 403 : 401 });
  }

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!supabase) return NextResponse.json({ error: 'Supabase unavailable' }, { status: 500 });

    const [
      { data: profiles },
      { data: departments },
      { data: subjects },
      { data: faculty },
      { data: announcements },
      { data: assignments },
      { data: examinations },
      { data: placements },
      { data: serviceRequests },
      { data: knowledgeDocs },
      { data: chatMessages },
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('departments').select('*').order('code'),
      supabase.from('subjects').select('*').order('code'),
      supabase.from('faculty').select('*').order('full_name'),
      supabase.from('announcements').select('*').order('published_at', { ascending: false }),
      supabase.from('assignments').select('*').order('due_date'),
      supabase.from('examinations').select('*').order('exam_date'),
      supabase.from('placement_opportunities').select('*').order('deadline'),
      supabase.from('service_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('knowledge_documents').select('*').order('updated_at', { ascending: false }),
      supabase.from('chatbot_messages').select('*').not('feedback', 'is', null).order('created_at', { ascending: false }),
    ]);

    const students = (profiles ?? []).filter((p: { role: string }) => p.role === 'student');
    const feedbackList = chatMessages ?? [];

    return NextResponse.json({
      actor,
      config: getSystemConfigStatus(),
      analytics: {
        totalStudents: students.length,
        totalFaculty: (faculty ?? []).length,
        totalDepartments: (departments ?? []).length,
        pendingServices: (serviceRequests ?? []).filter((s: { status: string }) => s.status === 'pending' || s.status === 'in_review').length,
        approvedKnowledgeDocs: (knowledgeDocs ?? []).filter((k: { is_approved: boolean }) => k.is_approved).length,
        helpfulFeedback: feedbackList.filter((f: { feedback: string }) => f.feedback === 'helpful').length,
        notHelpfulFeedback: feedbackList.filter((f: { feedback: string }) => f.feedback === 'not_helpful').length,
      },
      profiles: profiles ?? [],
      departments: departments ?? [],
      subjects: subjects ?? [],
      faculty: faculty ?? [],
      announcements: announcements ?? [],
      assignments: assignments ?? [],
      examinations: examinations ?? [],
      placements: placements ?? [],
      serviceRequests: serviceRequests ?? [],
      knowledgeDocs: knowledgeDocs ?? [],
      feedbackItems: feedbackList,
    });
  }

  const db = getDemoDb();
  const profileMap = new Map(db.profiles.map((p) => [p.id, p]));
  const feedbackItems = db.chatbot_messages
    .filter((m) => m.feedback !== null)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((m) => ({
      ...m,
      student_name: profileMap.get(m.user_id)?.full_name ?? 'Student',
    }));

  const serviceRequests = db.service_requests.map((s) => ({
    ...s,
    student_name: profileMap.get(s.student_id)?.full_name ?? 'Student',
    student_code: profileMap.get(s.student_id)?.student_id ?? undefined,
  }));

  return NextResponse.json({
    actor,
    config: getSystemConfigStatus(),
    analytics: {
      totalStudents: db.profiles.filter((p) => p.role === 'student').length,
      totalFaculty: db.faculty.length,
      totalDepartments: db.departments.length,
      pendingServices: db.service_requests.filter((s) => s.status === 'pending' || s.status === 'in_review').length,
      approvedKnowledgeDocs: db.knowledge_documents.filter((k) => k.is_approved).length,
      helpfulFeedback: feedbackItems.filter((f) => f.feedback === 'helpful').length,
      notHelpfulFeedback: feedbackItems.filter((f) => f.feedback === 'not_helpful').length,
    },
    profiles: db.profiles,
    departments: db.departments,
    subjects: db.subjects,
    faculty: db.faculty,
    announcements: db.announcements,
    assignments: db.assignments,
    examinations: db.examinations,
    placements: db.placement_opportunities,
    serviceRequests,
    knowledgeDocs: db.knowledge_documents,
    feedbackItems,
  });
}

export async function POST(request: Request) {
  let actor;
  try {
    actor = await requireRole(['admin', 'faculty']);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNAUTHORIZED';
    return NextResponse.json({ error: msg }, { status: msg === 'FORBIDDEN' ? 403 : 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    entity?: string;
    payload?: Record<string, unknown>;
  } | null;

  if (!body?.entity || !body.payload) {
    return NextResponse.json({ error: 'Missing entity or payload' }, { status: 400 });
  }

  const { entity, payload } = body;

  // Admin-only guard for sensitive entities
  const adminOnlyEntities = ['department', 'faculty', 'placement', 'service_request_status', 'system_settings', 'student_role'];
  if (adminOnlyEntities.includes(entity) && actor.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator role required for this action' }, { status: 403 });
  }

  if (entity === 'system_settings') {
    writeRuntimeConfig({
      aiProvider: (payload.aiProvider as 'openai' | 'gemini' | 'custom') || 'openai',
      ...(payload.openaiApiKey ? { openaiApiKey: String(payload.openaiApiKey).trim() } : {}),
      ...(payload.openaiModel ? { openaiModel: String(payload.openaiModel).trim() } : {}),
      ...(payload.geminiApiKey ? { geminiApiKey: String(payload.geminiApiKey).trim() } : {}),
      ...(payload.aiBaseUrl ? { aiBaseUrl: String(payload.aiBaseUrl).trim() } : {}),
      ...(payload.paymentProvider ? { paymentProvider: payload.paymentProvider as 'none' | 'stripe' | 'razorpay' } : {}),
    });
    return NextResponse.json({ config: getSystemConfigStatus(), message: 'Server configuration updated.' });
  }

  const supabase = isSupabaseConfigured()
    ? createSupabaseAdminClient() ?? (await createSupabaseServerClient())
    : null;

  if (supabase) {
    if (entity === 'announcement') {
      const { data, error } = await supabase
        .from('announcements')
        .insert({
          title: sanitizeText(String(payload.title ?? ''), 200),
          content: sanitizeText(String(payload.content ?? ''), 2000),
          category: String(payload.category ?? 'college'),
          priority: String(payload.priority ?? 'normal'),
          is_pinned: Boolean(payload.is_pinned),
          published_by: actor.id,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ item: data, message: 'Announcement published.' });
    }
    if (entity === 'department') {
      const { data, error } = await supabase
        .from('departments')
        .insert({
          code: sanitizeText(String(payload.code ?? ''), 16).toUpperCase(),
          name: sanitizeText(String(payload.name ?? ''), 120),
          head_name: sanitizeText(String(payload.head_name ?? ''), 120),
          email: sanitizeText(String(payload.email ?? ''), 120),
          phone: payload.phone ? sanitizeText(String(payload.phone), 30) : null,
          office_location: payload.office_location ? sanitizeText(String(payload.office_location), 120) : null,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ item: data, message: 'Department created.' });
    }
    if (entity === 'subject') {
      const { data, error } = await supabase
        .from('subjects')
        .insert({
          department_id: String(payload.department_id),
          code: sanitizeText(String(payload.code ?? ''), 20).toUpperCase(),
          name: sanitizeText(String(payload.name ?? ''), 140),
          semester: Number(payload.semester ?? 1),
          credits: Number(payload.credits ?? 4),
          faculty_id: payload.faculty_id ? String(payload.faculty_id) : null,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ item: data, message: 'Subject added.' });
    }
    if (entity === 'assignment') {
      const { data, error } = await supabase
        .from('assignments')
        .insert({
          subject_id: String(payload.subject_id),
          title: sanitizeText(String(payload.title ?? ''), 200),
          description: sanitizeText(String(payload.description ?? ''), 2000),
          due_date: String(payload.due_date),
          max_marks: Number(payload.max_marks ?? 25),
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ item: data, message: 'Assignment created.' });
    }
    if (entity === 'examination') {
      const { data, error } = await supabase
        .from('examinations')
        .insert({
          subject_id: String(payload.subject_id),
          exam_type: String(payload.exam_type ?? 'semester'),
          title: sanitizeText(String(payload.title ?? ''), 200),
          exam_date: String(payload.exam_date),
          start_time: String(payload.start_time ?? '09:30'),
          end_time: String(payload.end_time ?? '12:30'),
          hall_number: sanitizeText(String(payload.hall_number ?? 'Hall A-1'), 80),
          semester: Number(payload.semester ?? 5),
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ item: data, message: 'Examination scheduled.' });
    }
    if (entity === 'placement') {
      const { data, error } = await supabase
        .from('placement_opportunities')
        .insert({
          company_name: sanitizeText(String(payload.company_name ?? ''), 120),
          role_title: sanitizeText(String(payload.role_title ?? ''), 140),
          package_ctc: sanitizeText(String(payload.package_ctc ?? ''), 60),
          job_type: String(payload.job_type ?? 'full_time'),
          location: sanitizeText(String(payload.location ?? ''), 100),
          min_cgpa: Number(payload.min_cgpa ?? 6.5),
          eligible_departments: Array.isArray(payload.eligible_departments)
            ? payload.eligible_departments
            : String(payload.eligible_departments ?? 'CSE').split(',').map((s) => s.trim()),
          deadline: String(payload.deadline),
          description: sanitizeText(String(payload.description ?? ''), 1500),
          skills_required: Array.isArray(payload.skills_required)
            ? payload.skills_required
            : String(payload.skills_required ?? '').split(',').map((s) => s.trim()).filter(Boolean),
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ item: data, message: 'Placement drive posted.' });
    }
    if (entity === 'service_request_status') {
      const { data, error } = await supabase
        .from('service_requests')
        .update({
          status: String(payload.status),
          admin_remarks: payload.admin_remarks ? sanitizeText(String(payload.admin_remarks), 500) : null,
          reviewed_by: actor.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', String(payload.id))
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ item: data, message: 'Service request updated.' });
    }
  }

  // Demo Mode CRUD
  const db = getDemoDb();
  const now = new Date().toISOString();

  if (entity === 'announcement') {
    const item = {
      id: randomUUID(),
      title: sanitizeText(String(payload.title ?? ''), 200),
      content: sanitizeText(String(payload.content ?? ''), 2000),
      category: (payload.category as 'college') || 'college',
      department_id: null,
      priority: (payload.priority as 'normal') || 'normal',
      is_pinned: Boolean(payload.is_pinned),
      published_at: now,
    };
    db.announcements.unshift(item);
    saveDemoDb(db);
    return NextResponse.json({ item, message: 'Announcement published.' });
  }

  if (entity === 'department') {
    const item = {
      id: randomUUID(),
      code: sanitizeText(String(payload.code ?? ''), 16).toUpperCase(),
      name: sanitizeText(String(payload.name ?? ''), 120),
      head_name: sanitizeText(String(payload.head_name ?? ''), 120),
      email: sanitizeText(String(payload.email ?? ''), 120),
      phone: payload.phone ? sanitizeText(String(payload.phone), 30) : null,
      office_location: payload.office_location ? sanitizeText(String(payload.office_location), 120) : null,
      description: payload.description ? sanitizeText(String(payload.description), 400) : null,
    };
    db.departments.push(item);
    saveDemoDb(db);
    return NextResponse.json({ item, message: 'Department added.' });
  }

  if (entity === 'faculty') {
    const item = {
      id: randomUUID(),
      department_id: String(payload.department_id ?? db.departments[0]?.id ?? ''),
      employee_id: sanitizeText(String(payload.employee_id ?? `FAC-${Date.now().toString().slice(-4)}`), 30),
      full_name: sanitizeText(String(payload.full_name ?? ''), 120),
      designation: sanitizeText(String(payload.designation ?? 'Assistant Professor'), 80),
      official_email: sanitizeText(String(payload.official_email ?? ''), 120),
      office_hours: sanitizeText(String(payload.office_hours ?? 'Mon–Fri, 2:00 PM – 4:00 PM'), 80),
      office_room: payload.office_room ? sanitizeText(String(payload.office_room), 40) : null,
      specialization: payload.specialization ? sanitizeText(String(payload.specialization), 140) : null,
      phone: payload.phone ? sanitizeText(String(payload.phone), 30) : null,
      is_contact_public: true,
    };
    db.faculty.push(item);
    saveDemoDb(db);
    return NextResponse.json({ item, message: 'Faculty member added.' });
  }

  if (entity === 'subject') {
    const item = {
      id: randomUUID(),
      department_id: String(payload.department_id ?? db.departments[0]?.id ?? ''),
      course_id: db.courses[0]?.id ?? null,
      code: sanitizeText(String(payload.code ?? ''), 20).toUpperCase(),
      name: sanitizeText(String(payload.name ?? ''), 140),
      semester: Number(payload.semester ?? 5),
      credits: Number(payload.credits ?? 4),
      faculty_id: payload.faculty_id ? String(payload.faculty_id) : null,
      description: payload.description ? sanitizeText(String(payload.description), 400) : null,
    };
    db.subjects.push(item);
    saveDemoDb(db);
    return NextResponse.json({ item, message: 'Subject created.' });
  }

  if (entity === 'assignment') {
    const item = {
      id: randomUUID(),
      subject_id: String(payload.subject_id),
      title: sanitizeText(String(payload.title ?? ''), 200),
      description: sanitizeText(String(payload.description ?? ''), 2000),
      due_date: String(payload.due_date),
      max_marks: Number(payload.max_marks ?? 25),
      attachment_url: null,
    };
    db.assignments.unshift(item);
    saveDemoDb(db);
    return NextResponse.json({ item, message: 'Assignment published.' });
  }

  if (entity === 'examination') {
    const item = {
      id: randomUUID(),
      subject_id: String(payload.subject_id),
      exam_type: (payload.exam_type as 'semester') || 'semester',
      title: sanitizeText(String(payload.title ?? ''), 200),
      exam_date: String(payload.exam_date),
      start_time: String(payload.start_time ?? '09:30'),
      end_time: String(payload.end_time ?? '12:30'),
      hall_number: sanitizeText(String(payload.hall_number ?? 'Hall A-1'), 80),
      instructions: payload.instructions ? sanitizeText(String(payload.instructions), 400) : 'Bring ID card and Hall Ticket.',
      hall_ticket_code: 'HT-2026-EXAM',
      semester: Number(payload.semester ?? 5),
    };
    db.examinations.push(item);
    saveDemoDb(db);
    return NextResponse.json({ item, message: 'Examination scheduled.' });
  }

  if (entity === 'placement') {
    const item = {
      id: randomUUID(),
      company_name: sanitizeText(String(payload.company_name ?? ''), 120),
      role_title: sanitizeText(String(payload.role_title ?? ''), 140),
      package_ctc: sanitizeText(String(payload.package_ctc ?? ''), 60),
      job_type: (payload.job_type as 'full_time' | 'internship') || 'full_time',
      location: sanitizeText(String(payload.location ?? ''), 100),
      min_cgpa: Number(payload.min_cgpa ?? 6.5),
      eligible_departments: String(payload.eligible_departments ?? 'CSE')
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
      deadline: String(payload.deadline),
      description: sanitizeText(String(payload.description ?? ''), 1500),
      skills_required: String(payload.skills_required ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      is_active: true,
    };
    db.placement_opportunities.unshift(item);
    saveDemoDb(db);
    return NextResponse.json({ item, message: 'Placement drive created.' });
  }

  if (entity === 'service_request_status') {
    const req = db.service_requests.find((s) => s.id === String(payload.id));
    if (!req) return NextResponse.json({ error: 'Service request not found' }, { status: 404 });
    req.status = payload.status as typeof req.status;
    req.admin_remarks = payload.admin_remarks ? sanitizeText(String(payload.admin_remarks), 500) : req.admin_remarks;
    req.updated_at = now;
    db.notifications.unshift({
      id: randomUUID(),
      user_id: req.student_id,
      title: `Service Request ${req.status.toUpperCase()}`,
      message: `${req.title} has been marked as ${req.status.replace('_', ' ')}.`,
      category: 'service',
      link_url: '/portal/services',
      is_read: false,
      created_at: now,
    });
    saveDemoDb(db);
    return NextResponse.json({ item: req, message: 'Service request status updated.' });
  }

  if (entity === 'student_role') {
    const p = db.profiles.find((u) => u.id === String(payload.id));
    if (!p) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    p.role = payload.role as typeof p.role;
    saveDemoDb(db);
    return NextResponse.json({ item: p, message: 'User role updated.' });
  }

  return NextResponse.json({ error: `Unsupported entity: ${entity}` }, { status: 400 });
}

export async function DELETE(request: Request) {
  try {
    await requireRole(['admin']);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNAUTHORIZED';
    return NextResponse.json({ error: msg }, { status: msg === 'FORBIDDEN' ? 403 : 401 });
  }

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get('entity');
  const id = searchParams.get('id');
  if (!entity || !id) return NextResponse.json({ error: 'Missing entity or id' }, { status: 400 });

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    const tableMap: Record<string, string> = {
      announcement: 'announcements',
      department: 'departments',
      subject: 'subjects',
      assignment: 'assignments',
      examination: 'examinations',
      placement: 'placement_opportunities',
      faculty: 'faculty',
    };
    const table = tableMap[entity];
    if (!table) return NextResponse.json({ error: 'Unknown entity' }, { status: 400 });
    await supabase?.from(table).delete().eq('id', id);
    return NextResponse.json({ ok: true });
  }

  const db = getDemoDb();
  if (entity === 'announcement') db.announcements = db.announcements.filter((a) => a.id !== id);
  if (entity === 'department') db.departments = db.departments.filter((d) => d.id !== id);
  if (entity === 'subject') db.subjects = db.subjects.filter((s) => s.id !== id);
  if (entity === 'assignment') db.assignments = db.assignments.filter((a) => a.id !== id);
  if (entity === 'examination') db.examinations = db.examinations.filter((e) => e.id !== id);
  if (entity === 'placement') db.placement_opportunities = db.placement_opportunities.filter((p) => p.id !== id);
  if (entity === 'faculty') db.faculty = db.faculty.filter((f) => f.id !== id);
  saveDemoDb(db);
  return NextResponse.json({ ok: true });
}
