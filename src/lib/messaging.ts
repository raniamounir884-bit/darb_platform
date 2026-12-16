import {
  fetchAllProfilesFromSupabase,
  fetchConversationFromSupabase,
  fetchThreadsFromSupabase,
  sendMessageInSupabase,
} from './supabase';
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

// In-memory directory populated strictly from live Supabase public.profiles and active UI selections
const memoryPartnerCache = new Map<string, PartnerSummary>();

export function cachePartnerHint(partner: PartnerSummary): void {
  if (!partner?.id) return;
  memoryPartnerCache.set(partner.id, partner);
}

export function getCachedContacts(): PartnerSummary[] {
  return Array.from(memoryPartnerCache.values());
}

export async function refreshContactsFromSupabase(): Promise<PartnerSummary[]> {
  const profiles = await fetchAllProfilesFromSupabase();
  for (const p of profiles) {
    cachePartnerHint({
      id: p.id,
      name: p.name,
      role: p.role,
      title: p.title || p.specialty,
      avatar_url: p.avatar_url,
      verified: p.verified,
      governorate: p.governorate,
    });
  }
  return getCachedContacts();
}

export function resolvePartnerSummary(
  partnerId: string,
  hint?: PartnerSummary | null
): PartnerSummary | null {
  if (hint && hint.id === partnerId) {
    cachePartnerHint(hint);
    return hint;
  }

  const all = getCachedContacts();
  const match = all.find(
    (p) => p.id === partnerId || p.name.trim().toLowerCase() === partnerId.trim().toLowerCase()
  );
  if (match) return match;

  if (!partnerId) return null;
  return {
    id: partnerId,
    name: partnerId.startsWith('usr_') || partnerId.startsWith('supa_') ? 'مستخدم منصة درب' : partnerId,
    role: 'expert',
    title: 'عضو في منصة درب المهنية',
    avatar_url: '',
    verified: false,
    governorate: 'العراق',
  };
}

export async function loadSupabaseThreadsForUser(
  myAliases: string[]
): Promise<MessageThread[]> {
  const contacts = await refreshContactsFromSupabase();
  return fetchThreadsFromSupabase(myAliases, contacts);
}

export async function loadSupabaseConversationForUser(
  myAliases: string[],
  partnerAliases: string[]
): Promise<ChatMessage[]> {
  return fetchConversationFromSupabase(myAliases, partnerAliases);
}

export async function postSupabaseMessageForUser(input: {
  sender_name: string;
  recipient_name: string;
  body: string;
}): Promise<ChatMessage> {
  return sendMessageInSupabase(input);
}
