'use client';

import React, { useEffect, useState } from 'react';
import { Megaphone, Pin, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Skeleton } from '@/components/ui/primitives';
import { formatDateTime } from '@/lib/utils';
import type { AnnouncementItem } from '@/types/campus';

const CATEGORIES = ['all', 'college', 'department', 'exam', 'placement', 'event', 'holiday', 'scholarship'];

export default function AnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [category, setCategory] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/announcements')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setItems(d?.announcements ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-96 w-full" />;

  const filtered = items.filter((a) => {
    if (category !== 'all' && a.category !== category) return false;
    if (dateFilter && !a.published_at.startsWith(dateFilter)) return false;
    if (
      search.trim() &&
      !`${a.title} ${a.content}`.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">College Announcements</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Official college notices, exam notifications, placement drives, holidays, and scholarship updates.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search announcements..."
            className="pl-10"
          />
        </div>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="md:w-48"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat}
            size="sm"
            variant={category === cat ? 'primary' : 'outline'}
            onClick={() => setCategory(cat)}
          >
            {cat.toUpperCase()}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="w-5 h-5" />}
          title="No announcements match your filters"
          description="Try clearing the date or category filter to view all official notices."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((a) => (
            <Card key={a.id} className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {a.is_pinned && <Pin className="w-3.5 h-3.5 text-sky-600" />}
                  <Badge variant={a.priority === 'urgent' ? 'danger' : a.priority === 'important' ? 'warning' : 'info'}>
                    {a.category.toUpperCase()}
                  </Badge>
                  <Badge>{a.priority.toUpperCase()}</Badge>
                </div>
                <span className="text-xs text-slate-500">{formatDateTime(a.published_at)}</span>
              </div>
              <h3 className="text-base font-bold text-[#0c2340] dark:text-white">{a.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{a.content}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
