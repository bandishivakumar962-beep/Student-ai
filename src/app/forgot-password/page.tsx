'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, Mail } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Button, Card, Input } from '@/components/ui/primitives';

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoResetUrl, setDemoResetUrl] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Request failed', description: data.error });
        return;
      }
      setSentMessage(data.message);
      if (data.demoResetUrl) setDemoResetUrl(data.demoResetUrl);
      toast({ type: 'success', title: 'Reset instructions sent' });
    } catch {
      toast({ type: 'error', title: 'Network error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-4">
        <Link href="/login" className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </Link>
        <Card className="p-7 space-y-5 shadow-lg">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-950 text-[#0c2340] dark:text-sky-300 flex items-center justify-center mx-auto">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-[#0c2340] dark:text-white">Forgot Password</h1>
            <p className="text-xs text-slate-500">Enter your college email to receive password reset instructions.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@campusmate.edu"
                className="pl-10"
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </form>

          {sentMessage && (
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 p-3.5 text-xs space-y-2">
              <p>{sentMessage}</p>
              {demoResetUrl && (
                <Link href={demoResetUrl} className="inline-block font-semibold text-sky-700 dark:text-sky-300 underline">
                  Open Demo Password Reset Page →
                </Link>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
