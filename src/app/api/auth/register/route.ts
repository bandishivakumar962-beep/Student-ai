import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, sanitizeText, setDemoSessionCookie } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/config';
import { getDemoDb, hashPassword, saveDemoDb } from '@/lib/demo-store';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const registerSchema = z.object({
  full_name: z.string().min(2).max(120),
  student_id: z.string().min(3).max(40),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  department_id: z.string().min(1),
  course_id: z.string().min(1),
  year_of_study: z.coerce.number().int().min(1).max(6),
  semester: z.coerce.number().int().min(1).max(12),
  phone: z.string().min(7).max(25),
});

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for') ?? 'local';
  if (!checkRateLimit(`reg:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: 'Too many registration attempts. Please wait.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid registration fields' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const email = input.email.toLowerCase().trim();
  const fullName = sanitizeText(input.full_name, 120);
  const studentCode = sanitizeText(input.student_id, 40).toUpperCase();
  const phone = sanitizeText(input.phone, 25);

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase client unavailable' }, { status: 500 });
    }
    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
        data: {
          full_name: fullName,
          student_id: studentCode,
          role: 'student',
        },
      },
    });

    if (error || !data.user) {
      return NextResponse.json({ error: error?.message ?? 'Registration failed' }, { status: 400 });
    }

    const admin = createSupabaseAdminClient() ?? supabase;
    await admin.from('profiles').upsert({
      id: data.user.id,
      full_name: fullName,
      student_id: studentCode,
      email,
      role: 'student',
      department_id: input.department_id,
      course_id: input.course_id,
      year_of_study: input.year_of_study,
      semester: input.semester,
      phone,
      email_verified: Boolean(data.user.email_confirmed_at),
    });

    return NextResponse.json({
      message: data.session
        ? 'Account created and signed in.'
        : 'Registration successful! Please verify your college email before signing in.',
      requiresVerification: !data.session,
    });
  }

  // Demo Mode persistent registration
  const db = getDemoDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return NextResponse.json({ error: 'An account with this college email already exists.' }, { status: 409 });
  }
  if (db.profiles.some((p) => p.student_id?.toUpperCase() === studentCode)) {
    return NextResponse.json({ error: 'This Student ID is already registered.' }, { status: 409 });
  }

  const userId = randomUUID();
  const verificationToken = randomUUID();
  const dept = db.departments.find((d) => d.id === input.department_id);
  const course = db.courses.find((c) => c.id === input.course_id);

  db.users.push({
    id: userId,
    email,
    passwordHash: hashPassword(input.password),
    emailVerified: false,
    verificationToken,
  });

  db.profiles.push({
    id: userId,
    full_name: fullName,
    student_id: studentCode,
    email,
    role: 'student',
    department_id: input.department_id,
    department_name: dept?.name,
    department_code: dept?.code,
    course_id: input.course_id,
    course_name: course?.name,
    year_of_study: input.year_of_study,
    semester: input.semester,
    phone,
    avatar_url: null,
    bio: null,
    address: null,
    emergency_contact: null,
    cgpa: 0,
    email_verified: false,
    created_at: new Date().toISOString(),
  });

  db.notifications.push({
    id: randomUUID(),
    user_id: userId,
    title: "Welcome to Student's AI — Shivvvv College of Engineering!",
    message: "Explore your dashboard, timetable, assignments, and ask Student's AI Assistant anything.",
    category: 'announcement',
    link_url: '/portal',
    is_read: false,
    created_at: new Date().toISOString(),
  });

  saveDemoDb(db);
  await setDemoSessionCookie(userId, 'student');

  return NextResponse.json({
    message: 'Student account registered in Demo Mode! Click the verification link below to verify your email.',
    requiresVerification: false,
    demoVerificationUrl: `/verify-email?token=${verificationToken}`,
  });
}
