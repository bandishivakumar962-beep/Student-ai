'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  FileText,
  Plus,
  Trash2,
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
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { formatDateTime } from '@/lib/utils';
import type { KnowledgeDocument } from '@/types/campus';

const KB_CATEGORIES = [
  'College Rules & Regulations',
  'Academic Calendar',
  'Examination Guidelines',
  'Attendance Policies',
  'Fee Information',
  'Placement Information',
  'Scholarship Information',
  'Library Rules',
  'Hostel Rules',
  'Student Handbook',
  'Department Information',
  'FAQ',
];

export default function KnowledgeBaseAdminPage() {
  const { toast } = useToast();
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(KB_CATEGORIES[0]);
  const [contentText, setContentText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<KnowledgeDocument | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/knowledge');
      if (res.ok) {
        const d = await res.json();
        setDocs(d.documents ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUploadOrAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let res: Response;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', title);
        fd.append('category', category);
        fd.append('content_text', contentText);
        fd.append('is_approved', 'true');
        res = await fetch('/api/admin/knowledge', { method: 'POST', body: fd });
      } else {
        res = await fetch('/api/admin/knowledge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, category, content_text: contentText, is_approved: true }),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Upload failed', description: data.error });
        return;
      }
      toast({ type: 'success', title: 'Knowledge document added!', description: "Immediately active in Student's AI RAG." });
      setTitle('');
      setContentText('');
      setFile(null);
      load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleApprove = async (doc: KnowledgeDocument) => {
    const res = await fetch('/api/admin/knowledge', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: doc.id, is_approved: !doc.is_approved }),
    });
    if (res.ok) {
      toast({ type: 'info', title: doc.is_approved ? 'Document archived' : 'Document approved for AI' });
      load();
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch('/api/admin/knowledge', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editing.id,
        title: editing.title,
        category: editing.category,
        content_text: editing.content_text,
      }),
    });
    if (res.ok) {
      toast({ type: 'success', title: 'Knowledge document updated!' });
      setEditing(null);
      load();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/knowledge?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      toast({ type: 'info', title: 'Document deleted' });
      load();
    } else {
      const d = await res.json();
      toast({ type: 'error', title: 'Delete failed', description: d.error });
    }
  };

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs text-sky-600 hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">AI Knowledge Base Management</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Upload official PDF, DOCX, or TXT handbooks for Shivvvv College of Engineering. Only approved documents are used by Student&apos;s AI.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload / Create Form */}
        <Card className="lg:col-span-5 p-6 h-fit">
          <h3 className="font-bold text-base flex items-center gap-2 mb-4">
            <Plus className="w-4 h-4 text-sky-600" /> Add Document or Policy
          </h3>
          <form onSubmit={handleUploadOrAdd} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Document Title *</label>
              <Input
                required={!file}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Hostel Fee & Mess Rules 2026"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {KB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Upload File (PDF, DOCX, TXT, MD)</label>
              <label className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 text-xs cursor-pointer hover:border-sky-500">
                <Upload className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">{file ? file.name : 'Choose PDF, DOCX, or TXT file...'}</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Policy / FAQ Text {file ? '(Optional fallback text)' : '*'}
              </label>
              <Textarea
                rows={5}
                required={!file}
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Paste official rules, dates, eligibility criteria, or FAQ answer..."
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Indexing Document...' : 'Upload & Approve for AI'}
            </Button>
          </form>
        </Card>

        {/* Document List */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" /> Indexed Knowledge Documents ({docs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {docs.map((doc) => (
              <div key={doc.id} className="rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="info">{doc.category}</Badge>
                    <Badge variant={doc.is_approved ? 'success' : 'warning'}>
                      {doc.status.toUpperCase()}
                    </Badge>
                    {doc.file_name && <span className="text-slate-400">{doc.file_name}</span>}
                  </div>
                  <span className="text-slate-400">{formatDateTime(doc.updated_at)}</span>
                </div>
                <h4 className="font-bold text-sm text-[#0c2340] dark:text-white">{doc.title}</h4>
                <p className="text-slate-600 dark:text-slate-300 line-clamp-3">{doc.content_text}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => handleToggleApprove(doc)}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {doc.is_approved ? 'Archive' : 'Approve'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditing(doc)}>
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(doc.id)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" /> Delete
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg p-6 space-y-4">
            <h3 className="font-bold text-base">Edit Knowledge Document</h3>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <Input
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
              <Select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              >
                {KB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
              <Textarea
                rows={7}
                required
                value={editing.content_text}
                onChange={(e) => setEditing({ ...editing, content_text: e.target.value })}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
