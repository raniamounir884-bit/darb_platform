import type { ApplicationStatus, ConsultationStatus, UserRole } from '../types';

export function formatIQD(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  return `${new Intl.NumberFormat('en-US').format(rounded)} د.ع`;
}

export function formatSalaryRangeIQD(min: number, max: number): string {
  if (!min && !max) return 'يُحدد عند المقابلة';
  if (min && max && min !== max) {
    return `${new Intl.NumberFormat('en-US').format(min)} – ${new Intl.NumberFormat('en-US').format(max)} د.ع`;
  }
  return formatIQD(min || max);
}

export function formatRelativeTimeAr(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'منذ يوم واحد';
  if (days < 30) return `منذ ${days} أيام`;
  return new Date(isoDate).toLocaleDateString('ar-IQ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTimeShortAr(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString('ar-IQ', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ROLE_LABELS: Record<UserRole, string> = {
  job_seeker: 'باحث عن عمل',
  expert: 'خبير مهني',
  employer: 'صاحب عمل',
  admin: 'إدارة المنصة',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, { label: string; tone: string }> = {
  pending: { label: 'قيد المراجعة', tone: 'text-[#4B3428] bg-[#EEE8DC] border border-[#D8C3A5]' },
  shortlisted: { label: 'القائمة المختصرة', tone: 'text-[#173D32] bg-[#173D32]/10 border border-[#173D32]/20' },
  accepted: { label: 'مقبول مبدئياً', tone: 'text-white bg-[#173D32]' },
  rejected: { label: 'غير مناسب حالياً', tone: 'text-[#79543B] bg-[#F7F4ED] border border-[#E5DED1]' },
};

export const CONSULTATION_STATUS_LABELS: Record<ConsultationStatus, { label: string; tone: string }> = {
  pending: { label: 'بانتظار التأكيد', tone: 'text-[#4B3428] bg-[#EEE8DC] border border-[#D8C3A5]' },
  confirmed: { label: 'مؤكدة', tone: 'text-[#173D32] bg-[#173D32]/10 border border-[#173D32]/20' },
  completed: { label: 'مكتملة', tone: 'text-white bg-[#173D32]' },
  cancelled: { label: 'ملغاة', tone: 'text-[#79543B] bg-[#F7F4ED] border border-[#E5DED1]' },
};
