'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Printer,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';
import type {
  AssignmentItem,
  AttendanceRecord,
  ExaminationItem,
  ResultRecord,
  SubjectAttendanceSummary,
  TimetableSlot,
} from '@/types/campus';

const DAYS = [
  { id: 1, name: 'Monday' },
  { id: 2, name: 'Tuesday' },
  { id: 3, name: 'Wednesday' },
  { id: 4, name: 'Thursday' },
  { id: 5, name: 'Friday' },
  { id: 6, name: 'Saturday' },
];

interface AcademicsPayload {
  attendance: {
    overallPercentage: number;
    subjectSummary: SubjectAttendanceSummary[];
    records: AttendanceRecord[];
    monthlyTrend: Array<{ month: string; percentage: number }>;
  };
  timetable: TimetableSlot[];
  assignments: AssignmentItem[];
  examinations: ExaminationItem[];
  results: {
    results: ResultRecord[];
    sgpaBySemester: Array<{ semester: string; sgpa: number }>;
    cgpa: number;
  };
}

function AcademicsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const tab = searchParams.get('tab') || 'attendance';
  const setTab = (nextTab: string) => {
    router.replace(`/portal/academics?tab=${encodeURIComponent(nextTab)}`, { scroll: false });
  };
  const [data, setData] = useState<AcademicsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [examFilter, setExamFilter] = useState<string>('all');

  // Assignment upload modal state
  const [activeAssignment, setActiveAssignment] = useState<AssignmentItem | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/academics');
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment || !uploadFile) {
      toast({ type: 'error', title: 'Select a file to upload' });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('folder', 'assignments');
      const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) {
        toast({ type: 'error', title: 'Upload failed', description: upData.error });
        return;
      }

      const subRes = await fetch('/api/academics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignment_id: activeAssignment.id,
          file_url: upData.fileUrl,
          file_name: upData.fileName,
          notes,
        }),
      });
      const subData = await subRes.json();
      if (!subRes.ok) {
        toast({ type: 'error', title: 'Submission failed', description: subData.error });
        return;
      }

      toast({ type: 'success', title: 'Assignment submitted!', description: `${upData.fileName} uploaded.` });
      setActiveAssignment(null);
      setUploadFile(null);
      setNotes('');
      load();
    } catch {
      toast({ type: 'error', title: 'Network error during upload' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const tabs = [
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'timetable', label: 'Timetable', icon: Clock },
    { id: 'assignments', label: 'Assignments', icon: FileText },
    { id: 'exams', label: 'Examinations', icon: BookOpen },
    { id: 'results', label: 'Marks & Results', icon: GraduationCap },
  ];

  const shortage = data.attendance.subjectSummary.filter((s) => s.percentage < 75);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Academic Management</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Track attendance, weekly timetable, assignment submissions, examination schedules, and semester results.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#dbe6f3] dark:border-[#1e334d] pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition cursor-pointer ${
              tab === t.id
                ? 'bg-[#0c2340] text-white dark:bg-sky-600 shadow-sm'
                : 'bg-white dark:bg-[#0e1c2f] border border-[#dbe6f3] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* ATTENDANCE TAB */}
      {tab === 'attendance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-5">
              <div className="text-xs text-slate-500">Total Attendance</div>
              <div className="text-3xl font-bold text-[#0c2340] dark:text-white mt-1">
                {data.attendance.overallPercentage}%
              </div>
              <p className="text-xs text-slate-500 mt-1">Minimum required: 75.0%</p>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-slate-500">Attendance Status</div>
              <div className="mt-2">
                <Badge variant={shortage.length > 0 ? 'warning' : 'success'} className="text-sm px-3 py-1">
                  {shortage.length > 0 ? `${shortage.length} Subject Shortage` : 'Eligible for Exams'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                65%–74.9% requires HOD medical condonation
              </p>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-slate-500">Total Logged Sessions</div>
              <div className="text-3xl font-bold text-[#0c2340] dark:text-white mt-1">
                {data.attendance.records.length}
              </div>
              <p className="text-xs text-slate-500 mt-1">Across {data.attendance.subjectSummary.length} subjects</p>
            </Card>
          </div>

          {shortage.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 p-4 flex items-center gap-3 text-xs sm:text-sm text-rose-900 dark:text-rose-200">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>
                <strong>Shortage Warning:</strong> {shortage.map((s) => `${s.subject_code} (${s.percentage}%)`).join(', ')} is below 75%. Please attend upcoming lectures regularly.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Subject-Wise Attendance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.attendance.subjectSummary.map((s) => (
                  <div
                    key={s.subject_id}
                    className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-[#0c2340] dark:text-white">
                          {s.subject_code} — {s.subject_name}
                        </span>
                        <p className="text-slate-500">{s.faculty_name} • {s.attended_classes}/{s.total_classes} classes</p>
                      </div>
                      <Badge
                        variant={
                          s.status === 'Good' ? 'success' : s.status === 'Borderline' ? 'warning' : 'danger'
                        }
                      >
                        {s.percentage}% ({s.status})
                      </Badge>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          s.percentage >= 75 ? 'bg-sky-600' : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(100, s.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Attendance Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.attendance.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="percentage" stroke="#0284c7" strokeWidth={3} name="Attendance %" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Attendance History</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Subject</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.attendance.records.slice(0, 12).map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-4">{formatDate(r.date)}</td>
                      <td className="py-2.5 pr-4 font-medium">{r.subject_code} — {r.subject_name}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={r.status === 'present' ? 'success' : r.status === 'absent' ? 'danger' : 'warning'}>
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-slate-500">{r.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TIMETABLE TAB */}
      {tab === 'timetable' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d) => (
              <Button
                key={d.id}
                variant={selectedDay === d.id ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setSelectedDay(d.id)}
              >
                {d.name}
              </Button>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{DAYS.find((d) => d.id === selectedDay)?.name} Schedule</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.timetable.filter((s) => s.day_of_week === selectedDay).length === 0 ? (
                <EmptyState
                  icon={<Clock className="w-5 h-5" />}
                  title="No classes scheduled"
                  description="Enjoy your free day or catch up on assignments."
                />
              ) : (
                data.timetable
                  .filter((s) => s.day_of_week === selectedDay)
                  .map((slot) => (
                    <div
                      key={slot.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="info">{slot.session_type.toUpperCase()}</Badge>
                          <span className="font-semibold text-sm text-[#0c2340] dark:text-white">
                            {slot.subject_code} — {slot.subject_name}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Faculty: {slot.faculty_name} • Room: {slot.room_number}
                        </p>
                      </div>
                      <div className="text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950 px-3 py-1.5 rounded-xl self-start sm:self-center">
                        {slot.start_time} – {slot.end_time}
                      </div>
                    </div>
                  ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ASSIGNMENTS TAB */}
      {tab === 'assignments' && (
        <div className="space-y-4">
          {data.assignments.map((asgn) => {
            const submitted = Boolean(asgn.submission);
            return (
              <Card key={asgn.id} className="p-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">{asgn.subject_code}</Badge>
                      <Badge variant={submitted ? 'success' : 'warning'}>
                        {asgn.submission?.status === 'graded'
                          ? `Graded: ${asgn.submission.marks_obtained}/${asgn.max_marks}`
                          : submitted
                          ? 'Submitted'
                          : 'Pending'}
                      </Badge>
                      <span className="text-xs text-slate-500">Due: {formatDate(asgn.due_date)}</span>
                    </div>
                    <h3 className="font-semibold text-base text-[#0c2340] dark:text-white">{asgn.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{asgn.description}</p>
                    <p className="text-[11px] text-slate-500">
                      {asgn.subject_name} • Faculty: {asgn.faculty_name} • Max Marks: {asgn.max_marks}
                    </p>
                    {asgn.submission && (
                      <div className="mt-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Submitted file: {asgn.submission.file_name}
                        </span>
                        {asgn.submission.feedback && (
                          <p className="mt-1 text-slate-600 dark:text-slate-300">
                            Faculty feedback: {asgn.submission.feedback}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0">
                    <Button
                      variant={submitted ? 'outline' : 'primary'}
                      onClick={() => setActiveAssignment(asgn)}
                    >
                      <Upload className="w-4 h-4" />
                      {submitted ? 'Resubmit File' : 'Upload Assignment'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}

          {activeAssignment && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
              <Card className="w-full max-w-md p-6 space-y-4">
                <h3 className="font-bold text-base text-[#0c2340] dark:text-white">
                  Submit: {activeAssignment.title}
                </h3>
                <form onSubmit={handleUploadSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Upload File (PDF, DOCX, ZIP, Code)</label>
                    <Input
                      type="file"
                      required
                      onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Submission Notes (Optional)</label>
                    <Textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add comments for your faculty..."
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setActiveAssignment(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? 'Uploading...' : 'Confirm Submission'}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* EXAMINATIONS TAB */}
      {tab === 'exams' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {['all', 'semester', 'internal', 'practical'].map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant={examFilter === f ? 'primary' : 'outline'}
                  onClick={() => setExamFilter(f)}
                >
                  {f.toUpperCase()}
                </Button>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" /> Print Hall Ticket
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.examinations
              .filter((e) => examFilter === 'all' || e.exam_type === examFilter)
              .map((exam) => (
                <Card key={exam.id} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="info">{exam.exam_type.toUpperCase()}</Badge>
                    <Badge variant="warning">{formatDate(exam.exam_date)}</Badge>
                  </div>
                  <h3 className="font-semibold text-sm text-[#0c2340] dark:text-white">{exam.title}</h3>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p><strong>Time:</strong> {exam.start_time} – {exam.end_time}</p>
                    <p><strong>Exam Hall:</strong> {exam.hall_number}</p>
                    {exam.hall_ticket_code && <p><strong>Hall Ticket:</strong> {exam.hall_ticket_code}</p>}
                    {exam.instructions && <p className="text-slate-500 pt-1">{exam.instructions}</p>}
                  </div>
                </Card>
              ))}
          </div>
        </div>
      )}

      {/* RESULTS TAB */}
      {tab === 'results' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-6 flex flex-col justify-center">
              <span className="text-xs font-semibold text-slate-500 uppercase">Cumulative GPA</span>
              <div className="text-4xl font-extrabold text-[#0c2340] dark:text-white mt-2">
                {data.results.cgpa.toFixed(2)}
              </div>
              <p className="text-xs text-emerald-600 mt-2">Academic Standing: First Class with Distinction</p>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Subject Score Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.results.results}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="subject_code" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="total_marks" fill="#0284c7" radius={[8, 8, 0, 0]} name="Total Marks" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Semester Marks & Grade Sheet</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Subject</th>
                    <th className="py-2.5 pr-4">Sem</th>
                    <th className="py-2.5 pr-4">Internal</th>
                    <th className="py-2.5 pr-4">External</th>
                    <th className="py-2.5 pr-4">Total</th>
                    <th className="py-2.5 pr-4">Grade</th>
                    <th className="py-2.5">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.results.results.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 font-semibold">{r.subject_code} — {r.subject_name}</td>
                      <td className="py-3 pr-4">Sem {r.semester}</td>
                      <td className="py-3 pr-4">{r.internal_marks}</td>
                      <td className="py-3 pr-4">{r.external_marks}</td>
                      <td className="py-3 pr-4 font-bold">{r.total_marks}/{r.max_marks}</td>
                      <td className="py-3 pr-4"><Badge variant="success">{r.grade}</Badge></td>
                      <td className="py-3">{r.grade_points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function AcademicsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AcademicsContent />
    </Suspense>
  );
}
