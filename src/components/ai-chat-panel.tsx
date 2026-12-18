'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
} from 'lucide-react';
import { useToast } from '@/components/providers';
import { Badge, Button, Skeleton } from '@/components/ui/primitives';
import { formatDateTime } from '@/lib/utils';
import type { ChatbotConversation, ChatbotMessage } from '@/types/campus';

export const SUGGESTED_QUESTIONS = [
  'What is my attendance percentage?',
  'What is my timetable today?',
  'When is my next examination?',
  'What assignments are pending?',
  'How can I pay my college fees?',
  'What are the placement eligibility criteria?',
  'How can I contact my faculty?',
  'What is the library opening time?',
  'How do I apply for a leave?',
  'What scholarships are available?',
];

export function AIChatPanel({
  compact = false,
  showSidebar = true,
}: {
  compact?: boolean;
  showSidebar?: boolean;
}) {
  const { toast } = useToast();
  const [conversations, setConversations] = useState<ChatbotConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatbotMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const tempSeqRef = useRef(0);

  const loadChat = useCallback(async (convId?: string | null) => {
    try {
      const url = convId ? `/api/chat?conversationId=${encodeURIComponent(convId)}` : '/api/chat';
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      setConversations(data.conversations ?? []);
      setActiveId(data.activeConversationId ?? null);
      setMessages(data.messages ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleNewConversation = () => {
    setActiveId(null);
    setMessages([]);
    setInput('');
  };

  const handleClearOrDelete = async () => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    const res = await fetch(`/api/chat?conversationId=${encodeURIComponent(activeId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast({ type: 'info', title: 'Conversation cleared' });
      setActiveId(null);
      setMessages([]);
      loadChat();
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || sending) return;

    setInput('');
    setSending(true);

    // Optimistic user bubble
    tempSeqRef.current += 1;
    const tempId = `temp-${tempSeqRef.current}`;
    const optimisticUser: ChatbotMessage = {
      id: tempId,
      conversation_id: activeId ?? 'new',
      user_id: 'me',
      role: 'user',
      content: query,
      sources: [],
      feedback: null,
      created_at: '',
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversation_id: activeId, message: query }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: 'error', title: 'Assistant error', description: data.error });
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        return;
      }

      setActiveId(data.conversation.id);
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === data.conversation.id);
        return exists
          ? prev.map((c) => (c.id === data.conversation.id ? data.conversation : c))
          : [data.conversation, ...prev];
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        data.userMessage,
        data.assistantMessage,
      ]);
    } catch {
      toast({ type: 'error', title: "Failed to reach Student's AI" });
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleFeedback = async (msgId: string, feedback: 'helpful' | 'not_helpful') => {
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback } : m)));
    await fetch('/api/chat', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message_id: msgId, feedback }),
    });
    toast({ type: 'success', title: 'Thank you for your feedback!' });
  };

  return (
    <div
      className={`flex rounded-2xl border border-[#dbe6f3] dark:border-[#1e334d] bg-white dark:bg-[#0e1c2f] overflow-hidden ${
        compact ? 'h-[470px]' : 'h-[calc(100vh-11rem)] min-h-[540px]'
      }`}
    >
      {/* Conversation History Sidebar */}
      {showSidebar && !compact && (
        <aside className="hidden md:flex w-64 flex-col border-r border-[#dbe6f3] dark:border-[#1e334d] bg-slate-50/70 dark:bg-[#0a1626] p-3 gap-3">
          <Button onClick={handleNewConversation} size="sm" className="w-full justify-start">
            <MessageSquarePlus className="w-4 h-4" /> New Conversation
          </Button>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
            Chat History
          </div>
          <div className="flex-1 overflow-y-auto space-y-1">
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-400 px-2 py-4">No past conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => loadChat(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition truncate cursor-pointer ${
                    activeId === c.id
                      ? 'bg-[#0c2340] text-white dark:bg-sky-700 font-medium'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.title}
                </button>
              ))
            )}
          </div>
        </aside>
      )}

      {/* Main Chat Pane */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#dbe6f3] dark:border-[#1e334d] flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-[#0b192c]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0c2340] dark:bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#0c2340] dark:text-white truncate">
                Student&apos;s AI Assistant
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Shivvvv College of Engineering • Policies &amp; Academics
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button type="button" variant="outline" size="sm" onClick={handleNewConversation} title="New conversation">
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New</span>
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleClearOrDelete} title="Clear conversation">
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-3/4" />
              <Skeleton className="h-20 w-5/6 ml-auto" />
            </div>
          ) : messages.length === 0 ? (
            <div className="py-4 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950 text-[#0c2340] dark:text-sky-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 px-4 py-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 max-w-xl">
                  Hello! I am <strong>Student&apos;s AI Assistant</strong> for <strong>Shivvvv College of Engineering</strong>. Ask me about your attendance, timetable, exams, assignments, fees, scholarships, placements, library hours, or any study topic!
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Suggested Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(compact ? SUGGESTED_QUESTIONS.slice(0, 6) : SUGGESTED_QUESTIONS).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left text-xs rounded-full border border-[#dbe6f3] dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-sky-950 hover:border-sky-300 px-3 py-1.5 transition cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div key={m.id} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div className="w-7 h-7 rounded-lg bg-[#0c2340] dark:bg-sky-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm space-y-2 ${
                      isUser
                        ? 'bg-[#0c2340] text-white dark:bg-sky-600'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 text-xs sm:text-sm">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                      </div>
                    )}

                    {!isUser && m.sources && m.sources.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-200/70 dark:border-slate-700">
                        {m.sources.map((s) => (
                          <Badge key={s.id} variant="info" className="text-[10px]">
                            Source: {s.title}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-4 pt-1 text-[10px] opacity-70">
                      <span>{formatDateTime(m.created_at)}</span>
                      {!isUser && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(m.id, m.content)}
                            className="hover:opacity-100 p-0.5 cursor-pointer"
                            title="Copy response"
                          >
                            {copiedId === m.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(m.id, 'helpful')}
                            className={`p-0.5 cursor-pointer ${m.feedback === 'helpful' ? 'text-emerald-600 opacity-100' : ''}`}
                            title="Helpful"
                          >
                            <ThumbsUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(m.id, 'not_helpful')}
                            className={`p-0.5 cursor-pointer ${m.feedback === 'not_helpful' ? 'text-rose-600 opacity-100' : ''}`}
                            title="Not helpful"
                          >
                            <ThumbsDown className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  {isUser && (
                    <div className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-950 text-[#0c2340] dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <div className="w-7 h-7 rounded-lg bg-[#0c2340] text-white flex items-center justify-center">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:300ms]" />
                <span className="ml-1">Thinking...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 border-t border-[#dbe6f3] dark:border-[#1e334d] bg-slate-50/70 dark:bg-[#0b192c] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Student's AI anything about college, studies, or career..."
            className="flex-1 rounded-xl border border-[#cbd5e1] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
          <Button type="submit" disabled={sending || !input.trim()} size="md">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
