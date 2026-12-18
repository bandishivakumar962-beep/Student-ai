import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedProfile, sanitizeText } from '@/lib/auth-server';
import { createServiceRequest, getServiceRequestsForUser } from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const requests = await getServiceRequestsForUser(profile);
  return NextResponse.json({ requests });
}

const createServiceSchema = z.object({
  request_type: z.enum([
    'leave',
    'bonafide',
    'id_card',
    'transcript',
    'grievance',
    'counselling',
    'hostel',
    'transport',
  ]),
  title: z.string().min(4).max(160),
  details: z.string().min(10).max(2000),
  start_date: z.string().optional().nullable(),
  end_date: z.string().optional().nullable(),
  attachment_url: z.string().optional().nullable(),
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

  const parsed = createServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  }

  try {
    const created = await createServiceRequest({
      studentId: profile.id,
      request_type: parsed.data.request_type,
      title: sanitizeText(parsed.data.title, 160),
      details: sanitizeText(parsed.data.details, 2000),
      start_date: parsed.data.start_date || null,
      end_date: parsed.data.end_date || null,
      attachment_url: parsed.data.attachment_url || null,
    });
    return NextResponse.json({ request: created, message: 'Service request submitted successfully!' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to create service request' },
      { status: 400 }
    );
  }
}
