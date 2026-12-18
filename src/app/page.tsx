import { getAuthenticatedProfile } from '@/lib/auth-server';
import { HomeClient } from '@/components/home-client';

export default async function HomePage() {
  const profile = await getAuthenticatedProfile();
  return <HomeClient isLoggedIn={Boolean(profile)} userRole={profile?.role} />;
}
