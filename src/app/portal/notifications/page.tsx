'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Badge, Button, Card, EmptyState, Skeleton } from '@/components/ui/primitives';
import { formatDateTime } from '@/lib/utils';
import type { NotificationItem } from '@/types/campus';

export default function NotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const d = await res.json();
        setNotifications(d.notifications ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id?: string) => {
    const res = await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : {}),
    });
    if (res.ok) {
      const d = await res.json();
      setNotifications(d.notifications ?? []);
      toast({ type: 'success', title: id ? 'Marked as read' : 'All notifications marked as read' });
    }
  };

  if (loading) return <Skeleton className="h-96 w-full" />;

  const filtered =
    filter === 'all' ? notifications : notifications.filter((n) => n.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Notification History</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Alerts for assignment deadlines, exam schedules, attendance shortages, fee dues, and placements.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => markRead()}>
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'attendance', 'assignment', 'exam', 'fee', 'placement', 'service'].map((c) => (
          <Button
            key={c}
            size="sm"
            variant={filter === c ? 'primary' : 'outline'}
            onClick={() => setFilter(c)}
          >
            {c.toUpperCase()}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title="No notifications in this category"
          description="You are all caught up!"
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <Card
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.is_read ? 'border-sky-300 bg-sky-50/40 dark:bg-sky-950/20' : ''
              }`}
            >
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <Badge variant={n.is_read ? 'default' : 'info'}>{n.category.toUpperCase()}</Badge>
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-sky-500" />}
                  <span className="text-slate-400">{formatDateTime(n.created_at)}</span>
                </div>
                <h3 className="font-bold text-sm text-[#0c2340] dark:text-white">{n.title}</h3>
                <p className="text-slate-600 dark:text-slate-300">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link_url && (
                  <Link href={n.link_url}>
                    <Button size="sm" variant="secondary">Open</Button>
                  </Link>
                )}
                {!n.is_read && (
                  <Button size="sm" variant="outline" onClick={() => markRead(n.id)}>
                    Mark Read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
