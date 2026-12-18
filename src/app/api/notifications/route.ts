import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { getNotificationsForUser, markNotificationsRead } from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const notifications = await getNotificationsForUser(profile.id);
  return NextResponse.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.is_read).length,
  });
}

export async function PATCH(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let id: string | undefined;
  try {
    const body = (await request.json()) as { id?: string };
    id = body.id;
  } catch {
    // Mark all read when body is omitted
  }

  await markNotificationsRead(profile.id, id);
  const notifications = await getNotificationsForUser(profile.id);
  return NextResponse.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.is_read).length,
  });
}
