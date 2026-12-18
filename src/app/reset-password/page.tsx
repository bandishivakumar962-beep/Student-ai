'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Lock } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Button, Card, Input } from '@/components/ui/primitives';

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { toast } = useToast();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast({ type: 'error', title: 'Password must be at least 8 characters' });
      return;
    }
    if (password !== confirm) {
      toast({ type: 'error', title: 'Passwords do not match' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Reset failed', description: data.error });
        return;
      }
      setDone(true);
      toast({ type: 'success', title: 'Password updated!' });
      setTimeout(() => router.push('/login'), 1500);
    } catch {
      toast({ type: 'error', title: 'Network error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md p-7 space-y-5 shadow-xl bg-white/90 dark:bg-[#0e1c2f]/90 backdrop-blur">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-950 text-[#0c2340] dark:text-sky-300 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-[#0c2340] dark:text-white">Reset Your Password</h1>
          <p className="text-xs text-slate-500">Choose a strong new password for your Student&apos;s AI account.</p>
        </div>

        {done ? (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 p-4 text-center space-y-2 text-sm">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
            <p className="font-semibold">Password updated successfully!</p>
            <Link href="/login" className="text-xs text-sky-600 underline">Go to Login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">New Password</label>
              <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Confirm Password</label>
              <Input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <ResetForm />
    </Suspense>
  );
}
