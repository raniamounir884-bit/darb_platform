import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ApplicationStatus,
  ChatMessage,
  Consultation,
  JobApplication,
  JobListing,
  MessageThread,
  UserProfile,
  UserRole,
  WorkType,
} from '../types';

export const DEFAULT_SUPABASE_URL = 'https://vdimekmfwnqmlbrqstug.supabase.co';

export function sanitizeSupabaseUrl(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return DEFAULT_SUPABASE_URL;

  // Handle Markdown link syntax: [label](https://...)
  const mdMatch = str.match(/\]\((https?:\/\/[^)\s]+)\)/i);
  let candidate = mdMatch ? mdMatch[1] : str;

  // Remove surrounding quotes, brackets, parentheses, angle brackets, and whitespace
  candidate = candidate
    .trim()
    .replace(/^[\s"'`[\]()<>]+|[\s"'`[\]()<>]+$/g, '')
    .trim();

  if (!/^https?:\/\//i.test(candidate)) {
    const urlMatch = candidate.match(/https?:\/\/[^\s"'`[\]()<>]+/i);
    if (urlMatch) {
      candidate = urlMatch[0];
    }
  }

  candidate = candidate.replace(/\/+$/, '');

  if (!candidate || candidate.includes('MY_SUPABASE')) {
    return DEFAULT_SUPABASE_URL;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to default URL
  }

  console.warn(
    '[DARB Supabase] Invalid VITE_SUPABASE_URL value detected; using fallback URL:',
    DEFAULT_SUPABASE_URL
  );
  return DEFAULT_SUPABASE_URL;
}

export function sanitizeSupabaseKey(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/^[\s"'`[\]()<>]+|[\s"'`[\]()<>]+$/g, '')
    .trim();
}

const supabaseUrl = sanitizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = sanitizeSupabaseKey(import.meta.env.VITE_SUPABASE_ANON_KEY);

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    /^https?:\/\//i.test(supabaseUrl) &&
    !supabaseAnonKey.includes('MY_SUPABASE') &&
    !supabaseAnonKey.includes('your_key_here') &&
    !supabaseAnonKey.includes('الصقي') &&
    !supabaseAnonKey.endsWith('...')
);

export function getSupabaseConfigError(): string | null {
  if (isSupabaseConfigured && supabase) return null;
  const errMsg =
    'مفتاح Supabase (VITE_SUPABASE_ANON_KEY) غير مضبوط أو يحتوي على قيمة تجريبية. يرجى إضافته في Vercel Environment Variables ثم إعادة النشر.';
  console.error('[DARB Supabase Config Error]', {
    supabaseUrl,
    hasAnonKey: Boolean(supabaseAnonKey),
    message: errMsg,
  });
  return errMsg;
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

function requireSupabase(): SupabaseClient {
  const configError = getSupabaseConfigError();
  if (configError || !supabase) {
    throw new Error(configError || 'تعذر تهيئة اتصال Supabase.');
  }
  return supabase;
}

function logAndThrowSupabaseError(
  table: string,
  operation: string,
  error: { code?: string; message?: string; details?: string; hint?: string } | null,
  arabicPrefix: string
): never {
  console.error(`[DARB Supabase Error] ${table}.${operation}:`, {
    code: error?.code,
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
  });
  const detail = error?.message || 'خطأ غير معروف في قاعدة البيانات';
  throw new Error(`${arabicPrefix}: ${detail}`);
}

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

function normalizeRole(val: unknown): UserRole {
  const r = String(val || '').trim().toLowerCase();
  if (r === 'expert' || r === 'خبير' || r === 'خبير مهني') return 'expert';
  if (r === 'employer' || r === 'صاحب عمل' || r === 'شركة') return 'employer';
  if (r === 'admin' || r === 'مدير') return 'admin';
  return 'job_seeker';
}

function isColumnSchemaError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    code === '22P02' ||
    msg.includes('column') ||
    msg.includes('schema cache') ||
    msg.includes('invalid input syntax')
  );
}

export function normalizeSupabaseProfile(row: Record<string, unknown>, index = 0): UserProfile {
  const role = normalizeRole(row.role);
  const verified = row.verified !== undefined ? Boolean(row.verified) : role === 'expert';
  const verificationStatus =
    typeof row.verification_status === 'string' &&
    ['none', 'pending', 'approved', 'rejected'].includes(row.verification_status)
      ? (row.verification_status as UserProfile['verification_status'])
      : verified
        ? 'approved'
        : 'none';

  return {
    id: String(row.id ?? row.email ?? `supa_profile_${index}`),
    name: String(row.full_name ?? row.name ?? 'مستخدم منصة درب'),
    email: String(row.email ?? ''),
    role,
    governorate: String(row.governorate ?? row.city ?? row.location ?? 'بغداد'),
    phone: String(row.phone ?? ''),
    title: String(row.title ?? row.role_title ?? row.headline ?? row.specialty ?? ''),
    bio: String(row.bio ?? row.about ?? row.summary ?? ''),
    avatar_url: String(row.avatar_url ?? row.image_url ?? row.photo_url ?? ''),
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
        row.fee,
      40000
    ),
    specialty: String(row.specialty ?? row.category ?? 'الموارد البشرية والإدارة'),
    years_experience: toSafeNumber(row.years_experience ?? row.experience_years ?? row.years, 0),
    rating: Math.min(5, Math.max(0, toSafeNumber(row.rating, 4.9))),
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
    employer_id: String(row.employer_id ?? row.company_name ?? 'supa_employer'),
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

// ============================================================================
// Platform Overview & Stats directly from public.profiles, public.bookings, public.message
// ============================================================================

export interface PlatformStatsSnapshot {
  profilesCount: number;
  expertsCount: number;
  employersCount: number;
  bookingsCount: number;
  messagesCount: number;
  featuredExperts: UserProfile[];
  recentBookings: Consultation[];
}

export async function fetchPlatformStatsFromSupabase(): Promise<PlatformStatsSnapshot> {
  const client = requireSupabase();

  const [profilesRes, bookingsRes, messagesRes] = await Promise.all([
    client.from('profiles').select('*'),
    client.from('bookings').select('*'),
    client.from('message').select('*'),
  ]);

  if (profilesRes.error) {
    logAndThrowSupabaseError('profiles', 'select', profilesRes.error, 'فشل قراءة جدول profiles من Supabase');
  }
  if (bookingsRes.error) {
    logAndThrowSupabaseError('bookings', 'select', bookingsRes.error, 'فشل قراءة جدول bookings من Supabase');
  }
  if (messagesRes.error) {
    logAndThrowSupabaseError('message', 'select', messagesRes.error, 'فشل قراءة جدول message من Supabase');
  }

  const profileRows = Array.isArray(profilesRes.data) ? (profilesRes.data as Record<string, unknown>[]) : [];
  const bookingRows = Array.isArray(bookingsRes.data) ? (bookingsRes.data as Record<string, unknown>[]) : [];
  const messageRows = Array.isArray(messagesRes.data) ? (messagesRes.data as Record<string, unknown>[]) : [];

  const normalizedProfiles = profileRows
    .filter((r) => r.is_suspended !== true)
    .map((r, idx) => normalizeSupabaseProfile(r, idx));

  const expertProfiles = normalizedProfiles.filter((p) => p.role === 'expert');
  const employerProfiles = normalizedProfiles.filter((p) => p.role === 'employer');

  const recentBookings = bookingRows
    .map((r, idx) => normalizeSupabaseBooking(r, idx))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);

  return {
    profilesCount: normalizedProfiles.length,
    expertsCount: expertProfiles.length,
    employersCount: employerProfiles.length,
    bookingsCount: bookingRows.length,
    messagesCount: messageRows.length,
    featuredExperts: expertProfiles.slice(0, 6),
    recentBookings,
  };
}

// ============================================================================
// Experts (sourced directly from public.profiles where role = 'expert')
// ============================================================================

export async function fetchLiveExpertsFromSupabase(): Promise<UserProfile[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('profiles').select('*');
  if (error) {
    logAndThrowSupabaseError('profiles', 'select(experts)', error, 'فشل قراءة الخبراء من جدول profiles في Supabase');
  }

  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows
    .filter((r) => r.is_suspended !== true)
    .map((r, idx) => normalizeSupabaseProfile(r, idx))
    .filter((p) => p.role === 'expert')
    .sort((a, b) => {
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      if (a.rating !== b.rating) return b.rating - a.rating;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
}

// ============================================================================
// Jobs (direct public.jobs queries when Jobs tab / Employer dashboard is opened)
// ============================================================================

export async function fetchLiveJobsFromSupabase(includeAllStatuses = false): Promise<JobListing[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('jobs').select('*');
  if (error) {
    logAndThrowSupabaseError('jobs', 'select', error, 'فشل قراءة جدول jobs من Supabase');
  }

  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows
    .filter((r) => {
      if (includeAllStatuses) return true;
      const s = String(r.status ?? '').trim().toLowerCase();
      return s !== 'closed' && s !== 'rejected' && s !== 'archived' && s !== 'draft';
    })
    .map(normalizeSupabaseJob)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function createJobInSupabase(input: {
  employer_id: string;
  title: string;
  company_name: string;
  company_verified: boolean;
  governorate: string;
  work_type: WorkType;
  category: string;
  salary_min_iqd: number;
  salary_max_iqd: number;
  description: string;
  requirements: string[];
  benefits: string[];
  status: 'active' | 'pending';
}): Promise<JobListing> {
  const client = requireSupabase();
  const corePayload = {
    title: input.title,
    company_name: input.company_name,
    governorate: input.governorate,
    work_type: input.work_type,
    category: input.category,
    salary_min_iqd: input.salary_min_iqd,
    salary_max_iqd: input.salary_max_iqd,
    description: input.description,
    status: input.status,
  };
  const extendedPayload = {
    ...corePayload,
    employer_id: input.employer_id,
    company_verified: input.company_verified,
    requirements: input.requirements,
    benefits: input.benefits,
  };

  let { data, error } = await client.from('jobs').insert(extendedPayload).select().maybeSingle();
  if (error && isColumnSchemaError(error)) {
    const retry = await client.from('jobs').insert(corePayload).select().maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    logAndThrowSupabaseError('jobs', 'insert', error, 'فشل نشر الوظيفة في Supabase');
  }

  return normalizeSupabaseJob((data as Record<string, unknown>) || extendedPayload, 0);
}

export async function updateJobStatusInSupabase(
  jobId: string,
  status: 'active' | 'pending' | 'closed'
): Promise<JobListing> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('jobs')
    .update({ status })
    .eq('id', jobId)
    .select()
    .maybeSingle();

  if (error) {
    logAndThrowSupabaseError('jobs', 'update', error, 'فشل تحديث حالة الوظيفة في Supabase');
  }
  return normalizeSupabaseJob((data as Record<string, unknown>) || { id: jobId, status }, 0);
}

export async function deleteJobInSupabase(jobId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('jobs').delete().eq('id', jobId);
  if (error) {
    logAndThrowSupabaseError('jobs', 'delete', error, 'فشل حذف الوظيفة من Supabase');
  }
}

// ============================================================================
// Profiles (public.profiles: full_name, email, role, specialty + optional columns)
// ============================================================================

export async function fetchAllProfilesFromSupabase(): Promise<UserProfile[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('profiles').select('*');
  if (error) {
    logAndThrowSupabaseError('profiles', 'select', error, 'فشل قراءة جدول profiles من Supabase');
  }
  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows.map((r, idx) => normalizeSupabaseProfile(r, idx));
}

export async function fetchProfileByEmailFromSupabase(email: string): Promise<UserProfile | null> {
  if (!email.trim()) return null;
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('email', email.trim().toLowerCase())
    .maybeSingle();
  if (error) {
    logAndThrowSupabaseError('profiles', 'selectByEmail', error, 'فشل قراءة الملف الشخصي من Supabase');
  }
  if (data) {
    return normalizeSupabaseProfile(data as Record<string, unknown>);
  }
  const { data: ilikeData, error: ilikeErr } = await client
    .from('profiles')
    .select('*')
    .ilike('email', email.trim())
    .limit(1);
  if (ilikeErr) {
    logAndThrowSupabaseError('profiles', 'ilikeEmail', ilikeErr, 'فشل قراءة الملف الشخصي من Supabase');
  }
  if (Array.isArray(ilikeData) && ilikeData[0]) {
    return normalizeSupabaseProfile(ilikeData[0] as Record<string, unknown>);
  }
  return null;
}

export async function fetchProfileByIdFromSupabase(id: string): Promise<UserProfile | null> {
  if (!id.trim()) return null;
  const client = requireSupabase();
  const { data, error } = await client.from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) {
    if (isColumnSchemaError(error)) return null;
    logAndThrowSupabaseError('profiles', 'selectById', error, 'فشل قراءة الملف الشخصي من Supabase');
  }
  if (!data) return null;
  return normalizeSupabaseProfile(data as Record<string, unknown>);
}

export async function upsertProfileInSupabase(profile: {
  id?: string;
  full_name: string;
  email: string;
  role: UserRole;
  specialty?: string;
  governorate?: string;
  phone?: string;
  title?: string;
  bio?: string;
  skills?: string[];
  company_name?: string;
  company_sector?: string;
  consultation_fee_iqd?: number;
  years_experience?: number;
  cv_file_id?: string;
  cv_filename?: string;
  verification_status?: UserProfile['verification_status'];
  verification_note?: string;
}): Promise<UserProfile> {
  const client = requireSupabase();

  const cleanEmail = profile.email.trim().toLowerCase();
  const corePayload: Record<string, unknown> = {
    full_name: profile.full_name.trim(),
    email: cleanEmail,
    role: profile.role,
    specialty: profile.specialty?.trim() || 'تقنية المعلومات والبرمجة',
  };

  const extendedPayload: Record<string, unknown> = {
    ...corePayload,
    ...(profile.governorate ? { governorate: profile.governorate } : {}),
    ...(profile.phone !== undefined ? { phone: profile.phone } : {}),
    ...(profile.title !== undefined ? { title: profile.title } : {}),
    ...(profile.bio !== undefined ? { bio: profile.bio } : {}),
    ...(profile.skills !== undefined ? { skills: profile.skills } : {}),
    ...(profile.company_name !== undefined ? { company_name: profile.company_name } : {}),
    ...(profile.company_sector !== undefined ? { company_sector: profile.company_sector } : {}),
    ...(profile.consultation_fee_iqd !== undefined
      ? { consultation_fee_iqd: profile.consultation_fee_iqd }
      : {}),
    ...(profile.years_experience !== undefined ? { years_experience: profile.years_experience } : {}),
    ...(profile.cv_file_id !== undefined ? { cv_file_id: profile.cv_file_id } : {}),
    ...(profile.cv_filename !== undefined ? { cv_filename: profile.cv_filename } : {}),
    ...(profile.verification_status !== undefined ? { verification_status: profile.verification_status } : {}),
    ...(profile.verification_note !== undefined ? { verification_note: profile.verification_note } : {}),
  };

  const existing =
    (profile.id && !profile.id.startsWith('supa_profile_')
      ? await fetchProfileByIdFromSupabase(profile.id)
      : null) || (cleanEmail ? await fetchProfileByEmailFromSupabase(cleanEmail) : null);

  if (existing) {
    let { data, error } = await client
      .from('profiles')
      .update(extendedPayload)
      .eq('id', existing.id)
      .select()
      .maybeSingle();

    if (error && isColumnSchemaError(error)) {
      const retry = await client
        .from('profiles')
        .update(corePayload)
        .eq('id', existing.id)
        .select()
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      logAndThrowSupabaseError('profiles', 'update', error, 'فشل تحديث الملف الشخصي في Supabase');
    }

    const updated = data
      ? normalizeSupabaseProfile(data as Record<string, unknown>)
      : { ...existing, name: profile.full_name, role: profile.role, specialty: String(corePayload.specialty) };

    return {
      ...existing,
      ...updated,
      governorate: profile.governorate ?? updated.governorate,
      phone: profile.phone ?? updated.phone,
      title: profile.title ?? updated.title,
      bio: profile.bio ?? updated.bio,
      skills: profile.skills ?? updated.skills,
      company_name: profile.company_name ?? updated.company_name,
      company_sector: profile.company_sector ?? updated.company_sector,
      consultation_fee_iqd: profile.consultation_fee_iqd ?? updated.consultation_fee_iqd,
      years_experience: profile.years_experience ?? updated.years_experience,
      cv_file_id: profile.cv_file_id ?? updated.cv_file_id,
      cv_filename: profile.cv_filename ?? updated.cv_filename,
    };
  }

  const insertExtended =
    profile.id && /^[0-9a-f-]{36}$/i.test(profile.id)
      ? { id: profile.id, ...extendedPayload }
      : extendedPayload;
  const insertCore =
    profile.id && /^[0-9a-f-]{36}$/i.test(profile.id) ? { id: profile.id, ...corePayload } : corePayload;

  let { data, error } = await client.from('profiles').insert(insertExtended).select().maybeSingle();
  if (error && isColumnSchemaError(error)) {
    const retry = await client.from('profiles').insert(insertCore).select().maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    logAndThrowSupabaseError('profiles', 'insert', error, 'فشل حفظ الملف الشخصي في Supabase');
  }

  if (data) {
    return normalizeSupabaseProfile(data as Record<string, unknown>);
  }

  return normalizeSupabaseProfile(insertExtended);
}

export async function updateProfileAdminFieldsInSupabase(
  userId: string,
  updates: Partial<{
    verified: boolean;
    verification_status: UserProfile['verification_status'];
    is_suspended: boolean;
  }>
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('profiles').update(updates).eq('id', userId);
  if (error) {
    logAndThrowSupabaseError('profiles', 'adminUpdate', error, 'فشل تحديث حالة الحساب في Supabase');
  }
}

// ============================================================================
// Bookings (public.bookings: user_name, target_title, booking_type, status)
// ============================================================================

export function normalizeSupabaseBooking(row: Record<string, unknown>, index = 0): Consultation {
  const bookingType = String(row.booking_type ?? '').trim().toLowerCase();
  const targetTitle = String(row.target_title ?? row.topic ?? 'استشارة مهنية');
  const userName = String(row.user_name ?? row.seeker_name ?? 'مستخدم منصة درب');
  const rawFee = row.fee_iqd;

  let feeIqd = 0;
  if (rawFee !== undefined && rawFee !== null && rawFee !== '') {
    feeIqd = toSafeNumber(rawFee, 0);
  } else if (
    bookingType === 'course' ||
    bookingType === 'paid_consultation' ||
    bookingType.includes('مدفوع') ||
    bookingType.includes('كورس')
  ) {
    feeIqd = toSafeNumber(row.amount_iqd ?? row.price, 40000);
  }

  const rawStatus = String(row.status ?? 'pending').trim().toLowerCase();
  const status: Consultation['status'] =
    rawStatus === 'confirmed' || rawStatus === 'completed' || rawStatus === 'cancelled'
      ? rawStatus
      : 'pending';

  return {
    id: String(row.id ?? `booking_${index}`),
    seeker_id: String(row.seeker_id ?? userName),
    expert_id: String(row.expert_id ?? targetTitle),
    seeker_name: userName,
    seeker_title: String(row.seeker_title ?? ''),
    expert_name: String(row.expert_name ?? targetTitle),
    expert_title: String(row.expert_title ?? (bookingType === 'course' ? 'كورس تدريبي' : 'جلسة استشارية')),
    expert_avatar: String(row.expert_avatar ?? ''),
    topic: targetTitle,
    scheduled_date: String(row.scheduled_date ?? (String(row.created_at || '').slice(0, 10) || '2026-12-22')),
    scheduled_time: String(row.scheduled_time ?? '18:00'),
    notes: String(row.notes ?? ''),
    fee_iqd: feeIqd,
    status,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function isFreeConsultationBookingRow(row: Record<string, unknown>): boolean {
  const status = String(row.status ?? 'pending').trim().toLowerCase();
  if (status === 'cancelled' || status === 'ملغي') return false;
  const bookingType = String(row.booking_type ?? '').trim().toLowerCase();
  if (
    bookingType === 'course' ||
    bookingType === 'paid_consultation' ||
    bookingType === 'job_application' ||
    bookingType.includes('paid') ||
    bookingType.includes('كورس') ||
    bookingType.includes('مدفوع') ||
    bookingType.includes('application')
  ) {
    return false;
  }
  if (row.fee_iqd !== undefined && row.fee_iqd !== null && toSafeNumber(row.fee_iqd, 0) > 0) {
    return false;
  }
  return true;
}

export async function fetchBookingsFromSupabase(userName?: string): Promise<{
  bookings: Consultation[];
  freeUsed: number;
  allRows: Record<string, unknown>[];
}> {
  const client = requireSupabase();

  let query = client.from('bookings').select('*').order('created_at', { ascending: false });
  if (userName && userName.trim()) {
    query = query.eq('user_name', userName.trim());
  }

  let { data, error } = await query;

  if (error && isColumnSchemaError(error)) {
    let fallbackQuery = client.from('bookings').select('*');
    if (userName && userName.trim()) {
      fallbackQuery = fallbackQuery.eq('user_name', userName.trim());
    }
    const retry = await fallbackQuery;
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    logAndThrowSupabaseError('bookings', 'select', error, 'فشل قراءة جدول bookings من Supabase');
  }

  const allRows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  const consultationRows = allRows.filter(
    (r) => String(r.booking_type ?? '').trim().toLowerCase() !== 'job_application'
  );
  const freeUsed = consultationRows.filter(isFreeConsultationBookingRow).length;

  return {
    bookings: consultationRows.map((r, idx) => normalizeSupabaseBooking(r, idx)),
    freeUsed,
    allRows,
  };
}

export async function fetchJobApplicationsFromSupabase(userName?: string): Promise<JobApplication[]> {
  const client = requireSupabase();
  let query = client.from('bookings').select('*').eq('booking_type', 'job_application');
  if (userName && userName.trim()) {
    query = query.eq('user_name', userName.trim());
  }
  const { data, error } = await query;
  if (error) {
    logAndThrowSupabaseError('bookings', 'select(applications)', error, 'فشل قراءة طلبات التوظيف من Supabase');
  }
  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows.map((row, idx) => {
    const rawStatus = String(row.status ?? 'pending').trim().toLowerCase();
    const status: ApplicationStatus =
      rawStatus === 'shortlisted' || rawStatus === 'accepted' || rawStatus === 'rejected'
        ? rawStatus
        : 'pending';
    return {
      id: String(row.id ?? `app_${idx}`),
      job_id: String(row.job_id ?? row.target_title ?? ''),
      job_title: String(row.target_title ?? 'فرصة عمل'),
      company_name: String(row.expert_name ?? row.company_name ?? 'مؤسسة عراقية'),
      governorate: String(row.governorate ?? 'العراق'),
      applicant_id: String(row.seeker_id ?? row.user_name ?? ''),
      applicant_name: String(row.user_name ?? 'متقدم للوظيفة'),
      cover_note: String(row.notes ?? ''),
      cv_file_id: String(row.cv_file_id ?? ''),
      cv_filename: String(row.cv_filename ?? ''),
      status,
      created_at: String(row.created_at ?? new Date().toISOString()),
    };
  });
}

export async function createBookingInSupabase(input: {
  user_name: string;
  target_title: string;
  booking_type: 'consultation' | 'paid_consultation' | 'course' | 'job_application';
  status?: string;
  expert_id?: string;
  expert_name?: string;
  seeker_id?: string;
  scheduled_date?: string;
  scheduled_time?: string;
  notes?: string;
  fee_iqd?: number;
}): Promise<Consultation> {
  const client = requireSupabase();

  const corePayload = {
    user_name: input.user_name.trim() || 'زائر منصة درب',
    target_title: input.target_title.trim(),
    booking_type: input.booking_type,
    status: input.status || 'pending',
  };

  const extendedPayload = {
    ...corePayload,
    ...(input.expert_id ? { expert_id: input.expert_id } : {}),
    ...(input.expert_name ? { expert_name: input.expert_name } : {}),
    ...(input.seeker_id ? { seeker_id: input.seeker_id } : {}),
    ...(input.scheduled_date ? { scheduled_date: input.scheduled_date } : {}),
    ...(input.scheduled_time ? { scheduled_time: input.scheduled_time } : {}),
    ...(input.notes ? { notes: input.notes } : {}),
    ...(input.fee_iqd !== undefined ? { fee_iqd: input.fee_iqd } : {}),
  };

  let { data, error } = await client.from('bookings').insert(extendedPayload).select().maybeSingle();
  if (error && isColumnSchemaError(error)) {
    const retry = await client.from('bookings').insert(corePayload).select().maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    logAndThrowSupabaseError('bookings', 'insert', error, 'فشل حفظ الحجز في Supabase');
  }

  return normalizeSupabaseBooking(
    (data as Record<string, unknown>) || {
      ...corePayload,
      fee_iqd: input.fee_iqd,
      expert_name: input.expert_name,
      scheduled_date: input.scheduled_date,
      scheduled_time: input.scheduled_time,
      notes: input.notes,
    }
  );
}

export async function updateBookingStatusInSupabase(bookingId: string, status: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('bookings').update({ status }).eq('id', bookingId);
  if (error) {
    logAndThrowSupabaseError('bookings', 'update', error, 'فشل تحديث حالة الحجز في Supabase');
  }
}

// ============================================================================
// Messages (public.message: sender_name, recipient_name, body)
// ============================================================================

function normalizeMessageRow(row: Record<string, unknown>, index = 0): ChatMessage {
  return {
    id: String(row.id ?? `msg_${index}_${Date.now()}`),
    sender_id: String(row.sender_name ?? row.sender_id ?? row.sender_email ?? row.user_name ?? row.sender ?? ''),
    receiver_id: String(
      row.recipient_name ?? row.receiver_name ?? row.receiver_id ?? row.receiver_email ?? row.target_name ?? row.receiver ?? ''
    ),
    content: String(row.body ?? row.content ?? row.message ?? row.text ?? ''),
    is_read: Boolean(row.is_read ?? true),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function fetchAllMessagesFromSupabase(): Promise<ChatMessage[]> {
  const client = requireSupabase();
  let { data, error } = await client.from('message').select('*').order('created_at', { ascending: true });
  if (error && isColumnSchemaError(error)) {
    const retry = await client.from('message').select('*');
    data = retry.data;
    error = retry.error;
  }
  if (error) {
    logAndThrowSupabaseError('message', 'select', error, 'فشل قراءة جدول message من Supabase');
  }
  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows.map((r, idx) => normalizeMessageRow(r, idx));
}

export async function fetchConversationFromSupabase(
  myAliases: string[],
  partnerAliases: string[]
): Promise<ChatMessage[]> {
  const all = await fetchAllMessagesFromSupabase();
  const mySet = new Set(myAliases.filter(Boolean).map((s) => s.trim().toLowerCase()));
  const partnerSet = new Set(partnerAliases.filter(Boolean).map((s) => s.trim().toLowerCase()));

  return all
    .filter((m) => {
      const s = m.sender_id.trim().toLowerCase();
      const r = m.receiver_id.trim().toLowerCase();
      return (mySet.has(s) && partnerSet.has(r)) || (partnerSet.has(s) && mySet.has(r));
    })
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export async function fetchThreadsFromSupabase(
  myAliases: string[],
  knownPartners: {
    id: string;
    name: string;
    role: UserRole;
    title: string;
    avatar_url: string;
    verified: boolean;
  }[]
): Promise<MessageThread[]> {
  const all = await fetchAllMessagesFromSupabase();
  const mySet = new Set(myAliases.filter(Boolean).map((s) => s.trim().toLowerCase()));
  const partnersByKey = new Map<string, (typeof knownPartners)[number]>();
  for (const p of knownPartners) {
    partnersByKey.set(p.id.toLowerCase(), p);
    partnersByKey.set(p.name.trim().toLowerCase(), p);
  }

  const threadMap = new Map<string, MessageThread>();
  for (const m of all) {
    const sLower = m.sender_id.trim().toLowerCase();
    const rLower = m.receiver_id.trim().toLowerCase();
    const iSent = mySet.has(sLower);
    const iReceived = mySet.has(rLower);
    if (!iSent && !iReceived) continue;

    const rawPartnerKey = iSent ? m.receiver_id : m.sender_id;
    const matchedPartner = partnersByKey.get(rawPartnerKey.trim().toLowerCase());
    const canonicalPartnerId = matchedPartner?.id || rawPartnerKey;

    const existing = threadMap.get(canonicalPartnerId);
    const msgTime = new Date(m.created_at).getTime();
    const existingTime = existing ? new Date(existing.last_message_at).getTime() : -1;

    if (!existing || msgTime >= existingTime) {
      threadMap.set(canonicalPartnerId, {
        partner_id: canonicalPartnerId,
        partner_name: matchedPartner?.name || rawPartnerKey,
        partner_role: matchedPartner?.role || 'expert',
        partner_title: matchedPartner?.title || 'عضو في منصة درب',
        partner_avatar: matchedPartner?.avatar_url || '',
        partner_verified: matchedPartner?.verified ?? false,
        last_message: m.content,
        last_message_at: m.created_at,
        unread_count: (existing?.unread_count || 0) + (iReceived && !m.is_read ? 1 : 0),
      });
    }
  }

  return Array.from(threadMap.values()).sort(
    (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  );
}

export async function sendMessageInSupabase(input: {
  sender_name: string;
  recipient_name: string;
  body: string;
}): Promise<ChatMessage> {
  const client = requireSupabase();
  const payload = {
    sender_name: input.sender_name.trim(),
    recipient_name: input.recipient_name.trim(),
    body: input.body.trim(),
  };

  const { data, error } = await client.from('message').insert(payload).select().maybeSingle();
  if (error) {
    logAndThrowSupabaseError('message', 'insert', error, 'فشل إرسال الرسالة إلى جدول message في Supabase');
  }

  if (data) {
    return normalizeMessageRow(data as Record<string, unknown>);
  }

  return {
    id: `supa_msg_${Date.now()}`,
    sender_id: payload.sender_name,
    receiver_id: payload.recipient_name,
    content: payload.body,
    is_read: true,
    created_at: new Date().toISOString(),
  };
}

export function subscribeToSupabaseTable(
  table: 'experts' | 'jobs' | 'bookings' | 'profiles' | 'message',
  onChange: () => void
): () => void {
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
