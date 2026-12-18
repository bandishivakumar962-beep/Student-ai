'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'verifying' | 'done' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your college email...');

  useEffect(() => {
    fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setStatus('done');
          setMessage(data.message);
        } else {
          setStatus('error');
          setMessage(data.error || 'Verification failed.');
        }
      })
      .catch(() => {
        setStatus('error');
        setMessage('Network error verifying email.');
      });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md p-8 text-center space-y-4 shadow-lg">
        <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-950 text-[#0c2340] dark:text-sky-300 flex items-center justify-center mx-auto">
          {status === 'done' ? <CheckCircle2 className="w-6 h-6 text-emerald-600" /> : <MailCheck className="w-6 h-6" />}
        </div>
        <h1 className="text-xl font-bold text-[#0c2340] dark:text-white">Email Verification</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
        <div className="pt-2 flex justify-center gap-3">
          <Link href="/portal">
            <Button>Go to Student Portal</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline">Login</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <VerifyContent />
    </Suspense>
  );
}
