import { redirect } from 'next/navigation';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { getSystemConfigStatus } from '@/lib/config';
import { PortalShell } from '@/components/portal-shell';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    redirect('/login?redirect=/admin');
  }
  if (profile.role !== 'admin' && profile.role !== 'faculty') {
    redirect('/portal');
  }

  const config = getSystemConfigStatus();
  return (
    <PortalShell profile={profile} config={config}>
      {children}
    </PortalShell>
  );
}
