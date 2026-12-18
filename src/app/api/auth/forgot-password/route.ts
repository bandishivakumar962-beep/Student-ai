import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/config';
import { getDemoDb, saveDemoDb } from '@/lib/demo-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const forgotSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for') ?? 'local';
  if (!checkRateLimit(`forgot:${ip}`, 8, 60_000)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a valid college email' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    await supabase?.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/reset-password`,
    });
    return NextResponse.json({
      message: 'If an account matches that email, a password reset link has been sent.',
    });
  }

  const db = getDemoDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    return NextResponse.json({
      message: 'If an account matches that email, a reset link has been generated.',
    });
  }

  const resetToken = randomUUID();
  user.resetToken = resetToken;
  saveDemoDb(db);

  return NextResponse.json({
    message: 'Demo Mode: Password reset token generated. Use the link below to reset your password.',
    demoResetUrl: `/reset-password?token=${resetToken}`,
  });
}
