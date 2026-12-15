import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, MessageSquare, Plus, Send, ShieldCheck, User, X } from 'lucide-react';
import { apiFetch, getAuthToken } from '../lib/api';
import { formatRelativeTimeAr, formatTimeShortAr, ROLE_LABELS } from '../lib/format';
import {
  appendLocalMessage,
  cachePartnerHint,
  generateContextualReply,
  getAllAvailableContacts,
  getLocalMessages,
  getLocalThreads,
  resolvePartnerSummary,
  tryFetchSupabaseMessages,
  trySendSupabaseMessage,
  type PartnerSummary,
} from '../lib/messaging';
import { fetchLiveExpertsFromSupabase, isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ChatMessage, MessageThread, UserProfile } from '../types';

interface MessagesViewProps {
  currentUser: UserProfile | null;
  initialPartnerId?: string | null;
  initialPartnerHint?: PartnerSummary | null;
  incomingMessage: ChatMessage | null;
  onThreadsUpdated: () => void;
  onRequireAuth: () => void;
}

type TransportMode = 'api' | 'supabase' | 'local';

export function MessagesView({
  currentUser,
  initialPartnerId,
  initialPartnerHint,
  incomingMessage,
  onThreadsUpdated,
  onRequireAuth,
}: MessagesViewProps) {
  const activeUserId = currentUser?.id || 'guest_visitor';
  const hasApiAuth = Boolean(currentUser && getAuthToken());

  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [activePartnerId, setActivePartnerId] = useState<string | null>(initialPartnerId || null);
  const [partner, setPartner] = useState<PartnerSummary | null>(initialPartnerHint || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [transportMode, setTransportMode] = useState<TransportMode>(hasApiAuth ? 'api' : 'local');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [contacts, setContacts] = useState<PartnerSummary[]>(() => getAllAvailableContacts());
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  // Enrich contacts with live Supabase or backend experts so user can start new chats anytime
  useEffect(() => {
    if (initialPartnerHint) {
      cachePartnerHint(initialPartnerHint);
    }
    setContacts(getAllAvailableContacts());

    if (isSupabaseConfigured) {
      fetchLiveExpertsFromSupabase()
        .then((liveExperts) => {
          liveExperts.forEach((exp) =>
            cachePartnerHint({
              id: exp.id,
              name: exp.name,
              role: 'expert',
              title: exp.title,
              avatar_url: exp.avatar_url,
              verified: exp.verified,
              governorate: exp.governorate,
            })
          );
          setContacts(getAllAvailableContacts());
        })
        .catch(() => {
          // keep built-in & cached contacts
        });
    } else {
      apiFetch<{ experts: UserProfile[] }>('/api/experts')
        .then((res) => {
          res.experts.forEach((exp) =>
            cachePartnerHint({
              id: exp.id,
              name: exp.name,
              role: 'expert',
              title: exp.title,
              avatar_url: exp.avatar_url,
              verified: exp.verified,
              governorate: exp.governorate,
            })
          );
          setContacts(getAllAvailableContacts());
        })
        .catch(() => {
          // keep built-in & cached contacts
        });
    }
  }, [initialPartnerHint]);

  const mergeThreadsWithLocal = useCallback(
    (apiThreads: MessageThread[]): MessageThread[] => {
      const localThreads = getLocalThreads(activeUserId);
      const map = new Map<string, MessageThread>();
      for (const t of localThreads) map.set(t.partner_id, t);
      for (const t of apiThreads) map.set(t.partner_id, t);
      return Array.from(map.values()).sort(
        (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
      );
    },
    [activeUserId]
  );

  const loadThreads = useCallback(async () => {
    if (hasApiAuth && !isSupabaseConfigured) {
      try {
        const res = await apiFetch<{ threads: MessageThread[] }>('/api/messages/threads');
        const merged = mergeThreadsWithLocal(res.threads);
        setThreads(merged);
        setActivePartnerId((prev) => prev || initialPartnerId || merged[0]?.partner_id || null);
        setLoadingThreads(false);
        return;
      } catch {
        // fall back to local threads
      }
    }

    const localThreads = getLocalThreads(activeUserId);
    setThreads(localThreads);
    setActivePartnerId((prev) => prev || initialPartnerId || localThreads[0]?.partner_id || null);
    setLoadingThreads(false);
  }, [hasApiAuth, activeUserId, initialPartnerId, mergeThreadsWithLocal]);

  const loadConversation = useCallback(
    async (partnerId: string) => {
      const hint = partnerId === initialPartnerHint?.id ? initialPartnerHint : null;

      if (hasApiAuth && !isSupabaseConfigured) {
        try {
          const res = await apiFetch<{ partner: PartnerSummary; messages: ChatMessage[] }>(
            `/api/messages/${encodeURIComponent(partnerId)}`
          );
          setPartner(res.partner);
          setMessages(res.messages);
          setTransportMode('api');
          setThreads((prev) =>
            prev.map((t) => (t.partner_id === partnerId ? { ...t, unread_count: 0 } : t))
          );
          onThreadsUpdated();
          return;
        } catch {
          // Partner might be from Supabase/demo or API unavailable; fall through seamlessly
        }
      }

      const resolved = resolvePartnerSummary(partnerId, hint);
      setPartner(resolved);

      if (isSupabaseConfigured && currentUser && currentUser.id !== 'guest_visitor') {
        const supaMsgs = await tryFetchSupabaseMessages(currentUser.id, partnerId);
        if (supaMsgs) {
          setMessages(supaMsgs);
          setTransportMode('supabase');
          return;
        }
      }

      const localMsgs = getLocalMessages(activeUserId, partnerId);
      setMessages(localMsgs);
      setTransportMode('local');
      setThreads(getLocalThreads(activeUserId));
    },
    [hasApiAuth, activeUserId, currentUser, initialPartnerHint, onThreadsUpdated]
  );

  useEffect(() => {
    void loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (initialPartnerId) {
      setActivePartnerId(initialPartnerId);
      setShowNewChatPicker(false);
    }
  }, [initialPartnerId]);

  useEffect(() => {
    if (activePartnerId) {
      void loadConversation(activePartnerId);
    }
  }, [activePartnerId, loadConversation]);

  // Handle real-time SSE incoming messages (Express backend)
  useEffect(() => {
    if (!incomingMessage) return;
    const isRelevant =
      incomingMessage.sender_id === activePartnerId || incomingMessage.receiver_id === activePartnerId;
    if (isRelevant) {
      setMessages((prev) => (prev.some((m) => m.id === incomingMessage.id) ? prev : [...prev, incomingMessage]));
    }
    void loadThreads();
  }, [incomingMessage, activePartnerId, loadThreads]);

  // Subscribe to Supabase Realtime messages when active in Supabase mode
  useEffect(() => {
    if (transportMode !== 'supabase' || !supabase || !currentUser) return;
    const client = supabase;
    const channel = client
      .channel(`chat_${currentUser.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const row = payload.new as Record<string, unknown>;
        const msg: ChatMessage = {
          id: String(row.id),
          sender_id: String(row.sender_id),
          receiver_id: String(row.receiver_id),
          content: String(row.content || ''),
          is_read: Boolean(row.is_read),
          created_at: String(row.created_at || new Date().toISOString()),
        };
        if (
          (msg.sender_id === activePartnerId && msg.receiver_id === currentUser.id) ||
          (msg.sender_id === currentUser.id && msg.receiver_id === activePartnerId)
        ) {
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
      })
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [transportMode, currentUser, activePartnerId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activePartnerId || !draft.trim() || sending) return;
    setSending(true);
    const text = draft.trim();
    setDraft('');

    const sendLocalWithReply = () => {
      if (partner) cachePartnerHint(partner);
      const userMsg = appendLocalMessage(activeUserId, activePartnerId, activeUserId, activePartnerId, text);
      setMessages((prev) => [...prev, userMsg]);
      void loadThreads();

      // Provide a helpful immediate response in local/showcase mode when no remote backend peer is online
      if (partner) {
        setPartnerTyping(true);
        if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = window.setTimeout(() => {
          const replyText = generateContextualReply(partner, text);
          const replyMsg = appendLocalMessage(activeUserId, activePartnerId, activePartnerId, activeUserId, replyText);
          setMessages((prev) => [...prev, replyMsg]);
          setPartnerTyping(false);
          void loadThreads();
        }, 650);
      }
    };

    try {
      if (transportMode === 'api' && hasApiAuth) {
        const res = await apiFetch<{ message: ChatMessage }>('/api/messages', {
          method: 'POST',
          body: JSON.stringify({ receiver_id: activePartnerId, content: text }),
        });
        setMessages((prev) => [...prev, res.message]);
        void loadThreads();
      } else if (transportMode === 'supabase' && currentUser) {
        const supaMsg = await trySendSupabaseMessage(currentUser.id, activePartnerId, text);
        if (supaMsg) {
          setMessages((prev) => [...prev, supaMsg]);
        } else {
          sendLocalWithReply();
        }
      } else {
        sendLocalWithReply();
      }
    } catch {
      sendLocalWithReply();
    } finally {
      setSending(false);
    }
  }

  function handleSelectContact(contact: PartnerSummary) {
    cachePartnerHint(contact);
    setPartner(contact);
    setActivePartnerId(contact.id);
    setShowNewChatPicker(false);
  }

  const availableContactsForNewChat = useMemo(
    () => contacts.filter((c) => c.id !== activeUserId),
    [contacts, activeUserId]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">الرسائل المباشرة</h1>
          <p className="text-sm text-[#77766C] mt-1">تواصل فوري ومباشر مع أصحاب العمل والخبراء المهنيين</p>
        </div>

        {!currentUser && (
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[40px] px-4 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/70 hover:border-[#173D32] text-xs font-semibold text-[#173D32] self-start transition-colors"
          >
            تسجيل الدخول لمزامنة المحادثات مع حسابك
          </button>
        )}
      </div>

      <div className="darb-card rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px] max-h-[72vh]">
        {/* Threads Column */}
        <aside
          className={`lg:col-span-4 border-l border-[#E5DED1] bg-white overflow-y-auto ${
            activePartnerId ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="p-4 border-b border-[#E5DED1] bg-[#EEE8DC]/45 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#102C25]">المحادثات</h2>
            <button
              type="button"
              onClick={() => setShowNewChatPicker((v) => !v)}
              className="min-h-[34px] px-3 rounded-lg bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
            >
              {showNewChatPicker ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showNewChatPicker ? 'إغلاق' : 'محادثة جديدة'}</span>
            </button>
          </div>

          {showNewChatPicker ? (
            <div className="p-3 space-y-2 bg-[#F7F4ED]/60">
              <p className="text-xs font-semibold text-[#4B3428] px-1">اختر خبيراً أو صاحب عمل لبدء المراسلة:</p>
              <div className="space-y-1.5">
                {availableContactsForNewChat.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectContact(c)}
                    className="w-full text-right p-3 rounded-xl bg-white border border-[#E5DED1] hover:border-[#173D32] flex items-center gap-3 transition-colors"
                  >
                    {c.avatar_url ? (
                      <img
                        src={c.avatar_url}
                        alt={c.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#E5DED1]"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[#EEE8DC] text-[#173D32] flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#102C25] truncate">{c.name}</p>
                      <p className="text-[11px] text-[#79543B] truncate">
                        {ROLE_LABELS[c.role]} · {c.governorate}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : loadingThreads ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-[#EEE8DC]/60 animate-pulse" />
              ))}
            </div>
          ) : threads.length === 0 ? (
            <div className="p-5 space-y-4">
              <div className="text-center space-y-1.5 py-2">
                <div className="w-11 h-11 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mx-auto">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-[#102C25]">ابدأ محادثتك الأولى</p>
                <p className="text-xs text-[#77766C]">اختر خبيراً أو شركة من القائمة أدناه للتواصل المباشر:</p>
              </div>
              <div className="space-y-1.5">
                {availableContactsForNewChat.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectContact(c)}
                    className={`w-full text-right p-3 rounded-xl border flex items-center gap-3 transition-colors ${
                      activePartnerId === c.id
                        ? 'bg-[#EEE8DC]/80 border-[#173D32]'
                        : 'bg-[#F7F4ED]/60 border-[#E5DED1] hover:border-[#79543B]'
                    }`}
                  >
                    {c.avatar_url ? (
                      <img
                        src={c.avatar_url}
                        alt={c.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#E5DED1]"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-[#EEE8DC] text-[#173D32] flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#102C25] truncate">{c.name}</p>
                      <p className="text-[11px] text-[#77766C] truncate">{ROLE_LABELS[c.role]}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#EEE8DC]">
              {threads.map((t) => {
                const isSelected = t.partner_id === activePartnerId;
                return (
                  <button
                    key={t.partner_id}
                    type="button"
                    onClick={() => setActivePartnerId(t.partner_id)}
                    className={`w-full text-right p-4 flex items-start gap-3 transition-colors ${
                      isSelected ? 'bg-[#EEE8DC]/75' : 'hover:bg-[#EEE8DC]/35'
                    }`}
                  >
                    {t.partner_avatar ? (
                      <img
                        src={t.partner_avatar}
                        alt={t.partner_name}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#E5DED1]"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#EEE8DC] text-[#173D32] flex items-center justify-center shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#102C25] truncate">{t.partner_name}</span>
                        <span className="text-[11px] text-[#77766C] shrink-0">
                          {formatRelativeTimeAr(t.last_message_at)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#79543B] font-medium truncate mt-0.5">
                        {ROLE_LABELS[t.partner_role]}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-xs text-[#252D27] truncate">{t.last_message}</p>
                        {t.unread_count > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#173D32] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                            {t.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Active Chat Pane */}
        <section className={`lg:col-span-8 flex flex-col ${activePartnerId ? 'flex' : 'hidden lg:flex'}`}>
          {partner ? (
            <>
              <div className="p-4 border-b border-[#285746] flex items-center gap-3 bg-[#102C25] text-white">
                <button
                  type="button"
                  onClick={() => setActivePartnerId(null)}
                  className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#D8C3A5] hover:bg-[#173D32] hover:text-white transition-colors"
                  aria-label="العودة للمحادثات"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
                {partner.avatar_url ? (
                  <img
                    src={partner.avatar_url}
                    alt={partner.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover border border-[#285746]"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-[#173D32] text-[#D8C3A5] flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-white truncate">{partner.name}</h3>
                    {partner.verified && <ShieldCheck className="w-3.5 h-3.5 text-[#B69A68]" />}
                  </div>
                  <p className="text-xs text-[#D8C3A5] truncate">
                    {ROLE_LABELS[partner.role]} · {partner.governorate}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F7F4ED]">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <p className="text-sm font-semibold text-[#102C25]">
                      ابدأ المحادثة مع {partner.name} بإرسال رسالة الآن
                    </p>
                    <p className="text-xs text-[#77766C] max-w-sm">
                      {partner.title || 'يمكنك الاستفسار عن الفرص، الاستشارات المهنية، أو الكورسات التدريبية.'}
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_id === activeUserId;
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-start' : 'justify-end'}`}>
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-[0_1px_4px_rgba(16,44,37,0.05)] ${
                            isMine
                              ? 'bg-[#173D32] text-white rounded-br-sm'
                              : 'bg-white border border-[#E5DED1] text-[#252D27] rounded-bl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-line">{m.content}</p>
                          <p
                            className={`text-[10px] mt-1 font-mono-num ${
                              isMine ? 'text-[#D8C3A5]' : 'text-[#77766C]'
                            }`}
                          >
                            {formatTimeShortAr(m.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                {partnerTyping && (
                  <div className="flex justify-end">
                    <div className="px-4 py-2 rounded-2xl bg-white border border-[#E5DED1] text-xs text-[#77766C]">
                      يكتب {partner.name}...
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-[#E5DED1] bg-white flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`اكتب رسالتك إلى ${partner.name}...`}
                  className="flex-1 h-11 px-4 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] placeholder:text-[#77766C] focus:outline-none focus:border-[#173D32] transition-colors"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="min-h-[44px] px-4 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">إرسال</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#F7F4ED]/50">
              <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mb-3">
                <MessageSquare className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#102C25]">اختر محادثة للعرض أو ابدأ محادثة جديدة</p>
              <p className="text-xs text-[#77766C] mt-1">ستظهر جميع الرسائل المباشرة مع الخبراء وأصحاب العمل هنا.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
