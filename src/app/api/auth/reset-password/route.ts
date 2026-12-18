import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/config';
import { getDemoDb, hashPassword, saveDemoDb } from '@/lib/demo-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const resetSchema = z.object({
  token: z.string().optional(),
  password: z.string().min(8).max(100),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Supabase unavailable' }, { status: 500 });
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ message: 'Password updated successfully! You can now sign in.' });
  }

  if (!parsed.data.token) {
    return NextResponse.json({ error: 'Missing password reset token' }, { status: 400 });
  }

  const db = getDemoDb();
  const user = db.users.find((u) => u.resetToken === parsed.data.token);
  if (!user) {
    return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 });
  }

  user.passwordHash = hashPassword(parsed.data.password);
  user.resetToken = undefined;
  saveDemoDb(db);

  return NextResponse.json({ message: 'Password updated successfully! You can now sign in with your new password.' });
}
