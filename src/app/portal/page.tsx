'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  Clock,
  CreditCard,
  FileCheck2,
  GraduationCap,
  Megaphone,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AIChatPanel } from '@/components/ai-chat-panel';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';
import type {
  AnnouncementItem,
  AssignmentItem,
  ExaminationItem,
  FeeRecord,
  PlacementOpportunity,
  ResultRecord,
  StudentProfile,
  SubjectAttendanceSummary,
  TimetableSlot,
} from '@/types/campus';

interface DashboardPayload {
  profile: StudentProfile;
  attendance: {
    overallPercentage: number;
    subjectSummary: SubjectAttendanceSummary[];
  };
  upcomingClasses: TimetableSlot[];
  upcomingExams: ExaminationItem[];
  pendingAssignments: AssignmentItem[];
  latestAnnouncements: AnnouncementItem[];
  fees: FeeRecord[];
  results: {
    results: ResultRecord[];
    sgpaBySemester: Array<{ semester: string; sgpa: number }>;
    cgpa: number;
  };
  placementOpportunities: PlacementOpportunity[];
}

export default function StudentDashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const { profile, attendance, upcomingClasses, upcomingExams, pendingAssignments, latestAnnouncements, fees, results, placementOpportunities } =
    data;
  const currentFee = fees[0];
  const pendingFeeAmt = currentFee ? Number(currentFee.total_amount) - Number(currentFee.paid_amount) : 0;
  const shortageSubjects = attendance.subjectSummary.filter((s) => s.percentage < 75);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0c2340] via-indigo-800 to-sky-600 text-white p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-5 overflow-hidden">
        <div className="flex items-center gap-4">
          <Image
            src="/images/student-life.jpg"
            alt="Shivvvv College of Engineering Campus"
            width={88}
            height={88}
            className="hidden sm:block w-22 h-22 rounded-2xl object-cover border-2 border-white/30 shrink-0"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200">
              <span className="inline-flex items-center gap-1 font-medium">
                <GraduationCap className="w-4 h-4" /> Shivvvv College of Engineering
              </span>
              <span>•</span>
              <span>{profile.student_id || 'Student'} ({profile.department_code || 'General'} — Sem {profile.semester})</span>
            </div>
            <h1 className="text-2xl font-bold">Welcome back, {profile.full_name}</h1>
            <p className="text-xs sm:text-sm text-sky-100/90">
              Your personalized Student&apos;s AI academic snapshot, upcoming schedule, and campus support.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link href="/portal/assistant">
            <Button className="bg-gradient-to-r from-sky-300 to-emerald-300 text-[#0c2340] hover:opacity-95 font-bold border-0">
              Ask Student&apos;s AI <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/portal/profile">
            <Button variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
              Manage Profile
            </Button>
          </Link>
        </div>
      </div>

      {/* Attendance Shortage Alert */}
      {shortageSubjects.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              <strong>Attendance Alert:</strong> {shortageSubjects.map((s) => `${s.subject_code} (${s.percentage}%)`).join(', ')} below the 75% minimum requirement.
            </span>
          </div>
          <Link href="/portal/academics" className="font-semibold underline">
            View Attendance Details →
          </Link>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Overall Attendance</span>
            <Calendar className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0c2340] dark:text-white">
            {attendance.overallPercentage}%
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {shortageSubjects.length > 0 ? `${shortageSubjects.length} subject shortage` : 'Meeting 75% criteria'}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Assignments</span>
            <FileCheck2 className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0c2340] dark:text-white">
            {pendingAssignments.length}
          </div>
          <Link href="/portal/academics?tab=assignments" className="mt-1 inline-block text-xs text-sky-600 hover:underline">
            Upload submissions →
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Current CGPA</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0c2340] dark:text-white">
            {(results.cgpa || profile.cgpa || 0).toFixed(2)}
          </div>
          <Link href="/portal/academics?tab=results" className="mt-1 inline-block text-xs text-sky-600 hover:underline">
            View grades & marks →
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Fee Status</span>
            <CreditCard className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0c2340] dark:text-white">
            {pendingFeeAmt > 0 ? formatCurrency(pendingFeeAmt) : 'Paid'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {pendingFeeAmt > 0 ? `Due ${formatDate(currentFee?.due_date)}` : 'All semester dues cleared'}
          </p>
        </Card>
      </div>

      {/* Charts & Quick AI Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Subject-Wise Attendance (%)</CardTitle>
            <Link href="/portal/academics" className="text-xs text-sky-600 hover:underline">
              Full Report
            </Link>
          </CardHeader>
          <CardContent>
            {attendance.subjectSummary.length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">No attendance records available yet.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendance.subjectSummary}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="subject_code" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="percentage" fill="#0c2340" radius={[8, 8, 0, 0]} name="Attendance %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-6">
          <AIChatPanel compact showSidebar={false} />
        </div>
      </div>

      {/* Upcoming Classes, Exams, Announcements & Placements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-600" /> Today&apos;s Classes
            </CardTitle>
            <Link href="/portal/academics?tab=timetable" className="text-xs text-sky-600 hover:underline">
              Weekly Timetable
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {upcomingClasses.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No scheduled classes for this day.</p>
            ) : (
              upcomingClasses.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#0c2340] dark:text-white">
                      {slot.subject_code} — {slot.subject_name}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {slot.faculty_name} • Room {slot.room_number}
                    </div>
                  </div>
                  <Badge variant="info">
                    {slot.start_time} – {slot.end_time}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-600" /> Upcoming Examinations
            </CardTitle>
            <Link href="/portal/academics?tab=exams" className="text-xs text-sky-600 hover:underline">
              Hall Ticket & Rules
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {upcomingExams.slice(0, 4).map((exam) => (
              <div
                key={exam.id}
                className="flex items-center justify-between rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#0c2340] dark:text-white">{exam.title}</div>
                  <div className="text-slate-500 mt-0.5">
                    {exam.hall_number} • {exam.start_time} – {exam.end_time}
                  </div>
                </div>
                <Badge variant="warning">{formatDate(exam.exam_date)}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-sky-600" /> Latest Announcements
            </CardTitle>
            <Link href="/portal/announcements" className="text-xs text-sky-600 hover:underline">
              All Notices
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {latestAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0c2340] dark:text-white">{ann.title}</span>
                  <Badge variant={ann.priority === 'urgent' ? 'danger' : ann.priority === 'important' ? 'warning' : 'info'}>
                    {ann.category}
                  </Badge>
                </div>
                <p className="text-slate-500 line-clamp-2">{ann.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-sky-600" /> Placement Notifications
            </CardTitle>
            <Link href="/portal/placements" className="text-xs text-sky-600 hover:underline">
              Career Hub
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {placementOpportunities.map((job) => (
              <div
                key={job.id}
                className="flex items-center justify-between rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#0c2340] dark:text-white">
                    {job.company_name} — {job.role_title}
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {job.package_ctc} • Min CGPA {job.min_cgpa} • Apply by {formatDate(job.deadline)}
                  </div>
                </div>
                <Badge variant={job.application_status ? 'success' : 'info'}>
                  {job.application_status ? job.application_status : 'Open'}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
