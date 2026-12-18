import { NextResponse } from 'next/server';
import { getSystemConfigStatus } from '@/lib/config';
import { getDepartmentsAndCourses } from '@/lib/data-service';

export async function GET() {
  const [config, catalog] = await Promise.all([
    Promise.resolve(getSystemConfigStatus()),
    getDepartmentsAndCourses(),
  ]);

  return NextResponse.json({
    config,
    departments: catalog.departments,
    courses: catalog.courses,
  });
}
