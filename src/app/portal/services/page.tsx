'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bus,
  HeartHandshake,
  Home,
  PhoneCall,
  PlusCircle,
  ShieldAlert,
  Sparkles,
  Stethoscope,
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
import { formatDateTime } from '@/lib/utils';
import type { ServiceRequestItem } from '@/types/campus';

const SERVICE_TYPES: Array<{ value: ServiceRequestItem['request_type']; label: string }> = [
  { value: 'leave', label: 'Leave Application' },
  { value: 'bonafide', label: 'Bonafide Certificate' },
  { value: 'id_card', label: 'ID Card Request' },
  { value: 'transcript', label: 'Official Transcript Request' },
  { value: 'grievance', label: 'Student Grievance Submission' },
  { value: 'counselling', label: 'Counselling Appointment' },
  { value: 'hostel', label: 'Hostel Support Request' },
  { value: 'transport', label: 'Transport / Bus Pass Request' },
];

export default function ServicesPage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<ServiceRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    request_type: 'leave' as ServiceRequestItem['request_type'],
    title: '',
    details: '',
    start_date: '',
    end_date: '',
  });

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/services');
      if (res.ok) {
        const d = await res.json();
        setRequests(d.requests ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Submission failed', description: data.error });
        return;
      }
      toast({ type: 'success', title: 'Request submitted!', description: data.message });
      setForm({ request_type: 'leave', title: '', details: '', start_date: '', end_date: '' });
      load();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Student Services & Campus Support</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Submit digital requests for certificates, leave, transcripts, grievances, counselling, and access campus welfare info.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* New Service Request Form */}
        <Card className="lg:col-span-5 p-6 h-fit">
          <h3 className="font-bold text-base text-[#0c2340] dark:text-white flex items-center gap-2 mb-4">
            <PlusCircle className="w-4 h-4 text-sky-600" /> Submit New Request
          </h3>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Service Type *</label>
              <Select
                value={form.request_type}
                onChange={(e) =>
                  setForm({ ...form, request_type: e.target.value as ServiceRequestItem['request_type'] })
                }
              >
                {SERVICE_TYPES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Request Title *</label>
              <Input
                required
                minLength={4}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Bonafide Certificate for Passport / Medical Leave"
              />
            </div>

            {(form.request_type === 'leave' || form.request_type === 'counselling') && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Start / Preferred Date</label>
                  <Input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">End Date</label>
                  <Input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Details / Reason *</label>
              <Textarea
                rows={4}
                required
                minLength={10}
                value={form.details}
                onChange={(e) => setForm({ ...form, details: e.target.value })}
                placeholder="Provide clear details for quick verification..."
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Submitting...' : 'Submit Service Request'}
            </Button>
          </form>
        </Card>

        {/* Request Status Tracking */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-sky-600" /> My Service Requests ({requests.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {requests.length === 0 ? (
                <p className="text-xs text-slate-500">No service requests submitted yet.</p>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="info">{r.request_type.replace('_', ' ').toUpperCase()}</Badge>
                      <Badge
                        variant={
                          r.status === 'approved' || r.status === 'resolved'
                            ? 'success'
                            : r.status === 'rejected'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {r.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <h4 className="font-bold text-sm text-[#0c2340] dark:text-white">{r.title}</h4>
                    <p className="text-slate-600 dark:text-slate-300">{r.details}</p>
                    {r.admin_remarks && (
                      <p className="text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 rounded-lg px-2.5 py-1.5">
                        <strong>Admin Remarks:</strong> {r.admin_remarks}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400">Submitted: {formatDateTime(r.created_at)}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Campus Information Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <Card className="p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-rose-600">
                <ShieldAlert className="w-4 h-4" /> Anti-Ragging & Emergency
              </div>
              <p>UGC 24/7 Helpline: <strong>1800-180-5522</strong></p>
              <p>Campus Security Desk: <strong>+91-80-4100-9911</strong></p>
              <p className="text-slate-500">Zero-tolerance policy across campus & hostels.</p>
            </Card>

            <Card className="p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[#0c2340] dark:text-sky-300">
                <Stethoscope className="w-4 h-4" /> Medical & Counselling
              </div>
              <p>Health Center: <strong>24/7 near Block D</strong></p>
              <p>Ambulance & Nurse: <strong>+91-80-4100-9922</strong></p>
              <p className="text-slate-500">Confidential wellness sessions available via form.</p>
            </Card>

            <Card className="p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[#0c2340] dark:text-sky-300">
                <Home className="w-4 h-4" /> Hostel & Transport
              </div>
              <p>Hostel Curfew: <strong>9:30 PM (Weekdays)</strong></p>
              <p>Campus Buses: <strong>7:45 AM (12 City Routes)</strong></p>
              <p className="text-slate-500">Return shuttle departs daily at 4:45 PM.</p>
            </Card>

            <Card className="p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-[#0c2340] dark:text-sky-300">
                <Sparkles className="w-4 h-4" /> Clubs & College Events
              </div>
              <p><strong>AI & Robotics Club</strong> • Fri 4 PM (Block A)</p>
              <p><strong>TechFest & Cultural Week</strong> • Nov 6–8</p>
              <p className="text-slate-500">Coding, Debate, Music & Sports Societies active.</p>
            </Card>
          </div>

          <Card className="p-4 flex items-center justify-between text-xs bg-sky-50/70 dark:bg-sky-950/30">
            <div className="flex items-center gap-2.5">
              <Bus className="w-4 h-4 text-sky-600" />
              <span>Need urgent administrative assistance? Call the Student Welfare Desk.</span>
            </div>
            <span className="font-bold flex items-center gap-1"><PhoneCall className="w-3.5 h-3.5" /> +91-80-4100-1000</span>
          </Card>
        </div>
      </div>
    </div>
  );
}
