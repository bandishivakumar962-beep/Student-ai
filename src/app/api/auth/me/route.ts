import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedProfile, sanitizeText } from '@/lib/auth-server';
import { getSystemConfigStatus, isSupabaseConfigured } from '@/lib/config';
import { getDemoDb, saveDemoDb } from '@/lib/demo-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const updateProfileSchema = z.object({
  full_name: z.string().min(2).max(120).optional(),
  phone: z.string().min(7).max(25).optional(),
  bio: z.string().max(600).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  emergency_contact: z.string().max(150).optional().nullable(),
  year_of_study: z.coerce.number().int().min(1).max(6).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
});

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({
    profile,
    config: getSystemConfigStatus(),
  });
}

export async function PATCH(request: Request) {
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

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile fields' }, { status: 400 });
  }

  const updates = {
    ...(parsed.data.full_name ? { full_name: sanitizeText(parsed.data.full_name, 120) } : {}),
    ...(parsed.data.phone ? { phone: sanitizeText(parsed.data.phone, 25) } : {}),
    ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio ? sanitizeText(parsed.data.bio, 600) : null } : {}),
    ...(parsed.data.address !== undefined ? { address: parsed.data.address ? sanitizeText(parsed.data.address, 300) : null } : {}),
    ...(parsed.data.emergency_contact !== undefined
      ? { emergency_contact: parsed.data.emergency_contact ? sanitizeText(parsed.data.emergency_contact, 150) : null }
      : {}),
    ...(parsed.data.year_of_study ? { year_of_study: parsed.data.year_of_study } : {}),
    ...(parsed.data.semester ? { semester: parsed.data.semester } : {}),
  };

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Supabase unavailable' }, { status: 500 });
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', profile.id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ profile: data });
  }

  const db = getDemoDb();
  const idx = db.profiles.findIndex((p) => p.id === profile.id);
  if (idx < 0) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  db.profiles[idx] = { ...db.profiles[idx], ...updates };
  saveDemoDb(db);

  return NextResponse.json({ profile: db.profiles[idx] });
}
