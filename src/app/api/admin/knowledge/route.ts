import { randomUUID } from 'crypto';
import zlib from 'zlib';
import mammoth from 'mammoth';
import { NextResponse } from 'next/server';
import { requireRole, sanitizeText } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/config';
import { getKnowledgeDocuments } from '@/lib/data-service';
import { getDemoDb, saveDemoDb } from '@/lib/demo-store';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { KnowledgeDocument } from '@/types/campus';

function extractTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  const extractedParts: string[] = [];

  // Attempt to decompress FlateDecode streams and pull parenthesized PDF text literals
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const chunk = Buffer.from(match[1], 'latin1');
    let textChunk = match[1];
    try {
      textChunk = zlib.inflateSync(chunk).toString('utf-8');
    } catch {
      // Not Flate-compressed or partial stream; inspect raw textChunk
    }
    const literals = textChunk.match(/\(([^()\\]{2,})\)\s*(?:Tj|'|")/g);
    if (literals) {
      for (const lit of literals) {
        const inner = lit.replace(/\)\s*(?:Tj|'|")$/, '').slice(1);
        extractedParts.push(inner);
      }
    }
  }

  if (extractedParts.length > 0) {
    return extractedParts.join(' ').replace(/\s+/g, ' ').trim();
  }

  // Fallback: extract printable ASCII sequences (e.g., plain text inside PDF)
  const printable = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:!?'"()/%-]{12,}/g) ?? [];
  return printable
    .filter((s) => !s.includes('endobj') && !s.includes('FlateDecode'))
    .slice(0, 120)
    .join(' ')
    .trim();
}

export async function GET() {
  try {
    await requireRole(['admin', 'faculty']);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNAUTHORIZED';
    return NextResponse.json({ error: msg }, { status: msg === 'FORBIDDEN' ? 403 : 401 });
  }

  const documents = await getKnowledgeDocuments(true);
  return NextResponse.json({ documents });
}

export async function POST(request: Request) {
  let actor;
  try {
    actor = await requireRole(['admin', 'faculty']);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNAUTHORIZED';
    return NextResponse.json({ error: msg }, { status: msg === 'FORBIDDEN' ? 403 : 401 });
  }

  const contentType = request.headers.get('content-type') ?? '';
  let title = '';
  let category = 'General Policy';
  let fileName: string | null = null;
  let fileType = 'policy';
  let contentText = '';
  let isApproved = true;

  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData();
    title = sanitizeText(String(form.get('title') ?? ''), 200);
    category = sanitizeText(String(form.get('category') ?? 'College Policy'), 80);
    isApproved = String(form.get('is_approved') ?? 'true') === 'true';
    const manualText = String(form.get('content_text') ?? '');
    const file = form.get('file');

    if (file instanceof File) {
      fileName = file.name;
      const lower = file.name.toLowerCase();
      const buffer = Buffer.from(await file.arrayBuffer());
      if (lower.endsWith('.docx')) {
        fileType = 'docx';
        const parsed = await mammoth.extractRawText({ buffer });
        contentText = sanitizeText(parsed.value, 40000);
      } else if (lower.endsWith('.pdf')) {
        fileType = 'pdf';
        contentText = sanitizeText(extractTextFromPdfBuffer(buffer), 40000);
      } else {
        fileType = 'txt';
        contentText = sanitizeText(buffer.toString('utf-8'), 40000);
      }
    }
    if (!contentText && manualText) {
      contentText = sanitizeText(manualText, 40000);
    }
    if (!title && fileName) {
      title = fileName.replace(/\.[^.]+$/, '');
    }
  } else {
    const body = (await request.json().catch(() => null)) as {
      title?: string;
      category?: string;
      file_type?: string;
      content_text?: string;
      is_approved?: boolean;
    } | null;
    if (!body?.title || !body?.content_text) {
      return NextResponse.json({ error: 'Title and content text are required' }, { status: 400 });
    }
    title = sanitizeText(body.title, 200);
    category = sanitizeText(body.category ?? 'FAQ', 80);
    fileType = sanitizeText(body.file_type ?? 'faq', 30);
    contentText = sanitizeText(body.content_text, 40000);
    isApproved = body.is_approved ?? true;
  }

  if (!title || contentText.length < 15) {
    return NextResponse.json(
      {
        error:
          'Could not extract enough readable text (minimum 15 characters). For scanned PDFs, paste the document summary text as well.',
      },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const status = isApproved ? 'approved' : 'processing';

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!supabase) return NextResponse.json({ error: 'Supabase unavailable' }, { status: 500 });
    const { data, error } = await supabase
      .from('knowledge_documents')
      .insert({
        title,
        category,
        file_name: fileName,
        file_type: fileType,
        content_text: contentText,
        status,
        is_approved: isApproved,
        uploaded_by: actor.id,
      })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ document: data, message: 'Knowledge document indexed and saved.' });
  }

  const db = getDemoDb();
  const doc: KnowledgeDocument = {
    id: randomUUID(),
    title,
    category,
    file_name: fileName,
    file_type: fileType,
    content_text: contentText,
    status,
    is_approved: isApproved,
    created_at: now,
    updated_at: now,
  };
  db.knowledge_documents.unshift(doc);
  saveDemoDb(db);
  return NextResponse.json({ document: doc, message: 'Knowledge document indexed and saved.' });
}

export async function PATCH(request: Request) {
  try {
    await requireRole(['admin', 'faculty']);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNAUTHORIZED';
    return NextResponse.json({ error: msg }, { status: msg === 'FORBIDDEN' ? 403 : 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    title?: string;
    category?: string;
    content_text?: string;
    is_approved?: boolean;
  } | null;

  if (!body?.id) {
    return NextResponse.json({ error: 'Document ID required' }, { status: 400 });
  }

  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    const updates: Record<string, unknown> = { updated_at: now };
    if (body.title) updates.title = sanitizeText(body.title, 200);
    if (body.category) updates.category = sanitizeText(body.category, 80);
    if (body.content_text) updates.content_text = sanitizeText(body.content_text, 40000);
    if (body.is_approved !== undefined) {
      updates.is_approved = body.is_approved;
      updates.status = body.is_approved ? 'approved' : 'archived';
    }
    const { data, error } = await supabase!
      .from('knowledge_documents')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ document: data, message: 'Knowledge document updated.' });
  }

  const db = getDemoDb();
  const doc = db.knowledge_documents.find((d) => d.id === body.id);
  if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (body.title) doc.title = sanitizeText(body.title, 200);
  if (body.category) doc.category = sanitizeText(body.category, 80);
  if (body.content_text) doc.content_text = sanitizeText(body.content_text, 40000);
  if (body.is_approved !== undefined) {
    doc.is_approved = body.is_approved;
    doc.status = body.is_approved ? 'approved' : 'archived';
  }
  doc.updated_at = now;
  saveDemoDb(db);
  return NextResponse.json({ document: doc, message: 'Knowledge document updated.' });
}

export async function DELETE(request: Request) {
  try {
    await requireRole(['admin']);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNAUTHORIZED';
    return NextResponse.json({ error: msg }, { status: msg === 'FORBIDDEN' ? 403 : 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    await supabase?.from('knowledge_documents').delete().eq('id', id);
    return NextResponse.json({ ok: true });
  }

  const db = getDemoDb();
  db.knowledge_documents = db.knowledge_documents.filter((d) => d.id !== id);
  saveDemoDb(db);
  return NextResponse.json({ ok: true });
}
