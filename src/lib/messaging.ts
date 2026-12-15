import { DEMO_EXPERTS, DEMO_JOBS } from './demoData';
import { isSupabaseConfigured, supabase } from './supabase';
import type { ChatMessage, MessageThread, UserRole } from '../types';

export interface PartnerSummary {
  id: string;
  name: string;
  role: UserRole;
  title: string;
  avatar_url: string;
  verified: boolean;
  governorate: string;
}

const PARTNER_CACHE_KEY = 'darb_chat_partners_v1';

function getMessagesStorageKey(ownerId: string): string {
  return `darb_chat_messages_v1_${ownerId || 'guest_visitor'}`;
}

export function cachePartnerHint(partner: PartnerSummary): void {
  if (!partner?.id) return;
  try {
    const raw = localStorage.getItem(PARTNER_CACHE_KEY);
    const map: Record<string, PartnerSummary> = raw ? JSON.parse(raw) : {};
    map[partner.id] = partner;
    localStorage.setItem(PARTNER_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getBuiltInPartners(): PartnerSummary[] {
  const expertPartners: PartnerSummary[] = DEMO_EXPERTS.map((exp) => ({
    id: exp.id,
    name: exp.name,
    role: 'expert',
    title: exp.title,
    avatar_url: exp.avatar_url,
    verified: exp.verified,
    governorate: exp.governorate,
  }));

  const employerMap = new Map<string, PartnerSummary>();
  for (const job of DEMO_JOBS) {
    if (!employerMap.has(job.employer_id)) {
      employerMap.set(job.employer_id, {
        id: job.employer_id,
        name: job.company_name,
        role: 'employer',
        title: `صاحب عمل · ${job.category}`,
        avatar_url: '',
        verified: Boolean(job.company_verified),
        governorate: job.governorate,
      });
    }
  }

  return [...expertPartners, ...Array.from(employerMap.values())];
}

export function getAllAvailableContacts(): PartnerSummary[] {
  const byId = new Map<string, PartnerSummary>();
  for (const p of getBuiltInPartners()) {
    byId.set(p.id, p);
  }
  try {
    const raw = localStorage.getItem(PARTNER_CACHE_KEY);
    if (raw) {
      const cached: Record<string, PartnerSummary> = JSON.parse(raw);
      for (const [id, p] of Object.entries(cached)) {
        if (p && p.id && p.name) {
          byId.set(id, p);
        }
      }
    }
  } catch {
    // ignore
  }
  return Array.from(byId.values());
}

export function resolvePartnerSummary(
  partnerId: string,
  hint?: PartnerSummary | null
): PartnerSummary | null {
  if (hint && hint.id === partnerId) {
    cachePartnerHint(hint);
    return hint;
  }

  const all = getAllAvailableContacts();
  const match = all.find((p) => p.id === partnerId);
  if (match) return match;

  if (!partnerId) return null;
  return {
    id: partnerId,
    name: 'مستخدم منصة درب',
    role: 'expert',
    title: 'عضو في منصة درب المهنية',
    avatar_url: '',
    verified: false,
    governorate: 'العراق',
  };
}

function readLocalStore(ownerId: string): Record<string, ChatMessage[]> {
  try {
    const raw = localStorage.getItem(getMessagesStorageKey(ownerId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ChatMessage[]>) : {};
  } catch {
    return {};
  }
}

function writeLocalStore(ownerId: string, store: Record<string, ChatMessage[]>): void {
  try {
    localStorage.setItem(getMessagesStorageKey(ownerId), JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function getLocalThreads(ownerId: string): MessageThread[] {
  const store = readLocalStore(ownerId);
  const contacts = getAllAvailableContacts();
  const contactsMap = new Map(contacts.map((c) => [c.id, c]));
  const threads: MessageThread[] = [];

  for (const [partnerId, msgs] of Object.entries(store)) {
    if (!Array.isArray(msgs) || msgs.length === 0) continue;
    const sorted = [...msgs].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    const last = sorted[sorted.length - 1];
    const partner = contactsMap.get(partnerId) || resolvePartnerSummary(partnerId);
    if (!partner) continue;

    const unreadCount = sorted.filter((m) => m.receiver_id === ownerId && !m.is_read).length;
    threads.push({
      partner_id: partner.id,
      partner_name: partner.name,
      partner_role: partner.role,
      partner_title: partner.title,
      partner_avatar: partner.avatar_url,
      partner_verified: partner.verified,
      last_message: last.content,
      last_message_at: last.created_at,
      unread_count: unreadCount,
    });
  }

  return threads.sort(
    (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  );
}

export function getLocalMessages(ownerId: string, partnerId: string): ChatMessage[] {
  const store = readLocalStore(ownerId);
  const list = Array.isArray(store[partnerId]) ? store[partnerId] : [];
  let changed = false;
  const marked = list.map((m) => {
    if (m.receiver_id === ownerId && !m.is_read) {
      changed = true;
      return { ...m, is_read: true };
    }
    return m;
  });
  if (changed) {
    store[partnerId] = marked;
    writeLocalStore(ownerId, store);
  }
  return [...marked].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

export function appendLocalMessage(
  ownerId: string,
  partnerId: string,
  senderId: string,
  receiverId: string,
  content: string
): ChatMessage {
  const store = readLocalStore(ownerId);
  const existing = Array.isArray(store[partnerId]) ? store[partnerId] : [];
  const msg: ChatMessage = {
    id: `local_msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender_id: senderId,
    receiver_id: receiverId,
    content: content.trim(),
    is_read: senderId === ownerId,
    created_at: new Date().toISOString(),
  };
  store[partnerId] = [...existing, msg];
  writeLocalStore(ownerId, store);
  return msg;
}

export function generateContextualReply(partner: PartnerSummary, userText: string): string {
  const text = userText.trim();
  if (partner.role === 'employer') {
    if (text.includes('راتب') || text.includes('دوام')) {
      return `أهلاً بك في ${partner.name}. تفاصيل الراتب وساعات العمل موضحة في بطاقة الوظيفة، كما يسعدنا مناقشة التفاصيل خلال المقابلة بعد استلام طلب التقديم.`;
    }
    return `مرحباً بك في ${partner.name}! وصلتنا رسالتك بنجاح. يمكنك التقديم مباشرة عبر زر "تقديم الآن" وإرفاق سيرتك الذاتية وسيتواصل معك فريق التوظيف قريباً.`;
  }

  if (partner.role === 'expert') {
    if (text.includes('سيرة') || text.includes('cv') || text.includes('استشارة')) {
      return `أهلاً بك! يسعدني مساعدتك في مراجعة السيرة الذاتية وبناء خطتك المهنية. يمكنك حجز موعد استشارة مباشرة من صفحة الخبراء أو مشاركة استفسارك هنا.`;
    }
    if (text.includes('كورس') || text.includes('دورة') || text.includes('تدريب')) {
      return `مرحباً! يمكنك التسجيل في الكورس التدريبي عبر زر "تسجيل في الكورس" في بطاقتي، وإخباري بمستواك الحالي هنا لنجهز لك الخطة الأنسب.`;
    }
    return `أهلاً بك، معك ${partner.name}. شكراً لتواصلك معي عبر منصة درب! اكتب لي تفاصيل هدفك المهني أو تساؤلك وسأرد عليك بكل سرور.`;
  }

  return `شكراً لتواصلك مع ${partner.name} عبر منصة درب. تم استلام رسالتك وسيتم الرد عليك قريباً.`;
}

export async function tryFetchSupabaseMessages(
  myId: string,
  partnerId: string
): Promise<ChatMessage[] | null> {
  if (!isSupabaseConfigured || !supabase || !myId || myId === 'guest_visitor') return null;
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${myId},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${myId})`)
      .order('created_at', { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return data.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      sender_id: String(r.sender_id),
      receiver_id: String(r.receiver_id),
      content: String(r.content || ''),
      is_read: Boolean(r.is_read),
      created_at: String(r.created_at || new Date().toISOString()),
    }));
  } catch {
    return null;
  }
}

export async function trySendSupabaseMessage(
  myId: string,
  partnerId: string,
  content: string
): Promise<ChatMessage | null> {
  if (!isSupabaseConfigured || !supabase || !myId || myId === 'guest_visitor') return null;
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        sender_id: myId,
        receiver_id: partnerId,
        content: content.trim(),
      })
      .select()
      .single();
    if (error || !data) return null;
    return {
      id: String(data.id),
      sender_id: String(data.sender_id),
      receiver_id: String(data.receiver_id),
      content: String(data.content),
      is_read: Boolean(data.is_read),
      created_at: String(data.created_at || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}
