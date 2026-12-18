import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/config';
import { DEMO_UPLOADS_DIR } from '@/lib/demo-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const folder = String(formData.get('folder') ?? 'general').replace(/[^a-zA-Z0-9_-]/g, '');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: 'File exceeds 10 MB limit' }, { status: 400 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniqueName = `${Date.now()}-${randomUUID().slice(0, 8)}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Supabase unavailable' }, { status: 500 });
    const objectPath = `${folder}/${profile.id}/${uniqueName}`;
    const { error } = await supabase.storage
      .from('campus-files')
      .upload(objectPath, buffer, { contentType: file.type || 'application/octet-stream', upsert: false });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const { data: signed } = await supabase.storage
      .from('campus-files')
      .createSignedUrl(objectPath, 60 * 60 * 24 * 7);
    return NextResponse.json({
      fileUrl: signed?.signedUrl ?? objectPath,
      storagePath: objectPath,
      fileName: file.name,
    });
  }

  fs.mkdirSync(DEMO_UPLOADS_DIR, { recursive: true });
  const targetPath = path.join(DEMO_UPLOADS_DIR, uniqueName);
  fs.writeFileSync(targetPath, buffer);

  return NextResponse.json({
    fileUrl: `/api/files/${encodeURIComponent(uniqueName)}`,
    storagePath: uniqueName,
    fileName: file.name,
  });
}
