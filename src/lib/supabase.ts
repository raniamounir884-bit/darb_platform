import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { JobListing, UserProfile, WorkType } from '../types';

const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    /^https?:\/\//i.test(supabaseUrl) &&
    !supabaseUrl.includes('MY_SUPABASE') &&
    !supabaseAnonKey.includes('MY_SUPABASE')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

function parseStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // fall through to delimiter split
      }
    }
    return trimmed
      .split(/[\n,،·]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function toSafeNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const cleaned = Number(val.replace(/,/g, '').trim());
    if (Number.isFinite(cleaned)) return cleaned;
  }
  return fallback;
}

function normalizeWorkType(val: unknown): WorkType {
  const s = String(val || '').trim();
  if (s === 'دوام كامل' || s === 'دوام جزئي' || s === 'عن بُعد' || s === 'تدريب') {
    return s;
  }
  const lower = s.toLowerCase();
  if (lower.includes('remote') || lower.includes('بعد')) return 'عن بُعد';
  if (lower.includes('part') || lower.includes('جزئي')) return 'دوام جزئي';
  if (lower.includes('intern') || lower.includes('تدريب')) return 'تدريب';
  return 'دوام كامل';
}

export function normalizeSupabaseExpert(row: Record<string, unknown>, index: number): UserProfile {
  const ratingRaw = toSafeNumber(row.rating, 4.9);
  const rating = Math.min(5, Math.max(0, ratingRaw));
  const verified = row.verified !== undefined ? Boolean(row.verified) : true;
  const verificationStatus =
    typeof row.verification_status === 'string' &&
    ['none', 'pending', 'approved', 'rejected'].includes(row.verification_status)
      ? (row.verification_status as UserProfile['verification_status'])
      : verified
        ? 'approved'
        : 'none';

  return {
    id: String(row.id ?? `supa_expert_${index}`),
    name: String(row.name ?? row.full_name ?? 'خبير مهني'),
    email: String(row.email ?? ''),
    role: 'expert',
    governorate: String(row.governorate ?? row.city ?? row.location ?? 'بغداد'),
    phone: String(row.phone ?? ''),
    title: String(row.title ?? row.role_title ?? row.headline ?? row.position ?? 'مستشار مهني'),
    bio: String(row.bio ?? row.about ?? row.summary ?? row.description ?? ''),
    avatar_url: String(row.avatar_url ?? row.image_url ?? row.photo_url ?? row.avatar ?? ''),
    skills: parseStringArray(row.skills ?? row.skills_json ?? row.tags),
    experience: Array.isArray(row.experience) ? row.experience : [],
    education: Array.isArray(row.education) ? row.education : [],
    cv_file_id: String(row.cv_file_id ?? ''),
    cv_filename: String(row.cv_filename ?? ''),
    company_name: String(row.company_name ?? ''),
    company_sector: String(row.company_sector ?? ''),
    consultation_fee_iqd: toSafeNumber(
      row.course_fee_iqd ??
        row.consultation_fee_iqd ??
        row.fee_iqd ??
        row.consultation_fee ??
        row.fee ??
        row.price,
      50000
    ),
    specialty: String(row.specialty ?? row.category ?? row.field ?? 'الموارد البشرية والإدارة'),
    years_experience: toSafeNumber(row.years_experience ?? row.experience_years ?? row.years, 5),
    rating,
    verified,
    verification_status: verificationStatus,
    verification_note: String(row.verification_note ?? ''),
    is_suspended: Boolean(row.is_suspended),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function normalizeSupabaseJob(row: Record<string, unknown>, index: number): JobListing {
  const minSal = toSafeNumber(row.salary_min_iqd ?? row.salary_min ?? row.min_salary ?? row.salary, 0);
  const maxSal = Math.max(
    minSal,
    toSafeNumber(row.salary_max_iqd ?? row.salary_max ?? row.max_salary, minSal)
  );
  const rawStatus = String(row.status ?? 'active').trim().toLowerCase();
  const status: JobListing['status'] =
    rawStatus === 'closed' || rawStatus === 'pending' ? rawStatus : 'active';

  return {
    id: String(row.id ?? `supa_job_${index}`),
    employer_id: String(row.employer_id ?? 'supa_employer'),
    title: String(row.title ?? row.job_title ?? 'فرصة عمل'),
    company_name: String(row.company_name ?? row.company ?? row.employer_name ?? 'مؤسسة عراقية'),
    company_verified: row.company_verified !== undefined ? Boolean(row.company_verified) : Boolean(row.verified ?? true),
    governorate: String(row.governorate ?? row.city ?? row.location ?? 'بغداد'),
    work_type: normalizeWorkType(row.work_type ?? row.job_type ?? row.employment_type ?? row.type),
    category: String(row.category ?? row.specialty ?? row.sector ?? 'تقنية المعلومات والبرمجة'),
    salary_min_iqd: minSal,
    salary_max_iqd: maxSal,
    description: String(row.description ?? row.details ?? row.summary ?? ''),
    requirements: parseStringArray(row.requirements ?? row.requirements_json),
    benefits: parseStringArray(row.benefits ?? row.benefits_json),
    status,
    created_at: String(row.created_at ?? new Date().toISOString()),
    is_saved: false,
    has_applied: false,
    applicants_count: toSafeNumber(row.applicants_count, 0),
  };
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

export async function fetchLiveExpertsFromSupabase(): Promise<UserProfile[]> {
  if (!supabase) {
    throw new Error('Supabase environment variables are not configured.');
  }

  let { data, error } = await supabase.from('experts').select('*');

  if (error && isMissingTableError(error)) {
    const fallbackProfiles = await supabase.from('profiles').select('*').eq('role', 'expert');
    data = fallbackProfiles.data;
    error = fallbackProfiles.error;
  }

  if (error) {
    throw new Error(error.message || 'Failed to fetch experts from Supabase.');
  }

  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows
    .filter((r) => r.is_suspended !== true)
    .map(normalizeSupabaseExpert)
    .sort((a, b) => {
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      if (a.rating !== b.rating) return b.rating - a.rating;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
}

export async function fetchLiveJobsFromSupabase(): Promise<JobListing[]> {
  if (!supabase) {
    throw new Error('Supabase environment variables are not configured.');
  }

  const { data, error } = await supabase.from('jobs').select('*');

  if (error) {
    throw new Error(error.message || 'Failed to fetch jobs from Supabase.');
  }

  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows
    .filter((r) => {
      const s = String(r.status ?? '').trim().toLowerCase();
      return s !== 'closed' && s !== 'rejected' && s !== 'archived' && s !== 'draft';
    })
    .map(normalizeSupabaseJob)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function subscribeToSupabaseTable(table: 'experts' | 'jobs', onChange: () => void): () => void {
  if (!supabase) return () => {};
  const client = supabase;
  const channel = client
    .channel(`live_${table}_${Math.random().toString(36).slice(2, 8)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
      onChange();
    })
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
