import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getAuthenticatedProfile, sanitizeText } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/config';
import {
  buildStudentPersonalContext,
  getChatConversationsForUser,
  getChatMessagesForConversation,
  getKnowledgeDocuments,
} from '@/lib/data-service';
import { getDemoDb, saveDemoDb } from '@/lib/demo-store';
import { generateCampusMateReply } from '@/lib/rag';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ChatbotConversation, ChatbotMessage } from '@/types/campus';

export async function GET(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get('conversationId');

  const conversations = await getChatConversationsForUser(profile.id);
  const targetId = conversationId || conversations[0]?.id || null;
  const messages = targetId
    ? await getChatMessagesForConversation(profile.id, targetId)
    : [];

  return NextResponse.json({ conversations, activeConversationId: targetId, messages });
}

const sendChatSchema = z.object({
  conversation_id: z.string().nullable().optional(),
  message: z.string().min(1).max(3000),
  subject_context: z.string().max(120).nullable().optional(),
});

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!checkRateLimit(`chat:${profile.id}`, 30, 60_000)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded: please wait a moment before sending more messages.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = sendChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
  }

  const userQuery = sanitizeText(parsed.data.message, 3000);
  const subjectContext = parsed.data.subject_context
    ? sanitizeText(parsed.data.subject_context, 120)
    : null;

  let conversationId = parsed.data.conversation_id ?? null;
  const history = conversationId
    ? await getChatMessagesForConversation(profile.id, conversationId)
    : [];

  const [docs, studentContext] = await Promise.all([
    getKnowledgeDocuments(false),
    buildStudentPersonalContext(profile),
  ]);

  const reply = await generateCampusMateReply({
    query: userQuery,
    history: history.map((h) => ({ role: h.role, content: h.content })),
    docs,
    profile,
    studentContext,
    subjectContext,
  });

  const now = new Date().toISOString();
  const titleFromQuery = userQuery.slice(0, 52) + (userQuery.length > 52 ? '…' : '');

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Supabase unavailable' }, { status: 500 });

    let conv: ChatbotConversation;
    if (!conversationId) {
      const { data, error } = await supabase
        .from('chatbot_conversations')
        .insert({
          user_id: profile.id,
          title: titleFromQuery,
          subject_context: subjectContext,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      conv = data as ChatbotConversation;
      conversationId = conv.id;
    } else {
      const { data } = await supabase
        .from('chatbot_conversations')
        .update({ updated_at: now })
        .eq('id', conversationId)
        .eq('user_id', profile.id)
        .select()
        .single();
      conv = data as ChatbotConversation;
    }

    const { data: insertedMsgs, error: msgErr } = await supabase
      .from('chatbot_messages')
      .insert([
        {
          conversation_id: conversationId,
          user_id: profile.id,
          role: 'user',
          content: userQuery,
          sources: [],
        },
        {
          conversation_id: conversationId,
          user_id: profile.id,
          role: 'assistant',
          content: reply.content,
          sources: reply.sources,
        },
      ])
      .select();

    if (msgErr) return NextResponse.json({ error: msgErr.message }, { status: 400 });

    return NextResponse.json({
      conversation: conv,
      userMessage: insertedMsgs?.[0],
      assistantMessage: insertedMsgs?.[1],
      providerUsed: reply.providerUsed,
    });
  }

  // Demo Mode persistence
  const db = getDemoDb();
  let conv = conversationId
    ? db.chatbot_conversations.find((c) => c.id === conversationId && c.user_id === profile.id)
    : undefined;

  if (!conv) {
    conv = {
      id: randomUUID(),
      user_id: profile.id,
      title: titleFromQuery,
      subject_context: subjectContext,
      created_at: now,
      updated_at: now,
    };
    db.chatbot_conversations.unshift(conv);
  } else {
    conv.updated_at = now;
  }

  const userMsg: ChatbotMessage = {
    id: randomUUID(),
    conversation_id: conv.id,
    user_id: profile.id,
    role: 'user',
    content: userQuery,
    sources: [],
    feedback: null,
    created_at: now,
  };
  const assistantMsg: ChatbotMessage = {
    id: randomUUID(),
    conversation_id: conv.id,
    user_id: profile.id,
    role: 'assistant',
    content: reply.content,
    sources: reply.sources,
    feedback: null,
    created_at: new Date(Date.now() + 10).toISOString(),
  };

  db.chatbot_messages.push(userMsg, assistantMsg);
  saveDemoDb(db);

  return NextResponse.json({
    conversation: conv,
    userMessage: userMsg,
    assistantMessage: assistantMsg,
    providerUsed: reply.providerUsed,
  });
}

const feedbackSchema = z.object({
  message_id: z.string().min(1),
  feedback: z.enum(['helpful', 'not_helpful']),
});

export async function PATCH(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid feedback payload' }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase
      ?.from('chatbot_messages')
      .update({ feedback: parsed.data.feedback })
      .eq('id', parsed.data.message_id)
      .eq('user_id', profile.id);
    return NextResponse.json({ ok: true });
  }

  const db = getDemoDb();
  const msg = db.chatbot_messages.find(
    (m) => m.id === parsed.data.message_id && m.user_id === profile.id
  );
  if (msg) {
    msg.feedback = parsed.data.feedback;
    saveDemoDb(db);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get('conversationId');

  if (!conversationId) {
    return NextResponse.json({ error: 'Missing conversationId' }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase
      ?.from('chatbot_conversations')
      .delete()
      .eq('id', conversationId)
      .eq('user_id', profile.id);
    return NextResponse.json({ ok: true });
  }

  const db = getDemoDb();
  db.chatbot_conversations = db.chatbot_conversations.filter(
    (c) => !(c.id === conversationId && c.user_id === profile.id)
  );
  db.chatbot_messages = db.chatbot_messages.filter(
    (m) => !(m.conversation_id === conversationId && m.user_id === profile.id)
  );
  saveDemoDb(db);
  return NextResponse.json({ ok: true });
}
