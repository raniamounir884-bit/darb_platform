import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Star,
  User,
  X,
} from 'lucide-react';
import { filterExpertsList } from '../lib/filters';
import { CONSULTATION_STATUS_LABELS, formatIQD } from '../lib/format';
import {
  createBookingInSupabase,
  fetchBookingsFromSupabase,
  fetchLiveExpertsFromSupabase,
  getSupabaseConfigError,
  subscribeToSupabaseTable,
  updateBookingStatusInSupabase,
} from '../lib/supabase';
import { IRAQI_GOVERNORATES, JOB_CATEGORIES, type Consultation, type UserProfile } from '../types';
import type { PartnerSummary } from '../lib/messaging';

interface ExpertsViewProps {
  currentUser: UserProfile | null;
  onRequireAuth: () => void;
  onMessageUser: (userId: string, partnerHint?: PartnerSummary) => void;
}

const MAX_FREE_CONSULTATIONS = 4;

export function ExpertsView({ currentUser, onMessageUser }: ExpertsViewProps) {
  const [subTab, setSubTab] = useState<'directory' | 'consultations'>('directory');
  const [query, setQuery] = useState('');
  const [governorate, setGovernorate] = useState('الكل');
  const [specialty, setSpecialty] = useState('الكل');

  const [sourceExperts, setSourceExperts] = useState<UserProfile[]>([]);
  const [experts, setExperts] = useState<UserProfile[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeUserName = currentUser?.name || 'زائر منصة درب';
  const [freeConsultationsUsed, setFreeConsultationsUsed] = useState<number>(0);

  const persistFreeCount = useCallback((nextCount: number) => {
    const clamped = Math.max(0, Math.min(MAX_FREE_CONSULTATIONS, nextCount));
    setFreeConsultationsUsed(clamped);
  }, []);

  const freeRemaining = Math.max(0, MAX_FREE_CONSULTATIONS - freeConsultationsUsed);
  const hasExhaustedFree = freeRemaining === 0;

  const [bookingExpert, setBookingExpert] = useState<UserProfile | null>(null);
  const [bookingMode, setBookingMode] = useState<'consultation' | 'course'>('consultation');
  const [topic, setTopic] = useState('');
  const [date, setDate] = useState('2026-12-22');
  const [time, setTime] = useState('18:00');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  function openExpertModal(expert: UserProfile, mode: 'consultation' | 'course') {
    setBookingExpert(expert);
    setBookingMode(mode);
    setTopic(mode === 'course' ? `التسجيل في كورس: ${expert.specialty}` : '');
    setNotes('');
  }

  const fetchSupabaseExperts = useCallback(async () => {
    const configErr = getSupabaseConfigError();
    if (configErr) {
      setErrorMsg(configErr);
      setSourceExperts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const liveExperts = await fetchLiveExpertsFromSupabase();
      setSourceExperts(liveExperts);
    } catch (err) {
      console.error('[DARB ExpertsView] Failed to fetch experts from profiles:', err);
      setSourceExperts([]);
      setErrorMsg(err instanceof Error ? err.message : 'تعذر قراءة الخبراء من Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSupabaseBookings = useCallback(async () => {
    const configErr = getSupabaseConfigError();
    if (configErr) {
      setErrorMsg(configErr);
      setConsultations([]);
      return;
    }

    try {
      const res = await fetchBookingsFromSupabase(activeUserName);
      setConsultations(res.bookings);
      persistFreeCount(res.freeUsed);
    } catch (err) {
      console.error('[DARB ExpertsView] Failed to fetch bookings:', err);
      setConsultations([]);
      setErrorMsg(err instanceof Error ? err.message : 'تعذر قراءة الحجوزات من Supabase.');
    }
  }, [activeUserName, persistFreeCount]);

  useEffect(() => {
    setExperts(filterExpertsList(sourceExperts, { q: query, governorate, specialty }));
  }, [sourceExperts, query, governorate, specialty]);

  useEffect(() => {
    void fetchSupabaseBookings();
    const unsubBookings = subscribeToSupabaseTable('bookings', () => {
      void fetchSupabaseBookings();
    });

    if (subTab === 'consultations') {
      setLoading(true);
      void fetchSupabaseBookings().finally(() => setLoading(false));
    } else {
      void fetchSupabaseExperts();
    }

    const unsubProfiles = subscribeToSupabaseTable('profiles', () => {
      void fetchSupabaseExperts();
    });
    const onFocus = () => {
      void fetchSupabaseBookings();
      if (subTab !== 'consultations') {
        void fetchSupabaseExperts();
      }
    };
    window.addEventListener('focus', onFocus);

    return () => {
      unsubBookings();
      unsubProfiles();
      window.removeEventListener('focus', onFocus);
    };
  }, [subTab, fetchSupabaseExperts, fetchSupabaseBookings]);

  async function handleBookSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingExpert) return;
    setSubmitting(true);
    setFeedback(null);

    const isCourse = bookingMode === 'course';
    const isPaidConsultation = !isCourse && hasExhaustedFree;
    const effectiveFee = isCourse || isPaidConsultation ? bookingExpert.consultation_fee_iqd : 0;
    const apiBookingType = isCourse
      ? 'course'
      : isPaidConsultation
        ? 'paid_consultation'
        : 'consultation';

    const normalizedTopic =
      isCourse && !topic.trim().startsWith('كورس') && !topic.trim().startsWith('التسجيل')
        ? `التسجيل في كورس: ${topic.trim()}`
        : topic.trim();

    const nextUsed =
      !isCourse && !isPaidConsultation
        ? Math.min(MAX_FREE_CONSULTATIONS, freeConsultationsUsed + 1)
        : freeConsultationsUsed;
    const nextRemaining = Math.max(0, MAX_FREE_CONSULTATIONS - nextUsed);

    const successText = isCourse
      ? `تم إرسال طلب التسجيل في الكورس مع ${bookingExpert.name} وحفظه في Supabase (رسوم الكورس: ${formatIQD(effectiveFee)}).`
      : isPaidConsultation
        ? `تم إرسال طلب الاستشارة المدفوعة مع ${bookingExpert.name} وحفظه في Supabase (${formatIQD(effectiveFee)}).`
        : nextRemaining === 0
          ? `تم حجز الاستشارة المجانية الرابعة والأخيرة مع ${bookingExpert.name} وحفظها في Supabase. استهلكت رصيدك المجاني (4/4).`
          : `تم حجز الاستشارة المجانية مع ${bookingExpert.name} وحفظها في Supabase. المتبقي من رصيدك المجاني: ${nextRemaining} من أصل ${MAX_FREE_CONSULTATIONS}.`;

    try {
      const created = await createBookingInSupabase({
        user_name: activeUserName,
        target_title: normalizedTopic || bookingExpert.name,
        booking_type: apiBookingType,
        status: 'pending',
        expert_id: bookingExpert.id,
        expert_name: bookingExpert.name,
        seeker_id: currentUser?.id,
        scheduled_date: date,
        scheduled_time: time,
        notes,
        fee_iqd: effectiveFee,
      });
      setConsultations((prev) => [created, ...prev]);
      if (!isCourse && !isPaidConsultation) {
        persistFreeCount(freeConsultationsUsed + 1);
      }
      setBookingExpert(null);
      setTopic('');
      setNotes('');
      setFeedback({ type: 'ok', text: successText });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر حفظ الحجز في Supabase.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateStatus(id: string, status: 'confirmed' | 'completed' | 'cancelled') {
    const target = consultations.find((c) => c.id === id);
    try {
      await updateBookingStatusInSupabase(id, status);
      setConsultations((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      if (status === 'cancelled' && target && target.fee_iqd === 0 && target.status !== 'cancelled') {
        persistFreeCount(Math.max(0, freeConsultationsUsed - 1));
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة الحجز في Supabase.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">الخبراء والاستشارات المهنية</h1>
          <p className="text-sm text-[#77766C] mt-1">
            احجز جلسات إرشاد مهني، مراجعة سيرة ذاتية، وتدريب مقابلات مع نخبة الخبراء في العراق
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EEE8DC] border border-[#E5DED1] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'directory' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
            }`}
          >
            دليل الخبراء
          </button>
          <button
            type="button"
            onClick={() => setSubTab('consultations')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'consultations' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
            }`}
          >
            جلساتي وكورساتي
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#79543B]/10 border border-[#79543B]/35 text-[#4B3428] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#79543B] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">فشل تحميل البيانات من Supabase</p>
              <p className="text-xs mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void fetchSupabaseBookings();
              if (subTab !== 'consultations') void fetchSupabaseExperts();
            }}
            className="min-h-[38px] px-4 rounded-xl bg-[#79543B] hover:bg-[#4B3428] text-white text-xs font-semibold shrink-0 self-start sm:self-center transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`p-4 rounded-2xl text-sm border ${
            feedback.type === 'ok'
              ? 'bg-[#173D32]/10 border-[#173D32]/25 text-[#173D32]'
              : 'bg-[#79543B]/10 border-[#79543B]/30 text-[#4B3428]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {subTab === 'directory' ? (
        <>
          <div className="darb-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#79543B] absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم الخبير أو التخصص..."
                className="w-full h-11 pr-10 pl-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] placeholder:text-[#77766C] focus:outline-none focus:border-[#173D32] transition-colors"
              />
            </div>

            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
            >
              <option value="الكل">كل التخصصات الاستشارية</option>
              {JOB_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={governorate}
              onChange={(e) => setGovernorate(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
            >
              <option value="الكل">كل المحافظات</option>
              {IRAQI_GOVERNORATES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div
            className={`rounded-2xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              hasExhaustedFree
                ? 'bg-[#79543B]/10 border-[#79543B]/35'
                : 'bg-[#EEE8DC]/70 border-[#E5DED1]'
            }`}
          >
            <div className="space-y-0.5">
              <p className={`text-xs font-bold ${hasExhaustedFree ? 'text-[#4B3428]' : 'text-[#102C25]'}`}>
                {hasExhaustedFree
                  ? 'استهلكت جميع الاستشارات المجانية (4 / 4)'
                  : `رصيد الاستشارات المجانية: متبقي ${freeRemaining} من أصل ${MAX_FREE_CONSULTATIONS}`}
              </p>
              <p className="text-xs text-[#77766C]">
                {hasExhaustedFree
                  ? 'للمتابعة مع أي خبير، يمكنك حجز استشارة مدفوعة أو التسجيل في كورس تدريبي.'
                  : 'الاستشارات الأربع الأولى مجانية تماماً، وبعدها يتحول الحجز تلقائياً إلى استشارة مدفوعة أو التسجيل في الكورس.'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0" aria-label={`تم استخدام ${freeConsultationsUsed} من ${MAX_FREE_CONSULTATIONS}`}>
              {[0, 1, 2, 3].map((step) => {
                const isConsumed = step < freeConsultationsUsed;
                return (
                  <span
                    key={step}
                    className={`w-7 h-2 rounded-full transition-colors ${
                      isConsumed
                        ? hasExhaustedFree
                          ? 'bg-[#79543B]'
                          : 'bg-[#173D32]'
                        : 'bg-[#D8C3A5]/60'
                    }`}
                  />
                );
              })}
              <span className="text-xs font-bold font-mono-num text-[#4B3428] mr-1.5">
                {freeConsultationsUsed}/{MAX_FREE_CONSULTATIONS}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
              ))}
            </div>
          ) : experts.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-3">
              <p className="text-base font-bold text-[#102C25]">لم يتم العثور على خبراء مطابقين</p>
              <p className="text-sm text-[#77766C]">
                تأكد من وجود حسابات خبراء (role = expert) في جدول profiles داخل Supabase أو جرّب تعديل خيارات التخصص والمحافظة.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setGovernorate('الكل');
                  setSpecialty('الكل');
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold transition-colors"
              >
                عرض جميع الخبراء
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {experts.map((expert) => (
                <article
                  key={expert.id}
                  className="darb-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 hover:border-[#B69A68] transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      {expert.avatar_url && !imgFailed[expert.id] ? (
                        <img
                          src={expert.avatar_url}
                          alt={expert.name}
                          referrerPolicy="no-referrer"
                          onError={() => setImgFailed((prev) => ({ ...prev, [expert.id]: true }))}
                          className="w-16 h-16 rounded-2xl object-cover border border-[#E5DED1] shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-[#EEE8DC] text-[#173D32] flex items-center justify-center shrink-0">
                          <User className="w-7 h-7" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-base font-bold text-[#102C25]">{expert.name}</h3>
                          {expert.verified && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#79543B]">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#B69A68]" />
                              موثق
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-[#4B3428] mt-0.5">{expert.title}</p>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#77766C] mt-2">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#79543B]" />
                            {expert.governorate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{expert.years_experience} سنوات خبرة</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#B69A68] font-semibold tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {expert.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-[#252D27] leading-relaxed">{expert.bio}</p>

                    {expert.skills.length > 0 && (
                      <p className="text-xs text-[#77766C]">
                        <span className="font-semibold text-[#4B3428]">مجالات الإرشاد: </span>
                        {expert.skills.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#EEE8DC] space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EEE8DC]/55 border border-[#E5DED1] px-3.5 py-2.5">
                      <div>
                        <p className="text-[11px] text-[#77766C]">
                          {hasExhaustedFree
                            ? 'انتهى الرصيد المجاني (4/4)'
                            : `الاستشارة المجانية (متبقي ${freeRemaining} من 4)`}
                        </p>
                        {hasExhaustedFree ? (
                          <p className="text-sm font-bold text-[#79543B] font-mono-num">
                            رسوم الاستشارة: {formatIQD(expert.consultation_fee_iqd)}
                          </p>
                        ) : (
                          <p className="text-sm font-bold text-[#687C5B]">الاستشارة الأولية: مجاناً</p>
                        )}
                      </div>
                      <div className="text-left">
                        <p className="text-[11px] text-[#77766C]">الكورس التدريبي</p>
                        <p className="text-sm font-bold text-[#173D32] font-mono-num">
                          رسوم الكورس: {formatIQD(expert.consultation_fee_iqd)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openExpertModal(expert, 'course')}
                        className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <GraduationCap className="w-4 h-4 text-[#B69A68]" />
                        <span>تسجيل في الكورس</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openExpertModal(expert, 'consultation')}
                        className={`flex-1 min-h-[44px] px-3.5 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          hasExhaustedFree
                            ? 'bg-[#4B3428] hover:bg-[#3A271D]'
                            : 'bg-[#79543B] hover:bg-[#4B3428]'
                        }`}
                      >
                        <Calendar className="w-4 h-4" />
                        <span>
                          {hasExhaustedFree
                            ? `استشارة مدفوعة (${formatIQD(expert.consultation_fee_iqd)})`
                            : 'طلب استشارة مجانية'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onMessageUser(expert.id, {
                            id: expert.id,
                            name: expert.name,
                            role: 'expert',
                            title: expert.title,
                            avatar_url: expert.avatar_url,
                            verified: expert.verified,
                            governorate: expert.governorate,
                          });
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/60 hover:border-[#79543B] hover:bg-[#EEE8DC] text-xs font-semibold text-[#4B3428] inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>مراسلة</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Consultations List */
        <div className="space-y-3">
          {loading ? (
            <div className="h-40 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
          ) : consultations.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#102C25]">لا توجد جلسات استشارية بعد</h3>
              <p className="text-sm text-[#77766C]">استعرض دليل الخبراء واحجز جلسة تناسب مسارك المهني.</p>
              <button
                type="button"
                onClick={() => setSubTab('directory')}
                className="min-h-[44px] px-5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold transition-colors"
              >
                تصفح الخبراء
              </button>
            </div>
          ) : (
            consultations.map((c) => {
              const isExpertViewing = currentUser?.id === c.expert_id;
              const statusMeta = CONSULTATION_STATUS_LABELS[c.status] || CONSULTATION_STATUS_LABELS.pending;
              const partnerId = isExpertViewing ? c.seeker_id : c.expert_id;

              return (
                <div
                  key={c.id}
                  className="darb-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#77766C]">
                      <span className="font-semibold text-[#4B3428]">
                        {isExpertViewing ? `المستفيد: ${c.seeker_name}` : `الخبير: ${c.expert_name}`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Calendar className="w-3.5 h-3.5 text-[#79543B]" />
                        {c.scheduled_date}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Clock className="w-3.5 h-3.5 text-[#79543B]" />
                        {c.scheduled_time}
                      </span>
                      <span aria-hidden="true">·</span>
                      {c.fee_iqd === 0 ? (
                        <span className="font-bold text-[#687C5B]">استشارة مجانية (0 د.ع)</span>
                      ) : c.topic.includes('كورس') ? (
                        <span className="font-bold text-[#173D32] font-mono-num">
                          رسوم الكورس: {formatIQD(c.fee_iqd)}
                        </span>
                      ) : (
                        <span className="font-bold text-[#79543B] font-mono-num">
                          رسوم الاستشارة: {formatIQD(c.fee_iqd)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#102C25]">{c.topic}</h3>
                    {c.notes && <p className="text-xs text-[#252D27]">{c.notes}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${statusMeta.tone}`}>
                      {statusMeta.label}
                    </span>

                    {isExpertViewing && c.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handleUpdateStatus(c.id, 'confirmed')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تأكيد الموعد</span>
                      </button>
                    )}

                    {isExpertViewing && c.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => void handleUpdateStatus(c.id, 'completed')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#285746] hover:bg-[#173D32] text-white text-xs font-semibold transition-colors"
                      >
                        إتمام الجلسة
                      </button>
                    )}

                    {(c.status === 'pending' || c.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={() => void handleUpdateStatus(c.id, 'cancelled')}
                        className="min-h-[40px] px-3 rounded-xl border border-[#E5DED1] text-xs font-medium text-[#79543B] hover:bg-[#EEE8DC] transition-colors"
                      >
                        إلغاء
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onMessageUser(partnerId, {
                          id: partnerId,
                          name: isExpertViewing
                            ? c.seeker_name || 'مستفيد'
                            : c.expert_name || 'خبير مهني',
                          role: isExpertViewing ? 'job_seeker' : 'expert',
                          title: isExpertViewing
                            ? c.seeker_title || 'باحث عن عمل'
                            : c.expert_title || 'مستشار مهني',
                          avatar_url: isExpertViewing ? '' : c.expert_avatar || '',
                          verified: !isExpertViewing,
                          governorate: 'العراق',
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl border border-[#E5DED1] bg-white hover:border-[#79543B] text-xs font-medium text-[#4B3428] inline-flex items-center gap-1 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>محادثة</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Expert Detail, Consultation (4 Free then Paid) & Paid Course Enrollment Modal */}
      {bookingExpert && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#102C25]/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E5DED1] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 bg-[#102C25] text-white shrink-0">
              <div>
                <h3 className="text-lg font-bold">
                  {bookingMode === 'course'
                    ? 'التسجيل في الكورس التدريبي'
                    : hasExhaustedFree
                      ? 'طلب استشارة مدفوعة'
                      : 'طلب استشارة مجانية'}
                </h3>
                <p className="text-xs text-[#D8C3A5] mt-0.5">
                  مع {bookingExpert.name} ·{' '}
                  {bookingMode === 'course' ? (
                    <span className="font-mono-num font-bold text-[#B69A68]">
                      رسوم الكورس: {formatIQD(bookingExpert.consultation_fee_iqd)}
                    </span>
                  ) : hasExhaustedFree ? (
                    <span className="font-mono-num font-bold text-[#B69A68]">
                      رسوم الاستشارة: {formatIQD(bookingExpert.consultation_fee_iqd)}
                    </span>
                  ) : (
                    <span className="font-bold text-[#B69A68]">
                      الاستشارة مجانية (متبقي {freeRemaining} من {MAX_FREE_CONSULTATIONS})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingExpert(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#D8C3A5] hover:bg-[#173D32] hover:text-white transition-colors"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-4">
              {hasExhaustedFree && (
                <div className="rounded-2xl bg-[#79543B]/10 border border-[#79543B]/35 p-3.5 text-xs text-[#4B3428] leading-relaxed">
                  <span className="font-bold">تنبيه استهلاك الرصيد المجاني (4/4): </span>
                  لقد استهلكت جميع الاستشارات المجانية الأربع. للمتابعة مع الخبير يجب دفع رسوم الاستشارة (
                  <span className="font-bold font-mono-num">{formatIQD(bookingExpert.consultation_fee_iqd)}</span>
                  ) أو التحويل للتسجيل في الكورس التدريبي.
                </div>
              )}

              <div className="rounded-2xl bg-[#F7F4ED] border border-[#E5DED1] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#102C25]">{bookingExpert.title}</p>
                    <p className="text-xs text-[#77766C] mt-0.5">
                      {bookingExpert.governorate} · {bookingExpert.years_experience} سنوات خبرة · ★{' '}
                      {bookingExpert.rating.toFixed(1)}
                    </p>
                  </div>
                </div>
                {bookingExpert.bio && (
                  <p className="text-xs text-[#252D27] leading-relaxed">{bookingExpert.bio}</p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingMode('consultation');
                      if (topic.startsWith('التسجيل في كورس')) setTopic('');
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors text-center ${
                      bookingMode === 'consultation'
                        ? hasExhaustedFree
                          ? 'bg-[#4B3428] border-[#4B3428] text-white shadow-sm'
                          : 'bg-[#79543B] border-[#79543B] text-white shadow-sm'
                        : 'bg-white border-[#E5DED1] text-[#4B3428] hover:border-[#79543B]'
                    }`}
                  >
                    <div>{hasExhaustedFree ? 'استشارة مدفوعة' : 'طلب استشارة مجانية'}</div>
                    <div
                      className={`text-[10px] mt-0.5 font-mono-num ${
                        bookingMode === 'consultation'
                          ? 'text-[#EEE8DC]'
                          : hasExhaustedFree
                            ? 'text-[#79543B]'
                            : 'text-[#687C5B]'
                      }`}
                    >
                      {hasExhaustedFree
                        ? formatIQD(bookingExpert.consultation_fee_iqd)
                        : `مجاناً (متبقي ${freeRemaining} من 4)`}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBookingMode('course');
                      if (!topic.trim()) setTopic(`التسجيل في كورس: ${bookingExpert.specialty}`);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors text-center ${
                      bookingMode === 'course'
                        ? 'bg-[#173D32] border-[#173D32] text-white shadow-sm'
                        : 'bg-white border-[#E5DED1] text-[#102C25] hover:border-[#173D32]'
                    }`}
                  >
                    <div>تسجيل في الكورس</div>
                    <div className={`text-[10px] mt-0.5 font-mono-num ${bookingMode === 'course' ? 'text-[#B69A68]' : 'text-[#79543B]'}`}>
                      {formatIQD(bookingExpert.consultation_fee_iqd)}
                    </div>
                  </button>
                </div>
              </div>

              <form onSubmit={handleBookSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#4B3428] mb-1">
                    {bookingMode === 'course'
                      ? 'اسم الكورس أو المحور التدريبي'
                      : hasExhaustedFree
                        ? 'موضوع الاستشارة المدفوعة'
                        : 'موضوع الاستشارة المجانية'}
                  </label>
                  <input
                    type="text"
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder={
                      bookingMode === 'course'
                        ? `مثال: التطوير المهني في ${bookingExpert.specialty}`
                        : 'مثال: مراجعة السيرة الذاتية وخطة التطوير المهني'
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4B3428] mb-1">
                      {bookingMode === 'course' ? 'تاريخ بدء الكورس المفضل' : 'التاريخ المقترح'}
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4B3428] mb-1">الوقت (توقيت بغداد)</label>
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4B3428] mb-1">
                    {bookingMode === 'course' ? 'أهدافك ومستواك الحالي (اختياري)' : 'ملاحظات إضافية (اختياري)'}
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      bookingMode === 'course'
                        ? 'اذكر خلفيتك الدراسية أو النقاط التي ترغب بالتركيز عليها في الكورس...'
                        : 'اذكر أي تفاصيل تساعد الخبير في التحضير للاستشارة...'
                    }
                    className="w-full p-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  />
                </div>

                <div className="rounded-xl bg-[#EEE8DC]/70 border border-[#E5DED1] px-4 py-3 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#4B3428]">
                    {bookingMode === 'course'
                      ? 'رسوم الاشتراك في الكورس'
                      : hasExhaustedFree
                        ? 'رسوم الاستشارة (بعد استهلاك 4 مجانية)'
                        : `الاستشارة المجانية (متبقي ${freeRemaining} من 4)`}
                  </span>
                  {bookingMode === 'course' ? (
                    <span className="text-sm font-bold text-[#173D32] font-mono-num">
                      {formatIQD(bookingExpert.consultation_fee_iqd)}
                    </span>
                  ) : hasExhaustedFree ? (
                    <span className="text-sm font-bold text-[#79543B] font-mono-num">
                      {formatIQD(bookingExpert.consultation_fee_iqd)}
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-[#687C5B]">مجاناً (0 د.ع)</span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full h-12 rounded-xl text-white font-semibold text-sm transition-colors disabled:opacity-60 ${
                    bookingMode === 'course'
                      ? 'bg-[#173D32] hover:bg-[#102C25]'
                      : hasExhaustedFree
                        ? 'bg-[#4B3428] hover:bg-[#3A271D]'
                        : 'bg-[#79543B] hover:bg-[#4B3428]'
                  }`}
                >
                  {submitting
                    ? 'جاري إرسال الطلب...'
                    : bookingMode === 'course'
                      ? `تأكيد التسجيل في الكورس (${formatIQD(bookingExpert.consultation_fee_iqd)})`
                      : hasExhaustedFree
                        ? `تأكيد الاستشارة المدفوعة (${formatIQD(bookingExpert.consultation_fee_iqd)})`
                        : 'تأكيد طلب الاستشارة المجانية'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
