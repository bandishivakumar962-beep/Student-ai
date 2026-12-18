'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  CreditCard,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  Library,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { AIChatPanel } from '@/components/ai-chat-panel';
import { useTheme, useToast } from '@/components/providers';
import { Badge } from '@/components/ui/primitives';
import type { NotificationItem, StudentProfile, SystemConfigStatus } from '@/types/campus';

const STUDENT_NAV = [
  { href: '/portal', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/portal/assistant', label: 'AI Assistant', icon: Bot },
  { href: '/portal/academics', label: 'Academics', icon: BookOpen },
  { href: '/portal/fees', label: 'Fees & Scholarships', icon: CreditCard },
  { href: '/portal/placements', label: 'Placements & Career', icon: Briefcase },
  { href: '/portal/library', label: 'Library', icon: Library },
  { href: '/portal/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/portal/services', label: 'Student Services', icon: HeartHandshake },
  { href: '/portal/directory', label: 'Faculty Directory', icon: Users },
  { href: '/portal/notifications', label: 'Notifications', icon: Bell },
  { href: '/portal/profile', label: 'My Profile', icon: UserCircle },
];

export function PortalShell({
  profile,
  config,
  children,
}: {
  profile: StudentProfile;
  config: SystemConfigStatus;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [floatingChatOpen, setFloatingChatOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    fetch('/api/notifications')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.notifications) setNotifications(d.notifications);
      })
      .catch(() => {});
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const isStaff = profile.role === 'admin' || profile.role === 'faculty';

  const quickSearchItems = useMemo(() => {
    const base = [...STUDENT_NAV];
    if (isStaff) {
      base.push({ href: '/admin', label: 'Admin Dashboard', icon: Shield });
      base.push({ href: '/admin/knowledge', label: 'AI Knowledge Base', icon: Settings });
    }
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return base.filter((item) => item.label.toLowerCase().includes(q));
  }, [isStaff, searchQuery]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast({ type: 'info', title: 'Signed out securely' });
    router.push('/login');
    router.refresh();
  };

  const markAllRead = async () => {
    const res = await fetch('/api/notifications', { method: 'PATCH', body: JSON.stringify({}) });
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications ?? []);
    }
  };

  const initials = profile.full_name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-[#0c2340] via-[#132954] to-[#0b3358] text-slate-100 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 shadow-xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-base text-white">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white flex items-center justify-center shadow">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold">Student&apos;s AI</div>
              <div className="text-[10px] text-sky-300 font-normal">Shivvvv College</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300/70">
            Student Portal
          </div>
          {STUDENT_NAV.map((item) => {
            const active =
              item.href === '/portal' ? pathname === '/portal' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-sky-500 text-[#0c2340] font-semibold shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.href === '/portal/notifications' && unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 text-white text-[10px] px-1.5 py-0.5 font-bold">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          {isStaff && (
            <>
              <div className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300/70">
                Administration
              </div>
              <Link
                href="/admin"
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  pathname === '/admin'
                    ? 'bg-sky-500 text-[#0c2340] font-semibold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Shield className="w-4 h-4" /> Admin Dashboard
              </Link>
              <Link
                href="/admin/knowledge"
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  pathname.startsWith('/admin/knowledge')
                    ? 'bg-sky-500 text-[#0c2340] font-semibold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Settings className="w-4 h-4" /> AI Knowledge Base
              </Link>
            </>
          )}
        </div>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-rose-200 hover:bg-rose-500/20 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#dbe6f3] dark:border-[#1e334d] bg-white/90 dark:bg-[#0b1728]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#dbe6f3] dark:border-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Quick search modules (exams, fees, library, AI)..."
                className="w-full rounded-xl border border-[#dbe6f3] dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-1.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
              {quickSearchItems.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-[#dbe6f3] dark:border-slate-700 bg-white dark:bg-[#0e1c2f] shadow-xl py-1 z-50">
                  {quickSearchItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSearchQuery('')}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-xs hover:bg-sky-50 dark:hover:bg-slate-800"
                    >
                      <item.icon className="w-3.5 h-3.5 text-sky-600" />
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {config.demoMode && (
              <Badge variant="warning" className="hidden md:inline-flex">
                Demo Mode
              </Badge>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-[#dbe6f3] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenuOpen(false);
                }}
                className="relative p-2 rounded-xl border border-[#dbe6f3] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#dbe6f3] dark:border-slate-700 bg-white dark:bg-[#0e1c2f] shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] text-sky-600 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications</p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <Link
                          key={n.id}
                          href={n.link_url || '/portal/notifications'}
                          onClick={() => setNotifOpen(false)}
                          className={`block px-4 py-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            !n.is_read ? 'bg-sky-50/60 dark:bg-sky-950/30' : ''
                          }`}
                        >
                          <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                          <p className="text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                        </Link>
                      ))
                    )}
                  </div>
                  <Link
                    href="/portal/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-semibold text-sky-600 border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-[#dbe6f3] dark:border-slate-700 px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0c2340] dark:bg-sky-600 text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold leading-tight">{profile.full_name}</div>
                  <div className="text-[10px] text-slate-500 uppercase">{profile.role}</div>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#dbe6f3] dark:border-slate-700 bg-white dark:bg-[#0e1c2f] shadow-xl z-50 p-1.5 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="font-semibold truncate">{profile.email}</p>
                    <p className="text-slate-500">{profile.student_id || profile.role}</p>
                  </div>
                  <Link
                    href="/portal/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <UserCircle className="w-4 h-4" /> My Profile
                  </Link>
                  {isStaff && (
                    <Link
                      href="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Shield className="w-4 h-4" /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Demo Mode Notice Bar */}
        {config.demoMode && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 px-4 sm:px-6 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Demo Data Active:</strong> Running with local persistent demo database because Supabase credentials are not yet configured in <code>.env.local</code>.
            </span>
            {isStaff && (
              <Link href="/admin" className="font-semibold underline">
                Open Admin Setup & AI Config →
              </Link>
            )}
          </div>
        )}

        {/* Main View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Floating Student's AI Assistant Button & Drawer */}
      {!pathname.startsWith('/portal/assistant') && (
        <>
          <button
            type="button"
            onClick={() => setFloatingChatOpen((v) => !v)}
            className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white px-4 py-3 shadow-2xl hover:scale-105 transition cursor-pointer"
            aria-label="Open Student's AI Assistant"
          >
            <Bot className="w-5 h-5" />
            <span className="text-xs font-semibold hidden sm:inline">Ask Student&apos;s AI</span>
          </button>

          {floatingChatOpen && (
            <div className="fixed bottom-20 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[420px] shadow-2xl rounded-2xl">
              <div className="flex justify-end mb-1.5">
                <button
                  type="button"
                  onClick={() => setFloatingChatOpen(false)}
                  className="rounded-full bg-[#0c2340] text-white p-1.5 shadow cursor-pointer"
                  aria-label="Close chat drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <AIChatPanel compact showSidebar={false} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
