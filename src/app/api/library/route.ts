import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedProfile } from '@/lib/auth-server';
import {
  borrowLibraryBook,
  getLibraryForStudent,
  returnLibraryBook,
} from '@/lib/data-service';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const data = await getLibraryForStudent(profile.id);
  return NextResponse.json(data);
}

const librarySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('borrow'), book_id: z.string().min(1) }),
  z.object({ action: z.literal('return'), transaction_id: z.string().min(1) }),
]);

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = librarySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid library action' }, { status: 400 });
  }

  try {
    if (parsed.data.action === 'borrow') {
      const tx = await borrowLibraryBook(profile.id, parsed.data.book_id);
      return NextResponse.json({ transaction: tx, message: 'Book borrowed successfully (14-day loan).' });
    }
    await returnLibraryBook(profile.id, parsed.data.transaction_id);
    return NextResponse.json({ message: 'Book marked as returned.' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Library operation failed' },
      { status: 400 }
    );
  }
}
