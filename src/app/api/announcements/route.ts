import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { getAnnouncementsList } from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const announcements = await getAnnouncementsList();
  return NextResponse.json({ announcements });
}
