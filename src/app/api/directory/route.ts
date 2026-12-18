import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import { getFacultyDirectory } from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const data = await getFacultyDirectory();
  const isStaff = profile.role === 'admin' || profile.role === 'faculty';
  const faculty = data.faculty.map((f) => ({
    ...f,
    phone: f.is_contact_public || isStaff ? f.phone : null,
  }));

  return NextResponse.json({
    faculty,
    departments: data.departments,
    subjects: data.subjects,
  });
}
