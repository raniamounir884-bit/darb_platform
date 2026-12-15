import {
  fetchAllProfilesFromSupabase,
  fetchConversationFromSupabase,
  fetchLiveExpertsFromSupabase,
  fetchLiveJobsFromSupabase,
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

// In-memory directory populated strictly from live Supabase queries and active UI selections
const memoryPartnerCache = new Map<string, PartnerSummary>();

export function cachePartnerHint(partner: PartnerSummary): void {
  if (!partner?.id) return;
  memoryPartnerCache.set(partner.id, partner);
}

export function getCachedContacts(): PartnerSummary[] {
  return Array.from(memoryPartnerCache.values());
}

export async function refreshContactsFromSupabase(): Promise<PartnerSummary[]> {
  const [profilesRes, expertsRes, jobsRes] = await Promise.allSettled([
    fetchAllProfilesFromSupabase(),
    fetchLiveExpertsFromSupabase(),
    fetchLiveJobsFromSupabase(),
  ]);

  let anySucceeded = false;
  let firstError: string | null = null;

  if (profilesRes.status === 'fulfilled') {
    anySucceeded = true;
    for (const p of profilesRes.value) {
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
  } else if (profilesRes.reason instanceof Error) {
    firstError = profilesRes.reason.message;
  }

  if (expertsRes.status === 'fulfilled') {
    anySucceeded = true;
    for (const exp of expertsRes.value) {
      cachePartnerHint({
        id: exp.id,
        name: exp.name,
        role: 'expert',
        title: exp.title,
        avatar_url: exp.avatar_url,
        verified: exp.verified,
        governorate: exp.governorate,
      });
    }
  } else if (!firstError && expertsRes.reason instanceof Error) {
    firstError = expertsRes.reason.message;
  }

  if (jobsRes.status === 'fulfilled') {
    anySucceeded = true;
    for (const job of jobsRes.value) {
      if (!memoryPartnerCache.has(job.employer_id)) {
        cachePartnerHint({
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
  } else if (!firstError && jobsRes.reason instanceof Error) {
    firstError = jobsRes.reason.message;
  }

  if (!anySucceeded && firstError) {
    throw new Error(firstError);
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
