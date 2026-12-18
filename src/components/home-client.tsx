'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  Library,
  Mail,
  MapPin,
  Menu,
  Moon,
  Paperclip,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useTheme } from '@/components/providers';
import { Badge, Button, Card } from '@/components/ui/primitives';

const PREVIEW_ANSWERS: Record<string, string> = {
  'Attendance & Academics':
    'Minimum required attendance at Shivvvv College of Engineering is 75% per subject (65%–74.9% eligible for medical condonation with HOD approval). Log in to view your live subject-wise percentages and shortage alerts.',
  'Examinations & Timetable':
    'End-Semester Theory Exams run Dec 14–24, 2026. Bring your physical College ID and verified Hall Ticket 20 minutes prior to the exam.',
  'Fees & Scholarships':
    'Merit Excellence (CGPA >= 9.0, ₹40,000/yr), Need-Cum-Merit Aid (up to 50% tuition waiver), and Women in STEM Fellowships are open in the Fees & Scholarships portal.',
  'Placements & Career':
    'Eligibility requires CGPA >= 6.50 with zero active backlogs. Access the Resume Builder, AI Career Advisor, and live recruitment drives after signing in.',
  'Library & Hostel Services':
    'Central Library is open Mon–Fri 8:00 AM–9:00 PM (until 11:00 PM during exams) and Sat 9:00 AM–6:00 PM. Submit leave, bonafide, and hostel requests online.',
};

const CAMPUS_SHOWCASE = [
  {
    title: 'Smart Academics & Central Library',
    tag: 'Academics & Library',
    tagColor: 'from-sky-500 to-blue-600',
    image: '/images/campus-library.jpg',
    description:
      'Track subject-wise attendance, browse 24/7 digital journals, download exam hall tickets, and upload assignments with instant confirmation.',
    href: '/portal/academics',
  },
  {
    title: 'Shivvvv College of Engineering Campus',
    tag: 'Campus & Services',
    tagColor: 'from-violet-500 to-fuchsia-600',
    image: '/images/student-life.jpg',
    description:
      'Submit bonafide certificates, medical leave, hostel passes, and confidential grievances digitally—with real-time approval status tracking.',
    href: '/portal/services',
  },
  {
    title: 'Career Mentoring & Placement Cell',
    tag: 'Placements & AI Coach',
    tagColor: 'from-emerald-500 to-teal-600',
    image: '/images/career-placements.jpg',
    description:
      'Match with top campus recruiters based on your CGPA, build ATS-ready resumes, and practice technical & HR interviews with AI.',
    href: '/portal/placements',
  },
];

const FEATURE_TILES = [
  {
    icon: Calendar,
    title: 'Attendance & Timetable',
    desc: 'Subject-wise percentages, automatic 75% shortage warnings, monthly trends, and daily class schedule.',
    accent: 'from-sky-500 to-cyan-500',
  },
  {
    icon: FileText,
    title: 'Assignments & Exams',
    desc: 'Upload coursework files, view faculty grades, download hall tickets, and track SGPA/CGPA charts.',
    accent: 'from-violet-500 to-purple-600',
  },
  {
    icon: CreditCard,
    title: 'Fees & Scholarships',
    desc: 'Transparent fee breakdowns, confirmed official receipts, and online scholarship applications.',
    accent: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Library,
    title: 'Central Library',
    desc: 'Search textbooks by title or author, borrow/return books online, and access digital journals.',
    accent: 'from-amber-500 to-orange-500',
  },
  {
    icon: HeartHandshake,
    title: 'Student Services',
    desc: 'Leave, bonafide, ID card, transcript, grievance, counselling, hostel, and bus requests in one place.',
    accent: 'from-rose-500 to-pink-600',
  },
  {
    icon: Users,
    title: 'Faculty & Admin Portal',
    desc: 'Search faculty office hours and manage notices, schedules, approvals, and AI knowledge PDFs/DOCX.',
    accent: 'from-indigo-500 to-blue-600',
  },
];

