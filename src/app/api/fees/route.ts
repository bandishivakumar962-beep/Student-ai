import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedProfile, sanitizeText } from '@/lib/auth-server';
import { getSystemConfigStatus } from '@/lib/config';
import {
  applyScholarshipForStudent,
  getFeesAndScholarshipsForStudent,
} from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const data = await getFeesAndScholarshipsForStudent(profile.id);
  return NextResponse.json({
    ...data,
    paymentConfig: getSystemConfigStatus(),
  });
}

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('apply_scholarship'),
    scholarship_id: z.string().min(1),
    statement: z.string().min(20).max(2000),
  }),
  z.object({
    action: z.literal('initiate_payment'),
    fee_record_id: z.string().min(1),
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

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  }

  if (parsed.data.action === 'initiate_payment') {
    const sys = getSystemConfigStatus();
    // Never mark a fee as paid unless an actual payment gateway confirms it!
    if (!sys.paymentConfigured) {
      return NextResponse.json(
        {
          error:
            'Online payment gateway is not yet configured by the college administrator. Please pay at the Accounts Office (Admin Block) or configure Stripe/Razorpay credentials in Admin Settings.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          'Payment checkout requires gateway webhook confirmation before generating an official receipt.',
      },
      { status: 501 }
    );
  }

  try {
    const application = await applyScholarshipForStudent({
      studentId: profile.id,
      scholarshipId: parsed.data.scholarship_id,
      statement: sanitizeText(parsed.data.statement, 2000),
    });
    return NextResponse.json({
      application,
      message: 'Scholarship application submitted for Student Welfare review.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to apply' },
      { status: 400 }
    );
  }
}
