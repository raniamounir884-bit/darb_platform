import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { CONSULTATION_STATUS_LABELS, formatIQD, formatRelativeTimeAr, ROLE_LABELS } from '../lib/format';
import {
  getMockConsultations,
  getMockMessages,
  getMockUsers,
  updateMockConsultationStatus,
  updateMockUserAdminFields,
} from '../lib/demoData';
import {
  SUPABASE_AUTO_CONNECT_ENABLED,
  fetchAllMessagesFromSupabase,
  fetchAllProfilesFromSupabase,
  fetchBookingsFromSupabase,
  getSupabaseConfigError,
  updateBookingStatusInSupabase,
  updateProfileAdminFieldsInSupabase,
} from '../lib/supabase';
import type { Consultation, UserProfile } from '../types';

interface AdminSnapshot {
  stats: {
    total_users: number;
    experts: number;
    employers: number;
    bookings: number;
    messages: number;
    pending_verifications: number;
  };
  users: UserProfile[];
  bookings: Consultation[];
  verifications: UserProfile[];
}

export function AdminDashboard() {
  const [tab, setTab] = useState<'verifications' | 'bookings' | 'users'>('verifications');
  const [data, setData] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      const users = getMockUsers();
      const { bookings } = getMockConsultations();
      const messages = getMockMessages();
      const verifications = users.filter((u) => u.verification_status === 'pending');

      setData({
        stats: {
          total_users: users.length,
          experts: users.filter((u) => u.role === 'expert').length,
          employers: users.filter((u) => u.role === 'employer').length,
          bookings: bookings.length,
          messages: messages.length,
          pending_verifications: verifications.length,
        },
        users: [...users],
        bookings: [...bookings],
        verifications,
      });
      setLoading(false);
      return;
    }

    const configErr = getSupabaseConfigError();
    if (configErr) {
      setFeedback({ type: 'err', text: configErr });
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [users, bookingsRes, messages] = await Promise.all([
        fetchAllProfilesFromSupabase(),
        fetchBookingsFromSupabase(),
        fetchAllMessagesFromSupabase(),
      ]);

      const verifications = users.filter((u) => u.verification_status === 'pending');

      setData({
        stats: {
          total_users: users.length,
          experts: users.filter((u) => u.role === 'expert').length,
          employers: users.filter((u) => u.role === 'employer').length,
          bookings: bookingsRes.allRows.length,
          messages: messages.length,
          pending_verifications: verifications.length,
        },
        users,
        bookings: bookingsRes.bookings,
        verifications,
      });
    } catch (err) {
      console.error('[DARB AdminDashboard] Failed to load overview:', err);
      setData(null);
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر قراءة بيانات الإدارة.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleVerification(userId: string, decision: 'approved' | 'rejected') {
    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      updateMockUserAdminFields(userId, {
        verified: decision === 'approved',
        verification_status: decision,
      });
      setFeedback({
        type: 'ok',
        text: decision === 'approved' ? 'تم توثيق الحساب بنجاح.' : 'تم رفض طلب التوثيق.',
      });
      await loadOverview();
      return;
    }

    try {
      await updateProfileAdminFieldsInSupabase(userId, {
        verified: decision === 'approved',
        verification_status: decision,
      });
      setFeedback({
        type: 'ok',
        text: decision === 'approved' ? 'تم توثيق الحساب بنجاح.' : 'تم رفض طلب التوثيق.',
      });
      await loadOverview();
    } catch (err) {
      console.error('[DARB AdminDashboard] handleVerification error:', err);
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحديث التوثيق.',
      });
    }
  }

  async function handleToggleSuspend(userId: string, suspend: boolean) {
    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      updateMockUserAdminFields(userId, { is_suspended: suspend });
      setFeedback({ type: 'ok', text: suspend ? 'تم تعليق الحساب.' : 'تم إعادة تفعيل الحساب.' });
      await loadOverview();
      return;
    }

    try {
      await updateProfileAdminFieldsInSupabase(userId, { is_suspended: suspend });
      setFeedback({ type: 'ok', text: suspend ? 'تم تعليق الحساب.' : 'تم إعادة تفعيل الحساب.' });
      await loadOverview();
    } catch (err) {
      console.error('[DARB AdminDashboard] handleToggleSuspend error:', err);
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة الحساب.',
      });
    }
  }

  async function handleBookingStatus(bookingId: string, status: 'confirmed' | 'completed' | 'cancelled') {
    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      updateMockConsultationStatus(bookingId, status);
      setFeedback({
        type: 'ok',
        text: 'تم تحديث حالة الحجز بنجاح.',
      });
      await loadOverview();
      return;
    }

    try {
      await updateBookingStatusInSupabase(bookingId, status);
      setFeedback({
        type: 'ok',
        text: 'تم تحديث حالة الحجز بنجاح.',
      });
      await loadOverview();
    } catch (err) {
      console.error('[DARB AdminDashboard] handleBookingStatus error:', err);
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة الحجز.',
      });
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-4 rounded-2xl bg-[#79543B]/10 border border-[#79543B]/35 text-[#4B3428] text-sm flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-[#79543B] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">تعذر تحميل بيانات لوحة الإدارة</p>
          {feedback && <p className="text-xs mt-1">{feedback.text}</p>}
        </div>
      </div>
    );
  }

  const filteredUsers =
    roleFilter === 'all' ? data.users : data.users.filter((u) => u.role === roleFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">لوحة إدارة منصة درب</h1>
        <p className="text-sm text-[#77766C] mt-1">إدارة المستخدمين، مراجعة الحجوزات، والبت في طلبات التوثيق</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'إجمالي المستخدمين', value: data.stats.total_users, accent: 'text-[#102C25]' },
          { label: 'الخبراء والمستشارون', value: data.stats.experts, accent: 'text-[#173D32]' },
          { label: 'الحجوزات والطلبات', value: data.stats.bookings, accent: 'text-[#79543B]' },
          { label: 'الرسائل المباشرة', value: data.stats.messages, accent: 'text-[#173D32]' },
        ].map((kpi) => (
          <div key={kpi.label} className="darb-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-[#77766C]">{kpi.label}</p>
            <p className={`text-2xl font-bold tabular-nums mt-1 ${kpi.accent}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="inline-flex items-center gap-1 p-1 bg-[#EEE8DC] border border-[#E5DED1] rounded-xl overflow-x-auto max-w-full">
        <button
          type="button"
          onClick={() => setTab('verifications')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'verifications' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
          }`}
        >
          طلبات التوثيق ({data.verifications.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('bookings')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'bookings' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
          }`}
        >
          الحجوزات ({data.bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'users' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
          }`}
        >
          المستخدمون ({data.users.length})
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-sm border ${
            feedback.type === 'ok'
              ? 'bg-[#173D32]/10 border-[#173D32]/25 text-[#173D32]'
              : 'bg-[#79543B]/10 border-[#79543B]/30 text-[#4B3428]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'verifications' && (
        <div className="space-y-3">
          {data.verifications.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#B69A68] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <p className="text-base font-bold text-[#102C25]">لا توجد طلبات توثيق معلقة حالياً</p>
              <p className="text-sm text-[#77766C]">تمت معالجة كافة الطلبات الواردة.</p>
            </div>
          ) : (
            data.verifications.map((u) => (
              <div
                key={u.id}
                className="darb-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#77766C]">
                    <span className="font-semibold text-[#173D32]">{ROLE_LABELS[u.role]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{u.governorate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{u.email}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#102C25]">
                    {u.name} {u.company_name ? `— ${u.company_name}` : ''}
                  </h3>
                  <p className="text-sm text-[#252D27]">
                    {u.verification_note || 'طلب توثيق حساب مهني على منصة درب.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleVerification(u.id, 'approved')}
                    className="min-h-[42px] px-4 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#B69A68]" />
                    <span>اعتماد التوثيق</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVerification(u.id, 'rejected')}
                    className="min-h-[42px] px-4 rounded-xl border border-[#79543B]/35 hover:bg-[#79543B]/10 text-[#4B3428] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <XCircle className="w-4 h-4 text-[#79543B]" />
                    <span>رفض</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'bookings' && (
        <div className="darb-card rounded-2xl divide-y divide-[#EEE8DC] overflow-hidden">
          {data.bookings.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#77766C]">
              لا توجد حجوزات مسجلة حتى الآن.
            </div>
          ) : (
            data.bookings.map((booking) => {
              const statusMeta = CONSULTATION_STATUS_LABELS[booking.status] || CONSULTATION_STATUS_LABELS.pending;
              return (
                <div key={booking.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#77766C]">
                      <span className="font-semibold text-[#4B3428]">{booking.seeker_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Calendar className="w-3.5 h-3.5 text-[#79543B]" />
                        {booking.scheduled_date}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Clock className="w-3.5 h-3.5 text-[#79543B]" />
                        {formatRelativeTimeAr(booking.created_at)}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#102C25] mt-1">{booking.topic}</h3>
                    <p className="text-xs font-bold text-[#173D32] font-mono-num mt-0.5">
                      {booking.fee_iqd === 0 ? 'استشارة مجانية (0 د.ع)' : formatIQD(booking.fee_iqd)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${statusMeta.tone}`}>
                      {statusMeta.label}
                    </span>

                    {booking.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handleBookingStatus(booking.id, 'confirmed')}
                        className="min-h-[38px] px-3 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold transition-colors"
                      >
                        تأكيد
                      </button>
                    )}

                    {booking.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => void handleBookingStatus(booking.id, 'completed')}
                        className="min-h-[38px] px-3 rounded-xl bg-[#285746] hover:bg-[#173D32] text-white text-xs font-semibold transition-colors"
                      >
                        إتمام
                      </button>
                    )}

                    {(booking.status === 'pending' || booking.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={() => void handleBookingStatus(booking.id, 'cancelled')}
                        className="min-h-[38px] px-3 rounded-xl border border-[#79543B]/35 text-[#79543B] hover:bg-[#79543B]/10 text-xs font-semibold transition-colors"
                      >
                        إلغاء
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: 'الجميع' },
              { id: 'job_seeker', label: 'الباحثون عن عمل' },
              { id: 'expert', label: 'الخبراء' },
              { id: 'employer', label: 'أصحاب العمل' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoleFilter(item.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  roleFilter === item.id
                    ? 'bg-[#173D32] text-white'
                    : 'bg-white border border-[#E5DED1] text-[#4B3428] hover:border-[#79543B]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="darb-card rounded-2xl divide-y divide-[#EEE8DC] overflow-hidden">
            {filteredUsers.map((u) => (
              <div key={u.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EEE8DC] border border-[#E5DED1] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-[#173D32]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#102C25]">{u.name}</h3>
                      {u.verified && <ShieldCheck className="w-3.5 h-3.5 text-[#B69A68]" />}
                      {u.is_suspended && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#79543B]">
                          <ShieldAlert className="w-3 h-3" />
                          معلق
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#77766C] mt-0.5">
                      {ROLE_LABELS[u.role]} · {u.governorate} · {u.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleSuspend(u.id, !u.is_suspended)}
                    className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold transition-colors ${
                      u.is_suspended
                        ? 'border-[#173D32]/30 text-[#173D32] hover:bg-[#173D32]/10'
                        : 'border-[#79543B]/35 text-[#4B3428] hover:bg-[#79543B]/10'
                    }`}
                  >
                    {u.is_suspended ? 'إلغاء التعليق' : 'تعليق الحساب'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
