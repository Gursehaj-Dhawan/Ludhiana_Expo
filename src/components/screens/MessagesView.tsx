import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import { api, getStoredToken } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type { ChatMessage, Conversation } from '../../shared/types';

export function MessagesView({ initialConversationId }: { initialConversationId?: string }) {
  const { user, openAuthSheet, refreshBadges, navigate, toast } = useApp();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .conversations()
      .then((list) => {
        setConversations(list);
        if (!selectedId && list.length > 0 && window.innerWidth >= 768) {
          setSelectedId(list[0].id);
        }
      })
      .finally(() => setLoading(false));
  }, [user, selectedId]);

  useEffect(() => {
    if (!user || !selectedId) return;
    api
      .messages(selectedId)
      .then((msgs) => {
        setMessages(msgs);
        void refreshBadges();
      })
      .catch(() => undefined);
  }, [user, selectedId, refreshBadges]);

  // Real-time SSE updates
  useEffect(() => {
    if (!user) return;
    const token = getStoredToken();
    if (!token) return;
    const es = new EventSource(`/api/messages/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('message', (evt) => {
      try {
        const msg = JSON.parse((evt as MessageEvent).data) as ChatMessage;
        setMessages((prev) => {
          if (msg.conversationId !== selectedId || prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        api.conversations().then(setConversations).catch(() => undefined);
      } catch {
        // ignore parse error
      }
    });
    return () => es.close();
  }, [user, selectedId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !draft.trim()) return;
    setSending(true);
    try {
      const msg = await api.sendMessage(selectedId, draft.trim());
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setDraft('');
      api.conversations().then(setConversations).catch(() => undefined);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB]">
          <MessageSquare className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold">Direct Business Messaging</h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          Sign in or register for free to negotiate orders, share specifications, and message manufacturers in real time.
        </p>
        <button
          type="button"
          onClick={() => openAuthSheet({ mode: 'login', reason: 'Sign in to access your conversations.' })}
          className="h-11 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
        >
          Sign In to Message
        </button>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Business Messages</h1>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Live server-pushed conversations · Production uses Django Channels WebSockets
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] min-h-[540px]">
        {/* Conversation List */}
        <aside
          className={`md:col-span-4 border-r border-[#E2E8F0] dark:border-[#1E293B] flex flex-col ${
            selectedId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
            Conversations ({conversations.length})
          </div>
          {loading ? (
            <div className="p-4 text-sm text-[#64748B]">Loading...</div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#64748B] dark:text-[#94A3B8] space-y-3">
              <p>No conversations yet.</p>
              <button
                type="button"
                onClick={() => navigate({ view: 'explore' })}
                className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                Explore Exhibition Halls →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] overflow-y-auto flex-1">
              {conversations.map((c) => {
                const active = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`flex w-full items-center gap-3 p-4 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-[#13233D]'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60'
                    }`}
                  >
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: c.industryAccent }}
                    >
                      {c.industryInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold truncate">
                          {user.role === 'manufacturer' ? c.buyerName : c.industryName}
                        </p>
                        {c.unreadCount > 0 && (
                          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 text-[10px] font-bold text-white tabular-nums">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {c.lastMessageText}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Active Chat Thread */}
        <section
          className={`md:col-span-8 flex flex-col ${
            !selectedId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {!activeConv ? (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#64748B] dark:text-[#94A3B8]">
              Select a conversation to view messages.
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3.5">
                <button
                  type="button"
                  aria-label="Back to conversations"
                  onClick={() => setSelectedId(null)}
                  className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
                >
                  <ArrowLeft className="h-4.5 w-4.5" />
                </button>
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: activeConv.industryAccent }}
                >
                  {activeConv.industryInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">
                    {user.role === 'manufacturer' ? activeConv.buyerName : activeConv.industryName}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Persisted on server · Real-time push active
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]/60 dark:bg-[#0B1120]/40 max-h-[400px]">
                {messages.map((m) => {
                  const mine = m.senderUserId === user.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                          mine
                            ? 'bg-[#2563EB] text-white rounded-br-md'
                            : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] rounded-bl-md'
                        }`}
                      >
                        {m.productRefName && (
                          <p
                            className={`mb-1.5 text-[11px] font-medium ${
                              mine ? 'text-[#DBEAFE]' : 'text-[#2563EB] dark:text-[#60A5FA]'
                            }`}
                          >
                            Ref: {m.productRefName}
                          </p>
                        )}
                        <p className="leading-relaxed">{m.body}</p>
                        <p
                          className={`mt-1 text-[10px] tabular-nums ${
                            mine ? 'text-white/75 text-right' : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {new Date(m.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={sendMessage}
                className="flex items-center gap-2 border-t border-[#E2E8F0] dark:border-[#1E293B] p-3"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message about specs, pricing, or delivery..."
                  aria-label="Message input"
                  className="h-11 flex-1 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
