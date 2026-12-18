import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, setDemoSessionCookie } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/config';
import { getDemoDb, verifyPassword } from '@/lib/demo-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for') ?? 'local';
  if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: 'Too many login attempts. Please wait a minute.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid email and password are required' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase client unavailable' }, { status: 500 });
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });
    if (error || !data.user) {
      return NextResponse.json({ error: error?.message ?? 'Invalid email or password' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', data.user.id)
      .single();

    return NextResponse.json({
      user: { id: data.user.id, email: data.user.email, role: profile?.role ?? 'student', full_name: profile?.full_name },
    });
  }

  const db = getDemoDb();
  const authUser = db.users.find((u) => u.email.toLowerCase() === email);
  if (!authUser || !verifyPassword(parsed.data.password, authUser.passwordHash)) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  const profile = db.profiles.find((p) => p.id === authUser.id);
  if (!profile) {
    return NextResponse.json({ error: 'Student profile missing' }, { status: 404 });
  }

  await setDemoSessionCookie(profile.id, profile.role);
  return NextResponse.json({
    user: { id: profile.id, email: profile.email, role: profile.role, full_name: profile.full_name },
  });
}
