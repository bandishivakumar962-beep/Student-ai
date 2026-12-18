'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Clock, Mail, MapPin, Phone, Search, Users } from 'lucide-react';
import { Badge, Card, EmptyState, Input, Select, Skeleton } from '@/components/ui/primitives';
import type { Department, FacultyMember, Subject } from '@/types/campus';

export default function DirectoryPage() {
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [deptFilter, setDeptFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/directory')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setFaculty(d?.faculty ?? []);
        setDepartments(d?.departments ?? []);
        setSubjects(d?.subjects ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-96 w-full" />;

  const subjectByFaculty = new Map<string, string[]>();
  for (const s of subjects) {
    if (!s.faculty_id) continue;
    const arr = subjectByFaculty.get(s.faculty_id) ?? [];
    arr.push(`${s.code} ${s.name}`);
    subjectByFaculty.set(s.faculty_id, arr);
  }

  const q = search.toLowerCase();
  const filteredFaculty = faculty.filter((f) => {
    if (deptFilter !== 'all' && f.department_id !== deptFilter) return false;
    const taught = (subjectByFaculty.get(f.id) ?? []).join(' ').toLowerCase();
    return (
      !q ||
      f.full_name.toLowerCase().includes(q) ||
      f.designation.toLowerCase().includes(q) ||
      (f.specialization || '').toLowerCase().includes(q) ||
      taught.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Faculty & Department Directory</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Search faculty by name, department, or subject and view office hours & official contact information.
        </p>
      </div>

      {/* Departments Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {departments.map((d) => (
          <Card key={d.id} className="p-4 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <Badge variant="info">{d.code}</Badge>
              <Building2 className="w-4 h-4 text-sky-600" />
            </div>
            <h3 className="font-bold text-sm text-[#0c2340] dark:text-white">{d.name}</h3>
            <p className="text-slate-500">HOD: {d.head_name}</p>
            <p className="text-slate-500">{d.email}</p>
            {d.office_location && <p className="text-[11px] text-slate-400">{d.office_location}</p>}
          </Card>
        ))}
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by faculty name, subject (e.g., CS501, DBMS), or specialization..."
            className="pl-10"
          />
        </div>
        <Select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="sm:w-64"
        >
          <option value="all">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code} — {d.name}
            </option>
          ))}
        </Select>
      </div>

      {filteredFaculty.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No matching faculty found"
          description="Try searching another subject, specialization, or department."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFaculty.map((f) => {
            const taught = subjectByFaculty.get(f.id) ?? [];
            return (
              <Card key={f.id} className="p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <Badge variant="info">{f.department_code || 'DEPT'}</Badge>
                  <span className="text-slate-400">{f.employee_id}</span>
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#0c2340] dark:text-white">{f.full_name}</h3>
                  <p className="text-slate-500">{f.designation} • {f.department_name}</p>
                </div>
                {f.specialization && (
                  <p className="text-slate-600 dark:text-slate-300">
                    <strong>Specialization:</strong> {f.specialization}
                  </p>
                )}
                {taught.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {taught.map((t) => (
                      <Badge key={t}>{t}</Badge>
                    ))}
                  </div>
                )}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-slate-600 dark:text-slate-300">
                  <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-sky-600" /> {f.official_email}</p>
                  <p className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-sky-600" /> Office Hours: {f.office_hours}</p>
                  {f.office_room && <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-sky-600" /> Room: {f.office_room}</p>}
                  {f.phone && <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-sky-600" /> {f.phone}</p>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
