'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Clock, ExternalLink, Library, Lock, Search } from 'lucide-react';
import { useToast } from '@/components/providers';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Skeleton } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { LibraryBook, LibraryTransaction } from '@/types/campus';

export default function LibraryPage() {
  const { toast } = useToast();
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [transactions, setTransactions] = useState<LibraryTransaction[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/library');
      if (res.ok) {
        const d = await res.json();
        setBooks(d.books ?? []);
        setTransactions(d.transactions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleBorrow = async (bookId: string) => {
    const res = await fetch('/api/library', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'borrow', book_id: bookId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: 'error', title: 'Borrow failed', description: data.error });
      return;
    }
    toast({ type: 'success', title: 'Book borrowed!', description: data.message });
    load();
  };

  const handleReturn = async (txId: string) => {
    const res = await fetch('/api/library', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'return', transaction_id: txId }),
    });
    if (res.ok) {
      toast({ type: 'success', title: 'Book returned!' });
      load();
    }
  };

  if (loading) return <Skeleton className="h-96 w-full" />;

  const q = search.toLowerCase();
  const filtered = books.filter(
    (b) =>
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.subject.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Central Library & Digital Resources</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Search textbooks, check shelf availability, borrow books, and manage due dates.
          </p>
        </div>
        <div className="rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 px-4 py-2.5 text-xs flex items-center gap-2">
          <Clock className="w-4 h-4 text-sky-600" />
          <span><strong>Hours:</strong> Mon–Fri 8 AM–9 PM • Sat 9 AM–6 PM</span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-lg">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by book title, author, or subject..."
          className="pl-10"
        />
      </div>

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((book) => (
          <Card key={book.id} className="p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <Badge variant="info">{book.subject}</Badge>
                <Badge variant={book.available_copies > 0 ? 'success' : 'danger'}>
                  {book.available_copies}/{book.total_copies} Available
                </Badge>
              </div>
              <h3 className="font-bold text-base text-[#0c2340] dark:text-white">{book.title}</h3>
              <p className="text-slate-600 dark:text-slate-300">By {book.author}</p>
              <p className="text-slate-500">{book.description}</p>
              <p className="text-slate-500">Shelf: <strong>{book.shelf_location}</strong> • ISBN: {book.isbn}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {book.requires_permission ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-600">
                  <Lock className="w-3.5 h-3.5" /> Digital access requires Faculty approval
                </span>
              ) : book.digital_resource_url ? (
                <a
                  href={book.digital_resource_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
                >
                  Digital Resource <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-[11px] text-slate-400">Print edition</span>
              )}

              <Button
                size="sm"
                disabled={book.available_copies <= 0}
                onClick={() => handleBorrow(book.id)}
              >
                <BookOpen className="w-3.5 h-3.5" /> Borrow Book
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Borrowing History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Library className="w-4 h-4 text-sky-600" /> My Borrowing History & Fines
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500">No library transactions recorded.</p>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#dbe6f3] dark:border-slate-700 p-3.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-sm text-[#0c2340] dark:text-white">{tx.book_title}</div>
                  <p className="text-slate-500">
                    Issued: {formatDate(tx.issued_at)} • Due: {formatDate(tx.due_date)} • Fine: {formatCurrency(tx.fine_amount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={tx.status === 'returned' ? 'success' : tx.status === 'overdue' ? 'danger' : 'warning'}>
                    {tx.status.toUpperCase()}
                  </Badge>
                  {tx.status === 'borrowed' && (
                    <Button size="sm" variant="outline" onClick={() => handleReturn(tx.id)}>
                      Return
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
