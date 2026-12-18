'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Briefcase,
  CheckCircle2,
  FileText,
  GraduationCap,
  MapPin,
  Sparkles,
  Upload,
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
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';
import type {
  PlacementApplication,
  PlacementOpportunity,
  StudentProfile,
  StudentResume,
} from '@/types/campus';

const INTERVIEW_PREP = {
  aptitude: [
    'Quantitative: Time, Speed & Distance; Permutations & Combinations; Probability Bayes Theorem',
    'Logical Reasoning: Syllogisms, Seating Arrangement, Data Sufficiency & Graphs',
    'Verbal Ability: Reading Comprehension, Sentence Correction & Critical Reasoning',
  ],
  technical: [
    'DSA: Arrays, Sliding Window, Trees/Graphs (BFS/DFS), Dynamic Programming & HashMaps',
    'Core CS: SQL Joins & Indexing, ACID Transactions, OS Deadlocks & Virtual Memory, TCP vs UDP',
    'System Design: Load Balancing, Caching (Redis), Rate Limiting & Database Sharding',
  ],
  hr: [
    'Tell me about a challenging technical bug you resolved and what you learned.',
    'How do you prioritize tasks when multiple assignment or project deadlines overlap?',
    'Why do you want to join our engineering/analytics team and what skills do you bring?',
  ],
};

