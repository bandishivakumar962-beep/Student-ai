import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedProfile, sanitizeText } from '@/lib/auth-server';
import {
  getAssignmentsForStudent,
  getExaminationsList,
  getResultsForStudent,
  getStudentAttendanceData,
  getTimetableForProfile,
  submitAssignmentForStudent,
} from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [attendance, timetable, assignments, examinations, results] = await Promise.all([
    getStudentAttendanceData(profile.id),
    getTimetableForProfile(profile),
    getAssignmentsForStudent(profile.id),
    getExaminationsList(),
    getResultsForStudent(profile.id),
  ]);

  return NextResponse.json({
    attendance,
    timetable,
    assignments,
    examinations,
    results,
  });
}

const submitSchema = z.object({
  assignment_id: z.string().min(1),
  file_url: z.string().min(1),
  file_name: z.string().min(1).max(200),
  notes: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid submission' }, { status: 400 });
  }

  try {
    const submission = await submitAssignmentForStudent({
      studentId: profile.id,
      assignmentId: parsed.data.assignment_id,
      fileUrl: parsed.data.file_url,
      fileName: sanitizeText(parsed.data.file_name, 200),
      notes: parsed.data.notes ? sanitizeText(parsed.data.notes, 1000) : undefined,
    });
    return NextResponse.json({ submission, message: 'Assignment submitted successfully!' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit assignment' },
      { status: 400 }
    );
  }
}
