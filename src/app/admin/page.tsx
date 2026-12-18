'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  Megaphone,
  Settings,
  Shield,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { formatDate, formatDateTime } from '@/lib/utils';
import type {
  AnnouncementItem,
  AssignmentItem,
  Department,
  ExaminationItem,
  FacultyMember,
  PlacementOpportunity,
  ServiceRequestItem,
  StudentProfile,
  Subject,
  SystemConfigStatus,
} from '@/types/campus';

interface AdminPayload {
  actor: StudentProfile;
  config: SystemConfigStatus;
  analytics: {
    totalStudents: number;
    totalFaculty: number;
    totalDepartments: number;
    pendingServices: number;
    approvedKnowledgeDocs: number;
    helpfulFeedback: number;
    notHelpfulFeedback: number;
  };
  profiles: StudentProfile[];
  departments: Department[];
  subjects: Subject[];
  faculty: FacultyMember[];
  announcements: AnnouncementItem[];
  assignments: AssignmentItem[];
  examinations: ExaminationItem[];
  placements: PlacementOpportunity[];
  serviceRequests: ServiceRequestItem[];
  feedbackItems: Array<{
    id: string;
    content: string;
    feedback: 'helpful' | 'not_helpful';
    student_name?: string;
    created_at: string;
  }>;
}

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'services' | 'announcements' | 'academics' | 'placements' | 'users' | 'feedback' | 'settings'>('services');

  // Forms
  const [annForm, setAnnForm] = useState({ title: '', content: '', category: 'college', priority: 'normal', is_pinned: false });
  const [deptForm, setDeptForm] = useState({ code: '', name: '', head_name: '', email: '', office_location: '' });
  const [asgnForm, setAsgnForm] = useState({ subject_id: '', title: '', description: '', due_date: '2026-12-20', max_marks: '25' });
  const [examForm, setExamForm] = useState({ subject_id: '', exam_type: 'semester', title: '', exam_date: '2026-12-22', start_time: '09:30', end_time: '12:30', hall_number: 'Hall A-1', semester: '5' });
  const [plcForm, setPlcForm] = useState({ company_name: '', role_title: '', package_ctc: '', job_type: 'full_time', location: '', min_cgpa: '7.0', eligible_departments: 'CSE, ECE', deadline: '2026-12-28', description: '', skills_required: 'TypeScript, SQL' });
  const [aiForm, setAiForm] = useState({ aiProvider: 'openai', openaiApiKey: '', openaiModel: 'gpt-4o-mini', geminiApiKey: '', aiBaseUrl: '' });

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin');
      if (res.ok) {
        const d: AdminPayload = await res.json();
        setData(d);
        if (d.subjects[0]) {
          setAsgnForm((f) => ({ ...f, subject_id: f.subject_id || d.subjects[0].id }));
          setExamForm((f) => ({ ...f, subject_id: f.subject_id || d.subjects[0].id }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const mutate = async (entity: string, payload: Record<string, unknown>, onDone?: () => void) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity, payload }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ type: 'error', title: 'Action failed', description: d.error });
      return;
    }
    toast({ type: 'success', title: d.message || 'Saved!' });
    onDone?.();
    load();
  };

  const removeItem = async (entity: string, id: string) => {
    const res = await fetch(`/api/admin?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast({ type: 'info', title: 'Record deleted' });
      load();
    } else {
      const d = await res.json();
      toast({ type: 'error', title: 'Delete failed', description: d.error });
    }
  };

  if (loading || !data) return <Skeleton className="h-96 w-full" />;

  const isAdmin = data.actor.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="info">{data.actor.role.toUpperCase()} ACCESS</Badge>
            <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Admin & Staff Control Center</h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage campus records, student service requests, announcements, placements, AI knowledge base, and provider settings.
          </p>
        </div>
        <Link href="/admin/knowledge">
          <Button>
            <Bot className="w-4 h-4" /> Manage AI Knowledge Base
          </Button>
        </Link>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <span className="text-xs text-slate-500">Students</span>
          <div className="text-2xl font-bold mt-1">{data.analytics.totalStudents}</div>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500">Faculty</span>
          <div className="text-2xl font-bold mt-1">{data.analytics.totalFaculty}</div>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500">Pending Services</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">{data.analytics.pendingServices}</div>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500">Approved KB Docs</span>
          <div className="text-2xl font-bold text-sky-600 mt-1">{data.analytics.approvedKnowledgeDocs}</div>
        </Card>
        <Card className="p-4 col-span-2 lg:col-span-1">
          <span className="text-xs text-slate-500">AI Feedback</span>
          <div className="text-sm font-bold mt-2 flex items-center gap-3">
            <span className="text-emerald-600 flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> {data.analytics.helpfulFeedback}</span>
            <span className="text-rose-600 flex items-center gap-1"><ThumbsDown className="w-3.5 h-3.5" /> {data.analytics.notHelpfulFeedback}</span>
          </div>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#dbe6f3] dark:border-[#1e334d] pb-3">
        {[
          { id: 'services', label: 'Service Requests', icon: Shield },
          { id: 'announcements', label: 'Announcements', icon: Megaphone },
          { id: 'academics', label: 'Academics & Exams', icon: BookOpen },
          { id: 'placements', label: 'Placements', icon: Briefcase },
          { id: 'users', label: 'Students & Faculty', icon: Users },
          { id: 'feedback', label: 'AI Feedback', icon: Bot },
          { id: 'settings', label: 'AI & System Setup', icon: Settings },
        ].map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tab === t.id ? 'primary' : 'outline'}
            onClick={() => setTab(t.id as typeof tab)}
          >
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </Button>
        ))}
      </div>

      {/* SERVICE REQUESTS TAB */}
      {tab === 'services' && (
        <Card>
          <CardHeader>
            <CardTitle>Student Service Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.serviceRequests.map((req) => (
              <div key={req.id} className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="info">{req.request_type.toUpperCase()}</Badge>
                    <span className="font-bold text-sm">{req.title}</span>
                    <span className="text-slate-500">by {req.student_name || 'Student'}</span>
                  </div>
                  <Badge variant={req.status === 'approved' || req.status === 'resolved' ? 'success' : req.status === 'rejected' ? 'danger' : 'warning'}>
                    {req.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{req.details}</p>
                {isAdmin && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" variant="secondary" onClick={() => mutate('service_request_status', { id: req.id, status: 'approved', admin_remarks: 'Approved by Admin Office.' })}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => mutate('service_request_status', { id: req.id, status: 'resolved', admin_remarks: 'Resolved and closed.' })}>
                      Resolve
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => mutate('service_request_status', { id: req.id, status: 'rejected', admin_remarks: 'Insufficient supporting details.' })}>
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {tab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-6 h-fit">
            <h3 className="font-bold text-base mb-4">Publish Announcement</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutate('announcement', annForm, () =>
                  setAnnForm({ title: '', content: '', category: 'college', priority: 'normal', is_pinned: false })
                );
              }}
              className="space-y-3"
            >
              <Input required placeholder="Notice Title" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <Select value={annForm.category} onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}>
                  {['college', 'department', 'exam', 'placement', 'event', 'holiday', 'scholarship'].map((c) => (
                    <option key={c} value={c}>{c.toUpperCase()}</option>
                  ))}
                </Select>
                <Select value={annForm.priority} onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value })}>
                  <option value="normal">Normal</option>
                  <option value="important">Important</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
              <Textarea rows={4} required placeholder="Announcement details..." value={annForm.content} onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })} />
              <Button type="submit" className="w-full">Publish Notice</Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader><CardTitle>Published Notices ({data.announcements.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {data.announcements.map((a) => (
                <div key={a.id} className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3.5 text-xs flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm">{a.title}</div>
                    <p className="text-slate-500 mt-0.5">{a.content}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{a.category} • {formatDateTime(a.published_at)}</p>
                  </div>
                  {isAdmin && (
                    <Button size="sm" variant="ghost" onClick={() => removeItem('announcement', a.id)}>
                      <Trash2 className="w-4 h-4 text-rose-500" />
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ACADEMICS & EXAMS TAB */}
      {tab === 'academics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-bold text-base">Create Assignment</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutate('assignment', asgnForm, () => setAsgnForm({ ...asgnForm, title: '', description: '' }));
              }}
              className="space-y-3"
            >
              <Select value={asgnForm.subject_id} onChange={(e) => setAsgnForm({ ...asgnForm, subject_id: e.target.value })}>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
                ))}
              </Select>
              <Input required placeholder="Assignment Title" value={asgnForm.title} onChange={(e) => setAsgnForm({ ...asgnForm, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <Input type="date" required value={asgnForm.due_date} onChange={(e) => setAsgnForm({ ...asgnForm, due_date: e.target.value })} />
                <Input type="number" required value={asgnForm.max_marks} onChange={(e) => setAsgnForm({ ...asgnForm, max_marks: e.target.value })} placeholder="Max Marks" />
              </div>
              <Textarea rows={3} required placeholder="Instructions..." value={asgnForm.description} onChange={(e) => setAsgnForm({ ...asgnForm, description: e.target.value })} />
              <Button type="submit">Publish Assignment</Button>
            </form>
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="font-bold text-base">Schedule Examination</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutate('examination', examForm, () => setExamForm({ ...examForm, title: '' }));
              }}
              className="space-y-3"
            >
              <Select value={examForm.subject_id} onChange={(e) => setExamForm({ ...examForm, subject_id: e.target.value })}>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
                ))}
              </Select>
              <Input required placeholder="Examination Title" value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} />
              <div className="grid grid-cols-3 gap-2">
                <Input type="date" required value={examForm.exam_date} onChange={(e) => setExamForm({ ...examForm, exam_date: e.target.value })} />
                <Input value={examForm.start_time} onChange={(e) => setExamForm({ ...examForm, start_time: e.target.value })} placeholder="09:30" />
                <Input value={examForm.hall_number} onChange={(e) => setExamForm({ ...examForm, hall_number: e.target.value })} placeholder="Hall A-1" />
              </div>
              <Button type="submit">Schedule Exam</Button>
            </form>
          </Card>

          {isAdmin && (
            <Card className="lg:col-span-2 p-6 space-y-4">
              <h3 className="font-bold text-base flex items-center gap-2"><Building2 className="w-4 h-4 text-sky-600" /> Add Department</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  mutate('department', deptForm, () => setDeptForm({ code: '', name: '', head_name: '', email: '', office_location: '' }));
                }}
                className="grid grid-cols-1 sm:grid-cols-5 gap-2"
              >
                <Input required placeholder="Code (AI)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} />
                <Input required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
                <Input required placeholder="HOD Name" value={deptForm.head_name} onChange={(e) => setDeptForm({ ...deptForm, head_name: e.target.value })} />
                <Input required type="email" placeholder="HOD Email" value={deptForm.email} onChange={(e) => setDeptForm({ ...deptForm, email: e.target.value })} />
                <Button type="submit">Add Dept</Button>
              </form>
            </Card>
          )}
        </div>
      )}

      {/* PLACEMENTS TAB */}
      {tab === 'placements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {isAdmin && (
            <Card className="lg:col-span-5 p-6 h-fit">
              <h3 className="font-bold text-base mb-4">Post Placement Opportunity</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  mutate('placement', plcForm, () => setPlcForm({ ...plcForm, company_name: '', role_title: '', package_ctc: '', description: '' }));
                }}
                className="space-y-3"
              >
                <Input required placeholder="Company Name" value={plcForm.company_name} onChange={(e) => setPlcForm({ ...plcForm, company_name: e.target.value })} />
                <Input required placeholder="Role Title" value={plcForm.role_title} onChange={(e) => setPlcForm({ ...plcForm, role_title: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Input required placeholder="Package (e.g., ₹12 LPA)" value={plcForm.package_ctc} onChange={(e) => setPlcForm({ ...plcForm, package_ctc: e.target.value })} />
                  <Select value={plcForm.job_type} onChange={(e) => setPlcForm({ ...plcForm, job_type: e.target.value })}>
                    <option value="full_time">Full Time</option>
                    <option value="internship">Internship</option>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input required placeholder="Location" value={plcForm.location} onChange={(e) => setPlcForm({ ...plcForm, location: e.target.value })} />
                  <Input type="date" required value={plcForm.deadline} onChange={(e) => setPlcForm({ ...plcForm, deadline: e.target.value })} />
                </div>
                <Textarea rows={3} required placeholder="Job description & eligibility..." value={plcForm.description} onChange={(e) => setPlcForm({ ...plcForm, description: e.target.value })} />
                <Button type="submit" className="w-full">Post Opportunity</Button>
              </form>
            </Card>
          )}

          <Card className={isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <CardHeader><CardTitle>Active Placement Drives ({data.placements.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {data.placements.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3.5 text-xs flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{p.company_name} — {p.role_title}</div>
                    <p className="text-slate-500">{p.package_ctc} • Min CGPA {p.min_cgpa} • Deadline {formatDate(p.deadline)}</p>
                  </div>
                  {isAdmin && (
                    <Button size="sm" variant="ghost" onClick={() => removeItem('placement', p.id)}>
                      <Trash2 className="w-4 h-4 text-rose-500" />
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* USERS & ROLES TAB */}
      {tab === 'users' && (
        <Card>
          <CardHeader><CardTitle>Registered Accounts ({data.profiles.length})</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Department</th>
                  <th className="py-2">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.profiles.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-semibold">{u.full_name}</td>
                    <td className="py-2.5 pr-4">{u.student_id || '—'}</td>
                    <td className="py-2.5 pr-4">{u.email}</td>
                    <td className="py-2.5 pr-4">{u.department_code || '—'}</td>
                    <td className="py-2.5">
                      {isAdmin && u.id !== data.actor.id ? (
                        <Select
                          value={u.role}
                          onChange={(e) => mutate('student_role', { id: u.id, role: e.target.value })}
                          className="w-32 py-1 text-xs"
                        >
                          <option value="student">student</option>
                          <option value="faculty">faculty</option>
                          <option value="admin">admin</option>
                        </Select>
                      ) : (
                        <Badge variant="info">{u.role}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* AI FEEDBACK TAB */}
      {tab === 'feedback' && (
        <Card>
          <CardHeader><CardTitle>Student Feedback on Student&apos;s AI Responses</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {data.feedbackItems.length === 0 ? (
              <p className="text-xs text-slate-500">No chatbot feedback recorded yet.</p>
            ) : (
              data.feedbackItems.map((f) => (
                <div key={f.id} className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Badge variant={f.feedback === 'helpful' ? 'success' : 'danger'}>
                      {f.feedback === 'helpful' ? 'HELPFUL' : 'NOT HELPFUL'}
                    </Badge>
                    <span className="text-slate-400">{formatDateTime(f.created_at)}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 line-clamp-3">{f.content}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* SETTINGS & SETUP TAB */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-bold text-base">Connection Status</h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900">
                <span>Supabase PostgreSQL & Auth</span>
                <Badge variant={data.config.supabaseConfigured ? 'success' : 'warning'}>
                  {data.config.supabaseConfigured ? 'Connected' : 'Demo Mode (Set .env.local)'}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900">
                <span>AI Provider ({data.config.aiProvider})</span>
                <Badge variant={data.config.aiConfigured ? 'success' : 'info'}>
                  {data.config.aiConfigured ? 'External LLM Active' : 'Local Grounded RAG Active'}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900">
                <span>Payment Gateway ({data.config.paymentProvider})</span>
                <Badge variant={data.config.paymentConfigured ? 'success' : 'warning'}>
                  {data.config.paymentConfigured ? 'Configured' : 'Not Configured'}
                </Badge>
              </div>
            </div>
          </Card>

          {isAdmin && (
            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-base">Configure Server-Side AI Provider</h3>
              <p className="text-xs text-slate-500">
                Keys are stored strictly on the server and never exposed to client browsers.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  mutate('system_settings', aiForm, () =>
                    setAiForm({ ...aiForm, openaiApiKey: '', geminiApiKey: '' })
                  );
                }}
                className="space-y-3"
              >
                <Select value={aiForm.aiProvider} onChange={(e) => setAiForm({ ...aiForm, aiProvider: e.target.value })}>
                  <option value="openai">OpenAI (GPT-4o-mini / GPT-4o)</option>
                  <option value="gemini">Google Gemini (gemini-2.0-flash)</option>
                  <option value="custom">Custom OpenAI-Compatible Endpoint</option>
                </Select>
                {aiForm.aiProvider === 'gemini' ? (
                  <Input
                    type="password"
                    placeholder="Enter new Gemini API Key (optional)"
                    value={aiForm.geminiApiKey}
                    onChange={(e) => setAiForm({ ...aiForm, geminiApiKey: e.target.value })}
                  />
                ) : (
                  <>
                    <Input
                      type="password"
                      placeholder="Enter new OpenAI API Key (sk-...)"
                      value={aiForm.openaiApiKey}
                      onChange={(e) => setAiForm({ ...aiForm, openaiApiKey: e.target.value })}
                    />
                    <Input
                      placeholder="Model (e.g., gpt-4o-mini)"
                      value={aiForm.openaiModel}
                      onChange={(e) => setAiForm({ ...aiForm, openaiModel: e.target.value })}
                    />
                  </>
                )}
                {aiForm.aiProvider === 'custom' && (
                  <Input
                    placeholder="Base URL (e.g., https://api.groq.com/openai/v1)"
                    value={aiForm.aiBaseUrl}
                    onChange={(e) => setAiForm({ ...aiForm, aiBaseUrl: e.target.value })}
                  />
                )}
                <Button type="submit">Save Server Configuration</Button>
              </form>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
