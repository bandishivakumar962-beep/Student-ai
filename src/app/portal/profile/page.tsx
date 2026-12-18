'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck, UserCircle } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Badge, Button, Card, Input, Select, Skeleton, Textarea } from '@/components/ui/primitives';
import type { StudentProfile } from '@/types/campus';

export default function ProfilePage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    year_of_study: '1',
    semester: '1',
    bio: '',
    address: '',
    emergency_contact: '',
  });

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.profile) {
          const p: StudentProfile = d.profile;
          setProfile(p);
          setForm({
            full_name: p.full_name || '',
            phone: p.phone || '',
            year_of_study: String(p.year_of_study || 1),
            semester: String(p.semester || 1),
            bio: p.bio || '',
            address: p.address || '',
            emergency_contact: p.emergency_contact || '',
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Update failed', description: data.error });
        return;
      }
      setProfile(data.profile);
      toast({ type: 'success', title: 'Profile updated successfully!' });
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyDemo = async () => {
    const res = await fetch('/api/auth/verify', { method: 'POST', body: JSON.stringify({}) });
    const data = await res.json();
    toast({ type: 'info', title: 'Email Verification', description: data.message });
    if (profile) setProfile({ ...profile, email_verified: true });
  };

  if (loading || !profile) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">My Student Profile</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Manage your personal information, academic details, and emergency contacts.
        </p>
      </div>

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0c2340] dark:bg-sky-600 text-white flex items-center justify-center">
            <UserCircle className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0c2340] dark:text-white">{profile.full_name}</h2>
            <p className="text-xs text-slate-500">
              {profile.student_id || 'ID Pending'} • {profile.department_name || 'Department'} • Role: {profile.role.toUpperCase()}
            </p>
            <div className="flex items-center gap-2 mt-1.5">
              <Badge variant={profile.email_verified ? 'success' : 'warning'}>
                {profile.email_verified ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" /> Email Verified
                  </>
                ) : (
                  'Email Unverified'
                )}
              </Badge>
              <Badge variant="info">
                <ShieldCheck className="w-3 h-3" /> Private RLS Protected
              </Badge>
            </div>
          </div>
        </div>
        {!profile.email_verified && (
          <Button variant="secondary" size="sm" onClick={handleVerifyDemo}>
            <Mail className="w-4 h-4" /> Verify Email
          </Button>
        )}
      </Card>

      <Card className="p-6">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Full Name *</label>
            <Input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">College Email (Read-only)</label>
            <Input value={profile.email} disabled className="opacity-70" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Student ID (Read-only)</label>
            <Input value={profile.student_id || '—'} disabled className="opacity-70" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Phone Number *</label>
            <Input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Year of Study</label>
            <Select
              value={form.year_of_study}
              onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
            >
              {[1, 2, 3, 4].map((y) => (
                <option key={y} value={y}>Year {y}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Current Semester</label>
            <Select
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </Select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">Emergency Contact</label>
            <Input
              value={form.emergency_contact}
              onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })}
              placeholder="Parent/Guardian Name & Phone"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">Hostel / Residential Address</label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">Bio / Academic Interests</label>
            <Textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2 pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving Changes...' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
