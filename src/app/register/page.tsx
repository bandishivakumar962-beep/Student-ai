'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, GraduationCap } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Button, Card, Input, Select } from '@/components/ui/primitives';
import type { Course, Department } from '@/types/campus';

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [verificationLink, setVerificationLink] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: '',
    student_id: '',
    email: '',
    password: '',
    department_id: '',
    course_id: '',
    year_of_study: '1',
    semester: '1',
    phone: '',
  });

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        const depts = (data.departments ?? []) as Department[];
        const crs = (data.courses ?? []) as Course[];
        setDepartments(depts);
        setCourses(crs);
        if (depts[0]) {
          const matchingCourse = crs.find((c) => c.department_id === depts[0].id) ?? crs[0];
          setForm((f) => ({
            ...f,
            department_id: depts[0].id,
            course_id: matchingCourse?.id ?? '',
          }));
        }
      })
      .catch(() => {});
  }, []);

  const filteredCourses = courses.filter((c) => c.department_id === form.department_id);
  const availableCourses = filteredCourses.length > 0 ? filteredCourses : courses;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast({ type: 'error', title: 'Weak password', description: 'Password must be at least 8 characters.' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Registration failed', description: data.error });
        return;
      }

      toast({ type: 'success', title: 'Account created!', description: data.message });
      if (data.demoVerificationUrl) {
        setVerificationLink(data.demoVerificationUrl);
      } else if (!data.requiresVerification) {
        router.push('/portal');
      }
    } catch {
      toast({ type: 'error', title: 'Network error', description: 'Unable to register right now.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-2xl space-y-5">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-[#0c2340] dark:hover:text-white">
          <ArrowLeft className="w-4 h-4" /> Back to Homepage
        </Link>

        <Card className="p-7 sm:p-8 shadow-xl bg-white/90 dark:bg-[#0e1c2f]/90 backdrop-blur space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0c2340] dark:text-white">Student Registration</h1>
              <p className="text-xs text-slate-500">Shivvvv College of Engineering — Student&apos;s AI Portal Account.</p>
            </div>
          </div>

          {verificationLink ? (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                <CheckCircle2 className="w-5 h-5" /> Registration Successful!
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Your student account is ready. Click below to verify your email or go straight to your dashboard.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href={verificationLink}>
                  <Button variant="secondary">Verify Email Now</Button>
                </Link>
                <Link href="/portal">
                  <Button>Enter Student Dashboard</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Full Name *</label>
                <Input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Aarav Sharma"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Student ID *</label>
                <Input
                  required
                  value={form.student_id}
                  onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                  placeholder="26CSE1045"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">College Email *</label>
                <Input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="student@campusmate.edu"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Phone Number *</label>
                <Input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91-98450-12345"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Department *</label>
                <Select
                  required
                  value={form.department_id}
                  onChange={(e) => {
                    const deptId = e.target.value;
                    const firstCourse = courses.find((c) => c.department_id === deptId);
                    setForm({ ...form, department_id: deptId, course_id: firstCourse?.id ?? form.course_id });
                  }}
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Course *</label>
                <Select
                  required
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                >
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Year of Study *</label>
                <Select
                  value={form.year_of_study}
                  onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
                >
                  {[1, 2, 3, 4].map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Semester *</label>
                <Select
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5">Password (min. 8 characters) *</label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a strong password"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <Button type="submit" disabled={loading} size="lg" className="w-full">
                  {loading ? 'Creating Student Account...' : 'Register Student Account'}
                </Button>
              </div>
            </form>
          )}

          <p className="text-center text-xs text-slate-600 dark:text-slate-400">
            Already registered?{' '}
            <Link href="/login" className="font-semibold text-sky-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
