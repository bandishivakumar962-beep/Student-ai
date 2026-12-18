import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/config';
import { getDemoDb, saveDemoDb } from '@/lib/demo-store';

export async function POST(request: Request) {
  let token = '';
  try {
    const body = (await request.json()) as { token?: string };
    token = body.token ?? '';
  } catch {
    // Allow logged-in demo user verification trigger
  }

  if (isSupabaseConfigured()) {
    return NextResponse.json({
      message: 'Please click the verification link sent to your college email inbox.',
    });
  }

  const db = getDemoDb();
  if (token) {
    const user = db.users.find((u) => u.verificationToken === token);
    if (!user) {
      return NextResponse.json({ error: 'Invalid or expired verification token' }, { status: 400 });
    }
    user.emailVerified = true;
    user.verificationToken = undefined;
    const profile = db.profiles.find((p) => p.id === user.id);
    if (profile) profile.email_verified = true;
    saveDemoDb(db);
    return NextResponse.json({ message: 'Email verified successfully! You can now access all portal features.' });
  }

  const current = await getAuthenticatedProfile();
  if (!current) {
    return NextResponse.json({ error: 'Missing verification token' }, { status: 400 });
  }
  const user = db.users.find((u) => u.id === current.id);
  const profile = db.profiles.find((p) => p.id === current.id);
  if (user) user.emailVerified = true;
  if (profile) profile.email_verified = true;
  saveDemoDb(db);
  return NextResponse.json({ message: 'Demo account email marked as verified.' });
}
