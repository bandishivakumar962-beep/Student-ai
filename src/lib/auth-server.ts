import crypto from 'crypto';
import { cookies } from 'next/headers';
import { getSessionSecret, isSupabaseConfigured } from '@/lib/config';
import { getDemoDb } from '@/lib/demo-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { StudentProfile, UserRole } from '@/types/campus';

const DEMO_COOKIE_NAME = 'campusmate_session';

interface DemoTokenPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

export function signDemoToken(userId: string, role: UserRole): string {
  const payload: DemoTokenPayload = {
    userId,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifyDemoToken(token: string): DemoTokenPayload | null {
  try {
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;
    const expected = crypto
      .createHmac('sha256', getSessionSecret())
      .update(data)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as DemoTokenPayload;
    if (!parsed.userId || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setDemoSessionCookie(userId: string, role: UserRole) {
  const token = signDemoToken(userId, role);
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearDemoSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE_NAME);
}

export async function getAuthenticatedProfile(): Promise<StudentProfile | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*, departments(name, code), courses(name)')
      .eq('id', user.id)
      .single();

    if (!profile) return null;
    const dept = profile.departments as { name?: string; code?: string } | null;
    const course = profile.courses as { name?: string } | null;

    return {
      id: profile.id,
      full_name: profile.full_name,
      student_id: profile.student_id,
      email: profile.email,
      role: profile.role as UserRole,
      department_id: profile.department_id,
      department_name: dept?.name,
      department_code: dept?.code,
      course_id: profile.course_id,
      course_name: course?.name,
      year_of_study: profile.year_of_study ?? 1,
      semester: profile.semester ?? 1,
      phone: profile.phone,
      avatar_url: profile.avatar_url,
      bio: profile.bio,
      address: profile.address,
      emergency_contact: profile.emergency_contact,
      cgpa: Number(profile.cgpa ?? 0),
      email_verified: Boolean(user.email_confirmed_at || profile.email_verified),
      created_at: profile.created_at,
    };
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(DEMO_COOKIE_NAME)?.value;
  if (!raw) return null;
  const parsed = verifyDemoToken(raw);
  if (!parsed) return null;

  const db = getDemoDb();
  const profile = db.profiles.find((p) => p.id === parsed.userId);
  return profile ?? null;
}

export async function requireRole(allowedRoles: UserRole[]): Promise<StudentProfile> {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    throw new Error('UNAUTHORIZED');
  }
  if (!allowedRoles.includes(profile.role)) {
    throw new Error('FORBIDDEN');
  }
  return profile;
}

// Simple server-side sliding-window rate limiter (e.g., for chatbot & auth routes)
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= maxRequests) {
    rateBuckets.set(key, hits);
    return false;
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  return true;
}

export function sanitizeText(input: string, maxLen = 4000): string {
  return input
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLen);
}
