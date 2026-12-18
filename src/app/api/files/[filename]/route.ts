import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { DEMO_UPLOADS_DIR } from '@/lib/demo-store';

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { filename } = await context.params;
  const safeName = path.basename(decodeURIComponent(filename));
  const fullPath = path.join(DEMO_UPLOADS_DIR, safeName);

  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const data = fs.readFileSync(fullPath);
  return new NextResponse(data, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${safeName}"`,
    },
  });
}
