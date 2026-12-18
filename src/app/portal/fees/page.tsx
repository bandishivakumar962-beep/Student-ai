'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, CreditCard, Info, Printer, Receipt } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton, Textarea } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { FeeRecord, ScholarshipItem, SystemConfigStatus } from '@/types/campus';

export default function FeesPage() {
  const { toast } = useToast();
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [scholarships, setScholarships] = useState<ScholarshipItem[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<SystemConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiptFee, setReceiptFee] = useState<FeeRecord | null>(null);
  const [applyingSch, setApplyingSch] = useState<ScholarshipItem | null>(null);
  const [statement, setStatement] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/fees');
      if (res.ok) {
        const d = await res.json();
        setFees(d.fees ?? []);
        setScholarships(d.scholarships ?? []);
        setPaymentConfig(d.paymentConfig ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handlePayClick = async (feeId: string) => {
    const res = await fetch('/api/fees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'initiate_payment', fee_record_id: feeId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({
        type: 'info',
        title: 'Payment Gateway Required',
        description: data.error,
      });
    }
  };

  const handleScholarshipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingSch || statement.trim().length < 20) {
      toast({ type: 'error', title: 'Please enter at least 20 characters explaining eligibility.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/fees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_scholarship',
          scholarship_id: applyingSch.id,
          statement,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Application failed', description: data.error });
        return;
      }
      toast({ type: 'success', title: 'Scholarship application submitted!' });
      setApplyingSch(null);
      setStatement('');
      load();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Skeleton className="h-96 w-full" />;

  const latest = fees[0];
  const totalFee = latest ? Number(latest.total_amount) : 0;
  const paidFee = latest ? Number(latest.paid_amount) : 0;
  const pendingFee = Math.max(0, totalFee - paidFee);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Fees & Scholarships</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Review semester fee breakdowns, verified payment receipts, and apply for scholarships or financial assistance.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <span className="text-xs text-slate-500">Total Semester Fee</span>
          <div className="text-2xl font-bold text-[#0c2340] dark:text-white mt-1">{formatCurrency(totalFee)}</div>
          <p className="text-xs text-slate-500 mt-1">Semester {latest?.semester ?? '—'}</p>
        </Card>
        <Card className="p-5">
          <span className="text-xs text-slate-500">Confirmed Paid Amount</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(paidFee)}</div>
          <p className="text-xs text-slate-500 mt-1">Verified settlement only</p>
        </Card>
        <Card className="p-5">
          <span className="text-xs text-slate-500">Pending Balance</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">{formatCurrency(pendingFee)}</div>
          <p className="text-xs text-slate-500 mt-1">Due: {formatDate(latest?.due_date)}</p>
        </Card>
      </div>

      {!paymentConfig?.paymentConfigured && (
        <div className="rounded-2xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 p-4 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <span>
            <strong>Online Payment Gateway Notice:</strong> Online checkout activates only when Stripe or Razorpay is configured and verified server-side. Until then, pay at the <strong>Accounts Office (Admin Block Ground Floor, 9:30 AM – 4:00 PM)</strong>.
          </span>
        </div>
      )}

      {/* Payment History Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-sky-600" /> Semester Fee Records & Receipts
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {fees.map((f) => {
            const bal = Math.max(0, Number(f.total_amount) - Number(f.paid_amount));
            return (
              <div
                key={f.id}
                className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#0c2340] dark:text-white">
                      Semester {f.semester} ({f.academic_year})
                    </span>
                    <Badge variant={f.status === 'paid' ? 'success' : f.status === 'partial' ? 'warning' : 'danger'}>
                      {f.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-slate-500">
                    Tuition: {formatCurrency(f.tuition_fee)} • Lab: {formatCurrency(f.lab_fee)} • Library: {formatCurrency(f.library_fee)} • Hostel: {formatCurrency(f.hostel_fee)}
                  </p>
                  <p className="text-slate-500">
                    Paid: <strong>{formatCurrency(f.paid_amount)}</strong> / {formatCurrency(f.total_amount)} • Due: {formatDate(f.due_date)}
                    {f.receipt_number ? ` • Receipt: ${f.receipt_number}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {f.paid_amount > 0 && f.receipt_number && (
                    <Button variant="outline" size="sm" onClick={() => setReceiptFee(f)}>
                      <Receipt className="w-4 h-4" /> View Receipt
                    </Button>
                  )}
                  {bal > 0 && (
                    <Button size="sm" onClick={() => handlePayClick(f.id)}>
                      Pay {formatCurrency(bal)}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Scholarships */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="w-4 h-4 text-sky-600" /> Scholarships & Financial Assistance
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {scholarships.map((sch) => (
            <div
              key={sch.id}
              className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="info">{sch.category}</Badge>
                  <span className="text-slate-500">Due {formatDate(sch.deadline)}</span>
                </div>
                <h4 className="font-bold text-sm text-[#0c2340] dark:text-white">{sch.title}</h4>
                <p className="font-semibold text-emerald-600">{sch.amount}</p>
                <p className="text-slate-500">{sch.description}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  <strong>Eligibility:</strong> {sch.eligibility_criteria}
                </p>
              </div>
              {sch.application_status ? (
                <Badge variant="success" className="self-start">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Status: {sch.application_status}
                </Badge>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setApplyingSch(sch)}>
                  Apply Now
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Verified Receipt Modal */}
      {receiptFee && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <h3 className="font-bold text-base text-[#0c2340] dark:text-white">Official Fee Payment Receipt</h3>
              <Badge variant="success">Verified</Badge>
            </div>
            <div className="text-xs space-y-2">
              <p><strong>Receipt Number:</strong> {receiptFee.receipt_number}</p>
              <p><strong>Reference ID:</strong> {receiptFee.payment_reference}</p>
              <p><strong>Payment Method:</strong> {receiptFee.payment_method}</p>
              <p><strong>Paid Date:</strong> {formatDate(receiptFee.paid_at)}</p>
              <p><strong>Semester:</strong> Semester {receiptFee.semester} ({receiptFee.academic_year})</p>
              <p className="text-sm font-bold pt-2">Amount Paid: {formatCurrency(receiptFee.paid_amount)}</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="w-4 h-4" /> Print
              </Button>
              <Button size="sm" onClick={() => setReceiptFee(null)}>Close</Button>
            </div>
          </Card>
        </div>
      )}

      {/* Scholarship Application Modal */}
      {applyingSch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="font-bold text-base text-[#0c2340] dark:text-white">
              Apply: {applyingSch.title}
            </h3>
            <p className="text-xs text-slate-500">Eligibility: {applyingSch.eligibility_criteria}</p>
            <form onSubmit={handleScholarshipSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Statement of Eligibility & Purpose *</label>
                <Textarea
                  rows={4}
                  required
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  placeholder="Describe your academic merit, achievements, or financial aid need..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setApplyingSch(null)}>Cancel</Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
