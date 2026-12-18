import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedProfile, sanitizeText } from '@/lib/auth-server';
import {
  applyPlacementForStudent,
  getPlacementsForStudent,
  saveStudentResume,
} from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const data = await getPlacementsForStudent(profile.id);
  return NextResponse.json({ ...data, profile });
}

const placementActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('apply'),
    opportunity_id: z.string().min(1),
    cover_note: z.string().max(1000).optional(),
    resume_url: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal('save_resume'),
    headline: z.string().min(3).max(200),
    summary: z.string().min(10).max(1500),
    skills: z.array(z.string().max(60)).max(30),
    education_json: z.array(
      z.object({
        degree: z.string(),
        institution: z.string(),
        year: z.string(),
        score: z.string(),
      })
    ),
    projects_json: z.array(
      z.object({
        title: z.string(),
        tech: z.string(),
        description: z.string(),
      })
    ),
    experience_json: z.array(
      z.object({
        role: z.string(),
        company: z.string(),
        duration: z.string(),
        details: z.string(),
      })
    ),
    uploaded_resume_url: z.string().nullable().optional(),
  }),
]);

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

  const parsed = placementActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
  }

  try {
    if (parsed.data.action === 'apply') {
      const app = await applyPlacementForStudent({
        studentId: profile.id,
        opportunityId: parsed.data.opportunity_id,
        coverNote: parsed.data.cover_note ? sanitizeText(parsed.data.cover_note, 1000) : undefined,
        resumeUrl: parsed.data.resume_url ?? null,
      });
      return NextResponse.json({ application: app, message: 'Placement application submitted!' });
    }

    const resume = await saveStudentResume({
      student_id: profile.id,
      headline: sanitizeText(parsed.data.headline, 200),
      summary: sanitizeText(parsed.data.summary, 1500),
      skills: parsed.data.skills.map((s) => sanitizeText(s, 60)).filter(Boolean),
      education_json: parsed.data.education_json,
      projects_json: parsed.data.projects_json,
      experience_json: parsed.data.experience_json,
      uploaded_resume_url: parsed.data.uploaded_resume_url ?? null,
      updated_at: new Date().toISOString(),
    });
    return NextResponse.json({ resume, message: 'Resume profile saved successfully!' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Action failed' },
      { status: 400 }
    );
  }
}
