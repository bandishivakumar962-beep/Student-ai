import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { getSystemConfigStatus } from '@/lib/config';
import { getDashboardOverview } from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const overview = await getDashboardOverview(profile);
  return NextResponse.json({
    ...overview,
    config: getSystemConfigStatus(),
  });
}
