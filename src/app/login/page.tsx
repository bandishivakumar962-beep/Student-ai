'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, GraduationCap, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setDemoMode(Boolean(d.config?.demoMode)))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast({ type: 'error', title: 'Missing credentials', description: 'Please enter email and password.' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Sign in failed', description: data.error });
        return;
      }
      toast({ type: 'success', title: `Welcome back, ${data.user.full_name}!` });
      const redirect = searchParams.get('redirect');
      if (redirect) {
        router.push(redirect);
      } else if (data.user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/portal');
      }
      router.refresh();
    } catch {
      toast({ type: 'error', title: 'Network error', description: 'Unable to reach server.' });
    } finally {
      setLoading(false);
    }
  };

  const quickFillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-4xl space-y-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-[#0c2340] dark:hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back to Homepage
          </Link>
          <Badge variant="info">
            <ShieldCheck className="w-3.5 h-3.5" /> Shivvvv College Portal Auth
          </Badge>
        </div>

        <Card className="overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 bg-white/90 dark:bg-[#0e1c2f]/90 backdrop-blur">
          {/* Left Visual Showcase Panel */}
          <div className="hidden md:flex md:col-span-5 relative flex-col justify-between bg-gradient-to-br from-[#0c2340] via-indigo-900 to-sky-800 text-white p-7 overflow-hidden">
            <Image
              src="/images/student-life.jpg"
              alt="Shivvvv College of Engineering Campus"
              fill
              className="object-cover opacity-40"
            />
            <div className="relative z-10 flex items-center gap-2.5 font-bold text-lg">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div>Student&apos;s AI</div>
                <div className="text-[11px] font-normal text-sky-200">Shivvvv College of Engineering</div>
              </div>
            </div>
            <div className="relative z-10 space-y-3">
              <h2 className="text-xl font-bold leading-snug">
                Shivvvv College of Engineering Student Hub
              </h2>
              <ul className="space-y-2 text-xs text-sky-100">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sky-300" /> Live attendance &amp; timetable</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sky-300" /> 24/7 Student&apos;s AI Assistant</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sky-300" /> Fees, library &amp; placement drives</li>
              </ul>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="md:col-span-7 p-7 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Sign in to Student&apos;s AI</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Shivvvv College of Engineering — Student, Faculty &amp; Admin Portal.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  College Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@campusmate.edu"
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
                  <Link href="/forgot-password" className="text-xs text-sky-600 hover:underline font-medium">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <Input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full" size="lg">
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            {demoMode && (
              <div className="rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0c2340] dark:text-sky-300">
                  <Sparkles className="w-3.5 h-3.5" /> Demo Mode Quick Fill
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => quickFillDemo('aarav.sharma@campusmate.edu', 'Student@123')}>
                    Student
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => quickFillDemo('sneha.sharma@campusmate.edu', 'Faculty@123')}>
                    Faculty
                  </Button>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-slate-600 dark:text-slate-400">
              New student?{' '}
              <Link href="/register" className="font-semibold text-sky-600 hover:underline">
                Create your student account
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