const FAQS = [
  {
    q: "How does Student's AI Assistant verify college-specific answers?",
    a: "Student's AI uses Retrieval-Augmented Generation (RAG) over official Shivvvv College of Engineering policies, handbooks, and academic calendars approved by administrators. If an official answer is unavailable, it directs you to the exact college department instead of guessing.",
  },
  {
    q: 'Can other students see my attendance, marks, or fee records?',
    a: 'Never. All private academic, fee, library, and service records are protected with server-side authentication and PostgreSQL Row Level Security (RLS), scoped strictly to your student account.',
  },
  {
    q: 'How do I submit assignments or request a bonafide certificate?',
    a: 'Inside the Student Portal, navigate to Academics → Assignments to upload files with instant confirmation, or visit Student Services to submit leave, bonafide, transcript, or counselling requests and track live status.',
  },
  {
    q: "Does Student's AI support faculty and administrator workflows?",
    a: 'Yes! Role-based access control provides dedicated views for Students, Faculty, and Administrators—including knowledge base document uploads (PDF, DOCX, TXT), announcements, placement drives, and service request approvals.',
  },
];

export function HomeClient({ isLoggedIn, userRole }: { isLoggedIn: boolean; userRole?: string }) {
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [topic, setTopic] = useState('Attendance & Academics');
  const [question, setQuestion] = useState('');
  const [attachedName, setAttachedName] = useState('No file chosen');
  const [previewResponse, setPreviewResponse] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handlePreviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const base = PREVIEW_ANSWERS[topic] ?? PREVIEW_ANSWERS['Attendance & Academics'];
    const customPart = question.trim() ? `Regarding "${question.trim()}": ${base}` : base;
    setPreviewResponse(customPart);
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-900 dark:text-slate-100">
      {/* Top Colourful Announcement Ribbon */}
      <div className="bg-gradient-to-r from-[#0c2340] via-indigo-700 to-sky-600 text-white text-[11px] sm:text-xs py-2 px-4 text-center flex items-center justify-center gap-2 shadow-sm">
        <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span>
          <strong>Shivvvv College of Engineering</strong> • Official 2026–27 <strong>Student&apos;s AI</strong> Smart Campus Portal
        </span>
      </div>

      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/60 dark:border-[#1e334d] bg-white/75 dark:bg-[#0b1728]/80 backdrop-blur-xl shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-md">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-base sm:text-lg text-[#0c2340] dark:text-white">
                Student&apos;s <span className="bg-gradient-to-r from-sky-600 to-violet-600 bg-clip-text text-transparent">AI</span>
              </div>
              <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-sky-300">
                Shivvvv College of Engineering
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-700 dark:text-slate-300">
            <a href="#campus" className="hover:text-indigo-600 dark:hover:text-sky-300 transition">Campus</a>
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-sky-300 transition">Features</a>
            <a href="#academics" className="hover:text-indigo-600 dark:hover:text-sky-300 transition">Academics</a>
            <a href="#placements" className="hover:text-indigo-600 dark:hover:text-sky-300 transition">Placements</a>
            <a href="#faq" className="hover:text-indigo-600 dark:hover:text-sky-300 transition">FAQ</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isLoggedIn ? (
              <Link href={userRole === 'admin' ? '/admin' : '/portal'}>
                <Button size="md" className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white border-0 hover:opacity-95 shadow-md">
                  Open Portal <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/login">
                  <Button variant="outline" size="md" className="bg-white/80">Login</Button>
                </Link>
                <Link href="/register">
                  <Button size="md" className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white border-0 hover:opacity-95 shadow-md">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-[#1e334d] bg-white/95 dark:bg-[#0b1728]/95 px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium">
              <a href="#campus" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Campus</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Features</a>
              <a href="#academics" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Academics</a>
              <a href="#placements" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Placements</a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="py-1.5">FAQ</a>
            </div>
            {!isLoggedIn && (
              <div className="flex gap-2 pt-2">
                <Link href="/login" className="flex-1"><Button variant="outline" className="w-full">Login</Button></Link>
                <Link href="/register" className="flex-1"><Button className="w-full">Register</Button></Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Hero Section with Colourful Layered Backdrop */}
      <section className="relative overflow-hidden py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
        <div className="relative max-w-6xl mx-auto rounded-[32px] border border-white/80 dark:border-sky-800/50 bg-gradient-to-br from-white/90 via-sky-50/85 to-violet-100/80 dark:from-[#0d1f36]/95 dark:via-[#111b3b]/95 dark:to-[#0f2b48]/95 backdrop-blur-xl shadow-2xl p-6 sm:p-10 lg:p-12 overflow-hidden">
          {/* Decorative colourful orbs inside hero */}
          <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-gradient-to-br from-cyan-400/30 to-violet-500/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-gradient-to-tr from-amber-300/25 to-emerald-400/25 blur-3xl" />

          <div className="relative flex flex-col items-center text-center max-w-3xl mx-auto mb-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white px-4 py-1.5 text-xs font-semibold shadow-md mb-4">
              <Building2 className="w-3.5 h-3.5" /> Shivvvv College of Engineering • Student&apos;s AI
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0c2340] dark:text-white leading-[1.12]">
              Your College Life,{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 dark:from-sky-300 dark:via-violet-300 dark:to-emerald-300 bg-clip-text text-transparent">
                Simplified with AI
              </span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              One smart platform for academics, campus services, career guidance, and everything you need as a student at Shivvvv College of Engineering.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <Link href={isLoggedIn ? '/portal' : '/register'}>
                <Button size="lg" className="px-7 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white border-0 hover:opacity-95 shadow-lg">
                  {isLoggedIn ? 'Go to Student Dashboard' : 'Create Student Account'} <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg" className="bg-white/95 dark:bg-slate-900/90">
                  Explore Live Demo Portal
                </Button>
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> 24/7 RAG-Verified AI</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-sky-600" /> Supabase RLS Security</span>
              <span className="flex items-center gap-1.5"><GraduationCap className="w-4 h-4 text-indigo-600 dark:text-sky-400" /> Student, Faculty &amp; Admin Portals</span>
            </div>
          </div>

          {/* Two-column interactive AI preview + Shivvvv College of Engineering Campus Showcase */}
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Interactive AI Question Card */}
            <div className="lg:col-span-6">
              <form
                onSubmit={handlePreviewSubmit}
                className="rounded-2xl border border-indigo-100 dark:border-sky-700/50 bg-white/95 dark:bg-[#0b192c]/95 backdrop-blur shadow-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#0c2340] dark:text-sky-300">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 text-white flex items-center justify-center">
                      <Bot className="w-4 h-4" />
                    </div>
                    Student&apos;s AI Instant Preview
                  </div>
                  <Badge variant="success">Live Grounded RAG</Badge>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-600" /> Topic / Department
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    {Object.keys(PREVIEW_ANSWERS).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-indigo-600" /> Attach Syllabus / Document (Optional)
                  </label>
                  <label className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 cursor-pointer hover:border-indigo-400 transition">
                    <span className="rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 text-white px-2.5 py-1 text-xs font-medium">
                      Choose File
                    </span>
                    <span className="text-xs text-slate-500 truncate">{attachedName}</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => setAttachedName(e.target.files?.[0]?.name || 'No file chosen')}
                    />
                  </label>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-indigo-600" /> Your Question
                  </label>
                  <textarea
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about attendance policy, exam dates, scholarships, or study plans..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500">
                    Verified against Shivvvv College policies
                  </span>
                  <Button type="submit" size="md" className="bg-gradient-to-r from-indigo-600 to-sky-500 text-white border-0">
                    Ask AI <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>

                {previewResponse && (
                  <div className="rounded-xl bg-gradient-to-r from-sky-50 to-indigo-50 dark:from-sky-950/60 dark:to-indigo-950/60 border border-sky-200 dark:border-sky-800 p-3.5 text-xs text-slate-800 dark:text-slate-100 space-y-2">
                    <div className="flex items-center justify-between font-semibold text-[#0c2340] dark:text-sky-300">
                      <span>Student&apos;s AI Response</span>
                      <Link href="/login" className="underline text-indigo-700 dark:text-sky-400">
                        Open full chat →
                      </Link>
                    </div>
                    <p className="leading-relaxed">{previewResponse}</p>
                  </div>
                )}
              </form>
            </div>

            {/* Right College Photo & Illustration Composite */}
            <div className="lg:col-span-6 space-y-4">
              <div className="relative rounded-3xl overflow-hidden border-2 border-white dark:border-sky-800/60 shadow-2xl bg-white dark:bg-[#0b192c]">
                <Image
                  src="/images/student-life.jpg"
                  alt="Shivvvv College of Engineering Main Campus Building and Student Center"
                  width={960}
                  height={640}
                  priority
                  className="w-full h-[290px] sm:h-[340px] object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c2340]/80 via-transparent to-transparent" />
                <div className="absolute top-3 left-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 text-[#0c2340] px-3 py-1 text-xs font-bold shadow">
                    <Building2 className="w-3.5 h-3.5 text-indigo-600" /> Shivvvv College of Engineering
                  </span>
                </div>
                <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/90 dark:bg-[#0c2340]/90 backdrop-blur-md border border-white/60 dark:border-sky-700/50 p-3.5 shadow-lg flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Image
                      src="/images/hero-campus-ai.jpg"
                      alt="Student's AI Digital Companion"
                      width={52}
                      height={52}
                      className="w-12 h-12 rounded-xl object-cover border border-sky-200 shrink-0"
                    />
                    <div className="text-xs">
                      <div className="font-bold text-[#0c2340] dark:text-white">Student&apos;s AI Smart Portal</div>
                      <div className="text-[11px] text-slate-600 dark:text-sky-200">Live Attendance • Exams • Placements • AI</div>
                    </div>
                  </div>
                  <Link href="/login">
                    <Button size="sm" className="bg-gradient-to-r from-indigo-600 to-sky-500 text-white border-0">
                      Try Demo
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Campus Showcase Section */}
      <section id="campus" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="info" className="mb-2">Shivvvv College of Engineering</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0c2340] dark:text-white">
              Explore Our Smart Campus Experience
            </h2>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 max-w-md">
            From early-morning lectures and central library research to placement season and student welfare, Student&apos;s AI connects everything.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CAMPUS_SHOWCASE.map((item) => (
            <Link key={item.title} href={isLoggedIn ? item.href : '/login'} className="group">
              <Card className="overflow-hidden h-full flex flex-col bg-white/90 dark:bg-[#0e1c2f]/90 backdrop-blur hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
                <div className="relative h-52 overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c2340]/75 via-transparent to-transparent" />
                  <span className={`absolute top-3 left-3 rounded-full bg-gradient-to-r ${item.tagColor} text-white px-3 py-1 text-[11px] font-semibold shadow-md`}>
                    {item.tag}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-bold text-base text-[#0c2340] dark:text-white group-hover:text-indigo-600 transition">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-sky-400">
                    Explore Module <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Colourful Bento Feature Grid */}
      <section id="features" className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <Badge variant="info" className="mb-2">Platform Modules</Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0c2340] dark:text-white">
            One Unified Portal. Zero Paperwork.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="sm:col-span-2 p-6 bg-gradient-to-br from-[#0c2340] via-indigo-800 to-sky-600 text-white border-0 shadow-xl flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 text-sky-200 flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold">Student&apos;s AI Assistant</h3>
              <p className="text-xs sm:text-sm text-sky-100/95 leading-relaxed">
                Ask natural language questions about attendance, timetable, exam halls, fees, programming concepts, or study plans. Grounded strictly in admin-approved Shivvvv College of Engineering documents so rules and dates are never fabricated.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Badge className="bg-white/20 text-white">Markdown Replies</Badge>
              <Badge className="bg-white/20 text-white">Chat History</Badge>
              <Badge className="bg-white/20 text-white">Source Citations</Badge>
            </div>
          </Card>

          {FEATURE_TILES.map((item) => (
            <Card key={item.title} className="p-5 bg-white/90 dark:bg-[#0e1c2f]/90 backdrop-blur hover:shadow-xl hover:-translate-y-0.5 transition-all">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center mb-3 shadow-sm`}>
                <item.icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-sm text-[#0c2340] dark:text-white">{item.title}</h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Academic & Student Services Split Section */}
      <section id="academics" className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-3xl bg-white/85 dark:bg-[#0e1c2f]/90 backdrop-blur border border-sky-200/80 dark:border-[#1e334d] p-7 shadow-lg">
            <Badge variant="info" className="mb-3">Academic Excellence</Badge>
            <h3 className="text-xl font-bold text-[#0c2340] dark:text-white">
              Complete Academic Management
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Stay ahead of every deadline, lecture, and examination at Shivvvv College of Engineering.
            </p>
            <ul className="mt-5 space-y-3 text-sm">
              {[
                'Subject-wise attendance percentages with automatic 75% shortage warnings',
                'Interactive Monday–Saturday timetable with classroom & faculty details',
                'Direct assignment file uploads with submission timestamps and faculty grades',
                'Verified examination hall tickets, room allotments, and SGPA/CGPA charts',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700 dark:text-slate-300">{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div id="services" className="rounded-3xl bg-white/85 dark:bg-[#0e1c2f]/90 backdrop-blur border border-violet-200/80 dark:border-[#1e334d] p-7 shadow-lg">
            <Badge variant="success" className="mb-3">Campus Support</Badge>
            <h3 className="text-xl font-bold text-[#0c2340] dark:text-white">
              24/7 Digital Student Services
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Skip physical queues with trackable service workflows and campus welfare resources.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs font-medium">
              {[
                'Leave Applications',
                'Bonafide Certificates',
                'ID Card & Transcripts',
                'Confidential Grievances',
                'Counselling Appointments',
                'Hostel & Bus Routes',
                '24/7 Anti-Ragging Helpline',
                'Campus Medical Desk',
              ].map((srv) => (
                <div
                  key={srv}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-50 to-indigo-50 dark:from-slate-900 dark:to-slate-900 border border-indigo-100 dark:border-slate-700 px-3 py-2.5"
                >
                  <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-sky-400 shrink-0" />
                  <span>{srv}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Placement Support Banner */}
      <section id="placements" className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="rounded-3xl bg-gradient-to-r from-indigo-900 via-[#0c2340] to-cyan-800 text-white p-7 sm:p-10 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden">
          <div className="lg:col-span-7 space-y-4">
            <Badge className="bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
              <TrendingUp className="w-3.5 h-3.5" /> Career &amp; Placement Cell
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
              Launch Your Career with AI Placement Guidance
            </h2>
            <p className="text-sm sm:text-base text-sky-100/90 leading-relaxed">
              Check CGPA eligibility automatically, apply to top internships and full-time roles, craft an ATS-ready resume, and practice technical, aptitude, and HR interview questions with Student&apos;s AI.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {[
                { label: 'Placement Drives', value: 'Live Portal', icon: Briefcase },
                { label: 'Resume Builder', value: 'ATS Ready', icon: FileText },
                { label: 'Interview Prep', value: 'Tech + HR', icon: Award },
                { label: 'AI Career Match', value: 'Personalized', icon: Sparkles },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl bg-white/10 border border-white/15 p-3 backdrop-blur-sm">
                  <stat.icon className="w-4 h-4 text-sky-300 mb-1.5" />
                  <div className="text-xs font-bold">{stat.value}</div>
                  <div className="text-[11px] text-sky-200">{stat.label}</div>
                </div>
              ))}
            </div>
            <div className="pt-2">
              <Link href={isLoggedIn ? '/portal/placements' : '/register'}>
                <Button className="bg-gradient-to-r from-sky-400 to-emerald-400 text-[#0c2340] hover:opacity-95 font-bold border-0">
                  Explore Placement Drives <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border-2 border-white/25 shadow-xl">
              <Image
                src="/images/career-placements.jpg"
                alt="University career mentoring and placement readiness"
                width={800}
                height={520}
                className="w-full h-64 sm:h-72 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        <div className="text-center mb-8">
          <Badge variant="info" className="mb-2">FAQ</Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0c2340] dark:text-white">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden bg-white/90 dark:bg-[#0e1c2f]/90 backdrop-blur">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left font-semibold text-sm text-[#0c2340] dark:text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-6 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-gradient-to-r from-[#0c2340] via-[#122652] to-[#0c2340] text-slate-200 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5 font-bold text-lg text-white">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div>Student&apos;s AI</div>
                <div className="text-xs font-normal text-sky-300">Shivvvv College of Engineering</div>
              </div>
            </div>
            <p className="text-xs text-slate-300 max-w-md leading-relaxed">
              An intelligent, centralized student support platform for Shivvvv College of Engineering—uniting academics, AI guidance, student services, library access, and career placement support.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h4 className="font-semibold text-white text-sm mb-3">Quick Links</h4>
            <div className="flex flex-col gap-2 text-slate-300">
              <Link href="/login" className="hover:text-sky-300">Student Login</Link>
              <Link href="/register" className="hover:text-sky-300">Student Registration</Link>
              <Link href="/portal" className="hover:text-sky-300">Student Dashboard</Link>
              <Link href="/admin" className="hover:text-sky-300">Admin Portal</Link>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <h4 className="font-semibold text-white text-sm mb-3">Campus Support Desk</h4>
            <p className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-sky-400" /> Shivvvv College of Engineering, Admin Block</p>
            <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-sky-400" /> support@shivvvv.edu</p>
            <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-sky-400" /> +91-80-4100-9911 (24/7 Helpdesk)</p>
            <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-sky-400" /> Anti-Ragging Helpline: 1800-180-5522</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-white/10 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 Student&apos;s AI — Shivvvv College of Engineering.</span>
          <span>Powered by Next.js, Supabase &amp; Grounded AI</span>
        </div>
      </footer>
    </div>
  );
}