export default function PlacementsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'drives' | 'resume' | 'prep'>('drives');
  const [opportunities, setOpportunities] = useState<PlacementOpportunity[]>([]);
  const [applications, setApplications] = useState<PlacementApplication[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [uploadedResumeUrl, setUploadedResumeUrl] = useState<string | null>(null);
  const [savingResume, setSavingResume] = useState(false);
  const [prepTab, setPrepTab] = useState<'aptitude' | 'technical' | 'hr'>('technical');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/placements');
      if (res.ok) {
        const d = await res.json();
        setOpportunities(d.opportunities ?? []);
        setApplications(d.applications ?? []);
        setProfile(d.profile ?? null);
        const r: StudentResume | null = d.resume;
        if (r) {
          setHeadline(r.headline || '');
          setSummary(r.summary || '');
          setSkillsText((r.skills || []).join(', '));
          setUploadedResumeUrl(r.uploaded_resume_url || null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleApply = async (opp: PlacementOpportunity) => {
    const res = await fetch('/api/placements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'apply',
        opportunity_id: opp.id,
        resume_url: uploadedResumeUrl,
        cover_note: `Applying with CGPA ${profile?.cgpa ?? 0}`,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: 'error', title: 'Application failed', description: data.error });
      return;
    }
    toast({ type: 'success', title: `Applied to ${opp.company_name}!` });
    load();
  };

  const handleResumeUpload = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'resumes');
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok) {
      setUploadedResumeUrl(data.fileUrl);
      toast({ type: 'success', title: 'Resume PDF uploaded!', description: data.fileName });
    } else {
      toast({ type: 'error', title: 'Upload failed', description: data.error });
    }
  };

  const handleSaveResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingResume(true);
    try {
      const res = await fetch('/api/placements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_resume',
          headline,
          summary,
          skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
          education_json: [],
          projects_json: [],
          experience_json: [],
          uploaded_resume_url: uploadedResumeUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Save failed', description: data.error });
        return;
      }
      toast({ type: 'success', title: 'Resume profile saved!' });
    } finally {
      setSavingResume(false);
    }
  };

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Placements & Career Guidance</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Explore campus recruitment drives, build your resume, track applications, and prepare for interviews.
          </p>
        </div>
        <Link href="/portal/assistant">
          <Button variant="secondary">
            <Bot className="w-4 h-4" /> AI Career Guidance
          </Button>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#dbe6f3] dark:border-[#1e334d] pb-3">
        <Button size="sm" variant={tab === 'drives' ? 'primary' : 'outline'} onClick={() => setTab('drives')}>
          <Briefcase className="w-4 h-4" /> Opportunities ({opportunities.length})
        </Button>
        <Button size="sm" variant={tab === 'resume' ? 'primary' : 'outline'} onClick={() => setTab('resume')}>
          <FileText className="w-4 h-4" /> Resume Builder & Upload
        </Button>
        <Button size="sm" variant={tab === 'prep' ? 'primary' : 'outline'} onClick={() => setTab('prep')}>
          <Sparkles className="w-4 h-4" /> Interview & Skill Prep
        </Button>
      </div>

      {tab === 'drives' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {opportunities.map((opp) => {
              const studentCgpa = profile?.cgpa ?? 0;
              const eligible = studentCgpa >= opp.min_cgpa;
              return (
                <Card key={opp.id} className="p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={opp.job_type === 'internship' ? 'warning' : 'info'}>
                        {opp.job_type === 'internship' ? 'INTERNSHIP' : 'FULL TIME'}
                      </Badge>
                      <span className="text-xs text-slate-500">Deadline: {formatDate(opp.deadline)}</span>
                    </div>
                    <h3 className="font-bold text-base text-[#0c2340] dark:text-white">
                      {opp.company_name} — {opp.role_title}
                    </h3>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-emerald-600">{opp.package_ctc}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {opp.location}</span>
                      <span className="flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5" /> Min CGPA: {opp.min_cgpa}</span>
                    </div>
                    <p className="text-xs text-slate-500">{opp.description}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {opp.skills_required.map((sk) => (
                        <Badge key={sk}>{sk}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className={`text-xs font-medium ${eligible ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {eligible ? 'You meet CGPA criteria' : `Requires CGPA ${opp.min_cgpa}+`}
                    </span>
                    {opp.application_status ? (
                      <Badge variant="success">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {opp.application_status}
                      </Badge>
                    ) : (
                      <Button size="sm" disabled={!eligible} onClick={() => handleApply(opp)}>
                        Apply Now
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>My Placement Applications ({applications.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {applications.length === 0 ? (
                <p className="text-xs text-slate-500">You have not applied to any placement drives yet.</p>
              ) : (
                applications.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3 text-xs">
                    <div>
                      <span className="font-semibold">{a.company_name} — {a.role_title}</span>
                      <p className="text-slate-500">Applied on {formatDate(a.applied_at)}</p>
                    </div>
                    <Badge variant="success">{a.status.toUpperCase()}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'resume' && (
        <Card className="p-6">
          <form onSubmit={handleSaveResume} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#0c2340] dark:text-white">Student Resume Builder</h3>
                <p className="text-xs text-slate-500">Keep your headline, skills, and PDF resume ready for campus recruiters.</p>
              </div>
              <label className="inline-flex items-center gap-2 rounded-xl border border-[#cbd5e1] dark:border-slate-700 px-3 py-2 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="w-4 h-4 text-sky-600" />
                {uploadedResumeUrl ? 'Replace Resume PDF' : 'Upload Resume PDF'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleResumeUpload(f);
                  }}
                />
              </label>
            </div>

            {uploadedResumeUrl && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                Uploaded Resume Attached: <a href={uploadedResumeUrl} target="_blank" rel="noreferrer" className="underline font-semibold">View File</a>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Professional Headline *</label>
              <Input
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g., B.Tech CSE Pre-Final Year | Full-Stack & ML Engineer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Career Summary *</label>
              <Textarea
                rows={4}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summarize your technical strengths, internships, and projects..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Key Skills (comma-separated)</label>
              <Input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="TypeScript, React, Python, SQL, System Design"
              />
            </div>

            <Button type="submit" disabled={savingResume}>
              {savingResume ? 'Saving...' : 'Save Resume Profile'}
            </Button>
          </form>
        </Card>
      )}

      {tab === 'prep' && (
        <Card>
          <CardHeader>
            <CardTitle>Interview Preparation & Skill Recommendations</CardTitle>
            <div className="flex gap-2">
              {(['aptitude', 'technical', 'hr'] as const).map((p) => (
                <Button
                  key={p}
                  size="sm"
                  variant={prepTab === p ? 'primary' : 'outline'}
                  onClick={() => setPrepTab(p)}
                >
                  {p.toUpperCase()}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {INTERVIEW_PREP[prepTab].map((item) => (
              <div key={item} className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4 text-xs sm:text-sm">
                {item}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
